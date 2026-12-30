import { clamp, lerp, sstep, rnd, noise1 } from "./math";

export const FK = [
  "eye", "pup", "lx", "ly", "bL", "bR", "bA", "mS", "mO", "mW", "teeth", "tongue",
  "blush", "tear", "sweat", "pale", "red", "nose", "smirk", "squint", "vein", "melt",
  "sunDrop", "sun",
] as const;
export type Face = Record<(typeof FK)[number], number>;

export const NEUTRAL: Face = {
  eye: 1, pup: 1, lx: 0, ly: 0, bL: 0, bR: 0, bA: 0, mS: 0.08, mO: 0, mW: 0, teeth: 0, tongue: 0,
  blush: 0, tear: 0, sweat: 0, pale: 0, red: 0, nose: 0, smirk: 0, squint: 0, vein: 0, melt: 0,
  sunDrop: 0, sun: 1,
};

export const EXPR: Record<string, Partial<Face>> = {
  neutral: {},
  deadpan: { eye: 0.62, bL: -0.1, bR: -0.1, mS: 0 },
  proud: { eye: 0.85, bL: 0.25, bR: 0.38, bA: -0.1, mS: 0.85, mW: 0.35, squint: 0.4, smirk: 0.3, ly: -0.1, mO: 0.08 },
  smug: { eye: 0.7, bL: 0.45, bR: -0.1, bA: -0.15, mS: 0.55, smirk: 0.9, squint: 0.25 },
  grin: { eye: 0.85, bL: 0.5, bR: 0.5, mS: 1, mO: 0.3, mW: 0.8, teeth: 1, squint: 0.6, blush: 0.15 },
  joy: { eye: 0.6, bL: 0.6, bR: 0.6, mS: 1, mO: 0.5, mW: 0.7, teeth: 1, squint: 0.9, blush: 0.3 },
  laugh: { eye: 0.08, bL: 0.5, bR: 0.5, mS: 1, mO: 0.8, mW: 0.6, teeth: 1, tongue: 0.5, squint: 1 },
  sad: { eye: 0.6, bL: 0.15, bR: 0.15, bA: 0.9, mS: -0.7, mW: -0.2, ly: 0.55, tear: 0.45 },
  cry: { eye: 0.3, bL: 0.1, bR: 0.1, bA: 1, mS: -1, mO: 0.35, mW: 0.3, teeth: 0.3, tear: 1, blush: 0.3, ly: 0.4, squint: 0.3 },
  angry: { eye: 0.65, bL: -0.6, bR: -0.6, bA: -0.9, mS: -0.5, mO: 0.05, mW: 0.2, nose: 0.5, red: 0.5 },
  rage: { eye: 0.6, bL: -0.8, bR: -0.8, bA: -1, mS: -0.6, mO: 0.6, mW: 0.5, teeth: 1, nose: 1, red: 1, vein: 1 },
  fear: { eye: 1.25, pup: 0.55, bL: 0.9, bR: 0.9, bA: 0.8, mS: -0.4, mO: 0.2, mW: 0.1, pale: 0.6, sweat: 0.8 },
  terror: { eye: 1.4, pup: 0.4, bL: 1, bR: 1, bA: 0.9, mS: -0.4, mO: 0.75, mW: 0.2, teeth: 0.5, pale: 1, sweat: 1 },
  shock: { eye: 1.3, pup: 0.6, bL: 1, bR: 1, bA: 0.2, mS: -0.1, mO: 0.6, mW: -0.3, pale: 0.3 },
  surprise: { eye: 1.2, bL: 0.9, bR: 0.9, mS: 0, mO: 0.5, mW: -0.4 },
  gasp: { eye: 1.2, bL: 0.9, bR: 0.9, mS: -0.1, mO: 0.7, mW: -0.5 },
  disgust: { eye: 0.55, bL: -0.2, bR: -0.2, bA: -0.5, mS: -0.7, mO: 0.2, mW: 0.4, teeth: 0.4, nose: 1, tongue: 0.3 },
  contempt: { eye: 0.55, bL: 0.5, bR: -0.3, bA: -0.2, mS: 0, smirk: 1, lx: 0.6 },
  shame: { eye: 0.55, bA: 0.7, mS: -0.3, ly: 0.9, lx: -0.2, blush: 0.5, bL: 0.1, bR: 0.1 },
  cunning: { eye: 0.6, bA: -0.5, mS: 0.8, smirk: 0.6, teeth: 0.7, mO: 0.2, mW: 0.6, squint: 0.4 },
  think: { eye: 0.8, bL: 0.6, bR: -0.2, mS: -0.1, mW: -0.3, lx: 0.5, ly: -0.7 },
  calc: { eye: 0.8, bL: 0.7, bR: 0.1, bA: -0.2, mS: -0.15, lx: 0.4, ly: -0.85 },
  determined: { eye: 0.8, bL: -0.4, bR: -0.4, bA: -0.5, mS: -0.2, mW: 0.1 },
  pain: { eye: 0.2, bL: -0.1, bR: -0.1, bA: 0.6, mS: -0.8, mO: 0.3, mW: 0.4, teeth: 1, nose: 0.6, squint: 0.8, sweat: 0.5 },
  bored: { eye: 0.45, bL: -0.3, bR: -0.3, mS: -0.2 },
  suspicious: { eye: 0.55, bL: 0.7, bR: -0.5, bA: -0.3, mS: -0.1, lx: 0.9, smirk: 0.3 },
  worry: { eye: 0.9, bL: 0.4, bR: 0.4, bA: 0.8, mS: -0.4, mW: -0.1, ly: 0.2 },
  relief: { eye: 0.45, bA: 0.4, mS: 0.6, blush: 0.3, squint: 0.5, mO: 0.15 },
  stern: { eye: 0.7, bL: -0.45, bR: -0.45, bA: -0.5, mS: -0.35, mW: 0.2 },
  clench: { eye: 0.7, bL: -0.6, bR: -0.5, bA: -0.7, mS: -0.4, mO: 0.15, teeth: 1, mW: 0.5, red: 0.3, nose: 0.3, vein: 0.5 },
  melt: { eye: 0.7, bA: 0.9, mS: -0.9, melt: 1, sweat: 1, pale: 0.4, bL: 0.3, bR: 0.3 },
  numb: { eye: 0.7, bA: 0.5, mS: -0.1, ly: 0.3 },
  wince: { eye: 0.3, bA: 0.5, mS: -0.5, mO: 0.15, teeth: 0.7, mW: 0.5, squint: 0.6 },
  gape: { eye: 1.05, bL: 0.7, bR: 0.7, mS: -0.1, mO: 0.75, mW: -0.2 },
  polite: { eye: 0.85, bL: 0.2, bR: 0.2, mS: 0.5, mW: 0.2, squint: 0.2 },
  sleepy: { eye: 0.3, bL: -0.1, bR: -0.1, mS: -0.1 },
  dead: { eye: 0.55, bA: 0.3, mS: -0.2, ly: 0.2, pup: 0.8 },
};

