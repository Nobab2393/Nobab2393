// Face acting: expression presets, smooth transitions, blinking and Bangla lip sync.
import { clamp, hash, lerp, smooth } from "./util";

export interface Face {
  browL: number; // -1 slammed down .. +1 raised high
  browR: number;
  tilt: number; // -1 angry (inner corners down) .. +1 sad (inner corners up)
  eye: number; // 0 closed .. 1 normal .. 1.4 wide
  pupil: number; // 0.5 tiny .. 1.2 big
  lookX: number;
  lookY: number;
  open: number; // mouth open from emotion (0..1)
  smile: number; // -1 frown .. 1 big smile
  smirk: number; // 0..1 one corner up
  width: number; // mouth width multiplier
  blush: number;
  tear: number;
  sweat: number;
  cheek: number; // cheek lift (real smile squeezes eyes)
  nose: number; // nose wrinkle
  teeth: number; // show teeth
  flush: number; // anger red
  pale: number; // fear pale
  dizzy: number; // spiral eyes
  tremble: number; // quivering lip / brows
  wink: number; // closes the right eye
}

export const NEUTRAL: Face = {
  browL: 0, browR: 0, tilt: 0, eye: 1, pupil: 1, lookX: 0, lookY: 0, open: 0, smile: 0, smirk: 0,
  width: 1, blush: 0, tear: 0, sweat: 0, cheek: 0, nose: 0, teeth: 0, flush: 0, pale: 0, dizzy: 0,
  tremble: 0, wink: 0,
};

export type ExprName =
  | "neutral" | "happy" | "grin" | "laugh" | "angry" | "rage" | "sad" | "cry" | "shock" | "fear"
  | "smirk" | "contempt" | "think" | "deadpan" | "pain" | "shame" | "cunning" | "relief" | "doubt"
  | "dizzy" | "sleepy" | "plead" | "proud" | "sip" | "bliss" | "grimace";

const P: Record<ExprName, Partial<Face>> = {
  neutral: {},
  happy: { browL: 0.35, browR: 0.3, eye: 0.92, cheek: 0.6, smile: 0.7 },
  grin: { browL: 0.5, browR: 0.45, eye: 0.88, cheek: 0.85, smile: 0.95, open: 0.28, teeth: 1, width: 1.25 },
  laugh: { browL: 0.55, browR: 0.5, eye: 0.6, cheek: 1, smile: 1, open: 0.75, teeth: 1, width: 1.3 },
  angry: { browL: -0.6, browR: -0.55, tilt: -0.9, eye: 0.72, smile: -0.5, teeth: 0.7, nose: 0.4, flush: 0.55, width: 1.1, open: 0.08 },
  rage: { browL: -0.9, browR: -0.8, tilt: -1, eye: 0.62, smile: -0.8, open: 0.55, teeth: 1, nose: 0.9, flush: 1, width: 1.2 },
  sad: { browL: 0.2, browR: 0.3, tilt: 0.9, eye: 0.72, smile: -0.6, tear: 0.35, lookY: 0.5, width: 0.9, tremble: 0.3 },
  cry: { browL: 0.3, browR: 0.35, tilt: 1, eye: 0.5, smile: -0.95, open: 0.45, tear: 1, tremble: 0.8, width: 1.1, blush: 0.4 },
  shock: { browL: 1, browR: 1, eye: 1.38, pupil: 0.6, open: 0.7, width: 0.7 },
  fear: { browL: 0.7, browR: 0.8, tilt: 0.85, eye: 1.3, pupil: 0.55, open: 0.35, smile: -0.5, sweat: 1, pale: 1, width: 0.95, tremble: 0.7 },
  smirk: { browL: 0.55, browR: -0.1, eye: 0.72, smile: 0.3, smirk: 1, cheek: 0.25 },
  contempt: { browL: 0.7, browR: -0.25, eye: 0.58, smile: -0.1, smirk: 0.85, lookX: 0.7, cheek: 0.1 },
  think: { browL: 0.65, browR: -0.1, eye: 0.88, lookX: 0.6, lookY: -0.7, smile: -0.1, width: 0.7 },
  deadpan: { browL: -0.1, browR: -0.05, tilt: 0.35, eye: 0.62, smile: -0.4, width: 0.9 },
  pain: { browL: -0.3, browR: -0.3, tilt: 0.7, eye: 0.3, smile: -0.7, open: 0.4, teeth: 1, sweat: 0.7, nose: 0.5 },
  shame: { browL: 0.1, browR: 0.15, tilt: 0.7, eye: 0.7, lookY: 0.85, lookX: -0.5, smile: -0.3, blush: 0.8, width: 0.8 },
  cunning: { browL: 0.3, browR: -0.4, tilt: -0.5, eye: 0.62, smile: 0.7, smirk: 0.5, teeth: 0.8, open: 0.1 },
  relief: { browL: 0.2, browR: 0.2, tilt: 0.3, eye: 0.62, smile: 0.5, blush: 0.4, cheek: 0.4 },
  doubt: { browL: 0.9, browR: -0.5, eye: 0.85, smile: -0.1, smirk: 0.4, lookX: -0.4 },
  dizzy: { browL: 0.2, browR: 0.1, eye: 1, dizzy: 1, open: 0.3, smile: -0.2, width: 0.8, tremble: 0.5 },
  sleepy: { browL: 0, browR: 0, eye: 0.38, smile: -0.1, open: 0.1 },
  plead: { browL: 0.4, browR: 0.45, tilt: 1, eye: 1.1, pupil: 1.2, smile: -0.3, tear: 0.3, width: 0.8 },
  proud: { browL: 0.3, browR: 0.25, eye: 0.7, smile: 0.45, cheek: 0.3, lookY: -0.2 },
  sip: { browL: 0.2, browR: 0.2, eye: 0.35, smile: 0.4, cheek: 0.6, blush: 0.15, width: 0.7 },
  bliss: { browL: 0.3, browR: 0.3, tilt: 0.3, eye: 0.3, cheek: 1, smile: 0.85, blush: 0.3 },
  grimace: { browL: 0.1, browR: 0.1, tilt: 0.5, eye: 0.6, smile: -0.4, open: 0.2, teeth: 1, width: 1.3, sweat: 0.5 },
};

