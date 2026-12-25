/* eslint-disable @typescript-eslint/no-explicit-any */
import { TAU, clamp, lerp, dk, lt, OUT, LIGHT, expr, Face, Mouth } from "./core";

export type Ctx = CanvasRenderingContext2D;
export interface Look {
  skin: string;
  hair: string;
  hairStyle: "quiff" | "bald" | "topi" | "cap" | "short" | "scarf" | "comb" | "bun";
  hairAlt?: string; // cap/scarf colour
  shirt: string;
  sleeve: "short" | "long";
  outfit: "tee" | "suit" | "panjabi" | "shirt" | "kameez";
  pants: string;
  shoe: string;
  glasses?: "thick" | "sun";
  beard?: string;
  stache?: string;
  belly?: number;
  headR?: number;
  tie?: string;
  chain?: boolean;
  trim?: string;
  lungi?: string;
  h?: number; // body height multiplier
}
export interface Pose {
  x: number;
  ground: number;
  scale: number;
  facing: number;
  yaw: number;
  lean: number;
  headTilt: number;
  headNod: number;
  lift: number;
  squash: number;
  aL: [number, number];
  aR: [number, number];
  lL: [number, number];
  lR: [number, number];
  handL: string;
  handR: string;
  breath: number;
  bounce: number;
  hipY?: number;
  hipX?: number;
  shades: "on" | "up" | "off" | "none";
  t: number;
  back?: boolean;
  alpha?: number;
  face?: Face;
  mouth?: Mouth | null;
  blink?: number;
  seed?: number;
  wink?: number;
  gDrop?: number;
}
export const DEF: Pose = {
  x: 540, ground: 1380, scale: 1.6, facing: 1, yaw: 0.5, lean: 0, headTilt: 0, headNod: 0, lift: 0, squash: 0,
  aL: [0.1, 0.25], aR: [-0.08, 0.3], lL: [0.04, 0.08], lR: [-0.04, 0.1],
  handL: "fist", handR: "fist", breath: 0, bounce: 0, shades: "none", t: 0,
};
export const P = (o: Partial<Pose> = {}): Pose => ({ ...DEF, ...o } as Pose);
export function lerpPose(a: any, b: any, k: number): any {
  const out: any = {};
  for (const key of Object.keys(b)) {
    const va = a[key], vb = b[key];
    if (typeof vb === "number") out[key] = lerp(typeof va === "number" ? va : vb, vb, k);
    else if (Array.isArray(vb)) out[key] = vb.map((x: number, i: number) => lerp(va ? va[i] : x, x, k));
    else out[key] = k > 0.5 ? vb : va ?? vb;
  }
  for (const key of Object.keys(a)) if (!(key in out)) out[key] = a[key];
  return out;
}

const T = 138, UA = 74, FA = 70, TH = 90, SH = 90, ANK = 14;
const lw = 4.2;

function capsule(ctx: Ctx, ax: number, ay: number, bx: number, by: number, w: number, col: string, sd: number) {
  ctx.lineCap = "round";
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  // ONE hard cel shadow on the side away from the light
  ctx.strokeStyle = dk(col);
  ctx.lineWidth = w * 0.42;
  ctx.beginPath(); ctx.moveTo(ax + sd * w * 0.27, ay); ctx.lineTo(bx + sd * w * 0.27, by); ctx.stroke();
}
function outlineLine(ctx: Ctx, pts: number[][], w: number) {
  ctx.strokeStyle = OUT; ctx.lineWidth = w + lw * 2; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}

function drawHand(ctx: Ctx, kind: string, wx: number, wy: number, ex: number, ey: number, skin: string, sd: number) {
  const ang = Math.atan2(wy - ey, wx - ex);
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(ang);
  ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.lineJoin = "round"; ctx.lineCap = "round";
  if (kind === "open" || kind === "point" || kind === "stop") {
    const fingers = kind === "point" ? [0] : [-0.5, -0.17, 0.17, 0.5];
    for (const f of fingers) {
      const len = kind === "point" ? 30 : 19;
      const fx = 10 + Math.cos(f) * len, fy = Math.sin(f) * len * 0.9;
      ctx.strokeStyle = OUT; ctx.lineWidth = 11 + lw * 2;
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(fx, fy); ctx.stroke();
    }
    ctx.strokeStyle = OUT; ctx.lineWidth = 9 + lw * 2;
    ctx.beginPath(); ctx.moveTo(4, 8); ctx.lineTo(14, 18); ctx.stroke();
    for (const f of fingers) {
      const len = kind === "point" ? 30 : 19;
      const fx = 10 + Math.cos(f) * len, fy = Math.sin(f) * len * 0.9;
      ctx.strokeStyle = skin; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(fx, fy); ctx.stroke();
    }
    ctx.strokeStyle = skin; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(4, 8); ctx.lineTo(14, 18); ctx.stroke();
  }
  ctx.fillStyle = skin;
  ctx.strokeStyle = OUT; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.ellipse(6, 0, 16, 14, 0, 0, TAU); ctx.fill(); ctx.stroke();
  // shadow crescent
  ctx.save(); ctx.beginPath(); ctx.ellipse(6, 0, 16, 14, 0, 0, TAU); ctx.clip();
  ctx.fillStyle = dk(skin);
  ctx.beginPath(); ctx.ellipse(6 + 6 * sd, 8, 16, 10, 0, 0, TAU); ctx.fill();
  ctx.restore();
  if (kind === "fist") {
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(10, -9); ctx.lineTo(10, 9); ctx.moveTo(16, -5); ctx.lineTo(16, 6); ctx.stroke();
  }
  ctx.restore();
}

