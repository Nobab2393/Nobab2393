// @ts-nocheck
/* eslint-disable */
import { clamp, lerp, sstep, kf, kfl, TAU, W, H, rng } from "./util";
import { LOOKS, extraLook, renderActor, drawActor, star } from "./rig";
import { gait, idle, G, jump, punch, hitReact, reachN, reachF, actorAt, fullPose, blendPose } from "./anim";
import { exprAt, blinkAt, visemeAt, vec, mixVec } from "./face";
import * as BG from "./bg";
import { GY, FONT, gust } from "./bg";

export const DURATION = 56;
const OL = "#1d1a24";

// ------------------------------------------------------------------ lines (dialogue + narration)
export const LINES: any[] = [
  { id: "nar", t0: 0.3, t1: 4.6, text: "একবার এক লোক মোমো খেতে গেল।", sub: "একবার এক লোক {মোমো} খেতে গেল।", style: "warm", voice: "n" },
  { id: "nar", t0: 5.0, t1: 11.9, text: "তার মোমোতে একটা চুল বের হলো, সে মোমোওয়ালাকে মারতে লাগল, প্রচণ্ড মারল।", sub: "তার মোমোতে একটা {চুল} বের হলো, সে মোমোওয়ালাকে মারতে লাগল, {প্রচণ্ড} মারল।", style: "fast", voice: "n" },
  { id: "R", t0: 12.2, t1: 17.8, amp: 1.2, text: "বাইনচোদ, আমার মোমোতে চুল এলো কীভাবে? মোমো বানাতে জানিস না?", sub: "“বাইনচোদ, আমার মোমোতে {চুল} এলো কীভাবে? মোমো বানাতে জানিস না?”", style: "rage", voice: "r" },
  { id: "nar", t0: 18.2, t1: 22.8, text: "এত মারল যে তাকে একদম কুত্তা বানিয়ে দিল।", sub: "এত মারল যে তাকে একদম {কুত্তা} বানিয়ে দিল।", style: "smirk", voice: "n" },
  { id: "K", t0: 23.3, t1: 29.7, amp: 1.1, text: "দোকানদার বলল, ঠিক আছে বাইনচোদ, একটা চুল বের হইছে বলে আমার গাঁড় মেরে দিল। এবার আমি ওর গাঁড় মারব।", sub: "দোকানদার বলল, “ঠিক আছে বাইনচোদ, একটা {চুল} বের হইছে বলে আমার গাঁড় মেরে দিল। এবার আমি ওর গাঁড় মারব।”", style: "rage", voice: "k" },
  { id: "nar", t0: 30.0, t1: 35.8, text: "সে তিন চার জন লোক নিয়ে ধাওয়া করল। লোকটা পালিয়ে একটা পতিতালয়ে ঢুকে গেল, এরাও ঢুকে গেল।", sub: "সে ৩-৪ জন লোক নিয়ে {ধাওয়া} করল। লোকটা পালিয়ে একটা {পতিতালয়ে} ঢুকে গেল, এরাও ঢুকে গেল।", style: "fast", voice: "n" },
  { id: "nar", t0: 36.4, t1: 42.8, text: "সেখানে দেখে, একটা ঘরে লোকটা আর একটা মেয়ে, লোকটা তার ওপর ঝুঁকে চাটতাছে।", sub: "সেখানে দেখে, একটা ঘরে লোকটা আর একটা মেয়ে, লোকটা তার ওপর {ঝুঁকে} চাটতাছে।", style: "embarrassed", voice: "n" },
  { id: "K", t0: 43.3, t1: 48.9, amp: 1.15, text: "বাইনচোদ, আমার মোমোতে একটা চুল বের হইছে বলে তুই আমার এত গাঁড় মারলি, ওখানে দেখ কত চুল!", sub: "“বাইনচোদ, আমার মোমোতে একটা {চুল} বের হইছে বলে তুই আমার এত গাঁড় মারলি, ওখানে দেখ কত {চুল}!”", style: "point", voice: "k" },
  { id: "R", t0: 49.0, t1: 53.7, amp: 0.8, text: "দেখ ভাই, আমি নীতির পাকা মানুষ। এর ভেতর থেকে যদি মোমো বের হয়, তাহলে এর মা চুদে দেব।", sub: "“দেখ ভাই, আমি {নীতির} পাকা মানুষ। এর ভেতর থেকে যদি মোমো বের হয়, তাহলে এর মা চুদে দেব।”", style: "calm", voice: "r" },
  { id: "R", t0: 53.8, t1: 55.9, amp: 0.9, text: "বাইনচোদ, আর লাস্টে চুদে দিব।", sub: "“বাইনচোদ, আর লাস্টে চুদে দিব।”", style: "calm", voice: "r" },
];
// The first nine entries are the source cues. Cue 8/9 are retimed within the
// unchanged 56-second picture to make room for the user-added closing line.
export const CLOSING_LINE = LINES[9];
export const SOURCE_LINES = LINES.slice(0, 9);
export const SCENES: any[] = [
  [0, 5, "১ · গল্পের শুরু"], [5, 12, "২ · চুল!"], [12, 18, "৩ · চিৎকার"], [18, 23, "৪ · কুত্তা"], [23, 30, "৫ · প্রতিশোধ"], [30, 36, "৬ · ধাওয়া"], [36, 43, "৭ · ঘর"], [43, 50, "৮ · আঙুল"], [50, 56, "৯ · নীতি"],
];

// ------------------------------------------------------------------ helpers
const C = (t0, t1, x, f, gen, o = {}) => ({ t0, t1, x, f, gen, ...o });
const wp = (u, pts) => [kf(u, pts.map((p) => [p[0], p[1]])), kf(u, pts.map((p) => [p[0], p[2]]))];
const swapArms = (p) => {
  const q = { ...p };
  for (const [a, b] of [["aNu", "aFu"], ["aNb", "aFb"], ["hN", "hF"], ["holdN", "holdF"]]) { if (a in p || b in p) { q[a] = p[b]; q[b] = p[a]; } }
  return q;
};
const sitPose = (k) => ({ lNt: lerp(0.03, 1.45, k), lNk: lerp(0.03, 1.5, k), lFt: lerp(-0.03, 1.38, k), lFk: lerp(0.03, 1.5, k), lean: 0.05 + 0.25 * Math.sin(Math.PI * k) });
const walkG = (kind, o = {}) => (u, c) => ({ ...gait(kind, c.dist, o), _cyc: c.dist / ({ walk: 380, sad: 290, angry: 430, stomp: 360, run: 720, panic: 660 }[kind] || 380), _run: kind === "run" || kind === "panic" });
const walkBack = (kind) => (u, c) => ({ ...gait(kind, -c.dist), _cyc: c.dist / 380 });
const floorSit = { lNt: 1.5, lNk: 0.15, lFt: 1.45, lFk: 0.2, lean: 0.12, aNu: 0.5, aNb: 0.3, aFu: 0.25, aFb: 0.2 };
const standFrom = (u, dur, from) => {
  const k = sstep(u / dur);
  const p = { ...from };
  const to = { lNt: 0.03, lNk: 0.03, lFt: -0.03, lFk: 0.03, lean: 0.03 };
  const o = {};
  for (const n in to) o[n] = lerp(from[n] ?? 0, to[n], k);
  o.lean += 0.3 * Math.sin(Math.PI * k);
  return o;
};

// ------------------------------------------------------------------ impacts (fight beats)
const PUNCHES = [[9.9, "N"], [10.55, "F"], [11.2, "N"], [12.5, "N"], [16.8, "N"], [17.4, "F"], [18.0, "N"], [18.6, "F"], [19.2, "N"]];
const KICK = 11.85;
const HAYMAKER = 19.9;
export const IMPACTS: any[] = [
  ...PUNCHES.map(([t]) => ({ t, big: 0.5, x: 1010, y: 1030 })),
  { t: KICK, big: 1, x: 1000, y: 1180 },
  { t: HAYMAKER, big: 2.2, x: 1010, y: 1020 },
];
const GRAB = [13.1, 15.6];
const POINT = [15.7, 16.6];
const VX0 = 1000;

