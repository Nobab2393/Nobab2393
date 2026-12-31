import { BEAT, BEEPS, CLIPS, T, clipEnd } from './plan';
import { LipSync } from './lipsync';
import { BODY_DEF, FACE_DEF, HandType, Pose, Track, mkFace } from './pose';
import {
  CharInput, STYLES, Skeleton, computeSkeleton, gaitPose, standFeet, startPhase, FootT,
} from './rig';
import { COL, CharOut, Env, drawCharacter, drawGroundShadow, makeEnv, paint, capsuleB, polyB } from './draw';
import {
  CatState, CHAIR, DESK, FLOOR_Y, GROUND_Y, WorldState, cup, drawBack, drawForeground, layerCam, pal,
} from './world';
import { clamp, hash, lerp, mixC, pulse, smooth, vnoise } from './math';
import type { AudioPlan, StepEvt } from './audio';

export const RX_DESK = 1320;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- cues shared with the audio mix
export const CUES = {
  WRITE0: 23.95, WRITE1: 25.7,
  FOLD1: 26.15, FOLD2: 26.8, FOLD3: 27.45, FOLD4: 28.1,
  PICK_PAPER: 23.55, TOSS: 29.95,
  CUP_PICK: 30.7, SIP: 31.0, CUP_DOWN: 37.05,
  SHRUG: 33.4, POINT: 35.55, TEXT: 36.95,
};

// ---------------------------------------------------------------- locomotion (distance-driven gait → planted feet)
interface MoveDef { t0: number; t1: number; dir: 1 | -1; steps: number; style: 'sad' | 'strut' | 'run' }
const MOVES: MoveDef[] = [
  { t0: 8.0, t1: 10.4, dir: -1, steps: 2, style: 'sad' },
  { t0: 11.4, t1: 13.8, dir: 1, steps: 2, style: 'sad' },
  { t0: 21.5, t1: 23.35, dir: 1, steps: 3, style: 'strut' },
  { t0: T.RUN, t1: T.RUN + 1.3, dir: 1, steps: 3, style: 'run' },
];
const RAMP: Record<string, [number, number]> = { sad: [0.45, 0.4], strut: [0.35, 0.3], run: [0.5, 0.25] };
const START_X = 600;
const moveStartX: number[] = [];
{ let x = START_X; for (const m of MOVES) { moveStartX.push(x); x += m.dir * m.steps * STYLES[m.style].D / 2; } }

function moveDist(m: MoveDef, tt: number) {
  const st = STYLES[m.style];
  const dist = (m.steps * st.D) / 2;
  const [r1, r2] = RAMP[m.style];
  const Tm = m.t1 - m.t0;
  const vmax = dist / (Tm - (r1 + r2) / 2);
  if (tt <= 0) return 0;
  if (tt >= Tm) return dist;
  if (tt < r1) return (vmax * tt * tt) / (2 * r1);
  if (tt > Tm - r2) { const q = Tm - tt; return dist - (vmax * q * q) / (2 * r2); }
  return (vmax * r1) / 2 + vmax * (tt - r1);
}
interface Loco { moving: boolean; x: number; s: number; e: number; phase: number; style: string; dir: number; idx: number }
function locoAt(t: number): Loco {
  let x = START_X;
  for (let i = 0; i < MOVES.length; i++) {
    const m = MOVES[i];
    const dist = (m.steps * STYLES[m.style].D) / 2;
    if (t >= m.t0 && t < m.t1) {
      const s = moveDist(m, t - m.t0);
      return { moving: true, x: moveStartX[i] + m.dir * s, s, e: dist - s, phase: startPhase(m.style) + s / STYLES[m.style].D, style: m.style, dir: m.dir, idx: i };
    }
    if (t >= m.t1) x = moveStartX[i] + m.dir * dist;
  }
  return { moving: false, x, s: 0, e: 0, phase: 0, style: 'sad', dir: 1, idx: -1 };
}
function bakeSteps(): StepEvt[] {
  const out: StepEvt[] = [];
  MOVES.forEach((m) => {
    const st = STYLES[m.style];
    let prev = startPhase(m.style);
    for (let t = m.t0; t <= m.t1 + 0.001; t += 1 / 240) {
      const ph = startPhase(m.style) + moveDist(m, t - m.t0) / st.D;
      if (Math.floor(ph * 2) > Math.floor(prev * 2)) out.push({ t, kind: m.style === 'run' ? 'run' : m.style === 'strut' ? 'hard' : 'soft' });
      prev = ph;
    }
    out.push({ t: m.t1, kind: m.style === 'run' ? 'hard' : 'soft' });
  });
  return out;
}

// ---------------------------------------------------------------- arm / body presets
const rest = { aAbd: 9, aSw: 4, aFl: 14, aTw: 0, aWr: 0, bAbd: 9, bSw: 4, bFl: 14, bTw: 0, bWr: 0 };
const clasp = { aAbd: 14, aSw: 26, aFl: 62, aTw: 60, aWr: 0, bAbd: 14, bSw: 26, bFl: 62, bTw: 60, bWr: 0 };
const chestB = { bAbd: 12, bSw: 36, bFl: 128, bTw: 74, bWr: 8 };
const hangA = { aAbd: 8, aSw: 6, aFl: 18, aTw: 0, aWr: 0 };
const openA = { aAbd: 24, aSw: 50, aFl: 76, aTw: 16, aWr: 0 };
const pointA = { aAbd: 8, aSw: 86, aFl: 14, aTw: 0, aWr: 0 };
const fistsHip = { aAbd: 34, aSw: -6, aFl: 94, aTw: -36, aWr: 0, bAbd: 34, bSw: -6, bFl: 94, bTw: -36, bWr: 0 };
const shrugArms = { aAbd: 40, aSw: 22, aFl: 86, aTw: -6, aWr: 0, bAbd: 40, bSw: 22, bFl: 86, bTw: -6, bWr: 0 };
type KeyP = { t: number; v?: Pose; ease?: 'smooth' | 'out' | 'in' | 'lin' | 'back' | 'snap' | 'smoother'; hands?: [HandType?, HandType?] };
const K = (t: number, v: Pose = {}, hands?: [HandType?, HandType?], ease?: KeyP['ease']): KeyP => ({ t, v, hands, ease });

