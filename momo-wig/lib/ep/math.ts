export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const frac = (x: number) => x - Math.floor(x);
export function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
export const easeIn = (t: number) => t * t;

/** Key = [time, value, mode?]  mode describes the segment that STARTS at this key: l linear, s smooth(default), o ease-out, i ease-in */
export type Key = [number, number, ("l" | "s" | "o" | "i")?];
export function keyed(keys: Key[], t: number): number {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a[0] && t < b[0]) {
      let u = (t - a[0]) / (b[0] - a[0]);
      const m = a[2] ?? "s";
      if (m === "s") u = u * u * (3 - 2 * u);
      else if (m === "o") u = easeOut(u);
      else if (m === "i") u = easeIn(u);
      return a[1] + (b[1] - a[1]) * u;
    }
  }
  return last[1];
}

/** decaying pulse used for impacts / recoil */
export function pulse(t: number, t0: number, rise = 0.05, fall = 0.35) {
  if (t < t0) return 0;
  const d = t - t0;
  if (d < rise) return d / rise;
  return Math.exp(-(d - rise) / fall * 2.2);
}

export type Vec = { x: number; y: number };
export const rot = (x: number, y: number, a: number): [number, number] => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
};
