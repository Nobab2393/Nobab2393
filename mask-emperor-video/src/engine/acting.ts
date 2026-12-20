import {
  CastMember, CharKey, EMO, EmoParams, Extras, GestName, Hand, Line, MouthDriver,
  clamp, easeIn, easeOut, lerp, ss,
} from './types';
import { mouthAt, SHAPES } from './lipsync';

export interface CharVisual {
  key: CharKey;
  t: number;
  emo: EmoParams;
  blink: number;
  breath: number;
  swayRot: number;
  swayX: number;
  head: { rot: number; x: number; y: number; turn: number; pull: number };
  look: { x: number; y: number };
  mouth: { w: number; h: number; round: number; press: number; smile: number };
  L: Hand;
  R: Hand;
  shrink: number;
  extras: Extras;
  talking: boolean;
  dx: number;
  ds: number;
}

const REST_L: Hand = { x: -196, y: 335, shape: 'relaxed' };
const REST_R: Hand = { x: 196, y: 335, shape: 'relaxed' };

export const DEFAULT_EXTRAS: Record<CharKey, Partial<Extras>> = {
  tyrant: { hood: true, scar: true, dark: true, mask: 'off' },
  mentor: {},
  arin: { blood: true },
  kai: {},
  kaiTeen: {},
  orren: {},
  nia: {},
};

const BASE_EXTRAS: Extras = {
  mask: 'off', maskP: 0, dark: false, red: false, scar: false, blood: false,
  tears: 0, hood: false, holding: 'none', dust: 0, bruise: false,
};

/* ---------- deterministic blink schedule: every 2–4 s, 4 frames @24fps (half, closed, closed, half) ---------- */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const blinkCache = new Map<string, number[]>();
function blinkTimes(key: string, seed: number) {
  const k = key + seed;
  const hit = blinkCache.get(k);
  if (hit) return hit;
  const r = rng(seed * 977 + key.length * 131);
  const arr: number[] = [];
  let tt = 0.8 + r() * 1.6;
  while (tt < 260) { arr.push(tt); tt += 2 + r() * 2; }
  blinkCache.set(k, arr);
  return arr;
}
function blinkFrame(tb: number, t: number) {
  const f = Math.floor((t - tb) * 24);
  if (f === 0 || f === 3) return 0.55;
  if (f === 1 || f === 2) return 1;
  return 0;
}
function blinkAmount(m: CastMember, t: number) {
  let b = 0;
  for (const [a, z] of m.cue.noBlink ?? []) if (t >= a && t <= z) return 0;
  const list = blinkTimes(m.key, Math.round(m.x) % 13 + 1);
  for (const tb of list) {
    if (tb > t) break;
    if (t - tb < 0.2) b = Math.max(b, blinkFrame(tb, t));
  }
  for (const tb of m.cue.blinks ?? []) {
    if (t >= tb && t - tb < 0.2) b = Math.max(b, blinkFrame(tb, t));
  }
  return b;
}

/* ---------- keyframe sampling ---------- */
function sample(kf: [number, number][] | undefined, t: number, def = 0) {
  if (!kf || !kf.length) return def;
  if (t <= kf[0][0]) return kf[0][1];
  for (let i = 1; i < kf.length; i++) {
    if (t <= kf[i][0]) {
      const [t0, v0] = kf[i - 1];
      const [t1, v1] = kf[i];
      return lerp(v0, v1, ss((t - t0) / Math.max(0.001, t1 - t0)));
    }
  }
  return kf[kf.length - 1][1];
}
function sample2(kf: [number, number, number][] | undefined, t: number): [number, number] {
  if (!kf || !kf.length) return [0, 0];
  const xs = kf.map((k) => [k[0], k[1]] as [number, number]);
  const ys = kf.map((k) => [k[0], k[2]] as [number, number]);
  return [sample(xs, t), sample(ys, t)];
}

/* ---------- gestures: quick out, hold a beat, settle with follow-through ---------- */
function envelope(p: number) {
  if (p < 0.16) return easeOut(p / 0.16) * 1.05;
  if (p < 0.26) return 1.05 - 0.05 * ((p - 0.16) / 0.1);
  if (p < 0.78) return 1;
  const q = (p - 0.78) / 0.22;
  return 1 - ss(q) - 0.05 * Math.sin(q * Math.PI);
}

interface GOut {
  L?: Hand;
  R?: Hand;
  head?: { rot?: number; y?: number; x?: number; pull?: number };
  shrink?: number;
  a?: number;
}
type GFn = (p: number, ph: number) => GOut;
const H = (x: number, y: number, shape: Hand['shape']): Hand => ({ x, y, shape });

