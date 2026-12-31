// Expression system: every emotion is a parameter vector. Faces MORPH between cues (never sticker-swap),
// blink on a natural 2-4 s schedule, and lips sync ONLY when that character speaks their own dialogue.
import { clamp, hash, lerp, sstep } from "./math";

export interface Face {
  browRL: number; browRR: number; // brow raise (-1..1)
  browAL: number; browAR: number; // brow angle (-1 angry/inner down .. +1 sad/inner up)
  open: number; openR: number; // eye openness (1 normal)
  squint: number; arc: number; // lower-lid raise, happy arc
  pupil: number; shine: number;
  smile: number; mw: number; mo: number; press: number; skew: number;
  teeth: number; tongue: number; quiver: number; bite: number;
  blush: number; flush: number; pale: number; nose: number;
  sweat: number; tears: number; vein: number; lines: number;
  tilt: number; nod: number; back: number;
}
export const NEUTRAL: Face = {
  browRL: 0, browRR: 0, browAL: 0, browAR: 0, open: 1, openR: 1, squint: 0, arc: 0, pupil: 1, shine: 0.55,
  smile: 0.08, mw: 1, mo: 0, press: 0, skew: 0, teeth: 0, tongue: 0, quiver: 0, bite: 0,
  blush: 0, flush: 0, pale: 0, nose: 0, sweat: 0, tears: 0, vein: 0, lines: 0, tilt: 0, nod: 0, back: 0,
};
type P = Partial<Face>;
const both = (browR: number, browA: number): P => ({ browRL: browR, browRR: browR, browAL: browA, browAR: browA });

export const EMO: Record<string, P> = {
  normal: {},
  happy: { ...both(0.35, 0), open: 0.92, openR: 0.92, squint: 0.35, arc: 0.3, smile: 0.8, mw: 1.15, teeth: 0.45, blush: 0.12, shine: 0.9 },
  laughing: { ...both(0.5, 0), arc: 0.95, squint: 0.8, smile: 1, mo: 0.7, mw: 1.3, teeth: 1, tongue: 0.4, blush: 0.25, tilt: -0.1, nod: -3, shine: 1 },
  love: { ...both(0.2, 0.4), open: 0.8, openR: 0.8, squint: 0.3, arc: 0.3, smile: 0.55, blush: 0.75, shine: 1, pupil: 1.18 },
  sad: { ...both(-0.1, 1), open: 0.72, openR: 0.72, smile: -0.75, mw: 0.85, shine: 0.85, tears: 0.45, nod: 6, quiver: 0.35 },
  crying: { ...both(0, 1), open: 0.42, openR: 0.42, squint: 0.7, smile: -1, mo: 0.6, mw: 1.15, tears: 1, quiver: 1, nod: 5, shine: 1, blush: 0.3 },
  angry: { ...both(-0.5, -0.85), open: 0.85, openR: 0.85, squint: 0.45, smile: -0.5, press: 0.6, teeth: 0.5, nose: 0.3, flush: 0.5, pupil: 0.8, vein: 0.25, shine: 0.3 },
  furious: { ...both(-0.8, -1), open: 0.8, openR: 0.8, squint: 0.7, smile: -0.6, mo: 0.55, teeth: 1, mw: 1.2, flush: 1, vein: 1, nose: 0.8, pupil: 0.6, lines: 0.8, shine: 0.1 },
  scared: { ...both(0.8, 0.8), open: 1.28, openR: 1.28, pupil: 0.72, smile: -0.3, mw: 0.8, mo: 0.25, pale: 0.7, sweat: 0.6, quiver: 0.7, back: 3 },
  terrified: { ...both(1, 0.9), open: 1.45, openR: 1.45, pupil: 0.5, smile: -0.2, mo: 1, teeth: 0.3, pale: 1, sweat: 1, quiver: 1, back: 6 },
  shocked: { ...both(1, 0.1), open: 1.4, openR: 1.4, pupil: 0.62, smile: 0, mo: 0.85, mw: 0.75, pale: 0.3, back: 5, shine: 0.4 },
  disgusted: { ...both(-0.2, -0.3), open: 0.62, openR: 0.62, squint: 0.7, smile: -0.8, nose: 1, teeth: 0.5, mo: 0.2, mw: 1.1, back: 5, tongue: 0.2 },
  contempt: { browRL: 0.7, browRR: -0.35, browAL: 0, browAR: -0.4, open: 0.66, openR: 0.66, squint: 0.2, smile: 0.2, skew: 1, tilt: 0.1, nod: -3, press: 0.2 },
  ashamed: { ...both(0, 0.8), open: 0.6, openR: 0.6, smile: -0.2, mw: 0.8, blush: 0.85, nod: 9, press: 0.3, shine: 0.7 },
  greedy: { ...both(0.3, -0.5), open: 0.78, openR: 0.78, squint: 0.5, smile: 0.85, skew: 0.3, teeth: 1, mw: 1.2, shine: 0.95, pupil: 1.1 },
  confused: { browRL: 0.9, browRR: -0.25, browAL: -0.2, browAR: 0, open: 0.9, openR: 0.85, squint: 0.1, smile: -0.1, mw: 0.78, press: 0.3, tilt: -0.12, bite: 0.3 },
  determined: { ...both(-0.35, -0.6), open: 0.86, openR: 0.86, squint: 0.2, press: 1, smile: -0.1, mw: 0.92, lines: 0.3 },
  pain: { ...both(-0.2, 0.6), open: 0.3, openR: 0.3, squint: 1, smile: -0.8, teeth: 1, mo: 0.3, lines: 1, sweat: 0.5, nose: 0.4 },
  bored: { ...both(-0.3, 0), open: 0.5, openR: 0.5, smile: -0.2, mw: 0.9, press: 0.3, nod: 4, shine: 0.3 },
  suspicious: { browRL: 0.6, browRR: -0.5, browAL: 0, browAR: -0.5, open: 0.62, openR: 0.62, squint: 0.35, smile: 0.25, skew: 0.4, press: 0.4 },
};
export const EMO_LIST = Object.keys(EMO);

