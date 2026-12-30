import { Face, baseFace, FACE_KEYS } from "./rig";
import { clamp, hash, lerp, sstep } from "./math";

type FP = Partial<Face>;
export const EMO: Record<string, FP> = {
  neutral: {},
  happy: { bnR: 0.3, bfR: 0.2, squint: 0.55, smile: 0.85, blush: 0.12, shine: 1, lidN: 0.88, lidF: 0.88 },
  grin: { bnR: 0.35, bfR: 0.25, squint: 0.65, smile: 1, open: 0.3, teeth: 1, blush: 0.1, shine: 1 },
  laugh: { bnR: 0.45, bfR: 0.35, squint: 1, lidN: 0.4, lidF: 0.4, smile: 1, open: 0.8, wide: 0.5, teeth: 1, shine: 1, blush: 0.25 },
  relax: { lidN: 0.8, lidF: 0.8, smile: 0.35, bnR: 0.1 },
  chew: { lidN: 0.8, lidF: 0.8, squint: 0.45, smile: 0.5, bnR: 0.2, blush: 0.1, puff: 0.8, shine: 0.9 },
  puzzled: { bnR: 0.7, bnT: 0.1, bfR: -0.1, bfT: 0.5, lidN: 0.95, lidF: 0.75, gx: 0.5, gy: -0.5, smile: -0.15, open: 0.1, wide: -0.3, smirk: -0.4 },
  disgust: { bnR: -0.1, bnT: 0.7, bfT: 0.7, bfR: -0.1, lidN: 0.5, lidF: 0.5, smile: -0.8, open: 0.25, teeth: 0.8, wrinkle: 1, tongue: 0.6, pale: 0.4, gy: 0.2 },
  shock: { bnR: 1.1, bfR: 1.1, bnT: -0.1, bfT: -0.1, lidN: 1.1, lidF: 1.1, eyeScale: 1.22, pup: 0.45, smile: -0.1, open: 0.6, wide: -0.7, pale: 0.55, sweat: 0.6, shine: 0.2, hairUp: 1 },
  fear: { bnR: 0.9, bfR: 0.9, bnT: -0.7, bfT: -0.7, lidN: 1.1, lidF: 1.1, eyeScale: 1.18, pup: 0.5, smile: -0.5, open: 0.35, wide: 0.7, teeth: 1, pale: 0.9, sweat: 1, tremble: 1, shine: 0.3, gx: 0.3, hairUp: 0.6 },
  anger: { bnR: -0.25, bnT: 1, bfT: 1, bfR: -0.25, lidN: 0.66, lidF: 0.66, smile: -0.85, open: 0.12, teeth: 1, flush: 0.85, vein: 1, wrinkle: 0.7, pup: 0.85, shine: 0.1, tremble: 0.3 },
  rage: { bnR: -0.35, bnT: 1.2, bfT: 1.2, bfR: -0.35, lidN: 0.58, lidF: 0.58, smile: -0.9, open: 0.7, wide: 0.3, teeth: 1, flush: 1, vein: 1, wrinkle: 1, pup: 0.75, shine: 0, tremble: 0.7, hairUp: 0.7 },
  sad: { bnR: 0.25, bfR: 0.2, bnT: -1, bfT: -1, lidN: 0.62, lidF: 0.62, smile: -0.7, gy: 0.6, tear: 0.7, shine: 1, tremble: 0.5, open: 0.05 },
  shame: { bnR: 0.15, bnT: -0.6, bfT: -0.6, lidN: 0.58, lidF: 0.58, gy: 0.8, gx: -0.5, smile: -0.2, blush: 1, wide: -0.2, pale: 0 },
  smug: { bnR: 0.55, bfR: -0.1, bfT: 0.35, lidN: 0.62, lidF: 0.58, smile: 0.6, smirk: 1, squint: 0.15, shine: 0.8 },
  suspicious: { bnR: 0.3, bfT: 0.7, bnT: 0.1, lidN: 0.55, lidF: 0.5, gx: 1, smile: -0.1, smirk: 0.5, sweat: 0.3 },
  deadpan: { lidN: 0.58, lidF: 0.58, bnR: -0.1, bfR: -0.05, smile: 0, gy: 0, shine: 0.3 },
  pain: { bnT: 0.9, bfT: 0.9, lidN: 0.12, lidF: 0.12, squint: 0.9, smile: -0.6, open: 0.4, teeth: 1, wide: 0.6, sweat: 0.6, tremble: 0.6, bruise: 0.8, flush: 0.2 },
  dazed: { lidN: 0.8, lidF: 0.8, swirl: 1, open: 0.25, smile: -0.2, wide: -0.3, bruise: 1, bnR: 0.2, bnT: -0.3, bfT: -0.3, plaster: 1, gy: 0 },
  beaten: { bnR: 0.2, bnT: -0.8, bfT: -0.8, lidN: 0.55, lidF: 0.5, smile: -0.5, tear: 0.5, bruise: 1, plaster: 1, open: 0.15, tremble: 0.6, gy: 0.4, sweat: 0.4 },
  sulk: { bnT: 0.8, bfT: 0.8, bnR: -0.1, lidN: 0.6, lidF: 0.6, smile: -0.6, flush: 0.5, bruise: 1, plaster: 1, vein: 0.5, gx: -0.3, tear: 0.3, wrinkle: 0.4, teeth: 0.7, open: 0.1 },
  giggleShy: { bnR: 0.4, bfR: 0.25, bnT: -0.3, squint: 0.8, lidN: 0.6, lidF: 0.6, smile: 1, open: 0.3, blush: 1, sweat: 0.6, gx: -0.6, gy: 0.5, teeth: 0.6 },
  gulp: { bnR: 0.6, bfR: 0.6, bnT: -0.5, bfT: -0.5, lidN: 1, lidF: 1, eyeScale: 1.08, pup: 0.6, smile: -0.5, wide: 0.6, sweat: 1, pale: 0.5, tremble: 0.6, gx: 0.6 },
  cunning: { bnR: 0.2, bnT: 0.6, bfT: 0.6, lidN: 0.62, lidF: 0.62, smile: 0.8, smirk: 0.6, open: 0.2, teeth: 1, flush: 0.2, shine: 0.9 },
  hide: { lidN: 0.9, lidF: 0.9, gx: 0.8, gy: -0.2, smile: 0.2, sweat: 0.8, bnR: 0.3, bnT: -0.4, bfT: -0.4, pale: 0.2, wide: 0.4, blush: 0.2 },
  stare: { lidN: 1.05, lidF: 1.05, eyeScale: 1.08, bnR: 0.5, bfR: 0.5, smile: 0, open: 0.1, pup: 0.7 },
};

