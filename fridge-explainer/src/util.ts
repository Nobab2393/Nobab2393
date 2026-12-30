// Shared math / drawing helpers for the canvas explainer engine.
// Everything here is a pure function of time so the video can be scrubbed,
// recorded or rendered offline frame-by-frame.

export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];

export const W = 1080;
export const H = 1920;
export const FPS = 60;

export const INK = "#1d1b3a"; // outline colour for the cartoon look
export const FONT = '"Baloo Da 2", "Noto Sans Bengali", "Hind Siliguri", system-ui, sans-serif';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 2.2);
export const easeInOut = (t: number) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const easeOutBack = (t: number) => {
  t = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const easeOutElastic = (t: number) => {
  t = clamp(t);
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
};

/** progress 0..1 of t between a and b */
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
/** 1 while a<=t<b, smooth edges of width e */
export const pulse = (t: number, a: number, b: number, e = 0.25) =>
  smooth((t - a) / e) * (1 - smooth((t - (b - e)) / e));

export type Key = [number, number];
/** Keyframe interpolation, eased between keys. */
export function kf(t: number, keys: Key[], ease: (x: number) => number = smooth): number {
  if (t <= keys[0][0]) return keys[0][1];
  const last = keys[keys.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i];
    const [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) return lerp(v0, v1, ease((t - t0) / (t1 - t0)));
  }
  return last[1];
}

/** deterministic pseudo random in [0,1) */
export const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

/** Numerical integral of fn over [0,T] as a lookup function. */
export function integral(fn: (t: number) => number, T: number, dt = 1 / 30) {
  const n = Math.ceil(T / dt) + 2;
  const arr = new Float64Array(n);
  for (let i = 1; i < n; i++) arr[i] = arr[i - 1] + fn((i - 0.5) * dt) * dt;
  return (t: number) => {
    const x = clamp(t / dt, 0, n - 2);
    const i = Math.floor(x);
    return lerp(arr[i], arr[i + 1], x - i);
  };
}

// ---------- colour ----------
function hex(c: string): [number, number, number] {
  const h = c.replace("#", "");
  const v = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}
export function mixColor(a: string, b: string, t: number, alpha = 1) {
  const A = hex(a);
  const B = hex(b);
  t = clamp(t);
  return `rgba(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(
    lerp(A[2], B[2], t),
  )},${alpha})`;
}
export function rgba(c: string, a: number) {
  const [r, g, b] = hex(c);
  return `rgba(${r},${g},${b},${a})`;
}

// ---------- drawing primitives ----------
export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function fillStroke(ctx: Ctx, fill: string | CanvasGradient | null, lw = 8, stroke = INK) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

