import { cel, ell, poly, rrect, stroke, flat, Ctx, INK, isSil, getLight } from "./draw";
import { clamp, lerp, mix, frac, hash } from "./math";
import type { Design, Mods } from "./designs";

export interface FaceState {
  brHL: number; brHR: number; // brow height  (-1..1)
  brTL: number; brTR: number; // brow tilt (+ angry, - sad)
  arch: number;
  eyeL: number; eyeR: number; // lid openness 0..1.2
  slant: number; happy: number;
  lx: number; ly: number; pupil: number;
  mOpen: number; mWide: number; mSmile: number; mSkew: number;
  mTeeth: number; mTongue: number; mPress: number; mBite: number;
  blush: number; tears: number; sweat: number; pale: number; red: number;
  vein: number; nose: number; fore: number; dizzy: number;
  tilt: number; nod: number; glY: number;
}

export const NEUTRAL: FaceState = {
  brHL: 0, brHR: 0, brTL: 0, brTR: 0, arch: 0.3,
  eyeL: 0.9, eyeR: 0.9, slant: 0, happy: 0,
  lx: 0, ly: 0, pupil: 1,
  mOpen: 0, mWide: 0.45, mSmile: 0.12, mSkew: 0,
  mTeeth: 0, mTongue: 0, mPress: 0, mBite: 0,
  blush: 0, tears: 0, sweat: 0, pale: 0, red: 0,
  vein: 0, nose: 0, fore: 0, dizzy: 0,
  tilt: 0, nod: 0, glY: -4,
};

