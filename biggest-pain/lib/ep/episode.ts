/* Episode: "দুনিয়ার সবচেয়ে বড় কষ্ট" — 30s, 9:16, 1080x1920. Keyframed full-body + face acting, lip sync, living room, camera. */
import { DEFAULT_POSE, POSE_KEYS, Rig, type Pose, type C } from './rig';
import { drawRoom, type RoomState } from './room';
import { buildVisemes, mouthAt, type Seg } from './lipsync';
import type { SfxEvent, MusicNote, Curve } from './audio';

export const LEN = 30;
export const SC = 1.25;
export const GROUND = 1500;

type Ease = 'lin' | 'snap' | 'step';
type KeyT = [number, Record<string, number>, Ease?];
type Track = { t: number[]; v: number[]; e: (Ease | undefined)[] };

const sstep = (u: number) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const fr = (x: number) => x - Math.floor(x);
const hash = (i: number) => fr(Math.sin(i * 127.1 + 311.7) * 43758.5453);

function build(keys: KeyT[], base: Record<string, number>): Record<string, Track> {
  const names = new Set<string>(Object.keys(base));
  keys.forEach(([, o]) => Object.keys(o).forEach((k) => names.add(k)));
  const out: Record<string, Track> = {};
  const t0 = keys[0][0];
  names.forEach((n) => {
    const tr: Track = { t: [], v: [], e: [] };
    if (keys[0][1][n] === undefined) { tr.t.push(t0); tr.v.push(base[n] ?? 0); tr.e.push(undefined); }
    keys.forEach(([t, o, e]) => { if (o[n] !== undefined) { tr.t.push(t); tr.v.push(o[n]); tr.e.push(e); } });
    out[n] = tr;
  });
  return out;
}

function ev(tr: Track | undefined, t: number, def = 0): number {
  if (!tr || !tr.t.length) return def;
  const n = tr.t.length;
  if (t <= tr.t[0]) return tr.v[0];
  if (t >= tr.t[n - 1]) return tr.v[n - 1];
  let i = 0;
  while (i < n - 1 && tr.t[i + 1] <= t) i++;
  const u = (t - tr.t[i]) / (tr.t[i + 1] - tr.t[i]);
  const e = tr.e[i + 1];
  const k = e === 'lin' ? u : e === 'snap' ? 1 - Math.pow(1 - u, 3) : e === 'step' ? (u >= 1 ? 1 : 0) : sstep(u);
  return tr.v[i] + (tr.v[i + 1] - tr.v[i]) * k;
}

// ===================================================================================
//  ACT 1 (0 – 10.95s): sad B&W monologue at the window grille — close-up, camera outside in the rain
// ===================================================================================
const A_KEYS: KeyT[] = [
  [0, { x: 540, crouch: 4, lean: 0.015, turn: 0.3, headTurn: -0.6, headNod: 6, headTilt: -0.04, hlx: -125, hly: -40, hrx: 125, hry: -40, fistL: 1, fistR: 1, flx: -40, frx: 40,
    browL: 0.25, browR: 0.1, browTilt: 0.85, eyeL: 0.72, eyeR: 0.68, pupX: -0.7, pupY: -0.55, shine: 0.9, wet: 0.55, mSmile: -0.65, mSkew: 0.3, pale: 0 }],
  [2.1, { eyeL: 0.72, eyeR: 0.68, pupX: -0.7, pupY: -0.55, browL: 0.25 }],
  [2.25, { eyeL: 0.95, eyeR: 0.92, browL: 0.5, browR: 0.4, pupX: -0.85, pupY: -0.5, headTurn: -0.62 }, 'snap'], // lightning flinch
  [2.9, { eyeL: 0.72, eyeR: 0.68, browL: 0.25, browR: 0.1, pupX: -0.65, pupY: -0.5, headTurn: -0.58 }],
  [3.3, { headTurn: -0.55, mSmile: -0.7, pupX: -0.2, pupY: 0.2, headNod: 8, eyeL: 0.6, eyeR: 0.58, wet: 0.65 }],
  [4.0, { headTurn: -0.5, headNod: 9, mSmile: -0.75, turn: 0.28, pupX: -0.1, pupY: 0.15 }],
  [4.6, { headTurn: -0.28, turn: 0.15, headNod: 12, crouch: 12, pupX: -0.15, pupY: 0.35, eyeL: 0.45, eyeR: 0.45, mSmile: -0.85, wet: 0.7, lean: 0.03 }], // heavy sigh slump
  [5.35, { headTurn: 0, turn: 0, headNod: 3, crouch: 3, pupX: 0, pupY: 0.02, eyeL: 0.8, eyeR: 0.76, browTilt: 0.95, browL: 0.3, browR: 0.22, mSmile: -0.6, wet: 0.8, tear: 0, lean: 0 }],
  [5.5, { hlx: -125, hly: -40, fistL: 1 }],
  [5.95, { hlx: -96, hly: -30, fistL: 0.3, hrx: 30, hry: -118, fistR: 0.35, spreadR: 0.4, headTilt: 0.05 }],   // hand on heart: "প্রিয় মানুষ"
  [6.9, { pupX: -0.5, pupY: 0.45, eyeL: 0.7, eyeR: 0.68, mSmile: -0.55, tremble: 0.2 }],
  [7.7, { hlx: -84, hly: -12, hrx: 84, hry: -12, spreadL: 1, spreadR: 1, fistL: 0, fistR: 0, browL: 0.55, browR: 0.65, browTilt: 0.7, pupX: 0, pupY: 0.05, headTilt: -0.07, mSmile: -0.3, mSkew: 0.6, eyeL: 0.85, eyeR: 0.85 }], // empty pockets
  [8.5, { hlx: -86, hly: -12, hrx: 86, hry: -12, mSkew: 0.5 }],
  [9.35, { hlx: -96, hly: 26, hrx: 46, hry: -318, fistR: 0.3, spreadR: 0.6, headNod: 14, headTilt: 0.1, eyeL: 0.4, eyeR: 0.38, squint: 0.6, browTilt: 1, browL: 0.1, browR: 0.1, wet: 0.95, tremble: 0.5, mSmile: -0.8, mSkew: 0, spreadL: 0.2, fistL: 0.2 }], // career ruined
  [10.0, { hrx: 46, hry: -318 }],
  [10.35, { hlx: -170, hly: -150, spreadL: 1, fistL: 0, hrx: 96, hry: 26, fistR: 0.2, headTilt: -0.08, headNod: 6, eyeL: 0.7, eyeR: 0.68, squint: 0, pupX: -0.55, pupY: 0.1, mSmile: -0.5, tear: 0.5, tremble: 0.3 }], // "একদিকে..."
  [10.85, { hlx: -96, hly: 26, headNod: 12, eyeL: 0.4, eyeR: 0.4, tear: 0.85, crouch: 7, mSmile: -0.85, tremble: 0.6, headTilt: 0 }],
];

