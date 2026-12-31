// EPISODE: "ডাক্তার ও ভুলোমনা রোগী" — every cue is a pure function of time.
// Script marking: every line here is CHARACTER DIALOGUE (full lip-sync, speaker only). The engine also supports
// narrator VO lines (kind: "vo") — those NEVER lip-sync (used in the movement test).
import { V, clamp, envelope, lerp, lerpV, sstep, vec, easeOut } from "./math";
import { CharId, Gait, Pose, gaitStride, locoPose, lerpPose, sitPose, sitTransition, standPose, SIT_X } from "./pose";
import { DESIGNS, ArmOv } from "./character";
import { FaceCue, LipTrack, buildLip } from "./face";
import { DESK, GROUND_Y, WorldState } from "./world";
import { VO_TIMING } from "./vo-timing";

export const OFF = 1.5; // 1.5 s pre-roll: establishing shot + patient enters (user timestamps are shifted by this)
export const U = (t: number) => t + OFF;

export interface Line {
  id: number; who: CharId | "narrator"; kind: "dialogue" | "vo"; text: string; t0: number; t1: number;
  energy: number; key: string[]; tts?: string;
}
const L = (id: number, who: CharId, a: number, b: number, text: string, energy = 1, key: string[] = []): Line => ({
  id, who, kind: "dialogue", text, t0: U(a), t1: U(b), energy, key,
});
export const LINES: Line[] = [
  L(1, "doctor", 0, 3, "জি, বলুন। কী সমস্যা আপনার?", 1, ["সমস্যা"]),
  L(2, "patient", 3, 5, "Doctor সাহেব, আমার ভুলে যাওয়ার রোগ আছে।", 1, ["ভুলে", "রোগ"]),
  L(3, "doctor", 5, 7, "কবে থেকে এই রোগ?", 1, ["কবে"]),
  L(4, "patient", 7, 8, "কোন রোগ?", 1, ["রোগ?"]),
  L(5, "doctor", 8, 10, "একদম বকবাস করবেন না!", 1.5, ["বকবাস"]),
  L(6, "patient", 10, 11, "কী হলো, ইমাম সাহেব?", 1, ["ইমাম"]),
  L(7, "doctor", 11, 13, "আরে, আমি ইমাম না! আমি doctor!", 1.4, ["ইমাম", "doctor!"]),
  L(8, "patient", 13, 14, "তাহলে ইমাম সাহেব কোথায়?", 1, ["কোথায়?"]),
  L(9, "doctor", 14, 15, "আরে তুমি কি একটু...", 1.1, []),
  L(10, "patient", 15, 16, "Doctor সাহেব, এর চিকিৎসা...", 0.9, ["চিকিৎসা..."]),
  L(11, "doctor", 16, 17, "কিসের চিকিৎসা?", 1.1, ["চিকিৎসা?"]),
  L(12, "patient", 17, 19, "আমার ভুলে যাওয়ার রোগের।", 1, ["রোগের।"]),
  L(13, "doctor", 19, 20, "আপনার তো মনে আছে!", 1.3, ["মনে"]),
  L(14, "patient", 20, 22, "কী মনে আছে, ইমাম সাহেব?", 1, ["মনে"]),
  L(15, "doctor", 22, 24, "আরে, এটাকে কে আমার ওপর ছেড়ে দিয়েছে?", 1.35, ["ছেড়ে"]),
  L(16, "patient", 24, 25, "কী ছেড়ে দিয়েছে, doctor সাহেব?", 1, ["ছেড়ে"]),
  L(17, "doctor", 25, 27, "আচ্ছা, এটা বলুন — আপনার বিয়ে হয়েছে?", 1, ["বিয়ে"]),
  L(18, "patient", 27, 29, "জি, doctor সাহেব, হয়েছে।", 1.1, ["হয়েছে।"]),
  L(19, "doctor", 29, 32, "তাহলে নিজের বউয়ের সঙ্গে একটু সময় কাটান। ভালো লাগবে আপনার।", 0.9, ["বউয়ের", "সময়"]),
  L(20, "patient", 32, 34, "ঠিক আছে। কিন্তু আপনার বউ রাগ করবে না তো?", 1, ["আপনার", "বউ"]),
  L(21, "doctor", 34, 36, "আরে! নিজের বউয়ের সঙ্গে সময় কাটান!", 1.5, ["নিজের"]),
  L(22, "patient", 36, 38, "আমার বিয়ে কবে হলো, ইমাম সাহেব?", 1, ["বিয়ে"]),
  L(23, "doctor", 38, 40, "এখানেই আছড়ে পেটাব তোকে, সব পাগলামি নেমে যাবে!", 1.6, ["আছড়ে", "পেটাব", "পাগলামি"]),
  L(24, "patient", 40, 43, "রাগ করছেন কেন, ইমাম সাহেব? আপনি ওষুধ লিখে দিন, আমি চলে যাচ্ছি।", 0.9, ["রাগ", "ওষুধ"]),
  L(25, "doctor", 43, 45, "এই নিন। আবার এই নোংরা মুখ নিয়ে এখানে আসবেন না।", 1.1, ["এই", "নিন।", "নোংরা"]),
  L(26, "patient", 45, 46, "আপনার কত হলো, doctor সাহেব?", 1, ["কত"]),
  L(27, "doctor", 46, 47, "পাঁচশো টাকা।", 1, ["পাঁচশো", "টাকা।"]),
  L(28, "patient", 47, 49, "পাঁচশো বাচ্চা হয়ে গেছে আপনার? কোন মোটর লাগানো, doctor সাহেব?", 1.2, ["পাঁচশো", "বাচ্চা", "মোটর"]),
  L(29, "doctor", 49, 50, "আরে, আমার ফি পাঁচশো টাকা হয়েছে। ওটা দিন।", 1.4, ["ফি"]),
  L(30, "patient", 50, 52, "আমরা আপনার ফি কেন দেব? আপনি কি আমাদের হারিয়ে যাওয়া বাপ নাকি?", 1.2, ["ফি", "বাপ"]),
  L(31, "doctor", 52, 54, "যে ওষুধ লিখেছি, তার ফি।", 1, ["ওষুধ", "ফি।"]),
  L(32, "patient", 54, 55.6, "কিসের ওষুধ, ইমাম সাহেব?", 1, ["ওষুধ,"]),
  L(33, "doctor", 55.6, 57, "তোর পাইলসের।", 1.3, ["পাইলসের।"]),
  L(34, "patient", 57, 59, "কিন্তু আমার তো ভুলে যাওয়ার রোগ!", 1.1, ["ভুলে", "রোগ!"]),
  L(35, "doctor", 59, 61, "হ্যাঁ, তো ওষুধই তো দিচ্ছি।", 1, ["ওষুধই"]),
  L(36, "patient", 61, 62.5, "কিসের ওষুধ?", 1, ["ওষুধ?"]),
  L(37, "doctor", 62.5, 65, "ভাগ এখান থেকে! ভাগ!", 1.8, ["ভাগ", "ভাগ!"]),
];
LINES.forEach((l) => (l.tts = l.text.replace(/doctor/gi, "ডাক্তার").replace(/—/g, ","))); // TTS-friendly
export const DURATION = U(65) + 3.6;

