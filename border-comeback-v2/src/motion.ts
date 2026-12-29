// Locomotion & motion helpers: footstep-driven gait (feet really plant), idle life, jump / fall clips.
import { Pose, KS, blankPose, clamp, ks, lerp, smooth, vnoise } from "./core";

export function footLiftFor(ang: number) {
  return Math.max(0, 52 * Math.sin(ang) + 14 * (Math.cos(ang) - 1), -20 * Math.sin(ang) + 14 * (Math.cos(ang) - 1));
}

export interface GaitTrack {
  ta: number; tb: number; P: number; sw: number; T0: number; n: number; run: boolean;
}
export function mkTrack(ta: number, tb: number, P: number, sw: number, run = false): GaitTrack {
  const T0 = ta + sw * P;
  let n = 1;
  while (T0 + (n - 1) * P + 0.65 * P < tb) n++;
  return { ta, tb, P, sw, T0, n, run };
}
/** every foot plant time (for footstep SFX + dust) */
export function landings(tr: GaitTrack): number[] {
  const o: number[] = [];
  for (let k = 0; k <= tr.n; k++) o.push(tr.T0 + k * tr.P);
  return o;
}
export type RootFn = (t: number) => number;

interface FootRes { x: number; lift: number; ang: number; swing: boolean; Ts: number; Te: number }
function footAt(t: number, f: 0 | 1, tr: GaitTrack, root: RootFn, g: number, liftAmp: number): FootRes {
  const { T0, P, sw, n, ta, tb } = tr;
  const off = f === 0 ? g : -g;
  const plant = (k: number) => (k < 0 ? root(ta) + off : root(clamp(T0 + k * P + 0.65 * P, ta, tb)) + off);
  let kl = Math.floor((t - T0) / P);
  if (kl > n) kl = n;
  if ((((kl % 2) + 2) % 2) !== f) kl -= 1;
  const kn = kl + 2;
  const posL = plant(kl);
  const Tland = kl < 0 ? ta - 0.5 : T0 + kl * P;
  if (kn > n) {
    return { x: posL, lift: footLiftFor(0), ang: 0, swing: false, Ts: 1e9, Te: 1e9 };
  }
  const Te = T0 + kn * P, Ts = Te - sw * P;
  if (t < Ts) {
    const w = kl < 0 ? 0.4 : clamp((t - Tland) / Math.max(1e-6, Ts - Tland), 0, 1);
    const ang = -0.22 * (1 - smooth(w * 5)) + 0.5 * smooth((w - 0.72) / 0.28);
    return { x: posL, lift: footLiftFor(ang), ang, swing: false, Ts, Te };
  }
  const u = clamp((t - Ts) / (sw * P), 0, 1);
  const posN = plant(kn);
  const ang = lerp(0.5, -0.22, smooth(u));
  return { x: lerp(posL, posN, smooth(u)), lift: liftAmp * Math.sin(Math.PI * Math.pow(u, 0.85)) + footLiftFor(ang), ang, swing: true, Ts, Te };
}

export interface GaitStyle { lift: number; armK: number; armBend: number; leanK: number; crouch: number; bounce: number; g: number }
export const WALK: GaitStyle = { lift: 34, armK: 0.012, armBend: 0.35, leanK: 0.0002, crouch: 0, bounce: 0, g: 6 };
export const RUN: GaitStyle = { lift: 70, armK: 0.012, armBend: 1.55, leanK: 0.00046, crouch: 20, bounce: 30, g: 6 };
export const SNEAK: GaitStyle = { lift: 42, armK: 0.006, armBend: 0.7, leanK: 0.0004, crouch: 46, bounce: 0, g: 6 };

/** drive a pose through a gait track. Root position comes from rootX(t); feet are planted exactly. */
export function applyGait(p: Pose, t: number, tr: GaitTrack, rootWorld: RootFn, st: GaitStyle) {
  const root: RootFn = (tt) => (rootWorld(tt) * p.face) / p.scale; // gait is solved in character-local units
  const x = root(t);
  p.x = rootWorld(t);
  const f0 = footAt(t, 0, tr, root, st.g, st.lift), f1 = footAt(t, 1, tr, root, st.g, st.lift);
  p.feet = [{ x: f0.x - x, lift: f0.lift, ang: f0.ang }, { x: f1.x - x, lift: f1.lift, ang: f1.ang }];
  const v = (root(t + 0.03) - root(t - 0.03)) / 0.06;
  const speed = Math.abs(v);
  const moving = clamp(speed / 120, 0, 1);
  p.lean = clamp(speed * st.leanK, 0, 0.4);
  p.crouch += st.crouch * moving;
  // flight (both feet airborne): hip rises
  if (st.bounce && f0.swing && f1.swing) {
    const a = Math.max(f0.Ts, f1.Ts), b = Math.min(f0.Te, f1.Te);
    if (t > a && t < b) p.hipLift += st.bounce * Math.sin(Math.PI * (t - a) / (b - a));
  }
  // opposite arm / leg swing
  const k = st.armK * moving;
  const aN = clamp(f1.x - x, -140, 140) * k, aF = clamp(f0.x - x, -140, 140) * k;
  p.arms = [
    { a: aN + 0.08, b: st.armBend * (0.6 + 0.4 * moving) + Math.max(0, aN) * 0.6 },
    { a: aF - 0.08, b: st.armBend * (0.6 + 0.4 * moving) + Math.max(0, aF) * 0.6 },
  ];
  p.headTurn = 0.2 * moving;
  p.breath = 0.3;
  p.shrug = Math.sin(t * Math.PI * 2 / (tr.P * 2)) * 2 * moving;
}

