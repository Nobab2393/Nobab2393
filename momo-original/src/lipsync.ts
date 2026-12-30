// Bangla text -> mouth-shape (viseme) track. Mouth moves on every syllable, labials (প ফ ব ভ ম) close the lips, rests between sentences.
export interface Viseme { open: number; wide: number; round: number; teeth: number }
const R: Viseme = { open: 0, wide: 1, round: 0, teeth: 0 };
const SH = {
  rest: R,
  closed: { open: 0, wide: 0.92, round: 0, teeth: 0 },
  AA: { open: 1, wide: 1.08, round: 0, teeth: 0.25 },
  A: { open: 0.6, wide: 0.95, round: 0.25, teeth: 0.1 },
  EE: { open: 0.3, wide: 1.32, round: 0, teeth: 0.9 },
  E: { open: 0.58, wide: 1.15, round: 0, teeth: 0.45 },
  OO: { open: 0.3, wide: 0.5, round: 1, teeth: 0 },
  O: { open: 0.68, wide: 0.72, round: 0.85, teeth: 0 },
  AI: { open: 0.75, wide: 1.1, round: 0, teeth: 0.35 },
  S: { open: 0.14, wide: 1.1, round: 0, teeth: 1 },
  T: { open: 0.26, wide: 0.95, round: 0.1, teeth: 0.6 },
};
export const VISEMES = SH;
const VOWEL_IND: Record<string, keyof typeof SH> = { 'অ': 'A', 'আ': 'AA', 'ই': 'EE', 'ঈ': 'EE', 'উ': 'OO', 'ঊ': 'OO', 'ঋ': 'EE', 'এ': 'E', 'ঐ': 'AI', 'ও': 'O', 'ঔ': 'O' };
const VOWEL_SIGN: Record<string, keyof typeof SH> = { 'া': 'AA', 'ি': 'EE', 'ী': 'EE', 'ু': 'OO', 'ূ': 'OO', 'ৃ': 'EE', 'ে': 'E', 'ৈ': 'AI', 'ো': 'O', 'ৌ': 'O' };
const LABIAL = new Set(['প', 'ফ', 'ব', 'ভ', 'ম']);
const SIBIL = new Set(['স', 'শ', 'ষ', 'চ', 'ছ', 'জ', 'ঝ', 'য', 'য়', 'হ']);
const isCons = (ch: string) => (ch >= 'ক' && ch <= 'হ') || ch === 'ড়' || ch === 'ঢ়' || ch === 'য়' || ch === 'ৎ' || ch === '\u09DC' || ch === '\u09DD' || ch === '\u09DF';
const PAUSE_CH = new Set(['।', ',', '?', '!', '—', '.', '…', '"', '“', '”']);

interface Unit { v: Viseme; w: number }
export interface Track { starts: number[]; ends: number[]; units: Viseme[]; t0: number; t1: number }
const cache = new Map<string, Track>();

export function buildTrack(text: string, t0: number, t1: number): Track {
  const key = text + t0 + t1;
  const hit = cache.get(key);
  if (hit) return hit;
  const clean = text.replace(/\*/g, '');
  const chars = Array.from(clean);
  const units: Unit[] = [];
  const push = (v: Viseme, w: number) => units.push({ v, w });
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const nx = chars[i + 1] || ' ';
    if (ch === ' ') { push(SH.rest, 0.35); continue; }
    if (PAUSE_CH.has(ch)) { if (ch === '"' || ch === '“' || ch === '”') continue; push(SH.rest, ch === ',' ? 1.4 : 2.6); continue; }
    if (VOWEL_IND[ch]) { push(SH[VOWEL_IND[ch]], 1.1); continue; }
    if (isCons(ch)) {
      if (LABIAL.has(ch)) push(SH.closed, 0.55);
      else if (SIBIL.has(ch)) push(SH.S, 0.4);
      else push(SH.T, 0.38);
      if (nx === '্') { i++; continue; } // conjunct
      if (VOWEL_SIGN[nx]) { push(SH[VOWEL_SIGN[nx]], 1.05); i++; continue; }
      if (nx === 'ঁ' || nx === 'ং' || nx === 'ঃ') { push(SH.A, 0.9); continue; }
      const wordEnd = nx === ' ' || PAUSE_CH.has(nx) || i === chars.length - 1;
      if (!wordEnd) push(SH.A, 0.85); // inherent vowel
      continue;
    }
    if (ch === 'ং') push(SH.closed, 0.45);
  }
  const total = units.reduce((s, u) => s + u.w, 0) || 1;
  const D = t1 - t0;
  const starts: number[] = [], ends: number[] = [], vs: Viseme[] = [];
  let acc = t0;
  for (const u of units) {
    const d = (D * u.w) / total;
    starts.push(acc); ends.push(acc + d); vs.push(u.v);
    acc += d;
  }
  const tr = { starts, ends, units: vs, t0, t1 };
  cache.set(key, tr);
  return tr;
}

const mixV = (a: Viseme, b: Viseme, k: number): Viseme => ({
  open: a.open + (b.open - a.open) * k, wide: a.wide + (b.wide - a.wide) * k,
  round: a.round + (b.round - a.round) * k, teeth: a.teeth + (b.teeth - a.teeth) * k,
});
export function visemeAt(tr: Track, t: number): Viseme | null {
  if (t < tr.t0 - 0.05 || t > tr.t1 + 0.12) return null;
  const n = tr.units.length;
  if (!n) return null;
  let i = 0;
  // linear scan is fine (<=60 units)
  while (i < n - 1 && t >= tr.ends[i]) i++;
  const cur = tr.units[i];
  const prev = i > 0 ? tr.units[i - 1] : SH.rest;
  const len = Math.max(0.001, tr.ends[i] - tr.starts[i]);
  const k = Math.min(1, Math.max(0, (t - tr.starts[i]) / Math.min(len, 0.07)));
  let v = mixV(prev, cur, k * k * (3 - 2 * k));
  if (t > tr.t1) v = mixV(v, SH.rest, Math.min(1, (t - tr.t1) / 0.1));
  if (t < tr.t0) v = mixV(SH.rest, v, Math.max(0, 1 - (tr.t0 - t) / 0.05));
  return v;
}
/** returns number of syllable-ish units (used to pace TTS rate / babble) */
export function syllableCount(text: string) {
  const tr = buildTrack(text, 0, 1);
  return tr.units.filter((u) => u.open > 0.2).length;
}
