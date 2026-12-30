// The one and only mechanic: young Bangladeshi man, blue shirt, rolled sleeves,
// brown pants, cap worn backwards. Jointed puppet with IK arms + planted feet.
// He never speaks – mouth is always closed / natural.
import {
  Ctx, Pt, INK, circle, clamp, easeOutBack, glow, ik, lerp, rr, fillStroke, pulse, sparkle, text, prog,
} from "./util";
import { directorAt, PoseName, FaceName } from "./script";

const SKIN = "#c98a5a";
const SKIN_D = "#a86a40";
const SHIRT = "#2f7de1";
const SHIRT_D = "#2160b8";
const PANTS = "#8b5a37";
const PANTS_D = "#6e4527";
const CAP = "#ffa31a";
const CAP_D = "#e07f00";
const HAIR = "#1c1515";

type Shape = "open" | "fist" | "thumb" | "point" | "flat";

interface P {
  lean: number;
  hipDX: number;
  hipDY: number;
  hA: Pt;
  hB: Pt;
  sA: Shape;
  sB: Shape;
  bA: number;
  bB: number;
  tilt: number;
  headDX: number;
  shakeX: number;
}

const base = (o: Partial<P> = {}): P => ({
  lean: 0, hipDX: 0, hipDY: 0, hA: [-100, -228], hB: [100, -228], sA: "open", sB: "open",
  bA: 1, bB: -1, tilt: 0, headDX: 0, shakeX: 0, ...o,
});

const HIPS_A: Pt = [-80, -250];
const HIPS_B: Pt = [80, -250];

const POSES: Record<PoseName, (t: number, s: number) => P> = {
  idle: (t) => base({ hipDX: Math.sin(t * 1.3) * 3, hA: [-100, -226 + Math.sin(t * 2) * 3], hB: [100, -226 + Math.cos(t * 2) * 3] }),
  hips: (t) => base({ hA: HIPS_A, hB: HIPS_B, sA: "fist", sB: "fist", hipDX: Math.sin(t * 1.4) * 4, tilt: Math.sin(t * 1.1) * 0.02 }),
  proud: (t) => base({ hA: HIPS_A, hB: HIPS_B, sA: "fist", sB: "fist", lean: 0.05, tilt: -0.05, hipDY: -3, hipDX: Math.sin(t * 2) * 3 }),
  thumbs: (t, s) => base({ hA: [-205, -445 + Math.sin(t * 6) * 6 - Math.max(0, 1 - s * 3) * 30], sA: "thumb", hB: HIPS_B, sB: "fist", bA: -1, lean: 0.04, tilt: -0.05, hipDY: -3 }),
  scratch: (t) => base({ hA: HIPS_A, sA: "fist", hB: [62 + Math.sin(t * 15) * 9, -548 + Math.cos(t * 15) * 5], sB: "open", bB: 1, tilt: 0.1, headDX: 4 }),
  idea: (t, s) => base({ hA: HIPS_A, sA: "fist", hB: [140, -590 - easeOutBack(s * 2.2) * 24 + 20], sB: "point", bB: 1, hipDY: -Math.max(0, 1 - s * 2.5) * 14, lean: -0.03 }),
  place: (t) => base({ hA: [-222, -318], hB: [-160, -285], sA: "flat", sB: "flat", bA: -1, bB: -1, lean: -0.14, headDX: -6, hipDX: -10, hipDY: 6, tilt: 0.02 + Math.sin(t * 8) * 0.01 }),
  shock: (t, s) => base({ hA: [-132, -505], hB: [132, -505], sA: "open", sB: "open", bA: -1, bB: 1, lean: 0.08 * Math.max(0, 1 - s * 2), hipDY: -Math.max(0, 1 - s * 3) * 12, shakeX: Math.sin(t * 60) * 3 * Math.max(0, 1 - s * 1.2) }),
  facepalm: (t, s) => base({ hA: HIPS_A, sA: "fist", hB: [18, -472], sB: "flat", bB: 1, tilt: 0.14, lean: -0.05, headDX: -4, hipDY: 6, shakeX: Math.sin(t * 40) * 2 * Math.max(0, 1 - s) }),
  panic: (t) => base({ hA: [-92 + Math.sin(t * 30) * 4, -505], hB: [92 + Math.cos(t * 30) * 4, -505], sA: "open", sB: "open", bA: -1, bB: 1, shakeX: Math.sin(t * 50) * 4, tilt: Math.sin(t * 20) * 0.03 }),
  worry: (t) => base({ hA: [-52, -338], hB: [52, -346], sA: "fist", sB: "fist", bA: 1, bB: -1, tilt: Math.sin(t * 1.5) * 0.03, hipDX: Math.sin(t * 1.2) * 3 }),
  point: (t) => base({ hA: [-262, -280 + Math.sin(t * 5) * 4], sA: "point", hB: HIPS_B, sB: "fist", bA: -1, lean: -0.08, tilt: 0.02, hipDY: 3 }),
  touch: (t) => base({ hA: [-255, -345], sA: "flat", bA: -1, hB: HIPS_B, sB: "fist", lean: -0.12, headDX: -6 }),
  hot: (t) => base({ hA: [-190 + Math.sin(t * 38) * 14, -400 + Math.cos(t * 38) * 14], sA: "open", bA: -1, hB: [150 + Math.sin(t * 22) * 18, -470], sB: "flat", bB: 1, lean: 0.1, shakeX: Math.sin(t * 40) * 2, tilt: -0.05 }),
  cheer: (t) => base({ hA: [-158 + Math.sin(t * 9) * 8, -612], hB: [158 + Math.sin(t * 9 + 1) * 8, -612], sA: "fist", sB: "fist", bA: -1, bB: 1, hipDY: Math.abs(Math.sin(t * 7)) * 12, lean: 0.03, tilt: Math.sin(t * 3.5) * 0.04 }),
  pull: (t) => base({ hA: [-250, -300], sA: "fist", bA: -1, hB: HIPS_B, sB: "fist", lean: -0.2, hipDX: -14, hipDY: 8, headDX: -8 }),
  throw: (t, s) => base({ hA: [-175, -560], hB: [-70, -595], sA: "open", sB: "open", bA: -1, bB: 1, lean: 0.06, hipDY: -6 }),
  explain: (t) => base({ hA: [-212 + Math.sin(t * 3) * 10, -388 + Math.cos(t * 3) * 8], sA: "flat", bA: -1, hB: HIPS_B, sB: "fist", lean: -0.03, tilt: Math.sin(t * 2) * 0.03, hipDX: Math.sin(t * 1.6) * 3 }),
};

