import { RAFI, TANVIR, WAITER, CharDef, P } from "./character";
import { SfxEvent } from "./audio";
import { ExprKey, Phrase } from "./face";
import { drawSubtitle, fitText, glitch, memeCard, speedLines, trollFace, vignette } from "./fx";
import {
  Actor, G, Gest, customSeg, idlePose, jumpPose, idleSeg, jointWorld, renderActor, sitSeg, track, walkSeg, withGestures, Seg,
} from "./motion";
import { Cam, bucket, chilli, txt } from "./props";
import {
  DES, antSwarm, desertBack, desertBlender, desertFront, dinerBack, dinerChairs, dinerLamp, dinerTable, streetBack,
  streetFront, voidBack,
} from "./scenes";
import { OUTLINE, TAU, clamp, ellipseP, hash, lerp, setLight, smooth } from "./util";

export interface Episode {
  id: string;
  title: string;
  duration: number;
  phrases: Phrase[];
  sfx: SfxEvent[];
  render: (ctx: CanvasRenderingContext2D, t: number) => void;
  /** scenes for the progress strip */
  marks: { t: number; label: string }[];
}

const S = 1.45;
const smoothstep = smooth;

function shakeAt(t: number, hits: [number, number][]) {
  let a = 0;
  for (const [te, amp] of hits) if (t >= te) a += amp * Math.exp(-(t - te) * 7);
  return a;
}

function applyCam(ctx: CanvasRenderingContext2D, c: Cam, t: number, hits: [number, number][]) {
  const sh = shakeAt(t, hits) + c.shake;
  const sx = (hash(Math.floor(t * 30)) - 0.5) * 2 * sh;
  const sy = (hash(Math.floor(t * 30) + 77) - 0.5) * 2 * sh;
  ctx.translate(540, 960);
  ctx.scale(c.zoom, c.zoom);
  ctx.translate(-c.x + sx, -c.y + sy);
}
const rel = (c: Cam): Cam => ({ ...c, x: c.x - 540, y: c.y - 960 });
const camMix = (a: Cam, b: Cam, k: number): Cam => ({
  x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), zoom: lerp(a.zoom, b.zoom, k), shake: 0,
});

// ------------------------------------------------------------------------------------------------
// voice + subtitles
// ------------------------------------------------------------------------------------------------
export const PHRASES: Phrase[] = [
  { id: "p1", who: "rafi", text: "একটু মন দিয়ে শোন কুত্তার বাচ্চা!", t0: 0.3, t1: 2.2, hl: ["কুত্তার", "বাচ্চা"], amp: 1.25, pitch: 0.7 },
  { id: "p2", who: "rafi", text: "ধর, তুই পৃথিবীর সমস্ত বিষাক্ত নাগা মরিচ আর কাঁচা লঙ্কা একাই কিনে নিলি!", t0: 2.2, t1: 6.4, hl: ["নাগা", "মরিচ", "কাঁচা", "লঙ্কা", "বিষাক্ত"], amp: 1.1, pitch: 0.75 },
  { id: "p3", who: "rafi", text: "তারপর সেই কোটি কোটি নাগা মরিচ ব্লেন্ড করে পেস্ট বানিয়ে, সাহারা মরুভূমির সবচেয়ে বড় আর ধারালো কাঁটাওয়ালা ক্যাকটাসে ডলে ডলে মেখে দিলি!", t0: 6.4, t1: 12.6, hl: ["কোটি", "পেস্ট", "সাহারা", "ক্যাকটাসে", "ধারালো"], amp: 1.1, pitch: 0.75 },
  { id: "p4", who: "rafi", text: "পুরো ক্যাকটাসটা এখন বিষাক্ত, ছুঁচালো আর জ্বলন্ত আগুন!", t0: 12.6, t1: 16.0, hl: ["বিষাক্ত,", "ছুঁচালো", "জ্বলন্ত", "আগুন"], amp: 1.3, pitch: 0.7 },
  { id: "p5", who: "rafi", text: "এখন কোনো জামাকাপড় ছাড়া... ওই নাগা মরিচ মাখানো জ্বলন্ত ক্যাকটাসের ওপর যদি তোকে উল্টো করে বসিয়ে লাখ খানেক লাল পিঁপড়া ছেড়ে দেওয়া হয়...", t0: 16.4, t1: 24.2, hl: ["জামাকাপড়", "উল্টো", "লাল", "পিঁপড়া", "জ্বলন্ত"], amp: 0.8, pitch: 0.5, rate: 0.95 },
  { id: "p6", who: "rafi", text: "তোর শরীরে যে আগুনের মতো জ্বালা হবে না রে শুয়োরের বাচ্চা...", t0: 24.6, t1: 27.8, hl: ["আগুনের", "জ্বালা", "শুয়োরের", "বাচ্চা"], amp: 1.0, pitch: 0.65 },
  { id: "p7", who: "rafi", text: "তার থেকেও বেশি জ্বালা পোড়ে তখন—যখন তুই হোটেলে খেয়ে বলিস,", t0: 27.8, t1: 30.6, hl: ["বেশি", "জ্বালা", "হোটেলে"], amp: 1.0, pitch: 0.75 },
  { id: "p8", who: "tanvir", text: "'দোস্ত আজকে তুই বিলটা দে, বাসায় গিয়ে বিকাশ করতেছি!'", t0: 30.7, t1: 33.0, hl: ["বিলটা", "বিকাশ", "দোস্ত"], amp: 0.95, pitch: 1.45 },
  { id: "p9", who: "rafi", text: "শালা ফকিরের বাচ্চা, কমেন্টে আয়... আজকে তোর বাঁশ কনফার্ম!", t0: 34.6, t1: 37.6, hl: ["ফকিরের", "কমেন্টে", "বাঁশ", "কনফার্ম"], amp: 1.35, pitch: 0.7 },
];

