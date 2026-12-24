import { lerp, ease } from './anim';

export interface Face {
  browL: number; browR: number; // raise -1..1
  angL: number; angR: number; // +angry (inner down) / -sad (inner up)
  eyeL: number; eyeR: number; // 0 closed .. 1 normal .. 1.4 wide
  happy: number; // eyes curve into ^ arcs
  cheek: number; // lower lid lift (real smile)
  pupX: number; pupY: number; pupS: number;
  smile: number; // -1 frown .. 1 grin
  open: number; wide: number; teeth: number; tongue: number; mAsym: number;
  blush: number; flush: number; // flush>0 red, <0 pale
  tears: number; spray: number; sweat: number;
  nose: number; vein: number; tremble: number;
}

export const NEUTRAL: Face = {
  browL: 0, browR: 0, angL: 0, angR: 0, eyeL: 1, eyeR: 1, happy: 0, cheek: 0,
  pupX: 0, pupY: 0, pupS: 1, smile: 0.08, open: 0, wide: 1, teeth: 0, tongue: 0, mAsym: 0,
  blush: 0, flush: 0, tears: 0, spray: 0, sweat: 0, nose: 0, vein: 0, tremble: 0,
};

export const F = (p: Partial<Face> = {}): Face => ({ ...NEUTRAL, ...p });

export function mixFace(a: Face, b: Face, k: number): Face {
  const o = {} as Face;
  (Object.keys(a) as (keyof Face)[]).forEach((key) => { o[key] = lerp(a[key], b[key], k); });
  return o;
}

/** Face keyframes — expressions MORPH between keys (never sticker-swap). */
export function faceTrack(t: number, keys: [number, Partial<Face>][], fn: (k: number) => number = ease): Face {
  const full = keys.map(([tt, f]) => [tt, F(f)] as [number, Face]);
  if (t <= full[0][0]) return full[0][1];
  for (let i = 1; i < full.length; i++) {
    if (t <= full[i][0]) {
      const [t0, f0] = full[i - 1];
      const [t1, f1] = full[i];
      if (t1 === t0) return f1;
      return mixFace(f0, f1, fn((t - t0) / (t1 - t0)));
    }
  }
  return full[full.length - 1][1];
}

// ------- Big (intensity ~8) expression presets. Subtle = mix(NEUTRAL, big, .4) -------
export const EXPR: Record<string, Partial<Face>> = {
  normal: {},
  happy: { browL: 0.4, browR: 0.5, eyeL: 0.85, eyeR: 0.85, cheek: 0.7, smile: 0.95, open: 0.3, teeth: 1, wide: 1.2, blush: 0.25 },
  laughing: { browL: 0.5, browR: 0.5, happy: 1, cheek: 1, smile: 1, open: 0.85, teeth: 1, tongue: 0.7, wide: 1.3, blush: 0.3, tears: 0.3 },
  love: { browL: 0.25, browR: 0.3, angL: -0.25, angR: -0.2, eyeL: 0.72, eyeR: 0.72, cheek: 0.5, pupS: 1.35, smile: 0.7, blush: 0.9 },
  sad: { browL: 0.15, browR: 0.1, angL: -0.9, angR: -0.9, eyeL: 0.7, eyeR: 0.7, pupY: 0.6, smile: -0.7, tears: 0.45, tremble: 0.3 },
  crying: { browL: 0.3, browR: 0.3, angL: -1, angR: -1, eyeL: 0.45, eyeR: 0.45, smile: -1, open: 0.6, wide: 1.15, blush: 0.4, tears: 1, tremble: 1 },
  angry: { browL: -0.4, browR: -0.45, angL: 1, angR: 1, eyeL: 0.68, eyeR: 0.68, smile: -0.6, nose: 1, flush: 0.35 },
  furious: { browL: -0.7, browR: -0.7, angL: 1, angR: 1, eyeL: 0.6, eyeR: 0.6, smile: -0.8, open: 0.75, teeth: 1, wide: 1.3, flush: 0.9, nose: 1, vein: 1 },
  scared: { browL: 0.8, browR: 0.85, angL: -0.6, angR: -0.6, eyeL: 1.25, eyeR: 1.25, pupS: 0.6, smile: -0.3, open: 0.3, wide: 0.8, sweat: 1, tremble: 0.6, flush: -0.25 },
  terrified: { browL: 1, browR: 1, angL: -0.8, angR: -0.8, eyeL: 1.4, eyeR: 1.4, pupS: 0.4, smile: -0.5, open: 0.9, wide: 1, sweat: 1, tremble: 1, flush: -0.5 },
  shocked: { browL: 1, browR: 1, eyeL: 1.35, eyeR: 1.35, pupS: 0.7, smile: 0, open: 0.75, wide: 0.7 },
  disgusted: { browL: -0.2, browR: -0.1, angL: 0.6, angR: 0.6, eyeL: 0.5, eyeR: 0.5, smile: -0.8, open: 0.18, teeth: 0.6, tongue: 0.3, mAsym: 0.5, nose: 1, flush: -0.2 },
  contempt: { browL: 0.7, browR: -0.2, angR: 0.5, eyeL: 0.62, eyeR: 0.6, pupX: 0.85, smile: 0.45, mAsym: 1 },
  ashamed: { browL: 0.1, browR: 0.1, angL: -0.7, angR: -0.7, eyeL: 0.6, eyeR: 0.6, pupX: -0.5, pupY: 1, smile: -0.3, blush: 1 },
  cunning: { browL: -0.1, browR: -0.2, angL: 0.7, angR: 0.7, eyeL: 0.65, eyeR: 0.65, smile: 1, open: 0.3, teeth: 1, wide: 1.2, mAsym: 0.6 },
  confused: { browL: 0.9, browR: -0.2, angR: 0.5, eyeL: 0.95, eyeR: 0.85, pupX: -0.7, pupY: -0.7, smile: -0.1, mAsym: -0.5 },
  determined: { browL: -0.3, browR: -0.3, angL: 0.6, angR: 0.6, eyeL: 0.85, eyeR: 0.85, smile: -0.05, wide: 1.1 },
  pain: { browL: 0.1, browR: 0.1, angL: -0.4, angR: -0.4, eyeL: 0.1, eyeR: 0.1, smile: -0.9, open: 0.5, teeth: 1, wide: 1.2, nose: 1, sweat: 0.8, flush: 0.3 },
  bored: { browL: -0.1, browR: -0.1, eyeL: 0.42, eyeR: 0.42, pupY: 0.3, smile: -0.2 },
  suspicious: { browL: 0.7, browR: -0.3, angR: 0.4, eyeL: 0.66, eyeR: 0.62, pupX: 0.9, smile: 0.3, mAsym: 0.8 },
};

