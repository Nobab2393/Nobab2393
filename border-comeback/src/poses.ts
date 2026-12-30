import { CS, makeCS, Arm } from "./rig";
import { clamp, frac, lerp, sstep, kf, seg } from "./util";

type P = [number, number];
const R = 86; // max leg reach (a hair under straight)

/** keep feet planted: lower/raise pelvis so every grounded foot is reachable */
export function fitHip(fa: P, aa: number, fb: P, ab: number, px: number, want: number, plantA = true, plantB = true): number {
  let h = want;
  const lim = (f: P, a: number, hx: number) => {
    const ax = f[0] - 2 * Math.cos(a) + 9 * Math.sin(a), ay = f[1] - 2 * Math.sin(a) - 9 * Math.cos(a);
    const dx = ax - hx;
    return Math.sqrt(Math.max(0, R * R - dx * dx)) - ay + 2;
  };
  if (plantA) h = Math.min(h, lim(fa, aa, px + 5));
  if (plantB) h = Math.min(h, lim(fb, ab, px - 5));
  return h;
}

export interface GaitDef { L: number; duty: number; lift: number; bob: number; arm: number; lean: number; H: number; bend: number; bendFwd: number; sway: number; slump: number; peak: number }
export const GAITS = {
  walk: { L: 56, duty: 0.6, lift: 11, bob: 3, arm: 0.5, lean: 0.04, H: 92, bend: 0.22, bendFwd: 0.35, sway: 0.02, slump: 0, peak: 0.3 },
  sad: { L: 30, duty: 0.68, lift: 6, bob: 1.4, arm: 0.12, lean: 0.1, H: 90, bend: 0.12, bendFwd: 0.1, sway: 0.01, slump: 0.85, peak: 0.3 },
  run: { L: 86, duty: 0.38, lift: 30, bob: 9, arm: 1.0, lean: 0.27, H: 87, bend: 1.55, bendFwd: 0.5, sway: 0.03, slump: 0, peak: 0.44 },
  sneak: { L: 34, duty: 0.72, lift: 15, bob: 1, arm: 0.2, lean: 0.1, H: 76, bend: 0.9, bendFwd: 0.2, sway: 0.01, slump: 0.2, peak: 0.3 },
  strut: { L: 62, duty: 0.58, lift: 12, bob: 4.5, arm: 0.55, lean: -0.04, H: 93, bend: 0.3, bendFwd: 0.4, sway: 0.05, slump: 0, peak: 0.3 },
  limp: { L: 26, duty: 0.7, lift: 6, bob: 1.8, arm: 0.1, lean: 0.12, H: 88, bend: 0.2, bendFwd: 0.1, sway: 0.04, slump: 0.7, peak: 0.3 },
} satisfies Record<string, GaitDef>;
export type GaitKind = keyof typeof GAITS;

/** Full-body locomotion driven by DISTANCE travelled, so planted feet never slide. */
export function gaitPose(kind: GaitKind, dist: number, amp = 1): Partial<CS> {
  const g = GAITS[kind];
  const ph = dist * g.duty / g.L;
  const foot = (p0: number): { f: P; a: number; planted: boolean; n: number } => {
    const p = frac(p0);
    if (p < g.duty) {
      const s = p / g.duty;
      let fx = (g.L / 2) * (1 - 2 * s), fy = 0, a = lerp(-0.22, 0, Math.min(1, s / 0.7));
      if (s > 0.7) { // heel lifts, toe stays planted
        a = ((s - 0.7) / 0.3) * 0.7;
        fx += 19 - 19 * Math.cos(a); fy = -19 * Math.sin(a);
      }
      return { f: [fx, fy], a, planted: true, n: fx / (g.L / 2) };
    }
    const s = (p - g.duty) / (1 - g.duty);
    return { f: [-g.L / 2 + g.L * sstep(s), -g.lift * Math.sin(Math.PI * s)], a: lerp(0.55, -0.25, sstep(s)), planted: false, n: (-g.L / 2 + g.L * sstep(s)) / (g.L / 2) };
  };
  const A = foot(ph), B = foot(ph + 0.5);
  const bounce = Math.cos(4 * Math.PI * (ph - g.peak));
  const px = Math.sin(2 * Math.PI * ph) * g.sway * 100 * (kind === "strut" ? 1.3 : 0.6);
  const hipH = fitHip(A.f, A.a, B.f, B.a, px, g.H + g.bob * bounce * amp, A.planted, B.planted);
  const nA = clamp(A.n, -1, 1);
  const armN: Arm = { a: -nA * g.arm * 0.9 * amp, b: g.bend + Math.max(0, -nA) * g.bendFwd };
  const armF: Arm = { a: nA * g.arm * 0.9 * amp, b: g.bend + Math.max(0, nA) * g.bendFwd };
  return {
    footA: A.f, footB: B.f, angA: A.a, angB: B.a, hipH, px,
    armN, armF, lean: g.lean, sway: Math.sin(2 * Math.PI * ph) * g.sway, slump: g.slump,
    handN: kind === "run" ? "fist" : "relax", handF: kind === "run" ? "fist" : "relax", phase: ph,
    headNod: kind === "strut" ? 0 : bounce * 0.6,
  };
}

