import type { ReactNode } from 'react';
import {
  B, Character, FARM, HEAD_Y, MITU, RAFI, SHOULDER_Y, UARM, armIK, upperToWorld, worldToUpper,
  type Body, type Held, type Look,
} from '../components/Character';
import { Chili, Clipboard, Glass, MiniCard, Skull, Smoke, Soul } from '../components/props';
import { clamp, ease, easeBack, easeOut, fract, hash, lerp, noise, rad, seg, track } from '../lib/anim';
import { faceTrack, mixFace, expr, F, NEUTRAL, type Face } from '../lib/face';
import { locomotion, secondary } from '../lib/choreo';
import { LabWorld, type Cam, type ChiliState } from '../worlds/LabWorld';
import { RoomWorld } from '../worlds/RoomWorld';

export const FILM_DUR = 30;
export const T_BITE = 11.9;
export const T_FREEZE = 14.6;
export const T_SHATTER = 19.9;
export const T_BOOM = 26.45;
const INK = '#1d1226';

/** A cue is NARRATOR VO (no speaker → no lip sync anywhere) or a character's own DIALOGUE (speaker set → only they lip-sync). */
export interface Cue { t0: number; t1: number; text: string; rate?: number; pitch?: number; speaker?: string }
export const FILM_CUES: Cue[] = [
  { t0: 0.45, t1: 3.9, text: 'বিজ্ঞানীরা একটা [[মরিচ]] বানিয়েছেন, যেটা খেলে মানুষ [[৩ দিন]] কথা বলতে পারে না!', pitch: 0.8 },
  { t0: 4.15, t1: 6.4, text: 'এই মরিচ [[লাভার]] চেয়েও গরম।', pitch: 0.8 },
  { t0: 6.5, t1: 10.3, text: 'খাওয়ার সাথে সাথে চোখ দিয়ে [[পানি]], কান দিয়ে [[ধোঁয়া]], আর [[আত্মা]] সোজা শরীর ছেড়ে বেরিয়ে যায়!', pitch: 0.85 },
  { t0: 10.4, t1: 11.95, text: 'এমন একটা নয়, তুমি [[এক টন]] মরিচ একসাথে খেয়ে ফেললে!', pitch: 0.9 },
  { t0: 12.3, t1: 14.4, text: 'কিন্তু একটা কথা বলো...', rate: 0.7, pitch: 0.55 },
  { t0: 14.9, t1: 18.7, text: 'ওই এক টন মরিচের [[জ্বালা]] কি সত্যিই এত বেশি,', rate: 0.72, pitch: 0.55 },
  { t0: 19.0, t1: 19.9, text: 'নাকি...', rate: 0.6, pitch: 0.5 },
  { t0: 20.2, t1: 25.6, text: '...নাকি ওই জ্বালা, যেদিন তোমার [[এক্সের বিয়ের কার্ড]] হাতে এসেছিল আর তুমি ভদ্রতা করে বলেছিলে, [[‘অবশ্যই আসব!’]]', pitch: 1.05 },
  { t0: 26.55, t1: 28.3, text: 'মরিচের জ্বালা পানি খেলে কমে, কিন্তু এই জ্বালা...', pitch: 1.15 },
  { t0: 28.4, t1: 30, text: 'ভাই, এর কোনো [[ওষুধ]] নেই. 💀', pitch: 1.2 },
];

/** slow-mo (12→14.6 @0.4×), then HARD FREEZE until the shatter */
export const storyTime = (t: number) => (t < 12 ? t : t < T_FREEZE ? 12 + (t - 12) * 0.4 : 12 + (T_FREEZE - 12) * 0.4);

// ───────────────────────────── Actors ─────────────────────────────
export interface ActorState { look: Look; body: Body; face: Face; holdR?: Held; holdL?: Held; extraBlinks?: number[]; headFx?: ReactNode; bright?: number }

const e = (n: string, k = 1): Partial<Face> => expr(n, k);
const PEAK: Partial<Face> = {
  browL: 1, browR: 1, angL: -0.4, angR: -0.4, eyeL: 1.45, eyeR: 1.45, pupS: 0.35, smile: -0.6, open: 1, wide: 1.2,
  teeth: 1, tongue: 1, flush: 1, tears: 1, spray: 1, sweat: 1, vein: 1, tremble: 1, nose: 1,
};
const handFK = (sx: number, sh: number, el: number) => ({
  x: sx + UARM * Math.sin(rad(sh)) + FARM * Math.sin(rad(sh + el)),
  y: SHOULDER_Y + UARM * Math.cos(rad(sh)) + FARM * Math.cos(rad(sh + el)),
});
const brightLab = (x: number) => lerp(0.76, 0.96, seg(x, 200, 330)) + 0.1 * Math.exp(-Math.pow((x - 740) / 230, 2));

const S_WALK = 4 * 150 * Math.sin(rad(20));
const pathAt = (ts: number) => {
  const u = ease(seg(ts, 7.5, 9.9));
  return { x: 205 + 445 * u, y: 692 + 98 * easeOut(seg(ts, 7.5, 8.9)) };
};

