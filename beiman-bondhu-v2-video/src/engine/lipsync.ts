// Bangla text -> mouth shapes. The mouth follows the words (vowel shapes, closed lips for ম/ব/প, rests on pauses).
import { Viseme } from "./types";
import { clamp, lerp, sm } from "./util";

const V = (open: number, wide: number, round: number, teeth: number, closed = 0): Viseme => ({ open, wide, round, teeth, closed });
export const VIS = {
  REST: V(0, 0, 0, 0, 1),
  GAP: V(0.08, 0, 0, 0.1, 0),
  AA: V(0.95, 0.15, 0, 0.35),
  O: V(0.6, -0.1, 0.85, 0),
  U: V(0.28, -0.2, 1, 0),
  EE: V(0.3, 1, 0, 0.9),
  E: V(0.55, 0.55, 0, 0.6),
  MBP: V(0, 0, 0, 0, 1),
  FV: V(0.12, 0.1, 0, 1),
  C: V(0.22, 0.2, 0, 0.5),
};
type VK = keyof typeof VIS;

export interface Phon {
  t0: number;
  t1: number;
  v: Viseme;
  k: VK;
}
export interface TalkTrack {
  t0: number;
  t1: number;
  ph: Phon[];
  id?: string;
  vowelTimes: number[];
}

const isCons = (c: number) => (c >= 0x0995 && c <= 0x09b9) || c === 0x09dc || c === 0x09dd || c === 0x09df || c === 0x09ce;
const VOWEL_IND: Record<number, VK> = { 0x0985: "O", 0x0986: "AA", 0x0987: "EE", 0x0988: "EE", 0x0989: "U", 0x098a: "U", 0x098b: "C", 0x098f: "E", 0x0990: "E", 0x0993: "O", 0x0994: "O" };
const VOWEL_SIGN: Record<number, VK> = { 0x09be: "AA", 0x09bf: "EE", 0x09c0: "EE", 0x09c1: "U", 0x09c2: "U", 0x09c3: "C", 0x09c7: "E", 0x09c8: "E", 0x09cb: "O", 0x09cc: "O" };
const LABIAL = new Set([0x09aa, 0x09ac, 0x09ae]);
const LABIODENTAL = new Set([0x09ab, 0x09ad]);
const WEIGHT: Record<string, number> = { AA: 1.15, O: 0.85, U: 1.0, EE: 1.0, E: 1.0, MBP: 0.55, FV: 0.5, C: 0.5, GAP: 0.22, REST: 1 };

const REG = new Map<string, TalkTrack[]>();
/** After the real voice clip is loaded, squeeze/stretch the mouth timeline to the true clip length. */
export function retimeSegment(id: string, t0: number, t1: number) {
  for (const tr of REG.get(id) ?? []) {
    const k = (t1 - t0) / Math.max(0.01, tr.t1 - tr.t0);
    const o0 = tr.t0;
    for (const p of tr.ph) {
      p.t0 = t0 + (p.t0 - o0) * k;
      p.t1 = t0 + (p.t1 - o0) * k;
    }
    tr.vowelTimes = tr.vowelTimes.map((v) => t0 + (v - o0) * k);
    tr.t0 = t0;
    tr.t1 = t1;
  }
}
export const vowelTimesOf = (id: string): number[] => REG.get(id)?.[0]?.vowelTimes ?? [];

export function buildTrack(text: string, t0: number, t1: number, id?: string): TalkTrack {
  const items: { k: VK; w: number; vowel: boolean }[] = [];
  const cs = Array.from(text);
  for (let i = 0; i < cs.length; i++) {
    const ch = cs[i];
    const code = ch.codePointAt(0)!;
    const next = cs[i + 1]?.codePointAt(0) ?? 0;
    if (isCons(code)) {
      const k: VK = LABIAL.has(code) ? "MBP" : LABIODENTAL.has(code) ? "FV" : "C";
      items.push({ k, w: WEIGHT[k], vowel: false });
      if (VOWEL_SIGN[next]) {
        const vk = VOWEL_SIGN[next];
        items.push({ k: vk, w: WEIGHT[vk], vowel: true });
        i++;
      } else if (next === 0x09cd) {
        i++;
      } else if (next === 0x0982 || next === 0x0981) {
        items.push({ k: "O", w: 0.6, vowel: true });
      } else {
        const after = cs[i + 1];
        const wordEnd = !after || /[\s,.!?…—'‘’।\-]/.test(after);
        if (!wordEnd) items.push({ k: "O", w: 0.6, vowel: true });
      }
    } else if (VOWEL_IND[code]) {
      const vk = VOWEL_IND[code];
      items.push({ k: vk, w: WEIGHT[vk], vowel: true });
    } else if (code === 0x0982) {
      items.push({ k: "C", w: 0.45, vowel: false });
    } else if (/\s/.test(ch)) {
      items.push({ k: "GAP", w: WEIGHT.GAP, vowel: false });
    } else if (/[,—;:]/.test(ch)) {
      items.push({ k: "REST", w: 0.8, vowel: false });
    } else if (/[.!?…।]/.test(ch)) {
      if (items.length && items[items.length - 1].k !== "REST") items.push({ k: "REST", w: 1.5, vowel: false });
    } else if (/[A-Za-z0-9]/.test(ch)) {
      items.push({ k: "C", w: 0.5, vowel: false });
    }
  }
  const total = items.reduce((s, it) => s + it.w, 0) || 1;
  const win = t1 - t0;
  let at = t0;
  const ph: Phon[] = [];
  const vowelTimes: number[] = [];
  for (const it of items) {
    const dur = (it.w / total) * win;
    ph.push({ t0: at, t1: at + dur, v: VIS[it.k], k: it.k });
    if (it.vowel) vowelTimes.push(at);
    at += dur;
  }
  const tr: TalkTrack = { t0, t1, ph, id, vowelTimes };
  if (id) {
    const a = REG.get(id) ?? [];
    a.push(tr);
    REG.set(id, a);
  }
  return tr;
}

const lv = (a: Viseme, b: Viseme, k: number): Viseme => ({
  open: lerp(a.open, b.open, k),
  wide: lerp(a.wide, b.wide, k),
  round: lerp(a.round, b.round, k),
  teeth: lerp(a.teeth, b.teeth, k),
  closed: lerp(a.closed, b.closed, k),
});

export function visemeAt(tracks: TalkTrack[], t: number): { v: Viseme; speaking: boolean } {
  for (const tr of tracks) {
    if (t < tr.t0 || t > tr.t1) continue;
    let lo = 0;
    let hi = tr.ph.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (tr.ph[mid].t0 <= t) lo = mid;
      else hi = mid - 1;
    }
    const p = tr.ph[lo];
    const prev = tr.ph[lo - 1] ?? p;
    const k = sm(clamp((t - p.t0) / Math.max(0.03, Math.min(0.06, (p.t1 - p.t0) * 0.7))));
    return { v: lv(prev.v, p.v, k), speaking: true };
  }
  return { v: VIS.REST, speaking: false };
}