// ===================================================================================
//  ACT 2 (10.95 – 30s): colour. Door bangs open -> hurried walk buckling belt -> zip -> frozen horror -> the plea
// ===================================================================================
const WALK_X0 = 880, WALK_X1 = 430, WA = 36, WD = 0.6;
const B_KEYS: KeyT[] = [
  [10.95, { x: WALK_X0, face: -1, crouch: 2, lean: 0, turn: 0.3, headTurn: -0.3, headNod: 16, hlx: -14, hly: -40, hrx: 14, hry: -40, fistL: 0.6, fistR: 0.6, flx: -40, frx: 40, wk: 1, armSw: 0,
    browL: -0.1, browR: 0, browTilt: -0.35, eyeL: 0.85, eyeR: 0.85, pupX: -0.3, pupY: 0.9, pupS: 1, shine: 1, wet: 0, tear: 0, squint: 0, mSmile: -0.2, mSkew: 0.3, mOpen: 0, beltLoose: 1, zip: 0, sweat: 0, pale: 0, shake: 0, tremble: 0, breath: 1, hop: 0, pinch: 0, blush: 0, spreadL: 0.2, spreadR: 0.2 }],
  [12.2, { headNod: 14, mSmile: -0.3, browTilt: -0.45, mOpen: 0.05 }],
  [13.55, { beltLoose: 1 }],
  [13.6, { beltLoose: 0 }, 'step'],
  [13.75, { hlx: -96, hly: 26, hrx: 96, hry: 26, fistL: 0.25, fistR: 0.25, armSw: 1, headNod: 6, pupY: 0.15, pupX: -0.2, browTilt: -0.1, mSmile: 0.25, eyeL: 0.95, eyeR: 0.95, headTurn: -0.15 }],
  [14.25, { x: WALK_X1, wk: 1, armSw: 1, flx: -36, frx: 24, face: -1 }],
  [14.5, { wk: 0, armSw: 0, hlx: -96, hly: 26, hrx: 96, hry: 26, headNod: -2, headTurn: 0, turn: 0, lean: 0, crouch: 0, mSmile: 0.6, mOpen: 0.14, mWide: 0.3, eyeL: 0.8, eyeR: 0.8, squint: 0.4, browL: 0.3, browR: 0.38, browTilt: 0.15, pupX: 0, pupY: 0, blush: 0.25, face: -1 }], // phew
  [14.95, { face: 0, mOpen: 0, mSmile: 0.55, crouch: 4, headNod: 4 }],
  [15.12, { hlx: -60, hly: -34, fistL: 1, hrx: 21, hry: 22, fistR: 1, crouch: 12, lean: 0.05, headNod: 16, pupY: 0.9, pupX: 0.15, browTilt: -0.2, browL: 0, browR: 0, mSmile: 0.3, eyeL: 0.85, eyeR: 0.85, squint: 0.2, blush: 0.15, zip: 0, flx: -36, frx: 24 }],
  [15.72, { hry: -44, zip: 0.94, crouch: 2, lean: -0.02, headNod: 6, pupY: 0.4, mSmile: 0.4, mTeeth: 0.6, mOpen: 0.1, eyeL: 0.6, eyeR: 0.6, squint: 0.6, browTilt: -0.4, blush: 0.2 }, 'lin'],
  [15.76, { pinch: 1, pale: 0.05 }, 'step'],
  [15.88, { eyeL: 0.62, eyeR: 0.6, mSmile: 0.35 }],           // freeze: world stops
  [15.97, { eyeL: 1.4, eyeR: 1.38, squint: 0, pupS: 0.4, pupY: 0.7, browL: 1, browR: 1, browTilt: 0.5, mTeeth: 0, mOpen: 0.7, mWide: -0.55, mSmile: 0, headNod: -9, breath: 0, crouch: 0, sweat: 0.25, pale: 0.2, mSkew: 0.2 }, 'snap'], // take
  [16.12, { hop: 12 }, 'snap'],
  [16.32, { hop: 0, crouch: 8 }],
  [16.55, { crouch: 0, hlx: -60, hly: -34 }],
  [16.9, { hlx: -80, hly: -50, spreadL: 1, fistL: 0, hrx: 80, hry: -54, spreadR: 1, fistR: 0, eyeL: 1.22, eyeR: 1.18, pupS: 0.45, browL: 0.8, browR: 0.9, browTilt: 0.6, mOpen: 0.22, mWide: -0.25, mSmile: -0.3, tremble: 0.6, sweat: 1, pale: 0.55, wet: 0.6, shake: 0.5, headNod: -6, pupY: 0.95, pupX: 0.1, breath: 0.25, mSkew: 0.3 }],
  [17.5, { pupX: 0, pupY: -0.1, shake: 0.7, breath: 0.4 }],
  [18.3, { mSmile: -0.55, eyeL: 1.05, eyeR: 1.0, browTilt: 0.9, browL: 0.6, browR: 0.7, tremble: 0.8, shake: 0.8, pale: 0.65, wet: 0.75, tear: 0.25, pupS: 0.6, pupY: 0.5, pupX: 0.5, mOpen: 0, mWide: 0, breath: 0.35 }],
  [19.5, { pupX: -0.6, pupY: 0.7, tear: 0.35, hlx: -84, hly: -52, hrx: 84, hry: -56 }],
  [20.7, { pupX: 0, pupY: 0.95, tear: 0.45, shake: 0.95 }],
  [21.9, { pupX: 0.5, pupY: -0.2, headTilt: 0.05, tear: 0.5, shake: 1 }],
  [23.1, { pupX: -0.3, pupY: 0.6, tear: 0.65, eyeL: 0.9, eyeR: 0.85, squint: 0.3 }],
  [24.6, { pupX: 0, pupY: 0.1, tear: 0.75, mSmile: -0.7, pale: 0.7, squint: 0.1, eyeL: 1.0, eyeR: 0.95 }],
  [25.3, { hrx: 40, hry: -38, spreadR: 1, fistR: 0.1, pupY: 0.8, pupX: 0.25 }],      // dares to reach for the zipper
  [26.15, { hrx: 28, hry: -46, shake: 1, pupY: 0.95, eyeL: 0.85, eyeR: 0.8, browTilt: 1 }],
  [26.5, { hrx: 72, hry: -66, headNod: -12, eyeL: 0.45, eyeR: 0.42, squint: 0.9, mTeeth: 1, mOpen: 0.08, mSmile: -0.7, browTilt: 0.95, pale: 0.78 }, 'snap'], // flinch back
  [26.9, { crouch: 5, mOpen: 0.38, mTeeth: 0.8, mSmile: -0.85, mWide: 0.3, headNod: -2, tear: 0.85 }],                // groan
  [27.7, { crouch: 0, hlx: -100, hly: -72, hrx: 100, hry: -72, spreadL: 1, spreadR: 1, headTilt: 0.1, mOpen: 0.1, mTeeth: 0, mSmile: -0.4, eyeL: 0.8, eyeR: 0.78, squint: 0.2, tear: 0.95, wet: 0.9, pupX: 0, pupY: -0.05, headNod: 0 }],
  [28.8, { tremble: 1, pupX: 0, pupY: -0.05, mSmile: -0.5, headTilt: 0.06, mOpen: 0.04 }],
  [30, { tear: 1, shake: 1 }],
];

