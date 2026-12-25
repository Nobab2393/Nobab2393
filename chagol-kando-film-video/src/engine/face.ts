// Face acting system: continuous parameters, emotion presets with intensity, smooth transitions,
// blink generator and Bangla lip-sync (viseme) generator. Everything is a pure function of time.
import { clamp, hash, lerp, noise, sstep } from "./core";

export const NEUTRAL = {
  eyeL: 1, eyeR: 1, squint: 0, tilt: 0,
  browL: 0, browR: 0, tiltL: 0, tiltR: 0,
  lookX: 0, lookY: 0, pupil: 1, shine: 1, wet: 0, happy: 0,
  open: 0, wide: 1, round: 0, smile: 0.12, smirk: 0, teeth: 0, tongue: 0, press: 0, bite: 0,
  blush: 0, pale: 0, red: 0, sweat: 0, tears: 0, wrinkle: 0, forehead: 0, vein: 0, flare: 0,
  roll: 0, headY: 0, melt: 0,
};
export type Face = typeof NEUTRAL;
export type FaceKey = keyof Face;
type P = Partial<Face>;

export const PRESETS: Record<string, P> = {
  neutral: {},
  joy: { eyeL: 0.85, eyeR: 0.85, squint: 0.75, happy: 0.8, browL: 0.5, browR: 0.5, smile: 1, open: 0.35, wide: 1.3, teeth: 1, blush: 0.15, shine: 1.5 },
  proud: { eyeL: 0.85, eyeR: 0.85, squint: 0.3, browL: 0.3, browR: 0.5, tilt: 0.1, smile: 0.85, smirk: 0.3, teeth: 0.5, open: 0.08, shine: 1.4, headY: -5, roll: -0.05 },
  love: { eyeL: 0.7, eyeR: 0.7, squint: 0.4, browL: 0.3, browR: 0.3, tiltL: -0.4, tiltR: -0.4, smile: 0.65, blush: 0.8, shine: 1.6, wet: 0.3 },
  sad: { eyeL: 0.65, eyeR: 0.65, tilt: -0.6, browL: 0.15, browR: 0.15, tiltL: -1, tiltR: -1, smile: -0.8, wet: 0.8, headY: 6, lookY: 0.6, shine: 0.6, press: 0.25, tears: 0.35 },
  cry: { eyeL: 0.4, eyeR: 0.4, squint: 0.4, tilt: -0.7, browL: 0.2, browR: 0.2, tiltL: -1, tiltR: -1, smile: -1, open: 0.3, wide: 1.1, wet: 1, tears: 1, blush: 0.5, headY: 8, lookY: 0.5, shine: 0.7 },
  anger: { eyeL: 0.8, eyeR: 0.8, squint: 0.3, tilt: 1, browL: -0.4, browR: -0.4, tiltL: 1, tiltR: 1, smile: -0.7, open: 0.12, wide: 1.35, teeth: 1, red: 1, flare: 1, vein: 0.8, forehead: 0.5, shine: 0.5, pupil: 0.8 },
  fear: { eyeL: 1.3, eyeR: 1.3, browL: 0.9, browR: 0.9, tiltL: -0.7, tiltR: -0.7, pupil: 0.5, smile: -0.5, open: 0.25, wide: 0.8, pale: 1, sweat: 1, shine: 0.8, wet: 0.3, forehead: 0.7 },
  shock: { eyeL: 1.4, eyeR: 1.4, browL: 1, browR: 1, pupil: 0.55, open: 0.55, round: 0.6, wide: 0.75, smile: 0, pale: 0.3, shine: 0.7, headY: -4 },
  disgust: { eyeL: 0.55, eyeR: 0.55, squint: 0.6, tilt: 0.4, browL: -0.2, browR: -0.2, tiltL: 0.5, tiltR: 0.5, wrinkle: 1, smile: -0.5, open: 0.15, teeth: 0.6 },
  smirk: { eyeL: 0.62, eyeR: 0.82, browL: 0.65, browR: -0.1, tilt: 0.15, smile: 0.3, smirk: 1, lookX: 0.6, shine: 1.1, headY: -3 },
  shame: { eyeL: 0.6, eyeR: 0.6, lookY: 0.9, lookX: -0.5, tilt: -0.4, tiltL: -0.8, tiltR: -0.8, smile: -0.3, press: 0.5, blush: 1, headY: 9, shine: 0.5 },
  greed: { eyeL: 0.95, eyeR: 0.95, squint: 0.4, tilt: 0.6, tiltL: 0.6, tiltR: 0.6, smile: 1, teeth: 1, open: 0.12, wide: 1.45, smirk: 0.3, shine: 1.7 },
  think: { eyeL: 0.8, eyeR: 0.75, browL: 0.8, browR: -0.3, lookX: 0.7, lookY: -0.7, smile: -0.05, press: 0.35, roll: 0.1 },
  determined: { eyeL: 0.85, eyeR: 0.85, tilt: 0.6, browL: -0.3, browR: -0.3, tiltL: 0.8, tiltR: 0.8, press: 1, smile: 0, flare: 0.5, shine: 1.2 },
  pain: { eyeL: 0.15, eyeR: 0.15, squint: 1, tiltL: -0.5, tiltR: -0.5, open: 0.3, wide: 1.3, teeth: 1, forehead: 1, sweat: 0.6, smile: -0.8 },
  bored: { eyeL: 0.45, eyeR: 0.45, browL: -0.3, browR: -0.3, smile: -0.12, lookY: 0.3, press: 0.2, headY: 4 },
  suspicion: { eyeL: 0.55, eyeR: 0.65, browL: 0.3, browR: -0.15, tilt: 0.5, smile: 0.1, smirk: -0.4, lookX: 0.85, press: 0.3 },
  worry: { eyeL: 1.05, eyeR: 1.05, browL: 0.4, browR: 0.4, tiltL: -0.9, tiltR: -0.9, smile: -0.35, bite: 0.7, forehead: 1, sweat: 0.4, shine: 0.8 },
  confused: { eyeL: 0.95, eyeR: 0.95, browL: 0.7, browR: -0.2, tiltR: 0.3, smile: -0.1, open: 0.1, smirk: -0.4, roll: 0.1, lookX: 0.4, lookY: -0.3 },
  relief: { eyeL: 0.6, eyeR: 0.6, squint: 0.5, browL: 0.3, browR: 0.3, tiltL: -0.3, tiltR: -0.3, smile: 0.7, blush: 0.25, wet: 0.35, shine: 1.2 },
  awe: { eyeL: 1.2, eyeR: 1.2, browL: 0.8, browR: 0.8, open: 0.5, round: 0.4, smile: 0.2, shine: 1.9 },
  polite: { eyeL: 1, eyeR: 1, browL: 0.2, browR: 0.2, smile: 0.75, teeth: 0.35, wide: 1.1 },
  melt: { melt: 1, smile: 0.5, sweat: 1, pale: 0.4, eyeL: 0.9, eyeR: 0.9, wet: 0.5, tiltL: -0.5, tiltR: -0.5, browL: 0.3, browR: 0.3 },
  sleepy: { eyeL: 0.3, eyeR: 0.3, browL: -0.2, browR: -0.2, smile: -0.05, headY: 5, roll: 0.06 },
  deadpan: { eyeL: 0.8, eyeR: 0.8, smile: 0, press: 0.5, browL: -0.1, browR: -0.1 },
  blank: { eyeL: 0.9, eyeR: 0.9, smile: 0.02 },
};