export const EXPR_NAMES: [string, string][] = [
  ['normal', 'Normal / সাধারণ'], ['happy', 'Happy / খুশি'], ['laughing', 'Laughing / হাসি'], ['love', 'Love-Relief / স্বস্তি'],
  ['sad', 'Sad / দুঃখ'], ['crying', 'Crying / কান্না'], ['angry', 'Angry / রাগ'], ['furious', 'Furious / ক্ষিপ্ত'],
  ['scared', 'Scared / ভয়'], ['terrified', 'Terrified / আতঙ্ক'], ['shocked', 'Shocked / শক'], ['disgusted', 'Disgusted / ঘেন্না'],
  ['contempt', 'Contempt-Sarcasm / তাচ্ছিল্য'], ['ashamed', 'Ashamed / লজ্জা'], ['cunning', 'Greedy-Cunning / ধূর্ত'],
  ['confused', 'Confused-Thinking / ভাবনা'], ['determined', 'Determined / দৃঢ়'], ['pain', 'In pain / ব্যথা'],
  ['bored', 'Bored-Sleepy / ক্লান্ত'], ['suspicious', 'Suspicious-Lying / সন্দেহ'],
];

export const expr = (name: string, k = 1): Face => mixFace(NEUTRAL, F(EXPR[name]), k);

// ------- Visemes — used ONLY when a character speaks their own line -------
export type Viseme = 'rest' | 'M' | 'AA' | 'OO' | 'EE' | 'SM';
export const VISEME: Record<Viseme, Partial<Face>> = {
  rest: { open: 0, wide: 1 },
  M: { open: 0, wide: 0.95 },
  AA: { open: 0.9, wide: 1.05 },
  OO: { open: 0.5, wide: 0.5 },
  EE: { open: 0.26, wide: 1.4, teeth: 0.7 },
  SM: { open: 0.3, wide: 1 },
};

const VOWEL_AA = 'আাঅ';
const VOWEL_OO = 'ওোউুঊূৌ';
const VOWEL_EE = 'ইিঈীএেঐৈ';
const LIPS = 'মবপভ';

export function charViseme(ch: string): Viseme | null {
  if (' !,.?\n'.includes(ch)) return null;
  if (LIPS.includes(ch)) return 'M';
  if (VOWEL_OO.includes(ch)) return 'OO';
  if (VOWEL_EE.includes(ch)) return 'EE';
  if (VOWEL_AA.includes(ch)) return 'AA';
  if ('্ঁংঃ়'.includes(ch)) return null;
  return 'SM';
}

/** Viseme at `local` seconds since the line started. Outside the line => closed/rest. */
export function visemeAt(text: string, local: number, dur: number): Viseme {
  const chars = [...text];
  if (local < 0 || local > dur) return 'rest';
  const step = dur / chars.length;
  const idx = Math.min(chars.length - 1, Math.floor(local / step));
  const within = (local / step) % 1;
  const v = charViseme(chars[idx]);
  if (!v) return 'rest';
  if (within > 0.82) return 'M'; // lips touch between syllables so each word reads
  return v;
}

export function speakFace(base: Face, v: Viseme, energy = 1): Face {
  const vf = VISEME[v];
  return {
    ...base,
    open: (vf.open ?? 0) * energy + base.open * 0.1,
    wide: (vf.wide ?? 1) * (base.wide || 1),
    teeth: Math.max(base.teeth * 0.5, vf.teeth ?? 0),
  };
}
