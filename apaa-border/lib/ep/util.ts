// Core helpers shared by the whole animation engine.
export type Ctx = CanvasRenderingContext2D;
export interface V2 {
  x: number;
  y: number;
}

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
export const easeOutBack = (t: number) => {
  t = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const frac = (v: number) => v - Math.floor(v);

/** deterministic pseudo random 0..1 from a number */
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
/** smooth value noise -1..1 */
export function noise(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i + seed * 17.3) * 2 - 1;
  const b = hash(i + 1 + seed * 17.3) * 2 - 1;
  return lerp(a, b, f * f * (3 - 2 * f));
}

/** piecewise interpolation through [time, value] keys with smoothstep between keys */
export function keys(t: number, k: Array<[number, number]>, ease: (x: number) => number = smooth): number {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const u = (t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return lerp(k[i - 1][1], k[i][1], ease(u));
    }
  }
  return k[k.length - 1][1];
}

// ---------- colour helpers ----------
const colCache = new Map<string, string>();
function parse(hex: string): [number, number, number] {
  if (hex.startsWith("rgb")) {
    const m = hex.match(/\d+/g) || ["0", "0", "0"];
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function mixColor(a: string, b: string, t: number): string {
  t = Math.round(clamp(t) * 50) / 50;
  if (t <= 0) return a;
  const key = a + b + t;
  const c = colCache.get(key);
  if (c) return c;
  const A = parse(a);
  const B = parse(b);
  const r = A.map((v, i) => Math.round(lerp(v, B[i], t)));
  const out = `rgb(${r[0]},${r[1]},${r[2]})`;
  if (colCache.size > 6000) colCache.clear();
  colCache.set(key, out);
  return out;
}

export function rgba(hex: string, a: number): string {
  const [r, g, b] = parse(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// ---------- drawing helpers ----------
export const OL = "#1a1024";

/** tapered capsule path from p1 (radius r1) to p2 (radius r2) */
export function capsulePath(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, r1: number, r2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = Math.PI / 2;
  ctx.moveTo(x1 + Math.cos(a + h) * r1, y1 + Math.sin(a + h) * r1);
  ctx.arc(x1, y1, r1, a + h, a + h + Math.PI);
  ctx.lineTo(x2 + Math.cos(a - h) * r2, y2 + Math.sin(a - h) * r2);
  ctx.arc(x2, y2, r2, a - h, a + h);
  ctx.closePath();
}

export function ellipsePath(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.moveTo(x + Math.cos(rot) * Math.max(0.01, rx), y + Math.sin(rot) * Math.max(0.01, rx));
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
}

export function rrPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * CEL SHADING PRIMITIVE.
 * Flat fill + ONE hard-edged shadow shape (the region of the form that is not covered by
 * the same form moved towards the light) + bold outline. The light vector is in world
 * space, so the shadow shape follows every rotation / movement of the part automatically.
 */
export function cel(
  ctx: Ctx,
  build: (ox: number, oy: number) => void,
  fill: string,
  shade: string | null,
  lw: number,
  light: V2,
  k = 7,
  outline: string | null = OL
) {
  ctx.beginPath();
  build(0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  if (shade) {
    const m = ctx.getTransform();
    const det = m.a * m.d - m.b * m.c || 1;
    let lx = (m.d * light.x - m.c * light.y) / det;
    let ly = (-m.b * light.x + m.a * light.y) / det;
    const len = Math.hypot(lx, ly) || 1;
    lx = (lx / len) * k;
    ly = (ly / len) * k;
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    ctx.rect(-4000, -4000, 8000, 8000);
    build(lx, ly);
    ctx.fillStyle = shade;
    ctx.fill("evenodd");
    ctx.restore();
  }
  if (outline && lw > 0) {
    ctx.beginPath();
    build(0, 0);
    ctx.lineWidth = lw;
    ctx.strokeStyle = outline;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

export function lineStroke(ctx: Ctx, pts: number[], color: string, w: number) {
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

/** two-bone IK. bend = +1 / -1 chooses which side the middle joint pops to */
export function ik(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, bend: number) {
  let dx = tx - ax;
  let dy = ty - ay;
  const d = Math.hypot(dx, dy) || 0.0001;
  const maxD = l1 + l2 - 0.5;
  const minD = Math.abs(l1 - l2) + 1;
  const dc = clamp(d, minD, maxD);
  const base = Math.atan2(dy, dx);
  const cosA = clamp((l1 * l1 + dc * dc - l2 * l2) / (2 * l1 * dc), -1, 1);
  const a = Math.acos(cosA);
  const ka = base + bend * a;
  const kx = ax + Math.cos(ka) * l1;
  const ky = ay + Math.sin(ka) * l1;
  dx = (dx / d) * dc;
  dy = (dy / d) * dc;
  return { kx, ky, ex: ax + dx, ey: ay + dy };
}
