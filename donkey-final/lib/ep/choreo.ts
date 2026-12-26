// Choreography: time -> complete actor state. Pure function of t.
import { Ctx, TAU, clamp, lerp, smooth, easeOut, hash, evalKeys, Key, springFollow, scalarKeys, pulse } from "./util";
import { Actor, Face, FACE0, HANDS, Pose, POSE0, ROY, Feet } from "./character";
import { S, E, L, mouthNow, DURATION, SPEECH_END } from "./voice";
import { GROUND, crowd } from "./world";

export const ACT_S = 0.9;
const W = (id: string, i: number) => S[id] + L[id].words[Math.min(i, L[id].words.length - 1)].t;
const WE = (id: string, i: number) => {
  const w = L[id].words[Math.min(i, L[id].words.length - 1)];
  return S[id] + w.t + w.d;
};

// ====================== GAIT PLANNER (feet are planted in world space; never slide) ======================
interface Step { f: 0 | 1; t0: number; t1: number; x0: number; x1: number; h: number }
interface Seg { t0: number; to: number; dur: number; stride: number; h: number; tip?: number }
const SEGS: Seg[] = [
  { t0: 0.02, to: 540, dur: 0.37, stride: 268, h: 46 }, // proud strut on stage
  { t0: E.hook4 + 0.02, to: 590, dur: 0.42, stride: 170, h: 34 }, // steps into position (mic switch)
  { t0: S.esc3 + 0.62, to: 420, dur: 0.66, stride: 122, h: 20 }, // slow sad walk
  { t0: S.tw1 + 0.15, to: 560, dur: 0.5, stride: 200, h: 36 }, // doctor paces
  { t0: S.pl4 - 0.02, to: 490, dur: 0.2, stride: 150, h: 34 }, // stagger back
];
const INIT: [number, number] = [-128 - 62, -128 + 62];
const STEPS: Step[][] = [[], []];
const SEG_INFO: { t0: number; t1: number; dir: number }[] = [];
(function plan() {
  const pos = [INIT[0], INIT[1]];
  let last = 0;
  for (const sg of SEGS) {
    let t = Math.max(sg.t0, last);
    const c = (pos[0] + pos[1]) / 2;
    const dir = Math.sign(sg.to - c) || 1;
    const fin = [sg.to - 62, sg.to + 62];
    const t0 = t;
    for (let g = 0; g < 60; g++) {
      if (Math.abs(pos[0] - fin[0]) < 2 && Math.abs(pos[1] - fin[1]) < 2) break;
      let f = dir > 0 ? (pos[0] < pos[1] ? 0 : 1) : pos[0] > pos[1] ? 0 : 1;
      if (Math.abs(pos[f] - fin[f]) < 2) f = 1 - f;
      const o = 1 - f;
      let land = pos[o] + dir * sg.stride * 0.5;
      if ((land - fin[f]) * dir > 0) land = fin[f];
      if (Math.abs(land - pos[f]) < 4) land = fin[f];
      STEPS[f].push({ f: f as 0 | 1, t0: t, t1: t + sg.dur, x0: pos[f], x1: land, h: sg.h });
      pos[f] = land;
      t += sg.dur * 0.98;
    }
    SEG_INFO.push({ t0, t1: t + sg.dur * 0.2, dir });
    last = t + sg.dur * 0.3;
  }
})();

function footAt(f: 0 | 1, t: number) {
  const arr = STEPS[f];
  let x = f === 0 ? INIT[0] : INIT[1];
  let lift = 0;
  let pitch = 0;
  let swing = 0;
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i];
    if (t < s.t0) {
      // about to lift: heel rises
      const k = clamp((t - (s.t0 - 0.16)) / 0.16);
      pitch = 0.55 * smooth(k);
      x = s.x0;
      break;
    }
    if (t < s.t1) {
      const u = (t - s.t0) / (s.t1 - s.t0);
      const uu = u - Math.sin(TAU * u) / TAU;
      x = lerp(s.x0, s.x1, uu);
      lift = Math.pow(Math.sin(Math.PI * u), 0.85) * s.h;
      pitch = 0.6 * Math.max(0, 1 - u * 2.2) - 0.45 * clamp((u - 0.62) / 0.38);
      swing = u;
      break;
    }
    x = s.x1;
    const since = t - s.t1;
    pitch = -0.3 * (1 - smooth(since / 0.14)) * (since < 0.3 ? 1 : 0);
  }
  return { x, lift, pitch, swing };
}
function pelvisX(t: number) {
  const a = footAt(0, t);
  const b = footAt(1, t);
  const mean = (a.x + b.x) / 2;
  let sw = 0;
  let planted = mean;
  if (a.swing > 0) {
    sw = Math.sin(Math.PI * a.swing);
    planted = b.x;
  } else if (b.swing > 0) {
    sw = Math.sin(Math.PI * b.swing);
    planted = a.x;
  }
  const walking = a.swing > 0 || b.swing > 0 ? 1 : 0;
  const idle = (1 - walking) * (Math.sin(t * 0.72) * 7 + Math.sin(t * 0.31 + 1) * 4);
  return lerp(mean, planted, 0.6 * sw) + idle;
}
function sideAmt(t: number) {
  let s = 0;
  for (const g of SEG_INFO) s = Math.max(s, pulse(t, g.t0 + 0.05, g.t1 - 0.05, 0.2, 0.3));
  return s;
}
function dirAt(t: number) {
  let d = 1;
  for (const g of SEG_INFO) if (t >= g.t0 - 0.2) d = g.dir;
  return d;
}
function walkBob(t: number) {
  const a = footAt(0, t);
  const b = footAt(1, t);
  const sw = Math.max(Math.sin(Math.PI * a.swing), Math.sin(Math.PI * b.swing));
  return sw;
}

// ====================== AUTHORED POSES ======================
interface AP {
  hip: number; lean: number; twist: number; shr: number; tilt: number; nod: number; turn: number;
  mx: number; my: number; mF: number[]; mR: number; fx: number; fy: number; fF: number[]; fR: number; spread: number;
  legMode: number; fax: number; fay: number; fbx: number; fby: number; rot: number; rx: number; sq: number;
}
const BASE: AP = {
  hip: 0, lean: 0, twist: 0, shr: 0, tilt: 0, nod: 0, turn: 0,
  mx: -26, my: 112, mF: HANDS.grip, mR: 0.22, fx: 16, fy: 262, fF: HANDS.relax, fR: 0, spread: 0.6,
  legMode: 0, fax: -62, fay: 0, fbx: 62, fby: 0, rot: 0, rx: 0, sq: 0,
};
const ap = (o: Partial<AP>): AP => ({ ...BASE, ...o });
const MOUTH = { mx: -60, my: 74, mR: 0.14 };
const LOW = { mx: -26, my: 112, mR: 0.22 };
const K = (t: number, o: Partial<AP>, e?: Key<AP>["e"]): Key<AP> => ({ t, v: ap(o), e });
const wd = (id: string, i: number) => W(id, i);