export function emoFace(name: string, k: number): Face {
  const e = EMO[name] ?? {};
  const out = { ...NEUTRAL };
  (Object.keys(e) as (keyof Face)[]).forEach((key) => {
    out[key] = lerp(NEUTRAL[key], e[key] as number, k);
  });
  return out;
}
export function mixFace(a: Face, b: Face, k: number): Face {
  const out = { ...a };
  (Object.keys(a) as (keyof Face)[]).forEach((key) => {
    out[key] = lerp(a[key], b[key], k);
  });
  return out;
}

export interface FaceCue {
  t: number;
  emo: string;
  k?: number;
  look?: [number, number]; // screen-space eyeline (x: -1 left..1 right, y: -1 up..1 down)
  trans?: number; // morph seconds (>=0.083 = 2 frames)
}
export interface FaceOut {
  face: Face;
  look: [number, number];
}
/** Expression at time t: morph from previous cue to current cue — in-between shapes always exist. */
export function faceAt(cues: FaceCue[], t: number): FaceOut {
  let i = 0;
  while (i + 1 < cues.length && cues[i + 1].t <= t) i++;
  const cur = cues[i];
  const prev = cues[Math.max(0, i - 1)];
  const trans = Math.max(0.083, cur.trans ?? 0.3);
  const kk = i === 0 ? 1 : sstep((t - cur.t) / trans);
  const fa = emoFace(prev.emo, prev.k ?? 1);
  const fb = emoFace(cur.emo, cur.k ?? 1);
  const la = prev.look ?? [0, 0];
  const lb = cur.look ?? la;
  const lk = sstep((t - cur.t) / Math.min(trans, 0.22));
  return { face: mixFace(fa, fb, kk), look: [lerp(la[0], lb[0], lk), lerp(la[1], lb[1], lk)] };
}

/** natural blink schedule: every 2–4 s, ~4 frames long, plus scripted emotional-beat blinks */
export function blinkAt(t: number, seed: number, extra: number[]): number {
  let m = 1;
  const BL = 0.17;
  const one = (t0: number) => {
    const d = t - t0;
    if (d < 0 || d > BL) return 1;
    if (d < 0.045) return 1 - d / 0.045;
    if (d < 0.09) return 0;
    return (d - 0.09) / (BL - 0.09);
  };
  let tb = 0.4 + hash(seed) * 1.5;
  let n = 0;
  while (tb < t + 0.3 && n < 90) {
    m = Math.min(m, one(tb));
    tb += 2 + hash(seed + n * 3.7 + 1) * 2;
    n++;
  }
  for (const e of extra) m = Math.min(m, one(e));
  return clamp(m, 0, 1);
}