const A_TR = build(A_KEYS, { ...DEFAULT_POSE });
const B_TR = build(B_KEYS, { ...DEFAULT_POSE, wk: 0, armSw: 0 });

// camera
const CAM_A: KeyT[] = [[0, { cx: 540, cy: 985, z: 2.0 }], [10.9, { cx: 540, cy: 985, z: 2.3 }, 'lin']];
const CAM_B: KeyT[] = [
  [10.95, { cx: 660, cy: 990, z: 1.1 }],
  [14.4, { cx: 470, cy: 1000, z: 1.15 }],
  [14.9, { cx: 450, cy: 1005, z: 1.3 }],
  [15.7, { cx: 445, cy: 1000, z: 1.42 }, 'lin'],
  [15.82, { cx: 442, cy: 1040, z: 1.95 }, 'snap'],  // punch-in on the CLACK
  [18.0, { cx: 442, cy: 1030, z: 2.0 }],
  [25.0, { cx: 440, cy: 940, z: 2.35 }, 'lin'],
  [28.8, { cx: 440, cy: 935, z: 2.5 }, 'lin'],
  [30, { cx: 440, cy: 935, z: 2.55 }],
];
const CA_TR = build(CAM_A, {});
const CB_TR = build(CAM_B, {});

// background-time speed (never zero) and colour grade
const SPEED: [number, number][] = [[0, 0.85], [10.9, 0.85], [11, 1], [15.7, 1], [15.8, 0.12], [18.4, 0.12], [19.8, 0.3], [25, 0.3], [29, 0.5], [30, 0.5]];
const speedAt = (t: number) => {
  for (let i = 0; i < SPEED.length - 1; i++) if (t <= SPEED[i + 1][0]) { const [a, va] = SPEED[i], [b, vb] = SPEED[i + 1]; return va + (vb - va) * clamp((t - a) / (b - a), 0, 1); }
  return SPEED[SPEED.length - 1][1];
};
const BT_STEP = 1 / 120;
const BT_TABLE = (() => { const n = Math.ceil(LEN / BT_STEP) + 2; const a = new Float64Array(n); for (let i = 1; i < n; i++) a[i] = a[i - 1] + speedAt(i * BT_STEP) * BT_STEP; return a; })();
const btAt = (t: number) => { const f = clamp(t, 0, LEN) / BT_STEP; const i = Math.floor(f); return BT_TABLE[i] + (BT_TABLE[Math.min(BT_TABLE.length - 1, i + 1)] - BT_TABLE[i]) * (f - i); };

