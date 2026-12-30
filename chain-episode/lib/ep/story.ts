// The episode: scenes, camera, acting, subtitles and the baked audio timeline. Pure function of time => seekable, frame exact.
import { clamp, lerp, smooth, seg, hash, TAU, easeOut, frac } from './math';
import { P, Pose, CharSpec, Light, drawCharacter, lerpPose, ANK, HIPW, PH } from './rig';
import { gait, RUN, WALK, STRUT, poseTrack, trk, withIdle, sitPose, PK, stanceWide } from './motion';
import { FaceP, faceTrack, blinkAmt, FKey, F } from './face';
import * as K from './cast';
import * as Wd from './world';
import { Ev, voiceEvents } from './audio';

type Ctx = CanvasRenderingContext2D;
export const FPS = 60;   // 60 fps render (was 24 in the browser build)
export const DUR = 49.4;
const { W, H, GY } = Wd;
const S1 = 1.15;
interface Rect { x: number; y: number; w: number; h: number }
interface Actor { pose: Pose; x: number; y: number; s: number; yaw: number; hold?: { L?: string; R?: string }; rolled?: number; lift?: number; clip?: Rect | null; hide?: boolean }

// ------------------------------------------------------------------ helpers
function integ(fn: (t: number) => number) {
  const N = Math.ceil(DUR * 100);
  const a = new Float64Array(N + 3);
  for (let i = 1; i <= N + 2; i++) a[i] = a[i - 1] + fn((i - 1) / 100) * 0.01;
  return (t: number) => {
    const x = clamp(t, 0, DUR) * 100, i = Math.floor(x);
    return a[i] + (a[i + 1] - a[i]) * (x - i);
  };
}
const wcFanSpd = (t: number) => (t < 24 ? 14 : t < 26.2 ? 14 * Math.exp(-(t - 24) * 1.6) + 1.2 : t < 27.45 ? 1.2 : lerp(1.2, 16, smooth(seg(t, 27.45, 27.9))));
const corFanSpd = (t: number) => 12 * lerp(1, 0.4, smooth(seg(t, 30.5, 30.8)));
const wcFan = integ(wcFanSpd), corFan = integ(corFanSpd), offFan = integ(() => 9);
const bump = (t: number, a: number, b: number, c: number) => (t < a || t > c ? 0 : t < b ? smooth((t - a) / (b - a)) : 1 - smooth((t - b) / (c - b)));

function camera(ctx: Ctx, fx: number, fy: number, z: number, T: number, shake = 0, rot = 0) {
  ctx.translate(W / 2 + shake * Math.sin(T * 131.7) * 10, H / 2 + shake * Math.cos(T * 97.3) * 10);
  ctx.rotate(rot);
  ctx.scale(z, z);
  ctx.translate(-fx, -fy);
}

function drawActor(ctx: Ctx, T: number, spec: CharSpec, fn: (t: number) => Actor, face: (t: number) => FaceP, who: string, light: Light, blinks: (number | [number, number])[] = []) {
  const a = fn(T);
  if (a.hide) return;
  const pa = fn(T - 0.07);
  const f = K.lipFace(who, T, face(T));
  drawCharacter(ctx, {
    spec, pose: a.pose, face: f, blink: blinkAmt(T, spec.seed, blinks), x: a.x, y: a.y, s: a.s, yaw: a.yaw, T,
    prev: { pose: pa.pose, x: pa.x, y: pa.y, s: pa.s, yaw: pa.yaw }, hold: a.hold, rolled: a.rolled, hairLift: a.lift, clip: a.clip ?? null,
  }, light);
}

const knockShake = (T: number, times: number[], A: number) => {
  let s = 0;
  for (const t of times) { const dt = T - t; if (dt > 0 && dt < 0.7) s += A * Math.exp(-dt * 8) * Math.cos(dt * 70); }
  return s;
};
const KNOCKS = [18.55, 18.9, 19.25];
const SCREAM_T = 27.5;

// ------------------------------------------------------------------ WASHROOM state
const flick = (T: number, f: number) => 1 - f * (hash(Math.floor(T * 16)) > 0.74 ? 0.62 : 0) - f * 0.08 * Math.sin(T * 90);
function wcBright(T: number) {
  if (T < 7.9) return flick(T, 0.55);
  if (T < 13.9) return flick(T, 0.3);
  if (T < 18.4) return flick(T, 0.3 + 0.7 * smooth(seg(T, 14, 17.5)));
  if (T < 24) return flick(T, 0.5);
  if (T < 27.45) return 0.9;
  if (T < 27.6) return 1.5;
  if (T < 29.2) return flick(T, 0.6);
  return 1;
}
const doorCub = (T: number) => trk([[0, 0], [11.9, 0], [12.15, 1.3], [12.2, 1.3], [12.32, 0], [12.52, 0], [12.62, 1.55], [12.72, 1.38], [12.82, 1.45], [99, 1.45]], T);
const doorEnt = (T: number) => (T < 11.3 ? 1.2 : 1.2 * (1 - easeOut(seg(T, 11.3, 11.5))) + (T > 11.5 ? 0.1 * Math.exp(-(T - 11.5) * 14) * Math.abs(Math.cos((T - 11.5) * 30)) : 0));
function wcState(T: number): Wd.WCState {
  const scream = T > SCREAM_T - 0.05 && T < 28.9 ? 7 * Math.exp(-(T - SCREAM_T) * 2.2) * Math.cos((T - SCREAM_T) * 80) : 0;
  const slam = T > 11.3 && T < 11.7 ? 4 * Math.exp(-(T - 11.3) * 10) * Math.cos((T - 11.3) * 60) : 0;
  const slam2 = T > 12.32 && T < 12.7 ? 3 * Math.exp(-(T - 12.32) * 10) * Math.cos((T - 12.32) * 60) : 0;
  const shake = knockShake(T, KNOCKS, 3) + scream + slam + slam2;
  return {
    bright: wcBright(T), fan: wcFan(T), fanSpd: wcFanSpd(T), doorEnt: doorEnt(T), doorCub: doorCub(T), shake,
    scatter: T > SCREAM_T ? SCREAM_T : null, wobble: shake * 0.4, glow: T > 29.2 ? 0.5 * smooth(seg(T, 29.2, 29.8)) * (1 - smooth(seg(T, 30.2, 30.6))) : 0,
  };
}
function corState(T: number, camX: number, door: number, o: Partial<Wd.CorState> = {}): Wd.CorState {
  const sign = knockShake(T, KNOCKS, 0.5) * 0.7 + (T > SCREAM_T && T < 29.3 ? 0.6 * Math.exp(-(T - SCREAM_T) * 1.8) * Math.cos((T - SCREAM_T) * 22) : 0);
  const shake = knockShake(T, KNOCKS, 2.5) + (T > SCREAM_T && T < 29.2 ? 5 * Math.exp(-(T - SCREAM_T) * 1.6) * Math.cos((T - SCREAM_T) * 80) : 0) + (T > 11.2 && T < 11.6 ? 4 * Math.exp(-(T - 11.2) * 10) * Math.cos((T - 11.2) * 60) : 0);
  return { camX, door, shake, sign, scatter: T > SCREAM_T ? SCREAM_T : null, fan: corFan(T), fanSpd: corFanSpd(T), ...o };
}

