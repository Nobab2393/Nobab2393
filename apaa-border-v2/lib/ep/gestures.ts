import { DIM, Pose, Arm, arm, solve, basePose, clonePose } from "./rig";
import type { Design } from "./designs";
import { idlePose, lerpArm, lerpPose } from "./locomotion";
import { clamp, lerp, smooth, springStep, wob } from "./math";
import type { PropSpec } from "./props";

type V = { x: number; y: number };

/** 2-bone arm IK: reach `target` (root-local coords) with the wrist; keeps arm lengths locked */
export function reach(d: Design, p: Pose, near: boolean, target: V, bend: 1 | -1, hand?: Arm["hand"], prop?: PropSpec): Arm {
  const J = solve(d, p);
  const s = near ? J.shN : J.shF;
  const L1 = DIM.UARM;
  const L2 = DIM.FARM;
  let dx = target.x - s.x;
  let dy = target.y - s.y;
  let dd = Math.hypot(dx, dy);
  dd = clamp(dd, Math.abs(L1 - L2) + 2, L1 + L2 - 1);
  const k = dd / (Math.hypot(dx, dy) || 1);
  dx *= k;
  dy *= k;
  const a = (L1 * L1 - L2 * L2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const ux = dx / dd;
  const uy = dy / dd;
  const ex = s.x + ux * a + -uy * h * bend;
  const ey = s.y + uy * a + ux * h * bend;
  const a1 = Math.atan2(ex - s.x, ey - s.y);
  const a2 = Math.atan2(s.x + dx - ex, s.y + dy - ey);
  const side = p.view === "side";
  const outS = side ? 1 : near ? 1 : -1;
  const flexS = side ? 1 : near ? -1 : 1;
  return { sh: outS * (a1 - p.lean), el: flexS * (a2 - a1), hand: hand ?? "relaxed", prop };
}

/** point on the head in root-local coords (head-local offset, scale of 1) */
export function headPt(d: Design, p: Pose, ox: number, oy: number): V {
  const J = solve(d, p);
  const c = Math.cos(J.headRot);
  const s = Math.sin(J.headRot);
  return { x: J.head.x + ox * c - oy * s, y: J.head.y + ox * s + oy * c };
}

export type GestureName =
  | "rest" | "lowerGlasses" | "glassesUp" | "pointTV" | "explain" | "handsUp" | "hit" | "mime" | "shrug"
  | "foldArms" | "point" | "facepalm" | "think" | "deadpan";

export interface Cue {
  t: number;
  dur: number;
  g: GestureName;
  emo?: string;
  k?: number;
}

const A = (sh: number, el: number, hand: Arm["hand"] = "relaxed"): Arm => ({ sh, el, hand });

function target(g: GestureName, d: Design, base: Pose, t: number, tt: number, beat: number) {
  const p = clonePose(base);
  switch (g) {
    case "rest":
      break;
    case "lowerGlasses": {
      p.near = reach(d, p, true, headPt(d, p, 34, 2), 1, "point");
      p.headTilt = -0.06;
      p.headNod = -0.2;
      break;
    }
    case "glassesUp": {
      p.near = reach(d, p, true, headPt(d, p, 38, 10), 1, "point");
      p.headNod = 0.1;
      break;
    }
    case "pointTV":
      p.near = A(2.1, 2.1 - 2.0 + 0.0, "point");
      p.near.sh = 2.05;
      p.near.el = 0.1 + 0.05 * Math.sin(tt * 8);
      p.turn = 0.7;
      p.lean = 0.05;
      p.headTilt = 0.06;
      break;
    case "explain": {
      const b = beat * 0.28;
      p.near = A(0.55 + b * 0.3, -2.5 + 0.55 - 0.0 + 0.0 - b, "open");
      p.far = A(0.55, -2.5 + 0.55 + b, "open");
      p.near.el = 0.55 - 2.5 * -1 * 0 + 0; // placeholder overwritten below
      // near: a1 = sh, a2 = sh - el => el = sh - a2 ; far: a2 = -sh + el (mirror)
      p.near = A(0.55, 0.55 - 2.5 + b * 0.5, "open");
      p.far = A(0.5, 0.5 - 2.35 + b * 0.5, "open");
      p.headTilt = 0.04 * Math.sin(tt * 2);
      break;
    }
    case "handsUp": {
      p.near = A(1.1, 1.1 - 2.9, "open");
      p.far = A(1.1, 1.1 - 2.9, "open");
      p.shrug = 0.6;
      p.lean = -0.04;
      break;
    }
    case "hit": {
      p.near = reach(d, p, true, headPt(d, p, 44, 40), 1, "open");
      p.far = reach(d, p, false, { x: -10, y: -112 }, -1, "fist");
      p.headTilt = 0.22;
      p.lean = -0.05;
      p.shrug = 0.4;
      p.turn = -0.5;
      break;
    }
    case "facepalm": {
      p.near = reach(d, p, true, headPt(d, p, 8, 6), 1, "open");
      p.headNod = 0.4;
      p.lean = 0.04;
      break;
    }
    case "mime": {
      p.near = reach(d, p, true, headPt(d, p, 70, 46), 1, "fist", { name: "cup", rot: -0.25, a: 0 });
      const th = tt * 5.5;
      const tgt = headPt(d, p, Math.cos(th) * 92, -26 - Math.sin(th) * 74);
      p.far = reach(d, p, false, tgt, -1, "fist", { name: "roll", rot: th });
      p.headTilt = 0.05 * Math.sin(th);
      p.turn = 0.1;
      break;
    }
    case "shrug": {
      p.near = A(0.85, 0.85 - 2.0, "open");
      p.far = A(0.85, 0.85 - 2.0, "open");
      p.shrug = 1;
      p.headTilt = 0.12;
      break;
    }
    case "foldArms": {
      p.near = reach(d, p, true, { x: -30, y: -70 }, -1, "fist");
      p.far = reach(d, p, false, { x: 34, y: -78 }, 1, "fist");
      p.headNod = -0.2;
      p.lean = -0.03;
      break;
    }
    case "point": {
      p.near = A(0.7, 0.7 - 2.9, "point");
      p.headTilt = -0.04;
      break;
    }
    case "think": {
      p.near = reach(d, p, true, headPt(d, p, 20, 52), 1, "point");
      p.headTilt = 0.1;
      break;
    }
    case "deadpan":
      p.headNod = 0.05;
      break;
  }
  return p;
}

/** blend base pose toward a gesture target: quick out (with overshoot), hold, settle back */
export function applyCues(d: Design, base: Pose, cues: Cue[], t: number, beats: number[] = []): Pose {
  let p = base;
  for (const c of cues) {
    if (t < c.t || t > c.t + c.dur + 0.7) continue;
    const u = (t - c.t) / 0.3;
    const wIn = Math.min(1.12, springStep(u, 9, 6.5));
    const wOut = 1 - smooth((t - (c.t + c.dur)) / 0.45);
    const w = clamp(wIn, 0, 1.12) * wOut;
    let beat = 0;
    for (const b of beats) {
      const dt = t - b;
      if (dt >= 0 && dt < 0.5) beat = Math.max(beat, Math.exp(-dt * 7) * Math.sin(Math.min(1, dt / 0.06) * Math.PI * 0.5));
    }
    const tgt = target(c.g, d, base, t, t - c.t, beat);
    p = lerpPose(p, { ...tgt, hx: p.hx, hy: p.hy, facing: p.facing, view: p.view }, clamp(w, 0, 1.1));
    if (w > 1) {
      // follow-through overshoot on the arms
      p.near = lerpArm(p.near, tgt.near, 0.0);
    }
  }
  return p;
}

/** seated host at a desk: hands rest on the desk, breathing, listening nods */
export function hostBase(d: Design, o: { x: number; hipY: number; t: number; seed?: number; sc?: number }): Pose {
  const sc = o.sc ?? d.sc;
  const dd = { ...d, sc };
  const p = idlePose(dd, { x: o.x, ground: o.hipY + 190 * sc, facing: 1, view: "front", t: o.t, seed: o.seed ?? 1, stance: 34, energy: 0.35 });
  p.hy = o.hipY + Math.sin(o.t * 1.9 + (o.seed ?? 1)) * 1.5;
  p.hx = o.x + Math.sin(o.t * 0.5) * 3;
  p.near = A(0.42, 0.42 + 0.55 + 0.03 * Math.sin(o.t * 1.9), "relaxed");
  p.far = A(0.42, 0.42 + 0.55 - 0.03 * Math.sin(o.t * 1.9), "relaxed");
  p.lean = 0.012 * Math.sin(o.t * 0.7);
  p.headTilt = 0.035 * wob(o.t * 0.5, 4);
  p.turn = 0.12 * wob(o.t * 0.4, 8);
  return p;
}

export { basePose, arm, lerp };
