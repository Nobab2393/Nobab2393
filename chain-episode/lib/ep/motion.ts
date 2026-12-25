// Motion library: planted-foot gait (phase driven by distance travelled => no skating), pose tracks, idle layer, test moves.
import { P, Pose, BASE, lerpPose, PH, ANK, THIGH, SHIN, HIPW } from './rig';
import { clamp, lerp, smooth, easeOut, easeBack, frac, TAU, noise } from './math';

export type Ease = 's' | 'l' | 'o' | 'i' | 'b';
export interface PK { t: number; p: Partial<Pose>; e?: Ease }
const E = (e: Ease | undefined, u: number) => (e === 'l' ? u : e === 'o' ? easeOut(u) : e === 'i' ? u * u : e === 'b' ? easeBack(u) : smooth(u));

/** Pose-to-pose animation: each key is arrived at, eased in by the arriving key. */
export function poseTrack(keys: PK[], t: number, base: Pose = BASE): Pose {
  if (t <= keys[0].t) return { ...base, ...keys[0].p };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t < b.t) {
      const u = (t - a.t) / (b.t - a.t);
      return lerpPose({ ...base, ...a.p }, { ...base, ...b.p }, E(b.e, u));
    }
  }
  return { ...base, ...keys[keys.length - 1].p };
}
export const trk = (keys: [number, number][], t: number, e: Ease = 's') => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t < keys[i + 1][0]) return lerp(keys[i][1], keys[i + 1][1], E(e, (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
  }
  return keys[keys.length - 1][1];
};

/** Always-on life: breathing, weight shift, micro head motion. Nothing is ever a statue. */
export function withIdle(p: Pose, t: number, seed = 0, amt = 1): Pose {
  const b = Math.sin(t * 2.1 + seed * 3) * 0.5 + 0.5;
  const o = { ...p };
  o.breath = p.breath + b * amt;
  o.lean += 0.012 * Math.sin(t * 2.1 + seed) * amt;
  o.py += -1.4 * b * amt;
  o.px += 5 * Math.sin(t * 0.55 + seed * 2) * amt;
  o.pRoll += 0.018 * Math.sin(t * 0.55 + seed * 2) * amt;
  o.hYaw += 0.07 * noise(t * 0.45 + seed, seed) * amt;
  o.hPitch += 0.035 * noise(t * 0.37 + seed * 3, seed + 2) * amt;
  o.hRoll += 0.03 * Math.sin(t * 0.8 + seed) * amt;
  o.aLp += 0.035 * Math.sin(t * 1.3 + seed) * amt;
  o.aRp += 0.035 * Math.sin(t * 1.1 + seed + 2) * amt;
  o.aLr += 0.02 * b * amt;
  o.aRr += 0.02 * b * amt;
  return o;
}

// ---------- gait ----------
export interface GaitCfg { D: number; duty: number; lift: number; bob: number; H: number; lean: number; arm: number; elbow: number; sway: number; twist: number; fist: number; hd?: number }
export const WALK: GaitCfg = { D: 300, duty: 0.6, lift: 24, bob: 8, H: 197, lean: 0.04, arm: 0.55, elbow: 0.3, sway: 9, twist: 0.14, fist: 0.35 };
export const RUN: GaitCfg = { D: 520, duty: 0.38, lift: 62, bob: 15, H: 172, lean: 0.3, arm: 0.95, elbow: 1.5, sway: 4, twist: 0.2, fist: 0.9 };
export const SAD: GaitCfg = { D: 240, duty: 0.66, lift: 12, bob: 5, H: 190, lean: 0.2, arm: 0.18, elbow: 0.12, sway: 6, twist: 0.05, fist: 0.2, hd: 0.35 };
export const ANGRY: GaitCfg = { D: 270, duty: 0.58, lift: 30, bob: 11, H: 195, lean: 0.12, arm: 0.8, elbow: 0.9, sway: 8, twist: 0.2, fist: 1 };
export const SNEAK: GaitCfg = { D: 220, duty: 0.7, lift: 34, bob: 4, H: 160, lean: 0.18, arm: 0.2, elbow: 0.7, sway: 4, twist: 0.05, fist: 0.4, hd: 0 };
export const STRUT: GaitCfg = { D: 340, duty: 0.6, lift: 26, bob: 7, H: 199, lean: -0.05, arm: 0.5, elbow: 0.45, sway: 15, twist: 0.2, fist: 0.5 };

export function gait(dist: number, g: GaitCfg, extra: Partial<Pose> = {}): Pose {
  const ph = frac(dist / g.D);
  const S = g.duty * g.D, half = S / 2;
  const reach = (THIGH + SHIN) * 0.99;
  const fz = [0, 0], fy = [ANK, ANK], fp = [0, 0], planted = [false, false];
  for (let i = 0; i < 2; i++) {
    const pf = frac(ph + (i === 1 ? 0.5 : 0));
    if (pf < g.duty) {
      const u = pf / g.duty;
      fz[i] = half - S * u;
      const pitch = u < 0.15 ? lerp(0.35, 0, u / 0.15) : u > 0.68 ? lerp(0, -0.55, (u - 0.68) / 0.32) : 0;
      fp[i] = pitch;
      fy[i] = ANK + (pitch < 0 ? -pitch * 30 : 0);
      planted[i] = pitch >= 0 || u < 0.9;
    } else {
      const u = (pf - g.duty) / (1 - g.duty);
      fz[i] = -half + S * smooth(u);
      fy[i] = ANK + g.lift * Math.pow(Math.sin(Math.PI * u), 0.85) + (1 - u) * 14;
      fp[i] = lerp(-0.55, 0.35, smooth(u)) - 0.3 * Math.sin(Math.PI * u) * (g.lift > 40 ? 0 : 0);
    }
  }
  let H = ANK + g.H - g.bob * Math.cos(4 * Math.PI * (ph - g.duty / 2));
  for (let i = 0; i < 2; i++) if (planted[i]) H = Math.min(H, fy[i] + Math.sqrt(Math.max(1, reach * reach - fz[i] * fz[i])));
  const side = Math.cos(TAU * (ph - g.duty / 2));
  const diff = clamp((fz[0] - fz[1]) / (2 * half), -1, 1);
  const aL = Math.sin((fz[1] / half) * Math.PI / 2), aR = Math.sin((fz[0] / half) * Math.PI / 2);
  const p = P({
    py: H - PH, px: g.sway * side, pRoll: 0.04 * side, sRoll: -0.03 * side,
    pTwist: -g.twist * 0.5 * diff, sTwist: g.twist * diff,
    lean: g.lean, neck: -g.lean * 0.3, hPitch: g.hd ?? -g.lean * 0.4,
    fLx: HIPW + 2, fLy: fy[0], fLz: fz[0], fLp: fp[0], fRx: -HIPW - 2, fRy: fy[1], fRz: fz[1], fRp: fp[1],
    aLp: g.arm * aL, aRp: g.arm * aR, aLe: g.elbow + 0.45 * Math.max(0, aL) * (g.elbow < 1 ? 1 : 0.2), aRe: g.elbow + 0.45 * Math.max(0, aR) * (g.elbow < 1 ? 1 : 0.2),
    aLr: 0.1, aRr: 0.1, hLc: g.fist, hRc: g.fist, breath: 0.3,
  });
  return { ...p, ...extra };
}

export const sitPose = (extra: Partial<Pose> = {}): Pose =>
  P({ py: 120 - PH, pz: -28, fLz: 78, fRz: 78, fLx: HIPW + 6, fRx: -HIPW - 6, lean: 0.04, aLp: 0.9, aRp: 0.9, aLe: 1.3, aRe: 1.3, aLr: 0.12, aRr: 0.12, ...extra });

export const stanceWide = (w = 26, z = 0): Partial<Pose> => ({ fLx: HIPW + w, fRx: -HIPW - w, fLz: z, fRz: z });

// ---------- test moves ----------
export interface MoveOut { pose: Pose; yaw: number; dist: number; dx?: number; prop?: { x: number; y: number; w: number; h: number; col: string }; hold?: { L?: string }; label: string; face: string; scroll: boolean; airY?: number }
export const MOVES: Record<string, (t: number) => MoveOut> = {
  idle: (t) => ({ pose: withIdle(P({ fLx: HIPW + 6, fRx: -HIPW - 6, aLe: 0.3, aRe: 0.3 }), t, 1, 1.6), yaw: 0.5, dist: 0, label: 'IDLE — breathing, weight shift, look-around', face: 'neutral', scroll: false }),
  walk: (t) => ({ pose: gait(t * 380, WALK), yaw: Math.PI / 2, dist: t * 380, label: 'WALK — alternating legs, opposite arm swing, hip sway, heel-to-toe', face: 'soft', scroll: true }),
  sad: (t) => ({ pose: gait(t * 190, SAD), yaw: Math.PI / 2, dist: t * 190, label: 'SLOW SAD WALK — heavy steps, head down', face: 'sad', scroll: true }),
  angry: (t) => ({ pose: gait(t * 520, ANGRY), yaw: Math.PI / 2, dist: t * 520, label: 'FAST ANGRY WALK — stomping, fists', face: 'glare', scroll: true }),
  sneak: (t) => ({ pose: gait(t * 170, SNEAK), yaw: Math.PI / 2, dist: t * 170, label: 'SNEAKY TIPTOE', face: 'think', scroll: true }),
  strut: (t) => ({ pose: gait(t * 360, STRUT), yaw: Math.PI / 2, dist: t * 360, label: 'PROUD STRUT', face: 'smug', scroll: true }),
  run: (t) => ({ pose: gait(t * 1000, RUN), yaw: Math.PI / 2, dist: t * 1000, label: 'RUN — lean, knee lift, arm pump, both feet leave the ground', face: 'determined', scroll: true }),
  jump: (t) => {
    const c = t % 2.2;
    const k = poseTrack([
      { t: 0, p: {} }, { t: 0.4, p: { py: -62, lean: 0.35, fLz: 20, fRz: 20, aLp: -0.9, aRp: -0.9, aLe: 0.3, aRe: 0.3, squash: 0.06 } },
      { t: 0.62, p: { py: 70, lean: -0.05, fLy: ANK + 120, fRy: ANK + 120, fLz: 60, fRz: 40, aLp: 2.5, aRp: 2.5, aLe: 0.2, aRe: 0.2, squash: -0.05 }, e: 'o' },
      { t: 0.92, p: { py: 110, lean: 0.1, fLy: ANK + 140, fRy: ANK + 140, fLz: 70, fRz: 60, aLp: 1.9, aRp: 1.9, aLr: 1, aRr: 1, squash: -0.04 }, e: 'l' },
      { t: 1.15, p: { py: -66, lean: 0.4, fLz: 26, fRz: 26, aLp: 0.8, aRp: 0.8, aLe: 0.8, aRe: 0.8, squash: 0.14 }, e: 'i' },
      { t: 1.5, p: { py: -20, lean: 0.1, squash: 0.03 }, e: 'o' }, { t: 1.9, p: {} }, { t: 2.2, p: {} },
    ], c);
    const air = c > 0.5 && c < 1.12 ? 1 : 0;
    return { pose: withIdle(k, t, 2, air ? 0 : 0.6), yaw: 0.9, dist: 0, label: 'JUMP — crouch, stretch, tuck, landing squash, recovery', face: c < 0.5 ? 'determined' : 'grin', scroll: false, airY: air };
  },
  slip: (t) => {
    const c = t % 5;
    const k = poseTrack([
      { t: 0, p: gait(0, WALK) }, { t: 0.5, p: gait(110, WALK) },
      { t: 0.8, p: { py: 12, lean: -0.2, fLz: 120, fLy: ANK + 70, fRz: 90, fRy: ANK + 100, aLp: 2.4, aRp: 2.2, aLe: 0.2, aRe: 0.2, aLr: 1.1, aRr: 1.1 }, e: 'o' },
      { t: 1.1, p: { py: -PH + 62, pz: -80, lean: -0.35, fLz: 120, fLy: ANK + 22, fRz: 120, fRy: ANK + 8, fLx: HIPW + 26, fRx: -HIPW - 26, aLp: -0.6, aRp: -0.6, aLe: 0.2, aRe: 0.2, aLr: 0.5, aRr: 0.5, squash: 0.1 }, e: 'i' },
      { t: 2.6, p: { py: -PH + 62, pz: -80, lean: 0.12, fLz: 130, fLy: ANK + 20, fRz: 130, fRy: ANK + 8, fLx: HIPW + 26, fRx: -HIPW - 26, aLp: 0.7, aRp: 0.9, aLe: 1.4, aRe: 1.0, hRoll: 0.3 } },
      { t: 3.4, p: { py: -90, pz: -30, lean: 0.8, fLz: 70, fRz: 70, fLy: ANK, fRy: ANK, aLp: 0.9, aRp: 0.9, aLe: 1 } },
      { t: 4.1, p: { py: -20, lean: 0.2, hRoll: 0 } }, { t: 4.6, p: {} }, { t: 5, p: {} },
    ], c);
    return { pose: withIdle(k, t, 3, 0.4), yaw: Math.PI / 2, dist: 0, label: 'TRIP / SLIP, FALL & RECOVER', face: c < 0.8 ? 'neutral' : c < 2.6 ? 'shock' : c < 3.4 ? 'wince' : 'polite', scroll: false };
  },
  dance: (t) => {
    const b = t / 0.5, ph = frac(b), kk = Math.floor(b) % 2;
    const bounce = -14 * Math.abs(Math.sin(Math.PI * b));
    const lift = 36 * Math.sin(Math.PI * ph);
    const p = P({
      py: bounce, px: (kk === 0 ? -1 : 1) * 18 * smooth(ph), pTwist: 0.35 * Math.sin(Math.PI * b), sTwist: -0.4 * Math.sin(Math.PI * b), sRoll: 0.12 * Math.sin(Math.PI * b),
      fLx: HIPW + 22, fRx: -HIPW - 22, fLy: ANK + (kk === 0 ? lift : 0), fRy: ANK + (kk === 1 ? lift : 0), fLz: kk === 0 ? 20 : 0, fRz: kk === 1 ? 20 : 0,
      aLp: 1.9 + 0.7 * Math.sin(TAU * b), aRp: 1.9 - 0.7 * Math.sin(TAU * b), aLr: 0.5 + 0.2 * Math.sin(TAU * b + 1), aRr: 0.5 - 0.2 * Math.sin(TAU * b + 1), aLe: 0.5, aRe: 0.5,
      hRoll: 0.2 * Math.sin(Math.PI * b), hLc: 0.1, hRc: 0.1, hLs: 1, hRs: 1, squash: 0.03 * Math.abs(Math.sin(Math.PI * b)),
    });
    return { pose: p, yaw: 0.35 + 0.6 * Math.sin(t * 0.8) + (Math.floor(t / 4) % 2 ? t * 3 : 0), dist: 0, label: 'DANCE — on the beat: steps, hips, arm waves, spin', face: 'grin', scroll: false };
  },
  sit: (t) => {
    const c = t % 4;
    const k = poseTrack([{ t: 0, p: {} }, { t: 0.4, p: { lean: 0.2, py: -18, fLz: 24, fRz: 24 } }, { t: 1.2, p: sitPose({ lean: 0.25 }), e: 'o' }, { t: 1.6, p: sitPose({ squash: 0.03 }) }, { t: 2.8, p: sitPose({ hYaw: 0.25 }) },
      { t: 3.2, p: { ...sitPose(), lean: 0.4, py: -60, pz: -10, fLz: 50, fRz: 50 } }, { t: 3.7, p: {} }, { t: 4, p: {} }], c);
    return { pose: withIdle(k, t, 4, 0.8), yaw: Math.PI / 2, dist: 0, prop: { x: -70, y: 0, w: 120, h: 118, col: '#8a5a34' }, label: 'SIT DOWN / STAND UP — body rests ON the chair', face: 'soft', scroll: false };
  },
  punch: (t) => {
    const c = t % 1.5;
    const stance = { fLx: HIPW + 20, fRx: -HIPW - 20, fLz: 70, fRz: -50, py: -22, lean: 0.12, pTwist: 0.2, aLp: 1.3, aRp: 1.1, aLe: 2, aRe: 2, aLr: 0.2, aRr: 0.3, hLc: 1, hRc: 1 };
    const k = poseTrack([
      { t: 0, p: stance }, { t: 0.35, p: { ...stance, sTwist: 0.7, aRp: -0.5, aRe: 1.6, lean: 0.2, py: -30 } },
      { t: 0.45, p: { ...stance, sTwist: -0.7, pTwist: -0.3, aRp: 1.55, aRe: 0.05, aRr: 0.05, fRz: -35, fLz: 85, lean: 0.35, py: -26 }, e: 'o' },
      { t: 0.6, p: { ...stance, sTwist: -0.7, pTwist: -0.3, aRp: 1.55, aRe: 0.05, aRr: 0.05, fRz: -35, fLz: 85, lean: 0.35, py: -26 } },
      { t: 1.1, p: stance }, { t: 1.5, p: stance },
    ], c);
    return { pose: withIdle(k, t, 5, 0.3), yaw: Math.PI / 2, dist: 0, label: 'FIGHT — wind-up, strike, impact hold, recoil, recovery', face: c > 0.4 && c < 0.7 ? 'scream' : 'glare', scroll: false };
  },
  kick: (t) => {
    const c = t % 1.8;
    const st = { py: -16, lean: 0.05, aLp: 0.8, aRp: 0.6, aLe: 1.5, aRe: 1.5, hLc: 1, hRc: 1 };
    const k = poseTrack([
      { t: 0, p: st }, { t: 0.4, p: { ...st, fRy: ANK + 20, fRz: -60, lean: -0.1, aLp: 1.2, aRp: -0.3, pz: 14 } },
      { t: 0.55, p: { ...st, fRy: ANK + 190, fRz: 190, lean: -0.5, pz: 20, pTwist: 0.2, aLp: -0.2, aRp: 1.7, aLr: 1.2, py: -10 }, e: 'o' },
      { t: 0.8, p: { ...st, fRy: ANK + 190, fRz: 190, lean: -0.5, pz: 20, pTwist: 0.2, aLp: -0.2, aRp: 1.7, aLr: 1.2, py: -10 } },
      { t: 1.3, p: st }, { t: 1.8, p: st },
    ], c);
    return { pose: withIdle(k, t, 6, 0.2), yaw: Math.PI / 2, dist: 0, label: 'KICK — chamber, snap, hold, recover', face: 'glare', scroll: false };
  },
  push: (t) => {
    const dist = t * 90;
    const p = gait(dist, { ...SAD, D: 230, lean: 0.5, arm: 0.05, H: 182, hd: -0.2 }, { aLp: 1.45, aRp: 1.45, aLe: 0.2, aRe: 0.2, aLr: 0.18, aRr: 0.18, hLc: 0.1, hRc: 0.1 });
    return { pose: p, yaw: Math.PI / 2, dist, dx: dist, prop: { x: 120 + dist, y: 0, w: 130, h: 150, col: '#a8743c' }, label: 'PUSH — lean into it, braced feet, strained face', face: 'strain', scroll: true };
  },
  carry: (t) => {
    const dist = t * 150;
    const p = gait(dist, { ...WALK, D: 260, lean: -0.1, arm: 0.0, H: 190, bob: 5 }, { aLp: 1.2, aRp: 1.2, aLe: 1.0, aRe: 1.0, aLr: 0.05, aRr: 0.05, hLc: 0.8, hRc: 0.8 });
    return { pose: p, yaw: Math.PI / 2, dist, hold: { L: 'box' }, label: 'CARRY HEAVY LOAD — body leans back, small strained steps', face: 'strain', scroll: true };
  },
};
export const MOVE_LABELS: [string, string][] = [
  ['idle', 'Idle'], ['walk', 'Walk'], ['sad', 'Sad walk'], ['angry', 'Angry walk'], ['sneak', 'Tiptoe'], ['strut', 'Strut'], ['run', 'Run'], ['jump', 'Jump'],
  ['slip', 'Slip & fall'], ['dance', 'Dance'], ['sit', 'Sit / stand'], ['punch', 'Punch'], ['kick', 'Kick'], ['push', 'Push'], ['carry', 'Carry'],
];

export { lerpPose };
