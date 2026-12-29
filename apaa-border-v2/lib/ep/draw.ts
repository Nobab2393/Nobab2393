import { rgba } from "./math";

export type Ctx = CanvasRenderingContext2D;
export const INK = "#1b1424";

/** one declared main light per scene: vector pointing FROM the object TOWARD the light (world space) */
let LIGHT = { x: -0.55, y: -0.83 };
export function setLight(x: number, y: number) {
  const l = Math.hypot(x, y) || 1;
  LIGHT = { x: x / l, y: y / l };
}
export function getLight() {
  return LIGHT;
}

/** silhouette mode: everything flat one colour (used for animated cast shadows on walls) */
let SIL: string | null = null;
export function setSilhouette(c: string | null) {
  SIL = c;
}
export function isSil() {
  return SIL !== null;
}

/** light direction expressed in the *current* local transform */
export function localLight(ctx: Ctx) {
  const m = ctx.getTransform();
  const det = m.a * m.d - m.b * m.c || 1;
  const ia = m.d / det;
  const ib = -m.b / det;
  const ic = -m.c / det;
  const id = m.a / det;
  const lx = ia * LIGHT.x + ic * LIGHT.y;
  const ly = ib * LIGHT.x + id * LIGHT.y;
  const l = Math.hypot(lx, ly) || 1;
  return { x: lx / l, y: ly / l };
}

export type Trace = (c: Ctx) => void;

/**
 * Cel shape: flat fill + ONE hard-edged shadow shape (on the side facing away from the light) + ink outline.
 * Shadow direction is derived from the current transform, so it sweeps correctly as limbs rotate.
 */
export function cel(
  ctx: Ctx,
  trace: Trace,
  fill: string,
  shadow: string | null,
  line = 5,
  depth = 12,
  ink = INK
) {
  if (SIL) {
    ctx.beginPath();
    trace(ctx);
    ctx.fillStyle = SIL;
    ctx.fill();
    return;
  }
  ctx.beginPath();
  trace(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  if (shadow && depth > 0) {
    ctx.save();
    ctx.beginPath();
    trace(ctx);
    ctx.clip();
    const l = localLight(ctx);
    ctx.translate(l.x * depth, l.y * depth);
    ctx.beginPath();
    ctx.rect(-4000, -4000, 8000, 8000);
    trace(ctx);
    ctx.fillStyle = shadow;
    ctx.fill("evenodd");
    ctx.restore();
  }
  if (line > 0) {
    ctx.beginPath();
    trace(ctx);
    ctx.lineWidth = line;
    ctx.strokeStyle = ink;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

/** plain flat shape (no shadow / outline) honouring silhouette mode */
export function flat(ctx: Ctx, trace: Trace, fill: string) {
  ctx.beginPath();
  trace(ctx);
  ctx.fillStyle = SIL ?? fill;
  ctx.fill();
}

export function stroke(ctx: Ctx, trace: Trace, color: string, w: number, cap: CanvasLineCap = "round") {
  if (SIL) return;
  ctx.beginPath();
  trace(ctx);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = cap;
  ctx.lineJoin = "round";
  ctx.stroke();
}

export function capsule(c: Ctx, x1: number, y1: number, x2: number, y2: number, r1: number, r2 = r1) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  c.moveTo(x1 + Math.cos(a + Math.PI / 2) * r1, y1 + Math.sin(a + Math.PI / 2) * r1);
  c.arc(x1, y1, r1, a + Math.PI / 2, a + Math.PI * 1.5, false);
  c.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2, false);
  c.closePath();
}
export function ell(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
  c.closePath();
}
export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}
export function poly(c: Ctx, pts: number[][]) {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
}

/** soft-edged-but-still-cel contact shadow on the ground */
export function contactShadow(ctx: Ctx, x: number, y: number, w: number, strength = 0.35, h = 0.28) {
  if (isSil()) return;
  ctx.save();
  ctx.fillStyle = `rgba(20,10,50,${strength})`;
  ctx.beginPath();
  ctx.ellipse(x, y, w, w * h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** cast shadow of a standing thing: skewed ellipse along ground following light x-direction */
export function castShadow(ctx: Ctx, x: number, y: number, w: number, height: number, alpha = 0.28) {
  if (isSil()) return;
  const L = getLight();
  const dir = -L.x; // shadow falls away from light
  const len = Math.min(1.8, Math.abs(L.x / (-L.y || 0.5))) * height * 0.9;
  ctx.save();
  ctx.fillStyle = `rgba(20,10,50,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x + (dir >= 0 ? 1 : -1) * len * 0.5, y, w + len * 0.5, w * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function band(ctx: Ctx, y0: number, y1: number, w: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, y0, w, y1 - y0);
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, a = 0.3) {
  ctx.save();
  ctx.fillStyle = rgba(color, a);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(color, a * 0.7);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** subtle text with outline */
export function outlinedText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  fill: string,
  stroke = INK,
  lw = 8
) {
  ctx.lineJoin = "round";
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}