/** footstep sound times, matched to real foot plants of the walk cycle */
export function filmFootsteps(): number[] {
  const out: number[] = [];
  let last = Math.floor(((2 * Math.PI * pathAt(7.5).x) / S_WALK) / Math.PI);
  for (let t = 7.5; t < 9.95; t += 0.004) {
    const p = pathAt(t), p0 = pathAt(t - 0.05);
    const v = (p.x - p0.x) / 0.05;
    const n = Math.floor(((2 * Math.PI * p.x) / S_WALK) / Math.PI);
    if (n !== last) { last = n; if (v > 45) out.push(+t.toFixed(3)); }
  }
  return out;
}

export function rafiLab(ts: number): ActorState {
  const p = pathAt(ts), p0 = pathAt(ts - 0.05);
  const vx = (p.x - p0.x) / 0.05;
  const L = locomotion(ts, p.x, vx, { A: 20, K: 34, S: S_WALK, knee0: 6, armA: 6, lean: 5, thresh: 50 });
  const s = ts - 12;
  const scale = 0.9 + 0.1 * seg(p.y, 692, 790);
  const b = B({ ...L.pose, x: p.x, y: p.y, scale, turn: 0.5 });
  b.kneeL += 10; b.kneeR += 10; // nervous crouch

  const jolt = s > 0.09 ? ease(seg(s, 0.09, 0.16)) * Math.exp(-Math.max(0, s - 0.16) * 4) : 0;
  const buckle = ease(seg(s, 0.2, 0.55));
  const lean = (L.pose.lean ?? 0) + 14 * ease(seg(ts, 10.2, 10.9)) * (1 - ease(seg(ts, 11.0, 11.7))) - 16 * jolt;
  b.lean = lean;
  b.tilt = (b.tilt || 0) - 16 * jolt + (s > 0.3 ? Math.sin(s * 30) * 3 : 0);
  b.headDy = -10 * jolt;
  b.kneeL += 28 * buckle + Math.sin(s * 50) * 4 * buckle;
  b.kneeR += 28 * buckle - Math.sin(s * 50) * 4 * buckle;
  b.shake = 0.5 * seg(ts, 9.9, 11.9) + 3.2 * ease(seg(s, 0.12, 0.4)) * (ts > T_BITE ? 1 : 0);
  b.breathRate = 0.4 + 1.5 * seg(ts, 11, 12.3);
  b.breath = 1 + 2.5 * seg(ts, 11, 12.3);
  secondary(b, vx, ts, 22 * jolt + 6 * Math.sin(ts * 60) * ease(seg(s, 0.1, 0.4)));

  const trem = Math.sin(ts * 57) * 1.6 * (0.4 + 0.6 * seg(ts, 9, 11));
  b.shR = 28 + (L.pose.shR ?? 0) * 0.4 + trem; b.elR = 74;
  b.shL = 28 + (L.pose.shL ?? 0) * 0.4 - trem; b.elL = 80;

  // right hand: chili → mouth (two-link IK = hand really grips the chili)
  const ch = worldToUpper(b, 775, 604);
  const mouth = { x: 74, y: -133 };
  let held: Held | undefined;
  if (ts >= 10.35) {
    const rest = handFK(18, 28, 74);
    let tx: number, ty: number;
    if (ts < 11.0) {
      const k = easeOut(seg(ts, 10.35, 11.0));
      tx = lerp(rest.x, ch.x, k); ty = lerp(rest.y, ch.y, k);
    } else if (s < 0.12) {
      const k = ease(seg(ts, 11.0, 11.85));
      tx = lerp(ch.x, mouth.x, k); ty = lerp(ch.y, mouth.y, k) - 16 * Math.sin(Math.PI * k);
    } else if (s < 0.5) {
      tx = 66 + Math.sin(ts * 38) * 12; ty = -128 + Math.cos(ts * 38) * 7; // fanning the burning mouth
    } else {
      tx = 36 + Math.sin(ts * 44) * 4; ty = -150;
    }
    const k2 = ts < 11.0 ? 1 : 1;
    tx += Math.sin(ts * 61) * 1.4 * k2; ty += Math.cos(ts * 53) * 1.4 * k2;
    const ik = armIK('R', tx, ty);
    b.shR = ik.sh; b.elR = ik.el;
    if (ts >= 11.0) {
      const rot = lerp(-10, 172, ease(seg(ts, 11.0, 11.85)));
      held = { node: <Chili t={ts} glow={ts > T_BITE ? 0 : 0.35} bitten={ts > T_BITE} s={0.85} />, rot };
    }
  }
  // left hand grabs throat
  if (s > 0.16) {
    const rest = handFK(-18, b.shL, b.elL);
    const k = ease(seg(s, 0.16, 0.3));
    const ik = armIK('L', lerp(rest.x, 24 + Math.sin(ts * 47) * 3, k), lerp(rest.y, -116, k));
    b.shL = ik.sh; b.elL = ik.el;
  }

  // ── face: reaction timed to the key beats; morphs, never sticker-swaps ──
  const face0 = faceTrack(ts, [
    [6.4, e('suspicious', 0.3)],
    [7.2, { ...e('scared', 0.45) }],
    [9.0, { ...e('scared', 0.7) }],
    [9.9, { ...e('scared', 0.8), pupX: 0.9, pupY: 0.6, tremble: 0.6 }],
    [10.5, { ...e('determined', 0.8), sweat: 1, pupX: 0.9, pupY: 0.5, tremble: 0.4, flush: -0.2 }],
    [11.1, { ...e('determined', 0.55), tremble: 0.9, eyeL: 0.55, eyeR: 0.55, smile: -0.35, pupX: 0.9, sweat: 1 }],
    [11.7, { ...e('scared', 0.9), pupX: 0.4, pupY: 0.3, eyeL: 1.1, eyeR: 1.1, sweat: 1 }],
    [11.95, { ...e('pain', 0.35), eyeL: 0.25, eyeR: 0.25 }],
    [12.04, { ...e('bored', 0.35), smile: 0.2, pupY: 0, open: 0.1 }], // micro: "hm, not so bad?"
    [12.1, { ...e('confused', 0.6) }],
    [12.16, { ...e('shocked', 1), pupS: 0.3 }],
    [12.3, { ...e('terrified', 1), flush: 0.5, tears: 0.6 }],
    [12.55, PEAK],
    [13.1, PEAK],
  ]);
  const face: Face = { ...face0 };
  if (ts > 6.9 && ts < 9.9) face.pupX += Math.sin(ts * 4.2) * 0.5; // nervous eyes darting
  if (ts > 11.9 && ts < 12.06) face.open += 0.22 * Math.abs(Math.sin(ts * 70)); // chewing
  const earFx = s > 0.28 ? (
    <g>
      <Smoke x={-60} y={6} t={ts} n={7} wind={-16} rise={150} size={11} op={0.85 * seg(s, 0.28, 0.4)} life={1.3} spread={6} />
      <Smoke x={60} y={6} t={ts} n={7} wind={18} rise={150} size={11} op={0.85 * seg(s, 0.28, 0.4)} life={1.3} spread={6} />
    </g>
  ) : undefined;
  return { look: RAFI, body: b, face, holdR: held, extraBlinks: [6.9, 10.4, 11.85, 12.9], headFx: earFx, bright: brightLab(p.x) };
}