// ------------------------------------------------------------------------------------------------
// heartbeat (accelerates through the twist)
// ------------------------------------------------------------------------------------------------
const HB: number[] = [];
{
  let tt = 16.5;
  while (tt < 24.3) {
    HB.push(tt);
    tt += lerp(0.95, 0.5, clamp((tt - 16.5) / 7.8, 0, 1));
  }
}
const beatAt = (t: number) => {
  let b = 0;
  for (const h of HB) if (t >= h) b = Math.max(b, Math.exp(-(t - h) * 9));
  return b;
};

// ------------------------------------------------------------------------------------------------
// expressions (continuous across cuts — one key list per character for the whole episode)
// ------------------------------------------------------------------------------------------------
const RAFI_EX: ExprKey[] = [
  { t: 0, e: "angry", i: 0.75, ramp: 0.2 },
  { t: 1.2, e: "furious", i: 0.85, ramp: 0.18 },
  { t: 2.4, e: "determined", i: 0.8, ramp: 0.4 },
  { t: 3.3, e: "cunning", i: 0.65, ramp: 0.4 },
  { t: 5.5, e: "smug", i: 0.9, ramp: 0.4 },
  { t: 6.4, e: "cunning", i: 0.9, ramp: 0.25, and: ["joy", 0.3] },
  { t: 9.5, e: "pain", i: 0.4, ramp: 0.3, and: ["determined", 0.5] },
  { t: 10.8, e: "determined", i: 0.9, ramp: 0.3 },
  { t: 12.6, e: "cunning", i: 1.1, ramp: 0.3, and: ["laugh", 0.45] },
  { t: 14.9, e: "smug", i: 1, ramp: 0.4 },
  { t: 16.2, e: "savage", i: 1, ramp: 0.15 },
  { t: 19.5, e: "contempt", i: 0.9, ramp: 0.6, and: ["savage", 0.5] },
  { t: 22.2, e: "cunning", i: 1.15, ramp: 0.7 },
  { t: 24.4, e: "angry", i: 0.55, ramp: 0.3 },
  { t: 25.6, e: "savage", i: 1, ramp: 0.5 },
  { t: 28.0, e: "contempt", i: 0.9, ramp: 0.4 },
  { t: 30.6, e: "suspicious", i: 0.55, ramp: 0.2 },
  { t: 32.1, e: "shocked", i: 0.85, ramp: 0.12 },
  { t: 32.7, e: "disgust", i: 0.8, ramp: 0.25 },
  { t: 33.2, e: "sad", i: 0.95, ramp: 0.35, and: ["shame", 0.3] },
  { t: 34.5, e: "furious", i: 1.1, ramp: 0.3 },
  { t: 36.5, e: "cunning", i: 0.95, ramp: 0.4, and: ["smug", 0.5] },
];
const TANVIR_EX: ExprKey[] = [
  { t: 0, e: "joy", i: 0.55, ramp: 0.3 },
  { t: 1.25, e: "shocked", i: 0.65, ramp: 0.12 },
  { t: 1.55, e: "sad", i: 0.55, ramp: 0.15 }, // micro: hurt flashes before he reacts
  { t: 1.85, e: "angry", i: 0.5, ramp: 0.2 },
  { t: 2.4, e: "confused", i: 0.9, ramp: 0.35 },
  { t: 5.0, e: "scared", i: 0.55, ramp: 0.5 },
  { t: 6.4, e: "scared", i: 0.7, ramp: 0.3 },
  { t: 8.0, e: "confused", i: 0.7, ramp: 0.4, and: ["scared", 0.3] },
  { t: 10.8, e: "scared", i: 0.9, ramp: 0.4 },
  { t: 12.7, e: "terrified", i: 0.85, ramp: 0.25 },
  { t: 14.6, e: "terrified", i: 1.05, ramp: 0.5 },
  { t: 16.2, e: "scared", i: 0.8, ramp: 0.2 },
  { t: 17.9, e: "shame", i: 0.75, ramp: 0.4, and: ["scared", 0.3] },
  { t: 19.7, e: "terrified", i: 0.95, ramp: 0.4 },
  { t: 22.0, e: "pain", i: 0.85, ramp: 0.4, and: ["terrified", 0.6] },
  { t: 23.2, e: "take", i: 1.15, ramp: 0.22 },
  { t: 24.3, e: "cry", i: 0.55, ramp: 0.25, and: ["shame", 0.3] },
  { t: 26.8, e: "scared", i: 0.5, ramp: 0.8 },
  { t: 27.9, e: "love", i: 0.5, ramp: 0.7, and: ["scared", 0.25] },
  { t: 29.85, e: "terrified", i: 0.85, ramp: 0.1 }, // micro-expression: real panic when the bill lands
  { t: 30.2, e: "suspicious", i: 0.8, ramp: 0.15, and: ["joy", 0.5] }, // forced smile
  { t: 32.2, e: "cunning", i: 0.7, ramp: 0.3 },
  { t: 33.4, e: "scared", i: 0.6, ramp: 0.4 },
  { t: 34.7, e: "terrified", i: 1.0, ramp: 0.3 },
];
const WAITER_EX: ExprKey[] = [{ t: 0, e: "joy", i: 0.4 }, { t: 30.3, e: "confused", i: 0.4, ramp: 0.4 }];