const GEST: Record<GestName, GFn> = {
  explain: (_p, ph) => ({
    L: H(-250, 175 + Math.sin(ph * 3) * 8, 'open'),
    R: H(250, 175 + Math.sin(ph * 3 + 1) * 8, 'open'),
  }),
  count: (_p, ph) => ({
    R: H(160, 30 + Math.max(0, Math.sin(ph * 6)) * -14, 'point'),
    L: H(-110, 170, 'open'),
  }),
  point: () => ({ R: H(320, -45, 'point'), head: { rot: -3 } }),
  warn: (_p, ph) => ({
    R: H(215 + Math.sin(ph * 8) * 6, -195, 'point'),
    head: { rot: Math.sin(ph * 8) * 3 },
  }),
  stop: () => ({ R: H(235, -105, 'flat') }),
  freeze: () => ({ L: H(-250, -60, 'open'), R: H(250, -60, 'open'), head: { pull: 1 } }),
  neck: () => ({ R: H(72, -48, 'relaxed'), head: { rot: 4 } }),
  jab: (_p, ph) => ({ R: H(255 + Math.abs(Math.sin(ph * 5)) * 38, -62, 'point') }),
  fist: (_p, ph) => ({ R: H(230 + Math.sin(ph * 14) * 5, -115, 'fist'), L: H(-190, 300, 'fist') }),
  heart: () => ({ R: H(-48, 82, 'flat'), head: { rot: -4, y: 4 } }),
  face: (_p, ph) => ({
    L: H(-74, -160, 'open'),
    R: H(74, -160, 'open'),
    head: { y: 8 + Math.sin(ph * 6) * 2 },
  }),
  rub: (_p, ph) => ({
    L: H(-60 + Math.sin(ph * 9) * 18, 165, 'open'),
    R: H(60 - Math.sin(ph * 9) * 18, 165, 'open'),
  }),
  chin: () => ({ R: H(56, -96, 'point'), head: { rot: -6 } }),
  defend: (_p, ph) => ({
    L: H(-232 + Math.sin(ph * 60) * 3, -42, 'open'),
    R: H(232 - Math.sin(ph * 60) * 3, -42, 'open'),
    shrink: 1,
    head: { pull: 0.7 },
  }),
  gasp: () => ({ R: H(30, -92, 'open'), head: { pull: 1 } }),
  toMask: (p) => ({ R: H(78, -205 + (1 - ss(p)) * 120, 'open'), a: ss(p / 0.7) }),
  maskOff: (p) => {
    let a: number;
    let R: Hand;
    if (p < 0.3) { a = easeOut(p / 0.3); R = H(64, -195, 'fist'); }
    else if (p < 0.5) { a = 1; const k = ss((p - 0.3) / 0.2); R = H(lerp(64, 300, k), lerp(-195, -250, k), 'fist'); }
    else { a = p < 0.8 ? 1 : 1 - ss((p - 0.8) / 0.2); R = H(300, -250, 'fist'); }
    return { R, a, head: { rot: p > 0.3 ? -3 : 0 } };
  },
  aim: (_p, ph) => ({
    R: H(250 + Math.sin(ph * 17) * 4, 0 + Math.sin(ph * 13) * 3, 'open'),
    L: H(-120, 210, 'fist'),
  }),
  device: (_p, ph) => ({
    R: H(96 + Math.sin(ph * 19) * 3, 205 + Math.sin(ph * 15) * 3, 'fist'),
    L: H(-60, 215, 'open'),
    a: 1,
  }),
  grab: (_p, ph) => ({
    R: H(72, 238 + Math.sin(ph * 2) * 4, 'open'),
    L: H(-72, 238 + Math.sin(ph * 2) * 4, 'open'),
    head: { y: 10 },
  }),
  plead: () => ({ L: H(-205, 105, 'open'), R: H(205, 105, 'open'), head: { rot: -6 } }),
  nod: (p) => ({ head: { y: 11 * Math.abs(Math.sin(p * Math.PI * 2)) }, a: 0 }),
  shakeHead: (p) => ({ head: { rot: 7 * Math.sin(p * Math.PI * 6) * Math.sin(p * Math.PI) }, a: 0 }),
};

/** Raw viseme mix for the line currently spoken by this character */
function findLine(m: CastMember, t: number, lines: Line[]) {
  let best: Line | null = null;
  for (const l of lines) {
    if (l.who !== m.key) continue;
    if (t >= l.t0 - 0.05 && t <= l.t1 + 2.5) { if (!best || l.t0 > best.t0) best = l; }
  }
  return best;
}