// ------------------------------------------------------------------ RAFI
const STAND = P({ fLx: HIPW + 4, fRx: -HIPW - 4 });
const SX = 400; // Rafi's spot at the sinks
const BELT: Partial<Pose> = { aLt: 1, aLx: 26, aLy: 232, aLz: 28, hLc: 1 };
const ZP = (y: number, o: Partial<Pose> = {}): Partial<Pose> => ({ ...BELT, aRt: 1, aRx: -6, aRy: y, aRz: 34, hRc: 1, hRu: 0.2, ...o });
const BOTH = (y: number, o: Partial<Pose> = {}): Partial<Pose> => ({ aLt: 1, aLx: 10, aLy: y - 2, aLz: 36, aRt: 1, aRx: -8, aRy: y, aRz: 36, hLc: 1, hRc: 1, ...o });
const WIDE = (w: number) => stanceWide(w, 2);
const FIST = { aLt: 0, aRt: 0, hLc: 1, hRc: 1 };
const STUCK: PK[] = [
  { t: 12.8, p: { ...ZP(172), lean: 0.05 } },
  { t: 13.35, p: { ...ZP(200), lean: 0.12, py: -4 }, e: 'l' },
  { t: 13.8, p: { ...ZP(200), lean: 0.1, py: -4 } },
  { t: 14.05, p: { ...ZP(202) } },
  { t: 14.18, p: { ...ZP(218), lean: -0.1, py: 3 }, e: 'o' },
  { t: 14.32, p: { ...ZP(198), lean: 0.04, py: -6 }, e: 'i' },
  { t: 14.7, p: { ...BOTH(200), lean: 0.08, py: -6 } },
  { t: 14.88, p: { ...BOTH(220), lean: -0.22, py: 6, ...WIDE(12) }, e: 'o' },
  { t: 15.05, p: { ...BOTH(198), lean: 0.12, py: -14, ...WIDE(12) }, e: 'i' },
  { t: 15.6, p: { ...BOTH(200), lean: 0.14, py: -30, ...WIDE(30) } },
  { t: 16.6, p: { ...BOTH(206), lean: 0.2, py: -38, ...WIDE(34) } },
  { t: 17.5, p: { ...BOTH(210), lean: 0.26, py: -44, ...WIDE(38), hPitch: 0.2 } },
  { t: 18.4, p: { ...BOTH(208), lean: 0.22, py: -40, ...WIDE(36) } },
  { t: 19.55, p: { ...BOTH(204), lean: 0.1, py: -36, ...WIDE(34), sRoll: 0.08, hYaw: -0.4 }, e: 'o' },
  { t: 20.8, p: { ...BOTH(200), lean: 0.16, py: -36, ...WIDE(32), hYaw: 0 } },
  { t: 21.1, p: { ...BELT, aRt: 0, aRp: 1.75, aRr: 0.45, aRe: 1.5, hRc: 1, hRi: 1, lean: 0.1, py: -30, ...WIDE(28) }, e: 'o' },
  { t: 21.9, p: { ...ZP(200), lean: 0.16, py: -34, ...WIDE(30), hPitch: 0.12 } },
  { t: 22.5, p: { ...FIST, aLp: 1.2, aRp: 1.2, aLe: 2.1, aRe: 2.1, aLr: 0.3, aRr: 0.3, py: -36, lean: 0.05, ...WIDE(36) }, e: 'o' },
  { t: 23.0, p: { ...FIST, aLp: 1.35, aRp: 1.35, aLe: 2.3, aRe: 2.3, aLr: 0.2, aRr: 0.2, py: -26, lean: -0.08, ...WIDE(38) } },
  { t: 23.5, p: { ...FIST, aLp: 1.0, aRp: 1.0, aLe: 2.5, aRe: 2.5, aLr: 0.1, aRr: 0.1, py: -20, lean: -0.02, ...WIDE(30) } },
  { t: 24.2, p: { py: -10, lean: 0.03, ...WIDE(20), hLc: 0.6, hRc: 0.6 } },
  { t: 24.6, p: { breath: 1.8, py: -2, aLr: 0.4, aRr: 0.4, lean: -0.05, ...WIDE(20), hPitch: -0.1 }, e: 'o' },
  { t: 25.3, p: { breath: 1.9, py: -1, aLr: 0.4, aRr: 0.4, lean: -0.05, ...WIDE(20), hPitch: -0.1 } },
  { t: 25.9, p: { breath: 0, py: -14, lean: 0.06, ...WIDE(22) } },
  { t: 26.5, p: { ...BOTH(204), py: -40, lean: 0.25, ...WIDE(36), hPitch: 0.25 } },
  { t: 27.3, p: { ...BOTH(212), py: -46, lean: 0.32, ...WIDE(38), hPitch: 0.3 } },
  { t: 27.5, p: { ...BOTH(255), py: 0, lean: -0.3, ...WIDE(30), hPitch: -0.2 }, e: 'o' },
  { t: 27.66, p: { ...FIST, hLc: 0, hRc: 0, hLs: 1, hRs: 1, aLp: 2.9, aRp: 2.9, aLr: 0.7, aRr: 0.7, aLe: 0.3, aRe: 0.3, lean: -0.55, hPitch: -0.45, py: 16, ...WIDE(30), squash: -0.05 }, e: 'o' },
  { t: 28.6, p: { ...FIST, hLc: 0, hRc: 0, hLs: 1, hRs: 1, aLp: 2.7, aRp: 2.7, aLr: 0.8, aRr: 0.8, aLe: 0.5, aRe: 0.5, lean: -0.5, hPitch: -0.4, py: 10, ...WIDE(30) } },
  { t: 29.05, p: { lean: 0.32, py: -34, ...WIDE(26), hPitch: 0.3, aLp: 0.4, aRp: 0.4 } },
  { t: 29.15, p: { ...ZP(172), lean: 0.28, py: -26, hPitch: 0.2, ...WIDE(20) } },
  { t: 29.45, p: { ...ZP(214), lean: 0.26, py: -24, hPitch: 0.2, ...WIDE(20) }, e: 'l' },
  { t: 29.85, p: { lean: 0.05, py: -6, ...WIDE(8), breath: 0.4, hPitch: 0.1 } },
  { t: 30.1, p: { aRp: 2.3, aRr: 0.3, aRe: 2.5, hRc: 0.2, lean: 0.0, ...WIDE(8) } },
  { t: 30.4, p: { aRp: 2.05, aRr: 0.25, aRe: 2.25, hRc: 1, hRi: 1, lean: -0.04, py: 0, ...WIDE(8) } },
  { t: 30.7, p: { lean: -0.06 } },
];
const trAmp = (T: number) => 2.4 * smooth(seg(T, 15.4, 16.2)) * (1 - smooth(seg(T, 18.3, 18.8))) + 2.4 * smooth(seg(T, 26.5, 26.9)) * (1 - smooth(seg(T, 27.45, 27.5))) + 1.0 * smooth(seg(T, 22.2, 22.6)) * (1 - smooth(seg(T, 23.9, 24.2))) + 0.8 * smooth(seg(T, 19.5, 19.8)) * (1 - smooth(seg(T, 20.6, 20.9)));

const HOOK: PK[] = [
  { t: 0, p: { lean: 0.0 } }, { t: 1.2, p: { lean: 0.02, hPitch: 0.02 } }, { t: 3.0, p: { hPitch: 0.1, aLp: 0.1, lean: 0.04 } }, { t: 4.0, p: { hPitch: -0.05, py: 2, lean: 0.0 } },
  { t: 5.4, p: { lean: 0.2, hPitch: 0.12, py: -8 } }, { t: 6.9, p: { lean: 0.06, hPitch: 0.3, py: -14, breath: 0.2 } }, { t: 8, p: { lean: 0.06, hPitch: 0.3, py: -14 } },
];

const rafiBlinks = K.rafiExtraBlinks;
function rafiActor(T: number): Actor {
  const rolled = T > 23.25 ? 1 : 0;
  const base: Actor = { pose: STAND, x: SX, y: GY, s: S1, yaw: 0.45, rolled };
  if (T < 7.9) {
    return { ...base, x: 440, yaw: 0.3, pose: withIdle(poseTrack(HOOK, T, STAND), T, 1, 1.5), rolled: 0 };
  }
  if (T < 11.3) { // corridor run (see runX)
    const r = runState(T);
    return { pose: r.pose, x: r.x, y: r.y, s: r.s, yaw: r.yaw, hold: { L: 'folder' }, clip: r.clip, hide: false };
  }
  if (T < 12.8) {
    const x0 = 930, d0 = 80;
    if (T < 12.0) { const u = (T - 11.3) / 0.7, x = x0 - 600 * u; return { pose: gait(d0 + 600 * u, RUN, { aLp: 0.4 }), x, y: GY, s: S1, yaw: -Math.PI / 2, hold: { L: 'folder' } }; }
    if (T < 12.3) {
      const u = seg(T, 12.0, 12.3), x = 330 - 160 * smooth(u), dist = d0 + 600 + (330 - x);
      const w = smooth(seg(T, 12.0, 12.14));
      const pose = lerpPose(gait(dist, RUN), gait(dist, WALK, { aRt: 1, aRx: -25, aRy: 200, aRz: -85, aLp: 0.3 }), w);
      return { pose, x, y: GY, s: S1, yaw: -Math.PI / 2, hold: { L: 'folder' }, clip: x < 300 ? { x: 112, y: 560, w: 188, h: 900 } : null };
    }
    if (T < 12.58) return { ...base, hide: true };
    const u = seg(T, 12.58, 12.9), x = 170 + (SX - 170) * u, dist = 700 + (x - 170);
    const waddle = gait(dist, WALK, { aLt: 1, aLx: 26, aLy: 232, aLz: 28, aRt: 1, aRx: -26, aRy: 232, aRz: 28, hLc: 1, hRc: 1, lean: 0.12 });
    return { pose: lerpPose(waddle, poseTrack(STUCK, T, STAND), smooth(seg(T, 12.78, 12.9))), x, y: GY, s: S1, yaw: lerp(-Math.PI / 2 + 0.2, 0.45, smooth(seg(T, 12.7, 12.95))), clip: x < 300 ? { x: 112, y: 560, w: 188, h: 900 } : null };
  }
  if (T < 30.6) {
    const p = poseTrack(STUCK, T, STAND);
    const tr = trAmp(T);
    p.px += tr * Math.sin(T * 83); p.py += tr * 0.7 * Math.sin(T * 71 + 1);
    const yaw = 0.45 - 0.25 * smooth(seg(T, 27.4, 27.7)) * (1 - smooth(seg(T, 28.5, 29.0)));
    return { ...base, pose: withIdle(p, T, 1, T > 24.3 && T < 26 ? 0.4 : 0.8), yaw, lift: T > 27.5 && T < 29.1 ? 1 : 0 };
  }
  return corridorRafi(T);
}

