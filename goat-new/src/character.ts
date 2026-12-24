import { Ctx, V2, INK, clamp, lerp, smooth, hash, mix, shade, ik, cel, limb, ell, rr, flat } from "./util";

/* ───────────────────────── LOOKS ───────────────────────── */
export interface Look {
  id: string;
  skin: string;
  hair: string;
  hairStyle: "short" | "messy" | "sidepart" | "bald" | "topi" | "bun" | "wavy" | "covered";
  shirt: string;
  shirt2?: string;
  pants: string;
  shoes: string;
  sleeves: "short" | "long";
  build: number;
  glasses?: boolean;
  sunglasses?: boolean;
  moustache?: boolean;
  beard?: boolean;
  tie?: string;
  chain?: boolean;
  kurta?: boolean;
  skirt?: string; // lungi / saree
  apron?: string;
  seed: number;
  age: number; // 0 young .. 1 old
  browAsym: number;
  cornerAsym: number;
  blinkSlow?: number;
}

export const LOOKS: Record<string, Look> = {
  ifat: { id: "ifat", skin: "#e0a370", hair: "#2a1b1a", hairStyle: "messy", shirt: "#ff5a36", shirt2: "#ffd23f", pants: "#2f5fa8", shoes: "#f4f1ea", sleeves: "short", build: 1.0, sunglasses: true, chain: true, seed: 3, age: 0, browAsym: 1.0, cornerAsym: 0.2 },
  motiur: { id: "motiur", skin: "#d9966a", hair: "#9a9aa6", hairStyle: "sidepart", shirt: "#f2f0e8", shirt2: "#9a1f3a", pants: "#4a4d5c", shoes: "#2a2226", sleeves: "long", build: 1.18, glasses: true, moustache: true, tie: "#9a1f3a", seed: 11, age: 0.7, browAsym: -0.8, cornerAsym: -0.1 },
  vendor: { id: "vendor", skin: "#b9774d", hair: "#e9e4dc", hairStyle: "topi", shirt: "#3d9a74", pants: "#e8e2d2", shoes: "#5a3a26", sleeves: "long", build: 1.1, beard: true, kurta: true, seed: 19, age: 0.5, browAsym: 0.6, cornerAsym: 0.3 },
  chacha: { id: "chacha", skin: "#c88a5c", hair: "#d8d2c8", hairStyle: "bald", shirt: "#c7b25a", shirt2: "#8c7a2c", pants: "#6d6a5a", shoes: "#4a3a2e", sleeves: "long", build: 0.95, moustache: true, glasses: true, kurta: true, seed: 23, age: 0.85, browAsym: 1.2, cornerAsym: -0.2 },
  kaku: { id: "kaku", skin: "#c58a5e", hair: "#3a2a22", hairStyle: "short", shirt: "#7f8a9a", pants: "#3b3a44", shoes: "#3a2a22", sleeves: "short", build: 1.05, moustache: true, apron: "#e9e2d0", seed: 31, age: 0.5, browAsym: 0.4, cornerAsym: 0.2 },
  conductor: { id: "conductor", skin: "#b98558", hair: "#1f1714", hairStyle: "short", shirt: "#4d8fd6", pants: "#3a3d52", shoes: "#2a2226", sleeves: "short", build: 0.95, seed: 37, age: 0.3, browAsym: 0.8, cornerAsym: 0.2 },
  passenger: { id: "passenger", skin: "#d39a6c", hair: "#2c1e1a", hairStyle: "wavy", shirt: "#8e5bd0", pants: "#2c2a35", shoes: "#eee", sleeves: "short", build: 0.92, seed: 41, age: 0.2, browAsym: -0.6, cornerAsym: 0.2 },
  officer: { id: "officer", skin: "#cf9468", hair: "#2a2428", hairStyle: "sidepart", shirt: "#cfd8e6", shirt2: "#33415c", pants: "#2b3040", shoes: "#241c20", sleeves: "long", build: 0.9, glasses: true, tie: "#33415c", seed: 47, age: 0.5, browAsym: 0.9, cornerAsym: -0.3 },
  colleague: { id: "colleague", skin: "#d8a074", hair: "#26211f", hairStyle: "short", shirt: "#6fb7a8", pants: "#40404f", shoes: "#2a2226", sleeves: "long", build: 1.0, seed: 53, age: 0.3, browAsym: 0.5, cornerAsym: 0.1 },
  dadi: { id: "dadi", skin: "#c99468", hair: "#e8e8e8", hairStyle: "covered", shirt: "#d9486b", shirt2: "#f3d36b", pants: "#d9486b", skirt: "#d9486b", shoes: "#5a3a26", sleeves: "long", build: 0.9, seed: 59, age: 1, browAsym: 0.5, cornerAsym: 0.2 },
  anchor: { id: "anchor", skin: "#d6a074", hair: "#201a1c", hairStyle: "wavy", shirt: "#c0392b", pants: "#2c2a35", shoes: "#222", sleeves: "long", build: 0.9, seed: 61, age: 0.2, browAsym: 0.6, cornerAsym: 0.2 },
};
const EXTRA_SK = ["#e3b183", "#c88a5c", "#b57a4e", "#d9a373", "#a86f47"];
const EXTRA_HR = ["#1e1514", "#2b1d18", "#3a2a22", "#8a8a94", "#101010"];
const EXTRA_SH = ["#e0533c", "#3d9a74", "#4d8fd6", "#f2b33d", "#8e5bd0", "#d9486b", "#6fb7a8", "#f4f1ea", "#7f8a9a"];
const EXTRA_PA = ["#2f5fa8", "#3b3a44", "#5a4a3a", "#e8e2d2", "#2c2a35"];
const HSTY: Look["hairStyle"][] = ["short", "messy", "sidepart", "bald", "topi", "wavy"];
export function extraLook(n: number): Look {
  const h = (k: number) => hash(n * 13.7 + k * 3.1);
  const pick = <T,>(a: T[], k: number) => a[Math.floor(h(k) * a.length) % a.length];
  const hs = pick(HSTY, 3);
  return {
    id: "x" + n, skin: pick(EXTRA_SK, 1), hair: pick(EXTRA_HR, 2), hairStyle: hs, shirt: pick(EXTRA_SH, 4), pants: pick(EXTRA_PA, 5), shoes: "#3a2a22",
    sleeves: h(6) > 0.5 ? "short" : "long", build: 0.85 + h(7) * 0.4, moustache: h(8) > 0.7, glasses: h(9) > 0.85, beard: hs === "topi" && h(10) > 0.4,
    kurta: h(11) > 0.82, seed: 100 + n, age: h(12) * 0.8, browAsym: (h(13) - 0.5) * 2, cornerAsym: (h(14) - 0.5) * 0.5,
  };
}

