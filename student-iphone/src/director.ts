import { clamp, lerp, rnd, smooth, track, type Key } from "./math";
import { blinkAt, faceAt, mixFace, presetFace, type Face, type FaceKey } from "./face";
import { defArm, defPose, type ArmPose, type Pose } from "./rig";
import { said, mouthNow } from "./script";
import { BED, BOARD, DESK, GROUND, type Cam, type WorldState } from "./world";
import type { PropState } from "./rig";

// ---------------------------------------------------------------------------
// beat times (all derived from the voice-over so gestures land on the words)
// ---------------------------------------------------------------------------
export const T = {
  tragedy: said(0, 0, "ট্র্যাজেডি"),
  twenty: said(0, 1, "২০"),
  lakh: said(0, 2, "২ লাখ"),
  iphone: said(0, 2, "আইফোন"),
  tuition: said(1, 0, "টিউশনির"),
  mess: said(1, 0, "মেস"),
  kidney: said(1, 1, "কিডনি"),
  direct: said(1, 2, "সরাসরি"),
  social: said(1, 2, "সোশ্যাল"),
  abdar: said(2, 0, "একটাই"),
  cup: said(2, 1, "এক কাপ"),
  n10: said(2, 2, "১০"),
  n20: said(2, 2, "২০"),
  n50: said(2, 2, "৫০"),
  n100: said(2, 2, "১০০"),
  push: said(2, 3, "পুশ"),
  lb: said(3, 0, "ডেইলি"),
  nightVid: said(3, 1),
  sponsor: said(3, 2, "১ নম্বর"),
  noTrouble: said(4, 0),
  qr: said(4, 1, "QR"),
  bkash: said(4, 1, "বিকাশ"),
  scan: said(4, 2, "স্ক্যান"),
  tomorrow: said(4, 3, "কালকের"),
};

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
interface AK {
  t: number;
  ang: number;
  reach: number;
  ov?: number;
  hand?: ArmPose["hand"];
  osc?: number;
  oscF?: number;
  rot?: number;
  w?: number;
  wx?: number;
  wy?: number;
}
function armAt(keys: AK[], t: number, loco: { ang: number; reach: number }): ArmPose {
  const a = defArm();
  let k0 = keys[0];
  let k1 = keys[0];
  let u = 0;
  if (t >= keys[keys.length - 1].t) {
    k0 = k1 = keys[keys.length - 1];
  } else if (t > keys[0].t) {
    for (let i = 0; i < keys.length - 1; i++) {
      if (t >= keys[i].t && t < keys[i + 1].t) {
        k0 = keys[i];
        k1 = keys[i + 1];
        u = smooth((t - k0.t) / (k1.t - k0.t));
        break;
      }
    }
  }
  const g = (k: AK, f: keyof AK, d: number) => (k[f] as number | undefined) ?? d;
  const L = (f: keyof AK, d: number) => lerp(g(k0, f, d), g(k1, f, d), u);
  const ov = t <= keys[0].t ? 0 : L("ov", 1);
  const ang = L("ang", 0);
  const reach = L("reach", 0.95);
  a.ang = lerp(loco.ang, ang, ov);
  a.reach = lerp(loco.reach, reach, ov);
  a.osc = L("osc", 0) * ov;
  a.oscF = L("oscF", 12);
  a.rot = L("rot", 0);
  a.w = L("w", 0) * ov;
  a.wx = L("wx", 0);
  a.wy = L("wy", 0);
  a.hand = (u > 0.5 ? k1.hand : k0.hand) ?? "open";
  return a;
}
function holdAt(list: [number, string][], t: number): string {
  let h = "";
  for (const [tt, s] of list) if (t >= tt) h = s;
  return h;
}
function pulse(t: number, t0: number, dur: number): number {
  return t < t0 || t > t0 + dur ? 0 : Math.exp(-((t - t0) / dur) * 4) * Math.sin(((t - t0) / dur) * Math.PI * 6);
}
function ramp(t: number, a: number, b: number) {
  return smooth((t - a) / (b - a));
}

// ---------------------------------------------------------------------------
// HERO locomotion: root motion with feet that PLANT (IK driven by distance travelled)
// ---------------------------------------------------------------------------
interface Seg {
  t0: number;
  t1: number;
  x0: number;
  x1: number;
  mode: "walk" | "run";
  a: number;
  b: number;
}
const SEGS: Seg[] = [
  { t0: 0.35, t1: 2.6, x0: 140, x1: 520, mode: "walk", a: 0.12, b: 0.22 },
  { t0: 18.45, t1: 19.95, x0: 520, x1: 1117, mode: "run", a: 0.22, b: 0.28 },
  { t0: 20.35, t1: 22.4, x0: 1117, x1: 1300, mode: "walk", a: 0.15, b: 0.15 },
  { t0: 22.55, t1: 23.5, x0: 1300, x1: 1150, mode: "walk", a: 0.25, b: 0.3 },
];
function prof(u: number, a: number, b: number) {
  u = clamp(u);
  const vm = 1 / (1 - (a + b) / 2);
  if (u < a) return (vm * u * u) / (2 * a);
  if (u < 1 - b) return vm * (a / 2 + (u - a));
  const w = 1 - u;
  return 1 - (vm * w * w) / (2 * b);
}
function rootX(t: number): number {
  let x = SEGS[0].x0;
  for (const s of SEGS) {
    if (t >= s.t1) x = s.x1;
    else if (t >= s.t0) return lerp(s.x0, s.x1, prof((t - s.t0) / (s.t1 - s.t0), s.a, s.b));
    else break;
  }
  return x;
}
const WALK = { f: 0.6, D: 250, H: 46, base: 26, amp: 13, low: 0.05, lean: 0.07, swing: 0.55, reach: 0.93, armBase: 0.05 };
const RUN = { f: 0.36, D: 430, H: 105, base: 58, amp: 40, low: 0.18, lean: 0.26, swing: 0.85, reach: 0.5, armBase: 0.7 };