// ------------------------------------------------------------------------------------------------
// poses
// ------------------------------------------------------------------------------------------------
const GA = 1480;
const GD = 1620;

const rafiSegs: Seg[] = [
  walkSeg(0, 1.25, -140, 470, { y: GA, scale: S, mood: "angry" }),
  idleSeg(1.25, 6.4, 470, { y: GA, scale: S, yaw: 0, facing: 1, seed: 1 }),
  idleSeg(6.4, 9.5, 330, { y: GA, scale: S, yaw: 0.3, facing: 1, seed: 1, blend: 0 }),
  walkSeg(9.5, 10.7, 330, 520, {
    y: GA, scale: S, mood: "normal",
    extra: () => ({ shL: 0.45, elL: 0.7, handL: "grip", shR: 0.5, elR: 0.7, handR: "grip", lean: -0.08 }),
  }),
  idleSeg(10.7, 16.2, 520, { y: GA, scale: S, yaw: 0.35, facing: 1, seed: 1 }),
  idleSeg(16.2, 24.4, 540, { y: GA, scale: S, yaw: 0, facing: 1, seed: 1, blend: 0 }),
  sitSeg(24.4, 34.6, 230, { y: GD, scale: 1.5, yaw: 0.45, facing: 1, seed: 1, blend: 0 }),
  idleSeg(34.6, 40, 230, {
    y: GD, scale: 1.5, yaw: 0, facing: 1, seed: 1, blend: 0.7,
    extra: (lt) => ({ lean: 0.3 * (1 - smoothstep(lt / 0.7)) }),
  }),
];
const rafiG: Gest[] = [
  { t0: 1.25, t1: 2.95, fn: G.pointCam, inn: 0.12, out: 0.3 },
  { t0: 3.0, t1: 4.3, fn: G.count },
  { t0: 4.4, t1: 5.5, fn: G.explain },
  { t0: 5.6, t1: 6.4, fn: G.armsOut, out: 0.1 },
  { t0: 6.5, t1: 8.0, fn: G.armsOut },
  { t0: 8.0, t1: 9.4, fn: G.explain },
  {
    t0: 10.75, t1: 12.55,
    fn: (lt) => ({ shL: 1.5 + 0.55 * Math.sin(lt * 8), elL: 0.35, handL: "grip", lean: 0.14, shR: -0.3, elR: 0.3 }),
  },
  { t0: 12.7, t1: 14.7, fn: G.armsOut },
  { t0: 14.8, t1: 16.2, fn: G.rubHands },
  { t0: 24.8, t1: 26.5, fn: G.jab },
  { t0: 27.9, t1: 29.7, fn: G.explain },
  { t0: 33.0, t1: 34.5, fn: () => ({ lean: 0.24, headNod: 15, headTilt: 0.1, shL: 0.03, shR: -0.03, elL: 0.1, elR: 0.1, handL: "relax" }), inn: 0.4 },
  { t0: 34.9, t1: 37.8, fn: G.pointCam, inn: 0.25 },
];
const tanvirSegs: Seg[] = [
  sitSeg(0, 6.4, 880, { y: GA, scale: S, yaw: 0.35, facing: -1, seed: 2 }),
  idleSeg(6.4, 24.4, 930, {
    y: GA, scale: 1.3, yaw: 0.3, facing: -1, seed: 2, blend: 0,
    extra: (_lt, t) => (t > 12.7 ? { sway: Math.sin(t * 38) * 2.5 } : {}),
  }),
  sitSeg(24.4, 40, 800, { y: GD, scale: 1.5, yaw: 0.3, facing: -1, seed: 2, blend: 0 }),
];
const tanvirG: Gest[] = [
  { t0: 0.05, t1: 1.3, fn: G.eat, inn: 0.1 },
  { t0: 1.5, t1: 2.5, fn: G.handsUp },
  { t0: 5.0, t1: 6.4, fn: G.handsOnHead },
  { t0: 6.9, t1: 8.6, fn: G.handsUp },
  { t0: 13.0, t1: 16.2, fn: G.handsOnHead },
  { t0: 24.6, t1: 26.2, fn: G.coverChest },
  { t0: 30.0, t1: 30.8, fn: G.pat },
  { t0: 30.8, t1: 32.4, fn: G.rubNeck },
  { t0: 32.4, t1: 33.2, fn: G.holdOut },
  { t0: 34.7, t1: 36.8, fn: G.handsUp },
];
const waiterSegs: Seg[] = [
  walkSeg(28.5, 29.9, 1090, 660, { y: 1565, scale: 1.2, blend: 0 }),
  idleSeg(29.9, 31.0, 660, { y: 1565, scale: 1.2, yaw: 0.1, facing: -1, seed: 3 }),
  walkSeg(31.0, 31.9, 660, 1090, { y: 1565, scale: 1.2 }),
];
const waiterG: Gest[] = [{ t0: 29.95, t1: 30.6, fn: () => ({ shL: 1.0, elL: 0.5, handL: "open" }) }];

