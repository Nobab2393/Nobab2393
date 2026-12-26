// Jointed 2D cel rig: spine, neck, shoulders, elbows, wrists, hips, knees, ankles.
// Feet are locked to distance travelled (phase = distance / stride) so they PLANT and never skate.
import { clamp, hash, lerp, smooth, TAU, trk, type Key, noise } from "./util";
import { cel, capsule, ell, line, poly, smoothPath, STYLE, setLocalLight, type Ctx } from "./gfx";
import type { CharDef } from "./defs";
import { drawHead, faceAt, NEUTRAL, FACE_KEYS, type EmoKey, type Face } from "./face";
import { mouthAt, type MouthState, type VTok } from "./visemes";

export const GROUND_Y = 1400;

export interface Line {
  id: string;
  who: string;
  t0: number;
  dur: number;
  text: string; // subtitle
  spoken: string; // spoken form (numbers spelled out)
  kw?: string[];
  style: "normal" | "shout" | "calm" | "thought" | "whisper";
  toks: VTok[];
  speaker?: string;
}

export interface ArmTrack { x: Key[]; y: Key[]; w: Key[]; s: Key[] }
export type GaitName = "walk" | "sad" | "angry" | "sneak" | "strut" | "run" | "jog";
export interface GaitSeg { t0: number; t1: number; g: GaitName }
export interface HoldSeg { t0: number; t1: number; hand: "L" | "R"; item: "egg" | "note" | "fan"; sc?: number }
export interface Ovr {
  pelvis?: [number, number];
  feet?: [[number, number, number], [number, number, number]];
  hands?: [[number, number] | null, [number, number] | null];
  lean?: number;
  style?: [number, number];
}
export interface ActorTL {
  id: string;
  def: CharDef;
  x: Key[];
  lane?: number; // ground offset (depth)
  scale?: number;
  turn: Key[];
  gaits: GaitSeg[];
  tr: Record<string, Key[]>;
  armL: ArmTrack;
  armR: ArmTrack;
  emo: EmoKey[];
  gx: Key[];
  gy: Key[];
  blinks: [number, number?][];
  lines: Line[];
  holds: HoldSeg[];
  chew: Key[];
  seed: number;
  vis?: [number, number];
  ovr?: (t: number) => Ovr | null;
  noLag?: boolean;
  noBlinkAuto?: boolean;
  // runtime caches
  _phase?: Float32Array;
  _dist?: Float32Array;
  _steps?: StepEvt[];
}
export interface StepEvt { t: number; x: number; vol: number; run: boolean; side: number }

const G: Record<GaitName, { C: number; duty: number; lift: number; bob: number; lean: number; arm: number; sway: number; crouch: number; nod: number; run: number }> = {
  walk: { C: 250, duty: 0.62, lift: 34, bob: 9, lean: 0.05, arm: 48, sway: 7, crouch: 0, nod: 0, run: 0 },
  sad: { C: 170, duty: 0.7, lift: 16, bob: 5, lean: 0.13, arm: 14, sway: 3, crouch: 0, nod: 0.6, run: 0 },
  angry: { C: 300, duty: 0.58, lift: 40, bob: 13, lean: 0.1, arm: 72, sway: 10, crouch: 0, nod: 0.12, run: 0 },
  sneak: { C: 190, duty: 0.78, lift: 30, bob: 3, lean: 0.1, arm: 20, sway: 4, crouch: 42, nod: 0.1, run: 0 },
  strut: { C: 272, duty: 0.62, lift: 36, bob: 12, lean: -0.05, arm: 58, sway: 20, crouch: 0, nod: -0.2, run: 0 },
  jog: { C: 330, duty: 0.5, lift: 52, bob: 16, lean: 0.14, arm: 66, sway: 6, crouch: 14, nod: 0.05, run: 0.5 },
  run: { C: 470, duty: 0.4, lift: 78, bob: 30, lean: 0.22, arm: 85, sway: 4, crouch: 26, nod: 0.05, run: 1 },
};
type GP = (typeof G)["walk"];
const mixG = (a: GP, b: GP, t: number): GP => {
  const o = { ...a };
  (Object.keys(a) as (keyof GP)[]).forEach((k) => (o[k] = lerp(a[k], b[k], t)));
  return o;
};
function gaitAt(tl: ActorTL, t: number): GP {
  const gs = tl.gaits;
  if (!gs.length) return G.walk;
  let cur = -1;
  for (let i = 0; i < gs.length; i++) if (t >= gs[i].t0) cur = i;
  if (cur < 0) return G[gs[0].g];
  const g = G[gs[cur].g];
  if (cur > 0) {
    const prev = G[gs[cur - 1].g];
    const u = smooth((t - gs[cur].t0) / 0.35);
    return u < 1 ? mixG(prev, g, u) : g;
  }
  return g;
}

export const emptyArm = (): ArmTrack => ({ x: [], y: [], w: [], s: [] });
export type AK = [t: number, x: number, y: number, w?: number, style?: number, ease?: Key[2]];
/** author an arm gesture: keyframes of hand target relative to shoulder, blend weight, hand style */
export function armTrack(keys: AK[]): ArmTrack {
  const a = emptyArm();
  let lastS = 0;
  for (const k of keys) {
    const e = k[5];
    a.x.push([k[0], k[1], e]);
    a.y.push([k[0], k[2], e]);
    a.w.push([k[0], k[3] ?? 1, e]);
    lastS = k[4] ?? lastS;
    a.s.push([k[0], lastS, "step"]);
  }
  return a;
}

const DT = 1 / 240;
export function prepare(tl: ActorTL, dur: number) {
  const n = Math.ceil(dur / DT) + 2;
  tl._phase = new Float32Array(n);
  tl._dist = new Float32Array(n);
  let ph = 0;
  let ds = 0;
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    tl._phase[i] = ph;
    tl._dist[i] = ds;
    const v = Math.abs(trk(tl.x, t + DT) - trk(tl.x, t)) / DT;
    const g = gaitAt(tl, t);
    ph += (v * DT) / g.C;
    ds += v * DT;
  }
  // footstep events for audio + dust
  const steps: StepEvt[] = [];
  let prevPh = tl._phase[0];
  for (let i = 1; i < n; i++) {
    const t = i * DT;
    const p = tl._phase[i];
    const v = Math.abs(trk(tl.x, t + DT) - trk(tl.x, t)) / DT;
    for (const [off, side] of [[0, 0], [0.5, 1]] as const) {
      const a = Math.floor(prevPh + 1 - off);
      const b = Math.floor(p + 1 - off);
      if (b > a && v > 20) steps.push({ t, x: trk(tl.x, t), vol: clamp(v / 400), run: v > 380, side });
    }
    prevPh = p;
  }
  tl._steps = steps;
}
const tab = (a: Float32Array | undefined, t: number) => {
  if (!a) return 0;
  const f = clamp(t / DT, 0, a.length - 2);
  const i = Math.floor(f);
  return lerp(a[i], a[i + 1], f - i);
};

