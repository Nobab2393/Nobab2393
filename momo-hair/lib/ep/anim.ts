// @ts-nocheck
/* eslint-disable */
import { clamp, lerp, sstep, TAU } from "./util";
import { POSE0, D } from "./rig";

const L1 = D.thigh, L2 = D.shin;
/** leg IK: ankle target (fx forward of hip, ankle height above ground), hip height above ground */
export function legIK(fx, ankleY, hipH) {
  const dy = hipH - ankleY;
  let d = Math.hypot(fx, dy);
  d = clamp(d, 20, L1 + L2 - 0.5);
  const base = Math.atan2(fx, dy);
  const A = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const t = base + A, sa = base - A;
  return [t, t - sa];
}
/** arm IK: wrist target relative to shoulder (dx forward, dy down-positive) -> [upper angle, elbow bend] */
export function armIK(dx, dy) {
  let d = Math.hypot(dx, dy);
  const a = D.up, b = D.fore;
  d = clamp(d, 8, a + b - 0.5);
  const base = Math.atan2(dx, dy);
  const A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const inner = Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  return [base - A, Math.PI - inner];
}
export const reachN = (dx, dy) => { const [u, b] = armIK(dx, dy); return { aNu: u, aNb: b }; };
export const reachF = (dx, dy) => { const [u, b] = armIK(dx, dy); return { aFu: u, aFb: b }; };

export const GAITS = {
  walk: { S: 380, beta: 0.62, h: 42, H: 218, bob: 6, lean: 0.05, arm: 0.38, elbow: 0.28, head: 0 },
  sad: { S: 290, beta: 0.68, h: 24, H: 214, bob: 3, lean: 0.2, arm: 0.12, elbow: 0.18, head: 0.28 },
  angry: { S: 430, beta: 0.6, h: 50, H: 214, bob: 8, lean: 0.14, arm: 0.5, elbow: 1.1, head: 0.05, fist: 1 },
  stomp: { S: 360, beta: 0.64, h: 58, H: 216, bob: 10, lean: 0.1, arm: 0.45, elbow: 1.0, head: 0.1, fist: 1 },
  run: { S: 720, beta: 0.38, h: 120, H: 206, bob: 0, lean: 0.34, arm: 0.95, elbow: 1.5, head: -0.05, fly: 46 },
  panic: { S: 660, beta: 0.38, h: 105, H: 206, bob: 0, lean: 0.3, arm: 1.2, elbow: 1.2, head: -0.1, fly: 40 },
};
/** walk/run cycle driven by distance travelled -> planted feet never slide */
export function gait(name, dist, o = {}) {
  const g = { ...GAITS[name], ...o };
  const cyc = dist / g.S;
  const u = ((cyc % 1) + 1) % 1; // near leg
  const phi = u * TAU;
  const beta = g.beta;
  const a = (beta * g.S) / 2;
  const foot = (uu) => {
    uu = ((uu % 1) + 1) % 1;
    if (uu < beta) { const s = uu / beta; return [a * (1 - 2 * s), 0]; }
    const s = (uu - beta) / (1 - beta);
    const e = sstep(s);
    return [-a + 2 * a * e, g.h * Math.sin(Math.PI * Math.pow(s, 0.9))];
  };
  let lift = 0;
  if (g.fly) {
    const u2 = u % 0.5;
    if (u2 >= beta && u2 < 0.5) lift = g.fly * Math.sin((Math.PI * (u2 - beta)) / (0.5 - beta));
  }
  const bob = g.bob * Math.cos(2 * (phi - Math.PI * beta));
  const hipH = g.H + bob;
  const fN = foot(u), fF = foot(u + 0.5);
  const [lNt, lNk] = legIK(fN[0], 14 + fN[1], hipH + lift);
  const [lFt, lFk] = legIK(fF[0], 14 + fF[1], hipH + lift);
  const s = Math.sin(phi);
  const out = {
    lean: g.lean, head: g.head, lNt, lNk, lFt, lFk, hipH: hipH + 14 * 0, lift,
    aNu: -g.arm * s * 0.9, aNb: g.elbow + (g.fly ? 0.25 * Math.sin(phi) : 0.12 * (1 - s)),
    aFu: g.arm * s * 0.9, aFb: g.elbow - (g.fly ? 0.25 * Math.sin(phi) : 0.12 * (1 - s)),
    hN: g.fist ? 1 : 0, hF: g.fist ? 1 : 0, ox: 0,
  };
  return out;
}

