import { cel, ell, poly, rrect, capsule, setLight, outlinedText, INK, Ctx, contactShadow } from "../draw";
import { clamp, frac, hash, lerp, shadeOf, smooth, easeIn, easeOut, rgba, wob } from "../math";
import { Env, actor, drawBirds, drawClouds, drawFlag, drawTree, drawWheel, drawSteam } from "../scenelib";
import { WORKER, extra, Design } from "../designs";
import { walkerPose, WalkSeg, GAITS, stepTimes, idlePose, lerpPose } from "../locomotion";
import { arm, Pose, solve, toWorld } from "../rig";
import { faceFromKeys, faceLife, ExprKey } from "../acting";
import { FONT } from "./studio";
import type { Runtime } from "../episode";

const GY = 1610;
const WS = 1.55;
const wd: Design = { ...WORKER, sc: WS };
export const FIELD_T0 = 9.0;

export const workerSegs: WalkSeg[] = [{ id: "w", t0: 9.0, t1: 10.6, x0: -70, x1: 430, gait: "proud" }];

interface Mem {
  d: Design;
  x: number;
  gy: number;
  role: "bamboo" | "brick";
  i: number;
}
const crowd: Mem[] = Array.from({ length: 6 }, (_, i) => {
  const d = extra(i + 1);
  return { d: { ...d, sc: d.sc * 1.42 }, x: 780 + i * 74, gy: GY - 40 + ((i * 2) % 3) * 34, role: i % 2 === 0 ? "bamboo" : "brick", i } as Mem;
}).sort((a, b) => a.gy - b.gy);

export function crowdSegs(rt: Runtime): Map<number, WalkSeg[]> {
  const b = rt.ev("brick");
  const m = new Map<number, WalkSeg[]>();
  crowd.forEach((c) => m.set(c.i, [{ t0: b + c.i * 0.07, t1: b + c.i * 0.07 + 0.95, x0: c.x, x1: c.x - 95, gait: "angry" }]));
  return m;
}

export function fieldFootsteps(rt: Runtime): number[] {
  const out = stepTimes(workerSegs[0], GAITS.proud);
  crowdSegs(rt).forEach((segs) => segs.forEach((s) => out.push(...stepTimes(s, GAITS.angry))));
  return out;
}

function ballistic(t: number, t0: number, x0: number, y0: number, vx: number, vy: number, floor: number) {
  let x = x0, y = y0, rot = 0, spin = 6;
  const dt = 1 / 120;
  let rest = false;
  for (let s = t0; s < t; s += dt) {
    if (rest) break;
    vy += 2200 * dt;
    x += vx * dt;
    y += vy * dt;
    rot += spin * dt;
    if (y > floor) {
      y = floor;
      vy *= -0.38;
      vx *= 0.7;
      spin *= 0.5;
      if (Math.abs(vy) < 60) {
        rest = true;
        vy = 0;
      }
    }
  }
  return { x, y, rot };
}

