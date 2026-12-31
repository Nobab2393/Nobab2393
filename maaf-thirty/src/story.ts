import { Ctx, TAU, clamp, lerp, sstep, hash, vnoise, setGrade, Grade, col, cel, OL, colA, easeOutBack } from "./util";
import { Pose, neutralPose, drawCharacter, drawMug, drawPaper, solve } from "./character";
import { Face, NEUTRAL, FACE_KEYS } from "./face";
import { GAITS, WalkTrack, WalkSeg, segAmp, rest, applyGait, applyDance, applyJump, applyGestures, Gesture, Gait } from "./moves";
import { toVisemes, mouthAt, Tok } from "./lipsync";
import { CUE, LINES, TOTAL, BPM, BEAT, Line } from "./cues";
import { SceneS, withCam, drawWall, drawMidBack, drawForeground, wallOffsets, setMugFn, impact, LIGHT, LAMP_X, GROUND, MUG_POS, FLOOR_Y } from "./scene";

setMugFn(drawMug);
export const W = 1080, H = 1920;

// ---------------------------------------------------------------- expressions
const ST: Record<string, Partial<Face>> = {
  sadWalk: { open: 0.68, slantL: -0.6, slantR: -0.5, browL: 0.05, smileL: -0.45, smileR: -0.5, gx: 0.45, gy: 0.75, wet: 0.35, worry: 0.3, mw: 0.85 },
  sadCam: { open: 0.74, slantL: -0.7, slantR: -0.62, browL: 0.22, browR: 0.1, smileL: -0.42, smileR: -0.5, wet: 0.5, worry: 0.45, mw: 0.84, gy: 0.1 },
  sigh: { open: 0.16, slantL: -0.6, slantR: -0.55, browL: 0.15, smileL: -0.2, smileR: -0.25, wet: 0.55, mo: 0.28, mw: 0.5, worry: 0.3 },
  hurtAway: { open: 0.68, slantL: -0.85, slantR: -0.8, browL: 0.25, browR: 0.12, smileL: -0.55, smileR: -0.62, wet: 0.8, trem: 0.5, worry: 0.6, mw: 0.78, gx: -0.7, gy: 0.55, pale: 0.12 },
  hurtCam: { open: 0.78, slantL: -0.85, slantR: -0.8, browL: 0.3, browR: 0.15, smileL: -0.55, smileR: -0.6, wet: 0.85, trem: 0.55, worry: 0.6, mw: 0.78, gx: 0.05, gy: 0.05, pale: 0.12 },
  crying: { open: 0.55, slantL: -1, slantR: -0.95, browL: 0.3, browR: 0.2, smileL: -0.75, smileR: -0.8, wet: 1, tears: 0.95, trem: 1, worry: 0.85, mw: 0.7, nose: 0.3, blush: 0.3, gy: 0.3, eyeSmile: 0.05, pale: 0.05 },
  brave: { open: 0.74, slantL: -0.6, slantR: -0.55, browL: 0.2, smileL: 0.38, smileR: 0.2, wet: 0.95, tears: 0.4, trem: 0.7, worry: 0.4, mw: 0.9, blush: 0.25, eyeSmile: 0.1 },
  freeze: { open: 0.98, pupil: 0.92, slantL: -0.55, slantR: -0.5, browL: 0.3, browR: 0.2, smileL: -0.2, smileR: -0.28, wet: 1, tears: 0.35, trem: 0.35, worry: 0.3, mw: 0.9, blush: 0.2 },
  cold: { open: 0.74, pupil: 0.9, slantL: 0.45, slantR: 0.45, browL: -0.1, browR: -0.15, smileL: -0.05, smileR: -0.05, wet: 0.1, tears: 0, trem: 0, worry: 0, mw: 0.95, blush: 0 },
  smirk: { open: 0.62, slantL: 0.1, slantR: 0.55, browL: 0.55, browR: -0.15, smileL: 0.85, smileR: 0.15, cheek: 0.6, eyeSmile: 0.2, mw: 1.05, teeth: 0.2 },
  savage: { open: 0.6, slantL: 0.15, slantR: 0.65, browL: 0.45, browR: -0.25, smileL: 1, smileR: 0.6, teeth: 1, mw: 1.12, eyeSmile: 0.3, cheek: 0.8, nose: 0.15 },
  smug: { open: 0.42, slantL: 0.1, slantR: 0.3, browL: 0.35, browR: 0.0, smileL: 0.55, smileR: 0.3, eyeSmile: 0.25, mw: 0.95 },
  hype: { open: 0.7, slantL: 0.05, slantR: 0.45, browL: 0.7, browR: 0.2, smileL: 1, smileR: 0.9, teeth: 1, mw: 1.2, eyeSmile: 0.35, cheek: 0.9 },
};
const full = (n: string): Face => ({ ...NEUTRAL, ...ST[n] });
const EK: [number, string, number][] = [
  [0, "sadWalk", 0.01], [3.3, "sadWalk", 0.3], [3.9, "sadCam", 0.7], [5.5, "sadCam", 0.4],
  [5.9, "sigh", 0.5], [6.5, "sigh", 0.2], [7.0, "hurtAway", 0.7], [9.3, "hurtAway", 0.3], [10.0, "hurtCam", 0.6],
  [11.4, "hurtCam", 0.2], [12.5, "crying", 1.2], [14.2, "crying", 0.3], [14.9, "brave", 0.7], [15.45, "brave", 0.2],
  [15.7, "freeze", 0.4], [16.1, "freeze", 0.05], // hold the "innocent" face through the record scratch
  [16.5, "cold", 0.34], [16.78, "cold", 0.1], [17.12, "smirk", 0.34], [18.9, "smirk", 0.3], [19.4, "savage", 0.35], [20.0, "savage", 0.2],
  [20.4, "smirk", 0.3], [22.0, "smirk", 0.2], [22.45, "savage", 0.3], [23.9, "savage", 0.2], [24.4, "smug", 0.4], [25.4, "smug", 0.2],
  [25.9, "savage", 0.3], [27.4, "hype", 0.4], [29.2, "hype", 0.2], [29.8, "savage", 0.3],
];
const EKF = EK.map(([t, n, tr]) => ({ t, tr, f: full(n) }));
function emotion(t: number): Face {
  const K = EKF;
  if (t <= K[0].t) return { ...K[0].f };
  let i = 0;
  while (i < K.length - 1 && t >= K[i + 1].t - K[i + 1].tr && !(t < K[i + 1].t - K[i + 1].tr)) i++;
  if (i >= K.length - 1) return { ...K[K.length - 1].f };
  const a = K[i], b = K[i + 1];
  const st = b.t - b.tr;
  const u = t < st ? 0 : sstep(st, b.t, t);
  const o = { ...NEUTRAL };
  for (const k of FACE_KEYS) o[k] = lerp(a.f[k], b.f[k], u);
  return o;
}
const slumpAt = (t: number) => 1 - sstep(16.3, 16.9, t); // posture goes from slump to chest-out when the mask drops