const mk = (id: string, def: CharDef, seed: number, expr: ExprKey[], pose: (t: number) => ReturnType<typeof P>, extra: Partial<Actor> = {}): Actor =>
  ({ id, def, seed, expr, pose, ...extra });

const rafiPose = withGestures(track(rafiSegs), rafiG);
const tanvirPose = withGestures(track(tanvirSegs), tanvirG);
const waiterPose = withGestures(track(waiterSegs), waiterG);

const rafi = mk("rafi", RAFI, 11, RAFI_EX, rafiPose, { hidden: (t) => t >= 16.2 && t < 24.4, blinks: [1.28, 6.5, 12.7, 22.3, 32.2, 33.3] });
const tanvir = mk("tanvir", TANVIR, 23, TANVIR_EX, tanvirPose, { hidden: (t) => t >= 16.2 && t < 24.4, blinks: [1.3, 1.6, 12.8, 29.9, 33.0] });
const waiter = mk("waiter", WAITER, 31, WAITER_EX, waiterPose, { hidden: (t) => t < 28.4 || t > 31.95 });

// scene C close-ups share expression timelines + identity (same face, same blink seed)
const rafiC = mk("rafi", RAFI, 11, RAFI_EX, (t) => P({ ...idlePose(t, 1), scale: 2.4, yaw: 0, facing: 1,
  ...(t > 21.2 && t < 22.8 ? G.count(t - 21.2) : {}) }), { bust: true, anchorHead: [540, 640], blinks: [17.5, 22.3] });
const tanvirC = mk("tanvir", TANVIR, 23, TANVIR_EX, (t) => {
  const base = idlePose(t, 2, { scale: 2.1, yaw: 0, facing: 1, sway: Math.sin(t * 30) * clamp((t - 19) / 3, 0, 2) });
  let ov: Partial<ReturnType<typeof P>> = {};
  if (t > 17.4 && t < 19.4) ov = G.coverChest();
  if (t > 22.0 && t < 23.3) ov = { shL: 1.6 + 0.8 * Math.sin(t * 22), shR: -1.6 - 0.8 * Math.sin(t * 22 + 1), elL: 0.4, elR: -0.4, handL: "open", handR: "open", lean: 0.05 * Math.sin(t * 30) };
  return { ...base, ...ov };
}, {
  bust: true, anchorHead: [540, 1340], blinks: [18.0, 21.4],
  ctxFx: (ctx, t) => {
    let a = 0;
    if (t >= 19.9 && t < 22.2) a = Math.PI * smoothstep((t - 19.9) / 1.1);
    else if (t >= 22.2) a = Math.PI * (1 - smoothstep((t - 22.2) / 0.7));
    ctx.translate(540, 1340); ctx.rotate(a); ctx.translate(-540, -1340);
  },
});

// ------------------------------------------------------------------------------------------------
// camera
// ------------------------------------------------------------------------------------------------
function cameraMain(t: number): Cam {
  if (t < 6.4) {
    const track0: Cam = { x: lerp(400, 520, smoothstep(t / 1.25)), y: 990, zoom: 1, shake: 0 };
    const punch: Cam = { x: 470, y: 1010, zoom: 1.75, shake: 0 };
    const medA: Cam = { x: 560, y: 1000, zoom: 1.12, shake: 0 };
    const medB: Cam = { x: 580, y: 1030, zoom: 1.24, shake: 0 };
    if (t < 1.25) return track0;
    if (t < 1.6) return camMix(track0, punch, smoothstep((t - 1.25) / 0.2));
    if (t < 2.3) return punch;
    if (t < 3.0) return camMix(punch, medA, smoothstep((t - 2.3) / 0.7));
    return camMix(medA, medB, smoothstep((t - 3.0) / 3.4));
  }
  if (t < 16.2) {
    const w: Cam = { x: 540, y: 980, zoom: 1, shake: 0 };
    if (t < 9.5) return camMix({ ...w, zoom: 0.96 }, w, smoothstep((t - 6.4) / 1.2));
    if (t < 12.5) return camMix(w, { x: 600, y: 1000, zoom: 1.08, shake: 0 }, smoothstep((t - 9.5) / 2.5));
    return camMix({ x: 600, y: 1000, zoom: 1.08, shake: 0 }, { x: 680, y: 1120, zoom: 1.32, shake: 0 }, smoothstep((t - 12.5) / 3.6));
  }
  if (t < 24.4) {
    const b = beatAt(t);
    return { x: 540, y: 960, zoom: 1 + 0.018 * b + (t - 16.2) * 0.004, shake: t > 22 && t < 24 ? 5 : 0 };
  }
  const wide: Cam = { x: 540, y: 1010, zoom: 1, shake: 0 };
  if (t < 33.0) return camMix(wide, { x: 560, y: 1060, zoom: 1.08, shake: 0 }, smoothstep((t - 24.4) / 8));
  if (t < 34.6) return camMix({ x: 560, y: 1060, zoom: 1.08, shake: 0 }, { x: 330, y: 1200, zoom: 1.4, shake: 0 }, smoothstep((t - 33.0) / 1.0));
  return camMix({ x: 330, y: 1200, zoom: 1.4, shake: 0 }, { x: 260, y: 1060, zoom: 1.55, shake: 0 }, smoothstep((t - 34.6) / 1.2));
}

