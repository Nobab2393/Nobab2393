// Jointed 2D cel-shaded human rig: FK arms, IK legs (planted feet), full face acting.
import { Ctx, Env, OUT, W, blob, clamp, groundShadow, lerp, limb, mix, poly, shade, lite, sstep, rrect, fract, noise } from "./core";
import { Face, NEUTRAL } from "./face";

export type HairStyle = "swoop" | "balding" | "short" | "bald" | "topi" | "long" | "bun" | "covered" | "crop";
export type TopStyle = "jacket" | "suit" | "shirt" | "panjabi" | "saree" | "uniform" | "tee";
export interface HumanSpec {
  id: string;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  top: string;
  top2: string;
  topStyle: TopStyle;
  sleeve: number; // 0 short, 1 long
  bottom: string;
  bottomStyle: "pants" | "lungi" | "saree" | "shorts";
  shoes: string;
  glasses?: "round" | "thick";
  mustache?: string;
  beard?: string;
  tie?: string;
  chain?: boolean;
  H: number;
  B: number;
  seed: number;
  eye?: string;
}
export type Hand = "open" | "fist" | "point" | "flat" | "grip" | "thumb" | "relax";
export interface ArmCmd {
  a?: [number, number];
  t?: [number, number];
  hand?: Hand;
}
export interface Foot {
  x: number;
  lift: number;
  ang?: number;
}
export interface Pose {
  x: number;
  y: number;
  s?: number;
  flip?: number;
  hipDrop?: number;
  lean?: number;
  turn?: number;
  tilt?: number;
  nod?: number;
  look?: number;
  A?: ArmCmd;
  B?: ArmCmd;
  fA?: Foot;
  fB?: Foot;
  hip?: number;
  sq?: number;
  hairD?: [number, number];
  clothD?: [number, number];
  back?: boolean;
  shades?: number;
  lift?: number;
  rot?: number;
  noShadow?: boolean;
  lensFx?: (ctx: Ctx) => void;
  chew?: number;
}
export interface Held {
  A?: (ctx: Ctx, flip: number, s: number, ang: number) => void;
  B?: (ctx: Ctx, flip: number, s: number, ang: number) => void;
}
export interface Skel {
  handA: [number, number];
  handB: [number, number];
  head: [number, number];
  hip: [number, number];
}

const L = { thigh: 92, shin: 92, torso: 150, neck: 12, ua: 68, fa: 62, rx: 62, ry: 66 };
export const HUMAN_H = 520;

function ik(sx: number, sy: number, tx: number, ty: number, l1: number, l2: number, sign: number): [number, number, number, number] {
  const dx = tx - sx,
    dy = ty - sy;
  let d = Math.hypot(dx, dy) || 0.001;
  const mx = (l1 + l2) * 0.998;
  if (d > mx) {
    tx = sx + (dx / d) * mx;
    ty = sy + (dy / d) * mx;
    d = mx;
  }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = (tx - sx) / d,
    uy = (ty - sy) / d;
  return [sx + ux * a - uy * sign * h, sy + uy * a + ux * sign * h, tx, ty];
}

/** convert a world point into the character's local space (for IK targets) */
export function toLocal(spec: HumanSpec, p: Pose, wx: number, wy: number): [number, number] {
  const s = (p.s ?? 1) * spec.H;
  return [((wx - p.x) * (p.flip ?? 1)) / s, (wy - p.y) / s];
}

// ----------------------------------------------------------------- gait
export type GaitKind = "walk" | "run" | "sneak" | "sad" | "strut" | "angry" | "carry";
interface GaitP { stride: number; duty: number; lift: number; bob: number; arm: number; elbow: number; lean: number; turn: number; crouch: number; head: number }
const GAITS: Record<GaitKind, GaitP> = {
  walk: { stride: 200, duty: 0.6, lift: 30, bob: 9, arm: 0.55, elbow: 0.25, lean: 0.05, turn: 0.82, crouch: 6, head: 0.03 },
  run: { stride: 350, duty: 0.38, lift: 70, bob: 26, arm: 1.0, elbow: 1.5, lean: 0.3, turn: 0.9, crouch: 20, head: 0.04 },
  sneak: { stride: 130, duty: 0.7, lift: 22, bob: 5, arm: 0.2, elbow: 0.9, lean: 0.2, turn: 0.8, crouch: 46, head: 0.02 },
  sad: { stride: 160, duty: 0.66, lift: 14, bob: 5, arm: 0.2, elbow: 0.12, lean: 0.18, turn: 0.82, crouch: 6, head: 0.01 },
  strut: { stride: 220, duty: 0.58, lift: 32, bob: 8, arm: 0.5, elbow: 0.45, lean: -0.04, turn: 0.78, crouch: 4, head: 0.025 },
  angry: { stride: 185, duty: 0.55, lift: 34, bob: 11, arm: 0.85, elbow: 0.9, lean: 0.12, turn: 0.82, crouch: 8, head: 0.04 },
  carry: { stride: 170, duty: 0.64, lift: 18, bob: 6, arm: 0.1, elbow: 0.2, lean: -0.06, turn: 0.8, crouch: 12, head: 0.015 },
};
function footAt(u: number, g: GaitP): Foot {
  const a = (g.stride * g.duty) / 2;
  if (u < g.duty) {
    const s = u / g.duty;
    return { x: a * (1 - 2 * s), lift: 0, ang: s < 0.18 ? -0.22 : s > 0.8 ? 0.4 * (s - 0.8) * 5 : 0 };
  }
  const s = (u - g.duty) / (1 - g.duty);
  return { x: -a + 2 * a * sstep(s), lift: g.lift * Math.pow(Math.sin(Math.PI * s), 0.85), ang: lerp(0.45, -0.2, s) };
}
/** Walk/run cycle driven by DISTANCE travelled => feet are planted while the body moves (no skating). */
export function gait(dist: number, kind: GaitKind = "walk"): Partial<Pose> {
  const g = GAITS[kind];
  const u = dist / g.stride;
  const uA = fract(u),
    uB = fract(u + 0.5);
  const fA = footAt(uA, g),
    fB = footAt(uB, g);
  const a = (g.stride * g.duty) / 2;
  const f = g.duty < 0.5 ? (g.duty + 0.5) / 2 : g.duty / 2;
  const drop = g.crouch + g.bob * 0.5 * (1 - Math.cos(4 * Math.PI * (uA - f)));
  const swA = -(fA.x / a) * g.arm;
  const swB = -(fB.x / a) * g.arm;
  const eA = g.elbow * (0.7 + 0.3 * (-fA.x / a)) + 0.1;
  const eB = g.elbow * (0.7 + 0.3 * (-fB.x / a)) + 0.1;
  return {
    fA, fB, hipDrop: drop, lean: g.lean, turn: g.turn,
    hip: Math.sin(2 * Math.PI * uA) * 3,
    nod: Math.sin(4 * Math.PI * uA) * 0.15,
    tilt: Math.sin(2 * Math.PI * uA) * g.head,
    A: { a: [swA, Math.max(0.1, eA)], hand: kind === "run" ? "fist" : "relax" },
    B: { a: [swB, Math.max(0.1, eB)], hand: kind === "run" ? "fist" : "relax" },
    lift: kind === "run" ? Math.min(fA.lift, fB.lift) * 0.8 : 0,
  };
}
/** alive idle: breathing sway, weight shift foot to foot, arms relaxed */
export function idle(t: number, seed = 0): Partial<Pose> {
  const w = noise(t * 0.35 + seed * 7);
  const sh = w * 9;
  return {
    hip: sh, lean: Math.sin(t * 0.9 + seed) * 0.012, turn: 0, hipDrop: 2 + Math.max(0, -w) * 3,
    tilt: Math.sin(t * 0.7 + seed * 2) * 0.025, nod: Math.sin(t * 0.5 + seed) * 0.1,
    fA: { x: 4 + Math.max(0, w) * 6, lift: 0 }, fB: { x: -4 - Math.max(0, -w) * 6, lift: 0 },
    A: { a: [0.07 + Math.sin(t * 1.1 + seed) * 0.02, 0.2], hand: "relax" },
    B: { a: [0.07 + Math.sin(t * 1.0 + seed + 1) * 0.02, 0.2], hand: "relax" },
  };
}