/* ───────────────────────── FACE ───────────────────────── */
export interface Face {
  eye: number; pupil: number; browY: number; browA: number; browSkew: number; smile: number; corner: number; open: number; w: number;
  blush: number; flush: number; pale: number; wet: number; tears: number; sweat: number; squint: number; nose: number; lookX: number; lookY: number;
  tilt: number; teeth: number; tremble: number; pull: number;
}
export const DEF_FACE: Face = { eye: 1, pupil: 1, browY: 0, browA: 0, browSkew: 0, smile: 0, corner: 0, open: 0, w: 1, blush: 0, flush: 0, pale: 0, wet: 0, tears: 0, sweat: 0, squint: 0, nose: 0, lookX: 0, lookY: 0, tilt: 0, teeth: 0, tremble: 0, pull: 0 };
export const EXPR: Record<string, Partial<Face>> = {
  neutral: {},
  proud: { browY: 3, browA: 0.1, smile: 0.75, corner: 0.3, squint: 0.25, eye: 0.92, tilt: -0.07, pull: -1, teeth: 0.4, open: 0.1 },
  joy: { smile: 1, open: 0.45, squint: 0.7, browY: 4, blush: 0.3, teeth: 1, eye: 0.9 },
  grin: { smile: 0.9, open: 0.2, squint: 0.4, teeth: 1, corner: 0.3, browY: 2 },
  shock: { eye: 1.35, pupil: 0.5, browY: 7, browA: -0.15, open: 0.75, w: 0.7, pale: 0.4 },
  fear: { eye: 1.3, pupil: 0.5, browY: 5, browA: -0.5, open: 0.3, w: 0.85, tremble: 1, sweat: 1, pale: 0.8, smile: -0.4 },
  sad: { browA: -0.7, browY: 1, eye: 0.62, smile: -0.8, wet: 1, tilt: 0.09, lookY: 0.7 },
  cry: { browA: -0.8, browY: 1, eye: 0.5, smile: -0.9, wet: 1, tears: 1, open: 0.3, tremble: 1, squint: 0.4, tilt: 0.1, lookY: 0.7, flush: 0.25 },
  angry: { browA: 0.9, browY: -3, eye: 0.7, smile: -0.55, teeth: 1, open: 0.12, flush: 0.7, nose: 1 },
  suspicious: { eye: 0.58, browY: 2, browSkew: 3, smile: -0.12, corner: -0.4, lookX: 0.9, squint: 0.15 },
  thinking: { eye: 0.82, browSkew: 4, lookX: 0.6, lookY: -0.8, smile: -0.1, tilt: 0.08, browY: 1 },
  shame: { eye: 0.6, lookY: 0.9, browA: -0.4, blush: 0.7, smile: -0.3, tilt: 0.12, lookX: -0.4 },
  smirk: { corner: 0.9, smile: 0.4, eye: 0.72, browSkew: 3, squint: 0.2, browY: 1 },
  deadpan: { eye: 0.52, browY: -0.5, smile: 0, lookX: 0 },
  disdain: { eye: 0.42, browY: -1.2, smile: -0.2, corner: -0.4, tilt: -0.05, pull: -1 },
  worry: { browA: -0.55, smile: -0.3, eye: 1.05, browY: 2, tremble: 0.3, lookY: -0.3 },
  calc: { eye: 0.8, browA: 0.3, browSkew: 3, lookY: -0.8, open: 0.08, smile: -0.1, sweat: 0.4 },
  awe: { eye: 1.15, browY: 5, open: 0.5, w: 0.8, smile: 0.1, pupil: 1.15 },
  grim: { browA: 0.45, browY: -1, eye: 0.74, smile: -0.4, teeth: 0.5, open: 0.05, flush: 0.2 },
  nervous: { smile: 0.5, w: 1.2, sweat: 1, eye: 1.1, browA: -0.4, browY: 3, tremble: 0.3, teeth: 1, open: 0.12, pale: 0.3 },
  stunned: { eye: 1.05, pupil: 0.6, browY: 2, open: 0.2, smile: -0.2, pale: 0.5, blush: 0 },
  laugh: { smile: 1, open: 0.8, squint: 0.95, browY: 3, teeth: 1, eye: 0.5, tilt: -0.08 },
  bored: { eye: 0.45, browY: -1, smile: -0.1, tilt: 0.05 },
  melt: { smile: 0.2, w: 1.1, eye: 1.2, browA: -0.6, browY: 4, sweat: 1, pale: 0.6, open: 0.25, tremble: 1, pupil: 0.6 },
};
export function resolveFace(name: string, k = 1): Face {
  const e = EXPR[name] || {};
  const out: any = { ...DEF_FACE };
  for (const key in e) out[key] = lerp((DEF_FACE as any)[key], (e as any)[key], k);
  return out as Face;
}
function lerpFace(a: Face, b: Face, t: number): Face {
  const o: any = {};
  for (const k in a) o[k] = lerp((a as any)[k], (b as any)[k], t);
  return o as Face;
}
/** [time, expressionName, intensity(0..1), transitionSeconds] */
export type ExprKey = [number, string, number?, number?];
export function faceAt(keys: ExprKey[], t: number): Face {
  let s = DEF_FACE;
  for (let j = 0; j < keys.length; j++) {
    const k = keys[j];
    if (k[0] > t) break;
    const full = resolveFace(k[1], k[2] ?? 1);
    const d = k[3] ?? 0.35;
    const tt = j + 1 < keys.length ? Math.min(t, keys[j + 1][0]) : t;
    s = lerpFace(s, full, smooth((tt - k[0]) / d));
  }
  return s;
}

/* ───────────────────────── BLINK ───────────────────────── */
const blinkCache = new Map<number, number[]>();
function blinkTimes(seed: number) {
  let a = blinkCache.get(seed);
  if (!a) {
    a = [];
    let t = 0.4 + hash(seed) * 2;
    while (t < 400) {
      a.push(t);
      t += 2 + 2 * hash(seed * 7.3 + a.length);
    }
    blinkCache.set(seed, a);
  }
  return a;
}
export function blinkAmt(seed: number, t: number, extra: number[] = [], slow = 1): number {
  const dur = 0.15 * slow;
  const one = (bt: number) => {
    const d = t - bt;
    if (d < 0 || d > dur) return 0;
    const u = d / dur;
    return u < 0.3 ? u / 0.3 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
  };
  let m = 0;
  for (const bt of blinkTimes(seed)) {
    if (bt > t) break;
    if (t - bt < dur) m = Math.max(m, one(bt));
  }
  for (const bt of extra) m = Math.max(m, one(bt));
  return m;
}

/* ───────────────────────── LIP SYNC (Bangla text → visemes) ───────────────────────── */
type Vis = { o: number; w: number; r: number };
const V_REST: Vis = { o: 0, w: 1, r: 0 };
const V_CLOSED: Vis = { o: 0, w: 0.92, r: 0 };
const V_AA: Vis = { o: 1, w: 1.15, r: 0 };
const V_OO: Vis = { o: 0.55, w: 0.6, r: 1 };
const V_EE: Vis = { o: 0.3, w: 1.45, r: 0 };
const V_SM: Vis = { o: 0.32, w: 0.95, r: 0 };
const AA = "আাঅএেঐৈa";
const OO = "ওোউুঊূঔৌoOuw";
const EE = "ইিঈীiIyeE";
const CLOSE = "মবপভফmbpBMP";
const seqCache = new Map<string, { v: Vis; d: number }[]>();
function visSeq(text: string) {
  let s = seqCache.get(text);
  if (s) return s;
  s = [];
  for (const ch of text) {
    if (AA.includes(ch)) s.push({ v: V_AA, d: 1.1 });
    else if (OO.includes(ch)) s.push({ v: V_OO, d: 1.1 });
    else if (EE.includes(ch)) s.push({ v: V_EE, d: 1.0 });
    else if (CLOSE.includes(ch)) s.push({ v: V_CLOSED, d: 0.8 });
    else if (/[,।!?:;—]/.test(ch)) s.push({ v: V_REST, d: 1.6 });
    else if (ch === " ") s.push({ v: V_REST, d: 0.35 });
    else if (/[\u09BC\u09CD\u09C3\u0982\u0983\u0981]/.test(ch)) continue;
    else s.push({ v: V_SM, d: 0.6 });
  }
  seqCache.set(text, s);
  return s;
}
export interface Speak { text: string; t0: number; t1: number }
export function mouthSpeak(sp: Speak | undefined, g: number): Vis | null {
  if (!sp || g < sp.t0 || g > sp.t1) return null;
  const seq = visSeq(sp.text);
  const total = seq.reduce((a, b) => a + b.d, 0);
  const ph = ((g - sp.t0) / (sp.t1 - sp.t0)) * total;
  let acc = 0;
  for (let i = 0; i < seq.length; i++) {
    if (ph < acc + seq[i].d) {
      const u = (ph - acc) / seq[i].d;
      const prev = i > 0 ? seq[i - 1].v : V_REST;
      const k = smooth(u / 0.45);
      const cur = seq[i].v;
      // jaw wobble on big sounds
      const wob = 1 + 0.12 * Math.sin(g * 38 + i);
      return { o: lerp(prev.o, cur.o, k) * wob, w: lerp(prev.w, cur.w, k), r: lerp(prev.r, cur.r, k) };
    }
    acc += seq[i].d;
  }
  return V_REST;
}
export function isSpeaking(sp: Speak | undefined, g: number) {
  return !!sp && g >= sp.t0 && g <= sp.t1;
}

