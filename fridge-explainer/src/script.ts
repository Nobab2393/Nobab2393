// Script + timeline for the "Fridge" science explainer.
// Narration, word timings, labels, gauge, camera and mechanic acting cues.
import { Key, clamp, lerp, smooth, easeInOut } from "./util";

export const DURATION = 128; // 2:08

// ---------------------------------------------------------------- narration
export interface Line {
  id: string;
  start: number;
  end: number;
  text: string;
}

export const LINES: Line[] = [
  // HOOK
  { id: "h1", start: 1.5, end: 4.0, text: "একটা বাক্সের ভেতর বরফ রাখলেই ফ্রিজ তৈরি!" },
  { id: "h2", start: 4.2, end: 7.4, text: "কিন্তু বরফ গলে গেলেই মাছ, দুধ — সব পচে যাবে।" },
  { id: "h3", start: 7.6, end: 10.0, text: "তাহলে আসল ফ্রিজ সারাদিন ঠান্ডা থাকে কীভাবে?" },
  // FIX 1 — evaporator
  { id: "f1a", start: 10.5, end: 14.3, text: "তাই প্রথমে বসাও একটা evaporator, মানে ভেতরের ঠান্ডা পাইপ।" },
  { id: "f1b", start: 14.6, end: 22.0, text: "ভেতরে থাকে refrigerant নামের এক তরল। অল্প গরম পেলেই ফুটে গ্যাস হয়ে যায়, ঠিক ঘাম শুকালে গা ঠান্ডা লাগার মতো।" },
  { id: "f1c", start: 22.2, end: 24.4, text: "এবার খাবারের গরম শুষে ভেতরটা ঠান্ডা!" },
  { id: "f1d", start: 25.2, end: 29.6, text: "কিন্তু সমস্যা হলো, গরমটা তো গ্যাসের ভেতরেই আটকে আছে!" },
  // FIX 2 — compressor
  { id: "f2a", start: 30.6, end: 34.2, text: "তাই বসাও একটা compressor, মানে চাপ দেওয়ার পাম্প।" },
  { id: "f2b", start: 34.5, end: 40.8, text: "সে গ্যাসটাকে ১০ গুণ চাপ দেয়। সাইকেলের পাম্পে হাওয়া ভরলে যেমন গরম হয়, গ্যাসও তেমন তেতে ওঠে!" },
  { id: "f2c", start: 41.2, end: 43.4, text: "এবার গ্যাস ৮০ ডিগ্রি গরম!" },
  { id: "f2d", start: 44.0, end: 49.0, text: "কিন্তু সমস্যা হলো, এই গরম গ্যাস তো ফ্রিজের ভেতরেই ঘুরছে! খাবার সেদ্ধ হবে!" },
  // FIX 3 — condenser
  { id: "f3a", start: 50.0, end: 53.8, text: "তাই পেছনে বসাও একটা condenser, মানে বাইরের কালো পাইপ।" },
  { id: "f3b", start: 54.2, end: 60.6, text: "গরম গ্যাস এই পাইপ দিয়ে যেতে যেতে সব গরম বাইরের বাতাসে ছেড়ে দেয়। তাই ফ্রিজের পেছনটা গরম!" },
  { id: "f3c", start: 61.0, end: 63.2, text: "এবার গ্যাস ৪০ ডিগ্রির তরল!" },
  { id: "f3d", start: 63.8, end: 68.6, text: "কিন্তু সমস্যা হলো, তরলটা এখনো ৪০ ডিগ্রি। সে খাবারের গরম শুষবে কীভাবে?" },
  // FIX 4 — expansion valve (the hidden hero)
  { id: "f4a", start: 69.2, end: 74.0, text: "তাই ঢোকার মুখে বসাও একটা expansion valve, মানে একটা ভীষণ সরু পথ।" },
  { id: "f4b", start: 74.4, end: 77.8, text: "সরু ফুটো দিয়ে বেরোতেই তরলের চাপ হঠাৎ কমে যায়।" },
  { id: "f4c", start: 78.0, end: 82.4, text: "আর চাপ কমলেই ঠান্ডা! স্প্রে ক্যান চাপালে যেমন ক্যানটা বরফ হয়ে যায়।" },
  { id: "f4d", start: 82.8, end: 85.0, text: "এবার তরল মাইনাস ২৫ ডিগ্রি!" },
  { id: "f4e", start: 85.4, end: 89.4, text: "এই ঠান্ডা তরল আবার গরম শুষে নেয়। চক্র চলতেই থাকে!" },
  // FIX 5 — thermostat
  { id: "f5a", start: 90.0, end: 95.0, text: "কিন্তু সমস্যা হলো, compressor তো থামেই না! দুধ জমে বরফ, বিদ্যুৎ বিল আকাশে!" },
  { id: "f5b", start: 95.4, end: 98.6, text: "তাই বসাও একটা thermostat, মানে ফ্রিজের নিজস্ব থার্মোমিটার।" },
  { id: "f5c", start: 98.9, end: 103.6, text: "৪ ডিগ্রি হলেই compressor বন্ধ, গরম হলে আবার চালু — ইস্ত্রির অটো সুইচের মতো।" },
  { id: "f5d", start: 103.9, end: 106.0, text: "এবার ঠান্ডাও ঠিক, বিলও কম!" },
  // REVEAL + TWIST
  { id: "r1", start: 107.0, end: 110.4, text: "দেখো, দরজা খুলতেই ঠান্ডা কুয়াশা, খাবার একদম তাজা!" },
  { id: "t1", start: 111.0, end: 117.0, text: "তাহলে বুঝলে তো? ফ্রিজ আসলে ঠান্ডা তৈরি করে না। ফ্রিজ শুধু ভেতরের গরমটা তুলে বাইরে ফেলে দেয়!" },
  // CTA
  { id: "c1", start: 117.8, end: 122.4, text: "পরের ভিডিওতে কোনটা ভাঙব — AC নাকি ওয়াশিং মেশিন? এক শব্দে comment করো!" },
  { id: "c2", start: 122.6, end: 127.2, text: "Share করে দাও, save করে রাখো, follow করো — প্রতিদিন এমন science গল্প পেতে।" },
];