export function mituLab(ts: number): ActorState {
  const s = ts - 12;
  const stepK = ease(seg(ts, 12.05, 12.5));
  const x = 950 + 16 * stepK;
  const vx = (16 * (ease(seg(ts + 0.025, 12.05, 12.5)) - ease(seg(ts - 0.025, 12.05, 12.5)))) / 0.05;
  const L = locomotion(ts, -x, -vx, { A: 14, K: 20, S: 4 * 150 * Math.sin(rad(14)), thresh: 30, armA: 4 });
  const b = B({ ...L.pose, x, y: 776, scale: 0.97, flip: -1, turn: lerp(0.1, 0.65, ease(seg(ts, 10.6, 11.3))) });
  const startle = ease(seg(ts, 11.9, 12.0)) * Math.exp(-Math.max(0, ts - 12.0) * 2.5);
  b.lean = (L.pose.lean ?? 0) - 6 * ease(seg(ts, 12.0, 12.5)) - 8 * startle;
  b.tilt = (b.tilt || 0) - 8 * startle;
  b.headDy = -6 * startle;
  b.shake = ts > 12.0 ? 1.2 * ease(seg(s, 0.1, 0.4)) : 0;
  b.cloth = 6 + 14 * startle;
  secondary(b, 0, ts, 14 * startle);
  // clipboard in the near hand, pen hand writing on it
  const cb = armIK('R', 48, -72);
  b.shR = cb.sh; b.elR = cb.el;
  const writing = Math.sin(ts * 5.5) * 5;
  const wk = armIK('L', 36 + writing, -62 + Math.cos(ts * 5.5) * 2);
  b.shL = wk.sh; b.elL = wk.el;
  if (ts > 11.9) {
    const rest = handFK(-18, wk.sh, wk.el);
    const k = ease(seg(ts, 11.9, 12.1));
    const g = armIK('L', lerp(rest.x, 34, k), lerp(rest.y, -128, k)); // hand over mouth: gasp
    b.shL = g.sh; b.elL = g.el;
  }
  const face = faceTrack(ts, [
    [6, { ...e('bored', 0.4), pupY: 0.7 }],
    [10.5, { ...e('bored', 0.4), pupY: 0.7 }],
    [10.9, { ...e('confused', 0.5), pupX: 0.9, pupY: 0.2 }], // heads turn toward the commotion
    [11.5, { ...e('suspicious', 0.8), pupX: 1, pupY: 0.2 }],
    [11.9, { ...e('suspicious', 0.8), pupX: 1 }],
    [12.0, { ...e('shocked', 1), pupX: 0.8 }],
    [12.35, { ...e('terrified', 0.9), pupX: 0.7, open: 0.5 }],
    [13.1, { ...e('terrified', 1), pupX: 0.7, open: 0.4, tears: 0.3 }],
  ]);
  return { look: MITU, body: b, face, holdR: { node: <Clipboard />, rot: 6 }, extraBlinks: [10.9, 12.2], bright: brightLab(x) };
}

