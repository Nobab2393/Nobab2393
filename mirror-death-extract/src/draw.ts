// Cel-shaded character drawing: bold outlines, flat fills, ONE hard-edged shadow shape per surface.
import { ArmState, Body, Face, Head, Mouth, clamp, HandPose } from "./core";

export type C = CanvasRenderingContext2D;
export const OUT = "#14101f";

export interface Pal {
  skin: string;
  skinSh: string;
  hair: string;
  hairSh: string;
  jacket: string;
  jacketSh: string;
  shirt: string;
  pants: string;
  pantsSh: string;
  shoe: string;
  iris: string;
  evil?: boolean;
}

export const SHAYAN: Pal = {
  skin: "#f4b78e",
  skinSh: "#d98d63",
  hair: "#1f1d33",
  hairSh: "#43417a",
  jacket: "#2f7a8c",
  jacketSh: "#215865",
  shirt: "#f3efe6",
  pants: "#3d3f5e",
  pantsSh: "#2b2c45",
  shoe: "#6b4128",
  iris: "#4a2f1c",
};

export const REFLECT: Pal = {
  skin: "#bccbb6",
  skinSh: "#8ea28d",
  hair: "#0a0a10",
  hairSh: "#24342b",
  jacket: "#2a2f33",
  jacketSh: "#181b1e",
  shirt: "#9aa59a",
  pants: "#202026",
  pantsSh: "#15151a",
  shoe: "#1a1a1a",
  iris: "#9dff6a",
  evil: true,
};

export function shape(ctx: C, path: () => void, fill: string | null, lw = 6, stroke = OUT) {
  ctx.beginPath();
  path();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (lw) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

function rr(ctx: C, x: number, y: number, w: number, h: number, r: number) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export const roundedRect = rr;

function capsule(ctx: C, x0: number, y0: number, x1: number, y1: number, w: number, fill: string, lw = 6) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = w + lw * 2;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.lineWidth = w;
  ctx.strokeStyle = fill;
  ctx.stroke();
}