export function drawEye(ctx: Ctx, cx: number, cy: number, rx: number, ryFull: number, open: number, f: Face, o: { skin: string; look: number; sd: number; iris?: string; hor?: boolean; sx?: number; happyOK?: boolean; lashes?: boolean; lineW: number; pupilR: number }) {
  const sx = o.sx ?? 1;
  const rxx = rx * sx;
  const happy = o.happyOK !== false && f.smile > 0.6 && f.eye < 0.6 && f.eye > 0.12;
  if (happy) {
    ctx.strokeStyle = OUT; ctx.lineWidth = o.lineW * 1.7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, cy + ryFull * 0.7, rxx * 0.95, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    return;
  }
  if (open < 0.13) {
    ctx.strokeStyle = OUT; ctx.lineWidth = o.lineW * 1.7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx - rxx, cy - ryFull * 0.1); ctx.quadraticCurveTo(cx, cy + ryFull * 0.55, cx + rxx, cy - ryFull * 0.1); ctx.stroke();
    return;
  }
  const ry = ryFull * (open > 1 ? 1 + (open - 1) * 0.9 : 1);
  const rxe = open > 1 ? rxx * (1 + (open - 1) * 0.25) : rxx;
  const lid = open < 1 ? 1 - open : 0;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(cx, cy, rxe, ry, 0, 0, TAU); ctx.clip();
  ctx.fillStyle = "#fffdf6"; ctx.fillRect(cx - rxe, cy - ry, rxe * 2, ry * 2);
  const px = cx + (f.lx * 0.5 + o.look * 0.3) * rxe, py = cy + f.ly * ry * 0.45;
  const pr = o.pupilR * (f.eye > 1.3 ? 0.72 : 1);
  if (o.iris) { ctx.fillStyle = o.iris; ctx.beginPath(); ctx.ellipse(px, py, pr * 1.9, pr * 1.6, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = OUT; ctx.beginPath();
  if (o.hor) ctx.rect(px - pr * 1.5, py - pr * 0.45, pr * 3, pr * 0.9); else ctx.ellipse(px, py, pr, pr * 1.12, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px - o.sd * pr * 0.4, py - pr * 0.45, pr * 0.32, 0, TAU); ctx.fill(); // catchlight follows light
  if (f.tear > 0.2) { ctx.fillStyle = "rgba(120,200,255,0.55)"; ctx.fillRect(cx - rxe, cy + ry * (1 - 0.5 * f.tear), rxe * 2, ry); }
  let lidY = cy - ry;
  if (lid > 0) {
    lidY = cy - ry + lid * 2 * ry * 0.95;
    ctx.fillStyle = o.skin; ctx.fillRect(cx - rxe - 2, cy - ry - 3, rxe * 2 + 4, lidY - (cy - ry) + 3);
  }
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = o.lineW; ctx.lineCap = "round";
  if (lid > 0.05) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rxe, ry, 0, 0.05, Math.PI - 0.05); ctx.stroke();
    const hw = rxe * Math.sqrt(Math.max(0, 1 - Math.pow((lidY - cy) / ry, 2)));
    ctx.lineWidth = o.lineW * 1.5;
    ctx.beginPath(); ctx.moveTo(cx - hw - 1, lidY); ctx.lineTo(cx + hw + 1, lidY); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(cx, cy, rxe, ry, 0, 0, TAU); ctx.stroke();
    ctx.lineWidth = o.lineW * 1.6;
    ctx.beginPath(); ctx.ellipse(cx, cy, rxe, ry, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }
}