type V2 = [number, number];

function ik2(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, bend: number): { m: V2; e: V2 } {
  let dx = tx - ax;
  let dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const maxD = (l1 + l2) * 0.9995;
  if (d > maxD) {
    dx *= maxD / d;
    dy *= maxD / d;
    d = maxD;
  }
  d = Math.max(d, 8);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d;
  const uy = dy / d;
  const mx = ax + ux * a;
  const my = ay + uy * a;
  const kp = (b: number): V2 => [mx + -uy * h * b, my + ux * h * b];
  const k1 = kp(1);
  const k2 = kp(-1);
  const w = (bend + 1) / 2;
  return { m: [lerp(k2[0], k1[0], w), lerp(k2[1], k1[1], w)], e: [ax + dx, ay + dy] };
}

export interface Joints {
  rx: number;
  ry: number;
  pel: V2;
  S: V2;
  sh: [V2, V2];
  head: V2;
  headRot: number;
  lean: number;
  hip: [V2, V2];
  knee: [V2, V2];
  ank: [V2, V2];
  toe: [number, number];
  lift: [number, number];
  elb: [V2, V2];
  wr: [V2, V2];
  style: [number, number];
  dir: number;
  turn: number;
  wL: number;
  run: number;
  bag: number;
  breath: number;
  sq: number;
  pitch: number;
  hemSwing: number;
  armFront: [boolean, boolean];
  speed: number;
  armW: [number, number];
}

const ADD = (tl: ActorTL, k: string, t: number) => trk(tl.tr[k], t, 0);