export function faceFrom(name: string, k = 1): Face {
  const e = EXPR[name] ?? {};
  const f = { ...NEUTRAL };
  for (const key of FK) {
    if (e[key] !== undefined) f[key] = lerp(NEUTRAL[key], e[key] as number, k);
  }
  return f;
}
export function lerpFace(a: Face, b: Face, k: number): Face {
  const r = {} as Face;
  for (const key of FK) r[key] = lerp(a[key], b[key], k);
  return r;
}

/** [time, expression, transitionSeconds?, intensity(0..1)?]  -- morphs, never swaps */
export type FaceKey = [number, string | Partial<Face>, number?, number?];
function keyFace(k: FaceKey): Face {
  const [, e, , inten] = k;
  if (typeof e === "string") return faceFrom(e, inten ?? 1);
  return { ...NEUTRAL, ...e };
}
export function faceTrack(t: number, ks: FaceKey[]): Face {
  let idx = -1;
  for (let i = 0; i < ks.length; i++) if (t >= ks[i][0]) idx = i;
  if (idx < 0) return keyFace(ks[0]);
  const cur = keyFace(ks[idx]);
  if (idx === 0) return cur;
  const prev = keyFace(ks[idx - 1]);
  const dur = ks[idx][2] ?? 0.35;
  return lerpFace(prev, cur, sstep((t - ks[idx][0]) / dur));
}

/** blink 0..1 (1 = fully closed); every 2-4s, sometimes double blink */
export function blinkAt(t: number, seed: number): number {
  const period = 3.1;
  const n = Math.floor(t / period);
  let amt = 0;
  for (let i = n - 1; i <= n; i++) {
    const b = i * period + rnd(i * 3.3 + seed) * 2.0 + 0.35;
    const dbl = rnd(i * 7.1 + seed) > 0.75;
    const dur = 0.2;
    for (let j = 0; j <= (dbl ? 1 : 0); j++) {
      const d = t - (b + j * 0.34);
      if (d >= 0 && d <= dur) {
        const x = d / dur;
        amt = Math.max(amt, x < 0.4 ? x / 0.4 : 1 - (x - 0.4) / 0.6);
      }
    }
  }
  return clamp(amt * 1.25);
}

