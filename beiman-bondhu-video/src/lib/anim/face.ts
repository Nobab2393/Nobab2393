import { clamp, hash, lerp, smooth } from "./util";

export interface Face {
  browR: number; // raise both brows  (-1..1)
  browDiff: number; // left brow higher than right (+)
  browAng: number; // +1 angry (inner down) .. -1 sad (inner up)
  eye: number; // eye openness 0..1.4
  happy: number; // happy-arc eyes
  smile: number; // -1..1 corners
  mAsym: number; // one mouth corner leads
  mOpen: number;
  mWide: number;
  mRound: number;
  teeth: number;
  tongue: number;
  blush: number;
  pale: number;
  red: number;
  tear: number;
  sweat: number;
  vein: number;
  nose: number;
  tremble: number;
  pupil: number;
  tilt: number; // head tilt (rad)
  drop: number; // head drop (px)
  lookX: number;
  lookY: number;
  shine: number; // -1 dull .. 1 sparkle
  blink: number; // 0..1 closed
}

export const NEUTRAL: Face = {
  browR: 0, browDiff: 0, browAng: 0, eye: 1, happy: 0, smile: 0.12, mAsym: 0, mOpen: 0, mWide: 0, mRound: 0,
  teeth: 0, tongue: 0, blush: 0, pale: 0, red: 0, tear: 0, sweat: 0, vein: 0, nose: 0, tremble: 0, pupil: 1,
  tilt: 0, drop: 0, lookX: 0, lookY: 0, shine: 0, blink: 0,
};

export type EmoName =
  | "neutral" | "joy" | "laugh" | "love" | "sad" | "cry" | "angry" | "furious" | "scared" | "terrified"
  | "shocked" | "disgust" | "contempt" | "shame" | "cunning" | "confused" | "determined" | "pain" | "bored"
  | "suspicious" | "savage" | "smug" | "take";

export const EMO_LIST: EmoName[] = [
  "neutral", "joy", "laugh", "love", "sad", "cry", "angry", "furious", "scared", "terrified", "shocked",
  "disgust", "contempt", "shame", "cunning", "confused", "determined", "pain", "bored", "suspicious",
];

export const EMO_BN: Record<string, string> = {
  neutral: "নরমাল", joy: "খুশি", laugh: "হাসি", love: "ভালোবাসা", sad: "দুঃখ", cry: "কান্না", angry: "রাগ",
  furious: "প্রচণ্ড রাগ", scared: "ভয়", terrified: "আতঙ্ক", shocked: "শক", disgust: "ঘেন্না", contempt: "তাচ্ছিল্য",
  shame: "লজ্জা", cunning: "ধূর্ত", confused: "কনফিউজড", determined: "দৃঢ়", pain: "ব্যথা", bored: "বিরক্ত",
  suspicious: "সন্দেহ", savage: "স্যাভেজ", smug: "স্মাগ", take: "কার্টুন টেক",
};