const FKEYS = Object.keys(NEUTRAL) as Array<keyof Face>;

export function targetFace(name: ExprName, intensity = 1): Face {
  const p = P[name];
  const out = { ...NEUTRAL };
  for (const k of FKEYS) {
    const v = p[k];
    if (v !== undefined) out[k] = NEUTRAL[k] + (v - NEUTRAL[k]) * intensity;
  }
  return out;
}

const tcache = new Map<string, Face>();
function tf(name: ExprName, i: number): Face {
  const key = name + i;
  let f = tcache.get(key);
  if (!f) {
    f = targetFace(name, i);
    tcache.set(key, f);
  }
  return f;
}

export function lerpFace(a: Face, b: Face, t: number): Face {
  const o = { ...a };
  for (const k of FKEYS) o[k] = lerp(a[k], b[k], t);
  return o;
}

/** [time, expression, intensity (1 = full), transition seconds] */
export type FaceKey = [number, ExprName, number?, number?];

export function faceAt(track: FaceKey[], t: number): Face {
  let i = -1;
  for (let j = 0; j < track.length; j++) if (track[j][0] <= t) i = j;
  if (i < 0) return tf(track[0][1], track[0][2] ?? 1);
  const cur = tf(track[i][1], track[i][2] ?? 1);
  if (i === 0) return cur;
  const prev = tf(track[i - 1][1], track[i - 1][2] ?? 1);
  const dur = track[i][3] ?? 0.28;
  const u = smooth((t - track[i][0]) / dur);
  return u >= 1 ? cur : lerpFace(prev, cur, u);
}

// ---------------- blinking ----------------
function blinkShape(d: number): number {
  const D = 0.17;
  if (d < 0 || d > D) return 0;
  const u = d / D;
  return u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65;
}
/** natural blink every ~2-4 s plus optional emotional extra blinks */
export function blinkAt(t: number, seed: number, extra: number[] = []): number {
  const P2 = 2.8;
  const i = Math.floor(t / P2);
  let b = 0;
  for (let j = i - 1; j <= i + 1; j++) {
    const s = j * P2 + 0.5 + 0.9 * hash(j + seed * 13.7);
    b = Math.max(b, blinkShape(t - s));
    // occasional double blink
    if (hash(j * 5.1 + seed) > 0.82) b = Math.max(b, blinkShape(t - s - 0.26));
  }
  for (const e of extra) b = Math.max(b, blinkShape(t - e));
  return b;
}

// ---------------- Bangla lip sync ----------------
export interface Vis {
  o: number; // mouth open
  w: number; // width
  teeth: number;
  press: number; // lips pressed (M/B/P)
}
const V: Record<string, Vis> = {
  X: { o: 0, w: 1, teeth: 0, press: 0 },
  AA: { o: 1, w: 0.95, teeth: 0.3, press: 0 },
  E: { o: 0.5, w: 1.3, teeth: 0.8, press: 0 },
  EE: { o: 0.3, w: 1.5, teeth: 1, press: 0 },
  OO: { o: 0.5, w: 0.4, teeth: 0, press: 0 },
  O: { o: 0.72, w: 0.62, teeth: 0, press: 0 },
  OS: { o: 0.38, w: 0.8, teeth: 0.2, press: 0 },
  M: { o: 0, w: 0.92, teeth: 0, press: 1 },
  T: { o: 0.2, w: 1.1, teeth: 1, press: 0 },
  K: { o: 0.34, w: 0.9, teeth: 0.3, press: 0 },
  H: { o: 0.42, w: 0.95, teeth: 0.2, press: 0 },
  NG: { o: 0.1, w: 1, teeth: 0.5, press: 0 },
  SH: { o: 0.24, w: 0.72, teeth: 0.8, press: 0 },
};

