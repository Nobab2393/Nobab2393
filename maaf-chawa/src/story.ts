// THE FILM: "২০২৬-এর সেরা মাফ চাওয়া!" — script, timings, choreography, camera, world & audio cues.
// Everything is a pure function of time t (seekable, loop-safe).
import { Pose, standPose, gaitPose, GAITS, FIN, ArmT, buildSecondary, SecTrack, solve, TILT } from './rig';
import { Face, FaceKey, buildFaceTrack, faceAt, makeBlinks, blinkAmount, Cue, buildVisemes, mouthAt, Mouth } from './face';
import { CatState } from './cat';
import { WS } from './world';
import { clamp, eio, eo, lerp, mergeDeep, sstep, track, lerpAny, Grade, mixRGB, RGB, noise1, hash, TAU } from './util';

export const DURATION = 39.6;
export const BPM = 140;
export const SPB = 60 / BPM;

export const TM = {
  doorOpen0: 0.25, doorOpen1: 1.05, walk0: 1.3, walk1: 4.0,
  lightning: 15.1, scratch: 19.7, grin: 20.5, snap: 21.4, drop: 21.45, glasses: 22.0,
  runCrouch: 35.55, run0: 36.0, run1: 38.1,
  card: 37.5,
};

const T = (t0: number, t1: number, text: string, extra: Partial<Cue> = {}): Cue => ({ t0, t1, text, kind: 'say', ...extra });
export const CUES: Cue[] = [
  T(1.8, 4.4, 'দেখতে দেখতে ২০২৬ সালটাও শেষের পথে...', { speak: 'দেখতে দেখতে দুই হাজার ছাব্বিশ সালটাও শেষের পথে', style: 'soft', amp: 0.8 }),
  T(4.7, 7.3, 'বছরটা হয়তো অনেকের জন্যই খুব কঠিন ছিল...', { style: 'soft', amp: 0.8 }),
  T(7.9, 8.35, '', { lip: 'ও', amp: 0.55, speak: '', style: 'soft' }), // the sigh
  T(8.1, 9.6, 'এই পুরো একটা বছরে...', { style: 'soft', amp: 0.8 }),
  T(9.8, 11.8, 'আমার কোনো আচরণে, কোনো কথায়', { style: 'soft', amp: 0.85 }),
  T(12.0, 14.7, 'যদি আমি আপনাকে বিন্দুমাত্র কষ্ট দিয়ে থাকি,', { style: 'soft', amp: 0.9 }),
  T(14.9, 16.4, 'কারো মন ভেঙে থাকি—', { style: 'soft', amp: 0.95 }),
  T(16.7, 19.5, 'তবে বছর শেষে মন থেকে আপনাদের একটা কথাই বলতে চাই...', { style: 'soft', amp: 0.95 }),
  T(21.9, 23.1, 'একটা কাগজ নেন।', { style: 'gruff', amp: 1.1 }),
  T(23.3, 25.7, 'সেখানে আপনার কষ্টের কথা সুন্দর করে লিখুন...', { style: 'gruff', amp: 1.1 }),
  T(25.9, 28.0, 'তারপর কাগজটা ভালো করে চার ভাঁজ করে—', { style: 'gruff', amp: 1.1 }),
  T(28.2, 28.7, 'নিজের', { style: 'gruff', amp: 1.15 }),
  T(28.7, 29.2, 'পুটকিতে', { style: 'gruff', amp: 1.2 }),
  T(29.2, 29.95, 'ভরে দে!', { style: 'gruff', amp: 1.3 }),
  T(30.3, 31.1, 'আমার তাতে', { style: 'gruff', amp: 1.1 }),
  T(31.1, 31.55, 'বালও', { style: 'gruff', amp: 1.2 }),
  T(31.55, 32.8, 'আসে যায় না!', { style: 'gruff', amp: 1.25 }),
  T(33.0, 34.2, 'যাকে পাঠানো দরকার—', { style: 'gruff', amp: 1.1 }),
  T(34.4, 36.0, 'তারে ট্যাগ মাইরা দৌড় দেন তো!', { style: 'gruff', amp: 1.35 }),
];
export interface Sub { t0: number; t1: number; text: string }
export const SUBS: Sub[] = [
  { t0: 1.8, t1: 4.4, text: 'দেখতে দেখতে *২০২৬* সালটাও শেষের পথে...' },
  { t0: 4.7, t1: 7.3, text: 'বছরটা হয়তো অনেকের জন্যই *খুব কঠিন* ছিল...' },
  { t0: 8.1, t1: 9.6, text: 'এই পুরো একটা বছরে...' },
  { t0: 9.8, t1: 11.8, text: 'আমার কোনো আচরণে, কোনো কথায়' },
  { t0: 12.0, t1: 14.7, text: 'যদি আমি আপনাকে বিন্দুমাত্র *কষ্ট* দিয়ে থাকি,' },
  { t0: 14.9, t1: 16.4, text: 'কারো *মন ভেঙে* থাকি—' },
  { t0: 16.7, t1: 19.5, text: 'তবে বছর শেষে মন থেকে আপনাদের *একটা কথাই* বলতে চাই...' },
  { t0: 21.9, t1: 23.1, text: '*একটা কাগজ* নেন।' },
  { t0: 23.3, t1: 25.7, text: 'সেখানে আপনার *কষ্টের কথা* সুন্দর করে লিখুন...' },
  { t0: 25.9, t1: 28.0, text: 'তারপর কাগজটা ভালো করে *চার ভাঁজ* করে—' },
  { t0: 28.2, t1: 29.95, text: 'নিজের *পুটকিতে* ভরে দে!' },
  { t0: 30.3, t1: 32.8, text: 'আমার তাতে *বালও* আসে যায় না!' },
  { t0: 33.0, t1: 34.2, text: 'যাকে *পাঠানো দরকার*—' },
  { t0: 34.4, t1: 36.0, text: 'তারে *ট্যাগ মাইরা* দৌড় দেন তো!' },
];
export const VSEGS = buildVisemes(CUES);
export const mouthFor = (t: number): Mouth => mouthAt(VSEGS, t);

