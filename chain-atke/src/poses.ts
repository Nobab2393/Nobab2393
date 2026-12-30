import { Pose, mkPose } from "./character";
import { TAU, lerp, sstep } from "./util";

export interface Base { x: number; y?: number; s?: number; facing?: 1 | -1; yaw?: number }
const B = (b: Base): Partial<Pose> => ({ x: b.x, y: b.y ?? 1300, s: b.s ?? 1.2, facing: b.facing ?? 1, yaw: b.yaw ?? 0.35 });

/** weight-shifting, breathing idle: never a statue */
export function idlePose(t: number, b: Base, seed = 0, energy = 1): Pose {
  const sh = Math.sin(t * 0.8 + seed);
  return mkPose({
    ...B(b),
    hipX: sh * 6 * energy, hipY: (Math.sin(t * 1.6 + seed) * 2 + 4) * energy,
    breath: Math.sin(t * 2.5 + seed) * 0.012 * energy,
    headTilt: Math.sin(t * 0.55 + seed) * 0.035 * energy, headNod: Math.sin(t * 1.3 + seed) * 1.5,
    footL: { x: -34, y: 0 }, footR: { x: 36, y: 0 },
    handL: { x: -6 + Math.sin(t * 1.3 + seed) * 3, y: 160 }, handR: { x: 8 + Math.sin(t * 1.1 + seed) * 3, y: 160 },
    lean: 0.01 + Math.sin(t * 0.8 + seed) * 0.01,
  });
}

/* ───────── gait ───────── */
export interface Gait {
  freq: number; duty: number; span: number; lift: number; hipY: number; lean: number;
  arm: number; armY: number; bob: number; bobSign: number; armBend: number;
}
export const WALK: Gait = { freq: 1.0, duty: 0.62, span: 150, lift: 42, hipY: 22, lean: 0.05, arm: 48, armY: 156, bob: 7, bobSign: 1, armBend: 0 };
export const SLOWMO: Gait = { freq: 0.62, duty: 0.64, span: 150, lift: 46, hipY: 20, lean: -0.03, arm: 52, armY: 154, bob: 7, bobSign: 1, armBend: 0 };
export const RUN: Gait = { freq: 2.3, duty: 0.4, span: 150, lift: 92, hipY: 52, lean: 0.3, arm: 62, armY: 84, bob: 16, bobSign: -1, armBend: 1 };
export const SNEAK: Gait = { freq: 0.9, duty: 0.7, span: 100, lift: 30, hipY: 46, lean: 0.1, arm: 20, armY: 130, bob: 3, bobSign: 1, armBend: 0 };

export const gaitSpeed = (g: Gait, s: number) => ((g.span * g.freq) / g.duty) * s;

function footAt(g: Gait, p: number) {
  p = ((p % 1) + 1) % 1;
  if (p < g.duty) {
    const u = p / g.duty;
    const toe = u < 0.5 ? lerp(0.32, 0, u * 2) : lerp(0, -0.5, (u - 0.5) * 2);
    return { x: g.span / 2 - g.span * u, y: 0, toe };
  }
  const u = (p - g.duty) / (1 - g.duty);
  const e = u * u * (3 - 2 * u);
  return { x: -g.span / 2 + g.span * e, y: -g.lift * Math.sin(Math.PI * u), toe: lerp(-0.5, 0.32, u) };
}

export function gaitPose(g: Gait, p: number, b: Base, t: number, extra: Partial<Pose> = {}): Pose {
  const R = footAt(g, p);
  const L = footAt(g, p + 0.5);
  const c = Math.cos(TAU * p);
  const hipY = g.hipY + g.bobSign * g.bob * Math.cos(2 * TAU * p);
  const run = g.armBend === 1;
  const lx = g.arm * c;
  return mkPose({
    ...B(b),
    hipY, hipX: run ? 8 : 0, lean: g.lean + 0.015 * Math.sin(2 * TAU * p),
    footR: { x: R.x, y: R.y }, footL: { x: L.x, y: L.y }, toeR: R.toe, toeL: L.toe,
    handL: { x: lx + (run ? 14 : 0), y: g.armY - (run ? 18 * Math.sin(TAU * p + 1) : Math.abs(lx) * 0.12) },
    handR: { x: -lx + (run ? 14 : 0), y: g.armY + (run ? 18 * Math.sin(TAU * p + 1) : -Math.abs(lx) * 0.12) },
    headNod: -g.bobSign * g.bob * 0.4 * Math.cos(2 * TAU * p), headTilt: 0.02 * Math.sin(TAU * p),
    breath: Math.sin(t * 5) * 0.01, ...extra,
  });
}

