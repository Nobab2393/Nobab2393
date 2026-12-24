// Small math + keyframe helpers shared by the whole animation engine.

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const frac = (v: number) => v - Math.floor(v);
export const smooth = (k: number) => {
  const c = clamp(k);
  return c * c * (3 - 2 * c);
};
export const easeOut = (k: number) => 1 - Math.pow(1 - clamp(k), 3);
export const easeIn = (k: number) => Math.pow(clamp(k), 3);
export const easeInOut = (k: number) => smooth(k);
export const easeOutBack = (k: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(k);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Keyframes: [time, value]. Smooth (ease in/out) interpolation between keys, held outside. */
export type Keys = ReadonlyArray<readonly [number, number]>;
export function kf(keys: Keys, t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) return lerp(v0, v1, smooth((t - t0) / (t1 - t0 || 1)));
  }
  return last[1];
}

/** Linear keyframes (constant speed) – used for walking paths. */
export function kfLinear(keys: Keys, t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) return lerp(v0, v1, (t - t0) / (t1 - t0 || 1));
  }
  return last[1];
}

/** Step keyframes: returns the value of the latest key whose time <= t. */
export function kfStep<T>(keys: ReadonlyArray<readonly [number, T]>, t: number): T {
  let out = keys[0][1];
  for (const [kt, v] of keys) {
    if (t >= kt) out = v;
    else break;
  }
  return out;
}

/** Deterministic pseudo random 0..1 */
export function rand(seed: number) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** A bump that rises quickly at t0 and falls by t1 (0..1..0) */
export function pulse(t: number, t0: number, t1: number) {
  if (t < t0 || t > t1) return 0;
  const k = (t - t0) / (t1 - t0);
  return Math.sin(k * Math.PI);
}
