import { Pose, defaultPose, POSE_KEYS, SNAP_KEYS, PoseKey, HandSt } from './rig';
import { lerp, sstep, clamp, PI, RAD } from './gfx';

export function blendPose(a: Pose, b: Pose, t: number): Pose {
  const o = { ...a };
  for (const k of POSE_KEYS) o[k] = lerp(a[k], b[k], t);
  for (const k of SNAP_KEYS) {
    // IK targets never lerp through nowhere: take the active side's target
    const ika = k.startsWith('ikN') ? a.ikN : a.ikF, ikb = k.startsWith('ikN') ? b.ikN : b.ikF;
    o[k] = ikb > 0.001 && (ika < 0.001 || t > 0.5 || ika === ikb) ? b[k] : a[k];
  }
  return o;
}

// ───────────── standing / sitting idle (never a statue) ─────────────
export function idlePose(t: number, seed: number, energy = 1): Pose {
  const p = defaultPose();
  const ph = (t * 2 * PI) / 3.7 + seed;
  p.br = Math.sin(ph) * energy;
  p.hx = 5 * Math.sin(t * 0.45 + seed * 2) * energy;
  p.hy = -1.5 * Math.abs(Math.sin(t * 0.45 + seed * 2));
  p.lean = 1.2 + 0.9 * Math.sin(t * 0.6 + seed);
  p.ht = 1.6 * Math.sin(t * 0.37 + seed);
  p.hp = 1.5 * Math.sin(t * 0.5 + seed * 3);
  p.sN = 8 + 2.2 * Math.sin(ph * 0.7 + 1);
  p.sF = -5 + 2 * Math.sin(ph * 0.6 + 2);
  p.eN = 14 + 3 * Math.sin(ph * 0.5);
  return p;
}
export interface SitOpts { desk?: { nx: number; ny: number; fx: number; fy: number }; stool?: boolean; energy?: number }
export function sitPose(t: number, seed: number, o: SitOpts = {}): Pose {
  const p = defaultPose();
  const e = o.energy ?? 1;
  const ph = (t * 2 * PI) / 3.7 + seed;
  p.br = Math.sin(ph) * e;
  p.hy = o.stool ? -130 : -137;
  p.hx = -78;
  p.fnx = 64 + Math.sin(t * 0.3 + seed) * 3;
  p.ffx = 36;
  p.lean = (o.stool ? 7 : 3) + 1.1 * Math.sin(t * 0.5 + seed);
  p.ht = 1.8 * Math.sin(t * 0.33 + seed);
  p.hp = 1.5 * Math.sin(t * 0.47 + seed * 3);
  if (o.desk) {
    p.ikN = 1; p.ikNx = o.desk.nx; p.ikNy = o.desk.ny;
    p.ikF = 1; p.ikFx = o.desk.fx; p.ikFy = o.desk.fy;
  } else {
    p.sN = 24; p.eN = 12; p.sF = 15; p.eF = 8;
  }
  return p;
}

// ───────────── locomotion: foot-planted gait cycles (phase is driven by DISTANCE travelled) ─────────────
export type Style = 'normal' | 'sad' | 'angry' | 'strut' | 'sneak' | 'run';
interface G { cyc: number; duty: number; lean: number; hp: number; arm: number; eb: number; dip: number; bob: number; lift: number; hy: number; fist: boolean; sway: number }
export const GAIT: Record<Style, G> = {
  normal: { cyc: 340, duty: 0.62, lean: 3, hp: 0, arm: 28, eb: 14, dip: 9, bob: 8, lift: 44, hy: 0, fist: false, sway: 5 },
  sad: { cyc: 270, duty: 0.67, lean: 10, hp: 16, arm: 9, eb: 8, dip: 7, bob: 4, lift: 26, hy: -4, fist: false, sway: 3 },
  angry: { cyc: 320, duty: 0.6, lean: 10, hp: 7, arm: 34, eb: 62, dip: 11, bob: 12, lift: 52, hy: -2, fist: true, sway: 6 },
  strut: { cyc: 380, duty: 0.6, lean: -2, hp: -4, arm: 32, eb: 22, dip: 9, bob: 9, lift: 50, hy: 4, fist: false, sway: 9 },
  sneak: { cyc: 250, duty: 0.7, lean: 11, hp: 6, arm: 12, eb: 40, dip: 4, bob: 2, lift: 70, hy: -52, fist: false, sway: 2 },
  run: { cyc: 520, duty: 0.34, lean: 16, hp: 3, arm: 58, eb: 88, dip: 0, bob: 0, lift: 100, hy: -18, fist: false, sway: 0 },
};