const P: Record<string, Partial<FaceState>> = {
  neutral: {},
  deadpan: { brHL: -0.2, brHR: -0.25, eyeL: 0.55, eyeR: 0.55, mSmile: 0, mPress: 0.5 },
  joy: { brHL: 0.55, brHR: 0.5, brTL: -0.1, brTR: -0.1, eyeL: 0.85, eyeR: 0.85, happy: 0.8, mOpen: 0.5, mWide: 0.95, mSmile: 1, mTeeth: 1, blush: 0.35, tilt: 0.06 },
  excited: { brHL: 0.85, brHR: 0.75, eyeL: 1.05, eyeR: 1.05, mOpen: 0.4, mWide: 0.8, mSmile: 0.7, mTeeth: 0.8, pupil: 1.08, blush: 0.1 },
  sly: { brHL: 0.5, brHR: -0.15, brTL: -0.1, brTR: 0.5, eyeL: 0.7, eyeR: 0.5, slant: 0.25, mSmile: 0.85, mSkew: 0.9, mWide: 0.6, mTeeth: 0.2, lx: 0.5, ly: -0.1, tilt: -0.08 },
  smug: { brHL: 0.3, brHR: 0.15, eyeL: 0.55, eyeR: 0.55, slant: 0.15, mSmile: 0.75, mSkew: -0.5, mWide: 0.65, tilt: 0.08, nod: -0.2 },
  shock: { brHL: 1, brHR: 1, brTL: -0.25, brTR: -0.25, eyeL: 1.18, eyeR: 1.18, pupil: 0.55, mOpen: 0.85, mWide: 0.4, mSmile: -0.15, pale: 0.55, sweat: 0.4, nod: -0.25 },
  fear: { brHL: 0.85, brHR: 0.85, brTL: -0.95, brTR: -0.95, eyeL: 1.12, eyeR: 1.12, pupil: 0.55, mOpen: 0.4, mWide: 0.75, mSmile: -0.5, mTeeth: 0.6, pale: 1, sweat: 1, fore: 0.6 },
  angry: { brHL: -0.5, brHR: -0.5, brTL: 1, brTR: 1, eyeL: 0.72, eyeR: 0.72, slant: 0.85, mOpen: 0.2, mWide: 0.85, mSmile: -0.65, mTeeth: 1, red: 0.9, vein: 1, nose: 0.55, fore: 0.5 },
  disappointed: { brHL: 0.05, brHR: 0.05, brTL: -0.7, brTR: -0.6, eyeL: 0.55, eyeR: 0.55, slant: -0.45, mSmile: -0.85, mWide: 0.5, ly: 0.5, lx: -0.3, pale: 0.2, nod: 0.3, fore: 0.3 },
  sarcastic: { brHL: 0.85, brHR: -0.35, brTL: -0.1, brTR: 0.45, eyeL: 0.72, eyeR: 0.5, slant: 0.35, mSmile: 0.7, mSkew: 0.85, mWide: 0.55, lx: 0.6, tilt: -0.1, nod: -0.15 },
  pain: { brHL: -0.2, brHR: -0.2, brTL: 0.9, brTR: 0.9, eyeL: 0.04, eyeR: 0.04, slant: 0.6, mOpen: 0.5, mWide: 0.9, mSmile: -0.45, mTeeth: 1, sweat: 0.7, nose: 0.65, fore: 1, pale: 0.25 },
  sad: { brHL: 0.25, brHR: 0.25, brTL: -1, brTR: -1, eyeL: 0.5, eyeR: 0.5, slant: -0.75, mSmile: -1, mWide: 0.35, tears: 0.9, blush: 0.15, ly: 0.5, nod: 0.3 },
  dazed: { brHL: 0.2, brHR: -0.1, brTL: -0.3, brTR: -0.2, eyeL: 0.72, eyeR: 0.62, pupil: 0.6, mOpen: 0.22, mWide: 0.5, mSmile: -0.1, dizzy: 1, tilt: 0.12, pale: 0.2 },
  bliss: { brHL: 0.45, brHR: 0.4, eyeL: 0.05, eyeR: 0.05, happy: 0.55, mSmile: 0.8, mWide: 0.7, blush: 0.5, tilt: 0.08, nod: -0.3 },
  worried: { brHL: 0.3, brHR: 0.3, brTL: -0.85, brTR: -0.85, eyeL: 0.9, eyeR: 0.9, mSmile: -0.35, mBite: 1, fore: 1, lx: -0.6, ly: 0.2, sweat: 0.25 },
  confused: { brHL: 0.75, brHR: -0.2, brTL: -0.2, brTR: 0.2, eyeL: 0.85, eyeR: 0.8, mSmile: -0.15, mSkew: -0.5, mWide: 0.4, lx: 0.4, ly: -0.5, tilt: 0.12 },
  tired: { brHL: -0.2, brHR: -0.2, brTL: -0.2, brTR: -0.2, eyeL: 0.32, eyeR: 0.32, mOpen: 0.25, mWide: 0.5, mSmile: -0.1 },
  determined: { brHL: -0.35, brHR: -0.35, brTL: 0.6, brTR: 0.6, eyeL: 0.78, eyeR: 0.78, slant: 0.35, mPress: 1, mSmile: -0.15, mWide: 0.7 },
  grin: { brHL: 0.35, brHR: 0.3, brTL: 0.2, brTR: 0.2, eyeL: 0.8, eyeR: 0.8, happy: 0.35, mOpen: 0.25, mWide: 0.95, mSmile: 0.9, mTeeth: 1, blush: 0.15 },
  smirk: { brHL: 0.35, brHR: 0.0, brTR: 0.2, eyeL: 0.7, eyeR: 0.6, mSmile: 0.75, mSkew: 0.8, mWide: 0.55, tilt: -0.06 },
  proud: { brHL: 0.2, brHR: 0.2, eyeL: 0.7, eyeR: 0.7, mSmile: 0.6, mWide: 0.7, nod: -0.35, blush: 0.12 },
  wince: { brHL: -0.1, brHR: -0.1, brTL: 0.7, brTR: 0.7, eyeL: 0.2, eyeR: 0.2, slant: 0.5, mOpen: 0.3, mWide: 0.85, mSmile: -0.5, mTeeth: 1, nose: 0.5, fore: 0.7 },
  sneer: { brHL: 0.1, brHR: -0.3, brTL: 0.3, brTR: 0.5, eyeL: 0.6, eyeR: 0.5, slant: 0.4, mSmile: 0.3, mSkew: 0.7, nose: 0.7, mWide: 0.6, lx: 0.6, nod: -0.1 },
};
P.contempt = P.sarcastic;
export const EMOTIONS = Object.keys(P);

