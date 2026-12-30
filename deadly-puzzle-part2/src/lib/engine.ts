// ───────────────────────────────────────────────────────────────
// 2D cel-shaded acting engine: pure functions of time -> pose.
// Blink · breathing · sway · lip sync · gestures · camera.
// ───────────────────────────────────────────────────────────────

export type Emotion = "normal" | "happy" | "angry" | "sad" | "shocked" | "thinking" | "fear";
export type HandShape = "relax" | "fist" | "open" | "point";
export type Viseme = "closed" | "small" | "AA" | "OO" | "EE" | "mid";

// ── helpers ────────────────────────────────────────────────────
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => {
  const x = clamp(k);
  return x * x * (3 - 2 * x);
};
const easeOutBack = (k: number) => {
  const c1 = 1.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ── face parameters per emotion ───────────────────────────────
export interface FaceParams {
  lid: number; // 0 open … 1 closed (resting eyelid)
  wide: number; // eye widening
  slant: number; // lid slant, deg (angry +, sad −)
  squint: number; // lower lid raise
  browY: number;
  browAngle: number; // inner end down + (angry) / up − (worry)
  browAsym: number; // extra raise of one brow (doubt)
  smile: number; // −1 frown … 1 smile
  mw: number; // rest mouth half-width
  mh: number; // rest mouth open height
  mshift: number; // mouth pushed sideways
  pupil: number;
  tremble: number;
}

export const EMOTIONS: Record<Emotion, FaceParams> = {
  normal: { lid: 0.06, wide: 0, slant: 0, squint: 0, browY: 0, browAngle: 0, browAsym: 0, smile: 0.1, mw: 15, mh: 0, mshift: 0, pupil: 1, tremble: 0 },
  happy: { lid: 0, wide: 0, slant: 0, squint: 0.55, browY: -5, browAngle: -4, browAsym: 0, smile: 1, mw: 25, mh: 5, mshift: 0, pupil: 1.05, tremble: 0 },
  angry: { lid: 0.22, wide: 0, slant: 15, squint: 0.35, browY: 8, browAngle: 24, browAsym: 0, smile: -0.7, mw: 20, mh: 3, mshift: 0, pupil: 0.85, tremble: 0.1 },
  sad: { lid: 0.32, wide: 0, slant: -11, squint: 0.1, browY: 3, browAngle: -20, browAsym: 0, smile: -0.9, mw: 13, mh: 0, mshift: 0, pupil: 1.1, tremble: 0.2 },
  shocked: { lid: 0, wide: 1, slant: 0, squint: 0, browY: -18, browAngle: -3, browAsym: 0, smile: 0, mw: 12, mh: 24, mshift: 0, pupil: 0.55, tremble: 0.3 },
  thinking: { lid: 0.38, wide: 0, slant: 4, squint: 0.1, browY: -2, browAngle: 4, browAsym: 9, smile: -0.05, mw: 11, mh: 0, mshift: 9, pupil: 1, tremble: 0 },
  fear: { lid: 0, wide: 0.8, slant: 0, squint: 0, browY: -13, browAngle: -22, browAsym: 0, smile: -0.55, mw: 20, mh: 8, mshift: 0, pupil: 0.65, tremble: 1 },
};

export function blendFace(a: FaceParams, b: FaceParams, k: number): FaceParams {
  const out = { ...a } as FaceParams;
  (Object.keys(a) as (keyof FaceParams)[]).forEach((key) => {
    out[key] = lerp(a[key], b[key], k);
  });
  return out;
}

// ── visemes (mouth shapes) ────────────────────────────────────
export const VISEME_SHAPE: Record<Viseme, { w: number; h: number }> = {
  closed: { w: 15, h: 0 },
  small: { w: 12, h: 9 },
  AA: { w: 21, h: 32 },
  OO: { w: 10, h: 17 },
  EE: { w: 27, h: 9 },
  mid: { w: 17, h: 19 },
};

interface VisItem {
  v: Viseme;
  w: number;
  pause?: boolean;
}
export interface VisTrack {
  items: VisItem[];
  cum: number[];
  total: number;
}

const LABIAL = new Set(["প", "ফ", "ব", "ভ", "ম"]);
const isCons = (c: string) => {
  const n = c.charCodeAt(0);
  return (n >= 0x0995 && n <= 0x09b9) || n === 0x09dc || n === 0x09dd || n === 0x09df || n === 0x09ce;
};
const KAR: Record<string, Viseme> = {
  "া": "AA", "ি": "EE", "ী": "EE", "ু": "OO", "ূ": "OO", "ৃ": "small",
  "ে": "EE", "ৈ": "mid", "ো": "OO", "ৌ": "OO",
};
const INDEP: Record<string, Viseme> = {
  "অ": "mid", "আ": "AA", "ই": "EE", "ঈ": "EE", "উ": "OO", "ঊ": "OO", "ঋ": "small",
  "এ": "EE", "ঐ": "mid", "ও": "OO", "ঔ": "OO",
};
const LONG = new Set(["আ", "া", "ঈ", "ী", "ঊ", "ূ", "ো", "ৌ"]);

export function buildTrack(text: string): VisTrack {
  const chars = [...text.replace(/়/g, "")];
  const items: VisItem[] = [];
  const isSep = (c?: string) => !c || /[\s।!?,—\-…'"‘’“”.:;]/.test(c);
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const nx = chars[i + 1];
    if (/\s/.test(c)) {
      items.push({ v: "closed", w: 0.22 });
    } else if ("।!?…—".includes(c)) {
      items.push({ v: "closed", w: 2.4, pause: true });
    } else if (",;:-".includes(c)) {
      items.push({ v: "closed", w: 1.2, pause: true });
    } else if (isCons(c)) {
      const lab = LABIAL.has(c);
      items.push({ v: lab ? "closed" : "small", w: lab ? 0.55 : 0.45 });
      const hasVowelSign = nx !== undefined && (KAR[nx] !== undefined || nx === "্");
      if (!hasVowelSign && !isSep(nx)) items.push({ v: "mid", w: 0.65 });
    } else if (INDEP[c]) {
      items.push({ v: INDEP[c], w: LONG.has(c) ? 1.5 : 1.15 });
    } else if (KAR[c]) {
      items.push({ v: KAR[c], w: LONG.has(c) ? 1.6 : 1.2 });
    } else if ("ংঁঃ".includes(c)) {
      items.push({ v: "small", w: 0.4 });
    }
  }
  if (items.length === 0) items.push({ v: "small", w: 1 });
  const cum: number[] = [];
  let total = 0;
  for (const it of items) {
    cum.push(total);
    total += it.w;
  }
  return { items, cum, total };
}

export function mouthFromTrack(track: VisTrack, p: number): { w: number; h: number; pause: boolean } {
  const pos = clamp(p) * track.total;
  let idx = 0;
  for (let i = track.cum.length - 1; i >= 0; i--) {
    if (pos >= track.cum[i]) {
      idx = i;
      break;
    }
  }
  const cur = track.items[idx];
  const prev = track.items[Math.max(0, idx - 1)];
  const local = (pos - track.cum[idx]) / cur.w;
  const k = smooth(local / 0.45);
  const a = VISEME_SHAPE[prev.v];
  const b = VISEME_SHAPE[cur.v];
  return { w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k), pause: !!cur.pause };
}