/* ───────────────────────── POSE ───────────────────────── */
export type Hand = "open" | "fist" | "point" | "flat" | "grip";
export interface Pose {
  x: number; y: number; dir: 1 | -1; s: number;
  air: number; crouch: number; lean: number; sway: number; bob: number; breathe: number;
  fL: V2; fR: V2; hL: V2 | null; hR: V2 | null; gL: Hand; gR: Hand;
  tilt: number; headFwd: number; plantL: number; plantR: number; strain: number; seat: number; step: number;
}
export interface Gesture { hL?: V2 | null; hR?: V2 | null; gL?: Hand; gR?: Hand; tilt?: number; lean?: number; crouch?: number; headFwd?: number }

export function idlePose(t: number, o: { x: number; y: number; dir?: 1 | -1; s?: number; seed?: number; seat?: number }): Pose {
  const sd = o.seed ?? 0;
  const br = Math.sin(t * 2.1 + sd);
  const shiftPh = Math.sin(t * 0.55 + sd * 1.7);
  const shifting = clamp((Math.abs(shiftPh) - 0.7) * 5);
  const seat = o.seat ?? 0;
  return {
    x: o.x, y: o.y, dir: o.dir ?? 1, s: o.s ?? 5, air: 0, crouch: seat ? 0 : 0.3 + 0.25 * br, lean: Math.sin(t * 0.8 + sd) * 0.7, sway: shiftPh * 1.6, bob: 0, breathe: br,
    fL: [-8 - shiftPh * 1.2, 0], fR: [8 - shiftPh * 1.2, -shifting * 1.2 * (shiftPh > 0 ? 0 : 0)],
    hL: null, hR: null, gL: "open", gR: "open", tilt: Math.sin(t * 0.9 + sd) * 0.025, headFwd: 0,
    plantL: 1, plantR: 1, strain: 0, seat, step: 0,
  };
}
/** walk cycle. v = px/s along dir. phase continuous from t0. */
export function walkPose(t: number, o: { x: number; y: number; dir?: 1 | -1; s?: number; v: number; t0?: number; stride?: number; lift?: number; slump?: number; carry?: boolean; seed?: number; swing?: number; bounce?: number }): Pose {
  const s = o.s ?? 5;
  const stride = o.stride ?? 11;
  const duty = 0.6;
  const T = (2 * stride * s) / (duty * Math.max(20, Math.abs(o.v)));
  const ph = (t - (o.t0 ?? 0)) / T;
  const lift = o.lift ?? 5;
  const foot = (off: number): [V2, number] => {
    const u = ph + off - Math.floor(ph + off);
    if (u < duty) return [[stride * (1 - (2 * u) / duty), 0], 1];
    const k = (u - duty) / (1 - duty);
    return [[-stride + 2 * stride * smooth(k), -Math.sin(Math.PI * k) * lift], 0.15];
  };
  const [fL, pL] = foot(0);
  const [fR, pR] = foot(0.5);
  const crouch = (o.bounce ?? 1.6) * (0.5 + 0.5 * Math.cos(4 * Math.PI * (ph - 0.05)));
  const sw = o.swing ?? 1;
  const handsSwing = o.carry ? null : 1;
  const slump = o.slump ?? 0;
  return {
    x: o.x, y: o.y, dir: o.dir ?? 1, s, air: 0, crouch: crouch + slump * 1.5, lean: 1.5 + slump * 2.5, sway: Math.sin(2 * Math.PI * ph) * 1.4, bob: Math.cos(4 * Math.PI * ph) * 0.5, breathe: Math.sin(t * 2),
    fL: [fL[0] - 6, fL[1]], fR: [fR[0] + 6, fR[1]],
    hL: handsSwing ? [-15 + fR[0] * 0.55 * sw, -38 + Math.abs(fR[0]) * -0.1 - slump * 3] : null,
    hR: handsSwing ? [15 + fL[0] * 0.55 * sw, -38 + Math.abs(fL[0]) * -0.1 - slump * 3] : null,
    gL: "open", gR: "open", tilt: Math.sin(2 * Math.PI * ph) * 0.03, headFwd: slump * 1.5, plantL: pL, plantR: pR, strain: 0, seat: 0,
    step: Math.floor(ph * 2 + 1000),
  };
}
export function withG(p: Pose, g: Gesture | undefined): Pose {
  if (!g) return p;
  return {
    ...p,
    hL: g.hL !== undefined ? g.hL : p.hL,
    hR: g.hR !== undefined ? g.hR : p.hR,
    gL: g.gL ?? p.gL, gR: g.gR ?? p.gR,
    tilt: p.tilt + (g.tilt ?? 0), lean: p.lean + (g.lean ?? 0), crouch: p.crouch + (g.crouch ?? 0), headFwd: p.headFwd + (g.headFwd ?? 0),
  };
}

/* ───────────────────────── DRAW ───────────────────────── */
export interface DrawOpts {
  g: number; // global time
  face: Face;
  blinkExtra?: number[];
  speak?: Speak;
  light: V2; // world vector toward the light
  castLen?: number; // cast shadow length factor (px)
  sg?: number; // sunglasses: -1 off, 0 on eyes, 1 on nose tip
  view?: "front" | "side" | "back";
  lens?: (c: Ctx, ex: number, ey: number) => void;
  held?: (c: Ctx, hx: number, hy: number) => void; // drawn between arm and hand? (after arms)
  noShadow?: boolean;
  alpha?: number;
  skinMul?: number;
  headOnly?: boolean;
  tint?: string; // overall grade colour (hex) applied via overlay by caller; unused
  chew?: number;
  panic?: number;
}
export interface DrawResult { hL: V2; hR: V2; head: V2; eye: V2; foot: V2 }

function handShape(c: Ctx, x: number, y: number, shape: Hand, skin: string, sk: string, L: V2) {
  const r = 3.6;
  if (shape === "point") {
    limb(c, [x, y], [x + 6.5, y - 3.5], 2.3, skin, null, L, 0.7);
  }
  if (shape === "flat") {
    cel(c, (cc) => ell(cc, x + 1, y - 2.2, 3.3, 4.7, 0.15), skin, sk, L, 1.3, 0.7);
    cel(c, (cc) => ell(cc, x - 3, y + 0.4, 1.4, 2.5, -0.6), skin, null, L, 1, 0.7);
    return;
  }
  cel(c, (cc) => ell(cc, x, y, r, r * (shape === "fist" ? 0.95 : 1)), skin, sk, L, 1.3, 0.7);
  if (shape === "fist" || shape === "grip") {
    c.beginPath();
    c.moveTo(x + 0.5, y - 2.6);
    c.lineTo(x + 0.5, y + 2.2);
    c.moveTo(x + 2.3, y - 2);
    c.lineTo(x + 2.3, y + 1.6);
    c.lineWidth = 0.55;
    c.strokeStyle = INK;
    c.stroke();
  } else if (shape === "open") {
    cel(c, (cc) => ell(cc, x - 2.6, y + 0.4, 1.3, 2.1, -0.5), skin, null, L, 1, 0.6);
  }
}

