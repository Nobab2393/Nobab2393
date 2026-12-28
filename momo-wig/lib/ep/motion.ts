import { basePose, Pose, POSE_KEYS } from "./rig";
import { clamp, frac, lerp, sstep } from "./math";

export type PosePatch = Partial<Pose>;

export function mixPose(base: Pose, patch: PosePatch, w: number): Pose {
  if (w <= 0) return base;
  const out = { ...base };
  for (const k of POSE_KEYS) {
    const v = patch[k];
    if (v !== undefined) out[k] = lerp(base[k], v, w);
  }
  return out;
}

export interface Gait {
  stride: number; // distance travelled per full cycle (local units)
  duty: number; // fraction of cycle foot is planted
  lift: number;
  bob: number;
  arm: number;
  elbow: number;
  lean: number;
  hy: number;
  run: boolean;
  fist?: number;
  head?: number;
}
export const GAITS: Record<string, Gait> = {
  walk: { stride: 170, duty: 0.62, lift: 22, bob: 5, arm: 0.5, elbow: 0.3, lean: 0.05, hy: -132, run: false },
  stomp: { stride: 150, duty: 0.66, lift: 30, bob: 9, arm: 0.45, elbow: 0.9, lean: 0.18, hy: -128, run: false, fist: 1 },
  sneak: { stride: 120, duty: 0.7, lift: 26, bob: 4, arm: 0.25, elbow: 0.8, lean: 0.22, hy: -112, run: false, head: 0.1 },
  sad: { stride: 130, duty: 0.7, lift: 12, bob: 3, arm: 0.2, elbow: 0.1, lean: 0.14, hy: -128, run: false, head: 0.25 },
  run: { stride: 300, duty: 0.36, lift: 56, bob: 15, arm: 1.0, elbow: 1.45, lean: 0.36, hy: -118, run: true },
  panic: { stride: 280, duty: 0.34, lift: 60, bob: 17, arm: 1.3, elbow: 0.9, lean: 0.3, hy: -118, run: true },
};

function footTraj(q: number, g: Gait) {
  q = frac(q);
  const d = g.duty;
  if (q < d) {
    const u = q / d;
    const x = ((g.stride * d) / 2) * (1 - 2 * u);
    const ang = lerp(-0.28, 0, sstep(0, 0.3, u)) + sstep(0.72, 1, u) * 0.75;
    return { x, y: g.run ? -sstep(0.82, 1, u) * 8 : -sstep(0.8, 1, u) * 5, a: ang };
  }
  const u = (q - d) / (1 - d);
  const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
  const x = -((g.stride * d) / 2) + g.stride * d * e;
  const y = -g.lift * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.04)), 0.8) - (g.run ? 6 : 2);
  return { x, y, a: lerp(0.8, -0.28, sstep(0, 1, u)) };
}

export function locomotion(p: number, g: Gait, speed: number): Pose {
  const pose = basePose();
  const fn = footTraj(p, g);
  const ff = footTraj(p + 0.5, g);
  pose.fnx = fn.x + 4;
  pose.fny = fn.y;
  pose.fna = fn.a;
  pose.ffx = ff.x - 4;
  pose.ffy = ff.y;
  pose.ffa = ff.a;
  const bobPhase = g.run ? 4 * Math.PI * (frac(p) - g.duty / 2) : 4 * Math.PI * frac(p);
  pose.hy = g.hy + g.bob * Math.cos(bobPhase) - (g.run ? g.bob * 0.4 : 0);
  pose.hx = Math.sin(2 * Math.PI * p) * (g.run ? 2 : 4);
  pose.lean = g.lean + clamp(speed / 900, 0, 0.2) * (g.run ? 1 : 0);
  const a = Math.cos(2 * Math.PI * p);
  pose.anS = -g.arm * a;
  pose.afS = g.arm * a;
  pose.anE = g.elbow + Math.max(0, pose.anS) * (g.run ? 0.4 : 0.9);
  pose.afE = g.elbow + Math.max(0, pose.afS) * (g.run ? 0.4 : 0.9);
  pose.fistN = pose.fistF = g.fist ?? (g.run ? 1 : 0);
  pose.headTilt = Math.sin(2 * Math.PI * p) * 0.02 - (g.run ? 0.06 : 0);
  pose.headDy = (g.head ?? 0) * 18 + Math.cos(bobPhase) * 1.5;
  pose.lift = g.run ? Math.max(0, -Math.cos(bobPhase) * g.bob * 1.5) : 0;
  return pose;
}

