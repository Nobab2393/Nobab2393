import { Pose, basePose, solveRig, B, torsoWorld, flyWorld, beltWorld, HandMode, ArmSpec } from "./hero";
import { applyGait, GAITS, idleSway } from "./gait";
import { Face, emo, blinkAmount } from "./face";
import { Line } from "./lipsync";
import { G, RoomState } from "./room";
import { clamp, lerp, ramp, smooth, pulse, noise, easeOutCubic, V2, hash, frac, easeInOut } from "./util";

export const DURATION = 30;
export const FPS = 24;
export const LIGHT: V2 = [-0.62, -0.78]; // ONE main light: overcast window daylight, upper-left
const norm = (v: V2): V2 => {
  const l = Math.hypot(v[0], v[1]);
  return [v[0] / l, v[1] / l];
};
export const LIGHT_N = norm(LIGHT);

/* ------------------------------------------------------------------ */
/* Dialogue                                                           */
/* ------------------------------------------------------------------ */
function mkLine(
  id: string, t0: number, t1: number, text: string, keys: string[], amp: number, pitch: number, volume: number,
): Line {
  const words = text.replace(/—/g, "— ").split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (cur && next.length > 23) {
      chunks.push(cur);
      cur = w;
    } else cur = next;
    if (/[,।?!…—]$|\.\.\.$/.test(w)) {
      chunks.push(cur);
      cur = "";
    }
  }
  if (cur) chunks.push(cur);
  const total = chunks.reduce((s, c) => s + c.length + 2, 0);
  let acc = 0;
  const out = chunks.map((c) => {
    const t = t0 + 0.02 + (acc / total) * (t1 - t0 - 0.1);
    acc += c.length + 2;
    return { t, text: c };
  });
  return { id, t0, t1, text, keys, amp, pitch, volume, chunks: out };
}

export const LINES: Line[] = [
  mkLine("l1", 0.4, 4.4, "তোমরা ভাবো প্রেমে ছ্যাঁকা খাওয়াটাই দুনিয়ার সবচেয়ে বড় কষ্ট? নাহ ভাই...", ["ছ্যাঁকা", "সবচেয়ে", "কষ্ট?", "নাহ"], 1, 0.55, 1),
  mkLine("l2", 4.9, 10.9, "প্রিয় মানুষটার বিয়ে হয়ে যাওয়া, পকেট খালি থাকা, আর ক্যারিয়ার ধ্বংস হওয়া—এসব কষ্ট একদিকে...", ["বিয়ে", "পকেট", "খালি", "ক্যারিয়ার", "ধ্বংস", "একদিকে..."], 1, 0.55, 1),
  mkLine("l3", 18.3, 25.0, "...আর তাড়াহুড়োয় চেইনের মাঝে জাস্ট এক মিলিমিটার চামড়া আটকে যাওয়া আরেকদিকে! ওই মুহূর্তে পুরো দুনিয়া স্তব্ধ হয়ে যায়!", ["এক", "মিলিমিটার", "চামড়া", "স্তব্ধ", "চেইনের"], 0.5, 0.7, 0.55),
  mkLine("l4", 25.3, 29.4, "টানলে জান যায়, নামালে চামড়া যায়! এই নীরব কান্না শুধু ছেলেরাই বুঝবে!", ["জান", "চামড়া", "নীরব", "ছেলেরাই"], 0.8, 0.75, 0.8),
];

export const CTA_TEXT = "সত্যি করে বলো, কার কার সাথে এই দুর্ঘটনা ঘটছে? কমেন্টে দেখা হোক ভুক্তভোগীদের! 💀👇";

/* ------------------------------------------------------------------ */
/* World clock: the world nearly stops after the zip (but never dies) */
/* ------------------------------------------------------------------ */
const WC_STEP = 1 / 120;
const worldTable: number[] = (() => {
  const arr = [0];
  for (let i = 1; i <= Math.ceil(DURATION / WC_STEP) + 2; i++) {
    const t = i * WC_STEP;
    const rate = 1 - 0.92 * pulse(t, 15.34, 15.45, 16.5, 17.7);
    arr.push(arr[i - 1] + rate * WC_STEP);
  }
  return arr;
})();
export function worldTime(t: number) {
  const f = clamp(t, 0, DURATION) / WC_STEP;
  const i = Math.floor(f);
  return lerp(worldTable[i], worldTable[i + 1] ?? worldTable[i], f - i);
}

