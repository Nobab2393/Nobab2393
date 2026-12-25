import { clamp, sstep, rnd } from "../math";
import { drawPerson, withIdle, gait, lerpPose, P, type Ctx, type Light, type Pose, type PersonSpec, type Joints, type GaitOpts } from "../person";
import { finishFace, speak, visemeAt, type Face, type VisTrack } from "../face";
import type { SfxEv, VOCue } from "../engine";
import { H, W, bands } from "../world";

export interface ActorO {
  x: number; gy: number; facing: 1 | -1; t: number; seed: number; scale?: number;
  pose: (t: number) => Pose; face: (t: number) => Face;
  idle?: number; vel?: number; light?: Light; dlg?: VisTrack | null; emo?: number; blinks?: number[];
  handR?: (c: Ctx, x: number, y: number, a: number) => void;
  handL?: (c: Ctx, x: number, y: number, a: number) => void;
  lensFx?: (c: Ctx, r: number) => void; view?: "anim" | "front" | "back" | "side"; alpha?: number; wind?: number;
}
export function person(c: Ctx, S: PersonSpec, o: ActorO): Joints {
  const idle = o.idle ?? 1;
  const pose = withIdle(o.pose(o.t), o.t, o.seed, idle);
  const prev = withIdle(o.pose(o.t - 0.08), o.t - 0.08, o.seed, idle);
  let f = o.face(o.t);
  f = speak(f, visemeAt(o.dlg ?? null, o.t), o.emo ?? 0.3);
  f = finishFace(f, o.t, { seed: o.seed, asym: S.asym, forceBlink: o.blinks });
  return drawPerson(c, S, {
    x: o.x, ground: o.gy, facing: o.facing, pose, prev, face: f, t: o.t, scale: o.scale, vel: o.vel, light: o.light,
    seed: o.seed, handR: o.handR, handL: o.handL, lensFx: o.lensFx, view: o.view, alpha: o.alpha, wind: o.wind,
  });
}

/** x position moving from x0x1 between t0 and t1 with eased start/stop */
export function moveX(t: number, t0: number, t1: number, x0: number, x1: number, ease = true) {
  const k = clamp((t - t0) / (t1 - t0));
  return x0 + (x1 - x0) * (ease ? sstep(k) * 0.35 + k * 0.65 : k);
}
/** foot-planted walking: gait distance follows the real travelled distance; blends to standing when stopped */
export function walkPose(xf: (t: number) => number, t: number, x0: number, o: GaitOpts = {}, base: Pose = P()): Pose {
  const v = Math.abs(xf(t) - xf(t - 0.05)) / 0.05;
  const k = sstep(v / 70);
  const dist = Math.abs(xf(t) - x0);
  return lerpPose(base, gait(dist, o), k);
}
export function velOf(xf: (t: number) => number, t: number) { return (xf(t) - xf(t - 0.05)) / 0.05; }

export function vo(t: number, text: string): VOCue { return { t, text }; }
export function steps(t0: number, t1: number, every: number, type = "step", vol = 1): SfxEv[] {
  const r: SfxEv[] = [];
  for (let t = t0; t < t1; t += every) r.push({ t, type, vol });
  return r;
}
export function groundBands(c: Ctx, y: number, cols: string[], x0 = -500, x1 = W + 500) {
  bands(c, y, H + 200, cols, x0, x1);
}
export const wob = (t: number, f: number, a: number, ph = 0) => Math.sin(t * f + ph) * a;
export { rnd };