// ------------------------------------------------------------------ actor definitions
function fightR(u, c) {
  const T = c.t;
  let base = { ...G.crouch(0.18), ...reachN(75, -45), ...reachF(60, -20), hN: 1, hF: 1, lean: 0.12, head: 0.04, lNt: 0.4, lNk: 0.22, lFt: -0.42, lFk: 0.2 };
  const bounce = Math.sin(T * 9) * 0.02;
  base.lean += bounce;
  if (T >= GRAB[0] && T < GRAB[1]) {
    const sh = Math.sin(T * 22) * 14;
    const k = sstep((T - GRAB[0]) / 0.25);
    return { ...base, ...reachN(lerp(75, 108 + sh, k), lerp(-45, -4, k)), ...reachF(lerp(60, 98 - sh, k), lerp(-20, 10, k)), lean: 0.24, head: 0.1, ox: sh * 0.3 };
  }
  if (T >= POINT[0] && T < POINT[1]) {
    const k = sstep((T - POINT[0]) / 0.2);
    return { ...base, ...reachN(lerp(75, 150, k), lerp(-45, -40 + Math.sin(T * 14) * 12, k)), hN: 3, lean: 0.14, head: -0.05 };
  }
  for (const [t, side] of PUNCHES) {
    const s0 = t - 0.23;
    if (T >= s0 && T < s0 + 0.55) { const p = punch(T - s0, 0.55, { dx: 95, dy: -22, over: { head: 0.05 } }); const q = side === "F" ? swapArms(p) : p; return { ...q, ox: 8 * Math.sin(Math.PI * clamp((T - s0) / 0.55, 0, 1)) }; }
  }
  if (T >= KICK - 0.3 && T < KICK + 0.35) {
    const k = (T - (KICK - 0.3)) / 0.65;
    const e = Math.sin(Math.PI * clamp(k, 0, 1));
    return { ...base, lFt: -0.42, lFk: 0.2, lNt: 1.25 * e + 0.2, lNk: 0.35 * e + 0.1, lean: -0.22 * e, aNu: -0.8 * e, aNb: 0.6, hN: 1, hF: 1 };
  }
  if (T >= HAYMAKER - 0.4 && T < HAYMAKER + 0.5) {
    const k = (T - (HAYMAKER - 0.4)) / 0.9;
    const wind = sstep(k / 0.4), st = k < 0.4 ? 0 : sstep((k - 0.4) / 0.12);
    const a = reachN(100, -40);
    const out = { ...base, aNu: lerp(lerp(0.1, -1.5, wind), a.aNu, st), aNb: lerp(lerp(0.9, 2.2, wind), a.aNb, st), lean: lerp(-0.25 * wind, 0.55, st), lNt: 0.55, lNk: 0.3, lFt: -0.55, lFk: 0.2, ox: 14 * st, hN: 1 };
    return k > 0.7 ? { ...out, lean: lerp(0.55, 0.2, sstep((k - 0.7) / 0.3)), ox: 14 } : out;
  }
  return base;
}
function eatR(u, c) {
  const T = c.t;
  const [dx, dy] = wp(u, [[0, 30, 60], [0.5, 150, 66], [0.8, 150, 66], [1.4, 28, 4], [1.8, 28, 4], [2.3, 58, 36], [2.5, 40, 12], [2.9, 118, -22], [3.0, 118, -22]]);
  let hold = u < 0.7 ? null : u < 1.6 ? "momo" : u < 2.55 ? "bite" : "hair";
  const wobble = u > 2.9 ? Math.sin(T * 40) * 1.5 : 0;
  return {
    ...G.sit(), ...reachN(dx, dy + wobble), hN: 0, holdN: hold, ...reachF(60, 70), hF: 0,
    lean: 0.1 + (u > 0.3 && u < 0.8 ? 0.22 : 0) + (u > 2.9 ? -0.12 : 0), head: u > 1.8 ? 0.1 : 0, ox: 0,
  };
}
const R_CLIPS = [
  C(0, 3.2, [-120, 640], 1, (u, c) => {
    const g = walkG("walk")(u, c);
    if (u > 2.0) { const w = sstep((u - 2.0) / 0.3); const wv = reachN(70 + Math.sin(u * 11) * 18, -150 + Math.sin(u * 5) * 12); return { ...g, aNu: lerp(g.aNu, wv.aNu, w), aNb: lerp(g.aNb, wv.aNb, w), hN: w > 0.5 ? 2 : 0 }; }
    return g;
  }, { ease: "lin" }),
  C(3.2, 4.1, 640, 1, (u) => sitPose(sstep(u / 0.9))),
  C(4.1, 5.0, 640, 1, (u, c) => ({ ...G.sit(), ...reachN(40, 60), head: 0.05, aFu: 0.4 })),
  C(5.0, 8.0, 640, 1, eatR),
  C(8.0, 8.8, 640, 1, (u, c) => { const k = sstep(u / 0.8); return { ...standFrom(u, 0.8, { lNt: 1.45, lNk: 1.5, lFt: 1.38, lFk: 1.5, lean: 0.1 }), ...reachN(120 * (1 - k), lerp(-22, 30, k) ), holdN: "hair", hN: 1, ...reachF(60, 50), hF: 1, head: 0 }; }),
  C(8.8, 9.8, [640, 860], 1, (u, c) => ({ ...walkG("stomp")(u, c), holdN: u < 0.9 ? "hair" : null }), { y: [0, 45], ease: "lin" }),
  C(9.8, 19.9 + 0.01, 860, 1, fightR, { y: 45 }),
  C(19.91, 21.0, 860, 1, (u, c) => ({ lean: 0.4 - 0.2 * sstep(u / 1.1) + Math.sin(c.t * 10) * 0.04, head: 0.3, aNu: 0.15, aNb: 0.5, aFu: 0.1, aFb: 0.5, hN: 1, hF: 1, lNt: 0.15, lNk: 0.2, lFt: -0.2, lFk: 0.2 }), { y: 45 }),
  C(21.0, 21.9, 860, 1, (u, c) => ({ lean: -0.03, head: -0.08, ...reachN(80 + Math.sin(u * 14) * 18, 60), ...reachF(80 - Math.sin(u * 14) * 18, 66), hN: 2, hF: 2 }), { y: 45 }),
  C(21.9, 24.8, [860, 2300], 1, (u, c) => ({ ...walkG("walk")(u, c), lean: -0.02, head: -0.1, aNu: 0.2 * Math.sin(u * 5) * 0, hN: 0 }), { y: [45, 100], ease: "lin" }),
  C(24.8, 30, 2300, 1, () => ({}), { y: 100 }),
  C(30, 35.5, [2300, 5170], 1, walkG("run", { S: 560 }), { y: 0, ease: "lin" }),
  C(35.5, 36.0, [5170, 5210], 1, walkG("run", { S: 560 }), { y: 0, ease: "lin" }),
  // interior: behind curtain
  C(36.0, 46.8, 700, 1, (u, c) => {
    const T = c.t;
    if (T < 43) return { hipH: -999 }; // hidden (silhouette)
    const k = sstep((T - 43) / 0.6);
    const sh = Math.sin(T * 20) * (T > 44 ? 0.01 : 0);
    return { ...reachN(30, 70), ...reachF(25, 60), hN: 1, hF: 1, lean: 0.12 + 0.1 * (1 - k), head: 0.18, lNt: 0.1, lNk: 0.4, lFt: 0.05, lFk: 0.4, squash: 1, ox: sh };
  }, { y: -25, fade: 0 }),
  C(46.8, 48.2, [700, 690], -1, (u, c) => walkG("walk")(u, c), { y: [-25, 40], ease: "smooth" }),
  C(48.2, 50.3, 690, -1, (u, c) => ({ ...reachN(30, 60), ...reachF(40, 50), hN: 1, hF: 1, lean: 0.15, head: 0.22, lNt: 0.1, lNk: 0.3 }), { y: 40 }),
  C(50.3, 54.2, 690, -1, (u, c) => ({ lean: 0.0, head: 0.0, ...reachN(26, 72), hN: 0, ...reachF(24, 76), hF: 0 }), { y: 40 }),
  C(54.2, 56.1, 690, -1, (u, c) => {
    const w = sstep(u / 0.4);
    const a = reachN(16, -150);
    return { aNu: a.aNu * w, aNb: a.aNb * w + 0.2, hN: 2, lean: 0.08 + 0.06 * Math.sin(c.t * 16), head: 0.18 + 0.05 * Math.sin(c.t * 16), ...reachF(24, 76) };
  }, { y: 40 }),
];

