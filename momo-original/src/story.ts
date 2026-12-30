// The episode: beat-by-beat choreography for every character (movement, face, gaze, lip sync, gestures).
import { clamp, lerp, sstep, easeOut, easeOut4, easeInOut, V2, TAU } from './util';
import { CUSTOMER, SHOPKEEPER, GOON_A, GOON_B, GOON_C, makeExtra } from './designs';
import { ActorDef, Act, kf, Seg, Line, GazeKey } from './actor';
import { Pose, hand, stand, lerpPose, toWorld, Joints } from './character';
import { FaceKey, K } from './face';
import type { Cam } from './world';

export const DURATION = 57.6;
export const STREET_GROUND = 1300;
export const ROOM_GROUND = 1330;
export const CUT_ROOM = 36.0;
const hd = hand;

type Row = (string | number)[];
const F = (rows: Row[]): FaceKey[] => rows.map((r) => {
  const t = r[0] as number, e = r[1] as string, k = (r[2] as number) ?? 1, dur = (r[3] as number) ?? 0.3;
  if (e.includes(':')) { const arr: (string | number)[] = []; for (const part of e.split('+')) { const [n, v] = part.split(':'); arr.push(n, parseFloat(v)); } return K(t, arr, dur); }
  return K(t, e, k, dur);
});
const G = (rows: [number, GazeKey['to'], number?][]): GazeKey[] => rows.map(([t, to, turn]) => ({ t, to, turn }));
const seg = (t0: number, t1: number, x0: number, x1: number, mode: Seg['mode'], gait?: Seg['gait'], ease = false): Seg => ({ t0, t1, x0, x1, mode, gait, ease });

// ------------------------------------------------------------ fight choreography (shared by attacker + defender)
export const HITS: [number, 'p' | 'k' | 'h'][] = [
  [9.35, 'p'], [9.95, 'p'], [10.5, 'k'], [11.0, 'p'], [11.5, 'p'], [12.0, 'h'], [12.7, 'p'], [13.3, 'p'], [13.9, 'p'], [14.5, 'h'],
  [15.0, 'p'], [15.6, 'p'], [16.2, 'p'], [16.8, 'h'], [17.35, 'h'],
];
export const HEAVY = HITS.filter((h) => h[1] !== 'p').map((h) => h[0]);

const aimFace = (all: Record<string, Joints>): V2 | null => { const J = all.shop; if (!J) return null; const w = toWorld(J, J.C); return [w[0] - 50, w[1] + 14]; };
const aimGut = (all: Record<string, Joints>): V2 | null => { const J = all.shop; if (!J) return null; const w = toWorld(J, J.P); return [w[0] - 40, w[1] - 20]; };
const aimCollar = (all: Record<string, Joints>): V2 | null => { const J = all.shop; if (!J) return null; return toWorld(J, [J.N[0] + 26, J.N[1] + 36]); };

const SIT: Partial<Pose> = { hip: 0.672, rx: -4, lean: 0.08, head: -0.05, footF: [108, 0, 0.05], footB: [86, 0, 0.05], handF: hd(62, 118, 'sh'), handB: hd(52, 124, 'sh') };
const SITB: Partial<Pose> = { hip: 0.53, rx: -4, lean: 0.06, head: 0, footF: [96, 0, 0.05], footB: [72, 0, 0.05], handF: hd(60, 112, 'sh'), handB: hd(48, 116, 'sh') };
const ALL4: Partial<Pose> = { hip: 0.52, lean: 1.42, chest: 0, head: 0.35, rx: 0, footF: [-100, 0, 3.0], footB: [-124, 0, 3.0], handF: hd(18, 128, 'sh'), handB: hd(-8, 124, 'sh') };

function fightAttacker(x: { t: number; base: Pose }): Partial<Pose> {
  const t = x.t;
  const p: Partial<Pose> = {
    hip: 0.9, lean: 0.16 + 0.02 * Math.sin(t * 9), head: -0.12, footF: [58, 0, 0.05], footB: [-46, 0, 0.05], ry: 3 * Math.abs(Math.sin(t * 8)),
    handF: hd(60, -2, 'sh', 1), handB: { ...hd(42, 18, 'sh', 1), link: aimCollar, lw: 0.92 }, breath: Math.sin(t * 8),
  };
  let rx = 0;
  for (const [ht, kind] of HITS) {
    const dt = t - ht;
    if (dt < -0.26 || dt > 0.4) continue;
    if (kind === 'k') {
      const k = dt < -0.05 ? easeOut((dt + 0.26) / 0.21) * 0.5 : dt < 0.12 ? 0.5 + 0.5 * easeOut4((dt + 0.05) / 0.17) : 1 - easeInOut((dt - 0.12) / 0.28);
      p.footB = [-46 - 8 * k, 0, 0.05];
      p.footF = [58 + 120 * k, 120 * k, -0.7 * k];
      p.lean = 0.16 - 0.3 * k; p.hip = 0.9 - 0.04 * k; rx = 18 * k;
      p.handF = hd(40 - 20 * k, 6, 'sh', 1);
    } else {
      const heavy = kind === 'h';
      let lw = 0, cock = 0;
      if (dt < -0.07) cock = easeOut((dt + 0.26) / 0.19);
      else if (dt < 0) { cock = 1 - easeOut4((dt + 0.07) / 0.07); lw = easeOut4((dt + 0.07) / 0.07); }
      else if (dt < 0.12) { lw = 1; }
      else { lw = 1 - easeInOut((dt - 0.12) / 0.28); }
      const guard = hd(60, -2, 'sh', 1), cocked = hd(-18 - (heavy ? 18 : 0), 14, 'sh', 1);
      const hx = lerp(guard.x, cocked.x, cock), hy = lerp(guard.y, cocked.y, cock);
      p.handF = { ...hd(hx, hy, 'sh', 1), link: aimFace, lw };
      p.lean = 0.16 - 0.12 * cock + (heavy ? 0.34 : 0.22) * lw;
      p.hip = 0.9 - 0.06 * cock - 0.03 * lw;
      p.chest = -0.15 * cock + 0.2 * lw;
      rx = -14 * cock + (heavy ? 46 : 32) * lw;
      p.footF = [58 + 22 * lw, 0, 0.05];
      p.head = -0.12 + 0.12 * lw;
    }
  }
  p.rx = rx;
  return p;
}
function cowerPose(x: { t: number }): Partial<Pose> {
  const t = x.t;
  return {
    hip: 0.8, lean: 0.34, head: 0.1, rx: 4 * Math.sin(t * 31), footF: [38, 0, 0], footB: [-34, 0, 0], chest: 0.2,
    handF: hd(42, -6, 'head', 0), handB: hd(22, 16, 'head', 0), breath: Math.sin(t * 9),
  };
}

