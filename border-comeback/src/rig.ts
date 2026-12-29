import { Ctx, clamp, lerp, frac } from "./util";
import { Emo, NEUTRAL } from "./face";

export const OUT = "#1d1530";
export type HairStyle = "quiff" | "bob" | "messy" | "bald" | "cap" | "bun" | "topi";
export interface Design {
  id: string; name: string; kind: "host" | "apa" | "karmi" | "extra";
  skin: string; skinSh: string; hair: string; hairSh: string;
  shirt: string; shirtSh: string; pants: string; pantsSh: string; shoe: string;
  accent: string; accent2: string; hairStyle: HairStyle;
  glasses?: boolean; shades?: boolean; moustache?: boolean; belly?: number; shW?: number; torso?: number;
}
export type Hand = "open" | "fist" | "point" | "relax";
export type Prop = "none" | "cup" | "ghostcup" | "bag" | "bouquet" | "phone" | "brick" | "bamboo" | "stretcher";
export type Arm = { a: number; b: number } | { x: number; y: number };
export interface Env { sdx: number; k: number; shadowCol: string; wind: number; t: number }
export interface Casts { armN?: boolean; armF?: boolean; legN?: boolean; legF?: boolean; head?: boolean }

export interface CS {
  x: number; y: number; face: 1 | -1; s: number; view: "front" | "side" | "back" | "free";
  footA: [number, number]; footB: [number, number]; angA: number; angB: number;
  hipH: number; px: number; lean: number; sway: number; slump: number;
  air: number; lift: number; rot: number; sq: number;
  armN: Arm; armF: Arm; handN: Hand; handF: Hand; propN: Prop; propF: Prop;
  headTurn: number; headTilt: number; headNod: number;
  emo: Emo; blink: number; shades: number; time: number; breath: number;
  cast: Casts; bruise: boolean; stars: number; hairUp: number; shake: number;
  phase: number; shadow: boolean; propAng: number; hidden?: boolean;
}
export function makeCS(p: Partial<CS> = {}): CS {
  return {
    x: 0, y: 0, face: 1, s: 1, view: "free",
    footA: [9, 0], footB: [-9, 0], angA: 0, angB: 0,
    hipH: 92, px: 0, lean: 0, sway: 0, slump: 0, air: 0, lift: 0, rot: 0, sq: 0,
    armN: { a: 0.06, b: 0.3 }, armF: { a: -0.06, b: 0.3 }, handN: "relax", handF: "relax", propN: "none", propF: "none",
    headTurn: 0.55, headTilt: 0, headNod: 0, emo: NEUTRAL, blink: 0, shades: 0, time: 0, breath: 1,
    cast: {}, bruise: false, stars: 0, hairUp: 0, shake: 0, phase: 0, shadow: true, propAng: 0,
    ...p,
  };
}

const LEG = 44, UA = 34, FA = 32;
type P2 = [number, number];

/* ---------- geometry helpers ---------- */
function ik2(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, kind: "leg" | "arm"): { j: P2; e: P2 } {
  let dx = tx - ax, dy = ty - ay;
  const d0 = Math.hypot(dx, dy) || 0.001;
  const d = clamp(d0, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.4);
  const ux = dx / d0, uy = dy / d0;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let px = uy, py = -ux; // for a leg pointing down => +x (knee forward)
  if (kind === "arm" && py < 0) { px = -px; py = -py; } // elbows hang low
  const j: P2 = [ax + ux * a + px * h, ay + uy * a + py * h];
  const e: P2 = [ax + ux * d, ay + uy * d];
  dx = 0;
  return { j, e };
}
const rotv = (x: number, y: number, a: number): P2 => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

function lightLocal(ctx: Ctx, env: Env): P2 {
  const m = ctx.getTransform();
  const vx = -env.sdx, vy = -0.8;
  const det = m.a * m.d - m.b * m.c || 1;
  let lx = (m.d * vx - m.c * vy) / det, ly = (-m.b * vx + m.a * vy) / det;
  const n = Math.hypot(lx, ly) || 1;
  lx /= n; ly /= n;
  return [lx, ly];
}

function cel(ctx: Ctx, env: Env, path: () => void, base: string, shade: string, off: number, lw = 3) {
  const [lx, ly] = lightLocal(ctx, env);
  ctx.beginPath(); path(); ctx.fillStyle = shade; ctx.fill();
  ctx.save(); ctx.clip(); ctx.translate(lx * off, ly * off);
  ctx.beginPath(); path(); ctx.fillStyle = base; ctx.fill(); ctx.restore();
  if (lw > 0) { ctx.beginPath(); path(); ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke(); }
}

function poly(ctx: Ctx, env: Env, pts: P2[], w: number, base: string, shade: string, cap: CanvasLineCap = "round") {
  const [lx, ly] = lightLocal(ctx, env);
  const draw = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
  ctx.lineCap = cap; ctx.lineJoin = "round";
  draw(); ctx.strokeStyle = OUT; ctx.lineWidth = w + 5.5; ctx.stroke();
  draw(); ctx.strokeStyle = shade; ctx.lineWidth = w; ctx.stroke();
  ctx.save(); ctx.translate(lx * w * 0.14, ly * w * 0.14);
  draw(); ctx.strokeStyle = base; ctx.lineWidth = w * 0.72; ctx.stroke(); ctx.restore();
}

/* ---------- pose solver (all joints) ---------- */
interface Joints {
  T: number; pel: P2; hipA: P2; hipB: P2; kneeA: P2; kneeB: P2; ankA: P2; ankB: P2;
  shN: P2; shF: P2; elN: P2; elF: P2; haN: P2; haF: P2; head: P2; ang: number;
}
function ankleOf(f: P2, a: number): P2 { const r = rotv(-2, -9, a); return [f[0] + r[0], f[1] + r[1]]; }
function solve(d: Design, c: CS): Joints {
  const T = (d.torso ?? 62) - c.slump * 5;
  const pel: P2 = [c.px, -c.hipH];
  const hipA: P2 = [pel[0] + 5, pel[1] + 2], hipB: P2 = [pel[0] - 5, pel[1] + 2];
  const aA = ankleOf(c.footA, c.angA), aB = ankleOf(c.footB, c.angB);
  const lA = ik2(hipA[0], hipA[1], aA[0], aA[1], LEG, LEG, "leg");
  const lB = ik2(hipB[0], hipB[1], aB[0], aB[1], LEG, LEG, "leg");
  const sw = (d.shW ?? 25) * (c.view === "side" ? 0.55 : 1) - 9;
  const shy = -T + 9 + c.slump * 4;
  const shN: P2 = [sw * 0.95, shy], shF: P2 = [-sw * 1.05, shy];
  const arm = (sh: P2, a: Arm) => {
    if ("a" in a) {
      const e: P2 = [sh[0] + Math.sin(a.a) * UA, sh[1] + Math.cos(a.a) * UA];
      const b = a.a + a.b;
      return { el: e, ha: [e[0] + Math.sin(b) * FA, e[1] + Math.cos(b) * FA] as P2 };
    }
    const r = ik2(sh[0], sh[1], a.x, a.y, UA, FA, "arm");
    return { el: r.j, ha: r.e };
  };
  const n = arm(shN, c.armN), f = arm(shF, c.armF);
  const head: P2 = [c.slump * 7 - c.emo.hback * 0.8, -T - 27 + c.slump * 3 + c.emo.hdrop + c.headNod];
  return { T, pel, hipA, hipB, kneeA: lA.j, kneeB: lB.j, ankA: lA.e, ankB: lB.e, shN, shF, elN: n.el, elF: f.el, haN: n.ha, haF: f.ha, head, ang: c.lean + c.sway };
}