function shoe(c: Ctx, p: V2, look: Look, L: V2, lift: number) {
  cel(c, (cc) => ell(cc, p[0] + 2.4, p[1] - 1.8, 6.4, 3.6 - lift * 0.1), look.shoes, shade(look.shoes, 0.7), L, 1.6, 0.9);
  c.beginPath();
  c.moveTo(p[0] - 3, p[1] - 0.7);
  c.lineTo(p[0] + 8, p[1] - 0.7);
  c.lineWidth = 0.9;
  c.strokeStyle = look.shoes === "#f4f1ea" ? "#9aa0b4" : "#101010";
  c.stroke();
}

export function drawPerson(c: Ctx, look: Look, pf: (t: number) => Pose, o: DrawOpts, tt: number): DrawResult {
  const P = pf(tt);
  const Pp = pf(tt - 0.05);
  const dir = P.dir;
  const s = P.s;
  const Lw = o.light;
  const L: V2 = [Lw[0] * dir, Lw[1]];
  const skin = look.skin;
  const sk = shade(skin, 0.8);
  const f = o.face;
  c.save();
  if (o.alpha !== undefined) c.globalAlpha = o.alpha;
  // ---- cast + contact shadows (world px)
  if (!o.noShadow) {
    const air = P.air;
    const castLen = o.castLen ?? 50;
    const k = clamp(1 - air / 60, 0.35, 1);
    c.save();
    c.translate(P.x, P.y);
    c.fillStyle = `rgba(30,20,50,${0.2 * k})`;
    c.beginPath();
    c.ellipse(-Lw[0] * castLen * 0.5, 2, (30 + castLen * 0.55) * (s / 5) * k, 9 * (s / 5) * k, 0, 0, Math.PI * 2);
    c.fill();
    const contact = (fx: number, fy: number, pl: number) => {
      c.fillStyle = `rgba(20,10,35,${0.18 + 0.32 * pl * k})`;
      c.beginPath();
      c.ellipse(dir * fx * s + dir * 2 * s * 0.4, 1, (6.5 - (1 - pl) * 1.5) * s * 0.9, 1.9 * s * 0.8, 0, 0, Math.PI * 2);
      c.fill();
    };
    contact(P.fL[0], 0, P.plantL * (P.fL[1] < -0.5 ? 0.2 : 1));
    contact(P.fR[0], 0, P.plantR * (P.fR[1] < -0.5 ? 0.2 : 1));
    c.restore();
  }
  c.translate(P.x, P.y - P.air * s);
  c.scale(s * dir, s);
  c.lineJoin = "round";

  const lag: V2 = [clamp(-(P.x - Pp.x) * dir / s * 6, -3, 3), clamp(-(P.crouch - Pp.crouch) * 5, -2, 2)];
  const b = look.build;
  const seat = P.seat;
  const hipY = seat ? -seat : -41.5 + P.crouch;
  const hipX = P.sway;
  const strainShake = P.strain ? Math.sin(o.g * 60) * P.strain * 0.35 : 0;
  const shY = hipY - 30 + P.breathe * 0.35 + strainShake;
  const shX = hipX + P.lean;
  const sw = 12.8 * b;
  const hw = 10.5 * b;
  const belly = 1 + (b - 1) * 9;
  const pants = look.pants;
  const shirt = look.shirt;
  const shS = shade(shirt, 0.74);
  const paS = shade(pants, 0.74);

  const fL: V2 = [P.fL[0], P.fL[1]];
  const fR: V2 = [P.fR[0], P.fR[1]];
  // legs
  const legs = () => {
    if (look.skirt) return;
    const hipL: V2 = [hipX - 6 * (b > 1 ? 1.1 : 1), hipY];
    const hipR: V2 = [hipX + 6 * (b > 1 ? 1.1 : 1), hipY];
    const lw = 7.4 * (0.9 + b * 0.1);
    for (const [hip, ft] of [[hipL, fL], [hipR, fR]] as [V2, V2][]) {
      const r = ik(hip[0], hip[1], ft[0], ft[1] - 3, 21, 21, -1);
      limb(c, hip, r.j, lw, pants, paS, L);
      limb(c, r.j, r.e, lw * 0.88, pants, paS, L);
      shoe(c, [ft[0], ft[1]], look, L, 0);
    }
  };
  const torso = () => {
    // pelvis
    cel(c, (cc) => rr(cc, hipX - hw - 0.5, hipY - 5, hw * 2 + 1, 9, 3), look.skirt || pants, shade(look.skirt || pants, 0.74), L, 2.5, 0.9);
    if (look.skirt) {
      cel(c, (cc) => {
        cc.moveTo(hipX - hw, hipY);
        cc.quadraticCurveTo(hipX - hw - 4 + lag[0] * 0.5, hipY + 22, hipX - hw - 3 + (fL[0]) * 0.3, -3);
        cc.lineTo(hipX + hw + 3 + fR[0] * 0.3, -3);
        cc.quadraticCurveTo(hipX + hw + 4 + lag[0] * 0.5, hipY + 22, hipX + hw, hipY);
        cc.closePath();
      }, look.skirt, shade(look.skirt, 0.72), L, 4, 1);
      shoe(c, [fL[0] - 2, fL[1]], look, L, 0);
      shoe(c, [fR[0] + 2, fR[1]], look, L, 0);
    }
    // neck
    cel(c, (cc) => rr(cc, shX * 0.9 - 3.4, shY - 8, 6.8, 9, 2), skin, sk, L, 2, 0.8);
    // shirt body
    const hemY = look.kurta ? hipY + 21 : hipY - 1.5;
    const flare = look.kurta ? 3.5 : 0;
    cel(c, (cc) => {
      cc.moveTo(shX - sw + 4, shY - 1);
      cc.quadraticCurveTo(shX - sw, shY - 1, shX - sw, shY + 4);
      cc.quadraticCurveTo(hipX - hw - belly, (shY + hipY) / 2 + 2, hipX - hw - flare + lag[0] * 0.3, hemY);
      cc.quadraticCurveTo(hipX + lag[0] * 0.5, hemY + 3 + lag[1] * 0.4, hipX + hw + flare + lag[0] * 0.3, hemY);
      cc.quadraticCurveTo(hipX + hw + belly, (shY + hipY) / 2 + 2, shX + sw, shY + 4);
      cc.quadraticCurveTo(shX + sw, shY - 1, shX + sw - 4, shY - 1);
      cc.quadraticCurveTo(shX, shY + 3.5, shX - sw + 4, shY - 1);
      cc.closePath();
    }, shirt, shS, L, 4.5, 1);
    // collar / details
    if (look.tie) {
      c.beginPath();
      c.moveTo(shX - 4, shY - 0.5);
      c.lineTo(shX, shY + 3.5);
      c.lineTo(shX + 4, shY - 0.5);
      c.lineWidth = 0.8;
      c.strokeStyle = INK;
      c.fillStyle = "#fff";
      c.fill();
      c.stroke();
      const tx = shX + lag[0] * 0.8 + Math.sin(o.g * 3) * 0.2;
      cel(c, (cc) => {
        cc.moveTo(shX - 1.6, shY + 2);
        cc.lineTo(shX + 1.6, shY + 2);
        cc.lineTo(tx + 2.4, shY + 17);
        cc.lineTo(tx, shY + 20.5);
        cc.lineTo(tx - 2.4, shY + 17);
        cc.closePath();
      }, look.tie, shade(look.tie, 0.7), L, 1.5, 0.7);
    } else if (look.shirt2 && look.id === "ifat") {
      // T-shirt stripe
      c.beginPath();
      c.moveTo(shX - sw + 1, shY + 9);
      c.quadraticCurveTo(shX, shY + 12, shX + sw - 1, shY + 9);
      c.lineWidth = 2.2;
      c.strokeStyle = look.shirt2;
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(shX - 4, shY - 0.5);
      c.quadraticCurveTo(shX, shY + 4, shX + 4, shY - 0.5);
      c.lineWidth = 0.8;
      c.strokeStyle = INK;
      c.stroke();
    }
    if (look.kurta || look.apron) {
      // placket buttons
      c.fillStyle = INK;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(shX * (1 - i * 0.2) + hipX * i * 0.2, shY + 4 + i * 5, 0.5, 0, 7);
        c.fill();
      }
    }
    if (look.apron) {
      cel(c, (cc) => rr(cc, hipX - hw + 1, shY + 6 + lag[1], hw * 2 - 2, 25, 3), look.apron, shade(look.apron, 0.8), L, 3, 0.8);
    }
    if (look.chain) {
      const cx = shX + lag[0] * 0.7;
      c.beginPath();
      c.moveTo(shX - 5, shY - 0.5);
      c.quadraticCurveTo(cx, shY + 9 + Math.sin(o.g * 4) * 0.2, shX + 5, shY - 0.5);
      c.lineWidth = 0.9;
      c.strokeStyle = "#ffd23f";
      c.stroke();
      c.beginPath();
      c.arc(cx, shY + 7.2, 1.5, 0, 7);
      c.fillStyle = "#ffd23f";
      c.fill();
      c.lineWidth = 0.5;
      c.strokeStyle = INK;
      c.stroke();
    }
  };
  // arms
  const shL: V2 = [shX - sw + 1.8, shY + 3];
  const shR: V2 = [shX + sw - 1.8, shY + 3];
  const defHL: V2 = [-15 + hipX, -38 + P.crouch * 0.5 + P.breathe * 0.2];
  const defHR: V2 = [15 + hipX, -38 + P.crouch * 0.5 + P.breathe * 0.2];
  const tL = P.hL ?? defHL;
  const tR = P.hR ?? defHR;
  const aw = 6.2 * (0.9 + b * 0.1);
  const sleeveCol = look.sleeves === "long" ? shirt : shirt;
  const armRes: { w: V2; over: boolean; shape: Hand }[] = [];
  const arm = (sh: V2, tg: V2, side: number, shape: Hand, draw: boolean) => {
    const r = ik(sh[0], sh[1], tg[0], tg[1], 17, 16.5, side < 0 ? 1 : -1);
    if (draw) {
      limb(c, sh, r.j, aw, sleeveCol, shS, L);
      limb(c, r.j, r.e, aw * 0.88, look.sleeves === "long" ? shirt : skin, look.sleeves === "long" ? shS : sk, L);
      if (look.sleeves === "long") {
        limb(c, [r.e[0] + (r.j[0] - r.e[0]) * 0.1, r.e[1] + (r.j[1] - r.e[1]) * 0.1], r.e, aw * 0.95, shade(shirt, 0.9), null, L, 0.5);
      }
    }
    return r;
  };
  const faceAbove = (t: V2) => t[1] < -80 && Math.abs(t[0] - shX) < 15;

  const view = o.view ?? "front";
  // ---- draw order
  legs();
  torso();
  const aL = arm(shL, tL, -1, P.gL, true);
  const aR = arm(shR, tR, 1, P.gR, true);
  const drawHandL = () => handShape(c, aL.e[0], aL.e[1], P.gL, skin, sk, L);
  const drawHandR = () => handShape(c, aR.e[0], aR.e[1], P.gR, skin, sk, L);
  const overL = faceAbove(tL);
  const overR = faceAbove(tR);
  if (!overL) drawHandL();
  if (!overR) drawHandR();
  const handsWorld = (a: V2): V2 => [P.x + a[0] * s * dir, P.y - P.air * s + a[1] * s];
  if (o.held) {
    // held props are drawn by caller at hand world coords via return; (kept for API symmetry)
  }
  // head
  const hx = shX * 0.9 + P.headFwd;
  const hy = shY - 21 + P.bob;
  c.save();
  c.translate(hx, hy + 14);
  c.rotate(P.tilt + f.tilt * dir * 0 + f.tilt);
  c.translate(0, -14);
  const eyeWorld = drawHead(c, look, f, o, L, lag, view, tt);
  c.restore();
  if (overL) drawHandL();
  if (overR) drawHandR();
  c.restore();
  return {
    hL: handsWorld(aL.e), hR: handsWorld(aR.e),
    head: [P.x + hx * s * dir, P.y - P.air * s + hy * s],
    eye: [P.x + (hx + eyeWorld[0]) * s * dir, P.y - P.air * s + (hy + eyeWorld[1]) * s],
    foot: [P.x, P.y],
  };
}