interface Loco {
  footL: { x: number; y: number; rot: number };
  footR: { x: number; y: number; rot: number };
  crouch: number;
  rootY: number;
  lean: number;
  armL: { ang: number; reach: number };
  armR: { ang: number; reach: number };
  w: number;
}
function footCycle(ph: number, m: typeof WALK) {
  ph = ((ph % 1) + 1) % 1;
  const s = m.f * m.D;
  if (ph < m.f) {
    const u = ph / m.f;
    return { x: s * (0.5 - u), y: 0, rot: -0.2 + 0.65 * u * u };
  }
  const u = (ph - m.f) / (1 - m.f);
  const e = smooth(u);
  return { x: -s / 2 + s * e, y: m.H * Math.pow(Math.sin(Math.PI * u), 0.85), rot: 0.45 - 0.65 * smooth(u * 1.1) };
}
function locoAt(t: number): Loco {
  const dt = 0.03;
  const v = (rootX(t + dt) - rootX(t - dt)) / (2 * dt);
  const sp = Math.abs(v);
  let seg: Seg = SEGS[0];
  for (const s of SEGS) if (t >= s.t0) seg = s;
  const m = seg.mode === "run" ? RUN : WALK;
  const dist = (rootX(t) - seg.x0) * (seg.x1 >= seg.x0 ? 1 : 1);
  const phase = dist / m.D;
  const w = smooth(sp / 35);
  const cL = footCycle(phase, m);
  const cR = footCycle(phase + 0.5, m);
  const idleSway = Math.sin(t * 1.9);
  const cr = m.base + m.amp * (0.5 - 0.5 * Math.cos(4 * Math.PI * (phase - m.low)));
  const flight = seg.mode === "run" ? Math.max(0, cL.y > 6 && cR.y > 6 ? 1 : 0) : 0;
  const half = (m.f * m.D) / 2;
  const sL = -m.swing * (cR.x / half) * (seg.x1 >= seg.x0 ? 1 : 1);
  const sR = -m.swing * (cL.x / half);
  void flight;
  return {
    footL: { x: lerp(-52, -52 + cL.x, w), y: w * cL.y, rot: w * cL.rot },
    footR: { x: lerp(52, 52 + cR.x, w), y: w * cR.y, rot: w * cR.rot },
    crouch: lerp(6 + 1.5 * idleSway, cr, w),
    rootY: 0,
    lean: w * m.lean,
    armL: { ang: lerp(0.08, m.armBase - sL, w), reach: lerp(0.96, m.reach, w) },
    armR: { ang: lerp(0.08, m.armBase - sR, w), reach: lerp(0.96, m.reach, w) },
    w,
  };
}

// ---------------------------------------------------------------------------
// Frame structure
// ---------------------------------------------------------------------------
export interface CharFrame {
  visible: boolean;
  x: number;
  y: number;
  facing: number;
  pose: Pose;
  face: Face;
  mouth: ReturnType<typeof mouthNow>;
  blink: number;
  lagX: number;
  lagY: number;
  props: PropState;
  seed: number;
}
export interface NoteDef {
  value: number;
  ts: number;
  x0: number;
  y0: number;
  vx: number;
  vy: number;
  ph: number;
  landT: number;
  lx: number;
  ly: number;
  lrot: number;
}
export interface Frame {
  t: number;
  cam: Cam;
  hero: CharFrame;
  roomie: CharFrame;
  world: WorldState;
  dust: { x: number; y: number; r: number; a: number }[];
  gestureNotes: NoteDef[];
  speedLines: number;
  impact: { x: number; y: number; k: number } | null;
}

// ---------------------------------------------------------------------------
// notes (money burst, deterministic ballistic + flutter, they LAND and stay)
// ---------------------------------------------------------------------------
const TAU = 0.55;
function notePos(n: NoteDef, t: number) {
  const u = Math.max(0, t - n.ts);
  const e = 1 - Math.exp(-u / TAU);
  const vt = 270; // terminal fall speed
  const wind = 26;
  const flut = Math.sin(u * 5.2 + n.ph) * 38 * Math.min(1, u * 2);
  return {
    x: n.x0 + wind * u + n.vx * TAU * e + flut,
    y: n.y0 + vt * u + (n.vy - vt) * TAU * e,
    rot: Math.sin(u * 5.2 + n.ph + 1.2) * 0.7 + n.vx * 0.001 * u,
    flat: 0,
  };
}
function makeNotes(): NoteDef[] {
  const out: NoteDef[] = [];
  const spec: [number, number][] = [
    [10, T.n10],
    [20, T.n20],
    [50, T.n50],
    [100, T.n100],
  ];
  let i = 0;
  for (const [value, ts] of spec) {
    for (let k = 0; k < 3; k++) {
      const r = rnd(i * 3.7 + 1);
      const n: NoteDef = {
        value,
        ts: ts + k * 0.07,
        x0: 640 + k * 14,
        y0: 880,
        vx: -260 + r * 700,
        vy: -820 - rnd(i * 9.1) * 330,
        ph: r * 6.28,
        landT: 0,
        lx: 0,
        ly: 0,
        lrot: 0,
      };
      // find landing time
      const floorY = 1390 + rnd(i * 5.5) * 110;
      let tt = n.ts;
      while (tt < n.ts + 12) {
        tt += 0.01;
        if (notePos(n, tt).y >= floorY && tt > n.ts + 0.5) break;
      }
      const p = notePos(n, tt);
      n.landT = tt;
      n.lx = p.x;
      n.ly = floorY;
      n.lrot = (rnd(i * 2.3) - 0.5) * 0.9;
      out.push(n);
      i++;
    }
  }
  return out;
}
export const NOTES = makeNotes();
export function noteDraw(n: NoteDef, t: number): { x: number; y: number; rot: number; flat: number } | null {
  if (t < n.ts) return null;
  if (t >= n.landT) return { x: n.lx, y: n.ly, rot: n.lrot, flat: 1 };
  const p = notePos(n, t);
  const k = clamp((t - (n.landT - 0.25)) / 0.25); // settles flat as it lands
  return { x: p.x, y: p.y, rot: lerp(p.rot, n.lrot, k), flat: k };
}

