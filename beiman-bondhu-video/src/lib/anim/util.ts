// Small deterministic canvas/vector toolkit used by the supplied film modules.
// Reconstructed for offline rendering from the API surface imported by those modules.
export const TAU = Math.PI * 2;
export const OUTLINE = "#1b1226";
export const BN_FONT = '"Noto Sans Bengali", "Nirmala UI", sans-serif';
export const LIGHT = { x: -0.6, y: -0.8 };

export function setLight(x: number, y: number) {
  LIGHT.x = x;
  LIGHT.y = y;
}

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const fract = (v: number) => v - Math.floor(v);
export function hash(n: number) {
  return fract(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
}
export function smooth(t: number) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export function ellipseP(cx: number, cy: number, rx: number, ry: number) {
  const p = new Path2D();
  p.ellipse(cx, cy, Math.max(0.001, rx), Math.max(0.001, ry), 0, 0, TAU);
  return p;
}

export function rectP(x: number, y: number, w: number, h: number, r = 0) {
  const p = new Path2D();
  const rr = Math.max(0, Math.min(Math.abs(r), Math.abs(w) / 2, Math.abs(h) / 2));
  if (!rr) p.rect(x, y, w, h);
  else p.roundRect(x, y, w, h, rr);
  return p;
}

export function polyP(points: number[][]) {
  const p = new Path2D();
  if (!points.length) return p;
  p.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) p.lineTo(points[i][0], points[i][1]);
  p.closePath();
  return p;
}

export function capsuleP(x1: number, y1: number, x2: number, y2: number, r1: number, r2 = r1) {
  const p = new Path2D();
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = -Math.sin(a);
  const ny = Math.cos(a);
  p.moveTo(x1 + nx * r1, y1 + ny * r1);
  p.lineTo(x2 + nx * r2, y2 + ny * r2);
  p.arc(x2, y2, Math.max(0.001, r2), a + Math.PI / 2, a - Math.PI / 2, true);
  p.lineTo(x1 - nx * r1, y1 - ny * r1);
  p.arc(x1, y1, Math.max(0.001, r1), a - Math.PI / 2, a + Math.PI / 2, true);
  p.closePath();
  return p;
}

type RGBA = [number, number, number, number];
function color(c: string): RGBA {
  const s = c.trim();
  if (s[0] === "#") {
    const h = s.slice(1);
    const n = (x: string) => parseInt(x, 16);
    if (h.length === 3 || h.length === 4) {
      return [n(h[0] + h[0]), n(h[1] + h[1]), n(h[2] + h[2]), h.length === 4 ? n(h[3] + h[3]) / 255 : 1];
    }
    if (h.length === 6 || h.length === 8) {
      return [n(h.slice(0, 2)), n(h.slice(2, 4)), n(h.slice(4, 6)), h.length === 8 ? n(h.slice(6, 8)) / 255 : 1];
    }
  }
  const m = s.match(/rgba?\(([^)]+)\)/i);
  if (m) {
    const q = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return [q[0] || 0, q[1] || 0, q[2] || 0, q.length > 3 ? q[3] : 1];
  }
  return [0, 0, 0, 1];
}
const css = (c: RGBA) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3]})`;
export function shade(c: string, f: number) {
  const q = color(c);
  return css([clamp(q[0] * f, 0, 255), clamp(q[1] * f, 0, 255), clamp(q[2] * f, 0, 255), q[3]]);
}
export function mix(a: string, b: string, t: number) {
  const x = color(a);
  const y = color(b);
  const k = clamp(t);
  return css([
    lerp(x[0], y[0], k), lerp(x[1], y[1], k), lerp(x[2], y[2], k), lerp(x[3], y[3], k),
  ]);
}

export interface CelOpts {
  depth?: number;
  lw?: number;
  noStroke?: boolean;
  noShade?: boolean;
}

/** Cel-shaded path with a light-directed offset shadow and restrained inner shade. */
export function cel(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  fill: string,
  shadow: string | null,
  opts: CelOpts = {},
) {
  const depth = opts.depth ?? 0;
  if (shadow && depth > 0) {
    ctx.save();
    ctx.translate(-LIGHT.x * depth, -LIGHT.y * depth);
    ctx.fillStyle = shadow;
    ctx.fill(path);
    ctx.restore();
  }
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (shadow && !opts.noShade) {
    ctx.save();
    ctx.clip(path);
    const b = ctx.canvas.width ? [-ctx.canvas.width, -ctx.canvas.height, ctx.canvas.width * 2, ctx.canvas.height * 2] : [0, 0, 1, 1];
    const g = ctx.createLinearGradient(-300 * LIGHT.x, -300 * LIGHT.y, 300 * LIGHT.x, 300 * LIGHT.y);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.52, "rgba(255,255,255,0)");
    g.addColorStop(1, shadow);
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = g;
    ctx.fillRect(b[0], b[1], b[2], b[3]);
    ctx.restore();
  }
  if (!opts.noStroke) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = opts.lw ?? 5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke(path);
  }
}

export function flat(ctx: CanvasRenderingContext2D, path: Path2D, fill: string, stroke = true, lw = 4) {
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (stroke) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke(path);
  }
}