// ── lines (speech) ────────────────────────────────────────────
export interface LineAudio {
  buffer: AudioBuffer;
  rate: number; // playback rate
  env: Float32Array; // 0..1 loudness @ envRate (buffer time)
  envRate: number;
  vs: number; // voiced start (playback seconds)
  ve: number; // voiced end (playback seconds)
  dur: number; // playback seconds
}

export type Speaker = "narrator" | "arif";

export interface Line {
  id: string;
  speaker: Speaker;
  text: string; // subtitle
  say: string; // spoken form (numbers as words)
  keys: string[]; // yellow words
  start: number;
  dur: number;
  vs: number; // voiced window start/end (seconds from line start)
  ve: number;
  track: VisTrack;
  audio?: LineAudio;
}

export interface LineDef {
  id: string;
  speaker: Speaker;
  text: string;
  say?: string;
  keys?: string[];
  gap?: number; // seconds of silence before the line
}

export const estimateDur = (say: string) => Math.max(0.9, say.replace(/\s/g, "").length / 11.5 + 0.25);

export function layoutLines(
  defs: LineDef[],
  t0: number,
  audio: Record<string, LineAudio | undefined>,
): Line[] {
  let t = t0;
  return defs.map((d) => {
    const say = d.say ?? d.text;
    const a = audio[d.id];
    t += d.gap ?? 0.25;
    const dur = a ? a.dur : estimateDur(say);
    const line: Line = {
      id: d.id,
      speaker: d.speaker,
      text: d.text,
      say,
      keys: d.keys ?? [],
      start: t,
      dur,
      vs: a ? a.vs : 0.08,
      ve: a ? a.ve : dur - 0.12,
      track: buildTrack(say),
      audio: a,
    };
    t += dur;
    return line;
  });
}