export interface EmoKey {
  t: number;
  e: string;
  k?: number; // intensity 0..1
  d?: number; // transition duration
  extra?: FP;
}

function targetFace(e: EmoKey): Face {
  const base = baseFace();
  const p = EMO[e.e] ?? {};
  const k = e.k ?? 1;
  for (const key of FACE_KEYS) {
    const v = p[key];
    if (v !== undefined) base[key] = lerp(base[key], v, k);
  }
  if (e.extra) for (const key of FACE_KEYS) if (e.extra[key] !== undefined) base[key] = e.extra[key]!;
  return base;
}

export function faceAt(keys: EmoKey[], t: number): Face {
  let k = -1;
  for (let i = 0; i < keys.length; i++) if (keys[i].t <= t) k = i;
  if (k < 0) return targetFace({ t: 0, e: "neutral" });
  const cur = targetFace(keys[k]);
  if (k === 0) return cur;
  const prev = targetFace(keys[k - 1]);
  const d = keys[k].d ?? 0.28;
  const u = sstep(keys[k].t, keys[k].t + d, t);
  if (u >= 1) return cur;
  const out = baseFace();
  for (const key of FACE_KEYS) out[key] = lerp(prev[key], cur[key], u);
  return out;
}

// ---------- blinking ----------
export function blinkTimes(seed: number, extra: number[] = [], end = 60): number[] {
  const out: number[] = [...extra];
  let t = 0.7 + hash(seed) * 1.5;
  let i = 0;
  while (t < end) {
    out.push(t);
    if (hash(seed * 7 + i) > 0.82) out.push(t + 0.32); // occasional double blink
    t += 2 + hash(seed * 13 + i) * 2; // every 2-4 s
    i++;
  }
  return out.sort((a, b) => a - b);
}
export function blinkAmount(times: number[], t: number): number {
  for (let i = 0; i < times.length; i++) {
    const d = t - times[i];
    if (d < -0.01) break;
    if (d >= 0 && d < 0.17) {
      if (d < 0.055) return d / 0.055;
      if (d < 0.1) return 1;
      return 1 - (d - 0.1) / 0.07;
    }
  }
  return 0;
}