const E: Record<EmoName, Partial<Face>> = {
  neutral: {},
  joy: { browR: 0.5, eye: 0.85, happy: 0.55, smile: 0.95, mOpen: 0.25, teeth: 1, blush: 0.25, tilt: 0.06, shine: 1 },
  laugh: { browR: 0.4, eye: 0.5, happy: 1, smile: 1, mOpen: 0.95, mWide: 0.7, teeth: 1, tongue: 1, tilt: -0.1, tear: 0.25, blush: 0.35, shine: 1 },
  love: { browR: 0.2, browAng: -0.3, eye: 0.7, happy: 0.3, smile: 0.65, blush: 0.95, tilt: 0.1, shine: 1 },
  sad: { browR: 0.1, browAng: -1, eye: 0.62, smile: -0.75, tear: 0.55, lookY: 0.55, drop: 8, tremble: 0.3, shine: -0.6, pale: 0.15 },
  cry: { browAng: -1, eye: 0.35, smile: -0.95, mOpen: 0.6, mWide: 0.5, tear: 1, tremble: 0.85, blush: 0.4, drop: 12, shine: -0.3 },
  angry: { browR: -0.5, browAng: 1, eye: 0.75, smile: -0.5, teeth: 0.7, mOpen: 0.1, red: 0.5, nose: 0.35, drop: 4 },
  furious: { browR: -0.8, browAng: 1.25, eye: 0.62, smile: -0.7, mOpen: 0.75, teeth: 1, red: 1, vein: 1, nose: 0.85, mWide: 0.4, tremble: 0.2 },
  scared: { browR: 0.8, browAng: -0.7, eye: 1.2, smile: -0.35, mOpen: 0.3, pale: 0.6, sweat: 0.8, pupil: 0.62, tremble: 0.6, mWide: 0.3 },
  terrified: { browR: 1, browAng: -0.8, eye: 1.4, smile: -0.2, mOpen: 1, mWide: 0.4, pale: 1, sweat: 1, pupil: 0.4, tremble: 1, shine: -1 },
  shocked: { browR: 1, eye: 1.35, smile: -0.1, mOpen: 0.8, mRound: 0.55, pupil: 0.62, pale: 0.3 },
  disgust: { browR: -0.2, browAng: 0.5, eye: 0.55, smile: -0.7, nose: 1, teeth: 0.6, mOpen: 0.22, tilt: -0.1, pale: 0.2 },
  contempt: { browDiff: 0.9, browR: 0.1, eye: 0.6, smile: 0.5, mAsym: 1, lookX: 1, tilt: 0.1 },
  shame: { browAng: -0.6, eye: 0.6, smile: -0.25, blush: 0.95, lookY: 0.8, lookX: -0.8, drop: 15 },
  cunning: { browAng: 0.7, browR: 0.2, eye: 0.62, smile: 0.9, mOpen: 0.15, teeth: 1, lookX: 0.5, mAsym: 0.6, shine: 1 },
  confused: { browDiff: 0.9, browR: 0.2, eye: 0.95, smile: -0.15, lookY: -0.6, lookX: 0.6, tilt: 0.15 },
  determined: { browR: -0.4, browAng: 0.55, eye: 0.85, smile: -0.1, drop: 2 },
  pain: { browAng: -0.5, eye: 0.2, smile: -0.7, teeth: 1, mOpen: 0.4, sweat: 0.6, nose: 0.5, tremble: 0.4 },
  bored: { browR: -0.3, eye: 0.45, smile: -0.15, drop: 8, lookX: -0.4 },
  suspicious: { browDiff: 0.9, browAng: 0.3, eye: 0.55, smile: 0.25, lookX: 1, mAsym: 0.4 },
  savage: { browR: -0.25, browAng: 0.45, eye: 0.5, smile: 0.7, mAsym: 1, teeth: 0.2, lookX: 0.2, tilt: -0.06, drop: -2 },
  smug: { browDiff: 0.5, eye: 0.7, smile: 0.8, mAsym: 0.9, tilt: 0.08, shine: 0.6 },
  take: { browR: 1.4, eye: 1.4, smile: -0.2, mOpen: 1.1, mWide: 0.6, pupil: 0.3, pale: 0.6, sweat: 1, tremble: 1, shine: -1 },
};

const KEYS = Object.keys(NEUTRAL) as (keyof Face)[];

export function emoVec(name: EmoName, i = 1, over = 1): Face {
  const p = E[name];
  const out = { ...NEUTRAL };
  for (const k of KEYS) {
    const target = p[k];
    if (target !== undefined) {
      const n = NEUTRAL[k];
      out[k] = n + (target - n) * i * (k === "pupil" || k === "eye" || k === "browR" ? 1 : over);
    }
  }
  return out;
}

export function lerpFace(a: Face, b: Face, w: number): Face {
  const o = { ...a };
  for (const k of KEYS) o[k] = lerp(a[k], b[k], w);
  return o;
}

export interface ExprKey {
  t: number;
  e: EmoName;
  i?: number; // intensity 0..1.4
  ramp?: number; // seconds to morph in
  and?: [EmoName, number]; // layered second emotion (suppressed / mixed feelings)
}

function keyVec(k: ExprKey, over: number): Face {
  const base = emoVec(k.e, k.i ?? 1, over);
  if (!k.and) return base;
  const extra = emoVec(k.and[0], k.and[1], over);
  const o = { ...base };
  for (const f of KEYS) o[f] = base[f] + (extra[f] - NEUTRAL[f]);
  return o;
}

function exprN(keys: ExprKey[], n: number, t: number, over: number): Face {
  let idx = -1;
  for (let i = 0; i < n; i++) if (keys[i].t <= t) idx = i;
  if (idx < 0) return { ...NEUTRAL };
  const k = keys[idx];
  const cur = keyVec(k, over);
  const prev = idx > 0 ? exprN(keys, idx, k.t - 1e-4, over) : { ...NEUTRAL };
  const r = smooth((t - k.t) / Math.max(0.05, k.ramp ?? 0.3));
  return lerpFace(prev, cur, r);
}
/** Expression at time t: morphs between keyframes, never pops sticker-to-sticker. */
export function exprAt(keys: ExprKey[], t: number, over = 1): Face {
  return exprN(keys, keys.length, t, over);
}

// ---------------- blinking ----------------
const blinkCache = new Map<number, number[]>();
function blinkTimes(seed: number) {
  let a = blinkCache.get(seed);
  if (!a) {
    a = [];
    let t = 0.5 + hash(seed) * 1.5;
    let n = 0;
    while (t < 200) {
      a.push(t);
      n++;
      t += 2 + hash(seed * 7.3 + n) * 2; // every 2–4 s
    }
    blinkCache.set(seed, a);
  }
  return a;
}
export function blinkAt(t: number, seed: number, extra: number[] = []) {
  const D = 0.17;
  const all = blinkTimes(seed);
  let best = 0;
  const check = (bt: number) => {
    const w = (t - bt) / D;
    if (w >= 0 && w <= 1) best = Math.max(best, w < 0.4 ? w / 0.4 : 1 - (w - 0.4) / 0.6);
  };
  for (let i = 0; i < all.length && all[i] < t + 1; i++) if (all[i] > t - 1) check(all[i]);
  for (const e of extra) check(e);
  return best;
}