const bodyKeys: KeyP[] = [
  K(0, { ...clasp, lean: 7, hPitch: 20, hRoll: 3, shrug: -6, drop: 6 }, ['grip', 'grip']),
  K(2.4, {}),
  K(3.0, { lean: 3, hPitch: 4, hRoll: -2, drop: 2 }),
  K(4.8, { lean: 6, hPitch: 12, hRoll: 3, shrug: -4 }),
  K(5.5, { shrug: -9, hPitch: 17, lean: 8 }),
  K(6.0, { shrug: 10, lean: 3, hPitch: 6 }, undefined, 'out'),
  K(6.8, { shrug: -4, lean: 6, hPitch: 10 }),
  K(7.5, { lean: 4, hPitch: 8, ...rest, ...chestB, drop: 0, shrug: -2 }, ['relaxed', 'flat']),
  K(8.0, { ...hangA, gB: 0, gA: 1, hPitch: 13, lean: 5 }),
  K(10.4, { hPitch: 11 }),
  K(10.9, { hPitch: 2, lean: 2, hRoll: -4 }),
  K(11.4, { hPitch: 12, lean: 4, hRoll: 0 }),
  K(13.8, { hPitch: 12 }),
  K(14.4, { hPitch: 15, lean: 7, shrug: -7, hRoll: 4, gA: 0 }),
  K(15.2, { hPitch: 12 }),
  K(15.75, { lean: 1, hPitch: 2, shrug: 4, hRoll: -2, ...openA }, [undefined, 'flat']),
  K(16.4, { hPitch: 4, hRoll: 2, aAbd: 20, aSw: 44, aFl: 70 }, ['open']),
  K(17.5, { ...hangA, hPitch: 5 }, ['relaxed']),
  K(18.3, { lean: 2, hPitch: 3, shrug: 2 }),
  K(19.0, { lean: 1, shrug: 3 }),
  K(19.07, { lean: -3, shrug: 11, hPitch: 0 }, undefined, 'out'),
  K(19.4, { lean: 1, shrug: 2, hPitch: 3 }),
  K(19.9, { lean: 3, shrug: 6, hPitch: 2 }), // deep inhale
  K(20.5, { lean: 3, shrug: 6, hPitch: 2 }),
  K(20.62, { lean: 2, shrug: 5, hPitch: 2 }),
  K(20.76, { lean: -6, hPitch: -10, shrug: 7, hRoll: 5, bAbd: 9, bSw: 4, bFl: 14, bTw: 0, bWr: 0 }, ['relaxed', 'relaxed'], 'snap'),
  K(20.88, { aAbd: 20, aSw: 58, aFl: 148, aTw: 12, drop: 4 }, ['flat'], 'out'),
  K(21.0, { aTw: -16, aSw: 62, hPitch: -8 }, undefined, 'smooth'),
  K(21.2, { ...fistsHip, drop: 12, lean: -3, hPitch: -6, hRoll: 3, shrug: 2 }, ['fist', 'fist']),
  K(21.4, { drop: 8, hRoll: 0 }),
  K(21.5, { ...rest, aFl: 30, bFl: 30, gA: 0, gB: 0, drop: 0, hPitch: -4, lean: -2, shrug: 0, grv: 0 }, ['relaxed', 'relaxed']),
  K(21.75, { ...pointA, gA: 0, gB: 1, hPitch: -3 }, ['point']),
  K(22.55, { ...pointA, gA: 0 }),
  K(22.8, { ...rest, aFl: 30, gA: 1 }, ['relaxed']),
  K(23.35, { gA: 0, gB: 0, drop: 6, lean: 2, hPitch: 6, grv: 0.35 }),
  K(23.5, {}, [undefined, 'grip']),
  K(24.1, {}, ['grip']),
  K(28.3, {}, ['grip', 'relaxed']),
  K(24.4, { hPitch: 22, lean: 6 }),
  K(25.7, { hPitch: 20, lean: 6 }),
  K(26.4, { hPitch: 24, lean: 7 }),
  K(28.1, { hPitch: 18, lean: 6 }),
  K(28.6, { hPitch: -4, lean: 5, drop: 10 }, undefined, 'out'),
  K(28.95, { hPitch: -6, lean: 11, drop: 16 }, undefined, 'out'),
  K(29.5, { lean: 2, hPitch: -8, drop: 8, grv: 0.5 }, undefined, 'out'),
  K(29.65, { ...pointA, hRoll: -3, lean: 6, hPitch: -4 }, ['point', 'fist'], 'out'),
  K(30.25, { lean: 1, hRoll: 2 }),
  K(30.7, { ...rest, aFl: 30, gA: 0, hPitch: 0, grv: 0.3 }, ['relaxed', 'grip']),
  K(31.55, { hPitch: -10, lean: -3 }), // head back for the sip
  K(31.85, { hPitch: -2, lean: 2 }),
  K(32.4, { ...shrugArms, shrug: 20, hRoll: -6, lean: 0, aWr: 14 }, ['open', 'grip']),
  K(33.2, { shrug: 4, hRoll: 0 }),
  K(33.45, { shrug: 22, hRoll: 7, hPitch: 2 }, ['open', 'grip'], 'out'),
  K(34.2, { shrug: 6, hRoll: 2 }),
  K(34.65, { aAbd: 8, aSw: 6, aFl: 20, aTw: 0, hRoll: -2, hPitch: -4, shrug: 3, lean: 1 }, ['relaxed']),
  K(35.4, { ...pointA, lean: 4, hPitch: -4, hRoll: -4 }, ['point'], 'out'),
  K(36.3, { aFl: 20 }),
  K(36.75, { ...rest, aFl: 30, hRoll: 0, hPitch: 0, lean: 2 }, ['relaxed']),
  K(37.5, { drop: 56, lean: 24, hPitch: 8, aSw: -34, aFl: 60, aAbd: 4, bSw: 30, bFl: 70, gA: 1, gB: 1 }, ['fist', 'fist'], 'smooth'), // anticipation crouch
  K(37.93, { drop: 0, lean: 0, hPitch: 0, aSw: 4, aFl: 14, aAbd: 9, bSw: 4, bFl: 14, bAbd: 9, gA: 1, gB: 1, grv: 0 }, undefined, 'out'),
  K(41, { drop: 0, lean: 0 }),
];
const bodyTrack = new Track({ ...BODY_DEF }, bodyKeys);

// IK reach targets in absolute world coordinates (x, height above floor, depth)
const pxA = RX_DESK, deskUp = GROUND_Y - DESK.top;
const ikKeys: KeyP[] = [
  K(0, { ikAw: 0, ikBw: 0 }),
  K(23.25, { ikBw: 0, ikBx: RX_DESK + 20, ikBy: 330, ikBz: 60 }),
  K(23.55, { ikBw: 1, ikBx: DESK.x + 62, ikBy: deskUp + 14, ikBz: 70 }, undefined, 'smooth'),
  K(23.95, { ikBx: pxA + 112, ikBy: 548, ikBz: 92 }),
  K(23.7, { ikAw: 0, ikAx: RX_DESK + 40, ikAy: 420, ikAz: 40 }),
  K(24.15, { ikAw: 1, ikAx: pxA + 118, ikAy: 560, ikAz: 98 }),
  K(25.7, { ikAx: pxA + 118, ikAy: 560 }),
  K(25.95, { ikAx: pxA + 100, ikAy: 536, ikBx: pxA + 100, ikBy: 512, ikAz: 100, ikBz: 100 }),
  K(26.15, { ikAy: 500, ikBy: 470 }, undefined, 'out'),
  K(26.32, { ikAy: 536, ikBy: 512 }),
  K(26.8, { ikAy: 500, ikBy: 470 }, undefined, 'out'),
  K(26.97, { ikAy: 538, ikBy: 514 }),
  K(27.45, { ikAy: 504, ikBy: 476 }, undefined, 'out'),
  K(27.62, { ikAy: 540, ikBy: 516 }),
  K(28.1, { ikAy: 508, ikBy: 480 }, undefined, 'out'),
  K(28.25, { ikAx: pxA + 150, ikAy: 585, ikAz: 150, ikBw: 0 }, undefined, 'out'),
  K(28.9, { ikAx: pxA + 150, ikAy: 592, ikAz: 150 }),
  K(29.1, { ikAx: pxA - 40, ikAy: 430, ikAz: -90 }, undefined, 'out'),
  K(29.5, { ikAx: pxA - 40, ikAy: 430, ikAz: -90 }),
  K(29.62, { ikAx: pxA + 40, ikAy: 520, ikAz: 60, ikAw: 0 }, undefined, 'out'),
  K(30.3, { ikBw: 0, ikBx: RX_DESK + 40, ikBy: 360, ikBz: 70 }),
  K(30.7, { ikBw: 1, ikBx: DESK.x + 148, ikBy: deskUp + 22, ikBz: 70 }, undefined, 'smooth'),
  K(31.0, { ikBx: pxA + 56, ikBy: 676, ikBz: 70 }, undefined, 'smooth'),
  K(31.7, { ikBx: pxA + 56, ikBy: 686 }),
  K(32.0, { ikBx: pxA + 78, ikBy: 520, ikBz: 92 }),
  K(36.6, { ikBx: pxA + 78, ikBy: 520 }),
  K(37.05, { ikBx: DESK.x + 148, ikBy: deskUp + 24, ikBz: 70 }, undefined, 'smooth'),
  K(37.4, { ikBw: 0 }),
];
const ikTrack = new Track({ ...BODY_DEF }, ikKeys);

