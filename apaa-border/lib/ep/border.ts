// Scene 2: the border field (worker arrives with flowers -> crowd with bricks & bamboo -> whack)
// and the ICU cut. Everything is a pure function of time.
import { WORKER, extra } from "./chars";
import { FaceKey } from "./face";
import { gait, idle, mk } from "./actions";
import { Pose, Wear, solve, toWorld, HandShape } from "./rig";
import { drawProp } from "./props";
import { LINES, TL } from "./timeline";
import { Cam, View, act, beginView, bird, cloud, dustBurst, envFor, impactStar, layer, rainStreaks, speedLines, txt } from "./world";
import { Ctx, OL, TAU, cel, clamp, easeOut, ellipsePath, frac, hash, keys, lerp, lineStroke, noise, rrPath, seg, smooth, capsulePath } from "./util";

export const B_S = 1.9;
export const T0 = TL.studioEnd;
const LG = { x: -0.62, y: -0.78 };
const WIND = -1;
const WHACK = TL.whack;
const HIT_STOP = 0.09;
const L3 = LINES.L3;
const WALK_END = L3.chunkTimes[1][0] + 0.45;
const X0 = -640;
const X_STOP = -215;
const SWING_X = 150;

/** hit-stop: time freezes for a few frames at impact */
function warp(t: number) {
  return t < WHACK ? t : t < WHACK + HIT_STOP ? WHACK : t - HIT_STOP;
}

export function workerX(t: number): number {
  if (t < WALK_END) {
    const u = seg(t, T0 - 0.8, WALK_END);
    return lerp(X0, X_STOP, 1 - Math.pow(1 - u, 1.7));
  }
  const w = warp(t);
  if (w < WHACK) return X_STOP;
  const u = clamp((w - WHACK) / 0.8);
  return X_STOP - 250 * easeOut(u);
}

const CROWD = [
  { x: SWING_X, y: 0, i: 3 }, { x: 300, y: -16, i: 7 }, { x: 440, y: 10, i: 12 }, { x: 590, y: -14, i: 19 }, { x: 730, y: 8, i: 24 }, { x: 880, y: -18, i: 31 },
].map((c) => ({ ...c, def: extra(c.i, { scale: 0.96 + (c.i % 5) * 0.03 }) }));

const WORKER_FACE: FaceKey[] = [
  [0, "grin", 0.8],
  [L3.start + 1.3, "happy", 1, 0.3],
  [L3.chunkTimes[1][0] + 0.2, "think", 0.7, 0.25],
  [L3.chunkTimes[1][0] + 0.9, "shock", 1, 0.12],
  [L3.chunkTimes[2][0] + 0.2, "fear", 1, 0.3],
  [WHACK - 0.05, "shock", 1.2, 0.05],
  [WHACK + 0.05, "pain", 1.1, 0.06],
  [WHACK + 0.5, "dizzy", 1, 0.2],
  [WHACK + 1.9, "cry", 0.8, 0.5],
];

function crowdFace(k: number): FaceKey[] {
  const s = L3.chunkTimes[1][0];
  const base: FaceKey[] = [[0, k % 2 ? "deadpan" : "doubt", 0.8], [s - 0.4 + k * 0.1, "cunning", 0.7, 0.3], [s + 0.8, k % 3 === 0 ? "angry" : "smirk", 0.9, 0.3], [WHACK - 0.1, k % 2 ? "angry" : "grin", 1, 0.15]];
  if (k > 0) base.push([WHACK + 0.15, k % 2 ? "shock" : "laugh", 0.8, 0.12]);
  return base;
}