// blink: every 2–4 s, plus emotional blinks on beats
const EXTRA_BLINKS = [3.9, 5.5, 7.0, 10.0, 12.3, 15.4, 16.62, 17.5, 22.6, 25.0, 27.4];
const BLINKS: number[] = (() => { const a: number[] = []; let t = 1.1; let k = 0; while (t < TOTAL) { a.push(t); t += 2 + hash(k++ * 3.7) * 2; } return [...a, ...EXTRA_BLINKS].sort((x, y) => x - y); })();
function blinkAt(t: number) {
  let b = 0;
  for (const bt of BLINKS) {
    const d = t - bt;
    if (d < -0.01 || d > 0.2) continue;
    const v = d < 0.05 ? d / 0.05 : d < 0.09 ? 1 : 1 - (d - 0.09) / 0.11;
    b = Math.max(b, clamp(v, 0, 1));
  }
  return b;
}

// ---------------------------------------------------------------- speech
export const voiceDur: Record<string, number> = {};
const toks: Record<string, Tok[]> = {};
for (const l of LINES) toks[l.id] = l.kind === "beep" ? [{ s: "AA", w: 1 }, { s: "small", w: 0.5 }, { s: "OO", w: 0.9 }, { s: "M", w: 0.6 }, { s: "AA", w: 1 }, { s: "O", w: 0.8 }] : toVisemes(l.speech);
export function activeLine(t: number): Line | null {
  for (const l of LINES) { const d = Math.min(l.t1 - l.t0, voiceDur[l.id] ?? 99); if (t >= l.t0 && t <= l.t0 + d) return l; }
  return null;
}

// ---------------------------------------------------------------- body
const SEGS: WalkSeg[] = [
  { t0: 0, t1: CUE.walkEnd + 0.1, gait: GAITS.sad, rin: 0.3, rout: 1.2, a0: 0.7 },
  { t0: CUE.stepOff, t1: CUE.grab - 0.1, gait: GAITS.strut, rin: 0.35, rout: 0.5 },
];
const track = new WalkTrack(215, SEGS, TOTAL + 1);
export const charX = (t: number) => track.x(t);

function mixObj<T>(a: T, b: T, w: number): T {
  if (typeof a === "number" && typeof b === "number") return lerp(a, b, w) as unknown as T;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mixObj(v, b[i], w)) as unknown as T;
  if (a && b && typeof a === "object") { const o: Record<string, unknown> = {}; for (const k of Object.keys(b as object)) o[k] = mixObj((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], w); return o as T; }
  return w > 0.5 ? b : a;
}
const handKeys = (arr: [number, number, number, string?, string?][]) => arr.map(([t, x, y, shape, item]) => ({ t, x, y, shape: shape as never, item: item as never }));
const MUGW = (dx = -40, dy = 16) => ({ x: MUG_POS[0] + dx, y: MUG_POS[1] + dy, abs: true });