export function idle(t, seed = 0) {
  const b = Math.sin(t * 1.9 + seed), sh = Math.sin(t * 0.45 + seed * 2);
  return {
    lean: 0.02 + b * 0.008 + sh * 0.01,
    head: Math.sin(t * 0.7 + seed) * 0.03,
    aNu: 0.1 + b * 0.015 + sh * 0.03, aNb: 0.2 + b * 0.02,
    aFu: -0.06 - b * 0.015 - sh * 0.03, aFb: 0.16 + b * 0.02,
    lNt: 0.03 + sh * 0.05, lNk: 0.04 + Math.max(0, sh) * 0.1,
    lFt: -0.03 - sh * 0.03, lFk: 0.04 + Math.max(0, -sh) * 0.1,
    ox: sh * 4, turn: 0.5 + Math.sin(t * 0.3 + seed) * 0.05,
  };
}

/** gesture library (all return partial poses, u = seconds in clip) */
export const G = {
  // talk with open palms, rhythm
  explain(u, k = 1, seed = 0) {
    const a = Math.sin(u * 3.1 + seed), b = Math.sin(u * 2.3 + 1 + seed);
    return { ...reachN(75 + 30 * a * k, 40 - 40 * (0.5 + 0.5 * b) * k), ...reachF(65 - 20 * b * k, 55 - 35 * (0.5 + 0.5 * a) * k), hN: 2, hF: 2, lean: 0.05, head: 0.05 * a, turn: 0.55 };
  },
  point(u, dx = 190, dy = -10, side = "N") {
    const r = side === "N" ? reachN(dx, dy) : reachF(dx, dy);
    return { ...r, ...(side === "N" ? { hN: 3 } : { hF: 3 }), lean: 0.1 };
  },
  hands(u) { return { ...reachN(40, -10), ...reachF(50, -5), hN: 1, hF: 1 }; },
  sit(extra = {}) { return { lNt: 1.45, lNk: 1.5, lFt: 1.38, lFk: 1.5, lean: 0.06, ...extra }; },
  crouch(k = 1) { return { lNt: 0.95 * k, lNk: 1.9 * k, lFt: 0.9 * k, lFk: 1.85 * k, lean: 0.38 * k, aNu: 0.5, aNb: 0.8, aFu: 0.4, aFb: 0.8 }; },
};

export function jump(u, dur) {
  // 0-.25 crouch, .25-.9 air (arc), .9-1 land squash
  const k = u / dur;
  if (k < 0.22) { const c = sstep(k / 0.22); return { ...G.crouch(c), lift: 0, squash: 1 - 0.07 * c, aNu: -0.6 * c, aNb: 0.8 }; }
  if (k < 0.82) {
    const a = (k - 0.22) / 0.6;
    const h = Math.sin(Math.PI * a) * 190;
    const tuck = Math.sin(Math.PI * a);
    return { lift: h, lNt: 0.5 * tuck, lNk: 1.4 * tuck, lFt: 0.9 * tuck, lFk: 1.5 * tuck, lean: 0.05, aNu: -2.4 * (1 - tuck * 0.2), aNb: 0.3, aFu: -2.2, aFb: 0.3, hipH: 232, squash: 1 + 0.05 * tuck, hN: 2, hF: 2 };
  }
  const c = (k - 0.82) / 0.18;
  const sq = Math.sin(Math.PI * c);
  return { ...G.crouch(sq * 0.8), squash: 1 - 0.09 * sq, aNu: 0.4, aNb: 0.5 };
}

export function punch(u, dur, o = {}) {
  const k = u / dur;
  const w = k < 0.3 ? sstep(k / 0.3) : k < 0.42 ? 1 : 1 - sstep((k - 0.42) / 0.3) * 1;
  const strike = k < 0.3 ? 0 : k < 0.42 ? sstep((k - 0.3) / 0.12) : 1 - sstep((k - 0.5) / 0.4);
  const wind = k < 0.3 ? sstep(k / 0.3) : 1 - sstep((k - 0.3) / 0.12);
  const a = reachN(o.dx ?? 210, o.dy ?? -10);
  const cock = { aNu: -0.9, aNb: 2.3 };
  return {
    aNu: lerp(lerp(0.2, cock.aNu, wind), a.aNu, strike), aNb: lerp(lerp(0.9, cock.aNb, wind), a.aNb, strike), hN: 1,
    ...reachF(90, 30 - 90 * 0.5), hF: 1,
    lean: -0.1 * wind + 0.42 * strike, head: -0.05 + 0.1 * strike,
    lNt: 0.5 * Math.max(wind, strike) * 0.9, lNk: 0.25, lFt: -0.5 * Math.max(wind, strike), lFk: 0.15,
    ...(o.over || {}),
  };
}

export function hitReact(u, dur, dir = 1) {
  const k = clamp(u / dur, 0, 1);
  const s = Math.sin(Math.PI * Math.min(1, k * 1.2));
  return { lean: -0.38 * s, head: -0.45 * s, aNu: -0.9 * s, aNb: 0.6, aFu: -0.7 * s, aFb: 0.5, hN: 2, hF: 2, lNt: 0.3 * s, lNk: 0.2, lFt: -0.35 * s, lFk: 0.3, squash: 1 - 0.03 * s };
}

