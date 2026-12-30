// Jointed 2D cel-shaded character rig: skeleton + IK + full face acting
import { OUT, TAU, cel, capsulePath, rrect, clamp, lerp, mix, flat, circle, ellipse, contactShadow, localDir, Spring, LIGHT } from './util';
import type { Viseme } from './lipsync';

export interface CharDef {
  id: string; name: string; skin: string; skinS: string; hair: string; hairS: string;
  top: string; topS: string; sleeve?: string; accent: string; pants: string; shoes: string;
  hairStyle: 'ponytail' | 'curly' | 'cap' | 'hardhat' | 'short' | 'bun';
  outfit: 'jumpsuit' | 'uniform' | 'tee' | 'vest' | 'jacket';
  beard?: boolean; glasses?: boolean; lashes?: boolean; build: number; height: number; belly: number;
  eye: string; long: boolean; react: number; habit: number; pitch: number; hat?: string; tie?: string; tie2?: string;
}

export const NILA: CharDef = {
  id: 'nila', name: 'নীলা', skin: '#dba074', skinS: '#b97a52', hair: '#221d36', hairS: '#120f20', top: '#ff7a1a', topS: '#d95a06',
  accent: '#f2f7fb', pants: '#27407d', shoes: '#f5f5f7', hairStyle: 'ponytail', outfit: 'jumpsuit', lashes: true,
  build: 0.9, height: 1.0, belly: 0, eye: '#4a2c14', long: true, react: 1.05, habit: 0.12, pitch: 1.25, tie: '#12c4b4', tie2: '#2d6bff',
};
export const TAREK: CharDef = {
  id: 'tarek', name: 'ক্যাপ্টেন তারেক', skin: '#cc8b5e', skinS: '#a86a42', hair: '#f4f4f1', hairS: '#bfc4d0', top: '#f6f0dd', topS: '#cfc6a8',
  accent: '#f0b823', pants: '#20315c', shoes: '#26262e', hairStyle: 'cap', outfit: 'uniform', beard: true, build: 1.16, height: 1.04, belly: 9,
  eye: '#2a1a10', long: true, react: 0.8, habit: -0.2, pitch: 0.7, hat: '#1c2c58', tie: '#1c2c58',
};
export const RAKIB: CharDef = {
  id: 'rakib', name: 'রাকিব', skin: '#e6b588', skinS: '#c68f62', hair: '#2b1b13', hairS: '#160c07', top: '#7ed348', topS: '#55a62a',
  accent: '#ffdd33', pants: '#c8a45e', shoes: '#e8472b', hairStyle: 'curly', outfit: 'tee', build: 1.08, height: 0.96, belly: 12,
  eye: '#2a1a10', long: false, react: 1.3, habit: 0.2, pitch: 1.0,
};
export const SUMON: CharDef = {
  id: 'sumon', name: 'সুমন', skin: '#b9794e', skinS: '#975a36', hair: '#1a1410', hairS: '#0a0705', top: '#18b7b0', topS: '#0e8a85',
  accent: '#ffffff', pants: '#3b3f4f', shoes: '#2b2b33', hairStyle: 'short', outfit: 'jacket', glasses: true, build: 1.0, height: 1.0, belly: 3,
  eye: '#2a1a10', long: true, react: 1.0, habit: 0.1, pitch: 0.9,
};
export const DINA: CharDef = {
  id: 'dina', name: 'দিনা', skin: '#eab98d', skinS: '#c8946a', hair: '#6a3418', hairS: '#43200d', top: '#e8479d', topS: '#b92c78',
  accent: '#ffe56b', pants: '#2a2a44', shoes: '#fafafa', hairStyle: 'bun', outfit: 'jacket', lashes: true, build: 0.88, height: 0.97, belly: 0,
  eye: '#3b2415', long: true, react: 1.1, habit: -0.1, pitch: 1.3, tie: '#ffe56b',
};
export const WORKER: CharDef = {
  id: 'worker', name: 'ডক-কর্মী', skin: '#a8663f', skinS: '#864c2a', hair: '#1a1410', hairS: '#0a0705', top: '#d7f23a', topS: '#9dbb12',
  sleeve: '#57606e', accent: '#e9eef3', pants: '#385a8c', shoes: '#4a3a2a', hairStyle: 'hardhat', outfit: 'vest', beard: false, build: 1.1, height: 1.02, belly: 6,
  eye: '#2a1a10', long: true, react: 1.2, habit: 0.0, pitch: 0.8, hat: '#ffffff',
};
export const ALL_CHARS = [NILA, TAREK, RAKIB, SUMON, DINA, WORKER];

