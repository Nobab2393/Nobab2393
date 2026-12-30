// Animation core: types, emotion + gesture tables, Bangla lip-sync, pose engine.

export type Kind = "vanta" | "arian" | "kiran" | "sorin";
export type Speaker = Kind | "narrator";
export type Emotion =
  | "normal"
  | "cold"
  | "happy"
  | "angry"
  | "sad"
  | "cry"
  | "shocked"
  | "thinking"
  | "fear"
  | "smirk";
export type Look = "cam" | "L" | "R" | "down" | "up" | "upL" | "upR" | "downL" | "downR";
export type HandType = "fist" | "open" | "point" | "relax";
export type PropKind = "none" | "book" | "device" | "mask";
export type Viseme = "rest" | "closed" | "small" | "mid" | "AA" | "EE" | "OO";
export type HeadMove = "nod" | "shake" | "tilt" | "back" | "down" | "up";
export type MouthMode = "press" | "bite" | "grin" | "sigh";
export type Sfx =
  | "braam"
  | "crunch"
  | "siren"
  | "boom"
  | "glass"
  | "heartbeat"
  | "tick"
  | "whoosh"
  | "clank"
  | "whisper"
  | "zap"
  | "mute"
  | "unmute";
export type Mood = "none" | "dark" | "tragic" | "tense" | "cyber" | "warm";
export type BgId =
  | "ruins"
  | "compound"
  | "city"
  | "timeline"
  | "incursion"
  | "battle"
  | "flash"
  | "darkhold"
  | "throne"
  | "rip"
  | "warm"
  | "crimson"
  | "studio";

export const KINDS: Kind[] = ["vanta", "arian", "kiran", "sorin"];
export const NAMES: Record<Kind, string> = {
  vanta: "লর্ড ভ্যান্টা",
  arian: "আরিয়ান রায়",
  kiran: "কিরণ",
  sorin: "ডক্টর সোরিন",
};

export type GestureName =
  | "openPalms"
  | "point"
  | "raiseFinger"
  | "stop"
  | "freeze"
  | "neck"
  | "heart"
  | "chin"
  | "rub"
  | "defend"
  | "aim"
  | "switch"
  | "facepalm"
  | "gasp"
  | "fist"
  | "maskUp"
  | "maskOff"
  | "book"
  | "raiseArms"
  | "plead";

export interface Cue {
  c: Kind;
  t0: number;
  t1?: number;
  emo?: Emotion;
  g?: GestureName;
  side?: "L" | "R";
  head?: HeadMove;
  look?: Look;
  blink?: boolean;
  mouth?: MouthMode;
  dx?: number;
}

export interface Line {
  who: Speaker;
  text: string; // [[word]] = yellow key word
  t0: number;
  t1: number;
}

export interface Chunk {
  text: string;
  plain: string;
  t0: number;
  t1: number;
  vis: Viseme[];
}
export interface PreparedLine extends Line {
  plain: string;
  chunks: Chunk[];
}

export interface CastMember {
  id: Kind;
  x: number;
  y: number;
  s: number;
  kneel?: boolean;
  look?: Look;
  redEyes?: boolean;
}
export interface PropDef {
  k: "hammer" | "shield" | "shieldHalves" | "dust" | "tornMask" | "helmet" | "dagger" | "reactor";
  x: number;
  y: number;
  s?: number;
  t0?: number;
  t1?: number;
}
export interface CamKey {
  fx: number;
  fy: number;
  z: number;
  follow?: { id: Kind; lx: number; ly: number };
}
export interface Panel {
  bg: BgId;
  cast: CastMember[];
  props?: PropDef[];
  cam?: { from: CamKey; to: CamKey };
  rect?: { x: number; y: number; w: number; h: number };
  circle?: { cx: number; cy: number; r: number };
  timer?: boolean;
}
export interface Shot {
  t0: number;
  t1: number;
  panels: Panel[];
  label?: string;
}
export interface Overlay {
  t0: number;
  t1: number;
  kind: "hook" | "options" | "test";
  text?: string;
  optionOne?: string;
  detailOne?: string;
  optionTwo?: string;
  detailTwo?: string;
}
export interface Project {
  id: string;
  duration: number;
  shots: Shot[];
  cues: Cue[];
  lines: Line[];
  sfx: { t: number; k: Sfx }[];
  moods: { t: number; m: Mood }[];
  overlays: Overlay[];
  maskOffAt?: number;
  theme?: "doomsday";
  characterNames?: Partial<Record<Kind, string>>;
}