export function solve(tl: ActorTL, t: number): Joints {
  const d = tl.def;
  const b = d.b;
  const sc = tl.scale ?? 1;
  void sc;
  const x = trk(tl.x, t);
  const vx = (trk(tl.x, t + 0.012) - trk(tl.x, t - 0.012)) / 0.024;
  const speed = Math.abs(vx);
  const mv = vx >= 0 ? 1 : -1;
  const g = gaitAt(tl, t);
  const wL = smooth((speed - 14) / 60);
  const turnTrack = trk(tl.turn, t, 0.3);
  const turn0 = lerp(turnTrack, mv * 0.88, wL);
  const turn = lerp(turn0, turnTrack, clamp(trk(tl.tr.dirLock, t, 0)));
  const aT = Math.abs(turn);
  const dir = Math.abs(turn) < 0.05 ? (mv || 1) : Math.sign(turn);
  const ph = tab(tl._phase, t);
  const ovr = tl.ovr ? tl.ovr(t) : null;
  const gy = GROUND_Y + (tl.lane ?? 0);
  const idleT = t + tl.seed * 3.1;
  const talking = tl.lines.some((l) => l.style !== "thought" && t >= l.t0 && t < l.t0 + l.dur);
  const breath = Math.sin(TAU * 0.27 * idleT);
  const wsh = Math.sin(TAU * 0.09 * idleT + 1) * (talking ? 0.4 : 1);

  const lift = Math.max(0, ADD(tl, "lift", t));
  const crouchTr = ADD(tl, "crouch", t);
  const tuck = ADD(tl, "tuck", t);
  const sq = ADD(tl, "sq", t);
  const stance = ADD(tl, "stance", t);
  const runF = g.run * wL;
  // ---- pelvis height
  const gBob = wL * (g.run > 0.2
    ? -g.bob * (0.5 - 0.5 * Math.cos(2 * TAU * (ph - 0.19))) // rises in flight
    : g.bob * (0.5 + 0.5 * Math.cos(2 * TAU * ph))); // drops at heel-strike
  const crouch = crouchTr + g.crouch * wL;
  const rest = b.thigh + b.shin + 10;
  let pelY = -(rest - crouch - gBob) - lift;
  let pelX = x + wsh * 7 * (1 - wL) + (g.sway * Math.sin(TAU * ph * 2) * 0.35 * wL);
  const lean = (g.lean * mv * wL) + ADD(tl, "lean", t) + (ovr?.lean ?? 0);
  pelY += breath * 1.2 * (1 - wL);
  if (ovr?.pelvis) {
    pelX = x + ovr.pelvis[0];
    pelY = -ovr.pelvis[1] - lift;
  }
  // ---- feet
  const feet: [V2, V2] = [[0, 0], [0, 0]];
  const toe: [number, number] = [0, 0];
  const liftF: [number, number] = [0, 0];
  const A = (g.duty * g.C) / 2;
  const hw = b.hipW * 0.27;
  const shoeH = 20;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    // idle stance
    const sw = 40 + b.hipW * 0.1 + stance;
    let fx = s * sw - (turn * 12);
    let fy = -shoeH;
    let pitch = 0;
    let lf = 0;
    // weight shift unloads one foot very slightly
    if (wL < 0.99) {
      const u = (ph + (i === 1 ? 0.5 : 0)) % 1;
      let gx: number;
      let gyy: number;
      let gp: number;
      if (u < g.duty) {
        const st = u / g.duty;
        gx = mv * A * (1 - 2 * st);
        gyy = 0;
        gp = st < 0.14 ? lerp(-0.32, 0, st / 0.14) : st < 0.7 ? 0 : lerp(0, 0.75, (st - 0.7) / 0.3);
        lf = 0;
      } else {
        const sp = (u - g.duty) / (1 - g.duty);
        const e = smooth(sp);
        gx = mv * A * (-1 + 2 * e);
        gyy = g.lift * Math.sin(Math.PI * sp) * (0.8 + 0.2 * Math.sin(Math.PI * sp));
        gp = lerp(0.75, -0.32, smooth(sp * 1.15));
        lf = clamp(sp * 4, 0, 1) * clamp((1 - sp) * 4, 0, 1);
      }
      const heel = Math.max(0, Math.sin(gp)) * b.foot * 0.42;
      const gxx = gx + s * (hw * 0.55) - 0;
      const gfy = -shoeH - gyy - heel;
      fx = lerp(fx, gxx, wL);
      fy = lerp(fy, gfy, wL);
      pitch = lerp(0, gp, wL);
      liftF[i] = lf * wL + (gyy > 4 ? 1 : 0) * wL * 0;
    }
    if (lift > 0 || tuck !== 0) {
      fy -= lift + tuck * 70;
      fx += s * tuck * -20 + (tuck > 0 ? 0 : 0);
      pitch += tuck * 0.3;
      liftF[i] = Math.max(liftF[i], clamp(lift / 40, 0, 1));
    }
    feet[i] = [x + fx, gy + fy];
    toe[i] = pitch;
    if (ovr?.feet) {
      feet[i] = [x + ovr.feet[i][0], gy - ovr.feet[i][1]];
      toe[i] = ovr.feet[i][2];
    }
  }
  const pel: V2 = [pelX, gy + pelY];
  const hipJ: [V2, V2] = [[pel[0] - hw, pel[1]], [pel[0] + hw, pel[1]]];
  const knee: [V2, V2] = [[0, 0], [0, 0]];
  const ank: [V2, V2] = [[0, 0], [0, 0]];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const bend = lerp(-s, -dir, smooth(aT * 2));
    const r = ik2(hipJ[i][0], hipJ[i][1], feet[i][0], feet[i][1], b.thigh, b.shin, bend);
    knee[i] = r.m;
    ank[i] = r.e;
  }
  // ---- spine / shoulders
  const breathAmp = 2.4;
  const torsoL = b.torso + breath * breathAmp * 0.4;
  const spineLean = lean;
  const S: V2 = [pel[0] + Math.sin(spineLean) * torsoL, pel[1] - Math.cos(spineLean) * torsoL - breath * 1.5];
  const shT = ADD(tl, "shTilt", t) + (wL * g.sway * 0.004 * Math.sin(TAU * ph * 2 + 1)) * (1 - runF);
  const kT = 1 - 0.28 * aT;
  const shHalf = (b.shW / 2) * kT;
  const sh: [V2, V2] = [
    [S[0] - Math.cos(shT) * shHalf + turn * 6, S[1] - Math.sin(shT) * shHalf],
    [S[0] + Math.cos(shT) * shHalf + turn * 6, S[1] + Math.sin(shT) * shHalf],
  ];
  // ---- head
  const talkNod = talking ? Math.sin(TAU * 2.6 * t + tl.seed) * 0.03 + Math.sin(TAU * 1.1 * t) * 0.02 : 0;
  const idleHead = noise(idleT * 0.5 + 3) * 0.025 * (1 - wL * 0.5);
  const headTilt = ADD(tl, "headTilt", t) + idleHead + wL * Math.sin(TAU * ph * 2 + 2) * 0.012;
  const headRot = spineLean * 0.45 + headTilt + talkNod * 0.6;
  const headL = b.neck + b.hry * 0.9;
  const headX = ADD(tl, "headX", t);
  const head: V2 = [S[0] + Math.sin(headRot) * headL + headX + lean * 10, S[1] - Math.cos(headRot) * headL + (-ADD(tl, "headY", t))];
  const pitch = ADD(tl, "headNod", t) + g.nod * wL + talkNod + idleHead * 2;

  // ---- arms
  const armSet: { sh: V2; tgt: V2; w: number; st: number }[] = [];
  const armW: [number, number] = [0, 0];
  const style: [number, number] = [0, 0];
  const armFront: [boolean, boolean] = [true, true];
  const wr: [V2, V2] = [[0, 0], [0, 0]];
  const elb: [V2, V2] = [[0, 0], [0, 0]];
  const armLen = b.upper + b.fore;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const track = i === 0 ? tl.armL : tl.armR;
    const w = trk(track.w, t, 0);
    // procedural default: hang + swing (walk) / pump (run) / breathe (idle)
    const u = (ph + (i === 1 ? 0.5 : 0) + 0.5) % 1; // arm opposite to same-side leg
    const sw = -mv * g.arm * Math.cos(TAU * u) * wL;
    const runBend = runF * armLen * 0.34;
    const dyW = armLen * (0.9 - 0.3 * runF) - Math.max(0, mv * sw * 0.0) - runBend * 0 - Math.abs(sw) * 0.05 * (1 - runF) - runF * 14 * Math.sin(TAU * u);
    const idleX = s * 12 * (1 - wL) + noise(idleT * 0.6 + i * 5) * 5 * (1 - wL) + breath * 1.5 * s;
    const defX = idleX + sw + s * (4 + 14 * aT * 0) - runF * 0;
    const defY = dyW + breath * 1.5;
    let tx = defX;
    let ty = defY;
    let st = runF > 0.5 ? 1 : 0;
    if (w > 0.001) {
      tx = lerp(tx, trk(track.x, t, tx), w);
      ty = lerp(ty, trk(track.y, t, ty), w);
      if (w > 0.35) st = trk(track.s, t, st);
    }
    if (ovr?.hands && ovr.hands[i]) {
      const h = ovr.hands[i]!;
      tx = x + h[0] - sh[i][0];
      ty = gy - h[1] - sh[i][1];
      st = ovr.style ? ovr.style[i] : 4;
      armSet.push({ sh: sh[i], tgt: [tx, ty], w: 1, st });
    } else armSet.push({ sh: sh[i], tgt: [tx, ty], w, st });
    armW[i] = w;
    style[i] = st;
  }
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const a = armSet[i];
    const bend = lerp(-s, dir, smooth(aT * 2));
    const r = ik2(a.sh[0], a.sh[1], a.sh[0] + a.tgt[0], a.sh[1] + a.tgt[1], b.upper, b.fore, bend);
    elb[i] = r.m;
    wr[i] = r.e;
    armFront[i] = true;
  }
  // bag pendulum via lagged torso motion
  let bag = 0;
  if (d.look.bag || d.look.backpack || d.look.gamcha) {
    const pelPrev = trk(tl.x, t - 0.07);
    const dx = pelPrev - x;
    bag = clamp(dx * 0.022 + wL * 0.05 * Math.sin(TAU * ph * 2 + 1) + Math.sin(TAU * 0.5 * idleT) * 0.02, -0.7, 0.7);
  }
  return {
    rx: x, ry: gy, pel, S, sh, head, headRot, lean: spineLean, hip: hipJ, knee, ank, toe, lift: liftF,
    elb, wr, style, dir, turn, wL, run: runF, bag, breath, sq, pitch, hemSwing: wL * 0.4, armFront, speed, armW,
  };
}