// ============================================================ FACE
export interface Face {
  browL: number; browR: number; tiltL: number; tiltR: number; eyeL: number; eyeR: number; squint: number; happy: number; pupil: number;
  mOpen: number; mWide: number; smile: number; asym: number; teeth: number; blush: number; pale: number; tear: number; sweat: number;
  vein: number; nose: number; fore: number; bite: number; tongue: number; roll: number; pitch: number;
}
export const NEUTRAL: Face = {
  browL: 0, browR: 0, tiltL: 0, tiltR: 0, eyeL: 1, eyeR: 1, squint: 0, happy: 0, pupil: 1, mOpen: 0, mWide: 0, smile: 0.1, asym: 0, teeth: 0,
  blush: 0, pale: 0, tear: 0, sweat: 0, vein: 0, nose: 0, fore: 0, bite: 0, tongue: 0, roll: 0, pitch: 0,
};
const P = (o: Partial<Face>): Partial<Face> => o;
export const PRESETS: Record<string, Partial<Face>> = {
  neutral: P({}),
  joy: P({ browL: 0.5, browR: 0.55, happy: 1, squint: 0.55, smile: 1, mWide: 0.7, teeth: 1, mOpen: 0.3, blush: 0.25, roll: 0.05 }),
  love: P({ browL: 0.2, browR: 0.25, tiltL: 0.4, tiltR: 0.4, eyeL: 0.72, eyeR: 0.72, squint: 0.3, smile: 0.75, blush: 0.9, pitch: 0.1 }),
  sad: P({ tiltL: 1, tiltR: 1, browL: -0.1, browR: -0.1, eyeL: 0.62, eyeR: 0.62, smile: -0.9, tear: 0.8, pupil: 1.08, pitch: 0.6, roll: 0.07, mWide: -0.2 }),
  anger: P({ browL: -0.8, browR: -0.8, tiltL: -1, tiltR: -1, eyeL: 0.72, eyeR: 0.72, squint: 0.25, smile: -0.5, teeth: 1, mOpen: 0.15, mWide: 0.5, vein: 0.9, nose: 0.6, blush: 0.55, fore: 0.5, pupil: 0.85 }),
  fear: P({ browL: 0.9, browR: 0.9, tiltL: 0.9, tiltR: 0.9, eyeL: 1.3, eyeR: 1.3, pupil: 0.55, smile: -0.3, mOpen: 0.4, mWide: 0.1, pale: 0.8, sweat: 1, fore: 0.9, pitch: -0.3 }),
  shock: P({ browL: 1, browR: 1, eyeL: 1.32, eyeR: 1.32, pupil: 0.6, mOpen: 0.95, mWide: -0.35, smile: 0, pale: 0.25, fore: 0.9, pitch: -0.4 }),
  awe: P({ browL: 0.8, browR: 0.8, tiltL: 0.2, tiltR: 0.2, eyeL: 1.2, eyeR: 1.2, pupil: 1.25, mOpen: 0.55, mWide: -0.1, smile: 0.25, fore: 0.5, pitch: -0.15 }),
  disgust: P({ browL: -0.3, browR: -0.3, tiltL: -0.5, tiltR: -0.5, eyeL: 0.55, eyeR: 0.55, squint: 0.5, smile: -0.9, nose: 1, mOpen: 0.2, tongue: 0.6, pitch: -0.3 }),
  contempt: P({ browL: 0.7, browR: -0.3, eyeL: 0.68, eyeR: 0.68, smile: 0.5, asym: 0.9, roll: 0.1, pitch: -0.25 }),
  shame: P({ tiltL: 0.7, tiltR: 0.7, eyeL: 0.6, eyeR: 0.6, smile: -0.3, blush: 1, pitch: 0.8, mWide: -0.2 }),
  cunning: P({ browL: -0.4, browR: -0.4, tiltL: -0.5, tiltR: -0.5, eyeL: 0.6, eyeR: 0.6, squint: 0.3, smile: 0.95, asym: 0.5, teeth: 1, mWide: 0.5 }),
  confused: P({ browL: 0.85, browR: -0.3, eyeL: 0.95, eyeR: 0.8, smile: -0.1, asym: -0.4, mWide: -0.4, roll: -0.08, fore: 0.3 }),
  determined: P({ browL: -0.5, browR: -0.5, tiltL: -0.3, tiltR: -0.3, eyeL: 0.85, eyeR: 0.85, smile: -0.05, mWide: 0.25, pupil: 0.95 }),
  pain: P({ browL: -0.2, browR: -0.2, tiltL: 0.7, tiltR: 0.7, eyeL: 0.08, eyeR: 0.08, squint: 0.9, teeth: 1, mOpen: 0.2, mWide: 0.6, smile: -0.6, fore: 1, sweat: 0.6 }),
  bored: P({ browL: -0.3, browR: -0.3, eyeL: 0.45, eyeR: 0.45, smile: -0.2, mWide: -0.1, pitch: 0.2 }),
  sleepy: P({ browL: -0.2, browR: -0.2, eyeL: 0.28, eyeR: 0.28, smile: -0.1, pitch: 0.4, roll: 0.06 }),
  suspicious: P({ browL: 0.6, browR: -0.35, eyeL: 0.66, eyeR: 0.56, smile: -0.1, asym: 0.4, mWide: 0.1 }),
  excited: P({ browL: 0.7, browR: 0.7, eyeL: 1.12, eyeR: 1.12, pupil: 1.15, smile: 1, mOpen: 0.55, mWide: 0.5, teeth: 1, blush: 0.3 }),
  relief: P({ browL: 0.3, browR: 0.3, tiltL: 0.4, tiltR: 0.4, eyeL: 0.55, eyeR: 0.55, squint: 0.3, happy: 0.4, smile: 0.6, blush: 0.2 }),
  worry: P({ tiltL: 0.85, tiltR: 0.85, browL: 0.2, browR: 0.2, smile: -0.4, bite: 0.7, fore: 0.8, eyeL: 0.95, eyeR: 0.95, sweat: 0.3 }),
  smirk: P({ browL: 0.35, browR: -0.2, smile: 0.55, asym: 0.9, eyeL: 0.8, eyeR: 0.8, mWide: 0.2, roll: 0.06 }),
  wink: P({ browL: 0.1, browR: -0.3, eyeR: 0.04, squint: 0.5, smile: 0.95, asym: 0.4, mWide: 0.5, teeth: 0.5, mOpen: 0.1, blush: 0.2, roll: 0.07 }),
  proud: P({ browL: 0.35, browR: 0.35, eyeL: 0.8, eyeR: 0.8, squint: 0.3, smile: 0.8, mWide: 0.3, pitch: -0.3, blush: 0.1 }),
  think: P({ browL: 0.55, browR: -0.1, eyeL: 0.8, eyeR: 0.8, smile: -0.05, mWide: -0.3, roll: -0.07, fore: 0.3 }),
};
export type Emo = string;
const KEYS = Object.keys(NEUTRAL) as (keyof Face)[];
export function emoFace(e: Emo, i: number, def?: CharDef): Face {
  const p = PRESETS[e] || PRESETS.neutral;
  const k = (i / 6) * (def ? def.react : 1);
  const f = { ...NEUTRAL };
  for (const key of KEYS) {
    const v = p[key];
    if (v !== undefined) {
      let val = lerp(NEUTRAL[key], v, k);
      if (key === 'eyeL' || key === 'eyeR') val = clamp(val, 0, 1.45);
      f[key] = val;
    }
  }
  if (def) { f.browL += def.habit * 0.6; f.browR -= def.habit * 0.4; f.asym += def.habit * 0.3; }
  return f;
}
export function lerpFace(a: Face, b: Face, t: number): Face {
  const o = { ...a };
  for (const k of KEYS) o[k] = lerp(a[k], b[k], t);
  return o;
}

// ============================================================ POSE + RIG
export interface Arm { s: number; e: number; hand: string; ik?: [number, number] | null; ikW?: number }
export interface Foot { x: number; lift: number; ang: number }
export interface Pose {
  hx: number; hy: number; lean: number; bend: number; yaw: number; headRoll: number; headPitch: number; headYaw: number;
  armA: Arm; armB: Arm; armAFront: boolean; footA: Foot; footB: Foot; breath: number; sq: number; air: number; shrug: number;
}
export function basePose(): Pose {
  return {
    hx: 0, hy: 0.5, lean: 0, bend: 0, yaw: 0.45, headRoll: 0, headPitch: 0, headYaw: 0,
    armA: { s: -0.08, e: 0.12, hand: 'relax' }, armB: { s: 0.1, e: 0.18, hand: 'relax' }, armAFront: false,
    footA: { x: -16, lift: 0, ang: 0 }, footB: { x: 16, lift: 0, ang: 0 }, breath: 0, sq: 0, air: 0, shrug: 0,
  };
}
export const TH = 70, SHN = 68, AH = 12, UA = 54, FA = 50, TORSO = 88, NECK = 12, HR = 46;
export const HIP_H = TH + SHN + AH;