const yawKeys: KeyP[] = [
  K(0, { yaw: 0 }), K(7.55, { yaw: 0 }), K(8.0, { yaw: -90 }), K(10.4, { yaw: -90 }), K(11.3, { yaw: 90 }),
  K(13.8, { yaw: 90 }), K(14.5, { yaw: 0 }), K(21.25, { yaw: 0 }), K(21.5, { yaw: 90 }), K(23.35, { yaw: 90 }),
  K(23.85, { yaw: 52 }), K(24.4, { yaw: 34 }), K(28.1, { yaw: 22 }), K(29.4, { yaw: 0 }), K(30.35, { yaw: 54 }),
  K(31.6, { yaw: 24 }), K(32.2, { yaw: 8 }), K(34.5, { yaw: 0 }), K(36.6, { yaw: 0 }), K(36.95, { yaw: 50 }), K(37.5, { yaw: 40 }),
  K(37.9, { yaw: 90 }), K(42, { yaw: 90 }),
];
const yawTrack = new Track({ yaw: 0 }, yawKeys);

// ---------------------------------------------------------------- face presets
const base = { ...FACE_DEF };
const F = (o: Pose): Pose => ({ ...base, ...o });
const guilt = F({ browAi: 9, browBi: 9, browAa: -10, browBa: -10, browAy: -3, browBy: -3, eyeA: 0.72, eyeB: 0.76, slantA: -8, slantB: -7, lookY: 0.6, lookX: -0.25, shine: 0.7, wet: 0.4, smA: -0.4, smB: -0.28, press: 0.25, worry: 0.5, pale: 0.08, blush: 0.12, trem: 0.15 });
const hopeful = F({ browAi: 13, browBi: 12, browAa: -13, browBa: -11, browAy: 3, browBy: 1, eyeA: 0.97, eyeB: 1, lookY: -0.05, lookX: 0.05, shine: 0.95, wet: 0.55, smA: -0.2, smB: -0.12, worry: 0.6, pale: 0.06, trem: 0.25 });
const sigh = F({ browAi: 6, browBi: 6, browAa: -6, browBa: -6, eyeA: 0.3, eyeB: 0.32, lookY: 0.9, shine: 0.6, wet: 0.5, mOpen: 0.28, mWide: -0.6, smA: -0.3, smB: -0.2, worry: 0.3 });
const sincere = F({ browAi: 11, browBi: 12, browAa: -12, browBa: -9, browAy: 2, browBy: 0, eyeA: 0.9, eyeB: 0.93, lookY: 0, shine: 0.9, wet: 0.55, smA: -0.22, smB: -0.34, worry: 0.45, pale: 0.1, trem: 0.25 });
const bite = F({ ...sincere, bite: 1, press: 0.5, eyeA: 0.78, eyeB: 0.8, lookY: 0.45, lookX: 0.45, smA: -0.1, smB: -0.1 });
const weepy = F({ browAi: 15, browBi: 15, browAa: -17, browBa: -16, browAy: 1, browBy: 1, eyeA: 0.66, eyeB: 0.64, squint: 0.28, slantA: -6, slantB: -6, lookY: 0.3, shine: 1.1, wet: 1, smA: -0.62, smB: -0.55, trem: 0.9, worry: 0.8, blush: 0.32, pale: 0.05, press: 0.15 });
const brave = F({ browAi: 9, browBi: 9, browAa: -9, browBa: -9, browAy: 3, browBy: 3, eyeA: 0.86, eyeB: 0.86, shine: 1, wet: 0.85, press: 0.55, smA: -0.08, smB: -0.15, trem: 0.55, worry: 0.4, blush: 0.2 });
const planFlash = F({ ...sincere, smA: 0.5, smB: -0.1, browAy: 6, browAa: 6, browAi: 0, eyeA: 0.8, squint: 0.2 });
const startle = F({ ...sincere, eyeA: 1.18, eyeB: 1.2, browAy: 10, browBy: 10, browAi: 6, browBi: 6, browAa: -6, browBa: -6, pupil: 0.6, mOpen: 0.22, mWide: -0.2, smA: 0, smB: 0, wet: 0.7, pale: 0.25 });
const hold = F({ ...hopeful, eyeA: 1.02, eyeB: 1.0, wet: 0.88, trem: 0.5, press: 0.2, browAy: 4, streak: 1 });
const cold = F({ eyeA: 0.58, eyeB: 0.55, slantA: 12, slantB: 14, browAa: 18, browBa: 20, browAy: -6, browBy: -7, squint: 0.25, pupil: 0.8, press: 0.7, smA: 0, smB: 0, nose: 0.3, red: 0.1, nostril: 0.5 });
const smirk = F({ eyeA: 0.62, eyeB: 0.6, slantA: 6, slantB: 8, browAy: 10, browAa: -3, browBy: -4, browBa: 14, smA: 0.95, smB: 0.1, squint: 0.35, teeth: 0.2, nostril: 0.2, tongue: 0.2 });
const talkS = F({ ...smirk, smA: 0.7, smB: 0.25, browAy: 8, teeth: 0.25 });
const focus = F({ ...smirk, eyeA: 0.55, eyeB: 0.5, lookY: 0.7, browAy: 2, browBy: -2, browAa: 8, browBa: 12, smA: 0.5, smB: 0.2, tongue: 0.6 });
const sly = F({ ...smirk, browAy: 14, browBy: 0, smA: 1, smB: 0.4, teeth: 0.5, blush: 0 });
const shout = F({ ...smirk, browAy: 6, browBy: 6, browAa: 10, browBa: 12, smA: 0.4, smB: 0.4, teeth: 1, red: 0.18, vein: 0.7, nostril: 1, squint: 0.2, sweat: 0 });
const smug = F({ ...smirk, smA: 0.8, smB: 0.5, browAy: 8, browBy: 4, browBa: 4, blush: 0, squint: 0.45, teeth: 0.4 });
const shrugF = F({ ...smirk, browAy: 12, browBy: 12, browAa: -8, browBa: -8, smA: -0.45, smB: -0.45, press: 0.4, squint: 0, teeth: 0, tongue: 0 });
const grin = F({ ...smirk, browAy: 8, browBy: 8, browAa: 0, browBa: 0, smA: 1, smB: 1, teeth: 1, squint: 0.55, mOpen: 0.2, mWide: 0.9, nostril: 0.3 });

