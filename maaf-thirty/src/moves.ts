import { Pose, Foot, HandT, HandShape, neutralPose, solve } from "./character";
import { lerp, sstep, clamp, TAU, V2 } from "./util";

export interface Gait {
  S: number; f: number; duty: number; lift: number; bounce: number; crouch: number; lean: number;
  swing: number; sway: number; bend: number; yaw: number; bob: number; fist?: boolean;
}
export const GAITS: Record<string, Gait> = {
  sad: { S: 175, f: 0.78, duty: 0.58, lift: 34, bounce: 5, crouch: 16, lean: 0.1, swing: 0.26, sway: 10, bend: 0.03, yaw: 0.85, bob: 0.05 },
  walk: { S: 230, f: 1.0, duty: 0.52, lift: 46, bounce: 9, crouch: 24, lean: 0.04, swing: 0.5, sway: 12, bend: 0.05, yaw: 0.85, bob: 0.03 },
  strut: { S: 205, f: 0.95, duty: 0.56, lift: 42, bounce: 13, crouch: 20, lean: -0.05, swing: 0.4, sway: 22, bend: 0.12, yaw: 0.7, bob: 0.06 },
  run: { S: 340, f: 1.4, duty: 0.38, lift: 120, bounce: 22, crouch: 58, lean: 0.26, swing: 0.95, sway: 8, bend: 0.48, yaw: 0.9, bob: 0.08, fist: true },
};

export const rest = (p: Pose, t: number, seed = 0) => {
  // idle: breathing, weight shift, micro head motion – never a statue
  const b = Math.sin(t * 2.2 + seed);
  p.breath = b * 2.4;
  p.shrug = b * 3;
  p.hipX = Math.sin(t * 0.55 + seed) * 9;
  p.lean = Math.sin(t * 0.42 + seed) * 0.012;
  p.headTilt = Math.sin(t * 0.37 + seed) * 0.02;
  p.hair = [Math.sin(t * 1.1) * 2, Math.cos(t * 1.4) * 2];
  p.footA = { x: -34, y: Math.max(0, Math.sin(t * 0.55 + seed + 1.2)) * 0, ang: 0 };
  p.footB = { x: 34, y: 0, ang: 0 };
  const hs = (x: number, y: number, sh: HandShape = "relax"): HandT => ({ x, y, shape: sh });
  p.handA = hs(-16 + Math.sin(t * 0.8) * 3, 236);
  p.handB = hs(16 + Math.sin(t * 0.8 + 1) * 3, 236);
};

export const gaitFoot = (q: number, g: Gait, amp: number): Foot => {
  q = ((q % 1) + 1) % 1;
  const S = g.S * amp;
  if (q < g.duty) {
    const u = q / g.duty;
    return { x: lerp(S / 2, -S / 2, u), y: 14 * amp * sstep(0.6, 1, u), ang: (-0.28 * (1 - sstep(0, 0.3, u)) + 0.55 * sstep(0.6, 1, u)) * amp };
  }
  const u = (q - g.duty) / (1 - g.duty);
  const e = sstep(0, 1, u);
  return { x: lerp(-S / 2, S / 2, e), y: (14 * (1 - sstep(0, 0.25, u)) + g.lift * Math.sin(Math.PI * u)) * amp, ang: lerp(0.55, -0.28, sstep(0, 0.8, u)) * amp };
};

export function applyGait(p: Pose, ph: number, amp: number, g: Gait) {
  const a = gaitFoot(ph, g, amp), b = gaitFoot(ph + 0.5, g, amp);
  const sp = 1 - amp;
  p.footA = { ...a, x: a.x + -34 * sp * (1 - p.yaw * 0.6) };
  p.footB = { ...b, x: b.x + 34 * sp * (1 - p.yaw * 0.6) };
  if (g.duty < 0.45) {
    const c = Math.cos(4 * Math.PI * (ph - 0.44));
    p.hipH = 342 - g.crouch * amp + g.bounce * amp * c;
    p.air = g.bounce * 1.2 * amp * Math.max(0, c);
  } else {
    p.hipH = 342 - g.crouch * amp - g.bounce * amp * Math.cos(4 * Math.PI * ph);
  }
  p.hipX = Math.sin(TAU * ph) * g.sway * amp;
  p.lean = g.lean * amp + Math.sin(TAU * ph * 2) * 0.012 * amp;
  p.headPitch = Math.cos(4 * Math.PI * ph) * g.bob * amp * 0.6;
  p.headTilt = Math.sin(TAU * ph) * 0.03 * amp;
  p.shrug = Math.cos(4 * Math.PI * ph) * 3 * amp + (g === GAITS.strut ? Math.sin(TAU * ph) * 7 * amp : 0);
  const R = 236 * (1 - g.bend * amp);
  const th = g.swing * amp * Math.cos(TAU * ph);
  const sh: HandShape = g.fist ? "fist" : "relax";
  p.handA = { x: -12 + R * Math.sin(-th), y: R * Math.cos(th) - g.bend * 30 * amp, shape: sh };
  p.handB = { x: 12 + R * Math.sin(th), y: R * Math.cos(th) - g.bend * 30 * amp, shape: sh };
}

