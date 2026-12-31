// Core graphics + maths helpers for the 2D cel-shaded engine.
export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];

export const PI = Math.PI;
export const RAD = Math.PI / 180;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (t: number) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeIn = (t: number) => Math.pow(clamp(t, 0, 1), 2.2);
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const noise1 = (x: number, seed = 0) => {
  const i = Math.floor(x);
  const f = x - i;
  return lerp(hash(i + seed * 17.3), hash(i + 1 + seed * 17.3), sstep(f)) * 2 - 1;
};

// ───────── colour ─────────
export type RGB = [number, number, number];
export const hex = (h: string): RGB => {
  const s = h.replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
};
export const rgbStr = (c: RGB, a = 1) =>
  `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
export const mixC = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const mulC = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
export const mixHex = (a: string, b: string, t: number) => rgbStr(mixC(hex(a), hex(b), t));

export interface Pal {
  b: string; // base (lit)
  c: string; // core shadow (coloured, never grey)
  d: string; // deep occlusion
  o: string; // tinted outline
  s: string; // warm SSS edge
  h: string; // highlight
}
const palCache = new Map<string, Pal>();
export function pal(base: string): Pal {
  const hit = palCache.get(base);
  if (hit) return hit;
  const b = hex(base);
  const core = mixC(mulC(b, 0.8), [82, 66, 150], 0.24);
  const deep = mixC(mulC(b, 0.56), [46, 28, 98], 0.38);
  const line = mixC(mulC(b, 0.36), [40, 16, 56], 0.5);
  const sss = mixC(b, [255, 108, 64], 0.5);
  const hi = mixC(b, [255, 246, 214], 0.38);
  const p: Pal = { b: rgbStr(b), c: rgbStr(core), d: rgbStr(deep), o: rgbStr(line), s: rgbStr(sss), h: rgbStr(hi) };
  palCache.set(base, p);
  return p;
}

// ───────── light ─────────
// ONE declared key light for the whole show: late-morning sun through the window, camera-left, high.
export const LIGHT: Pt = (() => {
  const x = -0.6, y = -0.8;
  const n = Math.hypot(x, y);
  return [x / n, y / n];
})();

export function localLight(ctx: Ctx): Pt {
  const m = ctx.getTransform();
  const det = m.a * m.d - m.b * m.c || 1;
  const lx = (m.d * LIGHT[0] - m.c * LIGHT[1]) / det;
  const ly = (-m.b * LIGHT[0] + m.a * LIGHT[1]) / det;
  const n = Math.hypot(lx, ly) || 1;
  return [lx / n, ly / n];
}

export type PathFn = (c: Ctx) => void;
export interface CelOpt {
  s1?: number; // deep occlusion crescent width
  s2?: number; // core-shadow band width
  line?: number; // outline width (0 = none)
  sss?: boolean; // warm edge line at the light/shadow border
  flat?: boolean; // single tone, no shadow
}

/** 3-tone cel fill: base / core shadow / deep occlusion + tinted outline. Shadow side is derived from the ONE key light. */
export function cel(ctx: Ctx, path: PathFn, p: Pal, o: CelOpt = {}) {
  ctx.save();
  ctx.beginPath();
  path(ctx);
  if (o.flat) {
    ctx.fillStyle = p.b;
    ctx.fill();
  } else {
    ctx.clip();
    const [lx, ly] = localLight(ctx);
    const s1 = o.s1 ?? 5;
    const s2 = o.s2 ?? 13;
    ctx.fillStyle = p.d;
    ctx.beginPath();
    path(ctx);
    ctx.fill();
    ctx.save();
    ctx.translate(lx * s1, ly * s1);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    path(ctx);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(lx * s2, ly * s2);
    ctx.fillStyle = p.b;
    ctx.beginPath();
    path(ctx);
    ctx.fill();
    if (o.sss) {
      ctx.strokeStyle = p.s;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  const lw = o.line ?? 2.6;
  if (lw > 0) {
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.lineWidth = lw;
    ctx.strokeStyle = p.o;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
}

// ───────── shapes ─────────
export const capsule = (x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): PathFn => (c) => {
  const dx = x1 - x0, dy = y1 - y0;
  const d = Math.hypot(dx, dy) || 0.001;
  const a = Math.atan2(dy, dx);
  const beta = Math.acos(clamp((r0 - r1) / d, -1, 1));
  c.arc(x0, y0, r0, a + beta, a - beta + 2 * PI, false);
  c.arc(x1, y1, r1, a - beta, a + beta, false);
  c.closePath();
};

export function smoothPath(c: Ctx, pts: Pt[]) {
  const n = pts.length;
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  c.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const m = mid(p, q);
    c.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  c.closePath();
}
export const smooth = (pts: Pt[]): PathFn => (c) => smoothPath(c, pts);
export const poly = (pts: Pt[]): PathFn => (c) => {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
};
export const ell = (x: number, y: number, rx: number, ry: number, rot = 0): PathFn => (c) => {
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, PI * 2);
};
export const rrect = (x: number, y: number, w: number, h: number, r: number): PathFn => (c) => {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

export function fillPath(ctx: Ctx, path: PathFn, color: string, stroke?: string, lw = 2) {
  ctx.beginPath();
  path(ctx);
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}
export function line(ctx: Ctx, pts: Pt[], color: string, lw: number, cap: CanvasLineCap = 'round') {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = cap;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
export function curve(ctx: Ctx, a: Pt, cp: Pt, b: Pt, color: string, lw: number) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.quadraticCurveTo(cp[0], cp[1], b[0], b[1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.stroke();
}

// two-bone IK. bend: +1 / -1 selects knee/elbow side
export function ik2(hx: number, hy: number, tx: number, ty: number, l1: number, l2: number, bend: number) {
  const dx = tx - hx, dy = ty - hy;
  const dist = clamp(Math.hypot(dx, dy), 1e-3, l1 + l2 - 0.5);
  const a = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const A = Math.acos(cosA);
  const ang = a + bend * A;
  const kx = hx + Math.cos(ang) * l1;
  const ky = hy + Math.sin(ang) * l1;
  return { kx, ky, ex: hx + Math.cos(a) * dist, ey: hy + Math.sin(a) * dist };
}

/** Damped-spring response (secondary motion, deterministic): convolves an input signal with a spring impulse response. */
export function spring(fn: (t: number) => number, t: number, w = 13, z = 0.28, T = 0.9, n = 12) {
  const wd = w * Math.sqrt(1 - z * z);
  const dt = T / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const tau = i * dt + dt / 2;
    s += fn(t - tau) * Math.exp(-z * w * tau) * Math.sin(wd * tau) * (w * w / wd) * dt;
  }
  return s;
}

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

export const env: { makeCanvas: (w: number, h: number) => HTMLCanvasElement } = {
  makeCanvas: (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  },
};
