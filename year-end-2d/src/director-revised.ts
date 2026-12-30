import { clamp, frac, hash, lerp, mix, noise, smooth, tr, Key } from './util';
import { Env, Face, Foot, HAND, HandShape, HandT, NEUTRAL, Pose, basePose, faceOf, mixFace } from './rig';
import { FLOOR_Y, WorldState, drawCup, gust, ring } from './world';
import { BEAT, BEAT0, DUR, SEGS, Seg, mouthAt } from './script-revised';

// =====================================================================
//  DIRECTOR — every shot, pose, expression, camera move and world event
//  is a pure function of time t (seconds).  Scrub-safe, loop-safe.
// =====================================================================

export const FLASH_T = [3.2, 12.0, 24.0];
export const THUNDER_T = FLASH_T.map((x) => x + 0.7);
export const SCRATCH = 17.0;
export const SNAP = BEAT0;
const SLAM = 2.3;
const BANG = 29.85;
const CUP_TABLE = { x: 815, y: 1215 };

// ---------------------------------------------------------------- motion
interface Prof { t0: number; a: number; T: number; d: number; vc: number }
const WALK: Prof = { t0: 0.45, a: 0.6, T: 2.95, d: 0.9, vc: 470 / 2.2 };
const RUN: Prof = { t0: 29.4, a: 0.4, T: 4, d: 0.01, vc: 1100 };
function prof(t: number, p: Prof): number {
  const s = clamp(t - p.t0, 0, p.T);
  if (s <= 0) return 0;
  if (s < p.a) return (p.vc * s * s) / (2 * p.a);
  const mid = p.T - p.d;
  if (s < mid) return (p.vc * p.a) / 2 + p.vc * (s - p.a);
  const base = (p.vc * p.a) / 2 + p.vc * (mid - p.a);
  const u = s - mid;
  return base + p.vc * u - (p.vc * u * u) / (2 * p.d);
}
const X0 = 130;
const X1 = X0 + 470;
export const rootX = (t: number) => (t < 29.4 ? X0 + prof(t, WALK) : X1 - prof(t, RUN));
const speedAt = (t: number) => Math.abs(rootX(t + 0.004) - rootX(t - 0.004)) / 0.008;

const WALK_G = { A: 60, duty: 0.64, lift: 24 };
const RUN_G = { A: 80, duty: 0.36, lift: 78 };
const Dwalk = (2 * WALK_G.A) / WALK_G.duty;
const Drun = (2 * RUN_G.A) / RUN_G.duty;

function footCycle(ph: number, A: number, duty: number, lift: number): Foot {
  ph = frac(ph);
  if (ph < duty) {
    const u = ph / duty;
    return { x: A - 2 * A * u, y: 0, r: lerp(0.35, -0.45, u * 0.55 + u * u * 0.45) };
  }
  const u = (ph - duty) / (1 - duty);
  const e = smooth(u);
  return { x: -A + 2 * A * e, y: lift * Math.sin(Math.PI * u) * (0.6 + 0.4 * Math.sin(Math.PI * u)), r: lerp(-0.45, 0.35, e) };
}

// footstep events (for audio + dust): [time, x, run?]
export const STEPS: { t: number; x: number; run: boolean }[] = (() => {
  const out: { t: number; x: number; run: boolean }[] = [];
  const scan = (t0: number, t1: number, D: number, dist: (t: number) => number, run: boolean) => {
    let last = 0;
    for (let t = t0; t < t1; t += 1 / 240) {
      const k = Math.floor((dist(t) / D) * 2 + 1e-6);
      if (k > last) { out.push({ t, x: rootX(t), run }); last = k; }
    }
  };
  scan(WALK.t0, 3.45, Dwalk, (t) => prof(t, WALK), false);
  scan(RUN.t0, 30.6, Drun, (t) => prof(t, RUN), true);
  return out;
})();

// ---------------------------------------------------------------- fan
const FAN_DT = 1 / 240;
const fanTable: number[] = [];
const fanW = (t: number) => {
  if (t < SCRATCH) return 9.5;
  const w17 = 9.5 * Math.exp(-(SNAP - SCRATCH) / 0.45);
  if (t < SNAP) return 9.5 * Math.exp(-(t - SCRATCH) / 0.45);
  return lerp(w17, 9.5, smooth((t - SNAP) / 1.4));
};
(() => { let a = 0; for (let t = 0; t <= DUR + 1; t += FAN_DT) { fanTable.push(a); a += fanW(t) * FAN_DT; } })();
const fanAngle = (t: number) => fanTable[Math.min(fanTable.length - 1, Math.max(0, Math.floor(t / FAN_DT)))] ?? 0;

