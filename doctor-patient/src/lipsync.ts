import { VIS, Vis } from './face';
import { clamp, sstep, lerp } from './gfx';

// Text → viseme sequence (Bangla + Latin). Lip sync is ONLY ever driven by a character's own dialogue text.
export interface VSeg { v: string; w: number }

const BN_VOWEL: Record<string, string> = { 'অ': 'A', 'আ': 'AA', 'ই': 'EE', 'ঈ': 'EE', 'উ': 'OO', 'ঊ': 'OO', 'ঋ': 'EE', 'এ': 'E', 'ঐ': 'E', 'ও': 'O', 'ঔ': 'O' };
const BN_SIGN: Record<string, string> = { 'া': 'AA', 'ি': 'EE', 'ী': 'EE', 'ু': 'OO', 'ূ': 'OO', 'ৃ': 'EE', 'ে': 'E', 'ৈ': 'E', 'ো': 'O', 'ৌ': 'O' };
const M = 'পফবভম';
const T = 'তথদধনলরডঢড়ঢ়টঠণৎ';
const K = 'কখগঘঙহ';
const S = 'চছজঝঞশষসযয়';
const isBnCons = (ch: string) => /[\u0995-\u09B9\u09DC\u09DD\u09DF\u09CE]/.test(ch);
const consViseme = (ch: string) => (M.includes(ch) ? 'M' : T.includes(ch) ? 'T' : K.includes(ch) ? 'K' : S.includes(ch) ? 'S' : 'K');

export function buildVisemes(text: string): VSeg[] {
  const out: VSeg[] = [];
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const nx = chars[i + 1] ?? ' ';
    if (BN_VOWEL[ch]) out.push({ v: BN_VOWEL[ch], w: 1 });
    else if (isBnCons(ch)) {
      const v = consViseme(ch);
      if (nx === '্') { out.push({ v, w: 0.3 }); i++; continue; }
      out.push({ v, w: v === 'M' ? 0.55 : 0.42 });
      if (BN_SIGN[nx]) { out.push({ v: BN_SIGN[nx], w: 1 }); i++; }
      else if (nx === 'ং' || nx === 'ঁ') { out.push({ v: 'A', w: 0.6 }); i++; }
      else if (/[\u0995-\u09B9\u09DC\u09DD\u09DF]/.test(nx)) out.push({ v: 'A', w: 0.55 });
      // word-final consonant: schwa deleted, nothing added
    } else if (/[a-zA-Z]/.test(ch)) {
      const c = ch.toLowerCase();
      if ('a'.includes(c)) out.push({ v: 'AA', w: 0.9 });
      else if ('e'.includes(c)) out.push({ v: 'E', w: 0.8 });
      else if ('i'.includes(c)) out.push({ v: 'EE', w: 0.8 });
      else if ('o'.includes(c)) out.push({ v: 'O', w: 0.9 });
      else if ('u'.includes(c)) out.push({ v: 'OO', w: 0.8 });
      else if ('bmp'.includes(c)) out.push({ v: 'M', w: 0.5 });
      else if ('fv'.includes(c)) out.push({ v: 'F', w: 0.5 });
      else if ('szcjxq'.includes(c)) out.push({ v: 'S', w: 0.45 });
      else if ('tdnlr'.includes(c)) out.push({ v: 'T', w: 0.45 });
      else out.push({ v: 'K', w: 0.45 });
    } else if (ch === ' ') out.push({ v: 'X', w: 0.3 });
    else if (',;'.includes(ch)) out.push({ v: 'X', w: 0.8 });
    else if ('।.?!'.includes(ch)) out.push({ v: 'X', w: 1.2 });
    else if ('—-…'.includes(ch)) out.push({ v: 'X', w: 0.9 });
  }
  return out;
}

const cache = new Map<string, { segs: VSeg[]; cum: number[]; total: number }>();
function prep(text: string) {
  let c = cache.get(text);
  if (!c) {
    const segs = buildVisemes(text);
    const cum: number[] = [];
    let a = 0;
    for (const s of segs) { cum.push(a); a += s.w; }
    c = { segs, cum, total: a || 1 };
    cache.set(text, c);
  }
  return c;
}
const lerpVis = (a: Vis, b: Vis, t: number): Vis => ({
  mo: lerp(a.mo, b.mo, t), mw: lerp(a.mw, b.mw, t), mr: lerp(a.mr, b.mr, t), teeth: lerp(a.teeth, b.teeth, t), tongue: lerp(a.tongue, b.tongue, t), mpress: lerp(a.mpress, b.mpress, t),
});
/** viseme shape at normalised progress u (0..1) through the spoken text */
export function visemeAt(text: string, u: number): Vis {
  const c = prep(text);
  const p = clamp(u, 0, 0.9999) * c.total;
  let i = 0;
  // binary search
  let lo = 0, hi = c.cum.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (c.cum[m] <= p) lo = m; else hi = m - 1; }
  i = lo;
  const seg = c.segs[i];
  const prev = c.segs[Math.max(0, i - 1)];
  const f = (p - c.cum[i]) / seg.w;
  const cur = VIS[seg.v] ?? VIS.X;
  const pv = VIS[prev.v] ?? VIS.X;
  const k = sstep(clamp(f * 2.4, 0, 1));
  const base = lerpVis(pv, cur, k);
  // consonant / vowel articulate quickly then relax towards the next shape
  const nxt = c.segs[Math.min(c.segs.length - 1, i + 1)];
  const nv = VIS[nxt.v] ?? VIS.X;
  return lerpVis(base, nv, sstep(clamp((f - 0.7) / 0.3, 0, 1)) * 0.35);
}

/** rough syllable count for pacing (Bangla + English): vowels + non-final inherent-vowel consonants */
export function syllables(text: string) {
  let n = 0;
  const chars = Array.from(text);
  const isCons = (c: string) => /[\u0995-\u09B9\u09DC\u09DD\u09DF]/.test(c);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (BN_VOWEL[ch] || BN_SIGN[ch]) n++;
    else if (isCons(ch)) {
      const nx = chars[i + 1] ?? ' ';
      if (nx === '্' || BN_SIGN[nx]) continue; // cluster / vowel sign counted separately
      const wordFinal = !isCons(nx) && !BN_VOWEL[nx] && nx !== 'ং' && nx !== 'ঁ';
      if (!wordFinal) n++;
    }
  }
  const en = text.match(/[a-zA-Z]+/g) || [];
  for (const w of en) n += Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) || []).length);
  return n;
}
export function estSpeech(text: string) {
  const syl = syllables(text);
  const pauses = (text.match(/[,।?!—…]/g) || []).length;
  return syl / 7.4 + pauses * 0.1;
}