type Kf = [number, string, number?];
interface Compiled {
  t: number;
  tr: number;
  vec: Face;
}

function compileTarget(spec: string, habit: P): Face {
  const v: Face = { ...NEUTRAL };
  const raw: P = {};
  for (const tokRaw of spec.split("+")) {
    const tok = tokRaw.trim();
    if (!tok) continue;
    if (tok.includes("=")) {
      const [k, val] = tok.split("=");
      (raw as Record<string, number>)[k] = parseFloat(val);
      continue;
    }
    const [name, inten] = tok.split(":");
    const w = (inten === undefined ? 6 : parseFloat(inten)) / 10;
    const pre = PRESETS[name];
    if (!pre) continue;
    for (const k of Object.keys(pre) as FaceKey[]) v[k] += ((pre[k] as number) - NEUTRAL[k]) * w;
  }
  for (const k of Object.keys(habit) as FaceKey[]) v[k] += habit[k] as number;
  for (const k of Object.keys(raw) as FaceKey[]) v[k] = raw[k] as number;
  return v;
}

// ---------- blink ----------
const blinkCache = new Map<number, number[]>();
function blinkTimes(seed: number): number[] {
  let a = blinkCache.get(seed);
  if (!a) {
    a = [];
    let t = 0.4 + hash(seed) * 1.6;
    for (let i = 0; i < 80; i++) {
      a.push(t);
      t += 2 + hash(seed * 3.1 + i) * 2; // blink every 2–4 s
    }
    blinkCache.set(seed, a);
  }
  return a;
}
export function blinkAmt(seed: number, t: number, extra: number[] = []): number {
  const all = blinkTimes(seed);
  let m = 0;
  const f = (b: number) => {
    const d = t - b;
    if (d < -0.01 || d > 0.2) return 0;
    // close 0.05s, hold 0.045s, open 0.1s
    if (d < 0.05) return d / 0.05;
    if (d < 0.095) return 1;
    return 1 - (d - 0.095) / 0.105;
  };
  for (const b of all) {
    if (b > t + 0.1) break;
    m = Math.max(m, f(b));
  }
  for (const b of extra) m = Math.max(m, f(b));
  return clamp(m);
}

