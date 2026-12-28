import { clamp, lerp, smooth, noise1, hash } from "./math";

export interface Face {
  bL: number; bR: number; // brow height
  baL: number; baR: number; // brow angle: -1 angry (inner down) .. +1 sad (inner up)
  eoL: number; eoR: number; // eye openness
  sqL: number; sqR: number; // lower lid squint / cheek lift
  hap: number; // happy arc eyes
  px: number; py: number; ps: number; // gaze + pupil size
  ms: number; msL: number; msR: number; // mouth smile + corner asymmetry
  mo: number; mw: number; teeth: number; tongue: number;
  blush: number; pale: number; tear: number; sweat: number; vein: number; nose: number;
  bite: number; tremble: number; shine: number; press: number;
}

export const NEUTRAL: Face = {
  bL: 0, bR: 0, baL: 0, baR: 0, eoL: 1, eoR: 1, sqL: 0, sqR: 0, hap: 0,
  px: 0.35, py: 0, ps: 1, ms: 0.05, msL: 0, msR: 0, mo: 0, mw: 0, teeth: 0, tongue: 0,
  blush: 0, pale: 0, tear: 0, sweat: 0, vein: 0, nose: 0, bite: 0, tremble: 0, shine: 0.5, press: 0,
};

const P = (o: Partial<Face>): Partial<Face> => o;