const GESTURES: Gesture[] = [
  // explaining "it was a hard year" – open palm
  { hand: "B", t0: 4.1, t1: 5.7, fi: 0.35, fo: 0.35, keys: [{ t: 4.1, x: 20, y: 225, shape: "relax" }, { t: 4.6, x: 125, y: 118, shape: "open" }, { t: 5.2, x: 108, y: 130, shape: "open" }, { t: 5.7, x: 20, y: 225, shape: "relax" }] },
  { hand: "A", t0: 4.5, t1: 5.7, fi: 0.4, fo: 0.4, keys: [{ t: 4.5, x: -16, y: 232, shape: "relax" }, { t: 5.0, x: -70, y: 190, shape: "open" }, { t: 5.7, x: -16, y: 232, shape: "relax" }] },
  // hand on heart, sigh, clench on "any hurt", cover on "broke hearts"
  { hand: "B", t0: 6.0, t1: 16.45, fi: 0.7, fo: 0.2, keys: [
    { t: 6.0, x: 14, y: 236, shape: "relax" }, { t: 6.7, x: -50, y: 72, shape: "relax" }, { t: 9.9, x: -50, y: 72, shape: "relax" },
    { t: 10.15, x: -46, y: 78, shape: "fist" }, { t: 10.9, x: -46, y: 78, shape: "fist" }, { t: 11.2, x: -50, y: 72, shape: "relax" },
    { t: 12.6, x: -50, y: 74, shape: "relax" }, { t: 12.8, x: -47, y: 78, shape: "fist" }, { t: 13.4, x: -47, y: 78, shape: "fist" }, { t: 13.7, x: -50, y: 72, shape: "relax" },
    { t: 16.25, x: -50, y: 72, shape: "relax" }, { t: 16.5, x: 60, y: 150, shape: "relax" } ] },
  { hand: "A", t0: 7.6, t1: 9.3, fi: 0.4, fo: 0.4, keys: [{ t: 7.6, x: -16, y: 232, shape: "relax" }, { t: 8.0, x: -118, y: 105, shape: "open" }, { t: 9.0, x: -108, y: 112, shape: "open" }, { t: 9.3, x: -16, y: 232, shape: "relax" }] },
  { hand: "A", t0: 14.55, t1: 15.95, fi: 0.3, fo: 0.35, keys: [{ t: 14.55, x: -16, y: 232, shape: "relax" }, { t: 14.95, x: 32, y: -104, shape: "relax" }, { t: 15.15, x: 26, y: -98, shape: "relax" }, { t: 15.35, x: 34, y: -106, shape: "relax" }, { t: 15.55, x: 28, y: -100, shape: "relax" }, { t: 15.95, x: -16, y: 232, shape: "relax" }] },
  // snap fingers -> neon
  { hand: "B", t0: 16.5, t1: 17.5, fi: 0.2, fo: 0.35, keys: [{ t: 16.5, x: -50, y: 72, shape: "relax" }, { t: 16.88, x: 62, y: -64, shape: "relax" }, { t: 16.93, x: 70, y: -60, shape: "fist" }, { t: 16.98, x: 60, y: -72, shape: "relax" }, { t: 17.2, x: 62, y: -70, shape: "relax" }, { t: 17.5, x: 14, y: 236, shape: "relax" }] },
  { hand: "A", t0: 16.55, t1: 17.9, fi: 0.2, fo: 0.3, keys: [{ t: 16.55, x: -16, y: 232, shape: "relax" }, { t: 16.9, x: 26, y: 206, shape: "fist" }, { t: 17.9, x: 26, y: 206, shape: "fist" }] },
  // paper appears, he writes on it, folds 4 times
  { hand: "A", t0: 17.75, t1: CUE.toss + 0.12, fi: 0.2, fo: 0.08, keys: handKeys([[17.75, 26, 206, "fist"], [18.15, -14, 112, "fist", "paper"], [22.0, -14, 112, "fist", "paper"], [22.3, 18, -16, "fist", "paper"], [CUE.toss - 0.1, 8, -22, "fist", "paper"], [CUE.toss, 78, -36, "fist", "paper"], [CUE.toss + 0.12, 70, -10, "fist"]]) },
  { hand: "B", t0: 18.5, t1: 22.0, fi: 0.3, fo: 0.25, keys: [{ t: 18.5, x: 14, y: 236, shape: "relax" }, { t: 18.95, x: -142, y: 64, shape: "point" }, { t: 19.9, x: -142, y: 64, shape: "point" }, { t: 20.15, x: -150, y: 104, shape: "fist" },
    { t: CUE.fold1 - 0.1, x: -150, y: 76, shape: "fist" }, { t: CUE.fold1, x: -150, y: 112, shape: "fist" }, { t: CUE.fold1 + 0.2, x: -150, y: 80, shape: "fist" },
    { t: CUE.fold2 - 0.1, x: -150, y: 76, shape: "fist" }, { t: CUE.fold2, x: -150, y: 112, shape: "fist" }, { t: CUE.fold2 + 0.2, x: -150, y: 80, shape: "fist" },
    { t: CUE.fold3 - 0.1, x: -150, y: 76, shape: "fist" }, { t: CUE.fold3, x: -150, y: 112, shape: "fist" }, { t: CUE.fold3 + 0.2, x: -150, y: 80, shape: "fist" },
    { t: CUE.fold4 - 0.1, x: -150, y: 76, shape: "fist" }, { t: CUE.fold4, x: -150, y: 112, shape: "fist" }, { t: CUE.fold4 + 0.2, x: -150, y: 80, shape: "fist" }, { t: 22.0, x: -90, y: 40, shape: "fist" }] },
  { hand: "B", t0: 22.1, t1: 23.5, fi: 0.2, fo: 0.3, keys: [{ t: 22.1, x: 50, y: 150, shape: "fist" }, { t: 22.4, x: 70, y: -36, shape: "pointcam", scale: 1.4 }, { t: 23.3, x: 74, y: -30, shape: "pointcam", scale: 1.45 }, { t: 23.5, x: 30, y: 180, shape: "relax" }] },
  // coffee: reach, grab, sip, lower
  { hand: "B", t0: 23.7, t1: TOTAL + 1, fi: 0.3, fo: 0.1, keys: [
    { t: 23.7, x: 14, y: 236, shape: "relax" }, { t: CUE.grab - 0.15, ...MUGW(-46, 22), shape: "open" }, { t: CUE.grab, ...MUGW(-34, 14), shape: "fist" },
    { t: CUE.grab + 0.08, ...MUGW(-34, 10), shape: "fist", item: "mug" }, { t: CUE.sip - 0.1, x: -40, y: 60, shape: "fist", item: "mug" }, { t: CUE.sip + 0.15, x: -66, y: -76, shape: "fist", item: "mug" },
    { t: CUE.sip + 0.75, x: -66, y: -80, shape: "fist", item: "mug" }, { t: 26.1, x: -40, y: 110, shape: "fist", item: "mug" }, { t: 27.5, x: -34, y: 118, shape: "fist", item: "mug" }, { t: 29.3, x: 66, y: -30, shape: "fist", item: "mug" }, { t: 29.9, x: 70, y: -36, shape: "fist", item: "mug" }] },
  // tag!  point at viewer
  { hand: "A", t0: 27.4, t1: TOTAL + 1, fi: 0.25, fo: 0.1, keys: [{ t: 27.4, x: -16, y: 232, shape: "relax" }, { t: 27.85, x: -64, y: -12, shape: "pointcam", scale: 1.5 }, { t: 28.4, x: -74, y: -28, shape: "pointcam", scale: 1.55 }, { t: 28.7, x: -62, y: -8, shape: "pointcam", scale: 1.45 }, { t: 29.3, x: 120, y: 40, shape: "point" }, { t: 29.9, x: 120, y: 40, shape: "point" }] },
];

