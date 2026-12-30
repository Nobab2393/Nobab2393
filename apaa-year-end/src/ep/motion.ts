import * as THREE from "three";
import { Character, FootTarget, HandTarget, STAND_Y, newHand, lerpHand } from "./character";
import { FaceParams, defaultFace } from "./face";
import { clamp, lerp, smooth, noise, hash, ramp } from "./math";

type V = THREE.Vector3;
const V3 = THREE.Vector3;
const PI = Math.PI;

/* ================================================================== */
/*  Key tracks (smooth interpolation between [t, ...values] rows)       */
/* ================================================================== */
export type Row = number[];
export function track(keys: Row[], t: number, out: number[]) {
  const n = keys[0].length - 1;
  if (t <= keys[0][0]) {
    for (let i = 0; i < n; i++) out[i] = keys[0][i + 1];
    return out;
  }
  const last = keys[keys.length - 1];
  if (t >= last[0]) {
    for (let i = 0; i < n; i++) out[i] = last[i + 1];
    return out;
  }
  let k = 0;
  while (k < keys.length - 2 && keys[k + 1][0] <= t) k++;
  const a = keys[k],
    b = keys[k + 1];
  const u = smooth((t - a[0]) / (b[0] - a[0]));
  for (let i = 0; i < n; i++) out[i] = a[i + 1] + (b[i + 1] - a[i + 1]) * u;
  return out;
}

/* ================================================================== */
/*  Expressions                                                         */
/* ================================================================== */
type P = Partial<FaceParams>;
export const EXPR: Record<string, P> = {
  neutral: {},
  guilty: {
    eyeL: 0.8, eyeR: 0.8, lidTilt: -0.8, browL: [0.95, 0.45, -0.45], browR: [0.95, 0.45, -0.45], furrow: 0.15,
    cornerL: -0.55, cornerR: -0.55, mouthW: 0.92, press: 0.25, teary: 0.55, nose: 0.1,
  },
  teary: {
    eyeL: 0.7, eyeR: 0.7, lidTilt: -1, browL: [1, 0.5, -0.6], browR: [1, 0.5, -0.6], furrow: 0.3,
    cornerL: -1, cornerR: -1, mouthW: 0.9, open: 0.06, teary: 1, cry: 0.9, nose: 0.35, cheek: 0.15,
  },
  sigh: {
    eyeL: 0.42, eyeR: 0.42, lidTilt: -0.5, browL: [0.5, 0.2, -0.3], browR: [0.5, 0.2, -0.3],
    open: 0.32, pucker: 0.65, mouthW: 0.85, cornerL: -0.3, cornerR: -0.3, teary: 0.7,
  },
  shock: {
    eyeL: 1.32, eyeR: 1.32, browL: [1, 1, 0.9], browR: [1, 1, 0.9], open: 0.8, mouthW: 0.82, pucker: 0.25, teeth: 0.5, nose: -0.2,
  },
  deadpan: {
    eyeL: 1.1, eyeR: 1.1, browL: [-0.1, 0, 0], browR: [-0.1, 0, 0], press: 0.7, cornerL: -0.05, cornerR: -0.05,
  },
  smirk: {
    eyeL: 0.66, eyeR: 0.72, lidTilt: 0.3, lowerLid: 0.45, browL: [0.1, 0.7, 0.8], browR: [-0.35, -0.2, -0.15], furrow: 0.2,
    cornerL: 1, cornerR: 0.1, mouthX: 0.45, mouthW: 1.05, cheek: 0.55, nose: 0.15, upLip: 0.1,
  },
  savage: {
    eyeL: 0.62, eyeR: 0.62, lidTilt: 0.55, lowerLid: 0.25, browL: [-0.25, 0.1, 0.3], browR: [-0.6, -0.5, -0.2], furrow: 0.5,
    cornerL: 0.55, cornerR: -0.1, mouthW: 1.05, upLip: 0.35, nose: 0.4, cheek: 0.2, mouthX: 0.25,
  },
  laugh: {
    eyeL: 0.33, eyeR: 0.33, lowerLid: 0.75, lidTilt: -0.2, browL: [0.4, 0.65, 0.5], browR: [0.4, 0.65, 0.5],
    open: 0.78, mouthW: 1.25, cornerL: 1, cornerR: 1, teeth: 1, tongue: 0.7, cheek: 1, nose: 0.3,
  },
  smile: { eyeL: 0.8, eyeR: 0.8, lowerLid: 0.3, cornerL: 0.7, cornerR: 0.7, cheek: 0.5, mouthW: 1.08, browL: [0.1, 0.2, 0.1], browR: [0.1, 0.2, 0.1] },
  worry: {
    eyeL: 1.08, eyeR: 1.08, lidTilt: -0.55, browL: [0.85, 0.45, -0.1], browR: [0.85, 0.45, -0.1], furrow: 0.1,
    cornerL: -0.45, cornerR: -0.45, mouthW: 0.9, press: 0.2, teary: 0.2,
  },
  confused: {
    eyeL: 1, eyeR: 0.85, browL: [0.6, 0.9, 0.7], browR: [-0.4, -0.3, -0.2], furrow: 0.2, cornerL: -0.2, cornerR: 0.25, open: 0.08, mouthX: -0.3,
  },
  cringe: {
    eyeL: 0.6, eyeR: 0.6, lidTilt: -0.3, browL: [0.7, 0.3, -0.4], browR: [0.7, 0.3, -0.4], open: 0.24, mouthW: 1.22,
    cornerL: -0.5, cornerR: -0.5, teeth: 1, nose: 0.5, cheek: 0.3,
  },
  holdLaugh: {
    eyeL: 0.5, eyeR: 0.5, lowerLid: 0.65, browL: [0.3, 0.5, 0.4], browR: [0.3, 0.5, 0.4], press: 0.75, cornerL: 0.9, cornerR: 0.9,
    mouthW: 1.1, cheek: 1, nose: 0.4,
  },
  proud: {
    eyeL: 0.7, eyeR: 0.7, lidTilt: 0.2, lowerLid: 0.2, browL: [0.2, 0.5, 0.5], browR: [0.2, 0.5, 0.5], cornerL: 0.8, cornerR: 0.5, mouthX: 0.2, cheek: 0.4, mouthW: 1.05,
  },
};