export const EMO: Record<string, Partial<Face>> = {
  neutral: P({}),
  smile: P({ ms: 0.5, hap: 0.2, bL: 0.12, bR: 0.1, sqL: 0.15, sqR: 0.15, eoL: 0.95, eoR: 0.95, shine: 0.8 }),
  grin: P({ ms: 0.9, mw: 0.5, teeth: 0.85, hap: 0.35, sqL: 0.35, sqR: 0.3, bL: 0.3, bR: 0.2, blush: 0.12, shine: 0.9 }),
  joy: P({ ms: 1, mw: 0.7, teeth: 0.9, mo: 0.2, hap: 0.8, sqL: 0.5, sqR: 0.5, bL: 0.55, bR: 0.5, baL: 0.1, blush: 0.25, shine: 1 }),
  laugh: P({ ms: 1, mw: 0.8, teeth: 0.95, mo: 0.65, hap: 1, sqL: 0.6, sqR: 0.6, bL: 0.6, bR: 0.55, blush: 0.3, tear: 0.35, tongue: 0.4, shine: 1 }),
  love: P({ ms: 0.6, hap: 0.35, eoL: 0.7, eoR: 0.7, bL: 0.15, baL: 0.3, baR: 0.25, blush: 0.85, shine: 1.2 }),
  sad: P({ bL: -0.05, bR: -0.1, baL: 0.95, baR: 0.85, eoL: 0.62, eoR: 0.6, py: 0.45, px: -0.2, ms: -0.85, mw: -0.1, tear: 0.8, tremble: 0.4, shine: 1.3 }),
  anger: P({ bL: -0.8, bR: -0.85, baL: -1, baR: -1, eoL: 0.82, eoR: 0.82, sqL: 0.55, sqR: 0.55, ms: -0.55, mw: 0.4, teeth: 0.9, mo: 0.08, vein: 0.9, nose: 0.6, blush: 0.55, ps: 0.8, px: 0.6, shine: 0.3 }),
  shout: P({ bL: -0.75, bR: -0.8, baL: -1, baR: -1, eoL: 0.8, eoR: 0.8, sqL: 0.5, sqR: 0.5, ms: -0.6, mw: 0.5, teeth: 1, mo: 0.45, vein: 1, nose: 0.8, blush: 0.7, ps: 0.75, px: 0.6, sweat: 0.2, shine: 0.3 }),
  fear: P({ bL: 0.9, bR: 0.85, baL: 0.85, baR: 0.8, eoL: 1.3, eoR: 1.3, ps: 0.5, ms: -0.35, mo: 0.32, mw: -0.1, pale: 1, sweat: 1, tremble: 0.9, shine: 0.7 }),
  shock: P({ bL: 1, bR: 1, eoL: 1.4, eoR: 1.4, ps: 0.55, mo: 0.62, mw: -0.35, ms: -0.1, pale: 0.45, shine: 0.6 }),
  disgust: P({ bL: -0.3, bR: -0.05, baL: -0.5, eoL: 0.6, eoR: 0.55, sqL: 0.75, sqR: 0.7, nose: 1, ms: -0.7, mw: 0.35, teeth: 0.5, mo: 0.12, tongue: 0.2 }),
  smirk: P({ bL: 0.6, bR: -0.2, baL: 0.3, baR: -0.3, eoL: 0.8, eoR: 0.62, ms: 0.25, msL: 0.8, msR: -0.35, px: 0.9, sqL: 0.2, hap: 0.1 }),
  shame: P({ bL: 0.05, baL: 0.85, baR: 0.8, eoL: 0.6, eoR: 0.6, py: 0.8, px: -0.5, ms: -0.3, mw: -0.3, blush: 0.95, sweat: 0.3, tremble: 0.2 }),
  cunning: P({ bL: -0.25, bR: -0.35, baL: -0.55, baR: -0.5, eoL: 0.68, eoR: 0.66, sqL: 0.35, sqR: 0.3, ms: 0.7, mw: 0.5, teeth: 1, px: 0.6, shine: 1 }),
  confused: P({ bL: 0.75, bR: -0.35, baL: 0.2, baR: -0.2, eoL: 0.95, eoR: 0.85, ms: -0.2, mw: -0.2, px: 0.7, py: -0.5 }),
  determined: P({ bL: -0.5, bR: -0.5, baL: -0.7, baR: -0.7, eoL: 0.88, eoR: 0.88, sqL: 0.25, sqR: 0.25, ms: -0.15, mw: 0.25, press: 0.7, px: 0.7 }),
  pain: P({ eoL: 0.12, eoR: 0.12, sqL: 1, sqR: 1, bL: -0.1, bR: -0.1, baL: 0.7, baR: 0.7, ms: -0.7, mw: 0.5, teeth: 1, mo: 0.3, sweat: 0.6, tear: 0.4, nose: 0.4 }),
  dizzy: P({ eoL: 0.7, eoR: 0.8, bL: 0.2, baL: 0.5, baR: 0.4, ms: -0.2, mo: 0.25, tongue: 0.5, px: 0, py: 0, ps: 0.6, sweat: 0.4, tear: 0.2, shine: 0.2 }),
  bored: P({ eoL: 0.5, eoR: 0.5, bL: -0.3, bR: -0.3, ms: -0.1, py: 0.2 }),
  sleepy: P({ eoL: 0.3, eoR: 0.3, bL: -0.2, bR: -0.2, ms: 0, mo: 0.1 }),
  suspicious: P({ eoL: 0.55, eoR: 0.72, bL: 0.5, bR: -0.4, baL: -0.25, baR: -0.4, px: 0.95, ms: 0.18, mw: 0.2, sqL: 0.3 }),
  shy: P({ hap: 0.55, ms: 0.75, mw: 0.2, mo: 0.2, blush: 1, bL: 0.2, baL: 0.65, baR: 0.55, sweat: 0.35, py: 0.5, px: -0.3, shine: 1 }),
  calm: P({ eoL: 0.72, eoR: 0.72, bL: -0.05, bR: -0.1, ms: 0.04, px: 0.5, py: 0.05, shine: 0.5 }),
  proud: P({ bL: 0.35, bR: 0.3, eoL: 0.85, eoR: 0.85, ms: 0.5, msL: 0.3, hap: 0.12, shine: 1 }),
  chew: P({ ms: 0.2, eoL: 0.9, eoR: 0.9, bL: 0.15, hap: 0.25, blush: 0.1 }),
  yum: P({ ms: 0.7, hap: 0.6, bL: 0.3, bR: 0.25, blush: 0.25, shine: 1, sqL: 0.4, sqR: 0.4 }),
  panting: P({ eoL: 0.7, eoR: 0.7, bL: -0.2, ms: -0.2, mo: 0.35, mw: 0.2, sweat: 0.7, blush: 0.4, tongue: 0.2 }),
  smugpant: P({ eoL: 0.8, eoR: 0.8, bL: 0.25, ms: 0.55, mo: 0.18, sweat: 0.45, blush: 0.4, teeth: 0.3, hap: 0.1 }),
  nervous: P({ bL: 0.5, bR: 0.4, baL: 0.7, baR: 0.65, eoL: 1.05, eoR: 1.05, ms: 0.35, mw: 0.45, teeth: 0.7, sweat: 0.9, px: 0.4, tremble: 0.4, blush: 0.3 }),
};

