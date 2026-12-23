// Bangla text → mouth-shape (viseme) track. Mouth moves on every syllable, closes on M/B/P/Bh/F,
// rests on punctuation. Times are normalised 0..1 across the spoken line.

export type Viseme = "rest" | "MBP" | "AA" | "OO" | "EE" | "SM";

export const VISEME_SHAPE: Record<Viseme, { w: number; h: number }> = {
  rest: { w: 58, h: 0 },
  MBP: { w: 54, h: 0 },
  AA: { w: 76, h: 60 },
  OO: { w: 36, h: 42 },
  EE: { w: 94, h: 20 },
  SM: { w: 54, h: 24 },
};

export interface Seg {
  v: Viseme;
  t0: number;
  t1: number;
}

export interface LipTrack {
  segs: Seg[];
  wordStart: number[]; // fraction at which each word begins
  words: string[];
}

const AA = new Set(["আ", "া"]);
const OO = new Set(["ও", "ো", "ৌ", "উ", "ু", "ঊ", "ূ", "ঔ", "অ"]);
const EE = new Set(["ই", "ি", "ঈ", "ী", "এ", "ে", "ঐ", "ৈ", "ঋ", "ৃ"]);
const MBP = new Set(["ম", "ব", "প", "ভ", "ফ"]);
const PUNCT_LONG = new Set(["!", "?", "।", ".", "…"]);
const PUNCT_SHORT = new Set([","]);

function isConsonant(ch: string) {
  const c = ch.charCodeAt(0);
  return (c >= 0x0995 && c <= 0x09b9) || c === 0x09dc || c === 0x09dd || c === 0x09df || c === 0x09ce;
}
function isMatra(ch: string) {
  return AA.has(ch) || OO.has(ch) || EE.has(ch);
}

export function buildLipTrack(text: string): LipTrack {
  const words = text.split(/\s+/).filter(Boolean);
  const toks: { v: Viseme; wt: number; word: number }[] = [];
  const wordFirstTok: number[] = [];
  words.forEach((word, wi) => {
    wordFirstTok[wi] = toks.length;
    const chars = Array.from(word);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const next = chars[i + 1];
      if (PUNCT_LONG.has(ch)) {
        toks.push({ v: "rest", wt: 2.2, word: wi });
      } else if (PUNCT_SHORT.has(ch)) {
        toks.push({ v: "rest", wt: 1.2, word: wi });
      } else if (ch === "ঁ" || ch === "ং" || ch === "ঃ" || ch === "্" || ch === "-") {
        continue;
      } else if (isConsonant(ch)) {
        if (next === "্") continue; // conjunct, merged with next consonant
        const hasVowel = next !== undefined && isMatra(next);
        if (MBP.has(ch)) toks.push({ v: "MBP", wt: 0.8, word: wi });
        else toks.push({ v: "SM", wt: hasVowel ? 0.35 : 0.8, word: wi });
      } else if (AA.has(ch)) {
        toks.push({ v: "AA", wt: 1.6, word: wi });
      } else if (OO.has(ch)) {
        toks.push({ v: ch === "অ" ? "SM" : "OO", wt: 1.3, word: wi });
      } else if (EE.has(ch)) {
        toks.push({ v: "EE", wt: 1.3, word: wi });
      }
    }
    // short closed-lip beat between words (mouth rests briefly, never frozen)
    toks.push({ v: "MBP", wt: 0.25, word: wi });
  });

  // merge consecutive identical visemes
  const merged: { v: Viseme; wt: number; word: number }[] = [];
  const firstIdxMap: number[] = [];
  toks.forEach((t, idx) => {
    const last = merged[merged.length - 1];
    if (last && last.v === t.v && t.v === "rest") {
      last.wt += t.wt;
    } else {
      merged.push({ ...t });
    }
    wordFirstTok.forEach((f, wi) => {
      if (f === idx) firstIdxMap[wi] = merged.length - 1;
    });
  });
  const total = merged.reduce((a, b) => a + b.wt, 0) || 1;
  const segs: Seg[] = [];
  const starts: number[] = [];
  let acc = 0;
  merged.forEach((m, i) => {
    const t0 = acc / total;
    acc += m.wt;
    segs.push({ v: m.v, t0, t1: acc / total });
    starts[i] = t0;
  });
  const wordStart = words.map((_, wi) => (firstIdxMap[wi] !== undefined ? starts[firstIdxMap[wi]] : 0));
  return { segs, wordStart, words };
}

export function visemeAt(track: LipTrack, p: number): Viseme {
  const segs = track.segs;
  for (let i = 0; i < segs.length; i++) {
    if (p >= segs[i].t0 && p < segs[i].t1) return segs[i].v;
  }
  return "rest";
}

export function wordAt(track: LipTrack, p: number): number {
  let idx = 0;
  for (let i = 0; i < track.wordStart.length; i++) {
    if (track.wordStart[i] <= p + 1e-6) idx = i;
  }
  return idx;
}