function ik2(hx: number, hy: number, tx: number, ty: number, l1: number, l2: number, dir: number) {
  let dx = tx - hx, dy = ty - hy; let d = Math.hypot(dx, dy) || 0.001;
  const mx = (l1 + l2) * 0.998, mn = Math.abs(l1 - l2) + 2;
  if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; }
  if (d < mn) { dx *= mn / d; dy *= mn / d; d = mn; }
  const a = Math.atan2(dy, dx);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const ka = a - A * dir;
  return { kx: hx + Math.cos(ka) * l1, ky: hy + Math.sin(ka) * l1, ex: hx + dx, ey: hy + dy };
}
export interface Rig {
  H: { x: number; y: number }; SC: { x: number; y: number }; C: { x: number; y: number }; headAng: number; tAng: number; cs: number;
  legs: { hx: number; hy: number; kx: number; ky: number; ax: number; ay: number }[];
  arms: { sx: number; sy: number; ex: number; ey: number; wx: number; wy: number; ang: number; s: number; e: number }[];
}
export function solveRig(def: CharDef, p: Pose): Rig {
  const cs = Math.cos(p.yaw * 1.1);
  const H = { x: p.hx, y: -HIP_H + p.hy };
  const tA = p.lean;
  const T = TORSO * (1 + 0.012 * p.breath);
  const SC = { x: H.x + Math.sin(tA) * T, y: H.y - Math.cos(tA) * T - p.shrug };
  const headAng = tA * 0.45 + p.bend + p.headRoll;
  const hd = NECK + HR * 0.93;
  const C = { x: SC.x + Math.sin(headAng) * hd + Math.sin(tA) * 0, y: SC.y - Math.cos(headAng) * hd };
  const legs = [p.footA, p.footB].map((f, i) => {
    const hx = H.x + (i === 0 ? -6 : 6) * cs, hy = H.y;
    const r = ik2(hx, hy, f.x, -AH - f.lift, TH, SHN, 1);
    return { hx, hy, kx: r.kx, ky: r.ky, ax: r.ex, ay: r.ey };
  });
  const sw = 17 * def.build * (0.35 + 0.65 * cs);
  const px = Math.cos(tA), py = Math.sin(tA);
  const arms = [p.armA, p.armB].map((a, i) => {
    const sgn = i === 0 ? -1 : 1;
    const sx = SC.x + px * sw * sgn - Math.sin(tA) * 6 + 2 * sgn * (1 - cs), sy = SC.y + py * sw * sgn + Math.cos(tA) * 6;
    let s = a.s, e = a.e;
    if (a.ik) {
      const r = ik2(sx, sy, a.ik[0], a.ik[1], UA, FA, -1);
      const s2 = Math.atan2(r.kx - sx, r.ky - sy);
      const f2 = Math.atan2(r.ex - r.kx, r.ey - r.ky);
      const w = a.ikW ?? 1;
      s = lerp(s, s2, w); e = lerp(e, f2 - s2, w);
    }
    const ex = sx + Math.sin(s) * UA, ey = sy + Math.cos(s) * UA;
    const wx = ex + Math.sin(s + e) * FA, wy = ey + Math.cos(s + e) * FA;
    return { sx, sy, ex, ey, wx, wy, ang: s + e, s, e };
  });
  return { H, SC, C, headAng, tAng: tA, cs, legs, arms };
}

// ============================================================ DYNAMICS (secondary motion)
export class Dyn {
  hair = new Spring(); tie = new Spring(); bob = new Spring(); last = -99;
  step(t: number, vf: number, headRoll: number, bounce: number) {
    const dt = t - this.last;
    if (dt <= 0 || dt > 0.2) { this.hair.x = this.hair.v = this.tie.x = this.tie.v = this.bob.x = this.bob.v = 0; this.last = t; return; }
    this.last = t;
    const sway = Math.sin(t * 1.7) * 0.04;
    this.hair.step(clamp(-vf * 0.0016, -0.9, 0.4) + sway - headRoll * 0.6, 70, 5.5, dt);
    this.tie.step(clamp(-vf * 0.0022, -1, 0.5) + sway * 0.5, 90, 6, dt);
    this.bob.step(bounce, 160, 7, dt);
  }
}

export interface DrawX {
  time: number; dyn: Dyn; gx: number; gy: number; mouth: Viseme; blink: number; back?: boolean;
  props?: { A?: (c: CanvasRenderingContext2D) => void; B?: (c: CanvasRenderingContext2D) => void };
  noShadow?: boolean; speakAmp?: number;
}

// ============================================================ DRAW CHARACTER
export function drawChar(ctx: CanvasRenderingContext2D, def: CharDef, p: Pose, F: Face, X: DrawX): Rig {
  const rig = solveRig(def, p);
  ctx.save();
  if (p.sq) ctx.scale(1 + p.sq * 0.55, 1 - p.sq);
  const bs = Math.sqrt(def.build);
  if (!X.noShadow) {
    const d = localDir(ctx);
    const k = 1 - clamp(p.air / 260);
    rig.legs.forEach((l, i) => {
      const f = i === 0 ? p.footA : p.footB;
      contactShadow(ctx, l.ax + 6, 1, (22 - f.lift * 0.2) * k, 6 * k, (0.42 - f.lift * 0.012) * k);
    });
    contactShadow(ctx, (p.footA.x + p.footB.x) / 2 + 10 - d.x * 46, 2, 66 * k, 9 * k, 0.16 * k);
  }
  const armDraw = (i: number) => drawArm(ctx, def, rig, p, X, i, bs);
  if (!p.armAFront) armDraw(0);
  // legs
  const legDraw = (i: number) => {
    const l = rig.legs[i], f = i === 0 ? p.footA : p.footB;
    const pc = def.pants, ps = mix(def.pants, '#0a1020', 0.35);
    cel(ctx, () => capsulePath(ctx, l.hx, l.hy, l.kx, l.ky, 15 * bs, 12.5 * bs), pc, ps, 6);
    cel(ctx, () => capsulePath(ctx, l.kx, l.ky, l.ax, l.ay - 2, 12.5 * bs, 9.5 * bs), pc, ps, 5);
    ctx.save(); ctx.translate(l.ax, l.ay); ctx.rotate(f.ang);
    const shoe = () => {
      ctx.moveTo(-11, 12); ctx.lineTo(-11, -3); ctx.quadraticCurveTo(-11, -10, -3, -10); ctx.lineTo(8, -10);
      ctx.bezierCurveTo(22, -9, 30, -3, 36, 6); ctx.quadraticCurveTo(40, 12, 32, 12); ctx.closePath();
    };
    cel(ctx, shoe, def.shoes, mix(def.shoes, '#1a2040', 0.4), 5);
    ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(34, 8); ctx.strokeStyle = mix(def.shoes, '#ffffff', 0.5); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  };
  legDraw(0); legDraw(1);
  // pelvis + torso
  drawTorso(ctx, def, rig, p, X, bs);
  // neck + head
  const sc = rig.SC, c = rig.C;
  cel(ctx, () => capsulePath(ctx, sc.x, sc.y + 2, c.x, c.y + 26, 10.5 * bs, 10 * bs), def.skinS, def.skinS, 0, OUT, 3.5);
  ctx.save(); ctx.translate(c.x, c.y + X.dyn.bob.x); ctx.rotate(rig.headAng);
  const th = clamp((p.yaw + p.headYaw) * 1.2, 0, 1.5);
  drawHead(ctx, def, { F, blink: X.blink, th, gx: X.gx, gy: X.gy, mouth: X.mouth, time: X.time, dyn: X.dyn, back: !!X.back, pitch: p.headPitch + F.pitch, amp: X.speakAmp ?? 1 });
  ctx.restore();
  if (p.armAFront) armDraw(0);
  armDraw(1);
  ctx.restore();
  return rig;
}