interface F {
  eo: number; // eye openness
  pr: number; // pupil scale
  bLy: number; bLr: number; bRy: number; bRr: number; // brows
  mw: number; mc: number; mwob: number; // mouth width / curve / wobble
  blush: number;
  sweat: number;
  look: Pt;
}
const f = (o: Partial<F>): F => ({ eo: 1, pr: 1, bLy: 0, bLr: 0, bRy: 0, bRr: 0, mw: 22, mc: 0.35, mwob: 0, blush: 0, sweat: 0, look: [-0.6, 0], ...o });
const FACES: Record<FaceName, F> = {
  smile: f({}),
  proud: f({ bLy: -8, bRy: -8, mw: 36, mc: 0.7, blush: 1, eo: 0.9 }),
  confused: f({ bLy: -12, bLr: -0.35, bRy: 4, bRr: 0.25, mw: 22, mc: -0.12, mwob: 1, sweat: 1, look: [0.5, -0.5], pr: 0.9 }),
  idea: f({ eo: 1.12, bLy: -18, bRy: -18, mw: 38, mc: 0.8, blush: 0.6, pr: 1.15, look: [-0.2, -0.5] }),
  shock: f({ eo: 1.28, pr: 0.55, bLy: -22, bRy: -22, mw: 14, mc: 0, sweat: 1, look: [-0.4, 0] }),
  worry: f({ eo: 1.1, bLy: -6, bLr: 0.35, bRy: -6, bRr: -0.35, mw: 20, mc: -0.3, sweat: 0.6, look: [-0.7, -0.3] }),
  panic: f({ eo: 1.25, pr: 0.6, bLy: -20, bLr: 0.3, bRy: -20, bRr: -0.3, mw: 26, mc: -0.2, mwob: 1.4, sweat: 1, look: [-0.2, 0] }),
  focus: f({ bLy: 6, bLr: 0.15, bRy: 6, bRr: -0.15, mw: 18, mc: 0.05, look: [-0.9, 0.1], eo: 0.88 }),
  sad: f({ eo: 0.25, bLy: -4, bLr: 0.3, bRy: -4, bRr: -0.3, mw: 22, mc: -0.5, sweat: 1, look: [0, 0.4] }),
};