export function drawMouth(ctx: Ctx, cx: number, cy: number, R: number, f: Face, m: Mouth | null | undefined, sd: number, lineW: number, skinCol: string) {
  const speaking = !!m;
  const o = speaking ? clamp(m!.open * 0.9 + Math.max(0, f.open) * 0.25, 0, 1) : f.open;
  const wd = speaking ? clamp(m!.wide * 0.8 + f.wide * 0.2, -1, 1) : f.wide;
  const hw = R * (0.17 + 0.1 * (wd + 1) * 0.5 + (o > 0.5 ? 0.02 : 0));
  const s = f.smile;
  const lead = f.asym * 0.5 * R * 0.05; // one corner leads
  const cLx = cx - hw, cRx = cx + hw;
  const cLy = cy - s * R * 0.1 - lead, cRy = cy - s * R * 0.1 + lead;
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (o < 0.08) {
    ctx.strokeStyle = OUT; ctx.lineWidth = lineW * 1.5;
    ctx.beginPath(); ctx.moveTo(cLx, cLy); ctx.quadraticCurveTo(cx, cy + s * R * 0.2 + (s < 0 ? -R * 0.04 : 0), cRx, cRy); ctx.stroke();
    if (f.teeth > 0.6 && Math.abs(s) < 0.9 && s <= 0.2) { // clenched teeth
      ctx.fillStyle = "#fff"; ctx.strokeStyle = OUT; ctx.lineWidth = lineW;
      ctx.beginPath(); ctx.roundRect(cLx, cy - R * 0.06, hw * 2, R * 0.12, 3); ctx.fill(); ctx.stroke();
    }
    return;
  }
  const bot = cy + o * R * 0.42 + R * 0.03;
  ctx.beginPath();
  ctx.moveTo(cLx, cLy);
  ctx.quadraticCurveTo(cx, cy - s * R * 0.03 - o * R * 0.02, cRx, cRy);
  ctx.quadraticCurveTo(cx + hw * 0.1, bot + R * 0.12 * o, cLx, cLy);
  ctx.fillStyle = "#4a1626"; ctx.fill();
  ctx.save(); ctx.clip();
  if (f.teeth > 0.3 || s > 0.5) { ctx.fillStyle = "#fffdf6"; ctx.fillRect(cLx, cy - R * 0.1, hw * 2, R * 0.13 + o * R * 0.03); }
  if (o > 0.35) { ctx.fillStyle = "#e0556d"; ctx.beginPath(); ctx.ellipse(cx, bot + R * 0.03, hw * 0.7, R * 0.12 * o + 2, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = lineW * 1.3;
  ctx.beginPath();
  ctx.moveTo(cLx, cLy);
  ctx.quadraticCurveTo(cx, cy - s * R * 0.03 - o * R * 0.02, cRx, cRy);
  ctx.quadraticCurveTo(cx + hw * 0.1, bot + R * 0.12 * o, cLx, cLy);
  ctx.stroke();
}

function hairPath(ctx: Ctx, R: number, fx: number, bump: number) {
  ctx.beginPath();
  ctx.moveTo(-R * 1.02, R * 0.12);
  ctx.bezierCurveTo(-R * 1.2, -R * 0.95, -R * 0.5, -R * 1.28, R * 0.2 + fx * 0.3, -R * 1.18);
  ctx.bezierCurveTo(R * 0.8 + fx * 0.4, -R * 1.12, R * 1.18, -R * 0.6, R * 0.98, -R * 0.12);
  ctx.quadraticCurveTo(R * 0.7 + fx * 0.5, -R * 0.52 + bump, R * 0.15 + fx * 0.5, -R * 0.54 + bump * 0.5);
  ctx.quadraticCurveTo(-R * 0.55, -R * 0.45, -R * 0.84, -R * 0.02);
  ctx.closePath();
}

function drawHead(ctx: Ctx, L: Look, p: Pose, f: Face, sd: number) {
  const R = L.headR ?? 60;
  const yaw = p.yaw;
  const fx = yaw * R * 0.42;
  const skin = L.skin;
  const back = !!p.back;
  // scarf back layer
  if (L.hairStyle === "scarf") {
    ctx.fillStyle = L.hairAlt || "#7b3fa0"; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(-R * 0.12, R * 0.12, R * 1.2, R * 1.26, 0, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = skin; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.ellipse(0, 0, R * 0.98, R, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = dk(skin);
  ctx.fillRect(-R * 2, -R * 2, R * 4, R * 4);
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(-sd * R * 0.17, -R * 0.05, R * 1.02, R * 1.02, 0, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, R * 0.98, R, 0, 0, TAU); ctx.stroke();
  // ear (near side)
  const earX = -R * (0.98 - 0.72 * yaw);
  ctx.fillStyle = skin; ctx.lineWidth = lw * 0.9;
  ctx.beginPath(); ctx.ellipse(earX, R * 0.08, R * 0.17, R * 0.24, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = dk(skin, 0.6); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(earX, R * 0.08, R * 0.07, 0.5, 4); ctx.stroke();
  if (yaw < 0.55) { ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.9; ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(R * (0.98 - yaw * 0.6), R * 0.08, R * 0.15, R * 0.24, 0, 0, TAU); ctx.fill(); ctx.stroke(); }

  if (!back) {
    const eyeY = -R * 0.04;
    const ew = R * 0.34 * (1 - 0.2 * yaw);
    const blink = p.blink ?? 0;
    let open = f.eye * (1 - blink);
    const hasSun = L.glasses === "sun" && p.shades === "on";
    const eyeO = { skin, look: yaw, sd, lineW: lw * 0.75, pupilR: R * 0.085 };
    const rx = R * 0.165, ry = R * 0.2;
    const eA = fx - ew, eB = fx + ew * 1.05;
    const sxB = 1 - 0.4 * yaw;
    if (!hasSun) {
      drawEye(ctx, eA, eyeY, rx, ry, open, f, eyeO);
      drawEye(ctx, eB, eyeY, rx, ry, open * (1 - (p.wink ?? 0)), f, { ...eyeO, sx: sxB });
    }
    // brows
    const browCol = L.hairStyle === "bald" ? dk(L.hair, 0.8) : L.hair;
    ctx.strokeStyle = browCol; ctx.lineCap = "round"; ctx.lineWidth = R * 0.075;
    for (const side of [0, 1]) {
      const cx = side === 0 ? eA : eB;
      const inner = side === 0 ? 1 : -1; // toward face centre
      const w = rx * (side === 0 ? 1.25 : 1.25 * sxB);
      const asymOff = (side === 0 ? -1 : 1) * f.asym * R * 0.06;
      const by = eyeY - R * 0.33 - f.brow * R * 0.14 + asymOff - (f.eye > 1 ? (f.eye - 1) * R * 0.1 : 0) + (f.eye < 0.7 ? (0.7 - f.eye) * R * 0.1 : 0);
      const inY = f.tilt < 0 ? -f.tilt * R * 0.15 : -f.tilt * R * 0.13;
      ctx.beginPath();
      ctx.moveTo(cx - inner * w, by - inY * 0.15);
      ctx.quadraticCurveTo(cx, by - R * 0.05 + inY * 0.1, cx + inner * w, by + inY);
      ctx.stroke();
    }
    if (hasSun) {
      ctx.fillStyle = "#14101c"; ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.8;
      for (const [cx, s] of [[eA, 1], [eB, sxB]] as [number, number][]) {
        ctx.beginPath(); ctx.roundRect(cx - rx * 1.55 * s, eyeY - ry * 1.05, rx * 3.1 * s, ry * 2.1, R * 0.12); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(cx - rx * 0.6 * s, eyeY - ry * 0.55); ctx.lineTo(cx - rx * 1.1 * s, eyeY + ry * 0.1); ctx.stroke();
        ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.8;
      }
      ctx.beginPath(); ctx.moveTo(eA + rx * 1.5, eyeY - ry * 0.3); ctx.lineTo(eB - rx * 1.5 * sxB, eyeY - ry * 0.3); ctx.stroke();
    }
    if (L.glasses === "thick") {
      ctx.save(); ctx.translate(0, (p.gDrop ?? 0) * R * 0.17);
      ctx.strokeStyle = "#16121c"; ctx.lineWidth = R * 0.07; ctx.fillStyle = "rgba(190,230,255,0.28)";
      for (const [cx, s] of [[eA, 1], [eB, sxB]] as [number, number][]) { ctx.beginPath(); ctx.ellipse(cx, eyeY, rx * 1.55 * s, ry * 1.45, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
      ctx.lineWidth = R * 0.05; ctx.beginPath(); ctx.moveTo(eA + rx * 1.5, eyeY - 2); ctx.quadraticCurveTo((eA + eB) / 2, eyeY - ry * 0.7, eB - rx * 1.5 * sxB, eyeY - 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eA - rx * 1.5, eyeY); ctx.lineTo(-R * 0.98, eyeY - R * 0.02); ctx.stroke();
      ctx.restore();
    }
    // nose
    ctx.strokeStyle = dk(skin, 0.55); ctx.lineWidth = lw * 0.8;
    const nx = fx + R * 0.1 + yaw * R * 0.1;
    ctx.beginPath(); ctx.moveTo(nx - R * 0.02, eyeY + R * 0.14); ctx.quadraticCurveTo(nx + R * 0.1, eyeY + R * 0.3, nx - R * 0.03, eyeY + R * 0.32); ctx.stroke();
    if (f.nose > 0.2) {
      ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.6;
      for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(nx - R * 0.12, eyeY + R * (0.02 + i * 0.07)); ctx.lineTo(nx + R * 0.08, eyeY + R * (0.02 + i * 0.07) - 2); ctx.stroke(); }
    }
    // blush / rage
    if (f.blush > 0.05 || f.rage > 0.2) {
      ctx.fillStyle = f.rage > 0.3 ? `rgba(255,70,50,${0.35 * f.rage})` : `rgba(255,110,140,${0.5 * clamp(f.blush, 0, 1)})`;
      ctx.beginPath(); ctx.ellipse(eA - R * 0.02, eyeY + R * 0.38, R * 0.17, R * 0.09, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(eB + R * 0.02, eyeY + R * 0.38, R * 0.15 * sxB, R * 0.09, 0, 0, TAU); ctx.fill();
    }
    if (f.rage > 0.6) { // cartoon temple vein
      ctx.strokeStyle = "#d62f2f"; ctx.lineWidth = 3.5;
      const vx = fx + R * 0.5, vy = -R * 0.55;
      ctx.beginPath(); ctx.moveTo(vx - 8, vy - 6); ctx.lineTo(vx, vy); ctx.lineTo(vx - 8, vy + 6); ctx.moveTo(vx + 8, vy - 6); ctx.lineTo(vx, vy); ctx.lineTo(vx + 8, vy + 6); ctx.stroke();
    }
    // beard + mouth
    const mx = fx + R * 0.07, my = R * 0.5;
    if (L.beard) {
      ctx.fillStyle = L.beard; ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.9;
      ctx.beginPath(); ctx.moveTo(-R * 0.93, R * 0.1);
      ctx.bezierCurveTo(-R * 0.9, R * 1.05, R * 0.9, R * 1.2, R * 0.92, R * 0.05);
      ctx.bezierCurveTo(R * 0.7, R * 0.45, R * 0.4, R * 0.36 + fx * 0.1, mx, R * 0.36);
      ctx.bezierCurveTo(-R * 0.3, R * 0.36, -R * 0.65, R * 0.42, -R * 0.93, R * 0.1);
      ctx.fill(); ctx.stroke();
    }
    drawMouth(ctx, mx, my, R, f, p.mouth, sd, lw * 0.75, skin);
    if (L.stache) {
      ctx.fillStyle = L.stache; ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.7;
      ctx.beginPath(); ctx.moveTo(mx - R * 0.4, my - R * 0.1); ctx.quadraticCurveTo(mx, my - R * 0.3, mx + R * 0.4, my - R * 0.1);
      ctx.quadraticCurveTo(mx + R * 0.1, my - R * 0.02, mx, my - R * 0.1); ctx.quadraticCurveTo(mx - R * 0.1, my - R * 0.02, mx - R * 0.4, my - R * 0.1); ctx.fill(); ctx.stroke();
    }
    // sweat + tears (gravity)
    if (f.sweat > 0.1) {
      const ph = (p.t * 0.9 + (p.seed ?? 0)) % 1;
      ctx.fillStyle = "#8fd3ff"; ctx.strokeStyle = OUT; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const q = (ph + i * 0.5) % 1;
        const sx = fx + R * (0.62 - i * 1.25), sy = -R * 0.62 + q * q * R * 1.1 + i * R * 0.1;
        ctx.globalAlpha = clamp(f.sweat, 0, 1) * (1 - q * 0.5);
        ctx.beginPath(); ctx.moveTo(sx, sy - 9); ctx.quadraticCurveTo(sx + 8, sy + 3, sx, sy + 8); ctx.quadraticCurveTo(sx - 8, sy + 3, sx, sy - 9); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (f.tear > 0.55) {
      for (const ex of [eA, eB]) {
        const q = (p.t * 0.8 + ex * 0.01) % 1;
        const ty = eyeY + R * 0.25 + q * q * R * 0.95;
        ctx.fillStyle = "#7ec8ff"; ctx.strokeStyle = "rgba(30,80,140,0.7)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(ex, ty - 7); ctx.quadraticCurveTo(ex + 6, ty + 3, ex, ty + 7); ctx.quadraticCurveTo(ex - 6, ty + 3, ex, ty - 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(140,210,255,0.6)"; ctx.fillRect(ex - 3, eyeY + R * 0.2, 6, Math.min(ty - eyeY - R * 0.2, R * 0.7));
      }
    }
  }
  // ---- hair / headwear ----
  const hs = L.hairStyle;
  const bump = (p.bounce || 0) * R * 0.08;
  const fillHair = (col: string, clipFn?: () => void) => {
    ctx.fillStyle = col; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.fill(); ctx.save(); ctx.clip();
    ctx.fillStyle = dk(col, 0.7);
    if (sd > 0) ctx.fillRect(R * 0.32, -R * 2, R * 2, R * 3); else ctx.fillRect(-R * 2.3, -R * 2, R * 2, R * 3);
    ctx.restore(); ctx.stroke(); clipFn && clipFn();
  };
  if (back) {
    ctx.beginPath(); ctx.ellipse(0, -R * 0.05, R * 1.02, R * 1.03, 0, 0, TAU);
    if (hs === "bald" || hs === "comb") fillHair(L.skin); else fillHair(hs === "topi" ? L.hair : L.hairAlt && hs === "scarf" ? L.hairAlt : L.hair);
  }
  if (hs === "quiff" || hs === "short") {
    hairPath(ctx, R, back ? 0 : fx, bump); fillHair(L.hair);
    if (hs === "quiff") {
      ctx.beginPath(); ctx.ellipse(R * 0.45 + fx * 0.3, -R * 1.2 + bump * 2, R * 0.52, R * 0.3, -0.3 + (p.bounce || 0) * 0.15, 0, TAU); fillHair(L.hair);
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(R * 0.25, -R * 0.8, R * 0.55, Math.PI * 1.2, Math.PI * 1.55); ctx.stroke();
    }
  } else if (hs === "bald" || hs === "comb") {
    ctx.fillStyle = L.hair; ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.8;
    ctx.beginPath(); ctx.ellipse(-R * 0.88, -R * 0.02, R * 0.22, R * 0.42, 0.1, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(-sd * R * 0.2 + R * 0.05, -R * 0.1, R * 0.82, Math.PI * 1.15, Math.PI * 1.42); ctx.stroke(); // head shine
    if (hs === "comb") { ctx.strokeStyle = L.hair; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-R * 0.7 + i * 12, -R * 0.78 + i * 4); ctx.quadraticCurveTo(-R * 0.1, -R * 1.0 + i * 4, R * 0.4 + i * 6, -R * 0.92); ctx.stroke(); } }
  } else if (hs === "topi") {
    ctx.beginPath(); ctx.moveTo(-R * 0.97, -R * 0.3); ctx.quadraticCurveTo(-R * 0.9, -R * 1.5, 0, -R * 1.45); ctx.quadraticCurveTo(R * 0.9, -R * 1.5, R * 0.97, -R * 0.3);
    ctx.quadraticCurveTo(0, -R * 0.5, -R * 0.97, -R * 0.3); ctx.closePath();
    ctx.fillStyle = "#f7f4ea"; ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = "#b9b3a0"; ctx.lineWidth = 2.5;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * R * 0.22, -R * 0.4); ctx.lineTo(i * R * 0.15, -R * 1.5); ctx.stroke(); }
    ctx.fillStyle = dk("#f7f4ea", 0.85); if (sd > 0) ctx.fillRect(R * 0.4, -R * 2, R, R * 2); else ctx.fillRect(-R * 1.4, -R * 2, R, R * 2);
    ctx.restore(); ctx.stroke();
    ctx.fillStyle = L.hair; ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.7;
    ctx.beginPath(); ctx.ellipse(-R * 0.9, R * 0.0, R * 0.12, R * 0.3, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (hs === "cap") {
    ctx.beginPath(); ctx.moveTo(-R * 1.0, -R * 0.2); ctx.bezierCurveTo(-R * 1.1, -R * 1.5, R * 1.1, -R * 1.5, R * 1.0, -R * 0.25); ctx.quadraticCurveTo(0, -R * 0.4, -R * 1.0, -R * 0.2); ctx.closePath();
    fillHair(L.hairAlt || "#c0392b");
    ctx.beginPath(); ctx.ellipse(R * 0.85 + fx * 0.3, -R * 0.35, R * 0.6, R * 0.13, 0.08, 0, TAU); fillHair(dk(L.hairAlt || "#c0392b", 0.85));
  } else if (hs === "scarf") {
    hairPath(ctx, R, back ? 0 : fx, 0); fillHair(L.hairAlt || "#7b3fa0");
  } else if (hs === "bun") {
    hairPath(ctx, R, back ? 0 : fx, 0); fillHair(L.hair);
    ctx.beginPath(); ctx.arc(-R * 0.55, -R * 1.2, R * 0.32, 0, TAU); fillHair(L.hair);
  }
  // sunglasses pushed up on forehead
  if (L.glasses === "sun" && p.shades === "up" && !back) {
    ctx.fillStyle = "#14101c"; ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.8;
    ctx.save(); ctx.translate(fx * 0.8, -R * 0.62); ctx.rotate(-0.05);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(s * R * 0.34 - R * 0.27, -R * 0.12, R * 0.54, R * 0.26, R * 0.1); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-R * 0.07, 0); ctx.lineTo(R * 0.07, 0); ctx.stroke(); ctx.restore();
  }
}

function torsoPath(ctx: Ctx, tw: number, belly: number, tunic: number) {
  const ww = 32 * tw, sw = 38 * tw;
  ctx.beginPath();
  ctx.moveTo(-ww, 0);
  ctx.lineTo(-ww - tunic * 8, tunic * 85);
  ctx.quadraticCurveTo(0, tunic * 95, ww + tunic * 8, tunic * 85);
  ctx.lineTo(ww, 0);
  ctx.bezierCurveTo(ww + belly * 22, -T * 0.25, ww + belly * 10, -T * 0.55, sw, -T * 0.9);
  ctx.lineTo(12, -T * 1.0);
  ctx.lineTo(-12, -T * 1.0);
  ctx.lineTo(-sw, -T * 0.9);
  ctx.bezierCurveTo(-ww - 2, -T * 0.55, -ww - belly * 8, -T * 0.25, -ww, 0);
  ctx.closePath();
}

export function drawHuman(ctx: Ctx, L: Look, p: Pose): any {
  const s = p.scale * (L.h ?? 1);
  const f = p.facing;
  const yaw = clamp(p.yaw, 0, 1);
  const sd = LIGHT.dx * f; // shadow side in local space
  const sqx = 1 + p.squash * 0.08, sqy = 1 - p.squash * 0.1;
  const k = 0.3 + 0.8 * (1 - yaw * 0.85);
  const hh = 20, sw = 34;
  const lean = p.lean;
  const upx = Math.sin(lean), upy = -Math.cos(lean), px_ = Math.cos(lean), py_ = Math.sin(lean);
  const arm = (a: number[], sh: number[]) => {
    const e = [sh[0] + UA * Math.sin(a[0]), sh[1] + UA * Math.cos(a[0])];
    const w = [e[0] + FA * Math.sin(a[0] + a[1]), e[1] + FA * Math.cos(a[0] + a[1])];
    return { sh, e, w };
  };
  const leg = (a: number[], hp: number[]) => {
    const kn = [hp[0] + TH * Math.sin(a[0]), hp[1] + TH * Math.cos(a[0])];
    const sa = a[0] - a[1];
    const an = [kn[0] + SH * Math.sin(sa), kn[1] + SH * Math.cos(sa)];
    return { hp, kn, an, sa };
  };
  const breath = Math.sin(p.t * 2.1) * 1.6 + p.breath;
  const neck = [T * upx, T * upy - breath * 0.4];
  const shBase = [neck[0] - 0.13 * T * upx, neck[1] - 0.13 * T * upy];
  const shF = [shBase[0] - px_ * sw * k * 0.8, shBase[1] - py_ * sw * k * 0.8];
  const shN = [shBase[0] + px_ * sw * k * 0.8, shBase[1] + py_ * sw * k * 0.8];
  const hipF = [-hh * k, 0], hipN = [hh * k, 0];
  const aF = arm(p.aL, shF), aN = arm(p.aR, shN);
  const lF = leg(p.lL, hipF), lN = leg(p.lR, hipN);
  const maxAn = Math.max(lF.an[1], lN.an[1]) + ANK;
  const hipY = p.hipY !== undefined ? p.hipY : p.ground - p.lift - s * sqy * maxAn;
  const hipX = p.x + (p.hipX ?? 0);
  const W = (q: number[]) => ({ x: hipX + f * s * sqx * q[0], y: hipY + s * sqy * q[1] });
  const alpha = p.alpha ?? 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  // ---- shadows on ground (animated contact + cast) ----
  const footH = (an: number[]) => Math.max(0, p.ground - (hipY + s * sqy * (an[1] + ANK)));
  const air = clamp(p.lift / 220, 0, 1);
  const castW = (34 + 60 * LIGHT.len) * s * (1 - air * 0.4);
  ctx.fillStyle = `rgba(20,16,40,${0.26 * (1 - air * 0.8)})`;
  ctx.beginPath(); ctx.ellipse(p.x + LIGHT.dx * castW * 0.4, p.ground + 5, castW, 12 * s, 0, 0, TAU); ctx.fill();
  for (const l of [lF, lN]) {
    const h = footH(l.an), w = W(l.an);
    ctx.fillStyle = `rgba(20,16,40,${0.45 * clamp(1 - h / 60, 0, 1)})`;
    ctx.beginPath(); ctx.ellipse(w.x + f * 8 * s, p.ground + 3, 30 * s, 7.5 * s, 0, 0, TAU); ctx.fill();
  }
  ctx.translate(hipX, hipY);
  ctx.scale(f * s * sqx, s * sqy);
  const tw = 1 - 0.38 * yaw;
  const skin = L.skin;
  const shirt = L.shirt;
  const longSleeve = L.sleeve === "long";
  const drawArm = (a: any, hand: string, side: number) => {
    outlineLine(ctx, [a.sh, a.e, a.w], 24);
    const col1 = longSleeve || L.outfit !== "tee" ? shirt : shirt;
    capsule(ctx, a.sh[0], a.sh[1], a.e[0], a.e[1], 25, col1, sd);
    capsule(ctx, a.e[0], a.e[1], a.w[0], a.w[1], 22, longSleeve ? shirt : skin, sd);
    if (!longSleeve && L.outfit === "tee") { /* short sleeve: skin forearm */ }
    drawHand(ctx, hand, a.w[0], a.w[1], a.e[0], a.e[1], skin, sd);
  };
  const drawLeg = (l: any, col: string) => {
    outlineLine(ctx, [l.hp, l.kn, l.an], 30);
    capsule(ctx, l.hp[0], l.hp[1], l.kn[0], l.kn[1], 31, col, sd);
    capsule(ctx, l.kn[0], l.kn[1], l.an[0], l.an[1], 28, col, sd);
    // shoe with heel-to-toe roll
    const roll = clamp(-l.sa * 0.75, -0.55, 0.7);
    ctx.save(); ctx.translate(l.an[0], l.an[1] + 6); ctx.rotate(roll);
    ctx.fillStyle = L.shoe; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(8, -8); ctx.quadraticCurveTo(34, -2, 36, 8); ctx.lineTo(36, 11); ctx.lineTo(-15, 11); ctx.quadraticCurveTo(-18, 2, -14, -6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = dk(L.shoe, 0.6); ctx.fillRect(-15, 7, 51, 4);
    ctx.fillStyle = "#fff"; ctx.globalAlpha = alpha * (L.shoe === "#f2f2f2" ? 0 : 0.0);
    ctx.restore();
  };
  const legCol = L.lungi ? skin : L.pants;
  const back = !!p.back;
  if (!back) { drawArm(aF, p.handL, -1); } else drawArm(aF, p.handL, -1);
  drawLeg(lF, legCol); drawLeg(lN, legCol);
  // lower garments (lungi / tunic) over legs
  const tunic = L.outfit === "panjabi" ? 1 : L.outfit === "kameez" ? 1.25 : 0;
  if (L.lungi) {
    const sway = Math.sin(p.t * 3) * 2 + (lN.an[0] - lN.hp[0]) * 0.1;
    ctx.fillStyle = L.lungi; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(-36, -4); ctx.lineTo(36, -4); ctx.lineTo(48 + sway + lN.kn[0] * 0.25, 128); ctx.quadraticCurveTo(0, 138, -46 + sway + lF.kn[0] * 0.25, 128); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); ctx.strokeStyle = dk(L.lungi, 0.7); ctx.lineWidth = 3;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 13, 0); ctx.lineTo(i * 15, 140); ctx.stroke(); }
    for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(-60, 20 + j * 30); ctx.lineTo(60, 20 + j * 30); ctx.stroke(); }
    ctx.fillStyle = dk(L.lungi); if (sd > 0) ctx.fillRect(10, -10, 60, 160); else ctx.fillRect(-70, -10, 60, 160);
    ctx.restore(); ctx.stroke();
  }
  // torso
  ctx.save();
  ctx.translate(0, -breath * 0.3);
  ctx.rotate(lean);
  const belly = L.belly ?? 0;
  torsoPath(ctx, tw, belly, tunic);
  ctx.fillStyle = shirt; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = dk(shirt);
  if (sd > 0) ctx.fillRect(tw * 8, -T * 1.2, 80, T * 2.6 + 120); else ctx.fillRect(-80 - tw * 8, -T * 1.2, 80, T * 2.6 + 120);
  if (L.outfit === "suit") {
    ctx.fillStyle = "#fbfbfb"; ctx.beginPath(); ctx.moveTo(-13, -T); ctx.lineTo(13, -T); ctx.lineTo(3, -T * 0.52); ctx.lineTo(-3, -T * 0.52); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-13, -T); ctx.lineTo(0, -T * 0.5); ctx.lineTo(13, -T); ctx.stroke();
    ctx.strokeStyle = dk(shirt, 0.55); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -T * 0.5); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = dk(shirt, 0.55); ctx.fillRect(-18 * tw, -T * 0.28, 12, 4); // pocket
  } else if (L.outfit === "tee") {
    ctx.strokeStyle = dk(shirt, 0.6); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -T); ctx.lineTo(0, -T * 0.86); ctx.lineTo(12, -T); ctx.stroke();
    ctx.fillStyle = L.trim || "#ffd23f"; ctx.beginPath(); ctx.arc(10 * tw, -T * 0.55, 13, 0, TAU); ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(10 * tw - 7, -T * 0.55 + 3); ctx.quadraticCurveTo(10 * tw, -T * 0.55 - 8, 10 * tw + 7, -T * 0.55 - 2); ctx.stroke();
  } else if (L.outfit === "panjabi" || L.outfit === "kameez") {
    ctx.strokeStyle = L.trim || dk(shirt, 0.6); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -T); ctx.lineTo(0, -T * 0.55); ctx.stroke();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = L.trim || "#999"; ctx.beginPath(); ctx.arc(4, -T * 0.88 + i * 14, 2.5, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = dk(shirt, 0.82); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-10, 20); ctx.lineTo(-14, 80); ctx.moveTo(12, 25); ctx.lineTo(16, 82); ctx.stroke();
  } else {
    ctx.strokeStyle = dk(shirt, 0.6); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -T * 0.9); ctx.lineTo(0, 0); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.stroke();
  // belt / waist
  if (L.outfit !== "panjabi" && L.outfit !== "kameez") { ctx.fillStyle = L.outfit === "suit" ? "#1b1b22" : dk(L.pants, 0.6); ctx.fillRect(-30 * tw - 2, -9, 62 * tw + 4, 9); ctx.fillStyle = "#d9b84a"; ctx.fillRect(-4 + 8 * tw, -9, 9, 9); }
  // tie swings with the body (secondary motion)
  if (L.tie && !back) {
    const sw2 = p.bounce * 5 + (aN.e[0] - aN.sh[0]) * 0.04 + Math.sin(p.t * 1.4) * 1.2;
    ctx.fillStyle = L.tie; ctx.strokeStyle = OUT; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(-6, -T * 0.98); ctx.lineTo(7, -T * 0.98); ctx.lineTo(10 + sw2 * 0.4, -T * 0.86); ctx.lineTo(11 + sw2, -T * 0.4); ctx.lineTo(1 + sw2 * 1.1, -T * 0.32); ctx.lineTo(-8 + sw2, -T * 0.42); ctx.lineTo(-6 + sw2 * 0.4, -T * 0.86); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dk(L.tie); ctx.beginPath(); ctx.moveTo(1 + sw2, -T * 0.86); ctx.lineTo(10 + sw2 * 0.4, -T * 0.86); ctx.lineTo(11 + sw2, -T * 0.4); ctx.lineTo(1 + sw2 * 1.1, -T * 0.32); ctx.closePath(); ctx.fill();
  }
  if (L.chain && !back) {
    const sw2 = p.bounce * 8 + Math.sin(p.t * 1.7) * 1.5;
    ctx.strokeStyle = "#ffcf3a"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-14, -T * 0.98); ctx.quadraticCurveTo(sw2 * 0.6, -T * 0.62, 14, -T * 0.98); ctx.stroke();
    ctx.fillStyle = "#ffcf3a"; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sw2 * 0.5, -T * 0.7, 8, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // neck
  const hr = L.headR ?? 60;
  const headC = [neck[0] + upx * hr * 0.88 + p.headNod * 8, neck[1] + upy * hr * 0.88 + Math.abs(p.headNod) * 2 - breath * 0.2];
  outlineLine(ctx, [[neck[0] - upx * 10, neck[1] - upy * 10 - breath * 0.2], headC], 22);
  capsule(ctx, neck[0] - upx * 10, neck[1] - upy * 10, headC[0], headC[1] + 6, 22, skin, sd);
  // head
  ctx.save();
  ctx.translate(headC[0], headC[1] - breath * 0.2);
  ctx.rotate(lean * 0.4 + p.headTilt);
  const face = p.face || expr("neutral");
  drawHead(ctx, L, p, face, sd);
  ctx.restore();
  drawArm(aN, p.handR, 1);
  ctx.restore();
  ctx.globalAlpha = 1;
  const hd = W(headC);
  return { head: { x: hd.x, y: hd.y - 4 }, handL: W(aF.w), handR: W(aN.w), footL: W(lF.an), footR: W(lN.an), hip: { x: hipX, y: hipY }, chest: W([neck[0] * 0.6, neck[1] * 0.6]), hipY, s, f };
}