// beat-synced party dance weight
const danceW = (t: number) => sstep(CUE.drop, CUE.drop + 0.5, t) * (1 - sstep(CUE.stepOff - 0.2, CUE.stepOff + 0.15, t));

function bodyPose(t: number): Pose {
  const base = neutralPose();
  base.y = GROUND;
  const r = neutralPose(); r.y = GROUND; rest(r, t);
  let p = r;
  for (const s of SEGS) {
    if (t < s.t0 || t > s.t1) continue;
    const amp = segAmp(s, t);
    const g = neutralPose(); g.y = GROUND; rest(g, t);
    applyGait(g, s.gait.f * (t - s.t0) + (s.gait === GAITS.sad ? 0.15 : 0), amp, s.gait);
    g.yaw = lerp(0.12, s.gait.yaw, Math.min(1, amp * 1.6));
    p = mixObj(p, g, Math.min(1, amp * 2.2));
  }
  const walking = SEGS.reduce((m, s) => Math.max(m, segAmp(s, t)), 0);
  p.x = charX(t);
  p.y = GROUND;
  p.yaw = walking > 0.01 ? p.yaw : 0.12;
  if (walking <= 0.01) p.yaw = 0.12;
  // party dance
  applyDance(p, t - CUE.drop, danceW(t), BPM);
  // posture: slump (sad) -> chest-out gangster
  const sl = slumpAt(t), gs = sstep(16.9, 17.5, t) * (1 - sstep(24.2, 24.8, t) * 0);
  p.shrug += -22 * sl * (1 - walking * 0.3) + 12 * gs;
  p.headPitch += 0.5 * sl - 0.22 * gs;
  p.headTilt += -0.07 * sl * (1 - walking);
  p.hipH -= 8 * sl;
  p.lean += -0.035 * gs;
  // looking at camera vs travel direction
  p.headTurn = p.yaw * 0.95 * (walking > 0.01 ? 1 : 0.2);
  if (t > 3.4 && t < 3.9) p.headTurn = lerp(p.headTurn, 0, 0.5);
  // sip: chin up
  const sip = sstep(CUE.sip - 0.1, CUE.sip + 0.2, t) * (1 - sstep(CUE.sip + 0.7, CUE.sip + 1.0, t));
  p.headPitch -= 0.4 * sip; p.headTilt -= 0.06 * sip; p.mugTilt = -0.85 * sip;
  p.paperFold = [CUE.fold1, CUE.fold2, CUE.fold3, CUE.fold4].reduce((a, f) => a + sstep(f, f + 0.2, t), 0);
  // secondary motion: hair, hood strings & chain follow the body a beat late
  const lag = (dt: number) => { const q = (() => { const b = neutralPose(); b.y = GROUND; return b; })(); void q; return charX(Math.max(0, t - dt)); };
  const vx = (charX(t) - lag(0.08)) / 0.08;
  const bounce = Math.cos(TAU * (t - CUE.drop) * BPM / 60) * danceW(t);
  p.hair = [p.hair[0] - vx * 0.045 + p.lean * -60, p.hair[1] + 8 * bounce + p.headPitch * 8 + Math.sin(t * 7) * 1.5 * walking];
  p.hood = [-vx * 0.06 + Math.sin(t * 5) * 2, 6 * bounce];
  p.chain = [-vx * 0.05 + 10 * Math.sin(TAU * (t - CUE.drop) * BPM / 120) * danceW(t), 8 * bounce];
  // gestures follow the story beats
  applyGestures(p, t, GESTURES);
  return p;
}