const bl = (a: number, b: number, u: number) => lerp(a, b, u);
function blendP(a: P, b: P, u: number): P {
  return {
    lean: bl(a.lean, b.lean, u), hipDX: bl(a.hipDX, b.hipDX, u), hipDY: bl(a.hipDY, b.hipDY, u),
    hA: [bl(a.hA[0], b.hA[0], u), bl(a.hA[1], b.hA[1], u)], hB: [bl(a.hB[0], b.hB[0], u), bl(a.hB[1], b.hB[1], u)],
    sA: u > 0.5 ? b.sA : a.sA, sB: u > 0.5 ? b.sB : a.sB, bA: bl(a.bA, b.bA, u), bB: bl(a.bB, b.bB, u),
    tilt: bl(a.tilt, b.tilt, u), headDX: bl(a.headDX, b.headDX, u), shakeX: bl(a.shakeX, b.shakeX, u),
  };
}
function blendF(a: F, b: F, u: number): F {
  return {
    eo: bl(a.eo, b.eo, u), pr: bl(a.pr, b.pr, u), bLy: bl(a.bLy, b.bLy, u), bLr: bl(a.bLr, b.bLr, u),
    bRy: bl(a.bRy, b.bRy, u), bRr: bl(a.bRr, b.bRr, u), mw: bl(a.mw, b.mw, u), mc: bl(a.mc, b.mc, u),
    mwob: bl(a.mwob, b.mwob, u), blush: bl(a.blush, b.blush, u), sweat: bl(a.sweat, b.sweat, u),
    look: [bl(a.look[0], b.look[0], u), bl(a.look[1], b.look[1], u)],
  };
}

export interface MechExt {
  x: number;
  floorY: number;
  hands?: { A?: Pt; B?: Pt } | null;
}

function drawHand(ctx: Ctx, x: number, y: number, shape: Shape, ang: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  if (shape === "thumb") {
    ctx.beginPath();
    rr(ctx, -10, -52, 20, 46, 10);
    fillStroke(ctx, SKIN, 6);
  }
  if (shape === "point") {
    ctx.save();
    ctx.rotate(ang === 0 ? -Math.PI / 2 : ang);
    rr(ctx, 6, -9, 54, 18, 9);
    fillStroke(ctx, SKIN, 6);
    ctx.restore();
  }
  if (shape === "flat") {
    ctx.save();
    ctx.rotate(ang);
    rr(ctx, -6, -19, 52, 38, 16);
    fillStroke(ctx, SKIN, 6);
    ctx.restore();
  }
  circle(ctx, 0, 0, shape === "fist" ? 25 : 24, SKIN, 6);
  if (shape === "fist" || shape === "thumb" || shape === "point") {
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-8, 8);
    ctx.moveTo(6, -12);
    ctx.lineTo(6, 8);
    ctx.lineWidth = 3;
    ctx.strokeStyle = SKIN_D;
    ctx.stroke();
  }
  if (shape === "open") {
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.rotate(i * 0.45 - Math.PI / 2 + (ang || 0) * 0);
      rr(ctx, 12, -7, 28, 14, 7);
      fillStroke(ctx, SKIN, 5);
      ctx.restore();
    }
    circle(ctx, 0, 0, 22, SKIN, 0);
  }
  ctx.restore();
}