function vendorFight(u, c) {
  const T = c.t;
  let base = { lean: 0.0, head: 0.14, ...reachN(40, -50), ...reachF(50, -30), hN: 2, hF: 2, lNt: -0.1, lNk: 0.25, lFt: 0.12, lFk: 0.3, turn: 0.55 };
  if (T >= GRAB[0] && T < GRAB[1]) {
    const sh = Math.sin(T * 22);
    return { ...base, lean: -0.3, head: 0.3 * sh, ox: -12 + sh * 8, ...reachN(60, 30 + sh * 12), ...reachF(40, 40), lNt: -0.3, lNk: 0.1, lFt: 0.1, lFk: 0.1 };
  }
  let latest = -1, tt = 0;
  for (const im of IMPACTS) if (im.t <= T && im.t > tt && im.t < HAYMAKER - 0.01) { tt = im.t; latest = im.big; }
  if (latest >= 0 && T - tt < 0.55) {
    const p = hitReact(T - tt, 0.55);
    return { ...base, ...p, ox: -(30 + latest * 24) * Math.sin(Math.PI * clamp((T - tt) / 0.55, 0, 1)) };
  }
  return { ...base, lean: -0.05 + Math.sin(T * 8) * 0.02 };
}
const K_CLIPS = [
  C(0, 4.0, 1010, -1, (u, c) => ({ ...reachN(60 + Math.sin(u * 5) * 12, 80 + Math.sin(u * 2.5) * 10), ...reachF(30, 50), holdN: "ladle", hN: 1, lean: 0.06, head: 0.05 + Math.sin(u * 1.2) * 0.04, turn: 0.55 }), { y: -60 }),
  C(4.0, 4.6, [1010, 930], -1, (u, c) => walkG("walk")(u, c), { y: -60, ease: "lin" }),
  C(4.6, 5.3, 930, -1, (u, c) => { const k = Math.sin(Math.PI * clamp(u / 0.7, 0, 1)); return { ...reachN(lerp(40, 150, k), 70), ...reachF(lerp(30, 140, k), 76), hN: 2, hF: 2, lean: 0.25 * k, head: 0.05 }; }, { y: -60 }),
  C(5.3, 5.9, [930, 1010], -1, (u, c) => walkBack("walk")(u, c), { y: -60, ease: "lin" }),
  C(5.9, 7.6, 1010, -1, (u, c) => ({ ...reachN(60, 40 + Math.sin(u * 3) * 8), ...reachF(40, 60), lean: 0.02, head: 0.04, hN: 2 }), { y: -60 }),
  C(7.6, 8.3, 1010, -1, (u, c) => { const k = sstep(u / 0.3); return { ...reachN(60, -30 * k), ...reachF(70, -40 * k), hN: 2, hF: 2, lean: -0.2 * k, head: -0.2 * k, squash: 1 - 0.04 * Math.sin(Math.PI * k) }; }, { y: -60 }),
  C(8.3, 9.0, [1010, 1000], -1, (u, c) => ({ ...walkG("walk")(u, c), ...reachN(90, -60), ...reachF(80, -50), hN: 2, hF: 2, lean: -0.1 }), { y: [-60, 0], ease: "lin" }),
  C(9.0, 19.9, VX0, -1, vendorFight, { y: 0 }),
  // haymaker: flies back and lands sitting
  C(19.9, 20.5, [VX0, 1110], -1, (u, c) => { const k = u / 0.6; return { rot: lerp(0, 0.9, k) * -1, hipH: 220, lift: Math.sin(Math.PI * clamp(k, 0, 1)) * 130, lNt: 0.4, lNk: 0.5, lFt: -0.2, lFk: 0.5, aNu: -2, aNb: 0.3, aFu: -1.6, aFb: 0.3, hN: 2, hF: 2, head: -0.4, lean: -0.3 }; }, { y: 0, ease: "out" }),
  C(20.5, 23.2, 1110, -1, (u, c) => ({ ...floorSit, head: 0.3 + Math.sin(c.t * 2) * 0.05, squash: 1 - 0.1 * Math.max(0, 1 - u * 6), lean: 0.2 + Math.sin(c.t * 1.8) * 0.03 }), { y: 0 }),
  C(23.2, 24.2, 1110, 1, (u, c) => ({ ...standFrom(u, 1.0, floorSit), aNu: 0.3, aNb: 0.5, hN: 2, head: 0.25 }), { y: 0 }),
  C(24.2, 30.0, 1110, 1, (u, c) => {
    const T = c.t, f = (T - 23.3) / 6.4;
    let p = { lean: 0.05, head: 0.1, turn: 0.55 };
    if (f < 0.2) return { ...p, ...reachN(34, -55), hN: 2, lean: 0.1, head: 0.25, ...reachF(40, 60) }; // hand on bruised face
    if (f < 0.45) { const q = reachN(50, -150); return { ...p, ...q, hN: 3, ...reachF(30, 50), hF: 1, lean: 0.12 }; } // one finger up: ONE hair
    if (f < 0.68) return { ...p, ...reachN(20 + Math.sin(T * 12) * 6, -85), hN: 1, ...reachF(30, 50), lean: 0.1, head: 0.2 }; // pats self
    return { ...p, ...reachN(120 + Math.sin(T * 14) * 22, -40), hN: 1, ...reachF(90 - Math.sin(T * 14) * 22, -10), hF: 1, lean: 0.2 + 0.05 * Math.sin(T * 14) };
  }, { y: 0 }),
  C(30, 36.0, [1000, 4800], 1, walkG("run", { S: 600 }), { y: 0, ease: "lin" }),
  // interior
  C(36.0, 36.35, 120, 1, () => ({ hipH: -999 }), { y: 0, fade: 0 }),
  C(36.35, 37.0, [120, 420], 1, walkG("run", { S: 600 }), { y: 0, ease: "out", fade: 0 }),
  C(37.0, 43.3, 420, 1, (u, c) => {
    const T = c.t;
    const k = sstep((T - 37.0) / 0.4);
    const em = Math.sin(T * 12) * 0.025;
    const peek = T > 39 ? 0.25 : 0;
    return { lean: 0.05 + 0.15 * sstep((T - 38.5) / 0.8) + em, head: 0.1, ...reachN(30, -70), ...reachF(18, -88), hN: 2, hF: 2, squash: 1 - 0.05 * Math.max(0, 1 - (T - 37) * 4) };
  }, { y: 0 }),
  C(43.3, 49.8, 420, 1, (u, c) => {
    const T = c.t, f = (T - 43.3) / 6.4;
    if (f < 0.1) return { ...reachN(100 + Math.sin(T * 14) * 18, -30), hN: 1, ...reachF(90, -20), hF: 1, lean: 0.25, head: 0.2 };
    if (f < 0.55) return { ...reachN(110, 0 + Math.sin(T * 12) * 14), hN: 1, ...reachF(100, 10), hF: 1, lean: 0.18 + 0.03 * Math.sin(T * 12) };
    const k = sstep((f - 0.55) / 0.08);
    const pt = reachN(lerp(110, 190, k), lerp(0, -30, k));
    const g = f > 0.88 ? Math.sin(T * 14) * 0.04 : 0;
    return { ...pt, hN: 3, ...reachF(30, 50), hF: 1, lean: 0.12 + g, head: 0.1 };
  }, { y: 0 }),
  C(49.8, 56.1, 420, 1, (u, c) => { const T = c.t; return { lean: 0.15 + 0.1 * Math.sin(T * 13), head: 0.2, ...reachN(26, -95), hN: 2, ...reachF(80, 10), hF: 2 }; }, { y: 0 }),
];

