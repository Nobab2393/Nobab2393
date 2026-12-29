import { clamp, lerp, smooth, frac, wob } from "./math";
import { DIM, LEG_LEN, Pose, Arm, Leg, basePose, arm, clonePose } from "./rig";
import type { Design } from "./designs";

export function ik(tx: number, ty: number): Leg {
  const L1 = DIM.THIGH;
  const L2 = DIM.SHIN;
  let dd = Math.hypot(tx, ty);
  const maxD = L1 + L2 - 0.6;
  if (dd > maxD) {
    tx *= maxD / dd;
    ty *= maxD / dd;
    dd = maxD;
  }
  if (dd < 20) dd = 20;
  const alpha = Math.atan2(tx, ty);
  const beta = Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
  const gamma = Math.acos(clamp((L1 * L1 + L2 * L2 - dd * dd) / (2 * L1 * L2), -1, 1));
  return { th: alpha + beta, k: Math.PI - gamma, foot: 0 };
}

export function hipOffsets(d: Design, view: Pose["view"]) {
  return view !== "side" ? 24 * d.fat : 6;
}

/** plant the ankles at given WORLD positions (feet never slide because the targets are world-fixed) */
export function plantFeet(
  d: Design,
  p: Pose,
  near: { x: number; y: number },
  far: { x: number; y: number },
  footN = 0,
  footF = 0
) {
  const hw = hipOffsets(d, p.view);
  const conv = (w: { x: number; y: number }, hipX: number) => ({
    x: (w.x - p.hx) / (d.sc * p.facing) - hipX,
    y: (w.y - p.hy) / d.sc,
  });
  const n = conv(near, hw);
  const f = conv(far, -hw);
  p.legN = { ...ik(n.x, n.y), foot: footN };
  p.legF = { ...ik(f.x, f.y), foot: footF };
}

export function lerpArm(a: Arm, b: Arm, u: number): Arm {
  return {
    sh: lerp(a.sh, b.sh, u),
    el: lerp(a.el, b.el, u),
    wr: lerp(a.wr ?? 0, b.wr ?? 0, u),
    hand: u < 0.5 ? a.hand : b.hand,
    prop: u < 0.5 ? a.prop ?? b.prop : b.prop ?? a.prop,
  };
}
const lerpLeg = (a: Leg, b: Leg, u: number): Leg => ({ th: lerp(a.th, b.th, u), k: lerp(a.k, b.k, u), foot: lerp(a.foot, b.foot, u) });

export function lerpPose(a: Pose, b: Pose, u: number): Pose {
  if (u <= 0) return a;
  if (u >= 1) return b;
  return {
    hx: lerp(a.hx, b.hx, u), hy: lerp(a.hy, b.hy, u), rot: lerp(a.rot, b.rot, u), lean: lerp(a.lean, b.lean, u),
    breath: lerp(a.breath, b.breath, u), shrug: lerp(a.shrug, b.shrug, u),
    headTilt: lerp(a.headTilt, b.headTilt, u), headNod: lerp(a.headNod, b.headNod, u), turn: lerp(a.turn, b.turn, u),
    near: lerpArm(a.near, b.near, u), far: lerpArm(a.far, b.far, u),
    legN: lerpLeg(a.legN, b.legN, u), legF: lerpLeg(a.legF, b.legF, u),
    facing: b.facing, view: b.view, squash: lerp(a.squash, b.squash, u),
  };
}

