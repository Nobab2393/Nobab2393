import { Light, Pose, CharDef, lerp, smooth, clamp } from "./core";
import { computeRig, drawCharacter, drawContact, drawShadows, toWorld } from "./rig";

export interface Env { t: number; light: Light; wind: number; shadowCol: string; sx?: number }
export type PoseFn = (t: number) => Pose;

export function actorDraw(ctx: CanvasRenderingContext2D, def: CharDef, fn: PoseFn, t: number, env: Env, o: { blinks?: number[]; shadow?: boolean; view?: "front" | "back" } = {}) {
  const p = fn(t), q = fn(t - 0.06);
  const hp = toWorld(p, computeRig(p).head), hq = toWorld(q, computeRig(q).head);
  const vx = (hp.x - hq.x) / 0.06, vy = (hp.y - hq.y) / 0.06;
  if (o.shadow !== false) { drawShadows(ctx, p, env.shadowCol, env.sx ?? 0.28); drawContact(ctx, p); }
  drawCharacter(ctx, def, p, { t, light: env.light, vx, vy, wind: env.wind, blinks: o.blinks, view: o.view });
  return p;
}
export function armFK(p: Pose, i: 0 | 1, a: number, b: number, w: number) {
  p.arms[i] = { a: lerp(p.arms[i].a, a, w), b: lerp(p.arms[i].b, b, w) };
}
/** blend an arm toward a character-local target (y down) using IK */
export function armIK(p: Pose, i: 0 | 1, tx: number, tyDown: number, k: number, bend = -1) {
  if (k <= 0.001) return;
  const h = computeRig(p).hands[i];
  p.arms[i] = { a: p.arms[i].a, b: p.arms[i].b, ik: { x: lerp(h.x, tx, k), y: -lerp(h.y, tyDown, k), bend } };
}
export const headOf = (p: Pose) => computeRig(p).head;
export const env2 = (w: number, a: number, b: number) => clamp((w - a) / (b - a), 0, 1);
export const seg = (t: number, t0: number, t1: number, r = 0.18) => smooth((t - t0) / r) * smooth((t1 - t) / r);
export { smooth };
