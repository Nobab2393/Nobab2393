// Math + animation helpers. Everything in the engine is a PURE function of time t,
// so the film can be scrubbed, replayed, exported and rendered frame-exact.

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 2.2);
export const easeBack = (t: number) => {
  t = clamp(t);
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const walkEase = (t: number) => lerp(clamp(t), sstep(t), 0.65);

export function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** smooth organic wobble in [-1,1] */
export function wob(t: number, seed = 0) {
  return (
    Math.sin(t * 1.31 + seed * 5.1) * 0.5 +
    Math.sin(t * 2.17 + seed * 2.3 + 1.2) * 0.3 +
    Math.sin(t * 3.73 + seed * 7.7 + 2.1) * 0.2
  );
}

/** keyframe track: keys = [time, value][]; smooth between keys */
export function track(keys: number[][], t: number, ease: (x: number) => number = sstep) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  for (let i = 0; i < n - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a[0] && t < b[0]) {
      const d = b[0] - a[0];
      if (d < 0.0021) return b[1];
      return lerp(a[1], b[1], ease((t - a[0]) / d));
    }
  }
  return keys[n - 1][1];
}

export type Num = Record<string, number>;

export function lerpObj<T extends object>(a: T, b: T, t: number): T {
  const o: Num = {};
  const A = a as unknown as Num;
  const B = b as unknown as Num;
  for (const k in A) o[k] = lerp(A[k], B[k] ?? A[k], t);
  return o as unknown as T;
}

/** pose keys: each key arrives at time t, transition takes d seconds before it */
export interface PKey<T> {
  t: number;
  d?: number;
  v: T;
}
export function poseAt<T extends object>(keys: PKey<T>[], t: number): T {
  let cur = keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    const d = k.d ?? 0.3;
    const s = (t - (k.t - d)) / d;
    if (s <= 0) break;
    cur = lerpObj(cur, k.v, sstep(s));
    if (s < 1) break;
  }
  return cur;
}

/** critically-ish damped spring chasing a target signal (secondary motion: hair, bag, scarf) */
export function spring(target: (t: number) => number, t: number, w = 14, z = 0.28, span = 1.4, dt = 1 / 36) {
  let x = target(t - span);
  let v = 0;
  const n = Math.ceil(span / dt);
  for (let i = 1; i <= n; i++) {
    const tt = t - span + i * dt;
    const a = w * w * (target(tt) - x) - 2 * z * w * v;
    v += a * dt;
    x += v * dt;
  }
  return x;
}

/** integrate a velocity function into a position lookup table */
export class Path {
  private tab: Float32Array;
  private dt: number;
  constructor(public vel: (t: number) => number, public x0: number, dur = 60, dt = 1 / 60) {
    this.dt = dt;
    const n = Math.ceil(dur / dt) + 2;
    this.tab = new Float32Array(n);
    let x = x0;
    for (let i = 0; i < n; i++) {
      this.tab[i] = x;
      x += vel(i * dt) * dt;
    }
  }
  at(t: number) {
    if (t <= 0) return this.x0 + this.vel(0) * t;
    const f = t / this.dt;
    const i = Math.floor(f);
    if (i >= this.tab.length - 1) return this.tab[this.tab.length - 1];
    return lerp(this.tab[i], this.tab[i + 1], f - i);
  }
}

export function rotate(x: number, y: number, a: number): [number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}

/** two-bone IK. dir = which side the middle joint bends toward */
export function ik2(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, dir: number) {
  const dx = tx - ax;
  const dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const maxD = l1 + l2 - 0.5;
  const minD = Math.abs(l1 - l2) + 2;
  d = clamp(d, minD, maxD);
  const a = Math.atan2(dy, dx);
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const A = Math.acos(clamp(cosA, -1, 1));
  const jx = ax + Math.cos(a + dir * A) * l1;
  const jy = ay + Math.sin(a + dir * A) * l1;
  const ex = ax + Math.cos(a) * d;
  const ey = ay + Math.sin(a) * d;
  return { jx, jy, ex, ey };
}

export function mix(c1: string, c2: string, t: number) {
  const p = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1);
  const b = p(c2);
  const h = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return "#" + h(lerp(a[0], b[0], t)) + h(lerp(a[1], b[1], t)) + h(lerp(a[2], b[2], t));
}