/* ---------------- idle: alive, never a statue ---------------- */
export interface IdleOpts {
  x: number;
  ground: number;
  facing: 1 | -1;
  view?: Pose["view"];
  t: number;
  seed?: number;
  stance?: number; // feet half-spread
  hh?: number; // hip height fraction (crouch < 0.93)
  energy?: number; // 0..2 multiplies sway
}
export function idlePose(d: Design, o: IdleOpts): Pose {
  const p = basePose();
  const s = o.seed ?? 0;
  const t = o.t;
  const e = o.energy ?? 1;
  p.view = o.view ?? "side";
  p.facing = o.facing;
  p.turn = p.view !== "side" ? 0 : 0.35;
  const sway = wob(t * 0.6, s) * 7 * e; // slow weight shift foot to foot
  const hh = (o.hh ?? 0.925) * LEG_LEN;
  const breath = Math.sin(t * 1.9 + s);
  p.breath = breath;
  p.hx = o.x + sway * o.facing;
  p.hy = o.ground - hh * d.sc + breath * 1.2 * d.sc;
  p.lean = 0.015 * Math.sin(t * 0.7 + s);
  p.headTilt = 0.03 * wob(t * 0.5, s + 2) - p.lean;
  p.headNod = 0.12 * wob(t * 0.4, s + 5);
  const sp = o.stance ?? (p.view === "front" ? 30 : 15);
  const sc = d.sc;
  const gy = o.ground - 17 * sc;
  plantFeet(d, p, { x: o.x + (p.view === "front" ? sp : sp) * sc * o.facing, y: gy }, { x: o.x - (p.view === "front" ? sp : sp) * sc * o.facing, y: gy });
  p.near = arm(0.1 + 0.02 * breath, 0.28, "relaxed");
  p.far = arm(0.08 - 0.02 * breath, 0.26, "relaxed");
  if (p.view === "side") {
    p.near.sh = 0.12 * Math.sin(t * 0.8 + s) + 0.1;
    p.far.sh = -0.1 + 0.08 * Math.sin(t * 0.7 + s + 1);
  }
  return p;
}

/* ---------------- gait ---------------- */
export interface GaitCfg {
  beta: number; // stance fraction
  lift: number;
  bounce: number;
  hipH: number; // hip height fraction of leg length
  lean: number;
  armSwing: number;
  elbow: number;
  elbowSwing: number;
  stride: number; // preferred distance per cycle
  headBob: number;
  hand?: Arm["hand"];
}
export const GAITS: Record<string, GaitCfg> = {
  walk: { beta: 0.62, lift: 26, bounce: 7, hipH: 0.925, lean: 0.04, armSwing: 0.5, elbow: 0.22, elbowSwing: 0.45, stride: 200, headBob: 0.02 },
  proud: { beta: 0.6, lift: 30, bounce: 10, hipH: 0.94, lean: -0.03, armSwing: 0.6, elbow: 0.3, elbowSwing: 0.5, stride: 210, headBob: 0.025 },
  sad: { beta: 0.7, lift: 14, bounce: 4, hipH: 0.9, lean: 0.14, armSwing: 0.18, elbow: 0.12, elbowSwing: 0.12, stride: 150, headBob: 0.01 },
  sneak: { beta: 0.7, lift: 22, bounce: 3, hipH: 0.8, lean: 0.12, armSwing: 0.22, elbow: 0.6, elbowSwing: 0.2, stride: 150, headBob: 0.01 },
  angry: { beta: 0.58, lift: 30, bounce: 10, hipH: 0.92, lean: 0.1, armSwing: 0.75, elbow: 0.7, elbowSwing: 0.5, stride: 215, headBob: 0.03 },
  run: { beta: 0.38, lift: 62, bounce: 22, hipH: 0.84, lean: 0.24, armSwing: 0.95, elbow: 1.5, elbowSwing: 0.3, stride: 340, headBob: 0.03 },
};

export interface GaitIn {
  phi: number;
  x: number;
  L: number; // stance excursion (planted: L = beta * dx/dphi)
  ground: number;
  facing: 1 | -1;
  g: GaitCfg;
  t: number;
  seed?: number;
  view?: Pose["view"];
  liftScale?: number;
}