// ---------------- dialogue + lip sync ----------------
export type Line = { t0: number; t1: number; text: string; sync: boolean; amp: number; whisper?: boolean; pitch: number; tts: { pitch: number; vol: number }; segs: Seg[] };
const mk = (t0: number, t1: number, text: string, sync: boolean, amp: number, pitch: number, tts: { pitch: number; vol: number }, whisper = false): Line =>
  ({ t0, t1, text, sync, amp, pitch, tts, whisper, segs: buildVisemes(text, t0, t1) });
export const LINES: Line[] = [
  mk(0.3, 3.95, 'তোমরা ভাবো প্রেমে ছ্যাঁকা খাওয়াটাই দুনিয়ার সবচেয়ে বড় কষ্ট? নাহ ভাই...', false, 0, 92, { pitch: 0.55, vol: 1 }),
  mk(5.5, 10.8, 'প্রিয় মানুষটার বিয়ে হয়ে যাওয়া, পকেট খালি থাকা, আর ক্যারিয়ার ধ্বংস হওয়া — এসব কষ্ট একদিকে...', true, 0.85, 100, { pitch: 0.6, vol: 1 }),
  mk(18.3, 24.9, '...আর তাড়াহুড়োয় চেইনের মাঝে জাস্ট এক মিলিমিটার চামড়া আটকে যাওয়া আরেকদিকে! ওই মুহূর্তে পুরো দুনিয়া স্তব্ধ হয়ে যায়!', true, 0.5, 120, { pitch: 0.8, vol: 0.45 }, true),
  mk(25.3, 28.8, 'টানলে জান যায়, নামালে চামড়া যায়! এই নীরব কান্না শুধু ছেলেরাই বুঝবে!', true, 0.75, 130, { pitch: 0.9, vol: 0.8 }),
];

// ---------------- subtitles: {braces} = key words in yellow ----------------
export const SUBS: { t0: number; t1: number; text: string }[] = [
  { t0: 0.3, t1: 2.95, text: 'তোমরা ভাবো {প্রেমে ছ্যাঁকা} খাওয়াটাই দুনিয়ার সবচেয়ে {বড় কষ্ট}?' },
  { t0: 3.0, t1: 4.0, text: '{নাহ} ভাই...' },
  { t0: 5.5, t1: 8.1, text: 'প্রিয় মানুষটার {বিয়ে} হয়ে যাওয়া, {পকেট খালি} থাকা,' },
  { t0: 8.1, t1: 10.8, text: 'আর {ক্যারিয়ার ধ্বংস} হওয়া — এসব কষ্ট একদিকে...' },
  { t0: 18.3, t1: 21.4, text: '...আর তাড়াহুড়োয় চেইনের মাঝে জাস্ট {এক মিলিমিটার চামড়া}' },
  { t0: 21.4, t1: 23.2, text: '{আটকে যাওয়া} আরেকদিকে!' },
  { t0: 23.2, t1: 24.9, text: 'ওই মুহূর্তে পুরো {দুনিয়া স্তব্ধ} হয়ে যায়!' },
  { t0: 25.3, t1: 27.0, text: 'টানলে {জান} যায়, নামালে {চামড়া} যায়!' },
  { t0: 27.0, t1: 28.9, text: 'এই {নীরব কান্না} শুধু {ছেলেরাই} বুঝবে!' },
];
const CAPTIONS = [
  { t0: 15.05, t1: 15.74, text: 'Zzzzzt—', y: 520, size: 120, col: '#ffe14a' },
  { t0: 15.76, t1: 16.9, text: 'CLACK!', y: 520, size: 170, col: '#ff4a4a' },
];