const GRADE: Record<string, { col: string; amt: number }> = {
  A: { col: "#ffb36b", amt: 0.07 },
  B: { col: "#ff7a3d", amt: 0.12 },
  C: { col: "#ff4a2a", amt: 0.1 },
  D: { col: "#ffd08a", amt: 0.05 },
};

const STREET_EV = { scatterT: 1.3, signFallT: Infinity };
const DINER_EV = { doors: [[28.2, 29.0], [31.5, 32.3]] as [number, number][] };

// ------------------------------------------------------------------------------------------------
// render
// ------------------------------------------------------------------------------------------------
function renderMain(ctx: CanvasRenderingContext2D, t: number) {
  const scene = t < 6.4 ? "A" : t < 16.2 ? "B" : t < 24.4 ? "C" : "D";
  const cam = cameraMain(t);
  const grade = GRADE[scene];
  const hits: [number, number][] = [[1.25, 14], [12.6, 8], [16.2, 10], [23.25, 16], [30.45, 4], [34.6, 12]];

  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 1080, 1920);
  applyCam(ctx, cam, t, hits);
  const rc = rel(cam);

  if (scene === "A") {
    setLight(-0.6, -0.8);
    streetBack(ctx, t, rc, STREET_EV, grade);
    renderActor(ctx, tanvir, t, PHRASES, grade);
    renderActor(ctx, rafi, t, PHRASES, grade);
    streetFront(ctx, t, rc, STREET_EV);
    // chilli volley shoots from Rafi's hand and falls with gravity
    for (let k = 0; k < 6; k++) {
      const ts = 3.5 + k * 0.5;
      const lt = t - ts;
      if (lt < 0 || lt > 1.8) continue;
      const x = 560 + k * 38 + lt * (70 + k * 25);
      const y = 1080 - lt * 520 + 0.5 * 1100 * lt * lt;
      chilli(ctx, x, y, 0.9, lt * 6 + k, "#e1262d");
    }
    ctx.fillStyle = "rgba(255,170,60,0.06)";
    ctx.fillRect(-900, -900, 3200, 3600);
  } else if (scene === "B") {
    setLight(-0.55, -0.8);
    desertBack(ctx, t, rc);
    desertBlender(ctx, t);
    renderActor(ctx, tanvir, t, PHRASES, grade);
    renderActor(ctx, rafi, t, PHRASES, grade);
    // bucket carried in the hands while walking
    if (t > 9.5 && t < 10.75) {
      const p = rafiPose(t);
      const w = jointWorld(p, RAFI, "wrA");
      bucket(ctx, w[0] + 6, w[1] + 62, 1, t, 0);
    }
    desertFront(ctx, t, rc);
    // fire glow wash grows with the flames
    const f = clamp((t - 12.7) / 1.6, 0, 1);
    ctx.fillStyle = `rgba(255,80,20,${0.1 * f})`;
    ctx.fillRect(-900, -900, 3200, 3600);
  } else if (scene === "C") {
    setLight(-0.25, 0.95);
    voidBack(ctx, t, beatAt(t));
    renderActor(ctx, rafiC, t, PHRASES, grade);
    renderActor(ctx, tanvirC, t, PHRASES, grade);
    antSwarm(ctx, t, 21.0);
  } else {
    setLight(-0.12, -1);
    dinerBack(ctx, t, rc, DINER_EV, grade);
    dinerLamp(ctx, t);
    dinerChairs(ctx);
    renderActor(ctx, waiter, t, PHRASES, grade);
    renderActor(ctx, tanvir, t, PHRASES, grade);
    renderActor(ctx, rafi, t, PHRASES, grade);
    // the bill: in the waiter's hand → table → slid toward Rafi
    let bx = 700, by = 1432, show = false;
    if (t > 28.9 && t < 30.45) {
      const w = jointWorld(waiterPose(t), WAITER, "wrA");
      bx = w[0] + 20; by = w[1] + 30; show = true;
    } else if (t >= 30.45) {
      show = true;
      bx = 700;
      if (t > 32.4) bx = lerp(700, 540, 1 - Math.pow(1 - clamp((t - 32.4) / 0.7, 0, 1), 3));
      by = 1432;
    }
    dinerTable(ctx, t, bx, by, show, t > 30.0 && t < 31.8 ? 1 : 0);
  }
  ctx.restore();

  // ---------------- screen-space overlays ----------------
  const g = scene === "C" ? 0.35 : 0.18;
  vignette(ctx, g, scene === "C" ? "20,0,0" : "40,10,0");

  if (t >= 1.25 && t < 3.0) {
    const k = clamp((t - 1.25) / 0.12, 0, 1);
    speedLines(ctx, 540, 960, t, 0.5 * (1 - smoothstep((t - 1.25) / 1.4)));
    const sx = (hash(Math.floor(t * 40)) - 0.5) * 14, sy = (hash(Math.floor(t * 40) + 9) - 0.5) * 10;
    ctx.save();
    ctx.translate(540 + sx, 360 + sy);
    ctx.rotate(-0.04);
    ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
    fitText(ctx, "কান খুলে শোন", 0, -56, 120, 980, "#ff2a2a");
    fitText(ctx, "হারামজাদা!", 0, 66, 140, 980, "#ff2a2a");
    ctx.restore();
  }
  if (t >= 12.6 && t < 14.4) {
    ctx.save();
    ctx.translate(540, 280 + Math.sin(t * 30) * 4);
    fitText(ctx, "জ্বলন্ত আগুন!", 0, 0, 120, 960, "#ffd60a");
    ctx.restore();
  }
  // imagination whip A→B and hard cut flash B→C
  if (t > 5.9 && t < 6.9) {
    const a = t < 6.4 ? smoothstep((t - 5.9) / 0.5) : 1 - smoothstep((t - 6.4) / 0.5);
    ctx.fillStyle = `rgba(255,248,220,${a})`;
    ctx.fillRect(0, 0, 1080, 1920);
    if (t < 6.4) {
      ctx.strokeStyle = `rgba(255,170,60,${a})`; ctx.lineWidth = 14;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(540, 960, a * (300 + i * 260), 0, TAU); ctx.stroke(); }
    }
  }
  if (t >= 16.2 && t < 16.45) { ctx.fillStyle = `rgba(255,255,255,${1 - (t - 16.2) / 0.25})`; ctx.fillRect(0, 0, 1080, 1920); }
  if (t > 24.1 && t < 24.9) {
    const a = t < 24.4 ? smoothstep((t - 24.1) / 0.3) : 1 - smoothstep((t - 24.4) / 0.5);
    ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, 1080, 1920);
  }
  // scene C overlays
  if (scene === "C") {
    if (t > 16.2 && t < 19) {
      // 'slow-motion' scanlines
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      for (let y = (t * 40) % 8; y < 1920; y += 8) ctx.fillRect(0, y, 1080, 2);
    }
    const labels: [number, number, string, string][] = [
      [17.4, 19.4, "কোনো জামাকাপড় ছাড়া...", "#ffd60a"], [19.9, 22.2, "উল্টো করে বসিয়ে...", "#ff2a2a"], [21.2, 24.2, "লাখ খানেক লাল পিঁপড়া!", "#ff4d4d"],
    ];
    for (const [a, b, s, c] of labels) {
      if (t >= a && t < b) {
        const k = smoothstep((t - a) / 0.15);
        ctx.save(); ctx.translate(540, 1010); ctx.scale(k, k); ctx.rotate(Math.sin(t * 20) * 0.01);
        fitText(ctx, s, 0, 0, 66, 960, c);
        ctx.restore();
      }
    }
  }
  // scene D: meme cards for "Emotional Damage"
  if (t >= 33.0 && t < 34.7) {
    const lt = t - 33.0;
    const out = 1 - smoothstep((t - 34.4) / 0.3);
    ctx.save();
    ctx.globalAlpha = out;
    memeCard(ctx, 770, 400, 0.1, clamp(lt / 0.3, 0, 1), () => {
      ctx.fillStyle = "#ffe6a8"; ctx.fillRect(-300, -300, 600, 600);
      trollFace(ctx, 0, -10, 1.0);
      ctx.fillStyle = "#d6180f"; ctx.font = "900 44px sans-serif"; ctx.textAlign = "center";
      txt(ctx, "ইমোশনাল ড্যামেজ!", 0, 130, 38, "#d6180f", OUTLINE);
    });
    memeCard(ctx, 300, 470, -0.12, clamp((lt - 0.3) / 0.3, 0, 1), () => {
      ctx.fillStyle = "#1b1226"; ctx.fillRect(-300, -300, 600, 600);
      txt(ctx, "EMOTIONAL", 0, -50, 60, "#ffd60a", OUTLINE);
      txt(ctx, "DAMAGE", 0, 30, 76, "#ff2a2a", OUTLINE);
      // crying-laughing face
      ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(0, 112, 38, 0, TAU); ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke();
    }, 440, 330);
    memeCard(ctx, 790, 1190, 0.08, clamp((lt - 0.6) / 0.3, 0, 1), () => {
      ctx.fillStyle = "#cfe9ff"; ctx.fillRect(-300, -300, 600, 600);
      ctx.fillStyle = "#5a3a22"; ctx.fillRect(-90, -10, 180, 100); ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6; ctx.strokeRect(-90, -10, 180, 100);
      txt(ctx, "০ টাকা", 0, 40, 44, "#fff", OUTLINE);
      txt(ctx, "বিল দিবি কবে?", 0, -90, 40, "#d6180f", OUTLINE);
    }, 400, 300);
    ctx.restore();
  }
  // CTA at the end
  if (t >= 36.0) {
    const k = smoothstep((t - 36.0) / 0.3);
    ctx.save();
    ctx.translate(540, 230 + Math.sin(t * 8) * 6);
    ctx.scale(k, k);
    fitText(ctx, "কমেন্টে ট্যাগ কর", 0, -50, 100, 980, "#ffd60a");
    fitText(ctx, "সেই বিল-ফাঁকি বন্ধুকে!", 0, 56, 84, 980, "#ffffff");
    ctx.restore();
  }
  // subtitles (bottom band, never over the faces)
  drawSubtitle(ctx, PHRASES, t, 1735);
  // glitch passes
  if (t > 16.2 && t < 17.1) glitch(ctx, t, 1 - (t - 16.2) / 0.9);
  if (t > 19.9 && t < 20.6) glitch(ctx, t, 0.8);
  if (t > 23.2 && t < 23.6) glitch(ctx, t, 1);
  if (t > 33.0 && t < 33.3) glitch(ctx, t, 0.6);
}