// ----------------------------------------------------------------- drawing
function drawHand(ctx: Ctx, kind: Hand, x: number, y: number, th: number, skin: string, ld: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-th);
  const sh = shade(skin, 0.3);
  const finger = (x1: number, y1: number, x2: number, y2: number, w = 9) => limb(ctx, x1, y1, x2, y2, w, skin, ld, 3);
  if (kind === "fist" || kind === "grip" || kind === "thumb" || kind === "point") {
    blob(ctx, 0, 14, 17, 15, skin, OUT, 4);
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(ld * 6, 16, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    blob(ctx, 0, 14, 17, 15, "rgba(0,0,0,0)", OUT, 4);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 7, 24);
      ctx.lineTo(i * 7, 30);
      ctx.stroke();
    }
    if (kind === "point") finger(4, 20, 4, 56, 10);
    if (kind === "thumb") finger(-13, 12, -16, -12, 10);
    if (kind === "grip") finger(-12, 14, -4, 28, 9);
  } else {
    blob(ctx, 0, 14, 16, 14, skin, OUT, 4);
    const len = kind === "flat" ? 26 : 17;
    const sp = kind === "flat" ? 4 : 8;
    for (let i = 0; i < 4; i++) finger(-12 + i * 8, 22, -12 + i * 8 + (i - 1.5) * (sp - 4) * 0.4, 22 + len, 8);
    finger(-14, 12, -24, kind === "flat" ? 20 : 26, 9);
  }
  ctx.restore();
}

function shoe(ctx: Ctx, x: number, y: number, ang: number, turn: number, col: string, ld: number, spec: HumanSpec) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const toe = lerp(14, 46, turn);
  ctx.beginPath();
  ctx.moveTo(-14, -16);
  ctx.lineTo(8, -18);
  ctx.quadraticCurveTo(toe * 0.8, -10, toe, 4);
  ctx.quadraticCurveTo(toe + 2, 14, toe - 8, 14);
  ctx.lineTo(-16, 14);
  ctx.quadraticCurveTo(-22, 0, -14, -16);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = shade(col, 0.3);
  ctx.fillRect(ld > 0 ? 4 : -40, -30, 90, 30);
  ctx.fillStyle = spec.id === "ifat" ? "#f2f2f2" : shade(col, 0.5);
  ctx.fillRect(-30, 8, 100, 8); // sole
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.restore();
}

