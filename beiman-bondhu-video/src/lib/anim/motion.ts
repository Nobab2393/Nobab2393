import {
  CharDef, DrawX, Hand, P, Pose, drawCharacter, mixPose, overlay, solve,
} from "./character";
import { ExprKey, NO_MOUTH, Phrase, blinkAt, exprAt, speakingNow } from "./face";
import { clamp, lerp, smooth } from "./util";

export type Mood = "normal" | "sad" | "angry" | "strut" | "sneak";

// ----------------------------------------------------------------------------------
// base poses
// ----------------------------------------------------------------------------------
export function idlePose(t: number, seed = 0, o: Partial<Pose> = {}): Pose {
  const b = Math.sin(t * 2.2 + seed);
  const w = Math.sin(t * 0.55 + seed * 1.7);
  return P({
    sway: w * 4, breath: b, lean: 0.01 + 0.006 * b, squash: 1 + 0.007 * b,
    thL: 0.03 + w * 0.025, thR: -0.03 + w * 0.02, knL: 0.02, knR: 0.02,
    shL: 0.1 + 0.02 * b, shR: -0.1 - 0.02 * b, elL: 0.25 + 0.03 * b, elR: 0.25 + 0.03 * b,
    headTilt: 0.03 * Math.sin(t * 0.6 + seed), headNod: 1.5 * b, headTurn: 0.2 * Math.sin(t * 0.37 + seed),
    ...o,
  });
}

const L = 148;
const MOOD = {
  normal: { w: 6.2, arm: 0.5, lean: 0.05, knee: 0.9, el: 0.35, tilt: 0 },
  sad: { w: 4.2, arm: 0.16, lean: 0.17, knee: 0.55, el: 0.2, tilt: 0.12 },
  angry: { w: 7.4, arm: 0.75, lean: 0.14, knee: 1.1, el: 0.9, tilt: -0.05 },
  strut: { w: 5.4, arm: 0.45, lean: -0.04, knee: 0.8, el: 0.5, tilt: 0.04 },
  sneak: { w: 4.6, arm: 0.2, lean: 0.2, knee: 1.3, el: 0.6, tilt: 0 },
} as const;

export function walkPose(phi: number, A: number, mood: Mood): Pose {
  const M = MOOD[mood];
  const s = Math.sin(phi), c = Math.cos(phi);
  const swingL = -M.arm * s, swingR = M.arm * s;
  return P({
    yaw: 0.78, lean: M.lean, headTilt: M.tilt, headTurn: 0.4, breath: Math.sin(phi * 2) * 0.5,
    thL: A * s, thR: -A * s,
    knL: 0.1 + M.knee * Math.max(0, c) * (A / 0.45), knR: 0.1 + M.knee * Math.max(0, -c) * (A / 0.45),
    ftL: 0.3 * Math.max(0, s) ** 2 - 0.55 * Math.max(0, -s) ** 2,
    ftR: 0.3 * Math.max(0, -s) ** 2 - 0.55 * Math.max(0, s) ** 2,
    shL: swingL, shR: swingR,
    elL: M.el + 0.35 * Math.max(0, swingL / M.arm || 0), elR: M.el + 0.35 * Math.max(0, swingR / M.arm || 0),
    headNod: Math.abs(c) * 3, sway: s * 3,
  });
}
export function runPose(phi: number, A: number): Pose {
  const s = Math.sin(phi), c = Math.cos(phi);
  return P({
    yaw: 0.85, lean: 0.34, headTilt: -0.12, headTurn: 0.5, breath: Math.sin(phi * 2),
    thL: A * s, thR: -A * s,
    knL: 0.5 + 1.7 * Math.max(0, c), knR: 0.5 + 1.7 * Math.max(0, -c),
    ftL: -0.2 * s, ftR: 0.2 * s,
    shL: -0.95 * s, shR: 0.95 * s, elL: 1.35 + 0.3 * s, elR: 1.35 - 0.3 * s,
    handL: "fist", handR: "fist", lift: 20 * s * s, squash: 1 + 0.02 * Math.cos(phi * 2),
    headNod: Math.abs(c) * 4,
  });
}
export function sitPose(t: number, seed = 0, o: Partial<Pose> = {}): Pose {
  const b = Math.sin(t * 2.2 + seed);
  return P({
    seat: 78, thL: 1.5, knL: 1.5, thR: 1.5, knR: 1.5, ftL: 0, ftR: 0, yaw: 0.15, breath: b, squash: 1 + 0.006 * b,
    lean: 0.02, shL: 0.2, elL: 0.9, shR: -0.2, elR: -0.9 + 1.2, headTilt: 0.02 * Math.sin(t * 0.7 + seed), headNod: b,
    sway: 0, ...o,
  });
}
export function jumpPose(u: number, h: number): Pose {
  // u: 0..1 phase (0-.25 crouch,.25-.7 air,.7-1 land)
  if (u < 0.22) {
    const k = smooth(u / 0.22);
    return P({ yaw: 0.6, thL: 0.9 * k, thR: 0.9 * k, knL: 1.7 * k, knR: 1.7 * k, lean: 0.35 * k, shL: -0.9 * k, shR: -0.9 * k, elL: 0.3, elR: 0.3, squash: 1 - 0.1 * k, ftL: -0.2 * k, ftR: -0.2 * k });
  }
  if (u < 0.72) {
    const a = (u - 0.22) / 0.5;
    const up = Math.sin(a * Math.PI);
    return P({
      yaw: 0.6, lift: h * up, thL: 0.5 - 0.3 * a, thR: 0.3, knL: 1.2 - up * 0.3, knR: 1.0, lean: 0.1 + 0.1 * a,
      shL: 2.2 * up, shR: -2.2 * up, elL: 0.3, elR: -0.3, squash: 1 + 0.07 * up, handL: "open", handR: "open",
    });
  }
  const k = smooth((u - 0.72) / 0.12) * (1 - smooth((u - 0.86) / 0.14));
  return P({ yaw: 0.6, thL: 0.5 * k, thR: 0.5 * k, knL: 1.3 * k, knR: 1.3 * k, lean: 0.25 * k, squash: 1 - 0.12 * k, shL: 0.5 * k, shR: -0.5 * k, elL: 0.5, elR: 0.5 });
}

