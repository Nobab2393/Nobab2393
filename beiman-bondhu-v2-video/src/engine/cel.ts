// Cel-shading primitives: flat fill + ONE hard-edged shadow shape per surface, drawn from the scene's single light.
import { Ctx, mix } from "./util";
import { Look, V2 } from "./types";

let SHADOW_MODE = false;
export const setShadowMode = (b: boolean) => {
  SHADOW_MODE = b;
};
export const inShadowMode = () => SHADOW_MODE;

let SHADOW_COL = "#000";
export const setShadowColour = (c: string) => {
  SHADOW_COL = c;
};

/** Light direction expressed in the current local coordinate frame (unit vector toward the light). */
export function lightLocal(ctx: Ctx, L: Look): V2 {
  const m = ctx.getTransform();
  const det = m.a * m.d - m.b * m.c || 1;
  const ia = m.d / det;
  const ib = -m.b / det;
  const ic = -m.c / det;
  const id = m.a / det;
  const x = ia * L.lx + ic * L.ly;
  const y = ib * L.lx + id * L.ly;
  const n = Math.hypot(x, y) || 1;
  return { x: x / n, y: y / n };
}

export const litOf = (L: Look, base: string) => mix(base, L.tint, L.tintAmt);
export const shadOf = (L: Look, base: string) => mix(mix(base, L.tint, L.tintAmt * 0.6), L.shade, L.shadeAmt);

export type PathFn = (c: Ctx) => void;

/** Ink outline only (used first for limb chains so joints do not show seams). */
export function inkOnly(ctx: Ctx, L: Look, p: PathFn, lw: number) {
  if (SHADOW_MODE) return;
  p(ctx);
  ctx.strokeStyle = L.ink;
  ctx.lineWidth = lw * 2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

/** Flat colour + a single hard shadow shape on the side facing away from the light. */
export function cel(ctx: Ctx, L: Look, p: PathFn, base: string, size: number, o?: { ink?: number; k?: number; flat?: boolean }) {
  if (SHADOW_MODE) {
    p(ctx);
    ctx.fillStyle = SHADOW_COL;
    ctx.fill();
    return;
  }
  const lit = litOf(L, base);
  if (o?.flat) {
    p(ctx);
    ctx.fillStyle = lit;
    ctx.fill();
  } else {
    p(ctx);
    ctx.fillStyle = shadOf(L, base);
    ctx.fill();
    ctx.save();
    p(ctx);
    ctx.clip();
    const v = lightLocal(ctx, L);
    const d = size * (o?.k ?? 0.26);
    ctx.translate(v.x * d, v.y * d);
    p(ctx);
    ctx.fillStyle = lit;
    ctx.fill();
    ctx.restore();
  }
  if (o?.ink !== 0) {
    p(ctx);
    ctx.strokeStyle = L.ink;
    ctx.lineWidth = o?.ink ?? 3.4;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

/** Tapered capsule between two points. */
export function capsule(ax: number, ay: number, bx: number, by: number, wa: number, wb: number): PathFn {
  return (c) => {
    const th = Math.atan2(by - ay, bx - ax);
    c.beginPath();
    c.arc(ax, ay, wa / 2, th + Math.PI / 2, th + (3 * Math.PI) / 2);
    c.arc(bx, by, wb / 2, th - Math.PI / 2, th + Math.PI / 2);
    c.closePath();
  };
}

/** Two-bone IK. Returns elbow/knee + end point, never stretching past the limb length. */
export function ik2(sx: number, sy: number, tx: number, ty: number, l1: number, l2: number, pole: V2) {
  let dx = tx - sx;
  let dy = ty - sy;
  let d = Math.hypot(dx, dy) || 0.001;
  const maxD = (l1 + l2) * 0.998;
  const minD = Math.abs(l1 - l2) + 2;
  const dd = Math.min(maxD, Math.max(minD, d));
  dx = (dx / d) * dd;
  dy = (dy / d) * dd;
  d = dd;
  const base = Math.atan2(dy, dx);
  const cosA = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const a = Math.acos(cosA);
  const e1 = { x: sx + Math.cos(base + a) * l1, y: sy + Math.sin(base + a) * l1 };
  const e2 = { x: sx + Math.cos(base - a) * l1, y: sy + Math.sin(base - a) * l1 };
  const s1 = (e1.x - sx) * pole.x + (e1.y - sy) * pole.y;
  const s2 = (e2.x - sx) * pole.x + (e2.y - sy) * pole.y;
  const e = s1 >= s2 ? e1 : e2;
  return { ex: e.x, ey: e.y, hx: sx + dx, hy: sy + dy };
}