// ───────────────────────── pose ─────────────────────────
export const KEYS = [
  "Rx", "Ry", "Lx", "Ly",
  "lidBase", "slant", "browL", "browR", "tilt", "eyeWide", "smile",
  "lookX", "lookY", "mOpen", "mWide", "mRound",
  "headTilt", "headX", "headY", "shrink", "tear",
] as const;
export type PoseKey = (typeof KEYS)[number];
export type Pose = Record<PoseKey, number>;

const RATE: Record<PoseKey, number> = {
  Rx: 8, Ry: 8, Lx: 8, Ly: 8,
  lidBase: 12, slant: 12, browL: 14, browR: 14, tilt: 12, eyeWide: 14, smile: 12,
  lookX: 16, lookY: 16, mOpen: 32, mWide: 32, mRound: 32,
  headTilt: 9, headX: 9, headY: 10, shrink: 5, tear: 3,
};

interface EmoDef {
  lid: number; slant: number; bl: number; br: number; tilt: number; wide: number;
  smile: number; open: number; round: number; hy: number; shrink: number;
  trem: number; tear: number; look?: [number, number];
}
const EMO: Record<Emotion, EmoDef> = {
  normal:   { lid: 0.08, slant: 0,   bl: 0,   br: 0,  tilt: 0,    wide: 1,    smile: 0.15, open: 0,  round: 0,   hy: 0,  shrink: 1,    trem: 0,   tear: 0 },
  cold:     { lid: 0.24, slant: 0.5, bl: 2,   br: 2,  tilt: 0.4,  wide: 1,    smile: 0,    open: 0,  round: 0,   hy: -2, shrink: 1,    trem: 0,   tear: 0 },
  happy:    { lid: 0.2,  slant: -0.2,bl: -4,  br: -4, tilt: -0.2, wide: 1,    smile: 1,    open: 3,  round: 0,   hy: -2, shrink: 1,    trem: 0,   tear: 0 },
  angry:    { lid: 0.32, slant: 1,   bl: 3,   br: 3,  tilt: 1,    wide: 1,    smile: -0.7, open: 0,  round: 0,   hy: 2,  shrink: 1,    trem: 0.15,tear: 0 },
  sad:      { lid: 0.36, slant: -1,  bl: 0,   br: 0,  tilt: -1.2, wide: 1,    smile: -0.9, open: 0,  round: 0,   hy: 9,  shrink: 0.99, trem: 0.2, tear: 0.2, look: [0, 0.7] },
  cry:      { lid: 0.34, slant: -1,  bl: -1,  br: -1, tilt: -1.4, wide: 1,    smile: -1,   open: 2,  round: 0.2, hy: 8,  shrink: 0.98, trem: 0.5, tear: 1 },
  shocked:  { lid: -0.15,slant: 0,   bl: -11, br: -11,tilt: -0.4, wide: 1.3,  smile: -0.2, open: 16, round: 0.5, hy: -8, shrink: 0.98, trem: 0.2, tear: 0 },
  thinking: { lid: 0.3,  slant: 0,   bl: -7,  br: 1,  tilt: 0,    wide: 1,    smile: -0.1, open: 0,  round: 0,   hy: 0,  shrink: 1,    trem: 0,   tear: 0, look: [0.7, -0.8] },
  fear:     { lid: -0.1, slant: 0,   bl: -8,  br: -8, tilt: -1,   wide: 1.2,  smile: -0.6, open: 6,  round: 0.1, hy: -4, shrink: 0.96, trem: 1,   tear: 0.3 },
  smirk:    { lid: 0.22, slant: 0.3, bl: -7,  br: 1,  tilt: 0,    wide: 1,    smile: 0.7,  open: 0,  round: 0,   hy: 0,  shrink: 1,    trem: 0,   tear: 0 },
};