/* ------------------------------------------------------------------ */
/* Face acting track (expression travels, never swaps)                */
/* ------------------------------------------------------------------ */
interface FK {
  t: number; // moment the expression has fully landed (timed to the key word)
  e: string;
  k?: number;
  tr?: number; // transition length
  o?: Partial<Face>;
}
const FACE_KEYS: FK[] = [
  { t: 0, e: "numb", k: 0.95, o: { lx: -0.75, ly: -0.5 } },
  { t: 1.9, e: "numb", k: 1, tr: 0.8, o: { lx: -0.85, ly: -0.55, wet: 0.85 } },
  { t: 2.7, e: "sad", k: 0.55, tr: 0.5, o: { lx: -0.5, ly: 0.1, op: 0.1 } }, // the sigh
  { t: 3.6, e: "numb", k: 1, tr: 0.6, o: { lx: -0.35, ly: -0.1 } },
  { t: 4.6, e: "sad", k: 0.85, tr: 0.9, o: { lx: 0, ly: 0.05 } }, // heavy look at camera
  { t: 5.3, e: "sad", k: 1, tr: 0.35, o: { lx: 0.05, ly: 0.15, bB: 0.2 } }, // "প্রিয়" – hand on heart
  { t: 6.5, e: "whimper", k: 0.4, tr: 0.6, o: { tr: 0.25, lx: 0, ly: 0.3 } }, // tear wells on "বিয়ে হয়ে যাওয়া"
  { t: 7.3, e: "sad", k: 0.75, tr: 0.35, o: { tA: -0.6, tB: -0.1, bB: -0.15, wet: 0.75, ly: 0.65, lx: 0, sm: -0.15, sa: 0.9, lid: 0.6 } }, // "পকেট খালি" – bitter self-mock
  { t: 8.55, e: "shame", k: 0.9, tr: 0.45, o: { ly: 0.55 } },
  { t: 9.3, e: "pain", k: 0.6, tr: 0.3, o: { lid: 0.3, wet: 0.9 } }, // "ধ্বংস" – hands in hair
  { t: 10.0, e: "sad", k: 0.95, tr: 0.5, o: { lx: 0.2, ly: 0.7, wet: 0.9 } }, // eyes on the open palm
  { t: 10.7, e: "sad", k: 1, tr: 0.4, o: { lx: 0, ly: 0, bA: 0.35 } },
  // ---- the twist ----
  { t: 11.02, e: "hurried", k: 1, tr: 0.04, o: { ly: 0.95 } },
  { t: 12.4, e: "hurried", k: 1, tr: 0.5, o: { ly: 0.95, sw: 0.7, sm: -0.3 } },
  { t: 13.9, e: "hurried", k: 0.9, tr: 0.4, o: { ly: 0.9, op: 0.05 } },
  { t: 14.45, e: "relief", k: 0.85, tr: 0.35, o: { ly: 0.3, lx: 0.15 } },
  { t: 14.9, e: "smirk", k: 0.5, tr: 0.25, o: { ly: 0.5, sm: 0.7, sa: 0.3, lx: 0 } },
  { t: 15.36, e: "horror", k: 1.1, tr: 0.1, o: { lx: 0, ly: 0.05 } }, // 3 frames: smile → total horror
  { t: 16.3, e: "horror", k: 1.1, tr: 0.4, o: { ly: 0.55 } }, // eyes crawl down to look…
  { t: 17.0, e: "horror", k: 1, tr: 0.4, o: { ly: -0.05, trm: 0.8 } }, // …and back up
  { t: 18.2, e: "frozenPain", k: 1, tr: 0.9, o: { lx: 0, ly: 0.1 } },
  { t: 20.5, e: "frozenPain", k: 1, tr: 0.6, o: { lx: 0.2, ly: -0.2, trm: 0.9 } },
  { t: 21.9, e: "pain", k: 0.8, tr: 0.18, o: { lid: 0.2, wet: 1 } }, // "এক মিলিমিটার" flinch
  { t: 22.9, e: "whimper", k: 0.8, tr: 0.5, o: { tr: 0.6 } },
  { t: 24.2, e: "frozenPain", k: 1, tr: 0.7, o: { lx: 0, ly: 0.2, tr: 0.4 } },
  { t: 25.4, e: "whimper", k: 0.9, tr: 0.35, o: { tr: 0.6, ly: 0.5 } },
  { t: 26.35, e: "pain", k: 0.9, tr: 0.12, o: { lid: 0.18, wet: 1, tr: 0.6 } },
  { t: 26.9, e: "frozenPain", k: 1, tr: 0.3, o: { ly: 0.55, tr: 0.5 } },
  { t: 27.7, e: "solemn", k: 1, tr: 0.7, o: { lx: 0, ly: 0 } }, // direct to viewer
  { t: 29.0, e: "solemn", k: 1, tr: 0.5, o: { lx: 0, ly: 0, bA: 0.45, tr: 0.9 } },
];