// ---------------- hero root motion ----------------
const SAD = GAITS.sad, RUN = GAITS.run;
const ENT = { x0: 1495, y0: 1410, h: -0.9, p0: 0.25, p1: 2.25 };
const entPhase = (t: number) => ENT.p0 + (ENT.p1 - ENT.p0) * eio((t - TM.walk0) / (TM.walk1 - TM.walk0));
const entDist = (ph: number) => (SAD.S / SAD.d) * (ph - ENT.p0);
const entEnd = (() => {
  const d = entDist(ENT.p1);
  return { x: ENT.x0 + Math.sin(ENT.h) * d, y: ENT.y0 + Math.cos(ENT.h) * d * TILT, z: Math.cos(ENT.h) * d };
})();
export const STAGE = { x: entEnd.x, y: entEnd.y };
const ZMAX = entEnd.z;
const sc = (z: number) => lerp(0.9, 1, clamp(z / ZMAX, 0, 1));
const FEET0 = gaitPose(standPose(), ENT.p1, ENT.h, SAD, 1, 0).feet;

const RUNH = 1.38;
const RUN_P0 = 0.4, RUN_DP = 4.2;
const runPhase = (t: number) => RUN_P0 + RUN_DP * Math.pow(clamp((t - TM.run0) / (TM.run1 - TM.run0), 0, 1), 1.25);
const runDist = (ph: number) => (RUN.S / RUN.d) * 0.78 * (ph - RUN_P0);
export const runX = (t: number) => STAGE.x + Math.sin(RUNH) * runDist(runPhase(t));
// find the instant the runner passes the open door (door slams from the air-gust)
export const T_SLAM = (() => { for (let t = TM.run0; t < TM.run1; t += 0.005) if (runX(t) > 1500) return t + 0.08; return 37.0; })();

// ---------------- arms ----------------
const arm = (x: number, y: number, z: number, pole = 0.2, fing: number[] = FIN.relax): ArmT => ({ x, y, z, pole, fing: fing.slice() });
const A_CUP = arm(34, 198, 66, 0.1, FIN.grip);
const A_HANG = arm(42, 206, 4, 0.2, FIN.relax);
const A_CHEST = arm(-48, 98, 94, 0.7, FIN.flat);
const A_CLASP = arm(-22, 152, 80, 0.45, FIN.grip);

