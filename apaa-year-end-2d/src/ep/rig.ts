import type { Pose } from './pose';
import {
  DEG, M3, V3, add, chain, clamp, lerp, mapply, mmul, norm, rotX, rotY, rotZ, scale, smooth, solveIK, sub,
} from './math';

export const DIM = {
  hipH: 384, hipW: 44, torso: 232, shW: 98,
  upperArm: 118, foreArm: 108, thigh: 186, shin: 178, ankleH: 32, headR: 92,
};

export interface FootT { p: V3; pitch: number; yaw: number }
export interface IKArm { w: number; target: V3 }
export interface CharInput {
  yaw: number;
  body: Pose;
  feet: [FootT, FootT];
  ik: [IKArm | null, IKArm | null];
}
export interface Skeleton {
  yaw: number;
  Rb: M3; Rs: M3; Rh: M3;
  hips: V3; spineTop: V3; neckBase: V3; pivot: V3; headC: V3;
  hipJ: [V3, V3]; knee: [V3, V3]; ankle: [V3, V3]; footU: [V3, V3]; footN: [V3, V3];
  shoulder: [V3, V3]; elbow: [V3, V3]; wrist: [V3, V3]; handDir: [V3, V3];
}

export function computeSkeleton(inp: CharInput): Skeleton {
  const b = inp.body;
  const Rb = rotY(inp.yaw * DEG);
  const Rhip = mmul(Rb, rotY(b.hipTw * DEG));
  const Rs = chain(Rb, rotY(b.twist * DEG), rotZ(b.bend * DEG), rotX(b.lean * DEG));
  const hips = add(mapply(Rb, [b.shiftX, 0, 0]), [0, DIM.hipH - b.drop + b.lift, 0]);
  const spineTop = add(hips, mapply(Rs, [0, DIM.torso, 0]));
  const neckBase = add(spineTop, mapply(Rs, [0, 14, 0]));
  const pivot = add(neckBase, mapply(Rs, [0, 16, 4]));
  const Rh = chain(Rs, rotY(b.hYaw * DEG), rotX(b.hPitch * DEG), rotZ(b.hRoll * DEG));
  const headC = add(pivot, mapply(Rh, [0, 76, 10]));

  const shoulder: V3[] = [], elbow: V3[] = [], wrist: V3[] = [], handDir: V3[] = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const k = i === 0 ? 'a' : 'b';
    const abd = b[k + 'Abd'], sw = b[k + 'Sw'], fl = b[k + 'Fl'], tw = b[k + 'Tw'], wr = b[k + 'Wr'];
    const sh = add(spineTop, mapply(Rs, [s * DIM.shW, -10 + b.shrug, 0]));
    const Rarm = chain(Rs, rotZ(s * abd * DEG), rotX(-sw * DEG));
    const T = rotY(-s * tw * DEG);
    const RT = mmul(Rarm, T);
    const dU = mapply(Rarm, [0, -1, 0]);
    const dF = mapply(RT, [0, -Math.cos(fl * DEG), Math.sin(fl * DEG)]);
    const dH = mapply(RT, [0, -Math.cos((fl + wr) * DEG), Math.sin((fl + wr) * DEG)]);
    const elbowFK = add(sh, scale(dU, DIM.upperArm));
    const wristFK = add(elbowFK, scale(dF, DIM.foreArm));
    let el = elbowFK, wr3 = wristFK, hd = dH;
    const ik = inp.ik[i];
    if (ik && ik.w > 0.001) {
      const tgt: V3 = [lerp(wristFK[0], ik.target[0], ik.w), lerp(wristFK[1], ik.target[1], ik.w), lerp(wristFK[2], ik.target[2], ik.w)];
      const sol = solveIK(sh, tgt, DIM.upperArm, DIM.foreArm, sub(elbowFK, sh));
      el = sol.mid;
      wr3 = sol.end;
      const fd = norm(sub(sol.end, sol.mid));
      hd = norm([lerp(dH[0], fd[0], ik.w), lerp(dH[1], fd[1], ik.w), lerp(dH[2], fd[2], ik.w)]);
    }
    shoulder.push(sh); elbow.push(el); wrist.push(wr3); handDir.push(hd);
  }

  const hipJ: V3[] = [], knee: V3[] = [], ankle: V3[] = [], footU: V3[] = [], footN: V3[] = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const hj = add(hips, mapply(Rhip, [s * DIM.hipW, -6, 0]));
    const f = inp.feet[i];
    const Rf = rotY(f.yaw * DEG);
    const hint = mapply(Rf, [s * 0.12, 0, 1]);
    const sol = solveIK(hj, f.p, DIM.thigh, DIM.shin, hint);
    const p = f.pitch * DEG;
    hipJ.push(hj); knee.push(sol.mid); ankle.push(sol.end);
    footU.push(mapply(Rf, [0, Math.sin(p), Math.cos(p)]));
    footN.push(mapply(Rf, [0, Math.cos(p), -Math.sin(p)]));
  }
  return {
    yaw: inp.yaw, Rb, Rs, Rh, hips, spineTop, neckBase, pivot, headC,
    hipJ: hipJ as [V3, V3], knee: knee as [V3, V3], ankle: ankle as [V3, V3],
    footU: footU as [V3, V3], footN: footN as [V3, V3],
    shoulder: shoulder as [V3, V3], elbow: elbow as [V3, V3], wrist: wrist as [V3, V3], handDir: handDir as [V3, V3],
  };
}

