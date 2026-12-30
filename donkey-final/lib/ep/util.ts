// Core math + helpers for the stateless (time -> frame) cel-shaded animation engine.
// Everything is a pure function of time so frames can be rendered in any order, in parallel.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Ctx = CanvasRenderingContext2D & Record<string, any>;

export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 2.2);
export const easeBack = (t: number) => {
  t = clamp(t);
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const easeElastic = (t: number) => {
  t = clamp(t);
  if (t === 0 || t === 1) return t;
  return Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
};

export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function vnoise(x: number, seed = 0): number {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i + seed * 17.31);
  const b = hash(i + 1 + seed * 17.31);
  return lerp(a, b, smooth(f));
}

// ---- colour helpers ----
function parse(c: string): [number, number, number] {
  if (c.startsWith("rgb")) {
    const m = c.match(/[\d.]+/g) || ["0", "0", "0"];
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  const h = c.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
export function mix(c1: string, c2: string, t: number): string {
  const a = parse(c1);
  const b = parse(c2);
  const r = a.map((v, i) => Math.round(lerp(v, b[i], t)));
  return `rgb(${r[0]},${r[1]},${r[2]})`;
}
export function shade(c: string, k: number): string {
  const a = parse(c);
  return `rgb(${Math.round(clamp(a[0] * k, 0, 255))},${Math.round(clamp(a[1] * k, 0, 255))},${Math.round(clamp(a[2] * k, 0, 255))})`;
}
export function rgba(c: string, a: number): string {
  const p = parse(c);
  return `rgba(${Math.round(p[0])},${Math.round(p[1])},${Math.round(p[2])},${a})`;
}

// trapezoid pulse: 0 -> 1 between a and b with rise/fall durations
export function pulse(t: number, a: number, b: number, rise = 0.15, fall = 0.15) {
  if (t < a - rise || t > b + fall) return 0;
  if (t < a) return smooth((t - (a - rise)) / rise);
  if (t > b) return 1 - smooth((t - b) / fall);
  return 1;
}

// Second-order follow-through (hair, chain, hem, ears): simulates the spring from the past up to t.
export function springFollow(fn: (t: number) => number, t: number, freq = 5, damp = 0.35, span = 1.1, dt = 1 / 90) {
  const w = freq * TAU;
  let t0 = t - span;
  let x = fn(t0);
  let v = 0;
  while (t0 < t) {
    const target = fn(t0);
    const a = w * w * (target - x) - 2 * damp * w * v;
    v += a * dt;
    x += v * dt;
    t0 += dt;
  }
  return x;
}

// ---- keyframed numeric/array pose blending ----
export type Ease = "io" | "back" | "lin" | "cut" | "out" | "in" | "elastic";
export interface Key<T> {
  t: number;
  v: T;
  e?: Ease;
}
function ease(e: Ease | undefined, u: number) {
  switch (e) {
    case "back":
      return easeBack(u);
    case "lin":
      return clamp(u);
    case "cut":
      return u >= 1 ? 1 : 0;
    case "out":
      return easeOut(u);
    case "in":
      return easeIn(u);
    case "elastic":
      return easeElastic(u);
    default:
      return smooth(u);
  }
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function blend(a: any, b: any, u: number): any {
  if (typeof a === "number") return a + (b - a) * u;
  if (Array.isArray(a)) return a.map((x, i) => blend(x, b[i], u));
  if (a && typeof a === "object") {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(a)) o[k] = blend(a[k], b[k], u);
    return o;
  }
  return u < 0.5 ? a : b;
}
// Key at time t means: pose REACHED at t (blending from the previous key over the gap).
export function evalKeys<T>(keys: Key<T>[], t: number): T {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    if (t < keys[i].t) {
      const k0 = keys[i - 1];
      const k1 = keys[i];
      const u = (t - k0.t) / Math.max(1e-4, k1.t - k0.t);
      return blend(k0.v, k1.v, ease(k1.e, u));
    }
  }
  return keys[keys.length - 1].v;
}
export function scalarKeys(keys: [number, number, Ease?][], t: number): number {
  return evalKeys(
    keys.map((k) => ({ t: k[0], v: k[1], e: k[2] })),
    t,
  );
}

// ---- drawing primitives ----
export function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
}
export function fillStroke(ctx: Ctx, fill: string | null, stroke: string | null, lw: number) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}
export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
// tapered capsule path (two circles + tangent trapezoid) for limbs
export function capsulePath(ctx: Ctx, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const d = Math.hypot(dx, dy) || 1e-4;
  const ang = Math.atan2(dy, dx);
  const off = Math.acos(clamp((r0 - r1) / d, -1, 1));
  ctx.beginPath();
  ctx.arc(x0, y0, r0, ang + off, ang - off + TAU, false);
  ctx.arc(x1, y1, r1, ang - off, ang + off, false);
  ctx.closePath();
}
export function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.hypot(ax - bx, ay - by);
}

// two-bone IK. returns joint (elbow/knee) position. (bx,by) = preferred bend direction.
export function ik2(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  l1: number,
  l2: number,
  bx: number,
  by: number,
): { jx: number; jy: number; ex: number; ey: number } {
  let dx = tx - sx;
  let dy = ty - sy;
  let d = Math.hypot(dx, dy) || 1e-4;
  const maxD = l1 + l2 - 0.5;
  const minD = Math.abs(l1 - l2) + 4;
  if (d > maxD) {
    dx *= maxD / d;
    dy *= maxD / d;
    d = maxD;
  }
  if (d < minD) {
    dx *= minD / d;
    dy *= minD / d;
    d = minD;
  }
  const base = Math.atan2(dy, dx);
  const a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const j1 = { x: sx + Math.cos(base + a) * l1, y: sy + Math.sin(base + a) * l1 };
  const j2 = { x: sx + Math.cos(base - a) * l1, y: sy + Math.sin(base - a) * l1 };
  const mx = sx + dx / 2;
  const my = sy + dy / 2;
  const s1 = (j1.x - mx) * bx + (j1.y - my) * by;
  const s2 = (j2.x - mx) * bx + (j2.y - my) * by;
  const j = s1 >= s2 ? j1 : j2;
  return { jx: j.x, jy: j.y, ex: sx + dx, ey: sy + dy };
}