// ===================== THE GOAT =====================
export interface GoatPose {
  x: number; ground: number; scale: number; facing: number; t: number;
  walk: number; moving: number; chew: number; ear: number; nod: number; tilt: number;
  tag: "price" | "cuffs" | "none"; swing: number; bounce: number; face: Face; blink: number; wink?: number;
  mouth?: Mouth | null; look?: number; laugh?: number; rear?: number;
}
export function drawGoat(ctx: Ctx, g: GoatPose, fontStack: string): any {
  const s = g.scale, f = g.facing, sd = LIGHT.dx * f;
  const cream = "#f3e6c8", brown = "#8a5632", horn = "#d9b678";
  const t = g.t;
  const br = Math.sin(t * 2) * 1.5;
  ctx.save();
  ctx.translate(g.x, g.ground);
  // ground shadow
  const castW = (130 + 80 * LIGHT.len) * s * 0.9;
  ctx.fillStyle = "rgba(20,16,40,0.26)";
  ctx.beginPath(); ctx.ellipse(LIGHT.dx * castW * 0.25, 6, castW, 14 * s, 0, 0, TAU); ctx.fill();
  ctx.scale(f * s, s);
  const ph = g.walk;
  const mv = g.moving;
  const legs: [number, number, number][] = [[-78, 0.5, 1], [-60, 0, 0], [92, 0, 1], [76, 0.5, 0]]; // x, phase offset, far?
  const drawLeg = (lx: number, po: number, far: boolean) => {
    const a = Math.sin(ph + po * TAU) * 0.55 * mv;
    const lift = Math.max(0, Math.cos(ph + po * TAU)) * 22 * mv;
    const top: [number, number] = [lx, -95];
    const kx = lx + Math.sin(a) * 48, ky = -95 + 50 - (a > 0 ? 0 : 0) - lift * 0.5;
    const hx = kx + Math.sin(a * 0.4 - 0.1 * mv) * 40, hy = -8 - lift;
    const col = far ? dk(cream, 0.88) : cream;
    outlineLine(ctx, [top, [kx, ky], [hx, hy - 8]], 28);
    capsule(ctx, top[0], top[1], kx, ky, 28, col, sd);
    capsule(ctx, kx, ky, hx, hy - 8, 22, col, sd);
    ctx.fillStyle = "#3a2a2a"; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.roundRect(hx - 15, hy - 14, 30, 22, 6); ctx.fill(); ctx.stroke();
    // contact shadow
    ctx.fillStyle = `rgba(20,16,40,${0.4 * clamp(1 - lift / 20, 0, 1)})`;
    ctx.beginPath(); ctx.ellipse(hx, 4, 26, 6, 0, 0, TAU); ctx.fill();
  };
  drawLeg(legs[1][0], legs[1][1], true); drawLeg(legs[3][0], legs[3][1], true);
  // tail
  ctx.fillStyle = cream; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
  const tailF = Math.sin(t * 5) * 0.2 + g.bounce * 0.2;
  ctx.save(); ctx.translate(-118, -168 + br); ctx.rotate(-0.5 + tailF);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-10, -22, -4, -42); ctx.lineTo(8, -6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  // body
  const bodyY = -140 + br - g.bounce * 3;
  ctx.beginPath(); ctx.ellipse(0, bodyY, 128, 72 - br * 0.3, 0, 0, TAU);
  ctx.fillStyle = cream; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = dk(cream, 0.8);
  ctx.fillRect(-200, -260, 400, 400);
  ctx.fillStyle = cream; ctx.beginPath(); ctx.ellipse(-sd * 24, bodyY - 20, 132, 78, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = brown; ctx.beginPath(); ctx.ellipse(-30, bodyY - 20, 44, 30, 0.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(55, bodyY + 22, 28, 18, -0.3, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, bodyY, 128, 72 - br * 0.3, 0, 0, TAU); ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.stroke();
  drawLeg(legs[0][0], legs[0][1], false); drawLeg(legs[2][0], legs[2][1], false);
  // neck
  const hx0 = 150, hy0 = -228 + br - g.bounce * 4 + g.nod * 14;
  outlineLine(ctx, [[84, bodyY - 20], [hx0, hy0 + 22]], 74);
  capsule(ctx, 84, bodyY - 20, hx0, hy0 + 22, 74, cream, sd);
  // collar + bell + tag
  ctx.save(); ctx.translate(120, -176 + br);
  ctx.strokeStyle = OUT; ctx.lineWidth = 17 + lw * 2; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-26, -10); ctx.lineTo(28, 6); ctx.stroke();
  ctx.strokeStyle = "#e13a3a"; ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(-26, -10); ctx.lineTo(28, 6); ctx.stroke();
  ctx.strokeStyle = "#ffcf3a"; ctx.lineWidth = 3; ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.moveTo(-26, -10); ctx.lineTo(28, 6); ctx.stroke(); ctx.setLineDash([]);
  // pendulum swing for bell and tag
  const sw = g.swing;
  ctx.save(); ctx.translate(30, 10); ctx.rotate(sw * 0.7 + Math.sin(t * 3.5) * 0.04 * mv);
  ctx.fillStyle = "#ffcf3a"; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
  ctx.beginPath(); ctx.arc(0, 22, 17, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-17, 24); ctx.lineTo(17, 24); ctx.stroke();
  ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(0, 32, 4, 0, TAU); ctx.fill();
  ctx.restore();
  if (g.tag !== "none") {
    ctx.save(); ctx.translate(-6, 6); ctx.rotate(sw);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
    if (g.tag === "price") {
      ctx.shadowColor = "#ff2040"; ctx.shadowBlur = 24;
      ctx.fillStyle = "#ff2748"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.roundRect(-92, 20, 184, 78, 12); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = `800 40px ${fontStack}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.strokeText("১৫,০০,০০০ ৳", 0, 60); ctx.fillText("১৫,০০,০০০ ৳", 0, 60);
    } else {
      // handcuffs in place of the price tag
      ctx.strokeStyle = OUT; ctx.fillStyle = "#c9d3dc"; ctx.lineWidth = 4;
      for (const cx of [-34, 34]) { ctx.lineWidth = 17; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(cx, 58, 26, 0, TAU); ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = "#cfd8e0"; ctx.beginPath(); ctx.arc(cx, 58, 26, 0, TAU); ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = "#7d8a97"; ctx.beginPath(); ctx.arc(cx, 58, 26, 0.3, 1.7); ctx.stroke(); }
      ctx.lineWidth = 9; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-10, 56); ctx.lineTo(10, 56); ctx.stroke();
      ctx.lineWidth = 4; ctx.strokeStyle = "#cfd8e0"; ctx.beginPath(); ctx.moveTo(-10, 56); ctx.lineTo(10, 56); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3; const gl = (t * 0.8) % 1; ctx.beginPath(); ctx.moveTo(-60 + gl * 120, 40); ctx.lineTo(-48 + gl * 120, 52); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  // head
  ctx.save();
  ctx.translate(hx0, hy0);
  ctx.rotate(g.tilt);
  // horns
  for (const sx of [-1, 1]) {
    ctx.strokeStyle = OUT; ctx.lineWidth = 22 + lw * 2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(sx * 26, -50); ctx.bezierCurveTo(sx * 34, -100, sx * 10, -130, sx * -4, -128); ctx.stroke();
    ctx.strokeStyle = horn; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(sx * 26, -50); ctx.bezierCurveTo(sx * 34, -100, sx * 10, -130, sx * -4, -128); ctx.stroke();
    ctx.strokeStyle = dk(horn, 0.7); ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const q = 0.2 + i * 0.2; ctx.beginPath(); ctx.arc(sx * (26 + q * 6), -50 - q * 70, 9, 0, 3.14); ctx.stroke(); }
  }
  // ears — long, flap (secondary motion)
  const flap = g.ear * 0.5 + Math.sin(t * 6) * 0.04 * (g.chew > 0 ? 1 : 0.3) + g.bounce * 0.1;
  for (const sx of [-1, 1]) {
    ctx.save(); ctx.translate(sx * 46, -20); ctx.rotate(sx * (0.35 + flap + (sx > 0 ? 0.06 : 0)));
    ctx.fillStyle = brown; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.quadraticCurveTo(sx * 70, -22, sx * 96, 6); ctx.quadraticCurveTo(sx * 60, 22, 0, 16); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e8a8a0"; ctx.beginPath(); ctx.moveTo(sx * 10, -4); ctx.quadraticCurveTo(sx * 60, -8, sx * 80, 6); ctx.quadraticCurveTo(sx * 50, 10, sx * 10, 8); ctx.fill();
    ctx.restore();
  }
  // face shape
  ctx.beginPath(); ctx.ellipse(0, 0, 54, 62, 0, 0, TAU);
  ctx.fillStyle = cream; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = dk(cream, 0.8); ctx.fillRect(-80, -80, 160, 170);
  ctx.fillStyle = cream; ctx.beginPath(); ctx.ellipse(-sd * 10, -4, 56, 64, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = brown; ctx.beginPath(); ctx.ellipse(0, -38, 14, 24, 0, 0, TAU); ctx.fill(); // forehead stripe
  ctx.restore();
  ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(0, 0, 54, 62, 0, 0, TAU); ctx.stroke();
  // muzzle
  const chewX = Math.sin(g.chew * 7) * 5 * (g.chew > 0 ? 1 : 0);
  ctx.fillStyle = "#f9d9cf"; ctx.beginPath(); ctx.ellipse(chewX * 0.5, 34, 33, 25, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = OUT;
  ctx.beginPath(); ctx.ellipse(-10 + chewX * 0.5, 24, 4, 6, 0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(10 + chewX * 0.5, 24, 4, 6, -0.3, 0, TAU); ctx.fill();
  // eyes
  const fc = g.face;
  const eo = (side: number) => {
    const wnk = side === 1 ? (g.wink ?? 0) : 0;
    return clamp(fc.eye * (1 - g.blink) * (1 - wnk), 0, 1.6);
  };
  for (const side of [-1, 1]) {
    const cx = side * 25, cy = -8;
    const isW = (g.wink ?? 0) > 0.5 && side === 1;
    drawEye(ctx, cx, cy, 15, 15, isW ? 0.08 : eo(side), fc, { skin: cream, look: g.look ?? 0, sd, iris: "#ffcf3a", hor: true, lineW: 3.2, pupilR: 5.5, happyOK: false });
    // brow ridge
    const inner = -side;
    const by = cy - 24 - fc.brow * 12 + (side === -1 ? -1 : 1) * fc.asym * 5;
    const inY = fc.tilt < 0 ? -fc.tilt * 13 : -fc.tilt * 11;
    ctx.strokeStyle = brown; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx - inner * 20, by - inY * 0.2); ctx.quadraticCurveTo(cx, by - 4, cx + inner * 20, by + inY); ctx.stroke();
  }
  // mouth
  const mo = g.mouth ? g.mouth.open : Math.max(fc.open, g.laugh ?? 0) ;
  const smile = fc.smile;
  const my = 46;
  ctx.lineCap = "round";
  if (mo > 0.12) {
    ctx.fillStyle = "#4a1626"; ctx.strokeStyle = OUT; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(-24 + chewX, my - smile * 5); ctx.quadraticCurveTo(0, my - 2, 24 + chewX, my - smile * 9); ctx.quadraticCurveTo(0, my + 12 + mo * 26, -24 + chewX, my - smile * 5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e0556d"; ctx.beginPath(); ctx.ellipse(chewX, my + 12 + mo * 14, 13, 7 * mo + 2, 0, 0, TAU); ctx.fill();
    if (fc.teeth > 0.3) { ctx.fillStyle = "#fff"; ctx.fillRect(-9 + chewX, my - 2, 18, 8); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.strokeRect(-9 + chewX, my - 2, 18, 8); }
  } else {
    const chewOpen = (g.chew > 0 ? Math.abs(Math.sin(g.chew * 7)) * 3 : 0);
    ctx.strokeStyle = OUT; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-24 + chewX, my - smile * 3 + chewOpen); ctx.quadraticCurveTo(0 + chewX, my + 10 + smile * 6 + chewOpen, 24 + chewX, my - smile * 10 - fc.asym * 3); ctx.stroke();
  }
  // beard
  ctx.fillStyle = cream; ctx.strokeStyle = OUT; ctx.lineWidth = lw * 0.9;
  ctx.beginPath(); ctx.moveTo(-9 + chewX * 0.6, 56); ctx.quadraticCurveTo(0, 104 + Math.sin(t * 4) * 3 + g.bounce * 5, 9 + chewX * 0.6, 56); ctx.fill(); ctx.stroke();
  // sweat/tear support
  if (fc.sweat > 0.2) { ctx.fillStyle = "#8fd3ff"; ctx.beginPath(); ctx.arc(46, -34 + ((t * 0.9) % 1) * 30, 5, 0, TAU); ctx.fill(); }
  ctx.restore();
  // chew crumbs: grass blade in mouth
  ctx.restore();
  return { head: { x: g.x + f * s * hx0, y: g.ground + s * hy0 }, tag: { x: g.x + f * s * 120, y: g.ground - s * 150 } };
}
export { lt };