// ---------------------------------------------------------------- frame eval
export interface ActorFrame {
  tl: ActorTL;
  def: CharDef;
  J: Joints;
  face: Face;
  blink: number;
  mouth: MouthState | null;
  amp: number;
  chew: number;
  lag: [number, number];
  t: number;
  holds: HoldSeg[];
}

function blinkAt(tl: ActorTL, t: number): number {
  let m = 0;
  const bl = (tb: number, dur: number) => {
    const u = (t - tb) / dur;
    if (u < 0 || u > 1) return 0;
    return u < 0.38 ? smooth(u / 0.38) : smooth((1 - u) / 0.62);
  };
  if (!tl.noBlinkAuto) {
    // natural blink every 2-4 seconds (seeded, never in lockstep between characters)
    let tb = 0.4 + hash(tl.seed * 7.3) * 1.5;
    let guard = 0;
    while (tb < t + 0.3 && guard++ < 200) {
      m = Math.max(m, bl(tb, 0.15));
      tb += 2 + 2 * hash(tl.seed * 13.1 + guard * 1.7);
    }
  }
  for (const [tb, dur] of tl.blinks) m = Math.max(m, bl(tb, dur ?? 0.15));
  return m;
}

export function evalActor(tl: ActorTL, t: number): ActorFrame {
  const J = solve(tl, t);
  const d = tl.def;
  // secondary motion: hair/tuft lag behind the head (delayed sample)
  let lag: [number, number] = [0, 0];
  if (!tl.noLag) {
    const Jp = solve(tl, t - 0.07);
    lag = [clamp((Jp.head[0] - J.head[0]) * 1.1, -30, 30), clamp((Jp.head[1] - J.head[1]) * 1.1, -30, 30)];
  }
  // expression
  let F = faceAt(tl.emo, t);
  const o = d.habit.over;
  const F2 = { ...F };
  for (const k of FACE_KEYS) {
    if (k === "shine" || k === "pupil") continue;
    F2[k] = NEUTRAL[k] + (F[k] - NEUTRAL[k]) * o;
  }
  F2.lid = clamp(F2.lid + d.habit.lid, 0, 0.9);
  F2.smL += d.habit.smirk * 0.6;
  F2.bhL += d.habit.asym * 0.5;
  F2.bhR -= d.habit.asym * 0.25;
  F2.baL -= d.habit.asym * 0.2;
  // eyes: look where the body goes / where the story says
  F2.gx += trk(tl.gx, t, 0) + noise(t * 1.7 + tl.seed) * 0.07 + (J.wL > 0.5 ? J.dir * 0.35 : 0);
  F2.gy += trk(tl.gy, t, 0) + noise(t * 1.3 + tl.seed * 2) * 0.05;
  F2.gx = clamp(F2.gx, -1, 1);
  F2.gy = clamp(F2.gy, -1, 1);
  // breathing/exertion: nostrils flare, cheeks puff after running
  F = F2;
  // speech
  let mouth: MouthState | null = null;
  let amp = 0.8;
  for (const l of tl.lines) {
    if (t >= l.t0 - 0.02 && t < l.t0 + l.dur + 0.04 && l.style !== "thought") {
      mouth = mouthAt(l.toks, t - l.t0);
      amp = l.style === "shout" ? 1.2 : l.style === "calm" ? 0.66 : l.style === "whisper" ? 0.4 : 0.85;
      if (J.run > 0.5) amp *= 0.8;
      break;
    }
  }
  // panting after a run: small open mouth
  if (!mouth && J.run > 0.3) F.mo = Math.max(F.mo, 0.25 + 0.15 * Math.sin(t * 18));
  const holds = tl.holds.filter((h) => t >= h.t0 && t < h.t1);
  return {
    tl, def: d, J, face: F, blink: blinkAt(tl, t), mouth, amp, chew: trk(tl.chew, t, 0), lag, t, holds,
  };
}

// ---------------------------------------------------------------- drawing
const SHADE = "#c29f66";
const CONTACT = "#a07c4b";
export function setShadowColor(c: string) {
  STYLE.silCol = c;
}
void SHADE;

function drawHand(ctx: Ctx, d: CharDef, wx: number, wy: number, ang: number, style: number, s: number, sleeveCol: string | null) {
  const h = d.b.hand;
  const c = d.c;
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(ang);
  setLocalLight(ang);
  const sk = c.skin;
  const sh = c.skinSh;
  const th = s; // thumb side
  void sleeveCol;
  if (style === 2) {
    // pointing: fist + extended index finger
    cel(ctx, () => capsule(ctx, h * 0.8, -th * h * 0.2, h * 2.9, -th * h * 0.25, h * 0.36, h * 0.3), sk, sh, 4, 4.5);
    cel(ctx, () => ell(ctx, h * 0.7, 0, h * 0.95, h * 0.9), sk, sh, 6, 5);
    cel(ctx, () => capsule(ctx, h * 0.9, th * h * 0.7, h * 1.5, th * h * 0.35, h * 0.3, h * 0.26), sk, sh, 3, 4);
    for (let i = 0; i < 2; i++) line(ctx, [[h * 1.25, th * (h * (0.15 + i * 0.3))], [h * 1.45, th * (h * (0.25 + i * 0.3))]], 3, STYLE.ol);
  } else if (style === 3) {
    // open palm: 4 fingers + thumb
    for (let i = 0; i < 4; i++) {
      const a = (i - 1.5) * 0.3;
      const fl = h * (1.55 + (i === 1 || i === 2 ? 0.25 : 0));
      cel(ctx, () => capsule(ctx, h * 0.9, (i - 1.5) * h * 0.46, h * 0.9 + Math.cos(a) * fl, (i - 1.5) * h * 0.46 + Math.sin(a) * fl, h * 0.25, h * 0.2), sk, sh, 3, 4);
    }
    cel(ctx, () => ell(ctx, h * 0.7, 0, h * 0.95, h * 1.0), sk, sh, 6, 5);
    cel(ctx, () => capsule(ctx, h * 0.5, th * h * 0.8, h * 1.3, th * h * 1.55, h * 0.3, h * 0.24), sk, sh, 3, 4);
  } else if (style === 5) {
    cel(ctx, () => ell(ctx, h * 1.0, 0, h * 1.5, h * 0.78), sk, sh, 6, 5);
    for (let i = -1; i <= 1; i++) line(ctx, [[h * 1.8, i * h * 0.3], [h * 2.35, i * h * 0.3]], 2.5, STYLE.ol);
  } else if (style === 1 || style === 4) {
    cel(ctx, () => ell(ctx, h * 0.75, 0, h * 1.0, h * 0.95), sk, sh, 6, 5);
    cel(ctx, () => ell(ctx, h * 1.35, th * h * 0.25, h * 0.45, h * 0.62), sk, sh, 3, 4);
    for (let i = -1; i <= 1; i++) line(ctx, [[h * 1.45, i * h * 0.42 - th * 0.0], [h * 1.75, i * h * 0.42]], 2.6, STYLE.ol);
  } else {
    // relaxed mitten with a thumb
    cel(ctx, () => ell(ctx, h * 0.85, 0, h * 1.05, h * 0.82), sk, sh, 5, 5);
    cel(ctx, () => capsule(ctx, h * 0.55, th * h * 0.6, h * 1.15, th * h * 1.0, h * 0.26, h * 0.22), sk, sh, 3, 4);
    line(ctx, [[h * 1.45, -h * 0.35], [h * 1.55, h * 0.1]], 2.4, STYLE.ol);
    line(ctx, [[h * 1.35, h * 0.2], [h * 1.5, h * 0.55]], 2.4, STYLE.ol);
  }
  ctx.restore();
  setLocalLight(0);
}