function drawArm(ctx: Ctx, S: Pt, target: Pt, bend: number, shape: Shape, t: number) {
  const L = 112;
  const r = ik(S[0], S[1], target[0], target[1], L, L, bend);
  const E: Pt = [r.ex, r.ey];
  const H: Pt = [r.hx, r.hy];
  const cuffAt: Pt = [S[0] + (E[0] - S[0]) * 0.7, S[1] + (E[1] - S[1]) * 0.7];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // outline pass
  ctx.strokeStyle = INK;
  ctx.lineWidth = 50;
  ctx.beginPath();
  ctx.moveTo(S[0], S[1]);
  ctx.lineTo(E[0], E[1]);
  ctx.lineTo(H[0], H[1]);
  ctx.stroke();
  // skin
  ctx.strokeStyle = SKIN;
  ctx.lineWidth = 38;
  ctx.beginPath();
  ctx.moveTo(E[0], E[1]);
  ctx.lineTo(H[0], H[1]);
  ctx.moveTo(S[0], S[1]);
  ctx.lineTo(E[0], E[1]);
  ctx.stroke();
  // sleeve (rolled)
  ctx.strokeStyle = SHIRT;
  ctx.lineWidth = 52;
  ctx.beginPath();
  ctx.moveTo(S[0], S[1]);
  ctx.lineTo(cuffAt[0], cuffAt[1]);
  ctx.stroke();
  const ang = Math.atan2(E[1] - S[1], E[0] - S[0]);
  ctx.save();
  ctx.translate(cuffAt[0], cuffAt[1]);
  ctx.rotate(ang);
  rr(ctx, -9, -30, 18, 60, 8);
  fillStroke(ctx, "#5a9df0", 5);
  ctx.restore();
  const fa = Math.atan2(H[1] - E[1], H[0] - E[0]);
  drawHand(ctx, H[0], H[1], shape, shape === "point" ? fa : fa, t);
  return { E, H };
}

function eye(ctx: Ctx, x: number, y: number, sx: number, open: number, look: Pt, pr: number, sparkleEyes: boolean, t: number) {
  const ry = Math.max(1.5, 29 * open);
  ctx.beginPath();
  ctx.ellipse(x, y, 24 * sx, ry, 0, 0, Math.PI * 2);
  fillStroke(ctx, "#fff", 5);
  if (open < 0.2) {
    ctx.beginPath();
    ctx.moveTo(x - 20 * sx, y);
    ctx.quadraticCurveTo(x, y + 8 * (0.3 - open) * 10, x + 20 * sx, y);
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    return;
  }
  const px = x + look[0] * 9 * sx;
  const py = y + look[1] * 10;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, 24 * sx - 2, ry - 2, 0, 0, Math.PI * 2);
  ctx.clip();
  circle(ctx, px, py, 13.5 * pr * sx, INK, 0);
  circle(ctx, px - 4 * sx, py - 5, 4.6 * sx, "#fff", 0);
  if (sparkleEyes) sparkle(ctx, px + 4, py + 4, 5 + Math.sin(t * 12) * 1.5, "#fff", t * 2);
  ctx.restore();
}

