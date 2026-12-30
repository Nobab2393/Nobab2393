// ───────── LIP SYNC: Bangla text → timed mouth shapes (visemes) ─────────
export interface VEv { t0: number; t1: number; v: string; a: number }
export interface LipTrack { ev: VEv[]; words: number[] }

const MBP = 'পফবভম';
const TD = 'তথদধনটঠডঢণলরড়ঢ়';
const CH = 'সশষচছজঝয';
const KK = 'কখগঘঙঞহ';
const IND: Record<string, string[]> = {
  'অ': ['O'], 'আ': ['AA'], 'ই': ['EE'], 'ঈ': ['EE'], 'উ': ['OO'], 'ঊ': ['OO'], 'ঋ': ['EE'], 'এ': ['E'], 'ঐ': ['E', 'EE'], 'ও': ['O'], 'ঔ': ['O', 'OO'],
};
const SIGN: Record<string, string[]> = {
  'া': ['AA'], 'ি': ['EE'], 'ী': ['EE'], 'ু': ['OO'], 'ূ': ['OO'], 'ৃ': ['EE'], 'ে': ['E'], 'ৈ': ['E', 'EE'], 'ো': ['O'], 'ৌ': ['O', 'OO'],
};
const isCons = (c: string) => (c >= 'ক' && c <= 'হ') || c === 'ড়' || c === 'ঢ়' || c === 'য়';

interface U { v: string; w: number; a?: number; word?: boolean }

export function lipsync(text: string, dur: number): LipTrack {
  const chars = Array.from(text.normalize('NFC').replace(/[*|]/g, ''));
  const units: U[] = [];
  let newWord = true;
  const push = (v: string, w: number, a = 1) => {
    units.push({ v, w, a, word: newWord });
    newWord = false;
  };
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const nx = chars[i + 1] || ' ';
    if (ch === ' ') { units.push({ v: 'X', w: 0.22 }); newWord = true; continue; }
    if (',;:'.includes(ch)) { units.push({ v: 'X', w: 1.3 }); newWord = true; continue; }
    if ('?!।'.includes(ch)) { units.push({ v: 'X', w: 1.7 }); newWord = true; continue; }
    if (ch === '.' || ch === '…') { units.push({ v: 'X', w: 0.9 }); newWord = true; continue; }
    if (ch === '—' || ch === '-') { units.push({ v: 'X', w: 0.7 }); newWord = true; continue; }
    if (ch === '\'' || ch === '’' || ch === '‘' || ch === '"') continue;
    if (IND[ch]) { for (const v of IND[ch]) push(v, ch === 'আ' || ch === 'ঈ' || ch === 'ঊ' ? 1.5 : 1.2); continue; }
    if (SIGN[ch]) { for (const v of SIGN[ch]) push(v, v === 'AA' ? 1.5 : 1.2); continue; }
    if (ch === '্' || ch === '়' || ch === 'ঁ' || ch === 'ঃ') continue;
    if (ch === 'ং') { push('K', 0.5, 0.6); continue; }
    if (isCons(ch)) {
      let v = 'K';
      if (MBP.includes(ch)) v = ch === 'ফ' ? 'FV' : 'MBP';
      else if (TD.includes(ch)) v = 'TD';
      else if (CH.includes(ch)) v = 'CH';
      else if (KK.includes(ch)) v = 'K';
      else if (ch === 'য়') v = 'E';
      push(v, 0.55, 0.9);
      // inherent vowel when no vowel sign / hasanta follows (dropped at word end)
      if (!SIGN[nx] && nx !== '্' && !'ঁংঃ'.includes(nx) && nx !== ' ' && !',;:?!।.…—-\'’'.includes(nx) && i + 1 < chars.length && nx !== '়') push('O', 0.6, 0.75);
      continue;
    }
    // latin fallbacks
    const l = ch.toLowerCase();
    if ('aeiou'.includes(l)) push(l === 'a' ? 'AA' : l === 'e' ? 'E' : l === 'i' ? 'EE' : 'O', 1.1);
    else if (/[a-z]/.test(l)) push('TD', 0.5);
  }
  let sum = 0;
  for (const u of units) sum += u.w;
  const useful = dur * 0.97;
  const ev: VEv[] = [];
  const words: number[] = [];
  let t = 0;
  let k = 0;
  for (const u of units) {
    const d = (u.w / sum) * useful;
    if (u.word) words.push(t);
    const a = u.v === 'X' ? 0 : (u.a || 1) * (0.86 + 0.28 * (((k * 7919) % 13) / 13));
    ev.push({ t0: t, t1: t + d, v: u.v, a });
    t += d;
    k++;
  }
  return { ev, words };
}

export function visemeAt(track: LipTrack, local: number): { v: string; a: number; u: number } {
  const ev = track.ev;
  // binary search
  let lo = 0, hi = ev.length - 1;
  if (local < 0 || !ev.length || local > ev[hi].t1) return { v: 'X', a: 0, u: 0 };
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ev[mid].t1 < local) lo = mid + 1;
    else hi = mid;
  }
  const e = ev[lo];
  return { v: e.v, a: e.a, u: (local - e.t0) / Math.max(0.001, e.t1 - e.t0) };
}