export interface Word {
  line: string;
  i: number;
  text: string;
  t0: number;
  t1: number;
  chunk: number;
}

const tokens = (s: string) => s.split(/\s+/).filter((w) => w && w !== "—" && w !== "-");

export const WORDS: Word[] = [];
export const LINE_WORDS: Record<string, Word[]> = {};

(function build() {
  for (const L of LINES) {
    const toks = tokens(L.text);
    const weights = toks.map((w) => {
      const clean = w.replace(/[।,!?—]/g, "");
      let wt = [...clean].length;
      if (/[।!?]$/.test(w)) wt += 3.5;
      else if (/,$/.test(w)) wt += 1.6;
      return wt;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    const span = L.end - L.start - 0.1;
    let acc = 0;
    let chunk = 0;
    let inChunk = 0;
    const arr: Word[] = [];
    toks.forEach((w, i) => {
      const t0 = L.start + (acc / total) * span;
      acc += weights[i];
      const t1 = L.start + (acc / total) * span;
      arr.push({ line: L.id, i, text: w, t0, t1, chunk });
      inChunk++;
      if (inChunk >= 4 || (inChunk >= 2 && /[।,!?]$/.test(w))) {
        chunk++;
        inChunk = 0;
      }
    });
    LINE_WORDS[L.id] = arr;
    WORDS.push(...arr);
  }
})();

export const lineById = (id: string) => LINES.find((l) => l.id === id)!;
/** start time of word #i of a line */
export const wt = (id: string, i: number) => LINE_WORDS[id][Math.min(i, LINE_WORDS[id].length - 1)].t0;

export const WORD_COUNT = WORDS.length;

// ---------------------------------------------------------------- key beats
export const T = {
  thumbEnd: 1.4,
  meltStart: 3.2,
  meltEnd: 7.2,
  rotStart: 6.0,
  evapClick: wt("f1a", 4),
  evapSat: lineById("f1d").start,
  compClick: wt("f2a", 3),
  hotProblem: lineById("f2d").start,
  condClick: wt("f3a", 4),
  warmProblem: lineById("f3d").start,
  valveClick: wt("f4a", 6),
  valveDrop: lineById("f4b").start,
  coldNum: lineById("f4d").start,
  runaway: lineById("f5a").start,
  thermoClick: wt("f5b", 3),
  thermoWork: lineById("f5c").start,
  clothDrop: 105.7,
  clothOff: 107.0,
  twist: lineById("t1").start,
  twist2: wt("t1", 9),
  cta: lineById("c1").start,
  endCard: 126.0,
};

export const INSTALL_LEN = 1.0; // slide-in duration before the "click"

// ---------------------------------------------------------------- labels
export interface Label {
  t: number;
  text: string;
  ax: number; // world anchor
  ay: number;
  dx: number; // screen offset of the pill
  dy: number;
  color: string;
}

export const LABELS: Label[] = [
  { t: wt("f1a", 4), text: "evaporator", ax: 535, ay: 740, dx: 215, dy: -250, color: "#3aa0ff" },
  { t: wt("f1b", 2), text: "refrigerant", ax: 535, ay: 940, dx: 220, dy: 130, color: "#ff3fb0" },
  { t: wt("f2a", 3), text: "compressor", ax: 420, ay: 1312, dx: -10, dy: 230, color: "#22b07d" },
  { t: wt("f3a", 4), text: "condenser", ax: 735, ay: 800, dx: 150, dy: -220, color: "#ff6b2c" },
  { t: wt("f4a", 5), text: "expansion valve", ax: 645, ay: 1110, dx: -190, dy: -230, color: "#16c5d6" },
  { t: wt("f5b", 3), text: "thermostat", ax: 730, ay: 1240, dx: -150, dy: 200, color: "#ffb400" },
];

// ---------------------------------------------------------------- numbers
export interface NumPop {
  t: number;
  text: string;
  sub: string;
  color: string;
}
export const NUMS: NumPop[] = [
  { t: wt("f2b", 3), text: "১০ গুণ", sub: "চাপ", color: "#ff3fb0" },
  { t: wt("f2c", 2), text: "৮০°C", sub: "গরম গ্যাস", color: "#ff4d2e" },
  { t: wt("f3c", 2), text: "৪০°C", sub: "তরল", color: "#ff9f1a" },
  { t: wt("f4b", 5), text: "১০ → ১", sub: "bar চাপ", color: "#16c5d6" },
  { t: wt("f4d", 3), text: "−২৫°C", sub: "বরফ-ঠান্ডা!", color: "#3aa0ff" },
  { t: wt("f5c", 0), text: "৪°C", sub: "perfect", color: "#22b07d" },
];

export interface Analogy {
  t0: number;
  t1: number;
  kind: "sweat" | "pump" | "spray" | "iron";
  title: string;
}
export const ANALOGIES: Analogy[] = [
  { t0: wt("f1b", 13), t1: wt("f1b", 13) + 5.2, kind: "sweat", title: "ঘাম শুকালে গা ঠান্ডা" },
  { t0: wt("f2b", 6), t1: wt("f2b", 6) + 5.2, kind: "pump", title: "সাইকেল পাম্প গরম হয়" },
  { t0: wt("f4c", 4), t1: wt("f4c", 4) + 4.2, kind: "spray", title: "স্প্রে ক্যান বরফ-ঠান্ডা" },
  { t0: wt("f5c", 9), t1: wt("f5c", 9) + 4.2, kind: "iron", title: "ইস্ত্রির অটো সুইচ" },
];

// problem / solved stamps (floor area) -------------------------------------
export const PROBLEMS = [5.6, T.evapSat, T.hotProblem, T.warmProblem, T.runaway];
export const SOLVED = [
  lineById("f1c").start,
  lineById("f2c").start,
  lineById("f3c").start,
  lineById("f4d").start,
  lineById("f5d").start,
];

export const STEPS = [
  { t0: 10, t1: 30, n: 1 },
  { t0: 30, t1: 49.6, n: 2 },
  { t0: 49.6, t1: 68.8, n: 3 },
  { t0: 68.8, t1: 89.8, n: 4 },
  { t0: 89.8, t1: 106.4, n: 5 },
];

// big on-screen question / twist text
export interface Banner {
  t0: number;
  t1: number;
  lines: string[];
  color: string;
}
export const BANNERS: Banner[] = [
  { t0: 0, t1: 1.45, lines: ["ফ্রিজ আসলে কীভাবে", "ঠান্ডা রাখে?!"], color: "#ffe44d" },
  { t0: 7.5, t1: 10.4, lines: ["তাহলে আসল ফ্রিজ", "চলে কীভাবে?"], color: "#ffe44d" },
  { t0: T.twist + 0.3, t1: T.twist2 + 0.6, lines: ["ফ্রিজ ঠান্ডা", "তৈরি করে না!"], color: "#ffe44d" },
  { t0: T.twist2 + 0.8, t1: 117.6, lines: ["শুধু ভেতরের গরম", "বাইরে ফেলে দেয়!"], color: "#ff7a45" },
  { t0: T.cta + 0.1, t1: T.cta + 4.5, lines: ["পরের ভিডিওতে", "কোনটা ভাঙব?"], color: "#ffe44d" },
  { t0: T.cta + 4.7, t1: 128.5, lines: ["AC নাকি", "ওয়াশিং মেশিন?"], color: "#ffe44d" },
];

// ---------------------------------------------------------------- camera
// [t, cx, cy, zoom]
export const CAM: [number, number, number, number][] = [
  [0, 540, 960, 1.0],
  [1.4, 540, 960, 1.0],
  [9.0, 545, 950, 1.04],
  [10.3, 540, 960, 1.0],
  [10.8, 590, 900, 1.25],
  [15.0, 590, 900, 1.25],
  [16.2, 540, 760, 1.75],
  [21.4, 540, 800, 1.7],
  [23.0, 540, 960, 1.0],
  [30.2, 540, 960, 1.0],
  [31.2, 600, 1180, 1.35],
  [33.0, 600, 1200, 1.4],
  [33.9, 430, 1290, 2.5],
  [40.6, 430, 1290, 2.4],
  [41.9, 540, 960, 1.0],
  [44.2, 560, 900, 1.12],
  [48.8, 560, 900, 1.12],
  [49.8, 540, 960, 1.0],
  [50.7, 680, 1000, 1.3],
  [52.5, 690, 960, 1.35],
  [53.3, 735, 830, 1.9],
  [60.6, 735, 880, 1.8],
  [62.0, 540, 960, 1.0],
  [64.0, 620, 900, 1.15],
  [68.8, 600, 920, 1.1],
  [69.6, 620, 1050, 1.5],
  [71.0, 640, 1000, 2.1],
  [77.6, 640, 1000, 2.0],
  [79.0, 600, 1060, 1.8],
  [82.5, 600, 900, 1.6],
  [85.6, 540, 700, 1.7],
  [88.2, 540, 960, 1.0],
  [94.5, 540, 960, 1.0],
  [95.3, 650, 1200, 1.4],
  [96.3, 700, 1225, 2.0],
  [101.2, 640, 1210, 1.7],
  [102.4, 540, 960, 1.0],
  [107.4, 540, 960, 1.0],
  [111.0, 540, 940, 0.93],
  [117.0, 540, 940, 0.93],
  [118.5, 540, 960, 1.0],
  [128, 540, 960, 1.0],
];

export function camAt(t: number) {
  const k = CAM;
  if (t <= k[0][0]) return { cx: k[0][1], cy: k[0][2], z: k[0][3] };
  for (let i = 0; i < k.length - 1; i++) {
    if (t >= k[i][0] && t <= k[i + 1][0]) {
      const u = easeInOut((t - k[i][0]) / (k[i + 1][0] - k[i][0]));
      const z = Math.exp(lerp(Math.log(k[i][3]), Math.log(k[i + 1][3]), u));
      return { cx: lerp(k[i][1], k[i + 1][1], u), cy: lerp(k[i][2], k[i + 1][2], u), z };
    }
  }
  const l = k[k.length - 1];
  return { cx: l[1], cy: l[2], z: l[3] };
}

// ---------------------------------------------------------------- gauge
export type GMode = "cabin" | "gas" | "press";
interface GSeg {
  t0: number;
  mode: GMode;
  keys: Key[];
}

const G: GSeg[] = [
  {
    t0: 0,
    mode: "cabin",
    keys: [
      [0, 4], [3.0, 5], [6.8, 33], [10, 36], [12.8, 36], [14.4, 34], [22.4, 8],
      [24.8, 7], [30, 19], [34.5, 25],
    ],
  },
  { t0: 34.5, mode: "press", keys: [[34.5, 1], [35.7, 1.2], [36.3, 10], [41.8, 10]] },
  {
    t0: 41.8,
    mode: "gas",
    keys: [[41.8, 30], [43.0, 82], [49.5, 96], [52.6, 94], [58.5, 56], [62.0, 40], [73.3, 41]],
  },
  { t0: 73.3, mode: "press", keys: [[73.3, 10], [75.0, 10], [76.9, 1.2], [80.8, 1.2]] },
  { t0: 80.8, mode: "gas", keys: [[80.8, 40], [82.6, 40], [83.6, -25], [86.2, -25]] },
  {
    t0: 86.2,
    mode: "cabin",
    keys: [
      [86.2, 10], [88.6, 7], [90, 3], [92.5, -5], [94.8, -12], [96.5, -12], [100.2, 4],
      [101.6, 3.2], [103, 5.4], [104.6, 3.8], [106, 4.6], [130, 4],
    ],
  },
];

export const GSCALE: Record<GMode, { min: number; max: number; unit: string; label: string }> = {
  cabin: { min: -40, max: 120, unit: "°C", label: "ভেতরের তাপ" },
  gas: { min: -40, max: 120, unit: "°C", label: "গ্যাসের তাপ" },
  press: { min: 0, max: 12, unit: " bar", label: "গ্যাসের চাপ" },
};

function segValue(t: number, s: GSeg) {
  return segKf(t, s.keys);
}
function segKf(t: number, keys: Key[]) {
  // ease with a slight overshoot so the needle "jumps"
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t >= keys[i][0] && t <= keys[i + 1][0]) {
      const u = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
      return lerp(keys[i][1], keys[i + 1][1], smooth(u));
    }
  }
  return keys[keys.length - 1][1];
}
const frac = (mode: GMode, v: number) => (v - GSCALE[mode].min) / (GSCALE[mode].max - GSCALE[mode].min);

