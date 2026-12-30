import { B, type Body } from '../components/Character';
import { clamp, lerp, noise } from './anim';

/** Idle — never a statue: breathing (in Character), weight shifts foot to foot, tiny head drift. */
export function idlePose(t: number, seed = 0): Partial<Body> {
  const w = Math.sin(t * 0.8 + seed);
  return {
    hipL: -4 + w * 1.5, hipR: 4 + w * 1.5,
    kneeL: 3 + Math.max(0, w) * 5, kneeR: 3 + Math.max(0, -w) * 5,
    sway: w * 3, tilt: noise(t, seed) * 1.6, turn: 0,
    shL: 3 + Math.sin(t * 1.1 + seed) * 1.5, elL: 12, shR: -3 + Math.sin(t * 1.1 + seed + 1) * 1.5, elR: 14,
    headDy: Math.sin(t * 0.9) * 0.8,
  };
}

export interface WalkOpts { A?: number; K?: number; S?: number; armA?: number; knee0?: number; lean?: number; thresh?: number; bob?: number; armEl?: number }

/**
 * Walk/run cycle whose phase is tied to DISTANCE travelled (xf = forward distance) so feet plant and never skate.
 * Alternating legs, opposite arm swing, knee flex on swing, toe-off, hip sway & lean. Blended with idle by speed.
 */
export function locomotion(t: number, xf: number, vf: number, o: WalkOpts = {}): { pose: Partial<Body>; amt: number; phase: number } {
  const A = o.A ?? 24, K = o.K ?? 46, S = o.S ?? 4 * 150 * Math.sin((A * Math.PI) / 180);
  const amt = clamp(Math.abs(vf) / (o.thresh ?? 60));
  const phase = (2 * Math.PI * xf) / S;
  const s = Math.sin(phase), c = Math.cos(phase);
  const idle = idlePose(t);
  const a = A * amt;
  const k0 = o.knee0 ?? 4;
  const armA = (o.armA ?? 26) * amt;
  const armEl = o.armEl ?? 14;
  const walk: Partial<Body> = {
    hipR: a * s, hipL: -a * s,
    kneeR: k0 + K * amt * Math.max(0, c), kneeL: k0 + K * amt * Math.max(0, -c),
    toeR: 16 * amt * Math.max(0, -Math.sin(phase + 0.35)), toeL: 16 * amt * Math.max(0, Math.sin(phase + 0.35)),
    shR: -armA * s, shL: armA * s,
    elR: armEl + armA * 0.5 + 10 * Math.max(0, -s) * amt, elL: armEl + armA * 0.5 + 10 * Math.max(0, s) * amt,
    lean: (o.lean ?? 3) * amt,
    sway: Math.sin(phase) * 3 * amt,
    tilt: Math.sin(phase * 2) * 1.2 * amt,
    bob: (o.bob ?? 0) * amt,
  };
  const pose: Partial<Body> = {};
  (Object.keys(walk) as (keyof Body)[]).forEach((k) => {
    const wv = walk[k] as number;
    const iv = (idle[k] as number | undefined) ?? 0;
    (pose as Record<string, number>)[k] = lerp(iv, wv, amt);
  });
  // legs follow the walk exactly; arms/lean follow blend
  return { pose, amt, phase };
}

/** Run: both feet leave the ground between strides, forward lean, arms pump. */
export function runPose(phase: number, amt = 1): Partial<Body> {
  const s = Math.sin(phase), c = Math.cos(phase);
  const A = 50 * amt;
  return {
    hipR: A * s, hipL: -A * s,
    kneeR: 8 + 100 * amt * Math.max(0, c), kneeL: 8 + 100 * amt * Math.max(0, -c),
    toeR: 20 * Math.max(0, -s), toeL: 20 * Math.max(0, s),
    shR: -62 * s * amt, shL: 62 * s * amt, elR: 80 + 20 * s, elL: 80 - 20 * s,
    lean: 14 * amt, lift: 14 * amt * s * s, tilt: -4, hair: -20, cloth: 18,
  };
}

/** Hair/clothes lag behind motion (secondary motion). */
export function secondary(b: Body, vx: number, t: number, kick = 0): Body {
  b.hair = clamp(-vx * 0.06 * b.flip, -24, 24) + noise(t * 1.5, 1) * 2 + kick;
  b.cloth = clamp(-vx * 0.05 * b.flip, -16, 16) + noise(t, 3) * 2;
  return b;
}

export { B };