export function getVisual(m: CastMember, t: number, lines: Line[], drive: MouthDriver): CharVisual {
  const seed = (m.key.length * 1.7 + (Math.round(m.x) % 7)) * 0.9;
  const cue = m.cue;

  // --- emotion blend
  let ei = 0;
  for (let i = 0; i < cue.emo.length; i++) if (cue.emo[i][0] <= t) ei = i;
  const curE = EMO[cue.emo[ei][1]];
  const prevE = EMO[cue.emo[Math.max(0, ei - 1)][1]];
  const k = ei === 0 ? 1 : ss((t - cue.emo[ei][0]) / 0.28);
  const emo = { ...curE } as EmoParams;
  (Object.keys(curE) as (keyof EmoParams)[]).forEach((key) => { emo[key] = lerp(prevE[key], curE[key], k); });

  // --- speaking
  const line = findLine(m, t, lines);
  let u: number | null = null;
  if (line) u = drive(line, t);
  const talking = u !== null && line !== null;

  // --- body: breathing, soft sway, weight shifts (calmer while speaking)
  const calm = talking ? 0.45 : 1;
  const breath = Math.sin((t * Math.PI * 2) / 3.8 + seed);
  const shift = Math.sin((t * Math.PI * 2) / 7.3 + seed * 2);
  let swayRot = (Math.sin(t * 0.55 + seed) * 0.7 + shift * 0.55) * calm;
  let swayX = (Math.sin(t * 0.4 + seed) * 5 + shift * 8) * calm;
  const dx = sample(cue.dx, t, 0);
  const ds = sample(cue.ds, t, 1);
  // planted step: a small weight-shift lean while moving
  const stepAct = cue.dx ? Math.abs(sample(cue.dx, t + 0.12) - sample(cue.dx, t - 0.12)) : 0;
  swayRot += clamp(stepAct / 40, 0, 1) * 0.8;
  swayX += 0;

  // --- gesture
  let gOut: GOut = {};
  let A = 0;
  let activeG: { name: GestName; p: number; ph: number } | null = null;
  for (const g of cue.gest ?? []) {
    if (t >= g.t && t <= g.t + g.dur) activeG = { name: g.name, p: (t - g.t) / g.dur, ph: t - g.t };
  }
  if (activeG) {
    gOut = GEST[activeG.name](activeG.p, activeG.ph);
    A = gOut.a !== undefined ? gOut.a : envelope(activeG.p);
    if (activeG.name === 'nod' || activeG.name === 'shakeHead') A = 1;
  }
  const hnd = (rest: Hand, tgt: Hand | undefined, side: number): Hand => {
    const idleX = Math.sin(t * 0.7 + seed + side) * 4 * calm;
    const idleY = breath * 3;
    if (!tgt) return { x: rest.x + idleX + Math.sin(t * 55) * 2.2 * emo.shake, y: rest.y + idleY, shape: rest.shape };
    const a = clamp(A, -0.1, 1.08);
    return {
      x: lerp(rest.x + idleX, tgt.x, a) + Math.sin(t * 55 + side) * 2.2 * emo.shake,
      y: lerp(rest.y + idleY, tgt.y, a),
      shape: a > 0.25 ? tgt.shape : rest.shape,
    };
  };
  const L = hnd(REST_L, gOut.L, 1);
  const R = hnd(REST_R, gOut.R, 2);

  // --- head
  const hg = gOut.head ?? {};
  const headEnv = activeG ? (activeG.name === 'nod' || activeG.name === 'shakeHead' ? 1 : A) : 0;
  const turn = sample(cue.turn, t, 0);
  const head = {
    rot:
      Math.sin(t * 0.7 + seed) * 1.2 * calm +
      emo.headTilt +
      (hg.rot ?? 0) * (activeG && (activeG.name === 'shakeHead') ? 1 : headEnv) +
      (talking ? Math.sin(t * 2.1 + seed) * 1.5 : 0) +
      turn * 2,
    x: (hg.x ?? 0) * headEnv + turn * 8,
    y:
      emo.headY +
      Math.sin(t * 0.9 + seed) * 1.5 * calm +
      Math.sin((t * Math.PI * 2) / 3.8 + seed - 0.7) * 1.5 +
      (hg.y ?? 0) * (activeG && activeG.name === 'nod' ? 1 : headEnv),
    turn,
    pull: (hg.pull ?? 0) * headEnv,
  };

  // --- eyes
  const blink = blinkAmount(m, t);
  const [lx, ly] = sample2(cue.look, t);

  // --- mouth
  let w = SHAPES.closed.w;
  let h = 0;
  let round = 0;
  if (talking && line) {
    const sh = mouthAt(line.text, u as number);
    const shout = line.style === 'shout' ? 1.35 : 1;
    w = sh.w * (1 + emo.smile * 0.06) * (shout > 1 ? 1.08 : 1);
    h = sh.h * emo.mouth * shout;
    round = sh.round;
    if (line.style === 'tremble' || emo.shake > 0.3) {
      h += Math.sin(t * Math.PI * 2 * 9) * 1.6 * Math.max(emo.shake, 0.5);
      w += Math.sin(t * Math.PI * 2 * 7) * 1.2;
    }
    h = Math.max(0, h);
  } else {
    h = emo.rest * 16;
    w = SHAPES.closed.w - emo.rest * 14;
    round = emo.rest * 0.7;
  }
  const mouth = {
    w, h, round,
    press: !talking && h < 2 ? emo.press : 0,
    smile: clamp(emo.smile, -1, 1),
  };

  const extras: Extras = { ...BASE_EXTRAS, ...DEFAULT_EXTRAS[m.key], ...(m.extras ?? {}), ...(m.dyn ? m.dyn(t) : {}) };

  return {
    key: m.key, t, emo, blink, breath, swayRot, swayX, head, look: { x: lx, y: ly },
    mouth, L, R, shrink: (gOut.shrink ?? 0) * clamp(A, 0, 1), extras, talking, dx, ds,
  };
}

export { easeIn };