function faceOf(k: FK): Face {
  return { ...emo(k.e, k.k ?? 1), ...(k.o ?? {}) } as Face;
}
const FACE_CACHE = FACE_KEYS.map(faceOf);
function mixF(a: Face, b: Face, u: number): Face {
  const o = { ...a } as Face;
  (Object.keys(a) as (keyof Face)[]).forEach((key) => (o[key] = lerp(a[key], b[key], u)));
  return o;
}
export function faceAt(t: number): Face {
  let i = 0;
  while (i < FACE_KEYS.length - 1 && t >= FACE_KEYS[i + 1].t - (FACE_KEYS[i + 1].tr ?? 0.4)) i++;
  if (i >= FACE_KEYS.length - 1) return FACE_CACHE[FACE_KEYS.length - 1];
  const nx = FACE_KEYS[i + 1];
  const tr = nx.tr ?? 0.4;
  const u = smooth((t - (nx.t - tr)) / tr);
  return u <= 0 ? FACE_CACHE[i] : mixF(FACE_CACHE[i], FACE_CACHE[i + 1], u);
}

const EXTRA_BLINKS = [2.95, 4.55, 5.05, 6.4, 8.45, 10.7, 11.1, 14.5, 17.05, 18.4, 22.8, 24.1, 26.0, 27.65, 28.9, 29.55];
export function blinkAt(t: number): number {
  // frozen-stare beat 15.3–16.9: no random blinks – then one long, slow, trembling blink
  if (t > 15.3 && t < 16.85) return 0;
  const slow = t > 16.85 && t < 17.5 ? 3 : 1;
  return blinkAmount(t, EXTRA_BLINKS.concat([17.0]), slow);
}

/* ------------------------------------------------------------------ */
/* Hero poses                                                         */
/* ------------------------------------------------------------------ */
interface AK {
  t: number;
  x: number;
  y: number;
  hand?: HandMode;
  over?: boolean;
  b?: number;
  head?: boolean; // target is relative to the head centre (hands on head / face)
}
function bodyPt(p: Pose, dx: number, dy: number): V2 {
  return [p.x + p.dir * dx, p.gy - p.hy + dy];
}
function feet(p: Pose, cx: number, spread: number, a = 0.03) {
  p.legA = { ik: [cx - p.dir * spread, p.gy - B.foot], ang: a, plant: 1 };
  p.legB = { ik: [cx + p.dir * spread, p.gy - B.foot], ang: a, plant: 1 };
}
function armKeys(p: Pose, side: "A" | "B", keys: AK[], t: number, trem = 0, hc?: V2) {
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const u = a === b ? 0 : smooth((t - a.t) / (b.t - a.t));
  const wp = (k: AK): V2 => (k.head && hc ? [hc[0] + p.dir * k.x, hc[1] + k.y] : bodyPt(p, k.x, k.y));
  const pa = wp(a);
  const pb = wp(b);
  let x = lerp(pa[0], pb[0], u);
  let y = lerp(pa[1], pb[1], u);
  if (trem > 0) {
    x += Math.sin(t * 53 + (side === "A" ? 1 : 4)) * 3.2 * trem;
    y += Math.cos(t * 47 + (side === "A" ? 2 : 0)) * 3.2 * trem;
  }
  const w = u > 0.5 ? b : a;
  const spec: ArmSpec = { ik: [x, y], hand: w.hand ?? "relaxed", over: !!w.over };
  if (w.b !== undefined) spec.bend = w.b;
  if (side === "A") p.armA = spec;
  else p.armB = spec;
}

const REST_A: AK = { t: 0, x: -96, y: 18, hand: "relaxed" };
const REST_B: AK = { t: 0, x: 96, y: 18, hand: "relaxed" };