// ---------------- audio plan ----------------
export const SFX: SfxEvent[] = [
  { t: 2.75, name: 'thunder', vol: 0.9 }, { t: 4.55, name: 'sigh', vol: 0.7 }, { t: 10.85, name: 'sigh', vol: 0.6 },
  { t: 10.93, name: 'whoosh', vol: 0.9 }, { t: 11.07, name: 'doorBang', vol: 1 }, { t: 11.3, name: 'meow', vol: 0.7 },
  { t: 13.6, name: 'belt', vol: 0.8 }, { t: 14.4, name: 'sigh', vol: 0.6 },
  { t: 15.1, name: 'zip', vol: 1 }, { t: 15.76, name: 'clack', vol: 1 }, { t: 16.0, name: 'gasp', vol: 0.8 },
  { t: 16.6, name: 'lizard', vol: 0.9 }, { t: 17.05, name: 'gulp', vol: 0.9 },
  { t: 18.0, name: 'heart', vol: 0.9 }, { t: 18.35, name: 'wail', vol: 1 }, { t: 22.2, name: 'wail', vol: 0.8 },
  { t: 20.9, name: 'lizard', vol: 0.8 }, { t: 23.6, name: 'gulp', vol: 0.8 },
  { t: 26.45, name: 'groan', vol: 1 }, { t: 27.8, name: 'gulp', vol: 0.7 }, { t: 29.0, name: 'drip', vol: 0.8 },
];
for (let t = 19.2; t < 25; t += 1.15) SFX.push({ t, name: 'heart', vol: 0.7 });
for (const t of [17.3, 18.8, 20.3, 21.8, 23.3]) SFX.push({ t, name: 'tickSlow', vol: 0.7 });
for (let t = 0.6; t < 10.9; t += 1) SFX.push({ t, name: 'tick', vol: 0.18 });
for (let t = 11.6; t < 15.7; t += 1) SFX.push({ t, name: 'tick', vol: 0.16 });

export const NOTES: MusicNote[] = [
  { t: 0.2, dur: 3.0, midi: 69, kind: 'violin' }, { t: 3.3, dur: 2.0, midi: 67, kind: 'violin' }, { t: 5.4, dur: 2.0, midi: 65, kind: 'violin' },
  { t: 7.4, dur: 1.6, midi: 64, kind: 'violin' }, { t: 9.0, dur: 1.8, midi: 62, kind: 'violin' },
  { t: 0.2, dur: 5.1, midi: 45, kind: 'bass' }, { t: 5.4, dur: 5.4, midi: 41, kind: 'bass' },
  { t: 25.0, dur: 1.3, midi: 69, kind: 'flute' }, { t: 26.4, dur: 1.0, midi: 67, kind: 'flute' },
  { t: 27.5, dur: 1.2, midi: 64, kind: 'flute' }, { t: 28.8, dur: 1.4, midi: 69, kind: 'flute' },
];
export const MUSIC_CURVE: Curve = [[0, 0.0], [0.6, 0.9], [10.7, 0.9], [10.95, 0], [25.0, 0], [25.6, 0.7], [29, 0.7], [30, 0.2]];
export const RAIN_CURVE: Curve = [[0, 0.17], [10.9, 0.17], [11.0, 0.06], [15.72, 0.06], [15.78, 0], [18.5, 0.015], [25, 0.02], [30, 0.03]];
export const BG_VOICE_VOL = 1;

/** footstep events derived from the walk phase so every sound matches a foot plant */
export function footEvents(): SfxEvent[] {
  const ev2: SfxEvent[] = [];
  let last = 0;
  for (let t = 10.95; t < 14.6; t += 1 / 240) {
    const x = ev(B_TR.x, t, WALK_X0);
    const ph = ((WALK_X0 - x) / SC) * WD / (2 * WA);
    const n = Math.floor(2 * ph + 1e-6);
    if (n > last) { ev2.push({ t, name: 'foot', vol: 0.9 }); last = n; }
  }
  return ev2;
}

// ---------------- blink schedule (seeded, deterministic, every 2–4s, + emotional extra blinks) ----------------
const BLINKS: { t: number; d: number }[] = [];
{
  let t = 0.9, i = 0;
  while (t < LEN) {
    if (!(t > 15.7 && t < 17.1)) BLINKS.push({ t, d: 0.16 });
    t += 2 + hash(i++) * 2;
  }
  for (const [bt, d] of [[3.95, 0.18], [5.42, 0.2], [8.9, 0.18], [10.45, 0.4], [14.7, 0.16], [17.2, 0.55], [25.15, 0.2], [26.95, 0.2], [28.85, 0.5], [29.6, 0.3]] as const) BLINKS.push({ t: bt, d });
}
function blinkAmt(t: number) {
  let m = 0;
  for (const b of BLINKS) {
    const u = (t - b.t) / b.d;
    if (u > 0 && u < 1) { const v = u < 0.3 ? u / 0.3 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5; m = Math.max(m, sstep(v)); }
  }
  return m;
}

// ---------------- impulse helper ----------------
const imp = (t: number, t0: number, amp: number, k: number, w: number) => (t < t0 ? 0 : amp * Math.exp(-(t - t0) * k) * Math.sin(w * (t - t0)));
const doorAngle = (t: number) => {
  if (t < 10.95) return 0;
  const d = t - 10.95, w0 = 11, z = 0.32, wd = w0 * Math.sqrt(1 - z * z), A = 1.18;
  const v = A * (1 - Math.exp(-z * w0 * d) * (Math.cos(wd * d) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * d)));
  return Math.min(1.5, Math.max(0, v));
};

// ---------------- pose evaluation ----------------
export type Frame = { pose: Pose; cam: { cx: number; cy: number; z: number }; room: RoomState; act: 'A' | 'B'; bt: number };