const tD = W("esc1", 6) - 0.04; // dive launch
const tGet = S.esc3 + 0.05;
export const T_SWITCH = S.esc1 - 0.12;

const PK: Key<AP>[] = [
  K(0, { ...LOW, lean: 0.05, fx: 16, fy: 250 }),
  K(S.hook1 - 0.7, { ...LOW, lean: 0.02, fx: 16, fy: 250 }),
  // hook1 — lean into the mic, deadpan
  K(S.hook1 - 0.2, { ...MOUTH, lean: 0.07, nod: 14, hip: 14, tilt: 0.03, fx: 22, fy: 245 }, "out"),
  K(wd("hook1", 2) - 0.1, { ...MOUTH, lean: 0.06, nod: 10, hip: 10, tilt: 0.05, fx: 40, fy: 150, fF: HANDS.open, fR: 0.2 }),
  K(wd("hook1", 2) + 0.15, { ...MOUTH, lean: 0.05, nod: 8, hip: 8, fx: 150, fy: 70, fF: HANDS.open, fR: 0.4, twist: 8 }, "back"),
  K(wd("hook1", 4), { ...MOUTH, lean: 0.06, nod: 8, fx: 160, fy: 60, fF: HANDS.open, fR: 0.4, twist: 8, tilt: 0.06 }),
  K(wd("hook1", 5) + 0.05, { ...MOUTH, lean: 0.07, nod: 12, hip: 10, fx: 190, fy: 18, fF: HANDS.point, fR: 0.5, tilt: 0.06 }, "back"),
  // hook2 — counting: crush / ghost / career
  K(S.hook2 - 0.1, { ...MOUTH, lean: 0.04, nod: 6, fx: 40, fy: 190, fF: HANDS.relax }),
  K(W("hook2", 0), { ...MOUTH, lean: 0.03, tilt: -0.07, fx: 100, fy: -30, fF: HANDS.one, fR: 0.15 }, "back"),
  K(WE("hook2", 0) + 0.2, { ...MOUTH, lean: 0.03, tilt: -0.05, fx: 100, fy: -30, fF: HANDS.one, fR: 0.15 }),
  K(W("hook2", 1) + 0.05, { ...MOUTH, lean: 0.0, shr: 22, hip: 14, nod: -4, fx: 85, fy: -75, fF: HANDS.claw, fR: 0.2, tilt: 0.04, sq: -0.4 }, "back"),
  K(WE("hook2", 1) + 0.25, { ...MOUTH, lean: 0.02, shr: 12, fx: 85, fy: -75, fF: HANDS.claw, fR: 0.2 }),
  K(W("hook2", 3) - 0.05, { ...MOUTH, lean: 0.05, tilt: 0.06, fx: 100, fy: -20, fF: HANDS.three, fR: 0.15 }, "back"),
  K(WE("hook2", 4) - 0.35, { ...MOUTH, lean: 0.05, tilt: 0.07, nod: 6, fx: 100, fy: -20, fF: HANDS.three, fR: 0.15 }),
  K(WE("hook2", 4) + 0.12, { ...LOW, lean: 0.0, shr: -14, nod: 20, hip: 18, tilt: -0.05, fx: 14, fy: 262, fF: HANDS.relax }, "out"),
  // pause + look at the audience, hand on hip
  K(S.hook3 - 0.5, { ...LOW, lean: -0.02, tilt: 0.1, nod: 0, fx: 12, fy: 210, fF: HANDS.fist, hip: 6 }),
  K(S.hook3 - 0.05, { ...LOW, lean: -0.02, tilt: 0.1, fx: 12, fy: 210, fF: HANDS.fist }),
  // hook3 — "my friend..." (confidential lean, thumb jerk, dreamy hand)
  K(S.hook3 + 0.18, { ...MOUTH, lean: 0.08, nod: 8, tilt: 0.05, twist: 12, fx: 14, fy: 212, fF: HANDS.fist }, "out"),
  K(W("hook3", 3), { ...MOUTH, lean: 0.07, twist: -10, tilt: 0.06, fx: 190, fy: 90, fF: HANDS.thumb, fR: 0.7 }, "back"),
  K(W("hook3", 4) + 0.25, { ...MOUTH, lean: 0.05, twist: -10, fx: 190, fy: 90, fF: HANDS.thumb, fR: 0.7 }),
  K(W("hook3", 6), { ...MOUTH, lean: 0.03, tilt: -0.1, nod: -8, twist: 4, fx: 40, fy: -190, fF: HANDS.open, fR: -0.2 }, "out"),
  K(E.hook3 + 0.1, { ...MOUTH, lean: 0.02, tilt: -0.12, nod: -10, fx: 52, fy: -200, fF: HANDS.open, fR: -0.3 }),
  // hook4 — donkeys! point up at the LED wall
  K(S.hook4 + 0.12, { ...MOUTH, lean: -0.02, nod: -6, tilt: 0.0, fx: 90, fy: -265, fF: HANDS.point, fR: 0.25, shr: 6 }, "back"),
  K(W("hook4", 3) - 0.1, { ...MOUTH, lean: 0.0, fx: 180, fy: -150, fF: HANDS.open, fR: 0.5 }),
  K(W("hook4", 4) - 0.05, { ...MOUTH, lean: 0.04, nod: 4, fx: 150, fy: 40, fF: HANDS.flat, fR: 0.9 }, "back"),
  K(W("hook4", 6) - 0.08, { ...MOUTH, lean: 0.03, fx: 150, fy: 0, fF: HANDS.flat, fR: 0.9, hip: 8 }),
  K(E.hook4 + 0.05, { ...LOW, lean: 0.0, fx: 16, fy: 262, fF: HANDS.relax, nod: 6 }),
  // mic switch: both hands meet at the chest, handoff, hands separate
  K(T_SWITCH - 0.3, { mx: -56, my: 92, mF: HANDS.grip, mR: 0.0, fx: 40, fy: 190, fF: HANDS.open, lean: 0.03 }, "out"),
  K(T_SWITCH, { mx: -62, my: 70, mF: HANDS.grip, mR: 0.0, fx: -62, fy: 70, fF: HANDS.open, fR: 0, lean: 0.04, hip: 6 }, "io"),
  K(T_SWITCH + 0.35, { ...LOW, mx: -26, my: 112, mR: 0.22, fx: 16, fy: 235, fF: HANDS.relax, lean: 0.05 }, "out"),
  // esc1 — Neymar dive: crouch, launch, land, lie writhing
  K(tD - 0.3, { ...LOW, hip: 20, lean: 0.06, fx: 120, fy: 120, fF: HANDS.open, legMode: 0 }),
  K(tD - 0.1, { ...LOW, hip: 85, lean: 0.2, nod: 20, mx: -26, my: 150, fx: 150, fy: 140, fF: HANDS.open, legMode: 0, sq: -1 }, "out"),
  K(tD + 0.1, { ...LOW, hip: -10, lean: -0.1, nod: -10, my: 40, mx: -40, fx: 270, fy: -120, fF: HANDS.open, legMode: 1, fax: -40, fay: -60, fbx: 40, fby: -40, sq: 1, rot: -0.7 }, "back"),
  K(tD + 0.42, { ...LOW, hip: 0, lean: 0, mx: -90, my: -150, mR: 0.0, fx: 20, fy: 260, fF: HANDS.fist, legMode: 1, fax: -50, fay: -110, fbx: 30, fby: -220, sq: 0, rot: -1.57 }, "out"),
  K(tD + 0.8, { ...LOW, mx: -100, my: -140, mR: 0.0, fx: 150, fy: -90, fF: HANDS.claw, legMode: 1, fax: -50, fay: -150, fbx: 30, fby: -250, rot: -1.57, lean: 0.12 }),
  K(W("esc1", 7) + 0.4, { ...LOW, mx: -100, my: -150, mR: 0.0, fx: 110, fy: -150, fF: HANDS.claw, legMode: 1, fax: -50, fay: -120, fbx: 60, fby: -180, rot: -1.57, lean: 0.1 }),
  // esc2 — "referee ke lathi": lying kick
  K(S.esc2 + 0.1, { ...LOW, mx: -100, my: -150, mR: 0, fx: 50, fy: -200, fF: HANDS.fist, legMode: 1, fax: -50, fay: -130, fbx: 30, fby: -230, rot: -1.57, lean: 0.05 }, "in"),
  K(S.esc2 + 0.3, { ...LOW, mx: -100, my: -150, mR: 0, fx: 90, fy: -120, fF: HANDS.fist, legMode: 1, fax: -70, fay: -60, fbx: 130, fby: -380, rot: -1.57, lean: -0.05 }, "back"),
  K(E.esc2 + 0.3, { ...LOW, mx: -90, my: -100, mR: 0, fx: 70, fy: 140, fF: HANDS.fist, legMode: 1, fax: -50, fay: -60, fbx: 50, fby: -60, rot: -1.57, lean: 0.1 }, "out"),
  // get up: spring up (squash) then sad slump
  K(S.esc3 - 0.12, { ...LOW, mx: -90, my: -60, fx: 70, fy: 120, fF: HANDS.fist, legMode: 1, fax: -62, fay: 0, fbx: 62, fby: 0, rot: -0.9, hip: 40, lean: 0.35 }, "back"),
  K(tGet + 0.28, { ...LOW, hip: 30, lean: 0.2, nod: 22, legMode: 0, rot: 0, sq: -0.6, fx: 20, fy: 240, fF: HANDS.relax }, "back"),
  K(S.esc3 + 0.62, { ...LOW, hip: 8, lean: 0.12, nod: 34, shr: -24, tilt: -0.08, fx: -10, fy: -180, fF: HANDS.open, fR: -0.3, twist: -6 }, "io"),
  K(W("esc3", 3), { ...LOW, hip: 10, lean: 0.14, nod: 38, shr: -26, tilt: -0.1, fx: 18, fy: 258, fF: HANDS.relax, mx: -24, my: 125 }),
  K(E.esc3, { ...LOW, hip: 8, lean: 0.12, nod: 30, shr: -20, tilt: -0.06, fx: 18, fy: 258, fF: HANDS.relax }),
  // esc4 — turns into the doctor: hands to cheeks (Home Alone)
  K(W("esc4", 0) + 0.1, { ...MOUTH, lean: -0.02, nod: -4, turn: 0.4, twist: 14, fx: 16, fy: 150, fF: HANDS.open, shr: 10 }, "out"),
  K(W("esc4", 4) - 0.05, { ...MOUTH, lean: -0.05, nod: -8, turn: 0.1, shr: 26, hip: 20, fx: 46, fy: -84, fF: HANDS.open, fR: 0, spread: 1.2, tilt: 0.06, sq: -0.5 }, "back"),
  K(E.esc4 - 0.1, { ...MOUTH, lean: -0.04, nod: -6, turn: 0.1, shr: 20, fx: 46, fy: -84, fF: HANDS.open, spread: 1.2, tilt: 0.05 }),
  // esc5 — doctor: "your brain is damaged!" (jab at temple, point at audience)
  K(W("esc5", 1) - 0.12, { ...MOUTH, lean: 0.1, nod: 10, hip: 16, turn: 0.2, fx: 12, fy: -180, fF: HANDS.point, fR: -0.15, twist: 10 }, "back"),
  K(W("esc5", 4) - 0.08, { ...MOUTH, lean: 0.12, nod: 12, hip: 20, turn: 0.1, fx: 12, fy: -185, fF: HANDS.point, fR: -0.15, twist: 10 }),
  K(W("esc5", 5) - 0.05, { ...MOUTH, lean: 0.14, nod: 14, hip: 24, fx: 200, fy: -20, fF: HANDS.point, fR: 0.6, twist: -14, tilt: 0.1 }, "back"),
  K(E.esc5 + 0.1, { ...LOW, lean: 0.02, fx: 200, fy: -20, fF: HANDS.point, fR: 0.6, tilt: 0.05 }, "out"),
  // tw1 — writing the prescription on his palm (pacing, eyes down)
  K(S.tw1 + 0.15, { mx: -34, my: 70, mR: 0.0, mF: HANDS.grip, fx: 4, fy: 96, fF: HANDS.pinch, fR: -0.1, lean: 0.06, nod: 26, hip: 10 }, "out"),
  K(S.tw1 + 0.9, { mx: -36, my: 72, mR: 0.0, mF: HANDS.grip, fx: 8, fy: 100, fF: HANDS.pinch, fR: -0.3, lean: 0.07, nod: 28, hip: 10 }),
  K(S.tw1 + 1.7, { mx: -34, my: 70, mR: 0.0, mF: HANDS.grip, fx: -6, fy: 90, fF: HANDS.pinch, fR: 0.1, lean: 0.07, nod: 26, hip: 10 }),
  K(E.tw1 - 0.15, { ...LOW, fx: 60, fy: 110, fF: HANDS.pinch, fR: 0.2, lean: 0.03, nod: 10 }, "back"),
  // tw2 — "here, take it!" hand the slip out, warning finger
  K(W("tw2", 1) - 0.12, { ...MOUTH, lean: 0.08, nod: 4, fx: 40, fy: 120, fF: HANDS.pinch, fR: 0.1 }),
  K(W("tw2", 2) + 0.08, { ...MOUTH, lean: 0.1, nod: 4, fx: 215, fy: 40, fF: HANDS.pinch, fR: 0.9, twist: -14 }, "back"),
  K(W("tw2", 4) - 0.15, { ...MOUTH, lean: 0.12, nod: 8, hip: 12, fx: 150, fy: -165, fF: HANDS.one, fR: 0.12, tilt: 0.08 }, "back"),
  K(E.tw2, { ...MOUTH, lean: 0.12, nod: 8, fx: 150, fy: -165, fF: HANDS.one, fR: 0.12 }),
  // tw3 — calming hands
  K(W("tw3", 4) - 0.1, { ...MOUTH, lean: 0.02, shr: 8, fx: 150, fy: 40, fF: HANDS.flat, fR: 1.5, tilt: 0.0 }, "io"),
  K(E.tw3, { ...LOW, lean: 0.0, fx: 160, fy: 120, fF: HANDS.flat, fR: 1.5 }, "out"),
  // pl1 — pushes the slip away, becomes the friend
  K(W("pl1", 3) - 0.1, { ...MOUTH, lean: 0.0, fx: 40, fy: 90, fF: HANDS.flat, fR: 0.8, twist: 8 }),
  K(W("pl1", 3) + 0.15, { ...MOUTH, lean: -0.04, fx: 230, fy: 30, fF: HANDS.flat, fR: 1.2, twist: -20, shr: 8 }, "back"),
  K(E.pl1, { ...LOW, lean: 0.0, fx: 30, fy: 200, fF: HANDS.relax }, "out"),
  // pl2 — friend, hopeful puppy eyes, hands together, bouncing on toes
  K(S.pl2 - 0.04, { ...MOUTH, lean: 0.1, nod: 6, tilt: 0.14, shr: 18, hip: 10, fx: -50, fy: 118, fF: HANDS.pinch, fR: 0 }, "back"),
  K(W("pl2", 3), { ...MOUTH, lean: 0.12, tilt: 0.16, shr: 20, hip: 18, fx: -56, fy: 108, fF: HANDS.open, fR: 0.1, sq: -0.3 }),
  K(E.pl2, { ...MOUTH, lean: 0.12, tilt: 0.12, shr: 16, hip: 8, fx: -50, fy: 118, fF: HANDS.pinch }),
  // pl3/pl4/pl5 — doctor shock + stagger back
  K(S.pl3, { ...LOW, lean: 0.0, shr: 0, fx: 120, fy: 150, fF: HANDS.open }, "out"),
  K(S.pl4 - 0.02, { ...LOW, lean: 0.02, shr: 6, fx: 120, fy: 150, fF: HANDS.open }),
  K(S.pl4 + 0.12, { mx: -34, my: 30, mR: 0.1, mF: HANDS.grip, lean: -0.16, shr: 30, nod: -18, hip: 8, tilt: -0.08, fx: -50, fy: 90, fF: HANDS.open, fR: 0, spread: 1.3, sq: 0.5 }, "back"),
  K(E.pl4 + 0.25, { mx: -34, my: 30, mR: 0.1, mF: HANDS.grip, lean: -0.1, shr: 22, nod: -14, fx: -50, fy: 90, fF: HANDS.open, spread: 1.3 }),
  K(S.pl5, { ...LOW, lean: 0.0, fx: 30, fy: 210, fF: HANDS.fist }, "out"),
  // pl6 — friend: excited, bouncing, fist pump on "final"
  K(S.pl6 - 0.02, { ...MOUTH, lean: 0.1, nod: 4, hip: 24, shr: 8, fx: 30, fy: 170, fF: HANDS.fist }, "out"),
  K(W("pl6", 4) - 0.06, { ...MOUTH, lean: 0.12, nod: 6, hip: 40, shr: 6, fx: 70, fy: 160, fF: HANDS.fist, sq: -0.8 }, "in"),
  K(W("pl6", 4) + 0.1, { ...MOUTH, lean: 0.0, nod: -4, hip: -6, shr: 14, fx: 70, fy: -190, fF: HANDS.fist, sq: 1 }, "back"),
  K(E.pl6, { ...MOUTH, lean: 0.04, nod: 0, hip: 12, shr: 8, fx: 70, fy: -150, fF: HANDS.fist, sq: 0 }),
  // double-punchline pause: freeze, deadpan, lower the mic
  K(E.pl6 + 0.35, { ...LOW, lean: 0.0, hip: 0, shr: 0, tilt: 0.04, fx: 14, fy: 258, fF: HANDS.relax }, "out"),
  K(S.pl7 - 0.25, { ...LOW, lean: 0.03, hip: 6, tilt: 0.05, fx: 14, fy: 258, fF: HANDS.relax }),
  // pl7 — deadpan: small precise gestures
  K(S.pl7 + 0.05, { ...MOUTH, lean: 0.07, nod: 8, hip: 8, tilt: 0.04, fx: 14, fy: 250, fF: HANDS.relax }, "out"),
  K(W("pl7", 3), { ...MOUTH, lean: 0.07, nod: 8, hip: 8, fx: 80, fy: 140, fF: HANDS.pinch, fR: 0.3 }),
  K(W("pl7", 5) - 0.05, { ...MOUTH, lean: 0.08, nod: 10, hip: 10, fx: 100, fy: 90, fF: HANDS.one, fR: 0.2, tilt: 0.05 }),
  K(W("pl7", 9) - 0.1, { ...MOUTH, lean: 0.08, nod: 10, fx: 20, fy: 160, fF: HANDS.relax }, "io"),
  // pl8 — "a little more dose" (pinch = a little), slow nod
  K(W("pl8", 5) - 0.1, { ...MOUTH, lean: 0.08, nod: 8, tilt: 0.06, fx: 110, fy: 110, fF: HANDS.pinch, fR: 0.4 }),
  K(E.pl8, { ...MOUTH, lean: 0.08, nod: 12, tilt: 0.06, fx: 110, fy: 110, fF: HANDS.pinch, fR: 0.4 }),
  // pl9 — "to the other side..." serene, palms up
  K(W("pl9", 2) - 0.1, { ...MOUTH, lean: 0.05, nod: 4, tilt: 0.1, fx: 40, fy: 190, fF: HANDS.open, fR: 0.2 }),
  K(E.pl9 + 0.1, { ...LOW, lean: 0.02, tilt: 0.08, fx: 40, fy: 200, fF: HANDS.open }, "out"),
  // deadpan shrug while the room explodes
  K(E.pl9 + 0.7, { ...LOW, lean: 0.0, shr: 4, tilt: 0.0, fx: 14, fy: 258, fF: HANDS.relax }),
  K(E.pl9 + 1.1, { mx: -150, my: 60, mR: 0.6, mF: HANDS.grip, shr: 34, tilt: 0.2, nod: 2, fx: 190, fy: 90, fF: HANDS.open, fR: 0.8, hip: 6 }, "back"),
  K(E.pl9 + 2.7, { mx: -150, my: 60, mR: 0.6, mF: HANDS.grip, shr: 30, tilt: 0.16, fx: 190, fy: 90, fF: HANDS.open, fR: 0.8 }),
  K(DURATION, { ...LOW, shr: 6, tilt: 0.08, fx: 14, fy: 258 }, "io"),
];