function goonTrack(i) {
  const arrive = [[2000, 1330, 0], [2100, 1420, -22], [2200, 1250, 30]][i];
  const roomX = [[320, 25], [225, 55], [130, 85]][i];
  const t0 = 24.5 + i * 0.3;
  const sp = [1560, 1400, 1250][i];
  const ends = [5170, 5030, 4890][i];
  const delay = i * 0.15;
  const em = (T, ph) => Math.sin(T * 12 + ph) * 0.03;
  return [
    C(0, t0, 2400, -1, () => ({}), { y: arrive[2] }),
    C(t0, t0 + 2.2, [arrive[0], arrive[1]], -1, walkG("angry"), { y: arrive[2], ease: "out" }),
    C(t0 + 2.2, 28.8, arrive[1], -1, (u, c) => {
      const T = c.t;
      const knuck = Math.sin(T * 6 + i);
      return { lean: 0.08, head: 0.08 + 0.1 * Math.max(0, Math.sin(T * 1.5 + i)), ...reachN(55 + knuck * 8, 30), ...reachF(50, 24), hN: 1, hF: 1, holdN: i === 0 ? "stick" : i === 1 ? null : "pin" };
    }, { y: arrive[2] }),
    C(28.8, 30, [arrive[1], sp], 1, walkG("angry"), { y: [arrive[2], [0, -30, 30][i]], ease: "in" }),
    C(30, 35.6, [sp, ends], 1, walkG("run", { S: 600 + i * 30 }), { y: [0, -30, 30][i], ease: "lin" }),
    C(35.6, 36.35, [ends, ends + 40], 1, walkG("run", { S: 600 }), { y: [0, -30, 30][i], ease: "lin" }),
    C(36.35 + delay, 37.1 + delay, [120, roomX[0] + 10], 1, walkG("run", { S: 600 }), { y: [0, roomX[1]], ease: "out", fade: 0 }),
    C(37.1 + delay, 43.3, roomX[0], 1, (u, c) => {
      const T = c.t;
      const sh = sstep((T - 37.2) / 0.3);
      const t = T - 37.1;
      const react = t < 1.6 ? "shock" : "emb";
      const bend = sstep((T - 38.5) / 0.9) * (1 + 0.3 * i);
      if (i === 0) return { lean: 0.05 + 0.2 * bend + Math.sin(T * 13) * 0.025, head: 0.1, ...reachN(34, -68), hN: 2, ...reachF(60, 40), hF: 1 }; // peeks through fingers
      if (i === 1) return { lean: 0.1 + 0.22 * bend, head: 0.12, ...reachN(20, -100), hN: 2, ...reachF(24, -92), hF: 2 }; // both hands over eyes
      return { lean: 0.05 + 0.1 * bend + Math.sin(T * 11) * 0.03, head: 0.08, ...reachN(30, -56), hN: 2, ...reachF(34, 30), hF: 1 }; // hand over mouth, giggle
    }, { y: roomX[1] }),
    C(43.3, 50.3, roomX[0], 1, (u, c) => {
      const T = c.t;
      const lg = Math.sin(T * 15 + i * 2);
      if (i === 0) return { lean: 0.4 + 0.1 * lg, head: 0.3, ...reachN(30, 70), ...reachF(40, 70), hN: 2, hF: 2, lNk: 0.3, lFk: 0.3 }; // doubled over laughing
      if (i === 1) return { lean: 0.1 + 0.08 * lg, head: -0.2 + 0.1 * lg, ...reachN(120, 20 + lg * 20), hN: 1, ...reachF(30, 60) }; // pounding fist, laughing
      return { lean: 0.05, head: 0.1, ...reachN(26, -125), hN: 2, ...reachF(40, 60) }; // facepalm
    }, { y: roomX[1] }),
    C(50.3, 56.1, roomX[0], 1, (u, c) => {
      const T = c.t, lg = Math.sin(T * 14 + i);
      return { lean: 0.15 + 0.08 * lg, head: 0.2 * lg, ...reachN(30, 50 + lg * 10), hN: 2, ...reachF(34, 55), hF: 2 };
    }, { y: roomX[1] }),
  ];
}

// ------------------------------------------------------------------ expression tracks
const X = {
  R: [
    [0, "happy"], [2.4, "grin", 1, 0.5], [3.2, "warm", 1, 0.4], [4.3, "happy", 1, 0.4], [5.0, "grin", 0.8, 0.3], [5.7, "chew", 1, 0.2], [6.4, "happy", 1, 0.4],
    [6.9, "think", 1, 0.25], [7.15, "disgust", 0.7, 0.2], [7.5, "shock", 1.4, 0.1], [8.0, "angry", 0.7, 0.35], [8.6, "rage", 0.8, 0.3], [9.4, "rage", 1, 0.3],
    [12.2, "rage", 1.15, 0.3], [17.9, "angry", 1, 0.6], [19.8, "rage", 1.2, 0.2], [20.5, "determined", 0.7, 0.5], [21.0, "calm", 1, 0.5], [21.8, "smirk", 1, 0.4], [22.8, "cunning", 0.6, 0.5],
    [29.8, "fear", 0.8, 0.4], [34.8, "fear", 1.2, 0.5], [36.0, "shock", 0.8, 0.2], [43.0, "embarrassed", 1.1, 0.3], [47.0, "shame", 1, 0.5], [49.6, "shame", 0.8, 0.3], [50.4, "deadpan", 1, 0.5], [53.6, "calm", 1, 0.5], [54.2, "embarrassed", 1.1, 0.25], [54.8, "laugh", 0.8, 0.3],
  ],
  K: [
    [0, "warm"], [4.0, "grin", 1, 0.5], [5.8, "happy", 1, 0.4], [7.0, "suspicious", 0.8, 0.5], [7.7, "fear", 1, 0.15], [8.3, "pleading", 1, 0.3], [9.0, "fear", 1, 0.3], [9.9, "pain", 1, 0.1], [11, "fear", 1, 0.4],
    [12.2, "pleading", 1, 0.3], [13.2, "pain", 1, 0.2], [14.8, "cry", 0.9, 0.5], [16.4, "pleading", 1, 0.4], [18.0, "pain", 1, 0.3], [19.9, "shock", 1.3, 0.08],
    [20.5, "dazed", 1, 0.2], [23.2, "shame", 1, 0.5], [24.3, "sad", 0.9, 0.6], [25.3, "angry", 0.8, 0.8], [27.2, "rage", 1.0, 0.6], [28.8, "cunning", 1, 0.5], [30.0, "rage", 0.8, 0.3], [35, "pain", 0.5, 0.5],
    [36.35, "shock", 1.4, 0.1], [37.3, "blush", 1, 0.5], [38.6, "embarrassed", 0.9, 0.6], [43.0, "angry", 0.9, 0.3], [44.5, "snarl", 0.8, 0.4], [46.8, "smirk", 1.1, 0.4], [48.2, "cunning", 1, 0.3], [49.6, "grin", 1, 0.3], [50.3, "laugh", 0.9, 0.4],
  ],
  nar: [[0, "warm"], [3.5, "happy"], [5.0, "grin", 0.8], [7.4, "shock", 0.9, 0.2], [8.2, "angry", 0.6, 0.4], [10, "laugh", 0.6, 0.6], [12.2, "calm"], [18.2, "smirk", 1, 0.4], [21.5, "laugh", 0.7, 0.5], [30.0, "grin", 1, 0.4], [34, "fear", 0.6, 0.6], [36.4, "blush", 1, 0.5], [40.5, "embarrassed", 1, 0.6]],
  G0: [[0, "calm"], [24.5, "angry", 0.8, 0.5], [27.0, "cunning", 0.9, 0.6], [30, "snarl", 1, 0.3], [36.35, "shock", 1.3, 0.1], [37.6, "blush", 1, 0.5], [39, "embarrassed", 0.9, 0.5], [43.3, "laugh", 1, 0.3], [50, "laugh", 0.8, 0.5]],
  G1: [[0, "calm"], [24.5, "angry", 1, 0.5], [27.0, "snarl", 0.8, 0.6], [30, "angry", 1.1, 0.3], [36.5, "shock", 1.2, 0.1], [37.8, "blush", 1, 0.5], [39.5, "embarrassed", 0.7, 0.5], [43.3, "laugh", 0.9, 0.3], [50, "embarrassed", 0.8, 0.5]],
  G2: [[0, "calm"], [24.5, "determined", 1, 0.5], [27.0, "cunning", 0.8, 0.6], [30, "snarl", 0.9, 0.3], [36.6, "shock", 1.1, 0.1], [38.0, "embarrassed", 1, 0.5], [43.3, "disgust", 0.5, 0.3], [44.5, "embarrassed", 0.9, 0.4], [50, "laugh", 0.7, 0.5]],
};
const EXTRA_EXPR = [
  [[0, "happy"], [9.3, "shock", 0.9, 0.25], [11.5, "disgust", 0.5, 0.5], [14, "fear", 0.7, 0.5], [20.2, "laugh", 0.6, 0.3], [22, "calm", 1, 0.5]],
  [[0, "calm"], [9.6, "fear", 1, 0.2], [15, "pain", 0.5, 0.5], [20, "shock", 1, 0.2], [22, "calm", 1, 0.6]],
  [[0, "happy"], [9.8, "shock", 1.2, 0.2], [13, "laugh", 0.5, 0.5], [20.0, "shock", 1, 0.1], [22.5, "happy", 1, 0.6]],
  [[0, "calm"], [30, "calm"], [30.6, "shock", 1.2, 0.2], [32, "fear", 0.8, 0.5]],
];