// ---------------------------------------------------------------- blinks
const BLINKS: number[] = (() => {
  const out: number[] = []; let t = 0.9; let k = 0;
  while (t < DUR) { out.push(t); t += 2.1 + hash(k++ * 3.7) * 1.9; }
  // emotional-beat blinks: after shock lines, before decisions, holding tears, on impact
  out.push(4.7, 6.3, 8.7, 12.75, 13.55, 16.55, 16.85, 17.05, 18.05, 21.7, 23.45, 25.0, 26.0, 27.65, 29.15);
  return out.sort((a, b) => a - b);
})();
function blinkAmt(t: number): number {
  let m = 0;
  for (const b of BLINKS) {
    const d = t - b;
    if (d < -0.01 || d > 0.16) continue;
    const v = d < 0.05 ? d / 0.05 : 1 - (d - 0.05) / 0.11;
    m = Math.max(m, clamp(v));
  }
  return m;
}

// ---------------------------------------------------------------- expression
type EK = [number, string, number, number?];
const EXPR: EK[] = [
  [0.0, 'tired', 0.7],
  [1.1, 'sad', 0.75, 0.6],
  [3.5, 'sad', 0.9, 0.5],
  [4.7, 'guilt', 0.85, 0.35],
  [5.9, 'sad', 1.0, 0.5],
  [6.3, 'hold', 0.8, 0.3],
  [7.5, 'grief', 0.55, 0.6],
  [8.7, 'grief', 0.8, 0.5],
  [9.9, 'guilt', 0.95, 0.4],
  [11.0, 'grief', 0.9, 0.6],
  [12.7, 'grief', 1.0, 0.35],
  [13.5, 'hold', 1.0, 0.45],
  [14.8, 'gentle', 0.9, 0.7],
  [16.3, 'hold', 1.0, 0.4],
  [16.95, 'hold', 1.0, 0.2],
  [17.02, 'shock', 0.4, 0.04],      // the record scratch: real feeling flashes
  [17.22, 'guilt', 0.5, 0.15],
  [17.38, 'plan', 0.65, 0.2],     // slow grin forming in the dark
  [17.58, 'plan', 1.0, 0.2],
  [17.66, 'smug', 1.0, 0.07],     // shades land, savage mode
  [18.05, 'savage', 0.9, 0.2],
  [19.2, 'smug', 1.0, 0.3],
  [21.7, 'savage', 1.0, 0.25],
  [23.4, 'smug', 0.9, 0.2],
  [23.6, 'savage', 1.0, 0.15],
  [24.8, 'smug', 0.9, 0.3],
  [25.6, 'sip', 1.0, 0.35],
  [26.0, 'laugh', 0.35, 0.2],
  [27.6, 'savage', 0.8, 0.25],
  [28.95, 'laugh', 0.75, 0.2],
  [29.45, 'strain', 0.55, 0.25],
];
function exprFace(t: number): Face {
  const f = (k: EK) => faceOf(k[1], k[2]);
  if (t <= EXPR[0][0]) return f(EXPR[0]);
  let i = 0;
  while (i < EXPR.length && EXPR[i][0] <= t) i++;
  if (i >= EXPR.length) return f(EXPR[EXPR.length - 1]);
  const a = f(EXPR[i - 1]); const b = f(EXPR[i]);
  const tr_ = EXPR[i][3] ?? 0.35;
  const u = smooth((t - (EXPR[i][0] - tr_)) / tr_);
  return mixFace(a, b, u);
}

const lookX: Key[] = [[0, 0.5], [1.2, 0.3], [3.4, 0], [4.5, -0.5], [5.3, -0.6], [5.9, 0], [7.4, -0.3], [8.6, 0.35], [9.7, -0.5], [10.9, 0], [12.5, 0.5], [13.4, 0], [16.9, 0], [17.3, 0.2], [17.6, 0]];
const lookY: Key[] = [[0, 0.3], [3.9, 0.5], [5.6, 0.6], [6.4, 0.15], [7.5, 0.5], [9.4, 0.7], [12.5, 0.5], [13.6, 0], [16.6, 0], [17.1, 0.05], [17.6, 0], [20, 0], [25, 0.1], [26, -0.05]];

