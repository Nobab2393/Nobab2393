// Story script (Bangla), timing, lip-sync visemes and subtitle chunking.
// *word* = yellow key word in subtitles.

import type { Mouth } from "./rig";

export interface Line {
  id: string;
  actor: string; // who is speaking on screen
  t0: number;
  t1: number;
  text: string; // with *key word* markup
  rate?: number; // preferred TTS rate hint
  pitch?: number;
  volume?: number;
  amp?: number; // mouth amplitude (whisper < 1, shout > 1)
}

export const EPISODE_LINES: Line[] = [
  {
    id: "L1",
    actor: "host",
    t0: 0.7,
    t1: 4.9,
    text: "এক সেকেন্ডের জন্য *কল্পনা করো*—তুমি পুরো পৃথিবীর *সব বাঁশ* একাই কিনে নিলে!",
    pitch: 0.9,
    amp: 1,
  },
  {
    id: "L2",
    actor: "host",
    t0: 5.3,
    t1: 13.9,
    text: "তারপর সেই সব বাঁশ জোড়া দিয়ে তুমি এমন এক *দানবীয় টাওয়ার* বানালে—যেটা প্যারিসের আইফেল টাওয়ারের চেয়েও *তিন গুণ লম্বা* আর *দশ গুণ বেশি মোটা*! গোটা দুনিয়া হাঁ করে তাকিয়ে তোমার এই বাঁশের কীর্তি দেখছে।",
    pitch: 0.9,
    amp: 1.05,
  },
  {
    id: "L3",
    actor: "host",
    t0: 14.5,
    t1: 21.5,
    text: "এখন একটু *ঠান্ডা মাথায়* ভাবো... বিশ্ব কাঁপানো এই সুবিশাল, *ধারালো* বাঁশের টাওয়ারটা যদি পুরোটা *তোমার পেছন দিয়ে* ঢুকিয়ে দেওয়া হয়...",
    pitch: 0.6,
    amp: 0.85,
  },
  {
    id: "L4",
    actor: "host",
    t0: 22.2,
    t1: 28.2,
    text: "তাহলে তুমি শরীরে যে পরিমাণ *অসহ্য ব্যথা* পাবে না... ভাইরে ভাই, তার চেয়েও অনেক বেশি ব্যথা তোমার ওই *এক্স* তোমাকে একা ফেলে গিয়ে দিয়ে গেছে!",
    pitch: 1.0,
    amp: 1.15,
  },
  {
    id: "L5",
    actor: "host",
    t0: 28.8,
    t1: 31.4,
    text: "কথা সত্যি হলে *কমেন্টে* ওরে *মেনশন করো!*",
    pitch: 0.8,
    volume: 0.45,
    amp: 0.55,
  },
];

export const strip = (s: string) => s.replace(/\*/g, "");

// ---------- visemes ----------
const AA = "অআা";
const OO = "উঊুূওোৌঔ";
const EE = "ইঈিীএেৈঐ";
const CLOSED = "মবপভফ";
const PUNCT = ",।!?—…-.:;";

type V = { open: number; wide: number; round: number };
const V_AA: V = { open: 0.95, wide: 0.95, round: 0 };
const V_OO: V = { open: 0.5, wide: 0.8, round: 1 };
const V_EE: V = { open: 0.26, wide: 1.35, round: 0 };
const V_CL: V = { open: 0, wide: 1, round: 0 };
const V_SM: V = { open: 0.36, wide: 1, round: 0 };

function visemeOf(ch: string): V {
  if (AA.includes(ch)) return V_AA;
  if (OO.includes(ch)) return V_OO;
  if (EE.includes(ch)) return V_EE;
  if (CLOSED.includes(ch)) return V_CL;
  if (ch === " " || PUNCT.includes(ch)) return V_CL;
  return V_SM;
}
const weightOf = (ch: string) => (PUNCT.includes(ch) ? 4.5 : ch === " " ? 0.7 : 1);

