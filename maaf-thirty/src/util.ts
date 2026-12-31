// Shared math, colour grading and cel-shading helpers for the 2D cel-shaded studio.
export type Ctx = CanvasRenderingContext2D;
export type V2 = [number, number];
export const TAU = Math.PI * 2;
export const OL = "#1B1226"; // master outline colour

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeOutBack = (t: number, s = 1.7) => {
  const u = clamp(t, 0, 1) - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const vnoise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash(i) + (hash(i + 1) - hash(i)) * u) * 2 - 1;
};

// ---------- colour ----------
const rgbCache = new Map<string, [number, number, number]>();
export function rgb(hex: string): [number, number, number] {
  let r = rgbCache.get(hex);
  if (!r) {
    const h = hex.replace("#", "");
    r = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    rgbCache.set(hex, r);
  }
  return r;
}
const to2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");
export function mixHex(a: string, b: string, t: number) {
  const A = rgb(a), B = rgb(b);
  return "#" + to2(lerp(A[0], B[0], t)) + to2(lerp(A[1], B[1], t)) + to2(lerp(A[2], B[2], t));
}

/** A grade is a multiplicative light colour + an optional mix toward a fog colour. */
export interface Grade {
  mul: [number, number, number];
  fog: [number, number, number];
  fogAmt: number;
}
let G: Grade = { mul: [1, 1, 1], fog: [0, 0, 0], fogAmt: 0 };
export function setGrade(g: Grade) { G = g; }
export function getGrade() { return G; }
let colCache = new Map<string, string>();
export function col(hex: string): string {
  const key = hex + "|" + Math.round(G.mul[0] * 48) + "," + Math.round(G.mul[1] * 48) + "," + Math.round(G.mul[2] * 48) + "|" + Math.round(G.fogAmt * 48) + "," + G.fog[0] + "," + G.fog[1] + "," + G.fog[2];
  let c = colCache.get(key);
  if (!c) {
    const [r, g, b] = rgb(hex);
    const R = lerp(r * G.mul[0], G.fog[0], G.fogAmt);
    const Gg = lerp(g * G.mul[1], G.fog[1], G.fogAmt);
    const B = lerp(b * G.mul[2], G.fog[2], G.fogAmt);
    c = "#" + to2(R) + to2(Gg) + to2(B);
    if (colCache.size > 6000) colCache = new Map();
    colCache.set(key, c);
  }
  return c;
}
export function colA(hex: string, a: number): string {
  const c = col(hex);
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${a})`;
}

// ---------- shapes ----------
/** Tapered capsule path between two circles. */
export function capsule(c: Ctx, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) {
  const dx = x1 - x0, dy = y1 - y0;
  const d = Math.hypot(dx, dy) || 1e-6;
  const a = Math.atan2(dy, dx);
  const th = Math.acos(clamp((r0 - r1) / d, -1, 1));
  c.moveTo(x1 + Math.cos(a - th) * r1, y1 + Math.sin(a - th) * r1);
  c.arc(x1, y1, r1, a - th, a + th, false);
  c.arc(x0, y0, r0, a + th, a - th + TAU, false);
  c.closePath();
}

/** Two-bone IK. Returns mid joint and the (possibly clamped) end point. */
export function ik2(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, pref: V2) {
  let dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy) || 1e-6;
  const ux0 = dx / d, uy0 = dy / d;
  d = clamp(d, Math.abs(l1 - l2) + 2, l1 + l2 - 0.8);
  dx = ux0 * d; dy = uy0 * d;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = ax + ux0 * a, my = ay + uy0 * a;
  const px = -uy0, py = ux0;
  const c1: V2 = [mx + px * h, my + py * h];
  const c2: V2 = [mx - px * h, my - py * h];
  const s1 = (c1[0] - ax) * pref[0] + (c1[1] - ay) * pref[1];
  const s2 = (c2[0] - ax) * pref[0] + (c2[1] - ay) * pref[1];
  return { mid: s1 >= s2 ? c1 : c2, end: [ax + dx, ay + dy] as V2 };
}

export interface CelOpts {
  fill: string;
  shade?: string;
  light?: V2; // direction TOWARD the light, in the current local frame
  k?: number; // shadow thickness
  ol?: string;
  lw?: number;
}
/** Flat fill + ONE hard-edged shadow shape (shape minus itself shifted toward light) + outline. */
export function cel(c: Ctx, path: (c: Ctx) => void, o: CelOpts) {
  c.beginPath(); path(c);
  c.fillStyle = col(o.fill); c.fill();
  if (o.shade && o.light) {
    c.save();
    c.beginPath(); path(c); c.clip();
    c.fillStyle = col(o.shade);
    c.beginPath(); path(c); c.fill();
    const k = o.k ?? 14;
    c.translate(o.light[0] * k, o.light[1] * k);
    c.beginPath(); path(c);
    c.fillStyle = col(o.fill); c.fill();
    c.restore();
  }
  if (o.ol) {
    c.beginPath(); path(c);
    c.lineWidth = o.lw ?? 6; c.strokeStyle = col(o.ol); c.lineJoin = "round"; c.stroke();
  }
}

export function rotV(v: V2, a: number): V2 {
  const c = Math.cos(a), s = Math.sin(a);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
}