// ---------------------------------------------------------------------------
// face scripts
// ---------------------------------------------------------------------------
const HERO_FACE: FaceKey[] = [
  { t: 0, e: "deadpan" },
  { t: 0.5, e: "stunned", tr: 0.3 },
  { t: T.tragedy - 0.1, e: "stunned" },
  { t: T.tragedy + 0.25, e: "worry", tr: 0.3 },
  { t: T.twenty + 0.1, e: "shock", k: 0.6, tr: 0.18 },
  { t: T.twenty + 0.7, e: "worry", k: 0.9, tr: 0.3 },
  { t: T.lakh + 0.1, e: "plead", k: 0.7, tr: 0.25 },
  { t: T.iphone, e: "dream", tr: 0.25 },
  { t: 4.7, e: "dream" },
  { t: 5.05, e: "stunned", k: 1, tr: 0.3 },
  { t: 5.7, e: "helpless", tr: 0.5 },
  { t: T.mess + 0.1, e: "cry", k: 0.65, tr: 0.5 },
  { t: 7.2, e: "worry", tr: 0.4 },
  { t: T.kidney - 0.08, e: "shock", tr: 0.15 },
  { t: T.kidney + 0.6, e: "gulp", tr: 0.25 },
  { t: T.direct - 0.15, e: "determined", k: 0.7, tr: 0.25 },
  { t: T.social - 0.1, e: "scheme", k: 0.85, tr: 0.4 },
  { t: 10.3, e: "sidegrin", tr: 0.3 },
  { t: 11.05, e: "scheme", tr: 0.35 },
  { t: T.abdar - 0.1, e: "smug", tr: 0.3 },
  { t: 13.4, e: "think", tr: 0.35 },
  { t: T.cup - 0.3, e: "amused", tr: 0.25 },
  { t: T.cup + 0.7, e: "warm", tr: 0.3 },
  { t: T.n10 - 0.25, e: "excited", tr: 0.2 },
  { t: T.n50, e: "laugh", k: 0.75, tr: 0.2 },
  { t: T.push - 0.4, e: "grin", tr: 0.25 },
  { t: T.push + 0.05, e: "plead", tr: 0.25 },
  { t: 18.35, e: "determined", tr: 0.2 },
  { t: 19.9, e: "excited", k: 0.7, tr: 0.2 },
  { t: 20.6, e: "think", k: 0.7, tr: 0.35 },
  { t: 22.2, e: "smug", tr: 0.3 },
  { t: T.sponsor - 0.2, e: "scheme", tr: 0.3 },
  { t: 23.7, e: "wink", tr: 0.15 },
  { t: 24.15, e: "grin", tr: 0.2 },
  { t: T.qr - 1.0, e: "excited", k: 0.85, tr: 0.3 },
  { t: T.scan - 0.1, e: "amused", tr: 0.3 },
  { t: T.tomorrow - 1.2, e: "scheme", k: 0.8, tr: 0.4 },
  { t: 29.1, e: "wink", tr: 0.15 },
  { t: 29.5, e: "grin", tr: 0.25 },
];
const ROOMIE_FACE: FaceKey[] = [
  { t: 0, e: "bored" },
  { t: 0.1, e: "shock", k: 0.9, tr: 0.1 },
  { t: 0.9, e: "amused", k: 0.5, tr: 0.4 },
  { t: 1.8, e: "bored", k: 0.7, tr: 0.4 },
  { t: T.twenty + 0.3, e: "amused", tr: 0.3 },
  { t: T.lakh + 0.2, e: "laugh", k: 0.8, tr: 0.25 },
  { t: 4.7, e: "amused", k: 0.7, tr: 0.4 },
  { t: 5.8, e: "warm", k: 0.7, tr: 0.5 },
  { t: 6.9, e: "worry", k: 0.6, tr: 0.4 },
  { t: T.kidney, e: "gasp", tr: 0.12 },
  { t: T.kidney + 0.7, e: "laugh", k: 0.9, tr: 0.2 },
  { t: 10.0, e: "amused", tr: 0.4 },
  { t: 11.3, e: "think", k: 0.8, tr: 0.4 },
  { t: T.cup, e: "amused", k: 0.8, tr: 0.3 },
  { t: T.n10, e: "shock", k: 0.9, tr: 0.12 },
  { t: T.n50, e: "laugh", tr: 0.2 },
  { t: T.push, e: "gasp", k: 0.7, tr: 0.15 },
  { t: 19.2, e: "amused", tr: 0.4 },
  { t: 21.5, e: "think", k: 0.7, tr: 0.4 },
  { t: T.sponsor, e: "grin", tr: 0.3 },
  { t: 25.0, e: "excited", k: 0.8, tr: 0.3 },
  { t: T.scan + 0.2, e: "warm", tr: 0.3 },
  { t: 28.2, e: "grin", tr: 0.3 },
];

