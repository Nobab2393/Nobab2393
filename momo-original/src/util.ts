// Shared math + colour + cel-shading primitives (environment agnostic: works with any Canvas 2D context)
export type V2 = [number, number];
export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const frac = (x: number) => x - Math.floor(x);
export const pm = (a: number, n: number) => ((a % n) + n) % n;
export const sstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeOut4 = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 4);
export const easeIn = (t: number) => Math.pow(clamp(t, 0, 1), 2.2);
export const easeInOut = (t: number) => {
  t = clamp(t, 0, 1);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};
export const rnd = (seed: number) => frac(Math.sin(seed * 127.1 + 311.7) * 43758.5453);
export function noise(x: number, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(rnd(i + seed * 17.3), rnd(i + 1 + seed * 17.3), u) * 2 - 1;
}
export const lerp2 = (a: V2, b: V2, t: number): V2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// ---------- colours ----------
const cache: Record<string, [number, number, number]> = {};
export function rgb(hex: string): [number, number, number] {
  if (cache[hex]) return cache[hex];
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const v: [number, number, number] = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  cache[hex] = v;
  return v;
}
const hx = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
export const toHex = (r: number, g: number, b: number) => '#' + hx(r) + hx(g) + hx(b);
export function mix(a: string, b: string, t: number) {
  const A = rgb(a), B = rgb(b);
  return toHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
const shadeCache: Record<string, string> = {};
/** hard cel shadow tone: darker + hue shifted to cool violet */
export function shade(hex: string, amt = 0.3) {
  const k = hex + amt;
  if (shadeCache[k]) return shadeCache[k];
  const [r, g, b] = rgb(hex);
  const s = toHex(r * (1 - amt * 1.05), g * (1 - amt * 1.18), b * (1 - amt * 0.7) + 14 * amt);
  shadeCache[k] = s;
  return s;
}
export function lighten(hex: string, amt = 0.25) {
  const [r, g, b] = rgb(hex);
  return toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
}
export const INK = '#1d1626';

// ---------- shapes (path builders so a shape can be replayed shifted for cel shadow) ----------
export type Shape = (c: Ctx) => void;

export function capsuleShape(p0: V2, p1: V2, r0: number, r1: number): Shape {
  return (c) => {
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    const d = Math.hypot(dx, dy) || 0.0001;
    const th = Math.atan2(dy, dx);
    const k = clamp((r0 - r1) / d, -0.999, 0.999);
    const g = Math.acos(k);
    c.moveTo(p0[0] + Math.cos(th - g) * r0, p0[1] + Math.sin(th - g) * r0);
    c.lineTo(p1[0] + Math.cos(th - g) * r1, p1[1] + Math.sin(th - g) * r1);
    c.arc(p1[0], p1[1], r1, th - g, th + g, false);
    c.lineTo(p0[0] + Math.cos(th + g) * r0, p0[1] + Math.sin(th + g) * r0);
    c.arc(p0[0], p0[1], r0, th + g, th - g + TAU, false);
    c.closePath();
  };
}
export const circleShape = (x: number, y: number, r: number): Shape => (c) => {
  r = Math.max(0.01, r);
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, TAU);
  c.closePath();
};
export const ellipseShape = (x: number, y: number, rx: number, ry: number, rot = 0): Shape => (c) => {
  c.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx);
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
  c.closePath();
};
export const polyShape = (pts: V2[], smooth = false): Shape => (c) => {
  if (!pts.length) return;
  if (!smooth) {
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    return;
  }
  const n = pts.length;
  const mid = (a: V2, b: V2): V2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    c.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]);
  }
  c.closePath();
};