// ---------- lip sync ----------
interface Vis {
  open: number; wide: number; round: number; teeth: number; tongue: number;
}
const SH: Record<string, Vis> = {
  AA: { open: 0.95, wide: 1.1, round: 0, teeth: 0.3, tongue: 0.5 },
  OO: { open: 0.45, wide: 0.55, round: 1, teeth: 0, tongue: 0 },
  O: { open: 0.62, wide: 0.85, round: 0.55, teeth: 0.1, tongue: 0.2 },
  EE: { open: 0.22, wide: 1.55, round: 0, teeth: 0.9, tongue: 0 },
  E: { open: 0.48, wide: 1.25, round: 0, teeth: 0.5, tongue: 0.2 },
  C: { open: 0.2, wide: 1.05, round: 0, teeth: 0.6, tongue: 0.3 },
  M: { open: 0, wide: 1, round: 0, teeth: 0, tongue: 0 },
  REST: { open: 0, wide: 1, round: 0, teeth: 0, tongue: 0 },
};
const VOW_SIGN: Record<string, string> = { "া": "AA", "ি": "EE", "ী": "EE", "ু": "OO", "ূ": "OO", "ৃ": "EE", "ে": "E", "ৈ": "E", "ো": "O", "ৌ": "O" };
const VOW_IND: Record<string, string> = { "অ": "O", "আ": "AA", "ই": "EE", "ঈ": "EE", "উ": "OO", "ঊ": "OO", "এ": "E", "ঐ": "E", "ও": "O", "ঔ": "O" };
const LABIAL = new Set(["ম", "ব", "প", "ভ", "ফ"]);
interface Unit { s: string; w: number; inh?: boolean }
export function visemes(txt: string): Unit[] {
  const u: Unit[] = [];
  for (const c of txt) {
    if (VOW_IND[c]) u.push({ s: VOW_IND[c], w: 1.3 });
    else if (VOW_SIGN[c]) {
      const last = u[u.length - 1];
      if (last && last.inh) {
        last.s = VOW_SIGN[c];
        last.inh = false;
        last.w = 1.3;
      } else u.push({ s: VOW_SIGN[c], w: 1.3 });
    } else if (c === "্") {
      const last = u[u.length - 1];
      if (last && last.inh) u.pop();
    } else if (/[\u0995-\u09B9\u09DC-\u09DF\u09CE]/.test(c)) {
      u.push({ s: LABIAL.has(c) ? "M" : "C", w: 0.65 });
      u.push({ s: "O", w: 0.9, inh: true });
    } else if (c === "ং" || c === "ঁ" || c === "ঃ") u.push({ s: "C", w: 0.4 });
    else if (c === " ") u.push({ s: "REST", w: 0.3 });
    else if (/[,।!?:;.]/.test(c)) u.push({ s: "REST", w: 1.1 });
  }
  // inherent vowel at word end is silent
  return u.filter((x, i) => !(x.inh && (!u[i + 1] || u[i + 1].s === "REST")));
}

export interface Speech { t0: number; t1: number; text: string; energy?: number }
interface SpeechC extends Speech { units: Unit[]; tot: number }
function compileSpeech(s: Speech): SpeechC {
  const units = visemes(s.text);
  return { ...s, units, tot: units.reduce((a, b) => a + b.w, 0) };
}
function speechMouth(sp: SpeechC, t: number): Vis | null {
  if (t < sp.t0 || t > sp.t1) return null;
  const k = ((t - sp.t0) / (sp.t1 - sp.t0)) * sp.tot;
  let acc = 0;
  for (let i = 0; i < sp.units.length; i++) {
    const w = sp.units[i].w;
    if (k < acc + w) {
      const cur = SH[sp.units[i].s];
      const prev = SH[sp.units[Math.max(0, i - 1)].s];
      const p = sstep((k - acc) / (w * 0.45));
      const e = sp.energy ?? 1;
      const o = lerp(prev.open, cur.open, p) * e;
      return {
        open: Math.min(1.25, o),
        wide: lerp(prev.wide, cur.wide, p),
        round: lerp(prev.round, cur.round, p),
        teeth: lerp(prev.teeth, cur.teeth, p),
        tongue: lerp(prev.tongue, cur.tongue, p),
      };
    }
    acc += w;
  }
  return SH.REST;
}