export function drawHuman(ctx: Ctx, spec: HumanSpec, p: Pose, face: Face, env: Env, t: number, held?: Held): Skel {
  const flip = p.flip ?? 1;
  const sc = (p.s ?? 1) * spec.H;
  const ld = env.ld * flip;
  const turn = clamp(p.turn ?? 0, 0, 1);
  const cT = Math.cos((turn * Math.PI) / 2);
  const B = spec.B;
  const sW = 52 * B,
    wW = 40 * B,
    hipSep = 36 * B;
  const lean = p.lean ?? 0;
  const breath = Math.sin(t * 2.3 + spec.seed) * 0.5 + 0.5;
  const T = L.torso * (1 + breath * 0.012);
  const hipH = 190 - (p.hipDrop ?? 0);
  const hip: [number, number] = [p.hip ?? 0, -hipH];
  const up: [number, number] = [Math.sin(lean), -Math.cos(lean)];
  const rt: [number, number] = [Math.cos(lean), Math.sin(lean)];
  const S: [number, number] = [hip[0] + up[0] * T, hip[1] + up[1] * T - breath * 2];
  const sgnB = lerp(-1, 1, sstep((turn - 0.3) / 0.4));
  const shA: [number, number] = [S[0] + rt[0] * (sW * cT + 4) - up[0] * 13, S[1] + rt[1] * (sW * cT + 4) - up[1] * 13];
  const shB: [number, number] = [S[0] - rt[0] * (sW * cT + 4) - up[0] * 13, S[1] - rt[1] * (sW * cT + 4) - up[1] * 13];
  const skin = mix(mix(spec.skin, "#e8e2c8", face.pale * 0.5), "#e0453b", clamp(face.red) * 0.5);
  const sleeveCol = spec.top;

  // ---- arms
  const arm = (cmd: ArmCmd | undefined, sh: [number, number], sg: number, side: number) => {
    const c = cmd ?? { a: [0.07, 0.2] };
    const hand = c.hand ?? "relax";
    let el: [number, number], wr: [number, number], th: number;
    if (c.t) {
      const r = ik(sh[0], sh[1], c.t[0], c.t[1], L.ua, L.fa, sg);
      el = [r[0], r[1]];
      wr = [r[2], r[3]];
      th = Math.atan2(wr[0] - el[0], wr[1] - el[1]);
    } else {
      const [a1, a2] = c.a ?? [0.07, 0.2];
      const A1 = a1 * sg,
        A2 = a2 * sg;
      el = [sh[0] + Math.sin(A1) * L.ua, sh[1] + Math.cos(A1) * L.ua];
      wr = [el[0] + Math.sin(A1 + A2) * L.fa, el[1] + Math.cos(A1 + A2) * L.fa];
      th = A1 + A2;
    }
    return { sh, el, wr, th, hand, side };
  };
  const armA = arm(p.A, shA, 1, 1);
  const armB = arm(p.B, shB, sgnB, -1);
  const drawArm = (a: ReturnType<typeof arm>, which: "A" | "B") => {
    const sleeveEnd = spec.sleeve >= 1 ? a.wr : [lerp(a.sh[0], a.el[0], 0.9), lerp(a.sh[1], a.el[1], 0.9)];
    limb(ctx, a.el[0], a.el[1], a.wr[0], a.wr[1], 24, spec.sleeve >= 1 ? sleeveCol : skin, ld, 4);
    if (spec.sleeve >= 1 && spec.topStyle === "jacket") {
      limb(ctx, a.wr[0] - Math.sin(a.th) * 8, a.wr[1] - Math.cos(a.th) * 8, a.wr[0], a.wr[1], 25, "#fafafa", ld, 4);
    }
    limb(ctx, a.sh[0], a.sh[1], a.el[0], a.el[1], 27, sleeveCol, ld, 4);
    void sleeveEnd;
    const hx = a.wr[0] + Math.sin(a.th) * 10,
      hy = a.wr[1] + Math.cos(a.th) * 10;
    const hf = held?.[which];
    if (hf) {
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(flip, 1);
      hf(ctx, flip, 1, a.th);
      ctx.restore();
    }
    drawHand(ctx, a.hand, hx, hy, a.th, skin, ld);
  };

  // ---- legs
  const mkLeg = (f: Foot | undefined, side: number) => {
    const ff = f ?? { x: side * 4, lift: 0 };
    const hx = hip[0] + side * (hipSep / 2) * cT;
    const tx = hx + ff.x;
    const ty = -ff.lift - 17;
    const r = ik(hx, hip[1], tx, ty, L.thigh, L.shin, -1);
    return { hx, k: [r[0], r[1]] as [number, number], a: [r[2], r[3]] as [number, number], ang: ff.ang ?? 0 };
  };
  const legA = mkLeg(p.fA, 1),
    legB = mkLeg(p.fB, -1);
  const drawLeg = (l: ReturnType<typeof mkLeg>) => {
    limb(ctx, l.hx, hip[1], l.k[0], l.k[1], 33, spec.bottomStyle === "shorts" ? skin : spec.bottom, ld, 4);
    limb(ctx, l.k[0], l.k[1], l.a[0], l.a[1], 28, spec.bottomStyle === "shorts" || spec.bottomStyle === "lungi" ? skin : spec.bottom, ld, 4);
    shoe(ctx, l.a[0], l.a[1] + 17, l.ang, turn, spec.shoes, ld, spec);
  };

  // ---- head placement
  const hAng = lean * 0.35 + (p.tilt ?? 0) + face.roll;
  const nk = L.neck + L.ry * 0.82;
  const headC: [number, number] = [S[0] + Math.sin(hAng) * nk + (p.look ?? 0) * 3, S[1] - Math.cos(hAng) * nk + face.headY * 0.5 + (p.nod ?? 0) * 4];

  // ---- world transform
  const lift = p.lift ?? 0;
  if (!p.noShadow) groundShadow(ctx, p.x, p.y, 48 * B * sc, HUMAN_H * sc, env, lift, 0.3);
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.rot) ctx.rotate(p.rot * flip);
  const sq = p.sq ?? 1;
  ctx.scale(flip * sc * (1 + (1 - sq) * 0.45), sc * sq);

  drawLeg(legB);
  drawLeg(legA);
  garment(ctx, spec, hip, legA, legB, p, ld, hipH, wW);
  limb(ctx, S[0], S[1], headC[0], headC[1], 24, skin, ld, 4); // neck
  if (!p.back) drawArm(armB, "B");
  else drawArm(armB, "B");

  // ---- torso
  ctx.save();
  ctx.translate(hip[0], hip[1]);
  ctx.rotate(lean);
  torso(ctx, spec, T, wW, sW * (0.55 + 0.45 * cT), ld, p, t, skin, turn);
  ctx.restore();

  // ---- head
  ctx.save();
  ctx.translate(headC[0], headC[1]);
  ctx.rotate(hAng);
  drawHead(ctx, spec, face, p, ld, t, skin, turn);
  ctx.restore();
  drawArm(armA, "A");
  ctx.restore();

  const toW = (x: number, y: number): [number, number] => [p.x + x * sc * flip, p.y + y * sc];
  return {
    handA: toW(armA.wr[0] + Math.sin(armA.th) * 20, armA.wr[1] + Math.cos(armA.th) * 20),
    handB: toW(armB.wr[0] + Math.sin(armB.th) * 20, armB.wr[1] + Math.cos(armB.th) * 20),
    head: toW(headC[0], headC[1]),
    hip: toW(hip[0], hip[1]),
  };
}

function garment(ctx: Ctx, spec: HumanSpec, hip: [number, number], la: { k: number[]; a: number[] }, lb: { k: number[]; a: number[] }, p: Pose, ld: number, hipH: number, wW: number) {
  const st = spec.bottomStyle;
  const ts = spec.topStyle;
  if (st !== "lungi" && st !== "saree" && ts !== "panjabi" && ts !== "saree") return;
  const col = ts === "panjabi" ? spec.top : spec.bottom;
  const lenF = ts === "panjabi" ? 0.62 : 0.9;
  const hem = -hipH * (1 - lenF) - 10;
  const xs = [la.k[0], lb.k[0], la.a[0], lb.a[0]];
  const l = Math.min(-wW - 6, Math.min(...xs) - 30),
    r = Math.max(wW + 6, Math.max(...xs) + 30);
  const dx = (p.clothD?.[0] ?? 0) * 0.5;
  ctx.beginPath();
  ctx.moveTo(hip[0] - wW, hip[1] - 6);
  ctx.quadraticCurveTo(l - 6, hip[1] + (hem - hip[1]) * 0.5, l + dx, hem);
  ctx.quadraticCurveTo((l + r) / 2 + dx, hem + 12 + Math.sin(dx * 0.2) * 6, r + dx, hem);
  ctx.quadraticCurveTo(r + 6, hip[1] + (hem - hip[1]) * 0.5, hip[0] + wW, hip[1] - 6);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = shade(col, 0.28);
  ctx.fillRect(ld > 0 ? hip[0] + 6 : -400, hip[1] - 20, 400, 400);
  if (st === "lungi" && ts !== "panjabi") {
    ctx.strokeStyle = shade(col, 0.45);
    ctx.lineWidth = 4;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(l + (i + 6) * ((r - l) / 12), hip[1]);
      ctx.lineTo(l + (i + 6) * ((r - l) / 12) + dx, hem + 20);
      ctx.stroke();
    }
    ctx.strokeStyle = lite(col, 0.5);
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.moveTo(l, hip[1] + 40 + j * 30);
      ctx.lineTo(r, hip[1] + 40 + j * 30);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(hip[0] - wW, hip[1] - 6);
  ctx.quadraticCurveTo(l - 6, hip[1] + (hem - hip[1]) * 0.5, l + dx, hem);
  ctx.quadraticCurveTo((l + r) / 2 + dx, hem + 12, r + dx, hem);
  ctx.quadraticCurveTo(r + 6, hip[1] + (hem - hip[1]) * 0.5, hip[0] + wW, hip[1] - 6);
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
}

