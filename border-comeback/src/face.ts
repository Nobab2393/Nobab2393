import { clamp, lerp, sstep } from "./util";

/** Continuous face state — every param is animatable so faces MORPH, never swap. */
export interface Emo {
  browL: number; browR: number; tilt: number; // tilt: -1 sad (inner up) .. +1 angry (inner down)
  eyeL: number; eyeR: number; lid: number; happy: number;
  gx: number; gy: number; pupil: number;
  smile: number; asym: number; open: number; wide: number; round: number; teeth: number; tongue: number;
  blush: number; pale: number; red: number; tears: number; wet: number; sweat: number; vein: number;
  nose: number; cheek: number; hrot: number; hdrop: number; hback: number; tremble: number;
}

export const NEUTRAL: Emo = {
  browL: 0, browR: 0, tilt: 0, eyeL: 1, eyeR: 1, lid: 0, happy: 0, gx: 0, gy: 0, pupil: 1,
  smile: 0.08, asym: 0, open: 0, wide: 0.5, round: 0, teeth: 0, tongue: 0,
  blush: 0, pale: 0, red: 0, tears: 0, wet: 0, sweat: 0, vein: 0, nose: 0, cheek: 0,
  hrot: 0, hdrop: 0, hback: 0, tremble: 0,
};
const KEYS = Object.keys(NEUTRAL) as (keyof Emo)[];
const P = (o: Partial<Emo>): Emo => ({ ...NEUTRAL, ...o });