// ----------------------------------------------------------------------------------
// tracks
// ----------------------------------------------------------------------------------
export interface Seg {
  t0: number;
  t1: number;
  fn: (lt: number, t: number) => Pose;
  blend?: number;
}

export function track(segs: Seg[]): (t: number) => Pose {
  const sorted = [...segs].sort((a, b) => a.t0 - b.t0);
  return (t: number) => {
    let i = 0;
    for (let k = 0; k < sorted.length; k++) if (sorted[k].t0 <= t) i = k;
    const s = sorted[i];
    const cur = s.fn(t - s.t0, t);
    const bl = s.blend ?? 0.28;
    if (i > 0 && t - s.t0 < bl) {
      const prev = sorted[i - 1];
      const pp = prev.fn(prev.t1 - prev.t0 + (t - s.t0), t);
      // keep ground x continuous: prev continues from where it ended
      return mixPose(pp, cur, smooth((t - s.t0) / bl));
    }
    return cur;
  };
}

export interface MoveOpts {
  y: number;
  scale: number;
  mood?: Mood;
  run?: boolean;
  seed?: number;
  blend?: number;
  extra?: (lt: number, t: number) => Partial<Pose>;
}

export function walkSeg(t0: number, t1: number, x0: number, x1: number, o: MoveOpts): Seg {
  const dur = t1 - t0;
  const v = Math.abs(x1 - x0) / dur;
  const dir: 1 | -1 = x1 >= x0 ? 1 : -1;
  const mood = o.mood ?? "normal";
  let w: number, A: number;
  if (o.run) {
    w = 10;
    A = clamp(v / (L * w * o.scale * 0.9), 0.55, 1.0);
    w = v / (L * A * o.scale * 0.9);
  } else {
    w = MOOD[mood].w;
    A = clamp(v / (L * w * o.scale * 0.9), 0.3, 0.62);
    w = v / (L * A * o.scale * 0.9);
  }
  return {
    t0, t1, blend: o.blend,
    fn: (lt, tt) => {
      const phi = w * lt;
      const base = o.run ? runPose(phi, A) : walkPose(phi, A, mood);
      const ex = o.extra ? o.extra(lt, tt) : {};
      return { ...overlay(base, ex, 1), x: lerp(x0, x1, clamp(lt / dur, 0, 1)), y: o.y, scale: o.scale, facing: dir };
    },
  };
}
export function idleSeg(t0: number, t1: number, x: number, o: MoveOpts & { facing?: 1 | -1; yaw?: number; pose?: Partial<Pose> }): Seg {
  return {
    t0, t1, blend: o.blend,
    fn: (lt, t) => {
      const base = idlePose(t, o.seed ?? 0, { yaw: o.yaw ?? 0, ...(o.pose ?? {}) });
      const ex = o.extra ? o.extra(lt, t) : {};
      return { ...overlay(base, ex, 1), x, y: o.y, scale: o.scale, facing: o.facing ?? 1 };
    },
  };
}
export function sitSeg(t0: number, t1: number, x: number, o: MoveOpts & { facing?: 1 | -1; yaw?: number; pose?: Partial<Pose> }): Seg {
  return {
    t0, t1, blend: o.blend,
    fn: (lt, t) => {
      const base = sitPose(t, o.seed ?? 0, { yaw: o.yaw ?? 0.15, ...(o.pose ?? {}) });
      const ex = o.extra ? o.extra(lt, t) : {};
      return { ...overlay(base, ex, 1), x, y: o.y, scale: o.scale, facing: o.facing ?? 1 };
    },
  };
}
export function customSeg(t0: number, t1: number, fn: (lt: number, t: number) => Pose, blend?: number): Seg {
  return { t0, t1, fn, blend };
}

