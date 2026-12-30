// ---------- maths ----------
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 2.2);
/** progress 0..1 of t inside [a,b] */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const frac = (v: number) => v - Math.floor(v);

/** keyframe track: keys = [time, value][]; smoothstep between keys (hold before/after) */
export type Key = [number, number];
export function tr(t: number, keys: Key[], linear = false): number {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (t >= a[0] && t <= b[0]) {
      const k = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
      return lerp(a[1], b[1], linear ? k : smooth(k));
    }
  }
  return last[1];
}

// ---------- deterministic noise ----------
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
export function noise(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u) * 2 - 1;
}

// ---------- colour ----------
export function hexToRgb(c: string): [number, number, number] {
  const h = c.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r: number, g: number, b: number) {
  const f = (v: number) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
  return '#' + f(r) + f(g) + f(b);
}
export function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
export function mulCol(a: string, b: string) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex((A[0] * B[0]) / 255, (A[1] * B[1]) / 255, (A[2] * B[2]) / 255);
}
export function bright(a: string, k: number) {
  const A = hexToRgb(a);
  return rgbToHex(A[0] * k, A[1] * k, A[2] * k);
}
export function alpha(a: string, al: number) {
  const A = hexToRgb(a);
  return `rgba(${A[0]},${A[1]},${A[2]},${al})`;
}