type G = [number, number, HandType];
interface GDef { R: G; L: G; prop?: PropKind; shake?: number; rub?: number }
const REST: G = [86, -270, "relax"];
export const GESTURES: Record<GestureName, GDef> = {
  openPalms:   { R: [190, -375, "open"], L: [190, -375, "open"] },
  point:       { R: [228, -415, "point"], L: REST },
  raiseFinger: { R: [132, -520, "point"], L: REST },
  stop:        { R: [160, -500, "open"], L: REST },
  freeze:      { R: [175, -470, "open"], L: [175, -470, "open"], shake: 0.6 },
  neck:        { R: [62, -480, "open"], L: REST },
  heart:       { R: [30, -372, "open"], L: REST },
  chin:        { R: [112, -470, "point"], L: [30, -350, "relax"] },
  rub:         { R: [34, -345, "open"], L: [34, -345, "open"], rub: 1 },
  defend:      { R: [130, -480, "open"], L: [130, -480, "open"], shake: 0.7 },
  aim:         { R: [212, -445, "fist"], L: [90, -300, "relax"], shake: 0.5 },
  switch:      { R: [70, -345, "fist"], L: [100, -345, "open"], prop: "device", shake: 1 },
  facepalm:    { R: [20, -540, "open"], L: REST },
  gasp:        { R: [24, -500, "open"], L: REST, shake: 0.3 },
  fist:        { R: [150, -480, "fist"], L: REST, shake: 0.8 },
  maskUp:      { R: [42, -505, "open"], L: REST },
  maskOff:     { R: [120, -545, "fist"], L: REST, prop: "mask" },
  book:        { R: [40, -370, "fist"], L: [40, -370, "fist"], prop: "book" },
  raiseArms:   { R: [170, -560, "open"], L: [170, -560, "open"], shake: 0.3 },
  plead:       { R: [75, -390, "open"], L: [75, -390, "open"], shake: 0.6 },
};

const LOOKV: Record<Look, [number, number]> = {
  cam: [0, 0], L: [-1, 0], R: [1, 0], down: [0, 0.8], up: [0, -0.8],
  upL: [-0.8, -0.7], upR: [0.8, -0.7], downL: [-0.8, 0.7], downR: [0.8, 0.7],
};

const VIS: Record<Viseme, { open: number; wide: number; round: number }> = {
  rest: { open: 0, wide: 0, round: 0 },
  closed: { open: 0, wide: 0, round: 0 },
  small: { open: 5, wide: 0.1, round: 0.1 },
  mid: { open: 12, wide: 0.1, round: 0 },
  AA: { open: 22, wide: 0.2, round: 0 },
  EE: { open: 8, wide: 0.8, round: 0 },
  OO: { open: 12, wide: -0.4, round: 1 },
};

export function restPose(): Pose {
  const p = {} as Pose;
  for (const k of KEYS) p[k] = 0;
  p.Rx = REST[0]; p.Ry = REST[1]; p.Lx = REST[0]; p.Ly = REST[1];
  p.eyeWide = 1; p.shrink = 1;
  return p;
}
export function emotionPose(e: Emotion): Pose {
  const p = restPose(); const E = EMO[e];
  p.lidBase = E.lid; p.slant = E.slant; p.browL = E.bl; p.browR = E.br; p.tilt = E.tilt;
  p.eyeWide = E.wide; p.smile = E.smile; p.mOpen = E.open; p.mRound = E.round;
  p.headY = E.hy; p.shrink = E.shrink; p.tear = E.tear;
  if (E.look) { p.lookX = E.look[0]; p.lookY = E.look[1]; }
  return p;
}