function crowdPose(k: number, t: number): { p: Pose; wear: Wear } {
  const c = CROWD[k];
  const raise = smooth(seg(t, L3.chunkTimes[1][0] + 0.2 + k * 0.12, L3.chunkTimes[1][0] + 0.9 + k * 0.12));
  const p = mk({ ...idle(t, c.i, -1, 0.35), x: c.x, y: c.y, face: -1 });
  const kind: "bamboo" | "brick" = k % 2 === 0 ? "bamboo" : "brick";
  p.shadow = 1;
  if (k === 0) {
    // the swinger: two-hand bamboo, wind-up -> strike -> follow-through
    const T = WHACK;
    const ang = keys(t, [[0, -1.42], [L3.chunkTimes[1][0] + 0.9, -1.42], [T - 0.95, -1.7], [T - 0.2, -2.6], [T - 0.02, -0.55], [T + 0.22, 0.75], [T + 0.9, 0.5], [T + 1.8, -1.3]], smooth);
    const bx = keys(t, [[0, 34], [T - 0.95, 30], [T - 0.2, -34], [T - 0.02, 52], [T + 0.22, 62], [T + 0.9, 58], [T + 1.8, 34]]);
    const by = keys(t, [[0, 24], [T - 0.95, 10], [T - 0.2, -62], [T - 0.02, -18], [T + 0.22, 24], [T + 0.9, 28], [T + 1.8, 24]]);
    p.hB = { x: bx, y: by };
    p.hA = { x: bx - 26 * Math.cos(ang) - 10, y: by - 26 * Math.sin(ang) };
    p.shA = "grip";
    p.shB = "grip";
    p.held = [{ kind: "bamboo", hand: "B", ang, extra: 205 }];
    const wind = keys(t, [[T - 0.95, 0], [T - 0.2, -0.14], [T - 0.02, 0.3], [T + 0.25, 0.22], [T + 1.0, 0.12], [T + 1.8, 0]]);
    p.lean = wind;
    p.px = keys(t, [[T - 0.2, 0], [T - 0.02, -12], [T + 0.3, -16]]);
    p.fA = { x: keys(t, [[T - 0.2, -16], [T, -34]]), y: 0, r: 0 };
    p.fB = { x: keys(t, [[T - 0.2, 14], [T, 36]]), y: 0, r: 0 };
    p.yaw = 0.85;
    p.headTurn = 0.1;
    p.cloth = t > T ? -1 : 0;
    p.aFront = false;
  } else if (kind === "bamboo") {
    const ang = lerp(-1.5, -1.05, raise) + Math.sin(t * 2 + k) * 0.03;
    p.hB = { x: lerp(34, 46, raise), y: lerp(26, -4, raise) };
    p.shB = "grip";
    p.held = [{ kind: "bamboo", hand: "B", ang, extra: 190 }];
    p.hA = { x: 4, y: 90 };
  } else {
    // brick tossed and caught: hand rises and falls under gravity
    const per = 1.3;
    const u = frac((t + k * 0.37) / per);
    const toss = raise > 0.5 ? Math.max(0, Math.sin(Math.PI * u)) : 0;
    p.hB = { x: 40, y: lerp(32, -18, raise) - toss * 22 };
    p.shB = "fist";
    p.held = [{ kind: "brick", hand: "B", ang: -0.3 - toss * 0.4 }];
    p.hA = { x: lerp(6, 34, raise), y: lerp(92, 12, raise) };
    p.shA = raise > 0.5 ? "fist" : "relax";
  }
  if (k > 0 && t > WHACK) {
    // crowd reacts: jerks back, heads turn to follow the flying worker
    const r = smooth(seg(t, WHACK + 0.05, WHACK + 0.25)) * (1 - smooth(seg(t, WHACK + 0.9, WHACK + 1.6)));
    p.lean = (p.lean || 0) - r * 0.09 * (k % 2 ? 1 : -0.4);
    p.headTurn = r * 0.3;
    p.py = (p.py || 0) + r * (k % 2 ? 0 : -6);
  }
  return { p, wear: {} };
}

export function workerPose(t: number): { p: Pose; wear: Wear; air: number } {
  const x = workerX(t);
  const S = B_S * WORKER.scale;
  const wk = clamp(1 - seg(t, WALK_END - 0.45, WALK_END));
  const dist = x - X0 + 1000;
  const g = gait("strut", dist, S, 1);
  const id = idle(t, 3, 1, 0.55);
  const p = mk(g);
  // blend walk -> idle when stopping
  if (wk < 1) {
    p.fA = { x: lerp(id.fA!.x, g.fA!.x, wk), y: g.fA!.y * wk, r: g.fA!.r * wk };
    p.fB = { x: lerp(id.fB!.x, g.fB!.x, wk), y: g.fB!.y * wk, r: g.fB!.r * wk };
    p.py = lerp(id.py!, g.py!, wk);
    p.px = lerp(id.px!, g.px!, wk);
    p.lean = lerp(id.lean!, g.lean!, wk);
    p.air = 0;
  }
  p.x = x;
  p.y = 0;
  p.face = 1;
  p.yaw = lerp(0.55, 0.8, wk);
  p.shadow = 1;
  p.cloth = (p.cloth || 0) * wk + WIND * 0.4;
  const flowersAng = lerp(-1.1, -0.75, wk) + Math.sin(t * 3) * 0.04;
  let held = [{ kind: "flowers", hand: "B", ang: flowersAng } as Pose["held"][0]];
  // bouquet hand
  p.hB = { x: lerp(40, 52, wk), y: lerp(20, 14, wk) + Math.sin(t * 6) * 2 };
  p.shB = "grip";
  // greeting wave with the free hand while walking
  const wave = smooth(seg(t, T0 + 0.2, T0 + 0.6)) * (1 - smooth(seg(t, WALK_END - 0.5, WALK_END - 0.1)));
  if (wave > 0.01) {
    p.hA = { x: lerp(-4, 22 + Math.sin(t * 11) * 14, wave), y: lerp(g.hA!.y, -62 + Math.cos(t * 11) * 6, wave) };
    p.shA = "open";
    p.bendA = 1;
  } else if (t >= WALK_END - 0.2) {
    p.hA = { x: -6, y: 92 };
    p.shA = "relax";
  }
  let air = 0;
  const w = warp(t);
  if (w >= WHACK) {
    held = [];
    const u = clamp((w - WHACK) / 0.8);
    const arc = 4 * u * (1 - u);
    air = 105 * arc;
    const lying = smooth(clamp((w - WHACK - 0.25) / 0.55));
    p.rot = -1.52 * lying;
    p.air = air - 118 * smooth(clamp((w - WHACK - 0.55) / 0.3)) * lying;
    air = p.air;
    p.fA = { x: lerp(8, 30, lying), y: -14 * (1 - u), r: 0.3 };
    p.fB = { x: lerp(24, 44, lying), y: -22 * (1 - u), r: 0.3 };
    p.hA = { x: lerp(-20, -40, u), y: lerp(-60, 30, u) + Math.sin(t * 9) * 4 * u };
    p.hB = { x: lerp(30, -20, u), y: lerp(-50, 40, u) };
    p.shA = "open";
    p.shB = "open";
    p.headTilt = keys(w, [[WHACK, 0], [WHACK + 0.08, -0.55], [WHACK + 0.5, -0.1], [WHACK + 1.2, -0.25]]);
    p.headNod = keys(w, [[WHACK, 0], [WHACK + 0.1, -0.3], [WHACK + 0.8, 0.2]]);
    p.lean = -0.25 * (1 - lying);
    p.py = 0;
    p.px = 0;
    p.squash = w > WHACK + 0.78 && w < WHACK + 0.98 ? lerp(0.88, 1, (w - WHACK - 0.78) / 0.2) : 1;
    p.yaw = 0.7;
    p.aFront = true;
  } else {
    // anticipation: flinch as the crowd lifts its weapons
    const fear = smooth(seg(t, L3.chunkTimes[2][0], WHACK - 0.05));
    p.hA = p.hA || { x: -6, y: 92 };
    p.headTilt = (p.headTilt || 0) + fear * 0.1;
    if (fear > 0) p.px = (p.px || 0) - fear * 4 + Math.sin(t * 40) * fear * 1.2;
    p.lean = (p.lean || 0) - fear * 0.06;
  }
  p.held = held;
  return { p, wear: {}, air };
}

