import { mix } from "./math";

export type Ctx = CanvasRenderingContext2D;
export type PathFn = (c: Ctx) => void;
export const INK = "#1c1426";

export const shade = (c: string, k = 0.3) => mix(c, "#3a2458", k);
export const skinShade = (c: string) => mix(c, "#8a2f45", 0.28);
export const lite = (c: string, k = 0.3) => mix(c, "#fff4d6", k);

/** closed smooth curve through points (Catmull-Rom -> bezier). adds to current path. */
export function blob(c: Ctx, pts: [number, number][], tension = 0.5, closed = true) {
  const n = pts.length;
  if (n < 3) return;
  c.moveTo(pts[0][0], pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const q0 = closed || i > 0 ? p0 : p1;
    const q3 = closed || i + 2 < n ? p3 : p2;
    const t = tension / 3;
    c.bezierCurveTo(
      p1[0] + (p2[0] - q0[0]) * t, p1[1] + (p2[1] - q0[1]) * t,
      p2[0] - (q3[0] - p1[0]) * t, p2[1] - (q3[1] - p1[1]) * t,
      p2[0], p2[1],
    );
  }
  if (closed) c.closePath();
}

/** tapered capsule between two points */
export function capsule(c: Ctx, ax: number, ay: number, bx: number, by: number, w0: number, w1: number) {
  const phi = Math.atan2(by - ay, bx - ax);
  const nx = -Math.sin(phi);
  const ny = Math.cos(phi);
  c.moveTo(ax + nx * w0, ay + ny * w0);
  c.lineTo(bx + nx * w1, by + ny * w1);
  c.arc(bx, by, w1, phi + Math.PI / 2, phi - Math.PI / 2, true);
  c.lineTo(ax - nx * w0, ay - ny * w0);
  c.arc(ax, ay, w0, phi - Math.PI / 2, phi + Math.PI / 2, true);
  c.closePath();
}

export interface CelOpts {
  lv: { x: number; y: number }; // light vector in local space (unit, toward light)
  depth?: number;
  lw?: number;
  noStroke?: boolean;
  noShade?: boolean;
  alpha?: number;
}

/** flat fill + ONE hard shadow shape (cast away from the light) + bold outline */
export function cel(c: Ctx, path: PathFn, fill: string, shadow: string, o: CelOpts) {
  const lw = o.lw ?? 5;
  c.beginPath();
  path(c);
  c.fillStyle = fill;
  c.fill();
  if (!o.noShade) {
    const d = o.depth ?? 13;
    c.save();
    c.beginPath();
    path(c);
    c.clip();
    c.beginPath();
    c.rect(-4000, -4000, 8000, 8000);
    c.save();
    c.translate(o.lv.x * d, o.lv.y * d);
    path(c);
    c.restore();
    c.fillStyle = shadow;
    c.fill("evenodd");
    c.restore();
  }
  if (!o.noStroke) {
    c.beginPath();
    path(c);
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.stroke();
  }
}

export function line(c: Ctx, pts: [number, number][], w: number, col = INK, smoothCurve = false) {
  c.beginPath();
  if (smoothCurve) blob(c, pts, 0.5, false);
  else {
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  }
  c.lineWidth = w;
  c.strokeStyle = col;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
}

export function ell(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
}

export function fillShape(c: Ctx, path: PathFn, fill: string, stroke = true, lw = 4, alpha = 1) {
  c.save();
  c.globalAlpha *= alpha;
  c.beginPath();
  path(c);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = lw;
    c.strokeStyle = INK;
    c.lineJoin = "round";
    c.stroke();
  }
  c.restore();
}

export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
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
