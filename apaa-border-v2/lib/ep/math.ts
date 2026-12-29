export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 2.2);
export const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  t = clamp(t);
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
/** damped spring step response – overshoot + settle (follow-through) */
export const springStep = (u: number, freq = 11, decay = 5.5) =>
  u <= 0 ? 0 : 1 - Math.exp(-decay * u) * Math.cos(freq * u);
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** smooth deterministic wobble in [-1,1] */
export const wob = (t: number, seed = 0) =>
  (Math.sin(t * 1.0 + seed * 7.3) * 0.5 +
    Math.sin(t * 2.3 + seed * 3.1) * 0.3 +
    Math.sin(t * 4.1 + seed * 1.7) * 0.2);
export const frac = (v: number) => v - Math.floor(v);
export const pulse = (t: number, t0: number, rise = 0.08, fall = 0.4) =>
  t < t0 ? 0 : t < t0 + rise ? (t - t0) / rise : Math.exp(-(t - t0 - rise) / fall);
/** 0..1 window with smooth in/out */
export const win = (t: number, a: number, b: number, fi = 0.15, fo = 0.15) =>
  smooth((t - a) / fi) * (1 - smooth((t - (b - fo)) / fo));

export function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hex2rgb(h: string): [number, number, number] {
  let x = h.replace("#", "");
  if (x.length === 3) x = x.split("").map((c) => c + c).join("");
  const n = parseInt(x, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgb2hex(r: number, g: number, b: number) {
  const f = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0");
  return "#" + f(r) + f(g) + f(b);
}
export function mix(a: string, b: string, t: number) {
  t = clamp(t);
  if (t <= 0) return a;
  const A = hex2rgb(a);
  const B = hex2rgb(b);
  return rgb2hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
/** cel shadow tone: darker + cooler version of a colour */
export function shadeOf(c: string, amt = 0.28) {
  return mix(c, "#2b1f55", amt);
}
export function rgba(c: string, a: number) {
  const [r, g, b] = hex2rgb(c);
  return `rgba(${r},${g},${b},${a})`;
}
