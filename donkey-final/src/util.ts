// ───────── math + colour utilities ─────────
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sat = (t: number) => clamp(t, 0, 1);
export const smooth = (t: number) => {
  t = sat(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - sat(t), 3);
export const easeIn = (t: number) => Math.pow(sat(t), 2.2);
export const easeInOut = (t: number) => {
  t = sat(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const backOut = (t: number) => {
  t = sat(t);
  const c1 = 1.70158,
    c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const normAng = (a: number) => {
  a = a % TAU;
  if (a > Math.PI) a -= TAU;
  if (a < -Math.PI) a += TAU;
  return a;
};
export const lerpAng = (a: number, b: number, t: number) => a + normAng(b - a) * t;

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** smooth pseudo-noise in [-1,1] built from incommensurate sines */
export function noise(t: number, seed = 0) {
  return (
    Math.sin(t * 1.0 + seed * 12.9898) * 0.5 +
    Math.sin(t * 2.3 + seed * 78.233) * 0.3 +
    Math.sin(t * 4.1 + seed * 37.719) * 0.2
  );
}

// ───────── colours (always hex in / hex out) ─────────
const hexCache = new Map<string, [number, number, number]>();
export function rgbOf(c: string): [number, number, number] {
  let v = hexCache.get(c);
  if (v) return v;
  let h = c.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  hexCache.set(c, v);
  return v;
}
const h2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
export function mix(a: string, b: string, t: number) {
  const A = rgbOf(a),
    B = rgbOf(b);
  return '#' + h2(lerp(A[0], B[0], t)) + h2(lerp(A[1], B[1], t)) + h2(lerp(A[2], B[2], t));
}
export function rgba(c: string, a: number) {
  const A = rgbOf(c);
  return `rgba(${A[0]},${A[1]},${A[2]},${a})`;
}

// ───────── critically-damped-ish spring ─────────
export class Spring {
  x: number;
  v = 0;
  constructor(x = 0) {
    this.x = x;
  }
  step(target: number, omega: number, zeta: number, dt: number) {
    const a = omega * omega * (target - this.x) - 2 * zeta * omega * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

export type V2 = [number, number];
export type V3 = [number, number, number];
export const rx3 = (v: V3, a: number): V3 => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
};
export const ry3 = (v: V3, a: number): V3 => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
};
export const rz3 = (v: V3, a: number): V3 => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]];
};
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const nrm3 = (a: V3): V3 => {
  const l = len3(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** two-bone IK in 3D. returns the middle joint (elbow / knee). pole = preferred bend direction */
export function ik2(root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  let d = sub3(target, root);
  let D = len3(d);
  const maxD = (l1 + l2) * 0.995;
  if (D > maxD) {
    d = mul3(d, maxD / D);
    D = maxD;
  }
  if (D < 1e-3) return { mid: add3(root, [0, -l1, 0]), end: root };
  const dn = mul3(d, 1 / D);
  const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let n = sub3(pole, mul3(dn, dot3(pole, dn)));
  if (len3(n) < 1e-4) n = [0, 0, 1];
  n = nrm3(n);
  const mid = add3(add3(root, mul3(dn, a)), mul3(n, h));
  return { mid, end: add3(root, d) };
}