// ------------------------------------------------------------------------------------------------
// SFX / music cues
// ------------------------------------------------------------------------------------------------
function buildSfx(): SfxEvent[] {
  const e: SfxEvent[] = [];
  for (let k = 0; k < 4; k++) e.push({ t: 0.2 + k * 0.3, name: "step", v: 0.9, f: k % 2 });
  for (let k = 0; k < 5; k++) e.push({ t: 0.2 + k * 0.25, name: "chew", v: 0.6 });
  e.push({ t: 1.2, name: "whoosh", d: 0.3 }, { t: 1.28, name: "memeDrop" }, { t: 1.28, name: "thud" }, { t: 1.5, name: "gulp" });
  for (let k = 0; k < 6; k++) e.push({ t: 3.5 + k * 0.5, name: "pop", v: 0.8 });
  // light groove under the hook
  for (let k = 0; k < 8; k++) e.push({ t: 2.4 + k * 0.5, name: "bass", f: k % 2 ? 98 : 82, v: 0.5, d: 0.25 });
  e.push({ t: 5.9, name: "whoosh", d: 0.7 });
  // build-up: fire + drums
  e.push({ t: 6.4, name: "boing" });
  for (let k = 0; k < 6; k++) e.push({ t: 6.9 + k * 0.18, name: "thud", v: 0.4 });
  for (let k = 0; k < 19; k++) {
    const tt = 6.6 + k * 0.5;
    if (tt < 16) { e.push({ t: tt, name: "kick" }); e.push({ t: tt + 0.25, name: "snare", v: 0.5 }); }
  }
  e.push({ t: 8.3, name: "sizzle", d: 1.5, v: 0.7 });
  for (let k = 0; k < 3; k++) e.push({ t: 9.55 + k * 0.4, name: "step" });
  e.push({ t: 10.8, name: "sizzle", d: 1.8, v: 0.9 });
  e.push({ t: 12.6, name: "fire", d: 3.6 }, { t: 12.6, name: "bang", v: 0.7 }, { t: 12.9, name: "whoosh", d: 0.8 });
  // twist: music cut + heartbeat
  e.push({ t: 16.15, name: "stop" }, { t: 16.2, name: "glitch" });
  for (const h of HB) e.push({ t: h, name: "heart" });
  e.push({ t: 19.9, name: "whoosh", d: 0.8 }, { t: 19.95, name: "glitch", v: 0.8 });
  for (let k = 0; k < 10; k++) e.push({ t: 21.0 + k * 0.28, name: "ping", f: 1500 + (k % 3) * 160, v: 0.5 });
  e.push({ t: 23.25, name: "scream" }, { t: 23.25, name: "bang", v: 0.6 }, { t: 23.3, name: "glitch" });
  // restaurant
  for (let k = 0; k < 12; k++) e.push({ t: 24.6 + k * 0.6, name: "bass", f: [110, 110, 98, 82][k % 4], v: 0.35, d: 0.2 });
  e.push({ t: 28.2, name: "door" }, { t: 28.25, name: "ding" });
  for (let k = 0; k < 4; k++) e.push({ t: 28.7 + k * 0.35, name: "step", v: 0.5 });
  e.push({ t: 30.45, name: "thud", v: 0.5 }, { t: 30.0, name: "ping", f: 600 });
  e.push({ t: 31.5, name: "door" });
  e.push({ t: 33.0, name: "glitch", v: 0.6 }, { t: 33.05, name: "boing" }, { t: 33.3, name: "violin", f: 520 });
  e.push({ t: 33.6, name: "boing" }, { t: 33.9, name: "flute" }, { t: 34.1, name: "boing" });
  e.push({ t: 34.6, name: "memeDrop" }, { t: 34.6, name: "bang", v: 0.5 }, { t: 34.4, name: "whoosh", d: 0.5 });
  e.push({ t: 36.1, name: "ding" });
  return e.sort((a, b) => a.t - b.t);
}