/* ---------- main entry ---------- */
export function drawChar(ctx: Ctx, d: Design, c: CS, env: Env, prev?: CS) {
  if (c.hidden) return;
  const sec = secondary(c, prev, env);
  const J = solve(d, c);
  if (c.shadow) groundShadow(ctx, d, c, env, J);
  ctx.save();
  ctx.translate(c.x + (c.shake ? Math.sin(env.t * 70) * c.shake : 0), c.y - c.air - c.lift);
  ctx.scale(c.face * c.s * (1 + c.sq * 0.1), c.s * (1 - c.sq * 0.1));
  ctx.rotate(c.rot);
  body(ctx, d, c, env, sec, J);
  ctx.restore();
}

function secondary(c: CS, prev: CS | undefined, env: Env): { x: number; y: number } {
  let sx = 0, sy = 0;
  if (prev) {
    const dt = 0.07;
    const vx = ((c.x - prev.x) / dt) * c.face;
    const vy = (c.y - c.air - (prev.y - prev.air)) / dt;
    sx = clamp(-vx * 0.045, -16, 16);
    sy = clamp(-vy * 0.035, -9, 9);
    sx += clamp(-(c.lean - prev.lean) * 90, -8, 8);
  }
  const gust = 0.6 + 0.4 * Math.sin(env.t * 1.3) + 0.25 * Math.sin(env.t * 3.1);
  sx += env.wind * c.face * -0 + env.wind * gust * 6 * c.face;
  return { x: sx + Math.sin(env.t * 3 + c.x * 0.01) * 1.2, y: sy + Math.sin(env.t * 4.3) * 0.8 };
}