function rawGauge(t: number) {
  let idx = 0;
  for (let i = 0; i < G.length; i++) if (t >= G[i].t0) idx = i;
  const s = G[idx];
  const v = segValue(t, s);
  let f = frac(s.mode, v);
  const since = t - s.t0;
  if (idx > 0 && since < 0.45) {
    const p = G[idx - 1];
    const f0 = frac(p.mode, segValue(s.t0, p));
    const u = since / 0.45;
    const back = 1 + 2.2 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2); // easeOutBack-ish
    f = lerp(f0, f, back);
  }
  return { mode: s.mode, value: v, frac: f, since, idx };
}

export function gaugeAt(t: number) {
  const g = rawGauge(t);
  const g2 = rawGauge(t - 0.1);
  const vel = (g.frac - g2.frac) / 0.1;
  const sc = GSCALE[g.mode];
  const hot = g.mode === "press" ? g.value > 8 : g.value > 70;
  const shake =
    Math.sin(t * 58) * clamp(Math.abs(vel) * 0.35, 0, 0.05) + (hot ? Math.sin(t * 73) * 0.014 : 0);
  return {
    mode: g.mode,
    value: g.value,
    frac: clamp(g.frac + shake, -0.02, 1.02),
    since: g.since,
    unit: sc.unit,
    label: sc.label,
    hot,
  };
}