// ---------------- scene drawing ----------------
function tree(ctx: Ctx, x: number, y: number, s: number, t: number, i: number, wind: number) {
  const sway = Math.sin(t * 1.4 + i) * 6 + wind * 14 + Math.sin(t * 3.1 + i * 2) * 3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  cel(ctx, (ox, oy) => { ctx.moveTo(-14 + ox, oy); ctx.lineTo(14 + ox, oy); ctx.lineTo(8 + sway * 0.3 + ox, -170 + oy); ctx.lineTo(-8 + sway * 0.3 + ox, -170 + oy); ctx.closePath(); }, "#7a5237", "#573a27", 5, LG, 6);
  const parts: Array<[number, number, number]> = [[0, -230, 90], [-70, -190, 62], [72, -196, 66], [-30, -280, 58], [40, -270, 56]];
  parts.forEach(([px, py, r], k) => {
    const lag = (sway + Math.sin(t * 2.3 + k + i) * 5) * (0.7 + (-py - 150) / 260);
    cel(ctx, (ox, oy) => ellipsePath(ctx, px + lag + ox, py + oy, r, r * 0.9), "#4fa65a", "#357d40", 5, LG, 10);
  });
  ctx.restore();
}

function flag(ctx: Ctx, x: number, y: number, t: number) {
  lineStroke(ctx, [x, y, x, y - 420], OL, 12);
  lineStroke(ctx, [x, y, x, y - 420], "#c9ced8", 6);
  const w = 190;
  const h = 120;
  const top = y - 420;
  const wave = (u: number) => Math.sin(t * 6 - u * 7) * 14 * u + WIND * 0 + 0;
  ctx.beginPath();
  ctx.moveTo(x, top);
  // flag streams to the left (wind direction)
  for (let k = 0; k <= 12; k++) {
    const u = k / 12;
    ctx.lineTo(x - u * w, top + wave(u) + u * 10);
  }
  for (let k = 12; k >= 0; k--) {
    const u = k / 12;
    ctx.lineTo(x - u * w, top + h + wave(u) + u * 10);
  }
  ctx.closePath();
  ctx.fillStyle = "#0f8a4b";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.fillStyle = "#d8262f";
  ctx.beginPath();
  ctx.arc(x - w * 0.45, top + h / 2 + wave(0.45) + 5, 30, 0, TAU);
  ctx.fill();
}