/* ───────────────────────── HEAD ───────────────────────── */
export function drawHead(c: Ctx, look: Look, f: Face, o: DrawOpts, Lin: V2, lag: V2, view: "front" | "side" | "back", t: number): V2 {
  const g = o.g;
  const RX = 17.5;
  const RY = 18.5;
  const rotL = Lin;
  const L: V2 = rotL;
  let skin = look.skin;
  if (f.flush) skin = mix(skin, "#e5483b", f.flush * 0.45);
  if (f.pale) skin = mix(skin, "#e9e1c9", f.pale * 0.5);
  if (o.skinMul) skin = shade(skin, o.skinMul);
  const sk = shade(skin, 0.8);
  const back = view === "back";
  const side = view === "side";
  const lookX = back ? 0 : side ? 1.6 : clamp(f.lookX, -1, 1) * 0.7;
  const lookY = clamp(f.lookY, -1, 1);
  // head pull (body language: chin up / back)
  const fx = side ? 6.5 : lookX * 3.2;
  const fy = lookY * 1.2 + f.pull * -0.4;
  const seed = look.seed;
  const trem = f.tremble ? Math.sin(g * 55 + seed) * 0.35 * f.tremble : 0;
  const hairC = look.hair;
  const hairS = shade(hairC, 0.72);
  const bl = blinkAmt(seed, g, o.blinkExtra, look.blinkSlow ?? 1);

  // ears
  if (!back) {
    for (const sx of side ? [-1] : [-1, 1]) cel(c, (cc) => ell(cc, sx * RX * 0.97 + (side ? 2 : 0), 2, 3.6, 4.6), skin, sk, L, 1, 0.8);
  }
  // back hair
  if (look.hairStyle === "wavy" || look.hairStyle === "bun") {
    if (look.hairStyle === "wavy") {
      cel(c, (cc) => {
        cc.moveTo(-18.5, -4);
        cc.quadraticCurveTo(-22 + lag[0] * 0.7, 14, -16 + lag[0], 22 + lag[1]);
        cc.lineTo(16 + lag[0], 22 + lag[1]);
        cc.quadraticCurveTo(22 + lag[0] * 0.7, 14, 18.5, -4);
        cc.closePath();
      }, hairC, hairS, L, 3, 1);
    }
  }
  // head shape
  cel(c, (cc) => {
    cc.moveTo(-RX, -2);
    cc.bezierCurveTo(-RX, -RY - 4, RX, -RY - 4, RX, -2);
    cc.bezierCurveTo(RX, 10, 8, RY, 0, RY);
    cc.bezierCurveTo(-8, RY, -RX, 10, -RX, -2);
    cc.closePath();
  }, skin, sk, L, 4.5, 1.1);

  let eyeRef: V2 = [0, -1];
  if (!back) {
    const ex = 7.6;
    const ey = -1.2 + fy;
    eyeRef = [fx, ey];
    // blush
    if (f.blush > 0.02) {
      c.fillStyle = `rgba(239,86,100,${0.45 * f.blush})`;
      for (const sx of [-1, 1]) {
        c.beginPath();
        c.ellipse(sx * 10.5 + fx * 0.8, 7.5 + fy, 4.2, 2.4, 0, 0, 7);
        c.fill();
      }
    }
    // forehead lines (worry / age / effort)
    const lines = clamp((f.browY - 2.5) * 0.3 + (f.browA < -0.3 ? 0.6 : 0) + look.age * 0.35 + (f.browA > 0.6 ? 0.4 : 0));
    if (lines > 0.2) {
      c.strokeStyle = shade(skin, 0.62);
      c.lineWidth = 0.55;
      for (let i = 0; i < (lines > 0.6 ? 3 : 2); i++) {
        c.beginPath();
        c.moveTo(-6 + fx, -12.6 - i * 1.8 + fy);
        c.quadraticCurveTo(fx, -13.8 - i * 1.8 + fy, 6 + fx, -12.6 - i * 1.8 + fy);
        c.stroke();
      }
    }
    // eyes
    const sgOn = look.sunglasses && (o.sg ?? 0) >= -0.5;
    const sgPos = o.sg ?? 0;
    const eyeCover = look.sunglasses && sgPos >= -0.5 && sgPos < 0.45;
    const drawEye = (sx: number) => {
      const far = side ? 1 : 1 - Math.abs(lookX) * (sx === Math.sign(lookX) ? 0.1 : 0.25);
      const cx = sx * ex + fx;
      const sz = 5.5 * far;
      const asym = sx > 0 ? 1 : 0.97;
      let open = clamp(f.eye * asym, 0, 1.4) * (1 - bl);
      const ry = 5.7 * clamp(Math.max(open, 0.0001), 0, 1.35) / (open > 1 ? 1 : 1) * 1;
      const eyeRx = sz * (open > 1.1 ? 1.08 : 1);
      if (open < 0.12 || bl > 0.85) {
        // closed eye (blink / squeezed / happy arc)
        c.beginPath();
        const happy = f.squint > 0.6 || f.smile > 0.8 ? -1 : 1;
        c.moveTo(cx - eyeRx, ey + 0.8);
        c.quadraticCurveTo(cx, ey + 0.8 + happy * 3.2 * (f.squint > 0.6 ? 1 : 0.5), cx + eyeRx, ey + 0.8);
        c.lineWidth = 1.25;
        c.strokeStyle = INK;
        c.lineCap = "round";
        c.stroke();
        return;
      }
      const eh = Math.min(ry, 7.6);
      c.save();
      c.beginPath();
      ell(c, cx, ey, eyeRx, Math.min(5.8 * (open > 1 ? open : 1), 7.8));
      c.clip();
      c.fillStyle = "#fff";
      c.fillRect(cx - 12, ey - 10, 24, 20);
      // pupil
      const pr = 2.9 * f.pupil * (open > 1.1 ? 0.92 : 1);
      const px = cx + clamp(f.lookX, -1, 1) * 2.1 * (side ? 0.4 : 1) + (side ? 1.5 : 0);
      const py = ey + clamp(f.lookY, -1, 1) * 1.9 + 0.3;
      c.fillStyle = "#2a1c1c";
      c.beginPath();
      c.arc(px, py, pr, 0, 7);
      c.fill();
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(px + L[0] * 0.9, py + L[1] * 0.9 - 0.2, pr * 0.34 * (f.wet > 0.5 ? 1.5 : 1), 0, 7);
      c.fill();
      if (f.wet > 0.05) {
        c.fillStyle = `rgba(150,215,245,${0.55 * f.wet})`;
        c.beginPath();
        c.ellipse(cx, ey + 4.2, eyeRx * 0.95, 1.5 + f.wet * 0.8, 0, 0, 7);
        c.fill();
      }
      // eyelids (skin coloured) – upper lid follows brow angle, closes with 'open'
      const cover = clamp(1 - open, 0, 1) * 11.6;
      c.fillStyle = skin;
      // slanted lid for anger/sadness: build explicit polygon
      c.beginPath();
      const inX = cx - sx * 6;
      const outX = cx + sx * 6;
      const inY = ey - 6 + cover + (f.browA > 0 ? f.browA * 3.2 : f.browA * 1.6);
      const outY = ey - 6 + cover - (f.browA > 0 ? f.browA * 1.2 : f.browA * 0.6);
      c.moveTo(inX, ey - 12);
      c.lineTo(outX, ey - 12);
      c.lineTo(outX, outY);
      c.lineTo(inX, inY);
      c.closePath();
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 0.9;
      c.beginPath();
      c.moveTo(inX, inY);
      c.lineTo(outX, outY);
      c.stroke();
      // lower lid (squint / cheek lift)
      if (f.squint > 0.02) {
        const up = f.squint * 5.5;
        c.fillStyle = skin;
        c.beginPath();
        c.moveTo(cx - 8, ey + 9);
        c.lineTo(cx - 8, ey + 5 - up * 0.2);
        c.quadraticCurveTo(cx, ey + 5 - up * 1.1, cx + 8, ey + 5 - up * 0.2);
        c.lineTo(cx + 8, ey + 9);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(cx - 6, ey + 5 - up * 0.45);
        c.quadraticCurveTo(cx, ey + 4.2 - up * 0.9, cx + 6, ey + 5 - up * 0.45);
        c.lineWidth = 0.7;
        c.stroke();
      }
      c.restore();
      c.beginPath();
      ell(c, cx, ey, eyeRx, Math.min(5.8 * (open > 1 ? open : 1), 7.8));
      c.lineWidth = 1;
      c.strokeStyle = INK;
      c.stroke();
      void eh;
    };
    if (!eyeCover || sgPos > 0.2) {
      if (!(side && false)) {
        drawEye(-1);
        if (!side) drawEye(1);
      }
    }
    // eyebrows
    const browCol = look.age > 0.65 && look.hairStyle !== "covered" ? shade(look.hair, 0.8) : shade(hairC, 0.8);
    const browMove = Math.sin(g * 1.3 + seed) * 0.3;
    for (const sx of side ? [-1] : [-1, 1]) {
      const raise = f.browY * 0.75 + (sx > 0 ? f.browSkew * 0.6 + look.browAsym * 0.5 : -f.browSkew * 0.1) + browMove;
      const cy = -10.2 + fy - raise + (eyeCover && sgPos < 0.2 ? -1.5 : 0);
      const cx = sx * ex + fx;
      const a = f.browA * 2.6 + (sx > 0 ? f.browSkew * 0.18 : 0);
      c.beginPath();
      c.moveTo(cx - sx * 4.2, cy + a);
      c.quadraticCurveTo(cx, cy - 1.3 - (f.browA < 0 ? 0 : 0), cx + sx * 4.4, cy - a * 0.55 + trem);
      c.lineWidth = 1.9 + look.age * 0.3;
      c.strokeStyle = browCol;
      c.lineCap = "round";
      c.stroke();
    }
    // nose
    c.beginPath();
    const nx = fx * 1.35;
    const ny = 4.2 + fy;
    c.moveTo(nx - 0.4, ny - 3.2);
    c.quadraticCurveTo(nx + 2.4, ny + 0.8, nx + 0.3, ny + 1.4);
    c.lineWidth = 0.85;
    c.strokeStyle = shade(skin, 0.55);
    c.stroke();
    if (f.nose > 0.1) {
      c.lineWidth = 0.7;
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.moveTo(nx - 2.4, ny - 3.3 - i * 1.1);
        c.lineTo(nx + 2.4, ny - 3.3 - i * 1.1);
        c.stroke();
      }
      c.beginPath();
      c.arc(nx - 2, ny + 1.8, 0.7 + f.nose * 0.5, 0, 7);
      c.arc(nx + 2.4, ny + 1.8, 0.7 + f.nose * 0.5, 0, 7);
      c.fillStyle = shade(skin, 0.4);
      c.fill();
    }
    // moustache
    if (look.moustache) {
      cel(c, (cc) => {
        cc.moveTo(nx - 7 * 0.95, 7.3 + fy);
        cc.quadraticCurveTo(nx, 3.8 + fy, nx + 7 * 0.95, 7.3 + fy);
        cc.quadraticCurveTo(nx, 6.8 + fy, nx - 7 * 0.95, 7.3 + fy);
      }, look.age > 0.6 ? "#c9c3b8" : hairC, null, L, 1, 0.5);
    }
    // mouth
    drawMouth(c, f, o, fx, fy, look, L, g, skin);
    // sweat / tears
    if (f.tears > 0.05) {
      for (const sx of [-1, 1]) {
        const ph = ((g * 0.75 + (sx > 0 ? 0.37 : 0) + seed * 0.13) % 1 + 1) % 1;
        const y0 = ey + 4.5;
        const yd = y0 + 36 * ph * ph;
        const xx = sx * (ex + 2.2) + fx - sx * ph * 1.5;
        c.save();
        c.beginPath();
        c.rect(-RX, -RY, RX * 2, RY * 2 + 2);
        c.clip();
        c.strokeStyle = "rgba(125,205,245,0.9)";
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(xx, y0);
        c.lineTo(xx, Math.min(yd, RY));
        c.stroke();
        c.restore();
        c.fillStyle = "#7dcdf5";
        c.strokeStyle = INK;
        c.lineWidth = 0.4;
        c.beginPath();
        c.ellipse(xx, yd, 1.3, 1.9, 0, 0, 7);
        c.fill();
        c.stroke();
      }
    }
    if (f.sweat > 0.05) {
      for (let i = 0; i < 3; i++) {
        const ph = (g * 1.1 + i * 0.33 + seed * 0.1) % 1;
        const sxn = i === 1 ? 1 : -1;
        const dx = sxn * (14 + i * 3 + ph * 7);
        const dy = -12 - i * 3 + ph * 8 - Math.sin(ph * Math.PI) * 6 * (1 - 0);
        c.globalAlpha = (1 - ph * 0.5) * clamp(f.sweat);
        c.fillStyle = "#9ee3ff";
        c.strokeStyle = INK;
        c.lineWidth = 0.5;
        c.beginPath();
        c.moveTo(dx, dy - 3);
        c.quadraticCurveTo(dx + 2.1, dy + 0.5, dx, dy + 1.8);
        c.quadraticCurveTo(dx - 2.1, dy + 0.5, dx, dy - 3);
        c.fill();
        c.stroke();
        c.globalAlpha = 1;
      }
    }
    if (f.flush > 0.6) {
      c.strokeStyle = "#d0302e";
      c.lineWidth = 0.9;
      const vx = 12;
      c.beginPath();
      c.moveTo(vx, -11);
      c.lineTo(vx + 2.6, -9);
      c.moveTo(vx + 3, -12);
      c.lineTo(vx + 0.2, -9.2);
      c.stroke();
    }
    // glasses
    if (look.glasses) {
      c.lineWidth = 1;
      c.strokeStyle = INK;
      for (const sx of [-1, 1]) {
        const gx = sx * ex + fx;
        c.beginPath();
        ell(c, gx, ey, 6.4, 5.9);
        c.fillStyle = "rgba(190,225,255,0.22)";
        c.fill();
        c.lineWidth = 1.1;
        c.stroke();
        if (o.lens) {
          c.save();
          c.beginPath();
          ell(c, gx, ey, 6, 5.5);
          c.clip();
          o.lens(c, gx, ey);
          c.restore();
        }
        c.beginPath();
        c.moveTo(gx - 3.2 + L[0] * 1.5, ey - 3.2);
        c.lineTo(gx - 1.2 + L[0] * 1.5, ey - 4.6);
        c.strokeStyle = "rgba(255,255,255,0.8)";
        c.lineWidth = 0.7;
        c.stroke();
        c.strokeStyle = INK;
      }
      c.beginPath();
      c.moveTo(fx - 0.9, ey - 0.5);
      c.lineTo(fx + 0.9, ey - 0.5);
      c.lineWidth = 1;
      c.stroke();
    }
    if (look.sunglasses && sgPos >= -0.5) {
      const drop = clamp(sgPos, 0, 1) * 9.5 + (sgPos > 0.2 ? 0 : 0);
      const sy = ey + drop;
      for (const sx of [-1, 1]) {
        const gx = sx * ex + fx;
        cel(c, (cc) => rr(cc, gx - 7.2, sy - 4.7, 14.4, 9.4, 4), "#17141f", "#17141f", L, 1, 0.9);
        c.beginPath();
        c.moveTo(gx - 4.6, sy - 2);
        c.lineTo(gx - 1.6, sy - 3.4);
        c.lineWidth = 1.2;
        c.strokeStyle = "rgba(255,255,255,0.75)";
        c.stroke();
      }
      c.beginPath();
      c.moveTo(fx - 1, sy - 2);
      c.lineTo(fx + 1, sy - 2);
      c.lineWidth = 1.3;
      c.strokeStyle = INK;
      c.stroke();
      c.beginPath();
      c.moveTo(-RX + 0.5, sy - 2.5);
      c.lineTo(fx - 7.2 - 7.6, sy - 2.5);
      c.moveTo(RX - 0.5, sy - 2.5);
      c.lineTo(fx + 7.2 + 7.6, sy - 2.5);
      c.stroke();
    }
  }
  // beard
  if (look.beard && !back) {
    cel(c, (cc) => {
      cc.moveTo(-RX + 1.5, 2);
      cc.quadraticCurveTo(-RX + 1, 14, -5, RY + 5 + lag[1] * 0.5);
      cc.quadraticCurveTo(0, RY + 7 + lag[1] * 0.6, 5, RY + 5 + lag[1] * 0.5);
      cc.quadraticCurveTo(RX - 1, 14, RX - 1.5, 2);
      cc.quadraticCurveTo(RX - 5, 9, 8, 9);
      cc.quadraticCurveTo(0, 5, -8, 9);
      cc.quadraticCurveTo(-RX + 5, 9, -RX + 1.5, 2);
      cc.closePath();
    }, "#ece7df", "#c4bfb4", L, 3, 0.9);
  }
  // hair front
  hairFront(c, look, L, lag, back, g, fx);
  return eyeRef;
}