function footTarget(p: number, beta: number, L: number, lift: number) {
  if (p < beta) {
    const s = p / beta;
    const ang = s < 0.5 ? lerp(-0.3, 0, smooth(s * 2)) : lerp(0, 0.6, Math.pow((s - 0.5) * 2, 2));
    return { xr: L / 2 - L * s, up: clamp((s - 0.72) / 0.28) * 6, ang };
  }
  const s = (p - beta) / (1 - beta);
  return {
    xr: -L / 2 + L * smooth(s),
    up: lift * Math.pow(Math.sin(Math.PI * s), 0.85) + 6 * Math.max(0, 1 - s * 4),
    ang: lerp(0.6, -0.3, smooth(s)),
  };
}

export function gaitPose(d: Design, o: GaitIn): Pose {
  const g = o.g;
  const p = basePose();
  p.view = o.view ?? "side";
  p.facing = o.facing;
  p.turn = 0.4;
  const hh = g.hipH * LEG_LEN;
  const bounce = g.bounce * Math.pow(Math.sin(2 * Math.PI * o.phi), 2);
  const hipLocalY = hh - bounce * 0.0;
  const hipY = hipLocalY + bounce; // hip rises on mid-stance
  p.hx = o.x;
  p.hy = o.ground - hipY * d.sc;
  const A = footTarget(frac(o.phi), g.beta, o.L, g.lift * (o.liftScale ?? 1));
  const B = footTarget(frac(o.phi + 0.5), g.beta, o.L, g.lift * (o.liftScale ?? 1));
  const gy = hipY - 17; // ankle height when planted (in hip-local units)
  const hw = hipOffsets(d, p.view);
  const la = ik(A.xr - hw, gy - A.up);
  const lb = ik(B.xr + hw, gy - B.up);
  p.legN = { ...la, foot: A.ang };
  p.legF = { ...lb, foot: B.ang };
  const c = Math.cos(2 * Math.PI * o.phi);
  const swing = g.armSwing * (o.liftScale ?? 1) * 0.4 + g.armSwing * 0.6;
  const fwdN = -c; // near arm opposes near leg
  p.near = arm(swing * fwdN + 0.05, g.elbow + g.elbowSwing * Math.max(0, fwdN), g.beta < 0.45 ? "fist" : "relaxed");
  p.far = arm(-swing * fwdN * 1 - 0.05, g.elbow + g.elbowSwing * Math.max(0, -fwdN), g.beta < 0.45 ? "fist" : "relaxed");
  p.lean = g.lean + 0.012 * Math.sin(4 * Math.PI * o.phi);
  p.headTilt = -p.lean * 0.8 + g.headBob * Math.sin(2 * Math.PI * o.phi * 2 + 1);
  p.headNod = g.headBob * 6 * Math.sin(4 * Math.PI * o.phi + 0.5);
  p.breath = Math.sin(o.t * 5);
  return p;
}

/* ---------------- walk segments: gait tied to distance so feet never skate ---------------- */
export interface WalkSeg {
  id?: string;
  t0: number;
  t1: number;
  x0: number;
  x1: number;
  gait?: string;
  _tab?: { u: number[]; phi: number[]; total: number; N: number };
}
function speedProfile(u: number) {
  // trapezoid velocity: accelerate 14%, cruise, decelerate 14%
  const a = 0.14;
  const vmax = 1 / (1 - a);
  if (u < a) return (u / a) * vmax;
  if (u > 1 - a) return ((1 - u) / a) * vmax;
  return vmax;
}
function posProfile(u: number) {
  const a = 0.14;
  const vmax = 1 / (1 - a);
  if (u < a) return (vmax * u * u) / (2 * a);
  if (u > 1 - a) return 1 - (vmax * (1 - u) * (1 - u)) / (2 * a);
  return (vmax * a) / 2 + vmax * (u - a);
}