function drawItem(ctx: Ctx, hd: HoldSeg, wx: number, wy: number, ang: number, t: number) {
  const sc = hd.sc ?? 1;
  ctx.save();
  ctx.translate(wx, wy);
  if (hd.item === "egg") {
    ctx.rotate(ang + Math.PI / 2 * 0 + Math.sin(t * 1.3) * 0.08 + 0.2);
    ctx.scale(sc, sc);
    setLocalLight(ang + 0.2);
    cel(ctx, () => { ctx.moveTo(0, -48); ctx.bezierCurveTo(30, -48, 40, 10, 24, 30); ctx.bezierCurveTo(10, 46, -10, 46, -24, 30); ctx.bezierCurveTo(-40, 10, -30, -48, 0, -48); ctx.closePath(); }, "#fff6e6", "#e6d2ae", 14, 6);
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.ellipse(-12, -18, 5, 10, 0.3, 0, TAU);
    ctx.fill();
  } else if (hd.item === "note") {
    ctx.rotate(ang - 0.3);
    setLocalLight(ang - 0.3);
    cel(ctx, () => { ctx.rect(-8, -26, 108, 54); }, "#a9e2a0", "#7fc276", 10, 5);
    ctx.strokeStyle = "#3c7a40";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, -19, 92, 40);
    ctx.fillStyle = "#245c2a";
    ctx.font = '800 30px "Baloo Da 2","Noto Sans Bengali",sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("১০ ৳", 46, 3);
  }
  ctx.restore();
  setLocalLight(0);
}

function sleeveFrac(d: CharDef) {
  return d.look.top === "tee" ? 0.62 : d.look.top === "shirt" ? 0.82 : d.look.top === "kurta" ? 1.4 : 0;
}

function drawArm(ctx: Ctx, fr: ActorFrame, i: number) {
  const { def: d, J } = fr;
  const b = d.b;
  const c = d.c;
  const sh = J.sh[i];
  const el = J.elb[i];
  const wr = J.wr[i];
  const s = i === 0 ? -1 : 1;
  const sf = sleeveFrac(d);
  // upper arm skin
  cel(ctx, () => capsule(ctx, sh[0], sh[1], el[0], el[1], b.armR * 1.05, b.armR * 0.92), c.skin, c.skinSh, b.armR * 0.45, 5.5);
  // forearm
  cel(ctx, () => capsule(ctx, el[0], el[1], wr[0], wr[1], b.armR * 0.92, b.armR * 0.72), c.skin, c.skinSh, b.armR * 0.4, 5.5);
  if (sf > 0) {
    const f1 = Math.min(1, sf);
    const ex = sh[0] + (el[0] - sh[0]) * f1;
    const ey = sh[1] + (el[1] - sh[1]) * f1;
    if (sf > 1) {
      const f2 = sf - 1;
      const wx = el[0] + (wr[0] - el[0]) * f2;
      const wy = el[1] + (wr[1] - el[1]) * f2;
      cel(ctx, () => capsule(ctx, el[0], el[1], wx, wy, b.armR * 1.0, b.armR * 0.9), c.top, c.topSh, b.armR * 0.45, 5.5);
    }
    cel(ctx, () => capsule(ctx, sh[0], sh[1], ex, ey, b.armR * 1.28, b.armR * 1.18), c.top, c.topSh, b.armR * 0.5, 5.5);
  } else {
    cel(ctx, () => ell(ctx, sh[0], sh[1] + 2, b.armR * 1.1, b.armR * 1.1), c.skin, c.skinSh, 6, 0);
  }
  if (d.look.gamcha && i === 1) {
    // gamcha knot band on the shoulder handled in torso
  }
  const ang = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
  const handC: V2 = [wr[0] + Math.cos(ang) * b.hand * 0.35, wr[1] + Math.sin(ang) * b.hand * 0.35];
  const mine = fr.holds.filter((hd) => (hd.hand === "L" ? 0 : 1) === i);
  // the egg sits IN the grip: draw it first so the fingers wrap over it
  for (const hd of mine)
    if (hd.item === "egg") drawItem(ctx, hd, handC[0] + Math.cos(ang) * b.hand * 0.8, handC[1] + Math.sin(ang) * b.hand * 0.8 - 14 - 26 * (hd.sc ?? 1), ang, fr.t);
  drawHand(ctx, d, handC[0], handC[1], ang, J.style[i], s, null);
  for (const hd of mine)
    if (hd.item !== "egg") drawItem(ctx, hd, handC[0] + Math.cos(ang) * b.hand * 1.0, handC[1] + Math.sin(ang) * b.hand * 1.0, ang, fr.t);
}