// ------------------------------------------------------------------ build actors
const ACTORS = [];
function addActor(id, look, clips, expr, o = {}) { ACTORS.push({ id, look, clips, expr, seed: ACTORS.length + 3, ...o }); }
addActor("K", LOOKS.karim, K_CLIPS, X.K, { extraBlink: [7.6, 19.95, 36.4, 43.4], bruise: (T) => kfl(T, [[9.8, 0], [12, 0.35], [16, 0.7], [20, 1], [29, 1], [34, 1]]) });
addActor("R", LOOKS.rafiq, R_CLIPS, X.R, { extraBlink: [7.95, 9.5, 20.3, 54.3], hideWhen: (T) => T >= 36 && T < 43 });
for (let i = 0; i < 3; i++) addActor("G" + i, [LOOKS.goon1, LOOKS.goon2, LOOKS.goon3][i], goonTrack(i), X["G" + i], { extraBlink: [36.5, 38] });
// pedestrians (street extras with walk cycles)
const EXT = [
  { x0: 280, v: 52, f: 1, look: 0, ground: 1262, scale: 0.62, kind: "gawk" },
  { x0: 1750, v: -46, f: -1, look: 1, ground: 1270, scale: 0.6, kind: "gawk" },
  { x0: 1450, v: 38, f: 1, look: 2, ground: 1255, scale: 0.58, kind: "gawk" },
  { x0: 2900, v: 0, f: 1, look: 3, ground: 1262, scale: 0.62, kind: "pass" },
  { x0: 3600, v: 0, f: -1, look: 4, ground: 1268, scale: 0.6, kind: "pass" },
  { x0: 4300, v: 0, f: 1, look: 5, ground: 1258, scale: 0.62, kind: "pass" },
];
EXT.forEach((e, i) => {
  const look = { ...extraLook(e.look), scale: e.scale };
  let clips;
  if (e.kind === "gawk") {
    const tA = 9.2, tB = 20.2;
    const xa = e.x0 + e.v * tA, xb = xa;
    clips = [
      C(0, tA, [e.x0, xa], e.f, walkG("walk", { S: 300 }), { ease: "lin" }),
      C(tA, tA + 0.5, xa, -e.f * 0 + (xa < 1000 ? 1 : -1), (u, c) => ({ lean: -0.18 * Math.sin(Math.PI * clamp(u / 0.5, 0, 1)), aNu: -1.2 * Math.sin(Math.PI * clamp(u / 0.5, 0, 1)), aNb: 0.5, hN: 2, head: -0.2, lift: 10 * Math.sin(Math.PI * clamp(u / 0.4, 0, 1)) })),
      C(tA + 0.5, tB, xb, xa < 1000 ? 1 : -1, (u, c) => ({ lean: 0.05 + (i === 1 ? 0.05 * Math.sin(c.t * 9) : 0), ...(i === 0 ? { ...reachN(20, -90), hN: 2 } : i === 2 ? { ...reachN(24, -110), hN: 2, ...reachF(40, 40) } : { ...reachN(40, 40), hN: 1 }), head: 0.05 })),
      C(tB, 30, [xb, xb + e.v * 6.5], e.f, walkG("walk", { S: 300 }), { ease: "lin" }),
    ];
  } else {
    const tp = e.x0 > 4000 ? 35.1 : e.x0 > 3500 ? 33.7 : 32.3;
    clips = [
      C(0, tp - 0.7, e.x0, e.f, () => ({})),
      C(tp - 0.7, tp + 1.0, e.x0, -e.f, (u, c) => { const k = sstep((u - 0.1) / 0.3); return { lift: 18 * Math.sin(Math.PI * clamp((u - 0.15) / 0.45, 0, 1)), aNu: -1.3 * k, aNb: 0.4, aFu: -1.2 * k, aFb: 0.4, hN: 2, hF: 2, lean: -0.15 * k, head: -0.2 }; }),
    ];
    clips[0].f = e.x0 > 3500 ? 1 : e.f;
  }
  addActor("E" + i, look, clips, EXTRA_EXPR[i % 4], { ground: e.ground, extra: true, seed: i * 11 });
});
// narrator (picture-in-picture)
const NAR = { id: "nar", look: LOOKS.narrator, expr: X.nar, seed: 77 };

// ------------------------------------------------------------------ environment events
const STOOL_FALL = 8.15;
const eventsSfx = [];
export const SFX_EVENTS: any[] = [
  ...IMPACTS.map((i) => ({ t: i.t, k: i.big > 1.5 ? "boom" : i.big > 0.8 ? "kick" : "punch" })),
  { t: 4.95, k: "plate" }, { t: STOOL_FALL + 0.35, k: "stool" }, { t: 8.0, k: "slam" }, { t: 36.35, k: "door" }, { t: 20.45, k: "thud" }, { t: 7.5, k: "gasp" }, { t: 9.9, k: "caw" },
  { t: 24.0, k: "bark" },
];
function doorAng(T) {
  if (T < 36.1) return 0;
  return kf(T, [[36.1, 0], [36.35, 1.2], [36.55, 1.38], [36.9, 1.1], [37.4, 1.2], [60, 1.2]]);
}
function hotelDoor(T) { return kf(T, [[0, 0.05], [34.5, 0.05], [35.0, 0.9], [36, 1.0]]); }
function slamAmt(T) { return T > 36.35 ? Math.exp(-(T - 36.35) * 2.6) : 0; }
function shakeAmt(T) {
  let a = 0;
  for (const im of IMPACTS) if (T >= im.t && T < im.t + 0.5) a += im.big * 8 * Math.exp(-(T - im.t) * 11);
  if (T > 8 && T < 8.5) a += 5 * Math.exp(-(T - 8) * 10);
  if (T > 36.35 && T < 37.2) a += 12 * Math.exp(-(T - 36.35) * 6);
  if (T > 20.45 && T < 20.9) a += 10 * Math.exp(-(T - 20.45) * 10);
  return a;
}
function stallShake(T) { let a = 0; for (const im of IMPACTS) if (T >= im.t && T < im.t + 0.9) a += im.big * 0.5 * Math.exp(-(T - im.t) * 4); if (T > 20.45 && T < 22) a += 1.2 * Math.exp(-(T - 20.45) * 3); return Math.min(a, 1.4); }