export function emoFace(name: string, k: number, over?: Partial<Face>): Face {
  const e = EMO[name] ?? EMO.neutral;
  const t = clamp(k / 10, 0, 1.1);
  const out = { ...NEUTRAL } as Face;
  (Object.keys(e) as (keyof Face)[]).forEach((key) => {
    out[key] = lerp(NEUTRAL[key], e[key] as number, t);
  });
  if (over) Object.assign(out, over);
  return out;
}

export function lerpFace(a: Face, b: Face, t: number): Face {
  const o = {} as Face;
  (Object.keys(NEUTRAL) as (keyof Face)[]).forEach((k) => {
    o[k] = lerp(a[k], b[k], t);
  });
  return o;
}

export interface FaceKey {
  t: number;
  emo: string;
  k: number; // intensity 0..10
  d?: number; // transition seconds
  over?: Partial<Face>;
}

export function faceAt(keys: FaceKey[], t: number): Face {
  let i = -1;
  for (let j = 0; j < keys.length; j++) if (keys[j].t <= t) i = j;
  if (i < 0) return { ...NEUTRAL };
  const cur = emoFace(keys[i].emo, keys[i].k, keys[i].over);
  const prev = i > 0 ? emoFace(keys[i - 1].emo, keys[i - 1].k, keys[i - 1].over) : { ...NEUTRAL };
  const d = keys[i].d ?? 0.28;
  const u = smooth((t - keys[i].t) / d);
  return lerpFace(prev, cur, u);
}

/* ---------- blink ---------- */
export function blinkTimes(seed: number, until: number, extra: number[] = []): number[] {
  const out: number[] = [];
  let t = 0.6 + hash(seed) * 1.8;
  let n = 0;
  while (t < until) {
    out.push(t);
    n++;
    t += 2 + hash(seed * 7.13 + n) * 2; // every 2-4 seconds
  }
  return out.concat(extra).sort((a, b) => a - b);
}
export function blinkAmount(times: number[], t: number): number {
  for (let i = 0; i < times.length; i++) {
    const tau = t - times[i];
    if (tau >= 0 && tau < 0.17) {
      if (tau < 0.05) return tau / 0.05;
      if (tau < 0.1) return 1;
      return 1 - (tau - 0.1) / 0.07;
    }
    if (times[i] > t) break;
  }
  return 0;
}

/* ---------- lip sync ---------- */
export interface Viseme { o: number; w: number; m: number }
const V: Record<string, Viseme> = {
  rest: { o: 0, w: 0, m: 0 },
  M: { o: 0, w: -0.1, m: 1 },
  AA: { o: 1, w: 0.25, m: 0 },
  EE: { o: 0.32, w: 1, m: 0 },
  OO: { o: 0.5, w: -1, m: 0 },
  E: { o: 0.62, w: 0.55, m: 0 },
  O: { o: 0.72, w: -0.55, m: 0 },
  S: { o: 0.2, w: 0.15, m: 0 },
  Z: { o: 0.38, w: 0.1, m: 0 },
};
const INDEP: Record<string, string> = { "অ": "Z", "আ": "AA", "ই": "EE", "ঈ": "EE", "উ": "OO", "ঊ": "OO", "ঋ": "S", "এ": "E", "ঐ": "E", "ও": "O", "ঔ": "O" };
const SIGN: Record<string, string> = { "া": "AA", "ি": "EE", "ী": "EE", "ু": "OO", "ূ": "OO", "ৃ": "S", "ে": "E", "ৈ": "E", "ো": "O", "ৌ": "O" };
const LABIAL = "পফবভম";
const isCons = (c: string) => c >= "ক" && c <= "হ" || c === "ড়" || c === "ঢ়" || c === "য়" || c === "ৎ";

