// Core animation helpers: math, keyframe tracks, blink scheduler, Bangla lip-sync.

export const W = 1080;
export const H = 1920;
export const FPS = 24;

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (u: number) => u * u * (3 - 2 * u);

export type Ease = "lin" | "smooth" | "out" | "in" | "back";
export function ease(e: Ease | undefined, u: number): number {
  u = clamp(u, 0, 1);
  switch (e) {
    case "lin":
      return u;
    case "out":
      return 1 - Math.pow(1 - u, 3);
    case "in":
      return u * u * u;
    case "back": {
      // tiny follow-through overshoot, then settle
      const c = 1.1;
      const x = u - 1;
      return 1 + (c + 1) * x * x * x + c * x * x;
    }
    default:
      return smooth(u);
  }
}

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ───────── numeric keyframe tracks ─────────
export type Rec = object;
export interface Key<T extends Rec> {
  t: number;
  v: Partial<T>;
  e?: Ease;
}
export interface CKey<T extends Rec> {
  t: number;
  v: T;
  e?: Ease;
}

export function compile<T extends Rec>(keys: Key<T>[], def: T): CKey<T>[] {
  const out: CKey<T>[] = [];
  let cur = { ...def };
  const sorted = [...keys].sort((a, b) => a.t - b.t);
  for (const k of sorted) {
    cur = { ...cur, ...k.v } as T;
    out.push({ t: k.t, v: cur, e: k.e });
  }
  return out;
}

export function sample<T extends Rec>(keys: CKey<T>[], t: number, def: T): T {
  if (!keys.length) return def;
  if (t <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1];
  if (t >= last.t) return last.v;
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const u = ease(b.e, (t - a.t) / (b.t - a.t));
  const av = a.v as Record<string, number>;
  const bv = b.v as Record<string, number>;
  const o: Record<string, number> = {};
  for (const k of Object.keys(av)) o[k] = lerp(av[k], bv[k] ?? av[k], u);
  return o as unknown as T;
}

// ───────── character parameter types ─────────
export interface Face {
  brow: number; // -1 low .. 1 high
  tilt: number; // + worried (inner up) / - angry (inner down)
  asym: number; // raises ONE brow (doubt / joke)
  eye: number; // eye openness 0..1.3
  lx: number; // eyeline -1..1
  ly: number;
  smile: number; // -1 frown .. 1 smile
  mo: number; // resting mouth openness (gasp etc.)
  mw: number; // mouth width scale
  trem: number; // trembling amount 0..1
}
export const FACE0: Face = { brow: 0, tilt: 0, asym: 0, eye: 1, lx: 0, ly: 0, smile: 0.08, mo: 0, mw: 1, trem: 0 };

export const FACES: Record<string, Face> = {
  normal: { ...FACE0 },
  happy: { ...FACE0, brow: 0.3, eye: 0.82, smile: 1, mo: 0.18 },
  angry: { ...FACE0, brow: -0.45, tilt: -1, eye: 0.68, smile: -0.7, mo: 0.08, mw: 0.95 },
  sad: { ...FACE0, brow: 0.1, tilt: 1, eye: 0.62, ly: 0.55, smile: -0.8, mw: 0.85 },
  shocked: { ...FACE0, brow: 1, tilt: 0.2, eye: 1.3, smile: 0, mo: 0.95, mw: 0.62 },
  thinking: { ...FACE0, brow: 0.15, asym: 0.9, eye: 0.72, lx: 0.65, ly: -0.65, smile: -0.12 },
  fear: { ...FACE0, brow: 0.85, tilt: 0.95, eye: 1.25, smile: -0.55, mo: 0.45, mw: 1.1, trem: 1 },
  worry: { ...FACE0, brow: 0.35, tilt: 0.85, eye: 0.95, smile: -0.4 },
  plan: { ...FACE0, brow: -0.1, tilt: -0.4, eye: 0.75, smile: 0.7 },
};
export const face = (name: string, o: Partial<Face> = {}): Partial<Face> => ({ ...FACES[name], ...o });

export interface Head {
  tilt: number; // radians
  yaw: number; // -1 (turn viewer-left) .. 1 (turn viewer-right)
  nod: number; // px down
  pull: number; // px back (shock pull-back)
}
export const HEAD0: Head = { tilt: 0, yaw: 0, nod: 0, pull: 0 };