/** standing — weight shifts foot to foot, breathing handled by the renderer */
export function idlePose(t: number, seed = 0, crouch = 0): Partial<CS> {
  const sh = Math.sin(t * 0.7 + seed);
  const px = sh * 3.2;
  const fa: P = [10 + Math.max(0, sh) * 1, 0], fb: P = [-10 - Math.max(0, -sh) * 1, 0];
  const lifted = Math.max(0, Math.sin(t * 0.7 + seed + 1.2)) > 0.97 ? -2 : 0;
  fb[1] = lifted;
  const hipH = fitHip(fa, 0, fb, 0, px, 92 - crouch, true, true);
  return {
    footA: fa, footB: fb, angA: 0, angB: 0, hipH, px,
    armN: { a: 0.08 + Math.sin(t * 1.1 + seed) * 0.03, b: 0.28 }, armF: { a: -0.06 + Math.sin(t * 1.0 + seed + 1) * 0.03, b: 0.28 },
    sway: sh * 0.012, headTilt: Math.sin(t * 0.5 + seed) * 0.02,
  };
}

/** jump: crouch → launch → air arc (tucked) → landing squash → recovery. u in 0..1 */
export function jumpPose(u: number, height = 90): Partial<CS> {
  const crouch = kf(u, [[0, 0], [0.2, 1], [0.27, 0.2], [0.78, 0], [0.84, 1], [1, 0]]);
  const airU = seg(u, 0.27, 0.78);
  const air = airU > 0 && airU < 1 ? 4 * height * airU * (1 - airU) : 0;
  const hipH = lerp(92, 62, crouch) + (air > 0 ? 8 : 0);
  const tuck = air > 0 ? sstep(Math.min(1, airU * 3)) * (1 - sstep((airU - 0.7) * 4)) : 0;
  const fa: P = [10 + tuck * 8, -tuck * 26], fb: P = [-10 + tuck * 6, -tuck * 20];
  const armsUp = kf(u, [[0, 0], [0.2, -0.9], [0.3, 2.6], [0.7, 2.2], [0.84, -0.3], [1, 0]]);
  const sq = air > 0 ? -0.5 * (1 - Math.abs(airU * 2 - 1) * 0.4) : crouch * 0.6;
  return {
    footA: fa, footB: fb, hipH: air > 0 ? hipH : fitHip(fa, 0, fb, 0, 0, hipH), air, sq,
    lean: kf(u, [[0, 0], [0.2, 0.22], [0.3, -0.05], [0.8, 0.0], [0.86, 0.2], [1, 0]]),
    armN: { a: armsUp, b: 0.35 + (armsUp > 1 ? -0.1 : 0.3) }, armF: { a: armsUp * 0.95 - 0.1, b: 0.4 },
    handN: "open", handF: "open",
  };
}

export const SEAT = 46;
/** sit (u=1) / stand (u=0) transition on a stool */
export function sitPose(u: number, seatH = SEAT): Partial<CS> {
  const fa: P = [lerp(10, 36, u), 0], fb: P = [lerp(-10, 20, u), 0];
  const px = lerp(0, -14, sstep(u));
  const lean = Math.sin(u * Math.PI) * 0.35 + u * 0.03;
  const want = lerp(92, seatH, sstep(u));
  return { footA: fa, footB: fb, hipH: fitHip(fa, 0, fb, 0, px, want, u < 0.9, u < 0.9), px, lean, armN: { a: lerp(0.1, 0.5, u), b: 1.2 * u + 0.3 }, armF: { a: lerp(-0.05, 0.4, u), b: 1.1 * u + 0.3 } };
}