// ------------------------------------------------------------ actors
const customer: ActorDef = {
  id: 'cust', d: CUSTOMER, x0: 300,
  segs: [
    seg(0, 4.0, 300, 1480, 'walk', 'happy'),
    seg(8.55, 9.0, 1480, 1650, 'walk', 'angry'),
    seg(25.0, 29.0, 1650, 1150, 'walk', 'strut'),
    seg(30.4, 33.55, 1150, -1900, 'run', 'run'),
    seg(36.0, 36.0, 250, 250, 'stand'),
    seg(43.0, 44.4, 250, 470, 'walk', 'sad'),
    seg(49.9, 50.5, 470, 540, 'walk', 'strut'),
  ],
  facing: [[0, 1], [24.8, -1], [36.0, -1], [42.5, 1]],
  acts: [
    { t0: 4.0, t1: 4.95, fn: kf([[0, {}], [0.4, { hip: 0.76, lean: 0.3, rx: -10, footF: [30, 0, 0], footB: [-10, 0, 0] }], [0.95, SIT]]), noGesture: true },
    {
      t0: 4.95, t1: 6.8, noGesture: true, fn: (s, _u, x) => {
        const T = 1.2, c = (s % T) / T; // reach plate -> lift -> chew -> lower
        const A = { ...x.base, ...SIT, handF: hd(152, 168, 'root', 0), lean: 0.2 } as Pose;
        const B = { ...x.base, ...SIT, handF: hd(46, 32, 'head', 0), lean: 0.02, head: -0.08 } as Pose;
        const w = c < 0.2 ? 0 : c < 0.5 ? easeInOut((c - 0.2) / 0.3) : c < 0.8 ? 1 : 1 - easeInOut((c - 0.8) / 0.2);
        return lerpPose(x.d, A, B, w);
      },
      face: (s) => { const c = (s % 1.2) / 1.2; return c > 0.5 && c < 0.85 ? { open: 0.18 + 0.2 * Math.abs(Math.sin(s * 14)), squint: 0.2 } : {}; },
    },
    { t0: 6.8, t1: 8.25, noGesture: true, fn: kf([[0, { ...SIT, handF: hd(46, 32, 'head'), lean: 0.02 }], [0.35, { ...SIT, handF: hd(50, 30, 'head', 1), head: -0.15, lean: -0.1 }], [0.9, { ...SIT, handF: hd(130, -30, 'sh', 1), head: -0.2, lean: -0.14, rx: -12 }], [1.45, { ...SIT, handF: hd(120, -40, 'sh', 1), head: -0.18, lean: -0.1, rx: -12 }]]), fade: 0.1 },
    { t0: 8.2, t1: 8.75, noGesture: true, fn: kf([[0, { ...SIT, lean: -0.1 }], [0.2, { hip: 0.8, lean: 0.5, rx: 10, footF: [40, 0, 0], footB: [-10, 0, 0], handF: hd(60, 60, 'sh', 1) }], [0.5, { hip: 0.93, lean: 0.14, footF: [30, 0, 0], footB: [-20, 0, 0], handF: hd(60, -2, 'sh', 1), handB: hd(42, 18, 'sh', 1) }]]), fade: 0.05 },
    { t0: 8.9, t1: 17.95, noGesture: true, fade: 0.1, fn: (_s, _u, x) => fightAttacker(x) },
    {
      t0: 17.9, t1: 22.9, noGesture: true, fade: 0.3, fn: (s, _u, x) => {
        const p: Partial<Pose> = { hip: 0.93, lean: 0.12, head: 0.05, footF: [30, 0, 0], footB: [-26, 0, 0], handF: hd(30, 104, 'sh'), handB: hd(18, 108, 'sh'), breath: Math.sin(x.t * 8) };
        if (s < 1.3) { p.lean = 0.3; p.hip = 0.88; p.handF = hd(34, 104, 'sh'); p.handB = hd(16, 112, 'sh'); p.breath = Math.sin(x.t * 12); }
        else if (s < 2.5) { // point down at the beaten man, jab on every key word
          const j = Math.max(0, Math.sin(s * 9)); p.handF = hd(112 + 16 * j, 96 - 12 * j, 'sh', 0, 1); p.lean = 0.2; p.head = 0.12; p.handB = hd(30, 98, 'sh', 1);
        } else if (s < 4.2) { // emphatic arm waving
          p.handF = hd(96 + 46 * Math.sin(s * 13), -12 + 46 * Math.cos(s * 13), 'sh', 0); p.handB = hd(70 + 40 * Math.sin(s * 13 + 2), 10 + 40 * Math.cos(s * 13 + 2), 'sh', 0); p.lean = 0.14 + 0.05 * Math.sin(s * 13); p.chest = 0.1 * Math.sin(s * 13);
        } else { p.handF = hd(100, -90 + 6 * Math.sin(s * 20), 'sh', 1); p.lean = -0.04; p.head = -0.18; p.handB = hd(36, 70, 'sh', 1); p.hip = 0.98; }
        return p;
      },
    },
    { t0: 22.9, t1: 25.0, noGesture: true, fn: kf([[0, { hip: 0.98, lean: -0.04, head: -0.16, handF: hd(34, 98, 'sh'), handB: hd(22, 100, 'sh') }], [1, { hip: 0.98, lean: -0.05, head: -0.15 }], [2, { hip: 0.98 }]]), fade: 0.4 },
    { t0: 36.0, t1: 41.7, noGesture: true, fade: 0.05, fn: (_s, _u, x) => ({ hip: 0.86, lean: 1.02 + 0.03 * Math.sin(x.t * 3.4), head: 0.4, rx: -8, footF: [40, 0, 0.1], footB: [-26, 0, 0.1], handF: hd(66, 138, 'sh'), handB: hd(38, 134, 'sh'), breath: Math.sin(x.t * 5) }) },
    { t0: 41.7, t1: 43.2, noGesture: true, fn: kf([[0, { hip: 0.86, lean: 1.02, head: 0.4, footF: [40, 0, 0.1], footB: [-26, 0, 0.1], handF: hd(66, 138, 'sh'), handB: hd(38, 134, 'sh') }], [0.35, { hip: 0.88, lean: 0.9, head: -0.2, footF: [40, 0, 0.1], footB: [-26, 0, 0.1], handF: hd(66, 138, 'sh'), handB: hd(38, 134, 'sh') }], [0.9, { hip: 0.95, lean: 0.4, head: -0.1, handF: hd(50, 60, 'sh') }], [1.5, { hip: 0.99, lean: 0.03, head: 0, handF: hd(28, 104, 'sh'), handB: hd(16, 108, 'sh') }]]), fade: 0.04 },
    { t0: 43.2, t1: 50.0, fn: (s) => ({ handF: hd(30, 106, 'sh'), handB: hd(18, 110, 'sh'), head: 0.02 * Math.sin(s * 1.4), lean: 0.02 }), noGesture: true },
    { t0: 51.2, t1: 52.9, fn: kf([[0, {}], [0.25, { handF: hd(26, 46, 'sh', 0), lean: -0.06, head: -0.12 }], [1.3, { handF: hd(26, 46, 'sh', 0), lean: -0.06, head: -0.12 }], [1.7, {}]]), noGesture: true, fade: 0.2 },
    { t0: 55.45, t1: 57.6, noGesture: true, fade: 0.2, fn: (s, _u, x) => ({ handF: hd(8 + 14 * Math.sin(s * 11), -64 + 4 * Math.sin(s * 11), 'head', 0), lean: -0.06 + 0.02 * Math.sin(s * 15), head: -0.1 + 0.05 * Math.sin(s * 15), breath: Math.sin(x.t * 16), ry: 3 * Math.abs(Math.sin(s * 15)) }) },
  ],
  face: F([
    [0, 'smile', 0.7], [1.6, 'happy', 0.7, 0.5], [3.4, 'grin', 0.7], [4.7, 'smile', 0.8], [5.0, 'eating', 0.9], [5.9, 'happy', 0.6, 0.4], [6.65, 'confused', 0.7, 0.2],
    [7.1, 'disgust', 0.9, 0.2], [7.45, 'shock', 1, 0.12], [7.95, 'angry', 0.7, 0.3], [8.4, 'rage', 0.8, 0.3], [9.2, 'rage', 1, 0.2], [12.2, 'shout', 1, 0.2], [13.7, 'rage', 1, 0.2], [14.0, 'shout', 1, 0.15],
    [16.1, 'rage', 1, 0.2], [17.8, 'angry', 0.6, 0.4], [18.4, 'panting', 1, 0.5], [19.6, 'smug:.6+angry:.4', 1, 0.5], [20.2, 'angry', 0.8, 0.3], [21.4, 'proud', 0.9, 0.4], [22.6, 'smug', 1, 0.6], [28.6, 'smile', 0.6, 0.8],
    [29.5, 'confused', 0.6, 0.3], [30.15, 'shock', 1, 0.12], [30.5, 'terror', 1, 0.2], [31.5, 'fear:.9+panting:.5', 1, 0.3], [33.4, 'terror', 0.9, 0.3],
    [36.0, 'happy:.7+embarrassed:.3', 1, 0.2], [41.6, 'shock', 1, 0.12], [42.0, 'embarrassed', 0.9, 0.3], [42.8, 'confused', 0.5, 0.4], [43.6, 'calm', 0.9, 0.5], [47.5, 'calm:.8+confused:.3', 1, 0.5], [50.3, 'calm', 1, 0.4],
    [51.5, 'proud:.5+calm:.6', 1, 0.4], [53.2, 'calm', 1, 0.3], [55.35, 'laugh', 1, 0.2], [56.8, 'happy', 0.8, 0.5],
  ]),
  gaze: G([[0, 'fwd'], [3.0, 'shop'], [4.9, [1630, 1190]], [6.6, [1570, 1050]], [7.5, 'shop'], [18.0, [1790, 1330]], [20.0, 'shop'], [23.0, [1500, 1000]], [29.6, 'goonA', -0.4], [30.4, [-2500, 900]], [36, [200, 1060]], [41.5, [950, 900]], [43, 'shop'], [47.5, 'goonA'], [50.4, 'shop'], [53.5, 'goonA'], [55.2, [200, 700]]]),
  lines: [
    { t0: 12.25, t1: 13.4, text: 'বাইনচোদ,', loud: 1.5, beats: [12.5] },
    { t0: 13.8, t1: 15.9, text: 'আমার মোমোতে চুল এলো কীভাবে?', loud: 1.4, beats: [14.2, 15.0, 15.6] },
    { t0: 16.2, t1: 17.8, text: 'মোমো বানাতে জানিস না?', loud: 1.4, beats: [16.5, 17.2] },
    { t0: 50.45, t1: 52.6, text: 'দেখ ভাই, আমি নীতির পাকা মানুষ।', loud: 0.7, beats: [51.6] },
    { t0: 53.25, t1: 55.5, text: 'এর ভেতর থেকে যদি মোমো বের হয়, তাহলে এর মা চুদে দেব।', loud: 0.7, beats: [54.0, 55.0] },
    { t0: 8.3, t1: 8.9, text: 'আআআ!', loud: 1.5 },
  ],
  blinks: [7.6, 8.0, 30.3, 41.8, 50.35, 55.3],
  vis: [[0, 33.85], [36.0, 60]],
};

