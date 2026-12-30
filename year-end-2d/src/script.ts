import { lerp } from './util';

// ======================================================================
//  SCRIPT → words → visemes.  The same data drives subtitles, lip-sync,
//  the synthetic voice and the Bangla TTS cues.
// ======================================================================

export type VisType = 'AA' | 'EE' | 'OO' | 'O' | 'C' | 'MB' | 'BEEP';
export interface Vis { t0: number; t1: number; type: VisType; seg: number }
export interface Word { spoken: string; show: string; key: boolean; beep: boolean; pause: boolean; t0: number; t1: number }
export interface Seg { id: number; t0: number; t1: number; style: 'soft' | 'plain' | 'loud'; words: Word[]; spoken: string; display: string }

export const BPM = 140;
export const BEAT = 60 / BPM;
export const BEAT0 = 17.6;
export const DUR = 30.6;

const isCons = (c: number) => (c >= 0x0995 && c <= 0x09b9) || c === 0x09dc || c === 0x09dd || c === 0x09df;
const VSIGN: Record<number, VisType> = { 0x09be: 'AA', 0x09bf: 'EE', 0x09c0: 'EE', 0x09c1: 'OO', 0x09c2: 'OO', 0x09c3: 'EE', 0x09c7: 'EE', 0x09c8: 'EE', 0x09cb: 'OO', 0x09cc: 'OO' };
const VIND: Record<number, VisType> = { 0x0985: 'O', 0x0986: 'AA', 0x0987: 'EE', 0x0988: 'EE', 0x0989: 'OO', 0x098a: 'OO', 0x098b: 'EE', 0x098f: 'EE', 0x0990: 'EE', 0x0993: 'OO', 0x0994: 'OO' };
const MBP = new Set([0x09aa, 0x09ab, 0x09ac, 0x09ad, 0x09ae]); // প ফ ব ভ ম

function wordVisemes(word: string): { type: VisType; w: number }[] {
  const ch = Array.from(word).map((c) => c.codePointAt(0)!);
  const out: { type: VisType; w: number }[] = [];
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (isCons(c)) {
      const n = ch[i + 1];
      out.push({ type: MBP.has(c) ? 'MB' : 'C', w: MBP.has(c) ? 0.6 : 0.5 });
      if (n && VSIGN[n]) { out.push({ type: VSIGN[n], w: VSIGN[n] === 'AA' ? 1.15 : 1 }); i++; }
      else if (n === 0x09cd) { i++; }
      else if (i < ch.length - 1) out.push({ type: 'O', w: 0.7 });
    } else if (VIND[c]) out.push({ type: VIND[c], w: VIND[c] === 'AA' ? 1.15 : 1 });
    else if (VSIGN[c]) out.push({ type: VSIGN[c], w: 1 });
    else if (c === 0x0982 || c === 0x0983 || c === 0x0981) out.push({ type: 'C', w: 0.4 });
  }
  if (!out.length) out.push({ type: 'O', w: 1 });
  return out;
}

let segCounter = 0;
export function mkSeg(t0: number, t1: number, text: string, style: Seg['style'] = 'plain'): { seg: Seg; vis: Vis[] } {
  const id = segCounter++;
  const toks = text.split(/\s+/).filter(Boolean);
  type Raw = { spoken: string; show: string; key: boolean; beep: boolean; pause: boolean; weight: number };
  const raw: Raw[] = [];
  for (const tk of toks) {
    if (/^[.…—-]+$/.test(tk)) { // pause attaches to previous word
      if (raw.length) raw[raw.length - 1].show += tk === '—' ? ' —' : tk;
      raw.push({ spoken: '', show: '', key: false, beep: false, pause: true, weight: tk === '—' ? 2 : 3.2 });
      continue;
    }
    if (tk === '[BEEP]') { raw.push({ spoken: 'বিপ', show: '*******', key: true, beep: true, pause: false, weight: 6 }); continue; }
    let key = false; let t = tk;
    if (t.startsWith('*') && t.endsWith('*')) { key = true; t = t.slice(1, -1); }
    const [sp, sh] = t.split('|');
    const spoken = sp.replace(/_/g, ' ');
    const show = (sh ?? sp).replace(/_/g, ' ');
    const clean = spoken.replace(/[,।!?]/g, '');
    const weight = Array.from(clean.replace(/\s/g, '')).length * 0.9 + (/[,।!?]$/.test(spoken) ? 1.1 : 0);
    raw.push({ spoken: clean, show, key, beep: false, pause: false, weight: Math.max(2, weight) });
  }
  const total = raw.reduce((a, r) => a + r.weight, 0);
  let cur = t0;
  const words: Word[] = [];
  const vis: Vis[] = [];
  for (const r of raw) {
    const d = ((t1 - t0) * r.weight) / total;
    const w: Word = { spoken: r.spoken, show: r.show, key: r.key, beep: r.beep, pause: r.pause, t0: cur, t1: cur + d };
    words.push(w);
    if (!r.pause) {
      if (r.beep) {
        // shouted, clenched grunt: alternating shapes for the censored word
        const n = 6;
        for (let k = 0; k < n; k++) vis.push({ t0: cur + (d * k) / n, t1: cur + (d * (k + 1)) / n, type: k % 2 ? 'EE' : 'AA', seg: id });
      } else {
        const vs = wordVisemes(r.spoken.replace(/\s/g, ''));
        const sum = vs.reduce((a, v) => a + v.w, 0);
        const wd = d * 0.93;
        let c = cur;
        for (const v of vs) { const dd = (wd * v.w) / sum; vis.push({ t0: c, t1: c + dd, type: v.type, seg: id }); c += dd; }
      }
    }
    cur += d;
  }
  const spoken = raw.filter((r) => !r.pause && !r.beep).map((r) => r.spoken).join(' ');
  return { seg: { id, t0, t1, style, words, spoken, display: '' }, vis };
}