// ───────────────────── Bangla lip sync ─────────────────────
const VOWEL_SIGN: Record<string, Viseme> = {
  "া": "AA", "ি": "EE", "ী": "EE", "ু": "OO", "ূ": "OO", "ৃ": "small",
  "ে": "EE", "ৈ": "EE", "ো": "OO", "ৌ": "OO",
};
const IND_VOWEL: Record<string, Viseme> = {
  "অ": "mid", "আ": "AA", "ই": "EE", "ঈ": "EE", "উ": "OO", "ঊ": "OO",
  "ঋ": "small", "এ": "EE", "ঐ": "EE", "ও": "OO", "ঔ": "OO",
};
const LABIAL = new Set(["প", "ফ", "ব", "ভ", "ম"]);
function isConsonant(ch: string) {
  const c = ch.charCodeAt(0);
  return (c >= 0x0995 && c <= 0x09b9) || c === 0x09dc || c === 0x09dd || c === 0x09df;
}
export function visemesFor(s: string): Viseme[] {
  const out: Viseme[] = [];
  let pending = false;
  const flush = () => { if (pending) { out.push("mid"); pending = false; } };
  for (const ch of s) {
    if (VOWEL_SIGN[ch]) { out.push(VOWEL_SIGN[ch]); pending = false; continue; }
    if (ch === "্") { pending = false; continue; }
    flush();
    if (IND_VOWEL[ch]) { out.push(IND_VOWEL[ch]); continue; }
    if (isConsonant(ch)) { out.push(LABIAL.has(ch) ? "closed" : "small"); pending = true; continue; }
    if ("ংঃঁ".includes(ch)) { out.push("small"); continue; }
    if (/\s/.test(ch)) { out.push("rest"); continue; }
    if (/[।!?…—,.:;]/.test(ch)) { out.push("rest", "rest"); continue; }
    if (/[A-Za-z0-9০-৯]/.test(ch)) { out.push("mid"); continue; }
  }
  flush();
  return out;
}

export const stripMarkup = (s: string) => s.replace(/\[\[|\]\]/g, "");

function splitLong(p: string, max: number): string[] {
  if (stripMarkup(p).length <= max) return [p];
  const spaces: number[] = [];
  let depth = 0;
  for (let i = 0; i < p.length; i++) {
    if (p.startsWith("[[", i)) depth++;
    if (p.startsWith("]]", i)) depth--;
    if (p[i] === " " && depth === 0) spaces.push(i);
  }
  if (!spaces.length) return [p];
  const mid = p.length / 2;
  const cut = spaces.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [...splitLong(p.slice(0, cut).trim(), max), ...splitLong(p.slice(cut + 1).trim(), max)];
}

export function prepareLines(lines: Line[]): PreparedLine[] {
  return lines.map((l) => {
    const parts = l.text.match(/[^।!?…—]+[।!?…—]*\s*/g) ?? [l.text];
    const texts: string[] = [];
    for (const p of parts) {
      const q = p.trim();
      if (q) texts.push(...splitLong(q, 38));
    }
    const weights = texts.map((t) => stripMarkup(t).length + (/[।!?…—]$/.test(t) ? 6 : 0));
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    let acc = l.t0;
    const chunks: Chunk[] = texts.map((t, i) => {
      const dur = ((l.t1 - l.t0) * weights[i]) / total;
      const c: Chunk = { text: t, plain: stripMarkup(t), t0: acc, t1: acc + dur, vis: visemesFor(stripMarkup(t)) };
      acc += dur;
      return c;
    });
    return { ...l, plain: stripMarkup(l.text), chunks };
  });
}