// ---------------------------------------------------------------- gait
export interface GaitStyle {
  D: number; // distance travelled per full cycle (2 steps)
  s: number; // stance fraction
  lift: number; // foot lift (px)
  bob: number; // pelvis vertical amplitude
  flight: boolean;
  sway: number; // pelvis lateral sway
  armAmp: number; // arm swing deg
  lean: number; baseDrop: number; hipTw: number; twist: number;
  elbow: number; lat: number; headNod: number; shrug: number;
}
export const STYLES: Record<string, GaitStyle> = {
  sad: { D: 320, s: 0.68, lift: 30, bob: 8, flight: false, sway: 9, armAmp: 5, lean: 8, baseDrop: 8, hipTw: 3, twist: 3, elbow: 18, lat: 38, headNod: 3, shrug: -6 },
  walk: { D: 470, s: 0.62, lift: 46, bob: 13, flight: false, sway: 14, armAmp: 24, lean: 3, baseDrop: 7, hipTw: 7, twist: 8, elbow: 26, lat: 32, headNod: 2, shrug: 0 },
  strut: { D: 480, s: 0.62, lift: 52, bob: 15, flight: false, sway: 24, armAmp: 22, lean: -4, baseDrop: 8, hipTw: 11, twist: 12, elbow: 40, lat: 36, headNod: 4, shrug: 4 },
  run: { D: 800, s: 0.36, lift: 130, bob: 42, flight: true, sway: 7, armAmp: 62, lean: 20, baseDrop: 44, hipTw: 8, twist: 14, elbow: 88, lat: 24, headNod: 3, shrug: 0 },
};
export const STAND_LAT = 40;

const ease2 = (v: number) => v * 0.45 + smooth(v) * 0.55;
export interface FootCycle { x: number; y: number; pitch: number; stance: boolean }
export function footCycle(st: GaitStyle, ph: number): FootCycle {
  const f = ((ph % 1) + 1) % 1;
  const S = st.D * st.s;
  if (f < st.s) {
    const u = f / st.s;
    const pitch = u < 0.14 ? lerp(16, 0, u / 0.14) : u > 0.62 ? lerp(0, -32, (u - 0.62) / 0.38) : 0;
    return { x: S / 2 - S * u, y: 0, pitch, stance: true };
  }
  const v = (f - st.s) / (1 - st.s);
  return { x: -S / 2 + S * ease2(v), y: st.lift * Math.pow(Math.sin(Math.PI * v), 0.85), pitch: lerp(-32, 16, smooth(v)), stance: false };
}
/** ankle height so the sole of a pitched foot sits exactly on the ground */
export function ankleHeight(pitchDeg: number): number {
  const p = pitchDeg * DEG;
  return p >= 0 ? DIM.ankleH * Math.cos(p) + 30 * Math.sin(p) : DIM.ankleH * Math.cos(p) + 66 * Math.sin(-p);
}
export function footTarget(yaw: number, side: number, lat: number, fx: number, fy: number, pitch: number, lift: number): FootT {
  const Rf = rotY(yaw * DEG);
  return { p: mapply(Rf, [side * lat, ankleHeight(pitch) + fy + lift, fx]), pitch, yaw };
}
export function standFeet(yaw: number, lift = 0, tuck = 0): [FootT, FootT] {
  const mk = (s: number) => {
    const t = footTarget(yaw, s, STAND_LAT, 0, 0, 0, lift);
    t.p = [t.p[0], t.p[1] + tuck * 150, t.p[2]];
    t.pitch = -tuck * 30;
    return t;
  };
  return [mk(1), mk(-1)];
}

export interface GaitOut {
  feet: [FootT, FootT];
  body: Pose; // additive deltas
}
/** gait pose for a given cycle phase. weight 0..1 blends toward standing (used at start / stop) */
export function gaitPose(styleName: string, phase: number, yaw: number, liftRamp: number, amp: number): GaitOut {
  const st = STYLES[styleName];
  const A = footCycle(st, phase);
  const B = footCycle(st, phase + 0.5);
  const lat = lerp(STAND_LAT, st.lat, amp);
  const fa = footTarget(yaw, 1, lat, A.x, A.y * liftRamp, lerp(0, A.pitch, amp), 0);
  const fb = footTarget(yaw, -1, lat, B.x, B.y * liftRamp, lerp(0, B.pitch, amp), 0);
  const S2 = (st.D * st.s) / 2;
  const xnA = A.x / S2;
  const xnB = B.x / S2;
  const c = Math.cos(4 * Math.PI * (phase - st.s / 2));
  const bob = st.flight ? st.bob * (0.5 + 0.5 * c) : st.bob * (0.5 - 0.5 * c);
  const body: Pose = {
    drop: (st.baseDrop + bob) * amp,
    shiftX: st.sway * Math.sin(2 * Math.PI * phase) * amp,
    lean: st.lean * amp,
    hipTw: -st.hipTw * xnA * amp,
    twist: st.twist * xnA * amp,
    shrug: st.shrug * amp,
    aSw: -st.armAmp * xnA * amp,
    bSw: -st.armAmp * xnB * amp,
    aFl: st.elbow * amp + 10 * Math.max(0, xnA) * amp,
    bFl: st.elbow * amp + 10 * Math.max(0, xnB) * amp,
    aAbd: 4 * amp, bAbd: 4 * amp,
  };
  return { feet: [fa, fb], body };
}

/** cycle phase at which both feet are together (passing pose). Moves start / end here. */
export const startPhase = (styleName: string) => (1 + STYLES[styleName].s) / 2;
export { clamp };