export interface Body {
  lean: number; // px forward/down
  sway: number; // px sideways
  shrink: number; // 0..1 fear shrink
  shake: number; // tremble
}
export const BODY0: Body = { lean: 0, sway: 0, shrink: 0, shake: 0 };

export type HandPose = "tied" | "rest" | "open" | "fist" | "point" | "count" | "hold" | "palm" | "claw";
export interface ArmKey {
  t: number;
  x: number;
  y: number;
  pose: HandPose;
  n?: number; // fingers for "count"
  e?: Ease;
}
export interface ArmState {
  x: number;
  y: number;
  pose: HandPose;
  n: number;
  moving: number;
}
export function sampleArm(keys: ArmKey[], t: number): ArmState {
  if (!keys.length) return { x: 0, y: 0, pose: "rest", n: 0, moving: 0 };
  if (t <= keys[0].t) return { x: keys[0].x, y: keys[0].y, pose: keys[0].pose, n: keys[0].n ?? 0, moving: 0 };
  const last = keys[keys.length - 1];
  if (t >= last.t) return { x: last.x, y: last.y, pose: last.pose, n: last.n ?? 0, moving: 0 };
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const raw = (t - a.t) / (b.t - a.t);
  const u = ease(b.e, raw);
  return {
    x: lerp(a.x, b.x, u),
    y: lerp(a.y, b.y, u),
    pose: raw < 0.45 ? a.pose : b.pose,
    n: raw < 0.45 ? (a.n ?? 0) : (b.n ?? 0),
    moving: 1,
  };
}

// ───────── blinking: every 2–4 s, closed 1–2 frames ─────────
export function blinkTimes(seed: number, dur: number, first = 1.1): number[] {
  const r = rng(seed);
  const out: number[] = [];
  let t = first + r() * 1.2;
  while (t < dur + 4) {
    out.push(t);
    t += 2 + r() * 2;
  }
  return out;
}
const BLINK_PROFILE = [0.5, 0, 0, 0.45, 0.85];
export function blinkFactor(times: number[], extra: number[], t: number): number {
  let f = 1;
  const all = times.concat(extra);
  for (const tb of all) {
    const d = t - tb;
    if (d < 0 || d > 5 / FPS) continue;
    const idx = Math.min(BLINK_PROFILE.length - 1, Math.floor(d * FPS + 1e-6));
    f = Math.min(f, BLINK_PROFILE[idx]);
  }
  return f;
}

// ───────── lip sync ─────────
export type Viseme = "rest" | "M" | "AA" | "OO" | "EE" | "SM";
export interface MouthShape {
  w: number;
  h: number;
}
export const VISEMES: Record<Viseme, MouthShape> = {
  rest: { w: 0.9, h: 0 },
  M: { w: 0.8, h: 0 },
  AA: { w: 1.0, h: 0.9 },
  OO: { w: 0.5, h: 0.62 },
  EE: { w: 1.2, h: 0.22 },
  SM: { w: 0.72, h: 0.34 },
};

interface Tok {
  v: Viseme;
  wgt: number;
}
const WGT: Record<Viseme, number> = { rest: 1, M: 0.55, AA: 1.25, OO: 1.1, EE: 1, SM: 0.7 };

const cp = (c: string) => c.codePointAt(0) ?? 0;
const isCons = (c: number) => (c >= 0x0995 && c <= 0x09b9) || c === 0x09dc || c === 0x09dd || c === 0x09df || c === 0x09ce;
const LABIAL = new Set([0x09ae, 0x09ac, 0x09aa, 0x09ad, 0x09ab]);
const INDEP: Record<number, Viseme> = {
  0x0985: "SM",
  0x0986: "AA",
  0x0987: "EE",
  0x0988: "EE",
  0x0989: "OO",
  0x098a: "OO",
  0x098b: "EE",
  0x098f: "EE",
  0x0990: "EE",
  0x0993: "OO",
  0x0994: "OO",
};
const MATRA: Record<number, Viseme> = {
  0x09be: "AA",
  0x09bf: "EE",
  0x09c0: "EE",
  0x09c1: "OO",
  0x09c2: "OO",
  0x09c3: "EE",
  0x09c7: "EE",
  0x09c8: "EE",
  0x09cb: "OO",
  0x09cc: "OO",
};

