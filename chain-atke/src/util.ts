export type V2 = { x: number; y: number };

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (a: number, b: number, t: number) => clamp((t - a) / (b - a), 0, 1);
export const sstep = (a: number, b: number, t: number) => {
  const x = ramp(a, b, t);
  return x * x * (3 - 2 * x);
};
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
export const easeIn = (x: number) => Math.pow(clamp(x, 0, 1), 3);
export const TAU = Math.PI * 2;

export function hexToRgb(h: string): [number, number, number] {
  let s = h.replace("#", "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r: number, g: number, b: number) {
  const f = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
  return "#" + f(r) + f(g) + f(b);
}
const mixCache = new Map<string, string>();
export function mixC(a: string, b: string, t: number): string {
  t = Math.round(clamp(t, 0, 1) * 50) / 50;
  const key = a + b + t;
  const hit = mixCache.get(key);
  if (hit) return hit;
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const out = rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
  if (mixCache.size > 4000) mixCache.clear();
  mixCache.set(key, out);
  return out;
}
/** hard cel shadow tone: cool, slightly purple */
export const shade = (c: string, t = 0.3) => mixC(c, "#1d1642", t);
export const lite = (c: string, t = 0.2) => mixC(c, "#ffffff", t);

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** two-bone IK. returns joint position. bend = +1 / -1 picks the side */
export function ik2(ax: number, ay: number, bx: number, by: number, l1: number, l2: number, bend: number): { j: V2; end: V2 } {
  let dx = bx - ax;
  let dy = by - ay;
  let d = Math.hypot(dx, dy);
  if (d < 0.001) {
    dx = 0;
    dy = 1;
    d = 0.001;
  }
  const maxD = l1 + l2 - 0.5;
  const dd = Math.min(d, maxD);
  const ux = dx / d;
  const uy = dy / d;
  const a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const px = ax + ux * a;
  const py = ay + uy * a;
  return {
    j: { x: px + -uy * h * bend, y: py + ux * h * bend },
    end: { x: ax + ux * dd, y: ay + uy * dd },
  };
}

/** cheap smooth noise 0..1 */
export function noise1(t: number, seed = 0) {
  const i = Math.floor(t);
  const f = t - i;
  const r = (n: number) => {
    const s = Math.sin((n + seed * 13.37) * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const u = f * f * (3 - 2 * f);
  return lerp(r(i), r(i + 1), u);
}