// ---------------------------------------------------------------- hands
const mixShape = (a: HandShape, b: HandShape, k: number): HandShape => ({
  curl: lerp(a.curl, b.curl, k), spread: lerp(a.spread, b.spread, k), thumb: lerp(a.thumb, b.thumb, k),
  point: lerp(a.point ?? 0, b.point ?? 0, k),
});
const mixH = (a: HandT, b: HandT, k: number): HandT => {
  if (k <= 0) return a;
  const aK = a.absK ?? 0; const bK = b.absK ?? 0;
  const den = aK * (1 - k) + bK * k;
  const ax = den > 1e-4 ? ((a.ax ?? 0) * aK * (1 - k) + (b.ax ?? 0) * bK * k) / den : 0;
  const ay = den > 1e-4 ? ((a.ay ?? 0) * aK * (1 - k) + (b.ay ?? 0) * bK * k) / den : 0;
  return {
    x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), shape: mixShape(a.shape, b.shape, k), rot: lerp(a.rot ?? 0, b.rot ?? 0, k),
    ax, ay, absK: lerp(aK, bK, k),
  };
};
const win = (t: number, a: number, b: number, e = 0.2, e2 = e) => smooth((t - a) / e) * (1 - smooth((t - (b - e2)) / e2));
const H = (x: number, y: number, shape: HandShape, rot = 0): HandT => ({ x, y, shape, rot });

// ---------------------------------------------------------------- the frame
export interface Overlay {
  paper: { x: number; y: number; s: number; rot: number; a: number } | null;
  beep: number; cta: number; burst: number; speed: number; flashWhite: number; vignette: number;
  dust: { x: number; y: number; age: number; run: boolean }[];
}
export interface Frame {
  t: number; visible: boolean; pose: Pose; face: Face; env: Env; world: WorldState;
  cam: { cx: number; cy: number; z: number; sx: number; sy: number };
  overlay: Overlay; seg: Seg | null; shadowK: number;
}

const COLD = '#aab9ec'; const DARK = '#4e5b98'; const NEON = '#d8c0ff';

export function worldAt(t: number): WorldState {
  const bp = (t - BEAT0) / BEAT;
  const neonOn = t >= SNAP;
  const flick = t < SNAP + 0.25 ? (Math.sin(t * 90) > 0 ? 1 : 0.35) : 1;
  const power = t < SCRATCH ? 1 : t < SNAP ? 0 : clamp((t - SNAP) / 0.02) * (t < SNAP + 0.25 ? flick : 1);
  const neon = neonOn ? flick * (hash(Math.floor(t * 30)) > 0.97 && t > 20 ? 0.6 : 1) : 0;
  const mulA = t < SCRATCH ? COLD : t < SNAP ? DARK : NEON;
  const mul = t < SCRATCH ? COLD : t < SNAP ? mix(COLD, DARK, smooth((t - SCRATCH) / 0.06)) : mix(DARK, NEON, smooth((t - SNAP) / 0.07));
  void mulA;
  const fl = (() => { let m = 0; for (const f of FLASH_T) { const d = t - f; if (d > 0) m = Math.max(m, Math.exp(-d * 20), 0.75 * (d > 0.18 ? Math.exp(-(d - 0.18) * 22) : 0)); } return m; })();
  // door
  let door = 0;
  if (t < 0.12) door = 0;
  else if (t < 0.75) door = tr(t, [[0.12, 0], [0.55, 1.45], [0.75, 1.38]]);
  else if (t < 2.05) door = 1.38 + Math.sin(t * 2) * 0.012;
  else if (t < SLAM) { const u = (t - 2.05) / (SLAM - 2.05); door = 1.38 * (1 - u * u); }
  else if (t < BANG) door = tr(t, [[SLAM, 0], [SLAM + 0.05, 0.14], [SLAM + 0.11, 0]]);
  else door = tr(t, [[BANG, 0], [BANG + 0.16, 1.52], [BANG + 0.3, 1.38]]);
  const cupHeld = t >= 25.12 && t < 29.12;
  const swingEv = [[SLAM, 0.1], [THUNDER_T[0], 0.025], [THUNDER_T[1], 0.03], [SCRATCH, 0.07], [THUNDER_T[2], 0.03], [BANG, 0.06]];
  const picEv = [[SLAM, 0.07], [SCRATCH, 0.05], [BANG, 0.05], [THUNDER_T[1], 0.02]];
  const shEv = [[SLAM, 1], [THUNDER_T[0], 0.5], [THUNDER_T[1], 0.5], [SCRATCH, 1], [THUNDER_T[2], 0.5], [BANG, 0.8]];
  const camX = t < 3.5 ? tr(t, [[0, -70], [3.5, 0]]) : tr(t, [[29.4, 0], [30.4, -90]]);
  const catArch = tr(t, [[SCRATCH, 0], [SCRATCH + 0.05, 1], [SCRATCH + 0.9, 1], [SCRATCH + 1.6, 0]]);
  return {
    t, mul, power, neon, beat: t >= BEAT0 ? Math.exp(-5 * frac(bp)) : 0, beatN: Math.max(0, bp), flash: fl,
    door, swing: ring(t, swingEv, 3.4, 2.4) + 0.012 * Math.sin(t * 0.9), picSwing: ring(t, picEv, 6.5, 1.1),
    shelfShake: ring(t, shEv, 22, 0.42), fan: fanAngle(t), fanSpeed: fanW(t), camX, wind: gust(t),
    cup: { x: CUP_TABLE.x, y: CUP_TABLE.y, held: cupHeld, tilt: 0 },
    cat: { arch: catArch, bob: t >= SNAP ? Math.sin(bp * Math.PI * 2) : 0, look: t < 17 ? -0.6 + 0.2 * noise(t * 0.4) : -0.2 },
    phone: win(t, 10.0, 10.7, 0.03) + win(t, 20.5, 21.2, 0.03),
    heat: cupHeld || t < 29.2 ? 1 : 0.6,
    rumble: 0,
  };
}