const cache = new Map<string, { chars: string[]; cum: number[]; total: number }>();
function prep(line: Line) {
  let c = cache.get(line.id);
  if (!c) {
    const chars = Array.from(strip(line.text));
    const cum: number[] = [];
    let acc = 0;
    for (const ch of chars) {
      acc += weightOf(ch);
      cum.push(acc);
    }
    c = { chars, cum, total: acc };
    cache.set(line.id, c);
  }
  return c;
}

export function activeLine(lines: Line[], actor: string, t: number): Line | null {
  for (const l of lines) if (l.actor === actor && t >= l.t0 && t <= l.t1) return l;
  return null;
}

/** Mouth shape for a speaking character at global time t. */
export function lipSync(line: Line, t: number): Mouth {
  const { chars, cum, total } = prep(line);
  const prog = ((t - line.t0) / (line.t1 - line.t0)) * total;
  let i = 0;
  while (i < cum.length - 1 && cum[i] < prog) i++;
  const start = i === 0 ? 0 : cum[i - 1];
  const f = (prog - start) / (cum[i] - start || 1);
  const a = visemeOf(chars[i]);
  const b = visemeOf(chars[Math.min(chars.length - 1, i + 1)]);
  const k = f > 0.6 ? (f - 0.6) / 0.4 : 0;
  const amp = line.amp ?? 1;
  // mouth opens quickly then closes slightly at the end of each sound (jaw flap)
  const jaw = 0.78 + 0.22 * Math.sin(f * Math.PI);
  return {
    open: (a.open + (b.open - a.open) * k * 0.6) * amp * jaw,
    wide: a.wide + (b.wide - a.wide) * k,
    round: a.round + (b.round - a.round) * k,
  };
}

// ---------- subtitles ----------
export interface SubWord {
  w: string;
  hi: boolean;
}
export interface SubChunk {
  words: SubWord[];
  t0: number;
  t1: number;
}
const chunkCache = new Map<string, SubChunk[]>();
export function subtitleChunks(line: Line): SubChunk[] {
  const hit = chunkCache.get(line.id);
  if (hit) return hit;
  // tokenise with highlight state
  const words: SubWord[] = [];
  let hi = false;
  let cur = "";
  const flush = () => {
    if (cur) words.push({ w: cur, hi });
    cur = "";
  };
  for (const ch of Array.from(line.text)) {
    if (ch === "*") {
      flush();
      hi = !hi;
    } else if (ch === " ") flush();
    else cur += ch;
  }
  flush();
  // group into chunks (max ~4 words, break after punctuation)
  const groups: SubWord[][] = [];
  let g: SubWord[] = [];
  for (const w of words) {
    g.push(w);
    const endsPunct = /[!?।…]|\.\.\.$|—$/.test(w.w) || /,$/.test(w.w);
    if (g.length >= 4 || (endsPunct && g.length >= 2)) {
      groups.push(g);
      g = [];
    }
  }
  if (g.length) groups.push(g);
  // time by character weight
  const weights = groups.map((gr) => gr.reduce((a, w) => a + Array.from(w.w).reduce((s, ch) => s + weightOf(ch), 0.8), 0));
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  const out: SubChunk[] = groups.map((gr, i) => {
    const t0 = line.t0 + ((line.t1 - line.t0) * acc) / total;
    acc += weights[i];
    const t1 = line.t0 + ((line.t1 - line.t0) * acc) / total;
    return { words: gr, t0, t1 };
  });
  chunkCache.set(line.id, out);
  return out;
}

export function currentSubtitle(lines: Line[], t: number): SubChunk | null {
  for (const l of lines) {
    if (t >= l.t0 - 0.05 && t <= l.t1 + 0.35) {
      const ch = subtitleChunks(l);
      for (let i = 0; i < ch.length; i++) {
        const last = i === ch.length - 1;
        if (t >= ch[i].t0 - 0.03 && (t < ch[i].t1 || (last && t < ch[i].t1 + 0.35))) return ch[i];
      }
    }
  }
  return null;
}
