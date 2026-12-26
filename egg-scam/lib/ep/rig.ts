import { clamp, lerp, rotate, ik2, mix, hash } from "./util";
import type { Face } from "./face";

type Ctx = CanvasRenderingContext2D;

export interface CharDef {
  id: string;
  name: string;
  skin: string;
  skinShade: string;
  hair: string;
  hairShade: string;
  shirt: string;
  shirtShade: string;
  shirt2?: string;
  pants: string;
  pantsShade: string;
  shoe: string;
  outline: string;
  lip: string;
  teethCol: string;
  build: number;
  belly: number;
  legScale: number;
  torsoScale: number;
  headScale: number;
  hairStyle: "messy" | "topi" | "bald" | "bun" | "bob" | "cap";
  mustache: number;
  stubble: number;
  glasses: boolean;
  sleeves: "none" | "short" | "long";
  pattern: "plain" | "stripes" | "check";
  acc: ("jhola" | "gamchha" | "backpack" | "bag" | "paper")[];
  dress?: boolean;
  brow: string;
}

export interface HandT {
  x: number;
  y: number;
  curl: number;
  point: number;
  thumb: number;
  spread: number;
  rot: number;
  eb: number;
}
export interface Foot {
  x: number;
  y: number;
  a: number;
}
export interface Pose {
  x: number;
  y: number;
  lift: number;
  facing: number;
  view: "side" | "front" | "back";
  turn: number;
  h: number;
  lean: number;
  headTilt: number;
  breathe: number;
  fL: Foot;
  fR: Foot;
  hL: HandT;
  hR: HandT;
}
export interface Sec {
  tuft: number;
  bag: number;
  scarf: number;
  hem: number;
  wind: number;
}
export interface DrawOpts {
  pass: "shadow" | "body";
  time: number;
  blink: number;
  sec: Sec;
  scale?: number;
  propL?: (c: Ctx) => void;
  propR?: (c: Ctx) => void;
  shades?: number; // 0..1 sunglasses drop
  alpha?: number;
  seed?: number;
}

export const ANK = 24;
export const LIGHT = { x: -0.6, y: -0.8 };
let LX = -0.6;
let LY = -0.8;
let SM = false;
const SHADOW_COL = "#2a1840";

// ───────────── basic shape helpers ─────────────
function capsule(c: Ctx, x1: number, y1: number, x2: number, y2: number, r1: number, r2: number) {
  const th = Math.atan2(y2 - y1, x2 - x1);
  const nx = Math.cos(th + Math.PI / 2);
  const ny = Math.sin(th + Math.PI / 2);
  c.moveTo(x1 + nx * r1, y1 + ny * r1);
  c.lineTo(x2 + nx * r2, y2 + ny * r2);
  c.arc(x2, y2, r2, th + Math.PI / 2, th - Math.PI / 2, true);
  c.lineTo(x1 - nx * r1, y1 - ny * r1);
  c.arc(x1, y1, r1, th - Math.PI / 2, th - (3 * Math.PI) / 2, true);
  c.closePath();
}

type PathFn = (ox: number, oy: number) => void;

function shade(c: Ctx, path: (ox: number, oy: number) => void, base: string, sh: string | null, rot = 0, off = 14, outline: string | null = null, ow = 5) {
  if (SM) {
    c.beginPath();
    path(0, 0);
    c.fillStyle = SHADOW_COL;
    c.fill();
    return;
  }
  c.beginPath();
  path(0, 0);
  c.fillStyle = base;
  c.fill();
  if (sh) {
    c.save();
    c.beginPath();
    path(0, 0);
    c.clip();
    c.beginPath();
    c.rect(-1500, -1500, 3000, 3000);
    const [sx, sy] = rotate(LX, LY, -rot);
    path(sx * off, sy * off);
    c.fillStyle = sh;
    c.fill("evenodd");
    c.restore();
  }
  if (outline) {
    c.beginPath();
    path(0, 0);
    c.lineWidth = ow;
    c.strokeStyle = outline;
    c.lineJoin = "round";
    c.stroke();
  }
}

interface Seg {
  a: number[];
  b: number[];
  col: string;
  sh: string;
}
function chain(c: Ctx, segs: Seg[], outline: string, rot: number, ow = 5.5) {
  if (!SM) {
    c.fillStyle = outline;
    for (const s of segs) {
      c.beginPath();
      capsule(c, s.a[0], s.a[1], s.b[0], s.b[1], s.a[2] + ow, s.b[2] + ow);
      c.fill();
    }
  }
  for (const s of segs) {
    shade(c, (ox, oy) => capsule(c, s.a[0] + ox, s.a[1] + oy, s.b[0] + ox, s.b[1] + oy, s.a[2], s.b[2]), s.col, s.sh, rot, 12);
  }
}

// ───────────── hand ─────────────
function drawHand(c: Ctx, d: CharDef, h: HandT, rot: number, skin: string, skinSh: string) {
  const fy = [-9, -3, 3, 9];
  const fingers: { x: number; y: number; l: number; a: number; r: number }[] = [];
  for (let i = 0; i < 4; i++) {
    let curl = h.curl;
    if (i === 0) curl = h.curl * (1 - h.point);
    const l = 20 * (1 - curl * 0.85) + 2;
    const a = (i - 1.5) * h.spread * 0.2;
    fingers.push({ x: 25, y: fy[i] * (1 + h.spread * 0.25), l, a, r: lerp(5, 6.4, curl) });
  }
  const ta = lerp(-0.15, -1.3, h.thumb);
  const thumb = { x: 8, y: -11, l: lerp(14, 22, h.thumb), a: ta };
  const palm = (ox: number, oy: number) => {
    c.ellipse(14 + ox, oy, 17, 15, 0, 0, Math.PI * 2);
  };
  if (!SM) {
    c.fillStyle = d.outline;
    const ow = 5;
    c.beginPath();
    c.ellipse(14, 0, 17 + ow, 15 + ow, 0, 0, Math.PI * 2);
    c.fill();
    for (const f of fingers) {
      c.beginPath();
      capsule(c, f.x, f.y, f.x + Math.cos(f.a) * f.l, f.y + Math.sin(f.a) * f.l, f.r + ow, f.r + ow);
      c.fill();
    }
    c.beginPath();
    capsule(c, thumb.x, thumb.y, thumb.x + Math.cos(thumb.a) * thumb.l, thumb.y + Math.sin(thumb.a) * thumb.l, 6.5 + ow, 5.5 + ow);
    c.fill();
  }
  for (const f of fingers) {
    shade(c, (ox, oy) => capsule(c, f.x + ox, f.y + oy, f.x + Math.cos(f.a) * f.l + ox, f.y + Math.sin(f.a) * f.l + oy, f.r, f.r), skin, null);
  }
  shade(c, (ox, oy) => capsule(c, thumb.x + ox, thumb.y + oy, thumb.x + Math.cos(thumb.a) * thumb.l + ox, thumb.y + Math.sin(thumb.a) * thumb.l + oy, 6.5, 5.5), skin, null);
  shade(c, palm, skin, skinSh, rot, 8);
  if (!SM && h.curl > 0.5) {
    c.strokeStyle = d.outline;
    c.lineWidth = 2.5;
    c.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(27, fy[i] + 3);
      c.lineTo(27, fy[i] + 7.5);
      c.stroke();
    }
  }
}