function groundShadow(ctx: Ctx, d: Design, c: CS, env: Env, J: Joints) {
  // cast shadow silhouette, sheared along the light direction and flattened onto the ground
  ctx.save();
  ctx.translate(c.x, c.y);
  // local up (-y) -> shadow offset x = sdx*k*h, y = 0.16*h
  ctx.transform(1, 0, -env.sdx * env.k, -0.16, 0, 0);
  ctx.globalAlpha = 1 - clamp(c.air / 220) * 0.5;
  ctx.translate(0, -c.air - c.lift);
  ctx.scale(c.face * c.s, c.s);
  ctx.rotate(c.rot);
  silhouette(ctx, d, c, J, env.shadowCol);
  ctx.restore();
  // contact shadows under the feet — darker when planted, lighter when lifted
  if (c.air < 6) {
    for (const [f, tint] of [[c.footA, 0.38], [c.footB, 0.3]] as [P2, number][]) {
      const lift = Math.max(0, -f[1]);
      const k = 1 - clamp(lift / 34);
      ctx.fillStyle = `rgba(15,8,35,${tint * (0.35 + 0.65 * k)})`;
      ctx.beginPath();
      ctx.ellipse(c.x + c.face * c.s * (f[0] + 3), c.y + 1, 17 * c.s * (0.55 + 0.45 * k), 5 * c.s * (0.6 + 0.4 * k), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function silhouette(ctx: Ctx, d: Design, c: CS, J: Joints, col: string) {
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.lineWidth = 19;
  for (const [h, k, a] of [[J.hipB, J.kneeB, J.ankB], [J.hipA, J.kneeA, J.ankA]] as [P2, P2, P2][]) {
    ctx.beginPath(); ctx.moveTo(h[0], h[1]); ctx.lineTo(k[0], k[1]); ctx.lineTo(a[0], a[1]); ctx.stroke();
  }
  ctx.save();
  ctx.translate(J.pel[0], J.pel[1]); ctx.rotate(J.ang);
  const sw = (d.shW ?? 25) + 2;
  ctx.beginPath(); ctx.moveTo(-sw + 5, 0); ctx.lineTo(sw - 5, 0); ctx.lineTo(sw, -J.T + 8); ctx.lineTo(-sw, -J.T + 8); ctx.fill();
  ctx.lineWidth = 13;
  for (const [s, e, h] of [[J.shN, J.elN, J.haN], [J.shF, J.elF, J.haF]] as [P2, P2, P2][]) {
    ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.lineTo(e[0], e[1]); ctx.lineTo(h[0], h[1]); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(J.head[0], J.head[1], 31, 35, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // feet blobs
  ctx.fillRect(c.footA[0] - 9, c.footA[1] - 6, 28, 6);
  ctx.fillRect(c.footB[0] - 9, c.footB[1] - 6, 28, 6);
}

/* ---------- body ---------- */
function body(ctx: Ctx, d: Design, c: CS, env: Env, sec: { x: number; y: number }, J: Joints) {
  const back = c.view === "back";
  // far arm
  torsoFrame(ctx, J, () => drawArm(ctx, d, c, env, J, "F", sec));
  // far leg, near leg
  drawLeg(ctx, d, c, env, J, "B");
  drawLeg(ctx, d, c, env, J, "A");
  // skirt (sari) over legs
  if (d.kind === "apa") sariSkirt(ctx, d, c, env, J, sec);
  // torso + head
  ctx.save();
  ctx.translate(J.pel[0], J.pel[1]);
  ctx.rotate(J.ang);
  const breathe = 1 + Math.sin(env.t * 2.3 + c.x * 0.02) * 0.014 * c.breath;
  ctx.save(); ctx.scale(1, breathe);
  drawTorso(ctx, d, c, env, J, sec, back);
  ctx.restore();
  drawHead(ctx, d, c, env, J, sec, back);
  ctx.restore();
  // near arm (+ props)
  torsoFrame(ctx, J, () => drawArm(ctx, d, c, env, J, "N", sec));
}
function torsoFrame(ctx: Ctx, J: Joints, fn: () => void) {
  ctx.save(); ctx.translate(J.pel[0], J.pel[1]); ctx.rotate(J.ang); fn(); ctx.restore();
}

function drawLeg(ctx: Ctx, d: Design, c: CS, env: Env, J: Joints, which: "A" | "B") {
  const hip = which === "A" ? J.hipA : J.hipB, kn = which === "A" ? J.kneeA : J.kneeB, an = which === "A" ? J.ankA : J.ankB;
  const f = which === "A" ? c.footA : c.footB, ang = which === "A" ? c.angA : c.angB;
  const sari = d.kind === "apa";
  poly(ctx, env, [hip, kn, an], sari ? 16 : 17, d.pants, d.pantsSh);
  const cast = which === "A" ? c.cast.legN : c.cast.legF;
  if (cast) {
    const a: P2 = [lerp(kn[0], an[0], 0.05), lerp(kn[1], an[1], 0.05)], b: P2 = [lerp(kn[0], an[0], 0.85), lerp(kn[1], an[1], 0.85)];
    poly(ctx, env, [a, b], 21, "#f7f5ee", "#cfcbc0");
    ctx.strokeStyle = "#8a8fa8"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(a[0] - 6, a[1] + 14); ctx.lineTo(a[0] + 5, a[1] + 18); ctx.moveTo(a[0] - 5, a[1] + 26); ctx.lineTo(a[0] + 6, a[1] + 29); ctx.stroke();
  }
  // shoe
  ctx.save(); ctx.translate(f[0], f[1]); ctx.rotate(ang);
  const sandal = d.kind === "karmi" || d.kind === "apa";
  cel(ctx, env, () => {
    ctx.moveTo(-10, 0); ctx.lineTo(-10, sandal ? -6 : -11); ctx.quadraticCurveTo(0, sandal ? -8 : -14, 6, sandal ? -6 : -9);
    ctx.quadraticCurveTo(18, sandal ? -5 : -7, 20, -1); ctx.quadraticCurveTo(20, 1, 17, 0); ctx.closePath();
  }, d.shoe, shade(d.shoe, 0.22), 4, 2.6);
  ctx.strokeStyle = sandal ? d.accent2 : "#ffffff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-8, -2); ctx.lineTo(17, -2); ctx.stroke();
  ctx.restore();
}

function sariSkirt(ctx: Ctx, d: Design, c: CS, env: Env, J: Joints, sec: { x: number; y: number }) {
  const lo = Math.min(c.footA[0], c.footB[0]) - 9, hi = Math.max(c.footA[0], c.footB[0]) + 14;
  const top = J.pel[1] - 2, hem = -14 - Math.max(0, -Math.min(c.footA[1], c.footB[1])) * 0.3;
  const sway = Math.sin(env.t * 2) * 1.5 + sec.x * -0.5;
  cel(ctx, env, () => {
    ctx.moveTo(J.pel[0] - 22, top);
    ctx.lineTo(J.pel[0] + 22, top);
    ctx.quadraticCurveTo(hi + 6 + sway, top + 40, hi + 2 + sway, hem);
    ctx.quadraticCurveTo((lo + hi) / 2, hem + 8, lo - 2 + sway, hem);
    ctx.quadraticCurveTo(lo - 8 + sway, top + 40, J.pel[0] - 22, top);
    ctx.closePath();
  }, d.pants, d.pantsSh, 9, 3);
  // gold border
  ctx.strokeStyle = d.accent; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(lo - 1 + sway, hem - 3); ctx.quadraticCurveTo((lo + hi) / 2, hem + 5, hi + 1 + sway, hem - 3); ctx.stroke();
  ctx.strokeStyle = d.shirt; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(lo + sway, hem - 8); ctx.quadraticCurveTo((lo + hi) / 2, hem, hi + sway, hem - 8); ctx.stroke();
  // pleats fold shadow
  ctx.strokeStyle = d.pantsSh; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { const x = J.pel[0] - 8 + i * 9 + sway * 0.3; ctx.beginPath(); ctx.moveTo(x, top + 8); ctx.lineTo(x + (i - 1) * 3 + sway * 0.4, hem - 6); ctx.stroke(); }
}

function drawTorso(ctx: Ctx, d: Design, c: CS, env: Env, J: Joints, sec: { x: number; y: number }, back: boolean) {
  const T = J.T;
  const sw = (d.shW ?? 25) * (c.view === "side" ? 0.7 : 1);
  const hw = 20 * (c.view === "side" ? 0.78 : 1), bl = d.belly ?? 0;
  // neck
  cel(ctx, env, () => { ctx.rect(-6, -T - 4, 12, 12); }, d.skin, d.skinSh, 4, 2.5);
  const path = () => {
    ctx.moveTo(-hw, 2); ctx.lineTo(hw, 2);
    ctx.quadraticCurveTo(hw + 2 + bl, -T * 0.45, sw, -T + 12);
    ctx.quadraticCurveTo(sw, -T + 1, sw - 9, -T);
    ctx.lineTo(-sw + 9, -T);
    ctx.quadraticCurveTo(-sw, -T + 1, -sw, -T + 12);
    ctx.quadraticCurveTo(-hw - 2 - bl, -T * 0.45, -hw, 2);
    ctx.closePath();
  };
  // sari pallu trailing behind shoulder (drawn before blouse)
  if (d.kind === "apa") {
    const sx = sec.x * 0.9 + Math.sin(env.t * 2.6) * 2;
    cel(ctx, env, () => {
      ctx.moveTo(-sw + 6, -T + 4); ctx.lineTo(-sw - 4 + sx * 0.4, -T + 16);
      ctx.quadraticCurveTo(-sw - 16 + sx, T * 0.2, -sw - 12 + sx * 1.6, 28);
      ctx.lineTo(-sw + 10 + sx, 30); ctx.quadraticCurveTo(-sw + 6, 0, -sw + 14, -T + 4); ctx.closePath();
    }, d.pants, d.pantsSh, 6, 3);
    ctx.strokeStyle = d.accent; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-sw - 12 + sx * 1.6, 27); ctx.lineTo(-sw + 10 + sx, 29); ctx.stroke();
  }
  cel(ctx, env, path, d.shirt, d.shirtSh, 9, 3.2);
  ctx.save(); ctx.beginPath(); path(); ctx.clip();
  // one hard cloth-fold shadow, moves with the lean/crouch
  const [lx] = lightLocal(ctx, env);
  const foldSide = -Math.sign(lx || 1);
  ctx.fillStyle = d.shirtSh;
  ctx.beginPath();
  const fo = 6 + Math.abs(c.lean) * 40 + c.slump * 8;
  ctx.moveTo(foldSide * hw, -T * 0.25); ctx.lineTo(foldSide * (hw - 12 - fo * 0.3), -T * 0.12); ctx.lineTo(foldSide * hw, 2 - fo * 0.25); ctx.closePath(); ctx.fill();
  if (d.kind === "host") {
    ctx.fillStyle = d.accent; ctx.fillRect(-hw, -T * 0.34, hw * 2, 6); // chest stripe
    ctx.fillStyle = d.accent2; ctx.fillRect(-hw, -T * 0.34 + 2.5, hw * 2, 1.6);
  } else if (d.kind === "apa") {
    // sari pallu diagonal band
    ctx.fillStyle = d.pants;
    ctx.beginPath(); ctx.moveTo(-sw, -T); ctx.lineTo(-sw + 16, -T); ctx.lineTo(hw + 4, 2); ctx.lineTo(hw - 12, 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = d.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-sw + 16, -T); ctx.lineTo(hw + 4, 2); ctx.stroke();
    ctx.strokeStyle = d.pantsSh; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-sw + 8, -T); ctx.lineTo(hw - 4, 2); ctx.stroke();
  } else if (d.kind === "karmi") {
    ctx.fillStyle = d.shirtSh; ctx.fillRect(-1, -T, 2.4, T); // placket
    ctx.fillStyle = d.accent2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, -T + 16 + i * 14, 1.8, 0, 7); ctx.fill(); }
  }
  ctx.restore();
  if (d.kind === "host" && !back) {
    // collar
    ctx.fillStyle = d.shirtSh; ctx.strokeStyle = OUT; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-9, -T - 2); ctx.lineTo(0, -T + 12); ctx.lineTo(9, -T - 2); ctx.lineTo(4, -T - 4); ctx.lineTo(0, -T + 2); ctx.lineTo(-4, -T - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (d.kind === "karmi") {
    // orange gamcha scarf with two trailing ends (secondary motion)
    const sx = sec.x * 1.1 + Math.sin(env.t * 5) * 1.2, sy = sec.y * 0.5;
    cel(ctx, env, () => { ctx.moveTo(-14, -T - 3); ctx.quadraticCurveTo(0, -T + 8, 14, -T - 3); ctx.lineTo(13, -T + 5); ctx.quadraticCurveTo(0, -T + 16, -13, -T + 5); ctx.closePath(); }, d.accent, shade(d.accent, 0.25), 4, 2.8);
    cel(ctx, env, () => {
      ctx.moveTo(4, -T + 6); ctx.lineTo(15, -T + 8);
      ctx.quadraticCurveTo(20 + sx, -T + 28 + sy, 17 + sx * 1.5, -T + 42 + sy);
      ctx.lineTo(7 + sx * 1.4, -T + 40 + sy); ctx.quadraticCurveTo(8 + sx * 0.5, -T + 24, 4, -T + 6); ctx.closePath();
    }, d.accent, shade(d.accent, 0.25), 4, 2.8);
    ctx.strokeStyle = d.accent2; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(8 + sx * 1.3, -T + 33 + sy); ctx.lineTo(17 + sx * 1.4, -T + 35 + sy); ctx.stroke();
  }
  // belt / waist
  if (d.kind === "host") { ctx.fillStyle = "#2b2233"; ctx.fillRect(-hw, -3, hw * 2, 6); ctx.fillStyle = "#f2c94c"; ctx.fillRect(-3, -3, 6, 6); }
  if (d.kind === "karmi") { ctx.fillStyle = d.pants; ctx.fillRect(-hw, -2, hw * 2, 6); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  if (d.kind === "host") ctx.strokeRect(-hw, -3, hw * 2, 6);
  // blouse hem for apa
  if (d.kind === "apa") { ctx.fillStyle = d.skin; ctx.fillRect(-hw + 2, -1, hw * 2 - 4, 3); }
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * (1 - k)), g = Math.round(((n >> 8) & 255) * (1 - k)), b = Math.round((n & 255) * (1 - k));
  return `rgb(${r},${g},${b})`;
}

/* ---------- arms, hands, props ---------- */
function drawArm(ctx: Ctx, d: Design, c: CS, env: Env, J: Joints, which: "N" | "F", sec: { x: number; y: number }) {
  const sh = which === "N" ? J.shN : J.shF, el = which === "N" ? J.elN : J.elF, ha = which === "N" ? J.haN : J.haF;
  const hand = which === "N" ? c.handN : c.handF, prop = which === "N" ? c.propN : c.propF;
  const cast = which === "N" ? c.cast.armN : c.cast.armF;
  const sleeveLong = d.kind === "karmi";
  // upper arm (sleeve)
  poly(ctx, env, [sh, el], 14, d.shirt, d.shirtSh);
  // forearm
  const fa: P2 = sleeveLong ? [lerp(el[0], ha[0], 0.45), lerp(el[1], ha[1], 0.45)] : el;
  if (sleeveLong) poly(ctx, env, [el, fa], 13.4, d.shirt, d.shirtSh);
  poly(ctx, env, [fa, ha], 11.5, d.skin, d.skinSh);
  if (d.kind === "apa") { // gold bangles
    ctx.strokeStyle = d.accent; ctx.lineWidth = 2.6;
    const bx = lerp(el[0], ha[0], 0.82), by = lerp(el[1], ha[1], 0.82);
    ctx.beginPath(); ctx.arc(bx, by, 6, 0, 7); ctx.stroke();
  }
  if (cast) {
    const a: P2 = [lerp(el[0], ha[0], 0.15), lerp(el[1], ha[1], 0.15)], b: P2 = [lerp(el[0], ha[0], 0.82), lerp(el[1], ha[1], 0.82)];
    poly(ctx, env, [a, b], 16.5, "#f7f5ee", "#cfcbc0");
    ctx.strokeStyle = "#8a8fa8"; ctx.lineWidth = 1.4;
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    ctx.beginPath(); ctx.moveTo(mx - 5, my - 3); ctx.lineTo(mx + 4, my + 2); ctx.moveTo(mx - 4, my + 5); ctx.lineTo(mx + 5, my + 9); ctx.stroke();
  }
  // direction of forearm
  const fb = Math.atan2(ha[0] - el[0], ha[1] - el[1]);
  if (prop !== "none" && (prop === "bamboo" || prop === "stretcher")) drawProp(ctx, env, prop, ha, fb, c, sec, d);
  drawHand(ctx, env, d, ha, fb, hand, prop !== "none");
  if (prop !== "none" && prop !== "bamboo" && prop !== "stretcher") drawProp(ctx, env, prop, ha, fb, c, sec, d);
}

function drawHand(ctx: Ctx, env: Env, d: Design, p: P2, fb: number, kind: Hand, holding: boolean) {
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-fb); // local +y along forearm direction
  const k = holding ? "fist" : kind;
  if (k === "open") {
    for (let i = 0; i < 4; i++) {
      const a = (i - 1.5) * 0.28;
      ctx.save(); ctx.rotate(a);
      poly(ctx, env, [[0, 6], [0, 15 + (i === 1 || i === 2 ? 2 : 0)]], 4.6, d.skin, d.skinSh);
      ctx.restore();
    }
  }
  if (k === "point") poly(ctx, env, [[0, 4], [0, 20]], 4.8, d.skin, d.skinSh);
  cel(ctx, env, () => { ctx.arc(0, 4, k === "fist" ? 7.6 : 8.2, 0, Math.PI * 2); }, d.skin, d.skinSh, 3.5, 2.6);
  // thumb
  cel(ctx, env, () => { ctx.ellipse(6.5, 5, 3.4, 5.5, -0.5, 0, Math.PI * 2); }, d.skin, d.skinSh, 1.5, 2.2);
  if (k === "fist") { ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-5 + i * 3.5, 8.5); ctx.lineTo(-5 + i * 3.5, 11); ctx.stroke(); } }
  ctx.restore();
}