export interface ExprKey {
  t: number;
  e: string;
  k?: number; // intensity 0..1
  b?: number; // blend seconds
}
const NEUTRAL = defaultFace();
function preset(e: string, k: number): FaceParams {
  const p = EXPR[e] ?? {};
  const out = defaultFace();
  const o = out as unknown as Record<string, number | number[]>;
  const n = NEUTRAL as unknown as Record<string, number | number[]>;
  const s = p as unknown as Record<string, number | number[] | undefined>;
  for (const key of Object.keys(o)) {
    const v = s[key];
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      const nv = n[key] as number[];
      o[key] = v.map((x, i) => nv[i] + (x - nv[i]) * k);
    } else {
      const nv = n[key] as number;
      o[key] = nv + (v - nv) * k;
    }
  }
  return out;
}
export function mixFace(a: FaceParams, b: FaceParams, w: number, out: FaceParams) {
  const A = a as unknown as Record<string, number | number[]>;
  const B = b as unknown as Record<string, number | number[]>;
  const O = out as unknown as Record<string, number | number[]>;
  for (const key of Object.keys(A)) {
    const x = A[key],
      y = B[key];
    if (Array.isArray(x) && Array.isArray(y)) O[key] = x.map((v, i) => v + (y[i] - v) * w);
    else O[key] = (x as number) + ((y as number) - (x as number)) * w;
  }
  return out;
}
export function evalExpr(keys: ExprKey[], t: number, out: FaceParams) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const cur = keys[i];
  const prev = keys[Math.max(0, i - 1)];
  const w = i === 0 ? 1 : smooth((t - cur.t) / (cur.b ?? 0.35));
  return mixFace(preset(prev.e, prev.k ?? 1), preset(cur.e, cur.k ?? 1), w, out);
}

/* ================================================================== */
/*  Blink                                                               */
/* ================================================================== */
export function blinkTimes(seed: number, extra: number[] = []): number[] {
  const out: number[] = [];
  let t = 0.6 + hash(seed) * 1.2;
  let k = 0;
  while (t < 80) {
    out.push(t);
    t += 2 + 2 * hash(seed * 7.7 + ++k);
  }
  return out.concat(extra).sort((a, b) => a - b);
}
export function blinkAt(times: number[], t: number) {
  let v = 0;
  for (const s of times) {
    if (s > t) break;
    const u = t - s;
    if (u > 0.3) continue;
    const x = u < 0.07 ? u / 0.07 : u < 0.1 ? 1 : 1 - (u - 0.1) / 0.11;
    v = Math.max(v, clamp(x));
  }
  return v;
}