// ------------------------------------------------------------------ camera
function camera(T) {
  let x = 900, z = 1, y = 1100;
  if (T < 5) { x = kf(T, [[0, 300], [3.3, 760], [5, 840]]); z = kf(T, [[0, 1], [4.5, 1.06]]); y = 1100; }
  else if (T < 12) {
    x = kf(T, [[5, 840], [6, 820], [7.0, 780], [7.4, 660], [8.2, 720], [9.4, 900], [10, 950]]);
    z = kf(T, [[5, 1.06], [6.5, 1.2], [7.3, 1.45], [8.1, 1.45], [8.8, 1.1], [12, 1.12]]);
    y = kf(T, [[5, 1100], [7.3, 1010], [8.1, 1010], [8.9, 1120]]);
  } else if (T < 18) { x = kf(T, [[12, 940], [18, 940]]); z = kf(T, [[12, 1.15], [18, 1.5]]); y = kf(T, [[12, 1160], [18, 1090]]); }
  else if (T < 23) { x = kf(T, [[18, 940], [20.3, 1060], [23, 1180]]); z = kf(T, [[18, 1.3], [19.9, 1.1], [23, 1.0]]); y = 1130; }
  else if (T < 30) { x = kf(T, [[23, 1200], [30, 1220]]); z = kf(T, [[23, 1.0], [30, 1.28]]); y = kf(T, [[23, 1130], [30, 1070]]); }
  else if (T < 36) {
    const a = actorState("R", T), g = actorState("G0", T), v = actorState("K", T);
    const lead = a.x, back = Math.min(g.x, v.x);
    const gap = lead - back;
    z = clamp(1080 / (gap + 700), 0.72, 1.3);
    x = (lead + back) / 2 + 80; y = 1130;
    if (T > 35.2) { x = lerp(x, 5000, sstep((T - 35.2) / 0.5)); z = lerp(z, 1.0, sstep((T - 35.2) / 0.5)); }
  } else { x = 540; y = kf(T, [[36, 1100], [43, 1060], [50, 1070], [55, 1010]]); z = kf(T, [[36, 1.0], [42, 1.06], [43, 1.0], [49.5, 1.15], [50.3, 1.12], [55, 1.5], [56, 1.5]]); if (T >= 50) x = kf(T, [[50, 560], [55, 560]]); }
  if (T < 36) { z *= 1.2; y += 60; }
  return { x, y, z };
}
const stateCache = {};
function actorState(id, T) {
  const a = ACTORS.find((q) => q.id === id);
  return actorAt(a.clips, T, a.seed);
}