// ───────────────────────────── Room ─────────────────────────────
function ThumbUp({ skin }: { skin: string }) {
  return <g><rect x={-6} y={-34} width={13} height={30} rx={6.5} fill={skin} stroke={INK} strokeWidth={4} /></g>;
}

export function rafiRoom(t: number): ActorState {
  const b = B({ x: 205, y: 790, turn: 0.35, hipL: 84, kneeL: 86, hipR: 88, kneeR: 90 });
  const fid = Math.sin(t * 1.3) * 1.2;
  b.kneeR += fid; b.kneeL -= fid;
  const readK = seg(t, 20, 20.6) * (1 - seg(t, 23.7, 24.2));
  const polite = ease(seg(t, 24.2, 24.5)) * (1 - ease(seg(t, 25.5, 26.1)));
  const collapse = ease(seg(t, 25.6, 26.4));
  const drink = ease(seg(t, 26.7, 27.15)) * (1 - ease(seg(t, 27.6, 28.0)));
  const stare = ease(seg(t, 28.2, 28.4));
  const shakeN = t > 28.4 && t < 29.9 ? Math.sin((t - 28.4) * 6.5) * 0.8 * ease(seg(t, 28.4, 28.7)) : 0;
  const slump = ease(seg(t, 28.7, 29.4));
  const flinch = t > T_BOOM ? Math.exp(-(t - T_BOOM) * 9) * ease(seg(t, T_BOOM, T_BOOM + 0.04)) : 0;

  b.lean = -6 + 6 * polite + 12 * collapse - 8 * stare + 10 * slump - 6 * flinch;
  b.tilt = 9 * readK - 8 * polite + 12 * collapse - 14 * drink - 9 * collapse * 0 + 4 * slump - 5 * flinch;
  b.headDy = 4 * readK - 3 * polite + 4 * collapse + 7 * slump;
  b.turn = lerp(0.35, 0, stare) + shakeN;
  b.breathRate = 0.35 + (t > 21 && t < 24 ? 0.4 : 0);
  b.shake = t > 21.3 && t < 24 ? 0.6 : 0;
  secondary(b, 0, t, 4 * Math.sin(t * 14) * Math.exp(-Math.max(0, t - T_BOOM) * 3) * (t > T_BOOM ? 1 : 0));

  // left hand: glass resting on the knee → raised to the lips on "পানি খেলে"
  const knee = worldToUpper(b, 282, 686);
  const mouthG = { x: 58, y: -126 };
  const lg = armIK('L', lerp(knee.x, mouthG.x, drink), lerp(knee.y, mouthG.y, drink));
  b.shL = lg.sh; b.elL = lg.el;
  const holdL: Held = { node: <g transform="translate(0 -20)"><Glass fill={lerp(0.85, 0.35, drink)} t={t} /></g>, rot: -38 * drink };

  // right hand: card (reading) → lap → shaky thumbs-up ("অবশ্যই আসব!") → lap
  const card = { x: 56, y: -26 };
  const lap = { x: 64, y: -4 };
  const thumb = { x: 84 + Math.sin(t * 40) * 1.6, y: -104 + Math.cos(t * 33) * 1.6 };
  let tgt = card;
  if (t >= 23.7 && t < 24.35) tgt = { x: lerp(card.x, lap.x, ease(seg(t, 23.7, 24.0))), y: lerp(card.y, lap.y, ease(seg(t, 23.7, 24.0))) };
  if (t >= 24.35 && t < 25.5) { const k = ease(seg(t, 24.35, 24.75)); tgt = { x: lerp(lap.x, thumb.x, k), y: lerp(lap.y, thumb.y, k) }; }
  if (t >= 25.5) { const k = ease(seg(t, 25.5, 26.1)); tgt = { x: lerp(thumb.x, lap.x, k), y: lerp(thumb.y, lap.y, k) }; }
  const rg = armIK('R', tgt.x + Math.sin(t * 52) * 0.8 * (t < 24 ? 1 : 0), tgt.y);
  b.shR = rg.sh; b.elR = rg.el;
  let holdR: Held | undefined;
  if (t < 24.3) holdR = { node: <MiniCard />, rot: 0 };
  else if (t < 25.9) holdR = { node: <ThumbUp skin={RAFI.skin} />, rot: 0 };

  const FS: Partial<Face> = { ...e('sad', 0.5), tears: 0.4, flush: 0.35, eyeL: 0.6, eyeR: 0.6, pupY: 0.8 };
  const smileWet: Partial<Face> = {
    ...e('happy', 0.65), eyeL: 0.82, eyeR: 0.82, tears: 0.95, angL: -0.55, angR: -0.55, tremble: 0.45, open: 0, teeth: 0,
    smile: 0.65, cheek: 0.15, sweat: 0.3, pupX: 0.1, pupY: 0.1, flush: 0.1,
  };
  const hollow: Partial<Face> = { ...e('bored', 0.8), eyeL: 0.5, eyeR: 0.5, tears: 0.9, smile: -0.3, pupY: 0.5, pupS: 0.8, flush: 0 };
  const face0 = faceTrack(t, [
    [20.0, FS],
    [20.9, { ...FS, pupX: 0.2 }],
    [21.25, { ...FS, pupY: 0.6 }],
    [21.35, { ...e('shocked', 0.45), angL: -0.9, angR: -0.9, tears: 0.7, pupY: 0.5 }], // hurt flash
    [21.7, { ...e('sad', 0.9), tears: 0.8, tremble: 0.8, pupY: 0.8 }],
    [22.9, { ...e('crying', 0.55), tears: 0.9, tremble: 1, pupY: 0.8 }],
    [23.6, { ...e('sad', 0.7), tears: 0.9, tremble: 0.6, pupY: 0.8 }],
    [24.0, { ...e('pain', 0.3), eyeL: 0.15, eyeR: 0.15, tears: 0.9 }], // micro: truth leaks before the polite mask
    [24.12, { ...e('ashamed', 0.3), tears: 0.9 }],
    [24.45, smileWet],
    [25.5, smileWet],
    [26.3, hollow],
    [26.44, hollow],
    [26.52, { ...hollow, eyeL: 1.3, eyeR: 1.3, browL: 0.6, browR: 0.6 }],
    [26.75, hollow],
    [27.1, { ...hollow, eyeL: 0.05, eyeR: 0.05, smile: -0.1 }],
    [27.7, { ...hollow, eyeL: 0.05, eyeR: 0.05 }],
    [28.0, { ...e('sad', 0.7), tears: 1, tremble: 0.5, pupY: 0.5 }],
    [28.35, { ...e('contempt', 0.45), eyeL: 0.8, eyeR: 0.8, pupX: 0, pupY: 0, tears: 1, smile: -0.2, browL: 0.75, browR: 0.1, angR: 0.3, mAsym: 0.3 }],
    [29.3, { ...e('bored', 0.9), tears: 1, pupX: 0, pupY: 0.2 }],
  ]);
  const face = { ...face0 };
  if (drink > 0.2) face.open = 0;
  const holdLNode = holdL;
  return { look: RAFI, body: b, face, holdR, holdL: holdLNode, extraBlinks: [20.8, 21.9, 23.8, 25.45, 26.2, 28.0, 28.9] };
}

