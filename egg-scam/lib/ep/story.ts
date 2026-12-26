import { clamp, lerp, sstep, track, poseAt, PKey, spring, wob, walkEase, lerpObj, hash } from "./util";
import { ex, faceAt, FKey, Face, blinkAt, visemeAt, applyVisemes } from "./face";
import { BUYER, SK1, SK2, HAND, mkHand, gaitPose, idleLoco, blendLoco, blendHand, basePose, WALK, STRUT, Loco } from "./motion";
import { CharDef, HandT, Pose, Sec, ANK } from "./rig";
import { Cam, EV, wind, G } from "./world";

export const DURATION = 39.5;
export const FPS = 60;
export const S = 1.1;

export interface Line {
  id: string;
  who: "buyer" | "sk1" | "sk2";
  t0: number;
  t1: number;
  text: string; // [[yellow]] key words, | = subtitle page break
  vol: number;
  thought?: boolean;
}
export const LINES: Line[] = [
  { id: "h1", who: "buyer", t0: 0.45, t1: 3.35, text: "মুরগির চরিত্রের উপর কি ডিমের দাম [[নির্ভর]] করে?", vol: 0.85 },
  { id: "h2", who: "buyer", t0: 3.55, t1: 5.35, text: "উত্তরটা জানলে [[আজীবন হাসবেন!]]", vol: 0.85 },
  { id: "b1", who: "buyer", t0: 7.0, t1: 8.4, text: "মামা, [[ডিম]] কত করে?", vol: 1 },
  { id: "s1", who: "sk1", t0: 8.7, t1: 11.2, text: "[[১০ টাকায় ৫টা!]] নিয়ে যান ভাই,| লস প্রজেক্ট!", vol: 1.1 },
  { id: "b2", who: "buyer", t0: 11.5, t1: 14.5, text: "আরেহ! [[জ্যাকপট!]] পাশের দোকানে|দেখি আরও সস্তা পাই কি না!", vol: 0.6, thought: true },
  { id: "b3", who: "buyer", t0: 17.55, t1: 19.6, text: "মামা, ১০ টাকায় [[কয়টা]] ডিম দিবেন?", vol: 1.05 },
  { id: "s2a", who: "sk2", t0: 20.0, t1: 20.65, text: "[[৩টা.]]", vol: 0.8 },
  {
    id: "b4",
    who: "buyer",
    t0: 21.5,
    t1: 27.3,
    text: "আপনার মাথা কি [[খারাপ?]]|পাশের দোকানে ১০ টাকায় ৫টা দেয়,|আর আপনি [[৩টা]] বেচেন?|ডিম কি [[সোনার]], নাকি আপনি [[বাটপাড়?!]]",
    vol: 1.5,
  },
  {
    id: "s2b",
    who: "sk2",
    t0: 28.0,
    t1: 35.0,
    text: "শোনেন ভাই... আমার মুরগি [[ভদ্র ঘরের]],|দিনে একটাই পাড়ে!|আর ওর মুরগি? [[খাঁটি রেন্ডি!]]|দিনে কার সাথে থাকে ঠিক নাই,|১০টা কইরা ডিম পাড়ে!",
    vol: 0.78,
  },
];

export interface Card {
  t0: number;
  t1: number;
  text: string;
  sub?: string;
}
export const CARDS: Card[] = [
  { t0: 5.5, t1: 6.9, text: "প্রথম দোকানদার", sub: "1ST SHOPKEEPER" },
  { t0: 17.5, t1: 18.7, text: "দ্বিতীয় দোকানদার", sub: "2ND SHOPKEEPER" },
];

export interface Actor {
  d: CharDef;
  pose: Pose;
  face: Face;
  blink: number;
  sec: Sec;
  seed: number;
  propL?: (c: CanvasRenderingContext2D) => void;
  propR?: (c: CanvasRenderingContext2D) => void;
  shades: number;
}

export interface FX {
  t: number;
  x: number;
  y: number;
  kind: "slam" | "dust";
}
export const FXS: FX[] = [
  { t: EV.slam1, x: 1838, y: G - 372, kind: "slam" },
  { t: EV.slam2, x: 1838, y: G - 372, kind: "slam" },
  { t: 35.62, x: 1625, y: G - 6, kind: "dust" },
];

export interface Frame {
  t: number;
  cam: Cam;
  buyer: Actor;
  sk1: Actor;
  sk2: Actor;
  speaker: Line | null;
  thought: number;
  buyerHead: [number, number];
  freeze: number;
  flash: number;
  speed: number; // speed-line intensity
  fade: number;
  beat: string;
}

// ────────────────────── helpers ──────────────────────
const FK = (t: number, d: number, f: Face): FKey => ({ t, d, f });
const X = ex;

interface HK extends HandT {
  w: number;
}
const hk = (w: number, h: Partial<HandT>): HK => ({ ...mkHand(h), w });
type HKey = PKey<HK>;
function handAt(keys: HKey[], t: number, loco: HandT): HandT {
  const k = poseAt(keys, t) as HK;
  if (k.w < 0.002) return loco;
  return blendHand(loco, k, clamp(k.w));
}
/** hand y (rig units from shoulder) that lands on the counter top */
function ctop(d: CharDef, lean = 0, dy = 22) {
  const leg = d.legScale;
  const TL = 168 * d.torsoScale;
  return ANK + 268 * leg + 0.86 * TL * Math.cos(lean) - 360 / S - dy;
}
const ZERO = hk(0, {});