const INDEP: Record<string, [string, number]> = {
  "অ": ["O", 0.9], "আ": ["AA", 1.25], "ই": ["EE", 1], "ঈ": ["EE", 1.2], "উ": ["OO", 1], "ঊ": ["OO", 1.2],
  "ঋ": ["EE", 0.9], "এ": ["E", 1], "ঐ": ["E", 1.1], "ও": ["O", 1], "ঔ": ["O", 1.1],
};
const SIGN: Record<string, [string, number]> = {
  "া": ["AA", 1.25], "ি": ["EE", 1], "ী": ["EE", 1.2], "ু": ["OO", 1], "ূ": ["OO", 1.2], "ৃ": ["EE", 0.8],
  "ে": ["E", 1], "ৈ": ["E", 1.1], "ো": ["O", 1], "ৌ": ["O", 1.1],
};
const CONS: Record<string, string> = {
  "প": "M", "ফ": "M", "ব": "M", "ভ": "M", "ম": "M",
  "ক": "K", "খ": "K", "গ": "K", "ঘ": "K", "ঙ": "K",
  "চ": "SH", "ছ": "SH", "জ": "SH", "ঝ": "SH", "ঞ": "SH", "য": "SH", "শ": "SH", "ষ": "SH", "স": "SH", "য়": "SH",
  "ট": "T", "ঠ": "T", "ড": "T", "ঢ": "T", "ণ": "T", "ত": "T", "থ": "T", "দ": "T", "ধ": "T", "ন": "T",
  "র": "T", "ল": "T", "ড়": "T", "ঢ়": "T", "হ": "H", "ৎ": "T", "য়্": "SH",
};

interface Tok {
  v: string;
  w: number;
  vowel: boolean;
}

export function tokenize(text: string): Tok[] {
  const ch = Array.from(text.replace(/\*/g, ""));
  const out: Tok[] = [];
  const isBreak = (c: string | undefined) => c === undefined || c === " " || /[,;—–।!?.…:]/.test(c);
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (c === " ") out.push({ v: "X", w: 0.38, vowel: false });
    else if (c === "," || c === ";" || c === ":") out.push({ v: "X", w: 1.3, vowel: false });
    else if (c === "—" || c === "–") out.push({ v: "X", w: 1.0, vowel: false });
    else if (c === "।" || c === "!" || c === "?" || c === "." || c === "…") out.push({ v: "X", w: 1.6, vowel: false });
    else if (INDEP[c]) out.push({ v: INDEP[c][0], w: INDEP[c][1], vowel: true });
    else if (SIGN[c]) out.push({ v: SIGN[c][0], w: SIGN[c][1], vowel: true });
    else if (c === "ং" || c === "ঁ") out.push({ v: "NG", w: 0.4, vowel: false });
    else if (c === "ঃ") out.push({ v: "H", w: 0.35, vowel: false });
    else if (CONS[c]) {
      out.push({ v: CONS[c], w: 0.55, vowel: false });
      const n = ch[i + 1];
      const nextIsMod = n !== undefined && (SIGN[n] !== undefined || n === "্" || n === "়");
      if (!nextIsMod && !isBreak(n)) out.push({ v: "OS", w: 0.5, vowel: true });
    }
    // everything else (hasanta, nukta, quotes, latin) is silent
  }
  return out;
}

export function vowelCount(text: string): number {
  return tokenize(text).filter((t) => t.vowel).length;
}
/** natural spoken duration estimate in seconds */
export function naturalDuration(text: string): number {
  const toks = tokenize(text);
  let w = 0;
  for (const t of toks) w += t.w;
  return w * 0.068;
}

export interface LipTrack {
  t0: number;
  t1: number;
  toks: Array<{ a: number; b: number; v: string; vowel: boolean }>;
}

export function buildLip(text: string, t0: number, t1: number): LipTrack {
  const toks = tokenize(text);
  let total = 0;
  for (const t of toks) total += t.w;
  const k = (t1 - t0) / (total || 1);
  let at = t0;
  const out: LipTrack["toks"] = [];
  for (const t of toks) {
    out.push({ a: at, b: at + t.w * k, v: t.v, vowel: t.vowel });
    at += t.w * k;
  }
  return { t0, t1, toks: out };
}

const REST: Vis = V.X;

export function lipAt(track: LipTrack | null, t: number): { vis: Vis; speaking: boolean } {
  if (!track || t < track.t0 || t > track.t1) return { vis: REST, speaking: false };
  const toks = track.toks;
  let lo = 0;
  let hi = toks.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (toks[mid].a <= t) lo = mid;
    else hi = mid - 1;
  }
  const cur = toks[lo];
  const prev = toks[lo - 1] ?? cur;
  const dur = Math.max(0.001, cur.b - cur.a);
  const u = smooth(clamp((t - cur.a) / Math.min(dur, 0.06)));
  const a = V[prev.v];
  const b = V[cur.v];
  return {
    vis: {
      o: lerp(a.o, b.o, u),
      w: lerp(a.w, b.w, u),
      teeth: lerp(a.teeth, b.teeth, u),
      press: lerp(a.press, b.press, u),
    },
    speaking: true,
  };
}