// ---------------------------------------------------------------- face assembly
function faceAt(t: number, p: Pose, test = false): Face {
  const F = test ? { ...NEUTRAL, open: 0.95, smileL: 0.3, smileR: 0.22, browL: 0.1 } : emotion(t);
  // character habit: slightly asymmetric – left brow rides higher
  F.browL += 0.05; F.slantR += 0.05; F.smileL += 0.04;
  F.trem = F.trem;
  F.blink = blinkAt(t);
  F.glasses = test ? 0 : easeOutBack(clamp((t - CUE.snap) / 0.3, 0, 1), 1.9);
  if (!test && t < CUE.snap) F.glasses = 0;
  // eyes: camera/travel/away, small saccades
  F.gx += vnoise(t * 0.9) * 0.08; F.gy += vnoise(t * 0.7 + 4) * 0.06;
  if (!test && t > 16.9) { F.gx = vnoise(t * 0.5) * 0.1; F.gy = 0; }
  // lip sync: mouth follows the words; emotion keeps the corners
  const l = test ? null : activeLine(t);
  if (l) {
    const d = Math.min(l.t1 - l.t0, voiceDur[l.id] ?? 99);
    const m = mouthAt(toks[l.id], (t - l.t0) / d);
    const e = 0.62 + 0.45 * l.energy;
    F.mo = m.mo * e; F.mw = F.mw * (0.45 + 0.55 * m.mw) * (m.mw > 1.2 ? 1.1 : 1);
    F.teeth = Math.max(F.teeth, m.teeth * (0.4 + 0.5 * l.energy)); F.tongue = m.tongue;
  } else if (!test) {
    // not speaking: pressed lips / small sigh / panting
    if (t > 5.4 && t < 6.2) F.mo = Math.max(F.mo, 0.3 * Math.sin(Math.PI * clamp((t - 5.6) / 0.6, 0, 1)));
    if (t > 16.1 && t < 16.9) F.bite = 0;
    if (t > 30 - 0.01) F.mo = 0;
  }
  void p;
  return F;
}

// ---------------------------------------------------------------- camera
const CAMK: [number, number, number][] = [
  [0, 1.0, 1130], [3.2, 1.02, 1120], [4.3, 1.12, 1060], [6.0, 1.18, 1030], [15.3, 1.66, 930], [15.95, 1.7, 930],
  [16.06, 2.0, 910], [16.8, 1.82, 920], [17.0, 1.35, 1030], [17.9, 1.1, 1110], [22.0, 1.2, 1070], [23.2, 1.12, 1100],
  [24.6, 1.3, 1030], [27.3, 1.4, 1000], [29.9, 1.6, 960],
];
function camAt(t: number) {
  let i = 0;
  while (i < CAMK.length - 2 && t > CAMK[i + 1][0]) i++;
  const a = CAMK[i], b = CAMK[i + 1];
  const u = sstep(a[0], b[0], clamp(t, a[0], b[0]));
  const quick = (a === CAMK[7 - 1 + 0] && false);
  void quick;
  return { zoom: lerp(a[1], b[1], u), fy: lerp(a[2], b[2], u) };
}
const camTargetX = (x: number) => clamp(x + 140, 540, 1560);
function camX(t: number) { let s = 0; const n = 10; for (let k = 0; k < n; k++) s += camTargetX(charX(Math.max(0, t - k * 0.07))); return s / n; }

// ---------------------------------------------------------------- props / world state
function lightning(t: number) {
  let f = 0;
  for (const te of [CUE.thunder1, CUE.thunder2]) {
    const d = t - te;
    if (d < 0 || d > 1.6) continue;
    f = Math.max(f, d < 0.07 ? 1 : d < 0.13 ? 0.15 : d < 0.22 ? 0.85 : Math.exp(-(d - 0.22) * 7));
  }
  return f;
}
function paperProp(t: number) {
  if (t < CUE.toss) return null;
  const p0 = bodyPose(CUE.toss);
  const sk = solve(p0);
  const w = sk.wrist[0];
  const x0 = w[0] + 40, y0 = w[1] - 40;
  let vx = 120, vy = -820;
  const g = 2900, floor = 1712;
  let x = x0, y = y0, tt = t - CUE.toss, rot = 0, rs = 7;
  let bounces = 0;
  const dt = 1 / 240;
  for (let s = 0; s < tt; s += dt) {
    vy += g * dt; x += vx * dt; y += vy * dt; rot += rs * dt;
    if (y > floor && vy > 0) { y = floor; bounces++; vy = -vy * 0.32; vx *= 0.55; rs *= 0.4; if (Math.abs(vy) < 80) { vy = 0; } }
    if (y >= floor && vy === 0) { vx *= 0.9; rs *= 0.9; }
  }
  const depth = 1 + 0.25 * sstep(CUE.toss, CUE.toss + 0.9, t);
  return { x, y, rot, depth, onFloor: y >= floor - 0.5, b: bounces };
}