/* ================================================================== */
/*  Lip sync (Bangla letters -> visemes)                                */
/* ================================================================== */
export interface Vis {
  open: number;
  w: number;
  pu: number;
  te: number;
  to: number;
  press: number;
  up: number;
}
export const VIS: Record<string, Vis> = {
  rest: { open: 0, w: 1, pu: 0, te: 0, to: 0, press: 0, up: 0 },
  AA: { open: 0.95, w: 1.05, pu: 0, te: 0.45, to: 0.3, press: 0, up: 0.15 },
  AO: { open: 0.6, w: 0.9, pu: 0.4, te: 0.15, to: 0.1, press: 0, up: 0 },
  O: { open: 0.55, w: 0.8, pu: 0.75, te: 0, to: 0, press: 0, up: 0 },
  OO: { open: 0.2, w: 0.62, pu: 1, te: 0, to: 0, press: 0, up: 0 },
  EE: { open: 0.32, w: 1.3, pu: 0, te: 1, to: 0.1, press: 0, up: 0.1 },
  E: { open: 0.5, w: 1.14, pu: 0, te: 0.6, to: 0.25, press: 0, up: 0.1 },
  MBP: { open: 0, w: 0.98, pu: 0.1, te: 0, to: 0, press: 1, up: 0 },
  SS: { open: 0.12, w: 1.2, pu: 0, te: 1, to: 0, press: 0, up: 0 },
  TT: { open: 0.22, w: 1, pu: 0, te: 0.3, to: 0.95, press: 0, up: 0 },
  KK: { open: 0.3, w: 0.96, pu: 0, te: 0, to: 0.25, press: 0, up: 0 },
  RR: { open: 0.26, w: 0.92, pu: 0.2, te: 0.2, to: 0.55, press: 0, up: 0 },
};
const IND: Record<string, string> = {};
for (const [k, v] of [["অ", "AO"], ["আ", "AA"], ["ই", "EE"], ["ঈ", "EE"], ["উ", "OO"], ["ঊ", "OO"], ["ঋ", "EE"], ["এ", "E"], ["ঐ", "E"], ["ও", "O"], ["ঔ", "O"]]) IND[k] = v;
const KAR: Record<string, string> = {};
for (const [k, v] of [["া", "AA"], ["ি", "EE"], ["ী", "EE"], ["ু", "OO"], ["ূ", "OO"], ["ৃ", "EE"], ["ে", "E"], ["ৈ", "E"], ["ো", "O"], ["ৌ", "O"]]) KAR[k] = v;
const CONS: Record<string, string> = {};
for (const c of "পফবভম") CONS[c] = "MBP";
for (const c of "তথদধনটঠডঢণলৎ") CONS[c] = "TT";
for (const c of "সশষচছজঝয") CONS[c] = "SS";
for (const c of "রড়ঢ়") CONS[c] = "RR";
for (const c of "কখগঘঙহংঃ") CONS[c] = "KK";
CONS["য়"] = "EE";
CONS["য়"] = "EE";

export interface VisTrack {
  start: number;
  dur: number;
  ev: { v: string; t0: number; t1: number }[];
}
export function buildVisemes(text: string, start: number, dur: number): VisTrack {
  const raw: { v: string; w: number }[] = [];
  const chars = Array.from(text.normalize("NFC"));
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const nx = chars[i + 1];
    if (IND[c]) raw.push({ v: IND[c], w: 2 });
    else if (KAR[c]) raw.push({ v: KAR[c], w: 2 });
    else if (c === "়") continue;
    else if (CONS[c]) {
      raw.push({ v: CONS[c], w: 1 });
      const nxt2 = chars[i + 2];
      const hasKar = nx && (KAR[nx] || nx === "্");
      const wordEnd = !nx || /[\s।!?,.…—\-]/.test(nx);
      void nxt2;
      if (!hasKar && !wordEnd && nx !== "়") raw.push({ v: "AO", w: 0.7 });
    } else if (c === "্") continue;
    else if (/[০-৯0-9]/.test(c)) raw.push({ v: i % 2 ? "OO" : "AA", w: 2 });
    else if (/[A-Za-z]/.test(c)) raw.push({ v: "EE", w: 1.4 });
    else if (/\s/.test(c)) raw.push({ v: "rest", w: 0.5 });
    else if (/[।!?.…]/.test(c)) raw.push({ v: "rest", w: 3 });
    else if (/[,—\-]/.test(c)) raw.push({ v: "rest", w: 1.6 });
  }
  const W = raw.reduce((a, b) => a + b.w, 0) || 1;
  const ev: VisTrack["ev"] = [];
  let acc = 0;
  for (const r of raw) {
    ev.push({ v: r.v, t0: start + (acc / W) * dur, t1: start + ((acc + r.w) / W) * dur });
    acc += r.w;
  }
  return { start, dur, ev };
}
const _vis: Vis = { ...VIS.rest };
export function visAt(tr: VisTrack | null, t: number): { v: Vis; speak: number } {
  if (!tr || t < tr.start - 0.05 || t > tr.start + tr.dur + 0.12) return { v: VIS.rest, speak: 0 };
  let lo = 0,
    hi = tr.ev.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (tr.ev[m].t0 <= t) lo = m;
    else hi = m - 1;
  }
  const e = tr.ev[lo];
  const prev = tr.ev[Math.max(0, lo - 1)];
  const cur = VIS[e.v];
  const pv = VIS[prev.v];
  const u = smooth((t - e.t0) / Math.max(0.035, Math.min(0.07, (e.t1 - e.t0) * 0.7)));
  for (const k of Object.keys(_vis) as (keyof Vis)[]) _vis[k] = pv[k] + (cur[k] - pv[k]) * u;
  const speak = ramp(t, tr.start - 0.05, tr.start + 0.04) * (1 - ramp(t, tr.start + tr.dur, tr.start + tr.dur + 0.12));
  return { v: _vis, speak };
}