// ----------------------------------------------------------------------------------
// gestures (overlays)
// ----------------------------------------------------------------------------------
export interface Gest {
  t0: number;
  t1: number;
  fn: (lt: number, dur: number) => Partial<Pose>;
  inn?: number;
  out?: number;
}
export function withGestures(base: (t: number) => Pose, gs: Gest[]): (t: number) => Pose {
  return (t) => {
    let p = base(t);
    for (const g of gs) {
      if (t < g.t0 || t > g.t1) continue;
      const lt = t - g.t0, dur = g.t1 - g.t0;
      const w = smooth(lt / (g.inn ?? 0.2)) * smooth((dur - lt) / (g.out ?? 0.25));
      p = overlay(p, g.fn(lt, dur), w);
    }
    return p;
  };
}
const pulse = (lt: number, f: number) => Math.max(0, Math.sin(lt * f)) ** 2;
export const G = {
  pointCam: (lt: number): Partial<Pose> => ({ shL: 0.62 + 0.04 * Math.sin(lt * 25), elL: 2.2, handL: "pointCam" as Hand, lean: 0.1, headNod: -3, yaw: 0 }),
  jab: (lt: number): Partial<Pose> => ({ shL: 0.8 + 0.35 * pulse(lt, 15), elL: 1.0 - 0.3 * pulse(lt, 15), handL: "point" as Hand, lean: 0.1 + 0.05 * pulse(lt, 15) }),
  count: (lt: number): Partial<Pose> => ({ shL: 0.55, elL: 1.9 + 0.12 * Math.sin(lt * 9), handL: "point" as Hand, shR: -0.5, elR: -1.7, handR: "open" as Hand }),
  explain: (lt: number): Partial<Pose> => ({ shL: 0.85 + 0.15 * Math.sin(lt * 5), elL: 1.25, handL: "open" as Hand, shR: -0.8 - 0.15 * Math.sin(lt * 5 + 1.2), elR: -1.2, handR: "open" as Hand }),
  armsOut: (lt: number): Partial<Pose> => ({ shL: 1.55 + 0.05 * Math.sin(lt * 4), elL: 0.25, handL: "open" as Hand, shR: -1.55 - 0.05 * Math.sin(lt * 4), elR: -0.25, handR: "open" as Hand, lean: -0.05, headTilt: -0.05 }),
  handsUp: (lt: number): Partial<Pose> => ({ shL: 0.45, elL: 2.3 + 0.05 * Math.sin(lt * 30), handL: "palm" as Hand, shR: -0.45, elR: -2.3 - 0.05 * Math.sin(lt * 30 + 1), handR: "palm" as Hand, lean: -0.1 }),
  coverChest: (): Partial<Pose> => ({ shL: 0.3, elL: -2.2, handL: "open" as Hand, shR: -0.3, elR: 2.2, handR: "open" as Hand, headNod: 4 }),
  heart: (): Partial<Pose> => ({ shL: 0.3, elL: -2.5, handL: "open" as Hand, lean: 0.06 }),
  handsOnHead: (lt: number): Partial<Pose> => ({ shL: 2.3, elL: 1.1 + 0.05 * Math.sin(lt * 20), handL: "open" as Hand, shR: -2.3, elR: -1.1, handR: "open" as Hand, lean: -0.08 }),
  rubHands: (lt: number): Partial<Pose> => ({ shL: 0.45, elL: -1.5 + 0.1 * Math.sin(lt * 18), handL: "open" as Hand, shR: -0.45, elR: 1.5 - 0.1 * Math.sin(lt * 18), handR: "open" as Hand, lean: 0.12 }),
  rubNeck: (lt: number): Partial<Pose> => ({ shL: 2.5, elL: 1.5 + 0.12 * Math.sin(lt * 10), handL: "open" as Hand, headTilt: 0.12 }),
  slam: (lt: number, dur: number): Partial<Pose> => {
    const k = lt / dur;
    const a = k < 0.45 ? lerp(0.2, 2.5, smooth(k / 0.45)) : lerp(2.5, 0.2, smooth((k - 0.45) / 0.1));
    return { shL: a, elL: 0.5, handL: "fist" as Hand, lean: 0.05 + 0.12 * smooth((k - 0.45) / 0.1) };
  },
  facepalm: (): Partial<Pose> => ({ shL: 2.4, elL: 1.8, handL: "open" as Hand, headNod: 6, lean: 0.08 }),
  lean: (): Partial<Pose> => ({ lean: 0.2, headNod: -2 }),
  shake: (lt: number): Partial<Pose> => ({ headTurn: 0.9 * Math.sin(lt * 14), headTilt: 0.03 * Math.sin(lt * 14) }),
  nod: (lt: number): Partial<Pose> => ({ headNod: 7 * Math.sin(lt * 10) ** 2 }),
  eat: (lt: number): Partial<Pose> => {
    const k = pulse(lt, 5);
    return { shL: 0.6 + 1.5 * k, elL: 1.8 - 0.3 * k, handL: "grip" as Hand, headNod: 2 + 3 * Math.sin(lt * 10) };
  },
  wave: (lt: number): Partial<Pose> => ({ shL: 2.6, elL: 0.5 + 0.5 * Math.sin(lt * 12), handL: "open" as Hand }),
  holdOut: (): Partial<Pose> => ({ shL: 1.2, elL: 0.4, handL: "open" as Hand, lean: 0.06 }),
  pushAway: (): Partial<Pose> => ({ shL: 1.3, elL: 0.2, handL: "palm" as Hand, shR: -1.0, elR: -0.3, handR: "palm" as Hand, lean: -0.1 }),
  pat: (lt: number): Partial<Pose> => ({ shL: 0.55, elL: -1.0 + 0.2 * Math.sin(lt * 12), handL: "open" as Hand, shR: -0.5, elR: 1.0, handR: "open" as Hand }),
};