const shop: ActorDef = {
  id: 'shop', d: SHOPKEEPER, x0: 1790,
  segs: [
    seg(0, 17.3, 1790, 1790, 'stand'),
    seg(17.35, 17.95, 1790, 1900, 'slide'),
    seg(17.95, 30.2, 1900, 1900, 'stand'),
    seg(30.2, 35.25, 1900, -1900, 'run', 'run'),
    seg(36.0, 36.7, 1450, 760, 'run', 'run'),
    seg(36.7, 36.7, 760, 760, 'stand'),
  ],
  facing: [[0, -1]],
  jolts: HITS.map(([t, k]) => ({ t, mag: k === 'p' ? 0.8 : 1.3, dir: 1 })),
  acts: [
    { t0: 3.3, t1: 4.35, noGesture: true, fn: kf([[0, {}], [0.2, { handF: hd(70, -80, 'sh', 0), lean: -0.04 }], [0.6, { handF: hd(86, -96 + 6, 'sh', 0) }], [1.05, { handF: hd(70, -80, 'sh', 0) }]]) },
    { t0: 4.35, t1: 5.1, noGesture: true, fn: kf([[0, {}], [0.35, { handF: hd(96, 72, 'sh', 0), handB: hd(84, 78, 'sh', 0), lean: 0.1 }], [0.7, { handF: hd(96, 72, 'sh', 0), handB: hd(84, 78, 'sh', 0), lean: 0.12 }]]) },
    { t0: 5.1, t1: 7.6, noGesture: true, fn: (s) => ({ handF: hd(52 + 4 * Math.sin(s * 8), 96, 'sh', 0), handB: hd(44 - 4 * Math.sin(s * 8), 100, 'sh', 0), lean: 0.03 }) },
    { t0: 7.6, t1: 9.0, noGesture: true, fn: kf([[0, {}], [0.5, { lean: -0.16, hip: 0.97, handF: hd(70, 0, 'sh', 0), handB: hd(56, 14, 'sh', 0), head: -0.1, footF: [26, 0, 0], footB: [-24, 0, 0] }], [1.0, { lean: -0.2, handF: hd(76, -20, 'sh'), handB: hd(60, 0, 'sh') }], [1.4, { hip: 0.85, lean: 0.2 }]]) },
    { t0: 8.9, t1: 17.35, noGesture: true, fade: 0.2, fn: (_s, _u, x) => cowerPose(x) },
    { t0: 17.3, t1: 19.0, noGesture: true, fade: 0.04, fn: kf([[0, { hip: 0.8, lean: 0.34, head: 0.1, handF: hd(42, -6, 'head'), handB: hd(22, 16, 'head'), footF: [38, 0, 0], footB: [-34, 0, 0] }], [0.18, { hip: 0.72, lean: 0.5, head: 0.3, rx: -20, handF: hd(60, 40, 'sh'), handB: hd(30, 60, 'sh') }], [0.5, { hip: 0.55, lean: 0.8, head: 0.3, rx: -10, footF: [-60, 0, 1.2], footB: [-90, 0, 1.2], handF: hd(40, 100, 'sh'), handB: hd(16, 110, 'sh'), squash: 0.94 }], [0.8, { ...ALL4, squash: 1.04 }], [1.2, ALL4]]) },
    { t0: 19.0, t1: 22.4, noGesture: true, fade: 0.1, fn: (s, _u, x) => ({ ...ALL4, ry: 0, head: 0.35 + 0.1 * Math.sin(x.t * 9), breath: Math.sin(x.t * 15), chest: 0.04 * Math.sin(x.t * 7), handF: hd(18, 128, 'sh') }), face: (s) => ({ open: 0.2 + 0.18 * Math.abs(Math.sin(s * 9)) }) },
    { t0: 22.4, t1: 24.0, noGesture: true, fade: 0.05, fn: kf([[0, ALL4], [0.5, { hip: 0.52, lean: 0.5, head: 0.2, footF: [-100, 0, 3.0], footB: [-124, 0, 3.0], handF: hd(60, 90, 'sh'), handB: hd(40, 100, 'sh') }], [1.1, { hip: 0.88, lean: 0.34, head: 0.15, footF: [30, 0, 0], footB: [-26, 0, 0], handF: hd(40, 100, 'sh'), handB: hd(24, 104, 'sh') }], [1.6, { hip: 0.98, lean: 0.06, head: 0, footF: [22, 0, 0], footB: [-18, 0, 0] }]]) },
    {
      t0: 24.0, t1: 29.95, noGesture: true, fade: 0.2, fn: (s, _u, x) => {
        const t = x.t;
        const p: Partial<Pose> = { hip: 0.97, lean: 0.06, head: 0.05, footF: [26, 0, 0], footB: [-20, 0, 0] };
        if (s < 1.9) { p.handF = hd(40 + 3 * Math.sin(t * 30), 74, 'sh', 1); p.handB = hd(30, 86 + 3 * Math.cos(t * 28), 'sh', 1); p.head = 0.18; p.lean = 0.14; }
        else if (s < 4.1) {
          let j = 0; for (const b of [26.45, 27.0, 27.6, 28.05]) { const dt = t - b; if (dt > -0.1 && dt < 0.4) j = Math.max(j, dt < 0 ? 1 + dt / 0.1 : Math.exp(-dt * 6)); }
          p.handF = hd(120 + 36 * j, -20 - 16 * j, 'sh', 0, 1); p.handB = hd(76 + 6 * Math.sin(t * 25), -46, 'sh', 1); p.lean = 0.1 + 0.1 * j; p.head = -0.05;
        } else {
          const st = Math.max(0, Math.sin(t * 7)); p.footF = [26, 20 * st, 0]; p.ry = 4 * st; p.handF = hd(132 + 28 * Math.sin(t * 12) * 0.5, -48, 'sh', 0, 1); p.handB = hd(70, -86 + 8 * Math.sin(t * 20), 'sh', 1); p.lean = 0.12; p.head = -0.08;
        }
        return p;
      },
    },
    // room: bursts in, freezes, shy giggle, accuses, goes quiet, facepalm
    { t0: 36.7, t1: 37.3, noGesture: true, fade: 0.05, fn: kf([[0, { lean: 0.3 }], [0.25, { lean: -0.22, hip: 0.96, handF: hd(60, 20, 'sh'), handB: hd(40, 30, 'sh') }]]) },
    { t0: 37.3, t1: 43.0, noGesture: true, fn: (s, _u, x) => ({ lean: -0.06 + 0.05 * Math.sin(s * 3.5), head: 0.12, handF: s < 3.4 ? hd(54, 4, 'head', 0) : hd(-14, -34 + 4 * Math.sin(s * 9), 'head', 0), handB: hd(30, 100, 'sh'), rx: 2 * Math.sin(s * 5), breath: Math.sin(x.t * 6), footF: [26, 0, 0], footB: [-20, 0, 0] }) },
    {
      t0: 43.1, t1: 50.3, noGesture: true, fade: 0.2, fn: (s, _u, x) => {
        const t = x.t; let j = 0;
        for (const b of [44.0, 45.5, 46.6, 47.5, 49.0]) { const dt = t - b; if (dt > -0.1 && dt < 0.4) j = Math.max(j, dt < 0 ? 1 + dt / 0.1 : Math.exp(-dt * 5)); }
        return { lean: 0.1 + 0.12 * j, rx: 12 * sstep(0, 2, s) + 14 * j, hip: 0.96, handF: hd(126 + 34 * j, -16 - 10 * j, 'sh', 0, 1), handB: hd(76, 10 + 3 * Math.sin(t * 20), 'sh', 1), head: -0.04, footF: [30, 0, 0], footB: [-26, 0, 0] };
      },
    },
    { t0: 50.3, t1: 57.6, noGesture: true, fade: 0.3, fn: (s, _u, x) => (s < 4.6 ? { lean: -0.12, head: 0.1, hip: 0.98, handF: hd(36 + 4 * Math.sin(s * 2), 100, 'sh'), handB: hd(24, 104, 'sh'), rx: 4 } : { lean: 0.1 + 0.03 * Math.sin(s * 14), head: 0.1 * Math.sin(s * 10), handF: hd(38, -2, 'head', 0), handB: hd(30, 100, 'sh'), breath: Math.sin(x.t * 14), ry: 2 * Math.abs(Math.sin(s * 14)) }) },
  ],
  face: F([
    [0, 'smile', 0.6], [3.3, 'happy', 0.9, 0.4], [4.8, 'smile', 0.8, 0.4], [5.6, 'happy', 0.4, 0.5], [7.6, 'confused', 0.5, 0.3], [8.1, 'worry', 0.9, 0.3], [8.8, 'fear', 1, 0.15], [9.4, 'hurt', 0.7, 0.15], [10.6, 'hurt', 0.9, 0.3],
    [12.0, 'pain', 0.8, 0.2], [13.4, 'cry:.6+pain:.5', 1, 0.4], [15.0, 'cry', 0.9, 0.4], [17.0, 'hurt', 1, 0.3], [17.6, 'dazed', 1, 0.2], [22.4, 'sad', 0.9, 0.8], [23.4, 'cry', 0.5, 0.5],
    [23.9, 'shame:.7+sad:.5', 1, 0.5], [25.0, 'angry:.6+shame:.5', 1, 0.6], [26.3, 'angry', 0.9, 0.4], [27.7, 'rage', 0.9, 0.5], [28.9, 'rage:1+cunning:.4', 1, 0.4], [30.1, 'shout', 1, 0.3], [30.8, 'angry', 1, 0.3],
    [33.0, 'panting:.8+determined:.7', 1, 0.5], [36.2, 'shock', 1, 0.12], [36.9, 'embarrassed', 0.9, 0.4], [38.5, 'embarrassed:1+laugh:.35', 1, 0.5], [40.5, 'embarrassed', 1, 0.4], [42.8, 'confused', 0.6, 0.4],
    [43.3, 'angry', 0.6, 0.3], [44.3, 'angry', 0.9, 0.5], [47.2, 'rage', 0.8, 0.4], [49.2, 'smug:.7+angry:.4', 1, 0.3], [50.4, 'confused', 0.6, 0.4], [52.8, 'shock', 0.9, 0.2], [54.0, 'disgust:.4+embarrassed:.6', 1, 0.5], [55.4, 'laugh', 0.8, 0.3], [56.6, 'embarrassed', 0.8, 0.5],
  ]),
  gaze: G([[0, 'fwd'], [3.2, 'cust'], [8.0, 'cust'], [18.0, [1900, 1330]], [22.4, 'cust'], [24.0, [1700, 1180]], [25.0, 'cust'], [29.4, [1200, 900]], [30.4, [-2500, 900]], [36.2, 'cust'], [43.0, 'cust'], [49.4, [250, 1100]], [50.4, 'cust'], [54.0, [250, 1100]], [55.5, 'cust']]),
  lines: [
    { t0: 23.95, t1: 25.5, text: 'ঠিক আছে বাইনচোদ,', loud: 1.0, beats: [24.8] },
    { t0: 25.85, t1: 28.1, text: 'একটা চুল বের হইছে বলে আমার গাঁড় মেরে দিল।', loud: 1.3, beats: [26.45, 27.0, 27.6, 28.05] },
    { t0: 28.4, t1: 29.85, text: 'এবার আমি ওর গাঁড় মারব।', loud: 1.5, beats: [29.2] },
    { t0: 43.45, t1: 44.5, text: 'বাইনচোদ,', loud: 1.3, beats: [44.0] },
    { t0: 44.85, t1: 48.2, text: 'আমার মোমোতে একটা চুল বের হইছে বলে তুই আমার এত গাঁড় মারলি,', loud: 1.3, beats: [45.5, 46.6, 47.5] },
    { t0: 48.5, t1: 49.9, text: 'ওখানে দেখ কত চুল!', loud: 1.5, beats: [49.0] },
    { t0: 30.1, t1: 30.6, text: 'ধর!', loud: 1.6 },
  ],
  blinks: [8.9, 17.4, 36.3, 52.9],
  vis: [[0, 35.9], [36.0, 60]],
};