export function drawField(env: Env, rt: Runtime) {
  const { ctx, t, W, H } = env;
  const T0 = rt.ev("turn");
  const TB = rt.ev("brick");
  const TH = rt.ev("thump");
  setLight(-0.55, -0.83);
  const camX = lerp(0, 150, smooth((t - 9.2) / 2.1));
  const dread = smooth((t - TB) / 1.2);
  const wind = 1;

  // ---- SKY / FAR layer (slowest) ----
  ctx.fillStyle = "#86cdfa";
  ctx.fillRect(0, 0, W, 560);
  ctx.fillStyle = "#a6dcfd";
  ctx.fillRect(0, 560, W, 200);
  ctx.fillStyle = "#c7ebfd";
  ctx.fillRect(0, 760, W, 400);
  // sun (left => shadows fall right) with rotating rays; a cloud eclipses it as trouble arrives
  const sunA = 1 - dread * 0.8;
  ctx.save();
  ctx.translate(230, 250);
  ctx.rotate(t * 0.15);
  ctx.fillStyle = `rgba(255,236,140,${0.5 * sunA})`;
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(90, -12);
    ctx.lineTo(170, 0);
    ctx.lineTo(90, 12);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = `rgba(255,226,110,${sunA})`;
  ctx.beginPath();
  ctx.arc(230, 250, 78, 0, Math.PI * 2);
  ctx.fill();
  drawClouds(ctx, t + 10 - camX * 0.01, W, 110, 14, 5, "rgba(255,255,255,0.95)", 3, 0.8);
  drawClouds(ctx, t + 40, W, 360, 8, 4, "rgba(255,255,255,0.75)", 9, 0.65);
  // dark cloud rolls over after the crowd shows its hand
  if (dread > 0) {
    drawClouds(ctx, t * 0.5, W, 150, 22, 6, `rgba(62,72,112,${dread * 0.95})`, 5, 1.5);
  }
  drawBirds(ctx, t, W, 420, 6, 60, TH, 1);

  // ---- BACKGROUND layer: hills, tree line, gate (slow parallax) ----
  ctx.save();
  ctx.translate(0, 90);
  ctx.save();
  ctx.translate(-camX * 0.12, 0);
  cel(ctx, (c) => {
    c.moveTo(-100, 980);
    for (let x = -100; x <= W + 400; x += 40) c.lineTo(x, 900 + Math.sin(x * 0.006) * 40 + Math.sin(x * 0.017) * 14);
    c.lineTo(W + 400, 1100);
    c.lineTo(-100, 1100);
    c.closePath();
  }, "#8fcf8e", "#6fb374", 0, 22);
  ctx.restore();
  ctx.save();
  ctx.translate(-camX * 0.25, 0);
  for (let i = 0; i < 10; i++) drawTree(ctx, i * 150 + 10, 1010 - (i % 3) * 6, 190 + (i % 4) * 26, t, i, wind, "#58a85a", "#3a7a45");
  ctx.restore();
  // border gate + barrier + tiny far crowd (all moving)
  ctx.save();
  ctx.translate(-camX * 0.45, 0);
  const gx = 700;
  cel(ctx, (c) => rrect(c, gx - 20, 790, 28, 250, 3), "#e9e3d3", "#c6bfa9", 5, 8);
  cel(ctx, (c) => rrect(c, gx + 290, 790, 28, 250, 3), "#e9e3d3", "#c6bfa9", 5, 8);
  cel(ctx, (c) => rrect(c, gx - 40, 740, 380, 70, 8), "#2e6fa8", "#1f4f7c", 5, 10);
  ctx.fillStyle = "#fff";
  ctx.font = `800 36px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("সীমান্ত ফটক", gx + 150, 788);
  ctx.textAlign = "left";
  const barUp = smooth(Math.sin(t * 0.5) * 3 + 0.5);
  ctx.save();
  ctx.translate(gx + 8, 960);
  ctx.rotate(-barUp * 1.0);
  cel(ctx, (c) => rrect(c, 0, -8, 270, 16, 4), "#f3f3f3", "#c9c9c9", 4, 6);
  ctx.fillStyle = "#d12d3a";
  for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * 54, -8, 26, 16);
  ctx.restore();
  for (let i = 0; i < 12; i++) {
    const x = gx - 150 + i * 46 + hash(i) * 20;
    const jump = Math.abs(Math.sin(t * (3 + hash(i) * 2) + i)) * (i % 3 === 0 ? 18 : 6);
    const col = ["#c0392b", "#2e86ab", "#e0a526", "#6a994e"][i % 4];
    cel(ctx, (c) => rrect(c, x - 8, 1000 - 40 - jump, 16, 34, 6), col, shadeOf(col, 0.3), 3, 5);
    cel(ctx, (c) => ell(c, x, 1000 - 48 - jump, 9, 10), "#d9a07a", "#b87c55", 3, 4);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, 1000 - 36 - jump);
    ctx.lineTo(x + 18, 1000 - 62 - jump - Math.sin(t * 8 + i) * 5);
    ctx.stroke();
  }
  ctx.restore();

  // ---- BUS lane (mid-far): brakes (nose dips), waits, then REVERSES away ----
  ctx.save();
  ctx.translate(-camX * 0.6, 0);
  const laneY = 1138;
  cel(ctx, (c) => poly(c, [[-200, laneY], [W + 600, laneY], [W + 600, laneY + 56], [-200, laneY + 56]]), "#7b7d8c", "#5c5e6c", 0, 14);
  ctx.fillStyle = "#f3e6a0";
  for (let i = -2; i < 16; i++) ctx.fillRect(i * 140, laneY + 26, 70, 7);
  const arrive = easeOut(clamp((t - 9.0) / 2.4));
  const back = easeIn(clamp((t - (TH - 0.1)) / 1.5));
  const bx = lerp(-380, 560, arrive) - 700 * back;
  const braking = clamp((t - 9.0) / 2.4) < 1 ? smooth(1 - clamp((t - 9.0) / 2.4)) * 0.8 : 0;
  const pitch = (arrive < 0.999 ? 0.035 * Math.sin(Math.PI * Math.min(1, (1 - (1 - clamp((t - 9.0) / 2.4)) ** 3) * 1.0)) : 0) + (t > TH ? 0.02 * Math.exp(-(t - TH) * 3) : 0);
  const engine = Math.sin(t * 38) * (arrive > 0.99 && back < 0.01 ? 1.4 : 0.5);
  contactShadow(ctx, bx + 160, laneY + 40, 190, 0.3, 0.14);
  ctx.save();
  ctx.translate(bx + 160, laneY + 36);
  ctx.rotate(pitch);
  ctx.translate(-160, -36 + engine * 0.4);
  const bodyC = "#f2b632";
  cel(ctx, (c) => rrect(c, 0, -190, 330, 150, 16), bodyC, shadeOf(bodyC, 0.3), 6, 18);
  ctx.fillStyle = "#2e6fa8";
  ctx.fillRect(0, -92, 330, 22);
  ctx.save();
  ctx.beginPath();
  rrect(ctx, 0, -190, 330, 150, 16);
  ctx.clip();
  ctx.fillStyle = "#2e6fa8";
  ctx.fillRect(0, -92, 330, 22);
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    cel(ctx, (c) => rrect(c, 14 + i * 54, -176, 44, 56, 6), "#bfe6ff", "#8cc2e6", 4, 8);
    // passengers peeking (heads bob + turn toward the action)
    const by = Math.sin(t * 3 + i) * 2;
    ctx.fillStyle = ["#d9a07a", "#b87c55", "#e8b88f"][i % 3];
    ctx.beginPath();
    ctx.arc(36 + i * 54, -138 + by, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(36 + i * 54 + (arrive > 0.95 ? 3 : 0), -140 + by, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  cel(ctx, (c) => rrect(c, 250, -176, 64, 70, 6), "#bfe6ff", "#8cc2e6", 4, 8);
  cel(ctx, (c) => rrect(c, 40, -226, 180, 40, 8), "#d12d3a", "#9a1f2a", 5, 8);
  ctx.fillStyle = "#fff";
  ctx.font = `800 26px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText("আপা এক্সপ্রেস", 130, -197);
  ctx.textAlign = "left";
  const rev = back > 0.001;
  // headlights / reverse lights
  ctx.fillStyle = rev ? "#fff" : "#ffe9a0";
  ctx.fillRect(rev ? -6 : 322, -78, 14, 16);
  if (rev && Math.floor(t * 3) % 2 === 0) {
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath();
    ctx.arc(0, -70, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // wheels roll at ground speed: rotation follows the road coordinate
  const r = 40;
  drawWheel(ctx, bx + 66, laneY + 6, r, bx / r);
  drawWheel(ctx, bx + 256, laneY + 6, r, bx / r);
  // exhaust puffs drift with the wind (left->right) from the back
  for (let i = 0; i < 6; i++) {
    const ph = frac(t * 0.9 + i / 6);
    ctx.fillStyle = `rgba(90,90,100,${(1 - ph) * 0.45})`;
    ctx.beginPath();
    ctx.arc(bx - 4 + ph * 60 * wind, laneY - 22 - ph * 40, 6 + ph * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
  // ---- ACTION layer ----
  ctx.save();
  // ground
  ctx.fillStyle = "#6fb84e";
  ctx.fillRect(0, 1284, W, H - 1284);
  ctx.fillStyle = "#5fa845";
  for (let i = 0; i < 6; i++) ctx.fillRect(0, 1350 + i * 120, W, 52);
  cel(ctx, (c) => poly(c, [[0, 1480], [W, 1480], [W, 1720], [0, 1720]]), "#cfa86d", "#a98650", 0, 18);
  ctx.fillStyle = "#e2c48c";
  ctx.fillRect(0, 1480, W, 6);
  ctx.translate(-camX, 0);
  // banner between two poles flapping in the wind
  for (const px of [60, 700]) {
    cel(ctx, (c) => rrect(c, px - 8, 760, 16, 790, 4), "#8a6a48", "#5f4630", 4, 6);
  }
  {
    const n = 16;
    const top: number[][] = [];
    const bot: number[][] = [];
    for (let i = 0; i <= n; i++) {
      const q = i / n;
      const sag = Math.sin(q * Math.PI) * 26;
      const w = Math.sin(t * 3 - q * 6) * 6 * Math.sin(q * Math.PI);
      top.push([60 + q * 640, 820 + sag + w]);
      bot.push([60 + q * 640, 940 + sag + w]);
    }
    cel(ctx, (c) => poly(c, [...top, ...bot.reverse()]), "#e8e1c9", "#c3bb9d", 5, 12);
    ctx.save();
    ctx.translate(380, 900 + 26 + Math.sin(t * 3 - 3) * 6);
    ctx.fillStyle = "#c0392b";
    ctx.font = `900 62px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText("স্বাগতম নেত্রী!", 0, 0);
    ctx.textAlign = "left";
    ctx.restore();
  }
  for (const [fx, col] of [[300, "#e0a526"], [560, "#2e86ab"]] as [number, string][]) {
    cel(ctx, (c) => rrect(c, fx - 5, 840, 10, 700, 3), "#9a7a55", "#6f5539", 3, 5);
    drawFlag(ctx, fx + 5, 850, 130, 80, t, col, 1, "#fff");
  }

  // characters sorted by depth
  const wPose = workerPoseAt(rt);
  const segsMap = crowdSegs(rt);
  type Item = { gy: number; draw: () => void };
  const items: Item[] = [];
  items.push({ gy: GY, draw: () => {
    const f = faceLife(faceFromKeys(workerKeys(rt), t), t, 21, { blinkExtra: [T0, TB, TH, TH + 0.5], asym: 0.1 });
    actor(ctx, wd, wPose, f, t, { ground: GY, seed: 7, cast: true, castH: 520, wind: 4 });
  } });
  for (const m of crowd) {
    const segs = segsMap.get(m.i)!;
    items.push({ gy: m.gy, draw: () => {
      const pose = (tt: number) => crowdPose(m, segs, rt, tt);
      const f = faceLife(faceFromKeys(crowdKeys(m.i, rt), t), t, 40 + m.i * 5, {
        blinkExtra: [T0, TB, TH],
        viseme: t > TH && t < TH + 1.7 ? { open: 0.45 + 0.5 * Math.abs(Math.sin(t * 12 + m.i)), wide: 0.5 + 0.3 * Math.sin(t * 7 + m.i), closed: false } : null,
        speak: t > TH && t < TH + 1.7 ? 1 : 0,
        amp: 1.2,
        asym: 0.1 + (m.i % 3) * 0.05,
      });
      actor(ctx, m.d, pose, f, t, { ground: m.gy, seed: m.i * 3, cast: true, castH: 500, wind: 3 });
    } });
  }
  items.sort((a, b) => a.gy - b.gy).forEach((i) => i.draw());

  // dropped bouquet obeys gravity (bounces, wilts, settles)
  const dp = dropInfo(rt);
  if (t >= TH) {
    const b = ballistic(t, TH, dp.x, dp.y, -70, -260, GY + 6);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    drawBouquet(ctx, t - TH);
    ctx.restore();
    contactShadow(ctx, b.x, GY + 14, 34, 0.3);
  }
  // dust: footsteps + bamboo slams
  const puffs: [number, number, number][] = [];
  crowd.filter((c) => c.role === "bamboo").forEach((c) => puffs.push([TH + 0.04, c.x - 95 - 70, c.gy + 6]));
  for (const [t0, x0, y0] of puffs) {
    const q = t - t0;
    if (q < 0 || q > 1.1) continue;
    for (let k = 0; k < 7; k++) {
      const a = Math.PI + (k / 6) * Math.PI;
      const rr = 40 * easeOut(q / 0.9);
      ctx.fillStyle = `rgba(214,190,150,${(1 - q / 1.1) * 0.7})`;
      ctx.beginPath();
      ctx.arc(x0 + Math.cos(a) * rr * 1.6 + q * 20 * wind, y0 - 14 + Math.sin(a) * rr * 0.7, 8 + q * 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // ---- FOREGROUND (fastest): grass blades + a leaf flying in the wind ----
  ctx.save();
  ctx.translate(-camX * 1.6, 0);
  for (let i = 0; i < 26; i++) {
    const x = i * 90 - 40 + hash(i) * 30;
    const sway = Math.sin(t * 2.2 + i) * 14 * wind + wob(t * 0.6, i) * 6;
    const hgt = 130 + hash(i * 3) * 90;
    cel(ctx, (c) => {
      c.moveTo(x - 16, H + 10);
      c.quadraticCurveTo(x - 6 + sway * 0.3, H - hgt * 0.5, x + sway, H - hgt);
      c.quadraticCurveTo(x + 8 + sway * 0.4, H - hgt * 0.5, x + 18, H + 10);
      c.closePath();
    }, i % 2 ? "#4f9a3b" : "#3f8a35", "#2c6a2a", 3.5, 6);
  }
  ctx.restore();
  {
    const q = clamp((t - 10.0) / 3.0);
    if (q > 0 && q < 1) {
      const lx = -60 + q * (W + 160);
      const ly = 1050 + Math.sin(q * 9) * 70 + q * 160;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(q * 14);
      cel(ctx, (c) => { c.moveTo(0, -18); c.quadraticCurveTo(14, 0, 0, 18); c.quadraticCurveTo(-14, 0, 0, -18); }, "#d7a43a", "#a87a22", 3, 5);
      ctx.restore();
    }
  }
  // grade: warm golden → cold & tense as the crowd turns
  ctx.fillStyle = `rgba(255,205,120,${0.07 * (1 - dread)})`;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgba(50,70,140,${0.2 * dread})`;
  ctx.fillRect(0, 0, W, H);
  // BONK sticker on the impact frame
  const bonk = rt.ev("bonk");
  if (bonk > 0 && t > bonk - 0.22) {
    const q = clamp((t - (bonk - 0.22)) / 0.08);
    ctx.save();
    ctx.translate(540, 760);
    ctx.rotate(-0.12);
    ctx.scale(q * 1.1, q * 1.1);
    ctx.beginPath();
    for (let i = 0; i < 24; i++) {
      const rr = i % 2 ? 220 : 330;
      const a = (i * Math.PI) / 12;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.62);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffd23f";
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.font = `900 150px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    outlinedText(ctx, "ঠকাস!", 0, 0, "#e2192d", INK, 18);
    ctx.restore();
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
}

function drawBouquet(ctx: Ctx, q: number) {
  cel(ctx, (c) => capsule(c, 0, 4, 0, -50, 5, 4), "#4f9d4a", "#2f6b33", 3.5, 4);
  cel(ctx, (c) => poly(c, [[-12, -42], [12, -42], [32, -76], [-32, -76]]), "#fde3ee", "#e8b6c8", 4, 6);
  const wilt = smooth(q / 0.6);
  const heads: [number, number, string][] = [[-22, -78, "#e8445a"], [0, -92, "#ffd23f"], [22, -78, "#ff8fb1"], [-10, -70, "#fff"], [12, -68, "#e8445a"]];
  heads.forEach(([x, y, col], i) => {
    const dr = wilt * (30 + i * 3);
    cel(ctx, (c) => ell(c, x + (x > 0 ? 1 : -1) * wilt * 12, y + dr, 15, 15), col, shadeOf(col, 0.3), 4, 6);
  });
}

function turnT(rt: Runtime) { return rt.ev("turn"); }

function dropInfo(rt: Runtime) {
  const TH = rt.ev("thump");
  const p = workerPoseAt(rt)(TH - 0.001);
  const J = solve(wd, p);
  const w = toWorld(wd, p, J.wrN);
  return { x: w.x, y: w.y - 20 };
}

export function workerKeys(rt: Runtime): ExprKey[] {
  const T0 = rt.ev("turn"), TB = rt.ev("brick"), TH = rt.ev("thump");
  const k: ExprKey[] = [
    { t: 9.0, emo: "joy", k: 6, tr: 0.3 },
    { t: 10.4, emo: "excited", k: 8, tr: 0.3, look: [0.5, -0.1] },
    { t: T0 - 0.3, emo: "confused", k: 5, tr: 0.25, look: [0.95, 0] },
    { t: TB + 0.05, emo: "worried", k: 7, tr: 0.2, look: [1, 0] },
    { t: TH - 0.02, emo: "shock", k: 10, tr: 0.07, look: [1, 0] },
    { t: TH + 0.7, emo: "fear", k: 9, tr: 0.35, look: [1, 0.1] },
  ];
  return k.sort((a, b) => a.t - b.t);
}
function crowdKeys(i: number, rt: Runtime): ExprKey[] {
  const T0 = rt.ev("turn"), TB = rt.ev("brick"), TH = rt.ev("thump");
  const alt = ["smug", "grin", "sly", "determined"][i % 4];
  return [
    { t: 0, emo: alt, k: 4, look: [0.6, 0] },
    { t: T0, emo: "sly", k: 6, tr: 0.3, look: [0.9, 0] },
    { t: TB + i * 0.05, emo: i % 2 ? "grin" : "determined", k: 8, tr: 0.2, look: [1, 0] },
    { t: TH - 0.08, emo: "angry", k: 8, tr: 0.1, look: [1, 0] },
  ];
}

export function workerPoseAt(rt: Runtime) {
  const T0 = rt.ev("turn"), TB = rt.ev("brick"), TH = rt.ev("thump");
  return (t: number): Pose => {
    let p = walkerPose(wd, workerSegs, t, { ground: GY, seed: 7, idleView: "side", stance: 15 });
    const holding = t < TH;
    if (holding) {
      p.near = { sh: 1.0 + 0.04 * Math.sin(t * 4), el: 1.35, hand: "fist", prop: { name: "bouquet", a: 0 } };
    }
    const arrived = t > workerSegs[0].t1;
    if (arrived && t < T0) {
      p.far = { sh: 2.55 + 0.35 * Math.sin(t * 9), el: 0.5, hand: "open" };
      p.turn = 0.4 + 0.3 * Math.sin(t * 2);
    }
    if (t >= T0) p.turn = lerp(0.4, 0.9, smooth((t - T0) / 0.25));
    if (t >= TH) {
      const w = smooth((t - TH) / 0.12);
      const back = easeOut((t - TH) / 0.35);
      const q = idlePose(wd, { x: 430 - 34 * back, ground: GY, facing: 1, t, seed: 7, view: "side", stance: 20, hh: 0.9 });
      q.near = arm(1.0, 0.25, "open");
      q.far = arm(1.15, 0.2, "open");
      q.lean = -0.2;
      q.headTilt = -0.12;
      q.headNod = -0.2;
      q.squash = 0.04 * Math.exp(-(t - TH) * 6);
      q.hx += Math.sin(t * 50) * 1.6 * (t < TH + 1.8 ? 1 : 0.3);
      p = lerpPose(p, q, w);
      p.facing = 1;
    }
    void TB;
    return p;
  };
}

function crowdPose(m: Mem, segs: WalkSeg[], rt: Runtime, t: number): Pose {
  const TB = rt.ev("brick");
  const TH = rt.ev("thump");
  const p = walkerPose(m.d, segs, t, { ground: m.gy, seed: m.i * 3, idleView: "side", stance: 13 });
  p.facing = -1;
  const sx = m.i * 0.07;
  if (m.role === "bamboo") {
    // rest on shoulder → wind up overhead → SLAM on the beat of the word "বাঁশ"
    const up = smooth((t - (TH - 0.5 + sx * 0.3)) / 0.35);
    const slam = smooth((t - TH - sx * 0.2) / 0.07);
    p.near = { sh: lerp(0.35, 2.35, up) * (1 - slam) + 0.45 * slam, el: lerp(0.8, 0.5, up), hand: "fist", prop: { name: "bamboo", rot: lerp(0, -0.1, up) } };
  } else {
    const up = smooth((t - (TB + 0.05 + sx)) / 0.28);
    p.far = { sh: lerp(0.15, 2.2, up) + 0.1 * Math.sin(t * 11 + m.i) * up, el: lerp(0.3, 1.0, up), hand: "fist", prop: { name: "brick", rot: 0 } };
    p.near = { sh: lerp(0.1, 0.9, up), el: 0.7, hand: "fist" };
  }
  p.turn = 0.5;
  return p;
}
void [easeIn, rgba, drawSteam, FONT];