export interface FaceOpts {
  seed: number;
  habit?: P;
  speech?: Speech[];
  extraBlinks?: number[];
  noBlink?: boolean;
}
/** Build a pure face(t) function from emotion keyframes: [time, "joy:6+shame:3", transitionSeconds] */
export function makeFace(kfs: Kf[], o: FaceOpts): (t: number) => Face {
  const habit = o.habit ?? {};
  const comp: Compiled[] = kfs.map((k) => ({ t: k[0], tr: k[2] ?? 0.3, vec: compileTarget(k[1], habit) }));
  const speech = (o.speech ?? []).map(compileSpeech);
  return (t: number) => {
    let i = 0;
    while (i + 1 < comp.length && comp[i + 1].t <= t) i++;
    const cur = comp[i];
    const prev = comp[Math.max(0, i - 1)];
    const p = i === 0 ? 1 : sstep((t - cur.t) / cur.tr);
    const out = { ...NEUTRAL };
    for (const k of Object.keys(NEUTRAL) as FaceKey[]) out[k] = lerp(prev.vec[k], cur.vec[k], p);
    // living face: tiny continuous drift (never parked)
    const n = noise(t * 0.7 + o.seed * 9);
    out.browL += n * 0.06;
    out.browR += noise(t * 0.6 + o.seed * 5) * 0.06;
    out.lookX += noise(t * 0.5 + o.seed * 3) * 0.08;
    out.lookY += noise(t * 0.45 + o.seed * 7) * 0.05;
    // speech overrides mouth shape (emotion keeps smile / smirk / press)
    for (const sp of speech) {
      const m = speechMouth(sp, t);
      if (m) {
        out.open = m.open;
        out.wide = out.wide * 0.35 + m.wide * 0.65;
        out.round = m.round;
        out.teeth = Math.max(out.teeth * 0.5, m.teeth);
        out.tongue = m.tongue;
        out.press = 0;
        out.bite = 0;
      }
    }
    if (!o.noBlink) {
      const b = blinkAmt(o.seed, t, o.extraBlinks);
      out.eyeL *= 1 - b;
      out.eyeR *= 1 - b;
    }
    return out;
  };
}

// ---------- goat face ----------
export const G_NEUTRAL = { lid: 0.42, tilt: 0, pupil: 1, lookX: 0, lookY: 0, smirk: 0, open: 0, chew: 0, ear: 0, tongue: 0, wet: 0, shine: 1, sweat: 0 };
export type GFace = typeof G_NEUTRAL;
const G_PRE: Record<string, Partial<GFace>> = {
  deadpan: {},
  smug: { lid: 0.55, smirk: 1, tilt: 0.3, ear: -0.3 },
  shock: { lid: -0.05, pupil: 0.45, open: 0.35, ear: 1, tilt: 0 },
  annoyed: { lid: 0.62, tilt: 0.7, ear: -0.8, lookX: 0.5 },
  chew: { chew: 1, lid: 0.5 },
  sleepy: { lid: 0.8 },
  bleat: { open: 0.9, lid: 0.3, tongue: 1, ear: 0.4 },
  judge: { lid: 0.6, tilt: 0.5, lookY: 0.2, ear: -0.4 },
};
export function makeGoatFace(kfs: Kf[], seed: number, extraBlinks: number[] = []): (t: number) => GFace {
  const comp = kfs.map((k) => {
    const v: GFace = { ...G_NEUTRAL };
    const raw: Partial<GFace> = {};
    for (const tok of k[1].split("+")) {
      if (tok.includes("=")) {
        const [a, b] = tok.split("=");
        (raw as Record<string, number>)[a] = parseFloat(b);
        continue;
      }
      const [n, inten] = tok.split(":");
      const w = (inten === undefined ? 10 : parseFloat(inten)) / 10;
      const pre = G_PRE[n];
      if (!pre) continue;
      for (const key of Object.keys(pre) as (keyof GFace)[]) v[key] += ((pre[key] as number) - G_NEUTRAL[key]) * w;
    }
    for (const key of Object.keys(raw) as (keyof GFace)[]) v[key] = raw[key] as number;
    return { t: k[0], tr: k[2] ?? 0.35, vec: v };
  });
  return (t: number) => {
    let i = 0;
    while (i + 1 < comp.length && comp[i + 1].t <= t) i++;
    const cur = comp[i];
    const prev = comp[Math.max(0, i - 1)];
    const p = i === 0 ? 1 : sstep((t - cur.t) / cur.tr);
    const out = { ...G_NEUTRAL };
    for (const k of Object.keys(G_NEUTRAL) as (keyof GFace)[]) out[k] = lerp(prev.vec[k], cur.vec[k], p);
    // slow goat blink every 3–5 s (long, lazy)
    const bl = blinkAmt(seed + 50, t * 0.8, extraBlinks);
    out.lid = out.lid + (1.05 - out.lid) * bl;
    out.ear += Math.max(0, noise(t * 0.9 + seed) - 0.55) * 1.2; // occasional ear flick
    return out;
  };
}