const mkGoon = (id: string, d: typeof GOON_A, xSit: number, xStand: number, tUp: number, runV: number, roomX: number, tRoom: number, fseed: number, sub: number): ActorDef => {
  const runT0 = 29.95 + (id === 'goonB' ? 0.25 : id === 'goonC' ? 0.1 : 0);
  const dist = Math.abs(xStand - -1900);
  return {
    id, d, x0: xSit,
    segs: [
      seg(tUp, tUp + (xSit - xStand) / 420, xSit, xStand, 'walk', 'angry'),
      seg(runT0, runT0 + dist / runV, xStand, -1900, 'run', 'run'),
      seg(36.0 + sub, 36.0 + sub + 0.7, roomX + 500, roomX, 'run', 'run'),
    ],
    facing: [[0, -1]],
    vis: [[0, runT0 + dist / runV + 0.25], [36.0 + sub, 60]],
    acts: [
      { t0: 0, t1: tUp + 0.01, noGesture: true, fade: 0.01, fn: (s, _u, x) => (id === 'goonA' && x.t > 9 && x.t < 10.4 ? { ...SITB, handF: hd(42, 0, 'head', 0), head: -0.14, lean: -0.1 } : id === 'goonB' && x.t > 11.3 && x.t < 12.9 ? { ...SITB, handF: hd(60, -110 + 10 * Math.sin(x.t * 14), 'sh', 1), handB: hd(50, -100 + 10 * Math.cos(x.t * 14), 'sh', 1), lean: -0.05 } : id === 'goonC' && x.t > 17.3 && x.t < 18.6 ? { ...SITB, handF: hd(38, 6, 'head', 0), head: 0.2 } : { ...SITB, lean: 0.06 + 0.02 * Math.sin(s * 3) }) },
      { t0: tUp - 0.5, t1: tUp + 0.6, noGesture: true, fade: 0.1, fn: kf([[0, { ...SITB }], [0.35, { hip: 0.8, lean: 0.4, footF: [40, 0, 0], footB: [-10, 0, 0] }], [1.1, {}]]) },
      { t0: 29.0, t1: 29.95, noGesture: true, fn: (s, _u, x) => ({ handF: hd(60, -2, 'sh', 1), handB: hd(46, 14 + 4 * Math.sin(x.t * 6), 'sh', 1), lean: 0.14, hip: 0.95, head: 0.05, footF: [30, 0, 0], footB: [-26, 0, 0] }) },
      { t0: 36.0 + sub + 0.75, t1: 43.1, noGesture: true, fn: (s, _u, x) => {
        if (id === 'goonA') return { lean: -0.12, hip: 0.97, handF: hd(40, -6, 'head', 0), handB: hd(26, 100, 'sh'), head: -0.12, rx: 3 * Math.sin(s * 8) };
        if (id === 'goonB') return { lean: 0.1 + 0.06 * Math.sin(s * 12), hip: 0.96, handF: hd(40, 28, 'head', 0), handB: hd(30, 90, 'sh'), head: -0.15 + 0.1 * Math.sin(s * 12), breath: Math.sin(x.t * 14) };
        return { lean: -0.1, hip: 0.98, handF: hd(20, -42, 'head', 0), handB: hd(24, 104, 'sh'), head: -0.1 };
      } },
      { t0: 43.2, t1: 57.6, noGesture: true, fade: 0.3, fn: (s, _u, x) => {
        if (id === 'goonA') return { lean: 0.02, handF: hd(60, 52, 'sh', 1), handB: hd(52, 60, 'sh', 1), head: 0.1 * Math.sin(s * 3) };
        if (id === 'goonB') return x.t > 55 ? { handF: hd(36, 4, 'head', 0), head: 0.2, lean: 0.14 } : { handF: hd(30, 104, 'sh'), lean: 0.05, head: 0.15 * Math.sin(s * 4) };
        return { handF: hd(30, 100, 'sh'), handB: hd(18, 104, 'sh'), lean: 0.02, head: -0.08 };
      } },
    ],
    face: F(id === 'goonA' ? [[0, 'smile', 0.5], [8.9, 'shock', 1, 0.12], [9.8, 'laugh', 0.6, 0.3], [12, 'happy', 0.8], [17.5, 'shock', 0.6], [22, 'smile', 0.5], [25.6, 'angry', 0.8, 0.5], [30, 'determined', 1], [33, 'panting:.6+angry:.6', 1], [36.4, 'shock', 1, 0.12], [37.2, 'embarrassed', 1, 0.4], [43.5, 'confused', 0.6], [49.3, 'shock', 0.7, 0.3], [53, 'confused', 0.8], [55.5, 'laugh', 0.8, 0.3]]
      : id === 'goonB' ? [[0, 'smile', 0.5], [8.9, 'shock', 1, 0.12], [10, 'laugh', 0.8, 0.3], [11.3, 'happy', 1, 0.2], [14, 'laugh', 0.6], [17.5, 'shock', 0.7], [22, 'bored', 0.6], [25.6, 'angry', 0.9, 0.5], [30, 'angry', 1], [33, 'panting:.7+rage:.5', 1], [36.6, 'shock', 1, 0.12], [37.4, 'laugh:.5+embarrassed:.8', 1, 0.5], [41, 'laugh', 0.8, 0.4], [43.5, 'confused', 0.5], [49.5, 'laugh', 0.6, 0.3], [55.3, 'laugh', 1, 0.3]]
      : [[0, 'smile', 0.4], [8.9, 'shock', 0.8, 0.12], [10.5, 'worry', 0.5], [12, 'happy', 0.5], [17.3, 'disgust', 0.6, 0.3], [18, 'worry', 0.5], [25.6, 'angry', 0.8, 0.5], [30, 'rage', 0.8], [33, 'panting:.7+angry:.6', 1], [36.8, 'shock', 1, 0.12], [37.6, 'embarrassed', 0.9, 0.4], [40, 'smirk', 0.9, 0.5], [43.5, 'smirk', 0.6], [49.3, 'shock', 0.8, 0.3], [52.5, 'laugh', 0.5], [55.3, 'smirk', 1, 0.3]]),
    gaze: G([[0, 'shop'], [8.9, 'shop'], [25, 'shop'], [30, [-2500, 900]], [36.2, [250, 1100]], [43, 'shop'], [50.3, 'cust'], [55.2, 'cust']]),
    lines: [], blinks: [8.95, 36.5],
    seed: fseed,
  };
};
const goonA = mkGoon('goonA', GOON_A, 2800, 2170, 25.7, 1010, 850, 0, 3, 0.25);
const goonB = mkGoon('goonB', GOON_B, 2860, 2240, 25.9, 940, 990, 0, 5, 0.6);
const goonC = mkGoon('goonC', GOON_C, 2920, 2100, 25.6, 975, 920, 0, 7, 0.4);