function stageBase(): Pose {
  const p = standPose();
  p.feet = JSON.parse(JSON.stringify(FEET0));
  p.yaw = -0.75; p.twist = 0.25; p.lean = 0.08; p.shrug = -6; p.nPitch = 0.2; p.hYaw = -0.2;
  p.arms = [A_HANG, A_CUP].map((a) => ({ ...a, fing: a.fing.slice() })) as [ArmT, ArmT];
  return p;
}
type Part = Partial<Omit<Pose, 'arms' | 'feet'>> & { arms?: (Partial<ArmT> | undefined)[]; feet?: any };
const UB_RAW: [number, Part][] = [
  [4.0, { yaw: -0.8, twist: 0.2, lean: 0.1, shrug: -8, nPitch: 0.24, hYaw: -0.25, arms: [A_HANG, A_CUP] }],
  [4.9, { yaw: -0.5, twist: 0.2, lean: 0.08, shrug: -7, nPitch: 0.2, hYaw: -0.12 }],
  [5.5, { arms: [A_CLASP] }],
  [7.3, { arms: [arm(-22, 148, 78, 0.45, FIN.grip)] }],
  // sigh: inhale (head up, chest up) then exhale (collapse)
  [7.95, { lean: -0.05, shrug: 18, nPitch: -0.14, breath: 1, arms: [arm(-20, 138, 70, 0.5, FIN.grip)] }],
  [8.5, { lean: 0.13, shrug: -12, nPitch: 0.3, breath: -0.6 }],
  [9.1, { lean: 0.07, shrug: -4, nPitch: 0.1, breath: 0, hYaw: -0.1, arms: [A_CHEST] }],
  [11.5, { lean: 0.1, nPitch: 0.16, hYaw: -0.18 }],
  [13.3, { lean: 0.09, nPitch: 0.2 }],
  [13.5, { lean: 0.15, nPitch: 0.3, arms: [arm(-46, 104, 102, 0.7, FIN.flat)] }],
  [13.9, { lean: 0.11, nPitch: 0.26, arms: [A_CHEST] }],
  [15.0, { lean: 0.1, shrug: -2, nPitch: 0.2 }],
  [15.14, { lean: -0.12, shrug: 26, nPitch: -0.1, breath: 1 }],        // lightning flinch
  [15.55, { lean: 0.12, shrug: -6, nPitch: 0.32, breath: 0 }],
  [16.0, { nPitch: 0.35, arms: [arm(-16, -108, 124, 0.85, FIN.loose)] }], // wipe tear
  [16.65, { nPitch: 0.15, arms: [A_CHEST] }],
  [17.7, { lean: 0.03, nPitch: -0.02, shrug: 2, arms: [arm(96, 116, 150, 0.4, FIN.open)] }], // honest open palm
  [18.8, { lean: 0.04, nPitch: -0.04, arms: [arm(84, 124, 140, 0.4, FIN.open)] }],
  [19.3, { lean: -0.02, shrug: 12, breath: 1, nPitch: -0.06, arms: [A_CHEST] }],
  [19.65, { lean: -0.02, shrug: 12, breath: 1, nPitch: -0.06 }],       // FREEZE (record scratch)
  [20.4, { lean: -0.02, shrug: 10, breath: 1, nPitch: -0.06 }],
  [21.0, { yaw: -0.35, twist: 0.1, lean: -0.08, shrug: 6, nPitch: -0.2, nRoll: 0.1, hYaw: 0.0, breath: 0, arms: [arm(62, -92, 78, 0.5, FIN.pinch)] }],
  [21.38, { arms: [arm(64, -96, 80, 0.5, FIN.pinch)] }],
  [21.5, { arms: [arm(68, -98, 82, 0.5, [0.15, 0.1, 0.1, 0.15, 0.2])] }],  // snap!
  [21.75, { arms: [arm(-8, 152, 74, 0.5, FIN.pinch)] }],                  // hand to hoodie pocket
  [21.98, { yaw: -0.3, arms: [arm(-26, -118, 124, 0.85, FIN.pinch)] }],  // glasses to face
  [22.25, { arms: [arm(-22, -126, 122, 0.85, FIN.pinch)] }],             // push them up the nose
  [22.5, { yaw: -0.4, lean: -0.06, shrug: 8, nPitch: -0.12, arms: [arm(58, 186, 24, 0.2, FIN.fist)] }],
  [22.7, { arms: [arm(40, -4, 64, 0.5, FIN.point)] }],                   // "একটা কাগজ" – one finger up
  [23.15, { arms: [arm(54, 182, 22, 0.2, FIN.fist)] }],
  [23.5, { arms: [arm(-26, 112, 124, 0.55, FIN.pinch)] }],               // "write" on air-paper
  [25.7, { arms: [arm(-24, 106, 122, 0.55, FIN.pinch)] }],
  [26.0, { arms: [arm(-24, 104, 118, 0.6, FIN.flat)] }],                 // fold
  [27.9, { arms: [arm(-24, 104, 118, 0.6, FIN.flat)] }],
  [28.35, { lean: 0.02, arms: [arm(34, 38, 196, 0.3, FIN.pinch)] }],      // jab paper at the camera
  [29.55, { arms: [arm(36, 40, 200, 0.3, FIN.pinch)] }],
  [29.78, { arms: [arm(104, -70, -30, 0.3, FIN.open)] }],                 // toss over the shoulder
  [30.1, { lean: -0.03, arms: [arm(44, 196, 20, 0.2, FIN.relax)] }],
  [30.9, { arms: [undefined, arm(-20, -74, 124, 0.75, FIN.grip)] }],      // sip
  [31.7, { arms: [undefined, arm(-20, -74, 124, 0.75, FIN.grip)] }],
  [31.95, { shrug: 16, arms: [arm(120, 142, 64, 0.5, FIN.open), A_CUP] }], // "যায় আসে না" shrug
  [32.8, { shrug: 4, arms: [arm(124, 140, 66, 0.5, FIN.open), A_CUP] }],
  [33.2, { shrug: 0, lean: 0.03, arms: [arm(96, 98, 150, 0.4, FIN.open)] }],
  [34.4, { lean: 0.02, arms: [arm(52, 190, 24, 0.2, FIN.fist)] }],
  [34.85, { lean: 0.07, nPitch: -0.05, arms: [arm(36, -12, 214, 0.1, FIN.point)] }], // point at viewer
  [35.4, { lean: 0.05, arms: [arm(36, -14, 218, 0.1, FIN.point)] }],
  [35.62, { lean: 0.32, shrug: 4, crouch: 30, nPitch: 0.1, arms: [arm(40, 180, -70, 0.2, FIN.fist), arm(40, 180, -70, 0.2, FIN.grip)] }], // anticipation
];
const UB: [number, Pose][] = (() => {
  let cur = stageBase();
  return UB_RAW.map(([t, part]) => {
    const merged: any = mergeDeep(cur, { ...part, arms: part.arms ? part.arms.map((a) => (a ? a : undefined)) : undefined });
    cur = merged;
    return [t, merged as Pose] as [number, Pose];
  });
})();