function drawLeg(ctx: Ctx, fr: ActorFrame, i: number) {
  const { def: d, J } = fr;
  const b = d.b;
  const c = d.c;
  const hip = J.hip[i];
  const kn = J.knee[i];
  const an = J.ank[i];
  const lungi = d.look.lower === "lungi" || d.look.lower === "skirt";
  const pc = lungi ? c.skin : c.lower;
  const ps = lungi ? c.skinSh : c.lowerSh;
  // shoe (drawn first so the cuff overlaps)
  const dir = J.dir;
  const pitch = J.toe[i] * dir;
  ctx.save();
  ctx.translate(an[0], an[1]);
  ctx.rotate(pitch);
  setLocalLight(pitch);
  const fl = b.foot;
  const fx0 = dir * fl * 0.2;
  cel(ctx, () => {
    ctx.moveTo(fx0 - dir * fl * 0.28, -14);
    ctx.lineTo(fx0 + dir * fl * 0.26, -16);
    ctx.quadraticCurveTo(fx0 + dir * fl * 0.88, -16, fx0 + dir * fl * 0.82, 8);
    ctx.lineTo(fx0 - dir * fl * 0.32, 20);
    ctx.quadraticCurveTo(fx0 - dir * fl * 0.42, 4, fx0 - dir * fl * 0.28, -14);
    ctx.closePath();
  }, c.shoe, c.shoeSh, 9, 5.5);
  // sole
  if (!STYLE.sil) {
    ctx.fillStyle = d.id === "rakib" || d.id === "student" ? "#d84a3a" : "#2b1d16";
    ctx.beginPath();
    ctx.moveTo(fx0 - dir * fl * 0.32, 13);
    ctx.lineTo(fx0 + dir * fl * 0.82, 4);
    ctx.lineTo(fx0 + dir * fl * 0.82, 9);
    ctx.lineTo(fx0 - dir * fl * 0.32, 21);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  setLocalLight(0);
  const r = b.legR;
  cel(ctx, () => capsule(ctx, kn[0], kn[1], an[0], an[1] - 6, r * 0.95, r * (lungi ? 0.62 : 0.78)), pc, ps, r * 0.5, 5.5);
  cel(ctx, () => capsule(ctx, hip[0], hip[1], kn[0], kn[1], r * 1.18, r * 0.98), pc, ps, r * 0.55, 5.5);
  if (!lungi) {
    // cuff + seam
    const cu: V2 = [an[0] + (kn[0] - an[0]) * 0.12, an[1] + (kn[1] - an[1]) * 0.12 - 4];
    cel(ctx, () => capsule(ctx, cu[0], cu[1], an[0], an[1] - 6, r * 0.84, r * 0.8), c.lowerSh, null, 0, 5);
    line(ctx, [[hip[0] + (kn[0] - hip[0]) * 0.2, hip[1] + (kn[1] - hip[1]) * 0.2], [kn[0] + (an[0] - kn[0]) * 0.6, kn[1] + (an[1] - kn[1]) * 0.6]], 2, c.lower2);
  }
}

function drawLungi(ctx: Ctx, fr: ActorFrame) {
  const { def: d, J } = fr;
  const b = d.b;
  const c = d.c;
  const pel = J.pel;
  const hemY = Math.max(J.ank[0][1], J.ank[1][1]) - b.shin * (d.look.lower === "skirt" ? 0.42 : 0.4);
  const mid = (J.ank[0][0] + J.ank[1][0]) / 2;
  const kneeMid = (J.knee[0][0] + J.knee[1][0]) / 2;
  const hw = b.hipW / 2 + 8;
  const flare = 26 + J.wL * 8;
  const wave = Math.sin(fr.t * 1.7 + fr.tl.seed) * 2 + J.wL * Math.sin(fr.t * 9) * 3;
  const kx = (kneeMid - pel[0]) * 0.5;
  const topY = pel[1] - 22;
  const pts: number[][] = [
    [pel[0] - hw, topY],
    [pel[0] + hw, topY],
    [pel[0] + hw + 10 + kx * 0.5 + J.bag * 0, pel[1] + (hemY - pel[1]) * 0.5],
    [mid + hw + flare + kx, hemY + wave],
    [mid - hw - flare + kx, hemY - wave],
    [pel[0] - hw - 10 + kx * 0.5, pel[1] + (hemY - pel[1]) * 0.5],
  ];
  const p = () => {
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.quadraticCurveTo(pts[2][0] + 6, pts[2][1], pts[3][0], pts[3][1]);
    ctx.quadraticCurveTo(mid + kx, hemY + 16 + wave, pts[4][0], pts[4][1]);
    ctx.quadraticCurveTo(pts[5][0] - 6, pts[5][1], pts[0][0], pts[0][1]);
    ctx.closePath();
  };
  cel(ctx, p, c.lower, c.lowerSh, 22, 6.5);
  if (!STYLE.sil) {
    ctx.save();
    ctx.beginPath();
    p();
    ctx.clip();
    ctx.strokeStyle = c.lower2;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 3.5;
    const step = 34;
    for (let x = pts[4][0] - 40; x < pts[3][0] + 40; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + (x - pel[0]) * 0.1, topY);
      ctx.lineTo(x + (x - mid) * 0.35 + kx, hemY + 30);
      ctx.stroke();
    }
    for (let y = topY + 28; y < hemY + 30; y += 34) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0] - 40, y);
      ctx.lineTo(pts[3][0] + 40, y + wave);
      ctx.stroke();
    }
    ctx.restore();
    // hem band
    ctx.beginPath();
    ctx.moveTo(pts[4][0] + 6, hemY - 14 - wave);
    ctx.quadraticCurveTo(mid + kx, hemY + 4 + wave, pts[3][0] - 6, hemY - 14 + wave);
    ctx.lineWidth = 8;
    ctx.strokeStyle = c.lowerSh;
    ctx.stroke();
    // waist knot
    cel(ctx, () => ell(ctx, pel[0] + 6, topY + 2, 36 + b.belly * 0.2, 16), c.lowerSh, c.lower, 6, 5);
  }
}