// ====================== EXPRESSIONS ======================
const X = (o: Partial<Face>): Face => ({ ...FACE0, ...o });
export const FX: Record<string, Face> = {
  neutral: X({ bL: -3, bR: 2, lidL: 0.95, lidR: 0.95, mW: 0.42, smL: 0.04, smR: 0.1 }),
  stare: X({ bL: 3, bR: 5, tL: 0.08, tR: 0.05, lidL: 0.78, lidR: 0.8, mW: 0.4, smL: -0.1, smR: -0.05, ly: 0.05 }),
  intense: X({ bL: -4, bR: 0, tL: 0.16, tR: 0.12, lidL: 0.88, lidR: 0.9, mW: 0.38, smL: -0.05, smR: 0.0, pup: 0.9 }),
  curious: X({ bL: -26, bR: -8, tL: -0.05, tR: 0.14, lidL: 1, lidR: 1, mW: 0.36, smL: 0.08, smR: 0.35, lx: 0.45, ly: -0.4 }),
  crush: X({ bL: -14, bR: -14, tL: -0.18, tR: -0.18, lidL: 0.85, lidR: 0.85, squint: 0.25, mW: 0.5, smL: 0.55, smR: 0.6, blush: 0.7, lx: -0.4, ly: -0.5, wet: 0.25, arc: 0.1 }),
  spook: X({ bL: -32, bR: -32, tL: -0.3, tR: -0.3, lidL: 1, lidR: 1, pup: 0.6, mO: 0.3, mW: 0.3, mR: 0.7, lx: 0.3, pale: 0.4, tremble: 0.6, sweat: 0.3 }),
  career: X({ bL: 8, bR: 8, tL: 0.04, tR: 0.04, lidL: 0.52, lidR: 0.52, mW: 0.38, smL: -0.4, smR: -0.4, ly: 0.35, pup: 1 }),
  smallsmile: X({ bL: -6, bR: -4, lidL: 0.85, lidR: 0.85, squint: 0.3, mW: 0.5, smL: 0.45, smR: 0.55, blush: 0.1 }),
  smirk: X({ bL: 3, bR: -14, tL: 0.1, tR: -0.1, lidL: 0.8, lidR: 0.8, squint: 0.2, mW: 0.44, smL: 0.0, smR: 0.85, lx: 0.5 }),
  secret: X({ bL: -18, bR: -6, tL: -0.1, lidL: 1, lidR: 1, squint: 0.1, mW: 0.4, smL: 0.2, smR: 0.4, lx: -0.5, ly: -0.1 }),
  dreamy: X({ bL: -12, bR: -12, tL: -0.15, tR: -0.15, lidL: 0.7, lidR: 0.7, mW: 0.5, smL: 0.3, smR: 0.35, lx: 0.4, ly: -0.7, wet: 0.2, blush: 0.2 }),
  incredulous: X({ bL: -28, bR: -4, tL: -0.04, tR: 0.26, lidL: 0.95, lidR: 0.95, mW: 0.5, smL: -0.25, smR: 0.1, mO: 0.14, lx: -0.2 }),
  grin: X({ bL: -12, bR: -14, lidL: 0.8, lidR: 0.8, squint: 0.6, mW: 0.9, mO: 0.3, teeth: 1, smL: 0.85, smR: 0.95, blush: 0.3 }),
  shock: X({ bL: -36, bR: -36, tL: -0.12, tR: -0.12, lidL: 1, lidR: 1, pup: 0.5, mO: 0.7, mW: 0.45, mR: 0.45, pale: 0.5, sweat: 0.6 }),
  fear: X({ bL: -30, bR: -30, tL: -0.4, tR: -0.4, lidL: 1, lidR: 1, pup: 0.55, mO: 0.5, mW: 0.8, teeth: 0.6, smL: -0.45, smR: -0.45, sweat: 1, pale: 0.6, tremble: 1 }),
  sad: X({ bL: -6, bR: -6, tL: -0.5, tR: -0.5, lidL: 0.55, lidR: 0.55, lidTilt: -0.3, mW: 0.4, smL: -0.6, smR: -0.6, wet: 0.8, ly: 0.65, tremble: 0.5, tears: 0.25 }),
  hopeful: X({ bL: -24, bR: -24, tL: -0.45, tR: -0.45, lidL: 1, lidR: 1, pup: 1.25, wet: 0.65, mW: 0.5, smL: 0.3, smR: 0.4, blush: 0.35, ly: -0.25 }),
  excited: X({ bL: -26, bR: -24, tL: -0.1, tR: -0.1, lidL: 1, lidR: 1, pup: 1.1, wet: 0.3, mW: 0.88, mO: 0.28, teeth: 1, smL: 0.85, smR: 0.9, blush: 0.4, squint: 0.25 }),
  docserious: X({ bL: 6, bR: 6, tL: 0.35, tR: 0.35, lidL: 0.8, lidR: 0.8, lidTilt: 0.18, mW: 0.5, smL: -0.4, smR: -0.4, flare: 0.4 }),
  docroar: X({ bL: -16, bR: -16, tL: 0.2, tR: 0.2, lidL: 1, lidR: 1, pup: 0.75, mO: 0.8, mW: 0.85, teeth: 1, flare: 1, sweat: 0.5, veins: 1 }),
  serene: X({ bL: -2, bR: 2, lidL: 0.72, lidR: 0.74, mW: 0.4, smL: 0.12, smR: 0.1, wet: 0.15, pup: 1.05 }),
  shrug: X({ bL: -12, bR: -8, tL: -0.22, tR: -0.22, lidL: 0.75, lidR: 0.75, mW: 0.42, smL: -0.6, smR: -0.55, lx: 0.2 }),
  thinking: X({ bL: -18, bR: 2, tR: 0.1, lidL: 0.85, lidR: 0.85, lx: -0.6, ly: -0.6, mW: 0.35, smL: -0.05, smR: 0.15 }),
  warn: X({ bL: 4, bR: 4, tL: 0.3, tR: 0.3, lidL: 0.9, lidR: 0.9, mW: 0.5, smL: -0.1, smR: -0.1 }),
  suspicious: X({ bL: 0, bR: -16, tL: 0.2, tR: 0, lidL: 0.7, lidR: 0.9, mW: 0.4, smL: 0.1, smR: 0.0, lx: 0.7 }),
};
const FKEY = (t: number, name: string, over: Partial<Face> = {}, e?: Key<Face>["e"]): Key<Face> => ({ t, v: { ...FX[name], ...over }, e });
const FK: Key<Face>[] = [
  FKEY(0, "stare"),
  FKEY(1.5, "smirk", { lx: 0.3 }),
  FKEY(S.hook1 - 0.55, "intense"),
  FKEY(S.hook1 + 0.2, "intense"),
  FKEY(W("hook1", 2), "curious"),
  FKEY(W("hook1", 5), "curious", { bL: -30, lx: 0, ly: 0 }),
  FKEY(E.hook1 + 0.1, "intense"),
  FKEY(W("hook2", 0) - 0.1, "intense"),
  FKEY(W("hook2", 0) + 0.12, "crush"),
  FKEY(W("hook2", 1) - 0.06, "crush"),
  FKEY(W("hook2", 1) + 0.12, "spook"),
  FKEY(WE("hook2", 1) + 0.15, "spook"),
  FKEY(W("hook2", 2) + 0.1, "intense", { lx: 0.3 }),
  FKEY(W("hook2", 3) + 0.15, "career"),
  FKEY(E.hook2 - 0.15, "career", { lidL: 0.4, lidR: 0.4 }),
  FKEY(E.hook2 + 0.45, "smirk", { lx: -0.2, ly: 0 }, "io"),
  FKEY(S.hook3 - 0.2, "smallsmile", { lx: 0, ly: 0, mW: 0.55 }),
  FKEY(S.hook3 + 0.15, "secret"),
  FKEY(W("hook3", 6), "dreamy"),
  FKEY(E.hook3 + 0.05, "dreamy"),
  FKEY(S.hook4 + 0.1, "excited", { mO: 0.1 }),
  FKEY(W("hook4", 4), "incredulous"),
  FKEY(W("hook4", 6), "incredulous", { bL: -32, bR: -10 }),
  FKEY(E.hook4 + 0.05, "stare", { ly: 0.1 }),
  FKEY(S.esc1 + 0.2, "smirk"),
  FKEY(tD - 0.15, "fear", { tremble: 0, sweat: 0.2, pale: 0.1, bL: -18, bR: -18 }),
  FKEY(tD + 0.35, "fear", { mO: 0.6, sweat: 0.4 }),
  FKEY(tD + 0.7, "sad", { lidL: 0.15, lidR: 0.15, bL: 4, bR: 4, tL: 0.4, tR: 0.4, mO: 0.5, mW: 0.7, teeth: 1, smL: -0.5, smR: -0.5, tears: 0.1, wet: 0.5, squint: 0.8, tremble: 0 }),
  FKEY(W("esc1", 7) + 0.25, "sad", { lidL: 0.15, lidR: 0.15, bL: 4, bR: 4, tL: 0.4, tR: 0.4, mO: 0.3, mW: 0.7, teeth: 1, smL: -0.5, smR: -0.5, squint: 0.8, tremble: 0 }),
  FKEY(W("esc1", 7) + 0.55, "suspicious", { lidL: 0.55, lidR: 0.95 }), // peeks to check the ref
  FKEY(S.esc2 + 0.1, "warn", { mO: 0.1, tL: 0.4, tR: 0.4 }),
  FKEY(S.esc2 + 0.28, "docroar", { mO: 0.6, veins: 0, sweat: 0 }),
  FKEY(E.esc2 + 0.2, "grin", { lidL: 0.5, lidR: 0.5, squint: 0.7, mO: 0.15 }),
  FKEY(S.esc3 - 0.08, "stare", { lidL: 0.7, lidR: 0.7 }),
  FKEY(tGet + 0.25, "docserious", { bL: -6, bR: -6, tL: -0.3, tR: -0.3, lidTilt: -0.15 }),
  FKEY(S.esc3 + 0.7, "sad"),
  FKEY(W("esc3", 3), "sad", { tears: 0.45, wet: 1 }),
  FKEY(E.esc3 + 0.05, "sad", { tears: 0.3, wet: 0.8 }),
  FKEY(W("esc4", 0) + 0.12, "fear", { mO: 0.2, tremble: 0.3 }),
  FKEY(W("esc4", 2), "fear"),
  FKEY(W("esc4", 4) - 0.1, "shock", { mO: 0.9, mW: 0.7, sweat: 1, pale: 0.7, tremble: 0.6 }),
  FKEY(E.esc4, "docserious", { bL: 0, bR: 0, mO: 0.3, sweat: 0.7 }),
  FKEY(S.esc5, "docserious", { mO: 0.3, sweat: 0.6, tL: 0.3, tR: 0.3 }),
  FKEY(W("esc5", 5) - 0.04, "docroar"),
  FKEY(E.esc5 + 0.12, "docroar", { mO: 0.4, veins: 0.5 }),
  FKEY(E.esc5 + 0.45, "smirk", { lidL: 0.7, lidR: 0.7 }),
  FKEY(S.tw1 + 0.1, "thinking", { ly: 0.5, lx: 0, bL: -6, bR: -2 }),
  FKEY(S.tw1 + 0.5, "docserious", { lidL: 0.6, lidR: 0.6, ly: 0.6, lidTilt: 0.05, tL: 0.15, tR: 0.15, smL: 0, smR: 0.05 }),
  FKEY(E.tw1 - 0.3, "docserious", { ly: 0, lidL: 0.85, lidR: 0.85 }),
  FKEY(S.tw2, "warn", { mO: 0.1 }),
  FKEY(W("tw2", 4), "warn", { tL: 0.45, tR: 0.45, bL: 8, bR: 8, flare: 0.8 }),
  FKEY(S.tw3, "docserious", { tL: 0.2, tR: 0.2, smL: 0.1, smR: 0.3 }),
  FKEY(W("tw3", 4), "smallsmile", { smL: 0.35, smR: 0.5, mW: 0.55, lidL: 0.8, lidR: 0.8 }),
  FKEY(E.tw3 + 0.15, "smallsmile", { lidL: 0.7, lidR: 0.7 }),
  FKEY(S.pl1, "smirk"),
  FKEY(W("pl1", 3) + 0.05, "suspicious"),
  FKEY(E.pl1, "hopeful", { pup: 1.0, wet: 0.2 }),
  FKEY(S.pl2 + 0.08, "hopeful"),
  FKEY(W("pl2", 3), "hopeful", { pup: 1.35, wet: 0.8, bL: -30, bR: -30 }),
  FKEY(E.pl2, "hopeful"),
  FKEY(S.pl3 + 0.1, "docserious", { bL: -8, bR: -8, mO: 0.1, lx: 0.4 }),
  FKEY(S.pl4 - 0.02, "docserious", { bL: -10, bR: -10 }),
  FKEY(S.pl4 + 0.1, "shock", { mO: 0.95, bL: -40, bR: -40, pup: 0.4, sweat: 1, pale: 0.8 }),
  FKEY(E.pl4 + 0.2, "shock", { mO: 0.5, sweat: 0.8 }),
  FKEY(S.pl5 + 0.05, "hopeful", { wet: 0.2, pup: 1.0 }),
  FKEY(S.pl6, "excited"),
  FKEY(W("pl6", 4), "excited", { mO: 0.5, bL: -34, bR: -34 }),
  FKEY(E.pl6 - 0.05, "grin"),
  FKEY(E.pl6 + 0.28, "stare", { lidL: 0.7, lidR: 0.7, smL: 0.0, smR: 0.05 }, "io"), // the freeze — joke is over, deadpan lands
  FKEY(E.pl6 + 0.9, "stare", { lidL: 0.64, lidR: 0.66, lx: 0.25 }),
  FKEY(S.pl7 - 0.05, "serene", { lidL: 0.68, lidR: 0.7 }),
  FKEY(W("pl7", 5), "serene", { bL: -10, bR: -4, tR: 0.05, lx: -0.1 }),
  FKEY(E.pl7, "serene", { ly: 0.1 }),
  FKEY(S.pl8 + 0.1, "serene", { wet: 0.25, lidL: 0.78, lidR: 0.8 }),
  FKEY(W("pl8", 5), "serene", { bL: -14, bR: -14, tL: -0.2, tR: -0.2, wet: 0.45 }),
  FKEY(S.pl9, "serene", { wet: 0.5, bL: -12, bR: -12, tL: -0.28, tR: -0.28, smL: 0.2, smR: 0.2 }),
  FKEY(E.pl9, "serene", { wet: 0.5, bL: -10, bR: -10, tL: -0.28, tR: -0.28, smL: 0.18, smR: 0.18 }),
  FKEY(E.pl9 + 0.7, "stare", { lidL: 0.8, lidR: 0.8 }),
  FKEY(E.pl9 + 1.1, "shrug"),
  FKEY(E.pl9 + 2.9, "shrug", { smR: -0.1, lidL: 0.75 }),
  FKEY(E.pl9 + 3.35, "shrug", { smL: -0.05, smR: 0.35, lidL: 0.7, lidR: 0.7, blush: 0.1 }), // tiny crack of a smirk at last
  FKEY(DURATION, "shrug", { smR: 0.4 }),
];