function lipsync(f: Face, line: Line | null, who: string, t: number, emote = 1): Face {
  if (!line || line.who !== who) return f;
  if (line.thought) return f;
  if (t < line.t0 || t > line.t1) return f;
  const u = (t - line.t0) / (line.t1 - line.t0);
  const vis = visemeAt(line.text, u);
  const f2 = applyVisemes(f, vis, line.vol, t, emote);
  const w = sstep((t - line.t0) / 0.07) * sstep((line.t1 - t) / 0.09);
  return lerpObj(f, f2, w);
}
export function activeLine(t: number): Line | null {
  for (const l of LINES) if (t >= l.t0 && t <= l.t1) return l;
  return null;
}

function eggProp(scale: number, rot: number, t: number) {
  return (c: CanvasRenderingContext2D) => {
    c.save();
    c.scale(scale, scale);
    c.rotate(rot);
    c.fillStyle = "#fff6e6";
    c.strokeStyle = "#2a1710";
    c.lineWidth = 3.4;
    c.beginPath();
    c.ellipse(0, 0, 15, 20, 0, 0, Math.PI * 2);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = "rgba(170,120,70,0.35)";
    c.beginPath();
    c.ellipse(7, 9, 18, 20, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.beginPath();
    c.ellipse(0, 0, 15, 20, 0, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(-5, -8, 3, 6, 0.4, 0, Math.PI * 2);
    c.fill();
    // glint
    const g = Math.max(0, Math.sin(t * 2.4));
    if (g > 0.85) {
      c.strokeStyle = "#fff";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-14, -20);
      c.lineTo(-6, -12);
      c.moveTo(-6, -22);
      c.lineTo(-14, -10);
      c.stroke();
    }
    c.restore();
  };
}

// ────────────────────── BUYER ──────────────────────
const buyerXKeys = [
  [0, 560], [5.44, 560], [5.45, 290], [6.9, 700], [14.0, 700], [17.4, 1700], [35.09, 1700], [35.75, 1625],
];
export const buyerX = (t: number) => track(buyerXKeys, t, walkEase);

const buyerFace: FKey[] = [
  FK(0, 0.1, X("mystery", 1)),
  FK(2.5, 0.35, X("mystery", 1, { browH: 0.55, browAsym: 0.9, eyeOpen: 0.95 })),
  FK(3.45, 0.4, X("mystery", 1)),
  FK(4.2, 0.9, X("mysteryGrin", 0.75)),
  FK(5.2, 0.5, X("mysteryGrin", 1)),
  FK(5.45, 0.01, X("smile", 0.6)),
  FK(6.9, 0.5, X("smile", 0.8)),
  FK(8.5, 0.3, X("smile", 0.5)),
  FK(9.2, 0.12, X("shock", 0.7, { yaw: 0.55, mOpen: 0.5 })),
  FK(9.9, 0.3, X("joy", 0.55)),
  FK(11.25, 0.35, X("smile", 0.6)),
  FK(11.55, 0.12, X("greed", 1)),
  FK(12.5, 0.15, X("greed", 1)),
  FK(12.9, 0.45, X("cunning", 1)),
  FK(14.0, 0.3, X("smirk", 0.9, { browH: 0.2 })),
  FK(17.45, 0.5, X("smug", 0.8, { chew: 0 })),
  FK(17.6, 0.3, X("smile", 0.55)),
  FK(19.7, 0.3, X("smile", 0.3, { browH: 0.2 })),
  FK(20.15, 0.1, X("shock", 0.85)), // micro-expression: the truth leaks
  FK(20.7, 0.3, X("puzzled", 1)),
  FK(21.2, 0.35, X("annoyed", 1)),
  FK(22.1, 0.5, X("angry", 0.9)),
  FK(23.6, 0.9, X("furious", 0.85)),
  FK(25.6, 0.8, X("furious", 1)),
  FK(27.0, 0.5, X("furious", 0.95, { mOpen: 0.3 })),
  FK(27.8, 0.6, X("angry", 0.65)),
  FK(29.0, 0.8, X("suspicious", 0.8, { lookX: 0.5, headTilt: 0.05 })),
  FK(31.4, 0.35, X("puzzled", 0.9)),
  FK(32.35, 0.3, X("shock", 0.55)),
  FK(33.6, 0.7, X("shock", 0.9)),
  FK(35.12, 0.1, X("takeJaw", 1)),
];
const buyerBlinkX = [9.4, 11.45, 13.95, 20.5, 22.9, 35.4, 37.5];

const buyerHands: { L: HKey[]; R: HKey[] } = {
  L: [
    { t: 0, v: hk(1, { x: -54, y: 98, curl: 1, thumb: 0 }) },
    { t: 3.6, d: 0.35, v: hk(1, { x: -54, y: 98, curl: 1, thumb: 0 }) },
    { t: 4.1, d: 0.45, v: hk(1, { x: -70, y: -34, curl: 0.95, point: 1, thumb: 0.2, spread: 0 }) },
    { t: 5.4, d: 0.4, v: hk(1, { x: -70, y: -34, curl: 0.95, point: 1 }) },
    { t: 5.45, d: 0.001, v: ZERO },
    // ask: point at the egg trays on "ডিম"
    { t: 7.2, d: 0.4, v: hk(0.0, {}) },
    { t: 7.55, d: 0.3, v: hk(1, { x: 130, y: 70, curl: 0.95, point: 1, thumb: 0.3 }) },
    { t: 8.2, d: 0.3, v: hk(1, { x: 130, y: 70, curl: 0.95, point: 1 }) },
    { t: 8.9, d: 0.5, v: hk(0.6, { x: 20, y: 150, curl: 0.5 }) },
    // shock: hands freeze mid-air then drop
    { t: 9.2, d: 0.12, v: hk(1, { x: 64, y: 10, curl: 0, spread: 1, thumb: 0.6 }) },
    { t: 9.8, d: 0.2, v: hk(1, { x: 64, y: 10, curl: 0, spread: 1, thumb: 0.6 }) },
    // greedy rubbing
    { t: 10.5, d: 0.45, v: hk(1, { x: 92, y: 78, curl: 0.45, spread: 0.2, thumb: 0.3 }) },
    { t: 13.6, d: 0.2, v: hk(1, { x: 92, y: 78, curl: 0.45, spread: 0.2 }) },
    { t: 13.95, d: 0.3, v: hk(1, { x: 62, y: 96, curl: 1, thumb: 0 }) },
    { t: 14.25, d: 0.3, v: ZERO },
    { t: 17.55, d: 0.3, v: ZERO },
    // pleading palms: how MANY eggs?
    { t: 18.2, d: 0.35, v: hk(1, { x: 120, y: 40, curl: 0, spread: 1, thumb: 0.6, rot: -0.2 }) },
    { t: 19.5, d: 0.3, v: hk(1, { x: 120, y: 40, curl: 0, spread: 1, thumb: 0.6, rot: -0.2 }) },
    { t: 20.2, d: 0.35, v: hk(1, { x: 24, y: 130, curl: 0.7, thumb: 0 }) },
    { t: 21.1, d: 0.5, v: hk(1, { x: 48, y: 108, curl: 1, thumb: 0 }) },
    // SLAM #1
    { t: 22.0, d: 0.3, v: hk(1, { x: 70, y: -92, curl: 1, thumb: 0 }) },
    { t: EV.slam1, d: 0.12, v: hk(1, { x: 110, y: ctop(BUYER, 0.2, 14), curl: 1, thumb: 0 }) },
    { t: 22.85, d: 0.2, v: hk(1, { x: 110, y: ctop(BUYER, 0.2, 14), curl: 1 }) },
    // show five fingers
    { t: 23.45, d: 0.35, v: hk(1, { x: 120, y: -46, curl: 0, spread: 1, thumb: 1, rot: -0.1 }) },
    { t: 24.5, d: 0.3, v: hk(1, { x: 120, y: -46, curl: 0, spread: 1, thumb: 1 }) },
    // jab at SK2
    { t: 24.85, d: 0.25, v: hk(1, { x: 190, y: -14, curl: 0.95, point: 1, thumb: 0.3 }) },
    { t: 25.4, d: 0.2, v: hk(1, { x: 196, y: -20, curl: 0.95, point: 1 }) },
    { t: 25.9, d: 0.3, v: hk(1, { x: 70, y: -92, curl: 1 }) },
    // SLAM #2 on "সোনার"
    { t: EV.slam2, d: 0.1, v: hk(1, { x: 110, y: ctop(BUYER, 0.2, 14), curl: 1 }) },
    { t: 26.55, d: 0.2, v: hk(1, { x: 112, y: ctop(BUYER, 0.2, 14), curl: 1 }) },
    { t: 26.85, d: 0.3, v: hk(1, { x: 150, y: 20, curl: 0.95, point: 1 }) },
    { t: 27.4, d: 0.3, v: hk(1, { x: 150, y: 20, curl: 0.95, point: 1 }) },
    { t: 27.9, d: 0.6, v: hk(1, { x: 40, y: 130, curl: 1 }) },
    { t: 29.5, d: 0.6, v: hk(1, { x: 56, y: 116, curl: 1 }) },
    { t: 34.6, d: 0.9, v: hk(1, { x: 36, y: 130, curl: 0.7 }) },
    { t: 35.2, d: 0.12, v: hk(1, { x: 70, y: -100, curl: 0, spread: 1, thumb: 0.8 }) },
    { t: 39.5, d: 4, v: hk(1, { x: 70, y: -100, curl: 0, spread: 1, thumb: 0.8 }) },
  ],
  R: [
    { t: 0, v: hk(1, { x: 66, y: -78, curl: 0.9, thumb: 0.5 }) },
    { t: 5.4, d: 0.3, v: hk(1, { x: 66, y: -78, curl: 0.9, thumb: 0.5 }) },
    { t: 5.45, d: 0.001, v: ZERO },
    { t: 9.2, d: 0.12, v: hk(1, { x: 50, y: 22, curl: 0, spread: 1, thumb: 0.6 }) },
    { t: 9.8, d: 0.2, v: hk(1, { x: 50, y: 22, curl: 0, spread: 1 }) },
    { t: 10.5, d: 0.45, v: hk(1, { x: 80, y: 70, curl: 0.45, spread: 0.2 }) },
    { t: 13.6, d: 0.2, v: hk(1, { x: 80, y: 70, curl: 0.45 }) },
    { t: 13.95, d: 0.3, v: hk(1, { x: 50, y: 100, curl: 1, thumb: 0 }) },
    { t: 14.25, d: 0.3, v: ZERO },
    { t: 17.55, d: 0.3, v: ZERO },
    { t: 18.2, d: 0.35, v: hk(1, { x: 110, y: 46, curl: 0, spread: 1, thumb: 0.6, rot: -0.15 }) },
    { t: 19.5, d: 0.3, v: hk(1, { x: 110, y: 46, curl: 0, spread: 1 }) },
    { t: 20.4, d: 0.4, v: hk(1, { x: 10, y: 140, curl: 1 }) },
    { t: 22.2, d: 0.4, v: hk(1, { x: 80, y: 80, curl: 1 }) },
    // points BACK at the first shop (-x)
    { t: 22.95, d: 0.3, v: hk(1, { x: -170, y: -6, curl: 0.95, point: 1, thumb: 0.3, eb: 1 }) },
    { t: 24.4, d: 0.3, v: hk(1, { x: -170, y: -6, curl: 0.95, point: 1 }) },
    { t: 25.2, d: 0.35, v: hk(1, { x: 60, y: 100, curl: 1 }) },
    { t: 26.15, d: 0.2, v: hk(1, { x: 100, y: ctop(BUYER, 0.2, 16) + 4, curl: 1 }) },
    { t: 26.6, d: 0.25, v: hk(1, { x: 100, y: ctop(BUYER, 0.2, 16) + 4, curl: 1 }) },
    { t: 27.0, d: 0.3, v: hk(1, { x: 110, y: 54, curl: 0, spread: 1, thumb: 0.6, rot: 0.3 }) },
    { t: 28.0, d: 0.7, v: hk(1, { x: 20, y: 138, curl: 0.9 }) },
    { t: 35.2, d: 0.12, v: hk(1, { x: 56, y: -92, curl: 0, spread: 1, thumb: 0.8 }) },
    { t: 39.5, d: 4, v: hk(1, { x: 56, y: -92, curl: 0, spread: 1, thumb: 0.8 }) },
  ],
};
const buyerLeanKeys = [
  [0, 0], [6.9, 0], [7.3, 0.11], [8.3, 0.03], [9.1, -0.1], [9.8, 0.02], [11.5, 0.1], [12.6, 0.12], [13.8, -0.05],
  [17.4, 0], [19.0, 0.04], [20.1, -0.08], [21.4, 0.02], [22.1, 0.2], [22.6, 0.12], [24.8, 0.14], [26.0, 0.22], [26.5, 0.12], [27.1, 0.2], [27.7, 0.05],
  [35.08, 0.0], [35.2, -0.3], [35.75, -0.06],
];

export function buyerState(t: number, line: Line | null): Actor {
  const hook = t < 5.45;
  const tf = t < 35.9 ? t : 35.9 + (t - 35.9) * 0.03; // freeze frame
  const x = buyerX(tf);
  const dxdt = (buyerX(tf + 0.02) - buyerX(tf - 0.02)) / 0.04;
  const speed = Math.abs(dxdt);
  const wi = wind(t);
  const view = hook ? "front" : "side";
  const idle = idleLoco(tf, 1, hook ? "front" : "side", 0);
  const gait = tf < 10 ? WALK : STRUT;
  const ref = tf < 10 ? 290 : 700;
  const ph = ((x - ref) * gait.duty) / (2 * gait.S);
  const walk = gaitPose(ph, gait, 1, tf);
  const w = sstep(speed / 45);
  let loco: Loco = blendLoco(idle, walk, w);
  const lean = track(buyerLeanKeys, tf);
  const shout = tf > 21.5 && tf < 27.3 ? 1 : 0;
  const bounce = shout ? Math.abs(Math.sin(tf * 8.6)) * 6 : 0;
  loco = { ...loco, lean: loco.lean + lean, h: loco.h - bounce };
  // authored gestures
  let hL = handAt(buyerHands.L, tf, loco.hL);
  let hR = handAt(buyerHands.R, tf, loco.hR);
  // rubbing hands jitter (greed)
  if (tf > 10.6 && tf < 13.7) {
    const j = Math.sin(tf * 17) * 6;
    hL = { ...hL, x: hL.x + j, y: hL.y + Math.cos(tf * 17) * 3 };
    hR = { ...hR, x: hR.x - j, y: hR.y - Math.cos(tf * 17) * 3 };
  }
  // finger jab
  if (tf > 24.9 && tf < 25.9) hL = { ...hL, x: hL.x + Math.sin(tf * 22) * 9 };
  // trembling fists
  if (tf > 21.2 && tf < 22.0) hR = { ...hR, x: hR.x + Math.sin(tf * 40) * 1.5 };
  const foot = { fL: loco.fL, fR: loco.fR };
  const pose = basePose(x + (w < 0.5 ? idle.dx : 0), G, 1, view, { ...loco, hL, hR });
  pose.fL = foot.fL;
  pose.fR = foot.fR;
  pose.breathe = Math.sin(t * 2.2) * 0.5 + 0.5 + (shout ? 0.8 : 0);
  // hop back in shock (airborne arc, legs tucked), landing squash
  if (t >= 35.1 && t < 35.78) {
    const s = (t - 35.1) / 0.68;
    pose.lift = Math.sin(Math.PI * clamp(s)) * 120;
    const tuck = Math.sin(Math.PI * clamp(s * 1.05));
    pose.fL = { x: 40 + tuck * 36, y: -ANK - tuck * 70, a: 0.4 };
    pose.fR = { x: -10 + tuck * 50, y: -ANK - tuck * 55, a: 0.5 };
    pose.h = idle.h - 4;
  } else if (t >= 35.78 && t < 36.1) {
    const s = (t - 35.78) / 0.32;
    pose.h = idle.h - 60 * Math.sin(Math.PI * clamp(s)) * (1 - s * 0.4);
    pose.lean = 0.1 * Math.sin(Math.PI * s) - 0.04;
  }
  if (hook) {
    pose.headTilt = -0.03 + Math.sin(t * 0.9) * 0.025;
  }
  // face
  let f = faceAt(buyerFace, tf);
  // eye line: look at whoever is speaking; away when thinking
  const sp = line;
  if (!hook) {
    let lx = 0.5;
    if (tf > 11.5 && tf < 14) lx = -0.3; // thinking: eyes drift up/away
    if (sp && sp.who === "sk1") lx = 0.55;
    f = { ...f, lookX: f.lookX + lx * 0.6, lookY: f.lookY + (tf > 11.6 && tf < 13.9 ? -0.5 : 0) };
  }
  if (tf > 14 && tf < 17.4) f = { ...f, headTilt: f.headTilt - 0.05 }; // chin up, proud
  // thinking: silent mouth shapes, nostrils, lip curl while planning
  if (tf > 12.6 && tf < 14.2) f = { ...f, smile: f.smile + Math.sin(tf * 6) * 0.1 };
  // heavy breathing during rage
  if (shout) f = { ...f, flare: Math.min(1, f.flare + 0.2 * Math.sin(tf * 7)) };
  // tears of rage (suppressed) none; sweat builds in shock
  if (tf > 33 && tf < 35.12) f = { ...f, sweat: f.sweat + (tf - 33) * 0.2 };
  if (t > 35.1) f = { ...f, sweat: 1, pale: 1 };
  f = lipsync(f, line, "buyer", tf);
  if (hook) f = { ...f, yaw: 0 };
  // tremble on the shock freeze
  if (t > 36) f = { ...f, mOpen: f.mOpen + Math.sin(t * 40) * 0.015 };
  const vx = dxdt;
  const sec: Sec = {
    tuft: spring((u) => -(buyerX(Math.max(u, 0)) - buyerX(Math.max(u - 0.03, 0))) / 0.03 / 1800 - wi * 0.1, tf, 16, 0.22),
    bag: spring((u) => -(buyerX(Math.max(u, 0)) - buyerX(Math.max(u - 0.03, 0))) / 0.03 / 900 + (lean * 0.8), tf, 11, 0.2),
    scarf: 0,
    hem: 0,
    wind: wi,
  };
  void vx;
  const a: Actor = {
    d: BUYER, pose, face: f, blink: 0, sec, seed: 1, shades: 0,
  };
  if (hook) a.propR = eggProp(2.5, Math.sin(t * 1.1) * 0.35, t);
  a.blink = blinkAt(t, 3.7, buyerBlinkX);
  return a;
}

// ────────────────────── SHOPKEEPER 1 (cheerful) ──────────────────────
const sk1Face: FKey[] = [
  FK(0, 0.1, X("hum", 0.8)),
  FK(5.5, 0.4, X("smile", 0.7)),
  FK(6.3, 0.35, X("smile", 0.9)),
  FK(8.0, 0.3, X("smile", 0.7)),
  FK(8.7, 0.25, X("grin", 1)),
  FK(9.6, 0.25, X("joy", 0.8)),
  FK(10.45, 0.12, X("wink", 1)),
  FK(10.95, 0.15, X("grin", 1)),
  FK(11.4, 0.35, X("smile", 0.8)),
  FK(12.1, 0.4, X("puzzled", 0.8)),
  FK(13.2, 0.3, X("puzzled", 0.6, { lookX: -0.7 })),
  FK(14.4, 0.4, X("smile", 0.5)),
  FK(22.2, 0.15, X("gasp", 0.6)),
  FK(24.0, 0.6, X("smile", 0.4)),
  FK(35.2, 0.2, X("laugh", 0.9)),
];
const sk1Hands: { L: HKey[]; R: HKey[] } = {
  L: [
    { t: 0, v: hk(1, { x: 78, y: ctop(SK1, 0.02), curl: 0.55 }) },
    { t: 6.2, d: 0.5, v: hk(1, { x: 70, y: ctop(SK1, 0.02), curl: 0.55 }) },
    { t: 8.6, d: 0.4, v: hk(1, { x: 70, y: ctop(SK1, 0.02), curl: 0.55 }) },
    { t: 9.0, d: 0.3, v: hk(1, { x: 124, y: 50, curl: 0, spread: 1, thumb: 0.5, rot: -0.3 }) },
    { t: 9.55, d: 0.25, v: hk(1, { x: 100, y: 30, curl: 0.2, spread: 1, thumb: 1, rot: -0.2 }) },
    { t: 10.2, d: 0.3, v: hk(1, { x: 128, y: 4, curl: 1, thumb: 1, rot: -0.35 }) },
    { t: 11.2, d: 0.3, v: hk(1, { x: 128, y: 4, curl: 1, thumb: 1, rot: -0.35 }) },
    { t: 11.8, d: 0.5, v: hk(1, { x: 70, y: ctop(SK1, 0.02), curl: 0.55 }) },
    // scratches head, confused
    { t: 12.5, d: 0.4, v: hk(1, { x: 36, y: -118, curl: 0.2, spread: 0.6, eb: 1 }) },
    { t: 13.7, d: 0.3, v: hk(1, { x: 36, y: -118, curl: 0.2, spread: 0.6 }) },
    { t: 14.5, d: 0.5, v: hk(1, { x: 118, y: 56, curl: 0, spread: 1, thumb: 0.5, rot: -0.3 }) },
    { t: 16.0, d: 0.6, v: hk(1, { x: 70, y: ctop(SK1, 0.02), curl: 0.55 }) },
    { t: 39.5, v: hk(1, { x: 70, y: ctop(SK1, 0.02), curl: 0.55 }) },
  ],
  R: [
    { t: 0, v: hk(1, { x: 60, y: ctop(SK1, 0.02), curl: 0.5 }) },
    { t: 8.6, d: 0.4, v: hk(1, { x: 60, y: ctop(SK1, 0.02), curl: 0.5 }) },
    { t: 9.0, d: 0.3, v: hk(1, { x: 110, y: 58, curl: 0, spread: 1, thumb: 0.5, rot: 0.2 }) },
    { t: 10.9, d: 0.3, v: hk(1, { x: 110, y: 58, curl: 0, spread: 1, thumb: 0.5 }) },
    { t: 11.6, d: 0.5, v: hk(1, { x: 60, y: ctop(SK1, 0.02), curl: 0.5 }) },
    { t: 14.5, d: 0.5, v: hk(1, { x: 110, y: 58, curl: 0, spread: 1, thumb: 0.5, rot: 0.2 }) },
    { t: 16.0, d: 0.6, v: hk(1, { x: 60, y: ctop(SK1, 0.02), curl: 0.5 }) },
  ],
};
export function sk1State(t: number, line: Line | null): Actor {
  const idle = idleLoco(t, SK1.legScale, "side", 1.7);
  const arrange = t < 6.6 ? Math.sin(t * 5) * 4 : 0;
  let lean = 0.02 + (t < 6.6 ? 0.1 : 0) + (line?.who === "sk1" ? 0.03 + Math.sin(t * 6) * 0.01 : 0);
  if (t > 12 && t < 14.4) lean -= 0.03;
  // happy bounce while selling
  const bounce = line?.who === "sk1" ? Math.abs(Math.sin(t * 7)) * 5 : 0;
  const loco: Loco = { ...idle, lean: idle.lean + lean, h: idle.h - bounce };
  let hL = handAt(sk1Hands.L, t, loco.hL);
  let hR = handAt(sk1Hands.R, t, loco.hR);
  if (t < 6.6) {
    hL = { ...hL, x: hL.x + arrange, y: hL.y };
    hR = { ...hR, x: hR.x - arrange * 0.8 };
  }
  const pose = basePose(1060 + idle.dx, G, -1, "side", { ...loco, hL, hR });
  pose.breathe = Math.sin(t * 2.0 + 1) * 0.5 + 0.5;
  let f = faceAt(sk1Face, t);
  if (t < 6.4) f = { ...f, lookY: 0.7, lookX: 0.3 };
  else if (t < 14.4) f = { ...f, lookX: f.lookX + 0.55 };
  if (t < 5.4) f = { ...f, mOpen: Math.max(f.mOpen, 0.1 + 0.1 * Math.sin(t * 5)), round: 0.5 };
  f = lipsync(f, line, "sk1", t);
  const sec: Sec = { tuft: 0, bag: 0, scarf: 0, hem: 0, wind: 0 };
  return { d: SK1, pose, face: f, blink: blinkAt(t, 5.2, [8.5, 11.1]), sec, seed: 2, shades: 0 };
}

// ────────────────────── SHOPKEEPER 2 (dead-pan, paan-chewing) ──────────────────────
const sk2Face: FKey[] = [
  FK(0, 0.1, X("chew", 1)),
  FK(17.5, 0.3, X("chew", 1)),
  FK(19.7, 0.3, X("chew", 0.8)),
  FK(20.0, 0.1, X("deadpan", 1)),
  FK(20.8, 0.2, X("chew", 1)),
  FK(22.25, 0.05, X("shock", 0.3, { chew: 0.5 })), // micro-flinch on the slam
  FK(22.5, 0.2, X("chew", 1)),
  FK(26.15, 0.05, X("shock", 0.22, { chew: 0.5 })),
  FK(26.4, 0.2, X("chew", 0.9)),
  FK(27.45, 0.4, X("deadpan", 1)),
  FK(28.0, 0.3, X("deadpan", 1)),
  FK(35.0, 0.5, X("smug", 1)),
  FK(36.4, 0.5, X("smug", 1)),
];
const sk2Hands: { L: HKey[]; R: HKey[] } = {
  L: [
    { t: 0, v: hk(1, { x: 70, y: ctop(SK2, 0.02, 20), curl: 0.6 }) },
    { t: 27.7, d: 0.5, v: hk(1, { x: 80, y: ctop(SK2, 0.1, 20), curl: 0.6 }) },
    // slow philosophical finger on "ভদ্র ঘরের"
    { t: 29.4, d: 0.8, v: hk(1, { x: 70, y: -70, curl: 0.95, point: 1, thumb: 0.3, rot: -0.2 }) },
    { t: 30.5, d: 0.3, v: hk(1, { x: 70, y: -70, curl: 0.95, point: 1 }) },
    { t: 31.2, d: 0.6, v: hk(1, { x: 80, y: ctop(SK2, 0.1, 20), curl: 0.6 }) },
    { t: 33.3, d: 0.6, v: hk(1, { x: 80, y: ctop(SK2, 0.1, 20), curl: 0.6 }) },
    { t: 34.0, d: 0.5, v: hk(1, { x: 118, y: 50, curl: 0, spread: 1, thumb: 0.5, rot: -0.3 }) },
    { t: 35.3, d: 0.5, v: hk(1, { x: 80, y: ctop(SK2, 0.05, 20), curl: 0.6 }) },
    { t: 39.5, v: hk(1, { x: 80, y: ctop(SK2, 0.05, 20), curl: 0.6 }) },
  ],
  R: [
    { t: 0, v: hk(1, { x: 50, y: ctop(SK2, 0.02, 20), curl: 0.6 }) },
    { t: 35.7, d: 0.4, v: hk(1, { x: 50, y: ctop(SK2, 0.02, 20), curl: 0.6 }) },
    // pushes on the sunglasses
    { t: 36.15, d: 0.4, v: hk(1, { x: 44, y: -104, curl: 0.95, point: 1, thumb: 0.2 }) },
    { t: 36.7, d: 0.2, v: hk(1, { x: 44, y: -104, curl: 0.95, point: 1 }) },
    { t: 37.3, d: 0.5, v: hk(1, { x: 50, y: ctop(SK2, 0.02, 20), curl: 0.6 }) },
  ],
};
export function sk2State(t: number, line: Line | null): Actor {
  const idle = idleLoco(t, SK2.legScale, "side", 3.1);
  let lean = 0.02;
  lean += track([[0, 0], [21.4, 0], [22.3, -0.05], [22.9, 0], [26.2, -0.06], [26.9, 0], [27.6, 0.1], [28.5, 0.08], [34.8, 0.1], [36, 0.02]], t);
  const loco: Loco = { ...idle, lean: idle.lean + lean };
  const hL = handAt(sk2Hands.L, t, loco.hL);
  const hR = handAt(sk2Hands.R, t, loco.hR);
  const pose = basePose(2040 + idle.dx, G, -1, "side", { ...loco, hL, hR });
  pose.breathe = Math.sin(t * 1.5 + 2) * 0.5 + 0.5;
  let f = faceAt(sk2Face, t);
  // eye contact with the buyer; slow blinks as the scene gets tense
  f = { ...f, lookX: f.lookX + 0.55, headTilt: f.headTilt + (t > 28 && t < 35 ? 0.02 : 0) };
  if (t > 21.5 && t < 27.3) f = { ...f, eyeOpen: f.eyeOpen * 0.85, lookX: 0.55 };
  f = lipsync(f, line, "sk2", t, 0.3);
  const wi = wind(t);
  const sec: Sec = { tuft: 0, bag: 0, scarf: -(0.14 + wi * 0.3) + Math.sin(t * 3.3) * 0.05 * wi, hem: 0, wind: wi };
  const shades = t > 36.3 ? sstep((t - 36.3) / 0.28) : 0;
  const blinkX = [20.7, 27.4, 35.2];
  // slow, long blinks in the tense stretch
  let bl = blinkAt(t, 8.8, blinkX);
  if (t > 28 && t < 35) bl = Math.max(bl, 0);
  return { d: SK2, pose, face: f, blink: bl, sec, seed: 3, shades };
}

// ────────────────────── CAMERA ──────────────────────
const camKeys: PKey<{ cx: number; cy: number; zoom: number }>[] = [
  { t: 0, v: { cx: 560, cy: 800, zoom: 3.0 } },
  { t: 0.5, d: 0.5, v: { cx: 560, cy: 800, zoom: 2.3 } },
  { t: 5.4, d: 4.9, v: { cx: 560, cy: 805, zoom: 2.55 } },
  { t: 5.45, d: 0.001, v: { cx: 450, cy: 960, zoom: 1.05 } },
  { t: 6.9, d: 1.45, v: { cx: 850, cy: 1010, zoom: 1.2 } },
  { t: 7.0, d: 0.1, v: { cx: 860, cy: 1010, zoom: 1.32 } },
  { t: 8.6, d: 1.6, v: { cx: 840, cy: 1010, zoom: 1.4 } },
  { t: 8.65, d: 0.001, v: { cx: 1010, cy: 1010, zoom: 1.45 } },
  { t: 11.3, d: 2.6, v: { cx: 1030, cy: 1000, zoom: 1.6 } },
  { t: 11.35, d: 0.001, v: { cx: 735, cy: 880, zoom: 2.0 } },
  { t: 14.3, d: 2.9, v: { cx: 745, cy: 875, zoom: 2.35 } },
  { t: 14.35, d: 0.001, v: { cx: 1030, cy: 1000, zoom: 1.15 } },
  { t: 17.4, d: 3, v: { cx: 1990, cy: 1000, zoom: 1.15 } },
  { t: 17.5, d: 0.001, v: { cx: 1880, cy: 1000, zoom: 1.3 } },
  { t: 19.6, d: 2.1, v: { cx: 1890, cy: 1000, zoom: 1.4 } },
  { t: 19.65, d: 0.001, v: { cx: 2030, cy: 950, zoom: 2.0 } },
  { t: 20.55, d: 0.9, v: { cx: 2030, cy: 950, zoom: 2.15 } },
  { t: 20.6, d: 0.001, v: { cx: 1745, cy: 870, zoom: 2.3 } },
  { t: 21.4, d: 0.8, v: { cx: 1745, cy: 870, zoom: 2.5 } },
  { t: 21.45, d: 0.001, v: { cx: 1880, cy: 1000, zoom: 1.25 } },
  { t: 22.28, d: 0.8, v: { cx: 1880, cy: 1000, zoom: 1.28 } },
  { t: 22.35, d: 0.05, v: { cx: 1860, cy: 990, zoom: 1.42 } },
  { t: 22.9, d: 0.5, v: { cx: 1880, cy: 1000, zoom: 1.3 } },
  { t: 26.12, d: 3.2, v: { cx: 1880, cy: 1000, zoom: 1.36 } },
  { t: 26.2, d: 0.05, v: { cx: 1860, cy: 990, zoom: 1.5 } },
  { t: 26.8, d: 0.6, v: { cx: 1880, cy: 1000, zoom: 1.4 } },
  { t: 27.25, d: 0.45, v: { cx: 1890, cy: 1000, zoom: 1.45 } },
  // whip zoom to the shopkeeper's face
  { t: 27.6, d: 0.3, v: { cx: 1872, cy: 905, zoom: 1.72 } },
  { t: 34.95, d: 7.3, v: { cx: 1900, cy: 885, zoom: 2.0 } },
  { t: 35.05, d: 0.001, v: { cx: 1700, cy: 800, zoom: 2.9 } },
  { t: 36.3, d: 1.2, v: { cx: 1695, cy: 800, zoom: 3.15 } },
  { t: 36.35, d: 0.45, v: { cx: 1880, cy: 1010, zoom: 1.55 } },
  { t: 39.5, d: 3.1, v: { cx: 1880, cy: 1000, zoom: 1.68 } },
];

export function camAt(t: number): Cam {
  const k = poseAt(camKeys, t);
  let cx = k.cx;
  const bx = buyerX(t);
  if (t >= 5.45 && t < 6.95) cx = bx + 150;
  if (t >= 14.35 && t < 17.5) cx = bx + 330;
  const sh1 = Math.exp(-Math.max(0, t - EV.slam1) * 6) * (t >= EV.slam1 ? 1 : 0);
  const sh2 = Math.exp(-Math.max(0, t - EV.slam2) * 6) * (t >= EV.slam2 ? 1 : 0);
  const sh3 = Math.exp(-Math.max(0, t - 35.1) * 5) * (t >= 35.1 ? 1 : 0);
  const amp = sh1 * 14 + sh2 * 16 + sh3 * 20;
  const sx = Math.sin(t * 90) * amp;
  const sy = Math.cos(t * 77) * amp * 0.8;
  // handheld breath
  return { cx: cx + wob(t, 2) * 1.5, cy: k.cy + wob(t, 5) * 1.2, zoom: k.zoom, sx, sy, rot: Math.sin(t * 61) * amp * 0.0004 };
}

export function frame(t: number): Frame {
  const line = activeLine(t);
  const cam = camAt(t);
  const buyer = buyerState(t, line);
  const sk1 = sk1State(t, line);
  const sk2 = sk2State(t, line);
  const hp = buyer.pose;
  const head: [number, number] = [hp.x + 40 * hp.facing, G - 640];
  const flash = t > 35.1 && t < 35.4 ? 1 - (t - 35.1) / 0.3 : 0;
  const speedA = Math.max(t >= EV.slam1 && t < EV.slam1 + 0.3 ? 1 - (t - EV.slam1) / 0.3 : 0, t >= EV.slam2 && t < EV.slam2 + 0.3 ? 1 - (t - EV.slam2) / 0.3 : 0, t >= 35.1 && t < 35.5 ? 1 - (t - 35.1) / 0.4 : 0);
  const fade = t > DURATION - 0.8 ? (t - (DURATION - 0.8)) / 0.8 : t < 0.15 ? 1 - t / 0.15 : 0;
  const thought = t > 11.5 && t < 14.5 ? sstep((t - 11.5) / 0.3) * sstep((14.5 - t) / 0.3) : 0;
  const freeze = t > 35.9 ? 1 : 0;
  void lerp;
  void hash;
  void HAND;
  return { t, cam, buyer, sk1, sk2, speaker: line, thought, buyerHead: head, freeze, flash, speed: speedA, fade, beat: "" };
}