const UBK: [number, Pose][] = UB.map(([k, v]) => [k, v] as [number, Pose]);
export interface HeroState {
  pose: Pose; x: number; y: number; s: number; backlit: number; late: boolean;
  glassesHand: number; paper: number; cup: number; steam: number; lean: number;
}
const beatPh = (t: number) => (t - TM.drop) / SPB;
const beatPulse = (t: number) => (t < TM.drop ? 0 : Math.exp(-((beatPh(t) % 1 + 1) % 1) * 3.2));
export const beatAt = beatPulse;

export function heroAt(t: number): HeroState {
  let pose: Pose, x: number, y: number, s: number;
  const base = standPose();
  let late = t > 1.9;
  if (t < TM.walk0) {
    pose = gaitPose(base, ENT.p0, ENT.h, SAD, 1, 0);
    pose.nPitch = 0.34; pose.hYaw = 0; pose.shrug = -8;
    pose.arms[1] = { ...A_CUP, fing: A_CUP.fing.slice() };
    x = ENT.x0; y = ENT.y0; s = 0.9;
  } else if (t < TM.walk1) {
    const u = (t - TM.walk0) / (TM.walk1 - TM.walk0);
    const ph = entPhase(t);
    pose = gaitPose(base, ph, ENT.h, SAD, 1, 1);
    // upper body keeps the cup & sad head while walking
    const liftB = sstep(0, 0.14, u) * (1 - sstep(0.86, 1, u));
    pose = gaitPose(base, ph, ENT.h, SAD, 1, liftB);
    pose.arms[1] = { ...A_CUP, z: A_CUP.z + 50 * Math.sin(ph * TAU) * 0.3, fing: A_CUP.fing.slice() };
    pose.hYaw = lerp(0, -0.25, sstep(0, 0.35, u));
    pose.nPitch = 0.3 - 0.1 * sstep(0.2, 0.6, u);
    const d = entDist(ph);
    x = ENT.x0 + Math.sin(ENT.h) * d; const z = Math.cos(ENT.h) * d; y = ENT.y0 + z * TILT; s = sc(z);
  } else if (t < TM.runCrouch + 0.02) {
    const tr = track(UBK, t, eio);
    pose = tr;
    // blend from walk end (first 0.35 s)
    if (t < TM.walk1 + 0.4) {
      const end = gaitPose(base, ENT.p1, ENT.h, SAD, 1, 0);
      end.arms[1] = { ...A_CUP, fing: A_CUP.fing.slice() }; end.hYaw = -0.25; end.nPitch = 0.2;
      pose = lerpAny(end, tr, eio((t - TM.walk1) / 0.4));
    }
    x = STAGE.x; y = STAGE.y; s = 1;
    // pivot feet toward the camera (ball-of-foot pivot, no sliding)
    const piv = sstep(4.0, 5.2, t);
    pose.feet = pose.feet.map((f, i) => ({ ...f, yaw: lerp(ENT.h + (i ? 0.1 : -0.1), -0.45 + (i ? 0.08 : -0.08), piv) })) as any;
  } else if (t < TM.run0) {
    pose = UB[UB.length - 1][1];
    x = STAGE.x; y = STAGE.y; s = 1;
  } else {
    const ph = runPhase(t);
    pose = gaitPose(base, ph, RUNH, RUN, 1, 1);
    const k = sstep(TM.run0, TM.run0 + 0.12, t);
    const crouchPose = UB[UB.length - 1][1];
    pose = lerpAny(crouchPose, pose, k);
    const d = runDist(ph);
    x = STAGE.x + Math.sin(RUNH) * d; y = STAGE.y + Math.cos(RUNH) * d * TILT * 0 - 0; s = 1;
    // sprint launch: whole body leaves the ground a touch
    y -= 14 * Math.sin(Math.PI * clamp((t - TM.run0) / 0.2, 0, 1));
  }
  // ---- procedural layers on top ----
  const idleAmt = t < TM.walk0 ? 0.4 : 1;
  const grooving = t > TM.drop && t < TM.runCrouch;
  const bp = beatPh(t);
  const bph = ((bp % 1) + 1) % 1;
  const pulse = beatPulse(t);
  if (t >= TM.walk1 && t < TM.run0) {
    pose.breath += 0.45 * Math.sin((t * TAU) / 3.6) * idleAmt;
    pose.px += 7 * Math.sin((t * TAU) / 5.3);
    pose.roll += 0.02 * Math.sin((t * TAU) / 5.3 + 1);
    pose.nRoll += 0.02 * Math.sin((t * TAU) / 4.1);
    const m = mouthFor(t);
    pose.nPitch += 0.045 * m.open * (t < TM.drop ? 1 : 1.4);
    pose.hYaw += 0.03 * Math.sin(t * 0.8);
    if (t > 5.5 && t < 7.4) { pose.arms[0].x += 4 * Math.sin(t * 7); pose.arms[0].y += 3 * Math.sin(t * 5.3); } // fidget
    if (t > 13.5 && t < 18) pose.arms[0].y += 1.5 * Math.sin(t * 24) * (t > 14.9 ? 1 : 0.4); // trembling hand
    if (t > 12 && t < 19.6) pose.nRoll += 0.02 * Math.sin(t * 30) * sstep(12, 15, t) * 0.5; // quivering
    // frozen in disbelief: only breath persists
    if (t > TM.scratch && t < TM.grin) { /* stays */ }
    if (t > 23.5 && t < 25.7) { pose.arms[0].x += 9 * Math.sin(t * 16); pose.arms[0].y += 7 * Math.sin(t * 21); }
    if (t > 26.0 && t < 28.0) {
      for (const f of [26.5, 26.95, 27.4, 27.85]) { const u = (t - f) / 0.16; if (u > 0 && u < 1) { pose.arms[0].y -= 26 * Math.sin(u * Math.PI); pose.arms[0].z += 14 * Math.sin(u * Math.PI); } }
    }
    if (t > 28.6 && t < 29.6) for (const f of [28.75, 29.28]) { const u = (t - f) / 0.18; if (u > 0 && u < 1) { pose.arms[0].z += 26 * Math.sin(u * Math.PI); pose.lean += 0.06 * Math.sin(u * Math.PI); } }
    if (t > 34.8 && t < 35.5) for (const f of [34.9, 35.2]) { const u = (t - f) / 0.14; if (u > 0 && u < 1) pose.arms[0].z += 18 * Math.sin(u * Math.PI); }
    // ---- phonk groove: knees bounce on the beat, shoulders & head follow ----
    if (grooving) {
      const gr = sstep(TM.drop + 0.05, TM.drop + 0.5, t) * (1 - sstep(35.0, 35.5, t)) * (t > 30.2 ? 0.7 : 1);
      pose.crouch += gr * (14 * pulse + 4);
      pose.nPitch += gr * 0.09 * pulse;
      pose.shrug += gr * 7 * Math.sin(bp * Math.PI);
      pose.yaw += gr * 0.08 * Math.sin(bp * Math.PI * 0.5);
      pose.roll += gr * 0.03 * Math.sin(bp * Math.PI);
      pose.lean += gr * 0.03 * pulse;
      pose.px += gr * 14 * Math.sin(bp * Math.PI);
      void bph;
    }
  }
  // blink-friendly head: while running look ahead
  if (t >= TM.run0) { pose.hYaw = RUNH * 0.8; pose.nPitch = 0.05; }
  const backlit = t < 2.4 ? 1 - sstep(1.4, 2.4, t) : 0;
  const pickup = 0;
  return {
    pose, x, y, s, backlit, late,
    glassesHand: t > 21.7 && t < TM.glasses + 0.05 ? 1 : 0,
    paper: t > 23.3 && t < T_PAPER ? 1 : 0,
    cup: 1, steam: 1, lean: pickup,
  };
}
export const T_PAPER = 29.78;