// ----------------------------------------------------------------------------------
// actor rendering
// ----------------------------------------------------------------------------------
export interface Actor {
  id: string;
  def: CharDef;
  seed: number;
  pose: (t: number) => Pose;
  expr: ExprKey[];
  blinks?: number[];
  look?: (t: number) => [number, number] | null;
  hidden?: (t: number) => boolean;
  bust?: boolean;
  back?: boolean;
  extraFace?: (t: number, f: ReturnType<typeof exprAt>) => ReturnType<typeof exprAt>;
  poseFx?: (t: number, p: Pose) => Pose;
  ctxFx?: (ctx: CanvasRenderingContext2D, t: number) => void;
  anchorHead?: [number, number];
}

export function renderActor(
  ctx: CanvasRenderingContext2D, a: Actor, t: number, phrases: Phrase[], tint?: { col: string; amt: number },
) {
  if (a.hidden && a.hidden(t)) return;
  let pose = a.pose(t);
  if (a.poseFx) pose = a.poseFx(t, pose);
  if (a.anchorHead) {
    const r = solve(pose, a.def);
    pose = { ...pose, x: a.anchorHead[0] - r.C[0] * pose.facing * pose.scale, y: a.anchorHead[1] - r.C[1] * pose.scale * pose.squash + pose.lift * pose.scale };
  }
  ctx.save();
  if (a.ctxFx) a.ctxFx(ctx, t);
  const prev = a.pose(t - 0.09);
  let face = exprAt(a.expr, t, a.def.over);
  if (a.extraFace) face = a.extraFace(t, face);
  face = { ...face, blink: blinkAt(t, a.seed, a.blinks) };
  const sp = speakingNow(phrases, a.id, t);
  const m = sp ? sp.m : NO_MOUTH;
  if (sp) {
    pose = { ...pose, headNod: pose.headNod + m.beat * 3.5 };
    face.browR += m.beat * 0.14;
  }
  const lk = a.look ? a.look(t) : null;
  if (lk) { face.lookX = lk[0]; face.lookY = lk[1]; }
  const lagX = clamp((prev.x - pose.x) * 0.45, -45, 45) + Math.sin(t * 2.2 + a.seed) * 1.5;
  const lagY = clamp((prev.lift - pose.lift) * -0.6, -25, 25) + Math.cos(t * 2.2 + a.seed) * 1.2;
  const dx: DrawX = {
    t, lagX, lagY, bust: a.bust, back: a.back, seed: a.seed, tintCol: tint?.col, tintAmt: tint?.amt,
  };
  drawCharacter(ctx, a.def, pose, face, m, dx);
  ctx.restore();
}

/** World position of a rig point (for props attached to hands etc). */
export function jointWorld(pose: Pose, def: CharDef, which: "wrA" | "wrB" | "C" | "S" | "H"): [number, number] {
  const r = solve(pose, def);
  const q = r[which];
  const sc = pose.scale;
  return [pose.x + q[0] * pose.facing * sc / Math.sqrt(pose.squash), pose.y - pose.lift * sc + q[1] * sc * pose.squash];
}