// ───────────── foot / shoe ─────────────
function drawFoot(c: Ctx, d: CharDef, f: Foot, front: boolean, far: boolean, rot: number) {
  const col = far ? mix(d.shoe, "#000000", 0.2) : d.shoe;
  const shd = mix(d.shoe, "#000000", 0.35);
  c.save();
  c.translate(f.x, f.y);
  c.rotate(f.a);
  const path = (ox: number, oy: number) => {
    if (front) {
      c.ellipse(ox, 12 + oy, 21, 15, 0, 0, Math.PI * 2);
    } else {
      c.moveTo(-15 + ox, -8 + oy);
      c.bezierCurveTo(-20 + ox, 4 + oy, -19 + ox, 18 + oy, -13 + ox, 24 + oy);
      c.lineTo(36 + ox, 24 + oy);
      c.bezierCurveTo(50 + ox, 24 + oy, 52 + ox, 10 + oy, 36 + ox, 3 + oy);
      c.lineTo(12 + ox, -14 + oy);
      c.closePath();
    }
  };
  shade(c, path, col, shd, rot + f.a, 9, d.outline, 5);
  if (!SM && !front) {
    // sole line
    c.strokeStyle = d.outline;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-15, 20);
    c.lineTo(44, 20);
    c.stroke();
  }
  c.restore();
}

// ───────────── torso ─────────────
function torsoSide(c: Ctx, ox: number, oy: number, TL: number, k: number, belly: number, br: number) {
  const hd = 36 * k;
  const cd = 40 * k + br;
  const top = -TL;
  c.moveTo(-hd + ox, 16 + oy);
  c.bezierCurveTo(-hd - 4 + ox, -TL * 0.35 + oy, -cd - 2 + ox, -TL * 0.7 + oy, -cd + 4 + ox, top + 8 + oy);
  c.quadraticCurveTo(-cd + 10 + ox, top - 2 + oy, 4 + ox, top - 2 + oy);
  c.quadraticCurveTo(cd + ox, top - 2 + oy, cd + 2 + ox, top + 14 + oy);
  c.bezierCurveTo(cd + 8 + belly + ox, -TL * 0.55 + oy, hd + 8 + belly + ox, -TL * 0.2 + oy, hd + belly * 0.8 + ox, 16 + oy);
  c.quadraticCurveTo(ox, 26 + oy, -hd + ox, 16 + oy);
  c.closePath();
}
function torsoFront(c: Ctx, ox: number, oy: number, TL: number, k: number, belly: number, br: number) {
  const hw = 38 * k + belly * 0.6;
  const sw = 50 * k + br;
  const top = -TL;
  c.moveTo(-hw + ox, 16 + oy);
  c.bezierCurveTo(-hw - 2 + ox, -TL * 0.4 + oy, -sw - 3 + ox, -TL * 0.75 + oy, -sw + 2 + ox, top + 14 + oy);
  c.quadraticCurveTo(-sw + 8 + ox, top - 2 + oy, -16 + ox, top - 2 + oy);
  c.lineTo(16 + ox, top - 2 + oy);
  c.quadraticCurveTo(sw - 8 + ox, top - 2 + oy, sw - 2 + ox, top + 14 + oy);
  c.bezierCurveTo(sw + 3 + ox, -TL * 0.75 + oy, hw + 2 + ox, -TL * 0.4 + oy, hw + ox, 16 + oy);
  c.quadraticCurveTo(ox, 28 + oy, -hw + ox, 16 + oy);
  c.closePath();
}

// ───────────── head ─────────────
const HRX = 90;
const HRY = 96;

function facePath(c: Ctx, ox: number, oy: number) {
  c.moveTo(-HRX + ox, -10 + oy);
  c.bezierCurveTo(-HRX + ox, -HRY * 1.12 + oy, HRX + ox, -HRY * 1.12 + oy, HRX + ox, -10 + oy);
  c.bezierCurveTo(HRX + ox, 52 + oy, 58 + ox, HRY + oy, ox, HRY + oy);
  c.bezierCurveTo(-58 + ox, HRY + oy, -HRX + ox, 52 + oy, -HRX + ox, -10 + oy);
  c.closePath();
}