// ------------------------------------------------------------------ draw
function envFor(T) {
  return {
    shake: stallShake(T), shakeTable: T > 8 && T < 8.5 ? 1.2 : 0, crowsFlee: 9.9, slam: slamAmt(T), walkTint: "#e3d3ae",
    renderRider: null, braking: Math.sin(T * 0.35) > 0.8,
  };
}
function actorDraw(ctx, a, T, lx, shadowCol, camState, force) {
  const st = actorAt(a.clips, T, a.seed);
  if (st.pose.hipH === -999) return null;
  if (a.hideWhen && a.hideWhen(T)) return null;
  const E0 = exprAt(a.expr, T);
  // laughing jaw movement
  let vis = null;
  for (const ln of LINES) if (ln.id === a.id) { const v = visemeAt(ln, T); if (v) { vis = v; break; } }
  if (!vis && a.id === "R" && T > 5.7 && T < 7.0) vis = { o: 0.1 + 0.16 * Math.abs(Math.sin(T * 13)), w: 0.9, r: 0 };
  if (!vis && E0.tongue > 0.5 && E0.op > 0.5) vis = { o: 0.45 + 0.4 * Math.abs(Math.sin(T * 15)), w: 1.1, r: 0 };
  if (!vis && E0.op > 0.3 && E0.sweat > 0.5) vis = { o: 0.2 + 0.1 * Math.sin(T * 25), w: 1, r: 0 };
  // pants after running
  if (!vis && T > 33 && (a.id === "K" || a.id === "R") && T < 36) vis = { o: 0.35 + 0.25 * Math.abs(Math.sin(T * 9)), w: 1.1, r: 0 };
  if (!vis && T > 19.9 && T < 22.5 && (a.id === "R" || a.id === "K")) vis = { o: 0.3 + 0.2 * Math.abs(Math.sin(T * 8)), w: 1, r: 0 };
  // asymmetric habits
  const E = { ...E0 };
  if (a.id === "K") { E.bR += 0.04; E.aL += 0.05; }
  if (a.id === "R") { E.bL += 0.05; E.smk += 0.15; }
  E.bL += Math.sin(T * 1.1 + a.seed) * 0.03; E.bR += Math.sin(T * 0.9 + a.seed * 2) * 0.03;
  // micro-expressions: flash of real feeling before the controlled face
  const blink = blinkAt(T, a.seed, a.extraBlink || []);
  const wind = gust(T) * 0.12 * st.facing;
  const sw = clamp(-st.vx * st.facing * 0.0011 + wind + Math.sin(T * 3 + a.seed) * 0.03, -0.7, 0.7);
  const ground = (a.ground ?? GY) + (typeof st.y === "number" ? st.y : 0);
  const info = { look: a.look, x: st.x, ground, facing: st.facing, pose: st.pose, E, vis, blink, t: T, view: "3q", lx, shadowCol, sw, bruise: a.bruise ? a.bruise(T) : 0, sunH: 0.4 };
  return { info, ground, st, id: a.id };
}
function drawFx(ctx, T) {
  for (const im of IMPACTS) {
    const u = T - im.t;
    if (u < 0 || u > 0.3) continue;
    const k = u / 0.3, r = (46 + im.big * 30) * (0.5 + k);
    ctx.save(); ctx.translate(im.x, im.y); ctx.globalAlpha = 1 - k * k;
    ctx.fillStyle = "#fff3a0"; ctx.strokeStyle = OL; ctx.lineWidth = 5;
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const rr = i % 2 ? r * 0.5 : r; const a = (i * TAU) / 16 + im.t; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = OL; ctx.lineWidth = 6; for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2); ctx.lineTo(Math.cos(a) * r * 1.8, Math.sin(a) * r * 1.8); ctx.stroke(); }
    ctx.fillStyle = OL; ctx.font = `bold ${44 + im.big * 14}px ${FONT}`; ctx.textAlign = "center"; ctx.fillText(im.big > 1.5 ? "ধুপ!" : im.big > 0.8 ? "ঠাস!" : "দুম!", 0, -r * 1.2);
    ctx.restore();
    // dust burst on ground for heavy hits
    if (im.big > 0.8) { for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(210,190,150,${0.8 * (1 - k)})`; ctx.beginPath(); ctx.arc(im.x - 40 + i * 28 + (i - 3) * u * 200, 1470 - u * 60 * (i % 2), 14 + k * 24, 0, TAU); ctx.fill(); } }
  }
  // landing dust
  if (T > 20.45 && T < 20.9) { const k = (T - 20.45) / 0.45; for (let i = 0; i < 7; i++) { ctx.fillStyle = `rgba(215,195,155,${0.85 * (1 - k)})`; ctx.beginPath(); ctx.arc(1110 + (i - 3) * 50 * (0.4 + k), 1460 - k * 40 * ((i % 3) + 1), 16 + 26 * k, 0, TAU); ctx.fill(); } }
  // sweat flying off running characters, speed lines in the chase
  if (T > 30 && T < 36) {
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 5; ctx.lineCap = "round";
    const r = rng(Math.floor(T * 30));
  }
}
function speedLines(ctx, T, camX, z) {
  const r = rng(Math.floor(T * 20) + 3);
  ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 6; ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) { const y = 700 + r() * 800, x = camX - 540 / z + r() * 1080 / z, l = 120 + r() * 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l, y); ctx.stroke(); }
}
function dog(ctx, x, y, T, mode) {
  // mode: 'bark' (stands, barks), 'trot'
  ctx.save(); ctx.translate(x, y); ctx.scale(-1, 1);
  ctx.fillStyle = "#b0773e"; ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const bk = mode === "bark" ? Math.max(0, Math.sin(T * 9)) : 0;
  const ph = T * 9;
  for (const [lx, p] of [[-34, 0], [-22, Math.PI], [28, Math.PI], [40, 0]]) { const sw = mode === "trot" ? Math.sin(ph + p) * 18 : 0; ctx.beginPath(); ctx.moveTo(lx, -42); ctx.lineTo(lx + sw, 0); ctx.strokeStyle = OL; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = "#b0773e"; ctx.lineWidth = 8; ctx.stroke(); }
  ctx.strokeStyle = OL; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, -56, 64, 34, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(64, -76 - bk * 8); ctx.rotate(-bk * 0.25); ctx.beginPath(); ctx.ellipse(0, 0, 30, 26, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#8a5a2c"; ctx.beginPath(); ctx.ellipse(-6, -14, 10, 18, 0.4 + Math.sin(T * 6) * 0.1, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(10, -4, 4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(32, 4, 6, 0, TAU); ctx.fill();
  if (bk > 0.3) { ctx.fillStyle = "#7a1c1c"; ctx.beginPath(); ctx.ellipse(26, 14, 12, 4 + bk * 8, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = OL; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-60, -70); ctx.quadraticCurveTo(-92, -80 + Math.sin(T * 14) * 10, -84, -108 + Math.sin(T * 14) * 8); ctx.stroke();
  ctx.strokeStyle = "#b0773e"; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();
}
function drawPlate(ctx, T) {
  if (T < 4.95 || T > 9.6) return;
  const k = T - 4.95; const sq = 1 + Math.max(0, 0.15 * Math.sin(Math.min(1, k * 8) * Math.PI));
  let fall = 0; if (T > 8.0) { const u = T - 8.0; fall = Math.min(220, 600 * u * u); }
  ctx.save(); ctx.translate(805, 1232 + fall); ctx.rotate(fall * 0.01);
  ctx.fillStyle = "#fff"; ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, 0, 58, 13, 0, 0, TAU); ctx.fill(); ctx.stroke();
  const left = T < 5.3 ? 4 : T < 5.9 ? 3 : 2;
  ctx.fillStyle = "#fff8ea";
  for (let i = 0; i < left; i++) { ctx.beginPath(); ctx.moveTo(-22 + i * 22 - 12, -2); ctx.quadraticCurveTo(-22 + i * 22 - 14, -22 * sq, -22 + i * 22, -24 * sq); ctx.quadraticCurveTo(-22 + i * 22 + 14, -22 * sq, -22 + i * 22 + 12, -2); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

export function renderStory(ctx, T, opt = {}) {
  const env = envFor(T);
  const cam = camera(T);
  const room = T >= 36;
  const lx = room ? 0.6 : -0.6;
  const shadowCol = room ? "#9a5a78" : "#b8a478";
  const info = { steps: [], camX: cam.x, T };
  const sh = shakeAmt(T);
  const shx = Math.sin(T * 97) * sh, shy = Math.cos(T * 83) * sh * 0.7;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (!room) {
    BG.drawSky(ctx, T);
    BG.drawClouds(ctx, T, cam.x);
  }
  ctx.save();
  ctx.translate(540 + shx, 1100 + shy);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
  // gather actors
  const list = [];
  for (const a of ACTORS) {
    if (a.extra && room) continue;
    const d = actorDraw(ctx, a, T, lx, shadowCol, cam);
    if (d) list.push(d);
    if (d && d.st.pose._cyc !== undefined) info.steps.push({ id: a.id, cyc: d.st.pose._cyc, run: d.st.pose._run, x: d.st.x });
  }
  if (!room) {
    // street
    env.renderRider = (x, y, dir) => { };
    BG.drawStreetFar(ctx, T, cam.x, env);
    // extras on back sidewalk
    for (const d of list.filter((q) => q.id[0] === "E" && q.id.length === 2)) renderActor(ctx, d.info);
    // dog barks at the fight, trots away later
    const dx = T < 9.0 ? 1620 : 1620; const mode = T > 9.0 && T < 20.5 ? "bark" : "idle";
    dog(ctx, dx + (T > 20.5 ? Math.min(900, (T - 20.5) * 160) : 0), 1305, T, T > 20.5 ? "trot" : mode);
    // hotel at end of the chase street
    BG.hotel(ctx, T, hotelDoor(T), env);
    BG.stallBack(ctx, T, env);
    BG.tableAndStool(ctx, T, { ...env, shakeTable: env.shakeTable });
    const behind = list.filter((q) => !(q.id[0] === "E" && q.id.length === 2)).sort((a, b) => a.ground - b.ground);
    // stool: sits under the customer; tips over when he stands
    const stoolT = T < STOOL_FALL ? 0 : -1.5 * Math.min(1, ((T - STOOL_FALL) * 3) ** 2) + (T > STOOL_FALL + 0.4 ? 0.14 * Math.sin((T - STOOL_FALL - 0.4) * 25) * Math.exp(-(T - STOOL_FALL - 0.4) * 5) : 0);
    if (T < 36) BG.stool(ctx, 640, GY, stoolT, T);
    for (const d of behind.filter((q) => q.ground < 1420)) renderActor(ctx, d.info);
    BG.stallFront(ctx, T, env);
    drawPlate(ctx, T);
    for (const d of behind.filter((q) => q.ground >= 1420)) {
      // runners entering the hotel door fade into the dark doorway
      const fadeX = BG.HOTEL_X + 385;
      if (T > 35 && T < 36.6 && d.st.x > fadeX - 60 && d.id !== "nar") { ctx.save(); ctx.globalAlpha = clamp(1 - (d.st.x - (fadeX - 60)) / 90, 0, 1); renderActor(ctx, d.info); ctx.restore(); }
      else renderActor(ctx, d.info);
    }
    drawFx(ctx, T);
    if (T > 29.8 && T < 36) speedLines(ctx, T, cam.x, cam.z);
    BG.drawStreetFore(ctx, T, cam.x, env);
  } else {
    BG.drawRoomBack(ctx, T, env);
    BG.drawDoorway(ctx, T, doorAng(T));
    const R = list.find((q) => q.id === "R");
    const showSil = T < 43;
    const behind = list.filter((q) => q.id !== "R").sort((a, b) => a.ground - b.ground);
    if (R) { // behind curtain until he steps out
      const w = sstep((R.ground - 1428) / 22);
      ctx.save(); ctx.globalAlpha = 1 - w; renderActor(ctx, R.info); ctx.restore();
    }
    BG.drawAlcove(ctx, T, { ...env, lean: Math.sin(T * 2.4), hearts: T < 43 });
    if (R) { const w = sstep((R.ground - 1428) / 22); if (w > 0) { ctx.save(); ctx.globalAlpha = w; renderActor(ctx, R.info); ctx.restore(); } }
    for (const d of behind) renderActor(ctx, d.info);
    // soft vignette-less pink light pool (cel bands)
    ctx.fillStyle = "rgba(255,120,190,0.10)"; ctx.beginPath(); ctx.ellipse(250, 1460, 380, 120, 0, 0, TAU); ctx.fill();
    drawFxRoom(ctx, T);
  }
  ctx.restore();
  // color grade per scene (gradual): warm noon -> hotter during rage, pink in room
  if (T >= 12 && T < 19.9) { ctx.fillStyle = `rgba(255,60,40,${0.07 * sstep((T - 12) / 1.5) * (1 - sstep((T - 18) / 1.9))})`; ctx.fillRect(0, 0, W, H); }
  if (T >= 30 && T < 36) { ctx.fillStyle = "rgba(255,170,60,0.06)"; ctx.fillRect(0, 0, W, H); }
  if (T >= 36) { ctx.fillStyle = "rgba(255,90,170,0.07)"; ctx.fillRect(0, 0, W, H); }
  // impact flash frame
  for (const im of IMPACTS) if (im.big > 1.5 && T >= im.t && T < im.t + 0.05) { ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(0, 0, W, H); }
  drawNarrator(ctx, T);
  if (!opt.noEnd) drawEnd(ctx, T);
  if (!opt.noSubs) drawSubs(ctx, T);
  ctx.restore();
  return info;
}
function drawFxRoom(ctx, T) {
  // sweat drops and "!" bursts above shocked chasers
  if (T > 36.4 && T < 37.8) {
    const k = (T - 36.4) / 1.4;
    for (let i = 0; i < 4; i++) { const g = ACTORS.find((a) => a.id === (i < 3 ? "G" + i : "K")); const st = actorAt(g.clips, T, g.seed); ctx.fillStyle = "#e22"; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.save(); ctx.translate(st.x + 10, 1450 + (typeof st.y === "number" ? st.y : 0) - 600 - 20 * Math.sin(k * 6 + i)); ctx.globalAlpha = 1 - k * 0.6; ctx.font = `bold 70px ${FONT}`; ctx.textAlign = "center"; ctx.strokeText("!", 0, 0); ctx.fillText("!", 0, 0); ctx.restore(); }
  }
  if (T > 37.5 && T < 43) { // blush sweat drops fly
    for (let i = 0; i < 5; i++) { const ph = (T * 0.8 + i * 0.2) % 1; ctx.fillStyle = `rgba(150,215,255,${1 - ph})`; ctx.beginPath(); ctx.arc(160 + i * 70 + ph * 20, 920 + ph * 80, 8, 0, TAU); ctx.fill(); }
  }
  if (T > 55.2) { for (let i = 0; i < 6; i++) { const ph = (T * 1.2 + i * 0.17) % 1; ctx.font = `bold 60px ${FONT}`; ctx.fillStyle = `rgba(255,255,255,${1 - ph})`; ctx.textAlign = "center"; ctx.fillText("হা!", 300 + i * 90, 900 - ph * 160); } }
}

function drawNarrator(ctx, T) {
  let active = null;
  for (const l of LINES) if (l.id === "nar" && T >= l.t0 - 0.2 && T <= l.t1 + 0.4) active = l;
  if (!active) return;
  const a = sstep((T - (active.t0 - 0.2)) / 0.25) * (1 - sstep((T - active.t1) / 0.4));
  if (a <= 0) return;
  const cx = 880, cy = 230, r = 150;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(cx, cy);
  ctx.scale(0.9 + 0.1 * a, 0.9 + 0.1 * a);
  ctx.fillStyle = "#ffe3a3"; ctx.beginPath(); ctx.arc(0, 0, r + 12, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.fillStyle = "#9ad7f2"; ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.fillStyle = "#c9a36a"; ctx.fillRect(-r, 80, 2 * r, 100);
  ctx.fillStyle = "#e8c98a"; ctx.fillRect(-r, 78, 2 * r, 10);
  // chai cup on counter w/ steam
  ctx.fillStyle = "#fff"; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(80, 52, 36, 34, 6); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 3; i++) { const ph = (T * 0.8 + i / 3) % 1; ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - ph)})`; ctx.beginPath(); ctx.arc(98 + ph * 20 + Math.sin(ph * 6) * 4, 46 - ph * 50, 7 + ph * 8, 0, TAU); ctx.fill(); }
  const st = { x: 0, facing: 1, pose: fullPose({ ...idle(T, 5), ...G.explain((T - active.t0), 0.8, 1), ...(active.style === "fast" ? {} : {}), turn: 0.2, lean: 0.03 }), vx: 0 };
  const E = exprAt(NAR.expr, T);
  const v = visemeAt(active, T);
  const blink = blinkAt(T, NAR.seed, []);
  ctx.translate(0, 224);
  ctx.scale(0.62, 0.62);
  // draw (just the upper body is visible through the circle crop)
  drawActor(ctx, { look: NAR.look, x: 0, ground: 0, facing: 1, pose: { ...st.pose, hipH: 232 }, E, vis: v, blink, t: T, view: "3q", lx: -0.6, shadowCol: "#000", sw: Math.sin(T * 3) * 0.05 }, false);
  ctx.restore();
  ctx.strokeStyle = OL; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.fillStyle = "#e8483d"; ctx.beginPath(); ctx.roundRect(-96, r - 18, 192, 54, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = `bold 34px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("কথক চাচা", 0, r + 20);
  ctx.restore();
}

function wrap(ctx, words, maxW) {
  const lines = []; let cur = [];
  let w = 0;
  for (const wd of words) {
    const m = ctx.measureText(wd.t + " ").width;
    if (w + m > maxW && cur.length) { lines.push(cur); cur = []; w = 0; }
    cur.push(wd); w += m;
  }
  if (cur.length) lines.push(cur);
  return lines;
}
export function drawSubs(ctx, T) {
  let ln = null;
  for (const l of LINES) if (T >= l.t0 - 0.1 && T <= l.t1 + 0.35) ln = l;
  if (!ln) return;
  // parse sub text into words, key words inside {} are yellow
  const words = [];
  let key = false;
  for (const tok of ln.sub.split(/(\s+)/)) {
    if (!tok.trim()) continue;
    let t = tok, k = key;
    if (t.includes("{")) { key = true; k = true; t = t.replace("{", ""); }
    if (t.includes("}")) { key = false; t = t.replace("}", ""); }
    words.push({ t, k });
  }
  // reveal progressively with speech
  const frac = clamp((T - ln.t0 + 0.2) / (ln.t1 - ln.t0), 0, 1);
  ctx.save();
  ctx.font = `900 58px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
  const lines = wrap(ctx, words, 940);
  const lh = 78, total = lines.length * lh;
  let y = 1810 - total + lh - 20;
  const alpha = sstep((T - (ln.t0 - 0.1)) / 0.15) * (1 - sstep((T - ln.t1) / 0.3));
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(10,8,20,0.28)"; ctx.beginPath(); ctx.roundRect(60, y - lh + 12, 960, total + 14, 24); ctx.fill();
  for (const l of lines) {
    const tw = l.reduce((s, w) => s + ctx.measureText(w.t + " ").width, 0);
    let x = (W - tw) / 2;
    for (const w of l) {
      ctx.lineWidth = 12; ctx.strokeStyle = "#16101e"; ctx.strokeText(w.t, x, y);
      ctx.fillStyle = w.k ? "#ffe14a" : "#ffffff"; ctx.fillText(w.t, x, y);
      x += ctx.measureText(w.t + " ").width;
    }
    y += lh;
  }
  ctx.restore();
}
function drawEnd(ctx, T) {
  if (T < 55.0) return;
  const a = sstep((T - 55.0) / 0.9);
  ctx.save(); ctx.globalAlpha = a * 0.85; ctx.fillStyle = "#1d1a24"; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a; ctx.fillStyle = "#ffe14a"; ctx.strokeStyle = "#e8483d"; ctx.lineWidth = 10; ctx.font = `900 150px ${FONT}`; ctx.textAlign = "center";
  ctx.strokeText("সমাপ্ত", 540, 980); ctx.fillText("সমাপ্ত", 540, 980);
  ctx.restore();
}
export { ACTORS, actorAt, actorDraw, NAR };

// Lightweight per-frame actor information for offline source footstep audio.
// It mirrors the visible actor subset in renderStory without drawing.
export function audioFrameInfo(T) {
  const cam = camera(T);
  const info = { steps: [], camX: cam.x, T };
  const room = T >= 36;
  for (const a of ACTORS) {
    if (a.extra && room) continue;
    const st = actorAt(a.clips, T, a.seed);
    if (st.pose.hipH === -999) continue;
    if (a.hideWhen && a.hideWhen(T)) continue;
    if (st.pose._cyc !== undefined) info.steps.push({ id: a.id, cyc: st.pose._cyc, run: st.pose._run, x: st.x });
  }
  return info;
}