// ---- corridor run (S2)
const RUN_V = (2194 + 150) / 2.35, RUN_T0 = 7.9, RUN_T1 = 10.25, DEC = 0.6, DOORX = 2500;
const runX = (t: number) => {
  if (t < RUN_T1) return -150 + RUN_V * (t - RUN_T0);
  const L = (RUN_V * DEC) / 2, u = clamp((t - RUN_T1) / DEC, 0, 1);
  return 2194 + L * (1 - (1 - u) * (1 - u));
};
const JT0 = 9.354, JT1 = 9.904;
const DOORRECT: Rect = { x: Wd.DOOR_X, y: 600, w: Wd.DOOR_W, h: 830 };
function runState(T: number): { pose: Pose; x: number; y: number; s: number; yaw: number; clip: Rect | null } {
  const x = runX(T), dist = x + 150;
  let pose = gait(dist, RUN);
  const stopW = smooth(seg(T, 10.5, 10.85));
  if (stopW > 0) pose = lerpPose(pose, P({ ...STAND, aRt: T > 10.85 ? 1 : 0 }), stopW);
  // jump over the wet-floor sign: crouch -> airborne arc (limbs spread/tucked) -> landing squash + recover
  const wJ = Math.min(smooth(seg(T, 9.28, 9.36)), 1 - smooth(seg(T, 9.86, 9.99)));
  if (wJ > 0) {
    const u = clamp((T - JT0) / (JT1 - JT0), 0, 1), arc = 4 * u * (1 - u);
    const air = P({ py: 150 * arc - 8 + 14, lean: 0.22, fLx: HIPW, fLz: 70, fLy: ANK + 55 + 80 * arc, fLp: 0.2, fRx: -HIPW, fRz: -50, fRy: ANK + 70 + 60 * arc, fRp: -0.5, aLp: 2.1, aRp: -0.3, aLe: 0.2, aRe: 0.6, aLr: 0.4, aRr: 0.3, hLc: 0.1, hRc: 1, squash: -0.04 * arc, breath: 0.2 });
    pose = lerpPose(pose, air, wJ);
  }
  const land = bump(T, 9.88, 9.93, 10.12);
  if (land > 0) { pose = { ...pose, squash: 0.14 * land, py: pose.py - 22 * land, lean: pose.lean + 0.15 * land }; }
  // arriving at the door: grab the handle, pull, step in
  let y = GY, s = S1, yaw = Math.PI / 2, clip: Rect | null = null;
  if (T > 10.8) {
    const grab = smooth(seg(T, 10.8, 10.95));
    pose = { ...pose, aRt: grab * (1 - smooth(seg(T, 11.12, 11.2))), aRx: -22, aRy: 292, aRz: 100, hRc: 0.9 };
    const u = smooth(seg(T, 11.0, 11.26));
    y = GY - 52 * u; s = S1 * (1 - 0.09 * u); yaw = lerp(Math.PI / 2, 2.7, smooth(seg(T, 11.02, 11.24)));
    if (u > 0.04) clip = DOORRECT;
    pose = withIdle(pose, T, 2, 0.3);
    return { pose: { ...pose, lean: pose.lean + 0.18 * (1 - u) }, x: x + 12 * u, y, s, yaw, clip };
  }
  return { pose: withIdle(pose, T, 2, 0.2), x, y, s, yaw, clip };
}
const runDoor = (T: number) => trk([[0, 0], [10.86, 0], [11.12, 1.25], [11.2, 1.25], [11.3, 0.45], [99, 0]], T, 's');

// ---- corridor strut (S7, slow motion u = scene time)
const SM = 0.4;
const uOf = (T: number) => (T - 30.6) * SM;
function corridorRafi(T: number): Actor {
  const u = uOf(T), rolled = 1;
  const dist1 = clamp(u - 0.55, 0, 0.3) * 300, dist2 = Math.max(0, u - 0.85) * 380;
  const dist = dist1 + dist2;
  const x = DOORX + dist2;
  const walking = u > 0.5;
  const y = GY - 56 * (1 - smooth(seg(u, 0.55, 0.85))), s = S1 * (0.92 + 0.08 * smooth(seg(u, 0.55, 0.85)));
  const yaw = u < 0.82 ? lerp(0.05, 0.25, smooth(seg(u, 0.3, 0.8))) : lerp(0.25, Math.PI / 2, smooth(seg(u, 0.82, 1.12)));
  let pose = walking ? gait(dist + 40, STRUT, { aLp: 0.1 }) : STAND;
  const sw = smooth(seg(u, 0.3, 0.55));
  if (!walking) pose = lerpPose(STAND, P({ ...STAND, lean: -0.05, hRoll: 0.08 }), sw);
  else pose = lerpPose(P({ ...STAND, lean: -0.05 }), pose, smooth(seg(u, 0.5, 0.6)));
  pose = withIdle(pose, T * SM + 30, 3, 0.8);
  return { pose, x, y, s, yaw, rolled, hold: { L: 'folder' }, clip: u < 0.74 ? { x: 2395, y: 560, w: 250, h: 880 } : null };
}

// ------------------------------------------------------------------ SAJIB
function sajibActor(T: number): Actor {
  const s = S1, base: Actor = { pose: P({}), x: 2330, y: GY, s, yaw: Math.PI / 2 };
  if (T >= 30.6) {
    const u = uOf(T);
    const x = lerp(2000, 2430, smooth(seg(u, 0.55, 1.76)));
    const d = (x - 2000) + 30;
    const p = gait(d, RUN, { aLp: 1.0, hLc: 1, hRc: 1 });
    return { ...base, x, pose: withIdle(p, T, 5, 0.2), hide: u < 0.55 };
  }
  const hop = Math.sin(T * 8.5);
  const need = { fLx: HIPW - 14, fRx: -HIPW + 14, fLy: ANK + 14 * Math.max(0, hop), fRy: ANK + 14 * Math.max(0, -hop), py: -10 - 7 * Math.abs(hop), lean: 0.06 };
  const kz = 52 + 44 * Math.max(bump(T, 18.43, 18.55, 18.66), bump(T, 18.78, 18.9, 19.01), bump(T, 19.13, 19.25, 19.36));
  const knockW = smooth(seg(T, 18.35, 18.5)) * (1 - smooth(seg(T, 19.38, 19.5)));
  let pose = P({ ...need, aRt: knockW, aRx: -22, aRy: 318, aRz: kz, hRc: 1, aLt: 1, aLx: 22, aLy: 195, aLz: 34, hLc: 0.8 });
  if (T > 19.4) {
    const talk = bump(T, 19.4, 19.6, 20.6);
    pose = P({ ...need, aRt: 0, aRp: 1.2 * talk + 0.05, aRr: 0.5 * talk + 0.14, aRe: 1.1 * talk + 0.25, hRc: 0.05, hRs: 1, aLt: 1, aLx: 22, aLy: 195, aLz: 34, hLc: 0.8, hRoll: 0.18 * talk, lean: 0.1 });
    const w = bump(T, 20.2, 20.4, 20.7); // glances at the wrist watch
    pose = lerpPose(pose, P({ ...need, aLt: 0, aLp: 1.5, aLe: 2.1, aLr: 0.2, aRt: 1, aRx: 6, aRy: 270, aRz: 55, hLc: 0.2 }), w);
  }
  if (T > 27.4) { // scream: startled back, hands over ears
    const k = smooth(seg(T, 27.55, 27.75)) * (1 - smooth(seg(T, 29.0, 29.3)));
    pose = lerpPose(pose, P({ lean: -0.3, py: 14, aLt: 0, aRt: 0, aLp: 2.7, aRp: 2.7, aLe: 2.4, aRe: 2.4, aLr: 0.3, aRr: 0.3, hLc: 1, hRc: 1, hRoll: 0.2, fLx: HIPW + 12, fRx: -HIPW - 12 }), k);
  }
  const back = T > 27.4 ? -40 * smooth(seg(T, 27.55, 27.8)) * (1 - smooth(seg(T, 29.2, 29.4))) : 0;
  return { ...base, x: 2330 + back, pose: withIdle(pose, T, 5, 0.3) };
}
const sajibFace = (T: number) => faceTrack(K.SAJIB_FACE, T);