type FK = { t: number; f: Pose; ease?: KeyP['ease'] };
const faceKeys: FK[] = [
  { t: 0, f: guilt }, { t: 2.5, f: guilt }, { t: 3.0, f: hopeful }, { t: 4.5, f: hopeful }, { t: 5.0, f: guilt },
  { t: 5.6, f: sigh }, { t: 6.2, f: sigh }, { t: 6.9, f: sincere }, { t: 9.1, f: sincere }, { t: 9.4, f: bite }, { t: 10.2, f: bite },
  { t: 10.7, f: sincere }, { t: 11.9, f: sincere }, { t: 12.6, f: weepy }, { t: 14.6, f: weepy }, { t: 15.2, f: brave },
  { t: 15.75, f: hopeful }, { t: 17.2, f: sincere }, { t: 18.4, f: sincere }, { t: 18.5, f: planFlash, ease: 'out' }, { t: 18.66, f: sincere },
  { t: 18.95, f: sincere }, { t: 19.03, f: startle, ease: 'out' }, { t: 19.4, f: hold }, { t: 20.5, f: hold },
  { t: 20.7, f: hold }, { t: 20.78, f: cold, ease: 'snap' }, { t: 21.0, f: cold }, { t: 21.25, f: smirk },
  { t: 21.55, f: talkS }, { t: 23.4, f: talkS }, { t: 23.7, f: focus }, { t: 25.7, f: focus }, { t: 26.0, f: smug }, { t: 28.1, f: smug },
  { t: 28.4, f: sly }, { t: 29.0, f: sly }, { t: 29.5, f: shout }, { t: 30.3, f: smug }, { t: 30.9, f: smug }, { t: 31.9, f: shrugF },
  { t: 33.2, f: shrugF }, { t: 33.4, f: F({ ...shrugF, browAy: 16, browBy: 16 }) }, { t: 34.4, f: shrugF }, { t: 34.65, f: talkS },
  { t: 35.4, f: shout }, { t: 36.4, f: talkS }, { t: 36.9, f: grin }, { t: 42, f: grin },
];
function faceAt(t: number): Pose {
  const ks = faceKeys;
  if (t <= ks[0].t) return ks[0].f;
  if (t >= ks[ks.length - 1].t) return ks[ks.length - 1].f;
  let i = 0;
  while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
  const a = ks[i], b = ks[i + 1];
  const u = (t - a.t) / (b.t - a.t);
  const e = b.ease === 'snap' ? smooth((u - 0.7) / 0.3) : b.ease === 'out' ? 1 - Math.pow(1 - clamp(u), 3) : smooth(u);
  const o: Pose = {};
  for (const k in a.f) o[k] = lerp(a.f[k], b.f[k], e);
  return o;
}

// ---------------------------------------------------------------- blink schedule
const blinkTimes: number[] = [];
{
  let tt = 1.2, k = 0;
  while (tt < T.END) { blinkTimes.push(tt); tt += 2 + hash(k++ * 3.7) * 2; }
  blinkTimes.push(6.9, 14.95, 20.38, 18.72, 21.62, 30.35, 38.0);
  blinkTimes.sort((a, b) => a - b);
}
function blinkAt(t: number, slow: number): number {
  const d = 0.17 * (1 + slow * 0.6);
  for (const b of blinkTimes) {
    const u = (t - b) / d;
    if (u < 0 || u > 1) continue;
    return u < 0.32 ? u / 0.32 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
  }
  return 0;
}

// tear events: [start, side]
const TEARS: [number, number][] = [[12.9, 0], [14.1, 1], [16.6, 0], [17.7, 1], [19.5, 0]];
const WIPE = T.TWIST + 0.5;

// ---------------------------------------------------------------- camera
const camTrack = new Track({ follow: 0, ax: 600, fx: 0, cy: 1010, zoom: 1, roll: 0 }, [
  K(0, { follow: 0, ax: 600, cy: 1010, zoom: 0.98 }),
  K(6.8, { cy: 990, zoom: 1.18 }),
  K(7.9, { follow: 1, fx: 0, cy: 990, zoom: 1.28 }),
  K(14.6, { cy: 960, zoom: 1.4 }),
  K(16.0, { cy: 905, zoom: 1.9 }),
  K(19.4, { cy: 852, zoom: 3.0 }),
  K(20.55, { cy: 846, zoom: 3.2 }),
  K(20.8, { cy: 850, zoom: 4.0 }, undefined, 'out'),
  K(21.4, { cy: 1010, zoom: 1.55, roll: -0.045 }),
  K(21.55, { fx: 130 }),
  K(23.3, { fx: 90, zoom: 1.5, roll: -0.03 }),
  K(24.5, { cy: 935, zoom: 1.95, roll: 0, fx: 45 }),
  K(28.0, { zoom: 2.3, cy: 885, fx: 25 }),
  K(28.9, { zoom: 2.95, cy: 850, fx: 6 }, undefined, 'out'),
  K(29.45, { zoom: 2.3 }),
  K(29.62, { zoom: 2.9, roll: 0.03 }, undefined, 'out'),
  K(30.4, { zoom: 1.75, cy: 960, roll: 0, fx: 55 }),
  K(33.3, { zoom: 1.95, cy: 930, fx: 30 }),
  K(35.4, { zoom: 2.35, cy: 880, fx: 12 }, undefined, 'out'),
  K(36.8, { zoom: 1.7, cy: 960, fx: 60 }),
  K(37.7, { follow: 1, zoom: 1.35, fx: 140, cy: 1000 }),
  K(38.1, { follow: 0, ax: 1700, zoom: 1.12, cy: 1030, fx: 0 }),
  K(39.5, { ax: 1760, zoom: 1.08 }),
  K(42, { ax: 1760 }),
]);
const SHAKES: [number, number, number][] = [[19.02, 7, 4], [T.TWIST + 0.26, 24, 7], [T.PHONK, 14, 5], [28.95, 14, 6], [29.62, 18, 6], [35.55, 10, 6], [T.SLAM, 30, 4.5], [CUES.PICK_PAPER, 2, 8]];

// ---------------------------------------------------------------- the story engine
export interface CoreOut { x: number; sk: Skeleton; input: CharInput; hands: [HandType, HandType]; face: Pose; yaw: number; loco: Loco }

