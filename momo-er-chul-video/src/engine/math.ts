export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeIn = (t: number) => Math.pow(clamp(t, 0, 1), 2.2);
export const backOut = (t: number) => {
  t = clamp(t, 0, 1);
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const noise1 = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(hash(i), hash(i + 1), smooth(f)) * 2 - 1;
};
export const TAU = Math.PI * 2;

/** Two bone IK. Angles measured from "straight down", positive toward +x. bend=+1 knee forward. */
export function ik2(
  hx: number,
  hy: number,
  tx: number,
  ty: number,
  l1: number,
  l2: number,
  bend: number,
): { a1: number; a2: number; kx: number; ky: number; fx: number; fy: number } {
  const dx = tx - hx;
  const dy = ty - hy;
  let dist = Math.hypot(dx, dy);
  const maxR = l1 + l2 - 0.5;
  const minR = Math.abs(l1 - l2) + 2;
  dist = clamp(dist, minR, maxR);
  const base = Math.atan2(dx, dy);
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const A = Math.acos(cosA);
  const a1 = base + A * bend;
  const kx = hx + Math.sin(a1) * l1;
  const ky = hy + Math.cos(a1) * l1;
  const fx = hx + Math.sin(base) * dist;
  const fy = hy + Math.cos(base) * dist;
  const a2 = Math.atan2(fx - kx, fy - ky);
  return { a1, a2, kx, ky, fx, fy };
}

export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function mix(c1: string, c2: string, t: number) {
  const a = parseInt(c1.slice(1), 16);
  const b = parseInt(c2.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
