// Bangla text -> viseme (mouth shape) timeline. The mouth follows the real syllables of each line:
// M/B/P/Bh close the lips, aa opens wide, oo/o round the lips, ee stretches, etc.
import { clamp, smooth } from "./util";

export type VisemeId = "rest" | "M" | "C" | "S" | "AA" | "A0" | "E" | "I" | "O" | "U";
export interface VShape {
  open: number;
  w: number;
  teeth: number;
  press: number;
  fmt: [number, number]; // formants F1/F2 for the synth voice
}
export const VIS: Record<VisemeId, VShape> = {
  rest: { open: 0, w: 0, teeth: 0, press: 0, fmt: [300, 1200] },
  M: { open: 0, w: -0.1, teeth: 0, press: 1, fmt: [250, 900] },
  C: { open: 0.2, w: 0.05, teeth: 0.2, press: 0, fmt: [420, 1500] },
  S: { open: 0.16, w: 0.45, teeth: 1, press: 0, fmt: [380, 2100] },
  AA: { open: 1, w: 0.15, teeth: 0.35, press: 0, fmt: [800, 1300] },
  A0: { open: 0.55, w: -0.1, teeth: 0.2, press: 0, fmt: [620, 1050] },
  E: { open: 0.6, w: 0.65, teeth: 0.7, press: 0, fmt: [520, 1900] },
  I: { open: 0.28, w: 0.95, teeth: 0.9, press: 0, fmt: [300, 2300] },
  O: { open: 0.62, w: -0.75, teeth: 0.1, press: 0, fmt: [500, 850] },
  U: { open: 0.3, w: -1, teeth: 0, press: 0, fmt: [320, 750] },
};

export interface VTok {
  v: VisemeId;
  t0: number; // seconds from line start
  t1: number;
  vowel: boolean;
  word: number;
}

const LABIAL = new Set(["প", "ফ", "ব", "ভ", "ম"]);
const SIBIL = new Set(["চ", "ছ", "জ", "ঝ", "শ", "ষ", "স", "ঞ", "য"]);
const isCons = (c: string) => {
  const n = c.charCodeAt(0);
  return (n >= 0x0995 && n <= 0x09b9) || n === 0x09dc || n === 0x09dd || n === 0x09df || n === 0x09ce;
};
const INDEP: Record<string, VisemeId> = {
  অ: "A0", আ: "AA", ই: "I", ঈ: "I", উ: "U", ঊ: "U", ঋ: "I", এ: "E", ঐ: "E", ও: "O", ঔ: "O",
};
const SIGN: Record<string, VisemeId> = {
  "া": "AA", "ি": "I", "ী": "I", "ু": "U", "ূ": "U", "ৃ": "I", "ে": "E", "ৈ": "E", "ো": "O", "ৌ": "O",
};
const VIRAMA = "্";

interface Raw {
  v: VisemeId;
  wt: number;
  vowel: boolean;
  word: number;
}

export function visemize(text: string, dur: number): VTok[] {
  const raw: Raw[] = [];
  let word = 0;
  const chars = Array.from(text);
  const n = chars.length;
  const wordEnd = (i: number) => i >= n || /[\s,.!?।…\-–—]/.test(chars[i]);
  for (let i = 0; i < n; i++) {
    const ch = chars[i];
    if (isCons(ch)) {
      // consonant cluster
      let cls: VisemeId = LABIAL.has(ch) ? "M" : SIBIL.has(ch) ? "S" : "C";
      let j = i + 1;
      while (j < n && (chars[j] === "়" || chars[j] === "ঁ")) j++;
      while (j + 1 < n && chars[j] === VIRAMA && isCons(chars[j + 1])) {
        const c2 = chars[j + 1];
        if (LABIAL.has(c2)) cls = "M";
        j += 2;
        while (j < n && chars[j] === "়") j++;
      }
      raw.push({ v: cls, wt: cls === "M" ? 0.5 : 0.42, vowel: false, word });
      if (j < n && SIGN[chars[j]]) {
        raw.push({ v: SIGN[chars[j]], wt: 1.0, vowel: true, word });
        j++;
      } else if (j < n && chars[j] === VIRAMA) {
        j++; // dead consonant
      } else if (!wordEnd(j) || /[ংঃঁ]/.test(chars[j] ?? "")) {
        if (!wordEnd(j)) raw.push({ v: "A0", wt: 0.7, vowel: true, word });
      }
      i = j - 1;
    } else if (INDEP[ch]) {
      raw.push({ v: INDEP[ch], wt: 1.0, vowel: true, word });
    } else if (ch === "ং" || ch === "ঃ" || ch === "ঁ") {
      raw.push({ v: "C", wt: 0.35, vowel: false, word });
    } else if (/\s/.test(ch)) {
      word++;
      raw.push({ v: "rest", wt: 0.16, vowel: false, word });
    } else if (/[,]/.test(ch)) {
      raw.push({ v: "rest", wt: 1.1, vowel: false, word });
    } else if (/[.!?।…]/.test(ch)) {
      raw.push({ v: "rest", wt: ch === "…" || ch === "." ? 1.6 : 0.5, vowel: false, word });
    }
  }
  const total = raw.reduce((s, r) => s + r.wt, 0) || 1;
  const out: VTok[] = [];
  let t = 0;
  for (const r of raw) {
    const d = (r.wt / total) * dur;
    out.push({ v: r.v, t0: t, t1: t + d, vowel: r.vowel, word: r.word });
    t += d;
  }
  return out;
}

export interface MouthState {
  open: number;
  w: number;
  teeth: number;
  press: number;
  speaking: boolean;
}

/** coarticulated mouth shape at local line time `lt` */
export function mouthAt(toks: VTok[], lt: number): MouthState {
  if (!toks.length || lt < -0.05) return { open: 0, w: 0, teeth: 0, press: 0, speaking: false };
  let idx = -1;
  for (let i = 0; i < toks.length; i++) {
    if (lt >= toks[i].t0 && lt < toks[i].t1) {
      idx = i;
      break;
    }
  }
  if (idx < 0) return { open: 0, w: 0, teeth: 0, press: 0, speaking: false };
  const cur = toks[idx];
  const prev = toks[idx - 1];
  const A = VIS[cur.v];
  const P = prev ? VIS[prev.v] : VIS.rest;
  const u = clamp((lt - cur.t0) / Math.max(0.001, cur.t1 - cur.t0));
  const k = smooth(clamp(u / 0.55));
  // a little overshoot->settle on vowels so the jaw feels alive
  const bump = cur.vowel ? 1 + 0.12 * Math.sin(u * Math.PI) : 1;
  return {
    open: (P.open + (A.open - P.open) * k) * bump,
    w: P.w + (A.w - P.w) * k,
    teeth: P.teeth + (A.teeth - P.teeth) * k,
    press: P.press + (A.press - P.press) * k,
    speaking: true,
  };
}