// ------------------------------------------------------------------ EXTRAS
const B1 = 900, B2 = 2780;
const EX_FACE: Record<string, FKey[]> = {
  nerv: [{ t: 0, e: 'dread', k: 0.45 }, { t: 18.5, e: 'surprised', k: 0.8, d: 0.08 }, { t: 19.6, e: 'think', k: 0.5, d: 0.3 }, { t: 27.5, e: 'shock', k: 1, d: 0.08 }, { t: 29, e: 'panic', k: 0.6, d: 0.4 }, { t: 30.9, e: 'awe', k: 0.8, d: 0.3 }, { t: 33.5, e: 'grin', k: 0.6, d: 0.5 }],
  girl: [{ t: 0, e: 'bored', k: 0.8 }, { t: 18.55, e: 'annoyed', k: 0.6, d: 0.1 }, { t: 19.5, e: 'bored', k: 0.6 }, { t: 27.5, e: 'shock', k: 1, d: 0.08 }, { t: 29, e: 'surprised', k: 0.6, d: 0.3 }, { t: 31, e: 'awe', k: 0.7, d: 0.4 }, { t: 33, e: 'soft', k: 0.9, d: 0.5, o: { blush: 0.5 } }],
  lad: [{ t: 0, e: 'bored', k: 0.6 }, { t: 18.55, e: 'confused', k: 0.7, d: 0.1 }, { t: 19.6, e: 'holdLaugh', k: 0.4, d: 0.3 }, { t: 27.5, e: 'shock', k: 0.9, d: 0.08 }, { t: 29, e: 'grin', k: 0.7, d: 0.3 }, { t: 31, e: 'awe', k: 1, d: 0.3 }],
  reader: [{ t: 0, e: 'think', k: 0.7 }, { t: 8.9, e: 'surprised', k: 0.8, d: 0.2 }, { t: 10, e: 'think', k: 0.7, d: 0.4 }],
  cleaner: [{ t: 0, e: 'neutral' }, { t: 9.85, e: 'shock', k: 0.9, d: 0.1 }, { t: 10.6, e: 'annoyed', k: 0.5, d: 0.3 }, { t: 18.55, e: 'surprised', k: 0.5, d: 0.1 }, { t: 27.5, e: 'shock', k: 1, d: 0.08 }, { t: 29, e: 'panic', k: 0.5, d: 0.4 }, { t: 31.2, e: 'awe', k: 0.8, d: 0.3 }, { t: 32.6, e: 'smug', k: 0.8, d: 0.4 }],
};
const exFace = (kind: string, T: number) => faceTrack(EX_FACE[kind], T);
function seated(kind: string, x: number, yaw0: number, T: number, seed: number): Actor {
  const knock = bump(T, 18.45, 18.6, 19.9), scr = bump(T, SCREAM_T, SCREAM_T + 0.1, 29.2), awe = bump(T, 30.9, 31.4, 35.2), run = kind === 'reader' || kind === 'lad' ? bump(T, 8.7, 9.1, 10.2) : 0;
  let p = sitPose({ fLx: HIPW + 8, fRx: -HIPW - 8 });
  if (kind === 'nerv') p = sitPose({ aLp: 1.0, aLe: 1.5, hLc: 1, aRp: 0.9, aRe: 1.4, aRr: 0.2 });
  if (kind === 'girl') p = sitPose({ aRp: 1.4, aRe: 1.8, aRr: 0.1, hRc: 0.7, aLp: 0.9, aLe: 1.3, lean: 0.14, hPitch: 0.25 });
  if (kind === 'lad') p = sitPose({ fLy: ANK + 11 * Math.max(0, Math.sin(T * 7.5)), fRx: -HIPW - 20, lean: -0.1, aLp: 0.7, aLe: 1.0, aRp: 0.8, aRe: 1.1 });
  if (kind === 'reader') p = sitPose({ aLp: 1.45, aLe: 1.95, aLr: 0.1, lean: 0.12, hPitch: 0.18 });
  const react = P({ py: -PH + 120 + 26, lean: -0.2, aLp: 2.2, aRp: 2.0, aLe: 1.8, aRe: 2.1, aLr: 0.5, aRr: 0.5, hLc: 0, hRc: 0, hLs: 1, hRs: 1, fLx: HIPW + 8, fRx: -HIPW - 8, pz: -28, fLz: 78, fRz: 78 });
  p = lerpPose(p, { ...react, py: p.py + 24 }, scr);
  const toDoor = -1.15 - yaw0;
  p = { ...p, hYaw: p.hYaw + toDoor * Math.max(knock, 0) * 0.9 + 0.5 * awe * (yaw0 < 0 ? 1 : -1), lean: p.lean - 0.06 * knock };
  if (awe > 0) p = { ...p, aRp: lerp(p.aRp, 1.9, awe * 0.8), aRe: lerp(p.aRe, 1.5, awe * 0.8) };
  if (run > 0) p = { ...p, hYaw: p.hYaw + 0.9 * run * (yaw0 > 0 ? -1 : 1) };
  const hold = kind === 'nerv' ? { L: scr > 0.5 || T > SCREAM_T + 0.1 ? undefined : 'folder' } : kind === 'girl' ? { R: 'phone' } : kind === 'reader' ? { L: 'folder' } : undefined;
  return { pose: withIdle(p, T, seed, 0.9), x, y: GY, s: 1.12, yaw: yaw0, hold };
}
function cleanerActor(T: number): Actor {
  const mopping = Math.sin(T * 2.4);
  let p = P({ aLt: 1, aLx: 24, aLy: 230, aLz: 40, aRt: 1, aRx: -20, aRy: 150, aRz: 58 + 30 * mopping, lean: 0.1 + 0.04 * mopping, hLc: 1, hRc: 1, aLr: 0.1 });
  if (T > SCREAM_T) { const k = smooth(seg(T, SCREAM_T + 0.04, SCREAM_T + 0.2)); p = lerpPose(p, P({ aLp: 2.4, aRp: 2.2, aLe: 1.2, aRe: 1.4, lean: -0.3, py: 12, hLc: 0, hRc: 0, hLs: 1, hRs: 1 }), k * (1 - smooth(seg(T, 29.3, 29.7)))); }
  if (T >= 31 && T < 35.3) { const k = smooth(seg(T, 31.8, 32.1)); p = lerpPose(P({ aLt: 1, aLx: 24, aLy: 230, aLz: 40, aRt: 1, aRx: -20, aRy: 150, aRz: 58, hLc: 1, hRc: 1 }), P({ aLt: 1, aLx: 24, aLy: 230, aLz: 40, aRt: 0, aRp: 2.1, aRr: 0.6, aRe: 2.3, hRc: 0, hLc: 1, lean: -0.1 }), k); }
  const hasMop = T < SCREAM_T + 0.05 || (T >= 30.6);
  if (T >= 9.8 && T < 10.6) p = { ...p, lean: p.lean - 0.22 * bump(T, 9.85, 10.0, 10.6), py: p.py + 4 };
  return { pose: withIdle(p, T, 7, 0.6), x: 2700, y: GY - 28, s: 1.06, yaw: -1.2, hold: hasMop ? { R: 'mop' } : undefined };
}
function drawFallenMop(ctx: Ctx, T: number) {
  if (T < SCREAM_T + 0.05 || T >= 30.6) return;
  const t = T - SCREAM_T - 0.05, a = Math.min(1.35, 0.5 * 5 * t * t * 1.4 + 0.1), bounce = t > 0.5 ? Math.abs(Math.sin((t - 0.5) * 9)) * 0.1 * Math.exp(-(t - 0.5) * 3) : 0;
  ctx.save(); ctx.translate(2650, GY - 18); ctx.rotate(-1.3 + (a < 1.3 ? a : 1.3) + bounce);
  ctx.strokeStyle = '#1c1424'; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -330); ctx.stroke();
  ctx.strokeStyle = '#c99556'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -330); ctx.stroke();
  ctx.fillStyle = '#e7e2d4'; ctx.fillRect(-46, -10, 92, 30); ctx.strokeStyle = '#1c1424'; ctx.lineWidth = 4; ctx.strokeRect(-46, -10, 92, 30);
  ctx.restore();
}
function drawFlyingFolder(ctx: Ctx, T: number) {
  if (T < SCREAM_T + 0.05 || T > 30.5) return;
  const t = T - SCREAM_T - 0.05;
  const x0 = B2 + 70, y0 = GY - 160, vx = -140, vy = -1000, g = 3000;
  let y = y0 + vy * t + 0.5 * g * t * t, x = x0 + vx * t, rot = t * 9;
  if (y > GY + 10) { const tl = (-vy + Math.sqrt(vy * vy - 2 * g * (y0 - (GY + 10)))) / g; const tb = t - tl; y = GY + 10 - Math.abs(Math.sin(tb * 6)) * 60 * Math.exp(-tb * 4); x = x0 + vx * tl + vx * 0.3 * (t - tl); rot = tl * 9 + 0.2; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = '#f0b43c'; ctx.fillRect(-34, -42, 68, 84); ctx.strokeStyle = '#1c1424'; ctx.lineWidth = 5; ctx.strokeRect(-34, -42, 68, 84); ctx.fillStyle = '#fff6dd'; ctx.fillRect(-20, -26, 40, 6); ctx.restore();
  if (y < GY && t < 0.9) for (let i = 0; i < 4; i++) { const px = x + (i - 1.5) * 24 + Math.sin(t * 9 + i) * 20, py = y - 40 + i * 14 + t * 90; ctx.save(); ctx.translate(px, py); ctx.rotate(t * 5 + i); ctx.fillStyle = '#fff'; ctx.fillRect(-14, -18, 28, 36); ctx.strokeStyle = '#1c1424'; ctx.lineWidth = 3; ctx.strokeRect(-14, -18, 28, 36); ctx.restore(); }
}
function drawSign(ctx: Ctx, T: number) { // "wet floor" sign that wobbles after Rafi's jump
  const w = T > 9.6 ? 0.12 * Math.exp(-(T - 9.6) * 4) * Math.sin((T - 9.6) * 25) : 0;
  ctx.save(); ctx.translate(1575, GY + 6); ctx.rotate(w);
  ctx.fillStyle = '#ffd23a'; ctx.strokeStyle = '#1c1424'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(0, -120); ctx.lineTo(34, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1c1424'; ctx.font = '900 22px system-ui'; ctx.textAlign = 'center'; ctx.fillText('WET', 0, -50); ctx.fillText('FLOOR', 0, -26);
  ctx.restore();
}

// ------------------------------------------------------------------ KARIM + interview Rafi
function karimActor(T: number): Actor {
  const base = sitPose({ fLx: HIPW + 8, fRx: -HIPW - 8 });
  const write = bump(T, 34.9, 35.1, 36.3) + bump(T, 38.4, 38.6, 38.9) * 0 + bump(T, 46.2, 46.4, 47.5) * 0;
  const wob = 5 * Math.sin(T * 9);
  let p: Pose = { ...base, aRt: 1, aRx: -18, aRy: 205, aRz: 140 + wob * (T < 36.4 ? 1 : 0), hRc: 0.8, aLp: 0.9, aLe: 1.5, hYaw: -0.3 };
  const ask = bump(T, 36.5, 36.8, 38.5);
  p = lerpPose(p, { ...base, aRt: 0, aRp: 1.35 + 0.15 * Math.sin(T * 7) * ask, aRr: 0.3, aRe: 1.1, hRc: 0.9, hRi: 0.0, lean: 0.12, aLp: 0.9, aLe: 1.5, hYaw: -0.25 }, ask);
  const sip = bump(T, 38.7, 39.0, 39.7);
  p = lerpPose(p, { ...p, aLt: 0, aLp: 2.15, aLe: 2.35, aLr: 0.1, hLc: 0.8, lean: -0.1, hPitch: -0.12 }, sip);
  const shock = bump(T, 41.9, 42.05, 43.0);
  p = lerpPose(p, { ...p, lean: -0.2, py: p.py + 8, aRt: 0, aRp: 0.5, aRe: 0.8, hPitch: -0.15 }, shock);
  const laugh = smooth(seg(T, 44.0, 44.5));
  p = lerpPose(p, { ...p, aRt: 0, aRp: 2.2, aRe: 2.5, aRr: 0.1, hRc: 0.9, lean: 0.14, hPitch: 0.18, py: p.py + 3 * Math.sin(T * 32) }, laugh * (1 - smooth(seg(T, 46.2, 46.6))));
  p = { ...p, lean: p.lean + 0.03 * Math.sin(T * 1.2), pz: -28 };
  void write;
  return { pose: withIdle(p, T, 9, 0.7), x: 330, y: GY, s: 1.1, yaw: 1.15, hold: sip > 0.4 ? { L: 'cup' } : ask > 0.2 || T < 36.4 ? { R: 'pen' } : undefined };
}
const SIT_KEYS: PK[] = [
  { t: 34.95, p: { lean: 0.0, fLz: 8, fRz: 8 } }, { t: 35.3, p: { lean: 0.32, py: -62, pz: -16, fLz: 24, fRz: 24 } },
  { t: 35.65, p: { ...sitPose({ lean: 0.05, squash: 0.04 }) }, e: 'o' }, { t: 36.1, p: { ...sitPose({ lean: -0.08 }) } },
];
function rafiOffice(T: number): Actor {
  const rolled = 1;
  const salute = smooth(seg(T, 44.0, 44.5));
  let p = T < 36.1 ? poseTrack(SIT_KEYS, T, STAND) : sitPose({ lean: -0.08, fLx: HIPW + 10, fRx: -HIPW - 10, aLp: 0.8, aLe: 1.3, aRp: 0.7, aRe: 1.2, hYaw: 0.4 });
  const adj = bump(T, 38.3, 38.55, 39.0);
  p = lerpPose(p, { ...p, aRp: 1.9, aRe: 2.3, aRr: 0.25, hRc: 1, hRi: 1 }, adj);
  const lean = bump(T, 40.3, 40.6, 42.0) * 0.1;
  p = { ...p, lean: p.lean + lean };
  const sal = { ...p, aRp: 1.3, aRr: 0.75, aRe: 2.4, hRc: 0, hRs: 0.1, hRi: 0, lean: -0.02, hYaw: 0.75 };
  p = lerpPose(p, sal, salute);
  return { pose: withIdle(p, T, 4, 0.6), x: 800, y: GY, s: S1, yaw: lerp(-1.15, -0.55, salute), rolled, hold: { L: 'folder' } };
}

// ------------------------------------------------------------------ SCENES
const lightWC = Wd.LIGHT_WC, lightCor = Wd.LIGHT_COR, lightOff = Wd.LIGHT_OFF;
const rafiDraw = (ctx: Ctx, T: number, light: Light) => drawActor(ctx, T, K.RAFI, rafiActor, K.rafiFace, 'rafi', light, rafiBlinks);

function sceneWC(ctx: Ctx, T: number, fx: number, fy: number, z: number, shake = 0, rot = 0) {
  ctx.save();
  camera(ctx, fx, fy, z, T, shake, rot);
  const st = wcState(T);
  Wd.washroom(ctx, T, st);
  rafiDraw(ctx, T, lightWC);
  Wd.washroomFx(ctx, st, T);
  ctx.restore();
}
function camWC(T: number) {
  if (T < 7.9) return { fx: 470, fy: 945, z: lerp(2.35, 3.05, smooth(seg(T, 0, 7.9))), shake: 0 };
  if (T < 13.3) return { fx: 540, fy: 960, z: 1, shake: 0 };
  if (T < 13.9) return { fx: lerp(540, 430, smooth(seg(T, 13.3, 13.55))), fy: lerp(960, 1040, smooth(seg(T, 13.3, 13.55))), z: lerp(1, 1.9, smooth(seg(T, 13.3, 13.55))), shake: 0.2 };
  if (T < 17.0) return { fx: 450, fy: 1040, z: lerp(1.9, 2.25, smooth(seg(T, 13.9, 17))), shake: T > 15.6 ? 0.1 : 0 };
  if (T < 18.3) return { fx: 430, fy: lerp(1040, 930, smooth(seg(T, 17, 17.6))), z: lerp(2.25, 3.1, smooth(seg(T, 17, 17.7))), shake: 0.12 };
  if (T < 24) return { fx: 450, fy: 1000, z: 2.1, shake: T > 20.8 ? 0.06 : 0 };
  if (T < 26.2) return { fx: 440, fy: 950, z: lerp(2.3, 2.75, smooth(seg(T, 24, 26.2))), shake: 0 };
  if (T < 27.45) return { fx: 440, fy: 960, z: lerp(2.75, 3.2, smooth(seg(T, 26.2, 27.4))), shake: 0.08 * smooth(seg(T, 26.5, 27.4)) };
  if (T < 28.4) return { fx: 430, fy: 940, z: 3.55, shake: 1 * Math.exp(-(T - 27.45) * 0.9) + 0.2 };
  return { fx: 440, fy: lerp(980, 1010, smooth(seg(T, 29.2, 30.2))), z: lerp(3.0, 2.0, smooth(seg(T, 28.4, 29.5))), shake: 0 };
}

function sceneCorridor(ctx: Ctx, T: number, fx: number, fy: number, z: number, door: number, opt: { shake?: number; rot?: number; ex?: boolean } = {}) {
  ctx.save();
  camera(ctx, fx, fy, z, T, opt.shake ?? 0, opt.rot ?? 0);
  const st = corState(T, fx - 540, door);
  Wd.corridorBack(ctx, T, st);
  // benches + extras (midground)
  Wd.bench(ctx, B1, 380); Wd.bench(ctx, B2, 380);
  drawSign(ctx, T);
  const L = lightCor;
  drawActor(ctx, T, K.EXTRAS.reader, (t) => seated('reader', B1 + 90, 0.9, t, 3), (t) => exFace('reader', t), 'x1', L);
  drawActor(ctx, T, K.EXTRAS.lad, (t) => seated('lad', B1 + 250, -0.5, t, 4), (t) => exFace('lad', t), 'x2', L);
  drawActor(ctx, T, K.EXTRAS.nerv, (t) => seated('nerv', B2 + 80, -0.8, t, 5), (t) => exFace('nerv', t), 'x3', L);
  drawActor(ctx, T, K.EXTRAS.girl, (t) => seated('girl', B2 + 200, 0.5, t, 6), (t) => exFace('girl', t), 'x4', L);
  drawActor(ctx, T, K.EXTRAS.lad, (t) => seated('lad', B2 + 320, -0.4, t, 8), (t) => exFace('lad', t + 0.2), 'x5', L);
  drawActor(ctx, T, K.EXTRAS.cleaner, cleanerActor, (t) => exFace('cleaner', t), 'x6', L);
  drawFallenMop(ctx, T); drawFlyingFolder(ctx, T);
  if (T < 18.2 || (T >= 28.4 && T < 29.2) || T >= 30.6) {
    if (T < 11.3) rafiDraw(ctx, T, L);
    if (T >= 18.2) drawActor(ctx, T, K.SAJIB, sajibActor, sajibFace, 'sajib', L, K.sExtra);
    if (T >= 30.6) rafiDraw(ctx, T, L);
  }
  if (T >= 18.2 && T < 30.6) drawActor(ctx, T, K.SAJIB, sajibActor, sajibFace, 'sajib', L, K.sExtra);
  if (T < 11.3 && T >= 8) { /* cleaner already drawn */ }
  Wd.corridorFront(ctx, T, { ...st, flash: T > SCREAM_T && T < SCREAM_T + 0.12 ? 0.8 : 0 });
  // slow-mo glints
  if (T >= 30.6) {
    const u = uOf(T);
    const gl = Math.max(bump(u, 0.62, 0.7, 0.8), bump(u, 1.2, 1.3, 1.4));
    if (gl > 0) { const a = corridorRafi(T); star(ctx, a.x + 26, a.y - 438 * a.s * 0.95, 46 * gl, T * 2); }
  }
  ctx.restore();
}
function star(ctx: Ctx, x: number, y: number, r: number, rot: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot * 0.2); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 3;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, rr = i % 2 ? r * 0.22 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

function chair(ctx: Ctx, x: number, dir: number) {
  ctx.save(); ctx.translate(x, 0);
  const sy = 1278;
  ctx.fillStyle = '#5a3c22'; ctx.strokeStyle = '#1c1424'; ctx.lineWidth = 5;
  ctx.fillRect(-dir * 70 - 4, 1130, 14, 160); ctx.strokeRect(-dir * 70 - 4, 1130, 14, 160);
  ctx.beginPath(); ctx.roundRect(-dir * 76 - 10, 1120, 30, 150, 8); ctx.fillStyle = '#7a4f2d'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-70, sy, 150, 22, 6); ctx.fillStyle = '#8a5a34'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4a3220'; for (const lx of [-56, 56]) { ctx.fillRect(lx, sy + 22, 14, 80); ctx.strokeRect(lx, sy + 22, 14, 80); }
  ctx.restore();
}
function flyPos(T: number) { return { x: 470 + 70 * Math.sin(T * 2.3) + 30 * Math.sin(T * 5.1), y: 1040 + 34 * Math.cos(T * 3.1) + 14 * Math.sin(T * 7) }; }
function sceneOffice(ctx: Ctx, T: number, fx: number, fy: number, z: number, shake = 0) {
  ctx.save();
  camera(ctx, fx, fy, z, T, shake);
  const Tw = T;
  Wd.office(ctx, Tw, { fan: offFan(Tw), fanSpd: 9, curtain: 0, fly: flyPos(Tw), steam: 0 });
  chair(ctx, 330, 1); chair(ctx, 800, -1);
  const fl = flyPos(T);
  const kFace = (t: number): FaceP => {
    const f = faceTrack(K.KARIM_FACE, t);
    const watch = bump(t, 38.7, 39.2, 40.4);
    return watch > 0 ? { ...f, gx: clamp((fl.x - 340) / 90, -1, 1) * watch + f.gx * (1 - watch), gy: clamp((fl.y - 940) / 70, -1, 1) * watch } : f;
  };
  drawActor(ctx, T, K.KARIM, karimActor, kFace, 'karim', lightOff, K.kExtra);
  drawActor(ctx, T, K.RAFI, rafiOffice, K.rafiFace, 'rafi', lightOff, rafiBlinks);
  ctx.restore();
}
function camOffice(T: number) {
  if (T < 36.45) return { fx: 560, fy: 1050, z: lerp(1.2, 1.3, seg(T, 35, 36.45)), shake: 0 };
  if (T < 38.45) return { fx: 400, fy: 1090, z: lerp(1.85, 2.0, seg(T, 36.45, 38.45)), shake: 0 };
  if (T < 45.3) return { fx: lerp(770, 760, seg(T, 38.45, 45.3)), fy: 1060, z: lerp(2.0, 2.4, smooth(seg(T, 38.45, 45.3))), shake: 0 };
  if (T < 46.6) return { fx: 385, fy: 1085, z: lerp(2.0, 2.2, seg(T, 45.3, 46.6)), shake: 0 };
  return { fx: 765, fy: 1040, z: 2.0, shake: 0 };
}

// ------------------------------------------------------------------ overlays
function drawStars(ctx: Ctx, x: number, y: number, r: number, rot: number) { star(ctx, x, y, r, rot); }
function popText(ctx: Ctx, text: string, x: number, y: number, size: number, col: string, t: number, rot = 0, outline = '#1c1424') {
  const k = 1 + 0.35 * Math.max(0, 1 - t * 9) * Math.cos(t * 40);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot + Math.sin(t * 22) * 0.015); ctx.scale(k, k);
  ctx.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.22; ctx.strokeStyle = outline; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = col; ctx.fillText(text, 0, 0); ctx.restore();
}
function swords(ctx: Ctx, x: number, y: number, k: number, T: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  for (const s of [-1, 1]) {
    ctx.save(); ctx.rotate(s * 0.7 + Math.sin(T * 30) * 0.04);
    ctx.fillStyle = '#e8eef5'; ctx.strokeStyle = '#1c1424'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-14, 90); ctx.lineTo(-14, -80); ctx.lineTo(0, -120); ctx.lineTo(14, -80); ctx.lineTo(14, 90); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c9942f'; ctx.fillRect(-48, 86, 96, 20); ctx.strokeRect(-48, 86, 96, 20); ctx.fillRect(-10, 106, 20, 44); ctx.strokeRect(-10, 106, 20, 44);
    ctx.restore();
  }
  ctx.restore();
}
function drawOverlays(ctx: Ctx, T: number) {
  const at = (t0: number, t1: number) => (T >= t0 && T < t1 ? T - t0 : -1);
  let t: number;
  if ((t = at(8.0, 10.6)) >= 0) {
    ctx.save(); ctx.globalAlpha = smooth(seg(t, 0, 0.15)) * (1 - smooth(seg(t, 2.3, 2.6)));
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1c1424'; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(190, 170, 700, 110, 24); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d4232c'; ctx.font = '900 62px "Arial Black", Impact, system-ui'; ctx.textAlign = 'center'; ctx.fillText('INTERVIEW IN 5 MIN!', 540, 247); ctx.restore();
  }
  if ((t = at(12.75, 13.4)) >= 0) popText(ctx, 'ZIIIIP...', 540 + 70, 470, 120, '#ffe14a', t, -0.1);
  if ((t = at(13.4, 14.4)) >= 0) popText(ctx, 'ruk.', 540, 470, 140, '#ffffff', t, 0.05);
  if ((t = at(14.15, 14.5)) >= 0) popText(ctx, 'CLUNK', 700, 640, 90, '#ff9d3a', t, 0.15);
  if ((t = at(14.85, 15.2)) >= 0) popText(ctx, 'CLUNK!', 330, 640, 100, '#ff9d3a', t, -0.15);
  if ((t = at(18.55, 19.7)) >= 0) popText(ctx, 'KNOCK! KNOCK!', 540, 330, 88, '#ffffff', t, -0.04);
  if ((t = at(22.85, 24.0)) >= 0) { ctx.save(); ctx.globalAlpha = 1 - smooth(seg(t, 0.8, 1.15)); swords(ctx, 840, 520, 1 + 0.4 * Math.max(0, 1 - t * 6), T); ctx.restore(); popText(ctx, 'WAR!', 540, 380, 130, '#ff4a4a', t, 0.05); }
  if ((t = at(26.5, 27.45)) >= 0) popText(ctx, 'hhnnngg…', 540, 380, 90, '#ffffff', t + 0.2, 0);
  if ((t = at(27.5, 28.5)) >= 0) popText(ctx, 'AAAAHHH!', 540, 360, 190 + 20 * Math.sin(t * 40), '#ff3b3b', t, -0.06);
  if ((t = at(29.2, 29.9)) >= 0) popText(ctx, 'ZIIIIP!', 540, 420, 130, '#58e08a', t, 0.05);
  if ((t = at(29.5, 30.5)) >= 0) { for (let i = 0; i < 6; i++) { const a = i * 1.047 + t * 2; star(ctx, 540 + Math.cos(a) * (250 + t * 50), 880 + Math.sin(a) * (170 + t * 40), 26 * (1 - t * 0.6), a); } }
  if ((t = at(44.55, 46.0)) >= 0) popText(ctx, 'ba-dum-tss', 540, 330, 90, '#ffe14a', t, -0.03);
  void drawStars;
}
function drawSubs(ctx: Ctx, T: number) {
  const sub = K.SUBS.find((s) => T >= s.t0 && T < s.t1);
  if (!sub) return;
  const k = 0.88 + 0.12 * easeOut(seg(T, sub.t0, sub.t0 + 0.12));
  const parts = sub.text.split('*');
  const words: { w: string; key: boolean }[] = [];
  parts.forEach((p, i) => p.split(/(\s+)/).forEach((w) => { if (w) words.push({ w, key: i % 2 === 1 }); }));
  ctx.save();
  const size = 66;
  ctx.font = `${sub.vo ? 'italic ' : ''}900 ${size}px "Arial Black", Impact, system-ui, sans-serif`;
  const maxW = 930;
  const lines: { w: string; key: boolean }[][] = [[]];
  let lw = 0;
  for (const w of words) {
    const mw = ctx.measureText(w.w).width;
    if (lw + mw > maxW && w.w.trim() && lines[lines.length - 1].length) { lines.push([]); lw = 0; }
    if (!(lines[lines.length - 1].length === 0 && !w.w.trim())) { lines[lines.length - 1].push(w); lw += mw; }
  }
  const lh = size * 1.18, baseY = 1690 - (lines.length - 1) * lh;
  ctx.translate(540, 0); ctx.scale(k, k); ctx.lineJoin = 'round'; ctx.textAlign = 'left';
  lines.forEach((ln, i) => {
    const total = ln.reduce((a, w) => a + ctx.measureText(w.w).width, 0);
    let x = -total / 2;
    for (const w of ln) {
      const mw = ctx.measureText(w.w).width, y = (baseY + i * lh) / k + (1 - k) * 700;
      ctx.lineWidth = 16; ctx.strokeStyle = '#120a1c'; ctx.strokeText(w.w, x, y);
      ctx.fillStyle = w.key ? '#ffe14a' : '#ffffff'; ctx.fillText(w.w, x, y); x += mw;
    }
  });
  ctx.restore();
  if (sub.vo) { ctx.save(); ctx.font = '800 28px system-ui'; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.textAlign = 'center'; ctx.strokeStyle = '#120a1c'; ctx.lineWidth = 6; ctx.strokeText('(Rafi V.O.)', 540, baseY - size - 14); ctx.fillText('(Rafi V.O.)', 540, baseY - size - 14); ctx.restore(); }
}