// ====================== BLINKS ======================
const BLINKS: { t: number; d: number }[] = [];
(function () {
  let t = 1.1;
  let i = 0;
  while (t < DURATION + 2) {
    BLINKS.push({ t, d: 0.15 + hash(i) * 0.03 });
    t += 2.0 + hash(i + 50) * 1.9;
    i++;
  }
  // extra blinks on emotional beats (after shock, before decision, holding back tears, deadpan slow blink)
  for (const b of [E.hook2 + 0.55, W("hook4", 4) + 0.2, E.esc2 + 0.5, W("esc5", 5) + 0.45, S.pl4 + 0.55, S.pl7 - 0.2, S.pl8 + 0.5, E.pl9 + 0.15, E.pl9 + 1.8]) BLINKS.push({ t: b, d: 0.17 });
  BLINKS.push({ t: E.pl6 + 0.75, d: 0.46 }); // slow deadpan blink
  BLINKS.push({ t: E.pl9 + 3.0, d: 0.5 });
  BLINKS.sort((a, b) => a.t - b.t);
})();
function blinkAt(t: number) {
  for (const b of BLINKS) {
    if (t < b.t) break;
    if (t < b.t + b.d) {
      const u = (t - b.t) / b.d;
      return u < 0.32 ? smooth(u / 0.32) : smooth(1 - (u - 0.32) / 0.68);
    }
  }
  return 0;
}