function drawTorso(ctx: Ctx, fr: ActorFrame) {
  const { def: d, J } = fr;
  const b = d.b;
  const c = d.c;
  const [shL, shR] = J.sh;
  const pel = J.pel;
  const S = J.S;
  const wHalf = (b.hipW / 2 + 12) * (1 - 0.22 * Math.abs(J.turn)) + b.belly * 0.3;
  const bel = b.belly * (1 + J.breath * 0.025);
  const rot = J.lean;
  const wL: V2 = [pel[0] - wHalf + Math.cos(rot) * 0, pel[1] + 6];
  const wR: V2 = [pel[0] + wHalf, pel[1] + 6];
  const tunic = d.look.top === "kurta";
  const bottomY = tunic ? pel[1] + b.thigh * 0.95 : pel[1] + 10;
  const flare = tunic ? 26 : 0;
  const mY = (S[1] + pel[1]) / 2;
  const tp = () => {
    ctx.moveTo(shL[0] - 12, shL[1] + 6);
    ctx.quadraticCurveTo(S[0], S[1] - 14, shR[0] + 12, shR[1] + 6);
    ctx.bezierCurveTo(shR[0] + 14 + bel * 0.6, mY - 10, wR[0] + bel, mY + 40, wR[0] + bel * 0.7 + flare, bottomY);
    ctx.quadraticCurveTo(pel[0], bottomY + 14, wL[0] - bel * 0.7 - flare, bottomY);
    ctx.bezierCurveTo(wL[0] - bel, mY + 40, shL[0] - 14 - bel * 0.6, mY - 10, shL[0] - 12, shL[1] + 6);
    ctx.closePath();
  };
  // neck first
  const nk: V2 = [S[0] + (J.head[0] - S[0]) * 0.35, S[1] + (J.head[1] - S[1]) * 0.35];
  cel(ctx, () => capsule(ctx, S[0], S[1] - 4, nk[0], nk[1], b.hrx * 0.24, b.hrx * 0.22), c.skin, c.skinSh, 10, 5.5);
  if (d.look.backpack) cel(ctx, () => { ctx.roundRect(S[0] - 70 - J.dir * 14, S[1] + 4, 140, b.torso * 0.85, 22); }, "#e84a4a", "#b83030", 14, 5.5);
  cel(ctx, tp, c.top, c.topSh, 26, 6.5);
  if (STYLE.sil) return;
  ctx.save();
  ctx.beginPath();
  tp();
  ctx.clip();
  const th = d.look.top;
  if (th === "tee") {
    // chest stripe + round collar
    ctx.fillStyle = c.top2;
    ctx.beginPath();
    ctx.moveTo(shL[0] - 20, S[1] + 62);
    ctx.lineTo(shR[0] + 20, S[1] + 62 + (shR[1] - shL[1]));
    ctx.lineTo(shR[0] + 20, S[1] + 88 + (shR[1] - shL[1]));
    ctx.lineTo(shL[0] - 20, S[1] + 88);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = STYLE.ol;
    ctx.stroke();
  } else if (th === "shirt") {
    line(ctx, [[S[0], S[1] + 20], [(S[0] + pel[0]) / 2 + 2, pel[1]]], 3.5, STYLE.ol);
    for (let k = 0; k < 4; k++) {
      const yy = S[1] + 50 + k * 42;
      ctx.beginPath();
      ctx.arc(S[0] + 1 + (pel[0] - S[0]) * ((yy - S[1]) / (pel[1] - S[1])), yy, 4.5, 0, TAU);
      ctx.fillStyle = "#fff4d6";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = STYLE.ol;
      ctx.stroke();
    }
    ctx.lineWidth = 4;
    ctx.strokeStyle = STYLE.ol;
    ctx.strokeRect(S[0] + 26, S[1] + 40, 38, 40);
  } else if (th === "vest") {
    for (let k = 0; k < 8; k++) line(ctx, [[shL[0], S[1] + 70 + k * 18], [shR[0], S[1] + 70 + k * 18 + (shR[1] - shL[1])]], 2, "rgba(120,110,90,0.35)");
  } else if (th === "kurta") {
    line(ctx, [[S[0], S[1] + 16], [S[0] + 2, S[1] + 70]], 4, STYLE.ol);
    ctx.fillStyle = c.top2;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(shL[0] - 20, bottomY - 20, 400, 14);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // neckline / collar over the clip
  if (th === "tee" || th === "kurta") {
    ctx.beginPath();
    ctx.moveTo(S[0] - b.hrx * 0.26, S[1] - 6);
    ctx.quadraticCurveTo(S[0], S[1] + 34, S[0] + b.hrx * 0.26, S[1] - 6);
    ctx.lineWidth = 6;
    ctx.strokeStyle = STYLE.ol;
    ctx.stroke();
    ctx.fillStyle = c.skin;
    ctx.fill();
  } else if (th === "vest") {
    cel(ctx, () => { ctx.moveTo(S[0] - 40, S[1] - 6); ctx.quadraticCurveTo(S[0], S[1] + 76, S[0] + 40, S[1] - 6); ctx.closePath(); }, c.skin, c.skinSh, 7, 5);
    // chest hair hint
    for (let k = -1; k <= 1; k++) line(ctx, [[S[0] + k * 12, S[1] + 22], [S[0] + k * 12 + 4, S[1] + 32]], 2.5, c.hairSh);
  } else if (th === "shirt") {
    cel(ctx, () => poly(ctx, [[S[0] - 6, S[1] - 8], [S[0] - 40, S[1] - 2], [S[0] - 20, S[1] + 28]]), c.topSh, c.top, 4, 4.5);
    cel(ctx, () => poly(ctx, [[S[0] + 6, S[1] - 8], [S[0] + 40, S[1] - 2], [S[0] + 20, S[1] + 28]]), c.topSh, c.top, 4, 4.5);
  }
  if (d.look.gamcha) {
    // checkered gamcha towel over the shoulder, swinging with the body
    const sw = J.bag * 30;
    const gx = shR[0] - 4;
    const gy = shR[1] - 4;
    const gp = () => {
      ctx.moveTo(gx - 18, gy - 4);
      ctx.lineTo(gx + 26, gy + 4);
      ctx.lineTo(gx + 40 + sw, gy + 150);
      ctx.lineTo(gx - 6 + sw, gy + 160);
      ctx.closePath();
    };
    cel(ctx, gp, "#fff1f1", "#e2c4c4", 10, 5);
    ctx.save();
    ctx.beginPath();
    gp();
    ctx.clip();
    ctx.strokeStyle = c.top2;
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.85;
    for (let k = 0; k < 7; k++) {
      ctx.beginPath();
      ctx.moveTo(gx - 30, gy + k * 24);
      ctx.lineTo(gx + 60 + sw, gy + k * 24 + 8);
      ctx.stroke();
    }
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(gx - 10 + k * 14, gy - 10);
      ctx.lineTo(gx - 0 + k * 14 + sw, gy + 170);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawBag(ctx: Ctx, fr: ActorFrame) {
  const { def: d, J } = fr;
  const side = -1;
  const piv: V2 = [J.hip[0][0] + side * 14, J.hip[0][1] - 24];
  // strap across chest
  line(ctx, [[J.sh[1][0] - 8, J.sh[1][1] + 4], [J.S[0], J.S[1] + 80], [piv[0] + 4, piv[1]]], 7, "#7a5a2c");
  ctx.save();
  ctx.translate(piv[0], piv[1]);
  ctx.rotate(J.bag);
  setLocalLight(J.bag);
  cel(ctx, () => { ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(42, 92); ctx.quadraticCurveTo(0, 104, -42, 92); ctx.closePath(); }, "#d9b46a", "#b48a42", 14, 5.5);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(42, 92); ctx.quadraticCurveTo(0, 104, -42, 92); ctx.closePath();
  ctx.clip();
  ctx.strokeStyle = "rgba(110,80,30,0.45)";
  ctx.lineWidth = 3;
  for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 18, 0); ctx.lineTo(k * 20, 100); ctx.stroke(); }
  ctx.restore();
  // flap + egg peeking out
  cel(ctx, () => { ctx.moveTo(-36, 0); ctx.lineTo(36, 0); ctx.lineTo(30, 26); ctx.lineTo(-30, 26); ctx.closePath(); }, "#c9a15b", "#a37d3c", 8, 5);
  ctx.restore();
  setLocalLight(0);
  void d;
}

export function drawActor(ctx: Ctx, fr: ActorFrame) {
  const { def: d, J } = fr;
  const tl = fr.tl;
  const sc = tl.scale ?? 1;
  const squash = J.sq;
  ctx.save();
  // uniform scale about ground point, plus tiny squash & stretch
  ctx.translate(J.rx, J.ry);
  ctx.scale(sc * (1 + squash * 0.5), sc * (1 - squash));
  ctx.translate(-J.rx, -J.ry);
  const turned = Math.abs(J.turn) > 0.3;
  const farArm = J.turn > 0 ? 1 : 0; // arm on the facing side is the far arm
  const farLeg = J.turn > 0 ? 1 : 0;
  const lungi = d.look.lower === "lungi" || d.look.lower === "skirt";
  // contact shadow handled by drawActorShadow
  if (turned) drawArm(ctx, fr, farArm);
  drawLeg(ctx, fr, farLeg);
  drawLeg(ctx, fr, 1 - farLeg);
  if (lungi) drawLungi(ctx, fr);
  drawTorso(ctx, fr);
  if (d.look.bag) drawBag(ctx, fr);
  const overHead: boolean[] = [false, false];
  for (let i = 0; i < 2; i++) overHead[i] = J.wr[i][1] < J.S[1] - 70 && Math.abs(J.wr[i][0] - J.head[0]) < d.b.hrx * 1.1;
  if (turned) {
    if (!overHead[1 - farArm]) drawArm(ctx, fr, 1 - farArm);
  } else {
    for (let i = 0; i < 2; i++) if (!overHead[i]) drawArm(ctx, fr, i);
  }
  drawHead(ctx, d, {
    x: J.head[0], y: J.head[1], rot: J.headRot, turn: J.turn * 0.85 + trk(tl.tr.faceTurn, fr.t, 0), pitch: J.pitch,
    F: fr.face, blink: fr.blink, t: fr.t, lag: fr.lag, back: false, mouth: fr.mouth, amp: fr.amp, chew: fr.chew, seed: tl.seed,
  });
  for (let i = 0; i < 2; i++) if (overHead[i]) drawArm(ctx, fr, i);
  ctx.restore();
}

/** a plain pose for character sheets (front / side / back) */
export function drawActorStatic(ctx: Ctx, fr: ActorFrame, back: boolean) {
  if (!back) {
    drawActor(ctx, fr);
    return;
  }
  const { def: d, J } = fr;
  ctx.save();
  const lungi = d.look.lower === "lungi" || d.look.lower === "skirt";
  drawLeg(ctx, fr, 0);
  drawLeg(ctx, fr, 1);
  if (lungi) drawLungi(ctx, fr);
  drawTorso(ctx, fr);
  if (d.look.bag) drawBag(ctx, fr);
  drawArm(ctx, fr, 0);
  drawArm(ctx, fr, 1);
  drawHead(ctx, d, {
    x: J.head[0], y: J.head[1], rot: J.headRot, turn: 0, pitch: 0, F: fr.face, blink: 0, t: fr.t, lag: [0, 0], back: true, mouth: null, amp: 0, chew: 0, seed: 0,
  });
  ctx.restore();
}

/** cast shadow (flat silhouette projected on the ground from the ONE sun) + cel contact shadows */
export function drawActorShadow(ctx: Ctx, fr: ActorFrame, kx = 0.62, ky = 0.2) {
  const { J, def: d } = fr;
  const sc = fr.tl.scale ?? 1;
  const jump = clamp(-Math.min(J.pel[1] - (J.ry - (d.b.thigh + d.b.shin + 10)), 0) / 200, 0, 1);
  // contact shadows
  for (let i = 0; i < 2; i++) {
    const a = J.ank[i];
    const lf = J.lift[i];
    ctx.fillStyle = lf > 0.5 ? "#b08d58" : CONTACT;
    ctx.beginPath();
    const rr = d.b.foot * 0.62 * sc * (1 - 0.35 * lf);
    ctx.ellipse(a[0] + J.dir * 8, J.ry + 2, rr, 9 * sc * (1 - 0.3 * lf), 0, 0, TAU);
    ctx.fill();
  }
  STYLE.sil = true;
  ctx.save();
  ctx.translate(J.rx, J.ry);
  ctx.transform(1, 0, -kx * (1 + jump * 0.1), ky * (1 - jump * 0.3), 0, 0);
  ctx.scale(sc, sc);
  ctx.translate(-J.rx, -J.ry);
  const lungi = d.look.lower === "lungi" || d.look.lower === "skirt";
  drawLeg(ctx, fr, 0);
  drawLeg(ctx, fr, 1);
  if (lungi) drawLungi(ctx, fr);
  drawTorso(ctx, fr);
  drawArm(ctx, fr, 0);
  drawArm(ctx, fr, 1);
  drawHead(ctx, d, {
    x: J.head[0], y: J.head[1], rot: J.headRot, turn: 0, pitch: 0, F: fr.face, blink: 0, t: fr.t, lag: [0, 0], back: true, mouth: null, amp: 0, chew: 0, seed: 0,
  });
  ctx.restore();
  STYLE.sil = false;
}

export function makeTL(def: CharDef, seed: number, x0 = 0): ActorTL {
  return {
    id: def.id, def, x: [[0, x0]], turn: [[0, 0.3]], gaits: [], tr: {}, armL: emptyArm(), armR: emptyArm(), emo: [{ t: 0, e: "neutral" }],
    gx: [], gy: [], blinks: [], lines: [], holds: [], chew: [], seed,
  };
}
