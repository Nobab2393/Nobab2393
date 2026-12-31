// Pose library: jointed full-body poses in character-local space (+x = forward, y up is negative, ground = 0).
// Legs/arms are solved with 2-bone IK in character.ts so bone lengths never stretch and feet stay planted.
import { V, clamp, fract, lerp, lerpV, sstep, vec } from "./math";

export const ANK = 9; // ankle height above the ground
export type CharId = "doctor" | "patient";

export interface Pal {
  skin: string; skinS: string; skinD: string; sss: string;
  hair: string; hairS: string;
  top: string; topS: string; topD: string;
  under: string; underS: string;
  pants: string; pantsS: string;
  shoe: string; shoeS: string;
  acc: string; accS: string; acc2: string;
  glass: string;
}
export interface Design {
  id: CharId;
  S: number;
  thigh: number; shin: number; upperArm: number; foreArm: number; torso: number; neck: number;
  headR: number; hipW: number; shW: number; depth: number; belly: number;
  pal: Pal;
}

export interface HandP { x: number; y: number; open: number; point: number; ang: number; thumb: number; }
export const hand = (x: number, y: number, open = 0.45, point = 0, ang = 0, thumb = 0.5): HandP => ({ x, y, open, point, ang, thumb });

export interface Pose {
  hip: V; lean: number; curl: number; tilt: number; turn: number; view: number;
  headOff: V; footN: V; footF: V; angN: number; angF: number;
  handN: HandP; handF: HandP; shrug: number; breath: number; squash: number;
}

export function lerpHand(a: HandP, b: HandP, k: number): HandP {
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), open: lerp(a.open, b.open, k), point: lerp(a.point, b.point, k), ang: lerp(a.ang, b.ang, k), thumb: lerp(a.thumb, b.thumb, k) };
}
export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  return {
    hip: lerpV(a.hip, b.hip, k), lean: lerp(a.lean, b.lean, k), curl: lerp(a.curl, b.curl, k), tilt: lerp(a.tilt, b.tilt, k),
    turn: lerp(a.turn, b.turn, k), view: lerp(a.view, b.view, k), headOff: lerpV(a.headOff, b.headOff, k),
    footN: lerpV(a.footN, b.footN, k), footF: lerpV(a.footF, b.footF, k), angN: lerp(a.angN, b.angN, k), angF: lerp(a.angF, b.angF, k),
    handN: lerpHand(a.handN, b.handN, k), handF: lerpHand(a.handF, b.handF, k),
    shrug: lerp(a.shrug, b.shrug, k), breath: lerp(a.breath, b.breath, k), squash: lerp(a.squash, b.squash, k),
  };
}

export const legLen = (d: Design) => d.thigh + d.shin;
export const hipStand = (d: Design) => -(ANK + legLen(d) * 0.975);

/** idle standing: breathing, weight shifting, micro-sway — NEVER a statue */
export function standPose(d: Design, t: number, seed: number): Pose {
  const br = Math.sin(t * 2.1 + seed * 3);
  const sway = Math.sin(t * 0.63 + seed * 5) * 3.4;
  const sway2 = Math.sin(t * 1.3 + seed) * 0.8;
  return {
    hip: vec(3 + sway, hipStand(d) + br * 0.7 + Math.abs(sway) * -0.1),
    lean: 0.02 + br * 0.004, curl: 0.03 + sway2 * 0.01, tilt: Math.sin(t * 0.5 + seed) * 0.025, turn: 0.62, view: 0.8,
    headOff: vec(0, br * 0.5), footN: vec(14, -ANK), footF: vec(-8, -ANK), angN: 0, angF: 0,
    handN: hand(-4 + sway2, 97, 0.35, 0, 0), handF: hand(-8, 98, 0.35, 0, 0),
    shrug: 0, breath: br, squash: 1,
  };
}
export const SIT_X = -38;
export function sitPose(d: Design, t: number, seed: number): Pose {
  const br = Math.sin(t * 2.0 + seed * 3);
  return {
    hip: vec(SIT_X + Math.sin(t * 0.4 + seed) * 1.2, -(d.shin + ANK + 6) + br * 0.5),
    lean: 0.07 + br * 0.004, curl: 0.05, tilt: Math.sin(t * 0.45 + seed) * 0.02, turn: 0.62, view: 0.82,
    headOff: vec(0, br * 0.4), footN: vec(30, -ANK), footF: vec(17, -ANK), angN: 0, angF: 0,
    handN: d.id === "doctor" ? hand(74, 40, 0.3, 0, 0.2) : hand(34, 66, 0.3, 0, 0.3),
    handF: d.id === "doctor" ? hand(60, 44, 0.3, 0, 0.2) : hand(28, 70, 0.3, 0, 0.3),
    shrug: 0, breath: br, squash: 1,
  };
}