function hairFront(c: Ctx, look: Look, L: V2, lag: V2, back: boolean, g: number, fx: number) {
  const hc = look.hair;
  const hs = shade(hc, 0.7);
  const style = look.hairStyle;
  const lx = lag[0] * 0.9;
  const ly = lag[1] * 0.9;
  const wob = Math.sin(g * 2.4 + look.seed) * 0.25;
  if (style === "bald") {
    for (const sx of [-1, 1]) {
      cel(c, (cc) => {
        cc.moveTo(sx * 17.4, -3);
        cc.quadraticCurveTo(sx * 18.5, -9, sx * 15, -12);
        cc.quadraticCurveTo(sx * 16.5, -6, sx * 15, 0);
        cc.closePath();
      }, hc, null, L, 1, 0.7);
    }
    if (back) cel(c, (cc) => rr(cc, -14, -16, 28, 18, 8), hc, hs, L, 3, 0.9);
    return;
  }
  if (style === "topi") {
    cel(c, (cc) => {
      cc.moveTo(-17.6, -4);
      cc.bezierCurveTo(-18, -27, 18, -27, 17.6, -4);
      cc.quadraticCurveTo(0, -1.5, -17.6, -4);
      cc.closePath();
    }, "#f4f1e8", "#cfcabb", L, 3.2, 1);
    c.strokeStyle = "#b7b09c";
    c.lineWidth = 0.6;
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(i * 4.5, -4.2);
      c.lineTo(i * 3.2, -18);
      c.stroke();
    }
    return;
  }
  if (style === "covered") {
    cel(c, (cc) => {
      cc.moveTo(-19, 4);
      cc.bezierCurveTo(-22, -28, 22, -28, 19, 4);
      cc.quadraticCurveTo(14, -6 + wob, 6, -10);
      cc.quadraticCurveTo(0, -12, -6, -10);
      cc.quadraticCurveTo(-14, -6, -19, 4);
      cc.closePath();
    }, look.shirt, shade(look.shirt, 0.72), L, 3.5, 1);
    c.beginPath();
    c.moveTo(-9, -11);
    c.quadraticCurveTo(0, -14, 9, -11);
    c.lineWidth = 2.2;
    c.strokeStyle = hc;
    c.stroke();
    return;
  }
  if (back) {
    cel(c, (cc) => {
      cc.moveTo(-17.8, 2);
      cc.bezierCurveTo(-22, -24, 22, -24, 17.8, 2);
      cc.bezierCurveTo(17, 14, -17, 14, -17.8, 2);
      cc.closePath();
    }, hc, hs, L, 4, 1);
    return;
  }
  // cap of hair
  const bumps = style === "messy";
  cel(c, (cc) => {
    cc.moveTo(-17.8, -1);
    cc.bezierCurveTo(-21, -15, -11, -24, 0, -23.5);
    cc.bezierCurveTo(11, -24, 21, -15, 17.8, -1);
    if (style === "sidepart") {
      cc.quadraticCurveTo(16, -9, 9, -12);
      cc.quadraticCurveTo(0, -15, -7, -9);
      cc.quadraticCurveTo(-13, -8, -14.5, -2);
    } else if (bumps) {
      cc.lineTo(15, -8);
      cc.lineTo(11.5, -11.5 + wob);
      cc.lineTo(8, -8.5);
      cc.lineTo(3, -13);
      cc.lineTo(-1.5, -8.5);
      cc.lineTo(-6, -12.5);
      cc.lineTo(-10, -8);
      cc.lineTo(-15, -9);
    } else {
      cc.quadraticCurveTo(15, -9, 8, -11);
      cc.quadraticCurveTo(0, -13, -8, -11);
      cc.quadraticCurveTo(-15, -9, -14.8, -2);
    }
    cc.closePath();
  }, hc, hs, L, 4.2, 1);
  if (bumps) {
    // spiky tufts that lag behind movement
    for (let i = -2; i <= 2; i++) {
      const bx = i * 6.2;
      cel(c, (cc) => {
        cc.moveTo(bx - 3, -21.5 + Math.abs(i) * 1.6);
        cc.lineTo(bx + lx * 1.4 + (i % 2 ? 1.4 : -1.4), -28.2 + Math.abs(i) * 1.8 + ly + wob * i * 0.3);
        cc.lineTo(bx + 3, -21.5 + Math.abs(i) * 1.6);
        cc.closePath();
      }, hc, null, L, 1, 0.8);
    }
  }
  if (look.hairStyle === "bun") {
    cel(c, (cc) => ell(cc, 0 + lx, -25.5 + ly, 6, 6), hc, hs, L, 2, 0.9);
  }
  void fx;
}

