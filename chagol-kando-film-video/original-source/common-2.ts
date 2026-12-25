// Shared shot helpers + the face-acting tracks of every principal character (global film time).
import { Ctx, W, H, Cam, camBegin, clamp, lerp, rrect, OUT, MARKET_ENV, INDOOR_ENV, Env, kf, sstep, text } from "./core";
import { makeFace, makeGoatFace, Face, GFace } from "./face";
import { Pose, Foot, ArmCmd } from "./human";
import { TL, DIALOGUE, VO_BLOCKS } from "./script";

export const E: Env = MARKET_ENV;
export const IN: Env = INDOOR_ENV;
export const [D1, D2] = DIALOGUE;
export const { hook: VH, vo2: V2, vo3: V3, vo4: V4, vo5: V5, vo6: V6 } = VO_BLOCKS;
export type Shot = (ctx: Ctx, t: number, g: number) => void;

export function withCam(ctx: Ctx, cam: Cam, g: number, fn: () => void) {
  camBegin(ctx, cam, g);
  fn();
  ctx.restore();
}
export function panel(ctx: Ctx, x: number, y: number, w: number, h: number, fn: () => void) {
  ctx.save();
  rrect(ctx, x, y, w, h, 34);
  ctx.clip();
  ctx.translate(x, y);
  fn();
  ctx.restore();
  rrect(ctx, x, y, w, h, 34);
  ctx.lineWidth = 8;
  ctx.strokeStyle = OUT;
  ctx.stroke();
}
const BN = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export const bn = (n: number | string) => String(n).replace(/\d/g, (d) => BN[+d]);
export const bnComma = (n: number) => bn(Math.round(n).toLocaleString("en-IN"));

function mixF(a: Pose[Extract<keyof Pose, string>], b: Pose[Extract<keyof Pose, string>], w: number) {
  void a;
  void b;
  void w;
}
void mixF;
const lf = (a: Foot | undefined, b: Foot | undefined, w: number): Foot | undefined => {
  if (!a || !b) return w < 0.5 ? a : b;
  return { x: lerp(a.x, b.x, w), lift: lerp(a.lift, b.lift, w), ang: lerp(a.ang ?? 0, b.ang ?? 0, w) };
};
const la = (a: ArmCmd | undefined, b: ArmCmd | undefined, w: number): ArmCmd | undefined => {
  if (a?.a && b?.a) return { a: [lerp(a.a[0], b.a[0], w), lerp(a.a[1], b.a[1], w)], hand: w < 0.5 ? a.hand : b.hand };
  return w < 0.5 ? a : b;
};
/** smoothly blend two poses (gait <-> idle etc.) so nothing pops */
export function mixPose(a: Partial<Pose>, b: Partial<Pose>, w: number): Partial<Pose> {
  const n = (x?: number, y?: number) => lerp(x ?? 0, y ?? 0, w);
  return {
    ...(w < 0.5 ? a : b),
    fA: lf(a.fA, b.fA, w), fB: lf(a.fB, b.fB, w), A: la(a.A, b.A, w), B: la(a.B, b.B, w),
    hipDrop: n(a.hipDrop, b.hipDrop), lean: n(a.lean, b.lean), turn: n(a.turn, b.turn), tilt: n(a.tilt, b.tilt),
    nod: n(a.nod, b.nod), hip: n(a.hip, b.hip), lift: n(a.lift, b.lift),
  };
}