function torso(ctx: Ctx, spec: HumanSpec, T: number, wW: number, sW: number, ld: number, p: Pose, t: number, skin: string, turn: number) {
  const belly = spec.B > 1.05 ? (spec.B - 1) * 60 : 0;
  const col = spec.top;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-wW, 6);
    ctx.quadraticCurveTo(-wW - 6 - belly * 0.3, -T * 0.45, -sW, -T + 16);
    ctx.quadraticCurveTo(-sW, -T + 2, -sW * 0.45, -T);
    ctx.lineTo(sW * 0.45, -T);
    ctx.quadraticCurveTo(sW, -T + 2, sW, -T + 16);
    ctx.quadraticCurveTo(wW + 6 + belly, -T * 0.4, wW, 6);
    ctx.quadraticCurveTo(0, 16 + belly * 0.1, -wW, 6);
    ctx.closePath();
  };
  path();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // ONE hard shadow shape (side away from light) + soft-less fold
  ctx.fillStyle = shade(col, 0.3);
  if (ld > 0) ctx.fillRect(wW * 0.15, -T - 20, 200, T + 60);
  else ctx.fillRect(-200 - wW * 0.15, -T - 20, 200, T + 60);
  const cx = (p.clothD?.[0] ?? 0) * 0.3;
  switch (spec.topStyle) {
    case "jacket": {
      poly(ctx, [[-22 + cx, -T], [22 + cx, -T], [14, -T * 0.3], [-14, -T * 0.3]], spec.top2, OUT, 4);
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, -T * 0.3);
      ctx.lineTo(-20, 8);
      ctx.moveTo(18, -T * 0.3);
      ctx.lineTo(20, 8);
      ctx.stroke();
      ctx.fillStyle = "#fafafa";
      ctx.fillRect(-wW, -T * 0.62, wW * 2, 9);
      break;
    }
    case "suit": {
      poly(ctx, [[-16, -T], [16, -T], [8, -T * 0.4], [-8, -T * 0.4]], "#f6f6fb", OUT, 4);
      if (spec.tie) {
        poly(ctx, [[-6, -T + 8], [6, -T + 8], [10, -T * 0.4], [0, -T * 0.25], [-10, -T * 0.4]], spec.tie, OUT, 3);
      }
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, -T + 2);
      ctx.lineTo(-10, -T * 0.4);
      ctx.lineTo(-24, -T * 0.2);
      ctx.moveTo(18, -T + 2);
      ctx.lineTo(10, -T * 0.4);
      ctx.lineTo(24, -T * 0.2);
      ctx.stroke();
      break;
    }
    case "uniform": {
      ctx.fillStyle = spec.top2;
      ctx.fillRect(-sW, -T + 12, 20, 10);
      ctx.fillRect(sW - 20, -T + 12, 20, 10);
      ctx.fillStyle = "#6b4a2b";
      ctx.fillRect(-wW, -T * 0.35, wW * 2, 8);
      break;
    }
    case "tee": {
      blob(ctx, 0, -T * 0.55, 18, 18, spec.top2, OUT, 3);
      break;
    }
    case "saree": {
      ctx.fillStyle = spec.top2;
      ctx.beginPath();
      ctx.moveTo(-sW, -T + 14);
      ctx.lineTo(-sW * 0.1, -T);
      ctx.lineTo(wW + 20, 12);
      ctx.lineTo(wW - 10, 12);
      ctx.lineTo(-sW * 0.35, -T * 0.3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default: {
      ctx.strokeStyle = shade(col, 0.45);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -T + 14);
      ctx.lineTo(0, 6);
      ctx.stroke();
      for (let i = 0; i < 4; i++) blob(ctx, 0, -T * 0.7 + i * 30, 3, 3, "#fff", null);
      if (spec.topStyle === "panjabi") {
        ctx.fillStyle = spec.top2;
        ctx.fillRect(-4, -T + 14, 8, T * 0.55);
      }
    }
  }
  ctx.restore();
  path();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  // collar (neck opening)
  if (spec.topStyle === "shirt" || spec.topStyle === "uniform" || spec.topStyle === "suit") {
    poly(ctx, [[-20, -T + 2], [-6, -T + 20], [0, -T + 6]], spec.topStyle === "suit" ? "#f6f6fb" : lite(col, 0.35), OUT, 3);
    poly(ctx, [[20, -T + 2], [6, -T + 20], [0, -T + 6]], spec.topStyle === "suit" ? "#f6f6fb" : lite(col, 0.35), OUT, 3);
  }
  if (spec.chain) {
    const dx = p.clothD?.[0] ?? 0;
    ctx.strokeStyle = "#f6c342";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, -T + 2);
    ctx.quadraticCurveTo(dx * 0.4, -T * 0.55, 18, -T + 2);
    ctx.stroke();
    blob(ctx, dx * 0.3, -T * 0.55 + (p.clothD?.[1] ?? 0) * 0.3, 8, 8, "#f6c342", OUT, 3);
  }
  void skin;
  void turn;
  void t;
}

// ---------------------------------------------------------------- head & face
function hairPath(ctx: Ctx, st: HairStyle, hx: number, hy: number) {
  ctx.beginPath();
  if (st === "swoop") {
    ctx.moveTo(-68, -4);
    ctx.bezierCurveTo(-76, -64, -44, -98, 0, -98);
    ctx.bezierCurveTo(30 + hx, -118 + hy, 58 + hx * 1.4, -112 + hy, 66 + hx * 1.6, -96 + hy * 1.2);
    ctx.bezierCurveTo(76, -80, 78, -40, 70, -4);
    ctx.bezierCurveTo(62, -30, 48, -48, 32, -52);
    ctx.bezierCurveTo(14, -40, -12, -36, -26, -50);
    ctx.bezierCurveTo(-42, -42, -58, -30, -68, -4);
  } else if (st === "short" || st === "crop" || st === "bun" || st === "long") {
    const h = st === "crop" ? 0 : 8;
    ctx.moveTo(-68, -2);
    ctx.bezierCurveTo(-76, -68, -42, -96, 0, -96 - h * 0.2);
    ctx.bezierCurveTo(44, -96, 76, -66, 68, -2);
    ctx.bezierCurveTo(62, -30 - h, 46, -50 - h, 24, -54 - h * 0.5);
    ctx.bezierCurveTo(6, -46, -22, -50, -30, -56);
    ctx.bezierCurveTo(-46, -48, -62, -34, -68, -2);
  } else if (st === "balding") {
    ctx.moveTo(-66, 8);
    ctx.bezierCurveTo(-76, -22, -66, -50, -48, -60);
    ctx.bezierCurveTo(-52, -42, -54, -22, -52, 6);
    ctx.closePath();
    ctx.moveTo(66, 8);
    ctx.bezierCurveTo(76, -22, 66, -50, 48, -60);
    ctx.bezierCurveTo(52, -42, 54, -22, 52, 6);
  }
  ctx.closePath();
}