// ---------------------------------------------------------------- mechanic director
export type PoseName =
  | "idle" | "hips" | "proud" | "thumbs" | "scratch" | "idea" | "place" | "shock" | "facepalm"
  | "panic" | "point" | "touch" | "hot" | "cheer" | "pull" | "explain" | "throw" | "worry";
export type FaceName = "smile" | "proud" | "confused" | "idea" | "shock" | "worry" | "panic" | "focus" | "sad";

export const DIRECTOR: [number, PoseName, FaceName][] = [
  [0, "point", "proud"],
  [1.5, "hips", "proud"],
  [2.4, "thumbs", "proud"],
  [3.9, "worry", "worry"],
  [5.2, "shock", "shock"],
  [6.5, "scratch", "confused"],
  [10.0, "idea", "idea"],
  [T.evapClick - INSTALL_LEN - 0.05, "place", "focus"],
  [T.evapClick + 0.1, "proud", "proud"],
  [15.0, "hips", "smile"],
  [22.4, "thumbs", "proud"],
  [24.6, "hips", "smile"],
  [25.4, "scratch", "confused"],
  [29.7, "idea", "idea"],
  [T.compClick - INSTALL_LEN - 0.05, "place", "focus"],
  [T.compClick + 0.1, "proud", "proud"],
  [37.0, "hips", "smile"],
  [42.0, "shock", "shock"],
  [46.0, "facepalm", "sad"],
  [49.4, "idea", "idea"],
  [T.condClick - INSTALL_LEN - 0.05, "place", "focus"],
  [T.condClick + 0.1, "proud", "proud"],
  [wt("f3b", 6), "touch", "focus"],
  [wt("f3b", 14) - 0.2, "hot", "panic"],
  [61.0, "proud", "proud"],
  [64.0, "scratch", "confused"],
  [69.5, "idea", "idea"],
  [T.valveClick - INSTALL_LEN - 0.05, "place", "focus"],
  [T.valveClick + 0.1, "proud", "proud"],
  [75.0, "hips", "smile"],
  [83.0, "thumbs", "proud"],
  [86.5, "hips", "smile"],
  [90.1, "panic", "panic"],
  [94.35, "idea", "idea"],
  [T.thermoClick - INSTALL_LEN - 0.05, "place", "focus"],
  [T.thermoClick + 0.1, "proud", "proud"],
  [100.0, "hips", "smile"],
  [104.0, "thumbs", "proud"],
  [T.clothDrop - 0.5, "throw", "proud"],
  [T.clothDrop + 0.7, "pull", "focus"],
  [T.clothOff + 0.5, "cheer", "proud"],
  [108.9, "thumbs", "proud"],
  [111.4, "explain", "smile"],
  [wt("t1", 12), "point", "idea"],
  [117.8, "hips", "smile"],
  [123.5, "thumbs", "proud"],
];