function drawEye(c: Ctx, d: CharDef, f: Face, side: number, cx: number, cy: number, sc: number, blink: number, skin: string, t: number, yaw: number, shades: number) {
  const rx = 19 * f.wide * sc;
  const ry = 22 * f.wide;
  let op = f.eyeOpen + (side < 0 ? 1 : -1) * f.eyeAsym * 0.5 * 1;
  op = clamp(op, 0, 1.3) * (1 - blink);
  const L = side < 0; // left eye: inner end is +x
  const innerS = L ? 1 : -1;
  const lt = f.lidTilt * ry * 0.75;
  const outline = d.outline;
  if (op < 0.1) {
    // closed eye: curved lid line (sleepy / blink)
    c.strokeStyle = outline;
    c.lineWidth = 6;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx - rx, cy + 1 + lt * -innerS * -0.5);
    c.quadraticCurveTo(cx, cy + 9 + (f.happy > 0.5 ? -16 : 0), cx + rx, cy + 1 + lt * innerS * 0.5);
    c.stroke();
    return;
  }
  c.save();
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = "#ffffff";
  c.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4);
  // pupil
  const px = cx + (f.lookX + yaw * 0.35) * rx * 0.5;
  const py = cy + f.lookY * ry * 0.45;
  const pr = 12.5 * f.pupil;
  if (f.dollar < 0.5) {
    c.fillStyle = "#2a1712";
    c.beginPath();
    c.ellipse(px, py, pr * 0.92 * sc, pr * 1.15, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(px - 4.5 * sc, py - 5.5, 4.6 * Math.min(1, f.pupil + 0.3), 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(px + 4, py + 5, 2.2, 0, Math.PI * 2);
    c.fill();
  } else {
    c.fillStyle = "#f6b81a";
    c.beginPath();
    c.arc(cx, cy, Math.min(rx, ry) * 0.92, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#6a4300";
    c.font = "900 " + Math.round(ry * 1.5) + "px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("$", cx, cy + 2);
    c.fillStyle = "#fff6c0";
    c.beginPath();
    c.arc(cx - 6, cy - 8, 3.5, 0, Math.PI * 2);
    c.fill();
  }
  // tears: wet shine builds on the lower lid
  if (f.tears > 0.05) {
    c.fillStyle = "rgba(120,200,255,0.75)";
    c.beginPath();
    c.ellipse(cx, cy + ry * 0.95, rx * 1.05, ry * (0.18 + f.tears * 0.32), 0, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = outline;
  c.lineWidth = 9;
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.stroke();
  // upper lid
  const lidBase = cy - ry + (1 - Math.min(op, 1)) * ry * 1.85;
  const yIn = lidBase + lt;
  const yOut = lidBase - lt;
  const yL = L ? yOut : yIn;
  const yR = L ? yIn : yOut;
  c.fillStyle = skin;
  c.beginPath();
  c.moveTo(cx - rx - 5, cy - ry - 12);
  c.lineTo(cx + rx + 5, cy - ry - 12);
  c.lineTo(cx + rx + 5, yR);
  c.quadraticCurveTo(cx, Math.min(yL, yR) - 3 + (1 - op) * 8, cx - rx - 5, yL);
  c.closePath();
  c.fill();
  // lower lid (smile squint / happy arch)
  const s = clamp(f.squint + f.happy * 0.5, 0, 1);
  if (s > 0.02) {
    const yb = cy + ry - s * ry * 1.05;
    const arch = f.happy * ry * 0.95 + s * 5;
    c.beginPath();
    c.moveTo(cx - rx - 5, yb + 4);
    c.quadraticCurveTo(cx, yb - arch * 1.4, cx + rx + 5, yb + 4);
    c.lineTo(cx + rx + 5, cy + ry + 12);
    c.lineTo(cx - rx - 5, cy + ry + 12);
    c.closePath();
    c.fill();
    c.restore();
    c.strokeStyle = outline;
    c.lineWidth = 4.5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx - rx, yb + 4);
    c.quadraticCurveTo(cx, yb - arch * 1.4, cx + rx, yb + 4);
    c.stroke();
  } else {
    c.restore();
  }
  // upper lid line
  c.strokeStyle = outline;
  c.lineWidth = 6.5;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(cx - rx - 1, yL);
  c.quadraticCurveTo(cx, Math.min(yL, yR) - 3 + (1 - op) * 8, cx + rx + 1, yR);
  c.stroke();
  // little lash flick on outer corner
  c.lineWidth = 5;
  c.beginPath();
  const ox = cx + (L ? -rx - 1 : rx + 1);
  const oyy = L ? yL : yR;
  c.moveTo(ox, oyy);
  c.lineTo(ox + (L ? -7 : 7), oyy - 5);
  c.stroke();
  // tear drop falling by gravity
  if (f.tears > 0.55) {
    const ph = (t * 0.8 + (L ? 0 : 0.43)) % 1;
    const dy = cy + ry + ph * ph * 95;
    c.globalAlpha = clamp(1 - ph * ph * ph);
    c.fillStyle = "#8fd6ff";
    c.strokeStyle = "#2f7fb5";
    c.lineWidth = 3;
    c.beginPath();
    const dx = cx + (L ? -4 : 4) * (1 + ph);
    c.moveTo(dx, dy - 12);
    c.quadraticCurveTo(dx + 9, dy + 2, dx, dy + 8);
    c.quadraticCurveTo(dx - 9, dy + 2, dx, dy - 12);
    c.fill();
    c.stroke();
    c.globalAlpha = 1;
  }
  void shades;
}

function drawBrow(c: Ctx, d: CharDef, f: Face, side: number, cx: number, baseY: number, sc: number) {
  const L = side < 0;
  const innerS = L ? 1 : -1;
  const asym = (L ? 1 : -1) * f.browAsym;
  const h = -(f.browH + asym * 0.55) * 20;
  const tilt = f.browTilt + (L ? 0 : 0);
  const len = 25 * sc;
  const inX = cx + innerS * len;
  const outX = cx - innerS * len;
  const inY = baseY + h + tilt * 15 - (f.browAsym !== 0 ? 0 : 0);
  const outY = baseY + h - tilt * 11 + (tilt < 0 ? 0 : 0);
  const arch = (f.browArch + Math.abs(f.browH) * 0.1) * 11;
  c.strokeStyle = d.brow;
  c.lineWidth = 11.5;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(inX, inY);
  c.quadraticCurveTo((inX + outX) / 2, (inY + outY) / 2 - arch, outX, outY);
  c.stroke();
}

function drawMouth(c: Ctx, d: CharDef, f: Face, mx: number, my: number, t: number, yaw: number) {
  const chewC = f.chew * (0.5 + 0.5 * Math.sin(t * 8.5));
  const open = Math.max(0, f.mOpen + chewC * 0.16);
  const w = 25 * f.mWidth * (1 - 0.12 * Math.abs(yaw));
  const shift = f.chew * Math.sin(t * 4.25) * 4;
  const cornerY = my - f.smile * 12;
  const lY = cornerY - f.asym * 7;
  const rY = cornerY + f.asym * 7;
  const lx = mx - w + shift;
  const rx = mx + w + shift;
  const k = 0.35 - f.round * 0.28;
  const topY = my + f.smile * 9 - open * 5 - f.round * open * 3;
  const botY = my + f.smile * 9 + open * (34 + f.round * 24);
  c.lineJoin = "round";
  c.lineCap = "round";
  if (open < 0.06) {
    c.strokeStyle = d.outline;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(lx, lY);
    c.bezierCurveTo(lx + w * 0.55, my + f.smile * 14 + 1, rx - w * 0.55, my + f.smile * 14 + 1, rx, rY);
    c.stroke();
    // lip colour (paan stained)
    if (d.lip !== "none") {
      c.strokeStyle = d.lip;
      c.lineWidth = 2.6;
      c.stroke();
    }
    return;
  }
  const p = () => {
    c.beginPath();
    c.moveTo(lx, lY);
    c.bezierCurveTo(lx + w * k, topY, rx - w * k, topY, rx, rY);
    c.bezierCurveTo(rx - w * k, botY, lx + w * k, botY, lx, lY);
    c.closePath();
  };
  p();
  c.fillStyle = "#4a1620";
  c.fill();
  c.save();
  p();
  c.clip();
  if (f.teeth > 0.05) {
    c.fillStyle = d.teethCol;
    c.fillRect(lx - 6, topY - 4, w * 2 + 12, 5 + f.teeth * (4 + open * 11));
    if (f.teeth > 0.6 && open > 0.35) {
      c.fillStyle = d.teethCol;
      c.fillRect(lx - 6, botY - 14 - open * 2, w * 2 + 12, 20);
    }
  }
  if (open > 0.25) {
    c.fillStyle = "#e3626f";
    c.beginPath();
    c.ellipse(mx + shift, botY - 2, w * 0.62, 5 + f.tongue * 12 + open * 4, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  p();
  c.strokeStyle = d.outline;
  c.lineWidth = 5.5;
  c.stroke();
}

interface HeadIn {
  d: CharDef;
  f: Face;
  blink: number;
  t: number;
  sec: Sec;
  back: boolean;
  front: boolean;
  rot: number;
  shades: number;
  seed: number;
}

function drawHead(c: Ctx, h: HeadIn) {
  const { d, f, blink, t, rot } = h;
  const yaw = h.front ? 0 : f.yaw;
  const sc = d.headScale;
  c.save();
  c.scale(sc, sc);
  const pale = f.pale;
  const blushK = f.blush;
  let skin = mix(d.skin, "#e6dcc4", pale * 0.6);
  let skinSh = mix(d.skinShade, "#bfb5a5", pale * 0.6);
  skin = mix(skin, "#e45a3c", clamp(blushK * 0.38));
  skinSh = mix(skinSh, "#b8321f", clamp(blushK * 0.38));
  const hairBack = !h.front ? 1 : 0;
  // ── hair behind head
  if (d.hairStyle === "messy" || d.hairStyle === "bun" || d.hairStyle === "bob") {
    shade(c, (ox, oy) => c.ellipse(-(h.back ? 0 : 12) + ox, -20 + oy, 98, 90, 0, 0, Math.PI * 2), d.hair, d.hairShade, rot, 16, d.outline, 6);
  }
  if (d.hairStyle === "bun") {
    shade(c, (ox, oy) => c.ellipse(-60 + ox, -96 + oy, 34, 32, 0, 0, Math.PI * 2), d.hair, d.hairShade, rot, 10, d.outline, 6);
  }
  // ear (behind face on the side)
  if (!h.back && !h.front) {
    // far ear hidden. near ear drawn after face
  }
  if (h.front || h.back) {
    for (const s of [-1, 1]) {
      shade(c, (ox, oy) => c.ellipse(s * (HRX - 2) + ox, 8 + oy, 15, 22, 0, 0, Math.PI * 2), skin, skinSh, rot, 8, d.outline, 5);
    }
  }
  // ── face
  shade(c, facePath.bind(null, c), skin, skinSh, rot, 20, d.outline, 6);
  void hairBack;
  if (!h.back) {
    // cheeks blush
    const sh = yaw * 34;
    const proj = 1 - 0.32 * Math.abs(yaw);
    if (f.blush > 0.05) {
      c.fillStyle = "rgba(255,80,90," + (0.18 + f.blush * 0.32).toFixed(2) + ")";
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(sh + s * 50 * proj, 34 + f.headNod * 30, 20 * (s * Math.sign(yaw || 1) > 0 ? 0.8 : 1), 11, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    // paan cheek bulge
    if (f.chew > 0.1) {
      const bulge = 3 + (0.5 + 0.5 * Math.sin(t * 8.5)) * 3;
      c.strokeStyle = d.outline;
      c.lineWidth = 4;
      c.lineCap = "round";
      c.beginPath();
      c.arc(sh - 26 * proj, 42 + f.headNod * 30, 17 + bulge, -0.9, 1.0);
      c.stroke();
      c.fillStyle = mix(skin, "#c4543a", 0.18);
      c.beginPath();
      c.arc(sh - 26 * proj, 42 + f.headNod * 30, 14 + bulge, -0.9, 1.0);
      c.fill();
    }
    const nod = f.headNod * 38;
    const eyeY = -2 + nod;
    // eyes
    const farSign = yaw >= 0 ? 1 : -1;
    for (const s of [-1, 1]) {
      const far = s * farSign > 0 && Math.abs(yaw) > 0.05;
      const esc = far ? 1 - 0.36 * Math.abs(yaw) : 1;
      const ex = sh + s * 37 * proj * (far ? 0.96 : 1.03);
      drawEye(c, d, f, s, ex, eyeY, esc, blink, skin, t, yaw, h.shades);
    }
    // brows
    for (const s of [-1, 1]) {
      const far = s * farSign > 0 && Math.abs(yaw) > 0.05;
      const esc = far ? 1 - 0.32 * Math.abs(yaw) : 1;
      const ex = sh + s * 37 * proj;
      drawBrow(c, d, f, s, ex, -46 + nod, esc);
    }
    // forehead lines
    if (f.furrow > 0.15) {
      c.strokeStyle = mix(skinSh, d.outline, 0.35);
      c.lineWidth = 3.5;
      c.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(sh - 20, -66 + i * 8 + nod);
        c.quadraticCurveTo(sh, -70 + i * 8 + nod - f.furrow * 3, sh + 20, -66 + i * 8 + nod);
        c.stroke();
      }
    }
    // nose
    const nx = sh * 1.28;
    const ny = 22 + nod;
    c.strokeStyle = d.outline;
    c.lineWidth = 5;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(nx - 3, ny - 16);
    c.quadraticCurveTo(nx + 6 + Math.abs(yaw) * 10, ny + 2, nx - 1 + yaw * 8, ny + 9);
    c.quadraticCurveTo(nx - 8, ny + 11, nx - 10, ny + 7);
    c.stroke();
    if (f.flare > 0.1) {
      c.lineWidth = 3.5;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(nx + s * (10 + f.flare * 4) - 2, ny + 6);
        c.quadraticCurveTo(nx + s * (13 + f.flare * 5), ny + 10, nx + s * 9, ny + 13);
        c.stroke();
      }
    }
    if (f.wrinkle > 0.1) {
      c.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.moveTo(nx - 12, ny - 12 + i * 5);
        c.lineTo(nx + 6, ny - 14 + i * 5);
        c.stroke();
      }
    }
    // mouth
    const mx = sh * 0.82;
    const my = 56 + nod;
    drawMouth(c, d, f, mx, my, t, yaw);
    // moustache / stubble
    if (d.mustache > 0) {
      const m = d.mustache;
      const lift = -f.smile * 4 - f.wrinkle * 4;
      c.fillStyle = d.hair;
      c.strokeStyle = d.outline;
      c.lineWidth = 4;
      c.lineJoin = "round";
      for (const s of [-1, 1]) {
        c.beginPath();
        const x0 = mx;
        const y0 = my - 15 + lift;
        c.moveTo(x0, y0 - 5 * m);
        c.bezierCurveTo(x0 + s * 16, y0 - 12 * m, x0 + s * 38 * m, y0 - 3 * m, x0 + s * 44 * m, y0 + 10 * m + f.smile * -3);
        c.bezierCurveTo(x0 + s * 30 * m, y0 + 8 * m, x0 + s * 14, y0 + 6 * m, x0, y0 + 4 * m);
        c.closePath();
        c.fill();
        c.stroke();
      }
    }
    if (d.stubble > 0) {
      c.fillStyle = "rgba(40,30,30," + (0.18 * d.stubble).toFixed(2) + ")";
      c.beginPath();
      c.moveTo(-HRX + 8, 20);
      c.bezierCurveTo(-HRX + 12, 70, -50, HRY - 4, 0, HRY - 2);
      c.bezierCurveTo(50, HRY - 4, HRX - 12, 70, HRX - 8, 20);
      c.bezierCurveTo(HRX - 30, 60, 40, 70, 30, 40);
      c.lineTo(-30, 40);
      c.bezierCurveTo(-40, 70, -HRX + 30, 60, -HRX + 8, 20);
      c.fill();
    }
    // glasses
    if (d.glasses) {
      c.strokeStyle = "#3a2a22";
      c.lineWidth = 5;
      for (const s of [-1, 1]) {
        const far = s * farSign > 0 && Math.abs(yaw) > 0.05;
        const esc = far ? 1 - 0.36 * Math.abs(yaw) : 1;
        const ex = sh + s * 37 * proj * (far ? 0.96 : 1.03);
        c.beginPath();
        c.ellipse(ex, eyeY, 28 * esc, 30, 0, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = "rgba(255,255,255,0.18)";
        c.fill();
      }
      c.beginPath();
      c.moveTo(sh - 8, eyeY - 4);
      c.lineTo(sh + 8, eyeY - 4);
      c.stroke();
    }
    // sunglasses drop-in (thug life)
    if (h.shades > 0.01) {
      const dy = (1 - h.shades) * -260;
      c.save();
      c.translate(0, dy);
      c.fillStyle = "#0b0b10";
      c.strokeStyle = "#000";
      c.lineWidth = 5;
      for (const s of [-1, 1]) {
        const far = s * farSign > 0 && Math.abs(yaw) > 0.05;
        const esc = far ? 1 - 0.3 * Math.abs(yaw) : 1;
        const ex = sh + s * 37 * proj;
        c.beginPath();
        c.moveTo(ex - 34 * esc, eyeY - 18);
        c.lineTo(ex + 34 * esc, eyeY - 18);
        c.quadraticCurveTo(ex + 32 * esc, eyeY + 34, ex, eyeY + 32);
        c.quadraticCurveTo(ex - 32 * esc, eyeY + 34, ex - 34 * esc, eyeY - 18);
        c.fill();
        c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.7)";
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(ex - 18 * esc, eyeY - 6);
        c.lineTo(ex - 6 * esc, eyeY - 6 - 2);
        c.moveTo(ex - 22 * esc, eyeY + 6);
        c.lineTo(ex - 12 * esc, eyeY + 4);
        c.stroke();
        c.strokeStyle = "#000";
      }
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(sh - 30, eyeY - 14);
      c.lineTo(sh + 30, eyeY - 14);
      c.stroke();
      c.restore();
    }
    // side ear
    if (!h.front) {
      shade(c, (ox, oy) => c.ellipse(-HRX * 0.62 - yaw * 12 + ox, 10 + oy, 14, 21, 0, 0, Math.PI * 2), skin, skinSh, rot, 7, d.outline, 5);
      c.strokeStyle = d.outline;
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(-HRX * 0.62 - yaw * 12 + 2, 10, 7, -1.2, 1.9);
      c.stroke();
    }
  }
  // ── hair front
  const sh2 = h.back ? 0 : yaw * 12;
  if (d.hairStyle === "messy" || d.hairStyle === "bob") {
    const rad = [1.04, 1.22, 1.06, 1.3, 1.08, 1.24, 1.05];
    const tuftW = d.hairStyle === "messy" ? 1 : 0.3;
    const front = (ox: number, oy: number) => {
      c.moveTo(-HRX * 1.03 + ox, 8 + oy);
      for (let i = 0; i < rad.length; i++) {
        const th = Math.PI + ((i + 0.5) / rad.length) * Math.PI;
        const r = d.hairStyle === "messy" ? rad[i] : 1.07;
        const px = Math.cos(th) * HRX * r * 1.02;
        const py = Math.sin(th) * HRY * r * 1.0 - 10;
        c.lineTo(px + ox, py + oy);
      }
      c.lineTo(HRX * 1.0 + ox, -14 + oy);
      if (h.back) {
        c.lineTo(HRX * 0.95 + ox, 40 + oy);
        c.quadraticCurveTo(ox, 60 + oy, -HRX * 0.95 + ox, 40 + oy);
      } else {
        const z = [
          [HRX * 0.9 + sh2, -28],
          [64 + sh2, -56],
          [44 + sh2, -38],
          [18 + sh2, -64],
          [-8 + sh2, -40],
          [-34 + sh2, -60],
          [-58 + sh2, -34],
          [-HRX * 0.96, -6],
        ];
        for (const p of z) c.lineTo(p[0] + ox, p[1] + oy);
      }
      c.closePath();
    };
    shade(c, front, d.hair, d.hairShade, rot, 14, d.outline, 6);
    void tuftW;
    if (d.hairStyle === "messy") {
      // cowlick - secondary motion
      c.save();
      c.translate(8, -HRY * 1.1);
      c.rotate(-0.25 + h.sec.tuft);
      shade(c, (ox, oy) => capsule(c, ox, 6 + oy, 6 + ox, -30 + oy, 9, 3), d.hair, d.hairShade, rot, 6, d.outline, 5);
      c.restore();
    }
  } else if (d.hairStyle === "topi") {
    // side hair
    shade(c, (ox, oy) => c.ellipse(-HRX * 0.92 + ox, -8 + oy, 14, 28, 0, 0, Math.PI * 2), "#3b2e2a", null, rot, 6, d.outline, 4);
    const cap = (ox: number, oy: number) => {
      c.moveTo(-HRX * 0.92 + sh2 * 0.5 + ox, -38 + oy);
      c.bezierCurveTo(-HRX * 0.9 + ox, -HRY * 1.3 + oy, HRX * 0.9 + ox, -HRY * 1.3 + oy, HRX * 0.92 + sh2 * 0.5 + ox, -38 + oy);
      c.quadraticCurveTo(sh2 * 0.5 + ox, -28 + oy, -HRX * 0.92 + sh2 * 0.5 + ox, -38 + oy);
      c.closePath();
    };
    shade(c, cap, "#f6f3ea", "#cfc8b8", rot, 14, d.outline, 6);
    c.strokeStyle = "#b5a98f";
    c.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(i * 22 + sh2 * 0.4, -44);
      c.lineTo(i * 20 + sh2 * 0.4, -HRY * 1.12 + Math.abs(i) * 12 + 6);
      c.stroke();
    }
  } else if (d.hairStyle === "bald") {
    // thin grey ring of hair above ears
    for (const s of [-1, 1]) {
      shade(c, (ox, oy) => {
        c.moveTo(s * HRX * 0.98 + ox, -4 + oy);
        c.quadraticCurveTo(s * HRX * 1.12 + ox, -34 + oy, s * HRX * 0.72 + ox, -52 + oy);
        c.quadraticCurveTo(s * HRX * 0.88 + ox, -24 + oy, s * HRX * 0.84 + ox, 6 + oy);
        c.closePath();
      }, d.hair, d.hairShade, rot, 6, d.outline, 4);
    }
    // shiny scalp highlight
    c.fillStyle = "rgba(255,255,255,0.35)";
    c.beginPath();
    c.ellipse(-28, -HRY * 0.78, 22, 9, -0.4, 0, Math.PI * 2);
    c.fill();
  } else if (d.hairStyle === "cap") {
    const cap = (ox: number, oy: number) => {
      c.moveTo(-HRX * 0.98 + ox, -20 + oy);
      c.bezierCurveTo(-HRX + ox, -HRY * 1.35 + oy, HRX + ox, -HRY * 1.35 + oy, HRX * 0.98 + ox, -20 + oy);
      c.lineTo(HRX * 1.35 + ox, -22 + oy);
      c.lineTo(HRX * 1.35 + ox, -10 + oy);
      c.lineTo(-HRX * 0.98 + ox, -8 + oy);
      c.closePath();
    };
    shade(c, cap, d.shirt2 ?? "#d94b3f", d.hairShade, rot, 14, d.outline, 6);
  }
  c.restore();
  // steam / vein / sweat drawn outside scale (in head space)
  c.save();
  c.scale(sc, sc);
  if (f.vein > 0.3 && !h.back) {
    const pul = 1 + 0.18 * Math.sin(t * 18);
    c.save();
    c.translate(58, -62);
    c.scale(pul, pul);
    c.strokeStyle = "#e0242c";
    c.lineWidth = 6;
    c.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.2;
      c.beginPath();
      c.arc(Math.cos(a) * 10, Math.sin(a) * 10, 10, a + 0.6, a + 2.4);
      c.stroke();
    }
    c.restore();
  }
  if (f.sweat > 0.1) {
    const n = f.sweat > 0.6 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const ph = (t * 1.6 + i * 0.37 + h.seed) % 1;
      const ang = -2.4 + i * 1.0;
      const rr = 112 + ph * 55;
      const x = Math.cos(ang) * rr + (i === 1 ? 20 : 0);
      const y = Math.sin(ang) * rr * 0.85 + ph * ph * 40;
      c.globalAlpha = clamp((1 - ph) * 1.6) * clamp(f.sweat * 1.4);
      c.fillStyle = "#9fdcff";
      c.strokeStyle = "#2f7fb5";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x, y - 16);
      c.quadraticCurveTo(x + 11, y + 3, x, y + 10);
      c.quadraticCurveTo(x - 11, y + 3, x, y - 16);
      c.fill();
      c.stroke();
      c.globalAlpha = 1;
    }
  }
  if (f.steam > 0.3) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const ph = (t * 1.3 + i * 0.33 + (s > 0 ? 0.15 : 0)) % 1;
        const x = s * (HRX * 0.85 + ph * 20);
        const y = -20 - ph * 110;
        c.globalAlpha = clamp(1 - ph) * 0.9;
        c.fillStyle = "#ffffff";
        c.strokeStyle = "#cfd6e0";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(x, y, 10 + ph * 18, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.globalAlpha = 1;
      }
    }
  }
  c.restore();
}

