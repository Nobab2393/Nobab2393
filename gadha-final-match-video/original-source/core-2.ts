// Core toolkit for the 2D cel-shaded animation engine: math, springs, IK, colour + limb helpers.
export type Ctx = CanvasRenderingContext2D;
export type V2 = [number, number];

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
export const approach = (cur: number, target: number, rate: number, dt: number) =>
  cur + (target - cur) * (1 - Math.exp(-rate * dt));
export const TAU = Math.PI * 2;

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Spring {
  x: number;
  v = 0;
  constructor(x = 0, public k = 120, public d = 14) {
    this.x = x;
  }
  step(target: number, dt: number) {
    const n = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = this.k * (target - this.x) - this.d * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v: number) {
    this.v += v;
  }
}

// ---------- colour ----------
const hexCache = new Map<string, [number, number, number]>();
function parseHex(c: string): [number, number, number] {
  let r = hexCache.get(c);
  if (r) return r;
  if (c.startsWith('rgb')) {
    const m = c.match(/[\d.]+/g) || ['0', '0', '0'];
    r = [+m[0], +m[1], +m[2]];
    hexCache.set(c, r);
    return r;
  }
  let h = c.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  r = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  hexCache.set(c, r);
  return r;
}
const mixCache = new Map<string, string>();
export function mix(a: string, b: string, t: number): string {
  t = Math.round(clamp(t, 0, 1) * 40) / 40;
  const key = a + b + t;
  const hit = mixCache.get(key);
  if (hit) return hit;
  const A = parseHex(a);
  const B = parseHex(b);
  const out = `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
  mixCache.set(key, out);
  return out;
}

// ---------- global cel render state ----------
export const LIGHT: V2 = [-0.62, -0.78]; // direction TO the light (top-left): shadows fall bottom-right
export const SHADOW_DIR: V2 = [0.62, 0.78];
export const INK = '#17121f';

export const style = {
  sil: false, // silhouette pass (cast shadow)
  tintColor: '#0c1030',
  tintAmt: 0, // lighting level on the actor
};
export function C(c: string): string {
  if (style.sil) return '#000';
  if (style.tintAmt > 0) return mix(c, style.tintColor, style.tintAmt);
  return c;
}

// ---------- IK ----------
export function ik2(
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  l1: number,
  l2: number,
  pick: (mid: V2) => number
): { mid: V2; end: V2 } {
  let dx = tx - ax;
  let dy = ty - ay;
  let d = Math.hypot(dx, dy) || 0.0001;
  const maxd = (l1 + l2) * 0.999;
  if (d > maxd) {
    tx = ax + (dx / d) * maxd;
    ty = ay + (dy / d) * maxd;
    dx = tx - ax;
    dy = ty - ay;
    d = maxd;
  }
  const minD = Math.abs(l1 - l2) + 0.5;
  const raw = Math.hypot(dx, dy) || 1;
  const ux = dx / raw;
  const uy = dy / raw;
  if (d < minD) d = minD;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const m1: V2 = [ax + ux * a - uy * h, ay + uy * a + ux * h];
  const m2: V2 = [ax + ux * a + uy * h, ay + uy * a - ux * h];
  return { mid: pick(m1) >= pick(m2) ? m1 : m2, end: [tx, ty] };
}

// ---------- limb drawing (outline + flat fill + one hard cel shadow side) ----------
export function limb(ctx: Ctx, pts: V2[], w: number, fill: string, shadow: string, ow = 5) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  };
  if (!style.sil) {
    path();
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = w + ow * 2;
    ctx.stroke();
  }
  path();
  ctx.strokeStyle = C(fill);
  ctx.lineWidth = w;
  ctx.stroke();
  if (style.sil) return;
  // one hard shadow band per segment on the side facing away from the light
  ctx.lineCap = 'butt';
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len;
    let ny = dx / len;
    if (nx * SHADOW_DIR[0] + ny * SHADOW_DIR[1] < 0) {
      nx = -nx;
      ny = -ny;
    }
    const o = w * 0.27;
    ctx.beginPath();
    ctx.moveTo(ax + nx * o, ay + ny * o);
    ctx.lineTo(bx + nx * o, by + ny * o);
    ctx.strokeStyle = C(shadow);
    ctx.lineWidth = w * 0.46;
    ctx.stroke();
  }
  ctx.lineCap = 'round';
}

export function circle(ctx: Ctx, x: number, y: number, r: number, fill: string, stroke = true, ow = 4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = C(fill);
  ctx.fill();
  if (stroke && !style.sil) {
    ctx.lineWidth = ow;
    ctx.strokeStyle = C(INK);
    ctx.stroke();
  }
}

export interface HandShape {
  n: number; // extended fingers 0..4
  thumb: boolean;
}

// A hand always has 4 fingers + 1 thumb: extended or curled – never extra/missing.
export function drawHand(
  ctx: Ctx,
  x: number,
  y: number,
  ang: number,
  shape: HandShape,
  side: number,
  skin: string,
  skinSh: string,
  s = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang + Math.PI / 2); // finger direction = local -y
  ctx.scale(s * side, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const spread = [-0.32, -0.1, 0.12, 0.34];
  const lens = [30, 34, 31, 24];
  const extN = clamp(Math.round(shape.n), 0, 4);
  for (let i = 0; i < extN; i++) {
    const a = spread[i] * (extN >= 4 ? 1 : 0.35);
    const fx = -13 + i * 8.7;
    const ex = fx + Math.sin(a) * lens[i];
    const ey = -10 - Math.cos(a) * lens[i];
    if (!style.sil) {
      ctx.beginPath();
      ctx.moveTo(fx, -8);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = C(INK);
      ctx.lineWidth = 15;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(fx, -8);
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = C(skin);
    ctx.lineWidth = 8.5;
    ctx.stroke();
  }
  const thumbOut = shape.thumb ? 1 : 0.35;
  const tx1 = 15 + 15 * thumbOut + 4;
  const ty1 = shape.thumb ? -20 : -4;
  if (!style.sil) {
    ctx.beginPath();
    ctx.moveTo(15, 4);
    ctx.lineTo(tx1, ty1);
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = 14;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(15, 4);
  ctx.lineTo(tx1, ty1);
  ctx.strokeStyle = C(skin);
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 2, 19, 18, 0, 0, TAU);
  ctx.fillStyle = C(skin);
  ctx.fill();
  if (!style.sil) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = C(INK);
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 2, 17, 16, 0, 0, TAU);
    ctx.clip();
    ctx.beginPath();
    ctx.ellipse(-5, -2, 20, 18, 0, 0, TAU);
    ctx.rect(-40, -40, 80, 80);
    ctx.fillStyle = C(skinSh);
    ctx.fill('evenodd');
    ctx.restore();
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = 2.6;
    for (let i = extN; i < 4; i++) {
      const fx = -11 + i * 7.3;
      ctx.beginPath();
      ctx.moveTo(fx, -12);
      ctx.quadraticCurveTo(fx + 1, -3, fx - 1, 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