const mkExtra = (id: string, seed: number, x0: number, lane: number, segs: Seg[], faceRows: Row[], facing: [number, number][], gaze: [number, GazeKey['to'], number?][], acts: Act[] = []): ActorDef => ({
  id, d: makeExtra(seed), x0, lane, segs, acts, face: F(faceRows), gaze: G(gaze), facing, lines: [], seed,
});
const extras: ActorDef[] = [
  mkExtra('p1', 3, 40, -48, [seg(0, 8.6, 40, 1330, 'walk', 'walk'), seg(19.5, 22.5, 1330, 880, 'walk', 'walk'), seg(22.5, 29.5, 880, -90, 'walk', 'walk')], [[0, 'smile', 0.4], [8.9, 'shock', 1, 0.15], [10, 'laugh', 0.6], [14, 'worry', 0.6], [18, 'shock', 0.5], [20, 'smile', 0.3], [30.9, 'fear', 0.9, 0.2]], [[0, 1], [22.4, -1]], [[0, 'fwd'], [8.9, 'shop'], [20, 'fwd'], [30.5, 'cust']],
    [{ t0: 30.7, t1: 32.4, noGesture: true, fn: kf([[0, {}], [0.25, { lean: -0.2, handF: hd(70, -40, 'sh'), handB: hd(60, -30, 'sh'), head: -0.15 }], [1.2, { lean: -0.2, handF: hd(70, -40, 'sh'), handB: hd(60, -30, 'sh') }]]) }]),
  mkExtra('p2', 9, 1500, -34, [seg(0, 6.5, 1500, 620, 'walk', 'walk'), seg(6.5, 9.2, 620, 620, 'stand'), seg(9.2, 18, 620, -300, 'walk', 'walk')], [[0, 'neutral', 1], [2, 'smile', 0.3], [8.9, 'shock', 0.9, 0.15], [12, 'worry', 0.5], [15, 'smile', 0.4]], [[0, -1]], [[0, 'fwd'], [8.8, [1700, 900]], [12, 'fwd']]),
  mkExtra('p3', 14, 1010, -52, [seg(0, 40, 1010, 1010, 'stand')], [[0, 'smile', 0.5], [3, 'happy', 0.7], [8.9, 'shock', 1, 0.15], [11, 'laugh', 0.7, 0.3], [18, 'worry', 0.7]], [[0, 1]], [[0, 'cust'], [8.8, [1700, 900]]]),
  mkExtra('p4', 21, -600, -40, [seg(0, 9.0, -600, 1330, 'walk', 'walk'), seg(9.0, 22, 1330, 1330, 'stand'), seg(22, 30, 1330, 800, 'walk', 'walk')], [[0, 'neutral'], [9.2, 'shock', 1, 0.2], [10.5, 'worry', 0.8], [15, 'fear', 0.7], [18, 'shock', 0.6], [22, 'sad', 0.3]], [[0, 1]], [[0, 'fwd'], [9.4, 'shop']],
    [{ t0: 9.3, t1: 10.5, noGesture: true, fn: kf([[0, {}], [0.2, { handF: hd(40, 6, 'head', 0), lean: -0.1 }], [1.2, { handF: hd(40, 6, 'head', 0), lean: -0.1 }]]) }]),
  mkExtra('p6', 5, 200, -44, [seg(0, 60, 200, 200, 'stand')], [[0, 'bored', 0.8], [8.9, 'shock', 0.6], [31.0, 'shock', 1, 0.15], [32.5, 'laugh', 0.5]], [[0, 1], [29.9, -1]], [[0, 'fwd'], [30.7, 'cust']],
    [{ t0: 31.0, t1: 32.8, noGesture: true, fn: kf([[0, {}], [0.2, { lean: -0.25, handF: hd(60, -60, 'sh'), handB: hd(50, -50, 'sh') }], [1.5, { lean: -0.25, handF: hd(60, -60, 'sh'), handB: hd(50, -50, 'sh') }]]) }]),
  mkExtra('p7', 12, -800, -40, [seg(0, 60, -800, -800, 'stand')], [[0, 'smile', 0.3], [31.6, 'shock', 1, 0.15], [33.0, 'confused', 0.7]], [[0, -1], [29, 1]], [[0, 'fwd'], [31.5, 'cust'], [33.4, [-1900, 1100]]],
    [{ t0: 32.0, t1: 33.8, noGesture: true, fn: kf([[0, {}], [0.2, { lean: -0.2, handF: hd(70, -30, 'sh'), handB: hd(60, -20, 'sh') }], [1.5, { lean: -0.2, handF: hd(70, -30, 'sh') }]]) }]),
];