function drawProp(ctx: Ctx, env: Env, prop: Prop, h: P2, fb: number, c: CS, sec: { x: number; y: number }, d: Design) {
  ctx.save(); ctx.translate(h[0], h[1]);
  const t = env.t;
  const upright = () => ctx.rotate(-c.lean - c.sway - c.rot + c.propAng);
  switch (prop) {
    case "cup":
    case "ghostcup": {
      upright();
      const ghost = prop === "ghostcup";
      ctx.globalAlpha = ghost ? 0.55 : 1;
      if (ghost) ctx.setLineDash([4, 3]);
      cel(ctx, env, () => { ctx.moveTo(-8, -13); ctx.lineTo(8, -13); ctx.lineTo(6, 6); ctx.lineTo(-6, 6); ctx.closePath(); }, "#fbfbff", "#c7cde0", 5, 2.6);
      ctx.fillStyle = "#b5651d"; ctx.fillRect(-7, -12, 14, 4);
      ctx.fillStyle = "#4a90d9"; ctx.fillRect(-7, -3, 14, 2.6);
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(9, -4, 4.5, -1.2, 1.4); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) {
        const ph = frac(t * 0.8 + i * 0.33);
        ctx.globalAlpha = (1 - ph) * (ghost ? 0.2 : 0.9);
        ctx.beginPath(); ctx.moveTo(-4 + i * 4 + Math.sin(ph * 8 + i) * 2, -16 - ph * 6);
        ctx.quadraticCurveTo(-4 + i * 4 + 5 * Math.sin(ph * 6), -24 - ph * 14, -4 + i * 4 + Math.sin(ph * 8 + 2) * 3, -32 - ph * 22); ctx.stroke();
      }
      break;
    }
    case "bag": {
      const swing = clamp(sec.x * 0.03, -0.5, 0.5) + 0.1 * Math.sin(c.phase * Math.PI * 2) + 0.03 * Math.sin(t * 2);
      ctx.rotate(swing - (c.lean + c.sway + c.rot) * 0.2);
      ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, 22); ctx.stroke();
      ctx.globalAlpha = 0.9;
      cel(ctx, env, () => { ctx.moveTo(-14, 22); ctx.lineTo(14, 22); ctx.lineTo(11, 66); ctx.quadraticCurveTo(0, 72, -11, 66); ctx.closePath(); }, "#e9f3ff", "#b6cbe6", 6, 2.6);
      ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(0, 46); ctx.rotate(1.57);
      cel(ctx, env, () => { ctx.ellipse(0, 0, 22, 8, 0, 0, 7); }, "#c9d6e3", "#8fa3ba", 3, 2.2);
      ctx.fillStyle = "#8fa3ba"; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-30, -9); ctx.lineTo(-30, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(13, -2, 1.8, 0, 7); ctx.fill();
      ctx.restore();
      break;
    }
    case "bouquet": {
      ctx.rotate(-c.lean - c.sway - c.rot + 0.2 + c.propAng + Math.sin(t * 6) * 0.03);
      cel(ctx, env, () => { ctx.moveTo(-5, 8); ctx.lineTo(5, 8); ctx.lineTo(17, -24); ctx.lineTo(-17, -24); ctx.closePath(); }, "#ff9ec4", "#e06a9a", 6, 2.6);
      const fl: [number, number, string][] = [[-10, -34, "#ff4d4d"], [2, -42, "#ffd23f"], [12, -32, "#ff7ad9"], [-2, -30, "#ffffff"], [-14, -26, "#ffd23f"], [15, -24, "#ff4d4d"]];
      for (const [fx, fy, col] of fl) {
        ctx.fillStyle = col; ctx.strokeStyle = OUT; ctx.lineWidth = 1.8;
        for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + fx; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 4.2, 0, 7); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = "#ffb703"; ctx.beginPath(); ctx.arc(fx, fy, 3.2, 0, 7); ctx.fill(); ctx.stroke();
      }
      break;
    }
    case "phone": {
      ctx.rotate(-c.lean - c.sway - c.rot - 0.25 + c.propAng);
      cel(ctx, env, () => { ctx.roundRect(-8, -26, 16, 28, 3); }, "#2d2f3f", "#1b1c28", 3, 2.4);
      ctx.fillStyle = "#6fd0ff"; ctx.fillRect(-6, -23, 12, 21);
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.fillRect(-4, -20, 8, 2); ctx.fillRect(-4, -15, 6, 2); ctx.fillRect(-4, -10, 8, 2);
      break;
    }
    case "brick": {
      upright();
      cel(ctx, env, () => { ctx.rect(-10, -9, 20, 13); }, "#c8553d", "#9c3b28", 4, 2.6);
      ctx.strokeStyle = "#f0c2a8"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.moveTo(0, -9); ctx.lineTo(0, -2); ctx.stroke();
      break;
    }
    case "bamboo": {
      ctx.rotate(-fb + c.propAng);
      const a = -46, b = 118;
      const [lx, ly] = lightLocal(ctx, env);
      ctx.lineCap = "butt";
      ctx.beginPath(); ctx.moveTo(0, a); ctx.lineTo(0, b); ctx.strokeStyle = OUT; ctx.lineWidth = 11; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, a); ctx.lineTo(0, b); ctx.strokeStyle = "#8d9b2c"; ctx.lineWidth = 8; ctx.stroke();
      ctx.save(); ctx.translate(lx * 1.3, ly * 0.2); ctx.beginPath(); ctx.moveTo(0, a); ctx.lineTo(0, b); ctx.strokeStyle = "#cfd45a"; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      for (const n of [-20, 38, 96]) { ctx.beginPath(); ctx.moveTo(-5, n); ctx.lineTo(5, n); ctx.stroke(); }
      break;
    }
    default: break;
  }
  ctx.restore();
  void d;
}

