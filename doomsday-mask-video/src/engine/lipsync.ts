import { lerp, ss } from './types';

export type Viseme = 'closed' | 'small' | 'aa' | 'oo' | 'ee' | 'm';
export interface MouthShape { w: number; h: number; round: number }

export const SHAPES: Record<Viseme, MouthShape> = {
  closed: { w: 52, h: 0, round: 0 },
  m: { w: 46, h: 0, round: 0 },
  small: { w: 50, h: 12, round: 0.1 },
  aa: { w: 62, h: 40, round: 0 },
  oo: { w: 30, h: 28, round: 1 },
  ee: { w: 78, h: 14, round: 0 },
};

const VOWEL_IND: Record<string, Viseme> = {
  'অ': 'small', 'আ': 'aa', 'ই': 'ee', 'ঈ': 'ee', 'উ': 'oo', 'ঊ': 'oo', 'ঋ': 'ee',
  'এ': 'ee', 'ঐ': 'ee', 'ও': 'oo', 'ঔ': 'oo',
};
const VOWEL_SIGN: Record<string, Viseme> = {
  'া': 'aa', 'ি': 'ee', 'ী': 'ee', 'ু': 'oo', 'ূ': 'oo', 'ৃ': 'ee',
  'ে': 'ee', 'ৈ': 'ee', 'ো': 'oo', 'ৌ': 'oo',
};
const LABIAL = new Set(['প', 'ফ', 'ব', 'ভ', 'ম']);
const HASANTA = '্';
const SENT_END = new Set(['।', '?', '!', '…', '—', ',', ';', ':', '.', '‘', '’']);

const isCons = (c: string) => {
  const code = c.charCodeAt(0);
  return (code >= 0x0995 && code <= 0x09b9) || code === 0x09dc || code === 0x09dd || code === 0x09df || code === 0x09ce;
};

export interface Token { v: Viseme; lab: boolean; w: number; amp: number }

const cache = new Map<string, { tokens: Token[]; cum: number[]; total: number }>();

function hash(i: number) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Convert Bangla text into syllable-level mouth tokens (vowel decides the mouth shape, labials close the lips). */
export function buildTokens(textRaw: string) {
  const hit = cache.get(textRaw);
  if (hit) return hit;
  const text = textRaw.replace(/\*/g, '');
  const chars = Array.from(text);
  const tokens: Token[] = [];
  let pendLab = false;
  const push = (v: Viseme, lab: boolean, w: number) =>
    tokens.push({ v, lab, w, amp: 0.82 + hash(tokens.length + 1) * 0.36 });
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const n = chars[i + 1];
    if (isCons(c)) {
      const lab = LABIAL.has(c);
      if (n === HASANTA) { pendLab = pendLab || lab; i++; continue; }
      if (n && VOWEL_SIGN[n]) { pendLab = pendLab || lab; continue; }
      push('small', pendLab || lab, 0.9);
      pendLab = false;
    } else if (VOWEL_SIGN[c]) {
      push(VOWEL_SIGN[c], pendLab, VOWEL_SIGN[c] === 'aa' ? 1.2 : 1);
      pendLab = false;
    } else if (VOWEL_IND[c]) {
      push(VOWEL_IND[c], pendLab, VOWEL_IND[c] === 'aa' ? 1.2 : 1);
      pendLab = false;
    } else if (c === ' ') {
      push('closed', false, 0.45);
    } else if (SENT_END.has(c)) {
      push('closed', false, 2.2);
    } else if (/[0-9\u09e6-\u09ef]/.test(c)) {
      push('ee', false, 1);
    } else if (/[A-Za-z]/.test(c)) {
      push('small', false, 0.8);
    }
    // marks (ং ঁ ঃ ় etc.) are ignored
  }
  const cum: number[] = [];
  let total = 0;
  for (const t of tokens) { cum.push(total); total += t.w; }
  const out = { tokens, cum, total: Math.max(total, 0.001) };
  cache.set(textRaw, out);
  return out;
}

const mix = (a: MouthShape, b: MouthShape, k: number): MouthShape => ({
  w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), round: lerp(a.round, b.round, k),
});

export function mouthAt(text: string, u: number): MouthShape {
  const { tokens, cum, total } = buildTokens(text);
  if (!tokens.length) return SHAPES.closed;
  const pos = Math.min(0.9999, Math.max(0, u)) * total;
  let i = 0;
  for (let k = tokens.length - 1; k >= 0; k--) { if (cum[k] <= pos) { i = k; break; } }
  const tok = tokens[i];
  const f = (pos - cum[i]) / tok.w;
  const prev = i > 0 ? SHAPES[tokens[i - 1].v] : SHAPES.closed;
  const target = SHAPES[tok.v];
  let s: MouthShape;
  if (!tok.lab) s = mix(prev, target, ss(f / 0.4));
  else if (f < 0.3) s = mix(prev, SHAPES.m, ss(f / 0.2));
  else s = mix(SHAPES.m, target, ss((f - 0.3) / 0.3));
  return { w: s.w, h: s.h * tok.amp, round: s.round };
}