export const MAIN: Episode = {
  id: "main",
  title: "বেইমান বন্ধুর নরক যন্ত্রণা!",
  duration: 37.8,
  phrases: PHRASES,
  sfx: buildSfx(),
  render: renderMain,
  marks: [
    { t: 0, label: "হুক" }, { t: 6.4, label: "বিল্ড-আপ" }, { t: 16.2, label: "টুইস্ট" }, { t: 24.4, label: "রোস্ট এন্ডিং" },
  ],
};



// ------------------------------------------------------------------------------------------------
// MOVEMENT + WORLD TEST (≈10 s): idle → walk → falling signboard (gravity) → shock → run → jump → speak
// ------------------------------------------------------------------------------------------------
const TEST_PH: Phrase[] = [
  { id: "t1", who: "rafi", text: "আরে বাপরে! আরেকটু হলেই মাথায় পড়ত!", t0: 8.3, t1: 10.5, hl: ["বাপরে!", "মাথায়"], amp: 1.1, pitch: 0.8 },
];
const testSegs: Seg[] = [
  idleSeg(0, 2.0, 300, { y: GA, scale: S, yaw: 0.1, facing: 1, seed: 1 }),
  walkSeg(2.0, 4.4, 300, 600, { y: GA, scale: S, mood: "normal" }),
  idleSeg(4.4, 6.6, 600, { y: GA, scale: S, yaw: 0.2, facing: 1, seed: 1 }),
  walkSeg(6.6, 7.4, 600, 330, { y: GA, scale: S, run: true }),
  customSeg(7.4, 8.2, (lt) => ({ ...jumpPose(lt / 0.8, 150), x: 330, y: GA, scale: S, facing: -1 as const })),
  idleSeg(8.2, 10.6, 330, { y: GA, scale: S, yaw: 0, facing: 1, seed: 1, blend: 0.3 }),
];
const testPose = withGestures(track(testSegs), [
  { t0: 5.8, t1: 6.6, fn: G.handsUp },
  { t0: 8.5, t1: 10.5, fn: G.explain },
]);
const TEST_EX: ExprKey[] = [
  { t: 0, e: "bored", i: 0.4 },
  { t: 1.9, e: "determined", i: 0.5, ramp: 0.4 },
  { t: 4.6, e: "confused", i: 0.6, ramp: 0.3 },
  { t: 5.75, e: "scared", i: 0.95, ramp: 0.08 }, // micro-expression flash
  { t: 5.95, e: "shocked", i: 1.0, ramp: 0.14 },
  { t: 6.6, e: "scared", i: 0.7, ramp: 0.3 },
  { t: 7.4, e: "joy", i: 0.6, ramp: 0.2 },
  { t: 8.2, e: "laugh", i: 0.45, ramp: 0.3, and: ["scared", 0.25] },
];
const testRafi = mk("rafi", RAFI, 11, TEST_EX, testPose, {
  blinks: [5.9, 8.3],
  look: (t) => (t > 4.6 && t < 5.75 ? [0.5, -0.9] : t >= 5.75 && t < 6.5 ? [0.9, 0.4] : null),
});
const TEST_EV = { scatterT: 5.75, signFallT: 4.6 };