/* ---------- head & face ---------- */
function headPath(ctx: Ctx) {
  ctx.moveTo(-30, -4); ctx.bezierCurveTo(-31, -30, -16, -36, 0, -36); ctx.bezierCurveTo(16, -36, 31, -30, 30, -4);
  ctx.bezierCurveTo(30, 16, 18, 34, 0, 34); ctx.bezierCurveTo(-18, 34, -30, 16, -30, -4); ctx.closePath();
}

function drawHead(ctx: Ctx, d: Design, c: CS, env: Env, J: Joints, sec: { x: number; y: number }, back: boolean) {
  const e = c.emo;
  ctx.save();
  const shk = e.tremble * Math.sin(env.t * 52) * 0.9;
  ctx.translate(J.head[0] + shk, J.head[1]);
  ctx.rotate(c.headTilt + e.hrot);
  const tr = c.view === "front" ? 0 : c.view === "side" ? 1 : c.headTurn;
  const fx = tr * 13;
  // hair back
  hairBack(ctx, d, env, sec, c);
  // ears
  for (const sgn of [1, -1]) {
    const ex = sgn * 30 + (sgn > 0 ? tr * 2 : tr * 8);
    if (sgn < 0 && tr > 0.7) continue;
    cel(ctx, env, () => { ctx.ellipse(ex, 4, 6, 8.5, 0, 0, 7); }, d.skin, d.skinSh, 2, 2.6);
  }
  cel(ctx, env, () => headPath(ctx), d.skin, d.skinSh, 10, 3.4);
  if (!back) {
    ctx.save(); ctx.beginPath(); headPath(ctx); ctx.clip();
    if (e.red > 0.02) { ctx.fillStyle = `rgba(255,50,40,${e.red * 0.38})`; ctx.fillRect(-40, -40, 80, 80); }
    if (e.pale > 0.02) { ctx.fillStyle = `rgba(215,235,255,${e.pale * 0.42})`; ctx.fillRect(-40, -40, 80, 80); }
    ctx.restore();
    face(ctx, d, c, env, fx, tr);
  }
  hairFront(ctx, d, env, sec, c, back, fx);
  if (c.cast.head) bandage(ctx, env, fx);
  if (c.bruise) { ctx.fillStyle = "rgba(95,70,170,.7)"; ctx.beginPath(); ctx.ellipse(fx + 17, 12, 7, 5, 0.4, 0, 7); ctx.fill(); }
  if (c.stars > 0) {
    for (let i = 0; i < 4; i++) {
      const a = env.t * 5 + i * 1.57;
      star(ctx, Math.cos(a) * 30, -50 + Math.sin(a) * 7, 6.5, "#ffd23f");
    }
  }
  ctx.restore();
}