// ---------------------------------------------------------------------------
// camera
// ---------------------------------------------------------------------------
const CAMX: Key[] = [[0, 560], [2.6, 520], [4.9, 520], [9.0, 520], [9.8, 560], [11, 565], [14, 545], [18.1, 560], [18.9, 760], [20.1, 1080], [20.7, 1130], [22.5, 1160], [24.2, 1120], [30, 1130]];
const CAMY: Key[] = [[0, 960], [5.0, 960], [5.55, 905], [8.4, 880], [9.2, 950], [14, 960], [19, 975], [20.6, 935], [24, 935], [30, 945]];
const CAMZ: Key[] = [[0, 1.0], [2.5, 1.04], [4.9, 1.14], [5.0, 1.14], [5.6, 2.1], [8.4, 2.35], [9.0, 1.5], [9.9, 1.26], [14.0, 1.3], [14.5, 1.42], [15.9, 1.34], [17.0, 1.2], [17.9, 1.48], [18.4, 1.2], [19.9, 1.12], [20.6, 1.45], [22.4, 1.5], [24.0, 1.3], [26.0, 1.22], [29.9, 1.36]];

function shake(t: number): { x: number; y: number } {
  const imp: [number, number][] = [[0.08, 26], [19.95, 9], [T.n10 + 0.45, 6], [5.0, 5]];
  let a = 0;
  for (const [ti, amp] of imp) if (t >= ti) a += amp * Math.exp(-(t - ti) * 7);
  return { x: Math.sin(t * 61) * a, y: Math.cos(t * 53) * a * 0.8 };
}

// ---------------------------------------------------------------------------
// main evaluation
// ---------------------------------------------------------------------------
const heroFaceKeys = HERO_FACE;
const roomieFaceKeys = ROOMIE_FACE;

const CALC_TEXT = (t: number) => {
  if (t < T.lakh - 0.2) return "20";
  const s = "200000";
  const n = Math.min(s.length, Math.floor((t - (T.lakh - 0.2)) * 14) + 1);
  return s.slice(0, n);
};

