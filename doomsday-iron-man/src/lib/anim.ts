// ─────────────────────────────────────────────────────────────
// anim.ts — টাইপ, কাস্টের নাম, prop kinds
// ─────────────────────────────────────────────────────────────

export type Kind = "doom" | "tony" | "peter" | "strange";
export type Speaker = Kind | "narrator";

export const KINDS: Kind[] = ["doom", "tony", "peter", "strange"];

export const NAMES: Record<Kind, string> = {
  doom: "ডক্টর ডুম",
  tony: "টনি স্টার্ক",
  peter: "পিটার পার্কার",
  strange: "ডক্টর স্ট্রেঞ্জ",
};

export type Emotion =
  | "none" | "cold" | "sad" | "cry" | "fear" | "shocked" | "happy" | "angry";

export type GestureName =
  | "none" | "plead" | "aim" | "switch" | "maskUp" | "maskOff" | "openPalms"
  | "raiseArms" | "stop" | "point" | "fist" | "heart" | "freeze" | "gasp";

export type Sfx =
  | "braam" | "crunch" | "siren" | "glass" | "heartbeat" | "whisper"
  | "tick" | "clank" | "mute" | "unmute" | "boom" | "whoosh" | "zap";

export type Mood = "none" | "dark" | "tragic" | "cyber" | "tense";

export type BgId =
  | "ruins" | "compound" | "city" | "timeline" | "incursion" | "battle"
  | "flash" | "darkhold" | "throne" | "rip" | "warm" | "crimson";

export type PropKind =
  | "hammer" | "shield" | "shieldHalves" | "dust" | "reactor"
  | "brokenShield"   // রক্তাক্ত ভাঙা গোল শিল্ড (hook frame, বুটের নিচে)
  | "arcReactorProp" // হাতে ধরা জ্বলন্ত reactor, গায়ে খোদাই লেখা
  | "endOfTime"      // space-time ফাটল / End of Time পোর্টাল
  | "timelineWeb"    // কোটি টাইমলাইনের জাল
  | "powerEngine"    // বুকের multiversal power engine
  | "detonator";     // nano-quantum detonator

export type CamKey = {
  fx: number;
  fy: number;
  z: number;
  follow?: { id: Kind; lx: number; ly: number };
};

export type Cam = { from: CamKey; to: CamKey };

export type Actor = {
  id: Kind;
  x: number;
  y: number;
  s: number;
  kneel?: boolean;
  flip?: boolean;
};

export type Prop = {
  k: PropKind;
  x: number;
  y: number;
  s: number;
  t0?: number;
  t1?: number;
  rot?: number;
  front?: boolean;
};

export type Panel = {
  bg: BgId;
  rect?: { x: number; y: number; w: number; h: number };
  cast: Actor[];
  props?: Prop[];
  cam?: Cam;
  timer?: boolean;
  flash?: number;
};

export type Line = { who: Speaker; t0: number; t1: number; text: string };

export type Shot = { t0: number; t1: number; panels: Panel[] };

export type Overlay = {
  t0: number;
  t1: number;
  kind: "hook" | "options" | "card";
  text?: string;
};

export type Project = {
  id: string;
  duration: number;
  maskOffAt: number;
  shots: Shot[];
  cues: Cue[];
  lines: Line[];
  sfx: { t: number; k: Sfx }[];
  moods: { t: number; m: Mood }[];
  overlays: Overlay[];
};

export type Cue = {
  c: Kind;
  t0: number;
  t1?: number;
  emo?: Emotion;
  look?: "L" | "R" | "up" | "down" | "cam";
  head?: "up" | "down" | "back" | "tilt" | "shake";
  g?: GestureName;
  side?: "L" | "R";
  blink?: boolean;
  mouth?: "press" | "open";
  dx?: number;
};

// ── helpers ──────────────────────────────────────────────────
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
export const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
export const smooth = (p: number) => p * p * (3 - 2 * p);