/** combine expression + viseme into final mouth parameters */
export function applyVisemes(f: FaceParams, tr: VisTrack | null, t: number, level = 1) {
  const { v, speak } = visAt(tr, t);
  if (speak <= 0) return 0;
  const s = speak;
  f.open = Math.min(1.5, f.open * (1 - 0.3 * s) + v.open * s * level * 1.0);
  f.mouthW *= 1 + (v.w - 1) * s;
  f.pucker = Math.max(f.pucker, v.pu * s);
  f.teeth = Math.max(f.teeth, v.te * s);
  f.tongue = Math.max(f.tongue, v.to * s);
  f.press = Math.max(f.press * (1 - 0.85 * s), v.press * s);
  f.upLip += v.up * s * 0.5;
  return v.open * s;
}

/* ================================================================== */
/*  Paths + foot-planted walker                                         */
/* ================================================================== */
export interface PathPt {
  x: number;
  z: number;
  yaw: number;
}
export interface PathLike {
  L: number;
  at(s: number, out: PathPt): PathPt;
}
export class CurvePath implements PathLike {
  curve: THREE.CatmullRomCurve3;
  L: number;
  constructor(pts: [number, number][]) {
    this.curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], 0, p[1])), false, "centripetal");
    this.L = this.curve.getLength();
  }
  at(s: number, out: PathPt) {
    const u = clamp(s / this.L);
    const p = this.curve.getPointAt(u);
    const tg = this.curve.getTangentAt(clamp(u, 0.001, 0.999));
    out.x = p.x;
    out.z = p.z;
    out.yaw = Math.atan2(tg.x, tg.z);
    return out;
  }
}
export class CirclePath implements PathLike {
  L = 1e9;
  constructor(
    public r: number,
    public cx = 0,
    public cz = 0,
  ) {}
  at(s: number, out: PathPt) {
    const a = s / this.r;
    out.x = this.cx + Math.sin(a) * this.r;
    out.z = this.cz + (1 - Math.cos(a)) * this.r - this.r * 0 - this.r;
    out.z = this.cz - Math.cos(a) * this.r + this.r * 0;
    out.x = this.cx + Math.sin(a) * this.r;
    out.yaw = a + PI / 2 - PI / 2;
    // heading tangent of (sin a, -cos a) => (cos a, sin a) => yaw=atan2(cos a, sin a)
    out.yaw = Math.atan2(Math.cos(a), Math.sin(a));
    return out;
  }
}

export interface GaitCfg {
  step: number;
  duty: number;
  lift: number;
  width: number;
  run?: boolean;
  armK?: number;
  closing?: boolean;
}
export const WALK: GaitCfg = { step: 0.68, duty: 0.62, lift: 0.1, width: 0.1, armK: 0.5, closing: true };
export const SADWALK: GaitCfg = { step: 0.5, duty: 0.68, lift: 0.06, width: 0.1, armK: 0.28, closing: true };
export const RUN: GaitCfg = { step: 1.05, duty: 0.32, lift: 0.22, width: 0.09, run: true, armK: 0.8, closing: true };

export interface WalkOut {
  sway: number;
  air: number;
  offs: [number, number];
  stance: [boolean, boolean];
}
const _pp: PathPt = { x: 0, z: 0, yaw: 0 };

export class Walker {
  l: number;
  m: number;
  constructor(
    public path: PathLike,
    public cfg: GaitCfg,
  ) {
    if (cfg.closing && path.L < 1e8) {
      this.m = Math.max(2, Math.round(path.L / cfg.step));
      this.l = path.L / this.m;
    } else {
      this.m = Infinity;
      this.l = cfg.step;
    }
  }
  private ev(k: number): { s: number; c: number } | null {
    const l = this.l,
      lead = this.cfg.duty * l;
    if (k < 0) return { s: -1e9, c: 0 };
    if (k <= this.m - 1) return { s: (k + 1) * l - lead, c: (k + 1) * l };
    if (k === this.m) return { s: this.path.L, c: this.path.L };
    return null;
  }
  private footAt(c: number, side: number, out: FootTarget, extra: { lat: number }) {
    const pp = this.path.at(Math.min(c, this.path.L), _pp);
    const lat = side * extra.lat;
    out.p.set(pp.x + Math.cos(pp.yaw) * lat, 0, pp.z - Math.sin(pp.yaw) * lat);
    out.yaw = pp.yaw + side * 0.08;
    out.roll = 0;
  }
  /** evaluate feet for body distance s; body root = path.at(s) */
  eval(s: number, feet: FootTarget[], out: WalkOut) {
    const { duty, lift, width } = this.cfg;
    const l = this.l;
    const lead = duty * l;
    const lifts: number[] = [0, 0];
    const nexts: number[] = [0, 0];
    for (let p = 0; p < 2; p++) {
      const side = p === 0 ? 1 : -1;
      let k = Math.floor((s + lead + 1e-9) / l) - 1;
      if (Math.abs(((k % 2) + 2) % 2) !== p) k -= 1;
      if (k > this.m - 1) {
        k = this.m - 1;
        if (((k % 2) + 2) % 2 !== p) k -= 1;
      }
      if (this.m < 1e8 && s >= this.path.L - 1e-9 && this.m % 2 === p) k = this.m;
      const cur = this.ev(k)!;
      const nxt = this.ev(k + 2);
      const f = feet[p];
      let c = cur.c;
      let y = 0;
      let pitch = 0;
      let inStance = true;
      lifts[p] = 1e9;
      nexts[p] = 1e9;
      if (nxt) {
        const lf = Math.max(cur.s + 2 * l * duty, nxt.s - 2 * l * (1 - duty));
        lifts[p] = lf;
        nexts[p] = nxt.s;
        if (s >= lf) {
          inStance = false;
          const l0 = Math.max(lf, 0);
          const q = clamp((s - l0) / Math.max(1e-6, nxt.s - l0));
          const e = smooth(q);
          c = lerp(cur.c, nxt.c, e);
          y = lift * Math.pow(Math.sin(PI * q), 0.85);
          pitch = lerp(-0.55, 0.28, smooth(q * 1.1));
        } else if (cur.s > -1e8) {
          const u = (s - cur.s) / Math.max(1e-6, lf - cur.s);
          pitch = (u < 0.14 ? 0.26 * (1 - u / 0.14) : 0) - (u > 0.72 ? 0.62 * Math.pow((u - 0.72) / 0.28, 1.4) : 0);
        }
      }
      this.footAt(c, side, f, { lat: width });
      f.p.y = y + (pitch < 0 ? 0.1 * Math.sin(-pitch) : 0);
      f.pitch = pitch;
      out.offs[p] = c - s;
      out.stance[p] = inStance;
    }
    // flight (run)
    out.air = 0;
    if (!out.stance[0] && !out.stance[1]) {
      const a = Math.max(lifts[0], lifts[1]),
        b = Math.min(nexts[0], nexts[1]);
      if (b > a && b < 1e8) out.air = Math.sin(PI * clamp((s - a) / (b - a)));
    }
    out.sway = Math.cos(PI * (s / l - 1));
    return out;
  }
}

