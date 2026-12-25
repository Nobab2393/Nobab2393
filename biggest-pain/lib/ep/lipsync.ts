/* Bangla text -> mouth shapes (visemes) laid out across a time window */

export type Seg = { t0: number; t1: number; open: number; wide: number; kind: 'v' | 'c' | 'p' | 'l'; vowel?: 'AA' | 'OO' | 'EE' | 'XX' };

const AA = new Set(['আ', 'া']);
const OO = new Set(['ও', 'ো', 'ৌ', 'উ', 'ু', 'ূ', 'ঊ', 'ঔ', 'অ']);
const EE = new Set(['ই', 'ি', 'ী', 'এ', 'ে', 'ৈ', 'ঈ', 'ঐ']);
const LAB = new Set(['ম', 'ব', 'প', 'ভ', 'ফ']);
const NASAL = new Set(['ং', 'ঁ', 'ঃ']);

function isConsonant(ch: string) {
  const code = ch.charCodeAt(0);
  return (code >= 0x0995 && code <= 0x09b9) || code === 0x09ce || code === 0x09dc || code === 0x09dd || code === 0x09df;
}

export function buildVisemes(text: string, start: number, end: number): Seg[] {
  const chars = Array.from(text);
  type Raw = { w: number; open: number; wide: number; kind: Seg['kind']; vowel?: Seg['vowel'] };
  const raw: Raw[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];
    if (AA.has(ch)) raw.push({ w: 1.5, open: 0.9, wide: 0.15, kind: 'v', vowel: 'AA' });
    else if (OO.has(ch)) raw.push({ w: 1.4, open: 0.5, wide: -0.95, kind: 'v', vowel: 'OO' });
    else if (EE.has(ch)) raw.push({ w: 1.3, open: 0.34, wide: 0.95, kind: 'v', vowel: 'EE' });
    else if (LAB.has(ch)) raw.push({ w: 0.55, open: 0, wide: 0, kind: 'l' });
    else if (isConsonant(ch)) {
      const conj = next === '্';
      raw.push({ w: conj ? 0.3 : 0.6, open: 0.2, wide: 0.1, kind: 'c' });
      const nv = next && (AA.has(next) || OO.has(next) || EE.has(next));
      if (!conj && !nv && next !== '্') raw.push({ w: 0.7, open: 0.42, wide: -0.35, kind: 'v', vowel: 'XX' }); // inherent "o"
    } else if (NASAL.has(ch)) raw.push({ w: 0.4, open: 0.15, wide: -0.2, kind: 'c' });
    else if (ch === ' ') raw.push({ w: 0.3, open: 0.04, wide: 0, kind: 'p' });
    else if (ch === '.' || ch === '…') raw.push({ w: 1.3, open: 0, wide: 0, kind: 'p' });
    else if (ch === '?' || ch === '!' || ch === '।') raw.push({ w: 2.6, open: 0, wide: 0, kind: 'p' });
    else if (ch === ',' || ch === '—' || ch === '-') raw.push({ w: 1.8, open: 0, wide: 0, kind: 'p' });
  }
  const total = raw.reduce((a, r) => a + r.w, 0) || 1;
  const k = (end - start) / total;
  const segs: Seg[] = [];
  let t = start;
  raw.forEach((r, i) => {
    const jitter = 0.86 + 0.28 * (Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1);
    segs.push({ t0: t, t1: t + r.w * k, open: r.open * (r.kind === 'v' ? jitter : 1), wide: r.wide, kind: r.kind, vowel: r.vowel });
    t += r.w * k;
  });
  return segs;
}

const sm = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };

export function mouthAt(segs: Seg[], t: number): { open: number; wide: number } | null {
  if (!segs.length || t < segs[0].t0 || t > segs[segs.length - 1].t1) return null;
  let lo = 0, hi = segs.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (segs[mid].t0 <= t) lo = mid; else hi = mid - 1; }
  const s = segs[lo], p = segs[lo - 1];
  let open = s.open, wide = s.wide;
  const f = sm((t - s.t0) / 0.05);
  if (p) { open = p.open + (s.open - p.open) * f; wide = p.wide + (s.wide - p.wide) * f; }
  return { open, wide };
}
