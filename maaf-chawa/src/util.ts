// Shared math, easing, noise and colour-grade helpers for the cel-shaded engine.

export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const eio = (t: number) => {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const eo = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const ei = (t: number) => Math.pow(clamp(t, 0, 1), 3);
export const backOut = (t: number) => {
  t = clamp(t, 0, 1);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const TAU = Math.PI * 2;

export function hash(n: number): number {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
export function rngSeed(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function noise1(x: number): number {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
}

// ---------- vectors ----------
export type V3 = [number, number, number];
export const vadd = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vsub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vmul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const vdot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vcross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const vlen = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const vnorm = (a: V3): V3 => {
  const l = vlen(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const ry = (v: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
};

// ---------- deep lerp for pose objects ----------
export function lerpAny<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number' && typeof b === 'number') return (a + (b - a) * t) as unknown as T;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => lerpAny(v, b[i], t)) as unknown as T;
  if (a && b && typeof a === 'object') {
    const o: any = {};
    for (const k in a as any) o[k] = lerpAny((a as any)[k], (b as any)[k] ?? (a as any)[k], t);
    return o;
  }
  return b;
}
export function mergeDeep<T>(base: T, over: any): T {
  if (over === undefined) return base;
  if (typeof base === 'number' || typeof over === 'number') return over as T;
  if (Array.isArray(base)) {
    return base.map((v, i) => mergeDeep(v, Array.isArray(over) ? over[i] : undefined)) as unknown as T;
  }
  if (base && typeof base === 'object') {
    const o: any = {};
    for (const k in base as any) o[k] = mergeDeep((base as any)[k], over[k]);
    return o;
  }
  return over;
}

// ---------- colour & grade ----------
export type RGB = [number, number, number];
export function hex2rgb(h: string): RGB {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toStr = (c: RGB, a = 1) =>
  a >= 1
    ? `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`
    : `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
export function mixHex(a: string, b: string, t: number): string {
  const x = hex2rgb(a), y = hex2rgb(b);
  return toStr([lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)]);
}
export function mixRGB(a: RGB, b: RGB, t: number): RGB {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export interface Grade { tint: RGB; amt: number; mul: number }
let grade: Grade = { tint: [255, 255, 255], amt: 0, mul: 1 };
let cache = new Map<string, string>();
export function setGrade(g: Grade) {
  grade = g;
  cache = new Map();
}
export const getGrade = () => grade;
/** graded colour from hex (multiply tint, then brightness) */
export function C(h: string, a = 1): string {
  const key = a >= 1 ? h : h + '|' + a;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = hex2rgb(h);
  const { tint, amt, mul } = grade;
  const out: RGB = [
    lerp(c[0], (c[0] * tint[0]) / 255, amt) * mul,
    lerp(c[1], (c[1] * tint[1]) / 255, amt) * mul,
    lerp(c[2], (c[2] * tint[2]) / 255, amt) * mul,
  ];
  const s = toStr([clamp(out[0], 0, 255), clamp(out[1], 0, 255), clamp(out[2], 0, 255)], a);
  cache.set(key, s);
  return s;
}
export const rgba = (h: string, a: number) => {
  const c = hex2rgb(h);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};

// ---------- keyframe tracks ----------
export type Key<T> = [number, T];
/** piecewise interpolation with optional easing between numeric keys (or arrays) */
export function track<T>(keys: Key<T>[], t: number, ease: (x: number) => number = eio): T {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  for (let i = 0; i < n - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) return lerpAny(v0, v1, ease((t - t0) / (t1 - t0 || 1)));
  }
  return keys[n - 1][1];
}