function heroState(t: number): { pose: Pose; x: number; y: number; face: Face; props: PropState; blink: number; visible: boolean; headY: number; extra: { jumpY: number } } {
  const lo = locoAt(t);
  const pose = defPose();
  const x = rootX(t);

  // ---- jump (money burst) ----
  const J0 = 16.0;
  const jt = (t - J0) / 0.5;
  const jumping = jt >= 0 && jt <= 1;
  const antic = t > J0 - 0.2 && t < J0 ? smooth((t - (J0 - 0.2)) / 0.2) : 0;
  const land = t > J0 + 0.5 ? Math.exp(-(t - (J0 + 0.5)) * 7) : 0;
  const jumpY = jumping ? 130 * 4 * jt * (1 - jt) : 0;
  const airT = jumping ? jt : 0;

  // ---- braking at the whiteboard ----
  const brake = t > 19.75 && t < 20.4 ? Math.sin(((t - 19.75) / 0.65) * Math.PI) : 0;

  pose.footL = { ...lo.footL };
  pose.footR = { ...lo.footR };
  pose.crouch = lo.crouch + antic * 62 + land * 46 + brake * 26 + 8 * ramp(t, 17.7, 17.95) * (1 - ramp(t, 18.2, 18.4)) - 4 * ramp(t, 9.0, 9.3) * (1 - ramp(t, 10.5, 11));
  pose.rootY = jumpY;
  pose.squash = 1 - antic * 0.07 - land * 0.08 + (jumping ? Math.sin(Math.PI * jt) * 0.05 : 0) - brake * 0.04;
  if (jumping) {
    pose.footL.y = jumpY * 0.8 + 6 + Math.sin(airT * Math.PI) * 18;
    pose.footR.y = jumpY * 0.8 + 6;
    pose.footL.x = -44;
    pose.footR.x = 62;
    pose.footL.rot = 0.5;
    pose.footR.rot = 0.5;
  }
  // idle breathing, weight shift (feet stay planted)
  pose.breath = Math.sin(t * 2.1) * 0.9 * (1 - lo.w * 0.5);
  pose.hipX = Math.sin(t * 1.15) * 9 * (1 - lo.w);
  pose.lean =
    lo.lean +
    track(
      [[0, 0.04], [2.6, 0.02], [3.2, 0.0], [4.0, 0.07], [5.0, 0.04], [5.8, 0.1], [8.3, 0.02], [9.3, -0.06], [11, -0.03], [12.4, 0.02], [14.0, 0.1], [14.9, -0.07], [15.7, 0.03], [17.0, -0.08], [17.9, 0.18], [18.35, 0.12], [20.0, -0.12], [20.6, 0.07], [22.4, 0.05], [23.0, -0.05], [24.1, 0.0], [26, 0.02], [28, 0.05], [29.4, -0.05]],
      t
    ) +
    antic * 0.22 -
    (jumping ? 0.12 : 0) +
    brake * -0.18;
  pose.turn = track([[0, 0.55], [2.7, 0.5], [3.1, 0.0], [4.4, 0.0], [5, 0.2], [9, 0.1], [10, 0.0], [11.2, 0.6], [14.3, 0.6], [17.5, 0.0], [18.3, 0.7], [20.4, 0.75], [22.4, 0.7], [22.9, 0.0], [30, 0.0]], t);
  pose.headNod = track([[0, 0.5], [1.0, 0.8], [1.3, 0.1], [2.1, 0.7], [3.1, 0.0], [3.6, 0.5], [4.0, -0.2], [5.0, 0.2], [6.0, 0.6], [7.6, 0.3], [8.8, 0.0], [11, 0.0], [14.4, 0.4], [15.0, -0.5], [15.8, 0.0], [17.9, 0.5], [18.5, 0.1], [20.5, 0.5], [22.3, 0.5], [23.0, 0.0], [24.3, 0.0], [25.4, 0.4], [26.6, 0.5], [27.8, 0.0], [29.5, 0.0]], t);
  pose.headTilt =
    track([[0, 0.02], [5.5, 0.08], [8.0, 0.1], [9.5, -0.08], [12, 0.04], [17.9, 0.12], [23.2, -0.1], [27, -0.05], [30, 0.0]], t) + Math.sin(t * 1.7) * 0.012;

  // ---- arms ----
  const kyL: AK[] = [
    { t: 0.3, ang: 1.25, reach: 0.62 },
    { t: 3.45, ang: 1.25, reach: 0.62 },
    { t: 3.95, ang: 2.8, reach: 0.92, osc: 0.05, oscF: 20, rot: -0.1 },
    { t: 4.6, ang: 2.8, reach: 0.92, osc: 0.05, oscF: 20, rot: -0.1 },
    { t: 5.1, ang: 1.3, reach: 0.5 },
    { t: 5.7, ang: 1.0, reach: 0.4, osc: 0.1, oscF: 25 },
    { t: 6.3, ang: 0.45, reach: 0.5 }, // calc into pocket
    { t: 7.7, ang: 0.3, reach: 0.9 },
    { t: 8.7, ang: 0.25, reach: 0.6 },
    { t: 9.3, ang: 1.6, reach: 0.78, rot: -0.12 }, // pull out phone
    { t: 10.1, ang: 1.75, reach: 0.82, osc: 0.06, oscF: 9, rot: -0.15 },
    { t: 11.1, ang: 0.55, reach: 0.82, rot: 0 },
    { t: 15.9, ang: 0.55, reach: 0.82 },
    { t: 16.2, ang: 2.5, reach: 0.9, osc: 0.2, oscF: 14, rot: -0.2 }, // cheer with phone
    { t: 17.4, ang: 2.3, reach: 0.9, osc: 0.2, oscF: 14 },
    { t: 17.95, ang: 1.35, reach: 0.42, osc: 0.04, oscF: 12, rot: -0.1 }, // pleading hands
    { t: 18.4, ang: 1.3, reach: 0.5 },
    { t: 18.6, ang: 0.3, reach: 0.9, ov: 0 }, // run (loco swing)
    { t: 20.0, ang: 0.3, reach: 0.9, ov: 0 },
    { t: 20.4, ang: 0.5, reach: 0.85, ov: 1 },
    { t: 23.2, ang: 0.5, reach: 0.85 },
    { t: 24.2, ang: 1.55, reach: 0.62, osc: 0.1, oscF: 6, rot: 0.1 }, // phone up, scanning
    { t: 25.6, ang: 1.5, reach: 0.64, osc: 0.1, oscF: 6, rot: 0.1 },
    { t: 26.0, ang: 1.0, reach: 0.78, osc: 0.16, oscF: 7 },
    { t: 27.5, ang: 1.0, reach: 0.78, osc: 0.1, oscF: 7 },
    { t: 29.0, ang: 1.55, reach: 0.62, osc: 0.1, oscF: 6 },
  ];
  const penP = clamp(track([[20.9, 0], [22.35, 1]], t, "linear"));
  const p1 = clamp(penP / 0.72);
  const p2 = clamp((penP - 0.72) / 0.28);
  const penX = penP < 0.72 ? BOARD.x + 18 + p1 * 190 : BOARD.x + BOARD.w - 70 + Math.sin(p2 * 9) * 8;
  const penY = penP < 0.72 ? BOARD.y + 106 + Math.sin(p1 * 34) * 9 : BOARD.y + 190 + p2 * 70 + Math.cos(p2 * 11) * 16;
  const kyR: AK[] = [
    { t: 0.3, ang: 1.15, reach: 0.6 },
    { t: 1.9, ang: 1.15, reach: 0.6 },
    { t: T.twenty - 0.25, ang: 1.95, reach: 0.78, osc: 0.06, oscF: 18, rot: 0.15 }, // note up
    { t: T.twenty + 0.9, ang: 1.95, reach: 0.78, osc: 0.06, oscF: 18 },
    { t: 3.3, ang: 1.2, reach: 0.55 },
    { t: 5.0, ang: 1.3, reach: 0.45, osc: 0.1, oscF: 24 },
    { t: 6.3, ang: 0.45, reach: 0.5 }, // note into pocket
    { t: 7.4, ang: 0.4, reach: 0.9 },
    { t: T.kidney - 0.1, ang: 0.6, reach: 0.35, hand: "fist" }, // grabs own side
    { t: T.kidney + 0.9, ang: 0.6, reach: 0.35, osc: 0.1, oscF: 22, hand: "fist" },
    { t: 8.9, ang: 0.3, reach: 0.9 },
    { t: 9.7, ang: 1.5, reach: 0.8, hand: "flat" },
    { t: 11.0, ang: 2.5, reach: 0.48, hand: "fist" }, // hand to chin, scheming
    { t: 11.9, ang: 2.5, reach: 0.48, hand: "fist" },
    { t: T.abdar - 0.15, ang: 2.75, reach: 0.9, hand: "point" }, // one demand
    { t: T.abdar + 0.7, ang: 2.75, reach: 0.9, hand: "point", osc: 0.07, oscF: 10 },
    { t: 13.8, ang: 0.9, reach: 0.7, hand: "open" },
    { t: T.cup - 0.12, ang: 0.8, reach: 0.9, w: 1, wx: DESK.x + 64, wy: DESK.top - 18 }, // grab cup
    { t: T.cup + 0.4, ang: 0.8, reach: 0.9, w: 1, wx: DESK.x + 64, wy: DESK.top - 18 },
    { t: T.cup + 0.75, ang: 2.75, reach: 0.44 }, // sip
    { t: T.cup + 1.15, ang: 2.75, reach: 0.44 },
    { t: 15.72, ang: 0.8, reach: 0.9, w: 1, wx: DESK.x + 64, wy: DESK.top - 18 }, // put back
    { t: 15.82, ang: 0.8, reach: 0.9, w: 1, wx: DESK.x + 64, wy: DESK.top - 18 },
    { t: 15.95, ang: 2.3, reach: 0.9 },
    { t: T.n10 + 0.05, ang: 2.8, reach: 1.0, osc: 0.2, oscF: 16 },
    { t: T.n20, ang: 1.9, reach: 0.8 },
    { t: T.n20 + 0.15, ang: 2.9, reach: 1.0 },
    { t: T.n50, ang: 1.8, reach: 0.8 },
    { t: T.n50 + 0.15, ang: 2.9, reach: 1.0 },
    { t: T.n100, ang: 1.7, reach: 0.8 },
    { t: T.n100 + 0.15, ang: 3.0, reach: 1.0, osc: 0.12, oscF: 14 },
    { t: 17.75, ang: 1.4, reach: 0.42, osc: 0.04, oscF: 12 }, // beg
    { t: 18.4, ang: 1.3, reach: 0.5 },
    { t: 18.6, ang: 0.3, reach: 0.9, ov: 0 },
    { t: 19.8, ang: 0.3, reach: 0.9, ov: 0 },
    { t: 20.05, ang: 1.0, reach: 0.9, w: 1, wx: BOARD.x + 70, wy: BOARD.y + BOARD.h + 2 }, // marker tray
    { t: 20.55, ang: 1.0, reach: 0.9, w: 1, wx: BOARD.x + 70, wy: BOARD.y + BOARD.h + 2 },
    { t: 20.9, ang: 1.4, reach: 0.9, w: 1, wx: BOARD.x + 18, wy: BOARD.y + 106 },
    { t: 22.35, ang: 1.4, reach: 0.9, w: 1, wx: penX, wy: penY },
    { t: 22.8, ang: 1.2, reach: 0.9, w: 0 },
    { t: T.sponsor - 0.2, ang: 1.7, reach: 0.85 },
    { t: T.sponsor + 0.3, ang: 1.7, reach: 0.85, osc: 0.09, oscF: 11, hand: "point" }, // marker jab at the board
    { t: 24.0, ang: 1.6, reach: 0.8, hand: "point" },
    { t: 24.4, ang: 0.45, reach: 0.95, hand: "point", osc: 0.08, oscF: 9 }, // points DOWN at comments
    { t: 29.9, ang: 0.35, reach: 0.95, hand: "point", osc: 0.1, oscF: 9 },
  ];
  // live pen target while writing
  const live = (k: AK[]) => k.map((q) => (q.t === 22.35 ? { ...q, wx: penX, wy: penY } : q));
  void live;
  let kR = kyR;
  if (t > 20.85 && t < 22.5) {
    // writing: pen follows progress continuously
    kR = [
      ...kyR.filter((q) => q.t < 20.8),
      { t: 20.85, ang: 1.4, reach: 0.9, w: 1, wx: penX, wy: penY },
      { t: 22.5, ang: 1.4, reach: 0.9, w: 1, wx: penX, wy: penY },
    ];
  }
  pose.armL = armAt(kyL, t, lo.armL);
  pose.armR = armAt(kR, t, lo.armR);
  if (pose.armL.ang === undefined) pose.armL = defArm();
  // jump arms fly up
  if (jumping) {
    pose.armL.ang = lerp(pose.armL.ang, 2.7, 0.7);
    pose.armR.ang = lerp(pose.armR.ang, 2.9, 0.7);
    pose.armL.reach = 0.95;
    pose.armR.reach = 0.95;
  }
  // idle sway on free arms
  const idle = 1 - lo.w;
  pose.armL.ang += Math.sin(t * 1.5) * 0.025 * idle;
  pose.armR.ang += Math.sin(t * 1.3 + 1) * 0.025 * idle;

  // holds
  const holdL: [number, string][] = [[0.3, "calc"], [6.45, ""], [9.4, "phone"]];
  const holdR: [number, string][] = [[0.3, "note"], [6.45, ""], [T.cup + 0.4, "cup"], [15.8, ""], [20.5, "marker"], [24.15, ""]];
  pose.armL.hold = holdAt(holdL, t);
  pose.armR.hold = holdAt(holdR, t);

  // gaze dir (added to face pupils) comes via face keys + overrides below
  const face0 = faceAt(heroFaceKeys, t);
  const gaze = {
    x: track([[0, -0.2], [1.0, 0.3], [1.4, 0.0], [2.2, 0.0], [2.6, 0.5], [3.1, 0.0], [3.6, 0.2], [3.9, 0.7], [4.1, 0.0], [5.0, 0], [6.0, 0.0], [8.0, 0.4], [8.5, 0.0], [10, 0.0], [11.5, 0.7], [12.5, 0.9], [13.5, 0.0], [14.3, 0.2], [15.6, 0.0], [17, 0.0], [18.3, 0.9], [20.6, 0.9], [22.3, 0.7], [23.0, 0.0], [30, 0.0]], t),
    y: track([[0, 0.6], [1.0, 0.8], [1.4, 0.0], [2.0, 0.7], [2.6, 0.0], [3.0, 0.8], [3.6, 0.0], [3.9, -0.2], [4.9, -0.1], [5.6, 0.2], [6.2, 0.7], [7.0, 0.4], [8.5, 0.0], [11, 0.0], [14.3, 0.7], [15.0, -0.4], [15.8, 0.0], [17.9, -0.3], [20.4, 0.4], [22.3, 0.2], [23.0, 0.0], [25.0, 0.0], [25.8, 0.6], [26.8, 0.0], [30, 0.0]], t),
  };
  const face = { ...face0, px: clamp(face0.px + gaze.x, -1.2, 1.2), py: clamp(face0.py + gaze.y, -1, 1) };
  // breathless panting after the run
  if (t > 19.9 && t < 20.8) {
    const k = Math.sin(((t - 19.9) / 0.9) * Math.PI);
    face.op = Math.max(face.op, 0.25 * k * (0.6 + 0.4 * Math.sin(t * 18)));
    pose.breath += Math.sin(t * 18) * 2 * k;
  }

  const props: PropState = {
    calcText: CALC_TEXT(t),
    phone: t > 24.2 ? "qr" : "feed",
    cupSteam: true,
  };
  const extra = [0.12, 2.65, 4.2, 5.6, 7.85, 9.2, 15.9, 17.95, 20.0, 23.6].map((b) => b + 0.0);
  const blink = blinkAt(t, 11, extra);
  return { pose, x, y: GROUND, face, props, blink, visible: t >= 0.3, headY: 0, extra: { jumpY } };
}