// ───────────────────────── engine ─────────────────────────
export interface CharSnap {
  kind: Kind;
  pose: Pose;
  handL: HandType;
  handR: HandType;
  prop: PropKind;
  blink: number;
  breath: number;
  sway: number;
  rot: number;
  maskOn: boolean;
  maskHeld: boolean;
  liftL: number;
  liftR: number;
  dx: number;
  speaking: boolean;
  t: number;
}
export interface Snap {
  t: number;
  chars: Partial<Record<Kind, CharSnap>>;
  sub?: { text: string; who: Speaker };
}

interface RT {
  pose: Pose; dx: number; walk: number; blinkAt: number; blinkStart: number;
  fired: Set<Cue>; handL: HandType; handR: HandType; phase: number; lastGStart: number;
}

export function findShot(p: Project, t: number): Shot | undefined {
  return p.shots.find((s) => t >= s.t0 && t < s.t1) ?? p.shots[p.shots.length - 1];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export class Engine {
  project: Project;
  lines: PreparedLine[];
  cuesBy: Record<Kind, Cue[]>;
  rt: Record<Kind, RT>;

  constructor(project: Project) {
    this.project = project;
    this.lines = prepareLines(project.lines);
    this.cuesBy = { vanta: [], arian: [], kiran: [], sorin: [] };
    for (const c of project.cues) this.cuesBy[c.c].push(c);
    for (const k of KINDS) this.cuesBy[k].sort((a, b) => a.t0 - b.t0);
    this.rt = {} as Record<Kind, RT>;
    this.reset(0);
  }

  reset(t: number) {
    KINDS.forEach((k, i) => {
      this.rt[k] = {
        pose: restPose(), dx: 0, walk: 0, blinkAt: t + 1 + Math.random() * 2 + i * 0.4, blinkStart: -10,
        fired: new Set(), handL: "relax", handR: "relax", phase: i * 1.7 + 0.5, lastGStart: -10,
      };
    });
    const t0 = Math.max(0, t - 1.2);
    this.step(t0, 10);
    for (let x = t0 + 1 / 30; x < t; x += 1 / 30) this.step(x, 1 / 30);
  }

  step(t: number, dt: number): Snap {
    const proj = this.project;
    const shot = findShot(proj, t);
    const castX: Partial<Record<Kind, number>> = {};
    const castLook: Partial<Record<Kind, Look>> = {};
    for (const pn of shot?.panels ?? []) for (const c of pn.cast) { castX[c.id] = c.x; if (c.look) castLook[c.id] = c.look; }

    const activeLines = this.lines.filter((l) => t >= l.t0 && t < l.t1);
    const speakers = new Set<Kind>();
    for (const l of activeLines) if (l.who !== "narrator") speakers.add(l.who);

    const chars: Partial<Record<Kind, CharSnap>> = {};
    for (const kind of KINDS) {
      const r = this.rt[kind];
      const cues = this.cuesBy[kind];
      let emo: Emotion = "normal";
      let lookCue: Look | undefined;
      let dxT = 0;
      for (const c of cues) {
        if (c.t0 > t) break;
        if (c.emo) emo = c.emo;
        if (c.look) lookCue = c.look;
        if (c.dx !== undefined) dxT = c.dx;
      }
      let gCue: Cue | undefined, hCue: Cue | undefined, mCue: Cue | undefined;
      for (const c of cues) {
        const end = c.t1 ?? c.t0 + 1.5;
        if (c.t0 <= t && t < end) {
          if (c.g) gCue = c;
          if (c.head) hCue = c;
          if (c.mouth) mCue = c;
        }
        if (c.blink && c.t0 <= t && t < c.t0 + 0.4 && !r.fired.has(c)) {
          r.fired.add(c);
          r.blinkStart = t;
          r.blinkAt = t + 2.5 + Math.random();
        }
      }

      const E = EMO[emo];
      const tg = emotionPose(emo);
      const mine = castX[kind];
      const speakingNow = speakers.has(kind);

      // eyeline
      let look: Look | undefined = lookCue;
      if (!look && mine !== undefined) {
        const other = [...speakers].find((s) => s !== kind && castX[s] !== undefined);
        if (other !== undefined) look = castX[other]! < mine ? "L" : "R";
        else if (speakingNow) {
          const o = KINDS.find((o) => o !== kind && castX[o] !== undefined);
          if (o) look = castX[o]! < mine ? "L" : "R";
        }
      }
      if (!look && !E.look) look = castLook[kind];
      const lv = look ? LOOKV[look] : E.look ?? LOOKV.cam;
      tg.lookX = lv[0]; tg.lookY = lv[1];

      // mouth
      let speakingNowVis = false;
      if (speakingNow) {
        const line = activeLines.find((l) => l.who === kind)!;
        const ch = line.chunks.find((c) => t >= c.t0 && t < c.t1);
        if (ch && ch.vis.length) {
          const p = (t - ch.t0) / (ch.t1 - ch.t0);
          if (p < 0.88) {
            const v = VIS[ch.vis[Math.min(ch.vis.length - 1, Math.floor((p / 0.88) * ch.vis.length))]];
            const loud = emo === "angry" || emo === "fear" || emo === "shocked" ? 1.15 : 1;
            tg.mOpen = v.open * loud; tg.mWide = v.wide; tg.mRound = v.round;
            tg.smile = E.smile * 0.6;
            speakingNowVis = true;
          } else { tg.mOpen = 0; tg.mWide = 0; tg.mRound = 0; }
        }
      }
      if (!speakingNowVis && mCue) {
        if (mCue.mouth === "press") { tg.smile = -0.3; tg.mWide = -0.35; tg.mOpen = 0; }
        if (mCue.mouth === "bite") { tg.smile = -0.5; tg.mWide = -0.2; tg.mOpen = 0; }
        if (mCue.mouth === "grin") { tg.smile = 1.2; tg.mWide = 0.7; tg.mOpen = 0; }
        if (mCue.mouth === "sigh") { tg.mOpen = 7; tg.mRound = 0.8; tg.mWide = -0.2; }
      }

      // gesture
      let prop: PropKind = "none";
      let shake = E.trem;
      let rub = 0;
      let R: G = REST, L: G = REST;
      if (gCue && gCue.g) {
        const def = GESTURES[gCue.g];
        if (gCue.side === "L") { R = def.L; L = def.R; } else { R = def.R; L = def.L; }
        prop = def.prop ?? "none";
        shake += def.shake ?? 0;
        rub = def.rub ?? 0;
        if (r.lastGStart !== gCue.t0) r.lastGStart = gCue.t0;
      }
      tg.Rx = R[0]; tg.Ry = R[1]; tg.Lx = L[0]; tg.Ly = L[1];

      // head
      let hx = lv[0] * 7, hy = E.hy, ht = lv[0] * 1.5;
      if (hCue && hCue.head) {
        const dur = (hCue.t1 ?? hCue.t0 + 1.5) - hCue.t0;
        const u = clamp((t - hCue.t0) / dur, 0, 1);
        const env = Math.sin(Math.PI * u);
        const trap = Math.min(1, u * 4, (1 - u) * 4);
        switch (hCue.head) {
          case "nod": hy += 6 * Math.sin(4 * Math.PI * u) * env; break;
          case "shake": hx += 9 * Math.sin(6 * Math.PI * u) * env; break;
          case "tilt": ht += 9 * trap; break;
          case "back": hy -= 10 * trap; break;
          case "down": hy += 11 * trap; break;
          case "up": hy -= 6 * trap; break;
        }
      }
      // small follow-through after a gesture starts
      const sinceG = t - r.lastGStart;
      if (sinceG >= 0 && sinceG < 0.7) hy += 4 * Math.exp(-sinceG * 5) * Math.sin(sinceG * 8);
      tg.headX = hx; tg.headY = hy; tg.headTilt = ht;

      // smooth toward targets
      for (const key of KEYS) {
        r.pose[key] += (tg[key] - r.pose[key]) * (1 - Math.exp(-RATE[key] * dt));
      }

      // hand types
      const near = (x: number, y: number, G: G) => Math.hypot(x - G[0], y - G[1]);
      if (gCue && gCue.g) { r.handR = R[2]; r.handL = L[2]; }
      else {
        if (near(r.pose.Rx, r.pose.Ry, REST) < 40) r.handR = "relax";
        if (near(r.pose.Lx, r.pose.Ly, REST) < 40) r.handL = "relax";
      }

      // blink
      if (t >= r.blinkAt) { r.blinkStart = t; r.blinkAt = t + 2 + Math.random() * 2; }
      const bd = t - r.blinkStart;
      let blink = 0;
      if (bd >= 0 && bd < 0.2) blink = bd < 0.06 ? bd / 0.06 : bd < 0.11 ? 1 : 1 - (bd - 0.11) / 0.09;
      blink = clamp(blink, 0, 1);

      // steps (planted, small)
      const diff = dxT - r.dx;
      r.dx += diff * (1 - Math.exp(-1.6 * dt));
      const spd = Math.abs(diff);
      let liftL = 0, liftR = 0;
      if (spd > 4) {
        r.walk += dt * 4.5;
        const m = Math.min(1, spd / 25);
        liftL = Math.max(0, Math.sin(r.walk * Math.PI)) * 12 * m;
        liftR = Math.max(0, -Math.sin(r.walk * Math.PI)) * 12 * m;
      }

      // procedural idle
      const ph = r.phase;
      const amp = speakingNow ? 1.2 : 3;
      const sway = Math.sin((2 * Math.PI * t) / 6.3 + ph) * amp + Math.sin((2 * Math.PI * t) / 11 + ph * 2) * (speakingNow ? 0.8 : 2.4);
      const rot = Math.sin((2 * Math.PI * t) / 6.3 + ph) * (speakingNow ? 0.25 : 0.55);
      const breath = Math.sin((2 * Math.PI * t) / 3.4 + ph);

      // post-smooth jitter (trembling hands) + rubbing
      const pose = { ...r.pose };
      if (shake > 0) {
        const j = shake * 2.4;
        pose.Rx += Math.sin(t * 33 + ph) * j; pose.Ry += Math.cos(t * 29 + ph) * j;
        pose.Lx += Math.sin(t * 31 + 2) * j; pose.Ly += Math.cos(t * 27 + 1) * j;
        if (E.trem > 0.4) pose.headX += Math.sin(t * 37) * 0.9;
      }
      if (rub) { const o = Math.sin(t * 9) * 12; pose.Rx += o; pose.Lx -= o; pose.Ry += Math.cos(t * 9) * 4; pose.Ly -= Math.cos(t * 9) * 4; }

      const maskOff = proj.maskOffAt;
      const maskOn = kind === "vanta" && maskOff !== undefined && t < maskOff;
      const maskHeld = kind === "vanta" && maskOff !== undefined && t >= maskOff && t < maskOff + 1.3;
      if (prop === "mask" && !maskHeld) prop = "none";

      chars[kind] = {
        kind, pose, handL: r.handL, handR: r.handR, prop, blink, breath, sway, rot,
        maskOn, maskHeld, liftL, liftR, dx: r.dx, speaking: speakingNowVis, t,
      };
    }

    let sub: Snap["sub"];
    const al = activeLines[0];
    if (al) {
      const ch = al.chunks.find((c) => t >= c.t0 && t < c.t1) ?? al.chunks[al.chunks.length - 1];
      if (ch) sub = { text: ch.text, who: al.who };
    }
    return { t, chars, sub };
  }
}