export function directorAt(t: number) {
  let idx = 0;
  for (let i = 0; i < DIRECTOR.length; i++) if (t >= DIRECTOR[i][0]) idx = i;
  const cur = DIRECTOR[idx];
  const prev = DIRECTOR[Math.max(0, idx - 1)];
  const since = t - cur[0];
  return { pose: cur[1], face: cur[2], prevPose: prev[1], prevFace: prev[2], since, blend: smooth(since / 0.32), t0: cur[0] };
}

// ---------------------------------------------------------------- sfx cues
export type Sfx =
  | "pop" | "click" | "whoosh" | "tick" | "bulb" | "fail" | "ding" | "swell" | "sizzle" | "cloth"
  | "boing" | "thud" | "sparkle" | "buzz" | "hiss" | "off" | "on" | "stamp";

export const SFX: { t: number; type: Sfx }[] = (() => {
  const a: { t: number; type: Sfx }[] = [];
  const add = (t: number, type: Sfx) => a.push({ t, type });
  add(1.0, "whoosh");
  add(1.3, "pop");
  add(3.4, "boing");
  add(5.6, "stamp");
  add(6.3, "buzz");
  [10.0, 29.7, 49.4, 69.5, 94.35].forEach((t) => add(t, "bulb"));
  [T.evapClick, T.compClick, T.condClick, T.valveClick, T.thermoClick].forEach((t) => {
    add(t - INSTALL_LEN - 0.05, "whoosh");
    add(t, "click");
    add(t + 0.05, "pop");
  });
  LABELS.forEach((l) => add(l.t, "ding"));
  NUMS.forEach((n) => {
    add(n.t, "tick");
    add(n.t + 0.12, "tick");
  });
  [T.evapSat, T.hotProblem, T.warmProblem, T.runaway].forEach((t) => add(t, "stamp"));
  SOLVED.forEach((t) => add(t, "sparkle"));
  add(T.hotProblem + 0.3, "sizzle");
  add(46.2, "fail");
  add(T.evapSat + 0.6, "fail");
  add(T.warmProblem + 0.6, "fail");
  add(T.runaway + 0.5, "buzz");
  add(wt("f4b", 3), "hiss");
  add(wt("f4c", 4), "hiss");
  add(T.thermoWork + 1.0, "off");
  add(T.thermoWork + 3.0, "on");
  add(T.clothDrop, "cloth");
  add(T.clothOff, "cloth");
  add(T.clothOff + 0.1, "swell");
  add(T.clothOff + 0.4, "sparkle");
  add(T.twist + 0.3, "pop");
  add(T.twist2 + 0.8, "pop");
  add(T.cta + 0.2, "pop");
  add(T.endCard, "whoosh");
  add(T.endCard + 0.8, "pop");
  [14, 25.5, 45, 62, 85.5].forEach((t) => add(t, "whoosh"));
  return a.sort((x, y) => x.t - y.t);
})();

