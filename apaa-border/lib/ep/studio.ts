// Studio set (host talking-head location) + the host's full performance.
import { HOST } from "./chars";
import { FaceKey } from "./face";
import { Pose, Wear } from "./rig";
import { idle, mk, sitting } from "./actions";
import { LINES, TL, speakerLip } from "./timeline";
import { Cam, View, act, beginView, cloud, envFor, glowBands, layer, likeIcon, rainStreaks, txt } from "./world";
import { Ctx, OL, TAU, cel, clamp, ellipsePath, frac, hash, keys, lerp, lineStroke, noise, rrPath, seg, smooth, easeOutBack, capsulePath } from "./util";

export const HOST_S = 1.95;
const LIGHT = { x: -0.55, y: -0.83 };
const A = LINES;

export function lightningFlash(t: number): number {
  const d = t - TL.lightning;
  if (d < 0 || d > 0.6) return 0;
  if (d < 0.07) return 1;
  if (d < 0.13) return 0.25;
  if (d < 0.2) return 0.9;
  return Math.max(0, 0.35 * (1 - (d - 0.2) / 0.4));
}

// ---------------- host performance ----------------
const HOST_FACE: FaceKey[] = [
  [0, "deadpan", 0.9],
  [0.45, "smirk", 0.7, 0.3],
  [0.95, "doubt", 0.85, 0.25],
  [A.L1.start - 0.15, "cunning", 0.6, 0.25],
  [A.L1.start + 0.7, "smirk", 0.95, 0.25],
  [A.L2.start - 0.05, "happy", 0.7, 0.2],
  [A.L2.start + 1.3, "grin", 0.8, 0.3],
  [TL.lightning - 0.04, "shock", 1, 0.06],
  [TL.lightning + 0.55, "grin", 1, 0.3],
  [A.L3.start - 0.25, "think", 0.8, 0.4],
  [A.L3.start + 2.6, "doubt", 1, 0.4],
  [TL.whack - 0.1, "fear", 0.6, 0.1],
  [TL.whack + 0.06, "pain", 1, 0.08],
  [TL.whack + 0.9, "deadpan", 1, 0.5],
  [A.L4.start + 1.5, "sad", 0.7, 0.5],
  [A.L5.start - 0.25, "smirk", 1, 0.35],
  [A.L5.start + 0.7, "cunning", 0.9, 0.3],
  [A.L5.end + 0.1, "doubt", 0.8, 0.4],
  [TL.closeStart, "deadpan", 0.9, 0.4],
  [A.L9.start + 0.5, "smirk", 0.8, 0.4],
  [A.L9.start + 1.5, "contempt", 0.8, 0.4],
  [A.L9.start + 2.3, "plead", 0.55, 0.3],
  [A.L10.start - 0.1, "deadpan", 1, 0.3],
  [A.L10.start + 0.6, "contempt", 1, 0.35],
  [A.L10.end - 0.55, "smirk", 1.1, 0.3],
  [A.L10.end + 0.3, "contempt", 1.1, 0.5],
];
const HOST_BLINKS = [TL.lightning + 0.3, A.L3.start - 0.1, TL.whack + 0.3, A.L4.start + 1.45, A.L10.end - 0.15, A.L9.start + 1.5];

type K3 = Array<[number, number, number]>;
function path(t: number, k: K3): { x: number; y: number } {
  return { x: keys(t, k.map((q) => [q[0], q[1]] as [number, number])), y: keys(t, k.map((q) => [q[0], q[2]] as [number, number])) };
}