// ---------------- face ----------------
const FK = (t: number, tr: number, mix: Record<string, number>, over: any = {}): FaceKey => ({ t, tr, mix, over });
const FACE = buildFaceTrack([
  FK(0, 0.01, { shame: 0.8, sad: 0.5 }, { gy: 0.85, gx: -0.3 }),
  FK(1.2, 0.4, { sad: 0.6, shame: 0.35 }, { gy: 0.7, gx: -0.4 }),
  FK(1.8, 0.35, { sad: 0.65, tearsUp: 0.4 }, { gy: 0.1, gx: -0.1 }),
  FK(3.0, 0.6, { sad: 0.72, tearsUp: 0.5 }, { gy: 0.55, gx: -0.55 }),
  FK(4.6, 0.5, { sad: 0.75, tearsUp: 0.55 }, { gy: 0.2, gx: 0.15 }),
  FK(6.3, 0.6, { grief: 0.35, sad: 0.5, tearsUp: 0.6 }, { gy: 0.55, gx: -0.2 }),
  FK(7.5, 0.4, { sad: 0.5, tearsUp: 0.6 }, { gy: 0.3, gx: 0.0, eLo: 0.2, eRo: 0.22 }),   // eyes close on the inhale
  FK(8.05, 0.2, { sad: 0.5, tearsUp: 0.6 }, { gy: 0.5, eLo: 0.55, eRo: 0.55 }),
  FK(8.4, 0.3, { sad: 0.7, tearsUp: 0.6 }, { gy: 0.7 }),
  FK(8.9, 0.4, { sad: 0.78, tearsUp: 0.6 }, { gy: 0.05, gx: 0.05 }),
  FK(10.0, 0.5, { sad: 0.75, shame: 0.45, tearsUp: 0.6 }, { gy: 0.45, gx: -0.5 }),
  FK(12.1, 0.5, { grief: 0.55, tearsUp: 0.5 }, { gy: 0.6 }),
  FK(13.4, 0.35, { grief: 0.95 }, { gy: 0.65 }),
  FK(14.9, 0.3, { grief: 1.0 }, { gy: 0.5 }),
  FK(15.08, 0.06, { shock: 0.55, grief: 0.6 }, { gy: -0.1, eLo: 1.1, eRo: 1.1 }),
  FK(15.45, 0.25, { grief: 1.05 }, { gy: 0.6 }),
  FK(15.9, 0.25, { grief: 1.1 }, { eLo: 0.3, eRo: 0.3, gy: 0.5 }),
  FK(16.55, 0.3, { grief: 0.8 }, { gy: 0.4 }),
  FK(17.3, 0.6, { grief: 0.45, love: 0.45, resolve: 0.2 }, { gy: 0.0, gx: 0.0, wet: 0.95, tear: 0.35 }),
  FK(18.8, 0.6, { grief: 0.25, love: 0.55, resolve: 0.25 }, { gy: 0.0, gx: 0.0, wet: 0.9, tear: 0.2 }),
  FK(19.6, 0.1, { grief: 0.25, love: 0.55, resolve: 0.25 }, { gy: 0.0, gx: 0.0, wet: 0.9, tear: 0.2 }),
  FK(20.45, 0.3, { grief: 0.2, love: 0.35, resolve: 0.3, think: 0.2 }, { gy: -0.2, gx: 0.45, wet: 0.7, tear: 0, eLo: 1.0 }),
  FK(21.0, 0.55, { smirk: 0.85, think: 0.15, sad: 0.1 }, { gx: 0.5, gy: -0.1, wet: 0.2 }),
  FK(21.4, 0.25, { savage: 1 }, { gx: 0, gy: 0, wet: 0, tear: 0 }),
  FK(21.95, 0.2, { savage: 1 }, { glasses: 0 }),
  FK(22.25, 0.2, { savage: 1 }, { glasses: 1 }),
  FK(23.4, 0.4, { smirk: 0.9, think: 0.25 }, { glasses: 1 }),
  FK(25.9, 0.4, { savage: 1 }, { glasses: 1 }),
  FK(28.3, 0.3, { savage: 0.9, joy: 0.3 }, { glasses: 1 }),
  FK(30.2, 0.3, { savage: 1 }, { glasses: 1 }),
  FK(31.9, 0.25, { smirk: 1, disgust: 0.15 }, { glasses: 1 }),
  FK(33.2, 0.3, { savage: 0.8, joy: 0.2 }, { glasses: 1 }),
  FK(34.6, 0.3, { joy: 0.6, savage: 0.55 }, { glasses: 1 }),
  FK(36.0, 0.25, { joy: 0.7, determination: 0 }, { glasses: 1 }),
  FK(39.6, 1, { joy: 0.5 }, { glasses: 1 }),
]);
export const BLINKS = makeBlinks(7, DURATION, [19.95, 20.2, 8.9, 12.9, 16.85, 21.7, 22.4, 30.95]);
export function faceState(t: number): { face: Face; blink: number; glint: number } {
  const face = faceAt(FACE, t);
  const slow = face.eLo < 0.8 ? 1.5 : 1;
  const blink = blinkAmount(BLINKS, t, slow);
  const glint = clamp((t - 22.3) / 0.45, 0, 1) * (t < 22.75 ? 1 : 0);
  return { face, blink, glint };
}

