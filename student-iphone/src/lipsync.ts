// Text -> syllables -> mouth shapes (Bangla + a little Latin/digits)
export type Shape = "AA" | "OO" | "EE" | "O" | "E";
export interface Syl {
  shape: Shape;
  labial: boolean; // M/B/P/V sounds close the lips
  w: number; // weight (duration share)
  pause: boolean;
  ci: number; // char index in text
}

const CONS = /[\u0995-\u09B9\u09DC-\u09DF\u09CE]/;
const LABIAL = new Set(["ম", "ব", "প", "ভ", "m", "b", "p", "v", "M", "B", "P"]);
const SIGN: Record<string, Shape> = {
  "া": "AA",
  "ি": "EE",
  "ী": "EE",
  "ু": "OO",
  "ূ": "OO",
  "ৃ": "EE",
  "ে": "E",
  "ৈ": "E",
  "ো": "OO",
  "ৌ": "OO",
};
const INDEP: Record<string, Shape> = {
  "অ": "O",
  "আ": "AA",
  "ই": "EE",
  "ঈ": "EE",
  "উ": "OO",
  "ঊ": "OO",
  "ঋ": "EE",
  "এ": "E",
  "ঐ": "E",
  "ও": "OO",
  "ঔ": "OO",
};
const LATIN_V: Record<string, Shape> = { a: "AA", e: "E", i: "EE", o: "OO", u: "OO", A: "AA", E: "E", I: "EE", O: "OO", U: "OO" };

export const SHAPES: Record<Shape, { open: number; wide: number; round: number }> = {
  AA: { open: 0.95, wide: 0.45, round: 0 },
  OO: { open: 0.5, wide: 0, round: 1 },
  EE: { open: 0.3, wide: 1, round: 0 },
  E: { open: 0.55, wide: 0.75, round: 0 },
  O: { open: 0.6, wide: 0.15, round: 0.45 },
};

export function buildSyllables(text: string): Syl[] {
  const out: Syl[] = [];
  let pend: { lab: boolean; ci: number } | null = null;
  let halant = false;
  let digit = 0;
  const emit = (shape: Shape, lab: boolean, ci: number) => out.push({ shape, labial: lab, w: 1, pause: false, ci });
  const flush = () => {
    if (pend) emit("O", pend.lab, pend.ci);
    pend = null;
    halant = false;
  };
  let idx = 0;
  for (const ch of Array.from(text)) {
    const ci = idx;
    idx += ch.length;
    if (CONS.test(ch)) {
      if (pend && !halant) emit("O", pend.lab, pend.ci);
      if (pend && halant) {
        pend.lab = pend.lab || LABIAL.has(ch);
      } else pend = { lab: LABIAL.has(ch), ci };
      halant = false;
    } else if (ch === "্") {
      halant = true;
    } else if (SIGN[ch]) {
      emit(SIGN[ch], pend ? pend.lab : false, pend ? pend.ci : ci);
      pend = null;
      halant = false;
    } else if (INDEP[ch]) {
      flush();
      emit(INDEP[ch], false, ci);
    } else if (LATIN_V[ch]) {
      emit(LATIN_V[ch], false, ci);
    } else if (/[a-zA-Z]/.test(ch)) {
      if (LABIAL.has(ch)) {
        flush();
        pend = { lab: true, ci };
      }
    } else if (/[\u09E6-\u09EF0-9]/.test(ch)) {
      flush();
      emit(digit++ % 2 ? "EE" : "AA", false, ci);
    } else if (/[ংঃঁ]/.test(ch)) {
      // nasal: skip
    } else if (/[,;]/.test(ch)) {
      flush();
      out.push({ shape: "O", labial: false, w: 0.55, pause: true, ci });
    } else if (/[!?।—.]/.test(ch)) {
      flush();
      out.push({ shape: "O", labial: false, w: 0.9, pause: true, ci });
    } else if (/\s/.test(ch)) {
      flush();
    }
  }
  flush();
  return out;
}

export interface TimedSyl extends Syl {
  t0: number;
  t1: number;
}

export function timeSyllables(sy: Syl[], t0: number, t1: number): TimedSyl[] {
  const total = sy.reduce((a, s) => a + s.w, 0) || 1;
  let acc = 0;
  return sy.map((s) => {
    const a = t0 + ((t1 - t0) * acc) / total;
    acc += s.w;
    const b = t0 + ((t1 - t0) * acc) / total;
    return { ...s, t0: a, t1: b };
  });
}

export interface Mouth {
  open: number;
  wide: number;
  round: number;
  speaking: boolean;
}

export function mouthAt(sy: TimedSyl[], t: number): Mouth {
  const none = { open: 0, wide: 0, round: 0, speaking: false };
  if (!sy.length || t < sy[0].t0 || t > sy[sy.length - 1].t1) return none;
  let lo = 0;
  let hi = sy.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sy[mid].t1 < t) lo = mid + 1;
    else hi = mid;
  }
  const s = sy[lo];
  if (s.pause) return { open: 0, wide: 0, round: 0, speaking: true };
  const p = (t - s.t0) / Math.max(1e-4, s.t1 - s.t0);
  const sh = SHAPES[s.shape];
  let env = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, p))), 0.6);
  if (s.labial) {
    const k = Math.min(1, Math.max(0, (p - 0.3) / 0.35));
    env *= k * k * (3 - 2 * k);
  } else env = 0.18 + 0.82 * env;
  return { open: sh.open * env, wide: sh.wide * (0.4 + 0.6 * env), round: sh.round * env, speaking: true };
}