export function hostPose(t: number): Pose {
  const rest = { x: 0, y: 30 };
  const gl = TL.glassesDown;
  const p = mk({ ...sitting(84, 62), ...idle(t, 1, 1, 0.22), sit: true });
  Object.assign(p, sitting(84, 62), { face: 1, yaw: 0.22 });
  // ----- hands (relative to shoulder) -----
  const aK: K3 = [[0, -22, 30]];
  const bK: K3 = [[0, 22, 30]];
  let shA: Pose["shA"] = "relax";
  let shB: Pose["shB"] = "relax";
  const add = (k: K3, tt: number, x: number, y: number) => k.push([tt, x, y]);
  // glasses lowering: finger pushes the bridge
  add(bK, 0.3, 22, 30); add(bK, 0.6, -28, -60); add(bK, 1.05, -28, -52); add(bK, 1.5, 22, 30);
  // L1: open palm toward the TV, then shrug-ish
  add(bK, A.L1.start + 0.5, 22, 30); add(bK, A.L1.start + 0.9, 70, -14); add(bK, A.L1.start + 1.5, 64, -8); add(bK, A.L1.end + 0.2, 22, 30);
  add(aK, A.L1.start + 1.2, -22, 30); add(aK, A.L1.end - 0.2, -66, -26); add(aK, A.L1.end + 0.5, -22, 30);
  // L2: mock typing, flinch on lightning, fist for comeback
  const ty = A.L2.start + 0.5;
  add(aK, ty, -22, 30); add(aK, ty + 1.5, -22, 30); add(bK, ty, 22, 30); add(bK, ty + 1.5, 22, 30);
  add(aK, TL.lightning - 0.06, -22, 30); add(aK, TL.lightning + 0.05, -52, -42); add(aK, TL.lightning + 0.6, -50, -36); add(aK, TL.lightning + 0.95, -22, 30);
  add(bK, TL.lightning - 0.06, 22, 30); add(bK, TL.lightning + 0.05, 52, -42); add(bK, TL.lightning + 0.6, 56, -48); add(bK, TL.lightning + 0.9, 38, -78); add(bK, A.L2.end + 0.2, 36, -74); add(bK, A.L2.end + 0.8, 22, 30);
  // L3: thinking (finger on chin), then wince/slap on the whack
  add(bK, A.L3.start + 0.3, 22, 30); add(bK, A.L3.start + 0.8, -22, -34); add(bK, TL.whack - 0.4, -22, -34); add(bK, TL.whack - 0.1, -6, -30); add(bK, TL.whack + 0.04, -30, -22);
  add(bK, TL.whack + 0.9, -30, -22); add(bK, TL.whack + 1.5, 22, 30);
  // L4: deadpan, slow head shake and a hand wave "ICU"
  add(aK, A.L4.start + 1.1, -22, 30); add(aK, A.L4.start + 1.6, -60, -10); add(aK, A.L4.end, -58, -4); add(aK, A.L4.end + 0.5, -22, 30);
  // L5: imaginary tea cup (A) + bandaging the head (B)
  add(aK, A.L5.start + 0.1, -22, 30); add(aK, A.L5.start + 0.5, -58, -6); add(aK, A.L5.end + 0.1, -56, -8); add(aK, A.L5.end + 0.6, -22, 30);
  add(bK, A.L5.start + 0.2, 22, 30); add(bK, A.L5.start + 0.6, 25, -65);
  const wind = t - (A.L5.start + 0.7);
  const wr = A.L5.end - (A.L5.start + 0.7);
  if (t > A.L5.start + 0.7 && t < A.L5.end) {
    // draw circles around the head (wrap bandage) – continuous
    const aw = 1.4 + Math.sin(wind * 7) * 0.8;
    const bx = -31 + 56 * Math.sin(aw);
    const by = -65 - 56 * Math.cos(aw);
    bK.length = 0;
    bK.push([0, 22, 30], [A.L5.start + 0.2, 22, 30], [A.L5.start + 0.6, 25, -65]);
    add(bK, t - 0.0001, 25, -65);
    add(bK, t, bx, by);
    add(bK, t + 1, bx, by);
    void wr;
  } else if (t >= A.L5.end) {
    add(bK, A.L5.end, 14, -32); add(bK, A.L5.end + 0.6, 22, 30);
  }
  // L9 / L10: calm palms, finger to forehead (ointment), blind-follower point, final shrug
  const c1 = A.L9.start;
  add(aK, c1 - 0.3, -22, 30); add(aK, c1 + 0.3, -54, 6); add(aK, c1 + 1.6, -58, 2); add(aK, c1 + 2.2, -30, 30);
  add(bK, c1 - 0.3, 22, 30); add(bK, c1 + 0.3, 54, 6); add(bK, c1 + 1.6, 58, 2); add(bK, c1 + 2.2, -26, -66); add(bK, c1 + 2.9, -26, -66); add(bK, A.L9.end + 0.25, 22, 30);
  const c2 = A.L10.start;
  add(aK, c2, -22, 30); add(aK, c2 + 0.8, -50, -30); add(aK, c2 + 1.5, -66, -50); add(aK, A.L10.end - 0.7, -62, -44);
  add(aK, A.L10.end - 0.25, -74, -2); add(aK, A.L10.end + 1.2, -74, -4);
  add(bK, c2, 22, 30); add(bK, A.L10.end - 0.7, 22, 30); add(bK, A.L10.end - 0.25, 74, -2); add(bK, A.L10.end + 1.2, 74, -4);
  aK.sort((a, b) => a[0] - b[0]);
  bK.sort((a, b) => a[0] - b[0]);
  const hA = path(t, aK);
  const hB = path(t, bK);
  // typing wiggle
  if (t > ty && t < ty + 1.5) {
    hA.y += Math.sin(t * 34) * 5;
    hB.y += Math.sin(t * 34 + 2) * 5;
    hA.x += Math.sin(t * 17) * 4;
  }
  // shapes
  if (t < 0.3 || t > 1.5) shB = "relax";
  if (t >= 0.3 && t <= 1.5) shB = "point";
  if (t > A.L1.start + 0.7 && t < A.L1.end) shB = "open";
  if (t > A.L1.end - 0.5 && t < A.L1.end + 0.3) shA = "open";
  if (t > TL.lightning && t < TL.lightning + 0.9) { shA = "open"; shB = "open"; }
  if (t > TL.lightning + 0.9 && t < A.L2.end + 0.2) shB = "fist";
  if (t > A.L3.start + 0.6 && t < TL.whack - 0.1) shB = "point";
  if (t > TL.whack && t < TL.whack + 1.5) shB = "open";
  if (t > A.L4.start + 1.4 && t < A.L4.end + 0.2) shA = "open";
  if (t > A.L5.start + 0.3 && t < A.L5.end + 0.2) { shA = "grip"; shB = "open"; }
  if (t > c1 + 0.2 && t < c1 + 1.9) { shA = "palm"; shB = "palm"; }
  if (t > c1 + 2.1 && t < c1 + 3.0) shB = "point";
  if (t > c2 + 0.5 && t < A.L10.end - 0.4) shA = "point";
  if (t > A.L10.end - 0.35) { shA = "palm"; shB = "palm"; }
  // glasses
  p.glasses = keys(t, [[0.3, 0], [0.75, 1]]);
  // body language
  const lookTV = keys(t, [[A.L1.start + 0.5, 0], [A.L1.start + 0.9, 0.38], [A.L1.end, 0.38], [A.L1.end + 0.3, 0]]);
  const flinch = lightningFlash(t) > 0.1 || (t > TL.lightning && t < TL.lightning + 0.4) ? smooth(seg(t, TL.lightning, TL.lightning + 0.08)) * (1 - smooth(seg(t, TL.lightning + 0.3, TL.lightning + 0.6))) : 0;
  const shake = t > A.L4.start + 1.5 && t < A.L4.end + 0.3 ? Math.sin((t - A.L4.start) * 7) * 0.06 : 0;
  const shrug = smooth(seg(t, A.L10.end - 0.4, A.L10.end - 0.1)) * (1 - smooth(seg(t, A.L10.end + 1.0, A.L10.end + 1.6)));
  const leanIn = keys(t, [[A.L5.start, 0], [A.L5.start + 0.6, 1], [A.L5.end, 1], [A.L5.end + 0.4, 0]]) * 0.08 + keys(t, [[c1 + 1.5, 0], [c1 + 2.3, 1], [c1 + 3, 0]]) * 0.04;
  Object.assign(p, {
    hA: { x: hA.x, y: hA.y }, hB: { x: hB.x, y: hB.y }, shA, shB,
    headTurn: lookTV * 0.6 + flinch * -0.3 + shake, headTilt: Math.sin(t * 0.7) * 0.02 + shrug * -0.14 + flinch * 0.1,
    headNod: -flinch * 0.15 + (t > TL.whack && t < TL.whack + 1 ? 0.2 : 0) + shrug * -0.05,
    lean: leanIn - flinch * 0.06 - shrug * 0.07, chest: Math.sin(t * 1.9) * 0.012 - flinch * 0.05 + shrug * -0.04,
    aFront: true, bendA: 1, bendB: -1,
  });
  // speaking: energy goes to face + hands; slight head bob on stressed syllables
  const lip = speakerLip("host", t);
  if (lip) p.headNod = (p.headNod || 0) + Math.sin(t * 6.5) * 0.02;
  void gl;
  return p;
}