export function evalFrame(t: number): Frame {
  const act: 'A' | 'B' = t < 10.95 ? 'A' : 'B';
  const TR = act === 'A' ? A_TR : B_TR;
  const p = { ...DEFAULT_POSE } as Pose;
  for (const k of POSE_KEYS) p[k] = ev(TR[k], t, DEFAULT_POSE[k]);
  let wk = 0, armSw = 0;
  if (act === 'B') { wk = ev(B_TR.wk, t); armSw = ev(B_TR.armSw, t); }

  // walk cycle layer — phase comes from travelled distance so planted feet never slide
  if (act === 'B' && wk > 0.001) {
    const trav = (WALK_X0 - p.x) / SC;
    const ph = (trav * WD) / (2 * WA);
    const face = -1;
    const foot = (off: number) => {
      const u = fr(ph + off);
      if (u < WD) return { fx: face * (WA - (2 * WA * u) / WD), lift: 0 };
      const s = (u - WD) / (1 - WD);
      return { fx: face * (-WA + 2 * WA * sstep(s)), lift: Math.sin(Math.PI * s) * 34 };
    };
    const L = foot(0), R = foot(0.5);
    p.flx += (L.fx - p.flx) * wk; p.frx += (R.fx - p.frx) * wk;
    p.fll += (L.lift - p.fll) * wk; p.frl += (R.lift - p.frl) * wk;
    p.crouch += wk * (7 + 5 * Math.cos(4 * Math.PI * ph));
    p.lean += wk * -0.09;
    p.hlx += -armSw * 0.8 * L.fx; p.hrx += -armSw * 0.8 * R.fx;
    p.hly += armSw * 6 * Math.abs(Math.sin(Math.PI * fr(ph))) * 0; // keep arm length locked
  }
  // idle: breathing (rig), weight shift while hips move over planted feet, micro head motion
  p.sway += (1 - wk) * (Math.sin(t * 0.7) * 3.5 + Math.sin(t * 1.9) * 1.2) * (1 - p.shake * 0.7);
  p.lean += Math.sin(t * 0.9) * 0.006;
  p.headTilt += Math.sin(t * 0.8 + 1) * 0.012;
  if (t > 3.3 && t < 4.1) p.headTurn += Math.sin((t - 3.3) * 15) * 0.2 * Math.sin(((t - 3.3) / 0.8) * Math.PI); // "নাহ" head shake

  // lip sync: viseme overrides mouth on every syllable; emotion keeps living in the smile/teeth/skew channels
  let speaking = false;
  for (const L of LINES) {
    if (!L.sync) continue;
    if (t >= L.t0 - 0.02 && t <= L.t1 + 0.1) {
      const m = mouthAt(L.segs, t);
      if (m) {
        speaking = true;
        p.mOpen = Math.max(0, p.mOpen * 0.3 + m.open * L.amp);
        p.mWide = p.mWide * 0.3 + m.wide * 0.8 * (L.whisper ? 0.7 : 1);
        p.headNod += m.open * 3.2;
        if (L.whisper) p.tremble = Math.max(p.tremble, 0.9);
        if (L === LINES[3] && t > 26) p.mTeeth = Math.max(p.mTeeth, 0.2);
      }
    }
  }
  // VO lines (no sync): lips stay pressed; a lip quiver on the held "ভাই..."
  void speaking;

  // blinks — continue while walking and acting (multiply eye openness)
  const b = blinkAmt(t);
  p.eyeL *= 1 - b; p.eyeR *= 1 - b;

  // camera
  const CT = act === 'A' ? CA_TR : CB_TR;
  let cx = ev(CT.cx, t, 540), cy = ev(CT.cy, t, 960), z = ev(CT.z, t, 1);
  if (act === 'B' && t < 14.4) cx = clamp(0.65 * p.x + 190, 440, 660);
  // camera shake on heavy impacts only
  const sh = (t0: number, a: number) => (t < t0 ? 0 : a * Math.exp(-(t - t0) * 7));
  const sa = sh(11.07, 16) + sh(15.76, 11) + sh(2.75, 3);
  cx += Math.sin(t * 61) * sa; cy += Math.cos(t * 53) * sa;

  const bt = btAt(t);
  const heroX = p.x;
  const room: RoomState = {
    t, bt,
    doorAng: doorAngle(t),
    flash: Math.max(0, 0.9 * Math.exp(-(t - 2.2) * 12) * (t >= 2.2 ? 1 : 0), t >= 2.34 ? 0.5 * Math.exp(-(t - 2.34) * 14) : 0),
    bulbAng: imp(t, 11.07, 0.16, 0.9, 3.4) + imp(t, 15.76, 0.05, 0.8, 3.4) + imp(t, 2.75, 0.03, 0.6, 3),
    picAng: imp(t, 11.07, 0.24, 0.7, 4.6) + imp(t, 15.76, 0.05, 1.2, 5) + (t > 11.1 ? 0.035 : 0),
    cupShake: (t > 11.07 ? Math.exp(-(t - 11.07) * 2.4) : 0) + (t > 15.76 ? 0.5 * Math.exp(-(t - 15.76) * 3) : 0) + (t > 2.75 ? 0.4 * Math.exp(-(t - 2.75) * 2.2) * (t < 5 ? 1 : 0) : 0),
    plantWob: imp(t, 11.07, 0.3, 1.5, 11) + imp(t, 15.76, 0.08, 2, 10),
    catStartle: t > 11.07 ? Math.exp(-(t - 11.07) * 1.8) : 0,
    catLook: act === 'A' ? -0.3 : clamp((heroX - 330) / 380, -1, 1),
    catStare: sstep((t - 15.9) / 0.6),
    lizAlert: sstep((t - 16.1) / 0.5),
    birdFly: t > 11.07 ? t - 11.07 : -1,
  };
  return { pose: p, cam: { cx, cy, z }, room, act, bt };
}