// ---------------- LIP SYNC (only for the character speaking their own line) ----------------
export interface Viseme { o: number; w: number; teeth: number; }
const VIS: Record<string, Viseme> = {
  M: { o: 0, w: 0.95, teeth: 0 },
  AA: { o: 0.95, w: 1.0, teeth: 0.3 },
  AI: { o: 0.7, w: 1.12, teeth: 0.5 },
  EE: { o: 0.26, w: 1.38, teeth: 0.8 },
  EH: { o: 0.5, w: 1.12, teeth: 0.4 },
  OO: { o: 0.42, w: 0.52, teeth: 0 },
  OH: { o: 0.68, w: 0.74, teeth: 0 },
  SM: { o: 0.2, w: 0.98, teeth: 0.35 },
  FV: { o: 0.1, w: 1.0, teeth: 1 },
  REST: { o: 0.04, w: 0.95, teeth: 0 },
  PAUSE: { o: 0, w: 0.95, teeth: 0 },
};
interface Tok { v: string; wt: number; }
const LABIAL = new Set("পফবভমbmpBMP".split(""));
function toks(text: string): Tok[] {
  const out: Tok[] = [];
  const chars = Array.from(text);
  const cp = (s?: string) => (s ? s.codePointAt(0)! : 0);
  const isCons = (ch?: string) => {
    const c = cp(ch);
    return (c >= 0x0995 && c <= 0x09b9) || (c >= 0x09dc && c <= 0x09df);
  };
  const isSign = (ch?: string) => {
    const c = cp(ch);
    return (c >= 0x09be && c <= 0x09cc) || c === 0x09cd;
  };
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const nx = chars[i + 1];
    const c = cp(ch);
    if (/[\s]/.test(ch)) { out.push({ v: "REST", wt: 0.45 }); continue; }
    if (/[,;:]/.test(ch)) { out.push({ v: "PAUSE", wt: 1.8 }); continue; }
    if (/[।?!.—\-…]/.test(ch)) { out.push({ v: "PAUSE", wt: 2.6 }); continue; }
    if (c >= 0x0995 && c <= 0x09b9 || (c >= 0x09dc && c <= 0x09df)) {
      if (LABIAL.has(ch)) out.push({ v: "M", wt: 0.55 });
      else if (!isSign(nx)) out.push({ v: isCons(nx) ? "SM" : "EH", wt: 0.8 });
      else out.push({ v: "SM", wt: 0.25 });
      continue;
    }
    switch (ch) {
      case "আ": case "া": out.push({ v: "AA", wt: 1.5 }); break;
      case "অ": out.push({ v: "OH", wt: 1.0 }); break;
      case "ই": case "ঈ": case "ি": case "ী": out.push({ v: "EE", wt: 1.1 }); break;
      case "উ": case "ঊ": case "ু": case "ূ": out.push({ v: "OO", wt: 1.1 }); break;
      case "এ": case "ে": case "ঋ": case "ৃ": out.push({ v: "EH", wt: 1.2 }); break;
      case "ঐ": case "ৈ": out.push({ v: "AI", wt: 1.3 }); break;
      case "ও": case "ো": case "ৌ": case "ঔ": out.push({ v: "OH", wt: 1.3 }); break;
      case "ং": case "ঃ": case "ঁ": out.push({ v: "SM", wt: 0.5 }); break;
      case "্": break;
      default: {
        const l = ch.toLowerCase();
        if ("bmp".includes(l) && /[a-z]/i.test(ch)) out.push({ v: "M", wt: 0.55 });
        else if ("fv".includes(l) && /[a-z]/i.test(ch)) out.push({ v: "FV", wt: 0.6 });
        else if ("a".includes(l) && /[a-z]/i.test(ch)) out.push({ v: "AA", wt: 1.3 });
        else if ("e" === l) out.push({ v: "EH", wt: 1.1 });
        else if ("i" === l) out.push({ v: "EE", wt: 1.0 });
        else if ("o" === l) out.push({ v: "OH", wt: 1.2 });
        else if ("u" === l) out.push({ v: "OO", wt: 1.0 });
        else if (/[a-z]/i.test(ch)) out.push({ v: "SM", wt: 0.6 });
      }
    }
  }
  return out;
}

export interface LipTrack { keys: { t: number; v: Viseme }[]; t0: number; t1: number; }
export function buildLip(text: string, t0: number, t1: number): LipTrack {
  const tk = toks(text);
  const lead = 0.07;
  const tail = 0.1;
  const span = Math.max(0.2, t1 - t0 - lead - tail);
  const W = tk.reduce((s, k) => s + k.wt, 0) || 1;
  let acc = 0;
  const keys = tk.map((k) => {
    const c = acc + k.wt / 2;
    acc += k.wt;
    return { t: t0 + lead + (c / W) * span, v: VIS[k.v] };
  });
  return { keys, t0, t1 };
}
const CLOSED: Viseme = VIS.PAUSE;
/** returns the mouth shape at t and an envelope (0 = silent -> mouth belongs to expression only) */
export function lipAt(track: LipTrack, t: number, endEarly?: number): { v: Viseme; env: number } {
  const end = endEarly !== undefined ? Math.min(endEarly, track.t1) : track.t1;
  if (t < track.t0 || t > end + 0.12 || !track.keys.length) return { v: CLOSED, env: 0 };
  const env = sstep((t - track.t0) / 0.06) * (1 - sstep((t - (end - 0.04)) / 0.12));
  const ks = track.keys;
  let i = 0;
  while (i + 1 < ks.length && ks[i + 1].t <= t) i++;
  const a = ks[i];
  const b = ks[Math.min(i + 1, ks.length - 1)];
  const span = Math.max(0.001, b.t - a.t);
  const k = t < a.t ? 0 : sstep(Math.min(1, (t - a.t) / Math.min(span, 0.11)));
  const base = t < a.t ? CLOSED : a.v;
  const v: Viseme = {
    o: lerp(base.o, b.v.o, t < a.t ? 0 : k),
    w: lerp(base.w, b.v.w, t < a.t ? 0 : k),
    teeth: lerp(base.teeth, b.v.teeth, t < a.t ? 0 : k),
  };
  return { v, env };
}