export class Story {
  lip = new LipSync();
  readonly duration = T.END;
  private fanTab: Float32Array;
  constructor() {
    const n = Math.ceil(T.END * 120) + 2;
    this.fanTab = new Float32Array(n);
    let a = 0;
    for (let i = 0; i < n; i++) { this.fanTab[i] = a; a += this.fanSpeed(i / 120) / 120; }
  }
  fanSpeed(t: number): number {
    let w = 9;
    if (t > 19.0 && t < 20.2) w = lerp(9, 2.5, smooth((t - 19.0) / 0.25)) ;
    if (t >= 20.2 && t < 21.5) w = lerp(2.5, 9, smooth((t - 20.2) / 1.3));
    if (t >= 21.5) w = 12;
    return w;
  }
  audioPlan(): AudioPlan { return { steps: bakeSteps(), cues: CUES as unknown as Record<string, number> }; }

  // ------------- character kinematics
  core(t: number, withFace = true): CoreOut {
    const tr = bodyTrack.sample(t);
    const ik = ikTrack.sample(t).v;
    const body: Pose = { ...tr.v };
    for (const k of ['ikAw', 'ikAx', 'ikAy', 'ikAz', 'ikBw', 'ikBx', 'ikBy', 'ikBz']) body[k] = ik[k];
    const lo = locoAt(t);
    const yaw = lo.moving ? lo.dir * 90 : yawTrack.sample(t).v.yaw;
    const mv = lo.moving ? 1 : 0;
    // idle life: breathing, weight shifts, micro head motion (never a statue)
    const br = Math.sin((t * TAU) / 3.3);
    body.chest = 0.5 + 0.5 * br;
    body.shrug += br * 2.2;
    body.lean += br * 0.5;
    body.shiftX += vnoise(t * 0.45) * 7 * (1 - mv);
    body.bend += vnoise(t * 0.3 + 7) * 1.8 * (1 - mv);
    body.hYaw += vnoise(t * 0.5) * 2.2;
    body.hPitch += vnoise(t * 0.37 + 3) * 1.6;
    body.hRoll += vnoise(t * 0.29 + 9) * 1.3;
    body.aFl += br * 1.5; body.bFl += br * 1.5;
    // speaking: head nods and hand beats follow voice emphasis
    const L = this.lip.at(t);
    if (L.speaking) {
      body.hPitch += L.emph * (L.tone === 'savage' ? 6 : 3.5) - L.open * 1.2;
      body.hRoll += Math.sin(t * 2.3) * 1.2;
      if (body.ikAw < 0.5) body.aFl += L.emph * 7;
      if (body.ikBw < 0.5) body.bFl += L.emph * 5;
      body.shrug += L.emph * 2.5;
    }
    // phonk groove: knees dip + head nod on every beat, shoulders pop
    if (body.grv > 0.01 && t >= T.PHONK) {
      const b = (t - T.PHONK) / BEAT; const fr = b - Math.floor(b);
      const hit = Math.exp(-fr * 4.2);
      body.drop += body.grv * 20 * hit * (1 - mv);
      body.hPitch += body.grv * 7 * hit;
      body.shrug += body.grv * 5 * hit;
      body.shiftX += body.grv * 10 * Math.sin(b * Math.PI) * (1 - mv);
      body.hRoll += body.grv * 3 * Math.sin(b * Math.PI);
    }
    // gait
    let feet: [FootT, FootT];
    if (lo.moving) {
      const st = STYLES[lo.style];
      const edge = Math.min(lo.s, lo.e);
      const liftRamp = smooth(edge / 45);
      const amp = smooth(edge / 90);
      const g = gaitPose(lo.style, lo.phase, yaw, liftRamp, amp);
      feet = g.feet;
      const gw = body.gW;
      body.drop += g.body.drop * gw; body.shiftX += g.body.shiftX * gw; body.lean += g.body.lean * gw;
      body.hipTw += g.body.hipTw * gw; body.twist += g.body.twist * gw; body.shrug += g.body.shrug * gw;
      body.aSw += g.body.aSw * body.gA; body.aFl += g.body.aFl * body.gA * 0.8; body.aAbd += g.body.aAbd * body.gA;
      body.bSw += g.body.bSw * body.gB; body.bFl += g.body.bFl * body.gB * 0.8; body.bAbd += g.body.bAbd * body.gB;
      body.hPitch += st.headNod * Math.sin(lo.phase * TAU * 2) * amp;
      if (lo.style === 'run') { body.lift = Math.max(0, 0); }
    } else feet = standFeet(yaw, body.lift, body.tuck);
    // anticipation crouch before the run keeps feet planted via IK (drop only)
    const rootX = lo.x;
    const iks: [CharInput['ik'][0], CharInput['ik'][1]] = [
      body.ikAw > 0.001 ? { w: body.ikAw, target: [body.ikAx - rootX, body.ikAy, body.ikAz] } : null,
      body.ikBw > 0.001 ? { w: body.ikBw, target: [body.ikBx - rootX, body.ikBy, body.ikBz] } : null,
    ];
    // writing scribble on top of the IK target
    const sw = pulse(t, CUES.WRITE0, CUES.WRITE1, 0.2, 0.15);
    if (iks[0] && sw > 0.01) { iks[0].target = [iks[0].target[0] + Math.sin(t * 17) * 15 * sw, iks[0].target[1] + Math.sin(t * 23) * 6 * sw, iks[0].target[2]]; }
    const input: CharInput = { yaw, body, feet, ik: iks };
    const sk = computeSkeleton(input);
    const out: CoreOut = { x: rootX, sk, input, hands: tr.hands, face: withFace ? this.faceFor(t, L) : FACE_DEF, yaw, loco: lo };
    return out;
  }

