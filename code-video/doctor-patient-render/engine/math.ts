// Small deterministic math toolkit. Everything in the engine is a PURE function of time,
// so scrubbing, replay, preview and export always look identical.
export type V = { x: number; y: number };
export const vec = (x: number, y: number): V => ({ x, y });
export const clamp = (a: number, lo: number, hi: number) => (a < lo ? lo : a > hi ? hi : a);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerpV = (a: V, b: V, k: number): V => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
export const sstep = (k: number) => {
  k = clamp(k, 0, 1);
  return k * k * (3 - 2 * k);
};
export const easeOut = (k: number) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
export const easeIn = (k: number) => {
  k = clamp(k, 0, 1);
  return k * k * k;
};
export const fract = (x: number) => x - Math.floor(x);
export const hash = (n: number) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
export const vnoise = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i + seed * 17.3);
  const b = hash(i + 1 + seed * 17.3);
  return lerp(a, b, sstep(f)) * 2 - 1;
};
export const add = (a: V, b: V): V => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y });
export const mul = (a: V, k: number): V => ({ x: a.x * k, y: a.y * k });
export const len = (a: V) => Math.hypot(a.x, a.y);
export const norm = (a: V): V => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l };
};
export const rotV = (p: V, ang: number): V => {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
};
/** Window of time -> 0..1 with ease in and out (gesture envelope). */
export const envelope = (t: number, t0: number, t1: number, fin = 0.16, fout = 0.22) => {
  if (t < t0 || t > t1) return 0;
  const a = sstep((t - t0) / fin);
  const b = 1 - sstep((t - (t1 - fout)) / fout);
  return Math.min(a, b);
};
/** Two-bone IK. Bone lengths are NEVER stretched (proportions stay locked). */
export function ik2(a: V, t: V, l1: number, l2: number, side: number) {
  const dx = t.x - a.x;
  const dy = t.y - a.y;
  const d = Math.hypot(dx, dy) || 0.0001;
  const dd = clamp(d, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.01);
  const ux = dx / d;
  const uy = dy / d;
  const aL = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - aL * aL));
  return {
    mid: { x: a.x + ux * aL - uy * h * side, y: a.y + uy * aL + ux * h * side },
    end: { x: a.x + ux * dd, y: a.y + uy * dd },
  };
}