export function buildVisemes(raw: string): Tok[] {
  const chars = Array.from(raw.replace(/\*/g, ""));
  const toks: Tok[] = [];
  const push = (v: Viseme, w?: number) => toks.push({ v, wgt: w ?? WGT[v] });
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const c = cp(ch);
    if (isCons(c)) {
      const lab = LABIAL.has(c);
      const nx = chars[i + 1] ? cp(chars[i + 1]) : 0;
      if (lab) push("M");
      if (nx === 0x09cd) {
        i += 1; // conjunct: no vowel for this consonant
        continue;
      }
      if (MATRA[nx]) {
        push(MATRA[nx]);
        i += 1;
      } else if (c !== 0x09ce) {
        push("SM");
      } else {
        push("SM", 0.5);
      }
      continue;
    }
    if (INDEP[c]) {
      push(INDEP[c]);
      continue;
    }
    if (c === 0x0982 || c === 0x0981) {
      push("SM", 0.5);
      continue;
    }
    if (c >= 0x09e6 && c <= 0x09ef) {
      push("AA", 1.2);
      continue;
    }
    if (ch === "," || ch === ";" || ch === ":") push("rest", 1.6);
    else if (ch === "।" || ch === "." || ch === "!" || ch === "?") push("rest", 2.4);
    else if (ch === "—" || ch === "–" || ch === "…") push("rest", 2);
  }
  // merge consecutive rests
  const merged: Tok[] = [];
  for (const t of toks) {
    const last = merged[merged.length - 1];
    if (last && last.v === "rest" && t.v === "rest") last.wgt += t.wgt;
    else merged.push({ ...t });
  }
  while (merged.length && merged[merged.length - 1].v === "rest") merged.pop();
  return merged;
}

export interface Mouth {
  w: number;
  h: number;
  speaking: boolean;
  active: boolean;
  viseme: Viseme;
}

const cache = new Map<string, { toks: Tok[]; total: number }>();
export function mouthAt(text: string, start: number, end: number, t: number): Mouth {
  if (t < start || t > end) return { w: VISEMES.rest.w, h: 0, speaking: false, active: false, viseme: "rest" };
  let c = cache.get(text);
  if (!c) {
    const toks = buildVisemes(text);
    c = { toks, total: toks.reduce((s, k) => s + k.wgt, 0) || 1 };
    cache.set(text, c);
  }
  const pos = ((t - start) / (end - start)) * c.total;
  let acc = 0;
  let idx = 0;
  for (; idx < c.toks.length; idx++) {
    if (acc + c.toks[idx].wgt > pos) break;
    acc += c.toks[idx].wgt;
  }
  if (idx >= c.toks.length) return { w: VISEMES.rest.w, h: 0, speaking: false, active: false, viseme: "rest" };
  const cur = c.toks[idx];
  const prev = c.toks[idx - 1];
  const u = (pos - acc) / cur.wgt;
  const a = VISEMES[prev ? prev.v : "rest"];
  const b = VISEMES[cur.v];
  const k = smooth(clamp(u / 0.45, 0, 1));
  return { w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), speaking: cur.v !== "rest", active: true, viseme: cur.v };
}

// ───────── script data types ─────────
export type Speaker = "ref" | "shayan" | "sfx";
export interface Line {
  start: number;
  end: number;
  speaker: Speaker;
  text: string; // subtitle text, *word* = yellow key word
  say?: string; // spoken text (defaults to text without markers)
  mood?: "whisper" | "normal" | "scared" | "creep";
}

export interface Shot {
  t: number;
  x: number;
  y: number;
  z: number;
  // optional slow push-in (only on the biggest emotional line)
  toZ?: number;
  until?: number;
}

export interface Sfx {
  t: number;
  kind:
    | "crack"
    | "drone"
    | "rope"
    | "burn"
    | "whoosh"
    | "screech"
    | "stab"
    | "thud"
    | "whisper"
    | "gulp";
  dur?: number;
}