/** time at which a given word/substring of the line is spoken */
export function wordTime(line: Line, sub: string): number {
  const idx = Math.max(0, line.text.indexOf(sub));
  const frac = idx / Math.max(1, line.text.length);
  return line.start + line.vs + frac * (line.ve - line.vs);
}

// ── acting data ───────────────────────────────────────────────
export type PoseName =
  | "fearUp" | "gasp" | "freezeAir" | "chest" | "chin" | "pointBox"
  | "pointRed" | "pointBlue" | "pointBlack" | "reachBlue" | "reachWhite"
  | "clench" | "pointFloor";

type Hand = [number, number, HandShape];
const REST_L: Hand = [-16, 228, "relax"];
const REST_R: Hand = [16, 228, "relax"];

const POSES: Record<PoseName, { l?: Hand; r?: Hand }> = {
  fearUp: { l: [-40, -50, "open"], r: [40, -50, "open"] },
  gasp: { r: [-72, -76, "open"] },
  freezeAir: { l: [-55, -15, "open"], r: [55, -15, "open"] },
  chest: { r: [-78, 48, "open"] },
  chin: { r: [-64, -28, "point"] },
  pointBox: { r: [100, 66, "point"] },
  pointRed: { r: [21, 137, "point"] },
  pointBlue: { r: [68, 142, "point"] },
  pointBlack: { r: [122, 148, "point"] },
  reachBlue: { r: [66, 148, "open"] },
  reachWhite: { r: [55, 40, "point"] },
  clench: { l: [30, 20, "fist"], r: [-30, 20, "fist"] },
  pointFloor: { r: [45, 225, "point"] },
};

export interface Gesture { t: number; hold: number; pose: PoseName; tremble?: number; fall?: number }
export interface HeadFx { t: number; hold: number; fx: "nod" | "shake" | "pullBack" | "down" | "tilt" | "up" }
export interface BodyFx { t: number; hold: number; fx: "shrink" | "lean" | "back" }
export interface PosKey { t: number; x: number; walk?: { t1: number; x1: number } }

export interface Acting {
  emo: { t: number; e: Emotion; d?: number }[];
  gaze: { t: number; x: number; y: number }[];
  gestures: Gesture[];
  head: HeadFx[];
  body: BodyFx[];
  blinks: number[]; // extra emotional blinks
  pos: PosKey[];
  trembleAt?: (t: number) => number; // general fear tremble 0..1
}

export interface CamKey { t: number; cx: number; cy: number; z: number; cut?: boolean }
export interface Shake { t: number; dur: number; amp: number }

export type SfxType = "thud" | "heart" | "drop" | "glitch" | "flat" | "tick" | "tock" | "alarm" | "slide";
export interface SfxEvent { t: number; type: SfxType }

export interface SceneProps {
  scene: "door" | "room";
  gas: number;
  alarm: number;
  monitor: "off" | "note" | "riddle" | "error";
  scratch: number;
  whiteBtn: number;
  doorSlam: number;
  blackout: number;
  glitch: number;
  timerText: string;
  timerMode: "big" | "small" | "hidden";
  endCard: number;
  layers: { drone: number; music: number; hiss: number; alarm: boolean };
  coldTint: number;
}

export interface StoryData {
  title: string;
  duration: number;
  lines: Line[];
  acting: Acting;
  cam: CamKey[];
  shakes: Shake[];
  sfx: SfxEvent[];
  blinkSeed: number;
  props: (t: number) => SceneProps;
}

// ── envelopes ─────────────────────────────────────────────────
function envelope(u: number, hold: number, fall = 0.42, rise = 0.2): number {
  if (u < 0) return 0;
  if (u < rise) return easeOutBack(u / rise);
  if (u < rise + hold) return 1;
  const k = (u - rise - hold) / fall;
  if (k < 1) return 1 - smooth(k);
  const u2 = (k - 1) * fall; // follow-through settle
  if (u2 < 0.5) return -0.05 * Math.exp(-u2 * 6) * Math.sin(u2 * 18);
  return 0;
}

// ── blink ─────────────────────────────────────────────────────
export function makeBlinks(extra: number[], seed: number, end: number): number[] {
  const r = rng(seed);
  const out: number[] = [...extra];
  let t = 0.9 + r() * 1.2;
  while (t < end + 4) {
    if (!extra.some((e) => Math.abs(e - t) < 0.7)) out.push(t);
    t += 2 + r() * 2; // every 2–4 s
  }
  return out.sort((a, b) => a - b);
}