// ------------------------------------------------------------------ master
export function renderFrame(ctx: Ctx, T0: number) {
  const T = clamp(Math.round(T0 * FPS) / FPS, 0, DUR - 0.001);
  ctx.save();
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
  if (T < 7.9) { const c = camWC(T); sceneWC(ctx, T, c.fx, c.fy, c.z); }
  else if (T < 11.3) {
    const x = runX(T), fx = Math.max(540, x + 260);
    const dz = bump(T, 9.2, 9.6, 10.0) * 0.08;
    sceneCorridor(ctx, T, fx, 980, 1 + dz, runDoor(T), { shake: T > 9.9 && T < 10.1 ? 0.5 : 0 });
  } else if (T < 18.3) { const c = camWC(T); sceneWC(ctx, T, c.fx, c.fy, c.z, c.shake); }
  else if (T < 20.6) sceneCorridor(ctx, T, 2700, 960, 1, 0, { shake: 0 });
  else if (T < 28.4) { const c = camWC(T); sceneWC(ctx, T, c.fx, c.fy, c.z, c.shake); }
  else if (T < 29.2) sceneCorridor(ctx, T, 2700, 960, 1.04 + 0.04 * (T - 28.4), 0, { shake: 0.2 });
  else if (T < 30.6) { const c = camWC(T); sceneWC(ctx, T, c.fx, c.fy, c.z, c.shake); }
  else if (T < 35.0) {
    const u = uOf(T);
    const fx = 2520 + 400 * smooth(seg(u, 0.4, 1.76));
    const door = trk([[0, 0], [0.1, 0], [0.5, 1.35], [0.7, 1.25], [0.9, 1.3], [9, 1.3]], u);
    sceneCorridor(ctx, T, fx, 1010, 1.25, door, { rot: -0.035 });
  } else if (T < 46.6) { const c = camOffice(T); sceneOffice(ctx, T, c.fx, c.fy, c.z, c.shake); }
  else { const c = camOffice(T); sceneOffice(ctx, 46.6, c.fx, c.fy, c.z, 0); }
  // lighting accents on top of the scene
  if (T >= 27.5 && T < 27.62) { ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - (T - 27.5) / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (T >= 8 && T < 11.3) { const sp = Math.min(1, runX(T) > 400 ? (T < 10.4 ? 0.7 : 0.7 * (1 - seg(T, 10.4, 10.9))) : 0); if (sp > 0.05) speedLines(ctx, T, sp); }
  drawOverlays(ctx, T0 >= 46.6 ? T0 : T);
  if (T0 >= 46.6) freezeCard(ctx, T0);
  else drawSubs(ctx, T);
  ctx.restore();
}
function speedLines(ctx: Ctx, T: number, a: number) {
  ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.5 * a})`; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) { const y = 700 + hash(i + 3) * 780, x = ((T * 3000 * (0.7 + hash(i) * 0.6) + hash(i + 9) * 1200) % 1500) - 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 200 + hash(i + 4) * 160, y); ctx.stroke(); }
  ctx.restore();
}
function freezeCard(ctx: Ctx, T: number) {
  const t = T - 46.6;
  ctx.save();
  ctx.fillStyle = `rgba(20,10,40,${0.35 * smooth(seg(t, 0, 0.3))})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = smooth(seg(t, 0.1, 0.3));
  popText(ctx, 'Kosto ekdike,', 540, 1480, 98, '#ffffff', t - 0.1, -0.02);
  if (t > 0.45) popText(ctx, 'chain ar ekdike.', 540, 1600, 98, '#ffe14a', t - 0.45, 0.02);
  if (t > 1.3) { ctx.globalAlpha = 0.9; ctx.font = '800 36px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#120a1c'; ctx.lineWidth = 8; ctx.strokeText('↻ replay', 540, 1730); ctx.fillText('↻ replay', 540, 1730); }
  ctx.restore();
}