function foot(phi: number, duty: number, trav: number, lift: number): [number, number, number] {
  phi = ((phi % 1) + 1) % 1;
  if (phi < duty) {
    const u = phi / duty;
    return [trav / 2 - trav * u, 0, lerp(20, -26, Math.pow(u, 1.5))];
  }
  const u = (phi - duty) / (1 - duty);
  const e = u * u * (3 - 2 * u);
  return [-trav / 2 + trav * e, lift * Math.sin(PI * Math.pow(u, 0.85)), lerp(-32, 20, u)];
}

export function gaitPose(dist: number, t: number, style: Style, seed = 0): Pose {
  const g = GAIT[style];
  const p = idlePose(t, seed, 0.6);
  const ph = ((dist / g.cyc) % 1 + 1) % 1;
  const trav = g.cyc * g.duty * (style === 'run' ? 0.5 : 0.62);
  const fN = foot(ph, g.duty, trav, g.lift);
  const fF = foot(ph + 0.5, g.duty, trav, g.lift);
  const off = style === 'run' ? 10 : 4;
  p.fnx = off + fN[0]; p.fny = fN[1]; p.fnr = fN[2];
  p.ffx = off + fF[0]; p.ffy = fF[1]; p.ffr = fF[2];
  const c2 = Math.cos(4 * PI * ph);
  if (style === 'run') {
    const fl = 0.5 + 0.5 * Math.cos(4 * PI * (ph - 0.43));
    p.hy = g.hy + 26 * fl;
    p.dy = 0;
  } else {
    p.hy = g.hy - g.dip - g.bob * 0.5 * (1 + c2) * 0.0 - 0.5 * g.bob * (1 + c2);
  }
  p.hx = Math.sin(2 * PI * ph) * g.sway;
  p.lean = g.lean + (style === 'run' ? 0 : 1.2 * c2);
  p.bend = style === 'sad' ? 6 : 0;
  p.hp = g.hp + (style === 'run' ? 0 : 1.2 * c2);
  p.ht = 2.4 * Math.sin(2 * PI * ph);
  const sw = -Math.cos(2 * PI * ph);
  p.sN = (style === 'run' ? 34 : 7) + g.arm * sw;
  p.sF = (style === 'run' ? 34 : -4) - g.arm * sw;
  p.eN = g.eb + (style === 'run' ? 10 * sw : 16 * Math.max(0, sw));
  p.eF = g.eb + (style === 'run' ? -10 * sw : 16 * Math.max(0, -sw));
  p.br = Math.sin(t * 6) * 0.8;
  return p;
}
export const gaitHands = (style: Style): [HandSt, HandSt] => (GAIT[style].fist ? ['fist', 'fist'] : style === 'run' ? ['fist', 'fist'] : ['relax', 'relax']);

// ───────────── overlays: gestures & full-body reactions (partial poses, keyed, weighted) ─────────────
export interface Kf { u: number; p: Partial<Pose> }
export interface OvDef {
  t0: number; dur: number; kfs: Kf[]; hand?: { N?: HandSt; F?: HandSt }; fin: number; fout: number;
  fn?: (t: number, p: Pose, w: number, env?: any) => void;
  tracks: Partial<Record<PoseKey, [number, number][]>>;
}
export function makeOv(t0: number, dur: number, kfs: Kf[], o: { hand?: OvDef['hand']; fin?: number; fout?: number; fn?: OvDef['fn'] } = {}): OvDef {
  const tracks: OvDef['tracks'] = {};
  for (const kf of kfs) {
    for (const k of Object.keys(kf.p) as PoseKey[]) {
      (tracks[k] ||= []).push([kf.u * dur, kf.p[k] as number]);
    }
  }
  for (const k of Object.keys(tracks) as PoseKey[]) tracks[k]!.sort((a, b) => a[0] - b[0]);
  return { t0, dur, kfs, hand: o.hand, fin: o.fin ?? 0.16, fout: o.fout ?? 0.26, fn: o.fn, tracks };
}
function sampleTrack(tr: [number, number][], tt: number) {
  if (tt <= tr[0][0]) return tr[0][1];
  for (let i = 1; i < tr.length; i++) {
    if (tt <= tr[i][0]) {
      const a = tr[i - 1], b = tr[i];
      const d = b[0] - a[0] || 1e-6;
      return lerp(a[1], b[1], sstep((tt - a[0]) / d));
    }
  }
  return tr[tr.length - 1][1];
}
export function ovWeight(ov: OvDef, t: number) {
  if (t < ov.t0 || t > ov.t0 + ov.dur + ov.fout) return 0;
  let w = ov.fin > 0 ? sstep((t - ov.t0) / ov.fin) : 1;
  if (t > ov.t0 + ov.dur) w *= 1 - sstep((t - ov.t0 - ov.dur) / ov.fout);
  return w;
}
export function applyOv(pose: Pose, ov: OvDef, t: number, hands: { N: HandSt; F: HandSt }, env?: any) {
  const w = ovWeight(ov, t);
  if (w <= 0) return;
  const tt = t - ov.t0;
  for (const k of Object.keys(ov.tracks) as PoseKey[]) {
    const v = sampleTrack(ov.tracks[k]!, tt);
    if (SNAP_KEYS.includes(k)) pose[k] = v;
    else pose[k] = lerp(pose[k], v, w);
  }
  if (ov.hand && w > 0.45) {
    if (ov.hand.N) hands.N = ov.hand.N;
    if (ov.hand.F) hands.F = ov.hand.F;
  }
  ov.fn?.(t, pose, w, env);
}