/* ================================================================== */
/*  Pose appliers                                                       */
/* ================================================================== */
const _w: WalkOut = { sway: 0, air: 0, offs: [0, 0], stance: [true, true] };
const _gp: PathPt = { x: 0, z: 0, yaw: 0 };
const hangP = (ch: Character, s: number) => new V3(s * (0.2 * ch.b + 0.06), -0.24, 0.02);

export function resetPose(ch: Character) {
  ch.pelvisY = null;
  ch.pelvisUp = 0;
  ch.pelvisOff.set(0, 0, 0);
  ch.pelvisRot.set(0, 0, 0);
  ch.spineRot.set(0, 0, 0);
  ch.chestRot.set(0, 0, 0);
  ch.neckRot.set(0, 0, 0);
  ch.headRot.set(0, 0, 0);
  ch.chestScale = 1;
  ch.shrug[0] = ch.shrug[1] = 0;
  ch.faceP = defaultFace();
}

export function restFeet(ch: Character, yaw = ch.rootYaw, spread = 0.1) {
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    ch.feet[i].p.set(ch.rootPos.x + Math.cos(yaw) * s * spread, 0, ch.rootPos.z - Math.sin(yaw) * s * spread);
    ch.feet[i].yaw = yaw + s * 0.1;
    ch.feet[i].pitch = 0;
    ch.feet[i].roll = 0;
  }
}

export function baseHands(ch: Character, t: number, sway = 1) {
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const h = ch.hands[i];
    h.p.copy(hangP(ch, s));
    h.p.z += Math.sin(t * 1.2 + i * 2) * 0.01 * sway;
    h.q.setFromEuler(new THREE.Euler(0.05, 0, s * 0.06));
    h.pole.set(s * 0.5, -0.7, -0.5);
    for (let k = 0; k < 5; k++) h.f[k] = 0.3 + 0.08 * k * 0.3 + noise(t * 0.5 + k + i * 9) * 0.06;
  }
}

export function breathing(ch: Character, t: number, amt = 1, rate = 3.6) {
  const ph = Math.sin((t / rate) * 2 * PI);
  ch.chestRot.x += ph * 0.022 * amt;
  ch.chestScale = 1 + ph * 0.012 * amt;
  ch.shrug[0] += ph * 0.004 * amt;
  ch.shrug[1] += ph * 0.004 * amt;
  ch.headRot.x += -ph * 0.01 * amt;
}

export function idleAlive(ch: Character, t: number, seed = 0) {
  breathing(ch, t, 1);
  ch.pelvisOff.x += Math.sin(t * 0.9 + seed) * 0.012;
  ch.pelvisRot.z += Math.sin(t * 0.9 + seed) * 0.015;
  ch.spineRot.z += -Math.sin(t * 0.9 + seed) * 0.012;
  ch.headRot.y += noise(t * 0.35 + seed) * 0.05;
  ch.headRot.x += noise(t * 0.3 + seed + 5) * 0.03;
  ch.headRot.z += noise(t * 0.25 + seed + 9) * 0.025;
}