// ---------------- overlays: foreground, grade, subtitles ----------------
function drawBars(c: C, bt: number) {
  // foreground iron grille (closest layer) with wet drops sliding down the bars
  const bars = [120, 385, 695, 960];
  for (const x of bars) {
    c.fillStyle = '#23232f'; c.fillRect(x - 9, 380, 18, 1100);
    c.fillStyle = '#62627a'; c.fillRect(x - 9, 380, 5, 1100);
    c.strokeStyle = '#0e0b16'; c.lineWidth = 3; c.strokeRect(x - 9, 380, 18, 1100);
  }
  for (const y of [470, 1300]) { c.fillStyle = '#23232f'; c.fillRect(60, y - 9, 960, 18); c.fillStyle = '#62627a'; c.fillRect(60, y - 9, 960, 5); c.strokeStyle = '#0e0b16'; c.lineWidth = 3; c.strokeRect(60, y - 9, 960, 18); }
  for (let i = 0; i < 12; i++) {
    const x = bars[i % 4] + (hash(i) - 0.5) * 6;
    const y = 400 + fr(hash(i + 7) + bt * (0.04 + hash(i + 3) * 0.05)) * 1050;
    c.fillStyle = 'rgba(190,225,255,0.8)'; c.strokeStyle = 'rgba(20,20,40,0.6)'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(x, y, 5, 9 + hash(i) * 6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  }
}

function drawRainFG(c: C, W: number, H: number, t: number, alpha: number) {
  // fastest layer: rain streaks in front of the camera (slanted with the wind, falling down)
  c.save(); c.strokeStyle = `rgba(210,225,245,${0.5 * alpha})`; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const sp = 2300 + hash(i) * 900;
    const y = fr(hash(i + 5) + (t * sp) / (H + 200)) * (H + 200) - 100;
    const x = hash(i + 1) * (W + 300) - 150 + y * 0.26;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 24, y + 90); c.stroke();
  }
  c.restore();
}

function drawMotes(c: C, W: number, H: number, bt: number, camX: number) {
  c.fillStyle = 'rgba(255,248,214,0.55)';
  for (let i = 0; i < 26; i++) {
    const x = fr(hash(i) + bt * 0.01 * (0.5 + hash(i + 4)) - camX * 0.0009) * W;
    const y = fr(hash(i + 9) - bt * 0.012 * (0.5 + hash(i + 2))) * H;
    c.beginPath(); c.arc(x, y + Math.sin(bt * 0.8 + i) * 6, 2 + hash(i + 6) * 3, 0, Math.PI * 2); c.fill();
  }
}

function parseSub(text: string) {
  const out: { w: string; key: boolean; sp: boolean }[] = [];
  let key = false, cur = '', sp = false;
  const flush = () => { if (cur) { out.push({ w: cur, key, sp }); cur = ''; sp = false; } };
  for (const ch of Array.from(text)) {
    if (ch === '{') { flush(); key = true; }
    else if (ch === '}') { flush(); key = false; }
    else if (ch === ' ') { flush(); sp = true; }
    else cur += ch;
  }
  flush();
  return out;
}
export const FONT = '"NotoBn","Noto Sans Bengali","Nirmala UI","Kalpurush","Siyam Rupali","Vrinda",sans-serif';

