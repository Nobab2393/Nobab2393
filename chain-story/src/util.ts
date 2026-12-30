// Shared math / easing / IK / colour helpers for the cel-shaded animation engine.
// Everything here is PURE so the whole film is a deterministic function of time.

export type V2 = [number, number];

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sat = (v: number) => clamp(v, 0, 1);
export const smooth = (t: number) => {
  t = sat(t);
  return t * t * (3 - 2 * t);
};
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - sat(t), 3);
export const easeInCubic = (t: number) => Math.pow(sat(t), 3);
export const easeInOut = (t: number) => {
  t = sat(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOutBack = (t: number) => {
  t = sat(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const frac = (v: number) => v - Math.floor(v);
/** 0..1 ramp between a and b */
export const ramp = (t: number, a: number, b: number) => sat((t - a) / (b - a));
/** smooth pulse: rises a->b, falls c->d */
export const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  smooth(ramp(t, a, b)) * (1 - smooth(ramp(t, c, d)));

export function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}
/** smooth 1D value noise in -1..1 */
export function noise(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(hash(i), hash(i + 1), smooth(f)) * 2 - 1;
}

/**
 * Two-bone IK. Works in a "normalised" space where +x is forward (the caller
 * multiplies x by dir before / after). bend = -1 knee-forward, +1 elbow-back.
 */
export function ik2(
  ox: number,
  oy: number,
  tx: number,
  ty: number,
  l1: number,
  l2: number,
  bend: number,
) {
  const dx = tx - ox;
  const dy = ty - oy;
  const dRaw = Math.hypot(dx, dy) || 0.0001;
  const d = clamp(dRaw, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const base = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const A = Math.acos(cosA);
  const a1 = base + bend * A;
  const jx = ox + Math.cos(a1) * l1;
  const jy = oy + Math.sin(a1) * l1;
  const ex = ox + Math.cos(base) * d;
  const ey = oy + Math.sin(base) * d;
  return { jx, jy, ex, ey, reach: dRaw / (l1 + l2) };
}

// ---------- colour helpers ----------
export function hex2rgb(h: string): [number, number, number] {
  const s = h.replace("#", "");
  const n = parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgb2hex = (r: number, g: number, b: number) =>
  "#" +
  [r, g, b]
    .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0"))
    .join("");
export function mixHex(a: string, b: string, t: number) {
  const A = hex2rgb(a);
  const B = hex2rgb(b);
  return rgb2hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
/** cel shadow colour: darker + slightly cooler/more saturated (never grey mud) */
export function shade(hex: string, amt = 0.28) {
  const [r, g, b] = hex2rgb(hex);
  return rgb2hex(r * (1 - amt) * 0.97, g * (1 - amt) * 0.96, b * (1 - amt * 0.7));
}
export function lighten(hex: string, amt = 0.2) {
  return mixHex(hex, "#ffffff", amt);
}

export type Ctx = CanvasRenderingContext2D;

/** Rounded polygon through points (closed) with radius r */
export function roundedPoly(ctx: Ctx, pts: V2[], r: number) {
  const n = pts.length;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const v1x = p0[0] - p1[0];
    const v1y = p0[1] - p1[1];
    const v2x = p2[0] - p1[0];
    const v2y = p2[1] - p1[1];
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const a: V2 = [p1[0] + (v1x / l1) * rr, p1[1] + (v1y / l1) * rr];
    const b: V2 = [p1[0] + (v2x / l2) * rr, p1[1] + (v2y / l2) * rr];
    if (i === 0) ctx.moveTo(a[0], a[1]);
    else ctx.lineTo(a[0], a[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], b[0], b[1]);
  }
  ctx.closePath();
}