export function buildVisemes(text: string): { v: Viseme; w: number }[] {
  const out: { v: Viseme; w: number }[] = [];
  const chars = Array.from(text.replace(/\u09BC/g, ""));
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c === "{" && chars[i + 1] === "b" && chars[i + 2] === "}") {
      out.push({ v: V.AA, w: 1 }, { v: V.E, w: 0.8 }, { v: V.O, w: 0.8 }, { v: V.M, w: 0.35 });
      i += 2;
      continue;
    }
    if (INDEP[c]) { out.push({ v: V[INDEP[c]], w: 1 }); continue; }
    if (SIGN[c]) { out.push({ v: V[SIGN[c]], w: 1 }); continue; }
    if (isCons(c)) {
      out.push({ v: LABIAL.includes(c) ? V.M : V.S, w: LABIAL.includes(c) ? 0.55 : 0.45 });
      const n = chars[i + 1];
      if (n && SIGN[n]) continue; // vowel sign will follow
      if (n === "্") { i++; continue; }
      if (n === "ঁ" || n === "ং" || n === "ঃ") { out.push({ v: V.Z, w: 0.6 }); i++; continue; }
      const atWordEnd = !n || n === " " || /[,।?!.\-—"”“]/.test(n);
      out.push({ v: V.Z, w: atWordEnd ? 0.45 : 0.8 });
      continue;
    }
    if (c === " ") { out.push({ v: V.rest, w: 0.3 }); continue; }
    if (/[,;—-]/.test(c)) { out.push({ v: V.rest, w: 1.1 }); continue; }
    if (/[।?!.]/.test(c)) { out.push({ v: V.rest, w: 1.8 }); continue; }
  }
  return out;
}

export interface LipLine {
  t0: number; t1: number; speaker: string; seq: { v: Viseme; w: number }[]; cum: number[]; total: number; loud: number;
}
export function makeLip(t0: number, t1: number, speaker: string, text: string, loud = 1): LipLine {
  const seq = buildVisemes(text);
  const cum: number[] = [];
  let s = 0;
  for (const q of seq) { cum.push(s); s += q.w; }
  return { t0, t1, speaker, seq, cum, total: s, loud };
}

/** Mouth shape at time t for a speaker; returns null when silent. */
export function lipAt(line: LipLine, t: number): { o: number; w: number; m: number; loud: number } | null {
  const a = line.t0 + 0.05;
  const b = line.t1 - 0.08;
  if (t < a - 0.03 || t > b + 0.12) return null;
  const u = clamp((t - a) / (b - a), 0, 1) * line.total;
  // binary search
  let lo = 0, hi = line.seq.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (line.cum[mid] <= u) lo = mid; else hi = mid - 1;
  }
  const cur = line.seq[lo];
  const prev = line.seq[Math.max(0, lo - 1)];
  const local = (u - line.cum[lo]) / cur.w; // 0..1 within viseme
  const dur = cur.w * ((b - a) / line.total);
  const blendT = clamp(((t - a) - (line.cum[lo] / line.total) * (b - a)) / Math.min(dur, 0.07), 0, 1);
  const k = smooth(blendT);
  const o = lerp(prev.v.o, cur.v.o, k);
  const w = lerp(prev.v.w, cur.v.w, k);
  const m = lerp(prev.v.m, cur.v.m, k);
  let env = 1;
  if (t < a) env = (t - (a - 0.03)) / 0.03;
  if (t > b) env = 1 - (t - b) / 0.12;
  // inner modulation so vowels breathe (jaw)
  const jaw = 0.85 + 0.15 * Math.sin(local * Math.PI);
  return { o: o * jaw * clamp(env, 0, 1), w, m, loud: line.loud };
}

export function microNoise(t: number, seed: number) {
  return {
    brow: noise1(t * 0.7 + seed * 3) * 0.06,
    gx: noise1(t * 0.9 + seed * 9) * 0.1,
    gy: noise1(t * 1.1 + seed * 5) * 0.06,
    asym: noise1(t * 0.4 + seed) * 0.05,
  };
}
