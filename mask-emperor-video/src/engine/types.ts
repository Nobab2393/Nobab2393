import type { ReactNode } from 'react';

export type CharKey = 'tyrant' | 'mentor' | 'arin' | 'kai' | 'kaiTeen' | 'orren' | 'nia';

export type Emo =
  | 'normal' | 'happy' | 'angry' | 'sad' | 'shocked' | 'thinking'
  | 'fear' | 'doubt' | 'cold' | 'grief' | 'mad';

export interface EmoParams {
  eye: number;      // lid openness (>1 = wide)
  brow: number;     // -1 raised ... +1 lowered
  tilt: number;     // brow tilt, inner-down positive (anger), inner-up negative (worry)
  asym: number;     // one brow up (doubt)
  smile: number;    // -1 frown ... +1 smile
  pupil: number;
  slant: number;    // upper lid slant (anger +, sadness -)
  shake: number;    // trembling
  mouth: number;    // mouth open multiplier while speaking
  rest: number;     // mouth ajar when silent
  press: number;    // pressed lips when silent
  headTilt: number;
  headY: number;
}

const E = (o: Partial<EmoParams>): EmoParams => ({
  eye: 1, brow: 0, tilt: 0, asym: 0, smile: 0.1, pupil: 1, slant: 0, shake: 0,
  mouth: 1, rest: 0, press: 0, headTilt: 0, headY: 0, ...o,
});

export const EMO: Record<Emo, EmoParams> = {
  normal: E({}),
  happy: E({ eye: 0.82, brow: -0.35, tilt: -3, smile: 0.95, headTilt: -4, mouth: 1 }),
  angry: E({ eye: 0.72, brow: 0.7, tilt: 20, smile: -0.55, slant: 0.85, mouth: 1.25, press: 1, pupil: 0.85 }),
  sad: E({ eye: 0.6, brow: -0.2, tilt: -17, smile: -0.75, slant: -0.45, headY: 14, headTilt: 5, mouth: 0.8 }),
  shocked: E({ eye: 1.32, brow: -1, tilt: 0, smile: 0, pupil: 0.65, rest: 0.9, headTilt: 0, mouth: 1.2 }),
  thinking: E({ eye: 0.58, brow: -0.2, tilt: 2, asym: 0.7, smile: 0, headTilt: 4, mouth: 0.9 }),
  fear: E({ eye: 1.25, brow: -0.8, tilt: -15, smile: -0.4, pupil: 0.62, shake: 0.8, rest: 0.35, headY: 6, mouth: 1 }),
  doubt: E({ eye: 0.7, brow: 0, tilt: 5, asym: 1, smile: -0.1, slant: 0.25, headTilt: -5 }),
  cold: E({ eye: 0.62, brow: 0.25, tilt: 9, smile: -0.12, slant: 0.45, mouth: 0.8, press: 1, pupil: 0.9 }),
  grief: E({ eye: 0.5, brow: -0.1, tilt: -21, smile: -0.95, slant: -0.5, shake: 0.45, headY: 18, headTilt: 6, mouth: 0.8 }),
  mad: E({ eye: 1.1, brow: 0.3, tilt: 13, smile: 0.7, pupil: 0.6, slant: 0.5, shake: 0.15, headTilt: -3, mouth: 1.1 }),
};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ss = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeIn = (x: number) => Math.pow(clamp(x), 2.2);

export type HandShape = 'relaxed' | 'open' | 'fist' | 'point' | 'flat';
export interface Hand { x: number; y: number; shape: HandShape }

export type GestName =
  | 'explain' | 'count' | 'point' | 'warn' | 'stop' | 'freeze' | 'neck' | 'jab' | 'fist'
  | 'heart' | 'face' | 'rub' | 'chin' | 'defend' | 'gasp' | 'toMask' | 'maskOff' | 'aim'
  | 'device' | 'grab' | 'plead' | 'nod' | 'shakeHead';

export interface Line {
  id: string;
  who: 'narrator' | CharKey;
  t0: number;
  t1: number;
  text: string;            // *word* = key word (yellow)
  style?: 'normal' | 'shout' | 'tremble' | 'cold';
  label?: string;          // speaker label shown in subtitle (optional)
}

export interface GestCue { t: number; name: GestName; dur: number }

export interface CastCue {
  emo: [number, Emo][];
  gest?: GestCue[];
  look?: [number, number, number][];
  turn?: [number, number][];
  blinks?: number[];
  dx?: [number, number][];
  ds?: [number, number][];
  noBlink?: [number, number][];
}

export interface Extras {
  mask: 'on' | 'off' | 'fly';
  maskP: number;
  dark: boolean;
  red: boolean;
  scar: boolean;
  blood: boolean;
  tears: number;
  hood: boolean;
  holding: 'none' | 'book' | 'device';
  dust: number;
  bruise: boolean;
}

export interface CastMember {
  key: CharKey;
  x: number;
  y: number;
  s: number;
  flip?: boolean;
  tilt?: number;
  cue: CastCue;
  extras?: Partial<Extras>;
  dyn?: (t: number) => Partial<Extras>;
  clip?: { type: 'rect'; x: number; y: number; w: number; h: number } | { type: 'circle'; cx: number; cy: number; r: number };
  ring?: string;
}

export interface Cam { z: number; x: number; y: number }

export interface Shot {
  t0: number;
  t1: number;
  bg: (lt: number, t: number) => ReactNode;
  cast: CastMember[];
  fg?: (lt: number, t: number) => ReactNode;
  cam?: (t: number) => Cam;
  subPos?: 'low' | 'normal';
  look?: 'normal' | 'cold' | 'warm' | 'dim';
}

export interface Overlay {
  t0: number;
  t1: number;
  kind: 'title' | 'reveal' | 'options' | 'countdown' | 'badge' | 'name';
  text: string;
  sub?: string;
}

export interface SfxEv { t: number; type: string; dur?: number; gain?: number; f?: number }

export interface Project {
  id: string;
  name: string;
  duration: number;
  lines: Line[];
  shots: Shot[];
  overlays: Overlay[];
  sfx: SfxEv[];
  muteWindows?: [number, number][];
}

export type MouthDriver = (line: Line, t: number) => number | null;