export interface Episode {
  lines: Line[]; duration: number;
  moves: Record<CharId, Move[]>; gest: Record<CharId, Gest[]>; faces: Record<CharId, FaceCue[]>;
  shots: Shot[]; shakes: { t: number; amp: number; dur: number }[]; sfx: { t: number; name: string; v?: number }[];
  held: (id: CharId, t: number) => { N?: string; F?: string };
  world: (t: number) => WorldState; title: string; subtitle: string; endCard?: boolean; seeds: Record<CharId, number>;
  places: { doc: number; pat: number };
}

// ---------------------------------------------------------------- MOVES
export type Move =
  | { t0: number; t1: number; k: "stand"; x: number; face: 1 | -1 }
  | { t0: number; t1: number; k: "walk" | "run"; gait: Gait; x0: number; x1: number }
  | { t0: number; t1: number; k: "sit"; x: number; face: 1 | -1 }
  | { t0: number; t1: number; k: "sitDown" | "standUp"; x: number; face: 1 | -1 };

export const PAT_CHAIR = 300;
export const DOC_CHAIR = 620;
const PAT_ROOT = PAT_CHAIR + 38;
const DOC_ROOT = DOC_CHAIR - 38;

// clean trapezoid profile (distance fraction for normalised time)
export function trap(u: number, a = 0.2) {
  u = clamp(u, 0, 1);
  const peak = 1 / (1 - a); // peak speed so total distance = 1
  if (u < a) return (peak * u * u) / (2 * a);
  if (u > 1 - a) return 1 - (peak * (1 - u) * (1 - u)) / (2 * a);
  return (peak * a) / 2 + peak * (u - a);
}

export const MOVES: Record<CharId, Move[]> = {
  patient: [
    { t0: 0, t1: 0.7, k: "stand", x: 150, face: 1 },
    { t0: 0.7, t1: 2.95, k: "walk", gait: "walk", x0: 150, x1: PAT_ROOT },
    { t0: 2.95, t1: 3.85, k: "sitDown", x: PAT_ROOT, face: 1 },
    { t0: 3.85, t1: 64.35, k: "sit", x: PAT_ROOT, face: 1 },
    { t0: 64.35, t1: 64.95, k: "standUp", x: PAT_ROOT, face: 1 },
    { t0: 64.95, t1: 66.0, k: "run", gait: "run", x0: PAT_ROOT, x1: 40 },
    { t0: 66.0, t1: 80, k: "stand", x: 40, face: -1 },
  ],
  doctor: [
    { t0: 0, t1: 39.0, k: "sit", x: DOC_ROOT, face: -1 },
    { t0: 39.0, t1: 39.6, k: "standUp", x: DOC_ROOT, face: -1 },
    { t0: 39.6, t1: 41.9, k: "stand", x: DOC_ROOT, face: -1 },
    { t0: 41.9, t1: 42.6, k: "sitDown", x: DOC_ROOT, face: -1 },
    { t0: 42.6, t1: 63.6, k: "sit", x: DOC_ROOT, face: -1 },
    { t0: 63.6, t1: 64.15, k: "standUp", x: DOC_ROOT, face: -1 },
    { t0: 64.15, t1: 67.3, k: "stand", x: DOC_ROOT, face: -1 },
    { t0: 67.3, t1: 68.1, k: "sitDown", x: DOC_ROOT, face: -1 },
    { t0: 68.1, t1: 90, k: "sit", x: DOC_ROOT, face: -1 },
  ],
};