function table(seg: WalkSeg, g: GaitCfg) {
  if (seg._tab) return seg._tab;
  const dist = Math.abs(seg.x1 - seg.x0);
  const n = 120;
  const u: number[] = [];
  const phi: number[] = [];
  let acc = 0;
  for (let i = 0; i <= n; i++) {
    const uu = i / n;
    u.push(uu);
    if (i > 0) {
      const um = (i - 0.5) / n;
      const v = speedProfile(um);
      const stride = g.stride * (0.34 + 0.66 * smooth(v / (1 / 0.86)));
      acc += (v * dist) / stride / n;
    }
    phi.push(acc);
  }
  const N = Math.max(1, Math.round(acc));
  seg._tab = { u, phi, total: acc, N };
  return seg._tab;
}

export function segState(seg: WalkSeg, t: number, g: GaitCfg) {
  const u = clamp((t - seg.t0) / (seg.t1 - seg.t0));
  const dist = seg.x1 - seg.x0;
  const tab = table(seg, g);
  const f = u * 120;
  const i = Math.min(119, Math.floor(f));
  const ph = (lerp(tab.phi[i], tab.phi[i + 1], f - i) * tab.N) / tab.total;
  const v = speedProfile(u);
  const stride = g.stride * (0.34 + 0.66 * smooth(v / (1 / 0.86))) * (tab.total / tab.N);
  return {
    u,
    x: seg.x0 + dist * posProfile(u),
    phi: ph,
    L: g.beta * stride,
    facing: (dist >= 0 ? 1 : -1) as 1 | -1,
    moving: u > 0 && u < 1,
    speed: v,
  };
}

/** times at which a foot plants – used to match footstep SFX */
export function stepTimes(seg: WalkSeg, g: GaitCfg): number[] {
  const tab = table(seg, g);
  const out: number[] = [];
  const total2 = tab.N * 2;
  for (let n = 1; n <= total2; n++) {
    const target = (n / total2) * tab.total;
    let lo = 0;
    let hi = 120;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (tab.phi[m] < target) lo = m;
      else hi = m;
    }
    const q = (target - tab.phi[lo]) / Math.max(1e-6, tab.phi[hi] - tab.phi[lo]);
    out.push(seg.t0 + ((lo + q) / 120) * (seg.t1 - seg.t0));
  }
  return out;
}

/** Full character pose for a scene timeline made of walk segments + idle in between */
export function walkerPose(d: Design, segs: WalkSeg[], t: number, o: { ground: number; seed?: number; idleView?: Pose["view"]; gait?: string; startX?: number; facing?: 1 | -1; stance?: number }): Pose {
  let last: WalkSeg | null = null;
  for (const s of segs) {
    const g = GAITS[s.gait ?? o.gait ?? "walk"];
    if (t >= s.t0 && t <= s.t1) {
      const st = segState(s, t, g);
      const gp = gaitPose(d, { phi: st.phi, x: st.x, L: st.L, ground: o.ground, facing: st.facing, g, t, seed: o.seed, liftScale: 0.5 + 0.5 * smooth(st.speed) });
      // gentle blend with idle at the very ends (feet already near stance because strides shrink)
      const edge = Math.min(st.u, 1 - st.u) / 0.05;
      if (edge < 1) {
        const ip = idlePose(d, { x: st.u < 0.5 ? s.x0 : s.x1, ground: o.ground, facing: st.facing, t, seed: o.seed });
        return lerpPose(ip, gp, smooth(edge));
      }
      return gp;
    }
    if (t > s.t1) last = s;
  }
  const first = segs[0];
  if (last) {
    const f = last.x1 >= last.x0 ? 1 : -1;
    return idlePose(d, { x: last.x1, ground: o.ground, facing: f as 1 | -1, t, seed: o.seed, view: o.idleView, stance: o.stance });
  }
  return idlePose(d, { x: first ? first.x0 : o.startX ?? 0, ground: o.ground, facing: (first ? (first.x1 >= first.x0 ? 1 : -1) : o.facing ?? 1) as 1 | -1, t, seed: o.seed, view: o.idleView, stance: o.stance });
}

export { clonePose };