// ───────────────────────────── Cameras ─────────────────────────────
function labCam(t: number, rafi: Body): Cam {
  if (t < 6.4) return { x: 775, y: 585, z: lerp(2.3, 2.95, seg(t, 4, 6.4)) };
  const hp = upperToWorld(rafi, 8, HEAD_Y);
  let x = track(t, [[6.4, 330], [7.6, 345], [9.9, 620], [11.0, 690], [11.9, 705]]);
  let y = track(t, [[6.4, 500], [9.9, 520], [11.9, 545]]);
  let z = track(t, [[6.4, 0.98], [9.9, 1.0], [11.8, 1.38]]);
  let shakeX = 0, shakeY = 0;
  if (t >= 11.9) {
    const k = ease(seg(t, 11.9, 13.6));
    x = lerp(705, hp.x + 6, k); y = lerp(545, hp.y + 6, k);
    z = lerp(1.9, 2.3, seg(t, 11.9, T_FREEZE)); // punch-in on the bite, then slow-mo push
    if (t < 12.4) { const d = Math.exp(-(t - 11.9) * 7); shakeX = Math.sin(t * 90) * 9 * d; shakeY = Math.cos(t * 80) * 7 * d; }
  }
  if (t >= T_FREEZE) { x = hp.x + 6; y = hp.y + 6; z = lerp(2.3, 3.05, seg(t, T_FREEZE, T_SHATTER)); }
  return { x, y, z, shakeX, shakeY };
}

function doorAt(ts: number) {
  const d = ts - 6.6;
  if (d < 0) return 0;
  return clamp(1 - Math.exp(-d * 5) * Math.cos(d * 9), 0, 1.08);
}

// ───────────────────────────── Render helpers ─────────────────────────────
export function Actor({ a, t, light = 1, shadowLen = 0.6 }: { a: ActorState; t: number; light?: number; shadowLen?: number }) {
  return <Character look={a.look} body={a.body} face={a.face} t={t} holdR={a.holdR} holdL={a.holdL} extraBlinks={a.extraBlinks} headFx={a.headFx} bright={a.bright ?? 1} light={light} shadowLen={shadowLen} />;
}