function roomieState(t: number): CharFrame {
  const pose = defPose();
  pose.crouch = 169 + Math.sin(t * 2.3) * 1.5;
  pose.footL = { x: 150, y: 0, rot: 0 };
  pose.footR = { x: 205, y: 0, rot: 0 };
  pose.breath = Math.sin(t * 2.0 + 1) * 0.9;
  // laughing bounce
  const lf = clamp(
    ramp(t, 3.2, 3.5) * (1 - ramp(t, 4.8, 5.1)) +
      ramp(t, T.kidney + 0.6, T.kidney + 0.9) * (1 - ramp(t, 9.6, 10)) +
      ramp(t, T.n50 - 0.1, T.n50) * (1 - ramp(t, 17.9, 18.1)) +
      ramp(t, 23.7, 23.9) * (1 - ramp(t, 24.2, 24.5))
  );
  const bounce = Math.sin(t * 17) * lf;
  pose.rootY = Math.max(0, bounce) * 6;
  pose.lean = 0.02 + bounce * 0.04 - ramp(t, 12.5, 12.9) * 0.04;
  pose.headNod = track([[0, 0.8], [0.4, 0.8], [0.7, -0.1], [1.8, 0.0], [2.2, 0.7], [5.5, 0.1], [8.0, -0.2], [10, 0.3], [11.2, 0.0], [17.6, 0.0], [18.3, 0.0], [19.0, 0.4], [22.0, 0.0], [24.6, 0.2], [26.0, 0.5], [27.5, 0.0], [30, 0.0]], t);
  pose.headTilt = track([[0, 0], [5.8, 0.1], [11.4, -0.1], [16.5, 0.0], [21.5, 0.12], [28, -0.06]], t) + bounce * 0.05;
  pose.turn = track([[0, 0.2], [0.6, 0.9], [12, 0.9], [18, 0.9], [25.0, 0.2], [26.2, 0.8], [30, 0.8]], t);
  // phone-reading arms vs. reactions
  const phoneUp = 1 - ramp(t, 0.15, 0.25) * 1;
  void phoneUp;
  const kR: AK[] = [
    { t: 0, ang: 1.35, reach: 0.55, osc: 0.02, oscF: 7, rot: -0.2 },
    { t: 0.1, ang: 0.6, reach: 0.8, rot: 0 },
    { t: 0.9, ang: 1.35, reach: 0.55, osc: 0.02, oscF: 7, rot: -0.2 },
    { t: 24.7, ang: 1.35, reach: 0.55, rot: -0.2 },
    { t: 25.3, ang: 2.0, reach: 0.72, rot: 0.1, osc: 0.06, oscF: 6 }, // raises phone to scan the QR
    { t: 27.0, ang: 2.0, reach: 0.72, osc: 0.06, oscF: 6 },
    { t: 27.5, ang: 1.4, reach: 0.55 },
    { t: 30, ang: 1.4, reach: 0.55 },
  ];
  const kL: AK[] = [
    { t: 0, ang: 1.2, reach: 0.5 },
    { t: 0.1, ang: 0.4, reach: 0.9 },
    { t: 0.9, ang: 1.2, reach: 0.5 },
    { t: T.kidney - 0.1, ang: 1.2, reach: 0.5 },
    { t: T.kidney + 0.1, ang: 2.5, reach: 0.5, hand: "flat" }, // hand over mouth gasp
    { t: T.kidney + 0.7, ang: 2.5, reach: 0.5, hand: "flat", osc: 0.1, oscF: 18 },
    { t: 9.0, ang: 1.2, reach: 0.5 },
    { t: T.n10, ang: 2.6, reach: 0.9, hand: "open" }, // shock: both hands up
    { t: T.n10 + 0.9, ang: 2.2, reach: 0.9, osc: 0.2, oscF: 12 },
    { t: 17.9, ang: 1.2, reach: 0.5 },
    { t: 23.6, ang: 1.2, reach: 0.5 },
    { t: 23.9, ang: 2.4, reach: 0.9, hand: "fist", osc: 0.1, oscF: 10 },
    { t: 24.5, ang: 1.2, reach: 0.5 },
    { t: 30, ang: 1.2, reach: 0.5 },
  ];
  pose.armR = armAt(kR, t, { ang: 0.1, reach: 0.96 });
  pose.armL = armAt(kL, t, { ang: 0.1, reach: 0.96 });
  pose.armR.hold = "phone";
  pose.armL.hold = "";
  const face = faceAt(roomieFaceKeys, t);
  const props: PropState = { calcText: "", phone: t > 25.2 ? "qr" : "feed", cupSteam: false };
  const m = { open: 0, wide: 0, round: 0, speaking: false, energy: 1 };
  // laughing mouth
  if (lf > 0.05) {
    m.speaking = true;
    m.open = 0.6 * lf * (0.5 + 0.5 * Math.sin(t * 17));
    m.wide = 0.8;
  }
  const sx = 1010;
  return {
    visible: true,
    x: sx,
    y: 1306,
    facing: -1,
    pose,
    face,
    mouth: m,
    blink: blinkAt(t, 5, [T.kidney + 0.2, T.n10 + 0.2, 25.0]),
    lagX: 0,
    lagY: 0,
    props,
    seed: 5,
  };
}