// ---------------------------------------------------------------- publishing copy
export const CHOICE_A = "AC";
export const CHOICE_B = "ওয়াশিং মেশিন";

export const YT_TITLE = "ফ্রিজ আসলে কীভাবে কাজ করে? 😱 | How Fridge Works in Bangla";

export const CAPTION = [
  "ফ্রিজ ঠান্ডা তৈরি করে — এটা ভাবলে ভুল করছ! আসল সত্যিটা শেষে 😱",
  "Save করে রাখো, শেষের twist-টা আবার দেখতে ইচ্ছা করবে।",
  "AC নাকি ওয়াশিং মেশিন? এক শব্দে comment করো 👇",
  "এমন science গল্প পেতে follow করে রাখো!",
  "ফ্রিজ কীভাবে কাজ করে, fridge working principle Bangla, science explainer Bangla, engineering cartoon, how it works Bangla, refrigerator compressor condenser evaporator Bangla",
  "#ScienceBangla #HowItWorks #বিজ্ঞান #Engineering #BanglaScience #ScienceFacts #Cartoon #ViralReels #ReelsBangla",
].join("\n\n");

export function fmtTime(s: number, sep = ",") {
  const ms = Math.round((s % 1) * 1000);
  const total = Math.floor(s);
  const hh = String(Math.floor(total / 3600)).padStart(2, "0");
  const mm = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}${sep}${String(ms).padStart(3, "0")}`;
}

export function toSRT() {
  return LINES.map((l, i) => `${i + 1}\n${fmtTime(l.start)} --> ${fmtTime(l.end)}\n${l.text}\n`).join("\n");
}

export function narrationText() {
  return LINES.map((l) => `[${fmtTime(l.start, ".").slice(3, 8)}] ${l.text}`).join("\n");
}

// ---------------------------------------------------------------- cabin temperature (drives food + tint)
export function cabinTemp(t: number) {
  return segKf(t, [
    [0, 4], [3.0, 5], [6.8, 33], [10, 36], [12.8, 36], [14.4, 34], [22.4, 8], [24.8, 7], [30, 19], [34.5, 25],
    [44, 27], [49.5, 42], [52, 45], [58, 34], [62, 30], [73, 31], [76.5, 31], [78, 24], [84, 12], [86.2, 10],
    [88.6, 7], [90, 3], [92.5, -5], [94.8, -12], [96.5, -12], [100.2, 4], [103, 5.4], [106, 4.6], [130, 4],
  ]);
}
