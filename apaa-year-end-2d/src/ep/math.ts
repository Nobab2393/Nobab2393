// Core math helpers for the cel-shaded animation engine (pure functions, deterministic).
export type V3 = [number, number, number];
export type M3 = number[]; // row-major 3x3

export const DEG = Math.PI / 180;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const smoother = (t: number) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
export const easeBack = (t: number) => {
  t = clamp(t);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const fract = (x: number) => x - Math.floor(x);
export const hash = (n: number) => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
export const vnoise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(hash(i), hash(i + 1), smooth(f)) * 2 - 1;
};
export const pulse = (t: number, a: number, b: number, fadeIn = 0.1, fadeOut = 0.1) =>
  smooth((t - a) / fadeIn) * (1 - smooth((t - b) / fadeOut));

export const v3 = (x = 0, y = 0, z = 0): V3 => [x, y, z];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const rotX = (a: number): M3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [1, 0, 0, 0, c, -s, 0, s, c];
};
export const rotY = (a: number): M3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
};
export const rotZ = (a: number): M3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
};
export const mmul = (a: M3, b: M3): M3 => {
  const o = new Array(9).fill(0);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};
export const mapply = (m: M3, v: V3): V3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
export const chain = (...ms: M3[]): M3 => ms.reduce((acc, m) => mmul(acc, m));

/** Two-bone IK. Returns the middle joint (knee / elbow) and the (possibly clamped) end point. */
export function solveIK(root: V3, target: V3, l1: number, l2: number, hint: V3): { mid: V3; end: V3 } {
  const d = sub(target, root);
  const maxR = l1 + l2 - 0.5;
  const minR = Math.abs(l1 - l2) + 1;
  const dist = clamp(len(d), minR, maxR);
  const dir = norm(d.every((v) => Math.abs(v) < 1e-6) ? [0, -1, 0] : d);
  const end = add(root, scale(dir, dist));
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let hp = sub(hint, scale(dir, dot(hint, dir)));
  if (len(hp) < 1e-4) hp = sub([0, 0, 1], scale(dir, dir[2]));
  hp = norm(hp);
  return { mid: add(add(root, scale(dir, a)), scale(hp, h)), end };
}

// ---------- colour helpers ----------
export type RGB = [number, number, number];
const cache = new Map<string, RGB>();
export function hex(c: string): RGB {
  let r = cache.get(c);
  if (r) return r;
  if (c.startsWith('rgb')) {
    const m = c.match(/[\d.]+/g) || ['0', '0', '0'];
    r = [parseFloat(m[0]), parseFloat(m[1]), parseFloat(m[2])];
    cache.set(c, r);
    return r;
  }
  const h = c.replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  r = [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
  cache.set(c, r);
  return r;
}
export const rgbStr = (c: RGB, a = 1) =>
  a >= 1
    ? `rgb(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))})`
    : `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
export const mixC = (a: string, b: string, t: number, alpha = 1): string => {
  const A = hex(a), B = hex(b);
  return rgbStr([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)], alpha);
};