function drawTorso(ctx: CanvasRenderingContext2D, def: CharDef, rig: Rig, p: Pose, X: DrawX, _bs: number) {
  const b = def.build, cs = rig.cs;
  const wS = 30 * b * (0.58 + 0.42 * cs), wH = 26 * b * (0.58 + 0.42 * cs);
  const bel = def.belly * (0.5 + 0.5 * (1 - cs)) + p.breath * 0.8;
  ctx.save(); ctx.translate(rig.H.x, rig.H.y); ctx.rotate(rig.tAng);
  // pelvis (pants)
  const pc = def.pants, ps = mix(def.pants, '#0a1020', 0.35);
  cel(ctx, () => rrect(ctx, -wH - 1, -18, wH * 2 + 2, 36, 14), pc, ps, 7);
  // torso shape
  const path = () => {
    const T = TORSO;
    ctx.moveTo(-wH - 2, -10); ctx.lineTo(wH + 2, -10);
    ctx.bezierCurveTo(wH + 4 + bel, -T * 0.3, wS + 5 + bel * 0.6, -T * 0.7, wS, -T + 12);
    ctx.quadraticCurveTo(wS - 2, -T - 3, wS - 14, -T - 3);
    ctx.lineTo(-wS + 14, -T - 3);
    ctx.quadraticCurveTo(-wS + 2, -T - 3, -wS, -T + 12);
    ctx.bezierCurveTo(-wS - 4, -T * 0.7, -wH - 4, -T * 0.3, -wH - 2, -10);
    ctx.closePath();
  };
  const topC = def.top, topS = def.topS;
  cel(ctx, path, topC, topS, 9, null);
  // outfit details (clipped to torso)
  ctx.save(); ctx.beginPath(); path(); ctx.clip();
  const T = TORSO;
  const od = def.outfit;
  if (od === 'jumpsuit') {
    ctx.fillStyle = def.accent; ctx.fillRect(-wS - 6, -T * 0.48, wS * 2 + 12, 9); ctx.fillRect(-wS - 6, -T * 0.3, wS * 2 + 12, 5);
    ctx.fillStyle = '#c7d3dc'; ctx.fillRect(-wS - 6, -T * 0.48 + 6, wS * 2 + 12, 3);
    ctx.beginPath(); ctx.moveTo(-14, -T - 3); ctx.lineTo(0, -T + 22); ctx.lineTo(14, -T - 3); ctx.fillStyle = def.skinS; ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -T + 22); ctx.lineTo(0, -8); ctx.stroke();
    ctx.fillStyle = '#12365f'; ctx.fillRect(-wS * 0.1 + 8 * cs, -T * 0.68, 14, 9);
    ctx.fillStyle = '#16213a'; ctx.fillRect(-wH - 4, -20, wH * 2 + 8, 10);
    ctx.fillStyle = '#e0b020'; ctx.fillRect(-4, -19, 9, 8);
  } else if (od === 'uniform') {
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -T + 6); ctx.lineTo(0, -8); ctx.stroke();
    for (let i = 0; i < 4; i++) circle(ctx, 0, -T * 0.72 + i * 17, 3.4, def.accent, OUT, 2);
    ctx.fillStyle = '#16213a'; ctx.fillRect(-wH - 4, -20, wH * 2 + 8, 10); ctx.fillStyle = def.accent; ctx.fillRect(-6, -19, 12, 8);
    flat(ctx, () => rrect(ctx, -wS * 0.7, -T * 0.7, 16, 18, 3), def.topS, OUT, 2.5);
    // collar
    ctx.beginPath(); ctx.moveTo(-17, -T - 3); ctx.lineTo(-2, -T + 18); ctx.lineTo(-10, -T + 22); ctx.lineTo(-24, -T + 2); ctx.closePath(); ctx.fillStyle = def.top; ctx.fill(); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(17, -T - 3); ctx.lineTo(2, -T + 18); ctx.lineTo(10, -T + 22); ctx.lineTo(24, -T + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (od === 'tee') {
    ctx.fillStyle = '#2f7a1c'; ctx.fillRect(-wS - 6, -T * 0.52, wS * 2 + 12, 11);
    ctx.fillStyle = def.accent; ctx.fillRect(-wS - 6, -T * 0.52 + 4, wS * 2 + 12, 3.5);
    // little fish logo
    ctx.save(); ctx.translate(6 * cs, -T * 0.2); ellipse(ctx, 0, 0, 9, 5.5, def.accent, OUT, 2); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(15, -5); ctx.lineTo(15, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); circle(ctx, -4, -1, 1.4, OUT, null); ctx.restore();
    ctx.beginPath(); ctx.arc(0, -T - 3, 15, 0, Math.PI); ctx.fillStyle = def.skinS; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  } else if (od === 'vest') {
    ctx.fillStyle = '#57606e'; ctx.fillRect(-wS - 6, -T - 6, wS * 2 + 12, 30);
    ctx.beginPath(); ctx.moveTo(-14, -T - 3); ctx.lineTo(0, -T + 26); ctx.lineTo(14, -T - 3); ctx.fillStyle = '#57606e'; ctx.fill();
    ctx.fillStyle = def.accent; ctx.fillRect(-wS - 6, -T * 0.42, wS * 2 + 12, 8); ctx.fillRect(-wS - 6, -T * 0.2, wS * 2 + 12, 8);
    ctx.fillStyle = '#16213a'; ctx.fillRect(-wH - 4, -20, wH * 2 + 8, 8);
  } else {
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -T + 10); ctx.lineTo(0, -10); ctx.stroke();
    ctx.fillStyle = def.accent; ctx.fillRect(-wS - 6, -T * 0.34, wS * 2 + 12, 5);
    ctx.fillStyle = def.topS; ctx.beginPath(); ctx.moveTo(-18, -T - 3); ctx.lineTo(0, -T + 16); ctx.lineTo(18, -T - 3); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); path(); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke();
  // dangling secondary items: Nila ID badge / Captain tie / Dina scarf-lanyard
  if (def.outfit === 'jumpsuit' || def.outfit === 'uniform' || def.id === 'dina') {
    ctx.save(); ctx.translate(4 * cs, -T + 18); ctx.rotate(X.dyn.tie.x + p.breath * 0.01);
    if (def.outfit === 'uniform') {
      flat(ctx, () => { ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.lineTo(8, 40); ctx.lineTo(0, 52); ctx.lineTo(-8, 40); ctx.closePath(); }, def.tie || '#223', OUT, 3);
    } else {
      ctx.strokeStyle = '#12c4b4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-9, -22); ctx.lineTo(0, 0); ctx.lineTo(9, -22); ctx.stroke();
      flat(ctx, () => rrect(ctx, -9, 0, 18, 24, 3), '#fffdf2', OUT, 2.5); circle(ctx, 0, 7, 3.5, '#ff7a1a', null); ctx.fillStyle = OUT; ctx.fillRect(-5, 14, 10, 2);
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawArm(ctx: CanvasRenderingContext2D, def: CharDef, rig: Rig, p: Pose, X: DrawX, i: number, bs: number) {
  const a = rig.arms[i], arm = i === 0 ? p.armA : p.armB;
  const slv = def.sleeve || def.top, slvS = def.sleeve ? mix(def.sleeve, '#0a1020', 0.3) : def.topS;
  const forearmSleeve = def.long || def.outfit === 'vest';
  cel(ctx, () => capsulePath(ctx, a.sx, a.sy, a.ex, a.ey, 11.5 * bs, 10 * bs), slv, slvS, 5);
  if (forearmSleeve) cel(ctx, () => capsulePath(ctx, a.ex, a.ey, a.wx, a.wy, 10 * bs, 8.5 * bs), slv, slvS, 4);
  else cel(ctx, () => capsulePath(ctx, a.ex, a.ey, a.wx, a.wy, 9 * bs, 7.5 * bs), def.skin, def.skinS, 4);
  // cuff
  const fx = Math.sin(a.ang), fy = Math.cos(a.ang);
  if (forearmSleeve) {
    ctx.beginPath(); ctx.moveTo(a.wx - fx * 9 - fy * 9, a.wy - fy * 9 + fx * 9); ctx.lineTo(a.wx - fx * 9 + fy * 9, a.wy - fy * 9 - fx * 9);
    ctx.strokeStyle = def.outfit === 'jumpsuit' ? def.accent : OUT; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  }
  if (def.outfit === 'jumpsuit') { // reflective band on sleeve
    const mx = lerp(a.ex, a.wx, 0.3), my = lerp(a.ey, a.wy, 0.3);
    ctx.beginPath(); ctx.moveTo(mx - fy * 9, my + fx * 9); ctx.lineTo(mx + fy * 9, my - fx * 9); ctx.strokeStyle = def.accent; ctx.lineWidth = 5; ctx.stroke();
  }
  ctx.save(); ctx.translate(a.wx, a.wy); ctx.rotate(-a.ang);
  drawHand(ctx, def, arm.hand, bs);
  const pr = i === 0 ? X.props?.A : X.props?.B;
  if (pr) pr(ctx);
  ctx.restore();
}

function drawHand(ctx: CanvasRenderingContext2D, def: CharDef, shape: string, bs: number) {
  const sk = def.skin, ss = def.skinS;
  const palm = (rx: number, ry: number, cy: number) => cel(ctx, () => { ctx.ellipse(0, cy, rx * bs, ry * bs, 0, 0, TAU); }, sk, ss, 3.5, OUT, 3);
  const finger = (ang: number, len: number, w: number, y0 = 14) => {
    ctx.save(); ctx.translate(0, y0 - 6); ctx.rotate(ang);
    cel(ctx, () => capsulePath(ctx, 0, 0, 0, len, w, w * 0.85), sk, ss, 2, OUT, 2.5);
    ctx.restore();
  };
  const thumb = (ang: number, len: number) => {
    ctx.save(); ctx.translate(7 * bs, 6); ctx.rotate(ang);
    cel(ctx, () => capsulePath(ctx, 0, 0, 0, len, 4.2, 3.6), sk, ss, 2, OUT, 2.5);
    ctx.restore();
  };
  switch (shape) {
    case 'open': finger(-0.45, 14, 3.8); finger(0, 16, 3.9); finger(0.4, 14, 3.8); thumb(-0.9, 11); palm(9, 10, 8); break;
    case 'flat': finger(-0.1, 15, 4.2); finger(0.05, 17, 4.2); finger(0.2, 15, 4.2); thumb(-0.5, 10); palm(9, 10, 8); break;
    case 'point': finger(0.08, 21, 3.7); palm(9.5, 9, 8); ctx.beginPath(); ctx.arc(-1, 14, 6, 0.4, 2.7); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); break;
    case 'thumb': thumb(-2.7, 15); palm(10, 10, 8); break;
    case 'fist': case 'grip': palm(10.5, 10.5, 8); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(-5 + k * 5, 13); ctx.lineTo(-5 + k * 5, 17); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke(); } break;
    default: finger(0, 12, 4.2, 12); finger(0.2, 11, 4, 12); palm(8.8, 11, 8); thumb(-0.3, 9);
  }
}