export interface MoveState {
  x: number; face: 1 | -1; pose: Pose; seated: boolean; phase: number; gait: Gait | null; moving: number; groundY: number;
}
export const SEEDS: Record<CharId, number> = { doctor: 1.7, patient: 4.2 };

export function moveAt(mv: Move[], id: CharId, t: number): MoveState {
  const d = DESIGNS[id];
  const seed = SEEDS[id];
  let i = 0;
  while (i + 1 < mv.length && mv[i + 1].t0 <= t) i++;
  const m = mv[i];
  const u = clamp((t - m.t0) / Math.max(0.001, m.t1 - m.t0), 0, 1);
  let x = 0;
  let face: 1 | -1 = 1;
  let pose: Pose;
  let seated = false;
  let phase = 0;
  let gait: Gait | null = null;
  let moving = 0;
  switch (m.k) {
    case "stand":
      x = m.x; face = m.face; pose = standPose(d, t, seed); break;
    case "sit":
      x = m.x; face = m.face; seated = true; pose = sitPose(d, t, seed); break;
    case "sitDown":
    case "standUp":
      x = m.x; face = m.face; seated = true; pose = sitTransition(d, t, seed, u, m.k === "sitDown"); break;
    default: {
      const dist = Math.abs(m.x1 - m.x0);
      const s = trap(u, m.k === "run" ? 0.28 : 0.16) * dist;
      face = m.x1 >= m.x0 ? 1 : -1;
      x = m.x0 + face * s;
      gait = m.gait;
      phase = s / gaitStride(m.gait);
      const base = standPose(d, t, seed);
      const lp = locoPose(d, m.gait, phase, t, seed);
      const inK = sstep((t - m.t0) / (m.k === "run" ? 0.3 : 0.32));
      const outK = 1 - sstep((t - (m.t1 - (m.k === "run" ? 0.1 : 0.34))) / (m.k === "run" ? 0.1 : 0.34));
      moving = Math.min(inK, outK);
      pose = lerpPose(base, lp, moving);
      if (m.k === "run") pose.curl += Math.sin(Math.PI * clamp((t - m.t0) / 0.3, 0, 1)) * 0.1;
    }
  }
  // turning: body passes through a front-facing beat when facing flips between moves
  let tb = -1;
  for (let j = 1; j < mv.length; j++) {
    const pf = faceOf(mv[j - 1]);
    const nf = faceOf(mv[j]);
    if (pf !== nf && Math.abs(t - mv[j].t0) < 0.14) tb = mv[j].t0;
  }
  if (tb >= 0) {
    const k = 1 - sstep(Math.abs(t - tb) / 0.14);
    pose = { ...pose, view: pose.view * (1 - k * 0.9), turn: pose.turn * (1 - k * 0.7) };
  }
  return { x, face, pose, seated, phase, gait, moving, groundY: GROUND_Y };
}
function faceOf(m: Move): number {
  if ("x1" in m) return m.x1 >= m.x0 ? 1 : -1;
  return m.face;
}