const A = (side: 'N' | 'F', s: number, e: number, extra: Partial<Pose> = {}): Partial<Pose> =>
  side === 'N' ? { sN: s, eN: e, ...extra } : { sF: s, eF: e, ...extra };
const AB = (s: number, e: number, extra: Partial<Pose> = {}): Partial<Pose> => ({ sN: s, eN: e, sF: s - 8, eF: e + 6, ...extra });

export type GName =
  | 'open' | 'point' | 'pointUp' | 'self' | 'shrug' | 'facepalm' | 'scratch' | 'handsUp' | 'fist' | 'five' | 'give'
  | 'dismiss' | 'chin' | 'headHold' | 'wag' | 'nod' | 'shake' | 'tilt' | 'recoil' | 'flinch' | 'lean' | 'laugh' | 'sigh'
  | 'cheeks' | 'chest' | 'sit-up' | 'seat-fidget' | 'rub' | 'cringe' | 'pray' | 'count' | 'hip';

export function gesture(name: GName, side: 'N' | 'F', t0: number, dur: number, extra: { fin?: number; fout?: number } = {}): OvDef {
  const o = (kfs: Kf[], hand?: OvDef['hand'], fn?: OvDef['fn']) => makeOv(t0, dur, kfs, { hand, fn, ...extra });
  const h = (st: HandSt) => (side === 'N' ? { N: st } : { F: st });
  const hb = (st: HandSt) => ({ N: st, F: st });
  switch (name) {
    case 'open':
      return o([{ u: 0, p: A(side, 25, 35) }, { u: 0.3, p: A(side, 58, 76, { lean: 5 }) }, { u: 0.72, p: A(side, 52, 66, { lean: 4 }) }, { u: 1, p: A(side, 30, 40) }], h('open'));
    case 'point':
      return o([{ u: 0, p: A(side, 30, 50) }, { u: 0.22, p: A(side, 70, 95, { lean: 2 }) }, { u: 0.42, p: A(side, 90, 6, { lean: 7 }) }, { u: 0.85, p: A(side, 92, 6, { lean: 7 }) }, { u: 1, p: A(side, 40, 30) }], h('point'));
    case 'pointUp':
      return o([{ u: 0, p: A(side, 25, 40) }, { u: 0.3, p: A(side, 48, 132, { lean: 4 }) }, { u: 1, p: A(side, 44, 138, { lean: 4 }) }], h('point'), (t, p, w) => {
        const k = side === 'N' ? 'eN' : 'eF';
        p[k] += Math.sin((t - t0) * 17) * 7 * w;
      });
    case 'wag':
      return o([{ u: 0, p: A(side, 25, 40) }, { u: 0.2, p: A(side, 52, 128, { lean: 5 }) }, { u: 1, p: A(side, 50, 128, { lean: 5 }) }], h('point'), (t, p, w) => {
        const k = side === 'N' ? 'eN' : 'eF';
        p[k] += Math.sin((t - t0) * 20) * 12 * w;
      });
    case 'self':
      return o([{ u: 0, p: A(side, 10, 60) }, { u: 0.3, p: A(side, 12, 162, { lean: -3, hp: -3 }) }, { u: 1, p: A(side, 12, 160, { lean: -3, hp: -3 }) }], h('thumb'));
    case 'shrug':
      return o([{ u: 0, p: AB(15, 20) }, { u: 0.3, p: AB(36, 104, { ht: -9, hp: -2, br: 1.6 }) }, { u: 0.8, p: AB(34, 100, { ht: -9, br: 1.6 }) }, { u: 1, p: AB(15, 20) }], hb('open'));
    case 'facepalm':
      return o([{ u: 0, p: A(side, 20, 40) }, { u: 0.3, p: A(side, 108, 96, { hp: 10, lean: 6 }) }, { u: 1, p: A(side, 108, 96, { hp: 12, lean: 8 }) }], h('open'));
    case 'scratch':
      return o([{ u: 0, p: A(side, 20, 40) }, { u: 0.3, p: A(side, 132, 104, { ht: 6 }) }, { u: 1, p: A(side, 132, 104, { ht: 6 }) }], h('relax'), (t, p, w) => {
        const k = side === 'N' ? 'eN' : 'eF';
        p[k] += Math.sin((t - t0) * 16) * 6 * w;
      });
    case 'handsUp':
      return o([{ u: 0, p: AB(15, 20) }, { u: 0.25, p: AB(152, 36, { lean: -8, hp: -6 }) }, { u: 1, p: AB(150, 40, { lean: -8 }) }], hb('open'), (t, p, w) => {
        p.eN += Math.sin((t - t0) * 24) * 5 * w; p.eF += Math.sin((t - t0) * 22) * 5 * w;
      });
    case 'fist':
      return o([{ u: 0, p: A(side, 20, 40) }, { u: 0.3, p: A(side, 52, 104, { lean: 5 }) }, { u: 1, p: A(side, 52, 104, { lean: 5 }) }], h('fist'), (t, p, w) => {
        const k = side === 'N' ? 'sN' : 'sF';
        p[k] += Math.sin((t - t0) * 26) * 3 * w;
      });
    case 'five':
      return o([{ u: 0, p: A(side, 20, 40) }, { u: 0.3, p: A(side, 58, 118, { lean: 3 }) }, { u: 1, p: A(side, 58, 118, { lean: 3 }) }], h('five'));
    case 'give':
      return o([{ u: 0, p: A(side, 25, 35) }, { u: 0.3, p: A(side, 82, 8, { lean: 8 }) }, { u: 1, p: A(side, 82, 8, { lean: 8 }) }], h('cup'), (t, p, w) => {
        const k = side === 'N' ? 'eN' : 'eF';
        p[k] += Math.sin((t - t0) * 14) * 4 * w;
      });
    case 'dismiss':
      return o([{ u: 0, p: A(side, 25, 35) }, { u: 0.2, p: A(side, 78, 70, { lean: -2 }) }, { u: 1, p: A(side, 78, 70) }], h('flat'), (t, p, w) => {
        const k = side === 'N' ? 'eN' : 'eF';
        p[k] += Math.sin((t - t0) * 16) * 18 * w;
      });
    case 'chin':
      return o([{ u: 0, p: A(side, 20, 40) }, { u: 0.3, p: A(side, 62, 138, { hp: 4, ht: 5 }) }, { u: 1, p: A(side, 62, 138, { hp: 4, ht: 5 }) }], h('relax'));
    case 'headHold':
      return o([{ u: 0, p: AB(15, 20) }, { u: 0.22, p: AB(150, 36, { lean: -6, hp: 4 }) }, { u: 1, p: AB(150, 36, { lean: -6 }) }], hb('grip'));
    case 'cheeks':
      return o([{ u: 0, p: AB(15, 20) }, { u: 0.25, p: AB(128, 78, { lean: -5, hp: -4 }) }, { u: 1, p: AB(128, 78, { lean: -5 }) }], hb('open'));
    case 'chest':
      return o([{ u: 0, p: A(side, 20, 40) }, { u: 0.3, p: A(side, 22, 150) }, { u: 1, p: A(side, 22, 150) }], h('flat'));
    case 'pray':
      return o([{ u: 0, p: AB(15, 20) }, { u: 0.3, p: AB(52, 128, { lean: 4, hp: 4 }) }, { u: 1, p: AB(52, 128, { lean: 4, hp: 4 }) }], hb('flat'));
    case 'count':
      return o([{ u: 0, p: A(side, 20, 40) }, { u: 0.3, p: A(side, 58, 120) }, { u: 1, p: A(side, 58, 120) }], h('five'), (t, p, w) => {
        const k = side === 'N' ? 'eN' : 'eF';
        p[k] += Math.sin((t - t0) * 9) * 8 * w;
      });
    case 'rub':
      return o([{ u: 0, p: AB(15, 20) }, { u: 0.25, p: AB(66, 118, { lean: 6 }) }, { u: 1, p: AB(66, 118, { lean: 6 }) }], hb('relax'), (t, p, w) => {
        p.eN += Math.sin((t - t0) * 22) * 6 * w; p.eF -= Math.sin((t - t0) * 22) * 6 * w;
      });
    case 'hip':
      return o([{ u: 0, p: A(side, 20, 40) }, { u: 0.25, p: A(side, 38, 118, { lean: -2 }) }, { u: 1, p: A(side, 38, 118, { lean: -2 }) }], h('fist'));
    case 'nod':
      return o([{ u: 0, p: {} }, { u: 1, p: {} }], undefined, (t, p, w) => {
        const u = (t - t0) / dur;
        p.hp += Math.sin(clamp(u, 0, 1) * PI * 4) * 8 * w * Math.sin(clamp(u, 0, 1) * PI);
        p.lean += Math.sin(clamp(u, 0, 1) * PI * 4) * 1.5 * w;
      });
    case 'shake':
      return o([{ u: 0, p: {} }, { u: 1, p: {} }], undefined, (t, p, w) => {
        const u = clamp((t - t0) / dur, 0, 1);
        p.hyaw += Math.sin(u * PI * 5) * 0.34 * w * Math.sin(u * PI);
        p.ht += Math.sin(u * PI * 5) * 3 * w;
      });
    case 'tilt':
      return o([{ u: 0, p: { ht: 0 } }, { u: 0.3, p: { ht: 13, hp: -2 } }, { u: 1, p: { ht: 12, hp: -2 } }]);
    case 'recoil':
      return o([{ u: 0, p: {} }, { u: 0.2, p: { hx: -20, lean: -11, hp: -9, hy: 4 } }, { u: 1, p: { hx: -16, lean: -9, hp: -7 } }]);
    case 'flinch':
      return o([{ u: 0, p: {} }, { u: 0.15, p: { hy: -14, lean: 11, hp: 12, sN: 62, eN: 92, sF: 52, eF: 98, hx: -8 } }, { u: 1, p: { hy: -8, lean: 8, hp: 9, sN: 50, eN: 92, sF: 42, eF: 98 } }], hb('open'), (t, p, w) => {
        p.br += Math.sin((t - t0) * 30) * 0.6 * w;
      });
    case 'cringe':
      return o([{ u: 0, p: {} }, { u: 0.3, p: { lean: 9, hp: 10, ht: -6, hy: -10 } }, { u: 1, p: { lean: 9, hp: 10, ht: -6, hy: -10 } }]);
    case 'lean':
      return o([{ u: 0, p: {} }, { u: 0.35, p: { lean: 15, hp: -4, hx: 6 } }, { u: 1, p: { lean: 14, hp: -4 } }]);
    case 'laugh':
      return o([{ u: 0, p: {} }, { u: 0.2, p: { lean: -5, hp: -6 } }, { u: 1, p: { lean: -5, hp: -6 } }], undefined, (t, p, w) => {
        p.lean += Math.sin((t - t0) * 20) * 2.6 * w; p.br += Math.sin((t - t0) * 20) * 1.5 * w; p.ht += Math.sin((t - t0) * 10) * 3 * w;
      });
    case 'sigh':
      return o([{ u: 0, p: { br: 0 } }, { u: 0.35, p: { br: 1.8, lean: -2, hp: -3 } }, { u: 1, p: { br: -1.5, lean: 6, hp: 8, hy: -4 } }]);
    case 'sit-up':
      return o([{ u: 0, p: {} }, { u: 0.4, p: { lean: -3, hp: -4, br: 1.5 } }, { u: 1, p: { lean: -2, hp: -3 } }]);
    case 'seat-fidget':
      return o([{ u: 0, p: {} }, { u: 1, p: {} }], undefined, (t, p, w) => {
        p.hx += Math.sin((t - t0) * 8) * 3 * w; p.fnr += Math.max(0, Math.sin((t - t0) * 9)) * 18 * w; p.fny += Math.max(0, Math.sin((t - t0) * 9)) * 10 * w;
      });
    default:
      return o([{ u: 0, p: {} }, { u: 1, p: {} }]);
  }
}