export const ACTORS: ActorDef[] = [customer, shop, goonA, goonB, goonC, ...extras];
export const ACTOR_MAP: Record<string, ActorDef> = Object.fromEntries(ACTORS.map((a) => [a.id, a]));
// the cust id used in gaze lookups
ACTOR_MAP.cust = customer;

// ------------------------------------------------------------ subtitles + voice
export interface Sub { t0: number; t1: number; text: string; who: 'narr' | 'cust' | 'shop'; speak?: boolean }
export const SUBS: Sub[] = [
  { t0: 0.35, t1: 4.9, text: 'একবার এক লোক *মোমো* খেতে গেল।', who: 'narr' },
  { t0: 5.2, t1: 11.9, text: 'তার মোমোতে একটা *চুল* বের হলো, সে মোমোওয়ালাকে মারতে লাগল, *প্রচণ্ড* মারল।', who: 'narr' },
  { t0: 12.2, t1: 15.95, text: '“*বাইনচোদ*, আমার মোমোতে চুল এলো কীভাবে?', who: 'cust' },
  { t0: 16.1, t1: 17.9, text: 'মোমো বানাতে জানিস না?”', who: 'cust' },
  { t0: 18.2, t1: 22.9, text: 'এত মারল যে তাকে একদম *কুত্তা* বানিয়ে দিল।', who: 'narr' },
  { t0: 23.95, t1: 28.15, text: 'দোকানদার বলল, “ঠিক আছে *বাইনচোদ*, একটা চুল বের হইছে বলে আমার *গাঁড়* মেরে দিল।', who: 'shop' },
  { t0: 28.35, t1: 29.95, text: 'এবার আমি ওর *গাঁড়* মারব।”', who: 'shop' },
  { t0: 30.05, t1: 33.0, text: 'সে *৩-৪ জন* লোক নিয়ে ধাওয়া করল।', who: 'narr' },
  { t0: 33.0, t1: 35.95, text: 'লোকটা পালিয়ে একটা *পতিতালয়ে* ঢুকে গেল, এরাও ঢুকে গেল।', who: 'narr' },
  { t0: 36.2, t1: 42.9, text: 'সেখানে দেখে, একটা ঘরে লোকটা আর একটা মেয়ে, লোকটা তার ওপর *ঝুঁকে চাটতেছে*।', who: 'narr' },
  { t0: 43.4, t1: 48.3, text: 'দোকানদার বলল, “*বাইনচোদ*, আমার মোমোতে একটা চুল বের হইছে বলে তুই আমার এত *গাঁড়* মারলি,', who: 'shop' },
  { t0: 48.5, t1: 50.1, text: 'ওখানে দেখ *কত চুল*!”', who: 'shop' },
  { t0: 50.45, t1: 52.9, text: 'লোকটা বলল, “দেখ ভাই, আমি *নীতির পাকা* মানুষ।', who: 'cust' },
  { t0: 53.2, t1: 55.7, text: 'এর ভেতর থেকে যদি *মোমো* বের হয়, তাহলে এর মা *চুদে* দেব।”', who: 'cust' },
];
const BLEEP: [RegExp, string][] = [[/বাইনচোদ/g, 'বা****'], [/গাঁড়/g, 'গা**'], [/চুদে/g, 'চু**'], [/চাটতেছে/g, 'চা****']];
export const censor = (s: string) => BLEEP.reduce((a, [r, to]) => a.replace(r, to), s);
export const censorSpeech = (s: string) => BLEEP.reduce((a, [r]) => a.replace(r, ' বিপ '), s);