// ---------------- secondary motion (springs) ----------------
export function heroAnchor(t: number) {
  const h = heroAt(t);
  const sk = solve(h.pose);
  return { hx: h.x + sk.head[0] * h.s, hy: h.y + (sk.head[1] + sk.head[2] * TILT) * h.s, cx: h.x + sk.chest[0] * h.s, cy: h.y + (sk.chest[1] + sk.chest[2] * TILT) * h.s };
}
export const windAt = (t: number) => {
  let w = 0.35 + 0.22 * Math.sin(t * 0.55) + 0.1 * Math.sin(t * 1.7 + 2);
  w += 0.6 * Math.exp(-Math.pow((t - 15.3) / 0.8, 2));
  w += 0.9 * Math.exp(-Math.pow((t - (T_SLAM - 0.2)) / 0.5, 2));
  return clamp(w, 0, 1.6);
};
let SECTRACK: SecTrack | null = null;
export const secTrack = () => (SECTRACK ??= buildSecondary(DURATION, heroAnchor, windAt));

// ---------------- cat ----------------
export const CAT_BLINKS = makeBlinks(3, DURATION, [19.9]);
export function catAt(t: number): CatState {
  const b = beatPulse(t);
  const k = (a: number, c: number) => sstep(a, c, t);
  const shock = k(19.7, 19.78) * (1 - k(21.35, 21.5));
  const flinch = Math.exp(-Math.pow((t - 15.2) / 0.35, 2));
  const dance = k(TM.drop + 0.2, TM.drop + 0.6) * (1 - k(36.0, 36.4));
  const ph = beatPh(t);
  return {
    look: -1 * (1 - k(16.5, 17.5)) + 1 * k(16.5, 17.5) * (1 - k(35.9, 36.5) * 2) + (t > 36 ? 1.3 * k(36, 37.4) : 0) - (t > 1.4 && t < 4.2 ? 0 : 0),
    eyes: lerp(1, 1.35, shock) * (1 - 0.35 * dance) + flinch * 0.3,
    pupil: lerp(1, 0.5, shock) + flinch * 0.2,
    mouth: shock * 1.0,
    ear: -flinch * 1.2 + shock * 1.1 + dance * 0.2,
    glasses: sstep(TM.glasses + 0.1, TM.glasses + 0.4, t),
    bob: dance * b,
    paw: dance * Math.sin(ph * Math.PI),
    sad: sstep(8, 10, t) * (1 - sstep(16.5, 17.5, t)) * 0.8,
    puff: shock + flinch * 0.6,
    tailK: 0.2 + dance * 1.2 + shock * 1.5 + flinch,
    headTilt: dance * 0.09 * Math.sin(ph * Math.PI) + sstep(8, 12, t) * (1 - sstep(16, 17, t)) * 0.12,
  };
}