// ---------- lip sync (Bangla text -> visemes) ----------
export type Shape = "AA" | "OO" | "EE" | "MID" | "CONS" | "M" | "REST";
export const SHAPE: Record<Shape, { open: number; wide: number }> = {
  AA: { open: 0.95, wide: 0.15 },
  OO: { open: 0.42, wide: -1.0 },
  EE: { open: 0.3, wide: 1.0 },
  MID: { open: 0.55, wide: 0 },
  CONS: { open: 0.2, wide: 0.1 },
  M: { open: 0, wide: -0.2 },
  REST: { open: 0, wide: 0 },
};
export interface Token {
  shape: Shape;
  w: number;
  t0: number;
  t1: number;
}
const LAB = new Set([0x09aa, 0x09ab, 0x09ac, 0x09ad, 0x09ae]);
function vowelShape(c: number): Shape | null {
  if (c === 0x09be || c === 0x0986 || c === 0x0985) return "AA";
  if (c === 0x09bf || c === 0x09c0 || c === 0x09c7 || c === 0x09c8 || c === 0x09c3 || c === 0x0987 || c === 0x0988 || c === 0x098f || c === 0x0990 || c === 0x098b) return "EE";
  if (c === 0x09c1 || c === 0x09c2 || c === 0x09cb || c === 0x09cc || c === 0x0989 || c === 0x098a || c === 0x0993 || c === 0x0994) return "OO";
  return null;
}
const tokCache = new Map<string, Token[]>();
export function tokenize(text: string, t0: number, t1: number): Token[] {
  const key = text + t0 + t1;
  const hit = tokCache.get(key);
  if (hit) return hit;
  const clean = text.replace(/[{}]/g, "");
  const raw: { shape: Shape; w: number }[] = [];
  const cs = Array.from(clean).map((c) => c.codePointAt(0)!);
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (c === 0x20) raw.push({ shape: "REST", w: 0.45 });
    else if (c === 0x0964 || c === 0x3f || c === 0x21 || c === 0x2c) raw.push({ shape: "REST", w: 1.8 });
    else if (c >= 0x0995 && c <= 0x09b9 || c === 0x09dc || c === 0x09dd || c === 0x09df || c === 0x09ce) {
      const lab = LAB.has(c);
      raw.push({ shape: lab ? "M" : "CONS", w: lab ? 0.55 : 0.4 });
      const n = cs[i + 1];
      if (n === 0x09cd) {
        i++; // virama – conjunct, no vowel
      } else if (n && vowelShape(n) && n >= 0x09be && n <= 0x09cc) {
        raw.push({ shape: vowelShape(n)!, w: 1 });
        i++;
      } else raw.push({ shape: "MID", w: 0.75 });
    } else {
      const v = vowelShape(c);
      if (v) raw.push({ shape: v, w: 1 });
    }
  }
  const total = raw.reduce((s, r) => s + r.w, 0) || 1;
  let acc = t0;
  const out: Token[] = raw.map((r) => {
    const dt = ((t1 - t0) * r.w) / total;
    const tk = { ...r, t0: acc, t1: acc + dt };
    acc += dt;
    return tk;
  });
  tokCache.set(key, out);
  return out;
}
export function visemeAt(tokens: Token[], t: number): { open: number; wide: number } {
  let i = -1;
  // binary-ish search
  let lo = 0;
  let hi = tokens.length - 1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (tokens[m].t1 <= t) lo = m + 1;
    else if (tokens[m].t0 > t) hi = m - 1;
    else {
      i = m;
      break;
    }
  }
  if (i < 0) return { open: 0, wide: 0 };
  const cur = SHAPE[tokens[i].shape];
  const prev = i > 0 ? SHAPE[tokens[i - 1].shape] : SHAPE.REST;
  const u = clamp((t - tokens[i].t0) / Math.max(0.03, Math.min(0.07, (tokens[i].t1 - tokens[i].t0) * 0.6)), 0, 1);
  const s = u * u * (3 - 2 * u);
  const jit = 0.9 + hash(i * 3.7) * 0.2;
  return { open: lerp(prev.open, cur.open, s) * jit, wide: lerp(prev.wide, cur.wide, s) };
}