const defs: [number, number, string, Seg['style']][] = [
  [1.25, 3.55, 'দেখতে দেখতে দুই_হাজার_ছাব্বিশ|২০২৬ সালটাও *শেষের* পথে ...', 'soft'],
  [3.85, 5.95, 'বছরটা হয়তো অনেকের জন্যই খুব *কঠিন* ছিল ...', 'soft'],
  [6.55, 9.55, 'এই পুরো একটা বছরে ... আমার কোনো আচরণে, কোনো কথায়', 'soft'],
  [9.85, 13.2, 'যদি আমি আপনাকে বিন্দুমাত্র *কষ্ট* দিয়ে থাকি, কারো *মন* ভেঙে থাকি —', 'soft'],
  [13.6, 16.55, 'তবে বছর শেষে মন থেকে আপনাদের একটা কথাই বলতে চাই ...', 'soft'],
  [18.1, 19.0, 'একটা *কাগজ* নেন।', 'loud'],
  [19.25, 21.6, 'সেখানে আপনার *কষ্টের* কথা সুন্দর করে লিখুন ...', 'loud'],
  [21.8, 23.4, 'তারপর কাগজটা ভালো করে *চার_ভাঁজ|চার-ভাঁজ* করে —', 'loud'],
  [23.5, 24.75, 'নিজের *পুটকি* ঢোকায় নেন!', 'loud'],
  [26.0, 27.45, 'আমার তাতে *বালও* আসে যায় না!', 'loud'],
  [27.7, 29.2, 'যাকে পাঠানো দরকার — তারে *ট্যাগ* মাইরা *দৌড়* দেন তো!', 'loud'],
];
export const SEGS: Seg[] = [];
export const VIS: Vis[] = [];
for (const d of defs) {
  const r = mkSeg(d[0], d[1], d[2], d[3]);
  SEGS.push(r.seg); VIS.push(...r.vis);
}
VIS.sort((a, b) => a.t0 - b.t0);

export const SHAPES: Record<VisType, { open: number; wide: number; round: number }> = {
  AA: { open: 0.95, wide: 1.0, round: 0 },
  EE: { open: 0.34, wide: 1.28, round: 0 },
  OO: { open: 0.5, wide: 0.6, round: 1 },
  O: { open: 0.42, wide: 0.92, round: 0.15 },
  C: { open: 0.2, wide: 1.0, round: 0 },
  MB: { open: 0, wide: 0.92, round: 0 },
  BEEP: { open: 0.9, wide: 1, round: 0 },
};
const CLOSED = { open: 0, wide: 1, round: 0 };

export interface Mouth { open: number; wide: number; round: number; speaking: number; style: Seg['style'] | null; vis: VisType | null }
export function mouthAt(t: number): Mouth {
  // binary search
  let lo = 0; let hi = VIS.length - 1; let idx = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (VIS[m].t0 <= t) { idx = m; lo = m + 1; } else hi = m - 1; }
  if (idx < 0) return { ...CLOSED, speaking: 0, style: null, vis: null };
  const v = VIS[idx];
  const next = VIS[idx + 1];
  const prev = VIS[idx - 1];
  const segment = SEGS[v.seg];
  if (t > v.t1 + 0.12 && !(next && next.t0 - t < 0.05)) return { ...CLOSED, speaking: 0, style: null, vis: null };
  let s = { ...SHAPES[v.type] };
  const k = Math.min(1, (t - v.t0) / 0.05);
  if (prev && v.t0 - prev.t1 < 0.12 && k < 1) { const p = SHAPES[prev.type]; s = { open: lerp(p.open, s.open, k), wide: lerp(p.wide, s.wide, k), round: lerp(p.round, s.round, k) }; }
  else if (!prev || v.t0 - prev.t1 >= 0.12) { s = { open: lerp(0, s.open, k), wide: lerp(1, s.wide, k), round: lerp(0, s.round, k) }; }
  if (t > v.t1) { // closing / gap
    const gap = next ? next.t0 - v.t1 : 0.2;
    const kk = Math.min(1, (t - v.t1) / Math.max(0.04, Math.min(0.12, gap)));
    if (!next || gap > 0.1) s = { open: lerp(s.open, 0, kk), wide: lerp(s.wide, 1, kk), round: lerp(s.round, 0, kk) };
    else if (next) { const n = SHAPES[next.type]; s = { open: lerp(s.open, n.open, kk), wide: lerp(s.wide, n.wide, kk), round: lerp(s.round, n.round, kk) }; }
  }
  return { ...s, speaking: 1, style: segment.style, vis: v.type };
}

export function segAt(t: number): Seg | null {
  for (const s of SEGS) if (t >= s.t0 - 0.05 && t <= s.t1 + 0.35) return s;
  return null;
}