export type Gait = "walk" | "run" | "sad" | "angry" | "sneak";
interface GaitP { L: number; beta: number; lift: number; bob: number; lean: number; arm: number; hipK: number; elbowUp: number; curl: number; tilt: number; }
const GAITS: Record<Gait, GaitP> = {
  walk: { L: 88, beta: 0.62, lift: 13, bob: 2.6, lean: 0.05, arm: 0.5, hipK: 0.955, elbowUp: 0, curl: 0.03, tilt: 0.02 },
  sad: { L: 62, beta: 0.7, lift: 7, bob: 1.6, lean: 0.14, arm: 0.16, hipK: 0.95, elbowUp: 0, curl: 0.18, tilt: 0.06 },
  angry: { L: 104, beta: 0.58, lift: 16, bob: 4, lean: 0.1, arm: 0.75, hipK: 0.94, elbowUp: 8, curl: 0.0, tilt: -0.02 },
  sneak: { L: 54, beta: 0.7, lift: 12, bob: 1.2, lean: 0.12, arm: 0.2, hipK: 0.86, elbowUp: 0, curl: 0.1, tilt: 0 },
  run: { L: 205, beta: 0.34, lift: 38, bob: 8, lean: 0.3, arm: 0.95, hipK: 0.88, elbowUp: 40, curl: 0.05, tilt: 0.05 },
};
export const gaitStride = (g: Gait) => GAITS[g].L;

function foot(ph: number, g: GaitP): { p: V; ang: number } {
  ph = fract(ph);
  const half = (g.beta * g.L) / 2;
  if (ph < g.beta) {
    const k = ph / g.beta;
    // heel strike -> flat -> toe off (foot roll)
    const ang = k < 0.2 ? -0.3 * (1 - k / 0.2) : k > 0.8 ? 0.55 * ((k - 0.8) / 0.2) : 0;
    return { p: vec(lerp(half, -half, k), -ANK), ang };
  }
  const k = (ph - g.beta) / (1 - g.beta);
  return { p: vec(lerp(-half, half, sstep(k) * 0.9 + 0.1 * k), -ANK - g.lift * Math.sin(Math.PI * k)), ang: -0.35 * Math.sin(Math.PI * k) + 0.4 * (1 - sstep(k * 2)) };
}
/** phase = distance travelled / stride -> foot positions derived from phase => zero foot sliding */
export function locoPose(d: Design, gait: Gait, phase: number, t: number, seed: number): Pose {
  const g = GAITS[gait];
  const base = standPose(d, t, seed);
  const fN = foot(phase, g);
  const fF = foot(phase + 0.5, g);
  const peak = gait === "run" ? 0.42 : 0.3;
  const hipY = -(ANK + legLen(d) * g.hipK) - g.bob * Math.cos(4 * Math.PI * (phase - peak)) * (gait === "run" ? 1 : 0.8);
  const aN = -g.arm * Math.cos(2 * Math.PI * phase);
  const aF = -aN;
  const reach = gait === "run" ? 0.64 : 0.95;
  const armLen = (d.upperArm + d.foreArm) * reach;
  const mk = (a: number, o = 0) => hand(Math.sin(a) * armLen * (gait === "run" ? 1.1 : 1) + (gait === "run" ? 14 : 0) * (a > 0 ? 0.2 : 0), Math.cos(a) * armLen - g.elbowUp - o + Math.max(0, Math.sin(a)) * (gait === "run" ? -18 : 0), gait === "run" ? 0.05 : 0.35, 0, 0);
  return {
    ...base,
    hip: vec(2 + Math.sin(phase * Math.PI * 2) * 1.5, hipY),
    lean: g.lean + Math.sin(4 * Math.PI * phase) * 0.01,
    curl: g.curl, tilt: g.tilt + Math.sin(2 * Math.PI * phase) * 0.015,
    footN: fN.p, footF: fF.p, angN: fN.ang, angF: fF.ang,
    handN: mk(aN), handF: mk(aF),
    shrug: gait === "angry" ? 0.5 : 0,
  };
}
/** the foot plants (heel strike) when phase crosses these values */
export const footfallsPerCycle = [0, 0.5];

/** Stand <-> sit transition with torso lean (weight shifts forward before the hips drop). */
export function sitTransition(d: Design, t: number, seed: number, k: number, down: boolean): Pose {
  const st = standPose(d, t, seed);
  const si = sitPose(d, t, seed);
  const kk = down ? k : 1 - k;
  const e = sstep(kk);
  const p = lerpPose(st, si, e);
  const hipK = sstep((kk - 0.12) / 0.88);
  p.hip = lerpV(st.hip, si.hip, hipK);
  p.hip.y += Math.sin(Math.PI * hipK) * (down ? 5 : -2); // settle dip / push-up
  p.lean = lerp(st.lean, si.lean, e) + Math.sin(Math.PI * clamp(kk * 1.15, 0, 1)) * 0.26;
  const fk = sstep(kk / 0.35);
  p.footN = lerpV(st.footN, si.footN, fk);
  p.footF = lerpV(st.footF, si.footF, fk);
  p.footN.y -= Math.sin(Math.PI * fk) * 7;
  p.footF.y -= Math.sin(Math.PI * clamp(fk * 1.1, 0, 1)) * 5;
  return p;
}