export function applyWalk(ch: Character, wk: Walker, s: number, t: number, mood = 0) {
  const pp = wk.path.at(s, _gp);
  ch.rootPos.set(pp.x, 0, pp.z);
  ch.rootYaw = pp.yaw;
  const o = wk.eval(s, ch.feet, _w);
  const cfg = wk.cfg;
  ch.pelvisY = null;
  const run = !!cfg.run;
  ch.pelvisUp = run ? -0.06 + o.air * 0.1 : 0;
  const l = wk.l;
  ch.pelvisOff.x = -o.sway * (run ? 0.012 : 0.028) * (cfg.step / 0.68);
  ch.pelvisRot.z = o.sway * 0.03;
  const twist = clamp((o.offs[1] - o.offs[0]) / l, -1.2, 1.2);
  ch.pelvisRot.y = twist * 0.1 * (run ? 1.5 : 1);
  ch.spineRot.y = -twist * 0.12 * (run ? 1.6 : 1);
  ch.spineRot.z = o.sway * 0.02;
  ch.spineRot.x = run ? 0.22 : mood * 0.12;
  ch.neckRot.x = mood * 0.18;
  ch.headRot.y = twist * 0.05;
  ch.headRot.x = run ? -0.12 : mood * 0.12;
  ch.shrug[0] = ch.shrug[1] = -mood * 0.02;
  breathing(ch, t, run ? 2 : 0.8, run ? 1.2 : 3.6);
  const k = cfg.armK ?? 0.5;
  for (let i = 0; i < 2; i++) {
    const s2 = i === 0 ? 1 : -1;
    const h = ch.hands[i];
    const sw = o.offs[1 - i];
    if (run) {
      h.p.set(s2 * 0.22, -0.02 + o.air * 0.02, 0.22 + sw * k * 0.6 - 0.04);
      h.q.setFromEuler(new THREE.Euler(-1.2, 0, s2 * 0.3, "XYZ"));
      h.f = [0.5, 0.8, 0.8, 0.8, 0.8];
      h.pole.set(s2 * 0.6, -0.4, -0.9);
    } else {
      h.p.set(s2 * (0.2 * ch.b + 0.055), -0.25 + Math.abs(sw) * 0.015, 0.02 + sw * k * (1 - mood * 0.3));
      h.q.setFromEuler(new THREE.Euler(0.1 - sw * 0.5, 0, s2 * 0.06));
      h.pole.set(s2 * 0.5, -0.7, -0.5);
      h.f = [0.3, 0.35, 0.4, 0.45, 0.5];
    }
  }
  return o;
}

/* ================================================================== */
/*  Hand gestures                                                       */
/* ================================================================== */
type Ord = "XYZ" | "YXZ" | "ZXY";
interface GDef {
  p: [number, number, number];
  e: [number, number, number];
  o?: Ord;
  f: number[];
  pole?: [number, number, number];
}
const e1 = new THREE.Euler();
const qm = new THREE.Quaternion();
export type GestureFn = (u: number, dur: number) => GDef;