function drawHead(ctx: Ctx, spec: HumanSpec, f: Face, p: Pose, ld: number, t: number, skin: string, turn: number) {
  const rx = L.rx,
    ry = L.ry;
  const hx = p.hairD?.[0] ?? 0,
    hy = p.hairD?.[1] ?? 0;
  const st = spec.hairStyle;
  const hcol = spec.hair;
  const sk = skin;
  const back = !!p.back;
  const tx = (back ? 0 : 1) * (p.look ?? 0) * 18 + turn * 22;
  // back hair layers
  if (st === "long") {
    poly(ctx, [[-72, -20], [-80, 60], [-70, 150], [70, 150], [80, 60], [72, -20]], hcol, OUT, 5);
    ctx.fillStyle = shade(hcol, 0.3);
    ctx.fillRect(ld > 0 ? 20 : -75, 0, 55, 140);
  }
  if (st === "covered") {
    poly(ctx, [[-78, -30], [-86, 80], [-40, 120], [40, 120], [86, 80], [78, -30], [0, -100]], spec.top2, OUT, 5);
  }
  if (st === "bun") blob(ctx, 0, -ry - 14, 26, 24, hcol, OUT, 5);
  // ears
  for (const side of [-1, 1]) {
    const vis = 1 - clamp(side * turn * 1.1 + (back ? 0 : 0), 0, 1) * 0.95;
    if (vis > 0.05) blob(ctx, side * (rx - 3) * (1 - turn * 0.15) + turn * 8, 8, 12 * vis, 15, sk, OUT, 4);
  }
  // head shape + ONE hard cel shadow
  const head = () => {
    ctx.beginPath();
    ctx.moveTo(-rx, -6);
    ctx.bezierCurveTo(-rx - 2, -ry - 6, rx + 2, -ry - 6, rx, -6);
    ctx.bezierCurveTo(rx + 2, 36, 34, ry + 2, 0, ry + 4);
    ctx.bezierCurveTo(-34, ry + 2, -rx - 2, 36, -rx, -6);
    ctx.closePath();
  };
  head();
  ctx.fillStyle = sk;
  ctx.fill();
  ctx.save();
  head();
  ctx.clip();
  ctx.fillStyle = shade(sk, 0.26);
  ctx.beginPath();
  if (ld > 0) ctx.ellipse(rx * 1.05 + 12, 6, rx * 0.55, ry * 1.4, 0, 0, Math.PI * 2);
  else ctx.ellipse(-rx * 1.05 - 12, 6, rx * 0.55, ry * 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (back) {
    ctx.fillStyle = hcol;
    ctx.fillRect(-90, -90, 180, 150);
  }
  ctx.restore();
  head();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();

  if (back) {
    // back of the head: all hair, nothing else
    if (st === "bald") blob(ctx, 0, -10, rx - 2, ry - 10, sk, null);
    ctx.fillStyle = shade(hcol, 0.3);
    ctx.fillRect(ld > 0 ? 18 : -70, -80, 52, 120);
    head();
    ctx.lineWidth = 5;
    ctx.stroke();
    return;
  }

  // melt drips (comedy)
  if (f.melt > 0.05) {
    for (let i = -2; i <= 2; i++) {
      const len = f.melt * (26 + (Math.abs(i) % 2) * 22 + Math.sin(t * 2 + i) * 4);
      ctx.beginPath();
      ctx.moveTo(i * 22 - 9, ry - 8 + Math.abs(i) * 6);
      ctx.lineTo(i * 22 - 9, ry + len);
      ctx.arc(i * 22, ry + len, 9, Math.PI, 0, true);
      ctx.lineTo(i * 22 + 9, ry - 8 + Math.abs(i) * 6);
      ctx.fillStyle = sk;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = OUT;
      ctx.stroke();
    }
  }

  const ty = (p.nod ?? 0) * 10 + 3 + f.melt * 12;
  const sx = (a: number) => a + tx;
  // ---- cheeks
  if (f.blush > 0.03) {
    ctx.fillStyle = `rgba(255,86,110,${0.5 * clamp(f.blush)})`;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx(s * 36), 26 + ty, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // ---- eyes
  const eyes = [-1, 1].map((side) => ({ side, x: sx(side * 25 * (1 - Math.abs(turn) * 0.16)), y: -4 + ty, sc: 1 + side * turn * 0.14 }));
  for (const e of eyes) {
    const op = e.side < 0 ? f.eyeL : f.eyeR;
    drawEye(ctx, spec, f, e.x, e.y, e.sc, op, e.side, ld, sk, turn);
  }
  // ---- glasses
  if (spec.glasses) {
    ctx.lineWidth = spec.glasses === "thick" ? 7 : 4;
    ctx.strokeStyle = spec.glasses === "thick" ? "#2b2233" : "#444";
    for (const e of eyes) {
      ctx.save();
      ctx.beginPath();
      rrect(ctx, e.x - 25 * e.sc, e.y - 20, 50 * e.sc, 40, 14);
      ctx.fillStyle = "rgba(200,235,255,0.35)";
      ctx.fill();
      ctx.save();
      ctx.clip();
      if (p.lensFx) {
        ctx.translate(e.x, e.y);
        p.lensFx(ctx);
      }
      ctx.restore();
      rrect(ctx, e.x - 25 * e.sc, e.y - 20, 50 * e.sc, 40, 14);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath();
      ctx.moveTo(e.x - 16 * e.sc, e.y - 12);
      ctx.lineTo(e.x - 8 * e.sc, e.y - 12);
      ctx.lineTo(e.x - 16 * e.sc, e.y + 4);
      ctx.lineTo(e.x - 22 * e.sc, e.y + 4);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.moveTo(eyes[0].x + 25, eyes[0].y - 4);
    ctx.lineTo(eyes[1].x - 25, eyes[1].y - 4);
    ctx.stroke();
  }
  // ---- sunglasses (can slide down / come off)
  const sh = p.shades ?? 99;
  if (sh < 1.6) {
    const dy = sh * 44;
    ctx.save();
    ctx.translate(0, dy);
    for (const e of eyes) {
      ctx.beginPath();
      ctx.moveTo(e.x - 29 * e.sc, e.y - 18);
      ctx.lineTo(e.x + 29 * e.sc, e.y - 18);
      ctx.quadraticCurveTo(e.x + 30 * e.sc, e.y + 30, e.x, e.y + 28);
      ctx.quadraticCurveTo(e.x - 30 * e.sc, e.y + 30, e.x - 29 * e.sc, e.y - 18);
      ctx.fillStyle = "#14121c";
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#f2b632";
      ctx.stroke();
      ctx.fillStyle = "rgba(120,170,255,0.55)";
      ctx.beginPath();
      ctx.moveTo(e.x - 20 * e.sc, e.y - 12);
      ctx.lineTo(e.x - 8 * e.sc, e.y - 12);
      ctx.lineTo(e.x - 18 * e.sc, e.y + 8);
      ctx.lineTo(e.x - 24 * e.sc, e.y + 8);
      ctx.fill();
    }
    ctx.strokeStyle = "#f2b632";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(eyes[0].x + 28, eyes[0].y - 10);
    ctx.quadraticCurveTo(sx(0), eyes[0].y - 18, eyes[1].x - 28, eyes[1].y - 10);
    ctx.stroke();
    ctx.restore();
  }
  // ---- nose
  ctx.strokeStyle = shade(sk, 0.55);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(sx(turn * 4 - 3), 8 + ty);
  ctx.quadraticCurveTo(sx(turn * 4 - 7), 20 + ty, sx(turn * 4 + 3 + turn * 8), 20 + ty);
  ctx.stroke();
  if (f.flare > 0.1) {
    ctx.beginPath();
    ctx.moveTo(sx(turn * 4 - 9), 16 + ty);
    ctx.lineTo(sx(turn * 4 - 12 - f.flare * 3), 14 + ty);
    ctx.moveTo(sx(turn * 4 + 11), 16 + ty);
    ctx.lineTo(sx(turn * 4 + 15 + f.flare * 3), 14 + ty);
    ctx.stroke();
  }
  if (f.wrinkle > 0.1) {
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(sx(-8), 0 + ty - i * 5);
      ctx.quadraticCurveTo(sx(0), -4 + ty - i * 5, sx(8), 0 + ty - i * 5);
      ctx.stroke();
    }
  }
  // ---- mouth
  const mxp = sx(turn * 6);
  const myp = 38 + ty + (p.chew ?? 0) * 0;
  drawMouth(ctx, f, mxp, myp, sk, t);
  // moustache / beard
  if (spec.mustache) {
    ctx.fillStyle = spec.mustache;
    ctx.beginPath();
    const my = 27 + ty + f.open * 3;
    ctx.moveTo(mxp, my - 5);
    ctx.bezierCurveTo(mxp + 18, my - 8, mxp + 34, my, mxp + 32, my + 10);
    ctx.bezierCurveTo(mxp + 20, my + 4, mxp + 8, my + 6, mxp, my + 4);
    ctx.bezierCurveTo(mxp - 8, my + 6, mxp - 20, my + 4, mxp - 32, my + 10);
    ctx.bezierCurveTo(mxp - 34, my, mxp - 18, my - 8, mxp, my - 5);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }
  if (spec.beard) {
    ctx.fillStyle = spec.beard;
    ctx.beginPath();
    ctx.moveTo(mxp - 14, 56 + ty);
    ctx.quadraticCurveTo(mxp, 50 + ty + f.open * 20, mxp + 14, 56 + ty);
    ctx.quadraticCurveTo(mxp + 16, ry + 18 + f.open * 22, mxp, ry + 20 + f.open * 22);
    ctx.quadraticCurveTo(mxp - 16, ry + 18 + f.open * 22, mxp - 14, 56 + ty);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }
  // forehead lines
  if (f.forehead > 0.1) {
    ctx.strokeStyle = shade(sk, 0.45);
    ctx.lineWidth = 3;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx(-22), -40 + i * 8 + ty * 0.3);
      ctx.quadraticCurveTo(sx(0), -46 + i * 8 + ty * 0.3, sx(22), -40 + i * 8 + ty * 0.3);
      ctx.stroke();
    }
  }
  // brows
  for (const e of eyes) drawBrow(ctx, spec, f, e.x, e.y, e.sc, e.side);
  // pale gloom lines
  if (f.pale > 0.55) {
    ctx.strokeStyle = "rgba(60,70,150,0.7)";
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 16, -76);
      ctx.lineTo(i * 16 + 3, -76 + 20 + Math.abs(i) * -3 + Math.sin(t * 8 + i) * 3);
      ctx.stroke();
    }
  }
  if (f.vein > 0.4) {
    const pulse = 1 + Math.sin(t * 14) * 0.15;
    ctx.save();
    ctx.translate(sx(46), -40);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = "#e0242b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.quadraticCurveTo(0, -2, 8, -8);
    ctx.moveTo(-6, 6);
    ctx.quadraticCurveTo(0, 2, 8, 6);
    ctx.stroke();
    ctx.restore();
  }
  // sweat drops (cartoon flick) & tears (fall with gravity)
  if (f.sweat > 0.2) {
    for (let i = 0; i < 3; i++) {
      const ph = fract(t * 1.1 + i * 0.37 + spec.seed);
      const sd = i % 2 ? 1 : -1;
      const x = sd * (rx * 0.75 + ph * 40);
      const y = -ry * 0.5 - 40 * Math.sin(ph * Math.PI) + 220 * ph * ph * 0.5;
      drop(ctx, x, y, 8 * f.sweat, "#9fe3ff");
    }
  }
  if (f.tears > 0.55) {
    for (const e of eyes) {
      const len = clamp((f.tears - 0.5) * 3) * 52;
      ctx.strokeStyle = "rgba(120,200,255,0.85)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(e.x + e.side * 9, e.y + 18);
      ctx.lineTo(e.x + e.side * 12, e.y + 18 + len);
      ctx.stroke();
      const ph = fract(t * 1.2 + (e.side > 0 ? 0.4 : 0));
      const yy = e.y + 18 + len + ph * ph * 190;
      if (yy < 260) drop(ctx, e.x + e.side * 12, yy, 7, "#8fd6ff");
    }
  }
  // front hair (over forehead)
  if (st === "swoop" || st === "short" || st === "crop" || st === "bun" || st === "long" || st === "balding") {
    hairPath(ctx, st, hx, hy);
    ctx.fillStyle = hcol;
    ctx.fill();
    ctx.save();
    hairPath(ctx, st, hx, hy);
    ctx.clip();
    ctx.fillStyle = shade(hcol, 0.4);
    ctx.fillRect(ld > 0 ? 18 : -90, -140, 80, 160);
    if (st === "swoop") {
      ctx.fillStyle = "#4b4a6a";
      ctx.beginPath();
      ctx.ellipse(-ld * 18 + 8, -86, 26, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    if (st === "balding") {
      ctx.strokeStyle = hcol;
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-44, -58 + i * 3);
        ctx.quadraticCurveTo(0 + hx, -80 + i * 6 + hy * 0.5, 44, -58 + i * 3);
        ctx.stroke();
      }
    }
  }
  if (st === "topi") {
    ctx.beginPath();
    ctx.moveTo(-58, -34);
    ctx.bezierCurveTo(-60, -96, 60, -96, 58, -34);
    ctx.closePath();
    ctx.fillStyle = "#f4f1e8";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shade("#f4f1e8", 0.28);
    ctx.fillRect(ld > 0 ? 14 : -80, -100, 70, 80);
    ctx.fillStyle = "#cdbf9c";
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 16, -42);
      ctx.lineTo(i * 16 + 7, -56);
      ctx.lineTo(i * 16 + 14, -42);
      ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.fillStyle = "#e9e4d4";
    ctx.fillRect(-60, -38, 120, 7);
  }
  if (st === "covered") {
    poly(ctx, [[-70, 4], [-66, -60], [0, -92], [66, -60], [70, 4], [52, -40], [0, -62], [-52, -40]], spec.top2, OUT, 5);
    ctx.fillStyle = spec.top;
    ctx.fillRect(-62, -12, 8, 4);
  }
  if (st === "bald") {
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.ellipse(-ld * 18, -50, 14, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drop(ctx: Ctx, x: number, y: number, r: number, col: string) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.8);
  ctx.quadraticCurveTo(x + r * 1.2, y, x, y + r);
  ctx.quadraticCurveTo(x - r * 1.2, y, x, y - r * 1.8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUT;
  ctx.stroke();
}

function drawEye(ctx: Ctx, spec: HumanSpec, f: Face, x: number, y: number, sc: number, op: number, side: number, ld: number, skin: string, turn: number) {
  const ew = 17 * sc;
  const big = Math.max(0, op - 1);
  const eh = 21 * sc * (1 + big * 0.55);
  const open = clamp(op, 0, 1);
  const tilt = f.tilt;
  const inner = -side; // x direction toward the nose
  const happy = clamp(f.happy);
  ctx.save();
  ctx.globalAlpha = 1 - happy * 0.95;
  // eye white
  ctx.beginPath();
  ctx.ellipse(x, y, ew, eh, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#fffdf7";
  ctx.fill();
  ctx.save();
  ctx.clip();
  // iris + pupil + catchlights
  const lx = clamp(f.lookX + turn * 0.6, -1.4, 1.4) * ew * 0.42;
  const ly = clamp(f.lookY, -1, 1) * eh * 0.38;
  const pr = 11 * sc * clamp(f.pupil, 0.4, 1.3);
  ctx.fillStyle = spec.eye ?? "#2a1c18";
  ctx.beginPath();
  ctx.arc(x + lx, y + ly, Math.max(pr, 7), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0b0810";
  ctx.beginPath();
  ctx.arc(x + lx, y + ly, pr * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${clamp(f.shine, 0.3, 1)})`;
  ctx.beginPath();
  ctx.arc(x + lx - ld * 4.2, y + ly - 5, 3.8 * Math.max(0.7, f.shine), 0, Math.PI * 2);
  ctx.fill();
  if (f.wet > 0.05) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(x + lx + ld * 4, y + ly + 5, 2.6 + f.wet * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(130,205,255,${0.75 * f.wet})`;
    ctx.beginPath();
    ctx.ellipse(x, y + eh * 0.88, ew * 1.05, eh * 0.22 + f.wet * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // upper lid (skin) with slant
  const lidY = y - eh + (1 - open) * 2 * eh;
  const sl = tilt * 9 * (op > 0.05 ? 1 : 0);
  const lyI = lidY + sl,
    lyO = lidY - sl * 0.45;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(x - ew - 4, y - eh - 20);
  ctx.lineTo(x + ew + 4, y - eh - 20);
  ctx.lineTo(x + ew + 4, inner > 0 ? lyI : lyO);
  ctx.quadraticCurveTo(x, lidY + (1 - open) * 4 + Math.abs(sl) * 0.2, x - ew - 4, inner > 0 ? lyO : lyI);
  ctx.closePath();
  ctx.fill();
  // lower lid (squint / smile cheek)
  const sq = clamp(f.squint);
  if (sq > 0.03) {
    ctx.beginPath();
    ctx.moveTo(x - ew - 4, y + eh + 20);
    ctx.lineTo(x + ew + 4, y + eh + 20);
    ctx.lineTo(x + ew + 4, y + eh - sq * eh * 1.0);
    ctx.quadraticCurveTo(x, y + eh - sq * eh * 1.35, x - ew - 4, y + eh - sq * eh * 1.0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // lid lash line
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (open < 0.12) {
    ctx.moveTo(x - ew, y + 1);
    ctx.quadraticCurveTo(x, y + 6, x + ew, y + 1);
  } else {
    ctx.ellipse(x, y, ew, eh, 0, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - ew, lidY + (inner > 0 ? 0 : sl) + 2);
  ctx.quadraticCurveTo(x, lidY - 2 + (1 - open) * 4, x + ew, lidY + (inner > 0 ? sl : 0) + 2);
  if (open >= 0.12) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, ew + 2, eh + 2, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  // happy arc eye (smile with the eyes!)
  if (happy > 0.02) {
    ctx.save();
    ctx.globalAlpha = happy;
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - ew, y + 8);
    ctx.quadraticCurveTo(x, y - 20, x + ew, y + 8);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBrow(ctx: Ctx, spec: HumanSpec, f: Face, x: number, y: number, sc: number, side: number) {
  const raise = side < 0 ? f.browL : f.browR;
  const tilt = side < 0 ? f.tiltL : f.tiltR;
  const eh = 21 * sc;
  const by = y - eh - 16 - raise * 17;
  const ix = x - side * 17 * sc,
    ox = x + side * 20 * sc;
  const iy = by + tilt * 11,
    oy = by - tilt * 6 + (tilt < 0 ? Math.abs(tilt) * 3 : 0);
  ctx.strokeStyle = spec.hairStyle === "swoop" || spec.hairStyle === "short" || spec.hairStyle === "long" ? "#1d1a26" : mix(spec.hair, "#1c1428", 0.4);
  ctx.lineWidth = 9 * (spec.id === "motiur" || spec.id === "chacha" ? 1.15 : 1);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ix, iy);
  ctx.quadraticCurveTo((ix + ox) / 2, Math.min(iy, oy) - 6 + Math.max(0, tilt) * 5, ox, oy);
  ctx.stroke();
}

function drawMouth(ctx: Ctx, f: Face, mx: number, my: number, skin: string, t: number) {
  const s = f.smile + Math.sin(t * 30) * 0.0;
  const hw = 17 * f.wide * (1 - 0.45 * f.round) * (1 - f.press * 0.15);
  const sk = f.smirk;
  const yL = my - s * 9 - Math.max(0, -sk) * 10 + Math.max(0, sk) * 3;
  const yR = my - s * 9 - Math.max(0, sk) * 10 + Math.max(0, -sk) * 3;
  const o = f.open;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (o < 0.045 && f.round < 0.3) {
    ctx.beginPath();
    ctx.moveTo(mx - hw, yL);
    ctx.quadraticCurveTo(mx, my + s * 9 + 2, mx + hw, yR);
    ctx.lineWidth = 4.5 + f.press * 2.5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    if (f.bite > 0.1) {
      ctx.fillStyle = "#fff";
      rrect(ctx, mx - 7, my - 1, 14, 10 * f.bite, 3);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (s > 0.3) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(mx - hw - 4, yL - 6);
      ctx.quadraticCurveTo(mx - hw - 9, yL, mx - hw - 3, yL + 8);
      ctx.moveTo(mx + hw + 4, yR - 6);
      ctx.quadraticCurveTo(mx + hw + 9, yR, mx + hw + 3, yR + 8);
      ctx.stroke();
    }
    return;
  }
  const oh = o * 34 + f.round * 6;
  const top = my - s * 2 - o * 2;
  ctx.beginPath();
  ctx.moveTo(mx - hw, yL);
  ctx.bezierCurveTo(mx - hw * 0.5, top - 3, mx + hw * 0.5, top - 3, mx + hw, yR);
  ctx.bezierCurveTo(mx + hw * 0.75, my + oh * 1.35 + s * 4, mx - hw * 0.75, my + oh * 1.35 + s * 4, mx - hw, yL);
  ctx.closePath();
  ctx.fillStyle = "#4a1522";
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (f.tongue > 0.05) {
    ctx.fillStyle = "#f0707f";
    ctx.beginPath();
    ctx.ellipse(mx, my + oh * 1.25, hw * 0.65, 9 + f.tongue * oh * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (f.teeth > 0.05) {
    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(mx - hw, top - 4, hw * 2, 6 + f.teeth * 11);
    if (f.teeth > 0.7 && o < 0.3) ctx.fillRect(mx - hw, my + oh * 0.7, hw * 2, 10);
    ctx.strokeStyle = "rgba(28,20,40,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(mx + i * hw * 0.4, top - 4);
      ctx.lineTo(mx + i * hw * 0.4, top + 6 + f.teeth * 11);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = OUT;
  ctx.beginPath();
  ctx.moveTo(mx - hw, yL);
  ctx.bezierCurveTo(mx - hw * 0.5, top - 3, mx + hw * 0.5, top - 3, mx + hw, yR);
  ctx.bezierCurveTo(mx + hw * 0.75, my + oh * 1.35 + s * 4, mx - hw * 0.75, my + oh * 1.35 + s * 4, mx - hw, yL);
  ctx.stroke();
  void skin;
}

// ---------------------------------------------------------------- characters
const base = (o: Partial<HumanSpec> & { id: string }): HumanSpec => ({
  skin: "#e0a672", hair: "#1d1a26", hairStyle: "short", top: "#4a7bd0", top2: "#f3f3f3", topStyle: "shirt", sleeve: 1,
  bottom: "#2f3a55", bottomStyle: "pants", shoes: "#3a2a2a", H: 1, B: 1, seed: 1, ...o,
});
export const IFAT = base({
  id: "ifat", skin: "#e2a46f", hair: "#1d1a26", hairStyle: "swoop", top: "#e8453c", top2: "#fbfbff", topStyle: "jacket", sleeve: 1,
  bottom: "#3d6bb5", shoes: "#fafafa", chain: true, H: 1.02, B: 1.0, seed: 3, eye: "#2a1c18",
});
export const MOTIUR = base({
  id: "motiur", skin: "#d49a68", hair: "#c3c0cf", hairStyle: "balding", top: "#2f5f6b", top2: "#f6f6fb", topStyle: "suit", sleeve: 1,
  bottom: "#2b2d3a", shoes: "#2a1f1f", glasses: "thick", tie: "#b3202e", mustache: "#8e8a99", H: 1.0, B: 1.14, seed: 8,
});
export const VENDOR = base({ id: "vendor", skin: "#c68a5a", hair: "#2a2430", hairStyle: "crop", top: "#3f8f6a", top2: "#f2d680", topStyle: "shirt", sleeve: 0.5, bottom: "#c0392b", bottomStyle: "lungi", shoes: "#6b4a2b", mustache: "#2a2430", H: 1.0, B: 1.05, seed: 11 });
export const CHACHA = base({ id: "chacha", skin: "#d8a070", hair: "#d8d6de", hairStyle: "topi", top: "#f2efe4", top2: "#c9b68a", topStyle: "panjabi", sleeve: 1, bottom: "#7a8aa8", shoes: "#4a3b2b", glasses: "round", mustache: "#c9c6d2", beard: "#d8d6de", H: 0.94, B: 1.0, seed: 14 });
export const KAKU = base({ id: "kaku", skin: "#cf9468", hair: "#3a3340", hairStyle: "bald", top: "#7a5aa8", top2: "#e0d0a0", topStyle: "shirt", sleeve: 0.5, bottom: "#b8553a", bottomStyle: "lungi", shoes: "#5a4030", mustache: "#3a3340", H: 0.98, B: 1.1, seed: 17 });
export const CONDUCTOR = base({ id: "conductor", skin: "#c08560", hair: "#1d1a26", hairStyle: "short", top: "#7f8f55", top2: "#d9c05a", topStyle: "uniform", sleeve: 0.5, bottom: "#4f4a3a", shoes: "#2a2020", H: 0.98, B: 0.95, seed: 20 });
export const PASSENGER = base({ id: "passenger", skin: "#d9a070", hair: "#2a1f26", hairStyle: "short", top: "#5aa0d8", top2: "#fff", topStyle: "tee", sleeve: 0.5, bottom: "#5a5a68", shoes: "#d0d0d8", H: 0.96, B: 0.95, seed: 23 });
export const ANCHOR = base({ id: "anchor", skin: "#e0aa7e", hair: "#241a26", hairStyle: "long", top: "#d83a6a", top2: "#fff", topStyle: "suit", sleeve: 1, bottom: "#2b2d3a", shoes: "#2a1f1f", H: 0.98, B: 0.92, seed: 26 });
export const DADI = base({ id: "dadi", skin: "#d4a47c", hair: "#e8e6ee", hairStyle: "covered", top: "#7a3a8a", top2: "#f6efe0", topStyle: "saree", sleeve: 1, bottomStyle: "saree", bottom: "#f6efe0", shoes: "#b08a5a", H: 0.9, B: 1.0, seed: 29 });
export const OFFICER = base({ id: "officer", skin: "#cc9468", hair: "#1d1a26", hairStyle: "short", top: "#c8c0a8", top2: "#fff", topStyle: "shirt", sleeve: 1, bottom: "#35384a", shoes: "#2a1f1f", glasses: "round", H: 1.0, B: 0.98, seed: 32 });
export const COLLEAGUE = base({ id: "colleague", skin: "#dba478", hair: "#3a2a26", hairStyle: "short", top: "#e8e0c8", top2: "#fff", topStyle: "shirt", sleeve: 1, bottom: "#3a3f58", shoes: "#2a2020", H: 0.98, B: 0.96, seed: 35 });
export const LADY = base({ id: "lady", skin: "#e2b088", hair: "#2a1a24", hairStyle: "long", top: "#3aa88a", top2: "#fff", topStyle: "tee", sleeve: 0.5, bottom: "#f0e6d0", shoes: "#c0a080", H: 0.95, B: 0.9, seed: 38 });
export const KID_IFAT = base({ id: "kidifat", skin: "#e2a46f", hair: "#1d1a26", hairStyle: "short", top: "#e8c93c", top2: "#fff", topStyle: "tee", sleeve: 0.5, bottom: "#3d6bb5", shoes: "#fafafa", H: 0.6, B: 1, seed: 41 });
export const EXTRA_POOL: HumanSpec[] = [VENDOR, CHACHA, PASSENGER, LADY, KAKU, CONDUCTOR, COLLEAGUE].map((s, i) => ({ ...s, id: s.id + "_x" + i }));
export function extraSpec(seed: number): HumanSpec {
  const sp = EXTRA_POOL[seed % EXTRA_POOL.length];
  const cols = ["#d95d39", "#3b8ea5", "#8e5ea2", "#e0a82e", "#5aa469", "#c4476b"];
  return { ...sp, id: sp.id + seed, top: sp.topStyle === "panjabi" ? sp.top : cols[(seed * 3) % cols.length], seed: sp.seed + seed, H: sp.H * (0.92 + ((seed * 7) % 10) / 60) };
}
export { W, NEUTRAL };