// ------------- narration part (window) -------------
function narrPose(p: Pose, t: number): Pose {
  p.dir = -1;
  p.x = 700;
  p.hy = 310;
  p.turn = lerp(0.62, 0.12, smooth(ramp(t, 3.3, 5.0)));
  p.yaw = lerp(0.92, 0, smooth(ramp(t, 3.5, 5.0)));
  p.pitch = lerp(-0.3, 0, smooth(ramp(t, 3.3, 4.8)));
  feet(p, 700, 46);
  const sigh = pulse(t, 2.1, 2.85, 2.95, 3.75);
  const exh = pulse(t, 2.9, 3.3, 3.45, 3.95);
  p.lean = 0.05 * (1 - smooth(ramp(t, 3.5, 5))) + 0.06 * exh;
  idleSway(p, t, t < 11 ? 1 : 0.5);
  p.breath = Math.max(p.breath * 0.5, sigh);
  p.shrug = 0.55 * sigh;
  p.hy -= 7 * exh;
  p.pitch += 0.3 * exh;
  p.headTilt = 0.1 * pulse(t, 4.9, 5.4, 6.9, 7.3) + 0.1 * pulse(t, 9.9, 10.2, 10.9, 11.0);

  // collapse of "ক্যারিয়ার ধ্বংস": knees bend, spine folds, then recovers
  const col = pulse(t, 8.7, 9.15, 9.8, 10.3);
  p.lean += 0.2 * col;
  p.hy -= 22 * col;
  p.headTilt += 0.08 * col;
  p.pitch += 0.25 * col;
  const hc = solveRig(p).headC;

  // gestures follow the words
  const grip = 1 - smooth(ramp(t, 3.9, 4.6));
  const bar = [575, 902] as V2;
  const restB = bodyPt(p, 96, 18);
  if (grip > 0.01) {
    const tg: V2 = [lerp(restB[0], bar[0], grip), lerp(restB[1], bar[1], grip)];
    p.armB = { ik: tg, hand: grip > 0.5 ? "grip" : "relaxed", bend: 1 };
  } else {
    armKeys(p, "B", [
      { ...REST_B, t: 0 },
      { t: 7.35, x: 96, y: 18 },
      { t: 7.75, x: 74, y: -6, hand: "fist" }, // pull the pocket out
      { t: 8.5, x: 74, y: -6, hand: "fist" },
      { t: 8.95, x: 112, y: 6, hand: "open", over: true, b: 1, head: true }, // fingers in hair
      { t: 9.9, x: 108, y: 0, hand: "open", over: true, b: 1, head: true },
      { t: 10.25, x: 120, y: 6, hand: "relaxed" },
      { t: 10.65, x: 205, y: -150, hand: "flat" }, // palm up: "one side of the scale"
      { t: 10.98, x: 205, y: -150, hand: "flat" },
    ], t, 0, hc);
  }
  armKeys(p, "A", [
    { ...REST_A, t: 0 },
    { t: 4.8, x: -96, y: 18 },
    { t: 5.35, x: -26, y: -126, hand: "flat" }, // hand on heart ("প্রিয়")
    { t: 6.12, x: -26, y: -126, hand: "flat" },
    { t: 6.22, x: -20, y: -120, hand: "flat" }, // heart tap
    { t: 6.36, x: -26, y: -126, hand: "flat" },
    { t: 6.95, x: -26, y: -126, hand: "flat" },
    { t: 7.45, x: -96, y: 18 },
    { t: 7.75, x: -74, y: -6, hand: "fist" },
    { t: 8.5, x: -74, y: -6, hand: "fist" },
    { t: 8.95, x: -112, y: 6, hand: "open", over: true, b: -1, head: true },
    { t: 9.9, x: -108, y: 0, hand: "open", over: true, b: -1, head: true },
    { t: 10.3, x: -96, y: 18, hand: "relaxed" },
    { t: 10.98, x: -96, y: 18 },
  ], t, 0, hc);
  // pockets pulled out and shrug on "পকেট খালি"
  p.pocketOut = smooth(ramp(t, 7.6, 7.85)) * (1 - smooth(ramp(t, 8.5, 8.85)));
  p.shrug = Math.max(p.shrug, 0.85 * pulse(t, 7.5, 7.8, 8.4, 8.8));
  return p;
}

// ------------- the accident -------------
const X0 = 1440;
const GAIT = GAITS.rush;
const D_WALK = GAIT.stride * 2.25;
export const T_DOOR = 11.12;
const T_W0 = 11.34;
const T_W1 = 13.1;
const T_BELT = 13.95;
const T_GRAB = 14.55;
const T_YANK0 = 14.95;
const T_YANK1 = 15.3;
export const T_FREEZE = 15.34;

export function walkDist(t: number) {
  return D_WALK * smooth(ramp(t, T_W0, T_W1));
}
export function heroXAt(t: number) {
  if (t < T_W0) return X0;
  return X0 - walkDist(t);
}
const X_END = X0 - D_WALK;