// ---------------------------------------------------------------- frame state
export interface Frame { S: SceneS; pose: Pose; face: Face; zoom: number }
export function sceneGrade(neon: number, flash: number): Grade {
  const mul: [number, number, number] = [lerp(0.8, 1.0, neon) + flash * 0.5, lerp(0.86, 0.8, neon) + flash * 0.5, lerp(1.06, 1.1, neon) + flash * 0.55];
  return { mul, fog: [18, 14, 48], fogAmt: 0.06 };
}
function charGrade(g: Grade, x: number, neon: number, flash: number): Grade {
  const ps = clamp(1 - (x - LAMP_X) / 1900, 0.3, 1);
  const warm: [number, number, number] = [1.2, 1.02, 0.84];
  const wk = ps * (1 - neon);
  const k = lerp(0.92, 1.12, ps);
  const nr = neon * (0.5 + 0.5 * Math.sin(0)) ;
  return { mul: [g.mul[0] * lerp(1, warm[0], wk) * k * (1 + nr * 0.1), g.mul[1] * lerp(1, warm[1], wk) * k * (1 + 0.16 * neon), g.mul[2] * lerp(1, warm[2], wk) * k * (1 + nr * 0.05)].map((v, i) => Math.min(v + 0, 1.5 + flash * 0 + i * 0)) as [number, number, number], fog: g.fog, fogAmt: g.fogAmt * 0.5 };
}

export interface RenderOpts { test?: { mode: string } | null; subs?: boolean; sheet?: boolean }

export function renderFrame(c: Ctx, t: number, o: RenderOpts = {}) {
  if (o.test) return renderTest(c, t, o.test.mode);
  const neon = sstep(CUE.snap, CUE.snap + 0.5, t);
  const flash = lightning(t);
  const pose = bodyPose(t);
  const cam = camAt(t);
  const e = impact(t);
  const sAmp = 0.8 * e * (t > CUE.drop && t < CUE.scratch + 99 ? 1 : 1);
  const S: SceneS = {
    t, cx: camX(t), zoom: cam.zoom, fy: clamp(cam.fy, 960 / cam.zoom, H - 960 / cam.zoom),
    sx: vnoise(t * 47) * 14 * sAmp, sy: vnoise(t * 53 + 3) * 14 * sAmp, neon, flash, charX: pose.x,
  };
  drawFrameCore(c, S, pose, faceAt(t, pose), t, false);
  drawOverlays(c, S, t);
}

function drawFrameCore(c: Ctx, S: SceneS, pose: Pose, face: Face, t: number, test: boolean) {
  c.fillStyle = "#0B1030"; c.fillRect(0, 0, W, H);
  const sg = sceneGrade(S.neon, S.flash);
  setGrade(sg);
  for (const off of wallOffsets(S)) withCam(c, S, 0.88, () => { c.save(); c.translate(off, 0); drawWall(c, S, off); c.restore(); });
  const held = !test && t >= CUE.grab + 0.08;
  withCam(c, S, 1, () => {
    drawMidBack(c, S, held);
    setGrade(charGrade(sg, pose.x, S.neon, S.flash));
    drawCharacter(c, pose, face, { light: LIGHT, t, lamp: [LAMP_X, 700] });
    setGrade(sg);
    if (!test) {
      const pp = paperProp(t);
      if (pp) {
        c.save(); c.translate(pp.x, pp.y); c.scale(pp.depth, pp.depth); c.translate(-pp.x, -pp.y);
        c.fillStyle = "rgba(8,6,24,0.3)"; c.beginPath(); c.ellipse(pp.x, 1730, 34, 8, 0, 0, TAU); c.fill();
        drawPaper(c, pp.x, pp.y - (pp.onFloor ? 4 : 0), 4, LIGHT, pp.rot);
        c.restore();
      }
    }
  });
  withCam(c, S, 1.4, () => drawForeground(c, S));
}

// ---------------------------------------------------------------- overlays: flash, impact, subtitles, text
function drawSubtitle(c: Ctx, text: string, t0: number, t: number) {
  const parts: { w: string; y: boolean }[] = [];
  let hl = false;
  for (const seg of text.split("*")) { for (const w of seg.split(" ").filter(Boolean)) parts.push({ w, y: hl }); hl = !hl; }
  const size = 64;
  c.font = `800 ${size}px "Noto Sans Bengali","Hind Siliguri","Nirmala UI","Kohinoor Bangla","Bangla Sangam MN",Arial,sans-serif`;
  c.textAlign = "left"; c.textBaseline = "middle";
  const maxW = 940, sp = c.measureText(" ").width + 4;
  const lines: { w: string; y: boolean; x: number }[][] = [[]];
  let cx = 0;
  for (const p of parts) {
    const w = c.measureText(p.w).width;
    if (cx + w > maxW && lines[lines.length - 1].length) { lines.push([]); cx = 0; }
    lines[lines.length - 1].push({ ...p, x: cx }); cx += w + sp;
  }
  const pop = easeOutBack(clamp((t - t0) / 0.16, 0, 1), 2.2);
  const lh = size * 1.32, baseY = 1805 - (lines.length - 1) * lh;
  c.save(); c.translate(W / 2, baseY + (lines.length * lh) / 2 - lh / 2); c.scale(0.9 + 0.1 * pop, 0.9 + 0.1 * pop); c.translate(-W / 2, -(baseY + (lines.length * lh) / 2 - lh / 2));
  lines.forEach((ln, i) => {
    const last = ln[ln.length - 1];
    const tw = last.x + c.measureText(last.w).width;
    const x0 = (W - tw) / 2;
    ln.forEach((p) => {
      c.lineJoin = "round"; c.lineWidth = 16; c.strokeStyle = "#0B0620"; c.strokeText(p.w, x0 + p.x, baseY + i * lh);
    });
    ln.forEach((p) => { c.fillStyle = p.y ? "#FFD23F" : "#FFFFFF"; c.fillText(p.w, x0 + p.x, baseY + i * lh); });
  });
  c.restore();
}