// ---------------------------------------------------------------- GESTURES
export interface PoseDelta { lean?: number; tilt?: number; turn?: number; shrug?: number; hx?: number; hy?: number; curl?: number; }
export interface Gest { t0: number; t1: number; name: string; arm: "N" | "F" | "both"; }
type GRes = (Omit<ArmOv, "w"> & { d?: PoseDelta }) | null;
const T = DESK.top;
const G: Record<string, (u: number, dur: number, side: "N" | "F") => GRes> = {
  write: (u, _d, s) =>
    s === "N"
      ? { world: vec(538 + Math.sin(u * 7.3) * 8 + Math.sin(u * 2.1) * 14, T - 6 + Math.sin(u * 19) * 1.3), open: 0.1, thumb: 0.2, ang: 0.35, d: { tilt: 0.2, lean: 0.07, hy: 3 } }
      : { world: vec(500, T - 7), open: 0.9 },
  slam: (u, _d, s) => {
    const ox = s === "N" ? 0 : 36;
    if (u < 0.3) return { world: vec(lerp(585, 598, sstep(u / 0.3)) + ox * 0.3, lerp(T - 70, T - 168, sstep(u / 0.3))), open: 0, d: { lean: -0.08, tilt: -0.1 } };
    const k = sstep((u - 0.3) / 0.075);
    return { world: vec(lerp(598, 548, k) + ox * 0.3, lerp(T - 168, T - 6, k)), open: 0, d: { lean: lerp(-0.08, 0.22, k), tilt: lerp(-0.1, 0.12, k), hy: k * 4 } };
  },
  handsOnDesk: (u, _d, s) => ({ world: vec(s === "N" ? 538 : 580, T - 6), open: 0, d: { lean: 0.3, tilt: 0.12, curl: 0.06 } }),
  tapChest: (u) => ({ rel: vec(14, 36 - Math.abs(Math.sin(u * 8.5)) * 8), open: 0.6, d: { lean: -0.04, tilt: -0.06 } }),
  facepalm: () => ({ rel: vec(24, -84), open: 1, ang: -0.5, elbow: -0.5, d: { tilt: 0.22, lean: 0.1, hy: 4 } }),
  handsUp: (u) => ({ rel: vec(52, -104 + Math.sin(u * 6) * 3), open: 1, elbow: -1, d: { lean: -0.12, tilt: -0.16 } }),
  explain: (u, _d, s) => (s === "N" ? { rel: vec(66, 14 + Math.sin(u * 5) * 6), open: 1, thumb: 0.8, d: { tilt: -0.04 } } : { rel: vec(54, 28 + Math.sin(u * 5 + 1.5) * 6), open: 1, thumb: 0.8 }),
  point: (u) => ({ rel: vec(96 + Math.max(0, Math.sin(u * 6.4)) * 11, -14), point: 1, open: 0.15, thumb: 0.4, d: { lean: 0.08 } }),
  pointDoor: (u) => ({ rel: vec(102 + Math.max(0, Math.sin(u * 5)) * 6, -24), point: 1, open: 0.1, d: { lean: 0.12 } }),
  shrug: (u, _d, s) => ({ rel: vec(s === "N" ? 48 : 42, 26 + Math.sin(u * 4) * 3), open: 1, ang: 0.35, thumb: 0.9, d: { shrug: 1, tilt: 0.07 } }),
  scratch: (u) => ({ rel: vec(8 + Math.sin(u * 15) * 5, -100 + Math.sin(u * 13) * 2), open: 0.8, elbow: -0.6, ang: -0.2, d: { tilt: 0.12 } }),
  chin: () => ({ rel: vec(30, -46), open: 0.3, point: 0.5, elbow: 0.2, d: { tilt: -0.1 } }),
  protect: (u) => ({ rel: vec(64, -40 + Math.sin(u * 20) * 1.5), open: 1, thumb: 0.8, d: { lean: -0.14, hx: -5 } }),
  hip: () => ({ rel: vec(2, 58), open: 0.3, d: { tilt: -0.07, lean: -0.03 } }),
  holdOut: () => ({ world: vec(472, 626), open: 0.35, d: { lean: 0.12, tilt: 0.05 } }),
  take: () => ({ world: vec(470, 628), open: 0.9, thumb: 0.8, d: { lean: 0.12 } }),
  read: (u) => ({ rel: vec(52, -26 + Math.sin(u * 2) * 1.5), open: 0.3, ang: 0.2, elbow: 0.3, d: { tilt: 0.06 } }),
  count: (u) => ({ rel: vec(60, -26), open: 0.5 + 0.5 * Math.sin(u * 8), point: Math.max(0, Math.sin(u * 8)) * 0.6, d: { tilt: -0.05 } }),
  plead: (u, _d, s) => ({ rel: vec(s === "N" ? 52 : 46, 8 + Math.sin(u * 3) * 3), open: 1, thumb: 0.5, d: { lean: 0.08, tilt: -0.1 } }),
  fistShake: (u) => ({ rel: vec(74, -58 + Math.sin(u * 17) * 9), open: 0, d: { lean: 0.1 } }),
};
export const gs = (t0: number, t1: number, name: string, arm: "N" | "F" | "both" = "N"): Gest => ({ t0, t1, name, arm });
const GEST: Record<CharId, Gest[]> = {
  doctor: [
    gs(0, 2.5, "write", "both"),
    gs(1.9, 3.4, "explain", "N"),
    gs(6.9, 7.9, "explain", "N"),
    gs(9.75, 10.9, "slam", "N"),
    gs(12.8, 14.1, "tapChest"),
    gs(15.7, 17.2, "facepalm"),
    gs(17.7, 18.5, "shrug", "both"),
    gs(20.6, 21.5, "point"),
    gs(23.7, 25.2, "handsUp", "both"),
    gs(26.7, 28.1, "explain", "N"),
    gs(30.7, 33.2, "explain", "both"),
    gs(35.8, 37.3, "fistShake"),
    gs(39.9, 41.5, "slam", "both"),
    gs(42.8, 44.7, "write", "both"),
    gs(44.8, 45.75, "holdOut", "N"),
    gs(47.6, 48.4, "explain", "N"),
    gs(49.0, 49.9, "facepalm"),
    gs(50.6, 51.5, "point"),
    gs(53.8, 55.3, "shrug", "both"),
    gs(57.2, 58.4, "point"),
    gs(60.7, 62.1, "shrug", "both"),
    gs(64.3, 66.6, "pointDoor"),
    gs(68.2, 70.0, "facepalm"),
  ],
  patient: [
    gs(4.8, 6.0, "scratch", "F"),
    gs(8.6, 9.4, "shrug", "both"),
    gs(10.2, 11.3, "protect", "both"),
    gs(11.7, 12.4, "shrug", "both"),
    gs(14.6, 15.5, "shrug", "both"),
    gs(16.6, 17.5, "plead", "both"),
    gs(18.8, 20.1, "shrug", "both"),
    gs(21.7, 23.3, "scratch", "F"),
    gs(25.6, 26.4, "shrug", "both"),
    gs(28.7, 30.0, "tapChest"),
    gs(33.7, 35.3, "plead", "both"),
    gs(37.7, 39.3, "scratch", "F"),
    gs(41.7, 43.3, "plead", "both"),
    gs(44.95, 45.8, "take", "N"),
    gs(45.9, 48.4, "read", "N"),
    gs(48.7, 50.4, "count", "F"),
    gs(51.7, 53.4, "hip", "F"),
    gs(55.7, 56.9, "shrug", "F"),
    gs(58.7, 60.3, "fistShake", "F"),
    gs(62.7, 64.0, "scratch", "F"),
  ],
};