export function circle(ctx: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient | null, lw = 6, stroke = INK) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  fillStroke(ctx, fill, lw, stroke);
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a = 1) {
  if (a <= 0.01 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.5, rgba(color, a * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function star(ctx: Ctx, x: number, y: number, r1: number, r2: number, n: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? r1 : r2;
    const a = rot + (i * Math.PI) / n;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function sparkle(ctx: Ctx, x: number, y: number, r: number, color = "#fff", rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export interface TextOpts {
  size?: number;
  weight?: number;
  fill?: string;
  stroke?: string;
  lw?: number;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
}
export function text(ctx: Ctx, s: string, x: number, y: number, o: TextOpts = {}) {
  ctx.font = `${o.weight ?? 800} ${o.size ?? 48}px ${FONT}`;
  ctx.textAlign = o.align ?? "center";
  ctx.textBaseline = o.baseline ?? "middle";
  ctx.lineJoin = "round";
  if (o.lw && o.lw > 0) {
    ctx.lineWidth = o.lw;
    ctx.strokeStyle = o.stroke ?? INK;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = o.fill ?? "#fff";
  ctx.fillText(s, x, y);
}

// ---------- polyline paths ----------
/** Round the corners of a polyline with quadratic curves. */
export function roundPoly(pts: Pt[], r: number, seg = 7): Pt[] {
  if (pts.length < 3) return pts.slice();
  const out: Pt[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const rr_ = Math.min(r, d1 / 2, d2 / 2);
    const a: Pt = [p1[0] + ((p0[0] - p1[0]) / d1) * rr_, p1[1] + ((p0[1] - p1[1]) / d1) * rr_];
    const b: Pt = [p1[0] + ((p2[0] - p1[0]) / d2) * rr_, p1[1] + ((p2[1] - p1[1]) / d2) * rr_];
    for (let s = 0; s <= seg; s++) {
      const t = s / seg;
      const u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * p1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p1[1] + t * t * b[1]]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export class Path {
  pts: Pt[];
  cum: number[];
  len: number;
  constructor(pts: Pt[]) {
    this.pts = pts;
    this.cum = [0];
    for (let i = 1; i < pts.length; i++) {
      this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    this.len = this.cum[this.cum.length - 1];
  }
  /** position + heading at distance d along the path */
  at(d: number): { x: number; y: number; a: number } {
    d = clamp(d, 0, this.len);
    let lo = 0;
    let hi = this.cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.cum[mid] <= d) lo = mid;
      else hi = mid;
    }
    const p = this.pts[lo];
    const q = this.pts[Math.min(lo + 1, this.pts.length - 1)];
    const seg = this.cum[lo + 1] - this.cum[lo] || 1;
    const f = (d - this.cum[lo]) / seg;
    return { x: lerp(p[0], q[0], f), y: lerp(p[1], q[1], f), a: Math.atan2(q[1] - p[1], q[0] - p[0]) };
  }
  /** points between distances d0..d1 */
  sub(d0: number, d1: number): Pt[] {
    d0 = clamp(d0, 0, this.len);
    d1 = clamp(d1, 0, this.len);
    if (d1 <= d0) return [];
    const out: Pt[] = [];
    const a = this.at(d0);
    out.push([a.x, a.y]);
    for (let i = 0; i < this.pts.length; i++) {
      if (this.cum[i] > d0 && this.cum[i] < d1) out.push(this.pts[i]);
    }
    const b = this.at(d1);
    out.push([b.x, b.y]);
    return out;
  }
  trace(ctx: Ctx, d0 = 0, d1 = this.len) {
    const s = this.sub(d0, d1);
    ctx.beginPath();
    s.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  }
}

/** Serpentine (zig-zag) polyline: horizontal runs between xa..xb, stacked by dy. */
export function serpentine(xa: number, xb: number, y0: number, dy: number, runs: number, startRight: boolean): Pt[] {
  const pts: Pt[] = [];
  let right = startRight;
  for (let k = 0; k < runs; k++) {
    const y = y0 + dy * k;
    const xs = right ? xb : xa;
    const xe = right ? xa : xb;
    pts.push([xs, y], [xe, y]);
    right = !right;
  }
  return pts;
}

/** Wavy heat squiggle arrow along +x, drawn at origin. */
export function squiggleArrow(ctx: Ctx, len: number, phase: number, color: string, lw = 9) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const path = () => {
    ctx.beginPath();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * (len - 14);
      const y = Math.sin(i * 0.9 - phase) * 8;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  };
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw + 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len, 0);
  ctx.lineTo(len - 26, -17);
  ctx.lineTo(len - 26, 17);
  ctx.closePath();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  path();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.restore();
}

/** Chunky flow chevron at origin pointing +x. */
export function flowChevron(ctx: Ctx, size: number, color: string, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size * 0.55, -size * 0.8);
  ctx.lineTo(-size * 0.15, 0);
  ctx.lineTo(-size * 0.55, size * 0.8);
  ctx.closePath();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Two-bone IK. Returns elbow position + clamped hand position. */
export function ik(sx: number, sy: number, tx: number, ty: number, l1: number, l2: number, bend: number) {
  let dx = tx - sx;
  let dy = ty - sy;
  let d = Math.hypot(dx, dy) || 1;
  const maxD = l1 + l2 - 1;
  if (d > maxD) {
    dx = (dx / d) * maxD;
    dy = (dy / d) * maxD;
    d = maxD;
  }
  d = Math.max(d, Math.abs(l1 - l2) + 1);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d;
  const uy = dy / d;
  const ex = sx + ux * a - uy * h * bend;
  const ey = sy + uy * a + ux * h * bend;
  return { ex, ey, hx: sx + dx, hy: sy + dy };
}