// ====================== CAMERA ======================
export interface Cam { x: number; y: number; z: number }
const ZK: [number, number, ("io" | "back" | "out" | "in")?][] = [
  [0, 1.0], [S.hook1 - 0.3, 1.0], [S.hook1 + 1.9, 1.26], [S.hook2 + 1.5, 1.32], [S.hook3 - 0.4, 1.2],
  [S.hook3 + 0.7, 1.28], [S.hook4 + 0.2, 1.02], [E.hook4, 1.02], [S.esc1, 1.0], [S.esc2 + 0.8, 1.0], [S.esc3 + 0.2, 1.06],
  [S.esc3 + 1.4, 1.18], [S.esc4 + 0.2, 1.32], [W("esc5", 5) - 0.12, 1.34], [W("esc5", 5) + 0.05, 1.62, "back"], [E.esc5 + 0.4, 1.34],
  [S.tw1 + 0.3, 1.26], [S.pl1, 1.3], [S.pl2, 1.38], [S.pl4 - 0.02, 1.3], [S.pl4 + 0.07, 1.66, "back"], [S.pl5, 1.4],
  [S.pl6, 1.44], [E.pl6 + 0.2, 1.52], [S.pl7 - 0.2, 1.62], [E.pl8, 1.82], [E.pl9 + 0.5, 1.82],
  [E.pl9 + 1.9, 1.1], [DURATION, 1.06],
];
const YK: [number, number][] = [
  [0, 960], [S.hook1 + 1.9, 1010], [S.hook3 - 0.4, 1010], [S.hook4 + 0.2, 950], [E.hook4, 950], [S.esc1, 980], [S.esc2 + 0.8, 990], [S.esc3 + 0.6, 1020],
  [S.esc4 + 0.2, 1010], [S.tw1, 1010], [S.pl2, 1000], [E.pl6 + 0.2, 985], [S.pl7 - 0.2, 940], [E.pl8, 905], [E.pl9 + 0.5, 905], [E.pl9 + 1.9, 1040], [DURATION, 1050],
];
export function camAt(t: number, px: number): Cam {
  const z = scalarKeys(ZK.map((k) => [k[0], k[1], k[2]] as [number, number, ("io" | "back" | "out" | "in")?]), t);
  const y = scalarKeys(YK, t);
  const follow = 0.62 * (px - 540);
  let shake = 0;
  const sh = (t0: number, a: number, dur = 0.35) => {
    const u = (t - t0) / dur;
    if (u > 0 && u < 1) shake += a * (1 - u) * Math.sin(t * 90);
  };
  sh(S.esc2 + 0.28, 7);
  sh(W("esc5", 5), 9);
  sh(S.pl4 + 0.08, 7);
  sh(tD + 0.42, 7);
  const c = crowd(t);
  shake += Math.sin(t * 61) * 2.4 * Math.max(0, c.laugh - 0.8);
  return { x: 540 + follow + shake, y: y + shake * 0.6, z };
}