export const GESTURES: Record<string, GestureFn> = {
  chest: (u) => ({ p: [0.14, 0.17 + Math.sin(u * 3) * 0.003, 0.125], e: [-PI / 2, 0, -PI / 2], f: [0.12, 0.08, 0.1, 0.14, 0.2], pole: [0.8, -0.6, -0.2] }),
  wipe: (u) => ({ p: [0.085 + Math.sin(u * 14) * 0.012, 0.535 + Math.sin(u * 7) * 0.01, 0.2], e: [PI * 0.88, 0, -0.5], f: [0.7, 0.05, 0.4, 0.8, 0.85], pole: [0.8, -0.6, -0.3] }),
  point: (u) => ({ p: [0.09, 0.45, 0.4 + Math.max(0, Math.sin(u * 7)) * 0.04], e: [-PI / 2, 0, 0], f: [0.1, 0, 0.95, 0.95, 0.95], pole: [0.6, -0.7, -0.4] }),
  finger1: (u) => ({ p: [0.3, 0.56, 0.24 + Math.sin(u * 6) * 0.01], e: [PI, PI / 2, 0], o: "YXZ", f: [0.85, 0, 0.95, 0.95, 0.95], pole: [0.7, -0.8, -0.2] }),
  write: (u) => ({ p: [0.12 + Math.sin(u * 11) * 0.03, 0.27 + Math.cos(u * 9) * 0.015, 0.36], e: [-1.15, 0, 0.2], f: [0.55, 0.5, 0.85, 0.9, 0.9], pole: [0.5, -0.8, -0.2] }),
  paperHold: () => ({ p: [0.13, 0.24, 0.37], e: [-PI / 2, 0, -PI / 2], o: "ZXY", f: [0.1, 0.1, 0.12, 0.15, 0.2], pole: [0.5, -0.8, -0.3] }),
  fold: (u) => ({ p: [0.07, 0.25 + Math.sin(u * 8) * 0.01, 0.37], e: [-PI / 2, 0, 0], f: [0.45, 0.5, 0.5, 0.6, 0.6], pole: [0.5, -0.8, -0.3] }),
  thumbBack: () => ({ p: [0.3, 0.34, 0.1], e: [0, PI * 0.96, 0.5], f: [0, 1, 1, 1, 1], pole: [0.8, -0.3, -0.6] }),
  glasses: (u) => ({ p: [0.03, 0.5, 0.245 + Math.sin(u * 5) * 0.004], e: [PI, -PI / 2, 0], o: "YXZ", f: [0.6, 0.05, 0.12, 0.85, 0.9], pole: [0.7, -0.5, -0.2] }),
  pocket: () => ({ p: [0.12, 0.0, 0.14], e: [-0.8, 0, 0.1], f: [0.5, 0.5, 0.5, 0.5, 0.5], pole: [0.8, -0.5, -0.6] }),
  shoo: (u) => ({ p: [0.46, 0.3, 0.12 + Math.sin(u * 8) * 0.02], e: [0, 0, PI / 2], f: [0.2, 0, 0, 0.1, 0.1], pole: [0.2, -0.9, -0.4] }),
  hip: () => ({ p: [0.27, 0.03, -0.01], e: [0.2, 0, 0.5], f: [0.4, 0.5, 0.5, 0.5, 0.5], pole: [1, -0.1, -0.6] }),
  mouth: (u) => ({ p: [0.03, 0.52 + Math.sin(u * 10) * 0.004, 0.24], e: [PI * 0.9, -0.6, 0], o: "YXZ", f: [0.4, 0.3, 0.3, 0.35, 0.4], pole: [0.7, -0.6, -0.2] }),
  fling: (u) => ({ p: [0.5, 0.42 + Math.sin(u * 20) * 0.02, 0.1], e: [0, 0, PI / 2 - 0.4], f: [0, 0, 0, 0, 0], pole: [0.5, -0.9, -0.3] }),
  belly: (u) => ({ p: [0.08, 0.04 + Math.sin(u * 16) * 0.012, 0.15], e: [-PI / 2, 0, -PI / 2], f: [0.2, 0.2, 0.2, 0.2, 0.2], pole: [0.9, -0.5, -0.2] }),
  palmUp: (u) => ({ p: [0.3, 0.2 + Math.sin(u * 3) * 0.01, 0.3], e: [-PI / 2, 0, -PI / 2], o: "ZXY", f: [0.1, 0.15, 0.2, 0.25, 0.3], pole: [0.8, -0.6, -0.3] }),
  clap: (u) => ({ p: [0.05 + Math.max(0, Math.sin(u * 22)) * 0.06, 0.3, 0.3], e: [-PI / 2, 0, 0], f: [0.1, 0, 0, 0, 0], pole: [0.6, -0.8, -0.3] }),
  wave: (u) => ({ p: [0.3, 0.6, 0.18], e: [PI, PI / 2 + Math.sin(u * 10) * 0.4, 0], o: "YXZ", f: [0, 0, 0, 0, 0], pole: [0.8, -0.6, -0.2] }),
  fist: (u) => ({ p: [0.28, 0.45 + Math.sin(u * 8) * 0.04, 0.25], e: [-0.4, 0, 0.3], f: [0.9, 1, 1, 1, 1], pole: [0.8, -0.5, -0.3] }),
  phone: (u) => ({ p: [0.1, 0.26 + Math.sin(u * 2) * 0.004, 0.34], e: [-1.2, 0, -0.5], f: [0.4, 0.5, 0.55, 0.6, 0.6], pole: [0.8, -0.6, -0.2] }),
  popcorn: (u) => ({ p: [0.1, 0.12 + Math.max(0, Math.sin(u * 3)) * 0.2, 0.3], e: [-1.0, 0, -0.5], f: [0.55, 0.55, 0.6, 0.6, 0.6], pole: [0.8, -0.6, -0.2] }),
};

const _gh = newHand(1);
export function gestureTarget(name: string, u: number, dur: number, side: number, out: HandTarget): HandTarget {
  const g = GESTURES[name](u, dur);
  out.p.set(g.p[0] * side, g.p[1], g.p[2]);
  e1.set(g.e[0], g.e[1], g.e[2], g.o ?? "XYZ");
  qm.setFromEuler(e1);
  if (side < 0) {
    qm.y *= -1;
    qm.z *= -1;
  }
  out.q.copy(qm);
  const pl = g.pole ?? [0.6, -0.7, -0.4];
  out.pole.set(pl[0] * side, pl[1], pl[2]);
  for (let i = 0; i < 5; i++) out.f[i] = g.f[i];
  return out;
}

export interface GSeg {
  t0: number;
  t1: number;
  g: string;
  side: 1 | -1;
  in?: number;
  out?: number;
  /** custom world-space target provider overriding position (chest frame) */
  custom?: (u: number, tgt: HandTarget) => void;
}
export function layerGestures(ch: Character, segs: GSeg[], t: number) {
  for (const sg of segs) {
    if (t < sg.t0 - 0.01 || t > sg.t1 + (sg.out ?? 0.3)) continue;
    const i = sg.side > 0 ? 0 : 1;
    const a = sg.in ?? 0.28,
      b = sg.out ?? 0.3;
    const w = smooth((t - sg.t0) / a) * (1 - smooth((t - sg.t1) / b));
    if (w <= 0.001) continue;
    gestureTarget(sg.g, t - sg.t0, sg.t1 - sg.t0, sg.side, _gh);
    if (sg.custom) sg.custom(t - sg.t0, _gh);
    lerpHand(ch.hands[i], _gh, w);
  }
}

