// Bangla text -> mouth shapes (visemes). The mouth follows the WORDS, not random noise.
import { clamp, lerp, sm } from './util';

export interface Viseme { open: number; round: number; wide: number }
export interface Unit { t0: number; t1: number; v: Viseme; ci: number; kind: 'v' | 'c' | 'p' | 's' | 'pause'; vow?: string }

const V: Record<string, Viseme> = {
  A: { open: 1, round: 0, wide: 0.15 },     // আ  wide open (AA)
  O: { open: 0.7, round: 0.65, wide: 0 },   // ও  round-ish
  U: { open: 0.3, round: 1, wide: 0 },      // উ  OO
  E: { open: 0.55, round: 0, wide: 0.7 },   // এ
  I: { open: 0.26, round: 0, wide: 1 },     // ই  EE stretched
  a: { open: 0.5, round: 0.3, wide: 0 },    // implicit অ
  C: { open: 0.2, round: 0, wide: 0.1 },    // consonant
  M: { open: 0, round: 0.1, wide: 0 },      // ম ব প ভ  -> lips CLOSED
  N: { open: 0.18, round: 0.1, wide: 0 },
  R: { open: 0, round: 0, wide: 0 },
};
const INDEP: Record<string, string> = { 'অ': 'a', 'আ': 'A', 'ই': 'I', 'ঈ': 'I', 'উ': 'U', 'ঊ': 'U', 'ঋ': 'I', 'এ': 'E', 'ঐ': 'E', 'ও': 'O', 'ঔ': 'O' };
const SIGN: Record<string, string> = { 'া': 'A', 'ি': 'I', 'ী': 'I', 'ু': 'U', 'ূ': 'U', 'ৃ': 'I', 'ে': 'E', 'ৈ': 'E', 'ো': 'O', 'ৌ': 'O' };
const LAB = 'পফবভম';
const isCons = (c: string) => { const n = c.charCodeAt(0); return (n >= 0x0995 && n <= 0x09b9) || n === 0x09dc || n === 0x09dd || n === 0x09df || n === 0x09ce; };
const isPunct = (c: string) => '।,?!—-…;:.'.includes(c);

export function buildUnits(text: string, t0: number, t1: number): Unit[] {
  const ch = Array.from(text);
  const raw: { v: Viseme; w: number; ci: number; kind: Unit['kind']; vow?: string }[] = [];
  const n = ch.length;
  for (let i = 0; i < n; i++) {
    const c = ch[i];
    if (INDEP[c]) raw.push({ v: V[INDEP[c]], w: 1, ci: i, kind: 'v', vow: INDEP[c] });
    else if (SIGN[c]) raw.push({ v: V[SIGN[c]], w: 1, ci: i, kind: 'v', vow: SIGN[c] });
    else if (isCons(c)) {
      const lab = LAB.includes(c);
      raw.push({ v: lab ? V.M : V.C, w: lab ? 0.6 : 0.42, ci: i, kind: lab ? 'p' : 'c' });
      let j = i + 1;
      if (ch[j] === '়') { j++; i++; }
      const nx = ch[j];
      if (nx === '্') { i = j; }
      else if (nx && (isCons(nx) || INDEP[nx])) raw.push({ v: V.a, w: 0.5, ci: i, kind: 'v', vow: 'a' });
    } else if (c === 'ং' || c === 'ঁ' || c === 'ঃ') raw.push({ v: V.N, w: 0.5, ci: i, kind: 'c' });
    else if (c === ' ') raw.push({ v: V.R, w: 0.22, ci: i, kind: 's' });
    else if (isPunct(c)) raw.push({ v: V.R, w: c === '…' ? 1.7 : 0.95, ci: i, kind: 'pause' });
  }
  // co-articulation: consonants lean toward the following vowel
  for (let k = 0; k < raw.length - 1; k++) {
    const r = raw[k], nx = raw[k + 1];
    if ((r.kind === 'c' || r.kind === 'p') && nx.kind === 'v') {
      r.v = { open: r.kind === 'p' ? 0 : Math.max(r.v.open, nx.v.open * 0.45), round: nx.v.round * 0.6, wide: nx.v.wide * 0.6 };
    }
  }
  const tot = raw.reduce((a, r) => a + r.w, 0) || 1;
  let acc = t0;
  return raw.map((r) => {
    const d = (r.w / tot) * (t1 - t0);
    const u: Unit = { t0: acc, t1: acc + d, v: r.v, ci: r.ci, kind: r.kind, vow: r.vow };
    acc += d;
    return u;
  });
}

const REST: Viseme = { open: 0, round: 0, wide: 0 };
export function visemeAt(units: Unit[], t: number): Viseme {
  if (!units.length || t < units[0].t0 || t > units[units.length - 1].t1) return REST;
  let lo = 0, hi = units.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (units[mid].t0 <= t) lo = mid; else hi = mid - 1; }
  const u = units[lo];
  const prev = lo > 0 ? units[lo - 1].v : REST;
  const k = clamp((t - u.t0) / Math.max(0.001, u.t1 - u.t0));
  const s = k < 0.4 ? sm(k / 0.4) : 1;
  return { open: lerp(prev.open, u.v.open, s), round: lerp(prev.round, u.v.round, s), wide: lerp(prev.wide, u.v.wide, s) };
}

// ---------- subtitle / line model
export interface Chunk { t0: number; t1: number; words: { w: string; key: boolean }[] }
export interface Line {
  speaker: string; t0: number; t1: number; text: string; units: Unit[]; chunks: Chunk[]; rate: number;
}
/** src markup: '|' = subtitle chunk break, {{key}} = yellow key words */
export function buildLine(speaker: string, t0: number, t1: number, src: string): Line {
  let text = '';
  const breaks: number[] = [];
  const keys: [number, number][] = [];
  let ks = -1;
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '|') { breaks.push(text.length); continue; }
    if (src[i] === '{' && src[i + 1] === '{') { ks = text.length; i++; continue; }
    if (src[i] === '}' && src[i + 1] === '}') { keys.push([ks, text.length]); i++; continue; }
    text += src[i];
  }
  const units = buildUnits(text, t0 + 0.12, t1 - 0.1);
  const timeAt = (ci: number) => { for (const u of units) if (u.ci >= ci) return u.t0; return t1; };
  const bounds = [0, ...breaks, text.length];
  const chunks: Chunk[] = [];
  for (let b = 0; b < bounds.length - 1; b++) {
    const a = bounds[b], z = bounds[b + 1];
    const seg = text.slice(a, z);
    const words: Chunk['words'] = [];
    let pos = a;
    for (const w of seg.split(' ')) {
      if (w) words.push({ w, key: keys.some(([ka, kb]) => pos >= ka && pos < kb) });
      pos += w.length + 1;
    }
    chunks.push({ t0: b === 0 ? t0 : timeAt(a), t1: b === bounds.length - 2 ? t1 + 0.25 : timeAt(z), words });
  }
  const rate = Math.max(0.9, Math.min(1.75, text.length / ((t1 - t0) * 12)));
  return { speaker, t0, t1, text, units, chunks, rate };
}