export function idlePose(t: number, seed: number): Pose {
  const pose = basePose();
  const shift = Math.sin(t * 0.55 + seed * 3) * 5;
  pose.hx = shift * 0.5 + Math.sin(t * 0.9 + seed) * 1.5;
  pose.fnx = 16 + shift * 0.4;
  pose.ffx = -14 + shift * 0.4;
  pose.fny = Math.max(0, Math.sin(t * 0.55 + seed * 3)) * -0.0;
  pose.hy = -132 + Math.abs(Math.sin(t * 0.55 + seed * 3)) * 1.2;
  pose.lean = Math.sin(t * 0.8 + seed) * 0.012;
  pose.headTilt = Math.sin(t * 0.7 + seed * 2) * 0.03;
  pose.anS = 0.1 + Math.sin(t * 1.3 + seed) * 0.03;
  pose.afS = -0.06 + Math.sin(t * 1.1 + seed) * 0.03;
  pose.anE = 0.22;
  pose.afE = 0.18;
  return pose;
}

// ---------- action library (partial poses, u = 0..1 unless noted) ----------
export const A = {
  sit(): PosePatch {
    return { hx: -6, hy: -66, lean: 0.05, fnx: 62, ffx: 80, fny: 0, ffy: 0, fna: 0, ffa: 0, anS: 0.55, anE: 1.0, afS: 0.4, afE: 1.2 };
  },
  /** sit/stand transition shape 0..1 (1 = seated) with anticipation lean */
  sitDownLean(u: number): PosePatch {
    return { lean: 0.05 + Math.sin(u * Math.PI) * 0.28 };
  },
  crouch(k = 1): PosePatch {
    return { hy: -132 + 42 * k, lean: 0.28 * k, fnx: 22, ffx: -10, anS: -0.6 * k, afS: -0.5 * k, anE: 0.7, afE: 0.7, squash: 1 - 0.04 * k };
  },
  punch(u: number): PosePatch {
    // anticipation (0-.32) -> strike (.32-.46) -> recover (.46-1)
    const wind = sstep(0, 0.32, u) * (1 - sstep(0.32, 0.38, u));
    const hit = sstep(0.3, 0.42, u) * (1 - sstep(0.5, 0.95, u));
    const lean = -0.3 * wind + 0.5 * hit;
    return {
      lean: lean + 0.1,
      hy: -132 + 8 * wind + 6 * hit,
      anS: lerp(0.1, -1.0, wind) * (1 - hit) + 1.55 * hit,
      anE: lerp(0.2, 1.3, wind) * (1 - hit) + 0.05 * hit,
      fistN: 1,
      fistF: 1,
      afS: -0.4 * hit + 0.5 * wind,
      afE: 1.4,
      fnx: 14 + 26 * hit,
      ffx: -14 - 14 * hit - 10 * wind,
      headTilt: 0.06 * hit,
      ikN: 0,
    };
  },
  point(k = 1, ang = 1.5): PosePatch {
    return { anS: ang * k + 0.1 * (1 - k), anE: 0.05, fistN: 0, lean: 0.08 * k };
  },
  handsHips(k = 1): PosePatch {
    return { ikN: k, ikNx: 30, ikNy: 98, ikF: k, ikFx: -22, ikFy: 98, fistN: 0, fistF: 0 };
  },
  handToMouth(k = 1): PosePatch {
    return { ikN: k, ikNx: 34, ikNy: -34, fistN: 0 };
  },
  handOverMouth(k = 1): PosePatch {
    return { ikN: k, ikNx: 38, ikNy: -38, ikF: 0, fistN: 0 };
  },
  handOnHead(k = 1): PosePatch {
    return { ikN: k, ikNx: 8, ikNy: -118, fistN: 0 };
  },
  facepalm(k = 1): PosePatch {
    return { ikN: k, ikNx: 30, ikNy: -92, fistN: 0, headDy: 6 * k, headTilt: 0.12 * k };
  },
  scratchHead(t: number, k = 1): PosePatch {
    return { ikN: k, ikNx: 6 + Math.sin(t * 14) * 8, ikNy: -122 + Math.cos(t * 14) * 3, fistN: 0 };
  },
  hold(k = 1): PosePatch {
    return { anS: 0.7 * k, anE: 1.2 * k };
  },
  handsUp(k = 1, t = 0): PosePatch {
    return { anS: 2.5 * k + Math.sin(t * 13) * 0.05, anE: 0.5 * k, afS: 2.4 * k + Math.sin(t * 12 + 1) * 0.05, afE: 0.6 * k, fistN: 0, fistF: 0, headDy: 4 * k };
  },
  shock(k = 1): PosePatch {
    return { lean: -0.16 * k, headDx: -8 * k, headDy: 5 * k, anS: 0.9 * k, anE: 0.8 * k, afS: 0.8 * k, afE: 0.9 * k, fnx: 14 - 10 * k, ffx: -14 - 18 * k, hy: -132 + 6 * k };
  },
  shake(t: number, a = 1): PosePatch {
    return { hx: Math.sin(t * 38) * 4 * a, headTilt: Math.sin(t * 31) * 0.05 * a, lean: Math.sin(t * 24) * 0.03 * a };
  },
  laugh(t: number, k = 1): PosePatch {
    const b = Math.sin(t * 22);
    return { lean: -0.12 * k + b * 0.035 * k, headTilt: -0.14 * k, headDy: b * 3 * k, hy: -132 + b * 4 * k, breath: b * 2 * k };
  },
  crawl(k = 1, t = 0): PosePatch {
    return {
      lean: 1.3 * k, hy: -132 + 52 * k, anS: 0.08, anE: 0.0, afS: 0.12, afE: 0, ikN: 0, headTilt: -0.4 * k + Math.sin(t * 3) * 0.04, headDy: 4,
      fnx: lerp(14, -46, k), ffx: lerp(-14, -64, k), fistN: 0, fistF: 0, breath: Math.sin(t * 5) * 2,
    };
  },
  dazed(t: number): PosePatch {
    return { hx: Math.sin(t * 2.2) * 10, lean: Math.sin(t * 2.2 + 1) * 0.1, headTilt: Math.sin(t * 2.2) * 0.14, anS: 0.2, afS: 0.1, anE: 0.4, afE: 0.4 };
  },
  jump(u: number): { p: PosePatch; h: number } {
    // crouch .0-.22, launch .22-.3, air .3-.72, land .72-.8, recover
    let hy = -132;
    let h = 0;
    let lean = 0;
    let sq = 1;
    let arms = 0;
    let tuck = 0;
    if (u < 0.22) {
      const k = sstep(0, 0.22, u);
      hy += 46 * k;
      lean = 0.3 * k;
      arms = -0.7 * k;
      sq = 1 - 0.06 * k;
    } else if (u < 0.3) {
      const k = sstep(0.22, 0.3, u);
      hy += 46 * (1 - k);
      lean = 0.3 * (1 - k);
      arms = lerp(-0.7, 2.6, k);
      sq = 1 + 0.07 * k;
    } else if (u < 0.72) {
      const k = (u - 0.3) / 0.42;
      h = 120 * 4 * k * (1 - k);
      tuck = Math.sin(Math.PI * k);
      arms = 2.6 - 1.2 * k;
      sq = 1.02;
    } else {
      const k = sstep(0.72, 0.8, u) * (1 - sstep(0.8, 1, u));
      hy += 40 * k;
      lean = 0.2 * k;
      arms = 0.4;
      sq = 1 - 0.1 * k;
    }
    return {
      h,
      p: {
        hy: hy - h, lean, anS: arms, afS: arms * 0.9, anE: 0.4 + tuck * 0.6, afE: 0.5 + tuck * 0.6,
        fny: -h * 0 - tuck * 54, ffy: -tuck * 62, fnx: 20 + tuck * 14, ffx: -8 + tuck * 14, squash: sq, lift: h, fistN: 0,
      },
    };
  },
  dance(t: number, beat: number): PosePatch {
    const b = t * beat * Math.PI * 2;
    const s = Math.sin(b);
    const c = Math.cos(b);
    return {
      hx: s * 12, hy: -132 + Math.abs(c) * 12, lean: s * 0.08, headTilt: s * 0.12,
      anS: 2.1 + c * 0.6, afS: 2.1 - c * 0.6, anE: 0.4, afE: 0.4,
      fnx: 24 + s * 10, ffx: -24 + s * 10, fny: -Math.max(0, c) * 22, ffy: -Math.max(0, -c) * 22,
    };
  },
};

/** 0..1 easing helper for timed segments */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