export function applyDance(p: Pose, t: number, w: number, bpm: number) {
  if (w <= 0.001) return;
  const beat = (t * bpm) / 60;
  const dip = 0.5 + 0.5 * Math.cos(TAU * beat);
  const ph2 = (beat / 2) % 1;
  const yA = Math.max(0, Math.sin(TAU * ph2)) * 34, yB = Math.max(0, -Math.sin(TAU * ph2)) * 34;
  p.hipH = lerp(p.hipH, 342 - 30 * dip - 18, w);
  p.hipX = lerp(p.hipX, Math.sin(TAU * ph2) * 18, w);
  p.lean = lerp(p.lean, Math.sin(TAU * ph2) * 0.05, w);
  p.shrug = lerp(p.shrug, 10 * dip + Math.sin(TAU * ph2) * 6, w);
  p.headPitch = lerp(p.headPitch, 0.5 * dip - 0.1, w);
  p.headTilt = lerp(p.headTilt, Math.sin(TAU * ph2) * 0.08, w);
  p.footA = { x: lerp(p.footA.x, -38 + yA * 0.15, w), y: lerp(p.footA.y, yA, w), ang: lerp(p.footA.ang, yA > 1 ? -0.2 : 0, w) };
  p.footB = { x: lerp(p.footB.x, 38 - yB * 0.15, w), y: lerp(p.footB.y, yB, w), ang: lerp(p.footB.ang, yB > 1 ? 0.2 : 0, w) };
  const ax = -108 - 10 * Math.sin(TAU * ph2), ay = 120 + 55 * Math.sin(Math.PI * beat);
  const bx = 108 + 10 * Math.sin(TAU * ph2), by = 120 + 55 * Math.cos(Math.PI * beat);
  p.handA = { ...p.handA, x: lerp(p.handA.x, ax, w), y: lerp(p.handA.y, ay, w), shape: w > 0.5 ? "fist" : p.handA.shape };
  p.handB = { ...p.handB, x: lerp(p.handB.x, bx, w), y: lerp(p.handB.y, by, w), shape: w > 0.5 ? "fist" : p.handB.shape };
  p.hair = [p.hair[0], p.hair[1] + (dip - 0.5) * 12 * w];
}

/** Jump sequence, u = 0..1 : crouch (anticipation) -> stretch -> airborne arc (tuck) -> landing squash -> recover */
export function applyJump(p: Pose, u: number) {
  const crouch = sstep(0.0, 0.26, u) * (1 - sstep(0.26, 0.34, u));
  const air = Math.sin(Math.PI * clamp((u - 0.32) / 0.42, 0, 1));
  const land = sstep(0.74, 0.8, u) * (1 - sstep(0.8, 0.98, u));
  p.hipH = 342 - 105 * crouch - 70 * land - 40 * air * 0.0;
  p.air = 230 * air;
  p.lean = 0.14 * crouch - 0.05 * air + 0.1 * land;
  p.squash = 0.05 * land + 0.03 * crouch - 0.05 * air;
  const tuck = Math.sin(Math.PI * clamp((u - 0.38) / 0.32, 0, 1));
  p.footA = { x: -30 + tuck * 36, y: tuck * 105, ang: 0.3 * tuck };
  p.footB = { x: 30 + tuck * 52, y: tuck * 85, ang: 0.4 * tuck };
  p.hipH -= tuck * 60;
  const up = air * 1.0;
  p.handA = { x: -40 - 80 * up + 40 * crouch, y: 236 - 330 * up + 10 * crouch, shape: up > 0.3 ? "open" : "relax" };
  p.handB = { x: 40 + 80 * up - 40 * crouch, y: 236 - 330 * up + 10 * crouch, shape: up > 0.3 ? "open" : "relax" };
  p.headPitch = -0.3 * up;
}

