export type Kind = "doom" | "tony" | "peter" | "strange";
export type Speaker = Kind | "narrator";

export const KINDS: Kind[] = ["doom", "tony", "peter", "strange"];
export const NAMES: Record<Kind, string> = {
  doom: "ডক্টর ডুম",
  tony: "টনি স্টার্ক",
  peter: "পিটার পার্কার",
  strange: "ডক্টর স্ট্রেঞ্জ",
};

export type Emotion = "normal" | "cold" | "angry" | "sad" | "shocked" | "fear" | "thinking" | "cry" | "smirk" | "happy";
export type GestureName =
  | "maskUp" | "maskOff" | "aim" | "switch" | "book" | "raiseArms"
  | "stop" | "chin" | "facepalm" | "freeze" | "gasp" | "heart"
  | "point" | "fist" | "raiseFinger" | "openPalms";
export type HeadAction = "down" | "up" | "back" | "nod" | "shake" | "tilt";
export type Mood = "none" | "dark" | "tense" | "tragic" | "cyber";
export type BgId = "ruins" | "compound" | "city" | "timeline" | "incursion" | "battle" | "flash" | "darkhold" | "throne" | "rip" | "warm" | "crimson";
export type SfxKind = "braam" | "crunch" | "siren" | "glass" | "heartbeat" | "whisper" | "tick" | "mute" | "unmute" | "boom" | "whoosh" | "zap";
export type Look = "cam" | "L" | "R" | "down";

export interface Cue {
  c: Kind;
  t0: number;
  t1?: number;
  emo?: Emotion;
  look?: Look;
  g?: GestureName;
  side?: "L" | "R";
  head?: HeadAction;
  blink?: boolean;
  mouth?: "press" | "grin";
  dx?: number;
}

export interface Line {
  who: Speaker;
  t0: number;
  t1: number;
  text: string;
  style?: "normal" | "shout" | "tremble" | "cold";
}

export interface CastMember {
  id: Kind;
  x: number;
  y: number;
  s: number;
  redEyes?: boolean;
}

export interface Prop {
  k: "hammer" | "shield" | "shieldHalves" | "dust";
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

export interface CameraMove { from: CamKey; to: CamKey }

export interface Panel {
  bg: BgId;
  cast?: CastMember[];
  props?: Prop[];
  cam?: CameraMove;
  rect?: { x: number; y: number; w: number; h: number };
  circle?: { cx: number; cy: number; r: number };
  timer?: boolean;
}

export interface Shot { t0: number; t1: number; panels: Panel[] }
export interface SfxEv { t: number; k: SfxKind; dur?: number; gain?: number }
export interface Overlay {
  t0: number;
  t1: number;
  kind: "hook" | "options" | "badge" | "name";
  text?: string;
  sub?: string;
}

export interface Project {
  id: string;
  duration: number;
  maskOffAt: number;
  shots: Shot[];
  cues: Cue[];
  lines: Line[];
  sfx: SfxEv[];
  moods: { t: number; m: Mood }[];
  overlays: Overlay[];
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ss = (x: number) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};

export function activeShot(p: Project, t: number) {
  let idx = p.shots.length - 1;
  for (let i = 0; i < p.shots.length; i++) {
    if (t >= p.shots[i].t0 && t < p.shots[i].t1) { idx = i; break; }
  }
  return { shot: p.shots[idx], idx };
}

export function cameraAt(move: CameraMove | undefined, local: number, duration: number, cast: CastMember[]) {
  if (!move) return { x: 540, y: 960, z: 1 };
  const k = ss(local / Math.max(0.001, duration));
  const key = (a: CamKey) => {
    if (!a.follow) return a;
    const c = cast.find((m) => m.id === a.follow!.id);
    return c
      ? { fx: c.x + a.follow.lx * c.s, fy: c.y + a.follow.ly * c.s, z: a.z }
      : a;
  };
  const a = key(move.from);
  const b = key(move.to);
  return { x: lerp(a.fx, b.fx, k), y: lerp(a.fy, b.fy, k), z: lerp(a.z, b.z, k) };
}

export const BN = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export const bn = (n: number | string) => String(n).replace(/\d/g, (d) => BN[+d]);