/** Cel part: base fill + ONE hard-edged shadow shape (shape shifted toward the light, remainder is shadow) + ink outline. */
export function cel(
  c: Ctx, shape: Shape, base: string, light: V2, size: number, lw = 5, shadowAmt = 0.3, shadeCol?: string, ink = INK
) {
  const sh = shadeCol || shade(base, shadowAmt);
  c.save();
  c.beginPath();
  shape(c);
  c.fillStyle = sh;
  c.fill();
  c.clip();
  c.translate(light[0] * size, light[1] * size);
  c.beginPath();
  shape(c);
  c.fillStyle = base;
  c.fill();
  c.restore();
  if (lw > 0) {
    c.beginPath();
    shape(c);
    c.lineWidth = lw;
    c.strokeStyle = ink;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke();
  }
}
/** flat fill + outline, no shadow */
export function flat(c: Ctx, shape: Shape, fill: string, lw = 4, ink = INK) {
  c.beginPath();
  shape(c);
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = ink;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke();
  }
}

/** 2-bone IK. returns the middle joint. bend: +1 / -1 picks the side. */
export function ik2(a: V2, t: V2, l1: number, l2: number, bend: number): { mid: V2; end: V2 } {
  let dx = t[0] - a[0], dy = t[1] - a[1];
  let d = Math.hypot(dx, dy);
  const max = (l1 + l2) * 0.999, min = Math.abs(l1 - l2) + 0.5;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  if (d < min) { const s = d < 0.001 ? 1 : min / d; dx = (dx || 0.001) * s; dy *= s; d = min; }
  const cosA = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
  const A = Math.acos(cosA) * bend;
  const base = Math.atan2(dy, dx);
  const mid: V2 = [a[0] + Math.cos(base + A) * l1, a[1] + Math.sin(base + A) * l1];
  return { mid, end: [a[0] + dx, a[1] + dy] };
}

export interface BurstOpt { n?: number; speed?: number; life?: number; g?: number; col?: string; r?: number; seed?: number; up?: number; shape?: 'dot' | 'star' | 'line'; dir?: number; spread?: number }
/** deterministic particle burst: particles fly with gravity from (x,y) born at t0 */
export function burst(c: Ctx, x: number, y: number, t0: number, t: number, opt: BurstOpt) {
  const dt = t - t0;
  const life = opt.life ?? 0.7;
  if (dt < 0 || dt > life) return;
  const n = opt.n ?? 10;
  const g = opt.g ?? 900;
  const k = dt / life;
  c.save();
  c.fillStyle = opt.col || '#fff';
  c.strokeStyle = opt.col || '#fff';
  for (let i = 0; i < n; i++) {
    const s = (opt.seed ?? 1) * 31 + i * 7.13;
    const a = (opt.dir ?? -Math.PI / 2) + (rnd(s) - 0.5) * (opt.spread ?? Math.PI * 1.2);
    const sp = (opt.speed ?? 300) * (0.4 + rnd(s + 1) * 0.8);
    const px = x + Math.cos(a) * sp * dt;
    const py = y + Math.sin(a) * sp * dt + 0.5 * g * dt * dt - (opt.up ?? 0) * dt;
    const r = (opt.r ?? 10) * (1 - k * 0.7) * (0.6 + rnd(s + 2) * 0.7);
    c.globalAlpha = 1 - k * k;
    if (opt.shape === 'line') {
      c.lineWidth = r * 0.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px - Math.cos(a) * r * 2.5, py - Math.sin(a) * r * 2.5); c.stroke();
    } else if (opt.shape === 'star') {
      star(c, px, py, r * 1.4, r * 0.5, 4, dt * 6 + i); c.fill();
    } else {
      c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
    }
  }
  c.restore();
}
export function star(c: Ctx, x: number, y: number, R: number, r: number, n: number, rot = 0) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const rr = i % 2 ? r : R;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.closePath();
}
/** comic impact star with ink outline */
export function impactStar(c: Ctx, x: number, y: number, t0: number, t: number, size = 90) {
  const dt = t - t0;
  if (dt < 0 || dt > 0.28) return;
  const k = dt / 0.28;
  const s = size * (0.5 + easeOut(Math.min(1, k * 3)) * 0.6) * (1 - k * 0.3);
  c.save();
  c.globalAlpha = 1 - k * k;
  star(c, x, y, s, s * 0.45, 9, k * 0.6);
  c.fillStyle = '#ffe14d'; c.fill();
  c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  star(c, x, y, s * 0.5, s * 0.22, 9, -k * 0.5);
  c.fillStyle = '#fff6b0'; c.fill();
  c.restore();
}
