// Motion library (idle, walk/run cycles with planted feet, keyframed acting) + actor evaluator (position, pose, face, gaze, lip sync).
import { V2, clamp, lerp, sstep, easeOut, easeInOut, frac, noise, TAU } from './util';
import type { Design } from './designs';
import { Pose, HandT, Joints, stand, hand, lerpPose, solveBody, spineOf, toWorld } from './character';
import { FaceKey, FaceState, faceAt, blinkAmount, mixViseme } from './face';
import { buildTrack, visemeAt } from './lipsync';

export type Gait = 'walk' | 'happy' | 'sad' | 'angry' | 'run' | 'panic' | 'sneak' | 'strut' | 'pedal';
export interface Seg { t0: number; t1: number; x0: number; x1: number; mode: 'walk' | 'run' | 'stand' | 'slide'; gait?: Gait; ease?: boolean }
export interface Line { t0: number; t1: number; text: string; loud?: number; beats?: number[] }
export interface ActX { d: Design; t: number; base: Pose; id: string }
export interface Act { t0: number; t1: number; fade?: number; fn: (s: number, u: number, x: ActX) => Partial<Pose>; face?: (s: number, u: number) => Partial<FaceState>; noGesture?: boolean }
export type GazeT = string | V2 | 'fwd';
export interface GazeKey { t: number; to: GazeT; turn?: number }
export interface Jolt { t: number; mag: number; dir?: number }
export interface ActorDef {
  id: string; d: Design; x0: number; lane?: number; scale?: number; segs: Seg[]; acts: Act[]; face: FaceKey[]; gaze: GazeKey[];
  facing: [number, number][]; lines: Line[]; blinks?: number[]; jolts?: Jolt[]; vis?: [number, number][]; fixedGait?: Gait; z?: number; seed?: number;
}

// ---------------------------------------------------------------- gait definitions
interface GaitDef { Lc: number; duty: number; lift: number; bob: number; lean: number; arm: number; bend: number; hip: number; head: number; kick: number; fist: number }
const GAITS: Record<Gait, GaitDef> = {
  walk: { Lc: 290, duty: 0.62, lift: 26, bob: 8, lean: 0.05, arm: 0.5, bend: 0.25, hip: 0.95, head: 0, kick: 0, fist: 0 },
  happy: { Lc: 300, duty: 0.6, lift: 30, bob: 12, lean: 0.0, arm: 0.7, bend: 0.3, hip: 0.96, head: -0.04, kick: 0, fist: 0 },
  sad: { Lc: 230, duty: 0.68, lift: 14, bob: 4, lean: 0.16, arm: 0.16, bend: 0.1, hip: 0.93, head: 0.3, kick: 0, fist: 0 },
  angry: { Lc: 310, duty: 0.58, lift: 34, bob: 11, lean: 0.14, arm: 0.72, bend: 0.9, hip: 0.94, head: 0.14, kick: 0, fist: 1 },
  strut: { Lc: 300, duty: 0.62, lift: 28, bob: 10, lean: -0.07, arm: 0.4, bend: 0.4, hip: 0.95, head: -0.12, kick: 0, fist: 0 },
  sneak: { Lc: 200, duty: 0.7, lift: 40, bob: 3, lean: 0.22, arm: 0.2, bend: 0.8, hip: 0.8, head: 0.12, kick: 0, fist: 0 },
  run: { Lc: 560, duty: 0.34, lift: 96, bob: 26, lean: 0.34, arm: 0.95, bend: 1.45, hip: 0.88, head: -0.14, kick: 60, fist: 1 },
  panic: { Lc: 540, duty: 0.34, lift: 90, bob: 28, lean: 0.24, arm: 1.2, bend: 1.0, hip: 0.89, head: -0.2, kick: 50, fist: 0 },
  pedal: { Lc: 300, duty: 0.6, lift: 20, bob: 0, lean: 0.1, arm: 0, bend: 0, hip: 0.95, head: 0, kick: 0, fist: 0 },
};
export const gaitCycle = (g: Gait) => GAITS[g].Lc;
const armFK = (d: Design, th: number, bend: number, fist = 0): HandT => {
  const e: V2 = [Math.sin(th) * d.upArm, Math.cos(th) * d.upArm];
  const h: V2 = [e[0] + Math.sin(th + bend) * d.foreArm, e[1] + Math.cos(th + bend) * d.foreArm];
  return hand(h[0], h[1], 'sh', fist);
};
export function gaitPose(d: Design, phase: number, g: Gait): Pose {
  const G = GAITS[g];
  const A = (G.Lc * G.duty) / 2;
  const p = stand();
  const foot = (off: number): [number, number, number] => {
    const u = frac(phase + off);
    if (u < G.duty) {
      const s = u / G.duty;
      const x = A * (1 - 2 * s);
      const ang = s < 0.28 ? lerp(-0.32, 0, s / 0.28) : lerp(0, 0.62, Math.pow((s - 0.28) / 0.72, 2));
      return [x, Math.max(0, ang) * 26 + Math.max(0, -ang) * 8, ang];
    }
    const s = (u - G.duty) / (1 - G.duty);
    const e = easeInOut(s);
    const x = lerp(-A, A, e) - G.kick * Math.sin(Math.PI * Math.min(1, s * 1.15)) * (1 - s);
    const y = G.lift * Math.sin(Math.PI * Math.pow(s, 0.85)) + 26 * (1 - s) * 0.5;
    return [x, y, lerp(0.62, -0.3, e) + (G.kick ? 0.5 * Math.sin(Math.PI * s) : 0)];
  };
  p.footF = foot(0); p.footB = foot(0.5);
  if (g === 'run' || g === 'panic') {
    p.ry = G.bob * (0.5 - 0.5 * Math.cos(4 * Math.PI * (phase - 0.17)));
    p.ry -= 4;
  } else p.ry = G.bob * (0.5 - 0.5 * Math.cos(4 * Math.PI * phase));
  p.hip = G.hip;
  p.lean = G.lean + (g === 'run' || g === 'panic' ? 0.04 * Math.sin(4 * Math.PI * phase) : 0);
  p.chest = 0.1 * Math.sin(TAU * phase);
  p.head = G.head + 0.03 * Math.sin(4 * Math.PI * phase) - p.lean * 0.55;
  p.rx = 6 * Math.sin(TAU * phase);
  const sw = G.arm * Math.cos(TAU * phase);
  if (g === 'panic') {
    p.handF = hand(60 + 40 * Math.sin(TAU * phase * 2), -110 + 50 * Math.cos(TAU * phase), 'sh', 0);
    p.handB = hand(30 - 30 * Math.sin(TAU * phase * 2), -90 - 40 * Math.cos(TAU * phase), 'sh', 0);
  } else if (g === 'pedal') {
    p.handF = hand(120, 50, 'sh', 1); p.handB = hand(110, 55, 'sh', 1);
  } else {
    p.handF = armFK(d, -sw, G.bend * (0.5 + 0.5 * Math.max(0, -sw) / (G.arm || 1)) + 0.1, G.fist);
    p.handB = armFK(d, sw, G.bend * (0.5 + 0.5 * Math.max(0, sw) / (G.arm || 1)) + 0.1, G.fist);
  }
  p.breath = Math.sin(TAU * phase * 2) * 0.4;
  return p;
}