const shake = (t: number): [number, number] => {
  let s = 0;
  const ev: [number, number, number][] = [[SCRATCH, 0.35, 16], [SNAP, 0.25, 12], [SLAM, 0.15, 4], [THUNDER_T[0], 0.4, 4], [THUNDER_T[1], 0.4, 4], [THUNDER_T[2], 0.4, 4], [BANG, 0.3, 11]];
  for (const [t0, d, a] of ev) if (t > t0 && t < t0 + d) s += a * (1 - (t - t0) / d);
  return [Math.sin(t * 130) * s, Math.cos(t * 111) * s * 0.8];
};

export function frameAt(tt: number): Frame {
  const t = clamp(tt, 0, DUR);
  const world = worldAt(t);
  const p = basePose();
  const bp = (t - BEAT0) / BEAT;
  const dW = smooth((t - BEAT0) / 0.1) * (1 - smooth((t - 28.95) / 0.25));
  const dip = 0.5 + 0.5 * Math.cos(Math.PI * 2 * bp);

  // ---------- facing / view
  p.facing = t >= 29.2 ? -1 : 1;
  const view = tr(t, [[0, 1], [3.0, 1], [3.95, 0], [SCRATCH, 0], [SCRATCH + 0.02, 0.3], [28.9, 0.3], [29.2, 0], [29.2001, 0], [29.5, 1]]);
  p.view = view;
  p.x = rootX(t);
  const sp = speedAt(t);
  const gW = smooth(sp / 55);
  const running = t >= 29.4;
  const G = running ? RUN_G : WALK_G;
  const D = running ? Drun : Dwalk;
  const dist = running ? prof(t, RUN) : prof(t, WALK);
  const gph = dist / D;

  // ---------- body (spine, head, breathing)
  const sad = 1 - smooth((t - 17.0) / 0.2);
  const br = Math.sin(t * 2.0);
  p.breath = br * (1 + 0.8 * win(t, 5.4, 7.0, 0.4) + 0.5 * win(t, 16.2, 16.95, 0.4));
  p.pelvisX = Math.sin(t * 0.75) * 7 * (1 - gW) * (1 - dW);
  p.sway = Math.sin(t * 0.75 + 0.6) * 0.03 * (1 - view) * (1 - gW);
  p.lean = tr(t, [[0, 0.12], [3.4, 0.1], [4.2, 0.02], [13, 0.05], [16.9, 0.0], [17.0, 0.0], [17.4, -0.06], [29.0, -0.04], [29.2, 0.08], [29.4, 0.3], [29.9, 0.38]]) * (1 - gW) + gW * (running ? 0.36 : 0.11);
  p.lean += dW * (-0.02 + 0.03 * dip);
  p.shrug = tr(t, [[0, -8], [5.4, -9], [6.1, 12], [6.7, -12], [16.0, -9], [16.5, 12], [16.95, 14], [17.0, -2], [17.2, -4], [17.6, 4]]);
  p.shrug += dW * 7 * dip - 8 * (1 - sad) * 0 + 14 * win(t, 26.9, 27.35, 0.15) + 6 * win(t, 18.0, 18.2, 0.05);
  p.nod = tr(t, [[0, 0.3], [3.4, 0.28], [3.9, 0.3], [5.6, 0.34], [6.1, 0.1], [6.6, 0.3], [7.5, 0.34], [9.4, 0.4], [10.8, 0.3], [12.6, 0.42], [13.5, 0.3], [13.9, 0.1], [16.4, 0.12], [16.9, 0.16], [17.0, 0.18], [17.35, -0.2], [17.6, -0.22]]);
  p.nod += dW * (0.0 + 0.1 * dip) + 0.12 * win(t, 25.55, 26.05, 0.1);
  p.tilt = tr(t, [[0, 0], [4.7, 0.1], [9.9, 0.14], [13.5, -0.06], [14.8, 0.1], [16.9, 0.06], [17.4, -0.12], [24, -0.1], [29.0, 0]]) + dW * 0.04 * Math.sin(bp * Math.PI);
  p.yaw = tr(t, [[0, 0.8], [1.0, 0.8], [1.6, 0.25], [3.0, 0.25], [3.7, 0], [SCRATCH, 0], [17.4, -0.28], [28.9, -0.28], [29.3, 0], [29.6, 0.9]]);
  p.pelvisH = 308 - 32 * dW * dip - 48 * win(t, 29.18, 29.42, 0.06, 0.04) * 1 - 5 * br * 0.4;
  p.squash = 0.03 * dW * dip * 0 + 0.045 * win(t, 29.3, 29.42, 0.05, 0.03);

  // ---------- feet
  const stance = lerp(1, 1.12, dW);
  const idleA: Foot = { x: lerp(-42, -16, view) * stance, y: 0, r: 0 };
  const idleB: Foot = { x: lerp(42, 16, view) * stance, y: 0, r: 0 };
  const gA = footCycle(gph, G.A, G.duty, G.lift);
  const gB = footCycle(gph + 0.5, G.A, G.duty, G.lift);
  p.footA = { x: lerp(idleA.x, gA.x, gW), y: gA.y * gW, r: gA.r * gW };
  p.footB = { x: lerp(idleB.x, gB.x, gW), y: gB.y * gW, r: gB.r * gW };
  if (gW > 0.01) {
    if (running) p.pelvisH = 284 + 16 * (0.5 + 0.5 * Math.cos(4 * Math.PI * (gph - 0.43)));
    else p.pelvisH = lerp(p.pelvisH, 289 + 9 * (0.5 + 0.5 * Math.cos(4 * Math.PI * (gph - 0.05))), gW);
  }
  // beat tap with the back foot (off-beat toe tap)
  if (dW > 0.5) p.footA.y += 9 * dW * Math.max(0, Math.sin(Math.PI * 2 * bp * 0.5 + 0.2)) * 0 + 0;

  // ---------- hands
  const swing = (a: number, key: 'A' | 'B'): HandT => {
    const L = 205;
    const th = a;
    return { x: Math.sin(th) * L, y: Math.cos(th) * L * (running ? 0.62 : 0.97), shape: running ? HAND.fist : HAND.relax, rot: 0, elbow: key === 'A' ? 0 : 0 };
  };
  const cphase = Math.cos(2 * Math.PI * gph);
  let hA: HandT; let hB: HandT;
  if (running) {
    hB = { x: 85 * cphase + 10, y: 135 - 30 * Math.abs(cphase) * 0 + 35 * Math.sin(2 * Math.PI * gph) * 0, shape: HAND.fist };
    hA = { x: -85 * cphase + 10, y: 135, shape: HAND.fist };
    hB = mixH(H(8, 215, HAND.relax), hB, gW); hA = mixH(H(-8, 215, HAND.relax), hA, gW);
  } else {
    const amp = 0.28 * gW;
    hB = swing(amp * cphase, 'B'); hA = swing(-amp * cphase, 'A');
    hB.x = lerp(8, hB.x, gW); hA.x = lerp(-8, hA.x, gW);
  }
  // sad clasp in front of belly
  const clasp = win(t, 3.9, 6.0, 0.4, 0.4);
  const trem = Math.sin(t * 2.3) * 4;
  hA = mixH(hA, H(34 + trem, 172, HAND.grip), clasp);
  hB = mixH(hB, H(-30 - trem, 176, HAND.grip), clasp);
  // hand to heart + sigh
  const heart = win(t, 6.0, 16.95, 0.5, 0.1);
  hB = mixH(hB, H(-24, 90 - 5 * br, HAND.flat, 0.2), heart);
  // A: open-palm appeal, wipes tear, then joins on chest
  hA = mixH(hA, H(64, 142, HAND.open, -0.2), win(t, 9.9, 11.6, 0.3, 0.3));
  const wipe = Math.sin(t * 11) * 9;
  hA = mixH(hA, H(70 + wipe * 0.4, -112 + wipe, HAND.flat, 0.3), win(t, 12.7, 13.6, 0.25, 0.3));
  hA = mixH(hA, H(64, 86 - 4 * br, HAND.flat, -0.1), win(t, 14.8, 16.95, 0.5, 0.1));
  // gangster pockets + beat pumps
  hA = mixH(hA, H(-18, 178, HAND.fist), win(t, 17.15, 25, 0.25, 0.3) * 0);
  const dA = H(-26 + 10 * Math.sin(bp * Math.PI), 170 - 28 * dip, HAND.fist);
  const dB = H(30 - 10 * Math.sin(bp * Math.PI), 168 - 28 * (1 - dip), HAND.fist);
  const pocket = win(t, 17.1, 17.6, 0.15, 0.05);
  hA = mixH(hA, H(-22, 182, HAND.fist), pocket); hB = mixH(hB, H(22, 182, HAND.fist), pocket);
  hA = mixH(hA, dA, dW * smooth((t - 17.6) / 0.05)); hB = mixH(hB, dB, dW * smooth((t - 17.6) / 0.05));
  // S6: point at the viewer; pull paper from pocket
  const jab = (t0: number) => 28 * Math.exp(-Math.pow((t - t0) * 9, 2) * 1.0);
  hB = mixH(hB, H(172 + jab(18.35) + jab(18.75), -26 - jab(18.35) * 0.3, HAND.point), win(t, 18.05, 19.05, 0.12, 0.2));
  hA = mixH(hA, H(-14, 186, HAND.pinch), win(t, 18.65, 18.95, 0.15, 0.05));
  // S7: paper held in A; B writes with a pinch (scribble)
  hA = mixH(hA, H(92, 96 + Math.sin(t * 2) * 2, HAND.pinch), win(t, 18.9, 23.5, 0.35, 0.05));
  const scribble = win(t, 19.4, 21.6, 0.3, 0.2);
  hB = mixH(hB, H(-14 + 14 * Math.sin(t * 13), 112 + 7 * Math.sin(t * 22), HAND.pinch, 0.4), scribble);
  // S8: fold four times (B sweeps over the paper on each fold)
  const foldPulse = (t0: number) => Math.exp(-Math.pow((t - t0) * 12, 2));
  const fp = foldPulse(22.12) + foldPulse(22.52) + foldPulse(22.92) + foldPulse(23.32);
  hB = mixH(hB, H(-24 - 12 * fp, 106 - 12 * fp, HAND.flat, 0.2), win(t, 21.7, 23.42, 0.2, 0.05));
  // flick toward camera
  hB = mixH(hB, H(-12, 70, HAND.pinch), win(t, 23.38, 23.52, 0.06, 0.02));
  hB = mixH(hB, H(205, -18, HAND.open), win(t, 23.52, 23.8, 0.03, 0.18));
  hA = mixH(hA, H(20, 192, HAND.relax), win(t, 23.5, 23.9, 0.06, 0.2));
  // BEEP line: jabbing finger + come-on palm
  hB = mixH(hB, H(176 + jab(24.0) + jab(24.35) + jab(24.65), -24, HAND.point), win(t, 23.8, 24.85, 0.12, 0.15));
  hA = mixH(hA, H(70, 132, HAND.open, -0.4), win(t, 24.0, 24.85, 0.2, 0.15));
  // reach for the cup (absolute, so the hand really lands on it)
  const sip = win(t, 25.35, 25.95, 0.2, 0.18);
  const reachAbs = (cx: number, cy: number, k: number, shape: HandShape): HandT => ({
    x: 0, y: 0, shape, absK: k, ax: ((cx - p.x) / p.scale) * p.facing, ay: (cy - p.floorY) / p.scale,
  });
  const cupAt = (CUP_TABLE.x - 6) ;
  const reachK = win(t, 24.8, 25.45, 0.35, 0.25);
  let cupH = mixH(hB, { ...reachAbs(cupAt, CUP_TABLE.y - 22, 1, t > 25.0 ? HAND.grip : HAND.open), x: hB.x, y: hB.y }, reachK);
  hB = cupH;
  // sip: bring cup to mouth then to chest
  hB = mixH(hB, { x: 0, y: 0, shape: HAND.grip, absK: 1, ax: 62, ay: -515 - 6 * Math.sin(t * 9) * win(t, 25.55, 25.8, 0.05, 0.05) },
    win(t, 25.25, 26.1, 0.45, 0.25));
  hB = mixH(hB, { x: 0, y: 0, shape: HAND.grip, absK: 1, ax: 86, ay: -430 }, win(t, 26.0, 28.9, 0.35, 0.15));
  hB = mixH(hB, { x: 0, y: 0, shape: HAND.grip, absK: 1, ax: ((CUP_TABLE.x - 4 - p.x) / p.scale) * p.facing, ay: (CUP_TABLE.y - 26 - p.floorY) / p.scale },
    win(t, 28.9, 29.3, 0.1, 0.1));
  void sip; void cupH;
  // shrug (palm up) then point at the camera
  hA = mixH(hA, H(86, 132, HAND.open, -0.5), win(t, 26.2, 27.55, 0.2, 0.2));
  hA = mixH(hA, H(182 + jab(28.25) + jab(28.7), -44, HAND.point), win(t, 27.62, 29.05, 0.15, 0.15));
  hA = mixH(hA, H(20, 150, HAND.fist), win(t, 29.0, 29.5, 0.1, 0.1) * (1 - gW));
  p.handA = hA; p.handB = hB;

  // ---------- secondary motion (follow-through lag of the root + spine)
  const px = (tt2: number) => rootX(tt2);
  const vx = (px(t) - px(t - 0.04)) / 0.04; const vx2 = (px(t - 0.07) - px(t - 0.11)) / 0.04;
  p.hair = clamp(-(vx * 0.0006) + (vx2 - vx) * 0.0004, -0.5, 0.5) * p.facing + Math.sin(t * 1.3) * 0.02 + dW * 0.05 * Math.sin(bp * Math.PI * 2 + 1);
  p.hairBounce = 8 * (gW * Math.sin(gph * Math.PI * 4 + 1) * (running ? 1.6 : 0.4) + dW * Math.sin(bp * Math.PI * 2 + 0.8));
  p.strings = (gW * (running ? -0.5 : -0.12)) * 1 + dW * 0.16 * Math.sin(bp * Math.PI * 2) + 0.03 * Math.sin(t * 2);

  // ---------- props
  const stp = world;
  if (world.cup && world.cup.held) {
    const tilt = -0.75 * win(t, 25.5, 25.95, 0.12, 0.12);
    p.propB = (ctx, x, y, a) => {
      void a;
      drawCup(ctx, x + 28, y + 6, tilt, stp, true);
    };
  }
  const pvis = t >= 18.9 && t < 23.58;
  const pscale = tr(t, [[21.8, 1], [22.1, 1], [22.2, 0.72], [22.5, 0.72], [22.6, 0.52], [22.9, 0.52], [23.0, 0.38], [23.3, 0.38], [23.42, 0.3]]);
  const lines = tr(t, [[19.4, 0], [21.5, 7]], true);
  if (pvis) {
    p.propA = (ctx, x, y) => {
      ctx.save(); ctx.translate(x + 26, y - 66 * pscale + 24); ctx.rotate(-0.08);
      const w = 124 * pscale; const h = 164 * pscale;
      ctx.fillStyle = '#fffdf2'; ctx.strokeStyle = '#17111f'; ctx.lineWidth = 4.5; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(30,20,60,0.12)'; ctx.fillRect(w * 0.18, -h / 2 + 2, w * 0.32, h - 4);
      ctx.strokeStyle = '#3b6fd9'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { if (lines < i) break; const ln = clamp(lines - i) * (w * 0.7); ctx.beginPath(); ctx.moveTo(-w * 0.35, -h * 0.34 + i * h * 0.105); ctx.lineTo(-w * 0.35 + ln * (0.7 + 0.3 * hash(i)), -h * 0.34 + i * h * 0.105 + Math.sin(i) * 1.5); ctx.stroke(); }
      if (pscale < 0.9) { ctx.strokeStyle = 'rgba(30,20,60,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.stroke(); }
      ctx.restore();
    };
  }

  // ---------- face
  const base = exprFace(t);
  const f: Face = { ...base };
  f.lookX = tr(t, lookX) + noise(t * 1.7) * 0.12;
  f.lookY = tr(t, lookY) + noise(t * 1.3 + 4) * 0.06;
  if (t > 17.6) { f.lookX = noise(t * 0.8) * 0.15; f.lookY = 0; }
  const bl = blinkAmt(t);
  f.openL *= 1 - bl; f.openR *= 1 - clamp(blinkAmt(t - 0.012));
  // alive micro-motion (nothing is parked)
  f.brow += noise(t * 0.9) * 0.05; f.browL += noise(t * 1.1 + 3) * 0.06; f.browR += noise(t * 1.2 + 8) * 0.05;
  f.smileL += noise(t * 0.7 + 1) * 0.04; f.smileR += noise(t * 0.6 + 5) * 0.04;
  // tears build up and fall with gravity
  f.tear *= smooth((t - 7.4) / 1.0) * (1 - smooth((t - 14.2) / 1.2)) + (t < 7.4 ? 0 : 0);
  f.wet = Math.max(f.wet * (1 - smooth((t - 17.6) / 0.6) * 0.8), 0);
  // sunglasses fall (gravity) and bounce
  if (t >= SNAP + 0.06) {
    const g = 21000; const tau = t - (SNAP + 0.06); const tl = Math.sqrt((2 * 440) / g);
    f.glasses = 1;
    if (tau < tl) f.glassY = -440 + 0.5 * g * tau * tau;
    else { const u = tau - tl; f.glassY = u < 0.14 ? -16 * Math.sin((u / 0.14) * Math.PI) : 0; }
  }
  // lip-sync (speech overrides the base mouth, emotion keeps colouring it)
  const m = mouthAt(t);
  const amp = m.style === 'soft' ? 0.72 : m.style === 'loud' ? 1.12 : 0.95;
  if (m.speaking) {
    f.mOpen = f.mOpen * 0.35 + m.open * amp;
    f.mWide = f.mWide * (0.45 + 0.55 * m.wide);
    f.mRound = Math.max(f.mRound, m.round);
    if (m.style === 'loud') f.teeth = Math.max(f.teeth, m.open > 0.25 ? 0.85 : 0.5);
    if (m.style === 'soft') { f.smileL -= 0.06; f.smileR -= 0.06; }
  }
  // sigh / breath moments: lips parted
  f.mOpen += 0.28 * win(t, 6.05, 6.55, 0.15, 0.2) + 0.25 * win(t, 16.2, 16.9, 0.2, 0.1) * (m.speaking ? 0 : 1);
  // sad quiver before tears: lip bite on worry
  f.bite = 0.9 * win(t, 5.95, 6.4, 0.1, 0.1);
  // lip trembling under grief
  if (t > 7.5 && t < 17) f.smileL += Math.sin(t * 26) * 0.05 * f.tear;
  // panting + sweat on the run
  if (running) { f.mOpen = Math.max(f.mOpen, 0.35 + 0.2 * Math.sin(t * 24)); f.sweat = 1; }
  // sip: mouth over cup is hidden by cup — keep lips pursed
  if (t > 25.6 && t < 25.95) { f.mOpen = 0.1; f.mRound = 0.7; }
  // eyeline / cheek lift with real smile
  f.blush = Math.max(f.blush, 0);

  // ---------- environment light (tinted, never recoloured)
  const tint = mix('#ffffff', world.mul, 0.6);
  const lampK = 1 - 0.14 * Math.min(1, Math.abs(p.x - 250) / 700);
  const env: Env = {
    tint, bright: lampK * (world.power > 0.5 || world.neon > 0.3 ? 1 : 0.92),
    rim: world.neon > 0.3 ? 'rgba(53,230,255,0.9)' : null, time: t,
  };

  // ---------- camera
  const z = tr(t, [[0, 1], [0.45, 1], [3.6, 1.05], [16.9, 1.34], [SCRATCH, 1.34], [SCRATCH + 0.04, 1.2], [SNAP, 1.22], [SNAP + 0.03, 1.5], [SNAP + 0.38, 1.3], [24.0, 1.32], [24.6, 1.2], [27.0, 1.22], [29.0, 1.4], [29.4, 1.08], [30.4, 1.0]]);
  const zb = z * (1 + 0.012 * world.beat);
  const fx = 560 + (p.x - 560) * 0.85 + 30;
  const fy = 1040 - (zb - 1) * 30;
  const ax = 540; const ay = 960;
  const cx = ax + (fx - ax) * (1 - 1 / zb) + world.camX;
  const cy = ay + (fy - ay) * (1 - 1 / zb);
  const [sx, sy] = shake(t);

  // ---------- overlays
  const pu = (t - 23.6) / 0.95;
  const paper = pu > 0 && pu < 1 ? { x: 700 - 160 * pu, y: 1190 - 330 * pu + 760 * pu * pu, s: 0.28 * (1 + 9 * pu * pu), rot: 10 * pu, a: pu > 0.8 ? 1 - (pu - 0.8) / 0.2 : 1 } : null;
  const beepNow = SEGS.some((s) => s.words.some((w) => w.beep && t > w.t0 - 0.02 && t < w.t1 + 0.12));
  const overlay: Overlay = {
    paper,
    beep: beepNow ? 1 : 0,
    cta: smooth((t - 26.9) / 0.3),
    burst: win(t, SNAP, SNAP + 0.35, 0.02, 0.3) * 1,
    speed: win(t, 29.6, 30.6, 0.2, 0.1),
    flashWhite: Math.max(0, 1 - (t - SNAP) * 14) * (t >= SNAP ? 0.8 : 0) + (t > SCRATCH && t < SCRATCH + 0.05 ? 0.5 : 0),
    vignette: 0.35 + 0.35 * smooth((t - 4) / 12) * (t < SCRATCH ? 1 : 0.0),
    dust: STEPS.filter((s) => t - s.t >= 0 && t - s.t < 0.5 && (s.run || false)).map((s) => ({ x: s.x, y: FLOOR_Y, age: t - s.t, run: s.run })),
  };
  // the stage-darkness during the power cut keeps faces readable (never crushed black)
  const seg = SEGS.find((s) => t >= s.t0 - 0.05 && t <= s.t1 + 0.4) ?? null;
  return {
    t, visible: t >= WALK.t0 - 0.02, pose: p, face: f, env, world,
    cam: { cx, cy, z: zb, sx, sy }, overlay, seg, shadowK: 0.55,
  };
}

export { NEUTRAL };
