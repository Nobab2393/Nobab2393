// Bangla text -> timed viseme units. Mouth follows the words, closes on M/B/P, rests between words.
export type Vis = 'M' | 'AA' | 'EE' | 'OO' | 'E' | 'O' | 'cons' | 'small' | 'rest';

export const VIS: Record<Vis, { open: number; wide: number }> = {
  rest: { open: 0, wide: 0.95 },
  M: { open: 0, wide: 0.8 },
  AA: { open: 1, wide: 1.05 },
  EE: { open: 0.32, wide: 1.5 },
  OO: { open: 0.55, wide: 0.5 },
  E: { open: 0.55, wide: 1.25 },
  O: { open: 0.75, wide: 0.78 },
  cons: { open: 0.24, wide: 0.95 },
  small: { open: 0.3, wide: 0.85 },
};

export interface Unit { t0: number; t1: number; vis: Vis }
export interface Word { text: string; t0: number; t1: number; key: boolean }
export interface Line { units: Unit[]; words: Word[]; start: number; end: number }

const INDEP: Record<number, Vis> = { 0x985: 'O', 0x986: 'AA', 0x987: 'EE', 0x988: 'EE', 0x989: 'OO', 0x98a: 'OO', 0x98b: 'EE', 0x98f: 'E', 0x990: 'AA', 0x993: 'OO', 0x994: 'OO' };
const SIGN: Record<number, Vis> = { 0x9be: 'AA', 0x9bf: 'EE', 0x9c0: 'EE', 0x9c1: 'OO', 0x9c2: 'OO', 0x9c3: 'EE', 0x9c7: 'E', 0x9c8: 'AA', 0x9cb: 'OO', 0x9cc: 'OO' };
const LABIAL = new Set([0x9aa, 0x9ab, 0x9ac, 0x9ad, 0x9ae]);
const isCons = (c: number) => (c >= 0x995 && c <= 0x9b9) || (c >= 0x9dc && c <= 0x9df) || c === 0x9ce;
const PUNCT = /[,.?!।'"‘’“”—…:;\-]/;

interface Raw { vis: Vis; w: number; wordIdx: number }

function wordUnits(word: string, wi: number): Raw[] {
  const out: Raw[] = [];
  const chars = Array.from(word);
  for (let i = 0; i < chars.length; i++) {
    const cp = chars[i].codePointAt(0)!;
    if (PUNCT.test(chars[i])) continue;
    if (INDEP[cp]) out.push({ vis: INDEP[cp], w: 1, wordIdx: wi });
    else if (SIGN[cp]) out.push({ vis: SIGN[cp], w: 1, wordIdx: wi });
    else if (cp === 0x982 || cp === 0x983 || cp === 0x981) out.push({ vis: 'small', w: 0.4, wordIdx: wi });
    else if (isCons(cp)) {
      out.push({ vis: LABIAL.has(cp) ? 'M' : 'cons', w: 0.5, wordIdx: wi });
      // inherent vowel unless a vowel sign / hasanta follows, or word-final
      let j = i + 1;
      while (j < chars.length && PUNCT.test(chars[j])) j++;
      if (j < chars.length) {
        const nx = chars[j].codePointAt(0)!;
        if (!SIGN[nx] && nx !== 0x9cd && !(nx === 0x9bc)) out.push({ vis: 'O', w: 0.6, wordIdx: wi });
      }
    } else if (/[a-zA-Z]/.test(chars[i])) {
      const l = chars[i].toLowerCase();
      out.push({ vis: l === 'a' ? 'AA' : l === 'e' ? 'E' : l === 'i' ? 'EE' : l === 'o' ? 'O' : l === 'u' ? 'OO' : 'cons', w: 0.6, wordIdx: wi });
    }
  }
  return out;
}

function trailPause(word: string): number {
  if (/(\.\.\.|…)['"’”]*$/.test(word)) return 4;
  if (/[?!।]['"’”]*$/.test(word)) return 3.2;
  if (/[,—]['"’”]*$/.test(word) || /—/.test(word)) return 2.2;
  return 0;
}

export function buildLine(raw: string, start: number, dur: number): Line {
  const tokens = raw.replace(/—/g, '— ').split(/\s+/).filter(Boolean);
  const words: { text: string; key: boolean }[] = [];
  const toks: Raw[] = [];
  tokens.forEach((tok) => {
    const key = tok.includes('*');
    const clean = tok.replace(/\*/g, '');
    if (!clean) return;
    const wi = words.length;
    words.push({ text: clean, key });
    const us = wordUnits(clean, wi);
    toks.push(...us);
    toks.push({ vis: 'rest', w: 0.3 + trailPause(clean), wordIdx: wi });
  });
  const total = toks.reduce((a, b) => a + b.w, 0) || 1;
  const k = dur / total;
  let t = start;
  const units: Unit[] = [];
  const wt0: number[] = [];
  const wt1: number[] = [];
  toks.forEach((u) => {
    const t1 = t + u.w * k;
    units.push({ t0: t, t1, vis: u.vis });
    if (wt0[u.wordIdx] === undefined && u.vis !== 'rest') wt0[u.wordIdx] = t;
    if (u.vis !== 'rest') wt1[u.wordIdx] = t1;
    t = t1;
  });
  const ws: Word[] = words.map((w, i) => ({ text: w.text, key: w.key, t0: wt0[i] ?? start, t1: wt1[i] ?? start }));
  return { units, words: ws, start, end: start + dur };
}

export function lineWeight(raw: string): number {
  const tokens = raw.replace(/—/g, '— ').split(/\s+/).filter(Boolean);
  let w = 0;
  tokens.forEach((tok) => {
    const clean = tok.replace(/\*/g, '');
    if (!clean) return;
    w += wordUnits(clean, 0).reduce((a, b) => a + b.w, 0) + 0.3 + trailPause(clean);
  });
  return w;
}

export function visAt(line: Line, t: number, hint: { i: number }): Vis | null {
  if (t < line.start || t > line.end) return null;
  let i = hint.i;
  if (i >= line.units.length || line.units[i].t0 > t) i = 0;
  while (i < line.units.length - 1 && line.units[i].t1 <= t) i++;
  hint.i = i;
  return line.units[i].vis;
}