export function idlePose(d: Design, t: number, seed: number): Pose {
  const p = stand();
  const sw = Math.sin(t * 0.55 + seed) * 4 + Math.sin(t * 1.3 + seed * 2) * 1.2;
  p.rx = sw;
  p.hip = 1.02 - 0.012 * Math.sin(t * 0.55 + seed);
  p.breath = Math.sin(t * 2.1 + seed);
  p.lean = 0.015 + 0.012 * Math.sin(t * 0.8 + seed);
  p.head = 0.02 * Math.sin(t * 0.7 + seed * 3);
  p.footF = [22, 0, 0]; p.footB = [-18, 0, 0];
  const sh = Math.sin(t * 2.1 + seed);
  p.handF = hand(12 + 3 * Math.sin(t * 0.9 + seed), 148 + sh * 1.2, 'sh');
  p.handB = hand(-6 + 2 * Math.sin(t * 0.8 + seed * 1.7), 148 - sh * 1.2, 'sh');
  return p;
}

/** keyframed acting between partial poses (merged on top of the base pose) */
export function kf(frames: [number, Partial<Pose>][], ease: (t: number) => number = easeInOut) {
  return (s: number, _u: number, x: ActX): Partial<Pose> => {
    const full = frames.map(([t, ps]) => [t, { ...x.base, ...ps } as Pose] as [number, Pose]);
    if (s <= full[0][0]) return full[0][1];
    for (let i = 0; i < full.length - 1; i++) {
      const [ta, pa] = full[i], [tb, pb] = full[i + 1];
      if (s <= tb) return lerpPose(x.d, pa, pb, ease((s - ta) / Math.max(1e-4, tb - ta)));
    }
    return full[full.length - 1][1];
  };
}