function drawSubtitle(c: C, text: string, baseY: number) {
  c.save();
  c.font = `800 62px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  const words = parseSub(text);
  const space = c.measureText(' ').width;
  const maxW = 960;
  const lines: { w: string; key: boolean; sp: boolean; x: number }[][] = [[]];
  let x = 0;
  for (const wd of words) {
    const w = c.measureText(wd.w).width;
    if (lines[lines.length - 1].length === 0) x = 0; else if (wd.sp) x += space;
    if (x + w > maxW && lines[lines.length - 1].length) { lines.push([]); x = 0; }
    lines[lines.length - 1].push({ ...wd, x }); x += w;
  }
  const lh = 84;
  lines.forEach((ln, li) => {
    const last = ln[ln.length - 1];
    const total = last ? last.x + c.measureText(last.w).width : 0;
    const ox = (1080 - total) / 2;
    const y = baseY - (lines.length - 1 - li) * lh;
    for (const wd of ln) {
      c.strokeStyle = '#120a1e'; c.lineWidth = 16; c.strokeText(wd.w, ox + wd.x, y);
      c.fillStyle = wd.key ? '#ffd92e' : '#ffffff'; c.fillText(wd.w, ox + wd.x, y);
    }
  });
  c.restore();
}

export class EpisodeRenderer {
  rig = new Rig();
  last = -1;
  render(c: C, t: number, dt: number) {
    const W = 1080, H = 1920;
    const f = evalFrame(t);
    const { pose, cam, room, act } = f;
    if (t < this.last) this.rig = new Rig();
    this.last = t;

    c.save();
    c.fillStyle = '#111'; c.fillRect(0, 0, W, H);
    c.translate(W / 2, H / 2); c.scale(cam.z, cam.z); c.translate(-cam.cx, -cam.cy);
    drawRoom(c, room);
    this.rig.draw(c, pose, {
      sc: SC, ground: GROUND, t, dt,
      hook: act === 'A' ? () => {
        c.save(); c.scale(1 / SC, 1 / SC); c.translate(-pose.x, -GROUND); drawBars(c, f.bt); c.restore();
      } : undefined,
    });
    c.restore();

    // foreground layers in screen space
    if (act === 'A') drawRainFG(c, W, H, t, 1);
    else drawMotes(c, W, H, f.bt, cam.cx);

    // colour script: B&W/blue sad act -> full colour -> cold shock grade (hard cut flash between)
    let desat = act === 'A' ? 0.93 : 0;
    if (act === 'B') desat = 0.32 * sstep((t - 15.9) / 0.8) * (1 - 0.5 * sstep((t - 24.8) / 1.5));
    if (desat > 0.001) { c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = desat; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.restore(); }
    const tint = act === 'A' ? 0.2 : 0.14 * sstep((t - 15.9) / 0.8);
    if (tint > 0.001) { c.fillStyle = `rgba(40,70,130,${tint})`; c.fillRect(0, 0, W, H); }
    const vig = act === 'A' ? 0.55 : 0.12 + 0.3 * sstep((t - 15.9) / 1.0);
    const g = c.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1250);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(8,6,18,${vig})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // smash-cut flash
    if (t > 10.93 && t < 11.14) { c.fillStyle = `rgba(255,255,255,${1 - (t - 10.93) / 0.21})`; c.fillRect(0, 0, W, H); }
    // lightning flash on whole frame
    if (room.flash > 0.02) { c.fillStyle = `rgba(230,238,255,${room.flash * 0.45})`; c.fillRect(0, 0, W, H); }

    // title chip
    if (t < 3.2) {
      const a = Math.min(1, t / 0.4) * Math.min(1, (3.2 - t) / 0.4);
      c.save(); c.globalAlpha = a; c.font = `800 52px ${FONT}`; c.textAlign = 'center'; c.lineJoin = 'round';
      c.strokeStyle = '#120a1e'; c.lineWidth = 14; c.strokeText('দুনিয়ার সবচেয়ে বড় কষ্ট', W / 2, 190);
      c.fillStyle = '#fff'; c.fillText('দুনিয়ার সবচেয়ে বড় কষ্ট', W / 2, 190); c.restore();
    }
    // SFX captions
    for (const cap of CAPTIONS) {
      if (t >= cap.t0 && t <= cap.t1) {
        const u = (t - cap.t0) / (cap.t1 - cap.t0);
        const pop = 1 + 0.25 * Math.exp(-u * 18);
        c.save(); c.translate(W / 2 + Math.sin(t * 70) * (cap.text === 'CLACK!' ? 6 * (1 - u) : 0), cap.y); c.rotate(-0.08); c.scale(pop, pop);
        c.font = `900 ${cap.size}px Impact, "Arial Black", sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round';
        c.strokeStyle = '#120a1e'; c.lineWidth = 22; c.strokeText(cap.text, 0, 0); c.fillStyle = cap.col; c.fillText(cap.text, 0, 0);
        c.restore();
      }
    }
    // subtitles (bottom, never over the face)
    for (const s of SUBS) if (t >= s.t0 && t <= s.t1) drawSubtitle(c, s.text, 1740);
    // CTA
    if (t > 28.3) {
      const u = Math.min(1, (t - 28.3) / 0.45);
      const sc = 1 + (1 - u) * -0.5 + Math.sin(u * Math.PI) * 0.12;
      c.save(); c.translate(W / 2, 330); c.scale(sc, sc); c.globalAlpha = Math.min(1, u * 2);
      c.fillStyle = 'rgba(15,8,30,0.88)'; c.strokeStyle = '#ffd92e'; c.lineWidth = 8;
      c.beginPath(); c.roundRect(-480, -130, 960, 260, 36); c.fill(); c.stroke();
      c.font = `800 52px ${FONT}`; c.textAlign = 'center'; c.fillStyle = '#fff';
      c.fillText('সত্যি করে বলো, কার কার সাথে', 0, -50);
      c.fillStyle = '#ffd92e'; c.fillText('এই দুর্ঘটনা ঘটছে?', 0, 18);
      c.fillStyle = '#fff'; c.fillText('কমেন্টে দেখা হোক ভুক্তভোগীদের!', 0, 86);
      c.font = `900 96px ${FONT}`; c.fillStyle = '#ffd92e';
      c.fillText('!', -420, 10 + Math.sin(t * 6) * 8); c.fillText('?', 420, 10 + Math.abs(Math.sin(t * 6)) * 14);
      c.restore();
    }
  }
}