/** fly (zipper) target in local ground coords */
export function flyTarget(hipX: number, hipY: number, yaw: number) {
  return { x: hipX + 8 + yaw * 6, y: -226 + hipY + 26, abs: true };
}

/** stand → crouch → air → land. u 0..1. height H px */
export function jumpPose(u: number, b: Base, H: number, extra: Partial<Pose> = {}): Pose {
  const base = mkPose({ ...B(b) });
  if (u < 0.2) { // anticipation
    const k = sstep(0, 0.2, u);
    return mkPose({ ...base, hipY: 12 + k * 70, lean: 0.1 + k * 0.28, squash: 1 - k * 0.07, footL: { x: -44, y: 0 }, footR: { x: 44, y: 0 }, handL: { x: -40 * k - 4, y: 130 }, handR: { x: -30 * k + 8, y: 130 }, headNod: k * 8, ...extra });
  }
  if (u < 0.82) {
    const q = (u - 0.2) / 0.62;
    const h = H * Math.sin(Math.PI * q);
    const tuck = Math.sin(Math.PI * q);
    return mkPose({
      ...base, hipY: -h * 0.9 + 10, lean: 0.25 - q * 0.2, squash: 1.05,
      footL: { x: -10 + 20 * q, y: -h - 26 * tuck }, footR: { x: 34 - 10 * q, y: -h - 34 * tuck },
      toeL: -0.5, toeR: -0.4,
      handL: { x: 70, y: -10 + 40 * q }, handR: { x: 90, y: 10 + 30 * q }, headNod: -6, ...extra,
    });
  }
  const k = sstep(0.82, 1, u);
  const land = Math.sin(Math.PI * Math.min(1, k * 1.3));
  return mkPose({ ...base, hipY: 12 + land * 60, lean: 0.2 + land * 0.1, squash: 1 - land * 0.1, footL: { x: -20, y: 0 }, footR: { x: 40, y: 0 }, handL: { x: 20, y: 120 }, handR: { x: 40, y: 100 }, ...extra });
}

/** seated, facing right (side-on) */
export function sitPose(t: number, b: Base, seed = 0, extra: Partial<Pose> = {}): Pose {
  return mkPose({
    ...B(b),
    hipY: 131, hipX: Math.sin(t * 0.6 + seed) * 3, lean: 0.04 + Math.sin(t * 0.9 + seed) * 0.012,
    footL: { x: 100, y: 0 }, footR: { x: 132, y: 0 },
    handL: { x: 70, y: 110 }, handR: { x: 84, y: 120 },
    breath: Math.sin(t * 2.4 + seed) * 0.013,
    headTilt: Math.sin(t * 0.5 + seed) * 0.03, ...extra,
  });
}

/** smooth blend between two poses (used for transitions: run→jump→run etc.) */
export function blendPose(a: Pose, b: Pose, k: number): Pose {
  const out: Record<string, unknown> = {};
  const A = a as unknown as Record<string, unknown>;
  const Bp = b as unknown as Record<string, unknown>;
  for (const key of Object.keys(Bp)) {
    const va = A[key], vb = Bp[key];
    if (typeof vb === "number" && typeof va === "number") out[key] = lerp(va, vb, k);
    else if (vb && typeof vb === "object" && va && typeof va === "object") {
      const o: Record<string, unknown> = {};
      const oa = va as Record<string, unknown>, ob = vb as Record<string, unknown>;
      const absB = ob.abs === true, absA = oa.abs === true;
      if (absA !== absB && "abs" in ob) { Object.assign(o, ob); }
      else for (const kk of Object.keys(ob)) o[kk] = typeof ob[kk] === "number" && typeof oa[kk] === "number" ? lerp(oa[kk] as number, ob[kk] as number, k) : ob[kk];
      out[key] = o;
    } else out[key] = vb;
  }
  return out as unknown as Pose;
}

export function mkPoseFrom(b: Base, o: Partial<Pose> = {}): Pose {
  return mkPose({ ...B(b), ...o });
}