export function hostWear(): Wear {
  return {};
}

// ---------------- set ----------------
function drawCat(ctx: Ctx, t: number, x: number, y: number) {
  const fl = lightningFlash(t);
  const startled = smooth(seg(t, TL.lightning, TL.lightning + 0.1)) * (1 - smooth(seg(t, TL.lightning + 0.7, TL.lightning + 1.6)));
  const col = "#2b2533";
  const sh = "#171320";
  ctx.save();
  ctx.translate(x, y);
  // tail flick
  const tail = Math.sin(t * 2.3) * 0.5 + Math.sin(t * 5.1) * 0.15 + startled * 0.9;
  ctx.save();
  ctx.translate(46, -26);
  ctx.rotate(tail - 0.4);
  cel(ctx, (ox, oy) => capsulePath(ctx, ox, oy, 12 + ox, -64 + oy, 8 + startled * 5, 7 + startled * 5), col, sh, 4, LIGHT, 5);
  ctx.restore();
  const arch = startled * 20;
  cel(ctx, (ox, oy) => ellipsePath(ctx, ox, -34 - arch * 0.6 + oy, 48, 36 + arch * 0.4), col, sh, 5, LIGHT, 8);
  // head
  const hx = -32 - startled * 4;
  const hy = -78 - arch * 0.2 + Math.sin(t * 1.1) * 1;
  cel(ctx, (ox, oy) => ellipsePath(ctx, hx + ox, hy + oy, 30, 26), col, sh, 5, LIGHT, 6);
  for (const s of [-1, 1]) {
    const back = startled * 8;
    cel(ctx, (ox, oy) => { ctx.moveTo(hx + s * 10 + ox, hy - 16 + oy); ctx.lineTo(hx + s * 26 + ox, hy - 42 + back + oy); ctx.lineTo(hx + s * 28 + ox, hy - 10 + oy); ctx.closePath(); }, col, sh, 4, LIGHT, 4);
  }
  const blink = fl > 0 ? 0 : frac(t / 3.4) < 0.04 ? 1 : 0;
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#ffd84a";
    ctx.beginPath();
    ctx.ellipse(hx + s * 11, hy - 2, 6 + startled * 3, blink ? 0.8 : 7 + startled * 4, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = OL;
    ctx.beginPath();
    ctx.ellipse(hx + s * 11 + (startled ? 0 : Math.sin(t * 0.6) * 2), hy - 2, startled ? 1.2 : 2.2, blink ? 0.5 : 6, 0, 0, TAU);
    ctx.fill();
  }
  lineStroke(ctx, [hx - 3, hy + 10, hx, hy + 13, hx + 3, hy + 10], "#e88", 3);
  ctx.restore();
}