function HookScene({ t }: { t: number }) {
  const lines = ['সতর্কতা:', 'দুর্বল হৃদয়ের', 'মানুষ দেখবেন না!'];
  const total = lines.join('').length;
  let n = Math.floor(clamp((t - 0.25) / 1.9) * total);
  const beat = fract(t / 1.1);
  const pulse = Math.exp(-beat * 8);
  const flick = noise(t * 11, 2) > 0.62 ? 0.55 : 1;
  const glitch = fract(t * 1.7) > 0.93 || (t > 3.5 && t < 3.6);
  const zoom = 1 + t * 0.018 + pulse * 0.012;
  const chiliK = easeOut(seg(t, 2.4, 3.6));
  return (
    <g>
      <rect width={540} height={960} fill="#060206" />
      {[0, 1, 2, 3].map((i) => {
        const p = fract(t / 1.1 - i * 0.08);
        return <circle key={i} cx={270} cy={430} r={80 + p * 380 + i * 30} fill="none" stroke="#ff2a2a" strokeWidth={3} opacity={(1 - p) * 0.35 * (i === 0 ? 1 : 0.5)} />;
      })}
      {Array.from({ length: 28 }, (_, i) => {
        const life = 3 + hash(i) * 3;
        const p = fract(t / life + hash(i + 3));
        const x = 40 + hash(i + 7) * 460 + p * 70 + Math.sin(t * 1.3 + i) * 12; // wind → +x
        const y = 980 - p * 1050;
        return <circle key={i} cx={x} cy={y} r={1.6 + hash(i + 1) * 2.6} fill={i % 3 ? '#ff7a1a' : '#ffd23a'} opacity={Math.sin(p * Math.PI) * 0.9} />;
      })}
      <g transform={`translate(270 480) scale(${zoom}) translate(-270 -480)`}>
        <g transform={`translate(270 ${700 - 40 * chiliK}) scale(${1.9 * chiliK}) rotate(-12)`} opacity={chiliK}>
          <Chili t={t} glow={1} />
        </g>
        <Smoke x={300} y={650} t={t} n={9} wind={30} rise={110} size={16} color="#d8d0d8" op={0.35 * chiliK} />
        <g fontFamily="'Hind Siliguri','Noto Sans Bengali',sans-serif" fontWeight={700} textAnchor="middle" opacity={flick}>
          {[0, 1].map((layer) => {
            let used = 0;
            return (
              <g key={layer} transform={layer === 0 && glitch ? 'translate(-6 2)' : 'translate(0 0)'} opacity={layer === 0 ? (glitch ? 0.6 : 0) : 1}>
                {lines.map((ln, i) => {
                  const chars = [...ln];
                  const take = clamp(n - used, 0, chars.length);
                  used += chars.length;
                  const txt = chars.slice(0, take).join('');
                  return (
                    <text key={i} x={270} y={250 + i * (i === 0 ? 74 : 62) + (i > 0 ? 18 : 0)} fontSize={i === 0 ? 70 : 52} fill={layer === 0 ? '#25e8ff' : '#ff2a2a'}
                      stroke="#5a0000" strokeWidth={layer === 0 ? 0 : 1.5} style={{ filter: layer === 1 ? 'drop-shadow(0 0 10px #ff0000)' : undefined }}>
                      {txt}
                    </text>
                  );
                })}
              </g>
            );
          })}
          <text x={270} y={150} fontSize={62}>🌶️</text>
        </g>
      </g>
      <rect width={540} height={960} fill="#ff1a1a" opacity={0.12 * pulse} />
    </g>
  );
}

function CardInsert({ t }: { t: number }) {
  const t0 = 20.9;
  const inK = easeBack(seg(t, t0, t0 + 0.5));
  const outK = ease(seg(t, 23.2, 23.7));
  const sc = inK * (1 - outK * 0.85) * 1.0;
  if (t < t0 || t > 23.75) return null;
  const crack = ease(seg(t, 22.1, 22.35));
  const heartPop = easeBack(seg(t, 22.3, 22.8));
  const rot = Math.sin(t * 2) * 2 + outK * 18;
  return (
    <g opacity={1 - outK * 0.7}>
      <rect width={540} height={960} fill="#000" opacity={0.55 * seg(t, t0, t0 + 0.3) * (1 - outK)} />
      <defs><filter id="nameblur"><feGaussianBlur stdDeviation="5.5" /></filter></defs>
      <g transform={`translate(270 ${440 + outK * 280 - Math.sin(t * 2.4) * 6}) rotate(${rot}) scale(${sc})`} fontFamily="'Hind Siliguri','Noto Sans Bengali',sans-serif" textAnchor="middle">
        <rect x={-175} y={-250} width={350} height={500} rx={18} fill="#fff4e2" stroke={INK} strokeWidth={6} />
        <rect x={-155} y={-230} width={310} height={460} rx={10} fill="none" stroke="#d4a53a" strokeWidth={4} />
        <rect x={-146} y={-221} width={292} height={442} rx={6} fill="none" stroke="#d4a53a" strokeWidth={1.6} />
        {[-1, 1].map((s) => <path key={s} d={`M ${s * 120} -200 q ${s * 20} 20 ${s * 4} 40 M ${s * 120} 200 q ${s * 20} -20 ${s * 4} -40`} stroke="#d4a53a" strokeWidth={3} fill="none" />)}
        <text y={-150} fontSize={30} fontWeight={700} fill="#b4283c">✦ শুভ বিবাহ ✦</text>
        <path d="M 0 -108 C -50 -150 -84 -102 0 -48 C 84 -102 50 -150 0 -108 Z" fill="#e2384f" stroke={INK} strokeWidth={4} opacity={1 - crack} />
        <text y={-6} fontSize={18} fill="#6a5a4a" fontWeight={600}>আপনাকে সাদর আমন্ত্রণ</text>
        <g filter="url(#nameblur)"><text y={56} fontSize={40} fontWeight={800} fill="#3b2d24">রিয়া ♥ সাকিব</text></g>
        <text y={108} fontSize={16} fill="#8a7a6a" fontWeight={600}>(এক্সের নাম ব্লার করা)</text>
        <text y={160} fontSize={15} fill="#6a5a4a">শুক্রবার, সন্ধ্যা ৭টা</text>
        <g transform={`translate(0 -78) scale(${heartPop * 1.1}) rotate(${(1 - heartPop) * 30})`}>
          <text fontSize={120} y={40}>💔</text>
        </g>
        {crack > 0 && [...Array(8)].map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          const d = seg(t, 22.3, 23.1);
          return <circle key={i} cx={Math.cos(a) * (30 + d * 140)} cy={-78 + Math.sin(a) * (30 + d * 140) + d * d * 90} r={5 * (1 - d)} fill="#e2384f" />;
        })}
      </g>
    </g>
  );
}