function renderTest(ctx: CanvasRenderingContext2D, t: number) {
  const p = testPose(t);
  const k = smoothstep((t - 5.7) / 0.2) * (1 - smoothstep((t - 6.5) / 0.6));
  const cam: Cam = { x: clamp(lerp(540, p.x, 0.55), 420, 700), y: lerp(990, 1020, k), zoom: 1 + 0.22 * k, shake: 0 };
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 1080, 1920);
  applyCam(ctx, cam, t, [[5.75, 16], [8.1, 5]]);
  setLight(-0.6, -0.8);
  streetBack(ctx, t, rel(cam), TEST_EV, GRADE.A);
  renderActor(ctx, testRafi, t, TEST_PH, GRADE.A);
  streetFront(ctx, t, rel(cam), TEST_EV);
  ctx.fillStyle = "rgba(255,170,60,0.06)";
  ctx.fillRect(-900, -900, 3200, 3600);
  ctx.restore();
  vignette(ctx, 0.15, "40,10,0");
  if (t > 5.75 && t < 6.4) speedLines(ctx, 540, 900, t, 0.35 * (1 - (t - 5.75) / 0.65));
  txt(ctx, "মুভমেন্ট + ওয়ার্ল্ড টেস্ট", 540, 90, 46, "#ffffff", "#140a1c");
  const cap = t < 2 ? "ইডল: শ্বাস + ব্লিঙ্ক" : t < 4.4 ? "ওয়াক সাইকেল (পা মাটিতে)" : t < 5.75 ? "সাইনবোর্ড পড়ছে (গ্র্যাভিটি)" : t < 6.6 ? "মাইক্রো-এক্সপ্রেশন → শক, এক্সট্রারাও রিয়্যাক্ট করছে" : t < 7.4 ? "রান সাইকেল" : t < 8.2 ? "জাম্প: ক্রাউচ → এয়ার → ল্যান্ডিং স্কোয়াশ" : "লিপ-সিঙ্ক + জেস্চার";
  txt(ctx, cap, 540, 160, 36, "#ffd60a", "#140a1c");
  drawSubtitle(ctx, TEST_PH, t, 1735);
}

function buildTestSfx(): SfxEvent[] {
  const e: SfxEvent[] = [];
  for (let k = 0; k < 7; k++) e.push({ t: 2.1 + k * 0.33, name: "step", v: 0.8, f: k % 2 });
  e.push({ t: 5.75, name: "bang" }, { t: 5.9, name: "gulp" });
  for (let k = 0; k < 4; k++) e.push({ t: 6.7 + k * 0.2, name: "step", v: 1, f: k % 2 });
  e.push({ t: 6.6, name: "whoosh", d: 0.4 }, { t: 7.55, name: "whoosh", d: 0.3 }, { t: 8.15, name: "thud" }, { t: 8.2, name: "boing" });
  return e;
}

export const TEST: Episode = {
  id: "test",
  title: "মুভমেন্ট + ওয়ার্ল্ড টেস্ট",
  duration: 10.6,
  phrases: TEST_PH,
  sfx: buildTestSfx(),
  render: renderTest,
  marks: [{ t: 0, label: "ইডল" }, { t: 2, label: "ওয়াক" }, { t: 5.75, label: "শক" }, { t: 6.6, label: "রান/জাম্প" }, { t: 8.3, label: "লাইন" }],
};