  faceFor(t: number, L: ReturnType<LipSync['at']>): Pose {
    const f = { ...faceAt(t) };
    const open0 = f.eyeA;
    const slow = clamp(f.wet - 0.4, 0, 1);
    const bl = blinkAt(t, slow);
    const bl2 = blinkAt(t - 0.012, slow);
    f.eyeA = open0 * (1 - bl2);
    f.eyeB = f.eyeB * (1 - bl);
    // eye darts (nervous) + tiny saccades
    f.lookX += vnoise(t * 1.3) * 0.07;
    f.lookY += vnoise(t * 1.1 + 5) * 0.05;
    if (t > 17.6 && t < 19.0) { f.lookX += Math.sin(t * 5.5) * 0.22 * pulse(t, 17.6, 19.0, 0.3, 0.3); }
    // tremble
    const tr = f.trem;
    f.smA += tr * 0.16 * Math.sin(t * 36);
    f.smB += tr * 0.16 * Math.sin(t * 36 + 1.9);
    f.browAi += tr * 1.6 * Math.sin(t * 27); f.browBi += tr * 1.6 * Math.sin(t * 27 + 1);
    // emphasis raises brows on key syllables
    f.browAy += L.emph * 3; f.browBy += L.emph * 2;
    // lips: lip-sync on top of the emotion (corners keep the feeling)
    let open = L.open, wide = L.wide, speaking = L.speaking;
    for (const b of BEEPS) if (t >= b.t && t <= b.t + b.dur) { speaking = true; open = 0.5 + 0.5 * Math.abs(Math.sin((t - b.t) * 20)); wide = Math.sin((t - b.t) * 13) * 0.8; }
    if (speaking) {
      f.mOpen = Math.max(f.mOpen * 0.4, open);
      f.mWide = f.mWide * 0.4 + wide * 0.9;
      if (L.tone === 'savage' || open > 0.7) f.teeth = Math.max(f.teeth, open > 0.5 ? 0.7 : f.teeth);
      f.press *= 1 - clamp(open * 2);
      f.bite *= 1 - clamp(open * 3);
    }
    // sip: cup covers the mouth
    // tears with physics: slide down the cheek, then drip off the chin and fall under gravity
    f.tearA = 0; f.tearB = 0; f.dropA = 0; f.dropB = 0;
    for (const [t0, side] of TEARS) {
      const u = (t - t0) / 1.9;
      if (u > 0 && u < 1) { if (side === 0) f.tearA = u; else f.tearB = u; }
      const fall = t - t0 - 1.9;
      if (fall > 0 && fall < 0.5) { const d = 0.5 * 2600 * fall * fall; if (side === 0) f.dropA = d; else f.dropB = d; }
    }
    if (t >= WIPE) { f.tearA = 0; f.tearB = 0; f.dropA = 0; f.dropB = 0; }
    const tearStart = 13.5;
    f.streak = (t > tearStart ? smooth((t - tearStart) / 1.0) : 0) * (t < WIPE ? 1 : 1 - smooth((t - WIPE) / 0.1));
    if (t >= WIPE) f.wet = 0;
    // sunglasses fall from above with gravity, bounce on the nose
    const ts = T.SHADES;
    if (t >= ts) {
      const tau = t - ts, fallT = 0.21;
      f.shades = 1;
      if (tau < fallT) f.shadesY = 1250 * (1 - (tau / fallT) ** 2);
      else { const b = tau - fallT; f.shadesY = 26 * Math.exp(-b * 11) * Math.abs(Math.sin(b * 22)); f.flare = Math.exp(-b * 6) * (b < 0.5 ? 1 : 0); }
    }
    // sweat on the fright / red anger decay
    return f;
  }

  // ------------- world state at t
  worldState(t: number, S: number, cam: WorldState['cam'], cat: CatState): WorldState {
    const m = smooth((t - (T.TWIST + 0.2)) / 0.06);
    let flash = 0;
    const lt = t - T.LIGHTNING;
    if (lt > 0 && lt < 0.9) flash = lt < 0.06 ? 1 : lt < 0.1 ? 0.15 : lt < 0.2 ? 0.85 : Math.max(0, 0.5 * (1 - (lt - 0.2) / 0.7));
    if (t > 13.3 && t < 13.5) flash = Math.max(flash, 0.35 * (1 - (t - 13.3) / 0.2));
    const tw = t - (T.TWIST + 0.26);
    if (tw > 0 && tw < 0.18) flash = Math.max(flash, 0.7 * (1 - tw / 0.18));
    const b = (t - T.PHONK) / BEAT;
    const beatPulse = t >= T.PHONK ? Math.exp(-(b - Math.floor(b)) * 4) : 0;
    const gust = clamp(0.12 + vnoise(t * 0.5) * 0.1 + pulse(t, 4.6, 6.6, 0.8, 1) * 0.35 + pulse(t, 13.8, 15.2, 0.6, 0.8) * 0.4 + pulse(t, 18.9, 20.6, 0.2, 1.0) * 0.8 + (m > 0.5 ? 0.25 : 0) + pulse(t, T.SLAM, T.SLAM + 1.4, 0.03, 0.8));
    // door: gust nudges it ajar and it STAYS open until the slam
    let door = 0;
    if (t > 19.2) door = 17 * smooth((t - 19.2) / 0.9);
    if (t > T.SLAM) { const k = t - T.SLAM; door = k < 0.13 ? lerp(17, 0, smooth(k / 0.13)) : 5 * Math.exp(-(k - 0.13) * 9) * Math.abs(Math.sin((k - 0.13) * 16)); }
    const decay = (t0: number, a: number, k: number, w: number) => (t > t0 ? a * Math.exp(-(t - t0) * k) * Math.cos((t - t0) * w) : 0);
    const frameSwing = decay(T.TWIST + 0.26, 4, 2.2, 9) + decay(T.SLAM, 11, 1.3, 8) + decay(CUES.PICK_PAPER, 1.5, 2, 8);
    const lampSwing = decay(T.SLAM, 7, 1.5, 7) + decay(CUES.PICK_PAPER, 2.5, 2, 10);
    const wob = decay(T.SLAM, 5, 3.5, 26) + decay(CUES.CUP_DOWN, 3.5, 5, 28);
    const react = pulse(t, T.TWIST + 0.3, T.TWIST + 5.8, 0.4, 1.2) + pulse(t, T.SLAM, T.SLAM + 3, 0.2, 1);
    const idx = Math.min(this.fanTab.length - 2, Math.floor(t * 120));
    const fanAngle = lerp(this.fanTab[idx], this.fanTab[idx + 1], t * 120 - idx);
    const power = t > 19.02 && ((t < 19.13) || (t > 19.2 && t < 19.32) || (t > 19.45 && t < 19.5)) ? 0 : 1;
    return {
      t, S, cam, m, flash, beatPulse, neonPhase: Math.floor(Math.max(0, b)), doorAngle: door, frameSwing, lampSwing,
      fanAngle, fanSpeed: this.fanSpeed(t), gust, react: clamp(react), power, cat,
      paperOnDesk: t < CUES.PICK_PAPER, cupOnDesk: t < CUES.CUP_PICK || t >= CUES.CUP_DOWN, cupWobble: wob, windX: -220,
    };
  }

  catAt(t: number): CatState {
    const t0 = T.TWIST;
    const seat = { x: CHAIR.x + 14, y: 1294 };
    if (t < t0 + 0.02) return { x: seat.x, y: seat.y, pose: 'sit', dir: -1, run: 0, alert: pulse(t, T.LIGHTNING, T.LIGHTNING + 0.7, 0.03, 0.4), vis: 1 };
    if (t < t0 + 0.25) { const u = (t - t0 - 0.02) / 0.23; return { x: seat.x, y: seat.y - 20 * Math.sin(u * Math.PI), pose: 'arch', dir: 1, run: 0, alert: 1, vis: 1 }; }
    if (t < t0 + 0.75) { const u = (t - t0 - 0.25) / 0.5; return { x: lerp(seat.x, 1300, u), y: lerp(seat.y, 1498, u) - 170 * 4 * u * (1 - u), pose: 'air', dir: 1, run: 0, alert: 1, vis: 1 }; }
    if (t < t0 + 1.2) { const u = (t - t0 - 0.75) / 0.45; return { x: lerp(1300, 1470, u), y: 1498, pose: 'run', dir: 1, run: (t - t0) * 2.2, alert: 0.8, vis: 1 }; }
    if (t < t0 + 2.0) return { x: 1560, y: 1450, pose: 'hidden', dir: 1, run: 0, alert: 0, vis: 0 };
    return { x: 1560, y: 1442, pose: 'peek', dir: 1, run: 0, alert: smooth((t - t0 - 2) / 1.0), vis: smooth((t - t0 - 2.0) / 0.6) };
  }