export function subtitleAt(t: number): { line: Line; text: string } | null {
  for (const l of LINES) { if (t >= l.t0 - 0.05 && t <= l.t1 + 0.3) return { line: l, text: l.sub }; }
  return null;
}

function drawOverlays(c: Ctx, S: SceneS, t: number) {
  // lightning flash over the whole frame
  if (S.flash > 0.01) { c.fillStyle = `rgba(225,235,255,${S.flash * 0.28})`; c.fillRect(0, 0, W, H); }
  // impact star + speed lines on the record scratch and on the snap
  for (const [te, kind] of [[CUE.scratch, 0], [CUE.snap, 1]] as [number, number][]) {
    const d = t - te;
    if (d >= 0 && d < 0.32) {
      const k = 1 - d / 0.32;
      c.save(); c.translate(W / 2, 930); c.strokeStyle = `rgba(255,255,255,${0.75 * k})`; c.lineCap = "round";
      for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + hash(i) * 0.1; const r0 = 330 + hash(i * 3) * 160 + d * 900, r1 = r0 + 300 + hash(i * 7) * 200; c.lineWidth = 3 + hash(i * 5) * 8; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 1.2); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 1.2); c.stroke(); }
      c.restore();
      if (kind === 0) { c.fillStyle = `rgba(255,255,255,${0.3 * k})`; c.fillRect(0, 0, W, H); }
    }
  }
  if (t >= CUE.scratch && t < CUE.scratch + 0.85) {
    const d = t - CUE.scratch; const s = easeOutBack(clamp(d / 0.18, 0, 1), 2.6);
    c.save(); c.translate(W / 2, 340); c.rotate(-0.08); c.scale(s, s); c.globalAlpha = 1 - sstep(0.6, 0.85, d);
    c.font = "900 120px Anton, Impact, 'Arial Black', sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    c.lineWidth = 22; c.strokeStyle = "#0B0620"; c.strokeText("SKRRRT!", 0, 0); c.fillStyle = "#FFD23F"; c.fillText("SKRRRT!", 0, 0);
    c.restore();
  }
  if (t < 3.2) { // title chip
    const a = sstep(0, 0.5, t) * (1 - sstep(2.6, 3.2, t));
    c.save(); c.globalAlpha = a; c.font = "800 46px 'Noto Sans Bengali','Hind Siliguri','Nirmala UI',Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.lineWidth = 12; c.strokeStyle = "#0B0620"; c.lineJoin = "round"; c.strokeText("২০২৬-এর সেরা মাফ চাওয়া", W / 2, 150); c.fillStyle = "#fff"; c.fillText("২০২৬-এর সেরা মাফ চাওয়া", W / 2, 150); c.restore();
  }
  // end hook text
  if (t > 27.4) {
    const d = t - 27.4, s = easeOutBack(clamp(d / 0.3, 0, 1), 2.4), bump = t > CUE.drop ? 1 + 0.03 * Math.exp(-(((t - CUE.drop) % BEAT) / BEAT) * 5) : 1;
    c.save(); c.translate(W / 2, 280); c.scale(s * bump, s * bump); c.rotate(-0.03); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    c.font = "900 104px Anton, Impact, 'Arial Black', sans-serif";
    c.lineWidth = 24; c.strokeStyle = "#0B0620";
    const ls = ["Tag that fake", "emotional friend!"];
    const mw = Math.max(...ls.map((l) => c.measureText(l.toUpperCase()).width));
    if (mw > 900) c.scale(900 / mw, 900 / mw);
    ls.forEach((l, i) => { c.strokeText(l.toUpperCase(), 0, i * 118 - 20); c.fillStyle = i ? "#FFD23F" : "#FFFFFF"; c.fillText(l.toUpperCase(), 0, i * 118 - 20); });
    c.restore();
  }
  const sub = subtitleAt(t);
  if (sub) drawSubtitle(c, sub.text, sub.line.t0, t);
  void colA; void col; void cel; void OL; void FLOOR_Y;
}

