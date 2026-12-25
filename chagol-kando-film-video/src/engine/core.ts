// Core math, colour and drawing helpers for the cel-shaded engine.
export const W = 1080;
export const H = 1920;
export type Ctx = CanvasRenderingContext2D;
export const OUT = "#1c1428";
export const FONT = '"Noto Sans Bengali","Hind Siliguri","Nirmala UI","Kalpurush","Siyam Rupali",sans-serif';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sstep = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 2);
export const easeOutBack = (t: number) => {
  t = clamp(t);
  const c1 = 1.70158,
    c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const rnd = (seed: number, k = 0) => hash(seed * 17.13 + k * 91.7);
export const noise = (x: number) => {
  const i = Math.floor(x),
    f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1;
};
export const fract = (x: number) => x - Math.floor(x);

/** piecewise smooth keyframes: pts = [time, value][] */
export function kf(t: number, pts: [number, number][]): number {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return lerp(v0, v1, sstep((t - t0) / (t1 - t0)));
    }
  }
  return pts[pts.length - 1][1];
}

/** damped-spring follower (pure function of time): convolves target with spring impulse response */
export function spring(fn: (t: number) => number, t: number, f = 5, z = 0.3, span = 0.9, n = 18): number {
  const w = 2 * Math.PI * f;
  const wd = w * Math.sqrt(1 - z * z);
  const dt = span / n;
  let s = 0,
    norm = 0;
  for (let i = 0; i < n; i++) {
    const tau = (i + 0.5) * dt;
    const h = ((w * w) / wd) * Math.exp(-z * w * tau) * Math.sin(wd * tau);
    s += h * fn(Math.max(0, t - tau)) * dt;
    norm += h * dt;
  }
  return norm > 0.001 ? s / norm : fn(t);
}

// ---------- colour ----------
const rgbCache = new Map<string, [number, number, number]>();
export function rgb(c: string): [number, number, number] {
  let r = rgbCache.get(c);
  if (r) return r;
  const m = c.match(/^rgb\((\d+),(\d+),(\d+)\)$/);
  if (m) {
    r = [+m[1], +m[2], +m[3]];
  } else {
    let h = c.replace("#", "");
    if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    r = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  rgbCache.set(c, r);
  return r;
}
const mixCache = new Map<string, string>();
export function mix(a: string, b: string, t: number): string {
  t = Math.round(clamp(t) * 40) / 40;
  const k = a + b + t;
  const hit = mixCache.get(k);
  if (hit) return hit;
  const A = rgb(a),
    B = rgb(b);
  const o = `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`;
  mixCache.set(k, o);
  return o;
}
/** hard cel shadow tone of a colour */
export const shade = (c: string, k = 0.3) => mix(c, "#2b1a4a", k);
export const lite = (c: string, k = 0.3) => mix(c, "#ffffff", k);

// ---------- lighting ----------
export interface Env {
  ld: number; // +1: main light from screen-left (shadows fall right), -1 reverse
  sunH: number; // shadow length factor (0.2 noon .. 1.2 sunset)
  name: string;
}
export const MARKET_ENV: Env = { ld: 1, sunH: 0.55, name: "afternoon sun, camera-left" };
export const INDOOR_ENV: Env = { ld: 1, sunH: 0.35, name: "window/tube light, camera-left" };

// ---------- drawing ----------
export function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke: string | null = OUT, lw = 5) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
export function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, r = 8, stroke: string | null = OUT, lw = 5) {
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
/** rect with a hard cel shadow strip on the side away from light */
export function celBox(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, ld: number, r = 8, lw = 5) {
  rrect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.save();
  rrect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = shade(fill, 0.28);
  const sw = Math.max(8, w * 0.22);
  if (ld > 0) ctx.fillRect(x + w - sw, y, sw, h);
  else ctx.fillRect(x, y, sw, h);
  ctx.restore();
  rrect(ctx, x, y, w, h, r);
  ctx.lineWidth = lw;
  ctx.strokeStyle = OUT;
  ctx.stroke();
}
export function poly(ctx: Ctx, pts: number[][], fill: string | null, stroke: string | null = OUT, lw = 5) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
export function limb(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, w: number, col: string, ld: number, ow = 5) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = w + ow * 2;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.stroke();
  // ONE hard shadow strip on the side facing away from the light
  ctx.beginPath();
  ctx.moveTo(x1 + ld * w * 0.27, y1);
  ctx.lineTo(x2 + ld * w * 0.27, y2);
  ctx.strokeStyle = shade(col, 0.3);
  ctx.lineWidth = w * 0.46;
  ctx.stroke();
}
export function text(
  ctx: Ctx,
  s: string,
  x: number,
  y: number,
  size: number,
  fill = "#fff",
  opts: { stroke?: string; lw?: number; align?: CanvasTextAlign; weight?: number | string; rot?: number } = {}
) {
  ctx.save();
  ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.font = `${opts.weight ?? 800} ${size}px ${FONT}`;
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  if (opts.stroke !== "") {
    ctx.lineWidth = opts.lw ?? Math.max(4, size * 0.16);
    ctx.strokeStyle = opts.stroke ?? OUT;
    ctx.strokeText(s, 0, 0);
  }
  ctx.fillStyle = fill;
  ctx.fillText(s, 0, 0);
  ctx.restore();
}

