// Small math toolbox for the cel-animation engine.
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
export const smooth = (k: number) => {
  k = clamp(k, 0, 1);
  return k * k * (3 - 2 * k);
};
export const easeOut = (k: number) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
export const easeIn = (k: number) => Math.pow(clamp(k, 0, 1), 2.2);
export const easeBack = (k: number) => {
  k = clamp(k, 0, 1);
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};
export const frac = (v: number) => v - Math.floor(v);
export const hash = (n: number) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
export function noise(t: number, seed = 0) {
  const i = Math.floor(t);
  const f = smooth(t - i);
  return lerp(hash(i + seed * 17.3), hash(i + 1 + seed * 17.3), f) * 2 - 1;
}
export const spring = (t: number, freq: number, damp: number) =>
  t < 0 ? 0 : Math.exp(-damp * t) * Math.cos(freq * t);
export const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  smooth(seg(t, a, b)) * (1 - smooth(seg(t, c, d)));

export type V3 = [number, number, number];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vlen = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const vlerp = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export function rotX(v: V3, a: number): V3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
}
export function rotY(v: V3, a: number): V3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}
export function rotZ(v: V3, a: number): V3 {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
}
/** roll (z) -> pitch (x) -> yaw (y) */
export function rot3(v: V3, pitch: number, yaw: number, roll: number): V3 {
  return rotY(rotX(rotZ(v, roll), pitch), yaw);
}

/** Two bone IK. Returns the middle joint and the reachable end point. */
export function ik2(a: V3, t: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  let d = sub(t, a);
  let dist = vlen(d);
  const maxd = (l1 + l2) * 0.9995;
  const mind = Math.abs(l1 - l2) + 1;
  if (dist > maxd) {
    d = mul(d, maxd / dist);
    dist = maxd;
  }
  if (dist < mind) {
    d = dist < 1e-4 ? [0, -mind, 0] : mul(d, mind / dist);
    dist = mind;
  }
  const dir = mul(d, 1 / dist);
  const aa = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - aa * aa));
  let p = sub(pole, mul(dir, dot(pole, dir)));
  const pl = vlen(p);
  p = pl < 1e-4 ? [0, 0, 1] : mul(p, 1 / pl);
  return { mid: add(a, add(mul(dir, aa), mul(p, h))), end: add(a, d) };
}