function drawWindow(ctx: Ctx, t: number, cam: Cam) {
  const x0 = -470, y0 = -1130, w = 280, h = 440;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  const bands = ["#243474", "#33448c", "#4a5aa2", "#6a74b4"];
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(x0, y0 + (h / 4) * i, w, h / 4 + 1);
  });
  // far storm clouds drift (slowest layer)
  layer(ctx, cam, 0.55, () => {
    for (let i = 0; i < 4; i++) {
      const cx = x0 - 200 + ((i * 260 + t * 14) % 900);
      cloud(ctx, cx, y0 + 70 + (i % 2) * 60, 1.3, "#5b6598", "#46508a");
    }
  });
  layer(ctx, cam, 0.7, () => {
    ctx.fillStyle = "#1a2252";
    for (let i = 0; i < 9; i++) {
      const bw = 50 + hash(i) * 40;
      const bh = 120 + hash(i + 9) * 160;
      const bx = x0 - 30 + i * 62;
      ctx.fillRect(bx, y0 + h - bh - 30, bw, bh + 30);
      for (let k = 0; k < 6; k++) {
        const on = hash(i * 13 + k + Math.floor(t * 0.35 + hash(i + k) * 5)) > 0.45;
        if (on) {
          ctx.fillStyle = "#ffd36a";
          ctx.fillRect(bx + 8 + (k % 2) * 22, y0 + h - bh - 14 + Math.floor(k / 2) * 34, 10, 14);
          ctx.fillStyle = "#1a2252";
        }
      }
    }
  });
  layer(ctx, cam, 0.85, () => {
    ctx.fillStyle = "#101840";
    for (let i = 0; i < 6; i++) {
      const bh = 90 + hash(i + 40) * 110;
      ctx.fillRect(x0 + i * 62 - 10, y0 + h - bh, 56, bh);
    }
  });
  rainStreaks(ctx, x0, y0, w, h, t, -1, 40, "rgba(210,230,255,0.6)", 1100, 30);
  // lightning bolt
  const fl = lightningFlash(t);
  if (fl > 0.2) {
    ctx.beginPath();
    ctx.moveTo(x0 + 190, y0);
    const pts = [[-20, 80], [18, 120], [-24, 200], [14, 250], [-30, 340]];
    let bx = x0 + 190;
    let by = y0;
    for (const [dx, dy] of pts) {
      bx += dx;
      by = y0 + dy;
      ctx.lineTo(bx, by);
    }
    ctx.strokeStyle = "#fffbe0";
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,240,${0.55 * fl})`;
    ctx.fillRect(x0, y0, w, h);
  }
  // pane drips running down the glass
  for (let i = 0; i < 5; i++) {
    const px = x0 + 30 + i * 58 + hash(i) * 20;
    const py = y0 + ((t * (40 + i * 12) + i * 90) % (h + 40));
    ctx.fillStyle = "rgba(220,238,255,0.55)";
    ctx.beginPath();
    ctx.ellipse(px, py, 4, 7, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(px - 1, py - 40, 2, 40);
  }
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.moveTo(x0 + 40, y0);
  ctx.lineTo(x0 + 110, y0);
  ctx.lineTo(x0 + 10, y0 + h);
  ctx.lineTo(x0 - 20, y0 + h);
  ctx.fill();
  ctx.restore();
  // frame
  ctx.strokeStyle = OL;
  ctx.lineWidth = 12;
  ctx.strokeRect(x0, y0, w, h);
  ctx.strokeStyle = "#7a5237";
  ctx.lineWidth = 6;
  ctx.strokeRect(x0, y0, w, h);
  lineStroke(ctx, [x0 + w / 2, y0, x0 + w / 2, y0 + h], "#7a5237", 8);
  lineStroke(ctx, [x0, y0 + h / 2, x0 + w, y0 + h / 2], "#7a5237", 8);
  ctx.fillStyle = "#6a452c";
  ctx.fillRect(x0 - 24, y0 + h, w + 48, 22);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 5;
  ctx.strokeRect(x0 - 24, y0 + h, w + 48, 22);
  // curtains billowing in the fan breeze, shuddering with thunder
  const breeze = 0.6 + 0.4 * Math.sin(t * 0.7) + lightningFlash(t) * 1.4;
  for (const side of [-1, 1]) {
    const cx = side < 0 ? x0 - 36 : x0 + w + 36;
    ctx.beginPath();
    ctx.moveTo(cx - 36, y0 - 30);
    ctx.lineTo(cx + 36, y0 - 30);
    for (let k = 0; k <= 12; k++) {
      const yy = y0 - 30 + (k / 12) * (h + 60);
      const sway = Math.sin(t * 1.6 + k * 0.5 + side) * 6 * breeze * (k / 12) + breeze * 8 * (k / 12) * (k / 12) * side * -1;
      ctx.lineTo(cx + 36 + sway, yy);
    }
    for (let k = 12; k >= 0; k--) {
      const yy = y0 - 30 + (k / 12) * (h + 60);
      const sway = Math.sin(t * 1.6 + k * 0.5 + side) * 6 * breeze * (k / 12) + breeze * 8 * (k / 12) * (k / 12) * side * -1;
      ctx.lineTo(cx - 36 + sway, yy + Math.sin(k + t) * 2);
    }
    ctx.closePath();
    ctx.fillStyle = "#e0566a";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.fillStyle = "#b53a50";
    for (let k = 0; k < 3; k++) ctx.fillRect(cx - 28 + k * 22 + side * 0, y0 - 28, 6, h + 56);
  }
}

function drawFan(ctx: Ctx, t: number, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  lineStroke(ctx, [0, -400, 0, -40], OL, 14);
  lineStroke(ctx, [0, -400, 0, -40], "#8a8f9c", 8);
  const wob = Math.sin(t * 3.1) * 3;
  const th = t * 11;
  for (const [ghost, alpha] of [[0.35, 0.18], [0.18, 0.28], [0, 1]] as Array<[number, number]>) {
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 4; i++) {
      const a = th - ghost + (i * Math.PI) / 2;
      const bx = Math.cos(a) * 190;
      const by = Math.sin(a) * 34 + wob * Math.cos(a);
      const depth = Math.sin(a);
      cel(ctx, (ox, oy) => capsulePath(ctx, Math.cos(a) * 40 + ox, Math.sin(a) * 8 + oy, bx + ox, by + oy, 15 + depth * 3, 20 + depth * 5), "#6b4a35", "#4a3223", 4, LIGHT, 6);
    }
  }
  ctx.globalAlpha = 1;
  cel(ctx, (ox, oy) => ellipsePath(ctx, ox, oy - 4, 46, 26), "#c9ced8", "#9299a8", 5, LIGHT, 8);
  ctx.restore();
}

function drawTV(ctx: Ctx, t: number) {
  const x = 170, y = -1130, w = 300, h = 210;
  cel(ctx, (ox, oy) => rrPath(ctx, x - 12 + ox, y - 12 + oy, w + 24, h + 24, 18), "#2a2a36", "#16161e", 6, LIGHT, 8);
  ctx.save();
  ctx.beginPath();
  rrPath(ctx, x, y, w, h, 10);
  ctx.clip();
  const flick = 0.92 + noise(t * 9, 4) * 0.08;
  ctx.fillStyle = "#1c3b8c";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#2a58c8";
  ctx.fillRect(x, y + 70, w, h - 70);
  // moving border graphic
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -t * 30;
  ctx.beginPath();
  ctx.moveTo(x, y + 150);
  for (let i = 0; i <= 10; i++) ctx.lineTo(x + (i * w) / 10, y + 150 + Math.sin(i * 1.7) * 18);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ff3d3d";
  ctx.beginPath();
  ctx.arc(x + 80 + ((t * 40) % 200), y + 132 + Math.sin(t * 3) * 6, 10, 0, TAU);
  ctx.fill();
  // headline banner
  ctx.fillStyle = "#d81f26";
  ctx.fillRect(x, y + 8, 170, 46);
  txt(ctx, "ব্রেকিং নিউজ", x + 85, y + 32, 28, "#fff", 900);
  // ticker scroll
  ctx.fillStyle = "#101428";
  ctx.fillRect(x, y + h - 44, w, 44);
  const msg = "আপা বর্ডারে! অনলাইনে হইচই  ●  কামব্যাক নাকি?  ●  লাইভ আপডেট  ●  ";
  ctx.font = `700 24px 'Noto Sans Bengali',sans-serif`;
  const mw = ctx.measureText(msg).width;
  const off = (t * 70) % mw;
  ctx.fillStyle = "#ffe14a";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(msg, x - off, y + h - 22);
  ctx.fillText(msg, x - off + mw, y + h - 22);
  ctx.fillStyle = `rgba(255,255,255,${0.06 * flick})`;
  ctx.fillRect(x, y + ((t * 50) % h), w, 6);
  ctx.restore();
  // screen glow on the wall (cel bands)
  ctx.fillStyle = "rgba(90,150,255,0.10)";
  ctx.beginPath();
  rrPath(ctx, x - 40, y - 40, w + 80, h + 80, 40);
  ctx.fill();
}

function drawNeon(ctx: Ctx, t: number) {
  const fl = lightningFlash(t);
  const stutter = fl > 0 ? (hash(Math.floor(t * 30)) > 0.5 ? 0.25 : 1) : 1;
  const a = stutter * (0.92 + Math.sin(t * 40) * 0.03);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = "rgba(255,79,163,0.28)";
  ctx.lineWidth = 34;
  ctx.beginPath();
  rrPath(ctx, -150, -1060, 300, 110, 55);
  ctx.stroke();
  ctx.strokeStyle = "#ff4fa3";
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = "#ffd0ea";
  ctx.lineWidth = 3;
  ctx.stroke();
  txt(ctx, "ভাইরাল ভাই", 0, -1005, 50, "#ffe0f1", 900, "center", "#ff4fa3", 9);
  ctx.restore();
}

function drawClock(ctx: Ctx, t: number) {
  const x = 330, y = -835;
  cel(ctx, (ox, oy) => ellipsePath(ctx, x + ox, y + oy, 62, 62), "#fbf7ea", "#d8d0b8", 8, LIGHT, 9);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    lineStroke(ctx, [x + Math.cos(a) * 50, y + Math.sin(a) * 50, x + Math.cos(a) * 57, y + Math.sin(a) * 57], OL, 3);
  }
  const sec = Math.floor(t) + smooth(frac(t) * 6) * 1;
  const secA = (sec / 60) * TAU - Math.PI / 2;
  const minA = ((t + 600) / 3600) * TAU - Math.PI / 2;
  const hrA = ((t + 600) / 43200) * TAU - 1.2;
  lineStroke(ctx, [x, y, x + Math.cos(hrA) * 30, y + Math.sin(hrA) * 30], OL, 6);
  lineStroke(ctx, [x, y, x + Math.cos(minA) * 44, y + Math.sin(minA) * 44], OL, 4);
  lineStroke(ctx, [x, y, x + Math.cos(secA) * 50, y + Math.sin(secA) * 50], "#d81f26", 2.4);
}

function drawPendant(ctx: Ctx, t: number, flicker: number) {
  const sw = Math.sin(t * 1.3) * 0.04 + lightningFlash(t) * 0.02;
  ctx.save();
  ctx.translate(-330, -1700);
  ctx.rotate(sw);
  lineStroke(ctx, [0, 0, 0, 380], OL, 6);
  cel(ctx, (ox, oy) => { ctx.moveTo(-34 + ox, 450 + oy); ctx.lineTo(34 + ox, 450 + oy); ctx.lineTo(16 + ox, 380 + oy); ctx.lineTo(-16 + ox, 380 + oy); ctx.closePath(); }, "#e8e2d4", "#b8b09c", 5, LIGHT, 6);
  ctx.fillStyle = `rgba(255,236,150,${flicker})`;
  ctx.beginPath();
  ctx.arc(0, 458, 15, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawDesk(ctx: Ctx, t: number) {
  // front panel
  cel(ctx, (ox, oy) => ctx.rect(-480 + ox, -236 + oy, 960, 260), "#2d3b5e", "#1d2742", 6, LIGHT, 18);
  ctx.fillStyle = "#ffcf3f";
  ctx.fillRect(-480, -200, 960, 8);
  ctx.fillStyle = "#ffcf3f";
  ctx.beginPath();
  ctx.arc(0, -110, 34, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.stroke();
  txt(ctx, "ভা", 0, -108, 34, "#1a1024", 900);
  // top
  cel(ctx, (ox, oy) => rrPath(ctx, -500 + ox, -272 + oy, 1000, 38, 10), "#c98a4b", "#98642f", 6, LIGHT, 10);
}

export function drawStudio(ctx: Ctx, view: View, cam: Cam, t: number, opts: { host?: boolean } = {}) {
  beginView(ctx, view, cam, t);
  const env = envFor(LIGHT, t, 0);
  const fl = lightningFlash(t);
  const flick = fl > 0 ? (hash(Math.floor(t * 28)) > 0.45 ? 0.35 : 1) : 0.95 + Math.sin(t * 50) * 0.03;
  // ----- far wall -----
  layer(ctx, cam, 0.93, () => {
    ctx.fillStyle = "#f2c25e";
    ctx.fillRect(-1900, -2600, 3800, 2600);
    ctx.fillStyle = "#e9b44a";
    for (let x = -1900; x < 1900; x += 140) ctx.fillRect(x, -2600, 70, 2600);
    // pendant lamp pool of light (cel bands), moves with the swinging lamp
    const sw = Math.sin(t * 1.3) * 0.04;
    ctx.fillStyle = `rgba(255,244,190,${0.16 * flick})`;
    ctx.beginPath();
    ctx.ellipse(-330 + sw * 450, -980, 360, 620, 0.25, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(255,244,190,${0.14 * flick})`;
    ctx.beginPath();
    ctx.ellipse(-330 + sw * 450, -1000, 220, 420, 0.25, 0, TAU);
    ctx.fill();
    drawWindow(ctx, t, cam);
    drawTV(ctx, t);
    drawNeon(ctx, t);
    drawClock(ctx, t);
    // shelf + cat
    cel(ctx, (ox, oy) => rrPath(ctx, -460 + ox, -540 + oy, 290, 18, 4), "#7a5237", "#573a27", 5, LIGHT, 6);
    drawCat(ctx, t, -320, -540);
    // wall shadow of the shelf
    ctx.fillStyle = "rgba(120,70,20,0.18)";
    ctx.fillRect(-460, -522, 290, 14);
    // baseboard
    ctx.fillStyle = "#8a5b36";
    ctx.fillRect(-1900, -48, 3800, 48);
  });
  // ceiling fan (spins continuously)
  layer(ctx, cam, 1.02, () => drawFan(ctx, t, 0, -1235));
  layer(ctx, cam, 1, () => drawPendant(ctx, t, flick));
  // floor
  ctx.fillStyle = "#a9754a";
  ctx.fillRect(-1900, 0, 3800, 700);
  ctx.fillStyle = "#946239";
  for (let x = -1900; x < 1900; x += 150) ctx.fillRect(x, 0, 6, 700);
  ctx.fillStyle = "rgba(40,20,10,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 8, 520, 20, 0, 0, TAU);
  ctx.fill();
  // chair back
  cel(ctx, (ox, oy) => rrPath(ctx, -110 + ox, -480 + oy, 220, 330, 40), "#3a3150", "#251f36", 6, LIGHT, 14);
  // ----- host -----
  if (opts.host !== false) {
    const p = hostPose(t);
    p.x = 0;
    p.y = 0;
    act(ctx, { ...HOST, scale: HOST_S }, p, HOST_FACE, t, speakerLip("host", t), hostWear(), env, HOST_BLINKS);
  }
  drawDesk(ctx, t);
  // ----- desk props -----
  const thunder = fl > 0.2 ? Math.sin(t * 90) * 3 : 0;
  // boom mic
  ctx.save();
  ctx.translate(-430, -272);
  lineStroke(ctx, [0, 0, 0, -150, 130, -178], OL, 14);
  lineStroke(ctx, [0, 0, 0, -150, 130, -178], "#8a8f9c", 7);
  ctx.translate(130, -178 + thunder);
  ctx.rotate(Math.sin(t * 1.4) * 0.03 + thunder * 0.01);
  cel(ctx, (ox, oy) => capsulePath(ctx, ox, oy, 46 + ox, 12 + oy, 17, 15), "#1d1d26", "#0b0b10", 5, LIGHT, 6);
  ctx.restore();
  // phone buzzing on the desk (rings on the Facebook beat)
  const buzz = t > A.L2.start + 1.0 && t < A.L2.start + 2.6;
  ctx.save();
  ctx.translate(-300 + (buzz ? Math.sin(t * 90) * 3 : 0), -274 + (buzz ? Math.sin(t * 77) * 1.5 : 0));
  ctx.rotate(buzz ? Math.sin(t * 60) * 0.03 : 0);
  cel(ctx, (ox, oy) => rrPath(ctx, -58 + ox, -14 + oy, 116, 14, 6), "#20202c", null, 4, LIGHT, 4);
  ctx.fillStyle = buzz ? "rgba(255,255,255,0.9)" : "rgba(120,190,255,0.8)";
  ctx.fillRect(-48, -12, 96, 6);
  if (buzz) for (let i = 0; i < 3; i++) lineStroke(ctx, [-72 - i * 10, -28 - i * 2, -62 - i * 10, -14], "#fff", 3);
  ctx.restore();
  // laptop (back of the lid) with a Facebook-ish sticker + likes bursting out
  cel(ctx, (ox, oy) => rrPath(ctx, 250 + ox, -430 + oy, 190, 156, 10), "#c3c8d4", "#8e95a6", 6, LIGHT, 8);
  ctx.fillStyle = "#2f7df6";
  ctx.fillRect(330, -380, 38, 38);
  txt(ctx, "f", 349, -361, 34, "#fff", 900);
  for (let i = 0; i < 5; i++) {
    const st = A.L2.start + 1.2 + i * 0.28;
    const u = (t - st) / 1.1;
    if (u > 0 && u < 1) likeIcon(ctx, 340 + Math.sin(u * 5 + i) * 40 + i * 14 - 28, -450 - u * 260, 0.8 + u * 0.3, 1 - u);
  }
  // mug + steam
  cel(ctx, (ox, oy) => rrPath(ctx, 120 + ox, -330 + oy, 54, 60, 8), "#f6f4ee", "#d4cfc4", 5, LIGHT, 6);
  ctx.beginPath();
  ctx.arc(176, -302, 14, -Math.PI / 2, Math.PI / 2);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 6;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const ph = frac(t * 0.5 + i * 0.33);
    ctx.beginPath();
    ctx.moveTo(135 + i * 14, -334);
    for (let k = 1; k <= 6; k++) ctx.lineTo(135 + i * 14 + Math.sin(k + t * 3 + i) * 5 + k * 0.5, -334 - k * 14 * (0.6 + ph));
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - ph)})`;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // paper pile: top sheet corner flutters in the fan's air
  cel(ctx, (ox, oy) => rrPath(ctx, -140 + ox, -286 + oy, 100, 14, 2), "#f6f4ee", "#d4cfc4", 4, LIGHT, 4);
  ctx.beginPath();
  ctx.moveTo(-132, -286);
  ctx.lineTo(-48, -286);
  ctx.lineTo(-48 + Math.sin(t * 6) * 10, -286 - 16 - Math.abs(Math.sin(t * 6)) * 10);
  ctx.closePath();
  ctx.fillStyle = "#fffdf6";
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 3;
  ctx.stroke();
  // ----- foreground: plant leaves + dust motes (move faster than the action layer) -----
  layer(ctx, cam, 1.35, () => {
    ctx.save();
    ctx.translate(-470, 130);
    cel(ctx, (ox, oy) => { ctx.moveTo(-60 + ox, 0 + oy); ctx.lineTo(60 + ox, 0 + oy); ctx.lineTo(44 + ox, 150 + oy); ctx.lineTo(-44 + ox, 150 + oy); ctx.closePath(); }, "#d9694a", "#a8452e", 7, LIGHT, 12);
    for (let i = 0; i < 6; i++) {
      const a = -1.2 + i * 0.5 + Math.sin(t * 1.3 + i) * 0.05;
      ctx.save();
      ctx.rotate(a);
      cel(ctx, (ox, oy) => { ctx.moveTo(ox, oy); ctx.quadraticCurveTo(60 + ox, -140 + oy, 20 + ox, -330 + oy); ctx.quadraticCurveTo(-60 + ox, -150 + oy, ox, oy); }, "#3f9a4f", "#27702f", 6, LIGHT, 12);
      ctx.restore();
    }
    ctx.restore();
  });
  layer(ctx, cam, 1.15, () => {
    ctx.fillStyle = "rgba(255,255,230,0.55)";
    for (let i = 0; i < 26; i++) {
      const px = -700 + hash(i) * 1400 + Math.sin(t * 0.4 + i) * 30;
      const py = -1500 + ((hash(i + 50) * 1800 + t * (10 + hash(i + 7) * 14)) % 1900);
      ctx.beginPath();
      ctx.arc(px, py, 2 + hash(i + 3) * 2, 0, TAU);
      ctx.fill();
    }
  });
  // lightning flash through the whole set
  if (fl > 0) {
    ctx.fillStyle = `rgba(235,240,255,${0.5 * fl})`;
    ctx.fillRect(cam.x - 1200, cam.y - 1600, 2400, 3200);
  }
  ctx.restore();
}

export function studioCam(t: number): Cam {
  const push = smooth(seg(t, 0, TL.studioEnd));
  const fl = lightningFlash(t);
  return { x: lerp(0, 10, push), y: lerp(-440, -430, push), z: lerp(1.1, 1.22, push), shake: fl > 0.2 ? 14 * fl : 0 };
}

export function closeCam(t: number): Cam {
  const push = smooth(seg(t, TL.closeStart, TL.endCard));
  return { x: lerp(-10, 0, push), y: lerp(-400, -420, push), z: lerp(1.95, 2.3, push) };
}

export function memeCam(t: number): Cam {
  const u = seg(t, LINES.L4.end, LINES.L6.start);
  return { x: 0, y: lerp(-445, -435, u), z: lerp(1.5, 1.7, u) };
}

export { clamp, easeOutBack, glowBands };