// ---------------------------------------------------------------- MOVEMENT TEST
export const TEST_MODES = ["auto", "idle", "sad walk", "walk", "strut", "run", "jump", "dance", "gestures"] as const;
const TEST_SEQ: { name: string; t0: number; t1: number }[] = [
  { name: "idle", t0: 0, t1: 3 }, { name: "sad walk", t0: 3, t1: 7 }, { name: "walk", t0: 7, t1: 11 }, { name: "strut", t0: 11, t1: 15 },
  { name: "run", t0: 15, t1: 19 }, { name: "jump", t0: 19, t1: 22.4 }, { name: "dance", t0: 22.4, t1: 27.2 }, { name: "gestures", t0: 27.2, t1: 32 },
];
export const TEST_LEN = 32;
const GM: Record<string, Gait> = { "sad walk": GAITS.sad, walk: GAITS.walk, strut: GAITS.strut, run: GAITS.run };
const autoSegs: WalkSeg[] = TEST_SEQ.filter((s) => GM[s.name]).map((s) => ({ t0: s.t0, t1: s.t1, gait: GM[s.name], rin: 0.5, rout: 0.6, a0: 0 }));
const autoTrack = new WalkTrack(300, autoSegs, TEST_LEN + 1);
const singleTracks: Record<string, WalkTrack> = {};
function singleTrack(m: string) {
  return (singleTracks[m] ??= new WalkTrack(300, [{ t0: 0, t1: 1e9, gait: GM[m], rin: 0.5, rout: 0.01, a0: 0 }], 160));
}
const TEST_GEST: Gesture[] = [
  { hand: "A", t0: 0.3, t1: 4.5, fi: 0.4, fo: 0.4, keys: [{ t: 0.3, x: -16, y: 232, shape: "relax" }, { t: 0.9, x: -110, y: 110, shape: "open" }, { t: 2.0, x: -50, y: -60, shape: "point" }, { t: 3.2, x: -120, y: 20, shape: "open" }, { t: 4.5, x: -16, y: 232, shape: "relax" }] },
  { hand: "B", t0: 0.8, t1: 4.2, fi: 0.4, fo: 0.4, keys: [{ t: 0.8, x: 14, y: 232, shape: "relax" }, { t: 1.5, x: 110, y: 120, shape: "open" }, { t: 2.6, x: 60, y: 40, shape: "fist" }, { t: 3.4, x: 125, y: 60, shape: "open" }, { t: 4.2, x: 14, y: 232, shape: "relax" }] },
];
function renderTest(c: Ctx, tReal: number, mode: string) {
  const auto = mode === "auto";
  const tt = auto ? tReal % TEST_LEN : tReal;
  let seq = auto ? TEST_SEQ.find((s) => tt >= s.t0 && tt < s.t1) ?? TEST_SEQ[0] : { name: mode, t0: 0, t1: 1e9 };
  const name = seq.name;
  const p = neutralPose(); p.y = GROUND;
  rest(p, tReal);
  const g = GM[name];
  let x = 600;
  if (g) {
    const tr = auto ? autoTrack : singleTrack(name);
    const tl = auto ? tt : tReal % 150;
    const seg = tr.segs.find((s) => tl >= s.t0 && tl <= s.t1) ?? tr.segs[0];
    const amp = segAmp(seg, tl);
    const gp = neutralPose(); gp.y = GROUND; rest(gp, tReal);
    applyGait(gp, g.f * (tl - seg.t0), amp, g);
    gp.yaw = lerp(0.12, g.yaw, Math.min(1, amp * 1.6));
    Object.assign(p, mixObj(p, gp, Math.min(1, amp * 2.2)));
    p.headTurn = p.yaw * 0.95;
    x = tr.x(tl);
  } else if (auto) {
    // standing still: continue from the last x so the world doesn't jump
    const prev = [...TEST_SEQ].filter((s) => GM[s.name] && s.t1 <= tt).pop();
    x = prev ? autoTrack.x(prev.t1) : 300;
  }
  p.x = x;
  p.yaw = g ? p.yaw : 0.12;
  const tl2 = auto ? tt - seq.t0 : tReal;
  if (name === "jump") applyJump(p, (tl2 % 2.2) / 2.2);
  if (name === "dance") applyDance(p, tReal, 1, BPM);
  if (name === "gestures") applyGestures(p, tl2 % 5, TEST_GEST);
  p.hair = [-(g ? g.f * 14 : 0) * 1 + Math.sin(tReal * 3) * 3, Math.sin(tReal * 5) * 3];
  p.hood = [-(g ? 10 : 0) + Math.sin(tReal * 4) * 3, 3]; p.chain = [Math.sin(tReal * 4 + 1) * 6, 3];
  const face = faceAt(tReal, p, true);
  face.blink = blinkAt(tReal % 30);
  face.smileL = name === "idle" ? 0.1 : 0.45; face.mo = name === "run" ? 0.5 + 0.3 * Math.sin(tReal * 9) : face.mo;
  if (name === "sad walk") { face.smileL = face.smileR = -0.4; face.slantL = face.slantR = -0.6; face.gy = 0.7; }
  if (name === "dance") { face.smileL = face.smileR = 0.9; face.teeth = 1; face.mo = 0.2; face.browL = 0.5; }
  const S: SceneS = { t: tReal % 5 + 3.0, cx: x + 140, zoom: 1.0, fy: 960, sx: 0, sy: 0, neon: name === "dance" ? 0 : 0, flash: 0, test: true, charX: x };
  S.t = tReal;
  drawFrameCore(c, S, p, face, tReal, true);
  // label
  c.save(); c.font = "900 54px Arial, sans-serif"; c.textAlign = "center"; c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = "#0B0620";
  c.strokeText(name.toUpperCase(), W / 2, 200); c.fillStyle = "#FFD23F"; c.fillText(name.toUpperCase(), W / 2, 200); c.restore();
}

// ---------------------------------------------------------------- footsteps for audio
export function footstepTimes(): number[] {
  const out: number[] = [];
  for (const s of SEGS) {
    let last0 = -1, last1 = -1;
    for (let t = s.t0; t < s.t1; t += 1 / 240) {
      if (segAmp(s, t) < 0.3) continue;
      const ph = s.gait.f * (t - s.t0) + (s.gait === GAITS.sad ? 0.15 : 0);
      const a = Math.floor(ph), b = Math.floor(ph + 0.5);
      if (a !== last0) { if (last0 >= 0) out.push(t); last0 = a; }
      if (b !== last1) { if (last1 >= 0) out.push(t); last1 = b; }
    }
  }
  return out.sort((a, b) => a - b);
}
export { TOTAL, LINES };
