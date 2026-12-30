// ───────── cel-shading draw helpers ─────────
import { clamp, mix, V2 } from './util';

type Ctx = CanvasRenderingContext2D;

/** global render state — ONE declared key light (spotlight, upper camera-left) */
export const R = {
  flat: null as string | null, // when set, everything draws as a flat silhouette (cast shadows)
  ink: '#1a1220',
  lw: 5,
  lx: -0.62, // unit vector pointing TOWARD the light (screen space)
  ly: -0.78,
  level: 1, // light level at the current object position (1 = in the pool, <1 = darker)
  ambient: '#1b1646',
};

const tintCache = new Map<string, string>();
/** tint a flat colour by the current light level (hard cel colours, never gradients) */
export function T(c: string): string {
  if (R.level > 0.995) return c;
  const q = Math.round(R.level * 40);
  const key = c + q;
  let v = tintCache.get(key);
  if (!v) {
    const k = (1 - q / 40) * 0.62;
    v = mix(c, R.ambient, k);
    if (tintCache.size > 6000) tintCache.clear();
    tintCache.set(key, v);
  }
  return v;
}

export const ENV = {
  mk: (w: number, h: number): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  },
  _band: null as HTMLCanvasElement | null,
  band(): HTMLCanvasElement {
    if (!this._band) this._band = this.mk(1700, 300);
    return this._band;
  },
};

export type Build = (c: Ctx) => void; // adds sub-path(s); never calls beginPath itself

/** flat fill + ONE hard-edged crescent shadow on the side facing away from the light + ink outline */
export function cel(c: Ctx, build: Build, lit: string, shade: string, off = 9, lw = R.lw, lx = R.lx, ly = R.ly) {
  if (R.flat) {
    c.beginPath();
    build(c);
    c.fillStyle = R.flat;
    c.fill();
    return;
  }
  c.beginPath();
  build(c);
  c.fillStyle = T(shade);
  c.fill();
  c.save();
  c.clip();
  c.beginPath();
  c.translate(lx * off, ly * off);
  build(c);
  c.fillStyle = T(lit);
  c.fill();
  c.restore();
  if (lw > 0) {
    c.beginPath();
    build(c);
    c.lineWidth = lw;
    c.strokeStyle = R.ink;
    c.lineJoin = 'round';
    c.stroke();
  }
}

/** crescent overlay only (used when features are painted on a lit base first) */
export function crescent(c: Ctx, build: Build, shade: string, off: number, lx = R.lx, ly = R.ly) {
  if (R.flat) return;
  c.save();
  c.beginPath();
  build(c);
  c.clip();
  c.beginPath();
  c.rect(-5000, -5000, 10000, 10000);
  c.translate(lx * off, ly * off);
  build(c);
  c.fillStyle = T(shade);
  c.fill('evenodd');
  c.restore();
}

export function stroke(c: Ctx, build: Build, lw = R.lw, col = R.ink) {
  if (R.flat) return;
  c.beginPath();
  build(c);
  c.lineWidth = lw;
  c.strokeStyle = col;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
}

export function fill(c: Ctx, build: Build, col: string) {
  c.beginPath();
  build(c);
  c.fillStyle = R.flat ? R.flat : T(col);
  c.fill();
}

export function capsuleSub(c: Ctx, ax: number, ay: number, bx: number, by: number, ra: number, rb: number) {
  const dx = bx - ax,
    dy = by - ay,
    d = Math.hypot(dx, dy);
  if (d < 0.5) {
    c.moveTo(ax + Math.max(ra, rb), ay);
    c.arc(ax, ay, Math.max(ra, rb), 0, Math.PI * 2);
    return;
  }
  const ang = Math.atan2(dy, dx);
  const phi = Math.acos(clamp((ra - rb) / d, -1, 1));
  c.moveTo(ax + Math.cos(ang + phi) * ra, ay + Math.sin(ang + phi) * ra);
  c.arc(ax, ay, ra, ang + phi, ang - phi + Math.PI * 2);
  c.arc(bx, by, rb, ang - phi, ang + phi);
  c.closePath();
}

/** jointed limb: union outline, flat fill, per-segment crescent shadow (follows the pose every frame) */
export function limb(c: Ctx, pts: V2[], radii: number[], lit: string, shade: string, off = 8) {
  const segs = pts.length - 1;
  if (R.flat) {
    c.fillStyle = R.flat;
    for (let i = 0; i < segs; i++) {
      c.beginPath();
      capsuleSub(c, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], radii[i], radii[i + 1]);
      c.fill();
    }
    return;
  }
  const all: Build = (cc) => {
    for (let i = 0; i < segs; i++) capsuleSub(cc, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], radii[i], radii[i + 1]);
  };
  c.beginPath();
  all(c);
  c.lineWidth = R.lw * 2;
  c.strokeStyle = R.ink;
  c.lineJoin = 'round';
  c.stroke();
  c.fillStyle = T(shade);
  c.fill();
  for (let i = 0; i < segs; i++) {
    const seg: Build = (cc) => capsuleSub(cc, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], radii[i], radii[i + 1]);
    c.save();
    c.beginPath();
    seg(c);
    c.clip();
    c.beginPath();
    c.translate(R.lx * off, R.ly * off);
    seg(c);
    c.fillStyle = T(lit);
    c.fill();
    c.restore();
  }
}

export function poly(c: Ctx, pts: V2[], close = true) {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (close) c.closePath();
}

/** Catmull-Rom spline through points, as bezier segments */
export function spline(c: Ctx, p: V2[], closed: boolean, move = true, k = 1 / 6) {
  const n = p.length;
  const g = (i: number) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]);
  if (move) c.moveTo(p[0][0], p[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = g(i - 1),
      p1 = g(i),
      p2 = g(i + 1),
      p3 = g(i + 2);
    c.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * k,
      p1[1] + (p2[1] - p0[1]) * k,
      p2[0] - (p3[0] - p1[0]) * k,
      p2[1] - (p3[1] - p1[1]) * k,
      p2[0],
      p2[1]
    );
  }
  if (closed) c.closePath();
}

export function hull(pts: V2[]): V2[] {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: V2[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: V2[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  lo.pop();
  up.pop();
  return lo.concat(up);
}

export function ell(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
}

export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.arcTo(x + w, y, x + w, y + r, r);
  c.lineTo(x + w, y + h - r);
  c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h);
  c.arcTo(x, y + h, x, y + h - r, r);
  c.lineTo(x, y + r);
  c.arcTo(x, y, x + r, y, r);
  c.closePath();
}