function blinkAmount(t: number, times: number[]): number {
  for (const b of times) {
    const u = t - b;
    if (u < 0) break;
    if (u > 0.2) continue;
    if (u < 0.06) return smooth(u / 0.06); // close
    if (u < 0.125) return 1; // fully closed (≥ 2 frames @24fps)
    return 1 - smooth((u - 0.125) / 0.075); // open
  }
  return 0;
}

// ── sampling of keyed values ──────────────────────────────────
function sampleKeys<T extends { t: number }>(
  keys: T[],
  t: number,
  fallback: T,
): { a: T; b: T; k: number } {
  let i = -1;
  for (let j = 0; j < keys.length; j++) {
    if (keys[j].t <= t) i = j;
    else break;
  }
  if (i < 0) return { a: fallback, b: fallback, k: 1 };
  return { a: i > 0 ? keys[i - 1] : fallback, b: keys[i], k: 0 };
}

// ── frame output ──────────────────────────────────────────────
export interface ArifFrame {
  x: number;
  scale: number;
  rootRot: number;
  hipShift: number;
  breath: number;
  shoulderLift: number;
  lean: number;
  shrink: number;
  head: { dx: number; dy: number; rot: number; sc: number; turn: number };
  eye: {
    lookX: number; lookY: number; closeL: number; closeR: number;
    wide: number; slant: number; squint: number; pupil: number;
  };
  brow: { y: number; angle: number; lExtra: number; rExtra: number };
  mouth: { w: number; h: number; corner: number; mid: number; tremble: number; shift: number; speaking: boolean };
  arms: { l: [number, number, HandShape]; r: [number, number, HandShape] };
  feet: { lx: number; ly: number; rx: number; ry: number };
  blush: number;
  faceName: Emotion;
}

export interface Frame {
  arif: ArifFrame;
  cam: { cx: number; cy: number; z: number };
  line: Line | null;
  props: SceneProps;
}

const BASE_FACE_X = 40; // foot spread