export function dance(t, k = 1) {
  const beat = t * TAU * 1.0;
  const b = Math.sin(beat * 2), c = Math.sin(beat);
  return {
    lean: 0.08 * c, head: 0.12 * c,
    ...reachN(60 + 40 * c, -90 - 60 * Math.max(0, b)), ...reachF(60 - 40 * c, -90 - 60 * Math.max(0, -b)),
    hN: 2, hF: 2,
    lNt: 0.25 * c + 0.12, lNk: 0.5 + 0.35 * Math.max(0, b), lFt: -0.25 * c + 0.12, lFk: 0.5 + 0.35 * Math.max(0, -b),
    ox: 14 * c, oy: 0,
  };
}

export function fallFlat(u, dur) {
  const k = clamp(u / dur, 0, 1);
  const e = k * k;
  return { rot: -e * 1.5, hipH: lerp(232, 40, e), lean: 0, lNt: 0.2, lNk: 0.2, lFt: 0.1, lFk: 0.2, aNu: 1.8 * e, aNb: 0.3, aFu: -1.8 * e, aFb: 0.3, hN: 2, hF: 2, head: -0.1 * e };
}

/** hip height by contact for a pose (for blending null hipH) */
export function contactH(p) {
  const f = (t, k) => Math.cos(t) * L1 + Math.cos(t - k) * L2;
  return Math.max(f(p.lNt, p.lNk), f(p.lFt, p.lFk)) + 14;
}
const NUM = ["lean", "head", "turn", "aNu", "aNb", "aFu", "aFb", "lNt", "lNk", "lFt", "lFk", "lift", "squash", "rot", "ox", "oy"];
export function fullPose(partial) { return { ...POSE0, ...partial }; }
export function blendPose(a, b, w) {
  if (w <= 0) return a;
  if (w >= 1) return b;
  const o = { ...b };
  for (const k of NUM) o[k] = lerp(a[k], b[k], w);
  const ha = a.hipH != null ? a.hipH : contactH(a), hb = b.hipH != null ? b.hipH : contactH(b);
  o.hipH = (a.hipH == null && b.hipH == null) ? null : lerp(ha, hb, w);
  if (o.hipH == null) o.hipH = null;
  o.hN = w < 0.5 ? a.hN : b.hN; o.hF = w < 0.5 ? a.hF : b.hF;
  o.holdN = w < 0.5 ? a.holdN : b.holdN; o.holdF = w < 0.5 ? a.holdF : b.holdF;
  return o;
}

// ---------- clip system ----------
/** clip: { t0, t1, x:[a,b] | number, f:1|-1, ease:'lin'|'smooth'|'in'|'out', gen:(u,c)=>partial, y?:number } */
function clipX(c, t) {
  if (typeof c.x === "number") return c.x;
  if (!c.x) return 0;
  const k = clamp((t - c.t0) / (c.t1 - c.t0), 0, 1);
  const e = c.ease === "lin" ? k : c.ease === "in" ? k * k : c.ease === "out" ? 1 - (1 - k) * (1 - k) : sstep(k);
  return lerp(c.x[0], c.x[1], e);
}
function activeIdx(clips, t) {
  let i = 0;
  for (let j = 0; j < clips.length; j++) if (clips[j].t0 <= t) i = j;
  return i;
}
function clipY(c, t) {
  if (typeof c.y === "number") return c.y;
  if (!c.y) return 0;
  const k = clamp((t - c.t0) / (c.t1 - c.t0), 0, 1);
  const e = c.ease === "lin" ? k : sstep(k);
  return lerp(c.y[0], c.y[1], e);
}
export function xAt(clips, t) {
  const i = activeIdx(clips, t);
  return clipX(clips[i], t);
}
function poseOf(clips, i, t, seed) {
  const c = clips[i];
  const u = Math.max(0, t - c.t0);
  const x = clipX(c, t);
  const x0 = typeof c.x === "number" ? c.x : c.x ? c.x[0] : 0;
  const ctx = { dist: Math.abs(x - x0), dur: c.t1 - c.t0, t, k: clamp(u / (c.t1 - c.t0), 0, 1), vx: 0 };
  return fullPose({ ...idle(t, seed), ...(c.gen ? c.gen(u, ctx) : {}) });
}
export function actorAt(clips, t, seed = 0) {
  const i = activeIdx(clips, t);
  const c = clips[i];
  let pose = poseOf(clips, i, t, seed);
  const u = t - c.t0;
  const fade = c.fade ?? 0.18;
  if (i > 0 && u < fade) {
    const prev = poseOf(clips, i - 1, t, seed);
    pose = blendPose(prev, pose, sstep(u / fade));
  }
  const x = clipX(c, t);
  const xp = xAt(clips, t - 0.05);
  const vx = (x - xp) / 0.05;
  const f = c.f ?? (i > 0 ? clips[i - 1].f ?? 1 : 1);
  return { x, facing: f, pose, vx, y: clipY(c, t) };
}