function Shatter({ t }: { t: number }) {
  if (t < 19.45 || t > 20.5) return null;
  const crack = seg(t, 19.45, 19.9);
  const fall = seg(t, 19.9, 20.5);
  const cx = 270, cy = 470;
  const n = 14;
  const pts = Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2 + hash(i) * 0.3, r: 520 + hash(i + 4) * 200 }));
  return (
    <g>
      {fall === 0 && pts.map((p, i) => (
        <line key={i} x1={cx} y1={cy} x2={cx + Math.cos(p.a) * p.r * crack} y2={cy + Math.sin(p.a) * p.r * crack} stroke="#fff" strokeWidth={3} opacity={0.9} />
      ))}
      {fall > 0 && pts.map((p, i) => {
        const q = pts[(i + 1) % n];
        const vx = Math.cos((p.a + q.a) / 2) * 260 * fall, vy = Math.sin((p.a + q.a) / 2) * 120 * fall + 900 * fall * fall * (0.5 + hash(i));
        const rot = (hash(i + 9) - 0.5) * 140 * fall;
        return (
          <g key={i} transform={`translate(${vx} ${vy}) rotate(${rot} ${cx} ${cy})`} opacity={1 - fall}>
            <polygon points={`${cx},${cy} ${cx + Math.cos(p.a) * p.r},${cy + Math.sin(p.a) * p.r} ${cx + Math.cos(q.a > p.a ? q.a : q.a + Math.PI * 2) * q.r},${cy + Math.sin(q.a) * q.r}`}
              fill="#e9f6ff" fillOpacity={0.5} stroke="#fff" strokeWidth={3} />
          </g>
        );
      })}
      <rect width={540} height={960} fill="#fff" opacity={Math.max(0, 1 - Math.abs(t - 19.9) * 5) * 0.9} />
    </g>
  );
}

function FreezeOverlay({ t }: { t: number }) {
  if (t < T_FREEZE || t > T_SHATTER + 0.05) return null;
  const p = fract((t - T_FREEZE) / 0.86);
  const env = Math.exp(-p * 12) + (p > 0.2 ? 0.7 * Math.exp(-(p - 0.2) * 12) : 0);
  const k = ease(seg(t, T_FREEZE, T_FREEZE + 0.3));
  return (
    <g>
      <defs>
        <radialGradient id="vig" cx="50%" cy="50%" r="75%">
          <stop offset="45%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#3a0000" stopOpacity="0.95" />
        </radialGradient>
      </defs>
      <rect width={540} height={960} fill="url(#vig)" opacity={k * (0.55 + 0.45 * env)} />
      <rect width={540} height={960} fill="#000" opacity={0.18 * k} />
      {Array.from({ length: 16 }, (_, i) => {
        const pp = fract(t * 0.05 + hash(i));
        return <circle key={i} cx={hash(i + 5) * 540 + Math.sin(t * 0.8 + i) * 12} cy={960 - pp * 960} r={1.4 + hash(i + 8) * 1.6} fill="#fff" opacity={0.35 * k} />;
      })}
    </g>
  );
}

function RoomOverlays({ t }: { t: number }) {
  const bait = seg(t, 27.7, 28.1) * (1 - seg(t, 29.55, 29.8));
  const sk = easeBack(seg(t, 29.1, 29.5));
  return (
    <g>
      {t > 29.1 && <g transform={`translate(405 330) scale(${sk * 1.4}) rotate(${Math.sin(t * 6) * 6})`}><Skull x={0} y={0} t={t} /></g>}
      {false && bait > 0 && (
        <g transform={`translate(270 ${150 - (1 - ease(bait)) * 60})`} opacity={bait} fontFamily="'Hind Siliguri','Noto Sans Bengali',sans-serif" textAnchor="middle">
          <rect x={-240} y={-48} width={480} height={104} rx={20} fill="#ffe14a" stroke={INK} strokeWidth={5} />
          <text y={-6} fontSize={25} fontWeight={800} fill={INK}>তোমার এক্স কি তোমাকে কার্ড পাঠিয়েছিল?</text>
          <text y={36} fontSize={25} fontWeight={800} fill="#c4162a">কমেন্টে জানাও <tspan dy={Math.sin(t * 9) * 4}>👇</tspan></text>
        </g>
      )}
    </g>
  );
}