// ---------------------------------------------------------------- kinematics
const egy = (s: Seg, t: number) => { const p = clamp((t - s.t0) / Math.max(1e-4, s.t1 - s.t0), 0, 1); return s.ease ? easeInOut(p) : p; };
export function posAt(def: ActorDef, t: number): number {
  let x = def.x0;
  for (const s of def.segs) {
    if (t >= s.t1) x = s.x1;
    else if (t >= s.t0) { x = lerp(s.x0, s.x1, egy(s, t)); break; }
    else break;
  }
  return x;
}
export function phaseAt(def: ActorDef, t: number): { phase: number; gait: Gait; v: number; moving: boolean } {
  let ph = 0; let gait: Gait = def.fixedGait || 'walk'; let moving = false;
  for (const s of def.segs) {
    if (s.t0 > t) break;
    if (s.mode === 'walk' || s.mode === 'run') {
      const g = s.gait || (s.mode === 'run' ? 'run' : 'walk');
      const dist = Math.abs(s.x1 - s.x0) * egy(s, t);
      ph += dist / GAITS[g].Lc;
      if (t < s.t1) { gait = g; moving = true; }
    }
  }
  const v = Math.abs(posAt(def, t + 0.02) - posAt(def, t - 0.02)) / 0.04;
  return { phase: ph, gait, v, moving };
}
export function facingAt(def: ActorDef, t: number): number {
  const f = def.facing;
  let i = -1;
  for (let j = 0; j < f.length; j++) if (f[j][0] <= t) i = j; else break;
  if (i < 0) return f[0]?.[1] ?? 1;
  const prev = i > 0 ? f[i - 1][1] : f[i][1];
  const k = sstep(0, 0.2, t - f[i][0]);
  let v = lerp(prev, f[i][1], k);
  if (Math.abs(v) < 0.09) v = v < 0 ? -0.09 : 0.09;
  return v;
}

export interface Env { wind: (t: number) => number; groundY: number }
export interface Frame { J: Joints; face: FaceState; lagHead: V2; lagHead2: V2; lagHem: V2; speaking: boolean; def: ActorDef; head: V2 }

function basePoseAt(def: ActorDef, t: number): { pose: Pose; ox: number; facing: number; x: number } {
  const d = def.d;
  const seed = def.seed ?? d.seed;
  const x = posAt(def, t);
  const facing = facingAt(def, t);
  const ph = phaseAt(def, t);
  const idle = idlePose(d, t, seed);
  let pose = idle;
  const run = ph.gait === 'run' || ph.gait === 'panic';
  const w = def.fixedGait ? 1 : ph.moving ? sstep(run ? 160 : 12, run ? 420 : 70, ph.v) : 0;
  if (w > 0) pose = lerpPose(d, idle, gaitPose(d, ph.phase, def.fixedGait || ph.gait), w);
  // speaking beat gestures (hands carry the energy, body settles)
  const line = def.lines.find((l) => t >= l.t0 - 0.05 && t <= l.t1 + 0.1);
  const busy = def.acts.some((a) => t >= a.t0 && t <= a.t1 && a.noGesture);
  if (line && w < 0.3 && !busy) {
    const s = t - line.t0;
    const e = (line.loud ?? 1);
    let beat = 0;
    for (const b of line.beats || []) { const dt = t - b; if (dt > -0.12 && dt < 0.5) beat = Math.max(beat, dt < 0 ? 1 + dt / 0.12 : Math.exp(-dt * 5)); }
    const g = { ...pose };
    g.handF = hand(62 + 26 * noise(s * 1.6, seed) + beat * 40, 40 + 22 * noise(s * 1.9 + 4, seed) - beat * 78 * e, 'sh', 0);
    g.handB = hand(30 + 14 * noise(s * 1.2 + 9, seed), 90 + 16 * noise(s * 1.5 + 2, seed) - beat * 20, 'sh', 0);
    g.head = pose.head + 0.05 * noise(s * 2.3, seed) - beat * 0.06;
    g.lean = pose.lean + beat * 0.04;
    pose = lerpPose(d, pose, g, sstep(0, 0.25, s) * (1 - w));
  }
  // acting overlays
  for (const a of def.acts) {
    if (t < a.t0 || t > a.t1) continue;
    const fade = a.fade ?? 0.14;
    const wt = Math.min(sstep(a.t0, a.t0 + fade, t), 1 - sstep(a.t1 - fade, a.t1, t));
    const part = a.fn(t - a.t0, (t - a.t0) / Math.max(1e-4, a.t1 - a.t0), { d, t, base: pose, id: def.id });
    pose = lerpPose(d, pose, { ...pose, ...part } as Pose, wt);
  }
  // hit reactions
  for (const j of def.jolts || []) {
    const dt = t - j.t;
    if (dt < 0 || dt > 1.4) continue;
    const k = (Math.exp(-dt * 4.5) - Math.exp(-dt * 30)) * 1.45 * j.mag;
    pose = { ...pose, head: pose.head - 0.55 * k, lean: pose.lean - 0.22 * k, rx: pose.rx - 22 * k * (j.dir ?? 1), squash: pose.squash * (1 - 0.05 * k), chest: pose.chest - 0.2 * k };
  }
  return { pose, ox: x, facing, x };
}