// ───────────── main character draw ─────────────
export function drawCharacter(c: Ctx, d: CharDef, p: Pose, f: Face, o: DrawOpts) {
  const S = o.scale ?? 1.1;
  const shadowPass = o.pass === "shadow";
  SM = shadowPass;
  const facing = p.facing;
  LX = LIGHT.x * facing;
  LY = LIGHT.y;
  c.save();
  if (o.alpha !== undefined) c.globalAlpha = o.alpha;
  if (shadowPass) {
    c.translate(p.x, p.y);
    c.transform(1, 0, -0.55, 0.16, 0, 0);
    c.translate(0, -p.lift);
    c.scale(facing * S, S);
  } else {
    c.translate(p.x, p.y - p.lift);
    c.scale(facing * S, S);
  }
  // turning squash (front <-> side flip)
  const turnK = 1 - 0.62 * Math.sin(clamp(p.turn) * Math.PI);
  c.scale(turnK, 1);

  const side = p.view === "side";
  const frontish = !side;
  const back = p.view === "back";
  const k = d.build;
  const TL = 168 * d.torsoScale;
  const L1 = 142 * d.legScale;
  const L2 = 140 * d.legScale;
  const A1 = 104;
  const A2 = 100;
  const br = p.breathe * 2.6;
  const hipY = -p.h;
  const lean = p.lean;
  const hipHW = frontish ? 26 * k : 0;

  // legs ik
  const kneeDirNear = side ? -1 : 1;
  const legs = [
    { hip: [-hipHW, hipY], foot: p.fL, dir: side ? -1 : 1, far: false },
    { hip: [hipHW, hipY], foot: p.fR, dir: side ? -1 : -1, far: side },
  ];
  void kneeDirNear;
  const legIK = legs.map((l) => ik2(l.hip[0], l.hip[1], l.foot.x, l.foot.y - 0, L1, L2, l.dir));
  // torso frame
  const spine = rotate(0, -TL, lean);
  const N = [spine[0], hipY + spine[1]];
  const shY = rotate(0, -TL * 0.86, lean);
  const shoulders = side
    ? [
        [shY[0] + 2, hipY + shY[1]],
        [shY[0] + 2, hipY + shY[1]],
      ]
    : [
        [shY[0] - 47 * k - br * 0.4, hipY + shY[1] + 2],
        [shY[0] + 47 * k + br * 0.4, hipY + shY[1] + 2],
      ];
  const hands = [p.hL, p.hR];
  const armIK = hands.map((h, i) => {
    const s = shoulders[i];
    const dirA = side ? h.eb : i === 0 ? (h.y < -25 ? -1 : 1) : h.y < -25 ? 1 : -1;
    return ik2(s[0], s[1], s[0] + h.x, s[1] + h.y, A1, A2, dirA * (side ? 1 : 1));
  });
  // head
  const headRot = p.headTilt + f.headTilt + lean * 0.35;
  const neckBase = [N[0] - 0, N[1] + 6];
  const hv = rotate(0, -(14 + HRY * d.headScale * 0.93), headRot * 0.8 + lean * 0.4);
  const head = [neckBase[0] + hv[0], neckBase[1] + hv[1]];

  const skin = d.skin;
  const skinSh = d.skinShade;
  const sleeveCol = d.sleeves === "none" ? skin : d.shirt;
  const sleeveSh = d.sleeves === "none" ? skinSh : d.shirtShade;

  const drawArm = (i: number, far: boolean) => {
    const s = shoulders[i];
    const a = armIK[i];
    const h = hands[i];
    const col = far ? mix(sleeveCol, "#000000", 0.14) : sleeveCol;
    const colSh = far ? mix(sleeveSh, "#000000", 0.14) : sleeveSh;
    const sk = far ? mix(skin, "#000000", 0.1) : skin;
    const skS = far ? mix(skinSh, "#000000", 0.1) : skinSh;
    const mid = [lerp(s[0], a.jx, 0.64), lerp(s[1], a.jy, 0.64)];
    const longS = d.sleeves === "long";
    const segs: Seg[] = [];
    const r0 = 21 * k * 0.95;
    const r1 = 18 * k * 0.95;
    const r2 = 15.5;
    // forearm
    const fa = Math.atan2(a.ey - a.jy, a.ex - a.jx);
    const wrist = [a.ex, a.ey];
    segs.push({ a: [a.jx, a.jy, r1], b: [wrist[0], wrist[1], r2 - 1.5], col: longS ? col : sk, sh: longS ? colSh : skS });
    segs.push({ a: [mid[0], mid[1], r1 + 0.5], b: [a.jx, a.jy, r1], col: sk, sh: skS });
    if (d.sleeves !== "none") segs.push({ a: [s[0], s[1], r0], b: [mid[0], mid[1], r1 + 2], col, sh: colSh });
    else segs[1] = { a: [s[0], s[1], r0], b: [a.jx, a.jy, r1], col: sk, sh: skS };
    chain(c, segs, d.outline, 0);
    // cuff
    if (longS && !SM) {
      c.save();
      c.translate(wrist[0], wrist[1]);
      c.rotate(fa);
      c.fillStyle = mix(col, "#ffffff", 0.2);
      c.strokeStyle = d.outline;
      c.lineWidth = 4;
      c.beginPath();
      c.rect(-12, -r2 - 2, 14, (r2 + 2) * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
    // hand
    c.save();
    c.translate(wrist[0], wrist[1]);
    c.rotate(fa + h.rot);
    drawHand(c, d, h, fa + h.rot, sk, skS);
    c.restore();
    // prop
    const prop = i === 0 ? o.propL : o.propR;
    if (prop && !SM) {
      c.save();
      c.translate(wrist[0], wrist[1]);
      c.rotate(fa + h.rot);
      c.translate(20, 0);
      c.rotate(-(fa + h.rot));
      prop(c);
      c.restore();
    }
  };

  const drawLeg = (i: number, far: boolean) => {
    const l = legs[i];
    const ik = legIK[i];
    const pc = far ? mix(d.pants, "#000000", 0.16) : d.pants;
    const ps = far ? mix(d.pantsShade, "#000000", 0.16) : d.pantsShade;
    const hipP = l.hip;
    const segs: Seg[] = [
      { a: [ik.jx, ik.jy, 19 * k * 0.95], b: [ik.ex, ik.ey, 14.5], col: pc, sh: ps },
      { a: [hipP[0], hipP[1], 25 * k * 0.95], b: [ik.jx, ik.jy, 19 * k * 0.95], col: pc, sh: ps },
    ];
    // foot first (behind pant cuff)
    const f2: Foot = { x: ik.ex, y: ik.ey, a: l.foot.a };
    drawFoot(c, d, f2, frontish, far, 0);
    chain(c, segs, d.outline, 0);
    if (!SM) {
      // cuff line
      c.strokeStyle = d.outline;
      c.lineWidth = 3.5;
      const ang = Math.atan2(ik.ey - ik.jy, ik.ex - ik.jx);
      const cx = ik.ex - Math.cos(ang) * 18;
      const cy = ik.ey - Math.sin(ang) * 18;
      c.beginPath();
      c.moveTo(cx - Math.sin(ang) * 14, cy + Math.cos(ang) * 14);
      c.lineTo(cx + Math.sin(ang) * 14, cy - Math.cos(ang) * 14);
      c.stroke();
    }
  };

  const drawTorso = () => {
    c.save();
    c.translate(0, hipY);
    c.rotate(lean);
    const belly = d.belly;
    const path = side
      ? (ox: number, oy: number) => torsoSide(c, ox, oy, TL, k, belly, br)
      : (ox: number, oy: number) => torsoFront(c, ox, oy, TL, k, belly, br);
    shade(c, path, d.shirt, d.shirtShade, lean, 18, d.outline, 6);
    if (!SM) {
      c.save();
      c.beginPath();
      path(0, 0);
      c.clip();
      if (d.pattern === "stripes") {
        c.strokeStyle = d.shirt2 ?? "#ffffff";
        c.lineWidth = 9;
        for (let y = -TL; y < 30; y += 26) {
          c.beginPath();
          c.moveTo(-90, y);
          c.lineTo(90, y + 3);
          c.stroke();
        }
      } else if (d.pattern === "check") {
        c.strokeStyle = d.shirt2 ?? "#ffffff";
        c.lineWidth = 6;
        for (let y = -TL; y < 30; y += 30) {
          c.beginPath();
          c.moveTo(-90, y);
          c.lineTo(90, y);
          c.stroke();
        }
        for (let x = -90; x < 90; x += 30) {
          c.beginPath();
          c.moveTo(x, -TL);
          c.lineTo(x, 40);
          c.stroke();
        }
      }
      // fold shadow line (waist)
      c.strokeStyle = d.shirtShade;
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(-50, 6);
      c.quadraticCurveTo(0, 14 + p.breathe * 2, 50, 6);
      c.stroke();
      c.restore();
      // collar / neckline
      if (!back) {
        const cs = d.sleeves === "none" ? "#ffffff" : mix(d.shirt, "#ffffff", 0.35);
        c.fillStyle = skin;
        c.strokeStyle = d.outline;
        c.lineWidth = 4.5;
        c.lineJoin = "round";
        if (side) {
          c.beginPath();
          c.moveTo(-2, -TL - 2);
          c.lineTo(24, -TL - 2);
          c.lineTo(14, -TL + 28);
          c.closePath();
          c.fill();
          c.stroke();
          c.fillStyle = cs;
          c.beginPath();
          c.moveTo(-8, -TL - 4);
          c.lineTo(8, -TL + 20);
          c.lineTo(22, -TL - 2);
          c.lineTo(28, -TL + 6);
          c.lineTo(10, -TL + 34);
          c.lineTo(-14, -TL + 6);
          c.closePath();
          c.fill();
          c.stroke();
        } else {
          c.beginPath();
          c.moveTo(-20, -TL - 2);
          c.lineTo(20, -TL - 2);
          c.lineTo(0, -TL + 36);
          c.closePath();
          c.fill();
          c.stroke();
          c.fillStyle = cs;
          for (const s of [-1, 1]) {
            c.beginPath();
            c.moveTo(s * 18, -TL - 4);
            c.lineTo(s * 36, -TL + 6);
            c.lineTo(0, -TL + 44);
            c.lineTo(0, -TL + 30);
            c.closePath();
            c.fill();
            c.stroke();
          }
        }
        // pocket
        if (d.sleeves === "short" && d.pattern === "plain") {
          c.strokeStyle = d.shirtShade;
          c.lineWidth = 4;
          c.strokeRect(side ? 6 : 16, -TL * 0.62, 26, 28);
        }
      }
    }
    c.restore();
  };

  // pelvis
  const drawPelvis = () => {
    shade(c, (ox, oy) => c.ellipse(ox, hipY + 6 + oy, 36 * k + (frontish ? 8 : 0), 30, 0, 0, Math.PI * 2), d.pants, d.pantsShade, 0, 10, d.outline, 5);
  };

  const drawSkirt = () => {
    // dress / sari hem swings with the legs
    const fa = legIK[0].ex;
    const fb = legIK[1].ex;
    const lo = Math.min(fa, fb) - 26 + o.sec.hem * 20;
    const hi = Math.max(fa, fb) + 34 + o.sec.hem * 20;
    const path = (ox: number, oy: number) => {
      c.moveTo(-40 * k + ox, hipY - 4 + oy);
      c.lineTo(40 * k + ox, hipY - 4 + oy);
      c.lineTo(hi + ox, -62 + oy);
      c.quadraticCurveTo((lo + hi) / 2 + ox, -46 + oy, lo + ox, -62 + oy);
      c.closePath();
    };
    shade(c, path, d.pants, d.pantsShade, 0, 22, d.outline, 5.5);
    if (!SM) {
      c.strokeStyle = d.shirt2 ?? "#ffd54a";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(lo + 4, -64);
      c.quadraticCurveTo((lo + hi) / 2, -48, hi - 2, -64);
      c.stroke();
    }
  };

  const drawNeck = () => {
    const nk = [neckBase[0], neckBase[1]];
    const hb = [head[0], head[1] + 40 * d.headScale];
    shade(c, (ox, oy) => capsule(c, nk[0] + ox, nk[1] + oy, hb[0] + ox, hb[1] + oy, 18 * k, 17 * k), skin, skinSh, 0, 14, d.outline, 5);
  };

  const drawAcc = (behind: boolean) => {
    if (SM) return;
    const sec = o.sec;
    for (const a of d.acc) {
      if (a === "jhola" && !behind) {
        // shoulder bag on strap, swings by inertia
        c.save();
        c.translate(shoulders[0][0], shoulders[0][1] + 6);
        c.strokeStyle = "#5b2a22";
        c.lineWidth = 8;
        c.beginPath();
        c.moveTo(-4, -2);
        const bx = (side ? -20 : -34) + sec.bag * 90;
        const by = 150;
        c.lineTo(bx * 0.6, by * 0.6);
        c.stroke();
        c.translate(bx, by);
        c.rotate(sec.bag * 0.9);
        shade(c, (ox, oy) => {
          c.moveTo(-30 + ox, -24 + oy);
          c.lineTo(30 + ox, -24 + oy);
          c.lineTo(36 + ox, 44 + oy);
          c.quadraticCurveTo(ox, 54 + oy, -36 + ox, 44 + oy);
          c.closePath();
        }, "#a63d2f", "#7d2a20", sec.bag * 0.9, 10, d.outline, 5);
        c.strokeStyle = "#f2c14e";
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-30, -6);
        c.lineTo(32, -6);
        c.stroke();
        c.restore();
      }
      if (a === "gamchha" && !behind) {
        // checkered gamchha on the shoulder, tail flutters with wind
        c.save();
        c.translate(shoulders[0][0] - (side ? 8 : 0), shoulders[0][1] - 8);
        const wv = sec.scarf;
        c.fillStyle = "#d33b32";
        c.strokeStyle = d.outline;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-16, -6);
        c.quadraticCurveTo(-30 - wv * 60, 40, -26 - wv * 100, 96 + Math.abs(wv) * 10);
        c.lineTo(-2 - wv * 90, 100);
        c.quadraticCurveTo(0 - wv * 40, 40, 22, -4);
        c.closePath();
        c.fill();
        c.stroke();
        c.strokeStyle = "#ffffff";
        c.lineWidth = 4;
        for (let i = 1; i < 4; i++) {
          c.beginPath();
          c.moveTo(-18 - wv * 20 * i, -2 + i * 24);
          c.lineTo(10 - wv * 20 * i, i * 24);
          c.stroke();
        }
        c.restore();
      }
      if (a === "backpack" && behind) {
        c.save();
        c.translate(N[0], N[1]);
        c.rotate(lean);
        shade(c, (ox, oy) => {
          c.moveTo(-54 + ox, 24 + oy);
          c.quadraticCurveTo(-62 + ox, 70 + oy, -44 + ox, 124 + oy);
          c.lineTo(10 + ox, 124 + oy);
          c.lineTo(10 + ox, 24 + oy);
          c.closePath();
        }, d.shirt2 ?? "#3b7dd8", "#2a5aa6", lean, 10, d.outline, 5);
        c.restore();
      }
    }
  };

  // ───── draw order ─────
  if (back) {
    drawAcc(true);
  }
  if (side) {
    drawArm(1, true);
    drawLeg(1, true);
    drawLeg(0, false);
    drawPelvis();
    if (d.dress) drawSkirt();
    drawAcc(true);
    drawTorso();
    drawNeck();
    c.save();
    c.translate(head[0], head[1]);
    c.rotate(headRot);
    drawHead(c, { d, f, blink: o.blink, t: o.time, sec: o.sec, back: false, front: false, rot: headRot + 0, shades: o.shades ?? 0, seed: o.seed ?? 0 });
    c.restore();
    drawAcc(false);
    drawArm(0, false);
  } else {
    drawLeg(0, false);
    drawLeg(1, false);
    drawPelvis();
    if (d.dress) drawSkirt();
    drawTorso();
    drawNeck();
    const raised0 = p.hL.y < -20;
    const raised1 = p.hR.y < -20;
    if (!raised0) drawArm(0, false);
    if (!raised1) drawArm(1, false);
    c.save();
    c.translate(head[0], head[1]);
    c.rotate(headRot);
    drawHead(c, { d, f, blink: o.blink, t: o.time, sec: o.sec, back, front: true, rot: headRot, shades: o.shades ?? 0, seed: o.seed ?? 0 });
    c.restore();
    if (raised0) drawArm(0, false);
    if (raised1) drawArm(1, false);
    drawAcc(false);
  }
  c.restore();
  SM = false;
}