function drawHead(ctx: Ctx, cx: number, cy: number, tilt: number, face: F, t: number, sparkleEyes: boolean) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  // cap brim (behind head, pointing back = screen-right)
  ctx.beginPath();
  ctx.moveTo(66, -62);
  ctx.quadraticCurveTo(140, -80, 176, -50);
  ctx.quadraticCurveTo(184, -34, 160, -32);
  ctx.quadraticCurveTo(116, -28, 70, -38);
  ctx.closePath();
  fillStroke(ctx, CAP_D, 6);
  // ear
  circle(ctx, 80, 14, 21, SKIN, 6);
  circle(ctx, 80, 14, 9, SKIN_D, 0);
  // head
  ctx.beginPath();
  ctx.ellipse(0, 0, 88, 90, 0, 0, Math.PI * 2);
  fillStroke(ctx, SKIN, 7);
  // hair fringe + sideburn (clipped to head)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 85, 87, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-100, -110);
  ctx.lineTo(100, -110);
  ctx.lineTo(100, 26);
  ctx.lineTo(66, 26);
  ctx.lineTo(60, -26);
  for (let i = 0; i <= 7; i++) {
    const x = 60 - i * 19;
    ctx.lineTo(x, i % 2 === 0 ? -24 : -38);
  }
  ctx.lineTo(-100, -34);
  ctx.closePath();
  ctx.fillStyle = HAIR;
  ctx.fill();
  ctx.restore();
  // face features (shifted left = 3/4 turn)
  const fx = -16;
  // blush
  ctx.fillStyle = `rgba(255,80,80,${0.32 * face.blush})`;
  ctx.beginPath();
  ctx.ellipse(fx - 52, 44, 16, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(fx + 56, 44, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  const blinkPh = (t * 0.33) % 1;
  const blink = blinkPh > 0.965 ? 0.08 : 1;
  const open = Math.min(face.eo, 1.3) * blink;
  eye(ctx, fx - 33, 2, 1.04, open, face.look, face.pr, sparkleEyes, t);
  eye(ctx, fx + 34, 2, 0.9, open, face.look, face.pr, sparkleEyes, t);
  // brows
  ctx.lineCap = "round";
  ctx.strokeStyle = HAIR;
  ctx.lineWidth = 10;
  ctx.save();
  ctx.translate(fx - 33, -40 + face.bLy);
  ctx.rotate(face.bLr);
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.quadraticCurveTo(0, -9, 24, 0);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(fx + 34, -40 + face.bRy);
  ctx.rotate(face.bRr);
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.quadraticCurveTo(0, -9, 22, 0);
  ctx.stroke();
  ctx.restore();
  // nose
  ctx.beginPath();
  ctx.arc(fx - 4, 30, 9, 0.2, Math.PI * 0.95);
  ctx.lineWidth = 5;
  ctx.strokeStyle = SKIN_D;
  ctx.stroke();
  // mouth: always closed / natural
  const my = 58;
  const mx = fx - 2;
  ctx.beginPath();
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1;
    const x = mx + u * face.mw;
    const y = my - face.mc * face.mw * 0.55 * (1 - u * u) * -1 + Math.sin(i * 1.3 + t * 26) * face.mwob * 3.2 * (1 - Math.abs(u) * 0.3);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // cap dome
  ctx.beginPath();
  ctx.moveTo(-94, -42);
  ctx.bezierCurveTo(-104, -136, 104, -136, 94, -42);
  ctx.quadraticCurveTo(0, -26, -94, -42);
  ctx.closePath();
  fillStroke(ctx, CAP, 7);
  ctx.beginPath();
  ctx.moveTo(0, -112);
  ctx.quadraticCurveTo(-16, -78, -10, -34);
  ctx.moveTo(0, -112);
  ctx.quadraticCurveTo(44, -80, 52, -38);
  ctx.moveTo(0, -112);
  ctx.quadraticCurveTo(-60, -84, -72, -42);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = CAP_D;
  ctx.stroke();
  circle(ctx, 0, -114, 7, CAP_D, 4);
  // strap + buckle on the front
  rr(ctx, -34, -48, 68, 15, 6);
  fillStroke(ctx, "#2b2b2b", 4);
  rr(ctx, -12, -50, 24, 19, 4);
  fillStroke(ctx, "#cfd3da", 4);
  ctx.restore();
}

function legPath(ctx: Ctx, hip: Pt, foot: Pt) {
  const r = ik(hip[0], hip[1], foot[0], foot[1], 102, 102, 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 64;
  ctx.beginPath();
  ctx.moveTo(hip[0], hip[1]);
  ctx.lineTo(r.ex, r.ey);
  ctx.lineTo(foot[0], foot[1] - 14);
  ctx.stroke();
  ctx.strokeStyle = PANTS;
  ctx.lineWidth = 52;
  ctx.stroke();
  // knee crease
  ctx.strokeStyle = PANTS_D;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(r.ex - 10, r.ey - 10);
  ctx.lineTo(r.ex + 14, r.ey + 6);
  ctx.stroke();
}

function shoe(ctx: Ctx, x: number, y: number) {
  ctx.beginPath();
  ctx.moveTo(x - 50, y);
  ctx.quadraticCurveTo(x - 58, y - 30, x - 24, y - 34);
  ctx.lineTo(x + 28, y - 36);
  ctx.quadraticCurveTo(x + 40, y - 12, x + 36, y);
  ctx.closePath();
  fillStroke(ctx, "#f4f6fb", 6);
  ctx.beginPath();
  rr(ctx, x - 54, y - 10, 94, 12, 6);
  fillStroke(ctx, "#3a3d52", 4);
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 24);
  ctx.lineTo(x - 6, y - 24);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ff5a4a";
  ctx.stroke();
}

export function drawBulb(ctx: Ctx, x: number, y: number, s: number, t: number) {
  if (s <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  glow(ctx, 0, 0, 110, "#ffe44d", 0.9);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + t * 0.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
    ctx.lineTo(Math.cos(a) * (76 + Math.sin(t * 14 + i) * 6), Math.sin(a) * (76 + Math.sin(t * 14 + i) * 6));
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#ffb400";
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  fillStroke(ctx, "#fff27a", 7);
  ctx.beginPath();
  ctx.moveTo(-14, 10);
  ctx.lineTo(-6, -8);
  ctx.lineTo(0, 6);
  ctx.lineTo(6, -8);
  ctx.lineTo(14, 10);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#e07f00";
  ctx.stroke();
  rr(ctx, -18, 38, 36, 24, 6);
  fillStroke(ctx, "#9aa2b5", 6);
  ctx.restore();
}

function sweatDrop(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.bezierCurveTo(26, 0, 20, 24, 0, 24);
  ctx.bezierCurveTo(-20, 24, -26, 0, 0, -30);
  fillStroke(ctx, "#8fe3ff", 5);
  ctx.beginPath();
  ctx.arc(-6, 8, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.restore();
}

export function drawMechanic(ctx: Ctx, t: number, ext: MechExt) {
  const d = directorAt(t);
  const pa = POSES[d.prevPose](t, d.since + 0.4);
  const pb = POSES[d.pose](t, d.since);
  const P0 = blendP(pa, pb, d.blend);
  const fa = FACES[d.prevFace];
  const fb = FACES[d.face];
  const F0 = blendF(fa, fb, d.blend);

  // external hand targets (installing parts etc.) – world → local
  const lx = ext.x;
  const ly = ext.floorY;
  const hands = d.pose === "place" || d.pose === "pull" ? ext.hands : null;
  const hAloc: Pt = hands?.A ? [hands.A[0] - lx, hands.A[1] - ly] : P0.hA;
  const hBloc: Pt = hands?.B ? [hands.B[0] - lx, hands.B[1] - ly] : P0.hB;
  const handsK = hands ? 1 : 0;
  const P = {
    ...P0,
    hA: [lerp(P0.hA[0], hAloc[0], handsK), lerp(P0.hA[1], hAloc[1], handsK)] as Pt,
    hB: [lerp(P0.hB[0], hBloc[0], handsK), lerp(P0.hB[1], hBloc[1], handsK)] as Pt,
  };
  if (hands?.A) P.sA = d.pose === "pull" || d.pose === "touch" ? (d.pose === "pull" ? "fist" : "flat") : "flat";
  if (hands?.B) P.sB = "flat";

  ctx.save();
  ctx.translate(lx + P.shakeX, ly);

  // ground shadow
  ctx.fillStyle = "rgba(30,20,60,0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 6, 150, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  const breathe = Math.sin(t * 2.4) * 3;
  const hip: Pt = [P.hipDX, -200 + P.hipDY + breathe * 0.4];

  // legs: feet planted, hips move
  const footA: Pt = [-58, 0];
  const footB: Pt = [64, 0];
  legPath(ctx, [hip[0] - 36, hip[1]], footA);
  legPath(ctx, [hip[0] + 36, hip[1]], footB);
  shoe(ctx, footA[0] - 4, 2);
  shoe(ctx, footB[0] - 4, 2);

  // torso (rotates about hip)
  ctx.save();
  ctx.translate(hip[0], hip[1]);
  ctx.rotate(P.lean);
  ctx.beginPath();
  ctx.moveTo(-64, 6);
  ctx.quadraticCurveTo(-74, -80, -84, -168);
  ctx.quadraticCurveTo(-80, -196, -40, -200);
  ctx.lineTo(40, -200);
  ctx.quadraticCurveTo(80, -196, 84, -168);
  ctx.quadraticCurveTo(74, -80, 64, 6);
  ctx.quadraticCurveTo(0, 26, -64, 6);
  ctx.closePath();
  fillStroke(ctx, SHIRT, 8);
  // belt
  ctx.beginPath();
  rr(ctx, -66, -8, 132, 22, 8);
  fillStroke(ctx, "#3b2a1a", 5);
  rr(ctx, -12, -6, 24, 18, 4);
  fillStroke(ctx, "#e6c34a", 4);
  // buttons + placket
  ctx.beginPath();
  ctx.moveTo(0, -196);
  ctx.lineTo(0, -10);
  ctx.lineWidth = 4;
  ctx.strokeStyle = SHIRT_D;
  ctx.stroke();
  for (let i = 0; i < 4; i++) circle(ctx, 0, -160 + i * 36, 5, "#dbe9ff", 3);
  // pocket + pen
  rr(ctx, 22, -140, 40, 44, 7);
  fillStroke(ctx, "#2a6fd0", 4);
  rr(ctx, 30, -160, 8, 30, 3);
  fillStroke(ctx, "#ff4d4d", 3);
  // collar
  ctx.beginPath();
  ctx.moveTo(-38, -204);
  ctx.lineTo(0, -166);
  ctx.lineTo(-6, -204);
  ctx.closePath();
  fillStroke(ctx, "#4b92ef", 5);
  ctx.beginPath();
  ctx.moveTo(38, -204);
  ctx.lineTo(0, -166);
  ctx.lineTo(6, -204);
  ctx.closePath();
  fillStroke(ctx, "#4b92ef", 5);
  // neck
  ctx.beginPath();
  rr(ctx, -24 + P.headDX * 0.3, -236, 48, 44, 12);
  fillStroke(ctx, SKIN_D, 6);
  ctx.restore();

  // shoulders in local coords
  const cr = Math.cos(P.lean);
  const sr = Math.sin(P.lean);
  const rot = (x: number, y: number): Pt => [hip[0] + x * cr - y * sr, hip[1] + x * sr + y * cr];
  const SA = rot(-74, -176);
  const SB = rot(74, -176);

  // arms (A = screen-left, nearest the machine)
  drawArm(ctx, SB, P.hB, P.bB, P.sB, t);
  drawArm(ctx, SA, P.hA, P.bA, P.sA, t);

  // head
  const headC = rot(P.headDX, -284);
  const sparkleEyes = d.face === "idea" || d.face === "proud";
  drawHead(ctx, headC[0], headC[1], P.lean + P.tilt, F0, t, sparkleEyes && d.since < 1.6);

  // ----- emotes (icons around the head) -----
  const s = d.since;
  if (d.face === "idea") {
    const k = easeOutBack(prog(s, 0.0, 0.35)) * (1 - prog(s, 1.9, 2.3));
    drawBulb(ctx, headC[0] + 40, headC[1] - 170, k, t);
  }
  const sw = F0.sweat;
  if (sw > 0.05) {
    const cyc = (t * 0.9) % 1;
    sweatDrop(ctx, headC[0] - 96, headC[1] - 40 + cyc * 70, 0.9 * sw * (1 - cyc * 0.5));
    if (d.face === "panic") sweatDrop(ctx, headC[0] + 100, headC[1] - 70 + ((t * 1.3 + 0.5) % 1) * 80, 0.8);
  }
  if (d.face === "confused") {
    const k = easeOutBack(prog(s, 0.1, 0.5));
    text(ctx, "?", headC[0] + 84, headC[1] - 120 + Math.sin(t * 3) * 6, { size: 82 * k, fill: "#fff", stroke: INK, lw: 10, weight: 800 });
  }
  if (d.face === "shock" || d.face === "panic") {
    const k = easeOutBack(prog(s, 0.0, 0.3));
    text(ctx, "!", headC[0] + 90, headC[1] - 128 + Math.sin(t * 20) * 3, { size: 100 * k, fill: "#ff4d4d", stroke: INK, lw: 10 });
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(headC[0] - 110 + i * 14, headC[1] - 118 - Math.abs(i) * 4);
      ctx.lineTo(headC[0] - 128 + i * 20, headC[1] - 142 - Math.abs(i) * 6);
      ctx.stroke();
    }
  }
  if (d.face === "proud" && s < 1.4) {
    const k = pulse(s, 0, 1.4, 0.3);
    sparkle(ctx, headC[0] - 108, headC[1] - 60 + Math.sin(t * 6) * 6, 22 * k, "#fff7a8", t * 2);
    sparkle(ctx, headC[0] + 110, headC[1] - 20 + Math.cos(t * 5) * 6, 17 * k, "#fff7a8", -t * 2);
  }
  ctx.restore();
}

/** world position of the mechanic's right hand reach (for UI anchoring) */
export const MECH_X = 925;
export const FLOOR_Y = 1470;
export { clamp };