/** trip → stumble → fall flat → lie groaning → get up. u in 0..1 */
export function fallPose(u: number): Partial<CS> {
  const stumble = seg(u, 0.05, 0.25), fall = seg(u, 0.25, 0.45), lie = seg(u, 0.45, 0.62), rise = seg(u, 0.62, 0.9), spring = seg(u, 0.9, 1);
  const rotFall = sstep(fall) * 1.5 * (1 - sstep(rise));
  const rot = (u < 0.25 ? stumble * 0.45 : 0.45 + (rotFall / 1.5) * 1.05) * (1 - sstep(rise)) ;
  const flail = Math.sin(u * 40) * 0.4 * (stumble > 0 && fall < 1 ? 1 : 0);
  const lying = sstep(fall) * (1 - sstep(rise));
  const hooked: P = [-6, -18 * stumble * (1 - fall)];
  const fb: P = hooked;
  const fa: P = [14, 0];
  return {
    footA: fa, footB: fb, hipH: fitHip(fa, 0, fb, 0, 0, 92 - 20 * rise * (1 - spring) , true, false) , rot: Math.max(0, rot), lift: 24 * lying,
    armN: { a: 1.6 + flail, b: 0.2 }, armF: { a: 1.4 - flail, b: 0.2 }, handN: "open", handF: "open",
    sq: u > 0.44 && u < 0.5 ? 0.9 : 0, lean: 0.05, sway: 0, headTurn: 0.5,
    ...(lie > 0 && rise < 1 ? { armN: { a: 2.9, b: 0.3 } as Arm } : {}),
  };
}

/** simple cartoon dance on the beat: bounce, hip sway, alternating arm waves, step-touch */
export function dancePose(t: number, bpm = 120): Partial<CS> {
  const beat = (t * bpm) / 60;
  const b = beat * Math.PI * 2;
  const step = Math.floor(beat) % 2;
  const dip = Math.abs(Math.sin(b / 2));
  const fa: P = [10 + (step ? 14 : 0), step ? -8 * Math.sin(frac(beat) * Math.PI) : 0];
  const fb: P = [-10 - (step ? 0 : 14), step ? 0 : -8 * Math.sin(frac(beat) * Math.PI)];
  const px = Math.sin(b / 2) * 9;
  const hipH = fitHip(fa, 0, fb, 0, px, 90 - dip * 10, fa[1] === 0, fb[1] === 0);
  const wave = Math.sin(b / 2);
  return {
    footA: fa, footB: fb, hipH, px, sway: wave * 0.08, lean: 0.03,
    armN: { a: 2.3 + wave * 0.7, b: 0.6 + Math.max(0, wave) * 0.8 }, armF: { a: 2.3 - wave * 0.7, b: 0.6 + Math.max(0, -wave) * 0.8 },
    headTilt: wave * 0.12, headNod: dip * 3, handN: "open", handF: "open", slump: 0,
  };
}

/** cartoon punch: wind-up → strike → recoil → recovery (u 0..1) */
export function punchPose(u: number): Partial<CS> {
  const wind = kf(u, [[0, 0], [0.3, 1], [0.42, 0], [0.62, 0], [0.8, 0.3], [1, 0]]);
  const hit = kf(u, [[0, 0], [0.3, 0], [0.42, 1], [0.62, 1], [0.85, 0], [1, 0]]);
  const fa: P = [lerp(10, 30, hit), 0], fb: P = [lerp(-10, -26, hit + wind * 0.3), 0];
  const px = lerp(0, 18, hit) - wind * 8;
  const armN: Arm = { x: lerp(18 - wind * 20, 74, hit), y: lerp(-46 + wind * 4, -62, hit) };
  return {
    footA: fa, footB: fb, hipH: fitHip(fa, 0, fb, 0, px, 88, true, true), px, lean: lerp(-0.1 * wind, 0.28, hit), sway: 0,
    armN, armF: { x: 22, y: -64 }, handN: "fist", handF: "fist",
  };
}

/** carry heavy load: body strains, small steps */
export function carryPose(dist: number): Partial<CS> {
  const w = gaitPose("sad", dist * 1.3);
  return { ...w, lean: -0.12, slump: 0.2, armN: { x: 34, y: -36 }, armF: { x: 30, y: -30 }, handN: "fist", handF: "fist" };
}

export const mkArm = (a: number, b: number): Arm => ({ a, b });
export { makeCS };