function star(ctx: Ctx, x: number, y: number, r: number, col: string) {
  ctx.fillStyle = col; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r; const a = (i / 10) * 6.283 - 1.57; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
export { star };

function bandage(ctx: Ctx, env: Env, fx: number) {
  ctx.save(); ctx.beginPath(); headPath(ctx); ctx.clip();
  ctx.beginPath(); ctx.moveTo(-34, -20); ctx.quadraticCurveTo(0, -27, 34, -20);
  ctx.strokeStyle = OUT; ctx.lineWidth = 15; ctx.stroke();
  ctx.strokeStyle = "#f7f5ee"; ctx.lineWidth = 11; ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#cfcbc0"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-18, -22); ctx.lineTo(-14, -15); ctx.moveTo(6, -24); ctx.lineTo(10, -17); ctx.stroke();
  // knot tails
  ctx.fillStyle = "#f7f5ee"; ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(30 + fx * 0.2, -19); ctx.lineTo(40, -12 + Math.sin(env.t * 5) * 1.5); ctx.lineTo(36, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30 + fx * 0.2, -19); ctx.lineTo(38, -6 + Math.sin(env.t * 4) * 2); ctx.lineTo(32, -10); ctx.closePath(); ctx.fill(); ctx.stroke();
  // plaster cross on forehead
  ctx.fillStyle = "#f2c9a0";
  ctx.save(); ctx.translate(fx - 12, -36); ctx.rotate(0.5);
  ctx.fillRect(-9, -3, 18, 6); ctx.fillRect(-3, -9, 6, 18); ctx.strokeRect(-9, -3, 18, 6); ctx.restore();
}

function hairBack(ctx: Ctx, d: Design, env: Env, sec: { x: number; y: number }, c: CS) {
  const sx = sec.x * 0.6;
  if (d.hairStyle === "bob") {
    cel(ctx, env, () => {
      ctx.moveTo(-36, 8); ctx.bezierCurveTo(-42, -40, -18, -46, 0, -46); ctx.bezierCurveTo(18, -46, 42, -40, 36, 8);
      ctx.quadraticCurveTo(34 + sx * 0.5, 30, 26 + sx, 30); ctx.lineTo(-26 + sx, 30); ctx.quadraticCurveTo(-34 + sx * 0.5, 30, -36, 8); ctx.closePath();
    }, d.hair, d.hairSh, 8, 3.2);
  }
  if (d.hairStyle === "bun") {
    cel(ctx, env, () => { ctx.arc(-4 + sx * 0.4, -46 + sec.y * 0.3, 13, 0, 7); }, d.hair, d.hairSh, 4, 3);
  }
  void c;
}

function hairFront(ctx: Ctx, d: Design, env: Env, sec: { x: number; y: number }, c: CS, back: boolean, fx: number) {
  const sx = sec.x, sy = sec.y, up = c.hairUp * 10;
  const hr = d.hair, hs = d.hairSh;
  if (back) {
    // back view: hair covers whole head
    const full = d.hairStyle === "bald" ? d.skin : hr;
    cel(ctx, env, () => headPath(ctx), full, d.hairStyle === "bald" ? d.skinSh : hs, 10, 3.4);
    return;
  }
  switch (d.hairStyle) {
    case "quiff":
      cel(ctx, env, () => {
        ctx.moveTo(-31, 0); ctx.bezierCurveTo(-37, -34, -14, -52 - up, 12, -50 - up);
        ctx.bezierCurveTo(32 + sx * 0.8, -60 - up + sy, 46 + sx * 1.2, -42 + sy, 34 + fx * 0.2, -24);
        ctx.bezierCurveTo(26, -32, 14, -24, 4, -28); ctx.bezierCurveTo(-8, -22, -22, -22, -31, 0); ctx.closePath();
      }, hr, hs, 8, 3.2);
      break;
    case "bob":
      cel(ctx, env, () => {
        ctx.moveTo(-34, 6); ctx.bezierCurveTo(-40, -32, -16, -45, 4, -43); ctx.bezierCurveTo(26, -42, 38, -26, 34, 6);
        ctx.quadraticCurveTo(30, -10, 20, -22); ctx.quadraticCurveTo(0, -12, -18, -20); ctx.quadraticCurveTo(-28, -10, -34, 6); ctx.closePath();
      }, hr, hs, 7, 3.2);
      // side locks in front of ears
      for (const sg of [-1, 1]) {
        cel(ctx, env, () => { ctx.moveTo(sg * 31, -6); ctx.quadraticCurveTo(sg * 38 + sx * 0.4, 14, sg * 31 + sx * 0.7, 28); ctx.lineTo(sg * 23 + sx * 0.5, 22); ctx.quadraticCurveTo(sg * 25, 6, sg * 24, -6); ctx.closePath(); }, hr, hs, 4, 2.6);
      }
      // grey streak
      ctx.strokeStyle = d.accent2; ctx.lineWidth = 3.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-10, -42); ctx.quadraticCurveTo(-18, -32, -24, -16); ctx.stroke();
      break;
    case "messy": {
      cel(ctx, env, () => {
        ctx.moveTo(-31, 0); ctx.bezierCurveTo(-36, -30, -22, -40, -14, -40);
        const sp: [number, number][] = [[-22, -52], [-10, -58], [2, -55], [14, -60], [26, -48], [34, -34]];
        let px = -14, py = -40;
        for (let i = 0; i < sp.length; i++) {
          const wob = Math.sin(env.t * 6 + i) * 0.8;
          const tx = sp[i][0] + sx * 0.9 + wob, ty = sp[i][1] - up + sy * 0.5;
          ctx.lineTo((px + tx) / 2, (py + ty) / 2 - 4 + (i % 2) * 5); ctx.lineTo(tx, ty); px = tx; py = ty;
        }
        ctx.lineTo(32, -12); ctx.quadraticCurveTo(24, -26, 6, -26); ctx.quadraticCurveTo(-16, -24, -24, -8); ctx.lineTo(-31, 0); ctx.closePath();
      }, hr, hs, 7, 3.2);
      break;
    }
    case "bun":
      cel(ctx, env, () => {
        ctx.moveTo(-32, 2); ctx.bezierCurveTo(-36, -34, -12, -46, 6, -44); ctx.bezierCurveTo(26, -42, 38, -24, 33, 2);
        ctx.quadraticCurveTo(24, -24, 4, -28); ctx.quadraticCurveTo(-20, -22, -32, 2); ctx.closePath();
      }, hr, hs, 7, 3.2);
      break;
    case "cap":
      cel(ctx, env, () => {
        ctx.moveTo(-32, -8); ctx.bezierCurveTo(-34, -42, -10, -50, 8, -48); ctx.bezierCurveTo(28, -46, 36, -28, 33, -8); ctx.quadraticCurveTo(0, -20, -32, -8); ctx.closePath();
      }, d.accent, shade(d.accent, 0.25), 7, 3.2);
      cel(ctx, env, () => { ctx.moveTo(8, -14); ctx.quadraticCurveTo(38, -22, 48, -10); ctx.quadraticCurveTo(30, -8, 8, -8); ctx.closePath(); }, d.accent, shade(d.accent, 0.3), 3, 3);
      break;
    case "topi":
      cel(ctx, env, () => {
        ctx.moveTo(-31, -6); ctx.bezierCurveTo(-30, -44, -8, -48, 0, -48); ctx.bezierCurveTo(10, -48, 32, -42, 31, -6); ctx.quadraticCurveTo(0, -16, -31, -6); ctx.closePath();
      }, "#f4f1e6", "#cbc6b2", 7, 3.2);
      ctx.strokeStyle = "#b8b29a"; ctx.lineWidth = 1.4;
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 8, -44 + Math.abs(i)); ctx.lineTo(i * 8.4, -14 + Math.abs(i) * 0.4); ctx.stroke(); }
      break;
    default: break;
  }
}