function bus(ctx: Ctx, x: number, y: number, t: number) {
  const bw = 520;
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(t * 22) * 1.6;
  ctx.translate(0, bob);
  cel(ctx, (ox, oy) => rrPath(ctx, -bw / 2 + ox, -210 + oy, bw, 170, 26), "#e6a21f", "#b97a10", 6, LG, 14);
  ctx.fillStyle = "#c93a2e";
  ctx.fillRect(-bw / 2 + 4, -90, bw - 8, 24);
  for (let i = 0; i < 6; i++) {
    const wx = -bw / 2 + 28 + i * 80;
    cel(ctx, (ox, oy) => rrPath(ctx, wx + ox, -192 + oy, 62, 56, 8), "#bfe4f2", "#8cbcd0", 4, LG, 6);
    // passengers bob in their seats
    ctx.fillStyle = hash(i * 3.1) > 0.5 ? "#2b1d22" : "#6b4a35";
    ctx.beginPath();
    ctx.arc(wx + 31 + Math.sin(t * 5 + i) * 3, -166 + Math.sin(t * 22 + i) * 1.4, 14, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "#fff6c0";
  ctx.beginPath();
  ctx.arc(-bw / 2 + 8, -66, 12, 0, TAU);
  ctx.fill();
  // wheels roll at ground speed (v = 260 px/s, r = 36)
  for (const wx of [-170, 150]) {
    ctx.save();
    ctx.translate(wx, -36);
    ctx.rotate(-(t * 260) / 36);
    cel(ctx, (ox, oy) => ellipsePath(ctx, ox, oy, 38, 38), "#26222c", null, 5, LG, 4);
    ctx.fillStyle = "#c9ced8";
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 5; i++) lineStroke(ctx, [0, 0, Math.cos(i * 1.256) * 16, Math.sin(i * 1.256) * 16], OL, 3);
    ctx.restore();
  }
  ctx.restore();
  // exhaust puffs drift left with the wind then up
  for (let i = 0; i < 5; i++) {
    const ph = frac(t * 0.8 + i * 0.2);
    ctx.fillStyle = `rgba(110,110,120,${0.5 * (1 - ph)})`;
    ctx.beginPath();
    ctx.arc(x + bw / 2 + 10 - ph * 120 * -1 * 0 + ph * 50, y - 60 - ph * 70, 10 + ph * 24, 0, TAU);
    ctx.fill();
  }
}

export function borderCam(t: number): Cam {
  const wx = workerX(t);
  const stop = L3.chunkTimes[1][0] + 0.45;
  let x = wx + 300;
  let z = 1.0;
  let y = -500;
  if (t >= stop) {
    // slow push-in on the face as dread builds, then punch-in on impact
    const k = smooth(seg(t, stop, WHACK - 0.25));
    x = lerp(wx + 300, X_STOP + 120, k);
    z = lerp(1.0, 1.55, k);
    y = lerp(-500, -560, k);
  }
  if (t >= WHACK - 0.25) {
    const hit = smooth(seg(t, WHACK, WHACK + 0.05)) * (1 - smooth(seg(t, WHACK + 0.05, WHACK + 0.5)));
    const out = smooth(seg(t, WHACK + 0.2, WHACK + 1.2));
    x = lerp(X_STOP + 120, wx + 150, out);
    z = lerp(1.55, 1.0, out) + hit * 0.25;
    y = lerp(-560, -500, out);
  }
  const sh = t >= WHACK && t < WHACK + 0.5 ? 26 * (1 - (t - WHACK) / 0.5) : 0;
  return { x, y, z, shake: sh };
}

export function drawBorder(ctx: Ctx, view: View, t: number) {
  const cam = borderCam(t);
  beginView(ctx, view, cam, t);
  const env = envFor(LG, t, WIND);
  const gy = 0;
  const startled = smooth(seg(t, WHACK, WHACK + 0.1));
  // ---- sky (slowest) ----
  layer(ctx, cam, 0.05, () => {
    const bands = ["#8fd3f0", "#a9dff3", "#c6ebf3", "#f4efc2", "#fbe3a0"];
    bands.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(cam.x - 1800, -2400 + i * 440, 3600, 460);
    });
    // sun upper-left = the scene's one light source
    ctx.fillStyle = "rgba(255,244,190,0.35)";
    ctx.beginPath();
    ctx.arc(cam.x - 420, -1500, 190, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,244,190,0.55)";
    ctx.beginPath();
    ctx.arc(cam.x - 420, -1500, 120, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff6c8";
    ctx.beginPath();
    ctx.arc(cam.x - 420, -1500, 78, 0, TAU);
    ctx.fill();
  });
  layer(ctx, cam, 0.12, () => {
    for (let i = 0; i < 7; i++) {
      const cx = ((i * 520 - t * 18 + 4000) % 3200) - 1600 + cam.x * 0.0;
      cloud(ctx, cx + cam.x, -1300 + (i % 3) * 140, 1.5 + (i % 2) * 0.5, "#ffffff", "#dfeaf0");
    }
    // birds crossing; they scatter upward when the whack happens
    for (let i = 0; i < 5; i++) {
      const bx = cam.x + 700 - ((t * (60 + i * 10) + i * 140) % 1700);
      const by = -1000 - i * 40 - Math.sin(t + i) * 20 - startled * 0 - Math.max(0, t - WHACK) * (80 + i * 30);
      bird(ctx, bx, by, 1.1, t + i);
    }
  });
  // ---- far hills / tree line (slow) ----
  layer(ctx, cam, 0.3, () => {
    ctx.fillStyle = "#9ccf8a";
    ctx.beginPath();
    ctx.moveTo(cam.x - 1900, 0);
    for (let x = -1900; x <= 1900; x += 100) ctx.lineTo(cam.x + x, -300 - Math.sin((x + cam.x * 0.3) * 0.004) * 90 - Math.sin((x + cam.x * 0.3) * 0.011) * 30);
    ctx.lineTo(cam.x + 1900, 0);
    ctx.fill();
  });
  layer(ctx, cam, 0.5, () => {
    for (let i = -8; i < 9; i++) {
      const tx = Math.floor(cam.x / 340) * 340 + i * 340;
      tree(ctx, tx, -40, 0.75 + hash(tx * 0.01) * 0.3, t, Math.round(tx / 340), WIND);
    }
  });
  // ---- border fence + signboard + flag (mid-far) ----
  layer(ctx, cam, 0.78, () => {
    const base = -120;
    ctx.fillStyle = "#d6c79a";
    ctx.fillRect(cam.x - 1800, base - 14, 3600, 140);
    for (let i = -10; i < 11; i++) {
      const px = Math.floor(cam.x / 200) * 200 + i * 200;
      cel(ctx, (ox, oy) => rrPath(ctx, px - 8 + ox, base - 200 + oy, 16, 210, 3), "#8a8f9c", "#5f6573", 4, LG, 4);
    }
    for (let r = 0; r < 4; r++) {
      ctx.beginPath();
      for (let x = -1900; x <= 1900; x += 40) {
        const px = Math.floor(cam.x / 40) * 40 + x;
        const yy = base - 170 + r * 42 + Math.sin((px * 0.2 + t * 6)) * 1.2 * (r % 2 ? -1 : 1);
        if (x === -1900) ctx.moveTo(px, yy);
        else ctx.lineTo(px, yy);
      }
      ctx.strokeStyle = "#444a58";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    flag(ctx, 420, base + 30, t);
    cel(ctx, (ox, oy) => rrPath(ctx, -140 + ox, base - 300 + oy, 280, 90, 10), "#f4f0e2", "#cfc8b0", 6, LG, 8);
    txt(ctx, "বর্ডার ১০০ মি.", 0, base - 255, 40, "#c0392b", 900);
    lineStroke(ctx, [-100, base - 210, -100, base + 20], "#6a452c", 10);
    lineStroke(ctx, [100, base - 210, 100, base + 20], "#6a452c", 10);
  });
  // far road with a bus passing (wheels roll without sliding, passengers bob)
  layer(ctx, cam, 0.88, () => {
    ctx.fillStyle = "#5b5f6e";
    ctx.fillRect(cam.x - 1900, -86, 3800, 90);
    ctx.fillStyle = "#f3e9b0";
    for (let i = -20; i < 20; i++) ctx.fillRect(Math.floor(cam.x / 160) * 160 + i * 160 + 0, -44, 80, 7);
    const bx = 1500 - ((t - T0) * 260 + 300);
    bus(ctx, bx + cam.x * 0.0, -6, t);
  });
  // ---- ground (action layer) ----
  ctx.fillStyle = "#cfa86a";
  ctx.fillRect(cam.x - 1800, gy, 3600, 900);
  ctx.fillStyle = "#b98e52";
  for (let i = -14; i < 15; i++) {
    const gx = Math.floor(cam.x / 130) * 130 + i * 130;
    ctx.beginPath();
    ctx.ellipse(gx + hash(i + Math.floor(cam.x / 130)) * 60, 70 + hash(i * 3) * 160, 38, 7, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = "#7fbf6a";
  ctx.fillRect(cam.x - 1800, gy - 6, 3600, 22);
  // grass tufts bend with the wind and under the worker's footsteps
  const wx = workerX(t);
  for (let i = -16; i < 17; i++) {
    const gx = Math.floor(cam.x / 90) * 90 + i * 90 + hash(i + Math.floor(cam.x / 90)) * 40;
    const near = Math.max(0, 1 - Math.abs(gx - wx) / 90);
    for (let b = 0; b < 3; b++) {
      const lean = WIND * 7 + Math.sin(t * 2.6 + gx * 0.05 + b) * 4 - near * 12 * (b - 1);
      cel(ctx, (ox, oy) => { ctx.moveTo(gx + b * 8 - 5 + ox, gy + 4 + oy); ctx.quadraticCurveTo(gx + b * 8 + lean * 0.4 + ox, gy - 22 + oy, gx + b * 8 + lean + ox, gy - 44 - b * 5 + oy); ctx.quadraticCurveTo(gx + b * 8 + 3 + lean * 0.4 + ox, gy - 20 + oy, gx + b * 8 + 5 + ox, gy + 4 + oy); ctx.closePath(); }, "#4fa65a", "#357d40", 3, LG, 3);
    }
  }
  // ---- actors, depth sorted ----
  const items: Array<{ y: number; draw: () => void }> = [];
  CROWD.forEach((c, k) => {
    const { p, wear } = crowdPose(k, t);
    items.push({ y: c.y, draw: () => act(ctx, { ...c.def, scale: B_S * c.def.scale }, p, crowdFace(k), t, null, wear, envFor(LG, t, WIND, undefined, false)) });
  });
  const wp = workerPose(t);
  items.push({ y: 1, draw: () => act(ctx, { ...WORKER, scale: B_S * WORKER.scale }, wp.p, WORKER_FACE, t, null, wp.wear, env, [WHACK - 0.2, WHACK + 1.0]) });
  items.sort((a, b) => a.y - b.y);
  items.forEach((it) => it.draw());
  // footstep dust (planting feet) while walking
  if (t < WALK_END) {
    const S = B_S * WORKER.scale;
    const stepLen = ((2 * 44) / 0.6) * S;
    const d = (wx - X0 + 1000) / stepLen;
    const ph = frac(d * 2);
    if (ph < 0.35) dustBurst(ctx, wx + 20, gy, ph * 2.2, 0.35, "rgba(214,196,160,0.85)", [-1]);
  }
  // ---- impact FX + flying flowers (gravity) ----
  const u = t - WHACK;
  if (u > -0.01) {
    const pj = solve(WORKER, { ...wp.p, held: [] }, t);
    const hw = toWorld({ ...WORKER, scale: B_S * WORKER.scale }, { ...mk({}), ...wp.p, rot: 0 }, pj.head);
    const ix = X_STOP + 50;
    const iy = hw.y < -100 ? hw.y : -480;
    if (u < 0.32) {
      impactStar(ctx, ix, iy, 120 * (1 - u * 1.4) + 30, u * 3);
      speedLines(ctx, ix + 80, iy, 1, t, 9, 260);
      if (u < 0.06) {
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(cam.x - 1200, cam.y - 1400, 2400, 2800);
      }
      txt(ctx, "ঠাস!", ix + 30, iy - 140 - u * 60, 120 * (1 - u * 0.6), "#fff", 900, "center", OL, 18);
    }
    // bouquet is knocked out of his hand and falls with gravity, petals flutter down slower
    const g = 2300;
    const bx = X_STOP + 60 - 330 * u;
    const by = -420 - 560 * u + 0.5 * g * u * u;
    if (by < -10 || u < 0.6) {
      ctx.save();
      const land = by >= 0;
      const yy = Math.min(by, 0);
      const bounce = land ? -Math.abs(Math.sin((u - 0.55) * 7)) * 40 * Math.max(0, 1 - (u - 0.55)) : 0;
      ctx.translate(bx - (land ? (u - 0.55) * 120 : 0), yy + bounce);
      ctx.rotate(u * 9);
      drawProp(ctx, { kind: "flowers", hand: "B", ang: 0 }, 0, 0, WORKER, env, (c) => c);
      ctx.restore();
    }
    for (let i = 0; i < 14; i++) {
      const vx = -260 - hash(i) * 260;
      const vy = -420 - hash(i + 9) * 320;
      const tt = Math.max(0, u);
      const px = X_STOP + 60 + vx * tt * 0.8 + WIND * tt * tt * 60 + Math.sin(tt * 8 + i) * 12;
      const py = -440 + vy * tt + 0.5 * 700 * tt * tt;
      if (py > 0) {
        ctx.fillStyle = i % 2 ? "#ff9a1f" : "#ffc21f";
        ctx.beginPath();
        ctx.ellipse(px, 0 - 2, 12, 4, 0, 0, TAU);
        ctx.fill();
        continue;
      }
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(tt * 6 + i);
      ctx.fillStyle = i % 2 ? "#ff9a1f" : "#ffc21f";
      ctx.strokeStyle = OL;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 6, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // landing dust + dazed stars circling the head
    dustBurst(ctx, workerX(t) + 30, 0, u - 0.78, 1.5);
    if (u > 0.9) {
      const hx = workerX(t) - 60;
      for (let i = 0; i < 4; i++) {
        const a = t * 5 + (i * TAU) / 4;
        ctx.save();
        ctx.translate(hx + Math.cos(a) * 54, -140 + Math.sin(a) * 14 - 30);
        ctx.rotate(a);
        ctx.fillStyle = "#ffe14a";
        ctx.strokeStyle = OL;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = k % 2 ? 6 : 14;
          const aa = (k / 10) * TAU;
          ctx.lineTo(Math.cos(aa) * r, Math.sin(aa) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // dream bubble "comeback" that pops
      const bt = (t - (WHACK + 1.0)) / 1.5;
      if (bt > 0 && bt < 1.05) {
        const pop = bt > 0.92;
        const sc = pop ? 1 + (bt - 0.92) * 6 : Math.min(1, bt * 3);
        const a = pop ? Math.max(0, 1 - (bt - 0.92) * 8) : 1;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(hx + 20, -420 - bt * 40);
        ctx.scale(sc, sc);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = OL;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(0, 0, 170, 90, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(-80 + k * -16, 110 + k * 34, 14 - k * 3, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
        txt(ctx, "কামব্যাক!", 0, -4, 54, "#d8262f", 900);
        ctx.restore();
      }
    }
  }
  // wind-blown leaves (all blow left, flutter down slower than stones)
  layer(ctx, cam, 1.0, () => {
    for (let i = 0; i < 12; i++) {
      const sp = 150 + hash(i) * 120;
      const lx = cam.x + 900 - ((t * sp + hash(i + 5) * 2400) % 2300);
      const ly = -900 + ((t * (40 + hash(i + 2) * 30) + hash(i + 7) * 900) % 950) + Math.sin(t * 3 + i) * 40;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(t * 3 + i);
      ctx.fillStyle = i % 2 ? "#6fb85a" : "#d6a53a";
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  });
  // ---- foreground: tall grass + a fence post whipping past (moves faster than the action) ----
  layer(ctx, cam, 1.45, () => {
    for (let i = -10; i < 11; i++) {
      const gx = Math.floor(cam.x / 110) * 110 + i * 110 + hash(i + Math.floor(cam.x / 110)) * 50;
      for (let b = 0; b < 4; b++) {
        const lean = WIND * 12 + Math.sin(t * 2.4 + gx * 0.03 + b) * 8;
        ctx.beginPath();
        ctx.moveTo(gx + b * 10 - 6, 400);
        ctx.quadraticCurveTo(gx + b * 10 + lean * 0.4, 300, gx + b * 10 + lean, 240 - b * 14);
        ctx.quadraticCurveTo(gx + b * 10 + 6 + lean * 0.4, 300, gx + b * 10 + 6, 400);
        ctx.fillStyle = b % 2 ? "#3d9450" : "#4fa65a";
        ctx.fill();
        ctx.strokeStyle = OL;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  });
  // rain-free but breezy: dust devils skim along the ground
  ctx.restore();
}

// ------------------------------------------------------------------
// ICU
// ------------------------------------------------------------------
const IL = { x: -0.3, y: -0.95 }; // tube light overhead
export const ICU_T0 = TL.icuCut;

export function drawICU(ctx: Ctx, view: View, t: number) {
  const u = t - ICU_T0;
  const cam: Cam = { x: 0, y: lerp(-520, -560, smooth(u / 2)), z: lerp(1.0, 1.5, smooth(u / 2)) };
  beginView(ctx, view, cam, t);
  const flick = hash(Math.floor(t * 14)) > 0.93 ? 0.45 : 1;
  ctx.fillStyle = "#cfe5e4";
  ctx.fillRect(-1900, -2600, 3800, 2600);
  ctx.fillStyle = "#b5d2d1";
  ctx.fillRect(-1900, -700, 3800, 700);
  ctx.fillStyle = "#7fb3b1";
  ctx.fillRect(-1900, -740, 3800, 40);
  // floor
  ctx.fillStyle = "#e9e4d3";
  ctx.fillRect(-1900, 0, 3800, 700);
  ctx.fillStyle = "#d3ccb4";
  for (let x = -1900; x < 1900; x += 220) ctx.fillRect(x, 0, 6, 700);
  // window with rain and a curtain
  layer(ctx, cam, 0.95, () => {
    ctx.fillStyle = "#4a5a8a";
    ctx.fillRect(-520, -1150, 300, 400);
    rainStreaks(ctx, -520, -1150, 300, 400, t, -1, 40, "rgba(210,230,255,0.7)", 1000, 28);
    ctx.strokeStyle = OL;
    ctx.lineWidth = 10;
    ctx.strokeRect(-520, -1150, 300, 400);
    ctx.fillStyle = "#6fb4c4";
    const br = Math.sin(t * 1.4) * 8;
    ctx.beginPath();
    ctx.moveTo(-540, -1170);
    ctx.lineTo(-420, -1170);
    for (let k = 0; k <= 8; k++) ctx.lineTo(-430 + Math.sin(t * 1.8 + k) * 6 + br * (k / 8), -1170 + (k / 8) * 440);
    ctx.lineTo(-540, -730);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // sign swinging from its hanging points
    ctx.save();
    ctx.translate(120, -1380);
    ctx.rotate(Math.sin(t * 2.2) * 0.04);
    lineStroke(ctx, [-120, -60, -120, 0], OL, 5);
    lineStroke(ctx, [120, -60, 120, 0], OL, 5);
    cel(ctx, (ox, oy) => rrPath(ctx, -170 + ox, oy, 340, 96, 12), "#d8262f", "#a31a22", 6, IL, 8);
    txt(ctx, "ট্রমা সেন্টার · আইসিইউ", 0, 50, 34, "#fff", 900);
    ctx.restore();
  });
  // ceiling fan + flickering tube light
  const th = t * 8;
  ctx.save();
  ctx.translate(300, -1500);
  lineStroke(ctx, [0, -300, 0, 0], OL, 10);
  for (let i = 0; i < 3; i++) {
    const a = th + (i * TAU) / 3;
    cel(ctx, (ox, oy) => capsulePath(ctx, Math.cos(a) * 30 + ox, Math.sin(a) * 6 + oy, Math.cos(a) * 170 + ox, Math.sin(a) * 30 + oy, 12, 16), "#e8e8ee", "#b3b3c0", 4, IL, 6);
  }
  ctx.restore();
  ctx.fillStyle = `rgba(255,255,240,${flick})`;
  ctx.fillRect(-220, -1560, 440, 16);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 4;
  ctx.strokeRect(-220, -1560, 440, 16);
  // bed
  cel(ctx, (ox, oy) => rrPath(ctx, -400 + ox, -150 + oy, 800, 60, 14), "#8a93a6", "#5c6478", 6, IL, 8);
  lineStroke(ctx, [-380, -90, -380, 0], OL, 10);
  lineStroke(ctx, [380, -90, 380, 0], OL, 10);
  cel(ctx, (ox, oy) => rrPath(ctx, -400 + ox, -214 + oy, 800, 70, 18), "#f3f6f7", "#cfd8dc", 6, IL, 10);
  // patient lying on the bed (rotated rig, face to camera)
  const wear: Wear = { headBand: true, castArm: "B", plaster: true, bruise: true };
  const p = mk({ x: 60, y: -150, face: 1, yaw: 0.3, rot: -1.5, shadow: 0, air: -118 + 160 - 40 });
  p.rot = -Math.PI / 2 + 0.05;
  p.hA = { x: -10, y: 80 };
  p.hB = { x: 18, y: 70 };
  p.shA = "relax";
  p.shB = "relax";
  p.headTilt = 1.35 + Math.sin(t * 1.1) * 0.03;
  p.fA = { x: -8, y: 0, r: 0 };
  p.fB = { x: 12, y: 0, r: 0 };
  p.py = 0;
  p.air = -118 + 30;
  const face: FaceKey[] = [[0, "dizzy", 0.8], [ICU_T0 + 0.5, "pain", 0.8, 0.3], [ICU_T0 + 1.2, "cry", 0.7, 0.5]];
  act(ctx, { ...WORKER, scale: 1.9 * WORKER.scale }, p, face, t, null, wear, envFor(IL, t, 0), [ICU_T0 + 0.9]);
  // blanket over the legs
  cel(ctx, (ox, oy) => rrPath(ctx, -40 + ox, -300 + oy, 420, 90, 24), "#7ec8e3", "#58a0bb", 6, IL, 10);
  // IV drip: drops accelerate under gravity
  ctx.save();
  ctx.translate(300, -240);
  lineStroke(ctx, [0, 20, 0, -420], OL, 10);
  lineStroke(ctx, [0, 20, 0, -420], "#c9ced8", 5);
  cel(ctx, (ox, oy) => rrPath(ctx, -26 + ox, -420 + oy, 52, 100, 10), "rgba(210,240,250,0.95)", "rgba(160,205,225,0.95)", 5, IL, 6);
  const dp = frac(t * 1.1);
  ctx.fillStyle = "#8fd1ef";
  ctx.beginPath();
  ctx.ellipse(0, -300 + dp * dp * 120, 5, 8, 0, 0, TAU);
  ctx.fill();
  lineStroke(ctx, [0, -280, 0, -160, -60, -90, -200, -80], "#c8eef7", 4);
  ctx.restore();
  // heart monitor with moving trace + beep flash
  ctx.save();
  ctx.translate(-250, -760);
  cel(ctx, (ox, oy) => rrPath(ctx, -130 + ox, -90 + oy, 260, 180, 14), "#2b2f3a", "#16181f", 6, IL, 8);
  ctx.fillStyle = "#06140c";
  ctx.fillRect(-112, -72, 224, 120);
  ctx.beginPath();
  for (let i = 0; i <= 112; i++) {
    const x = -112 + i * 2;
    const ph = frac((x + 112) / 224 - t * 0.55);
    let y = 0;
    if (ph > 0.42 && ph < 0.46) y = -42 * ((ph - 0.42) / 0.04);
    else if (ph >= 0.46 && ph < 0.5) y = -42 + 80 * ((ph - 0.46) / 0.04);
    else if (ph >= 0.5 && ph < 0.53) y = 38 - 38 * ((ph - 0.5) / 0.03);
    if (i === 0) ctx.moveTo(x, y - 12);
    else ctx.lineTo(x, y - 12);
  }
  ctx.strokeStyle = "#4dff88";
  ctx.lineWidth = 4;
  ctx.stroke();
  const beep = frac(t * 0.55) > 0.4 && frac(t * 0.55) < 0.5;
  ctx.fillStyle = beep ? "#ff4d4d" : "#5a2020";
  ctx.beginPath();
  ctx.arc(90, 70, 9, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export { OL, speedLines, noise, lineStroke };
export type { HandShape };