/** voice script: who speaks what and when (TTS / babble scheduler) */
export interface VoiceLine { t0: number; t1: number; text: string; who: 'narr' | 'cust' | 'shop'; style: 'warm' | 'shout' | 'sob' | 'calm' | 'fast' }
export const VOICE: VoiceLine[] = [
  { t0: 0.35, t1: 4.6, text: 'একবার এক লোক মোমো খেতে গেল।', who: 'narr', style: 'warm' },
  { t0: 5.2, t1: 11.9, text: 'তার মোমোতে একটা চুল বের হলো, সে মোমোওয়ালাকে মারতে লাগল, প্রচণ্ড মারল।', who: 'narr', style: 'fast' },
  { t0: 12.25, t1: 13.4, text: 'বাইনচোদ,', who: 'cust', style: 'shout' },
  { t0: 13.8, t1: 15.9, text: 'আমার মোমোতে চুল এলো কীভাবে?', who: 'cust', style: 'shout' },
  { t0: 16.2, t1: 17.8, text: 'মোমো বানাতে জানিস না?', who: 'cust', style: 'shout' },
  { t0: 18.3, t1: 22.6, text: 'এত মারল যে তাকে একদম কুত্তা বানিয়ে দিল।', who: 'narr', style: 'warm' },
  { t0: 23.95, t1: 25.5, text: 'ঠিক আছে বাইনচোদ,', who: 'shop', style: 'sob' },
  { t0: 25.85, t1: 28.1, text: 'একটা চুল বের হইছে বলে আমার গাঁড় মেরে দিল।', who: 'shop', style: 'sob' },
  { t0: 28.4, t1: 29.85, text: 'এবার আমি ওর গাঁড় মারব।', who: 'shop', style: 'shout' },
  { t0: 30.1, t1: 35.8, text: 'সে ৩-৪ জন লোক নিয়ে ধাওয়া করল। লোকটা পালিয়ে একটা পতিতালয়ে ঢুকে গেল, এরাও ঢুকে গেল।', who: 'narr', style: 'fast' },
  { t0: 36.3, t1: 42.8, text: 'সেখানে দেখে, একটা ঘরে লোকটা আর একটা মেয়ে, লোকটা তার ওপর ঝুঁকে চাটতেছে।', who: 'narr', style: 'warm' },
  { t0: 43.45, t1: 44.5, text: 'বাইনচোদ,', who: 'shop', style: 'shout' },
  { t0: 44.85, t1: 48.2, text: 'আমার মোমোতে একটা চুল বের হইছে বলে তুই আমার এত গাঁড় মারলি,', who: 'shop', style: 'shout' },
  { t0: 48.5, t1: 49.9, text: 'ওখানে দেখ কত চুল!', who: 'shop', style: 'shout' },
  { t0: 50.45, t1: 52.6, text: 'দেখ ভাই, আমি নীতির পাকা মানুষ।', who: 'cust', style: 'calm' },
  { t0: 53.25, t1: 55.5, text: 'এর ভেতর থেকে যদি মোমো বের হয়, তাহলে এর মা চুদে দেব।', who: 'cust', style: 'calm' },
];

