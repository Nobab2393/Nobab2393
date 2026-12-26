// Cel-shading primitives. ONE hard-edged shadow crescent per surface, bold outlines, flat fills.
import { TAU } from "./util";

export type Ctx = CanvasRenderingContext2D;

export const STYLE = {
  ol: "#24140f",
  lw: 6,
  /** unit vector pointing TOWARD the single scene light (sun, upper-left) */
  L: [-0.66, -0.75] as [number, number],
  /** light vector in the local (rotated) frame */
  Ll: [-0.66, -0.75] as [number, number],
  sil: false,
  silCol: "#c4a06c",
};

export function setLocalLight(rot: number) {
  const c = Math.cos(-rot);
  const s = Math.sin(-rot);
  STYLE.Ll = [STYLE.L[0] * c - STYLE.L[1] * s, STYLE.L[0] * s + STYLE.L[1] * c];
}

export function cel(
  ctx: Ctx,
  path: () => void,
  base: string,
  shade: string | null,
  off = 10,
  lw: number = STYLE.lw,
  stroke = true
) {
  if (STYLE.sil) {
    ctx.beginPath();
    path();
    ctx.fillStyle = STYLE.silCol;
    ctx.fill();
    return;
  }
  ctx.beginPath();
  path();
  ctx.fillStyle = shade ?? base;
  ctx.fill();
  if (shade && off > 0) {
    ctx.save();
    ctx.beginPath();
    path();
    ctx.clip();
    ctx.translate(STYLE.Ll[0] * off, STYLE.Ll[1] * off);
    ctx.beginPath();
    path();
    ctx.fillStyle = base;
    ctx.fill();
    ctx.restore();
  }
  if (stroke && lw > 0) {
    ctx.beginPath();
    path();
    ctx.lineWidth = lw;
    ctx.strokeStyle = STYLE.ol;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

/** tapered capsule between two points (no beginPath) */
export function capsule(ctx: Ctx, ax: number, ay: number, bx: number, by: number, r0: number, r1: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.hypot(dx, dy);
  if (d < Math.abs(r0 - r1) + 0.5) {
    const big = r0 > r1 ? [ax, ay, r0] : [bx, by, r1];
    ctx.arc(big[0], big[1], big[2], 0, TAU);
    return;
  }
  const th = Math.atan2(dy, dx);
  const al = Math.acos((r0 - r1) / d);
  ctx.arc(ax, ay, r0, th + al, th + TAU - al, false);
  ctx.arc(bx, by, r1, th - al, th + al, false);
  ctx.closePath();
}

export function ell(ctx: Ctx, x: number, y: number, rx: number, ry: number, r = 0) {
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), r, 0, TAU);
  ctx.closePath();
}

export function poly(ctx: Ctx, pts: number[][]) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

/** smooth closed (or open) curve through points (Catmull-Rom -> bezier) */
export function smoothPath(ctx: Ctx, pts: number[][], closed = true, k = 1 / 6) {
  const n = pts.length;
  ctx.moveTo(pts[0][0], pts[0][1]);
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = closed ? pts[(i + 2) % n] : pts[Math.min(n - 1, i + 2)];
    ctx.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) * k,
      p1[1] + (p2[1] - p0[1]) * k,
      p2[0] - (p3[0] - p1[0]) * k,
      p2[1] - (p3[1] - p1[1]) * k,
      p2[0],
      p2[1]
    );
  }
  if (closed) ctx.closePath();
}

export function line(ctx: Ctx, pts: number[][], w: number, col = STYLE.ol, cap: CanvasLineCap = "round") {
  if (STYLE.sil) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineWidth = w;
  ctx.strokeStyle = col;
  ctx.lineCap = cap;
  ctx.lineJoin = "round";
  ctx.stroke();
}

export function outlinedText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  stroke = "#150a0a",
  align: CanvasTextAlign = "center",
  weight = 800,
  lwMul = 0.2
) {
  ctx.font = `${weight} ${size}px "Baloo Da 2", "Noto Sans Bengali", "Noto Sans", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * lwMul;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function mixCol(a: string, b: string, t: number): string {
  const pa = parse(a);
  const pb = parse(b);
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t);
  return `rgb(${r},${g},${bl})`;
}
function parse(c: string): number[] {
  if (c.startsWith("#")) {
    const h = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const m = c.match(/\d+(\.\d+)?/g);
  return m ? [Number(m[0]), Number(m[1]), Number(m[2])] : [0, 0, 0];
}