export interface FaceFinish {
  seed: number;
  asym?: number;
  slowBlink?: number; // extra close amount for sleepy / thinking
  forceBlink?: number[]; // emotional-beat blink times
}
/** add blink, micro saccades, asymmetry */
export function finishFace(f: Face, t: number, o: FaceFinish): Face {
  const r = { ...f };
  let bl = blinkAt(t, o.seed);
  if (o.forceBlink) {
    for (const bt of o.forceBlink) {
      const d = t - bt;
      if (d >= 0 && d < 0.2) bl = Math.max(bl, clamp(d < 0.08 ? d / 0.08 : 1 - (d - 0.08) / 0.12));
    }
  }
  r.eye = r.eye * (1 - bl) + (r.eye < 0.15 ? 0 : 0);
  r.lx += noise1(t * 1.6, o.seed) * 0.06;
  r.ly += noise1(t * 1.3, o.seed + 4) * 0.04;
  const a = o.asym ?? 0;
  r.bL += a * 0.1;
  r.bR -= a * 0.06;
  r.smirk += a * 0.12;
  return r;
}

/* ───────── LIP SYNC (Bangla) ───────── */
export interface Viseme { o: number; w: number; teeth: number }
const VIS: Record<string, Viseme> = {
  M: { o: 0, w: -0.15, teeth: 0 },
  A: { o: 1, w: 0.15, teeth: 0.3 },
  O: { o: 0.55, w: -0.95, teeth: 0 },
  E: { o: 0.32, w: 0.95, teeth: 1 },
  I: { o: 0.25, w: 0.3, teeth: 0.4 },
  C: { o: 0.2, w: 0.1, teeth: 0.2 },
  R: { o: 0, w: 0, teeth: 0 },
};
const LAB = new Set("পফবভম".split(""));
const VOW: Record<string, string> = {
  "অ": "O", "আ": "A", "ই": "E", "ঈ": "E", "উ": "O", "ঊ": "O", "এ": "E", "ঐ": "E", "ও": "O", "ঔ": "O",
  "া": "A", "ি": "E", "ী": "E", "ু": "O", "ূ": "O", "ে": "E", "ৈ": "E", "ো": "O", "ৌ": "O", "ৃ": "I",
};
export interface VisTrack { t0: number; dur: number; toks: { v: string; a: number; b: number }[] }
export function visemeTrack(text: string, t0: number, dur: number): VisTrack {
  const raw: { v: string; w: number }[] = [];
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (VOW[ch]) raw.push({ v: VOW[ch], w: 1.15 });
    else if ((code >= 0x0995 && code <= 0x09b9) || (code >= 0x09dc && code <= 0x09df)) raw.push({ v: LAB.has(ch) ? "M" : "C", w: LAB.has(ch) ? 0.55 : 0.5 });
    else if (ch === " ") raw.push({ v: "R", w: 0.3 });
    else if ("।,?!:;".includes(ch)) raw.push({ v: "R", w: 1.3 });
    else if (/[aeiou]/i.test(ch)) raw.push({ v: "A", w: 1 });
  }
  const total = raw.reduce((s, r) => s + r.w, 0) || 1;
  let acc = 0;
  const toks = raw.map((r) => {
    const a = acc / total;
    acc += r.w;
    return { v: r.v, a, b: acc / total };
  });
  return { t0, dur, toks };
}
export function visemeAt(tr: VisTrack | null, t: number): Viseme | null {
  if (!tr) return null;
  const p = (t - tr.t0) / tr.dur;
  if (p < -0.02 || p > 1.02) return null;
  const toks = tr.toks;
  let i = toks.findIndex((k) => p >= k.a && p < k.b);
  if (i < 0) i = toks.length - 1;
  const cur = VIS[toks[i].v];
  const nxt = VIS[toks[Math.min(i + 1, toks.length - 1)].v];
  const span = toks[i].b - toks[i].a;
  const q = sstep(((p - toks[i].a) / span - 0.55) / 0.45);
  return { o: lerp(cur.o, nxt.o, q), w: lerp(cur.w, nxt.w, q), teeth: lerp(cur.teeth, nxt.teeth, q) };
}
/** mix a viseme over an emotional face — mouth carries the emotion while speaking */
export function speak(f: Face, v: Viseme | null, emotion = 0): Face {
  if (!v) return f;
  const r = { ...f };
  r.mO = clamp(f.mO * 0.35 + v.o * (0.85 + emotion * 0.2));
  r.mW = clamp(f.mW * 0.5 + v.w, -1, 1);
  r.teeth = clamp(Math.max(f.teeth * 0.6, v.teeth * (0.5 + emotion * 0.5)));
  return r;
}