// ---------------- world, camera, grade ----------------
export function worldAt(t: number, camX: number, zoom: number): WS {
  let door = 0;
  const open = eio((t - TM.doorOpen0) / (TM.doorOpen1 - TM.doorOpen0));
  door = 1.25 * open;
  if (t > T_SLAM - 0.22) {
    const u = clamp((t - (T_SLAM - 0.22)) / 0.22, 0, 1);
    door = 1.25 * (1 - u * u);
    if (t > T_SLAM) door = 0.2 * Math.exp(-(t - T_SLAM) * 8) * Math.abs(Math.sin((t - T_SLAM) * 20));
  }
  let flash = 0;
  const L = TM.lightning;
  if (t > L && t < L + 0.9) { const u = t - L; flash = u < 0.06 ? 1 : u < 0.12 ? 0.15 : u < 0.2 ? 0.95 : Math.max(0, 0.6 * Math.exp(-(u - 0.2) * 7)); }
  for (const [ft, amp] of [[5.6, 0.35], [11.2, 0.4], [18.0, 0.5]] as const) if (t > ft && t < ft + 0.5) flash = Math.max(flash, amp * Math.exp(-(t - ft) * 9));
  let neon = 0;
  if (t > TM.snap) { const u = t - TM.snap; neon = u < 0.08 ? 0 : u < 0.14 ? 0.7 : u < 0.2 ? 0.1 : u < 0.28 ? 0.8 : u < 0.32 ? 0.3 : 1; }
  return {
    t, camX, wind: windAt(t), flash, neon, beat: beatPulse(t), door, cup: 1, slamT: T_SLAM,
    lampOn: neon > 0.3 ? 1 : 0, fanOn: 1, rain: 1, zoom,
  };
}
export function gradeAt(_t: number, flash: number, neon: number, backlit: number): { bg: Grade; ch: Grade } {
  const n = neon;
  const c = (a: RGB, b: RGB) => mixRGB(a, b, n);
  const bg: Grade = { tint: c([150, 172, 238], [222, 150, 255]), amt: lerp(0.72, 0.5, n), mul: lerp(0.9, 1.02, n) + flash * 0.4 };
  const ch: Grade = { tint: c([196, 210, 248], [240, 205, 255]), amt: lerp(0.4, 0.18, n), mul: lerp(0.98, 1.04, n) + flash * 0.3 };
  if (backlit > 0.01) { ch.tint = mixRGB(ch.tint, [40, 30, 60], backlit); ch.amt = lerp(ch.amt, 0.92, backlit); ch.mul = lerp(ch.mul, 0.85, backlit); }
  return { bg, ch };
}
export function camAt(t: number) {
  const h = heroAt(t);
  let x = track<number>([[0, 1500], [1.2, 1500], [4.3, STAGE.x], [1000, STAGE.x]], t, eio);
  if (t > TM.run0 - 0.1) x = clamp(Math.max(STAGE.x, h.x - 90 - 40 * (t - TM.run0)), STAGE.x, 2020);
  let z = track<number>([
    [0, 1.0], [4.4, 1.0], [7.0, 1.1], [8.2, 1.2], [12, 1.32], [14.9, 1.46], [16.7, 1.58], [19.5, 1.8], [19.72, 1.98],
    [21.38, 2.1], [21.45, 2.1], [21.62, 1.08], [24, 1.14], [28.2, 1.22], [29.9, 1.08], [31, 1.26], [32.9, 1.14], [34.4, 1.12], [34.9, 1.36],
    [35.8, 1.22], [36.4, 0.95], [39.6, 0.9],
  ], t, eio);
  // quick punch-in on each beat during the groove
  if (t > TM.drop + 0.5 && t < 35.4) z *= 1 + 0.018 * beatPulse(t);
  // shake
  let sh = 0;
  const ev: [number, number, number][] = [[TM.drop, 20, 0.5], [TM.lightning + 0.45, 7, 0.7], [TM.scratch, 9, 0.35], [T_SLAM, 18, 0.7], [TM.snap + 0.3, 5, 0.25]];
  for (const [et, a, d] of ev) if (t > et) sh += a * Math.exp(-(t - et) / (d * 0.5)) * Math.sin((t - et) * 62);
  const y = 822 + 160 / z + (t > TM.run0 ? 120 : 0);
  return { x, y, z, sx: sh, sy: sh * 0.6 * Math.cos(t * 50) };
}