// ───────────────────────── EYES ─────────────────────────
function drawEye(ctx: C, cx: number, cy: number, side: number, open: number, f: Face, pal: Pal, brow: number) {
  const rx = 30;
  const o = clamp(open, 0, 1.3);
  const ry = 34 * o;
  const tilt = f.tilt;
  if (o < 0.12) {
    // fully closed lid (blink)
    ctx.beginPath();
    ctx.moveTo(cx - rx, cy + 2);
    ctx.quadraticCurveTo(cx, cy + 14, cx + rx, cy + 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = OUT;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + side * rx, cy + 2);
    ctx.lineTo(cx + side * (rx + 9), cy - 4);
    ctx.lineWidth = 5;
    ctx.stroke();
    return;
  }
  // eyeball
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = pal.evil ? "#050806" : "#ffffff";
  ctx.fill();
  ctx.save();
  ctx.clip();
  const ix = cx + f.lx * 11 * (o > 1.1 ? 0.6 : 1);
  const iy = cy + f.ly * 10;
  const ir = pal.evil ? 17 : 20;
  ctx.beginPath();
  ctx.arc(ix, iy, ir, 0, Math.PI * 2);
  ctx.fillStyle = pal.iris;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix, iy, pal.evil ? 5 : 10, 0, Math.PI * 2);
  ctx.fillStyle = pal.evil ? "#eaffd9" : OUT;
  ctx.fill();
  if (!pal.evil) {
    ctx.beginPath();
    ctx.arc(ix - 7, iy - 8, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    // one hard iris shadow crescent
    ctx.beginPath();
    ctx.arc(ix, iy, ir, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  // slanted lid for anger / sadness / doubt
  const inner = cx - side * rx;
  const outer = cx + side * rx;
  const yIn = cy - ry + Math.max(0, -tilt) * 24 + Math.max(0, -brow) * 6;
  const yOut = cy - ry + Math.max(0, tilt) * 15;
  if (yIn > cy - ry + 1 || yOut > cy - ry + 1) {
    ctx.beginPath();
    ctx.moveTo(inner + side * -6, yIn);
    ctx.lineTo(outer + side * 6, yOut);
    ctx.lineTo(outer + side * 6, cy - ry - 26);
    ctx.lineTo(inner + side * -6, cy - ry - 26);
    ctx.closePath();
    ctx.fillStyle = pal.skin;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(inner, yIn);
    ctx.lineTo(outer, yOut);
    ctx.lineWidth = 7;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineWidth = 9;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }
  // lash flick on outer corner
  ctx.beginPath();
  ctx.moveTo(outer, cy - 2);
  ctx.lineTo(outer + side * 9, cy - 9);
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
}

// ───────────────────────── MOUTH ─────────────────────────
function drawMouth(ctx: C, f: Face, m: Mouth, pal: Pal, active: boolean) {
  const evil = !!pal.evil;
  let w = m.w;
  let h = m.h;
  if (!active) {
    w = 0.9;
    h = f.mo;
  } else if (m.viseme !== "M") {
    h = Math.max(h, f.mo * 0.3);
  }
  const hw = 36 * w * f.mw;
  const c = f.smile * 15;
  const cornerY = -c * 0.6;
  const topMid = c * 0.35;
  const mouthY = 66;
  ctx.save();
  ctx.translate(0, mouthY);
  if (h < 0.06) {
    ctx.beginPath();
    ctx.moveTo(-hw, cornerY);
    ctx.quadraticCurveTo(0, 2 * topMid - cornerY, hw, cornerY);
    ctx.lineWidth = 7;
    ctx.strokeStyle = OUT;
    ctx.lineCap = "round";
    ctx.stroke();
    if (f.smile > 0.6) {
      // smile cheek lines
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-hw - 6, cornerY - 8);
      ctx.lineTo(-hw - 12, cornerY + 4);
      ctx.moveTo(hw + 6, cornerY - 8);
      ctx.lineTo(hw + 12, cornerY + 4);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const botMid = topMid + h * 58;
  const path = () => {
    ctx.moveTo(-hw, cornerY);
    ctx.quadraticCurveTo(0, 2 * topMid - cornerY, hw, cornerY);
    ctx.quadraticCurveTo(hw * 0.9, botMid + 4, 0, botMid + 2);
    ctx.quadraticCurveTo(-hw * 0.9, botMid + 4, -hw, cornerY);
    ctx.closePath();
  };
  ctx.beginPath();
  path();
  ctx.fillStyle = evil ? "#1a0508" : "#4a0f1c";
  ctx.fill();
  ctx.save();
  ctx.clip();
  // upper teeth strip
  const th = evil ? Math.min(26, 8 + h * 30) : Math.min(16, 4 + h * 20);
  ctx.fillStyle = evil ? "#e9ecd2" : "#ffffff";
  ctx.fillRect(-hw, topMid - 6, hw * 2, th + 6);
  if (evil) {
    ctx.fillStyle = "#e9ecd2";
    ctx.fillRect(-hw, botMid - 16, hw * 2, 20);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    for (let x = -hw + 8; x < hw; x += 11) {
      ctx.beginPath();
      ctx.moveTo(x, topMid - 4);
      ctx.lineTo(x, topMid + th);
      ctx.moveTo(x + 4, botMid - 16);
      ctx.lineTo(x + 4, botMid + 2);
      ctx.stroke();
    }
  } else if (h > 0.25) {
    ctx.beginPath();
    ctx.ellipse(0, botMid - 4, hw * 0.55, 11 + h * 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#e5707c";
    ctx.fill();
  }
  ctx.restore();
  ctx.beginPath();
  path();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUT;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
}

// ───────────────────────── HEAD (front) ─────────────────────────
export interface HeadOpts {
  t: number;
  blink: number;
  mouth: Mouth;
  speaking: boolean;
}

const HEAD_PATH = (ctx: C) => {
  ctx.moveTo(0, -112);
  ctx.bezierCurveTo(70, -112, 95, -60, 95, -5);
  ctx.bezierCurveTo(95, 55, 60, 118, 0, 118);
  ctx.bezierCurveTo(-60, 118, -95, 55, -95, -5);
  ctx.bezierCurveTo(-95, -60, -70, -112, 0, -112);
  ctx.closePath();
};

export function drawHeadFront(ctx: C, pal: Pal, f: Face, yaw: number, o: HeadOpts) {
  const trem = f.trem * Math.sin(o.t * 83) * 1.6;
  ctx.save();
  ctx.translate(trem, 0);
  // hair behind
  shape(ctx, () => {
    ctx.ellipse(0, -22, 106, 112, 0, 0, Math.PI * 2);
  }, pal.hair, 6);
  // ears
  for (const s of [-1, 1]) {
    shape(ctx, () => ctx.ellipse(s * 95, 8, 18, 24, 0, 0, Math.PI * 2), pal.skin, 5);
    ctx.beginPath();
    ctx.arc(s * 95, 10, 8, s > 0 ? -1.2 : Math.PI - 1.2 + 0.0, s > 0 ? 1.2 : Math.PI + 1.2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.skinSh;
    ctx.stroke();
  }
  // face
  shape(ctx, () => HEAD_PATH(ctx), pal.skin, 6);
  ctx.save();
  ctx.beginPath();
  HEAD_PATH(ctx);
  ctx.clip();
  // ONE hard shadow shape: viewer-right side of the face
  ctx.beginPath();
  ctx.moveTo(56, -120);
  ctx.bezierCurveTo(88, -50, 78, 50, 28, 128);
  ctx.lineTo(130, 128);
  ctx.lineTo(130, -120);
  ctx.closePath();
  ctx.fillStyle = pal.skinSh;
  ctx.fill();
  // shadow cast by the fringe
  ctx.fillStyle = pal.skinSh;
  ctx.fillRect(-110, -70, 220, 16);
  ctx.restore();
  ctx.beginPath();
  HEAD_PATH(ctx);
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUT;
  ctx.stroke();

  // evil: sunken eye circles + bleeding
  const fx = yaw * 20;
  ctx.save();
  ctx.translate(fx, 0);
  ctx.scale(1 - Math.abs(yaw) * 0.06, 1);
  if (pal.evil) {
    for (const s of [-1, 1]) {
      shape(ctx, () => ctx.ellipse(s * 48, 4, 38, 42, 0, 0, Math.PI * 2), "#4d5f52", 0);
    }
  }
  // eyes
  const eyeOpen = f.eye * o.blink;
  const tl = f.trem * Math.sin(o.t * 61) * 1.2;
  drawEye(ctx, -48, 0 + tl, -1, eyeOpen, f, pal, f.brow);
  drawEye(ctx, 48, 0 + tl, 1, eyeOpen, f, pal, f.brow);
  // nose (L-shaped line)
  ctx.beginPath();
  ctx.moveTo(5, 18);
  ctx.quadraticCurveTo(16, 32, 2, 36);
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.lineCap = "round";
  ctx.stroke();
  drawMouth(ctx, f, o.mouth, pal, o.mouth.active);
  ctx.restore();

  // fringe (hair front)
  shape(ctx, () => {
    ctx.moveTo(-100, -18);
    ctx.bezierCurveTo(-112, -132, 112, -152, 100, -18);
    ctx.lineTo(98, -54);
    ctx.lineTo(78, -70);
    ctx.lineTo(62, -50);
    ctx.lineTo(40, -86);
    ctx.lineTo(14, -54);
    ctx.lineTo(-8, -92);
    ctx.lineTo(-34, -58);
    ctx.lineTo(-58, -84);
    ctx.lineTo(-76, -54);
    ctx.lineTo(-100, -62);
    ctx.closePath();
  }, pal.hair, 6);
  // hair cel highlight (one hard band)
  shape(ctx, () => {
    ctx.moveTo(-72, -96);
    ctx.quadraticCurveTo(-8, -128, 54, -102);
    ctx.quadraticCurveTo(-4, -110, -72, -82);
    ctx.closePath();
  }, pal.hairSh, 0);
  // sideburns
  for (const s of [-1, 1]) {
    shape(ctx, () => {
      ctx.moveTo(s * 92, -40);
      ctx.lineTo(s * 99, 22);
      ctx.lineTo(s * 86, 4);
      ctx.closePath();
    }, pal.hair, 4);
  }
  // eyebrows (drawn over fringe so they always read)
  const sh = fx;
  for (const s of [-1, 1]) {
    const up = f.brow * 20 + (s === 1 ? f.asym * 18 : 0);
    const yo = -50 - up + (f.tilt > 0 ? f.tilt * 2 : 0);
    const yi = -50 - up - f.tilt * 15;
    const xo = s * 74 + sh;
    const xi = s * 22 + sh;
    ctx.beginPath();
    ctx.moveTo(xo, yo);
    ctx.quadraticCurveTo((xo + xi) / 2, (yo + yi) / 2 - 9 + f.asym * (s === 1 ? 6 : 0), xi, yi);
    ctx.lineWidth = 14;
    ctx.strokeStyle = OUT;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.strokeStyle = pal.hair === "#0a0a10" ? "#1f2a22" : "#2b2947";
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHeadBack(ctx: C, pal: Pal) {
  for (const s of [-1, 1]) {
    shape(ctx, () => ctx.ellipse(s * 95, 8, 18, 24, 0, 0, Math.PI * 2), pal.skin, 5);
  }
  shape(ctx, () => {
    ctx.moveTo(0, -116);
    ctx.bezierCurveTo(78, -116, 102, -60, 102, -2);
    ctx.bezierCurveTo(102, 50, 70, 92, 40, 104);
    ctx.lineTo(0, 94);
    ctx.lineTo(-40, 104);
    ctx.bezierCurveTo(-70, 92, -102, 50, -102, -2);
    ctx.bezierCurveTo(-102, -60, -78, -116, 0, -116);
    ctx.closePath();
  }, pal.hair, 6);
  shape(ctx, () => {
    ctx.moveTo(-60, -92);
    ctx.quadraticCurveTo(0, -122, 62, -90);
    ctx.quadraticCurveTo(0, -96, -60, -70);
    ctx.closePath();
  }, pal.hairSh, 0);
  // spiky tuft
  shape(ctx, () => {
    ctx.moveTo(-30, -112);
    ctx.lineTo(-16, -138);
    ctx.lineTo(0, -114);
    ctx.lineTo(18, -142);
    ctx.lineTo(32, -112);
    ctx.closePath();
  }, pal.hair, 5);
}

// ───────────────────────── HANDS ─────────────────────────
function finger(ctx: C, x0: number, y0: number, len: number, ang: number, w: number, fill: string) {
  capsule(ctx, x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len, w, fill, 3.5);
}

export function drawHand(ctx: C, x: number, y: number, ang: number, pose: HandPose, n: number, pal: Pal, side: number) {
  if (pose === "tied") return;
  ctx.save();
  ctx.translate(x, y);
  const upright = pose === "open" || pose === "palm" || pose === "count";
  ctx.rotate(upright ? -Math.PI / 2 + side * 0.12 : ang);
  const sk = pal.skin;
  switch (pose) {
    case "rest":
      shape(ctx, () => ctx.ellipse(10, 0, 30, 22, 0, 0, Math.PI * 2), sk, 5);
      for (let i = -1; i <= 1; i++) finger(ctx, 24, i * 11, 18, 0, 11, sk);
      break;
    case "fist":
    case "hold":
      shape(ctx, () => ctx.arc(10, 0, pose === "hold" ? 30 : 27, 0, Math.PI * 2), sk, 5);
      for (let i = 0; i < 4; i++) {
        shape(ctx, () => ctx.arc(30, -14 + i * 9.5, 7.5, 0, Math.PI * 2), sk, 3.5);
      }
      finger(ctx, 0, -20 * (side || 1), 28, -0.5 * (side || 1), 13, sk);
      break;
    case "point":
      finger(ctx, 24, -4, 56, 0, 13, sk);
      shape(ctx, () => ctx.arc(10, 2, 26, 0, Math.PI * 2), sk, 5);
      for (let i = 0; i < 3; i++) shape(ctx, () => ctx.arc(26, 8 + i * 8, 7.5, 0, Math.PI * 2), sk, 3.5);
      finger(ctx, 0, -14 * (side || 1), 26, -0.4 * (side || 1), 13, sk);
      break;
    case "count": {
      const k = Math.max(1, Math.min(4, n));
      for (let i = 0; i < k; i++) finger(ctx, 24, -15 + i * 10, 52, (i - (k - 1) / 2) * 0.11, 11.5, sk);
      shape(ctx, () => ctx.arc(10, 0, 26, 0, Math.PI * 2), sk, 5);
      finger(ctx, 0, 16 * (side || 1), 24, 0.5 * (side || 1), 12, sk);
      break;
    }
    case "open":
    case "palm":
      for (let i = 0; i < 4; i++) finger(ctx, 24, -17 + i * 11.5, 46 - (i === 0 || i === 3 ? 6 : 0), (i - 1.5) * (pose === "open" ? 0.16 : 0.04), 11.5, sk);
      shape(ctx, () => rr(ctx, -16, -26, 46, 52, 18), sk, 5);
      finger(ctx, -2, 18 * (side || 1), 30, 0.9 * (side || 1), 13, sk);
      break;
    default:
      shape(ctx, () => ctx.arc(10, 0, 24, 0, Math.PI * 2), sk, 5);
  }
  ctx.restore();
}

// 2-bone IK for arms
function ik(sx: number, sy: number, tx: number, ty: number, a: number, b: number, side: number) {
  const dx = tx - sx;
  const dy = ty - sy;
  let d = Math.hypot(dx, dy);
  if (d < 250) {
    // cartoon squash: tuck the arm when the hand is close to the shoulder
    const sq = clamp(d / 250, 0.6, 1);
    a *= sq;
    b *= sq;
  }
  const maxD = (a + b) * 0.985;
  if (d > maxD) {
    // cartoon stretch when reaching far
    const k = d / maxD;
    a *= k;
    b *= k;
  }
  d = Math.max(d, 40);
  const base = Math.atan2(dy, dx);
  const A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const e1 = { x: sx + Math.cos(base + A) * a, y: sy + Math.sin(base + A) * a };
  const e2 = { x: sx + Math.cos(base - A) * a, y: sy + Math.sin(base - A) * a };
  const score = (e: { x: number; y: number }) => e.y + 0.3 * side * (e.x - sx);
  const out = score(e1) >= score(e2) ? e1 : e2;
  return { elbow: out, hand: { x: sx + dx, y: sy + dy } };
}

// ───────────────────────── SHAYAN ─────────────────────────
export interface ShayanState {
  face: Face;
  head: Head;
  body: Body;
  armL: ArmState;
  armR: ArmState;
  mouth: Mouth;
  blink: number;
  t: number;
  rope: number; // 0 tied .. 1 gone
  legs: boolean;
}

export const NECK = { x: 540, y: 880 };

function drawRope(ctx: C, rope: number) {
  if (rope >= 1) return;
  const fall = rope * rope;
  ctx.save();
  ctx.globalAlpha = 1 - clamp((rope - 0.55) / 0.45, 0, 1);
  ctx.translate(0, fall * 420);
  ctx.rotate(rope * 0.25);
  const bands = [105, 215];
  for (const y of bands) {
    shape(ctx, () => rr(ctx, -206, y, 412, 30, 10), "#a8763f", 5);
    ctx.strokeStyle = "#6e4a24";
    ctx.lineWidth = 4;
    for (let x = -190; x < 200; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.lineTo(x + 14, y + 26);
      ctx.stroke();
    }
  }
  shape(ctx, () => ctx.ellipse(30, 120, 24, 20, 0, 0, Math.PI * 2), "#8e5f2f", 5);
  ctx.restore();
}

export function drawShayan(ctx: C, s: ShayanState, pal: Pal = SHAYAN) {
  const { t } = s;
  const breath = Math.sin((t * Math.PI * 2) / 3.6);
  const idleX = Math.sin((t * Math.PI * 2) / 6.5) * 4 + s.body.sway;
  const shiver = s.body.shake * Math.sin(t * 77) * 1.8;
  const lean = s.body.lean;
  const shr = s.body.shrink;
  ctx.save();
  ctx.translate(NECK.x, NECK.y);

  // legs (seated, frontal)
  if (s.legs) {
    const shift = Math.sin((t * Math.PI * 2) / 11) * 5; // weight shift foot to foot
    for (const side of [-1, 1]) {
      const kx = side * 78;
      const lift = side > 0 ? Math.max(0, shift) : Math.max(0, -shift);
      ctx.save();
      ctx.translate(0, 0);
      shape(ctx, () => rr(ctx, kx - 62, 288, 124, 100, 40), pal.pants, 6);
      shape(ctx, () => rr(ctx, kx - 50 + side * 4, 378, 100, 170 - lift * 0.4, 28), pal.pants, 6);
      // hard pants shadow on the viewer-right edge
      ctx.save();
      ctx.beginPath();
      rr(ctx, kx - 50 + side * 4, 378, 100, 170 - lift * 0.4, 28);
      ctx.clip();
      ctx.fillStyle = pal.pantsSh;
      ctx.fillRect(kx + 18, 370, 60, 200);
      ctx.restore();
      shape(ctx, () => ctx.ellipse(kx + side * 8, 552 - lift * 0.4, 66, 28, 0, 0, Math.PI * 2), pal.shoe, 6);
      ctx.restore();
    }
  }

  // tied arms hang BEHIND the torso
  const shoulderY = 52 - breath * 3.5 - shr * 8;
  const SH = { L: { x: -142 + idleX * 0.3, y: shoulderY }, R: { x: 142 + idleX * 0.3, y: shoulderY } };
  const arms = [
    { st: s.armL, sh: SH.L, side: -1 },
    { st: s.armR, sh: SH.R, side: 1 },
  ];
  const drawArm = (st: ArmState, sh: { x: number; y: number }, side: number) => {
    const tied = st.pose === "tied";
    const tx = tied ? side * 186 : st.x - NECK.x + shiver;
    const ty = tied ? 485 : st.y - NECK.y + lean * 0.4;
    const r = ik(sh.x, sh.y + lean * 0.4, tx, ty, 205, 205, side);
    // sleeve: outline, fill, ONE hard shadow stripe
    const seg = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineWidth = 56;
      ctx.strokeStyle = OUT;
      ctx.stroke();
    };
    const fill = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineWidth = 43;
      ctx.strokeStyle = pal.jacket;
      ctx.stroke();
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const L = Math.hypot(dx, dy) || 1;
      const nx = (-dy / L) * 11;
      const ny = (dx / L) * 11;
      const sgn = nx > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * sgn, a.y + ny * sgn);
      ctx.lineTo(b.x + nx * sgn, b.y + ny * sgn);
      ctx.lineWidth = 12;
      ctx.strokeStyle = pal.jacketSh;
      ctx.stroke();
    };
    seg(sh, r.elbow);
    seg(r.elbow, r.hand);
    fill(sh, r.elbow);
    fill(r.elbow, r.hand);
    // elbow joint cover
    ctx.beginPath();
    ctx.arc(r.elbow.x, r.elbow.y, 21.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.jacket;
    ctx.fill();
    // cuff
    const ang = Math.atan2(r.hand.y - r.elbow.y, r.hand.x - r.elbow.x);
    if (!tied) {
      ctx.save();
      ctx.translate(r.hand.x, r.hand.y);
      ctx.rotate(ang);
      shape(ctx, () => rr(ctx, -14, -24, 20, 48, 6), pal.shirt, 4);
      ctx.restore();
      drawHand(ctx, r.hand.x + Math.cos(ang) * 8, r.hand.y + Math.sin(ang) * 8, ang, st.pose, st.n, pal, side);
    }
  };
  const tiedBehind = s.armL.pose === "tied" && s.armR.pose === "tied";
  if (tiedBehind) for (const a of arms) drawArm(a.st, a.sh, a.side);

  // upper body
  ctx.save();
  ctx.translate(idleX, lean * 0.6);
  const sc = 1 + lean * 0.0008;
  ctx.translate(0, 300);
  ctx.scale(sc * (1 + breath * 0.006) * (1 - shr * 0.02), sc * (1 + breath * 0.014) * (1 - shr * 0.04));
  ctx.translate(0, -300);
  // torso
  const torso = () => {
    ctx.moveTo(-60, -6);
    ctx.bezierCurveTo(-120, -6, -192, 18, -198, 92);
    ctx.lineTo(-204, 305);
    ctx.lineTo(204, 305);
    ctx.lineTo(198, 92);
    ctx.bezierCurveTo(192, 18, 120, -6, 60, -6);
    ctx.closePath();
  };
  shape(ctx, torso, pal.jacket, 7);
  ctx.save();
  ctx.beginPath();
  torso();
  ctx.clip();
  ctx.fillStyle = pal.jacketSh; // one hard shadow shape
  ctx.beginPath();
  ctx.moveTo(96, -10);
  ctx.bezierCurveTo(130, 80, 118, 200, 150, 310);
  ctx.lineTo(220, 310);
  ctx.lineTo(220, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // neck + collar
  shape(ctx, () => rr(ctx, -34, -52, 68, 70, 14), pal.skin, 6);
  ctx.save();
  ctx.beginPath();
  rr(ctx, -34, -52, 68, 70, 14);
  ctx.clip();
  ctx.fillStyle = pal.skinSh;
  ctx.fillRect(-40, -52, 80, 32); // chin shadow
  ctx.restore();
  shape(ctx, () => {
    ctx.moveTo(-50, -10);
    ctx.lineTo(0, 78);
    ctx.lineTo(50, -10);
    ctx.lineTo(34, -26);
    ctx.lineTo(0, 22);
    ctx.lineTo(-34, -26);
    ctx.closePath();
  }, pal.shirt, 5);
  ctx.beginPath();
  ctx.moveTo(0, 78);
  ctx.lineTo(0, 300);
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.restore();

  // free arms in FRONT of the torso
  if (!tiedBehind) for (const a of arms) drawArm(a.st, a.sh, a.side);

  // ropes over the torso
  ctx.save();
  ctx.translate(idleX, lean * 0.6);
  drawRope(ctx, s.rope);
  ctx.restore();

  // head
  ctx.save();
  const open = s.mouth.speaking ? s.mouth.h : 0;
  ctx.translate(idleX * 1.2 + shiver + s.head.pull * -0.0, -138 + s.head.nod + lean * 0.7 + breath * -2 + shr * 8 + open * 5 - s.head.pull * 0.35);
  ctx.rotate(s.head.tilt + Math.sin((t * Math.PI * 2) / 7.3) * 0.012);
  const ps = 1 - s.head.pull / 500;
  ctx.scale(ps, ps);
  drawHeadFront(ctx, pal, s.face, s.head.yaw, { t, blink: s.blink, mouth: s.mouth, speaking: s.mouth.speaking });
  ctx.restore();
  ctx.restore();
}

// ───────────────────────── THE REFLECTION (in the mirror) ─────────────────────────
export function drawReflection(
  ctx: C,
  o: { t: number; turn: number; face: Face; mouth: Mouth; blink: number; tilt: number; jitter: number; breath: number },
) {
  const pal = REFLECT;
  ctx.save();
  ctx.translate(540, 470);
  ctx.scale(0.96, 0.96);
  // back of body (jacket seen from behind)
  const torso = () => {
    ctx.moveTo(-60, -6);
    ctx.bezierCurveTo(-120, -6, -192, 18, -198, 92);
    ctx.lineTo(-204, 330);
    ctx.lineTo(204, 330);
    ctx.lineTo(198, 92);
    ctx.bezierCurveTo(192, 18, 120, -6, 60, -6);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0, 0);
  ctx.scale(1 + o.breath * 0.005, 1 + o.breath * 0.012);
  shape(ctx, torso, pal.jacket, 7);
  ctx.save();
  ctx.beginPath();
  torso();
  ctx.clip();
  ctx.fillStyle = pal.jacketSh;
  ctx.beginPath();
  ctx.moveTo(-210, 60);
  ctx.bezierCurveTo(-130, 80, -120, 200, -150, 340);
  ctx.lineTo(-220, 340);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // back seam
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.lineTo(0, 320);
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.restore();
  // neck
  shape(ctx, () => rr(ctx, -34, -50, 68, 62, 14), pal.skin, 6);
  // head with the 180° snap
  ctx.save();
  ctx.translate(Math.sin(o.jitter * 40) * o.jitter * 7, -136 + o.breath * -2);
  ctx.rotate(o.tilt);
  const ang = Math.PI * (1 - o.turn);
  const sx = Math.cos(ang);
  ctx.scale(Math.max(0.06, Math.abs(sx)), 1);
  if (sx > 0) {
    drawHeadFront(ctx, pal, o.face, 0, { t: 0, blink: o.blink, mouth: o.mouth, speaking: o.mouth.speaking });
  } else {
    drawHeadBack(ctx, pal);
  }
  ctx.restore();
  ctx.restore();
}

// ───────────────────────── DEAD HANDS ─────────────────────────
export type Pt = { x: number; y: number };

function bez(p: Pt[], u: number): Pt {
  const v = 1 - u;
  return {
    x: v * v * v * p[0].x + 3 * v * v * u * p[1].x + 3 * v * u * u * p[2].x + u * u * u * p[3].x,
    y: v * v * v * p[0].y + 3 * v * v * u * p[1].y + 3 * v * u * u * p[2].y + u * u * u * p[3].y,
  };
}

const PALE = "#e6eadb";
const PALE_SH = "#a9b394";
const ROT = "#6f7d52";

export function deadArmPath(side: number): Pt[] {
  const m = side < 0 ? 1 : -1;
  const X = (x: number) => (side < 0 ? x : 1080 - x);
  void m;
  return [
    { x: X(480), y: 300 },
    { x: X(392), y: 470 },
    { x: X(372), y: 730 },
    { x: X(502), y: 868 },
  ];
}

// arm from the mirror (draw BEHIND Shayan's head)
export function drawDeadArm(ctx: C, side: number, p: number, t: number) {
  if (p <= 0) return;
  const pts = deadArmPath(side);
  const N = 36;
  const steps = Math.max(2, Math.floor(N * p));
  const line: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = (i / steps) * p;
    const b = bez(pts, u);
    const wob = Math.sin(u * 14 + t * 5) * 4 * (1 - p * 0.6);
    line.push({ x: b.x + wob, y: b.y });
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const strokePath = (w: number, c: string, ox = 0, oy = 0) => {
    ctx.beginPath();
    line.forEach((q, i) => (i ? ctx.lineTo(q.x + ox, q.y + oy) : ctx.moveTo(q.x + ox, q.y + oy)));
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  };
  strokePath(50, OUT);
  strokePath(36, PALE);
  strokePath(11, PALE_SH, 9 * (side < 0 ? 1 : -1), 3);
  // rot spots
  ctx.fillStyle = ROT;
  for (let i = 3; i < line.length; i += 5) {
    ctx.beginPath();
    ctx.arc(line[i].x + ((i * 7) % 9) - 4, line[i].y + ((i * 5) % 7) - 3, 5 + (i % 3) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// skeletal fingers wrapping the neck (draw IN FRONT of Shayan)
export function drawDeadHand(ctx: C, side: number, p: number, t: number) {
  if (p <= 0) return;
  const pts = deadArmPath(side);
  const end = bez(pts, Math.min(1, p));
  const curl = clamp((p - 0.82) / 0.18, 0, 1);
  const dir = side < 0 ? 1 : -1; // fingers reach across the throat
  const base = Math.atan2(pts[3].y - pts[2].y, pts[3].x - pts[2].x);
  ctx.save();
  ctx.translate(end.x, end.y);
  for (let i = 0; i < 5; i++) {
    const spread = (i - 2) * 0.3 * (1 - curl * 0.6);
    const a0 = base + spread + (1 - curl) * Math.sin(t * 9 + i) * 0.08;
    const l1 = 62 + (i === 2 ? 10 : 0) - (i === 0 ? 14 : 0);
    const l2 = 52;
    const x1 = Math.cos(a0) * l1;
    const y1 = Math.sin(a0) * l1;
    const a1 = a0 + dir * curl * 1.25 * (side < 0 ? 1 : 1) * (i === 0 ? 0.4 : 1) + (side < 0 ? 0.0 : 0);
    const x2 = x1 + Math.cos(a1) * l2;
    const y2 = y1 + Math.sin(a1) * l2;
    for (const [w, c] of [
      [24, OUT],
      [15, PALE],
    ] as [number, string][]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    // dirty fingernail
    ctx.beginPath();
    ctx.arc(x2, y2, 6, 0, Math.PI * 2);
    ctx.fillStyle = ROT;
    ctx.fill();
  }
  shape(ctx, () => ctx.ellipse(0, 0, 28, 24, base, 0, Math.PI * 2), PALE, 5);
  ctx.restore();
}

// ───────────────────────── SUBTITLES ─────────────────────────
export const FONT = '"Noto Sans Bengali","Hind Siliguri","Nirmala UI","Kohinoor Bangla","Bangla Sangam MN","Vrinda",Arial,sans-serif';

export function drawSubtitle(ctx: C, text: string, kind: "line" | "sfx" | "shayan", bottom = 1830, size = 66) {
  const words = text.split(/\s+/).filter(Boolean);
  let key = false;
  const toks: { w: string; key: boolean }[] = [];
  for (const raw of words) {
    if (raw.startsWith("*")) key = true;
    toks.push({ w: raw.replace(/\*/g, ""), key });
    if (raw.endsWith("*")) key = false;
  }
  ctx.save();
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = "alphabetic";
  const maxW = 940;
  const space = ctx.measureText(" ").width;
  const lines: { toks: typeof toks; w: number }[] = [];
  let cur: typeof toks = [];
  let cw = 0;
  for (const tk of toks) {
    const w = ctx.measureText(tk.w).width;
    if (cur.length && cw + space + w > maxW) {
      lines.push({ toks: cur, w: cw });
      cur = [];
      cw = 0;
    }
    cw += (cur.length ? space : 0) + w;
    cur.push(tk);
  }
  if (cur.length) lines.push({ toks: cur, w: cw });
  const lh = size * 1.28;
  lines.forEach((ln, li) => {
    const y = bottom - (lines.length - 1 - li) * lh;
    let x = 540 - ln.w / 2;
    for (const tk of ln.toks) {
      const w = ctx.measureText(tk.w).width;
      ctx.lineJoin = "round";
      ctx.lineWidth = size * 0.24;
      ctx.strokeStyle = "#0a0710";
      ctx.strokeText(tk.w, x, y);
      ctx.fillStyle = tk.key ? "#ffd60a" : kind === "sfx" ? "#9dff8a" : "#ffffff";
      ctx.fillText(tk.w, x, y);
      x += w + space;
    }
  });
  ctx.restore();
}