/** alive-while-standing layer: breathing, weight shift, micro head motion */
export function idleLayer(p: Pose, t: number, seed: number, energy = 1) {
  const s = seed * 7.3;
  p.breath = Math.sin(t * 2.3 + s) * 0.5 + 0.5;
  p.shrug += Math.sin(t * 2.3 + s) * 1.6;
  p.hipX += Math.sin(t * 0.55 + s) * 7 * energy;
  p.lean += Math.sin(t * 0.55 + s + 1) * 0.012 * energy + vnoise(t * 0.4 + s) * 0.01;
  p.headRot += Math.sin(t * 0.8 + s) * 0.025 * energy + vnoise(t * 0.6 + s * 2) * 0.03;
  p.arms[0].a += Math.sin(t * 1.1 + s) * 0.03 * energy; p.arms[1].a += Math.sin(t * 1.1 + s + 2) * 0.03 * energy;
  p.arms[0].b += Math.sin(t * 1.3 + s) * 0.04 * energy;
}

/** jump clip: crouch -> push -> airborne arc (tuck) -> landing squash -> recovery. t0 = clip start (1.2s long) */
export function jumpClip(p: Pose, tl: number, h = 170) {
  const A: KS = [[0, 0], [0.25, 70, "o"], [0.34, 0, "i"], [0.9, 0], [1.0, 40, "o"], [1.18, 0, "s"]];
  p.crouch += ks(tl, A);
  const air = tl > 0.34 && tl < 0.9 ? h * 4 * ((tl - 0.34) / 0.56) * (1 - (tl - 0.34) / 0.56) : 0;
  p.air = air;
  const tuck = tl > 0.34 && tl < 0.9 ? Math.sin(Math.PI * (tl - 0.34) / 0.56) : 0;
  p.feet = [{ x: 30 * tuck + 14, lift: 46 * tuck, ang: 0.4 * tuck }, { x: 8 * tuck - 14, lift: 30 * tuck, ang: 0.3 * tuck }];
  p.squash = ks(tl, [[0, 1], [0.25, 0.94], [0.34, 1.1, "o"], [0.5, 1.05], [0.9, 1.05], [1.0, 0.88, "o"], [1.18, 1, "s"]]);
  const ar = ks(tl, [[0, 0.1], [0.25, -0.9], [0.36, 2.9, "o"], [0.9, 2.6], [1.0, 0.4, "o"], [1.18, 0.1]]);
  p.arms = [{ a: ar, b: tuck * 0.4 + 0.2 }, { a: ar * 0.95, b: tuck * 0.4 + 0.2 }];
  p.lean = ks(tl, [[0, 0], [0.25, 0.35], [0.36, -0.05], [1.0, 0.25], [1.18, 0]]);
  p.shrug = 0;
}

/** trip -> flail -> face-plant -> lie -> push up. tl seconds since clip start, ~3.2s */
export function fallClip(p: Pose, tl: number) {
  const roll = ks(tl, [[0, 0], [0.35, 0.18], [0.8, 1.2, "i"], [0.95, 1.5, "o"], [1.0, 1.42], [2.0, 1.42], [2.6, 0.6, "s"], [3.2, 0, "s"]]);
  p.roll = roll;
  p.hipH = ks(tl, [[0, 213], [0.35, 200], [0.8, 130, "i"], [0.95, 62, "i"], [2.0, 62], [2.6, 120, "s"], [3.2, 213, "s"]]);
  p.lean = ks(tl, [[0, 0], [0.35, 0.25], [0.8, 0.5], [1.0, 0.1], [2.6, 0.1], [3.2, 0]]);
  const lying = ks(tl, [[0, 0], [0.8, 0], [0.95, 1, "o"], [2.0, 1], [2.6, 0.3, "s"], [3.2, 0, "s"]]);
  const flail = tl < 0.95 ? Math.sin(tl * 22) * 0.5 * smooth(tl / 0.3) : 0;
  p.arms = [{ a: 2.2 + flail - lying * 0.6, b: 0.4 }, { a: 1.8 - flail - lying * 0.3, b: 0.5 }];
  const fl = lerp(0, 1, lying);
  p.feet = [
    { x: ks(tl, [[0, 14], [0.35, 60, "o"], [0.9, 20]]), lift: tl < 0.35 ? 0 : tl < 0.9 ? 30 * Math.sin(Math.PI * (tl - 0.35) / 0.55) : 0, ang: 0.2 },
    { x: -14 - 20 * fl, lift: (p.hipH! - 225) * fl * 0 + (tl < 0.8 ? 0 : 0), ang: 0 },
  ];
  if (lying > 0.01) {
    const hh = p.hipH ?? 62;
    p.feet = [{ x: 10, lift: (hh - 226) * lying, ang: 0.3 * lying }, { x: -10, lift: (hh - 226) * lying, ang: -0.2 * lying }];
  }
  p.squash = ks(tl, [[0, 1], [0.95, 1], [1.02, 0.9, "o"], [1.2, 1]]);
}

export function pathX(t: number, keys: KS) { return ks(t, keys); }
export { blankPose };