function accidentPose(p: Pose, t: number): Pose {
  p.dir = -1;
  p.hy = 300;
  const walking = t >= T_W0;
  p.turn = lerp(0.42, 0.14, smooth(ramp(t, T_W1, 13.9)));
  p.yaw = lerp(0.35, 0.05, smooth(ramp(t, T_W1, 14.3)));
  if (!walking) {
    p.x = X0;
    feet(p, X0, 34);
    p.lean = 0.13;
    p.pitch = 0.4;
  } else if (t < T_W1 + 0.3) {
    // rushing out: foot positions are a pure function of distance – planted feet never slide
    p.x = heroXAt(t);
    const settle = smooth(ramp(t, T_W1, T_W1 + 0.3));
    applyGait(p, walkDist(t), GAIT, 1 - settle * 0.8, settle);
    p.lean = lerp(0.2, 0.14, settle);
    p.headTilt = -0.1;
    p.pitch = 0.4;
  } else {
    // stopped: feet stay exactly where the gait left them (evaluate at the final distance)
    const q = basePose();
    q.gy = G;
    q.dir = -1;
    q.turn = p.turn;
    q.x = X_END;
    applyGait(q, D_WALK, GAIT, 0, 1);
    p.legA = q.legA;
    p.legB = q.legB;
    p.x = X_END;
    p.lean = 0.14;
    p.pitch = 0.4;
  }
  // hurried body language
  p.beltOpen = 1 - smooth(ramp(t, T_BELT, T_BELT + 0.06));
  p.zip = 0;
  p.shrug = 0.1;
  p.breath = 0.5 + 0.5 * Math.sin(t * 9);

  // hands fumble at the belt buckle (they stay there while he scurries)
  const fum = Math.sin(t * 17) * 5;
  const beltT = beltWorld(p);
  const atBelt = 1 - smooth(ramp(t, 14.35, T_GRAB));
  if (t < T_GRAB + 0.4) {
    p.armA = { ik: [beltT[0] + p.dir * -2 + fum * 0.6, beltT[1] + 12 - fum * 0.5], hand: "fist", bend: 1 };
    const bt: V2 = [beltT[0] + p.dir * 4, beltT[1] + 6 + fum * 0.4];
    p.armB = { ik: [bt[0], bt[1]], hand: "fist", bend: -1 };
  }
  if (t >= T_W1 && t < T_BELT + 0.4) {
    // settled: weight shifts, hips twist as he wrestles the buckle
    p.x = X_END + Math.sin(t * 11) * 3;
    p.lean = 0.14 + Math.sin(t * 7) * 0.012;
  }
  void atBelt;

  // grab zipper + build-up + yank
  const grab = smooth(ramp(t, 14.35, T_GRAB));
  const yank = smooth(ramp(t, T_YANK0, T_YANK1));
  if (t >= 14.35) {
    p.lean = lerp(0.14, 0.03, smooth(ramp(t, 14.4, 14.8)));
    p.pitch = lerp(0.4, 0.08, smooth(ramp(t, 14.4, 14.9)));
    p.headTilt = 0;
    const crouch = pulse(t, 14.65, 14.93, 14.95, 15.0);
    p.hy -= 12 * crouch;
    p.lean += 0.08 * crouch;
    p.zip = yank;
    const fw = flyWorld({ ...p, zip: yank });
    const hold: V2 = [fw[0] + p.dir * 24, fw[1] - 22];
    const bt = beltWorld(p);
    p.armB = { ik: [lerp(bt[0], hold[0], grab), lerp(bt[1] + 8, hold[1], grab)], hand: grab > 0.5 ? "point" : "fist", bend: -1 };
    p.armA = { ik: [bt[0] + p.dir * 10, bt[1] + 16], hand: "fist", bend: 1 };
    // the yank: stretch upward, lean back, head snaps back slightly
    p.hy += 14 * yank;
    p.squash = 1 + 0.035 * yank;
    p.lean -= 0.07 * yank;
    p.headTilt = -0.12 * yank;
    p.pitch = lerp(p.pitch, -0.1, yank);
    p.x = X_END + p.dir * 0 + 0;
  }
  if (t >= T_FREEZE) return peakPose(p, t);
  return p;
}