  cameraAt(t: number) {
    const ck = camTrack.sample(t).v;
    const lag = this.core(t - 0.12, false);
    const cx = lerp(ck.ax, lag.x + ck.fx, ck.follow);
    let sx = vnoise(t * 0.7) * 2.2, sy = vnoise(t * 0.6 + 4) * 2;
    for (const [te, amp, k] of SHAKES) {
      const d = t - te;
      if (d > 0 && d < 1.6) { const e = amp * Math.exp(-d * k); sx += e * Math.sin(d * 63); sy += e * Math.cos(d * 51); }
    }
    return { cx, cy: ck.cy, zoom: ck.zoom, roll: ck.roll, sx, sy };
  }

  // ------------- full frame
  render(ctx: CanvasRenderingContext2D, t: number, S: number) {
    t = clamp(t, 0, T.END);
    const cam = this.cameraAt(t);
    const cat = this.catAt(t);
    const ws = this.worldState(t, S, cam, cat);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, 1080 * S, 1920 * S);
    drawBack(ctx, ws);

    // character: one key light from the window (screen-left), tinted per mood and position
    const c0 = this.core(t);
    const m = ws.m;
    const lightK = 0.55 + 0.45 * Math.exp(-(((c0.x - 600) / 900) ** 2));
    const grade = (a: number, b: number) => lerp(a, b, m);
    const dim = lerp(0.84 + 0.16 * lightK, 1, m);
    const fl = ws.flash;
    const beatIdx = ws.neonPhase;
    const env: Env = makeEnv({
      L: [-0.86, -0.5],
      mul: [grade(0.86, 1.0) * dim, grade(0.9, 0.95) * dim, grade(1.08, 1.0) * dim],
      add: [grade(2, 3) + 90 * fl, grade(6, 0) + 90 * fl, grade(18, 6) + 100 * fl],
      rim: m > 0.5 ? (beatIdx % 2 ? 'rgba(255,92,222,0.95)' : 'rgba(80,240,255,0.95)') : null,
      rimW: 4 + 3 * ws.beatPulse,
      ow: 5.2,
    });
    const hist = [this.core(t - 0.07, false), this.core(t - 0.14, false)];
    const headAt = (c: CoreOut): [number, number] => [c.x + c.sk.headC[0], -c.sk.headC[1]];
    const h0 = headAt(c0), h1 = headAt(hist[0]), h2 = headAt(hist[1]);
    const clampv = (v: number, a: number) => clamp(v, -a, a);
    const hair: [number, number] = [clampv(-(h0[0] - h1[0]) * 1.5 - (h1[0] - h2[0]) * 0.7 + ws.windX * 0.01 * 0, 30), clampv(-(h0[1] - h1[1]) * 1.4 - (h1[1] - h2[1]) * 0.6 + 2 + Math.sin(t * 5) * 1.2, 30)];
    const s0 = c0.sk.spineTop, s1 = hist[0].sk.spineTop, s2 = hist[1].sk.spineTop;
    const swing: [number, number] = [clampv(-((c0.x + s0[0]) - (hist[0].x + s1[0])) * 1.7 - ((hist[0].x + s1[0]) - (hist[1].x + s2[0])) * 0.8, 26), clampv(((s0[1]) - (s1[1])) * 1.5, 18)];

    layerCam(ctx, ws, 1);
    drawGroundShadow(ctx, env, c0.sk, c0.x, GROUND_Y, lerp(0.6 + 0.4 * lightK, 1, m));
    const out: CharOut = drawCharacter(ctx, env, c0.sk, { rx: c0.x, ry: GROUND_Y, face: c0.face, hands: c0.hands, hair, swing, time: t, breath: 0.5 + 0.5 * Math.sin((t * TAU) / 3.3) });
    this.drawProps(ctx, ws, env, c0, out, t);
    // censor bar over the mouth while the swear word is bleeped
    for (const b of BEEPS) if (t >= b.t && t <= b.t + b.dur) {
      const [mx, my] = out.mouth;
      ctx.save(); ctx.translate(mx, my + 4); ctx.rotate(-0.04);
      ctx.fillStyle = '#0a0a10'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(-92, -26, 184, 52, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd400'; ctx.font = '900 34px "Hind Siliguri", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('BEEP!', 0, 2); ctx.restore();
    }
    drawForeground(ctx, ws);
    this.overlay(ctx, ws, t, S);
  }