// ───────────────────────────── The Film ─────────────────────────────
export function FilmScene({ t }: { t: number }) {
  const ts = storyTime(t);
  const fade = seg(t, 29.45, 29.95);
  let inner: ReactNode;

  if (t < 3.9) {
    inner = <HookScene t={t} />;
  } else if (t < T_SHATTER + 0.05) {
    const rafi = rafiLab(ts);
    const mitu = mituLab(ts);
    const s = ts - 12;
    const cam = labCam(t, rafi.body);
    const frozen = t >= T_FREEZE;
    const p = fract((t - T_FREEZE) / 0.86);
    const env = frozen ? Math.exp(-p * 12) + (p > 0.2 ? 0.7 * Math.exp(-(p - 0.2) * 12) : 0) : 0;
    const cam2 = { ...cam, z: cam.z * (1 + env * 0.012) };
    const chili: ChiliState = ts < 11.0 ? 'plate' : 'held';
    const redness = ease(seg(s, 0.15, 0.55)) * 0.9;
    inner = (
      <g style={{ filter: frozen ? 'saturate(0.7) contrast(1.08)' : undefined }}>
        <LabWorld t={ts} cam={cam2} door={doorAt(ts)} shockT={T_BITE} chili={chili} chiliGlow={ts < 11.0 ? 1 : 0} redness={redness}>
          <Actor a={mitu} t={ts} />
          <Actor a={rafi} t={ts} />
        </LabWorld>
        {/* soul rising out of the body — "আত্মা সোজা শরীর ছেড়ে বেরিয়ে যায়" */}
        <LabSoul ts={ts} rafi={rafi.body} cam={cam2} />
        <FreezeOverlay t={t} />
      </g>
    );
  } else {
    const rafi = rafiRoom(t);
    const k = ease(seg(t, 20, 28));
    const punch = t > 28.3 && t < 28.9 ? Math.sin(seg(t, 28.3, 28.9) * Math.PI) * 0.15 : 0;
    const boom = t > T_BOOM ? Math.exp(-(t - T_BOOM) * 7) : 0;
    const cam: Cam = {
      x: lerp(270, 236, k), y: lerp(480, 548, k), z: lerp(1.0, 1.32, k) + punch + boom * 0.12,
      shakeX: Math.sin(t * 100) * 10 * boom, shakeY: Math.cos(t * 90) * 8 * boom,
    };
    const buzz = t > 20.1 && t < 21.1 ? 1 : 0;
    const cool = ease(seg(t, 25.4, 27.2)) * 0.9;
    const hp = upperToWorld(rafi.body, 0, HEAD_Y - 60);
    inner = (
      <g>
        <RoomWorld t={t} cam={cam} buzz={buzz} boomT={T_BOOM} cool={cool}>
          {t > 24.25 && <g transform="translate(262 716) rotate(-6)"><g transform="scale(.5)"><MiniCard /></g></g>}
          <Actor a={rafi} t={t} light={1} shadowLen={1.6} />
          {t > 28.7 && <RoomSoul t={t} hx={hp.x} hy={hp.y} />}
        </RoomWorld>
      </g>
    );
  }

  return (
    <g>
      {inner}
      {t >= 20.5 && <CardInsert t={t} />}
      {t >= 20.5 && <RoomOverlays t={t} />}
      <Shatter t={t} />
      {t > 3.8 && t < 4.35 && <rect width={540} height={960} fill="#ff3a1a" opacity={Math.max(0, 1 - Math.abs(t - 3.95) * 3.2)} />}
      <rect width={540} height={960} fill="#000" opacity={fade} />
    </g>
  );
}

function RoomSoul({ t, hx, hy }: { t: number; hx: number; hy: number }) {
  const k = t - 28.7;
  return <Soul x={hx + 10 + k * 6} y={hy - k * 70} t={t} scale={0.95} op={1 - seg(t, 29.7, 30) * 0.4} />;
}

function LabSoul({ ts, rafi, cam }: { ts: number; rafi: Body; cam: Cam }) {
  const s = ts - 12;
  if (s < 0.45) return null;
  const k = seg(s, 0.45, 1.04);
  const hp = upperToWorld(rafi, 0, HEAD_Y - 70);
  const x = hp.x + 8 + Math.sin(k * 5) * 16, y = hp.y - 30 - k * 170;
  const sx = 270 + (cam.shakeX ?? 0) + cam.z * (x - cam.x);
  const sy = 480 + (cam.shakeY ?? 0) + cam.z * (y - cam.y);
  return <Soul x={sx} y={sy} t={ts} scale={cam.z * 0.62} op={0.55 + 0.45 * easeOut(k)} />;
}

export { mixFace, F, NEUTRAL };