// ============================================================ HEAD
export interface HeadState { F: Face; blink: number; th: number; gx: number; gy: number; mouth: Viseme; time: number; dyn: Dyn; back: boolean; pitch: number; amp: number }
const R = HR;
export function drawHead(ctx: CanvasRenderingContext2D, def: CharDef, H: HeadState) {
  const { F, th } = H;
  const cs = Math.cos(th), sn = Math.sin(th);
  const K = R * 0.34;
  const fx = (x: number) => sn * K + x * cs;
  const py = H.pitch * 6;
  const head = () => {
    ctx.moveTo(0, -R * 1.04);
    ctx.bezierCurveTo(R * 0.62, -R * 1.04, R, -R * 0.55, R, -R * 0.02);
    ctx.bezierCurveTo(R, R * 0.55, R * 0.55, R * 1.06, 0, R * 1.06);
    ctx.bezierCurveTo(-R * 0.55, R * 1.06, -R, R * 0.55, -R, -R * 0.02);
    ctx.bezierCurveTo(-R, -R * 0.55, -R * 0.62, -R * 1.04, 0, -R * 1.04);
    ctx.closePath();
  };
  const hsx = def.hairStyle;
  // ---- back hair
  const hairAng = H.dyn.hair.x;
  if (hsx === 'ponytail') {
    ctx.save(); ctx.translate(-R * (0.45 + 0.4 * sn) - 4, -R * 0.55); ctx.rotate(0.9 - hairAng * 1.2 + (H.back ? -0.9 : 0));
    cel(ctx, () => { ctx.moveTo(-9, 0); ctx.bezierCurveTo(-26, 26, -22, 62, -4, 92); ctx.bezierCurveTo(22, 70, 26, 28, 9, 0); ctx.closePath(); }, def.hair, def.hairS, 7);
    ctx.beginPath(); ctx.moveTo(-3, 22); ctx.quadraticCurveTo(-9, 52, -2, 80); ctx.strokeStyle = '#3d3866'; ctx.lineWidth = 3; ctx.stroke();
    flat(ctx, () => rrect(ctx, -11, -3, 22, 11, 5), def.tie || '#1cc', OUT, 3);
    ctx.restore();
  } else if (hsx === 'bun') {
    ctx.save(); ctx.translate(-R * 0.12 * (1 - sn) - 2, -R * 1.08 + H.dyn.bob.x * 0.5);
    cel(ctx, () => ctx.arc(0, -10, 17, 0, TAU), def.hair, def.hairS, 6); flat(ctx, () => rrect(ctx, -16, 2, 32, 7, 3), def.tie || '#ffd', OUT, 2.5);
    ctx.restore();
  }
  if (H.back || hsx === 'curly' || hsx === 'bun' || hsx === 'ponytail' || hsx === 'short') {
    ctx.save(); ctx.translate(-sn * 3, -2); ctx.scale(1.04, 1.02);
    cel(ctx, () => { ctx.moveTo(0, -R * 1.04); ctx.bezierCurveTo(R * 1.1, -R * 1.05, R * 1.08, R * 0.3, R * 0.55, R * 0.55); ctx.lineTo(-R * 0.55, R * 0.55); ctx.bezierCurveTo(-R * 1.08, R * 0.3, -R * 1.1, -R * 1.05, 0, -R * 1.04); ctx.closePath(); }, def.hair, def.hairS, 6, OUT, 4);
    ctx.restore();
  }
  // ---- ear (near side)
  if (!H.back) {
    const ex = -R * (0.92 - 0.1 * sn) * cs - 2;
    cel(ctx, () => ctx.ellipse(ex, 4 + py * 0.5, 8, 11, 0, 0, TAU), def.skin, def.skinS, 3, OUT, 3);
  }
  // ---- head
  cel(ctx, head, def.skin, def.skinS, 9, OUT, 4.5);
  if (H.back) {
    cel(ctx, head, def.hair, def.hairS, 9, OUT, 4.5);
    hairFront(ctx, def, 0, 0.3, H, true);
    return;
  }
  // pale / blush
  if (F.pale > 0.02) { ctx.save(); ctx.beginPath(); head(); ctx.clip(); ctx.fillStyle = `rgba(200,225,215,${F.pale * 0.42})`; ctx.fillRect(-R, -R, R * 2, R * 2.2); ctx.restore(); }
  const blushA = Math.min(0.75, F.blush * 0.7);
  if (blushA > 0.02) {
    ctx.fillStyle = `rgba(255,98,118,${blushA})`;
    ctx.beginPath(); ctx.ellipse(fx(-27), 16 + py, 10 * cs + 3, 6.5, 0, 0, TAU); ctx.fill();
    if (cs > 0.4) { ctx.beginPath(); ctx.ellipse(fx(27), 16 + py, 8 * cs, 6, 0, 0, TAU); ctx.fill(); }
  }
  // ---- beard (behind mouth)
  if (def.beard) {
    ctx.save(); ctx.translate(sn * 5, py * 0.4);
    cel(ctx, () => { ctx.moveTo(-R * 0.98, 15); ctx.bezierCurveTo(-R * 1.0, R * 0.95, -R * 0.45, R * 1.3, 0, R * 1.32); ctx.bezierCurveTo(R * 0.45, R * 1.3, R * 1.0, R * 0.95, R * 0.98, 15); ctx.bezierCurveTo(R * 0.8, 27, R * 0.6, 19, R * 0.45, 22); ctx.lineTo(-R * 0.45, 22); ctx.bezierCurveTo(-R * 0.6, 19, -R * 0.8, 27, -R * 0.98, 15); ctx.closePath(); }, def.hair, def.hairS, 7);
    ctx.restore();
  }
  // ---- eyes + brows
  const eyeY = 1 + py;
  const rxE = 11.5 * (0.5 + 0.5 * cs) + 1.5, ryE = 14;
  const lashes = !!def.lashes;
  const nearX = fx(-17), farX = fx(17);
  const farW = clamp(0.28 + 0.75 * cs, 0.2, 1);
  const gx = clamp(H.gx, -1, 1), gy = clamp(H.gy, -1, 1);
  const eye = (ex: number, rx: number, open: number, far: boolean, bL: number, bT: number, dirIn: number) => {
    const o = open * H.blink;
    eyeDraw(ctx, def, ex, eyeY, rx, ryE, o, F.squint, F.happy * (H.blink > 0.9 ? 1 : 0), F, gx, gy, sn, lashes, H.time, far);
    browDraw(ctx, def, ex, eyeY, rx, bL, bT, dirIn);
  };
  if (farW > 0.3) eye(farX, rxE * farW, F.eyeR, true, F.browR, F.tiltR, -1);
  eye(nearX, rxE * (1.02 + 0.12 * (1 - cs)), F.eyeL, false, F.browL, F.tiltL, 1);
  if (def.glasses) {
    ctx.strokeStyle = OUT; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(nearX, eyeY, rxE + 6, ryE + 4, 0, 0, TAU); ctx.stroke();
    if (farW > 0.3) { ctx.beginPath(); ctx.ellipse(farX, eyeY, rxE * farW + 6, ryE + 4, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(nearX + rxE + 6, eyeY - 2); ctx.lineTo(farX - rxE * farW - 6, eyeY - 2); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(nearX, eyeY, rxE + 1, 3.6, 4.4); ctx.stroke();
  }
  // forehead lines
  if (F.fore > 0.2) {
    ctx.strokeStyle = def.skinS; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) { const y = -R * 0.62 + k * 7 + py * 0.6 - F.browL * 4; ctx.beginPath(); ctx.moveTo(fx(-17), y); ctx.quadraticCurveTo(fx(0), y - 3, fx(17), y); ctx.globalAlpha = clamp(F.fore); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  // ---- nose
  const nx = sn * R * 0.62 + 1, ny = 12 + py;
  const nl = 2 + 7 * sn;
  ctx.beginPath(); ctx.moveTo(nx - 1, ny - 6); ctx.quadraticCurveTo(nx + nl, ny - 1, nx + nl * 0.5, ny + 4); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
  if (F.nose > 0.25) { ctx.strokeStyle = OUT; ctx.lineWidth = 2; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(nx - 8 + k * 3.5, ny - 12 - k); ctx.lineTo(nx - 3 + k * 3.5, ny - 15 - k * 0.5); ctx.globalAlpha = clamp(F.nose); ctx.stroke(); ctx.globalAlpha = 1; } }
  // ---- mouth
  mouthDraw(ctx, def, F, H, fx, cs, sn, py);
  // moustache (over upper lip)
  if (def.beard) {
    const mx = fx(0) + sn * 4, my = 17.5 + py;
    ctx.save(); ctx.translate(mx, my + F.mOpen * 1.5);
    const mw = 0.6 + 0.4 * cs;
    cel(ctx, () => { ctx.moveTo(0, 2); ctx.bezierCurveTo(-7, -5, -20 * mw, -3, -23 * mw, 4); ctx.bezierCurveTo(-14 * mw, 6, -7, 6, 0, 3); ctx.bezierCurveTo(7, 6, 14 * mw, 6, 23 * mw, 4); ctx.bezierCurveTo(20 * mw, -3, 7, -5, 0, 2); ctx.closePath(); }, def.hair, def.hairS, 3.5, OUT, 3);
    ctx.restore();
  }
  // ---- tears / sweat / vein
  fxDraw(ctx, def, F, H, fx, eyeY, cs, sn);
  // ---- hair front + hat
  hairFront(ctx, def, sn, cs, H, false);
}

function eyeDraw(ctx: CanvasRenderingContext2D, def: CharDef, ex: number, ey: number, rx: number, ry: number, open: number, squint: number, happy: number, F: Face, gx: number, gy: number, sn: number, lashes: boolean, time: number, far: boolean) {
  const skin = def.skin;
  const lw = 4;
  if (happy > 0.55 && open > 0.4) {
    ctx.beginPath(); ctx.arc(ex, ey + 5, rx * 0.9, Math.PI * 1.12, Math.PI * 1.88); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke(); return;
  }
  if (open < 0.1) {
    ctx.beginPath(); ctx.moveTo(ex - rx, ey - 1); ctx.quadraticCurveTo(ex, ey + 5 + squint * 2, ex + rx, ey - 1); ctx.strokeStyle = OUT; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.stroke();
    if (lashes) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex + rx, ey - 1); ctx.lineTo(ex + rx + 5, ey - 5); ctx.stroke(); }
    return;
  }
  const big = open > 1 ? open - 1 : 0;
  const rxE = rx * (1 + big * 0.25), ryE = ry * (1 + big * 0.9);
  const eyeP = () => ctx.ellipse(ex, ey, rxE, ryE, 0, 0, TAU);
  ctx.save();
  ctx.beginPath(); eyeP(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.clip();
  const ps = F.pupil * (1 + big * 0.1);
  const mxo = rxE * 0.42, myo = ryE * 0.38;
  const px = ex + gx * mxo + sn * rx * 0.28, pyy = ey + gy * myo + 1;
  const ir = clamp(9.2 * ps * (0.7 + 0.3 * (rx / 12)), 4, 12);
  circle(ctx, px, pyy, ir, def.eye, null);
  circle(ctx, px, pyy, ir * 0.55 * (F.pupil < 0.8 ? 0.8 : 1), '#0c0c18', null);
  const ld = localDir(ctx);
  circle(ctx, px + ld.x * 3.2 - 0.6, pyy + ld.y * 3.2 - 0.6, 2.7 + F.tear * 1.3, '#ffffff', null);
  circle(ctx, px - ld.x * 3, pyy - ld.y * 3 + 2, 1.3, 'rgba(255,255,255,.8)', null);
  // lids
  if (open < 1) {
    const cover = (1 - open) * ryE * 2;
    ctx.fillStyle = skin; ctx.fillRect(ex - rxE - 3, ey - ryE - 4, rxE * 2 + 6, cover + 4);
    ctx.beginPath(); ctx.moveTo(ex - rxE - 2, ey - ryE + cover); ctx.lineTo(ex + rxE + 2, ey - ryE + cover); ctx.strokeStyle = OUT; ctx.lineWidth = lw; ctx.stroke();
  }
  if (squint > 0.02) {
    const up = squint * ryE * 0.75;
    ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(ex, ey + ryE + 1, rxE + 3, up + 1, 0, 0, TAU); ctx.fill();
  }
  if (F.tear > 0.2) { ctx.beginPath(); ctx.ellipse(ex, ey + ryE - 1, rxE, 4 + F.tear * 3, 0, 0, Math.PI); ctx.fillStyle = 'rgba(130,205,255,.9)'; ctx.fill(); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(ex, ey, rxE, ryE, 0, 0, TAU); ctx.strokeStyle = OUT; ctx.lineWidth = 3.2; ctx.stroke();
  // heavy upper lash line
  ctx.beginPath(); ctx.ellipse(ex, ey, rxE, ryE, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.lineWidth = lashes ? 6 : 5; ctx.lineCap = 'round'; ctx.stroke();
  if (lashes && !far) { ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(ex - rxE - 0.5, ey - ryE * 0.2); ctx.lineTo(ex - rxE - 5.5, ey - ryE * 0.5); ctx.stroke(); }
  if (lashes && far) { ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(ex + rxE + 0.5, ey - ryE * 0.2); ctx.lineTo(ex + rxE + 5, ey - ryE * 0.5); ctx.stroke(); }
  void time;
}

function browDraw(ctx: CanvasRenderingContext2D, def: CharDef, ex: number, ey: number, rx: number, lift: number, tilt: number, dirIn: number) {
  const by = ey - 24 - lift * 11;
  const ix = ex + dirIn * rx * 0.95, iy = by - tilt * 7.5;
  const ox = ex - dirIn * rx * 1.15, oy = by + tilt * 5 + 1;
  const thick = def.beard ? 8 : def.lashes ? 4.5 : 5.5;
  const col = def.hairStyle === 'cap' ? '#e8e8e6' : def.hair;
  const stroke = (c: string, w: number) => { ctx.beginPath(); ctx.moveTo(ix, iy); ctx.quadraticCurveTo((ix + ox) / 2, Math.min(iy, oy) - 3.5, ox, oy); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); };
  stroke(OUT, thick + 2.5); stroke(col, thick);
}

function mouthDraw(ctx: CanvasRenderingContext2D, _def: CharDef, F: Face, H: HeadState, fx: (x: number) => number, cs: number, sn: number, py: number) {
  const m = H.mouth, amp = H.amp;
  const wideF = 0.6 + 0.4 * cs;
  const hw = (10.5 * (1 + 0.5 * m.wide * amp - 0.42 * m.round * amp + F.mWide * 0.32)) * wideF;
  const open = clamp(F.mOpen + m.open * amp * 0.95 - (m.open > 0.05 ? F.mOpen * 0.4 : 0), 0, 1.15);
  const h = open * 19;
  const cx = fx(0) + sn * 3, cy = 27 + py + (open > 0.4 ? open * 1.8 : 0);
  const sm_ = clamp(F.smile, -1.2, 1.3);
  const lift = sm_ * 7;
  const lx = cx - hw, rx = cx + hw;
  const ly = cy - lift + F.asym * -3.5, ry = cy - lift + F.asym * 3.5;
  const topCtrl = cy - 2 - Math.max(0, sm_) * 2 + Math.min(0, sm_) * 3;
  const closed = h < 1.6 && F.teeth < 0.3;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (closed) {
    const ctrl = cy + 3 + sm_ * 4.5 + (H.mouth.open === 0 && F.bite > 0.5 ? 0 : 0);
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(cx, ctrl + 2, rx, ry); ctx.strokeStyle = OUT; ctx.lineWidth = 4.2; ctx.stroke();
    if (sm_ > 0.5) { ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx - 2.5, ly - 2.5); ctx.moveTo(rx, ry); ctx.lineTo(rx + 2.5, ry - 2.5); ctx.stroke(); }
    if (F.bite > 0.4) { flat(ctx, () => rrect(ctx, cx - 1, cy + 1.5, 9, 7, 2.5), '#ffffff', OUT, 2); }
    return;
  }
  const hh = Math.max(h, F.teeth > 0.3 ? 7 + F.teeth * 2 : 0);
  const path = () => {
    ctx.moveTo(lx, ly);
    ctx.quadraticCurveTo(cx, topCtrl - (F.teeth > 0.3 ? 1 : 0), rx, ry);
    ctx.quadraticCurveTo(cx + hw * 0.1, Math.max(ly, ry) + hh * 1.4 + 1 + Math.max(0, sm_) * 3, lx, ly);
    ctx.closePath();
  };
  ctx.beginPath(); path(); ctx.fillStyle = '#5a1a2a'; ctx.fill();
  ctx.save(); ctx.clip();
  if (F.tongue > 0.2 || (open > 0.35)) ellipse(ctx, cx + 1, cy + hh * 1.05 + 2, hw * 0.6, 6 + hh * 0.22, '#ff7f93');
  if (F.teeth > 0.3 || (open > 0.25 && m.wide > 0.3)) {
    ctx.fillStyle = '#ffffff'; const th = F.teeth > 0.3 && hh < 10 ? hh * 1.5 : Math.min(hh * 0.5 + 2, 9);
    ctx.fillRect(lx - 2, Math.min(ly, ry) - 4, hw * 2 + 4, th + 4);
    if (F.teeth > 0.7 && hh < 11) { ctx.strokeStyle = '#aeb6c8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(lx, cy + th * 0.7); ctx.lineTo(rx, cy + th * 0.7); ctx.stroke(); for (let k = 1; k < 5; k++) { const x = lx + (hw * 2 * k) / 5; ctx.beginPath(); ctx.moveTo(x, cy - 4); ctx.lineTo(x, cy + th * 0.7); ctx.stroke(); } }
  }
  ctx.restore();
  ctx.beginPath(); path(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  if (F.tongue > 0.5 && open < 0.5) { ellipse(ctx, cx + 4, cy + hh * 1.2 + 6, 7, 8, '#ff7f93', OUT, 2.5); }
}

function fxDraw(ctx: CanvasRenderingContext2D, _def: CharDef, F: Face, H: HeadState, fx: (x: number) => number, eyeY: number, cs: number, sn: number) {
  const t = H.time;
  if (F.tear > 0.45) {
    const k = F.tear;
    for (let s = 0; s < 2; s++) {
      if (s === 1 && cs < 0.5) continue;
      const x = fx(s === 0 ? -19 : 19) + (s === 0 ? -2 : 2), ph = (t * 0.9 + s * 0.43) % 1;
      const y0 = eyeY + 12, len = 14 + ph * 24;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x - 1, y0 + len); ctx.strokeStyle = 'rgba(120,200,255,.95)'; ctx.lineWidth = 4.2 * k; ctx.lineCap = 'round'; ctx.stroke();
      const dy = y0 + len + 3, grav = ph * ph * 30;
      ctx.beginPath(); ctx.moveTo(x - 1, dy - 5 + grav); ctx.quadraticCurveTo(x - 5, dy + 4 + grav, x - 1, dy + 6 + grav); ctx.quadraticCurveTo(x + 4, dy + 4 + grav, x - 1, dy - 5 + grav); ctx.fillStyle = '#8fd4ff'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.8; ctx.stroke();
    }
  }
  if (F.sweat > 0.25) {
    for (let k = 0; k < 2; k++) {
      const ph = (t * 1.3 + k * 0.5) % 1, x = (k === 0 ? 1 : -1) * (R * 0.82 + ph * 30) * (k === 0 ? 1 : 0.7) + sn * 8, y = -R * 0.55 - ph * 26 + ph * ph * 40;
      ctx.save(); ctx.globalAlpha = clamp(F.sweat) * (1 - ph * 0.7); ctx.translate(x, y); ctx.rotate(k === 0 ? 0.5 : -0.5);
      flat(ctx, () => { ctx.moveTo(0, -9); ctx.quadraticCurveTo(-7, 2, 0, 6); ctx.quadraticCurveTo(7, 2, 0, -9); }, '#bfeaff', OUT, 2.2); ctx.restore();
    }
  }
  if (F.vein > 0.4) {
    const pul = 1 + Math.sin(t * 14) * 0.12, s = 7 * F.vein * pul; ctx.save(); ctx.translate(fx(20) + 10, -R * 0.62); ctx.strokeStyle = '#e8262d'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    for (const [a, b, c, d] of [[-s, -s * 0.3, -s * 0.2, -s * 0.3], [s * 0.2, -s, s * 0.2, -s * 0.2], [-s * 0.2, s * 0.3, -s, s], [s * 0.3, s * 0.2, s, s * 0.5]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo((a + c) / 2, (b + d) / 2 - 3, c, d); ctx.stroke(); }
    ctx.restore();
  }
}

function hairFront(ctx: CanvasRenderingContext2D, def: CharDef, sn: number, _cs: number, H: HeadState, back: boolean) {
  const st = def.hairStyle, hc = def.hair, hs = def.hairS;
  ctx.save();
  ctx.translate(sn * R * 0.16, 0);
  const bob = H.dyn.bob.x * 0.5;
  if (st === 'ponytail' || st === 'bun' || st === 'short') {
    const lowFringe = st === 'short' ? 0.55 : 0.64;
    const path = () => {
      ctx.moveTo(-R * 1.06, 8); ctx.bezierCurveTo(-R * 1.36, -R * 1.62, R * 1.3, -R * 1.62, R * 1.04, 4);
      if (back) { ctx.lineTo(R * 0.9, R * 0.6); ctx.lineTo(-R * 0.9, R * 0.6); ctx.closePath(); return; }
      ctx.bezierCurveTo(R * 0.98, -R * 0.4, R * 0.5, -R * lowFringe, -R * 0.12, -R * (lowFringe - 0.06));
      ctx.bezierCurveTo(-R * 0.6, -R * (lowFringe - 0.14), -R * 0.92, -R * 0.2, -R * 1.06, 8); ctx.closePath();
    };
    cel(ctx, path, hc, hs, 8, OUT, 4);
    if (!back) { ctx.beginPath(); ctx.arc(0, -R * 0.1, R * 0.98, Math.PI * 1.18, Math.PI * 1.42); ctx.strokeStyle = mix(hc, '#ffffff', 0.35); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke(); }
    if (st === 'bun' && !back) { flat(ctx, () => rrect(ctx, -R * 1.0, -R * 0.52, R * 2, 8, 4), def.tie || '#fd8', OUT, 2.5); }
  } else if (st === 'curly') {
    const cl: [number, number, number][] = [[-30, -34, 17], [-14, -48, 19], [6, -52, 20], [24, -44, 18], [36, -26, 15], [-38, -16, 13], [40, -8, 11], [-4, -38, 18], [18, -28, 14], [-22, -26, 14]];
    ctx.translate(0, bob);
    ctx.fillStyle = OUT; for (const [x, y, r] of cl) { ctx.beginPath(); ctx.arc(x, y, r + 3.5, 0, TAU); ctx.fill(); }
    for (const [x, y, r] of cl) cel(ctx, () => ctx.arc(x, y, r, 0, TAU), hc, hs, 5, null);
    ctx.strokeStyle = hs; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const [x, y, r] of [cl[1], cl[2], cl[3]]) { ctx.beginPath(); ctx.arc(x + 2, y + 2, r * 0.55, 3.6, 5.2); ctx.stroke(); }
  } else if (st === 'cap' || st === 'hardhat') {
    const col = def.hat || '#1c2c58';
    // sideburns / hair under cap
    cel(ctx, () => { ctx.moveTo(-R * 1.04, 4); ctx.quadraticCurveTo(-R * 1.12, -R * 0.35, -R * 0.9, -R * 0.45); ctx.lineTo(-R * 0.7, 0); ctx.closePath(); }, hc, hs, 4, OUT, 3);
    ctx.save(); ctx.translate(0, -15);
    const dome = () => { ctx.moveTo(-R * 1.08, -R * 0.3); ctx.bezierCurveTo(-R * 1.15, -R * 1.2, R * 1.2, -R * 1.45, R * 1.1, -R * 0.3); ctx.quadraticCurveTo(0, -R * 0.52, -R * 1.08, -R * 0.3); ctx.closePath(); };
    cel(ctx, dome, col, mix(col, '#0a1020', 0.35), 9, OUT, 4.5);
    if (st === 'cap') {
      ctx.save(); ctx.beginPath(); dome(); ctx.clip(); ctx.fillStyle = '#f4f4f1'; ctx.fillRect(-R * 1.2, -R * 0.62, R * 2.5, 11); ctx.restore();
      if (!back) cel(ctx, () => { ctx.moveTo(-R * 0.2, -R * 0.36); ctx.bezierCurveTo(R * 0.6, -R * 0.62, R * 1.4, -R * 0.5, R * 1.62, -R * 0.2); ctx.bezierCurveTo(R * 1.2, -R * 0.12, R * 0.4, -R * 0.18, -R * 0.2, -R * 0.2); ctx.closePath(); }, '#101a3a', '#101a3a', 0, OUT, 4);
      if (!back) { ctx.save(); ctx.translate(sn * 8 + 6, -R * 0.68); flat(ctx, () => { ctx.moveTo(0, -10); ctx.lineTo(9, 0); ctx.lineTo(0, 10); ctx.lineTo(-9, 0); ctx.closePath(); }, def.accent, OUT, 2.5); circle(ctx, 0, 0, 3, '#c8541a', null); ctx.restore(); }
    } else {
      cel(ctx, () => { ctx.moveTo(-R * 0.1, -R * 0.4); ctx.bezierCurveTo(R * 0.7, -R * 0.55, R * 1.5, -R * 0.45, R * 1.6, -R * 0.2); ctx.bezierCurveTo(R * 1.1, -R * 0.12, R * 0.3, -R * 0.2, -R * 0.1, -R * 0.24); ctx.closePath(); }, '#f1f1ee', '#c3c8d4', 4, OUT, 4);
      ctx.beginPath(); ctx.moveTo(-R * 0.3, -R * 1.1); ctx.quadraticCurveTo(0, -R * 1.3, R * 0.5, -R * 1.1); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

// ============================================================ BLINK SCHEDULE (deterministic)
const blinkCache: Record<string, number[]> = {};
export function blinkTimes(id: string, extra: number[] = []): number[] {
  const key = id + extra.join(',');
  if (blinkCache[key]) return blinkCache[key];
  let s = 0; for (const c of id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const out: number[] = []; let t = 0.6 + rnd() * 1.5;
  while (t < 130) { out.push(t); t += 2 + rnd() * 2; }
  out.push(...extra);
  out.sort((a, b) => a - b);
  return (blinkCache[key] = out);
}
export function blinkAt(times: number[], t: number): number {
  let lo = 0, hi = times.length - 1, idx = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (times[m] <= t) { idx = m; lo = m + 1; } else hi = m - 1; }
  if (idx < 0) return 1;
  const d = t - times[idx];
  if (d > 0.15) return 1;
  return d < 0.05 ? 1 - d / 0.05 : (d - 0.05) / 0.1 > 1 ? 1 : (d - 0.05) / 0.1;
}
export { LIGHT };
