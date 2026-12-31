import { clamp, easeBack, easeIn, easeOut, lerp, smooth, smoother } from './math';

export type Pose = Record<string, number>;
export type HandType = 'relaxed' | 'fist' | 'point' | 'open' | 'grip' | 'flat';
export type Ease = 'smooth' | 'out' | 'in' | 'lin' | 'back' | 'snap' | 'smoother';

/** Body parameters (degrees / px). A = character's left arm (screen-right when facing camera). */
export const BODY_DEF: Pose = {
  drop: 0, // crouch (px down)
  shiftX: 0, // pelvis lateral shift
  lean: 0, // torso pitch (+ forward)
  bend: 0, // torso side-bend
  twist: 0, // spine twist (yaw)
  hipTw: 0, // pelvis twist
  shrug: 0,
  chest: 0,
  hPitch: 0, // + = look down
  hYaw: 0,
  hRoll: 0,
  aAbd: 9, aSw: 4, aFl: 14, aTw: 0, aWr: 0,
  bAbd: 9, bSw: 4, bFl: 14, bTw: 0, bWr: 0,
  lift: 0, // root height above ground (jumps)
  tuck: 0, // knees tucked in flight
  gA: 1, gB: 1, gW: 1, // weights of gait arm swing (A,B) and gait torso motion
  grv: 0, // beat-groove weight
  ikAw: 0, ikAx: 0, ikAy: 900, ikAz: 60, // IK reach targets (world x, height above floor, depth)
  ikBw: 0, ikBx: 0, ikBy: 900, ikBz: 60,
};

export const FACE_DEF: Pose = {
  browAy: 0, browAa: 0, browAi: 0,
  browBy: 0, browBa: 0, browBi: 0,
  eyeA: 1, eyeB: 1, squint: 0, slantA: 0, slantB: 0,
  lookX: 0, lookY: 0, pupil: 1, shine: 1, wet: 0, happy: 0,
  mOpen: 0, mWide: 0, smA: 0.05, smB: 0.05, teeth: 0, tongue: 0, press: 0, bite: 0,
  blush: 0, pale: 0, red: 0, sweat: 0, vein: 0, nose: 0, nostril: 0, worry: 0,
  shades: 0, shadesY: 0, flare: 0,
  tearA: 0, tearB: 0, dropA: 0, dropB: 0, streak: 0, trem: 0,
};

export const mkBody = (p: Pose = {}): Pose => ({ ...BODY_DEF, ...p });
export const mkFace = (p: Pose = {}): Pose => ({ ...FACE_DEF, ...p });

export function blend(a: Pose, b: Pose, t: number): Pose {
  const o: Pose = {};
  for (const k in a) o[k] = lerp(a[k], b[k] ?? a[k], t);
  return o;
}

export interface KeyIn {
  t: number;
  v?: Pose;
  ease?: Ease;
  hands?: [HandType?, HandType?];
}
interface KeyFull {
  t: number;
  v: Pose;
  ease: Ease;
  hands: [HandType, HandType];
}

export function applyEase(e: Ease, u: number): number {
  switch (e) {
    case 'lin': return clamp(u);
    case 'out': return easeOut(u);
    case 'in': return easeIn(u);
    case 'back': return easeBack(u);
    case 'snap': return smooth((u - 0.82) / 0.18);
    case 'smoother': return smoother(u);
    default: return smooth(u);
  }
}

/** Keyframe track with carry-over: every key only needs the values that change. */
export class Track {
  keys: KeyFull[] = [];
  constructor(def: Pose, keys: KeyIn[]) {
    let cur: Pose = { ...def };
    let hands: [HandType, HandType] = ['relaxed', 'relaxed'];
    const sorted = [...keys].sort((a, b) => a.t - b.t);
    for (const k of sorted) {
      cur = { ...cur, ...(k.v || {}) };
      if (k.hands) hands = [k.hands[0] ?? hands[0], k.hands[1] ?? hands[1]];
      this.keys.push({ t: k.t, v: cur, ease: k.ease ?? 'smooth', hands });
    }
  }
  sample(t: number): { v: Pose; hands: [HandType, HandType] } {
    const ks = this.keys;
    if (t <= ks[0].t) return { v: ks[0].v, hands: ks[0].hands };
    const last = ks[ks.length - 1];
    if (t >= last.t) return { v: last.v, hands: last.hands };
    let i = 0;
    while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
    const a = ks[i], b = ks[i + 1];
    const u = (t - a.t) / (b.t - a.t);
    const e = applyEase(b.ease, u);
    // hands switch at 60% of the transition so the grip changes as the arm arrives
    return { v: blend(a.v, b.v, e), hands: u > 0.55 ? b.hands : a.hands };
  }
}