// ---------- gestures ----------
export interface GK { t: number; x: number; y: number; shape?: HandShape; abs?: boolean; scale?: number; item?: "mug" | "paper" }
export interface Gesture { hand: "A" | "B"; t0: number; t1: number; fi: number; fo: number; keys: GK[]; shake?: number }

const ease = (u: number) => u * u * (3 - 2 * u);

function sampleKeys(keys: GK[], t: number) {
  if (t <= keys[0].t) return { ...keys[0] };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { ...last };
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const u = ease((t - a.t) / (b.t - a.t));
  return { t, x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), abs: b.abs, shape: u > 0.3 ? (b.shape ?? a.shape) : (a.shape ?? b.shape), scale: lerp(a.scale ?? 1, b.scale ?? 1, u), item: b.item ?? a.item, _a: a, _b: b, _u: u } as GK & { _a: GK; _b: GK; _u: number };
}

export function applyGestures(p: Pose, t: number, gs: Gesture[]) {
  const sk = solve(p);
  for (const g of gs) {
    if (t < g.t0 || t > g.t1) continue;
    const w = sstep(g.t0, g.t0 + g.fi, t) * (1 - sstep(g.t1 - g.fo, g.t1, t));
    if (w <= 0) continue;
    const i = g.hand === "A" ? 0 : 1;
    const cur = i === 0 ? p.handA : p.handB;
    const s = sk.sh[i];
    const k = sampleKeys(g.keys, t) as GK & { _a?: GK; _b?: GK; _u?: number };
    // convert abs keys to relative so abs<->rel mixes smoothly
    const rel = (kk: GK): V2 => (kk.abs ? [kk.x - s[0], kk.y - s[1]] : [kk.x, kk.y]);
    let tx: number, ty: number;
    if (k._a && k._b) { const ra = rel(k._a), rb = rel(k._b); tx = lerp(ra[0], rb[0], k._u!); ty = lerp(ra[1], rb[1], k._u!); }
    else { const r = rel(k); tx = r[0]; ty = r[1]; }
    if (g.shake) { tx += Math.sin(t * 38) * g.shake; ty += Math.cos(t * 31) * g.shake * 0.7; }
    const cr = cur.abs ? [cur.x - s[0], cur.y - s[1]] : [cur.x, cur.y];
    const nh: HandT = {
      x: lerp(cr[0], tx, w), y: lerp(cr[1], ty, w), shape: w > 0.35 ? (k.shape ?? cur.shape) : cur.shape,
      scale: lerp(cur.scale ?? 1, k.scale ?? 1, w), item: w > 0.5 ? (k.item ?? cur.item) : cur.item,
    };
    if (i === 0) p.handA = nh; else p.handB = nh;
  }
}

// ---------- walk track (root x integrated so feet never slide) ----------
export interface WalkSeg { t0: number; t1: number; gait: Gait; rin: number; rout: number; a0?: number }
export function segAmp(s: WalkSeg, t: number) {
  if (t < s.t0 || t > s.t1) return 0;
  return lerp(s.a0 ?? 0, 1, sstep(s.t0, s.t0 + s.rin, t)) * (1 - sstep(s.t1 - s.rout, s.t1, t));
}
export class WalkTrack {
  dt = 1 / 240; xs: number[] = [];
  constructor(public x0: number, public segs: WalkSeg[], T: number) {
    let x = x0;
    const n = Math.ceil(T / this.dt) + 2;
    for (let i = 0; i < n; i++) {
      this.xs.push(x);
      const t = i * this.dt;
      for (const s of this.segs) x += segAmp(s, t) * s.gait.S * s.gait.f / s.gait.duty * this.dt;
    }
  }
  x(t: number) {
    const f = clamp(t / this.dt, 0, this.xs.length - 2);
    const i = Math.floor(f);
    return lerp(this.xs[i], this.xs[i + 1], f - i);
  }
  seg(t: number) { for (const s of this.segs) if (t >= s.t0 && t <= s.t1) return s; return null; }
}

export function stylePose(t: number): Pose { const p = neutralPose(); rest(p, t); return p; }