// ---------------------------------------------------------------- faces
const SP1 = [{ t0: D1.t0, t1: D1.t1, text: D1.text, energy: D1.energy }];
const SP2 = [{ t0: D2.t0, t1: D2.t1, text: D2.text, energy: D2.energy }];
const T = TL;
export const ifatFace = makeFace(
  [
    [0, "proud:8"],
    [T.hook[0] + 1.0, "proud:9+joy:2", 0.5],
    [T.b1[0] + 2.2, "joy:6+proud:5", 0.4],
    [T.b1[0] + 3.1, "confused:6+shock:3", 0.12],
    [T.b1[0] + 3.7, "polite:6+proud:3", 0.4],
    [T.b2[0], "joy:6+proud:3"],
    [T.b3[0] + 0.25, "smirk:6+proud:6", 0.3],
    [D1.t0 - 0.05, "proud:10+joy:4", 0.15],
    [D1.t1, "greed:4+proud:9+joy:4", 0.3],
    [T.b4[0] + 0.4, "determined:3+joy:4", 0.3],
    [T.b4[0] + 2.4, "joy:8+proud:5", 0.3],
    [V2[3].t0, "confused:4+proud:3", 0.4],
    [V2[4].t0, "worry:3+confused:3", 0.4],
    [T.o3[0], "polite:6+proud:3", 0.2],
    [T.o3[0] + 0.7, "worry:4+polite:3", 0.5],
    [T.o3[0] + 1.4, "fear:6+melt:4", 0.6],
    [T.o3[0] + 2.2, "melt:10+fear:5", 0.7],
    [T.cry[0], "shock:7", 0.2],
    [T.cry[0] + 1.3, "sad:6+shock:2", 0.9],
    [T.cry[0] + 3.5, "sad:8+shame:3", 1.2],
    [T.cry[0] + 5.5, "cry:6+shame:3", 1.3],
    [T.cry[0] + 8.0, "cry:9", 1.5],
    [T.f4[0], "shame:6+sad:5", 0.6],
    [T.f4[0] + 3.0, "sad:7+worry:3", 0.8],
    [T.f4[0] + 5.2, "cry:4+shame:5", 0.8],
  ],
  { seed: 3, habit: { browR: 0.1, smirk: 0.12 }, speech: SP1, extraBlinks: [T.b1[0] + 3.3, D1.t1 + 0.2, T.cry[0] + 0.4, T.cry[0] + 3.4] }
);
export const motiurFace = makeFace(
  [
    [0, "determined:3"],
    [T.o4[0], "bored:3+suspicion:2", 0.3],
    [T.o4[0] + 1.2, "suspicion:5+worry:2", 0.5],
    [T.o4[0] + 2.6, "determined:5+anger:2", 0.6],
    [T.r1[0], "determined:6", 0.4],
    [T.sil[0], "determined:7+suspicion:2", 0.5],
    [T.r2[0], "anger:3+determined:7", 0.25],
    [D2.t0 - 0.03, "shame:4", 0.06],
    [D2.t0 + 0.08, "anger:7+determined:3", 0.1],
    [D2.t1 + 0.1, "determined:6+shame:2", 0.4],
    [T.r3[0] + 1.0, "determined:5+worry:3", 0.8],
    [T.f1b[0], "sad:5+shame:5", 0.7],
    [T.f1b[0] + 3.4, "sad:6+shame:3", 0.6],
  ],
  { seed: 8, habit: { browL: 0.06, smile: -0.05 }, speech: SP2, extraBlinks: [D2.t0 - 0.1, D2.t1 + 0.15] }
);
export const goatFace = makeGoatFace(
  [
    [0, "deadpan"],
    [1.4, "judge:6"],
    [T.b1[0] + 2.8, "annoyed"],
    [T.b1[0] + 3.8, "deadpan"],
    [V2[4].t1 - 0.2, "judge"],
    [VH[2].t0, "chew"],
    [T.b3[1] - 2.0, "judge:5"],
    [T.b4[1] - 1.5, "smug:8"],
    [T.r3b[0], "chew"],
    [T.r3b[0] + 0.5, "shock"],
    [T.r3b[0] + 1.9, "deadpan"],
    [T.f3[0] + 2.2, "chew+lid=0.5"],
    [T.f3[1] - 1.5, "deadpan"],
    [T.e1[0], "deadpan"],
    [T.e1[0] + 1.2, "judge:4"],
    [T.e2[0] + 0.6, "smug:10"],
  ],
  5,
  [1.7, T.e1[0] + 0.9, T.e2[0] + 0.2]
);
export type { Face, GFace };
export const sk = (a: number, b: number, t: number) => sstep((t - a) / (b - a));
export { W, H, kf, clamp, text };