export function headWorld(def: ActorDef, t: number, groundY: number): V2 {
  const { pose, ox, facing } = basePoseAt(def, t);
  const sp = spineOf(def.d, pose);
  const th = pose.rot * facing;
  const sx = sp.C[0] * facing * def.d.scale, sy = sp.C[1] * def.d.scale * pose.squash;
  return [ox + sx * Math.cos(th) - sy * Math.sin(th), groundY + (def.lane ?? 0) + sx * Math.sin(th) + sy * Math.cos(th)];
}

export function evalActor(def: ActorDef, t: number, env: Env, defs: Record<string, ActorDef>): Frame {
  const d = def.d;
  const seed = def.seed ?? d.seed;
  const { pose, ox, facing } = basePoseAt(def, t);
  const oy = env.groundY + (def.lane ?? 0);
  // face: keyed expression, act modifiers, blink, speech
  let face = faceAt(def.face, t);
  for (const a of def.acts) if (a.face && t >= a.t0 && t <= a.t1) {
    const m = a.face(t - a.t0, (t - a.t0) / Math.max(1e-4, a.t1 - a.t0));
    const wt = Math.min(sstep(a.t0, a.t0 + 0.12, t), 1 - sstep(a.t1 - 0.12, a.t1, t));
    face = { ...face }; for (const k of Object.keys(m) as (keyof FaceState)[]) face[k] = lerp(face[k], face[k] + (m[k] as number), wt);
  }
  // gaze
  let gk: GazeKey | undefined, gprev: GazeKey | undefined;
  for (let i = 0; i < def.gaze.length; i++) { if (def.gaze[i].t <= t) { gprev = gk; gk = def.gaze[i]; } else break; }
  const head0 = headWorld(def, t, env.groundY);
  const gazeVec = (k?: GazeKey): V2 => {
    if (!k) return [0.2, 0];
    const to = k.to;
    if (to === 'fwd') return [0.3, 0];
    let tp: V2 | null = null;
    if (Array.isArray(to)) tp = to as V2;
    else if (defs[to as string]) tp = headWorld(defs[to as string], t, env.groundY);
    if (!tp) return [0.3, 0];
    const dx = (tp[0] - head0[0]) * (facing < 0 ? -1 : 1), dy = tp[1] - head0[1];
    const len = Math.hypot(dx, dy) || 1;
    return [clamp((dx / len) * 1.2, -1.1, 1.1), clamp((dy / len) * 1.1, -1, 1)] as V2;
  };
  const gv = gazeVec(gk);
  const gp = gprev ? gazeVec(gprev) : gv;
  const gm = gk ? sstep(0, 0.18, t - gk.t) : 1;
  face = { ...face };
  face.gx += lerp(gp[0], gv[0], gm) + noise(t * 0.9, seed) * 0.12;
  face.gy += lerp(gp[1], gv[1], gm) + noise(t * 0.8 + 5, seed) * 0.08;
  face.turn += (gk && gk.turn !== undefined ? gk.turn : 0) * gm;
  // blink
  (face as FaceState & { _blink?: number })._blink = blinkAmount(seed * 3.1, t, def.blinks || [], face.eyeOpen < 0.6 ? 1 : 0);
  // lip sync
  let speaking = false;
  for (const l of def.lines) {
    if (t >= l.t0 - 0.06 && t <= l.t1 + 0.15) {
      const v = visemeAt(buildTrack(l.text, l.t0, l.t1), t);
      if (v) { face = mixViseme(face, v, l.loud ?? 1); speaking = true; }
      if (face.tremble > 0.1) face.mouthW += noise(t * 30, seed) * face.tremble * 0.06;
    }
  }
  const pose2 = { ...pose, head: pose.head + face.nod + face.tilt * 0.6 };
  const J = solveBody(d, pose2, ox, oy, facing);
  // secondary motion: hair / clothes follow the body a beat later (delayed copy of the head position)
  const lagAt = (dt: number): V2 => {
    const hp = headWorld(def, t - dt, env.groundY);
    const dx = (hp[0] - head0[0]) * (facing < 0 ? -1 : 1), dy = hp[1] - head0[1];
    return [clamp(dx * 0.5, -d.headR * 0.5, d.headR * 0.5), clamp(dy * 0.5 + 3, -d.headR * 0.5, d.headR * 0.4)];
  };
  const lagHead = lagAt(0.06), lagHead2 = lagAt(0.13), lagHem = lagAt(0.1);
  void toWorld;
  return { J, face, lagHead, lagHead2, lagHem: [lagHem[0] * 1.2, lagHem[1]], speaking, def, head: head0 };
}