// ------------------------------------------------------------ props state helpers
export interface Events { cartHits: number[]; plateT: number; birdsT: number }
export const EVENTS: Events = { cartHits: [...HEAVY, 11.0, 13.3], plateT: 12.0, birdsT: 9.32 };

// ------------------------------------------------------------ camera
const keyCam = (t: number, keys: [number, number, number, number][]): Cam => {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = a === b ? 0 : easeInOut((t - a[0]) / (b[0] - a[0]));
  return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k), z: lerp(a[3], b[3], k) };
};
export function camAt(t: number): Cam {
  if (t < 4.6) { const cx = Math.min(1650, 300 + 295 * Math.min(t, 4) + 240); return { x: lerp(cx, 1640, sstep(2.8, 4.6, t)), y: 960 + 40 * sstep(2.8, 4.6, t), z: 1.0 + 0.18 * sstep(2.8, 4.6, t) }; }
  if (t < 36.0) {
    if (t < 8.5) return keyCam(t, [[4.6, 1640, 1000, 1.18], [5.6, 1580, 1040, 1.5], [6.6, 1560, 1060, 1.62], [7.1, 1556, 1050, 1.7], [7.5, 1556, 1040, 2.05], [8.1, 1560, 1040, 2.05], [8.5, 1650, 1020, 1.2]]);
    if (t < 12.2) return keyCam(t, [[8.5, 1650, 1020, 1.2], [9.4, 1700, 1010, 1.22], [12.2, 1720, 1010, 1.2]]);
    if (t < 18.0) return keyCam(t, [[12.2, 1720, 1010, 1.2], [14.0, 1700, 990, 1.55], [16.0, 1700, 990, 1.72], [17.3, 1740, 1010, 1.3], [18.0, 1790, 1060, 1.15]]);
    if (t < 23.0) return keyCam(t, [[18.0, 1790, 1060, 1.15], [20.0, 1790, 1080, 1.12], [22.6, 1800, 1060, 1.2]]);
    if (t < 30.0) return keyCam(t, [[22.6, 1800, 1060, 1.2], [24.2, 1840, 990, 1.45], [28.0, 1890, 975, 1.62], [29.4, 1850, 1000, 1.25], [30.0, 1760, 1000, 1.0]]);
    if (t < 33.4) {
      const c = ACTOR_MAP.cust; const cx = 1150 + (-1900 - 1150) * clamp((t - 30.4) / 3.15, 0, 1);
      const lead = lerp(260, -40, sstep(30.0, 30.9, t));
      void c;
      return { x: lerp(1760, cx - lead, sstep(30.0, 30.7, t)), y: 980, z: 1.0 + 0.05 * sstep(32.4, 33.4, t) };
    }
    return keyCam(t, [[33.4, -1900 - 200, 980, 1.05], [34.2, -1960, 1000, 1.25], [36.0, -1960, 1010, 1.32]]);
  }
  if (t < 41.5) return keyCam(t, [[36.0, 540, 1010, 0.92], [37.0, 540, 1010, 0.95], [41.5, 480, 1000, 1.1]]);
  if (t < 43.3) return keyCam(t, [[41.5, 480, 1000, 1.1], [41.8, 350, 880, 1.7], [42.8, 350, 900, 1.6], [43.4, 520, 990, 1.2]]);
  if (t < 50.4) return keyCam(t, [[43.4, 560, 990, 1.2], [47.0, 700, 970, 1.35], [49.2, 790, 950, 1.55], [50.4, 520, 960, 1.35]]);
  return keyCam(t, [[50.4, 600, 960, 1.35], [53.0, 560, 930, 1.7], [55.3, 540, 900, 2.0], [57.6, 540, 920, 1.8]]);
}
export const SHAKES: [number, number][] = [...HITS.map(([t, k]) => [t, k === 'p' ? 6 : 16] as [number, number]), [CUT_ROOM, 22], [8.3, 8], [17.35, 22]];
export function shakeAt(t: number): V2 {
  let a = 0;
  for (const [st, amp] of SHAKES) { const dt = t - st; if (dt > 0 && dt < 0.5) a += amp * Math.exp(-dt * 9); }
  return [Math.sin(t * 91) * a, Math.cos(t * 77) * a];
}
export const doorOpenAt = (t: number) => {
  const dt = t - CUT_ROOM;
  if (dt < 0) return 0;
  const k = easeOut(dt / 0.22);
  return k * 1.05 - 0.1 * sstep(0.22, 0.5, dt) * 1;
};
export const roomHits = [CUT_ROOM];
export const bedDipAt = (t: number) => (t > 36 && t < 41.8 ? 0.7 + 0.2 * Math.sin(t * 3.4) : 0) * sstep(36, 36.3, t) * (1 - sstep(41.7, 42.2, t));
void TAU; void easeOut4; void stand;