// ====================== ACTOR STATE ======================
export interface Frame { actor: Actor; px: number; lie: number; air: number; feetWorld: { x: number; lift: number }[]; speaking: string | null }

export function comedianAt(t: number): Frame {
  const px = pelvisX(t);
  const fa = footAt(0, t);
  const fb = footAt(1, t);
  const side = sideAmt(t);
  const dir = dirAt(t);
  const micSide: "A" | "B" = t < T_SWITCH ? "A" : "B";
  const a = evalKeys(PK, t);
  const bob = walkBob(t);
  // arm swing while walking (free arm swings opposite to the leading leg)
  const lead = Math.tanh(((fa.x - fb.x) * dir) / 140);
  const swing = side * lead * 62;
  const pose: Pose = {
    ...POSE0,
    hip: a.hip - bob * 9 * side,
    lean: a.lean + dir * 0.05 * side + Math.sin(t * 0.7) * 0.01,
    twist: a.twist,
    shr: a.shr,
    tilt: a.tilt + Math.sin(t * 0.6) * 0.012,
    nod: a.nod + bob * 3 * side,
    turn: a.turn,
    spread: a.spread,
    legMode: a.legMode,
    fax: a.fax, fay: a.fay, fbx: a.fbx, fby: a.fby,
    rot: a.rot, rx: a.rx, sq: a.sq,
    side,
  };
  // roles -> arms (mic hand / free hand)
  const walkSwingFree = swing * (1 - Math.min(1, a.legMode));
  const fxS = a.fx + (dir > 0 ? 1 : -1) * 0; // screen-space tweak placeholder
  void fxS;
  const mHand = { x: a.mx, y: a.my, F: a.mF, R: a.mR };
  const fHand = { x: a.fx, y: a.fy, F: a.fF, R: a.fR };
  if (micSide === "A") {
    pose.ax = mHand.x; pose.ay = mHand.y; pose.aF = mHand.F; pose.aR = mHand.R;
    pose.bx = fHand.x; pose.by = fHand.y; pose.bF = fHand.F; pose.bR = -fHand.R;
  } else {
    pose.bx = mHand.x; pose.by = mHand.y; pose.bF = mHand.F; pose.bR = -mHand.R;
    pose.ax = fHand.x; pose.ay = fHand.y; pose.aF = fHand.F; pose.aR = fHand.R;
  }
  // walking arm swing on the free hand: screen-x offset converted into outward-space
  if (Math.abs(walkSwingFree) > 0.1) {
    if (micSide === "A") { pose.bx += (dir > 0 ? 1 : -1) * walkSwingFree * 0.9; pose.by -= Math.abs(walkSwingFree) * 0.25 - 10; }
    else { pose.ax -= (dir > 0 ? 1 : -1) * walkSwingFree * 0.9; pose.ay -= Math.abs(walkSwingFree) * 0.25 - 10; }
  }
  // breathing + weight shift handled via actor.breath and pelvis sway
  const breath = Math.sin(t * 2.2);
  // ---- feet (gait + manual blend) ----
  const lm = pose.legMode;
  const feet: Feet = {
    ax: lerp(fa.x - px, pose.fax, lm), ay: lerp(-fa.lift, pose.fay, lm),
    bx: lerp(fb.x - px, pose.fbx, lm), by: lerp(-fb.lift, pose.fby, lm),
    ap: fa.pitch * (1 - lm), bp: fb.pitch * (1 - lm), ac: 1, bc: 1,
  };
  // ---- dive: airborne arc + lying on the floor ----
  const jt = (t - (tD + 0.02)) / 0.46;
  const air = jt > 0 && jt < 1 ? Math.sin(Math.PI * jt) * 190 : 0;
  const lie = clamp(Math.abs(pose.rot) / 1.57);
  const actorY = GROUND + 242 * lie * ACT_S / 0.9 - air;
  // ---- secondary motion: springs lag behind the body ----
  const sx = (tt: number) => pelvisX(tt) + evalKeys(PK, tt).rx;
  const lag = springFollow(sx, t, 4.2, 0.28);
  const lagHair = springFollow((tt) => pelvisX(tt) * 0.7 - evalKeys(PK, tt).nod * 2 + evalKeys(PK, tt).tilt * 120, t, 3.2, 0.22);
  const lagChain = springFollow((tt) => pelvisX(tt) + evalKeys(PK, tt).lean * 280, t, 3.6, 0.2);
  const hem = clamp((lag - px) * 1.4, -42, 42) + Math.sin(t * 1.1) * 1.5;
  const chain = clamp((lagChain - px - a.lean * 280) * 1.2 + (px - lagChain) * 0.0, -40, 40) + a.lean * 90;
  const tuft = clamp((lagHair - px * 0.7) * 1.1 + Math.sin(t * 2.3) * 2.2, -24, 24);
  // ---- face ----
  const f0 = evalKeys(FK, t);
  const mouth = mouthNow(t);
  const face: Face = { ...f0 };
  face.blink = blinkAt(t);
  if (mouth) {
    const sp = 1;
    const dead = mouth.id === "pl7" || mouth.id === "pl8" || mouth.id === "pl9";
    const m = dead ? { ...mouth, open: mouth.open * 0.62, wide: mouth.wide * 0.6, round: mouth.round * 0.8 } : mouth;
    const base = f0.mO;
    face.mO = Math.max(base * (1 - 0.8 * sp), m.open * 1.0 + (m.open > 0.05 ? 0.04 : 0));
    face.mW = clamp(f0.mW * 0.55 + 0.22 + m.wide * 0.5 - m.round * 0.4 + (f0.teeth > 0.3 ? 0.15 : 0), 0.05, 1);
    face.mR = Math.max(f0.mR * (1 - sp), m.round * 0.95);
    face.teeth = Math.max(f0.teeth, m.wide * 0.55 * (m.open > 0.15 ? 1 : 0));
    face.tongue = Math.max(f0.tongue, m.open * 0.45);
    if (m.close > 0.4) { face.mO = 0; face.mW = Math.max(0.12, face.mW - 0.12); }
    // brows punch on stressed syllables; head nods on the beat
    face.bL -= m.open * 5;
    face.bR -= m.open * 4;
    pose.nod += m.open * 5;
  }
  // eyes: look at the audience; small saccades keep them alive; look down / aside from the keys
  face.lx += Math.sin(t * 1.3) * 0.06 + (hash(Math.floor(t * 1.7)) - 0.5) * 0.1;
  face.ly += Math.sin(t * 0.9 + 1) * 0.04;
  // mic hand during walk-on stays low; hat tip: subtle idle breathing in shoulders
  pose.shr += breath * 1.2;
  const actor: Actor = {
    x: px, y: actorY, scale: ACT_S,
    pose, face, look: ROY,
    feet, pelvisDX: 0, dirX: dir,
    breath, time: t, sec: { hair: tuft * 0.6, chain, hem, tuft },
    mic: micSide,
  };
  const speaking = mouth ? mouth.role : null;
  return { actor, px, lie, air, feetWorld: [{ x: fa.x, lift: fa.lift }, { x: fb.x, lift: fb.lift }], speaking };
}

export const STEP_TIMES: number[] = [...STEPS[0], ...STEPS[1]].map((s) => s.t1).sort((a, b) => a - b);
export function currentSpeaker(t: number): string | null {
  const m = mouthNow(t);
  return m ? m.role : null;
}
export const TIMES = { tD, tGet, SPEECH_END, easeOut, TAU };
export type { Ctx };
