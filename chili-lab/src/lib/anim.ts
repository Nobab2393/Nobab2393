// Core animation helpers: easing, tracks, deterministic noise, blinking.
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (k: number) => k * k * (3 - 2 * k);
export const easeOut = (k: number) => 1 - (1 - k) * (1 - k);
export const easeIn = (k: number) => k * k;
export const easeBack = (k: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};
/** progress 0..1 of t between a and b */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const rad = (d: number) => (d * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
export const fract = (v: number) => v - Math.floor(v);
export const noise = (t: number, seed = 0) =>
  Math.sin(t * 1.7 + seed) * 0.5 + Math.sin(t * 2.9 + seed * 1.3) * 0.3 + Math.sin(t * 4.3 + seed * 2.1) * 0.2;
export const hash = (n: number) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);

/** Interpolate a numeric keyframe track [[t,v],...] */
export function track(t: number, keys: [number, number][], fn: (k: number) => number = ease): number {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      if (t1 === t0) return v1;
      return lerp(v0, v1, fn((t - t0) / (t1 - t0)));
    }
  }
  return keys[keys.length - 1][1];
}

/** Natural blink: returns 0 (open) .. 1 (fully closed). Blinks every 2-4 s + extra beat-blinks. */
export function blinkAt(t: number, seed = 1, extra: number[] = []): number {
  const dur = 0.17; // ~4 frames at 24fps
  const shape = (u: number) => (u < 0 || u > dur ? 0 : u < 0.06 ? u / 0.06 : u < 0.1 ? 1 : 1 - (u - 0.1) / 0.07);
  let best = 0;
  let c = 0.6 + hash(seed) * 1.5;
  let i = 0;
  while (c < t + 1 && i < 60) {
    best = Math.max(best, shape(t - c));
    c += 2 + hash(seed + i * 7.3 + 1) * 2;
    i++;
  }
  for (const e of extra) best = Math.max(best, shape(t - e));
  return best;
}