/** convert a world position to chest frame (uses last solved matrices) */
export function worldToChest(ch: Character, w: V, out: V) {
  return out.copy(w).applyMatrix4(new THREE.Matrix4().copy(ch.chest.matrixWorld).invert());
}

/* ================================================================== */
/*  Other full-body actions (movement test)                             */
/* ================================================================== */
export function applySit(ch: Character, t: number, seatY = 0.43, footZ = 0.42) {
  ch.pelvisY = seatY + 0.085;
  ch.pelvisOff.set(0, 0, -0.02);
  ch.spineRot.x = 0.08;
  const y = ch.rootYaw;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    ch.feet[i].p.set(ch.rootPos.x + Math.cos(y) * s * 0.12 + Math.sin(y) * footZ, 0, ch.rootPos.z - Math.sin(y) * s * 0.12 + Math.cos(y) * footZ);
    ch.feet[i].yaw = y + s * 0.15;
    ch.feet[i].pitch = 0;
  }
  void t;
}

export function applyJump(ch: Character, tt: number) {
  // tt in [0,1.6)
  const T = tt % 1.8;
  const crouch = T < 0.4 ? smooth(T / 0.4) : T < 0.5 ? 1 - smooth((T - 0.4) / 0.1) : 0;
  const airT = clamp((T - 0.5) / 0.6);
  const air = T >= 0.5 && T < 1.1 ? 4 * airT * (1 - airT) : 0;
  const land = T >= 1.1 ? Math.exp(-(T - 1.1) * 6) * Math.cos((T - 1.1) * 14) * 0.5 + 0 : 0;
  const hop = air * 0.55;
  restFeet(ch, ch.rootYaw, 0.1);
  const airborne = T >= 0.5 && T < 1.1;
  if (airborne) {
    for (let i = 0; i < 2; i++) {
      ch.feet[i].p.y = hop * 0.95 + 0.02 + Math.sin(airT * PI) * 0.2;
      ch.feet[i].p.z += -0.15 * Math.sin(airT * PI);
      ch.feet[i].pitch = -0.4;
    }
  }
  ch.pelvisY = STAND_Y - crouch * 0.3 - (land > 0 ? Math.abs(land) * 0.2 : 0) + hop;
  ch.spineRot.x = crouch * 0.35 - air * 0.1;
  ch.headRot.x = -crouch * 0.2;
  const armUp = airborne ? 1 : 0;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const h = ch.hands[i];
    h.p.set(s * (0.28 + armUp * 0.12), -0.15 + armUp * 0.65 - crouch * 0.1, 0.05 - crouch * 0.25 + armUp * 0.1);
    h.q.setFromEuler(new THREE.Euler(0, 0, s * 0.3));
    h.f = [0.2, 0.1, 0.1, 0.1, 0.1];
    h.pole.set(s * 0.7, -0.6, -0.4);
  }
}

export function applyDance(ch: Character, t: number) {
  const f = 2.0; // beats/sec
  const ph = t * f * 2 * PI;
  restFeet(ch, ch.rootYaw, 0.16);
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const lift = Math.max(0, Math.sin(ph / 2 + (i ? PI : 0)));
    ch.feet[i].p.y = lift * lift * 0.12;
    ch.feet[i].p.x += Math.cos(ch.rootYaw) * s * 0.06 * lift;
    ch.feet[i].p.z -= Math.sin(ch.rootYaw) * s * 0.06 * lift;
  }
  ch.pelvisY = null;
  ch.pelvisUp = -0.07 - Math.abs(Math.sin(ph / 2)) * 0.05;
  ch.pelvisOff.x = Math.sin(ph / 2) * 0.07;
  ch.pelvisRot.z = Math.sin(ph / 2) * 0.12;
  ch.pelvisRot.y = Math.sin(ph / 2) * 0.25;
  ch.spineRot.y = -Math.sin(ph / 2) * 0.3;
  ch.spineRot.z = -Math.sin(ph / 2) * 0.08;
  ch.headRot.z = Math.sin(ph / 2) * 0.12;
  ch.headRot.x = Math.abs(Math.sin(ph)) * 0.06;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? 1 : -1;
    const h = ch.hands[i];
    const a = Math.sin(ph / 2 + (i ? PI : 0));
    h.p.set(s * (0.3 + 0.04 * a), 0.35 + a * 0.28, 0.2 + Math.cos(ph / 2) * 0.05);
    h.q.setFromEuler(new THREE.Euler(-0.6, 0, s * 0.3));
    h.f = [0.8, 0.9, 0.9, 0.9, 0.9];
    h.pole.set(s * 0.9, -0.4, -0.5);
  }
}

export { newHand };
export const _unused = [lerp];