// ---------------- lip sync (Bangla text -> visemes) ----------------
export interface Phrase {
  id: string;
  who: string; // actor id
  text: string;
  t0: number;
  t1: number;
  tag?: string; // english label
  rate?: number; // TTS rate override
  pitch?: number;
  amp?: number; // jaw amplitude (shout > 1, whisper < 1)
  key?: boolean;
  hl?: string[]; // subtitle words shown in yellow
}

interface Vis {
  open: number;
  wide: number;
  round: number;
}
const AA: Vis = { open: 0.9, wide: 0.45, round: 0 };
const EEv: Vis = { open: 0.32, wide: 1, round: 0 };
const EH: Vis = { open: 0.55, wide: 0.75, round: 0 };
const OO: Vis = { open: 0.5, wide: 0, round: 1 };
const MM: Vis = { open: 0, wide: 0.2, round: 0 };
const CC: Vis = { open: 0.24, wide: 0.35, round: 0 };
const REST: Vis = { open: 0, wide: 0.1, round: 0 };

interface Slot {
  v: Vis;
  w: number;
  word: boolean;
}
const slotCache = new Map<string, { slots: Slot[]; total: number }>();

function classify(ch: string): { v: Vis; w: number } | null {
  if ("াআঅ".includes(ch)) return { v: AA, w: 1.4 };
  if ("িীইঈ".includes(ch)) return { v: EEv, w: 1.2 };
  if ("েৈএঐ".includes(ch)) return { v: EH, w: 1.2 };
  if ("ুূউঊোৌওঔৃ".includes(ch)) return { v: OO, w: 1.3 };
  if ("মবপভ".includes(ch)) return { v: MM, w: 0.7 };
  if ("়্".includes(ch)) return null;
  if ("ংঃঁ".includes(ch)) return { v: CC, w: 0.5 };
  const c = ch.charCodeAt(0);
  if (c >= 0x0995 && c <= 0x09df) return { v: CC, w: 0.65 };
  return null;
}
function build(text: string) {
  const slots: Slot[] = [];
  let newWord = true;
  for (const ch of text) {
    if (ch === " ") {
      slots.push({ v: REST, w: 0.35, word: false });
      newWord = true;
    } else if (",।!?…—.:;'‘’\"".includes(ch)) {
      slots.push({ v: REST, w: ch === "…" || ch === "." ? 1.6 : 1.1, word: false });
      newWord = true;
    } else {
      const c = classify(ch);
      if (c) {
        slots.push({ v: c.v, w: c.w, word: newWord });
        newWord = false;
      }
    }
  }
  return { slots, total: slots.reduce((s, x) => s + x.w, 0) || 1 };
}

export interface Mouth {
  open: number;
  wide: number;
  round: number;
  active: boolean;
  beat: number; // pulse at each word start (for head nod / brow flick)
}
export const NO_MOUTH: Mouth = { open: 0, wide: 0, round: 0, active: false, beat: 0 };

export function mouthAt(ph: Phrase, t: number): Mouth {
  if (t < ph.t0 || t > ph.t1) return NO_MOUTH;
  let c = slotCache.get(ph.id + ph.text);
  if (!c) {
    c = build(ph.text);
    slotCache.set(ph.id + ph.text, c);
  }
  const u = ((t - ph.t0) / (ph.t1 - ph.t0)) * c.total;
  let acc = 0;
  let i = 0;
  while (i < c.slots.length - 1 && acc + c.slots[i].w < u) {
    acc += c.slots[i].w;
    i++;
  }
  const s = c.slots[i];
  const f = clamp((u - acc) / s.w, 0, 1);
  const nx = c.slots[Math.min(i + 1, c.slots.length - 1)];
  const k = smooth(f * 1.2 - 0.1);
  const amp = ph.amp ?? 1;
  const beatAcc = c.slots.slice(0, i).reduce((x, y) => x + y.w, 0);
  const beat = s.word ? Math.exp(-(u - beatAcc) * 2.2) : 0;
  const tail = (ph.t1 - t) < 0.12 ? (ph.t1 - t) / 0.12 : 1; // rest at phrase end
  return {
    open: lerp(s.v.open, nx.v.open, k) * amp * tail,
    wide: lerp(s.v.wide, nx.v.wide, k),
    round: lerp(s.v.round, nx.v.round, k),
    active: true,
    beat,
  };
}

export function speakingNow(phrases: Phrase[], who: string, t: number): { ph: Phrase; m: Mouth } | null {
  for (const p of phrases) if (p.who === who && t >= p.t0 && t <= p.t1) return { ph: p, m: mouthAt(p, t) };
  return null;
}