export const PRESETS = {
  neutral: P({}),
  joy: P({ browL: 0.5, browR: 0.42, happy: 0.55, smile: 0.9, open: 0.3, wide: 0.9, teeth: 1, cheek: 1, blush: 0.2 }),
  laugh: P({ browL: 0.6, browR: 0.5, happy: 1, smile: 1, open: 0.9, wide: 1, teeth: 1, tongue: 0.6, cheek: 1, hrot: -0.08, wet: 0.4 }),
  excited: P({ browL: 0.9, browR: 0.8, eyeL: 1.15, eyeR: 1.15, smile: 0.9, open: 0.55, wide: 1, teeth: 1, pupil: 1.1, cheek: 0.5 }),
  love: P({ lid: 0.2, smile: 0.6, blush: 0.7, browL: 0.2, browR: 0.2, happy: 0.3, wet: 0.5, tilt: -0.2 }),
  bliss: P({ happy: 0.9, smile: 0.85, blush: 0.35, browL: 0.25, browR: 0.15, cheek: 1, wide: 0.7, open: 0.05, hrot: -0.05 }),
  sad: P({ tilt: -1, browL: 0.3, browR: 0.3, lid: 0.25, smile: -0.8, eyeL: 0.88, eyeR: 0.88, wet: 0.8, gy: 0.6, hdrop: 6, tremble: 0.3, wide: 0.4 }),
  cry: P({ tilt: -1, browL: 0.4, browR: 0.4, lid: 0.3, happy: 0.55, smile: -1, open: 0.6, wide: 0.8, tears: 1, wet: 1, tremble: 0.6, hdrop: 8, blush: 0.3 }),
  braveSmile: P({ tilt: -0.7, browL: 0.5, browR: 0.5, smile: 0.8, wide: 1, teeth: 0.4, wet: 1, tears: 0.35, tremble: 0.35, cheek: 0.6, gy: -0.2, blush: 0.2 }),
  angry: P({ tilt: 1, browL: -0.4, browR: -0.4, lid: 0.35, eyeL: 0.85, eyeR: 0.85, smile: -0.6, open: 0.15, teeth: 0.9, wide: 0.8, nose: 0.4, red: 0.5, pupil: 0.8 }),
  rage: P({ tilt: 1.2, browL: -0.6, browR: -0.6, lid: 0.45, smile: -0.7, open: 0.6, teeth: 1, wide: 1, nose: 1, red: 1, vein: 1, pupil: 0.6, tremble: 0.4 }),
  fear: P({ tilt: -0.6, browL: 0.9, browR: 0.9, eyeL: 1.3, eyeR: 1.3, pupil: 0.55, smile: -0.5, open: 0.35, wide: 0.6, pale: 1, sweat: 1, tremble: 0.7, hback: 5 }),
  terror: P({ tilt: -0.7, browL: 1, browR: 1, eyeL: 1.45, eyeR: 1.45, pupil: 0.4, smile: -0.6, open: 1, wide: 0.8, round: 0.2, pale: 1, sweat: 1, tremble: 1, hback: 8 }),
  shock: P({ browL: 1, browR: 1, eyeL: 1.35, eyeR: 1.35, pupil: 0.6, open: 0.8, round: 0.5, smile: 0, pale: 0.4, hback: 6 }),
  disgust: P({ nose: 1, browL: -0.1, browR: -0.3, tilt: 0.5, lid: 0.3, eyeL: 0.75, eyeR: 0.75, smile: -0.7, open: 0.2, teeth: 0.6, hrot: 0.1, hback: 5, cheek: 0.5 }),
  smirk: P({ browL: 0.6, browR: -0.1, lid: 0.2, eyeL: 0.9, eyeR: 0.9, smile: 0.55, asym: 0.9, wide: 0.6, cheek: 0.3, hrot: -0.06 }),
  smug: P({ lid: 0.32, browL: 0.35, browR: 0.1, smile: 0.5, asym: 1, wide: 0.5, cheek: 0.3, hrot: -0.05, gy: -0.1 }),
  sarcastic: P({ browL: 0.85, browR: -0.2, lid: 0.3, smile: 0.3, asym: 1, gx: 0.7, wide: 0.6, hrot: -0.08 }),
  shame: P({ tilt: -0.7, browL: 0.2, browR: 0.2, gx: 0.6, gy: 0.8, smile: -0.2, blush: 1, hdrop: 8, eyeL: 0.8, eyeR: 0.8, wide: 0.3, lid: 0.2 }),
  thinking: P({ browL: 0.8, browR: -0.2, gy: -0.7, gx: 0.6, lid: 0.15, smile: -0.1, round: 0.2, wide: 0.2, hrot: 0.12 }),
  determined: P({ tilt: 1, browL: -0.3, browR: -0.3, lid: 0.2, smile: -0.1, wide: 0.6, nose: 0.15, pupil: 0.9 }),
  bored: P({ lid: 0.55, eyeL: 0.7, eyeR: 0.7, browL: -0.3, browR: -0.3, smile: -0.2, hdrop: 3 }),
  suspicious: P({ lid: 0.35, browL: 0.7, browR: -0.3, gx: 0.8, smile: 0.15, asym: 0.5, eyeL: 0.85, eyeR: 0.85 }),
  cunning: P({ tilt: 0.7, lid: 0.3, browL: 0.3, browR: 0.3, smile: 0.8, teeth: 0.8, wide: 1, asym: 0.6, eyeL: 0.9, eyeR: 0.9, cheek: 0.5 }),
  pain: P({ tilt: -0.5, happy: 0.7, browL: 0.4, browR: 0.4, smile: -0.8, open: 0.5, teeth: 1, wide: 1, nose: 0.5, sweat: 0.5, tremble: 0.4 }),
  hopeful: P({ browL: 0.6, browR: 0.6, tilt: -0.4, smile: 0.4, wet: 0.5, eyeL: 1.1, eyeR: 1.1, gy: -0.4, pupil: 1.2 }),
  relief: P({ lid: 0.2, smile: 0.5, happy: 0.4, blush: 0.3 }),
  dazed: P({ lid: 0.25, eyeL: 0.8, eyeR: 1.1, browL: 0.3, browR: -0.2, smile: -0.1, open: 0.25, round: 0.4, gx: 0.3, gy: -0.3, hrot: 0.15 }),
} satisfies Record<string, Emo>;
export type EmoName = keyof typeof PRESETS;

export function mixEmo(a: Emo, b: Emo, k: number): Emo {
  const o = {} as Emo;
  for (const key of KEYS) o[key] = lerp(a[key], b[key], k);
  return o;
}
export function emoOf(name: EmoName, x = 1): Emo {
  return x === 1 ? PRESETS[name] : mixEmo(NEUTRAL, PRESETS[name], x);
}