// ------------- frozen horror / peak / ending -------------
function peakPose(p: Pose, t: number): Pose {
  p.x = X_END;
  p.dir = -1;
  p.turn = 0.12;
  p.yaw = 0;
  p.zip = 1;
  p.beltOpen = 0;
  p.squash = 1;
  const robot = smooth(ramp(t, 16.6, 18.3));
  const trem = lerp(0.35, 1, robot) * (t > 25.2 ? 1.1 : 1);
  p.hy = 303 + 9 * (1 - robot);
  p.lean = lerp(0.0, -0.02, robot);
  p.headTilt = lerp(-0.1, 0, smooth(ramp(t, 15.4, 17)));
  p.pitch = lerp(-0.1, 0.04, smooth(ramp(t, 15.4, 17)));
  // legs tremble – knees quiver while the feet stay planted
  const q = 0.6 + 0.4 * robot;
  p.hy += Math.sin(t * 46) * 1.6 * q + Math.sin(t * 31 + 1) * 1.1 * q;
  p.breath = 0.2 + 0.1 * Math.sin(t * 5); // shallow, held breath
  p.shrug = 0.45 * robot + 0.2 * Math.sin(t * 40) * trem * 0.2;
  const flin = pulse(t, 21.95, 22.1, 22.3, 22.7); // "এক মিলিমিটার"
  p.hy += 15 * flin;
  p.lean -= 0.04 * flin;
  p.shrug += 0.5 * flin;
  const sob = pulse(t, 22.9, 23.1, 23.3, 23.7) + pulse(t, 25.4, 25.6, 25.8, 26.2);
  p.shrug += 0.35 * sob;
  p.hy -= 3 * sob;

  const fw = flyWorld(p);
  void fw;
  const trm = trem;
  // A: hovering beside the hip, open palm trembling (does not dare to touch)
  armKeys(p, "A", [
    { t: 15.0, x: -34, y: -20, hand: "fist", b: 1 },
    { t: 16.6, x: -34, y: -20, hand: "fist", b: 1 },
    { t: 18.3, x: -142, y: -150, hand: "open", b: 1 },
    { t: 30, x: -142, y: -150, hand: "open", b: 1 },
  ], t, robot > 0.3 ? trm : 0.25);
  // B: leaves the zipper very slowly like defusing a bomb, then tries to touch it
  const bk: AK[] = [
    { t: 15.0, x: -20, y: 6, hand: "point", b: -1 },
    { t: 16.6, x: -20, y: 6, hand: "point", b: -1 },
    { t: 18.3, x: 142, y: -150, hand: "open", b: -1 },
    { t: 25.3, x: 142, y: -150, hand: "open", b: -1 },
    { t: 25.9, x: 40, y: -6, hand: "point", b: -1 }, // "টানলে জান যায" – pinching gesture
    { t: 26.3, x: 20, y: 2, hand: "point", b: -1 },
    { t: 26.42, x: 142, y: -150, hand: "open", b: -1 }, // flinch away
    { t: 26.9, x: 142, y: -150, hand: "open", b: -1 },
    { t: 27.3, x: 28, y: 14, hand: "point", b: -1 }, // "নামালে চামড়া যায" – pushing down gesture
    { t: 27.55, x: 30, y: 26, hand: "point", b: -1 },
    { t: 27.68, x: 142, y: -150, hand: "open", b: -1 },
    { t: 28.2, x: 60, y: -150, hand: "flat", b: -1 }, // solemn hand on chest: "ছেলেরাই বুঝবে"
    { t: 28.7, x: 22, y: -150, hand: "flat", b: -1 },
    { t: 30, x: 22, y: -150, hand: "flat", b: -1 },
  ];
  armKeys(p, "B", bk, t, robot > 0.3 ? trm : 0.25);
  // slow solemn nod on "ছেলেরাই বুঝবে"
  const nod = pulse(t, 28.3, 28.6, 28.7, 29.0) + pulse(t, 29.1, 29.3, 29.4, 29.7);
  p.pitch += 0.22 * nod;
  p.headTilt += 0.04 * Math.sin(t * 2.2) * robot;
  return p;
}

export function heroPoseAt(t: number): Pose {
  const p = basePose();
  p.gy = G;
  p.hy = 310;
  if (t < 11.0) return narrPose(p, t);
  return accidentPose(p, t);
}

/* ------------------------------------------------------------------ */
/* Camera                                                             */
/* ------------------------------------------------------------------ */
interface CK {
  t: number;
  cx: number;
  cy: number;
  z: number;
  cut?: boolean;
}
const CAM: CK[] = [
  { t: 0, cx: 640, cy: 840, z: 2.25 },
  { t: 3.8, cx: 650, cy: 830, z: 2.5 },
  { t: 4.9, cx: 665, cy: 905, z: 1.6 },
  { t: 10.0, cx: 668, cy: 885, z: 1.8 },
  { t: 10.97, cx: 668, cy: 880, z: 2.05 },
  { t: 11.0, cx: 1400, cy: 1020, z: 1.3, cut: true },
  { t: 13.0, cx: 1000, cy: 1000, z: 1.3 },
  { t: 14.9, cx: 940, cy: 960, z: 1.5 },
  { t: 15.3, cx: 930, cy: 940, z: 1.6 },
  { t: 15.45, cx: 890, cy: 815, z: 2.6 },
  { t: 17.0, cx: 890, cy: 818, z: 2.68 },
  { t: 18.7, cx: 890, cy: 990, z: 1.3 },
  { t: 21.0, cx: 890, cy: 990, z: 1.32 },
  { t: 22.0, cx: 888, cy: 815, z: 2.35 },
  { t: 23.8, cx: 888, cy: 818, z: 2.4 },
  { t: 24.7, cx: 888, cy: 930, z: 1.75 },
  { t: 27.9, cx: 888, cy: 925, z: 1.8 },
  { t: 28.7, cx: 888, cy: 815, z: 2.35 },
  { t: 30, cx: 888, cy: 812, z: 2.5 },
];
export const CUTS = [11.0];
export function cameraAt(t: number) {
  let i = 0;
  while (i < CAM.length - 1 && t >= CAM[i + 1].t) i++;
  const a = CAM[i];
  const b = CAM[Math.min(i + 1, CAM.length - 1)];
  let u = a === b ? 0 : smooth((t - a.t) / (b.t - a.t));
  if (b.cut && t < b.t) u = 0;
  let cx = lerp(a.cx, b.cx, u);
  let cy = lerp(a.cy, b.cy, u);
  const z = lerp(a.z, b.z, u);
  // pan/track WITH the runner (camera leads him, background scrolls with parallax)
  const trk = smooth(ramp(t, 11.3, 11.9)) * (1 - smooth(ramp(t, 14.2, 14.9)));
  if (trk > 0) {
    const hx = heroXAt(t - 0.1) - 100;
    cx = lerp(cx, hx, trk);
  }
  // slow breathing drift keeps even the "locked" shots alive
  cx += Math.sin(t * 0.7) * 3;
  cy += Math.cos(t * 0.55) * 2;
  // shake events
  let sx = 0;
  let sy = 0;
  const shk = (t0: number, amp: number, dec: number) => {
    const d = t - t0;
    if (d < 0 || d > 1.2) return;
    const e = Math.exp(-d * dec) * amp;
    sx += Math.sin(d * 95) * e;
    sy += Math.cos(d * 83) * e;
  };
  shk(T_DOOR, 12, 9);
  shk(11.36, 18, 8);
  shk(T_YANK1 + 0.02, 22, 7);
  for (const h of HEART_T) if (h > 16.6 && h < 25.5) shk(h, 2.2, 12);
  return { cx, cy, z, sx, sy };
}