function face(ctx: Ctx, d: Design, c: CS, env: Env, fx: number, tr: number) {
  const e = c.emo, t = env.t;
  const trm = e.tremble * Math.sin(t * 47) * 1.1;
  const spread = 12 * (1 - Math.abs(tr) * 0.22);
  const eyeY = -2;
  // cheeks: blush + cheek lift lines
  if (e.blush > 0.02) {
    ctx.fillStyle = `rgba(255,95,120,${e.blush * 0.55})`;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + s * (spread + 6), 11, 7.5, 4.6, 0, 0, 7); ctx.fill(); }
  }
  // eyes
  const eyes: [number, number, number, number, number][] = [
    [fx - spread * (tr > 0.3 ? 0.75 : 1), e.eyeL, e.browL, -1, 0], [fx + spread * (tr > 0.3 ? 1.1 : 1), e.eyeR, e.browR, 1, 1],
  ];
  const [llx, lly] = lightLocal(ctx, env);
  for (const [ex, open0, brow, side] of eyes) {
    const hp = clamp(open0 * (1 - c.blink) * (1 - e.happy * 0.92), 0, 1.5);
    const rx = 8.2 * (1 - Math.abs(tr) * 0.08), ry = 9.2 * hp;
    const lidCover = clamp(e.lid + (1 - open0) * 0.0, 0, 0.9);
    if (ry > 0.9) {
      ctx.save();
      ctx.beginPath(); ctx.ellipse(ex, eyeY, rx, ry, 0, 0, 7); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.clip();
      // pupil / iris
      const px = ex + e.gx * 3.6 + tr * 2.5 + (e.tremble ? trm * 0.5 : 0), py = eyeY + e.gy * 3.4;
      ctx.fillStyle = "#2a1a14"; ctx.beginPath(); ctx.arc(px, py, 5.4 * Math.min(e.pupil, 1.25), 0, 7); ctx.fill();
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(px, py, 3.1 * e.pupil, 0, 7); ctx.fill();
      // catchlight follows the scene light; dims when hope dies (sad), sparkles in joy
      const sparkle = clamp(1 - e.wet * 0.0 - Math.max(0, -e.smile) * 0.35 - Math.max(0, e.tilt < 0 ? -e.tilt : 0) * 0.15, 0.3, 1);
      ctx.fillStyle = `rgba(255,255,255,${0.95 * sparkle})`; ctx.beginPath(); ctx.arc(px + llx * 2.2, py + lly * 2.2 - 0.5, 1.9 + e.wet * 0.8, 0, 7); ctx.fill();
      if (e.happy > 0.2 || e.wet > 0.3) { ctx.beginPath(); ctx.arc(px - llx * 2, py - lly * 2 + 1, 1, 0, 7); ctx.fill(); }
      // eyelid cover (anger / sadness / sleepy) with slanted line
      const cover = lidCover * ry * 2;
      const inner = side === -1 ? 1 : -1;
      const base = eyeY - ry + cover;
      ctx.fillStyle = d.skin;
      ctx.beginPath();
      ctx.moveTo(ex - 14, eyeY - ry - 6); ctx.lineTo(ex + 14, eyeY - ry - 6);
      ctx.lineTo(ex + 14, base + (inner === 1 ? e.tilt * 5.5 : -e.tilt * 3.2) );
      ctx.lineTo(ex - 14, base + (inner === -1 ? e.tilt * 5.5 : -e.tilt * 3.2));
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = OUT; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(ex - 10, base + (inner === -1 ? e.tilt * 5.5 : -e.tilt * 3.2)); ctx.lineTo(ex + 10, base + (inner === 1 ? e.tilt * 5.5 : -e.tilt * 3.2)); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(ex, eyeY, rx, ry, 0, 0, 7); ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.stroke();
      if (e.wet > 0.2) { // wet shine line along lower lid
        ctx.strokeStyle = `rgba(140,215,255,${e.wet * 0.85})`; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(ex, eyeY, rx - 1, ry - 1, 0, 0.35, Math.PI - 0.35); ctx.stroke();
      }
    } else {
      // closed eye: lash line
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ex - rx, eyeY + 1); ctx.quadraticCurveTo(ex, eyeY + 4.5 - e.happy * 0, ex + rx, eyeY + 1); ctx.stroke();
    }
    if (e.happy > 0.05) { // smiling-eye arc
      ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.globalAlpha = clamp(e.happy * 1.4, 0, 1);
      ctx.beginPath(); ctx.moveTo(ex - rx, eyeY + 3); ctx.quadraticCurveTo(ex, eyeY - 10 * e.happy - 1, ex + rx, eyeY + 3); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (d.glasses) {
      ctx.strokeStyle = "#2a2230"; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(ex, eyeY, 12.5, 0, 7); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(ex, eyeY, 9.5, 3.6, 4.5); ctx.stroke();
    }
    // tears
    if (e.tears > 0.05) {
      const ph = frac(t * 0.9 + (side > 0 ? 0.4 : 0));
      ctx.strokeStyle = `rgba(120,200,255,${0.9 * e.tears})`; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ex - side * 1, eyeY + 8); ctx.lineTo(ex - side * 1.5, eyeY + 8 + 22 * e.tears * Math.min(1, ph * 3)); ctx.stroke();
      ctx.fillStyle = `rgba(120,200,255,${0.95 * e.tears})`; ctx.strokeStyle = OUT; ctx.lineWidth = 1.2;
      const dy = eyeY + 12 + ph * 46;
      ctx.beginPath(); ctx.ellipse(ex - side * 2, dy, 2.8, 3.8, 0, 0, 7); ctx.fill();
    }
  }
  if (d.glasses) { ctx.strokeStyle = "#2a2230"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(eyes[0][0] + 12, eyeY); ctx.lineTo(eyes[1][0] - 12, eyeY); ctx.stroke(); }
  // shades (host)
  if (d.shades) {
    const off = c.shades * 15;
    ctx.save(); ctx.translate(0, off); ctx.rotate(c.shades * 0.05);
    for (const [ex] of eyes) {
      cel(ctx, env, () => { ctx.roundRect(ex - 12, eyeY - 8, 24, 17, 6); }, "#14121c", "#0a0910", 5, 2.6);
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ex - 6, eyeY - 3); ctx.lineTo(ex - 1, eyeY - 5.5); ctx.stroke();
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(eyes[0][0] + 12, eyeY - 2); ctx.lineTo(eyes[1][0] - 12, eyeY - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(eyes[0][0] - 12, eyeY - 3); ctx.lineTo(-32, eyeY - 3); ctx.stroke();
    ctx.restore();
  }
  // cheek lift arcs (a real smile reaches the eyes)
  if (e.cheek > 0.15) {
    ctx.strokeStyle = `rgba(29,21,48,${0.55 * e.cheek})`; ctx.lineWidth = 1.8;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(fx + s * (spread + 2), 8, 5.5, s > 0 ? 0.2 : 1.9, s > 0 ? 1.2 : 2.9); ctx.stroke(); }
  }
  // brows
  const bw = 4.6;
  ctx.strokeStyle = d.kind === "apa" ? d.hairSh : d.hair; ctx.lineWidth = bw; ctx.lineCap = "round";
  const bshake = e.tremble * Math.sin(t * 41) * 0.7;
  for (const [ex, , brow, side] of eyes) {
    const by = -17 - brow * 8 + bshake;
    const innerX = ex - side * -0 + (side === -1 ? 9 : -9) + (side === -1 ? 0 : 0);
    const outerX = ex + side * 11;
    const yIn = by + e.tilt * 6.5 - (d.glasses ? 3 : 0);
    const yOut = by - e.tilt * 3 - (d.glasses ? 3 : 0);
    ctx.beginPath(); ctx.moveTo(outerX, yOut + 1.5); ctx.quadraticCurveTo((outerX + innerX) / 2, Math.min(yIn, yOut) - 3.2 + (e.tilt > 0.3 ? 2.4 : 0), innerX, yIn); ctx.stroke();
  }
  // nose
  const nx = fx * 1.25 + tr * 3;
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(nx - 1, 0); ctx.quadraticCurveTo(nx + 5 + tr * 2, 9, nx - 2, 10.5); ctx.stroke();
  if (e.nose > 0.1) {
    ctx.lineWidth = 1.8; ctx.globalAlpha = clamp(e.nose, 0, 1);
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(nx - 6, 0 - i * 2.6); ctx.lineTo(nx + 6, -1 - i * 2.6); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(nx - 3, 11, 2 + e.nose, 1.4 + e.nose * 0.5, 0, 0, 7); ctx.fill();
  }
  // mouth
  mouth(ctx, d, e, fx, trm, t);
  if (e.vein > 0.1) {
    ctx.strokeStyle = "#e0262e"; ctx.lineWidth = 2.6; const p = 1 + 0.22 * Math.sin(t * 14);
    const vx = fx + 21, vy = -25;
    ctx.beginPath(); ctx.moveTo(vx - 5 * p, vy - 4 * p); ctx.quadraticCurveTo(vx, vy - 1, vx - 5 * p, vy + 3 * p); ctx.moveTo(vx + 1 * p, vy - 5 * p); ctx.quadraticCurveTo(vx - 2, vy - 1, vx + 5 * p, vy + 2 * p); ctx.stroke();
  }
  if (e.sweat > 0.1) {
    for (let i = 0; i < 3; i++) {
      const ph = frac(t * 1.7 + i * 0.37);
      const x = -34 + i * 34 + (i === 1 ? 4 : 0), y = -22 - ph * 18 + (i === 1 ? -14 : 4);
      ctx.save(); ctx.globalAlpha = (1 - ph) * e.sweat; ctx.translate(x, y); ctx.fillStyle = "#8fd8ff"; ctx.strokeStyle = OUT; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.quadraticCurveTo(6, 1, 0, 5); ctx.quadraticCurveTo(-6, 1, 0, -7); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
}

function mouth(ctx: Ctx, d: Design, e: Emo, fx: number, trm: number, t: number) {
  const mx = fx * 1.1, my = 21;
  const hw = lerp(7, 14.5, clamp(e.wide, 0, 1.2)) * lerp(1, 0.55, e.round);
  const sm = e.smile;
  const cl = my - sm * (1 - 0.55 * e.asym) * 6 + trm;
  const cr = my - sm * (1 + 0.65 * e.asym) * 6 - trm * 0.6;
  const o = clamp(e.open, 0, 1.2);
  const mid = my + sm * 4.5;
  const avg = (cl + cr) / 2;
  const tY = mid - o * 3.2, bY = mid + o * 13 * (1 + e.round * 0.3);
  const xl = mx - hw, xr = mx + hw + e.asym * 1.5;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (o > 0.06) {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(xl, cl); ctx.quadraticCurveTo(mx, 2 * tY - avg, xr, cr); ctx.quadraticCurveTo(mx, 2 * bY - avg, xl, cl); ctx.closePath();
    ctx.fillStyle = "#5a1722"; ctx.fill(); ctx.clip();
    if (e.teeth > 0.05) { ctx.fillStyle = "#fff"; ctx.fillRect(xl - 2, tY - 6, hw * 2 + 6, 5 + e.teeth * 6 + o * 2); }
    if (e.teeth > 0.75 && o > 0.55) ctx.fillRect(xl, bY - 5, hw * 2, 6);
    ctx.fillStyle = "#ff7a8a"; ctx.beginPath(); ctx.ellipse(mx + 1, bY, hw * 0.6, 4.5 + e.tongue * 3 + o * 2, 0, 0, 7); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(xl, cl); ctx.quadraticCurveTo(mx, 2 * tY - avg, xr, cr); ctx.quadraticCurveTo(mx, 2 * bY - avg, xl, cl); ctx.closePath();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.6; ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(xl, cl); ctx.quadraticCurveTo(mx, 2 * mid - avg, xr, cr);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    if (e.teeth > 0.3) { ctx.fillStyle = "#fff"; ctx.fillRect(xl + 2, mid - 2, hw * 2 - 4, 4); ctx.strokeRect(xl + 2, mid - 2, hw * 2 - 4, 4); }
  }
  if (d.moustache) {
    ctx.fillStyle = d.hair; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
    const my2 = my - 8 - o * 1.5;
    ctx.beginPath(); ctx.moveTo(mx, my2 - 1); ctx.quadraticCurveTo(mx + 9, my2 - 6, mx + 17, my2 + 1); ctx.quadraticCurveTo(mx + 10, my2 + 3, mx, my2 + 2.5);
    ctx.quadraticCurveTo(mx - 10, my2 + 3, mx - 17, my2 + 1); ctx.quadraticCurveTo(mx - 9, my2 - 6, mx, my2 - 1); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (d.kind === "karmi") { // thin patchy moustache
    ctx.strokeStyle = d.hair; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(mx - 10, my - 8); ctx.quadraticCurveTo(mx, my - 11, mx + 10, my - 8); ctx.stroke();
  }
  void t;
}