// ------------------------------------------------------------------ AUDIO TIMELINE
export function buildAudio(): Ev[] {
  const E: Ev[] = [];
  const add = (t: number, k: string, o: Partial<Ev> = {}) => E.push({ t, k, ...o });
  // voices (same tokens as the mouth)
  for (const l of K.LINE_T) {
    if (l.scream) { add(SCREAM_T, 'scream', { d: 1.05, g: 1.1 }); continue; }
    voiceEvents(l.toks, l.who, l.amp, l.who === 'sajib' ? 1.05 : l.who === 'karim' ? 0.96 : 1, l.wob ?? 0).forEach((e) => E.push(e));
  }
  // ambience
  const amb = (t: number, o: Record<string, number>) => Object.entries(o).forEach(([name, g]) => add(t, 'amb', { name, g }));
  amb(0, { hum: 0.07, fan: 0.05, crowd: 0, street: 0 });
  amb(7.9, { hum: 0, fan: 0.03, crowd: 0.12, street: 0.1 });
  amb(11.3, { hum: 0.09, fan: 0.06, crowd: 0, street: 0 });
  amb(18.3, { hum: 0, fan: 0.03, crowd: 0.1, street: 0.07 });
  amb(20.6, { hum: 0.1, fan: 0.06, crowd: 0, street: 0 });
  amb(24.0, { hum: 0.0, fan: 0.02, crowd: 0, street: 0 });
  amb(27.45, { hum: 0.1, fan: 0.07 });
  amb(28.4, { hum: 0, fan: 0.03, crowd: 0.16, street: 0.08 });
  amb(29.2, { hum: 0.08, fan: 0.05, crowd: 0, street: 0 });
  amb(30.6, { hum: 0, fan: 0.02, crowd: 0.1, street: 0.06 });
  amb(35.0, { hum: 0, fan: 0.05, crowd: 0, street: 0.07 });
  // tap + valve drips while we are in the washroom
  const inWC = (t: number) => t < 7.9 || (t >= 11.3 && t < 18.3) || (t >= 20.6 && t < 28.4) || (t >= 29.2 && t < 30.6);
  for (let n = 0; n < 40; n++) {
    const t1 = (n + 0.43) * 1.9, t2 = (n + 0.1) * 1.35 + 0.0;
    if (inWC(t1)) add(t1, 'drip', { g: 0.8 });
    if (inWC(t2) && t2 > 0.2) add(t2, 'drip', { g: 0.5 });
  }
  // footsteps: derived from the same gait phase the animation uses
  const steps = (dist: (t: number) => number, D: number, t0: number, t1: number, g: number) => {
    let last = Math.floor((dist(t0) / D) * 2);
    for (let t = t0; t < t1; t += 1 / 240) { const c = Math.floor((dist(t) / D) * 2); if (c !== last) { add(t, 'foot', { g }); last = c; } }
  };
  const airborne = (t: number) => t > JT0 + 0.02 && t < JT1 - 0.02;
  const runSteps: number[] = [];
  { let last = Math.floor(((runX(RUN_T0) + 150) / 520) * 2); for (let t = RUN_T0; t < 11.0; t += 1 / 240) { const c = Math.floor(((runX(t) + 150) / 520) * 2); if (c !== last) { if (!airborne(t)) runSteps.push(t); last = c; } } }
  runSteps.forEach((t) => add(t, 'foot', { g: 1 }));
  steps((t) => 80 + 600 * ((t - 11.3) / 0.7), 520, 11.3, 12.0, 0.9);
  steps((t) => { const x = 330 - 160 * smooth(seg(t, 12.0, 12.3)); return 680 + (330 - x); }, 300, 12.0, 12.3, 0.8);
  steps((t) => 700 + (170 + (SX - 170) * seg(t, 12.58, 12.9)) - 170, 300, 12.6, 12.9, 0.8);
  steps((t) => { const u = uOf(t); return clamp(u - 0.55, 0, 0.3) * 300 + Math.max(0, u - 0.85) * 380 + 40; }, 340, 31.6, 35.0, 0.8);
  add(JT0, 'whoosh', { d: 0.5, g: 0.8 }); add(JT1, 'thud', { g: 1 });
  // doors / impacts
  add(10.95, 'door', { g: 1 }); add(11.3, 'slam', { g: 1.1 });
  add(12.1, 'door', { g: 0.9 }); add(12.32, 'slam', { g: 0.9 }); add(12.4, 'flush', { d: 1.3, g: 0.9 }); add(12.6, 'slam', { g: 1.1 }); add(12.66, 'clunk', { g: 0.5 });
  add(12.75, 'zip', { d: 0.6, g: 1 }); add(13.36, 'clunk', { g: 1.2 });
  [14.18, 14.88, 15.9, 16.6, 17.3].forEach((t, i) => add(t, 'clunk', { g: 0.8 + 0.1 * i }));
  KNOCKS.forEach((t) => add(t, 'knock', { g: 1 }));
  add(22.88, 'sting', { g: 1 });
  add(SCREAM_T - 0.12, 'whoosh', { d: 0.25, g: 0.7 });
  add(SCREAM_T, 'slam', { g: 1.2 });
  for (let i = 0; i < 3; i++) add(SCREAM_T + 0.1 + i * 0.12, 'bird', { g: 1 });
  add(27.95, 'gasp', { g: 1 }); add(28.6, 'thud', { g: 0.9 }); add(28.7, 'clunk', { g: 0.5 });
  add(29.15, 'zip', { d: 0.32, g: 1 }); add(29.55, 'ding', { g: 1 }); add(30.2, 'ding', { g: 0.8 });
  add(30.8, 'door', { g: 1 }); add(31.0, 'sting', { g: 0.7 }); add(34.98, 'slam', { g: 1 });
  add(44.6, 'rim', { g: 1 }); add(46.6, 'ding', { g: 1.1 });
  for (let t = 35; t < 46.6; t += 1) add(t, 'tick', { g: 0.3 });
  add(35.55, 'thud', { g: 0.5 });
  // music: sparse, motivated, silent in the hook + the "moment of silence"
  const bass = (t: number, f: number, d = 0.18, g = 1) => add(t, 'note', { f, d, g, w: 'bass' });
  const pluck = (t: number, f: number, d = 0.12, g = 1) => add(t, 'note', { f, d, g, w: 'pluck' });
  const bell = (t: number, f: number, d = 0.5, g = 1) => add(t, 'note', { f, d, g, w: 'bell' });
  { // run: urgent 140bpm
    const b = 60 / 140; const sc = [110, 110, 131, 110, 147, 110, 131, 98];
    for (let t = 7.9, i = 0; t < 11.25; t += b / 2, i++) { bass(t, sc[i % 8], 0.12, 0.9); if (i % 2) add(t, 'hat', { g: 1 }); if (i % 4 === 0) add(t, 'kick', { g: 1 }); if (i % 4 === 2) add(t, 'snare', { g: 0.8 }); if (i % 2 === 0) pluck(t + 0.05, sc[i % 8] * 4, 0.08, 0.8); }
  }
  for (let t = 11.3, i = 0; t < 12.7; t += 0.22, i++) if (i % 2 === 0) bass(t, 98 + (i % 4) * 8, 0.1, 0.7);
  for (let t = 14.0, i = 0; t < 18.3; t += 0.5, i++) { add(t, 'tick', { g: 0.4 + 0.05 * i }); if (i % 2 === 0) bass(t, 65 + (i % 3) * 2, 0.4, 0.7 + 0.04 * i); }
  for (let t = 18.3, i = 0; t < 18.5; t += 0.2, i++) bass(t, 70, 0.1, 0.3);
  { // war drums building to the scream
    add(22.9, 'tom', { f: 90, g: 1 }); for (let t = 23.0, i = 0; t < 24.0; t += 0.25, i++) add(t, 'tom', { f: i % 2 ? 80 : 100, g: 0.7 });
  }
  for (let t = 26.4, i = 0; t < 27.4; t += 0.2 - i * 0.01, i++) add(t, 'tom', { f: 70 + i * 6, g: 0.4 + i * 0.1 });
  [523, 659, 784, 1047].forEach((f, i) => { bell(29.2 + i * 0.12, f * 2, 0.8, 0.7); });
  add(29.3, 'note', { f: 262, d: 1.8, w: 'pad', g: 1 }); add(29.3, 'note', { f: 330, d: 1.8, w: 'pad', g: 1 }); add(29.3, 'note', { f: 392, d: 1.8, w: 'pad', g: 1 });
  { // swagger groove (slowed feel, 84bpm)
    const b = 60 / 84; const line = [73.4, 0, 82.4, 73.4, 0, 98, 82.4, 0];
    for (let t = 30.7, i = 0; t < 35.0; t += b / 2, i++) { const f = line[i % 8]; if (f) bass(t, f, 0.3, 1); if (i % 4 === 0) add(t, 'kick', { g: 1 }); if (i % 4 === 2) add(t, 'clap', { g: 1 }); if (i % 2) add(t, 'hat', { g: 0.8 }); if (i % 8 === 0) add(t, 'note', { f: 293.7, d: 0.4, w: 'brass', g: 1 }); if (i % 8 === 3) add(t, 'note', { f: 349.2, d: 0.3, w: 'brass', g: 1 }); }
  }
  { // office muzak: soft, drops out for the deadpan beat
    const ch = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
    for (let t = 35.0, i = 0; t < 38.4; t += 0.9, i++) ch[i % 4].forEach((f) => bell(t, f, 0.8, 0.35));
    for (let t = 40.4, i = 0; t < 44.5; t += 1.0, i++) bell(t, ch[i % 4][0] / 2, 0.9, 0.35);
  }
  return E;
}
void F;