export function evaluate(story: StoryData, t: number, blinkTimes: number[]): Frame {
  const A = story.acting;

  // ── emotion
  const ek = sampleKeys(A.emo, t, { t: -99, e: "normal" as Emotion, d: 0.3 });
  const dur = ek.b.d ?? 0.3;
  const kEmo = ek.b.t < -50 ? 1 : smooth((t - ek.b.t) / dur);
  const face = blendFace(EMOTIONS[ek.a.e], EMOTIONS[ek.b.e], kEmo);
  const faceName = kEmo > 0.5 ? ek.b.e : ek.a.e;

  // ── gaze
  const gk = sampleKeys(A.gaze, t, { t: -99, x: 0, y: 0 });
  const kg = gk.b.t < -50 ? 1 : smooth((t - gk.b.t) / 0.22);
  let lookX = lerp(gk.a.x, gk.b.x, kg);
  let lookY = lerp(gk.a.y, gk.b.y, kg);
  lookX += Math.sin(t * 1.7) * 0.025 + Math.sin(t * 5.3) * 0.01; // micro saccades
  lookY += Math.sin(t * 1.3 + 1) * 0.02;

  // ── lines / speaking
  const line = story.lines.find((l) => t >= l.start && t < l.start + l.dur + 0.05) ?? null;
  const arifSpeaking = !!line && line.speaker === "arif";

  // ── general tremble (fear)
  const gen = A.trembleAt ? A.trembleAt(t) : 0;
  const trem = clamp(face.tremble * 0.6 + gen);

  // ── idle: breathing, sway, weight shift (always on)
  const energy = arifSpeaking ? 0.6 : 1;
  const breath = Math.sin((t * Math.PI * 2) / 3.4);
  const sway = Math.sin((t * Math.PI * 2) / 6.2) * 0.7 * energy;
  const shift = Math.sin((t * Math.PI * 2) / 9.5) * 7 * energy;

  // ── body fx
  let lean = 0;
  let shrink = 0;
  let backFx = 0;
  for (const b of A.body) {
    const e = envelope(t - b.t, b.hold, 0.6, 0.3);
    if (b.fx === "lean") lean += e;
    if (b.fx === "shrink") shrink += e;
    if (b.fx === "back") backFx += e;
  }

  // ── head fx
  const head = { dx: 0, dy: 0, rot: 0, sc: 1, turn: 0 };
  for (const h of A.head) {
    const u = t - h.t;
    if (u < -0.01) continue;
    const e = envelope(u, h.hold, 0.5, 0.18);
    switch (h.fx) {
      case "nod": {
        const w = u >= 0 && u < 0.9 ? Math.sin((u / 0.45) * Math.PI * 2) * Math.sin((u / 0.9) * Math.PI) : 0;
        head.dy += w * 9;
        head.rot += w * 1.5;
        break;
      }
      case "shake": {
        const w = u >= 0 && u < 1.1 ? Math.sin((u / 0.37) * Math.PI * 2) * Math.sin((u / 1.1) * Math.PI) : 0;
        head.rot += w * 5;
        head.dx += w * 6;
        head.turn += w * 0.5;
        break;
      }
      case "pullBack":
        head.dy += e * 7;
        head.sc *= 1 - e * 0.045;
        head.rot -= e * 2.5;
        break;
      case "down":
        head.dy += e * 12;
        head.rot += e * 1.5;
        break;
      case "up":
        head.dy -= e * 7;
        break;
      case "tilt":
        head.rot += e * 8;
        head.dx += e * 4;
        break;
    }
  }
  // head follows gaze a little (turn toward what it looks at)
  head.turn += lookX * 0.45;
  head.dx += lookX * 6;
  head.dy += lookY * 5;
  head.rot += lookX * 1.5;
  // head breathing + speech nod
  head.dy += breath * 1.2;

  // ── position + walking
  let x = 540;
  let walkP = -1;
  let walkSpan = 0;
  {
    let key: PosKey | null = null;
    for (const k of A.pos) if (k.t <= t) key = k;
    if (key) {
      x = key.x;
      if (key.walk) {
        const p = clamp((t - key.t) / (key.walk.t1 - key.t));
        if (p < 1) {
          walkP = p;
          walkSpan = key.walk.x1 - key.x;
          x = key.x; // body offset is computed from feet below
        } else {
          x = key.walk.x1;
        }
      }
    }
  }
  const SC = 1.3;
  let feet = { lx: -BASE_FACE_X, ly: 0, rx: BASE_FACE_X, ry: 0 };
  let bodyOff = 0;
  if (walkP >= 0) {
    const D = walkSpan / SC;
    const q1 = smooth(clamp(walkP / 0.46));
    const q2 = smooth(clamp((walkP - 0.5) / 0.46));
    const fL = D * q1;
    const fR = D * q2;
    bodyOff = (fL + fR) / 2;
    const liftL = Math.sin(Math.PI * clamp(walkP / 0.46)) * 16;
    const liftR = Math.sin(Math.PI * clamp((walkP - 0.5) / 0.46)) * 16;
    feet = {
      lx: -BASE_FACE_X + (fL - bodyOff),
      ly: -(walkP < 0.48 ? liftL : 0),
      rx: BASE_FACE_X + (fR - bodyOff),
      ry: -(walkP > 0.5 ? liftR : 0),
    };
  }
  x += bodyOff * SC;

  // ── gestures → hand targets
  let lx = REST_L[0], ly = REST_L[1], rx = REST_R[0], ry = REST_R[1];
  let lShape: HandShape = "relax";
  let rShape: HandShape = "relax";
  let lBest = 0.35;
  let rBest = 0.35;
  let gTrem = 0;
  for (const g of A.gestures) {
    const e = envelope(t - g.t, g.hold, g.fall ?? 0.42, 0.2);
    if (e === 0) continue;
    const P = POSES[g.pose];
    if (P.l) {
      lx += e * (P.l[0] - REST_L[0]);
      ly += e * (P.l[1] - REST_L[1]);
      if (e > lBest) { lBest = e; lShape = P.l[2]; }
    }
    if (P.r) {
      rx += e * (P.r[0] - REST_R[0]);
      ry += e * (P.r[1] - REST_R[1]);
      if (e > rBest) { rBest = e; rShape = P.r[2]; }
    }
    gTrem = Math.max(gTrem, (g.tremble ?? 0) * clamp(e));
  }
  // life in the hands: breath drift + tremble
  const hT = trem * 2.2 + gTrem * 3.5;
  lx += Math.sin(t * 1.9) * 1.5 + Math.sin(t * 38) * hT;
  ly += breath * 2.5 + Math.cos(t * 41) * hT;
  rx += Math.sin(t * 1.6 + 1) * 1.5 + Math.cos(t * 36) * hT;
  ry += breath * 2.5 + Math.sin(t * 43) * hT;
  if (walkP >= 0) {
    ly += Math.sin(walkP * Math.PI * 2) * 4;
    ry -= Math.sin(walkP * Math.PI * 2) * 4;
  }

  // ── blink (+ lids)
  const bl = blinkAmount(t, blinkTimes);
  const lidBase = face.lid;
  const closeL = clamp(lidBase + (1 - lidBase) * bl);
  const closeR = closeL;

  // ── mouth + lip sync
  const smileCorner = -face.smile * 9;
  const smileMid = face.smile * 5;
  let mw = face.mw;
  let mh = face.mh;
  let speaking = false;
  if (arifSpeaking && line) {
    const u = t - line.start;
    const inVoice = u >= line.vs - 0.04 && u <= line.ve + 0.05;
    if (inVoice) {
      const p = (u - line.vs) / Math.max(0.1, line.ve - line.vs);
      const m = mouthFromTrack(line.track, p);
      let level = 1;
      if (line.audio) {
        const i = Math.floor(u * line.audio.rate * line.audio.envRate);
        const e = line.audio.env[Math.min(line.audio.env.length - 1, Math.max(0, i))] ?? 0;
        level = smooth((e - 0.05) / 0.2) * (0.55 + 0.45 * Math.min(1, e / 0.5));
      } else {
        level = m.pause ? 0 : 0.85 + 0.15 * Math.sin(u * 23);
      }
      const edge = smooth((u - (line.vs - 0.04)) / 0.06) * smooth((line.ve + 0.05 - u) / 0.06);
      const wFace = (face.mw - 15) * 0.5;
      const sw = m.w + wFace;
      const sh = m.h * level;
      mw = lerp(face.mw, sw, edge);
      mh = lerp(face.mh, sh, edge);
      speaking = true;
    } else {
      mh = Math.min(face.mh, 2);
    }
  }

  // ── brows
  const browLeftExtra = face.browAsym;
  // ── breathing parts
  const hipShift = shift;

  const frame: ArifFrame = {
    x,
    scale: SC,
    rootRot: sway + lean * 0.8 - backFx * 1,
    hipShift,
    breath,
    shoulderLift: breath * 2.5 + shrink * 9 + trem * Math.sin(t * 30) * 0.8,
    lean,
    shrink,
    head: {
      dx: head.dx + hipShift * 0.25,
      dy: head.dy + shrink * 6 + (mh > 14 ? 1.5 : 0),
      rot: head.rot + sway * 0.6,
      sc: head.sc,
      turn: head.turn,
    },
    eye: {
      lookX: clamp(lookX, -1.2, 1.2),
      lookY: clamp(lookY, -1.2, 1.2),
      closeL,
      closeR,
      wide: face.wide,
      slant: face.slant,
      squint: face.squint,
      pupil: face.pupil,
    },
    brow: { y: face.browY, angle: face.browAngle, lExtra: browLeftExtra, rExtra: 0 },
    mouth: {
      w: mw,
      h: Math.max(0, mh),
      corner: smileCorner,
      mid: smileMid,
      tremble: trem * (speaking ? 0.7 : 1),
      shift: face.mshift,
      speaking,
    },
    arms: { l: [lx, ly, lShape], r: [rx, ry, rShape] },
    feet,
    blush: faceName === "happy" ? 1 : 0,
    faceName,
  };

  // ── camera
  let cam = { cx: 540, cy: 960, z: 1 };
  const ck = story.cam;
  let ci = 0;
  for (let i = 0; i < ck.length; i++) if (ck[i].t <= t) ci = i;
  const c0 = ck[ci];
  const c1 = ck[ci + 1];
  if (c0) {
    cam = { cx: c0.cx, cy: c0.cy, z: c0.z };
    if (c1 && !c1.cut) {
      const k = smooth((t - c0.t) / Math.max(0.01, c1.t - c0.t));
      cam = { cx: lerp(c0.cx, c1.cx, k), cy: lerp(c0.cy, c1.cy, k), z: lerp(c0.z, c1.z, k) };
    }
  }
  for (const s of story.shakes) {
    const u = t - s.t;
    if (u >= 0 && u < s.dur) {
      const f = 1 - u / s.dur;
      cam.cx += Math.sin(u * 95) * s.amp * f;
      cam.cy += Math.cos(u * 83) * s.amp * f * 0.8;
    }
  }

  return { arif: frame, cam, line, props: story.props(t) };
}
