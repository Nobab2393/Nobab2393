// Reusable full-body actions: gaits driven by travelled distance (feet plant, no skating),
// jump, fall & recover, dance, sit. Every function returns a Partial<Pose>.
import { FaceKey } from "./face";
import { Pose, basePose } from "./rig";
import { easeOut, frac, keys, lerp, seg, smooth, TAU, clamp } from "./util";

export function mk(o: Partial<Pose>): Pose {
  return basePose(o);
}

export interface Gait {
  stride: number; // half extent of foot travel (px at scale 1)
  duty: number; // fraction of the cycle a foot is planted
  lift: number;
  bob: number;
  base: number; // knee-bend crouch
  lean: number;
  arm: number;
  armY: number;
  nod: number;
  chest: number;
  yaw: number;
  toe: number; // tiptoe: heel raise
  pump: boolean; // run style bent arms
  sway: number;
}

export const GAITS: Record<string, Gait> = {
  walk: { stride: 40, duty: 0.62, lift: 16, bob: 7, base: 9, lean: 0.05, arm: 26, armY: 86, nod: 0, chest: 0.02, yaw: 0.8, toe: 0, pump: false, sway: 3 },
  sad: { stride: 25, duty: 0.72, lift: 8, bob: 3, base: 13, lean: 0.17, arm: 8, armY: 93, nod: 0.35, chest: 0.16, yaw: 0.8, toe: 0, pump: false, sway: 2 },
  angry: { stride: 50, duty: 0.55, lift: 22, bob: 11, base: 11, lean: 0.14, arm: 36, armY: 80, nod: 0.12, chest: 0.05, yaw: 0.8, toe: 0, pump: false, sway: 4 },
  tiptoe: { stride: 24, duty: 0.62, lift: 22, bob: 3, base: 4, lean: 0.1, arm: 10, armY: 84, nod: 0.05, chest: 0.05, yaw: 0.8, toe: 13, pump: false, sway: 1 },
  strut: { stride: 44, duty: 0.6, lift: 18, bob: 9, base: 8, lean: -0.05, arm: 24, armY: 84, nod: -0.1, chest: -0.08, yaw: 0.75, toe: 0, pump: false, sway: 7 },
  run: { stride: 66, duty: 0.34, lift: 50, bob: 26, base: 22, lean: 0.25, arm: 40, armY: 56, nod: 0.05, chest: 0.05, yaw: 0.9, toe: 0, pump: true, sway: 3 },
};

export function cycleLen(g: Gait, S: number) {
  return ((2 * g.stride) / g.duty) * S;
}

function footAt(g: Gait, p: number): { x: number; y: number; r: number } {
  p = frac(p);
  if (p < g.duty) {
    const u = p / g.duty;
    const x = g.stride * (1 - 2 * u);
    let r = u < 0.18 ? 0.28 * (1 - u / 0.18) : 0;
    let y = 0;
    if (u > 0.78) {
      const k = (u - 0.78) / 0.22;
      r = -0.55 * k;
      y = -6 * k;
    }
    if (g.toe) {
      r = -0.95;
      y = -g.toe;
    }
    return { x, y, r };
  }
  const u = (p - g.duty) / (1 - g.duty);
  const e = smooth(u);
  const y = -Math.sin(Math.PI * u) * g.lift - (g.toe || 0) * (1 - Math.sin(Math.PI * u) * 0);
  return { x: lerp(-g.stride, g.stride, e), y, r: g.toe ? -0.95 : lerp(-0.5, 0.28, smooth(u)) };
}