/** [time, preset, intensity(0.1-1.3), transition seconds] */
export type EmoKey = [number, EmoName, number?, number?];
export function emoAt(track: EmoKey[], t: number): Emo {
  let i = 0;
  for (let j = 0; j < track.length; j++) if (track[j][0] <= t) i = j;
  const cur = track[i];
  const curE = emoOf(cur[1], cur[2] ?? 1);
  if (i === 0 && t < cur[0]) return curE;
  const prev = i > 0 ? track[i - 1] : cur;
  const prevE = emoOf(prev[1], prev[2] ?? 1);
  const k = sstep((t - cur[0]) / (cur[3] ?? 0.28));
  return mixEmo(prevE, curE, k);
}

/* ---------------- LIP SYNC ---------------- */
export interface Viseme { open: number; round: number; wide: number; teeth: number }
export const VIS: Record<string, Viseme> = {
  rest: { open: 0, round: 0, wide: 0.5, teeth: 0 },
  M: { open: 0, round: 0, wide: 0.45, teeth: 0 },
  C: { open: 0.2, round: 0, wide: 0.55, teeth: 0.3 },
  AA: { open: 1, round: 0, wide: 0.85, teeth: 0.3 },
  OO: { open: 0.5, round: 1, wide: 0.1, teeth: 0 },
  EE: { open: 0.3, round: 0, wide: 1, teeth: 1 },
  O: { open: 0.55, round: 0.35, wide: 0.35, teeth: 0.1 },
};
const clean = (s: string) => s.replace(/[*]/g, "");
const LAB = "মবপভফmbpMBP";
const OO = "ওোউুঊূৌ", EE = "ইিঈীএেৈঐ", AA = "আা", OH = "অঋৃ";
const PUNCT = "!?,;:।—-–'\"‘’.";
interface Sym { v: string; w: number }
const seqCache = new Map<string, Sym[]>();
export function visemeSeq(text: string): Sym[] {
  let s = seqCache.get(text);
  if (s) return s;
  s = [];
  for (const ch of clean(text)) {
    if (ch === " ") s.push({ v: "rest", w: 0.45 });
    else if (PUNCT.includes(ch)) s.push({ v: "rest", w: 1.6 });
    else if (AA.includes(ch)) s.push({ v: "AA", w: 1.5 });
    else if (OO.includes(ch)) s.push({ v: "OO", w: 1.4 });
    else if (EE.includes(ch)) s.push({ v: "EE", w: 1.3 });
    else if (OH.includes(ch)) s.push({ v: "O", w: 1.1 });
    else if (LAB.includes(ch)) s.push({ v: "M", w: 0.8 });
    else if ("্ংঃঁ".includes(ch)) continue;
    else s.push({ v: "C", w: 0.8 });
  }
  seqCache.set(text, s);
  return s;
}
/** u = 0..1 progress inside the spoken cue */
export function visemeAt(text: string, u: number): Viseme {
  const seq = visemeSeq(text);
  const total = seq.reduce((a, b) => a + b.w, 0);
  let x = clamp(u) * total, acc = 0;
  for (let i = 0; i < seq.length; i++) {
    if (x <= acc + seq[i].w) {
      const local = (x - acc) / seq[i].w;
      const a = VIS[seq[i].v];
      const b = VIS[seq[i + 1]?.v ?? "rest"];
      const prev = VIS[seq[i - 1]?.v ?? "rest"];
      // smooth from previous peak -> this -> next so the jaw never snaps
      const k = local < 0.5 ? sstep(local * 2) * 0.5 + 0.5 : 1 - sstep((local - 0.5) * 2) * 0.5;
      const other = local < 0.5 ? prev : b;
      return {
        open: lerp(other.open, a.open, k),
        round: lerp(other.round, a.round, k),
        wide: lerp(other.wide, a.wide, k),
        teeth: lerp(other.teeth, a.teeth, k),
      };
    }
    acc += seq[i].w;
  }
  return VIS.rest;
}

/** blend the viseme into the emotional mouth: mouth never does neutral shapes under an emotional voice */
export function applyMouth(e: Emo, v: Viseme | null, gain = 1): Emo {
  if (!v) return e;
  const o = { ...e };
  o.open = clamp(e.open * 0.35 + v.open * gain, 0, 1.2);
  o.round = clamp(Math.max(e.round * 0.5, v.round), 0, 1);
  o.wide = lerp(e.wide, v.wide, 0.65);
  o.teeth = clamp(Math.max(e.teeth * 0.8, v.teeth * (0.4 + Math.max(0, e.tilt) * 0.6)), 0, 1);
  return o;
}