export interface GestOut { N?: ArmOv; F?: ArmOv; d: Required<PoseDelta>; }
export function gestureAt(list: Gest[], t: number): GestOut {
  const out: GestOut = { d: { lean: 0, tilt: 0, turn: 0, shrug: 0, hx: 0, hy: 0, curl: 0 } };
  for (const g of list) {
    if (t < g.t0 || t > g.t1) continue;
    const w = envelope(t, g.t0, g.t1, 0.2, 0.26);
    const u = t - g.t0;
    const fn = G[g.name];
    const sides: ("N" | "F")[] = g.arm === "both" ? ["N", "F"] : [g.arm];
    for (const s of sides) {
      const r = fn(u, g.t1 - g.t0, s);
      if (!r) continue;
      const { d: dd, ...rest } = r;
      out[s] = { ...rest, w };
      if (dd) {
        out.d.lean += (dd.lean ?? 0) * w; out.d.tilt += (dd.tilt ?? 0) * w; out.d.turn += (dd.turn ?? 0) * w;
        out.d.shrug += (dd.shrug ?? 0) * w; out.d.hx += (dd.hx ?? 0) * w; out.d.hy += (dd.hy ?? 0) * w; out.d.curl += (dd.curl ?? 0) * w;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- HELD PROPS
export const held = (id: CharId, t: number): { N?: string; F?: string } => {
  if (id === "doctor") {
    if ((t >= 0 && t < 2.7) || (t >= 42.7 && t < 44.9)) return { N: "pen" };
    if (t >= 44.9 && t < 45.3) return { N: "paper" };
    return {};
  }
  if (t >= 45.3 && t < 66.2) return { N: "paper" };
  return {};
};

// ---------------------------------------------------------------- FACE CUES (expression acting)
export const fc = (t: number, emo: string, k = 1, look?: [number, number], trans = 0.3): FaceCue => ({ t, emo, k, look, trans });
export const LD: [number, number] = [-0.85, 0.05]; // doctor looks at patient
export const LP: [number, number] = [0.85, -0.02]; // patient looks at doctor
const FACES: Record<CharId, FaceCue[]> = {
  doctor: [
    fc(0, "bored", 0.4, [-0.35, 0.9]), fc(U(0), "happy", 0.35, LD, 0.35), fc(U(3), "confused", 0.5, LD),
    fc(U(5), "suspicious", 0.35, LD), fc(U(7), "shocked", 0.5, LD, 0.12), fc(U(7.6), "angry", 0.5, LD, 0.2),
    fc(U(8), "angry", 0.85, LD, 0.2), fc(U(9.2), "furious", 0.65, LD, 0.25), fc(U(10), "confused", 0.8, LD, 0.18),
    fc(U(11), "angry", 0.6, LD, 0.2), fc(U(12.2), "determined", 0.7, LD), fc(U(13), "shocked", 0.7, LD, 0.14),
    fc(U(13.7), "pain", 0.45, [-0.2, 0.5]), fc(U(14), "furious", 0.45, LD, 0.2), fc(U(14.5), "pain", 0.8, [-0.1, 0.8], 0.3),
    fc(U(15), "pain", 0.5, [-0.3, 0.8]), fc(U(16), "confused", 0.6, LD), fc(U(17), "contempt", 0.6, LD),
    fc(U(19), "happy", 0.45, LD, 0.18), fc(U(19.5), "greedy", 0.45, LD), fc(U(20), "shocked", 0.5, LD, 0.14),
    fc(U(20.7), "disgusted", 0.5, LD), fc(U(22), "sad", 0.6, [0, -0.9]), fc(U(23), "angry", 0.5, [0, -0.5]),
    fc(U(24), "bored", 0.85, LD, 0.4), fc(U(25), "determined", 0.4, LD), fc(U(26.3), "suspicious", 0.4, LD),
    fc(U(27), "happy", 0.6, LD), fc(U(28.4), "love", 0.35, LD), fc(U(29), "happy", 0.75, LD),
    fc(U(32), "happy", 0.35, LD), fc(U(32.8), "shocked", 0.95, LD, 0.12), fc(U(33.4), "angry", 0.6, LD, 0.25),
    fc(U(34), "angry", 0.85, LD, 0.2), fc(U(35.6), "furious", 0.5, LD), fc(U(36), "shocked", 0.7, LD, 0.12),
    fc(U(36.6), "furious", 0.6, LD, 0.3), fc(U(38), "furious", 1, LD, 0.2), fc(U(40), "furious", 0.5, LD, 0.5),
    fc(U(41.5), "angry", 0.4, [-0.3, 0.8], 0.6), fc(U(42.5), "pain", 0.35, [-0.3, 0.85]), fc(U(43), "angry", 0.45, LD),
    fc(U(43.8), "disgusted", 0.55, LD), fc(U(45), "contempt", 0.6, LD), fc(U(46), "greedy", 0.45, LD),
    fc(U(47), "shocked", 1, LD, 0.12), fc(U(47.7), "pain", 0.8, [-0.1, 0.8]), fc(U(49), "angry", 0.75, LD, 0.2),
    fc(U(50), "shocked", 1, LD, 0.12), fc(U(50.8), "disgusted", 0.6, LD), fc(U(52), "determined", 0.6, LD),
    fc(U(54), "confused", 0.55, LD), fc(U(55.6), "contempt", 0.6, LD), fc(U(57), "confused", 0.5, LD),
    fc(U(59), "bored", 0.7, LD), fc(U(61), "pain", 0.6, LD), fc(U(62.5), "furious", 1, LD, 0.15),
    fc(U(65.2), "pain", 0.8, [-0.3, 0.3], 0.5), fc(U(66.7), "bored", 0.75, [-0.5, 0.7], 0.6),
  ],
  patient: [
    fc(0, "normal", 0.3, [0.4, 0]), fc(0.9, "confused", 0.4, [0.2, -0.25], 0.3), fc(U(0), "happy", 0.45, LP, 0.3),
    fc(U(3), "sad", 0.55, LP), fc(U(5), "confused", 0.65, [0.2, -0.7]), fc(U(7), "confused", 0.85, LP),
    fc(U(8), "normal", 0.4, LP), fc(U(8.6), "scared", 0.9, LP, 0.1), fc(U(10), "scared", 0.35, LP, 0.4),
    fc(U(10.5), "confused", 0.75, LP), fc(U(11), "shocked", 0.45, LP, 0.15), fc(U(12.3), "confused", 0.6, LP),
    fc(U(13), "confused", 0.85, [-0.6, -0.1]), fc(U(13.5), "confused", 0.85, [0.6, 0]), fc(U(14), "confused", 0.5, LP),
    fc(U(15), "sad", 0.4, LP), fc(U(16), "confused", 0.45, LP), fc(U(17), "sad", 0.55, LP),
    fc(U(19), "confused", 1, LP), fc(U(20), "confused", 0.85, LP), fc(U(22), "shocked", 0.5, LP, 0.15),
    fc(U(22.6), "confused", 0.7, [0.3, -0.3]), fc(U(24), "confused", 0.75, LP), fc(U(25), "happy", 0.45, LP),
    fc(U(27), "happy", 1, LP), fc(U(27.6), "love", 0.55, LP), fc(U(29), "happy", 0.6, LP),
    fc(U(32), "happy", 0.5, LP), fc(U(32.8), "scared", 0.5, LP), fc(U(34), "shocked", 0.65, LP, 0.15),
    fc(U(36), "confused", 0.95, LP), fc(U(38), "scared", 0.9, LP, 0.15), fc(U(39.5), "sad", 0.6, LP, 0.5),
    fc(U(41), "sad", 0.5, LP), fc(U(43), "happy", 0.5, LP), fc(U(44), "confused", 0.8, [0.4, 0.5]),
    fc(U(45), "happy", 0.55, LP), fc(U(46), "shocked", 0.75, LP, 0.14), fc(U(46.7), "confused", 1, LP),
    fc(U(49), "confused", 0.6, LP), fc(U(50), "angry", 0.55, LP, 0.25), fc(U(51.3), "contempt", 0.45, LP),
    fc(U(52), "shocked", 0.5, LP, 0.15), fc(U(52.8), "confused", 0.8, LP), fc(U(54), "confused", 0.85, LP),
    fc(U(55.6), "shocked", 0.8, LP, 0.12), fc(U(57), "sad", 0.6, LP), fc(U(59), "confused", 0.9, LP),
    fc(U(61), "confused", 1, LP), fc(U(62.5), "terrified", 0.8, LP, 0.12), fc(U(63.5), "scared", 0.9, [-0.7, 0.1], 0.2),
    fc(U(65), "scared", 0.5, [-0.8, 0], 0.3), fc(U(66.5), "confused", 0.6, [0.2, 0], 0.5),
  ],
};

// ---------------------------------------------------------------- CAMERA
export interface Cam { x: number; y: number; z: number; }
export interface Shot { t0: number; t1: number; a: Cam; b?: Cam; }
export const WIDE: Cam = { x: 395, y: 505, z: 0.92 };
export const TWO: Cam = { x: 442, y: 520, z: 1.0 };
export const TWOC: Cam = { x: 440, y: 560, z: 1.2 };
export const PAT: Cam = { x: 345, y: 640, z: 1.5 };
export const DOC: Cam = { x: 590, y: 640, z: 1.5 };
const push = (c: Cam, k = 0.07): Cam => ({ x: c.x, y: c.y, z: c.z * (1 + k) });
export const sh = (t0: number, t1: number, a: Cam, b?: Cam): Shot => ({ t0, t1, a, b: b ?? push(a, 0.05) });
const SHOTS: Shot[] = [
  { t0: 0, t1: U(0) + 1.4, a: WIDE, b: { x: 405, y: 510, z: 0.99 } },
  sh(U(0) + 1.4, U(3), TWO),
  sh(U(3), U(5), PAT), sh(U(5), U(7), DOC), sh(U(7), U(8), PAT),
  sh(U(8), U(10), TWOC), sh(U(10), U(11), PAT), sh(U(11), U(13), DOC), sh(U(13), U(14), PAT),
  sh(U(14), U(15), DOC), sh(U(15), U(16), PAT), sh(U(16), U(17), DOC), sh(U(17), U(19), TWO),
  sh(U(19), U(20), DOC), sh(U(20), U(22), PAT), sh(U(22), U(24), { x: 590, y: 600, z: 1.3 }), sh(U(24), U(25), PAT),
  sh(U(25), U(27), DOC), sh(U(27), U(29), PAT), sh(U(29), U(32), TWOC), sh(U(32), U(34), PAT),
  sh(U(34), U(36), DOC), sh(U(36), U(38), PAT),
  { t0: U(38), t1: U(40) + 0.1, a: { x: 560, y: 560, z: 1.12 }, b: { x: 575, y: 548, z: 1.3 } },
  sh(U(40) + 0.1, U(43), TWO), sh(U(43), U(45), { x: 470, y: 600, z: 1.35 }), sh(U(45), U(46), PAT),
  sh(U(46), U(47), DOC), sh(U(47), U(49), PAT), sh(U(49), U(50), DOC), sh(U(50), U(52), PAT), sh(U(52), U(54), TWO),
  sh(U(54), U(55.6), PAT), sh(U(55.6), U(57), DOC), sh(U(57), U(59), PAT), sh(U(59), U(61), DOC), sh(U(61), U(62.5), PAT),
  { t0: U(62.5), t1: U(63.5) + 0.2, a: { x: 450, y: 540, z: 1.1 }, b: { x: 470, y: 560, z: 1.25 } },
  { t0: U(63.5) + 0.2, t1: U(65), a: { x: 330, y: 560, z: 1.0 }, b: { x: 260, y: 540, z: 0.95 } },
  { t0: U(65), t1: DURATION, a: { x: 400, y: 520, z: 0.92 }, b: { x: 490, y: 530, z: 0.97 } },
];
export function camAt(shots: Shot[], t: number): Cam {
  let s = shots[0];
  for (const sh2 of shots) if (t >= sh2.t0) s = sh2;
  const u = clamp((t - s.t0) / Math.max(0.01, s.t1 - s.t0), 0, 1);
  const k = sstep(u);
  const b = s.b ?? s.a;
  return { x: lerp(s.a.x, b.x, k), y: lerp(s.a.y, b.y, k), z: lerp(s.a.z, b.z, k) };
}

// ---------------------------------------------------------------- WORLD EVENTS
export interface WorldCfg {
  slams: { t: number; amp: number; frame: number }[]; loud: number[]; closeAt: number;
  chair: { roll: number; pull0: number; pull1: number }[]; patStand: number;
}
export const makeWorld = (cfg: WorldCfg) => (t: number): WorldState => {
  const OPEN = 1.28;
  let door = 0;
  if (t < 0.3) door = 0;
  else if (t < 1.3) {
    const u = (t - 0.3) / 1.0;
    door = OPEN * easeOut(u) + Math.sin(u * 7) * 0.025 * (1 - u) * (u > 0.5 ? 1 : 0);
  } else if (t < cfg.closeAt) door = OPEN + Math.sin(t * 0.8) * 0.01;
  else {
    const u = t - cfg.closeAt;
    door = u < 0.26 ? OPEN * (1 - (u / 0.26) * (u / 0.26)) : 0.17 * Math.exp(-(u - 0.26) * 9) * Math.abs(Math.sin((u - 0.26) * 17));
  }
  // doctor's chair: rolls back on the stand-up (friction decay), pulled in when he sits
  let chair = 0;
  for (const e of cfg.chair) {
    if (t < e.roll) continue;
    const roll = 78 * (1 - Math.exp(-(t - e.roll) * 5.5));
    if (t < e.pull0) chair = roll;
    else if (t < e.pull1) chair = roll * (1 - sstep((t - e.pull0) / (e.pull1 - e.pull0)));
    else chair = 0;
  }
  let shake = 0, frame = 0, shelf = 0, react = 0;
  for (const s of cfg.slams) {
    const dt = t - s.t;
    if (dt >= 0 && dt < 2.5) {
      shake += s.amp * Math.exp(-dt * 7) * Math.sin(dt * 44);
      frame += s.frame * Math.exp(-dt * 1.5) * Math.sin(dt * 5.4);
      shelf += 0.05 * Math.exp(-dt * 3.2);
    }
  }
  for (const l of cfg.loud) {
    const dt = t - l;
    if (dt >= 0 && dt < 2.4) react = Math.max(react, sstep(dt / 0.12) * (1 - sstep((dt - 1.2) / 1.1)));
  }
  const dts = t - cfg.patStand;
  const tilt = dts > 0 && dts < 2 ? 0.1 * Math.exp(-dts * 4) * Math.sin(dts * 13) : 0;
  return {
    t, doorAng: door, docChairX: DOC_CHAIR + chair, patChairX: PAT_CHAIR - (t > cfg.patStand ? 9 * sstep((t - cfg.patStand) / 0.25) : 0),
    shake, frameAng: frame, shelf, extraReact: react, fanSpeed: 0.985 + 0.015 * Math.sin(t * 0.8), clockT: 11400 + t, handover: 0, patChairTilt: tilt,
  };
};
const SLAMS = [{ t: 10.12, amp: 6, frame: 0.1 }, { t: 40.27, amp: 8, frame: 0.14 }, { t: 66.2, amp: 3, frame: 0.17 }];
const SHAKES = [{ t: 10.12, amp: 6, dur: 0.5 }, { t: 40.27, amp: 9, dur: 0.6 }, { t: 66.2, amp: 8, dur: 0.5 }, { t: 39.1, amp: 2.5, dur: 0.3 }];
export const worldAt = makeWorld({
  slams: SLAMS, loud: [10.0, 12.8, 35.6, 39.6, 41.1, 51.0, 64.0, 65.2, 66.2], closeAt: 66.1,
  chair: [{ roll: 39.0, pull0: 41.9, pull1: 42.6 }, { roll: 63.6, pull0: 67.3, pull1: 68.1 }], patStand: 64.35,
});

// ---------------------------------------------------------------- SFX CUES (footsteps are generated from the walk/run phase)
const SFX: { t: number; name: string; v?: number }[] = [
  { t: 0.32, name: "creak" }, { t: 1.15, name: "thud", v: 0.4 }, { t: 2.0, name: "bell" }, { t: 3.35, name: "scrape" }, { t: 3.75, name: "thud", v: 0.5 },
  { t: 10.12, name: "slam" }, { t: 10.2, name: "ding" }, { t: 10.5, name: "caw" }, { t: 17.0, name: "bell" }, { t: 21.5, name: "caw" },
  { t: 32.0, name: "bell" }, { t: 32.5, name: "caw" }, { t: 39.05, name: "scrape" }, { t: 40.27, name: "slam" }, { t: 40.35, name: "ding" },
  { t: 42.2, name: "scrape" }, { t: 43.0, name: "pen" }, { t: 44.0, name: "pen" }, { t: 45.25, name: "paper" }, { t: 47.0, name: "bell" },
  { t: 54.5, name: "caw" }, { t: 62.0, name: "bell" }, { t: 63.65, name: "scrape" }, { t: 64.4, name: "scrape" }, { t: 66.2, name: "doorslam" },
  { t: 66.45, name: "ding" }, { t: 67.3, name: "scrape" },
];

// Align each dialogue and its captions/lipsync to the selected 1.35x natural VO schedule.
LINES.forEach((l) => {
  const timing = VO_TIMING[l.id];
  if (timing) { l.t0 = timing.t0; l.t1 = timing.t1; }
});
export const LIPS: Record<number, LipTrack> = {};
LINES.forEach((l) => {
  if (l.kind === "dialogue") LIPS[l.id] = buildLip(l.text, l.t0, l.t1);
});

export const EPISODE: Episode = {
  lines: LINES, duration: DURATION, moves: MOVES, gest: GEST, faces: FACES, shots: SHOTS, shakes: SHAKES, sfx: SFX,
  held, world: worldAt, title: "ডাক্তার ও ভুলোমনা রোগী", subtitle: "A 2D cel-shaded comedy · 9:16 · 24 fps", endCard: true, seeds: SEEDS,
  places: { doc: DOC_ROOT, pat: PAT_ROOT },
};
void lerpV; void SIT_X;