/* ------------------------------------------------------------------ */
/* Cues (audio + visual events)                                       */
/* ------------------------------------------------------------------ */
export interface Cue {
  t: number;
  type: string;
  v?: number;
  x?: number;
  y?: number;
}
export const HEART_T: number[] = (() => {
  const out: number[] = [];
  let t = 16.55;
  let gap = 1.0;
  while (t < 26.6) {
    out.push(t);
    t += gap;
    gap = Math.max(0.62, gap - 0.022);
  }
  return out;
})();

export const CUES: Cue[] = (() => {
  const c: Cue[] = [
    { t: 2.45, type: "sigh" },
    { t: 10.94, type: "whoosh" },
    { t: 11.0, type: "scratch" },
    { t: T_DOOR, type: "door" },
    { t: 11.36, type: "doorHit" },
    { t: T_BELT, type: "belt" },
    { t: T_GRAB - 0.1, type: "grab" },
    { t: T_YANK0, type: "zip" },
    { t: T_YANK1 + 0.02, type: "clack" },
    { t: 16.02, type: "tik" },
    { t: 16.24, type: "tik" },
    { t: 16.46, type: "tik" },
    { t: 16.75, type: "wail", v: 0 },
    { t: 17.9, type: "gulp" },
    { t: 22.25, type: "moan", v: 0.7 },
    { t: 23.2, type: "sob" },
    { t: 26.1, type: "moan", v: 1 },
    { t: 26.6, type: "tik" },
    { t: 26.82, type: "tik" },
    { t: 26.5, type: "moan", v: 0.8 },
    { t: 27.8, type: "moan", v: 0.9 },
    { t: 27.9, type: "pop" },
    { t: 29.1, type: "sob" },
  ];
  // footsteps from the real gait: one per foot plant
  let last = -1;
  for (let t = T_W0; t < T_W1 + 0.4; t += 1 / 240) {
    const ph = walkDist(t) / GAIT.stride;
    const step = Math.floor(ph * 2);
    if (step > last && ph > 0.001) {
      last = step;
      const p = heroPoseAt(t);
      const foot = step % 2 === 0 ? p.legA : p.legB;
      c.push({ t, type: "step", v: step, x: foot.ik?.[0] ?? p.x, y: G });
    }
  }
  // final settling steps (feet land, no slide)
  c.push({ t: T_W1 + 0.2, type: "step", v: 9, x: X_END, y: G });
  return c.sort((a, b) => a.t - b.t);
})();

/* ------------------------------------------------------------------ */
/* Room state                                                         */
/* ------------------------------------------------------------------ */
function doorAngle(t: number) {
  if (t < T_DOOR) return 0;
  if (t < 11.36) return 1.66 * easeOutCubic((t - T_DOOR) / 0.24);
  const d = t - 11.36;
  return 1.66 - 0.34 * Math.abs(Math.sin(d * 9)) * Math.exp(-d * 4.5);
}
function pulses(t: number, list: number[], w = 0.11) {
  let v = 0;
  for (const p of list) {
    const d = (t - p) / w;
    if (d >= 0 && d <= 1) v = Math.max(v, Math.sin(d * Math.PI));
  }
  return v;
}