/** contact shadows under feet (darker flat cel ellipse, lightens when the foot lifts) */
export function drawContactShadows(c: Ctx, d: CharDef, p: Pose, S = 1.1) {
  const side = p.view === "side";
  const hipHW = side ? 0 : 26 * d.build;
  const L1 = 142 * d.legScale;
  const L2 = 140 * d.legScale;
  const feet = [
    { hip: -hipHW, f: p.fL },
    { hip: hipHW, f: p.fR },
  ];
  c.save();
  for (const ft of feet) {
    const ik = ik2(ft.hip, -p.h, ft.f.x, ft.f.y, L1, L2, -1);
    const ground = -ik.ey - ANK; // height of sole above ground (local)
    const h = clamp(ground + p.lift / S, 0, 120);
    const a = clamp(0.34 * (1 - h / 80), 0, 0.34);
    if (a < 0.02) continue;
    c.globalAlpha = a;
    c.fillStyle = "#1a1030";
    c.beginPath();
    c.ellipse(p.x + (ft.hip + ik.ex + 14) * p.facing * S, p.y, (side ? 40 : 28) * S * (1 - h / 220), 9 * S, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function seedOf(id: string) {
  let s = 0;
  for (let i = 0; i < id.length; i++) s += id.charCodeAt(i) * (i + 1);
  return hash(s);
}

/** face tile for character sheets / UI */
export function drawFaceTile(c: Ctx, d: CharDef, f: Face, blink: number, t: number, x: number, y: number, scale: number, front: boolean, sec: Sec) {
  c.save();
  SM = false;
  LX = LIGHT.x;
  LY = LIGHT.y;
  c.translate(x, y);
  c.scale(scale, scale);
  drawHead(c, { d, f, blink, t, sec, back: false, front, rot: 0, shades: 0, seed: 0 });
  c.restore();
}