/** pose of a gait given the distance travelled (world px) and body scale S */
export function gait(name: string, dist: number, S: number, face: 1 | -1, speed01 = 1): Partial<Pose> {
  const g = GAITS[name];
  const phase = dist / cycleLen(g, S);
  const fA = footAt(g, phase);
  const fB = footAt(g, phase + 0.5);
  const step = Math.cos(phase * TAU * 2 - 0.9);
  const bobUp = g.pump ? 0.5 + 0.5 * Math.cos(TAU * 2 * (phase - 0.425)) : 0.5 + 0.5 * Math.cos(TAU * 2 * (phase - g.duty / 2));
  const py = g.base - g.bob * bobUp;
  let air = 0;
  if (g.pump) {
    for (const off of [0, 0.5]) {
      const ph = frac(phase - off);
      if (ph > g.duty && ph < 0.5) air = Math.max(air, 14 * Math.sin(Math.PI * ((ph - g.duty) / (0.5 - g.duty))));
    }
  }
  const ax = (fA.x / g.stride) * g.arm;
  const bx = (fB.x / g.stride) * g.arm;
  let hA: { x: number; y: number };
  let hB: { x: number; y: number };
  if (g.pump) {
    hA = { x: 12 - (fA.x / g.stride) * g.arm, y: g.armY - (-fA.x / g.stride) * 18 };
    hB = { x: 12 - (fB.x / g.stride) * g.arm, y: g.armY - (-fB.x / g.stride) * 18 };
  } else {
    hA = { x: -ax * 0.9 + 3, y: g.armY + Math.abs(ax) * 0.1 };
    hB = { x: -bx * 0.9 + 3, y: g.armY + Math.abs(bx) * 0.1 };
  }
  const sp = clamp(speed01);
  return {
    face, yaw: g.yaw, fA: { x: fA.x * sp, y: fA.y, r: fA.r }, fB: { x: fB.x * sp, y: fB.y, r: fB.r },
    py, px: Math.sin(phase * TAU) * g.sway, air,
    lean: g.lean + (g.pump ? 0 : step * 0.012), chest: g.chest + Math.sin(phase * TAU) * 0.03,
    hA, hB, shA: g.pump ? "fist" : "relax", shB: g.pump ? "fist" : "relax",
    headNod: g.nod + Math.sin(phase * TAU * 2) * 0.05, headTilt: Math.sin(phase * TAU) * 0.03 - g.lean * 0.5,
    cloth: Math.sin(phase * TAU) * 0.6 + (g.pump ? 1.2 : 0), aFront: false, bendA: 1, bendB: 1,
  };
}

/** standing idle: breathing, weight shift foot to foot, look-around */
export function idle(t: number, seed: number, face: 1 | -1 = 1, yaw = 0.25): Partial<Pose> {
  const sh = Math.sin(t * 0.55 + seed * 2.1);
  const w = clamp(sh * 0.5 + 0.5);
  return {
    face, yaw,
    px: sh * 3, py: 1 + Math.sin(t * 1.7 + seed) * 0.6,
    fA: { x: lerp(-16, -12, w), y: 0, r: 0 }, fB: { x: lerp(12, 17, w), y: 0, r: 0 },
    lean: Math.sin(t * 0.4 + seed) * 0.015, chest: Math.sin(t * 1.7 + seed) * 0.012,
    hA: { x: -3 + Math.sin(t * 0.9 + seed) * 1.5, y: 92 }, hB: { x: 3 + Math.sin(t * 0.8 + seed) * 1.5, y: 92 },
    headTilt: Math.sin(t * 0.37 + seed) * 0.03, headTurn: Math.sin(t * 0.23 + seed * 3) * 0.18,
    cloth: Math.sin(t * 1.2 + seed) * 0.2,
  };
}

/** crouch -> launch -> airborne arc -> landing squash -> recovery. u = seconds since start */
export function jump(u: number, h = 150): Partial<Pose> {
  const crouch = keys(u, [[0, 0], [0.28, 1], [0.36, 0]]);
  const air = u < 0.36 ? 0 : u < 1.0 ? h * 4 * ((u - 0.36) / 0.64) * (1 - (u - 0.36) / 0.64) : 0;
  const land = u >= 1.0 ? keys(u, [[1.0, 1], [1.16, 0.2], [1.4, 0]]) : 0;
  const flying = air > 4;
  const tuck = flying ? smooth(Math.sin(Math.PI * ((u - 0.36) / 0.64)) * 1.6) : 0;
  const c = Math.max(crouch, land);
  return {
    yaw: 0.6, py: c * 34 - (flying ? 4 : 0), air, squash: 1 - c * 0.1 + (flying ? 0.05 : 0), lean: c * 0.2 - (flying ? 0.05 : 0),
    fA: { x: -8 + tuck * 16, y: -tuck * 38, r: 0 }, fB: { x: 14 + tuck * 6, y: -tuck * 30, r: 0 },
    hA: { x: lerp(-30 * c, 18, tuck), y: lerp(60 + 20 * c, -70, tuck) }, hB: { x: lerp(-24 * c, 24, tuck), y: lerp(64 + 20 * c, -64, tuck) },
    shA: flying ? "open" : "fist", shB: flying ? "open" : "fist", headNod: c * 0.1, aFront: false, bendA: 1, bendB: 1,
    cloth: flying ? -1.2 : 0.3,
  };
}