// ---------------- audio event list ----------------
export interface AEv { t: number; type: string; g?: number; p?: number; d?: number }
export function audioEvents(): AEv[] {
  const ev: AEv[] = [];
  ev.push({ t: 0.25, type: 'creak', d: 0.8 }, { t: 1.05, type: 'thud', g: 0.4 });
  // footsteps at heel-strike of each leg (A at integer phase, B at half)
  const steps = (t0: number, t1: number, phaseFn: (t: number) => number, g: number, type: string) => {
    let last = Math.floor(phaseFn(t0) * 2);
    for (let t = t0; t <= t1; t += 0.004) {
      const k = Math.floor(phaseFn(t) * 2);
      if (k !== last) { ev.push({ t, type, g, p: k % 2 ? 0.2 : -0.2 }); last = k; }
    }
  };
  steps(TM.walk0, TM.walk1, entPhase, 0.5, 'step');
  steps(TM.run0, TM.run1 + 0.2, runPhase, 1, 'run');
  ev.push({ t: 4.0, type: 'step', g: 0.35 });
  ev.push({ t: 7.45, type: 'breath', d: 0.5, g: 0.5 }, { t: 8.15, type: 'sigh', d: 0.55, g: 0.6 });
  ev.push({ t: 5.6, type: 'thunder', g: 0.3, d: 1.6 }, { t: 11.2, type: 'thunder', g: 0.35, d: 1.6 }, { t: 15.1, type: 'crack', g: 1 }, { t: 15.55, type: 'thunder', g: 1, d: 2.4 }, { t: 18.0, type: 'thunder', g: 0.45, d: 1.8 });
  ev.push({ t: TM.scratch, type: 'scratch' });
  ev.push({ t: 19.95, type: 'tick', g: 0.4 });
  ev.push({ t: TM.snap, type: 'snap' }, { t: TM.snap + 0.07, type: 'zap' });
  ev.push({ t: 21.98, type: 'ting' }, { t: 22.3, type: 'glint' });
  for (const f of [26.5, 26.95, 27.4, 27.85]) ev.push({ t: f, type: 'rustle' });
  ev.push({ t: 28.9, type: 'whoosh', g: 0.5 }, { t: T_PAPER, type: 'whoosh', g: 0.8 }, { t: T_PAPER + 0.55, type: 'plop' });
  for (const c of CUES) if (c.kind === 'beep') ev.push({ t: c.t0, type: 'beep', d: c.t1 - c.t0 });
  ev.push({ t: 31.5, type: 'gulp' });
  ev.push({ t: 34.9, type: 'pop' });
  ev.push({ t: TM.run0 - 0.05, type: 'whoosh', g: 0.9 });
  ev.push({ t: T_SLAM, type: 'slam' });
  ev.push({ t: TM.card, type: 'ding' });
  return ev.sort((a, b) => a.t - b.t);
}
void noise1; void hash; void eo;
