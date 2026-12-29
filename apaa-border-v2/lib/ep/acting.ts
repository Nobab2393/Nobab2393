import { FaceState, emotion, lerpFace, NEUTRAL } from "./face";
import { clamp, hash, lerp, smooth, wob } from "./math";
import type { Viseme } from "./lipsync";

export interface ExprKey {
  t: number;
  emo: string;
  k?: number; // intensity 1..10
  tr?: number; // transition seconds
  look?: [number, number];
  extra?: Partial<FaceState>;
  _s?: FaceState;
}

function stateOf(k: ExprKey): FaceState {
  if (k._s) return k._s;
  const s = emotion(k.emo, k.k ?? 6);
  if (k.look) {
    s.lx = k.look[0];
    s.ly = k.look[1];
  }
  if (k.extra) Object.assign(s, k.extra);
  k._s = s;
  return s;
}

/** expressions morph (never swap): eased in-betweens between keys */
export function faceFromKeys(keys: ExprKey[], t: number): FaceState {
  if (!keys.length) return { ...NEUTRAL };
  let idx = -1;
  for (let i = 0; i < keys.length; i++) if (keys[i].t <= t) idx = i;
  if (idx < 0) return stateOf(keys[0]);
  const cur = keys[idx];
  const prev = idx > 0 ? keys[idx - 1] : cur;
  const u = smooth((t - cur.t) / (cur.tr ?? 0.28));
  return u >= 1 ? stateOf(cur) : lerpFace(stateOf(prev), stateOf(cur), u);
}

const blinkCache = new Map<number, number[]>();
function blinkTimes(seed: number) {
  let a = blinkCache.get(seed);
  if (!a) {
    a = [];
    let t = 0.4 + hash(seed) * 1.6;
    let k = 0;
    while (t < 240) {
      a.push(t);
      t += 2 + 2 * hash(k++ * 3.7 + seed * 11.3); // every 2–4 s
      if (hash(k * 9.1 + seed) > 0.8) a.push(t - 0.9); // occasional double blink
    }
    a.sort((x, y) => x - y);
    blinkCache.set(seed, a);
  }
  return a;
}
const BLINK = 0.18;
function blinkShape(tau: number) {
  if (tau < 0 || tau > BLINK) return 0;
  if (tau < 0.055) return tau / 0.055;
  if (tau < 0.1) return 1;
  return 1 - (tau - 0.1) / (BLINK - 0.1);
}
export function blinkAt(t: number, seed: number, extra: number[] = []) {
  const times = blinkTimes(seed);
  let lo = 0;
  let hi = times.length - 1;
  let best = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (times[m] <= t) {
      best = m;
      lo = m + 1;
    } else hi = m - 1;
  }
  let b = best >= 0 ? blinkShape(t - times[best]) : 0;
  for (const e of extra) b = Math.max(b, blinkShape(t - e));
  return b;
}

export interface LifeOpts {
  blinkExtra?: number[];
  viseme?: Viseme | null;
  speak?: number; // 0..1 weight
  amp?: number;
  noBlink?: boolean;
  look?: [number, number] | null;
  asym?: number; // character habit: one brow higher
}

export function faceLife(f0: FaceState, t: number, seed: number, o: LifeOpts = {}): FaceState {
  const f = { ...f0 };
  const b = o.noBlink ? 0 : blinkAt(t, seed, o.blinkExtra);
  f.eyeL = f.eyeL * (1 - b);
  f.eyeR = f.eyeR * (1 - b);
  // micro movement: face is never parked
  f.brHL += 0.06 * wob(t * 1.3, seed) + (o.asym ?? 0.12);
  f.brHR += 0.06 * wob(t * 1.1, seed + 3) - (o.asym ?? 0.12) * 0.5;
  f.lx += 0.06 * wob(t * 0.9, seed + 1);
  f.ly += 0.05 * wob(t * 0.8, seed + 2);
  const sac = Math.floor(t * 0.6 + hash(seed) * 5);
  f.lx += (hash(sac * 1.7 + seed) - 0.5) * 0.18;
  f.ly += (hash(sac * 2.9 + seed) - 0.5) * 0.1;
  if (o.look) {
    f.lx = o.look[0];
    f.ly = o.look[1];
  }
  const sp = clamp(o.speak ?? 0);
  if (o.viseme && sp > 0.01) {
    const amp = o.amp ?? 1;
    const v = o.viseme;
    const open = v.closed ? 0 : v.open * amp;
    f.mOpen = lerp(f.mOpen, Math.max(open, f.mOpen * 0.25), sp);
    const wide = lerp(v.wide, 1, Math.max(0, f.mSmile) * 0.35);
    f.mWide = lerp(f.mWide, wide, sp * 0.9);
    if (v.closed) f.mPress = Math.max(f.mPress, 0.55 * sp);
    if (open > 0.5) f.mTeeth = Math.max(f.mTeeth, 0.3 * sp);
    f.nod += 0.05 * open * sp;
  }
  return f;
}

export function speakWeight(t: number, a: number, b: number) {
  return smooth((t - a) / 0.07) * (1 - smooth((t - (b - 0.1)) / 0.12));
}