/** ground shadow: cast (stretched away from light) + contact (dark, under feet). lift shrinks/lightens. */
export function groundShadow(ctx: Ctx, x: number, y: number, w: number, h: number, env: Env, lift = 0, a = 0.3) {
  const k = clamp(1 - lift / 260, 0.35, 1);
  ctx.save();
  ctx.fillStyle = `rgba(40,20,70,${a * k})`;
  ctx.beginPath();
  ctx.ellipse(x + env.ld * h * env.sunH * 0.45, y, (w + h * env.sunH * 0.35) * k, 15 * k + 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(30,12,55,${0.38 * k})`;
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.75 * k, 10 * k + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** dust / ambient particles drifting with a single scene wind */
export function motes(ctx: Ctx, t: number, x0: number, x1: number, y0: number, y1: number, n: number, seed: number, wind: number, col = "rgba(255,235,190,0.55)", size = 6) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const sp = 0.4 + rnd(seed, i) * 0.9;
    const px = x0 + fract(rnd(seed, i + 40) + (t * wind * sp * 0.05) / ((x1 - x0) / 500)) * (x1 - x0);
    const py = y0 + (y1 - y0) * fract(rnd(seed, i + 80) - t * 0.03 * sp) + Math.sin(t * 1.3 * sp + i) * 14;
    ctx.beginPath();
    ctx.arc(px, py, size * (0.5 + rnd(seed, i + 9)), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** colour wash / mood grading over the whole frame */
export function grade(ctx: Ctx, color: string, a: number, mode: GlobalCompositeOperation = "source-over") {
  if (a <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = a;
  ctx.fillStyle = color;
  ctx.fillRect(-200, -200, W + 400, H + 400);
  ctx.restore();
}

/** simple wrapped text for canvas (space separated) */
export function wrapLines(ctx: Ctx, s: string, maxW: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** camera: applies centre-zoom + pan + shake. parallax layer helper */
export interface Cam {
  x: number;
  y: number;
  z: number;
  shake?: number;
  roll?: number;
}
export function camBegin(ctx: Ctx, c: Cam, t: number) {
  ctx.save();
  const sh = c.shake ?? 0;
  const sx = sh ? Math.sin(t * 91) * sh + Math.sin(t * 57) * sh * 0.5 : 0;
  const sy = sh ? Math.cos(t * 83) * sh : 0;
  ctx.translate(W / 2 + sx, H / 2 + sy);
  if (c.roll) ctx.rotate(c.roll);
  ctx.scale(c.z, c.z);
  ctx.translate(-W / 2 - c.x, -H / 2 - c.y);
}
export function layer(ctx: Ctx, c: Cam, par: number, fn: () => void) {
  ctx.save();
  ctx.translate(c.x * (1 - par), c.y * (1 - par) * 0.6);
  fn();
  ctx.restore();
}