/** trip, fall flat, lie in pain, get up with a spring */
export function tripFall(u: number, S: number, d0: number): { pose: Partial<Pose>; face: FaceKey[]; dx: number } {
  // 0..1.1 walking (with a catch at 1.0), 1.0..1.6 falling, 1.6..3.0 lying, 3.0..4.0 get up
  const rotK = keys(u, [[1.0, 0], [1.5, 1], [3.0, 1], [3.6, 0.3], [4.0, 0]]);
  const w = u < 1.05 ? gait("walk", d0 + u * 200, S, 1) : gait("walk", d0 + 210, S, 1);
  const lying = smooth(rotK);
  const rot = lying * 1.5;
  const pose: Partial<Pose> = {
    ...w,
    rot,
    air: -118 * lying,
    lean: (w.lean || 0) * (1 - lying),
    fA: { x: lerp(w.fA!.x, 30, lying), y: lerp(w.fA!.y, 0, lying), r: 0 },
    fB: { x: lerp(w.fB!.x, 40, lying), y: lerp(w.fB!.y, 0, lying), r: 0 },
    hA: { x: lerp(w.hA!.x, 55 + Math.sin(u * 20) * 12 * (1 - seg(u, 1.4, 1.8)), lying), y: lerp(w.hA!.y, -20, lying) },
    hB: { x: lerp(w.hB!.x, 60, lying), y: lerp(w.hB!.y, -34, lying) },
    shA: "open", shB: "open", headNod: lying * 0.2, headTilt: lying * -0.2,
  };
  if (u > 3.0) pose.hA = { x: 40, y: 40 };
  return {
    pose,
    face: [[0, "happy"], [1.0, "shock", 1, 0.1], [1.7, "pain", 1, 0.15], [3.0, "grimace", 0.8, 0.5], [3.7, "angry", 0.6, 0.3]],
    dx: u < 1.05 ? u * 200 : 210,
  };
}

/** full-body dance on a beat; `spin` rotates the body (front -> profile -> back -> profile -> front) */
export function dance(t: number, bpm = 110, seed = 0): Partial<Pose> {
  const beat = (t * bpm) / 60;
  const b = frac(beat);
  const bounce = Math.abs(Math.sin(beat * Math.PI));
  const bar = Math.floor(beat / 4) % 2;
  const arms = Math.sin(beat * Math.PI);
  const o: Partial<Pose> = {
    yaw: 0.2, py: 14 - bounce * 12, px: Math.sin(beat * Math.PI) * 8, lean: Math.sin(beat * Math.PI) * 0.06,
    chest: -Math.sin(beat * Math.PI) * 0.08, headTilt: Math.sin(beat * Math.PI) * 0.12,
    fA: { x: -22 + arms * 10, y: -Math.max(0, -arms) * 18, r: 0 }, fB: { x: 22 + arms * 10, y: -Math.max(0, arms) * 18, r: 0 },
    hA: { x: -30, y: bar ? -50 + arms * 30 : 40 + arms * 30 }, hB: { x: 30, y: bar ? -50 - arms * 30 : 40 - arms * 30 },
    shA: "open", shB: "open", aFront: true, bendA: 1, bendB: -1, cloth: Math.sin(beat * Math.PI) * 1.5,
    squash: 1 - bounce * 0.03 + 0.015,
  };
  const sp = Math.floor(beat / 8) % 2 === 1 ? frac(beat / 8) * 2 : -1;
  if (sp >= 0 && sp < 1) {
    const q = sp * 4;
    if (q < 1) { o.yaw = q; o.face = 1; }
    else if (q < 2) { o.yaw = 1 - (q - 1); o.back = true; o.face = 1; }
    else if (q < 3) { o.yaw = q - 2; o.back = true; o.face = -1; }
    else { o.yaw = 1 - (q - 3); o.face = -1; }
    o.back = q >= 1.5 && q < 2.5;
  }
  void seed;
  void b;
  return o;
}

/** seated pose. seat = seat height in local px, reach = how far forward the feet are */
export function sitting(seat = 70, reach = 60): Partial<Pose> {
  return {
    sit: true, py: 131 - seat, px: -6, yaw: 0.35,
    fA: { x: reach - 6, y: 0, r: 0 }, fB: { x: reach + 12, y: 0, r: 0 },
    lean: 0.02, aFront: true,
  };
}

export { easeOut };