export function flyAt(t: number, head: V2, dir: number): { x: number; y: number; on: boolean } {
  if (t < 18.0 || t > 23.6) return { x: 0, y: 0, on: false };
  const u = t - 18;
  const nose: V2 = [head[0], head[1] + 30];
  const jitter = (k: number) => noise(t * 9 + k) * 14;
  const a = u * 6.2 + Math.sin(u * 1.7) * 1.5;
  const r = lerp(190, 85, ramp(t, 18, 21.2)) + 24 * Math.sin(t * 3.3);
  const orb: V2 = [head[0] + Math.cos(a) * r * 1.25 + jitter(1), head[1] - 30 + Math.sin(a) * r * 0.75 + jitter(7)];
  if (t < 21.3) {
    const enter = smooth(ramp(t, 18, 18.6));
    return { x: lerp(head[0] + dir * -520, orb[0], enter), y: lerp(head[1] - 380, orb[1], enter), on: true };
  }
  if (t < 21.75) {
    const k = smooth(ramp(t, 21.3, 21.75));
    return { x: lerp(orb[0], nose[0], k), y: lerp(orb[1], nose[1], k), on: true };
  }
  if (t < 22.45) return { x: nose[0] + noise(t * 14) * 2, y: nose[1] + noise(t * 12 + 3) * 2, on: true };
  const k = (t - 22.45) / 1.1;
  return { x: nose[0] + k * k * 320 * -dir, y: nose[1] - k * 520 + Math.sin(k * 12) * 20, on: true };
}

export interface FrameState {
  t: number;
  pose: Pose;
  face: Face;
  headC: V2;
  hairLag: V2;
  windX: number;
  room: RoomState;
  cam: ReturnType<typeof cameraAt>;
}

export function frameAt(t: number): FrameState {
  const pose = heroPoseAt(t);
  const rig = solveRig(pose);
  const headC = rig.headC;
  const prev = solveRig(heroPoseAt(Math.max(0, t - 0.07))).headC;
  const T = worldTime(t);
  const wind = 0.6 + 0.4 * noise(T * 0.8);
  const hairLag: V2 = [(prev[0] - headC[0]) * 0.5 + wind * 6 * (t < 11 ? 1 : 0.3), (prev[1] - headC[1]) * 0.5 + 3];
  const fly = flyAt(t, headC, pose.dir);
  const cam = cameraAt(t);

  // face = acting track + blink + gaze micro-saccades + fly tracking
  const f = { ...faceAt(t) } as Face;
  const bl = blinkAt(t);
  f.lid = f.lid * (1 - bl);
  f.lx += noise(t * 3.1) * 0.05;
  f.ly += noise(t * 2.3 + 9) * 0.04;
  if (fly.on) {
    const k = 1 - smooth(ramp(t, 22.3, 22.6));
    const w = (t < 21.5 ? 0.85 : 1) * smooth(ramp(t, 18.0, 18.5)) * k;
    const dx = (fly.x - headC[0]) * -pose.dir; // face-local +x = facing direction
    const dy = fly.y - headC[1];
    f.lx = lerp(f.lx, clamp(dx / 110, -1, 1), w);
    f.ly = lerp(f.ly, clamp(dy / 100, -1, 1), w);
    if (t > 21.6 && t < 22.5) {
      f.no = Math.max(f.no, 0.9);
      f.ly = lerp(f.ly, 0.95, 0.9);
    }
  }
  const room: RoomState = {
    T,
    camX: cam.cx,
    doorAngle: doorAngle(t),
    picSwing:
      t > 11.36
        ? 0.16 * Math.exp(-(t - 11.36) * 0.9) * Math.sin((t - 11.36) * 7.5)
        : t > T_DOOR
          ? 0.03 * Math.sin((t - T_DOOR) * 20) * Math.exp(-(t - T_DOOR) * 5)
          : 0,
    flicker: Math.max(pulse(t, 15.3, 15.35, 15.6, 15.9) * 0.8, pulse(t, 18.3, 18.4, 18.9, 19.1) * 0.5, pulse(t, 23, 23.05, 23.5, 23.6) * 0.6),
    tubeOn: 1,
    lizardX: 1330 + 150 * smooth(ramp(t, 16.8, 17.3)) - 140 * smooth(ramp(t, 28.0, 28.5)),
    lizardTik: pulses(t, [16.02, 16.24, 16.46, 26.6, 26.82]),
    fly,
    slamT: t - 11.36,
  };
  return { t, pose, face: f, headC, hairLag, windX: wind, room, cam };
}

/* ------------------------------------------------------------------ */
/* Colour grade / overlays                                            */
/* ------------------------------------------------------------------ */
export function gradeAt(t: number) {
  const sad = t < 11.0 ? 1 : 0;
  const drain = pulse(t, 15.34, 15.7, 17.4, 19.6);
  const gray = Math.max(sad * 0.68, drain * 0.38, 0.12 * smooth(ramp(t, 24, 27)));
  const cool = Math.max(sad * 0.24, drain * 0.2);
  const flash = t >= 10.97 && t < 11.1 ? (t < 11.0 ? ramp(t, 10.97, 11.0) : 1 - ramp(t, 11.0, 11.1)) : 0;
  const vig = 0.3 + 0.35 * drain;
  return { gray, cool, flash, vig };
}

export { hash, frac, easeInOut, torsoWorld };