export function evalFrame(t: number): Frame {
  const h = heroState(t);
  const h2 = heroState(Math.max(0, t - 0.1));
  const lagX = clamp((h2.x - h.x) * 0.9 + (h.pose.hipX - h2.pose.hipX) * 0.3, -26, 26);
  const lagY = clamp((h.pose.rootY - h2.pose.rootY) * 0.5 + (h2.pose.crouch - h.pose.crouch) * 0.5 - 0 , -22, 22);
  const m = mouthNow(t);
  const hero: CharFrame = {
    visible: h.visible,
    x: h.x,
    y: h.y,
    facing: 1,
    pose: h.pose,
    face: h.face,
    mouth: m,
    blink: h.blink,
    lagX,
    lagY,
    props: h.props,
    seed: 11,
  };
  const roomie = roomieState(t);
  // roomie hair lag follows its bounce
  const r2 = roomieState(Math.max(0, t - 0.08));
  roomie.lagY = clamp((roomie.pose.rootY - r2.pose.rootY) * -2, -18, 18);

  const sh = shake(t);
  const cam: Cam = { x: track(CAMX, t), y: track(CAMY, t), z: track(CAMZ, t), shakeX: sh.x, shakeY: sh.y };

  // ---- world state ----
  const du = Math.max(0, t - 0.08);
  const door = t < 0.08 ? 0 : 1.42 * (1 - Math.exp(-du * 7) * Math.cos(du * 12) * 1.0);
  const slam = t < 0.08 ? 0 : Math.exp(-du * 2.2) * 1;
  const gust = clamp(0.5 + 0.5 * Math.sin(t * 0.6) * Math.sin(t * 0.23 + 1));
  const lightFlicker = t > 0.08 && t < 0.7 ? (Math.sin(t * 70) > 0 ? 1 : 0.25) : 0.95 + 0.05 * Math.sin(t * 40) > 0.97 && rnd(Math.floor(t * 8)) > 0.97 ? 0.3 : 1;
  const world: WorldState = {
    t,
    door,
    slam,
    cupOnDesk: !(t > T.cup + 0.4 && t < 15.8),
    board: clamp(track([[20.9, 0], [22.35, 1]], t, "linear")),
    boardPenX: 0,
    catAlert: t < 0.08 ? 0 : Math.max(Math.exp(-du * 0.9), (1 - ramp(t, T.n10 + 1.2, T.n10 + 2.2)) * ramp(t, T.n10 - 0.1, T.n10 + 0.2) * 0.8, ramp(t, 18.4, 18.6) * (1 - ramp(t, 19.5, 20.5)) * 0.9),
    mattressDip: 12 + Math.max(0, Math.sin(t * 17)) * 0,
    gust,
    lightFlicker,
    fanSpeed: 13 + Math.sin(t * 0.5) * 1,
    fanAngle: 13 * t + Math.sin(t * 0.5) * 2,
    boardWins: t > 22.5,
  };
  world.mattressDip = 11 + roomie.pose.rootY * 1.2 + Math.sin(t * 17) * 0 + (t > T.kidney ? 0 : 0);

  // dust puffs at footfalls while running + braking
  const dust: Frame["dust"] = [];
  const addDust = (t0: number, x: number, n: number, dur: number) => {
    if (t < t0 || t > t0 + dur) return;
    const u = (t - t0) / dur;
    for (let i = 0; i < n; i++) {
      const r = rnd(i + t0 * 7);
      dust.push({ x: x - 20 - u * (40 + r * 80) * (r > 0.5 ? 1 : 0.4), y: GROUND - 6 - u * (30 + r * 50), r: 10 + r * 14 * (0.5 + u), a: (1 - u) * 0.6 });
    }
  };
  addDust(19.88, rootX(19.88), 7, 0.6);
  addDust(16.5, rootX(16.5), 6, 0.5); // jump landing
  if (t > 18.6 && t < 19.9) {
    // running: a puff on each foot plant
    const per = 0.26;
    const tt = Math.floor(t / per) * per;
    addDust(tt, rootX(tt), 3, 0.3);
  }

  return {
    t,
    cam,
    hero,
    roomie,
    world,
    dust,
    gestureNotes: NOTES,
    speedLines: t > 18.7 && t < 19.8 ? 1 : 0,
    impact: t > T.n10 + 0.5 && t < T.n10 + 0.62 ? { x: 600, y: GROUND, k: 1 } : null,
  };
}

void BED;
void mixFace;
void presetFace;