function drawMouth(c: Ctx, f: Face, o: DrawOpts, fx: number, fy: number, look: Look, L: V2, g: number, skin: string) {
  const vis = mouthSpeak(o.speak, g);
  const mx = fx * 1.2;
  const my = 10.6 + fy;
  let open = f.open;
  let w = f.w;
  let round = 0;
  let smile = f.smile;
  const chew = o.chew ?? 0;
  if (vis) {
    // emotion lives in the mouth corners while speaking
    open = vis.o * (0.55 + Math.max(0, f.open) * 0.4 + (f.eye > 1.1 ? 0.2 : 0) + 0.45);
    w = vis.w * f.w;
    round = vis.r;
    smile = f.smile * 0.65;
  }
  open += chew * (0.5 + 0.5 * Math.sin(g * 12)) * 0.4;
  const trem = f.tremble ? Math.sin(g * 48 + look.seed) * 0.5 * f.tremble : 0;
  const hw = 5.8 * w * (1 - 0.45 * round) + (f.smile > 0.7 ? 0.6 : 0);
  const cornerLead = look.cornerAsym + f.corner;
  const cLy = -smile * 3.1 - Math.max(0, cornerLead) * -0 - Math.max(0, -cornerLead) * -1.4 * 0 - (cornerLead > 0 ? 0 : 0) + (cornerLead < 0 ? -cornerLead * 0.8 : 0);
  const cRy = -smile * 3.1 - (cornerLead > 0 ? cornerLead * 2.6 : 0) * (1 - Math.min(1, Math.abs(smile)) * 0.0);
  const xl = mx - hw + trem;
  const xr = mx + hw + trem;
  if (open < 0.06) {
    c.beginPath();
    c.moveTo(xl, my + cLy);
    c.quadraticCurveTo(mx, my + (smile > 0 ? smile * 3.6 : smile * 1.2) + 0.5 + trem, xr, my + cRy);
    c.lineWidth = 1.2;
    c.strokeStyle = INK;
    c.lineCap = "round";
    c.stroke();
    if (smile > 0.45) {
      c.lineWidth = 0.6;
      for (const [x, y] of [[xl - 1.1, my + cLy - 0.2], [xr + 1.1, my + cRy - 0.2]]) {
        c.beginPath();
        c.arc(x, y, 1.5, -0.9, 0.9);
        c.stroke();
      }
    }
    return;
  }
  const oh = open * 8.5;
  c.beginPath();
  c.moveTo(xl, my + cLy);
  c.quadraticCurveTo(mx, my + cLy - 1.2 + (smile < 0 ? -smile * 1.2 : 0), xr, my + cRy);
  c.quadraticCurveTo(mx + hw * 0.1, my + oh * 1.55 + 1, xl, my + cLy);
  c.closePath();
  c.fillStyle = "#58202c";
  c.fill();
  c.save();
  c.clip();
  if (f.teeth > 0.3 || (vis && vis.o > 0.5 && round < 0.5)) {
    c.fillStyle = "#fff";
    c.fillRect(xl, my - 3 + Math.min(cLy, cRy), hw * 2, 2.6 + (f.teeth > 0.6 ? 0.8 : 0));
  }
  if (oh > 3) {
    c.fillStyle = "#e0707e";
    c.beginPath();
    c.ellipse(mx, my + oh * 1.05 + 1.6, hw * 0.6, 2.4 + oh * 0.2, 0, 0, 7);
    c.fill();
  }
  c.restore();
  c.beginPath();
  c.moveTo(xl, my + cLy);
  c.quadraticCurveTo(mx, my + cLy - 1.2, xr, my + cRy);
  c.quadraticCurveTo(mx + hw * 0.1, my + oh * 1.55 + 1, xl, my + cLy);
  c.lineWidth = 1.05;
  c.strokeStyle = INK;
  c.stroke();
  void skin;
  void flat;
}