  private drawProps(ctx: CanvasRenderingContext2D, ws: WorldState, env: Env, c: CoreOut, out: CharOut, t: number) {
    const hA = out.hand[0], hB = out.hand[1];
    const dpx = DESK.x + 62, dpy = DESK.top - 12;
    // ---- paper
    if (t >= CUES.PICK_PAPER) {
      let px = 0, py = 0, rot = 0, vis = true;
      const glide = smooth((t - CUES.PICK_PAPER) / 0.2);
      if (t < 28.2) {
        const fold = t < CUES.FOLD1 ? 0 : 0;
        void fold;
        if (t < 25.9) { px = hB[0]; py = hB[1]; rot = -0.1; }
        else { px = (hA[0] + hB[0]) / 2; py = (hA[1] + hB[1]) / 2; rot = 0; }
        px = lerp(dpx, px, glide); py = lerp(dpy, py, glide);
      } else if (t < CUES.TOSS) { px = hA[0]; py = hA[1] - 6; rot = 0.15 + Math.sin(t * 9) * (t > 28.9 && t < 29.4 ? 0.12 : 0.02); }
      else {
        const u = t - CUES.TOSS;
        // thrown: parabola under gravity, bounces once, comes to rest on the floor
        const x0 = RX_DESK + 150, y0 = GROUND_Y - 600, vx = -380, vy = -520, g = 2300;
        const floorY = GROUND_Y + 30;
        let y = y0 + vy * u + 0.5 * g * u * u;
        let x = x0 + vx * u;
        const tHit = (-vy + Math.sqrt(vy * vy + 2 * g * (floorY - y0))) / g;
        if (u > tHit) { const k = u - tHit; const vb = -(vy + g * tHit) * 0.3; y = floorY + (vb * k + 0.5 * g * k * k); if (y > floorY || k > -2 * vb / g) y = floorY; x = x0 + vx * tHit + vx * 0.15 * Math.min(k, 0.4); }
        px = x; py = y; rot = u < tHit ? u * 7 : 7 * tHit + 0.5 * Math.min(1, (u - tHit) * 3);
        vis = true;
      }
      if (vis) {
        const folds = (t >= CUES.FOLD1 ? 1 : 0) + (t >= CUES.FOLD2 ? 1 : 0) + (t >= CUES.FOLD3 ? 1 : 0) + (t >= CUES.FOLD4 ? 1 : 0);
        let w = 70, h = 92;
        for (let i = 0; i < folds; i++) { if (i % 2 === 0) h /= 2; else w /= 2; }
        // fold flap animation
        const ft = [CUES.FOLD1, CUES.FOLD2, CUES.FOLD3, CUES.FOLD4].map((f) => t - f).find((d) => d >= 0 && d < 0.2);
        if (ft !== undefined) h *= 0.55 + 0.45 * smooth(ft / 0.2);
        ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
        paint(ctx, env, polyB([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), '#f6f3ea', { sd: 6, ow: 3.5 });
        if (folds < 2 && t < 28.2) { ctx.strokeStyle = '#6a7aa0'; ctx.lineWidth = 2.2; for (let i = 0; i < 5; i++) { const ww = t > CUES.WRITE0 ? Math.min(1, (t - CUES.WRITE0) / 1.5 - i * 0.15) : 0; if (ww > 0) { ctx.beginPath(); ctx.moveTo(-w / 2 + 8, -h / 2 + 12 + i * 12); ctx.lineTo(-w / 2 + 8 + (w - 16) * clamp(ww), -h / 2 + 12 + i * 12 + Math.sin(i) * 1.5); ctx.stroke(); } } }
        ctx.restore();
      }
    }
    // pen while writing
    const pw = pulse(t, CUES.WRITE0 - 0.1, CUES.WRITE1 + 0.1, 0.1, 0.1);
    if (pw > 0.05) { ctx.save(); ctx.globalAlpha = pw; paint(ctx, env, capsuleB(hA[0] - 6, hA[1] + 10, 5, hA[0] + 30, hA[1] - 36, 4), '#d24c58', { sd: 3, ow: 3 }); ctx.restore(); }
    // ---- coffee cup
    if (t >= CUES.CUP_PICK && t < CUES.CUP_DOWN) {
      const g = smooth((t - CUES.CUP_PICK) / 0.15) * (1 - smooth((t - (CUES.CUP_DOWN - 0.12)) / 0.12));
      const cx0 = DESK.x + 170, cy0 = DESK.top;
      const tilt = pulse(t, CUES.SIP, CUES.SIP + 0.75, 0.3, 0.2) * -38;
      cup(ctx, env, lerp(cx0, hB[0] - 8, g), lerp(cy0, hB[1] + 40, g), 1, tilt, t, t < CUES.SIP + 0.2 || t > CUES.SIP + 0.7);
    }
    void c; void ws;
  }

  // ------------- screen-space overlay: grade, FX, titles, subtitles
  private overlay(ctx: CanvasRenderingContext2D, ws: WorldState, t: number, S: number) {
    ctx.setTransform(S, 0, 0, S, 0, 0);
    // vignette
    const g = ctx.createRadialGradient(540, 960, 520, 540, 960, 1250);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(4,4,18,${0.42 - ws.m * 0.12})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
    // neon wash from the window side (the single motivated source)
    if (ws.m > 0.5) {
      const nx = ctx.createLinearGradient(0, 0, 700, 0);
      const col = ws.neonPhase % 2 ? '255,70,210' : '60,230,255';
      nx.addColorStop(0, `rgba(${col},${0.08 + 0.2 * ws.beatPulse})`); nx.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = nx; ctx.fillRect(0, 0, 1080, 1920);
    }
    // power flicker darkens the room
    if (ws.power < 0.5) { ctx.fillStyle = 'rgba(2,4,16,0.5)'; ctx.fillRect(0, 0, 1080, 1920); }
    if (ws.flash > 0.01) { ctx.fillStyle = `rgba(235,240,255,${0.34 * ws.flash})`; ctx.fillRect(0, 0, 1080, 1920); }
    // manga shock lines on the twist
    const sl = t - (T.TWIST + 0.26);
    if (sl > 0 && sl < 0.55) {
      ctx.save(); ctx.translate(540, 900); ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - sl / 0.55)})`;
      for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU + hash(i) * 0.1; const w = 0.025 + hash(i + 3) * 0.03; ctx.beginPath(); ctx.moveTo(Math.cos(a - w) * 1500, Math.sin(a - w) * 1500); ctx.lineTo(Math.cos(a) * (480 + hash(i + 9) * 160), Math.sin(a) * (480 + hash(i + 9) * 160)); ctx.lineTo(Math.cos(a + w) * 1500, Math.sin(a + w) * 1500); ctx.fill(); }
      ctx.restore();
    }
    // speed lines while running
    const rl = t - T.RUN;
    if (rl > 0.3 && rl < 1.3) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 4; for (let i = 0; i < 16; i++) { const y = 200 + hash(i) * 1500; const x = ((hash(i + 5) * 1400 - t * 3600) % 1400 + 1400) % 1400 - 160; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 140 + hash(i) * 160, y); ctx.stroke(); } }
    // fades
    const fin = 1 - smooth(t / 0.45), fout = smooth((t - (T.END - 0.4)) / 0.4);
    if (fin > 0.001 || fout > 0.001) { ctx.fillStyle = `rgba(0,0,0,${Math.max(fin, fout)})`; ctx.fillRect(0, 0, 1080, 1920); }
    // viral end card
    if (t >= CUES.TEXT) {
      const u = t - CUES.TEXT; const k = u < 0.4 ? 1 + 0.35 * Math.exp(-u * 9) * Math.cos(u * 22) : 1;
      ctx.save(); ctx.translate(540, 360); ctx.scale(k, k); ctx.globalAlpha = smooth(u / 0.12); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.font = '900 92px "Hind Siliguri", Arial, sans-serif';
      const lines = ['Tag that fake', 'emotional friend!'];
      lines.forEach((ln, i) => { const y = i * 108; ctx.strokeStyle = '#0c0a1a'; ctx.lineWidth = 22; ctx.strokeText(ln, 0, y); ctx.fillStyle = i ? '#ffd400' : '#ffffff'; ctx.fillText(ln, 0, y); });
      ctx.restore();
    }
    this.subtitles(ctx, t);
  }

  private subtitles(ctx: CanvasRenderingContext2D, t: number) {
    let sub: string | null = null;
    for (const b of BEEPS) if (t >= b.t - 0.05 && t <= b.t + b.dur + 0.1) sub = b.sub;
    if (!sub) for (const c of CLIPS) if (t >= c.start - 0.05 && t <= clipEnd(c) + 0.35) sub = c.sub;
    if (!sub) return;
    const lines = sub.split('\n');
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    let fs = 58;
    const fam = '"Hind Siliguri", "Noto Sans Bengali", "Nirmala UI", sans-serif';
    ctx.font = `800 ${fs}px ${fam}`;
    const widest = Math.max(...lines.map((ln) => ctx.measureText(ln.replace(/\*\*/g, '')).width));
    if (widest > 960) { fs = Math.floor((fs * 960) / widest); ctx.font = `800 ${fs}px ${fam}`; }
    const y0 = 1560 - (lines.length - 1) * 34;
    lines.forEach((ln, li) => {
      const segs = ln.split('**').map((s, i) => ({ s, hi: i % 2 === 1 }));
      const w = segs.reduce((a, s) => a + ctx.measureText(s.s).width, 0);
      let x = 540 - w / 2; const y = y0 + li * 76;
      for (const sg of segs) { ctx.strokeStyle = '#0a0814'; ctx.lineWidth = 15; ctx.strokeText(sg.s, x, y); x += ctx.measureText(sg.s).width; }
      x = 540 - w / 2;
      for (const sg of segs) { ctx.fillStyle = sg.hi ? '#ffd400' : '#ffffff'; ctx.fillText(sg.s, x, y); x += ctx.measureText(sg.s).width; }
    });
    ctx.restore();
  }
}
void mixC; void pal; void FLOOR_Y; void COL; void mkFace;