export function emotion(name: string, intensity = 6): FaceState {
  const p = P[name] ?? P.neutral;
  const k = clamp(intensity / 6, 0.1, 1.7);
  const out = { ...NEUTRAL } as FaceState;
  for (const key of Object.keys(p) as (keyof FaceState)[]) {
    const base = NEUTRAL[key];
    out[key] = base + ((p[key] as number) - base) * (key === "lx" || key === "ly" ? 1 : k);
  }
  out.eyeL = clamp(out.eyeL, 0, 1.25);
  out.eyeR = clamp(out.eyeR, 0, 1.25);
  out.pupil = clamp(out.pupil, 0.45, 1.2);
  return out;
}

export function lerpFace(a: FaceState, b: FaceState, u: number): FaceState {
  const out = { ...a } as FaceState;
  for (const k of Object.keys(a) as (keyof FaceState)[]) out[k] = lerp(a[k], b[k], u);
  return out;
}

export interface FaceOpts {
  turn: number;
  nod: number;
  t: number;
  seed: number;
}

const RX = 19;
const RY = 23;

function drawEye(ctx: Ctx, d: Design, f: FaceState, skin: string, side: -1 | 1, cx: number, cy: number, open: number, o: FaceOpts) {
  const inner = -side;
  ctx.save();
  ctx.translate(cx, cy);
  const eyeP = (c: Ctx) => ell(c, 0, 0, RX, RY);
  flat(ctx, eyeP, "#ffffff");
  ctx.save();
  ctx.beginPath();
  eyeP(ctx);
  ctx.clip();
  if (!isSil()) {
    // pupil
    const pr = 10.5 * f.pupil;
    const px = clamp(f.lx, -1, 1) * (RX - pr - 2);
    const py = clamp(f.ly, -1, 1) * (RY - pr - 3);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    // catch-light consistent with the scene light direction
    const L = getLight();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px + L.x * pr * 0.42, py + L.y * pr * 0.42, pr * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - L.x * pr * 0.35, py - L.y * pr * 0.35, pr * 0.13, 0, Math.PI * 2);
    ctx.fill();
    // wet shine builds before tears fall
    if (f.tears > 0.05) {
      ctx.fillStyle = "rgba(110,185,255,0.55)";
      ctx.fillRect(-RX, RY * (1 - 0.55 * f.tears), RX * 2, RY);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.beginPath();
      ctx.arc(-6, 8 + (1 - f.tears) * 4, 3 * f.tears + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    // upper lid (skin) – openness + angry/sad slant
    const yU = (x: number) =>
      -RY + (1 - open) * 2 * RY + f.slant * 13 * ((inner * x) / RX) + (1 - open) * 5 * (1 - (x / RX) ** 2);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(-RX - 4, -RY - 12);
    for (let i = -RX - 4; i <= RX + 4; i += 4) ctx.lineTo(i, yU(i));
    ctx.lineTo(RX + 4, -RY - 12);
    ctx.closePath();
    ctx.fill();
    // lower lid / cheek lift (happy ^ shape)
    if (f.happy > 0.02) {
      const yL = (x: number) => {
        const q = Math.max(0, 1 - (x / RX) ** 2);
        return RY * (1 - f.happy * (1.15 + q));
      };
      ctx.beginPath();
      ctx.moveTo(-RX - 4, RY + 12);
      for (let i = -RX - 4; i <= RX + 4; i += 4) ctx.lineTo(i, yL(i));
      ctx.lineTo(RX + 4, RY + 12);
      ctx.closePath();
      ctx.fill();
      if (f.happy > 0.15) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 5.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = -RX; i <= RX; i += 3) {
          const y = yL(i);
          if (i === -RX) ctx.moveTo(i, y);
          else ctx.lineTo(i, y);
        }
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  if (!isSil()) {
    // lash line (thick on top) + thin bottom
    const yU = (x: number) =>
      -RY + (1 - open) * 2 * RY + f.slant * 13 * ((inner * x) / RX) + (1 - open) * 5 * (1 - (x / RX) ** 2);
    ctx.strokeStyle = INK;
    ctx.lineCap = "round";
    ctx.lineWidth = d.lashes ? 7 : 6;
    ctx.beginPath();
    for (let i = -RX; i <= RX; i += 3) {
      const y = Math.max(-RY, yU(i)) ;
      const yy = Math.min(y, RY);
      const xx = i * (1 - (Math.abs(yy) / RY) ** 6 * 0.0);
      if (i === -RX) ctx.moveTo(xx, yy);
      else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    if (open > 0.2 && f.happy < 0.3) {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, RX, RY, 0, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
    if (d.lashes) {
      const ox = -inner * RX;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ox, yU(ox));
      ctx.lineTo(ox - inner * 9, yU(ox) - 7);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBrow(ctx: Ctx, d: Design, side: -1 | 1, cx: number, cy: number, h: number, tilt: number, arch: number) {
  if (isSil()) return;
  const inn = -side;
  const by = cy - RY - 13 - h * 15;
  const x1 = cx + inn * 9;
  const y1 = by + tilt * 11;
  const x2 = cx - inn * 25;
  const y2 = by - tilt * 7 + (tilt < 0 ? 2 : 0);
  ctx.strokeStyle = d.brow;
  ctx.lineWidth = d.lashes ? 7 : 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 4 - arch * 9, x2, y2);
  ctx.stroke();
}

function drop(c: Ctx, x: number, y: number, s: number) {
  c.moveTo(x, y - 9 * s);
  c.bezierCurveTo(x + 7 * s, y - 1 * s, x + 6 * s, y + 7 * s, x, y + 7 * s);
  c.bezierCurveTo(x - 6 * s, y + 7 * s, x - 7 * s, y - 1 * s, x, y - 9 * s);
  c.closePath();
}

export function drawMouth(ctx: Ctx, f: FaceState, mx: number, my: number, sx = 1) {
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(sx, 1);
  const hw = lerp(11, 31, clamp(f.mWide)) * (1 + 0.07 * f.mSmile);
  const sm = f.mSmile * (1 - f.mPress * 0.75);
  const cyL = -sm * 10 - f.mSkew * 6;
  const cyR = -sm * 10 + f.mSkew * 6;
  const avg = (cyL + cyR) / 2;
  const open = clamp(f.mOpen, 0, 1);
  const mt = sm * 7 + 1 - open * 3;
  const mb = mt + open * 34 + (sm > 0 ? sm * 3 : 0);
  const cT = avg + 2 * mt;
  const cB = avg + 2 * mb;
  const path = (c: Ctx) => {
    c.moveTo(-hw, cyL);
    c.quadraticCurveTo(0, cT, hw, cyR);
    c.quadraticCurveTo(0, cB, -hw, cyL);
    c.closePath();
  };
  if (isSil()) {
    ctx.restore();
    return;
  }
  if (open > 0.04 || f.mTeeth > 0.3) {
    ctx.beginPath();
    path(ctx);
    ctx.fillStyle = "#4a1522";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    if (f.mTongue > 0.1 || open > 0.5) {
      ctx.fillStyle = "#e8758a";
      ctx.beginPath();
      ctx.ellipse(0, mb + 6, hw * 0.55, 10 + open * 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.mTeeth > 0.05) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-hw, cT - 6, hw * 2, 6 + 6 + 8 * f.mTeeth + open * 4);
      if (open > 0.25) ctx.fillRect(-hw * 0.8, mb - 2 - 8 * f.mTeeth, hw * 1.6, 12);
    }
    ctx.restore();
  }
  ctx.beginPath();
  path(ctx);
  ctx.strokeStyle = INK;
  ctx.lineWidth = f.mPress > 0.4 ? 6 : 5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
  if (f.mBite > 0.3) {
    ctx.beginPath();
    rrect(ctx, -9, avg + mt + 1, 18, 11, 3);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // smile lines show a real, cheek-lifted smile
  if (f.mSmile > 0.55 && open < 0.9) {
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(hw + 4, cyR - 9);
    ctx.quadraticCurveTo(hw + 12, cyR - 1, hw + 4, cyR + 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-hw - 4, cyL - 9);
    ctx.quadraticCurveTo(-hw - 12, cyL - 1, -hw - 4, cyL + 8);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFace(ctx: Ctx, d: Design, f: FaceState, skinBase: string, o: FaceOpts, mods?: Mods) {
  const turn = clamp(o.turn, -1, 1);
  const tx = turn * 17;
  const ty = (o.nod + f.nod) * 9;
  const sx = 1 - 0.1 * Math.abs(turn);
  const skin = mix(mix(skinBase, "#dfe8ff", f.pale * 0.45), "#e24a3a", f.red * 0.38);
  ctx.save();
  ctx.translate(tx, ty);
  ctx.scale(sx, 1);
  const ex = 25;
  const ey = -6;
  // cheeks: blush
  if (f.blush > 0.03 && !isSil()) {
    ctx.fillStyle = `rgba(240,90,110,${0.25 + f.blush * 0.4})`;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 40, 22, 9 + f.blush * 9, 6 + f.blush * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (mods?.blackEye && !isSil()) {
    ctx.fillStyle = "rgba(110,60,150,0.7)";
    ctx.beginPath();
    ctx.ellipse(ex, ey + 4, 25, 29, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // forehead lines (worry / effort)
  if (f.fore > 0.1 && !isSil()) {
    ctx.strokeStyle = mix(skin, "#2b1f55", 0.3);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = clamp(f.fore - i * 0.25, 0, 1);
      ctx.beginPath();
      ctx.moveTo(-20, -60 - i * 7);
      ctx.quadraticCurveTo(0, -64 - i * 7 - f.fore * 3, 20, -60 - i * 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const eyeL = clamp(f.eyeL, 0, 1.25);
  const eyeR = clamp(f.eyeR, 0, 1.25);
  drawEye(ctx, d, f, skin, -1, -ex, ey, eyeL, o);
  drawEye(ctx, d, f, skin, 1, ex, ey, eyeR, o);
  drawBrow(ctx, d, -1, -ex, ey, f.brHL, f.brTL, f.arch);
  drawBrow(ctx, d, 1, ex, ey, f.brHR, f.brTR, f.arch);
  // nose
  if (!isSil()) {
    ctx.strokeStyle = mix(skin, "#2b1f55", 0.55);
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-2, 10);
    ctx.quadraticCurveTo(-7, 20, 2, 22);
    ctx.stroke();
    if (f.nose > 0.1) {
      ctx.lineWidth = 3;
      ctx.globalAlpha = clamp(f.nose);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-9 + i * 8, -4 - (i === 1 ? 2 : 0));
        ctx.lineTo(-6 + i * 8, 3);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  if (d.beard === "mustache" && !isSil()) {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.quadraticCurveTo(-20, 22, -32, 32);
    ctx.quadraticCurveTo(-18, 36, 0, 33);
    ctx.quadraticCurveTo(18, 36, 32, 32);
    ctx.quadraticCurveTo(20, 22, 0, 28);
    ctx.fill();
  }
  drawMouth(ctx, f, 0, 46);
  // sweat (cartoon drops fly off the temples)
  if (f.sweat > 0.05 && !isSil()) {
    for (let i = 0; i < 3; i++) {
      const p = frac(o.t * 0.9 + i * 0.33 + hash(o.seed + i));
      const a = clamp(f.sweat * 1.4 - i * 0.25) * (1 - p * p);
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      const sd = i % 2 ? 1 : -1;
      const x = sd * (56 + p * 20 + i * 4);
      const y = -42 - 14 + p * 52 + i * 6;
      ctx.beginPath();
      drop(ctx, x, y, 1.1);
      ctx.fillStyle = "#9fd8ff";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // tears obey gravity: well, run down cheek, drip off the chin
  if (f.tears > 0.35 && !isSil()) {
    for (const s of [-1, 1]) {
      const p = frac(o.t * 0.7 + (s > 0 ? 0.37 : 0) + hash(o.seed + s) * 0.5);
      const x = s * (ex + 4 - p * 4);
      const y = ey + RY + p * p * 70;
      ctx.globalAlpha = clamp(f.tears) * (1 - Math.pow(p, 6));
      ctx.beginPath();
      drop(ctx, x, y, 0.9 + p * 0.5);
      ctx.fillStyle = "#8fd0ff";
      ctx.fill();
      ctx.strokeStyle = "#3a6ea5";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = clamp(f.tears) * 0.6;
      ctx.strokeStyle = "#8fd0ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s * (ex + 4), ey + RY);
      ctx.lineTo(x, y - 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // sunglasses / specs
  if (d.glasses === "aviator") drawAviators(ctx, f, o);
  else if (d.glasses === "round") drawRound(ctx);
  // rage vein
  if (f.vein > 0.2 && !isSil()) {
    const s = 1 + 0.18 * Math.sin(o.t * 16);
    ctx.save();
    ctx.translate(46, -58);
    ctx.scale(s * f.vein, s * f.vein);
    ctx.strokeStyle = "#e0242f";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (const a of [0, Math.PI]) {
      ctx.beginPath();
      ctx.arc(a ? 6 : -6, a ? -6 : 6, 8, a ? Math.PI * 0.5 : Math.PI * 1.5, a ? Math.PI * 1.5 : Math.PI * 0.5 + Math.PI * 2, false);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  // dizzy stars orbit above head
  if (f.dizzy > 0.1 && !isSil()) {
    for (let i = 0; i < 4; i++) {
      const a = o.t * 4 + (i * Math.PI) / 2;
      const x = Math.cos(a) * 62;
      const y = -96 + Math.sin(a) * 14;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(o.t * 3 + i);
      ctx.globalAlpha = f.dizzy * (0.7 + 0.3 * Math.sin(a));
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 5 : 12;
        const an = (k * Math.PI) / 5;
        ctx.lineTo(Math.sin(an) * r, -Math.cos(an) * r);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffd23f";
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawAviators(ctx: Ctx, f: FaceState, o: FaceOpts) {
  if (isSil()) return;
  const y = f.glY;
  const lens = (c: Ctx, x: number) => {
    c.moveTo(x - 22, y - 17);
    c.lineTo(x + 24, y - 17);
    c.quadraticCurveTo(x + 27, y + 14, x + 6, y + 24);
    c.quadraticCurveTo(x - 20, y + 28, x - 25, y - 4);
    c.closePath();
  };
  for (const s of [-1, 1]) {
    const x = s * 29;
    ctx.save();
    cel(ctx, (c) => lens(c, x), "#171428", "#0a0816", 5, 7);
    ctx.save();
    ctx.beginPath();
    lens(ctx, x);
    ctx.clip();
    const g = ((o.t * 0.33) % 1) * 160 - 40;
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.moveTo(x - 30 + g * 0.4 - 20, y - 20);
    ctx.lineTo(x - 30 + g * 0.4 - 8, y - 20);
    ctx.lineTo(x - 30 + g * 0.4 - 28, y + 30);
    ctx.lineTo(x - 30 + g * 0.4 - 40, y + 30);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.32)";
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 12);
    ctx.lineTo(x - 4, y - 12);
    ctx.lineTo(x - 16, y + 8);
    ctx.lineTo(x - 22, y + 8);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }
  stroke(ctx, (c) => {
    c.moveTo(-8, y - 12);
    c.quadraticCurveTo(0, y - 18, 8, y - 12);
  }, "#d9b44a", 5);
  stroke(ctx, (c) => {
    c.moveTo(-54, y - 12);
    c.lineTo(-64, y - 6);
    c.moveTo(54, y - 12);
    c.lineTo(64, y - 6);
  }, INK, 4);
}

function drawRound(ctx: Ctx) {
  if (isSil()) return;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 26, -4, 28, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(210,235,255,0.22)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#7a4b2a";
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(s * 26 - 15, -14);
    ctx.lineTo(s * 26 - 6, -20);
    ctx.lineTo(s * 26 - 14, -4);
    ctx.fill();
  }
  stroke(ctx, (c) => {
    c.moveTo(-1, -6);
    c.lineTo(1, -6);
  }, "#7a4b2a", 4);
  stroke(ctx, (c) => {
    c.moveTo(-54, -6);
    c.lineTo(-66, -2);
    c.moveTo(54, -6);
    c.lineTo(66, -2);
  }, "#7a4b2a", 3.5);
}

export { poly };
