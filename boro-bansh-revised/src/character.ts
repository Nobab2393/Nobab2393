// Cel-shaded 2D character "রনি" (Roni) — drawn with flat fills, bold outlines and ONE hard shadow shape per surface.

export type HandType = "relaxed" | "open" | "fist" | "point" | "pointFront" | "two" | "thumb";

export interface Arm {
  x: number;
  y: number;
  hand: HandType;
  rot: number;
}

export interface CharState {
  time: number;
  breath: number; // -1..1
  lean: number; // radians
  hipShift: number; // px
  shoulderUp: number; // 0..1
  headTilt: number; // radians
  headTurn: number; // -1..1
  headY: number; // px
  headScale: number;
  eyeL: number; // 0..1.3 openness (already includes blink)
  eyeR: number;
  slant: number; // -1 sad .. +1 angry
  cheek: number; // 0..1 smiling cheeks raise lower lid
  browLy: number;
  browLa: number;
  browRy: number;
  browRa: number;
  lookX: number;
  lookY: number;
  pupil: number;
  mouthW: number;
  mouthH: number;
  smile: number; // -1..1
  skew: number; // -1..1
  blush: number;
  sweat: number;
  tremble: number;
  armR: Arm;
  armL: Arm;
}

export const COLORS = {
  line: "#2a1f2d",
  skin: "#ffd3a8",
  skinSh: "#f0a67a",
  hair: "#2b2540",
  hairSh: "#18132b",
  hairHi: "#5b5486",
  hood: "#ff8a3d",
  hoodSh: "#e4631c",
  hoodDark: "#c9500f",
  pants: "#34508f",
  pantsSh: "#263c70",
  shoe: "#ffffff",
  shoeSh: "#c9d1e6",
  mouth: "#7a1f3d",
  tongue: "#ff7f96",
  iris: "#4a3226",
  blush: "#ff8f8a",
};

const C = COLORS;
const L1 = 155;
const L2 = 145;

export const IDLE_R = { x: 152, y: -348 };
export const IDLE_L = { x: -152, y: -348 };

export function defaultState(): CharState {
  return {
    time: 0,
    breath: 0,
    lean: 0,
    hipShift: 0,
    shoulderUp: 0,
    headTilt: 0,
    headTurn: 0,
    headY: 0,
    headScale: 1,
    eyeL: 1,
    eyeR: 1,
    slant: 0,
    cheek: 0,
    browLy: 0,
    browLa: 0,
    browRy: 0,
    browRa: 0,
    lookX: 0,
    lookY: 0,
    pupil: 1,
    mouthW: 58,
    mouthH: 0,
    smile: 0.2,
    skew: 0,
    blush: 0,
    sweat: 0,
    tremble: 0,
    armR: { ...IDLE_R, hand: "relaxed", rot: 0 },
    armL: { ...IDLE_L, hand: "relaxed", rot: 0 },
  };
}

// ───────────────────────── Face states ─────────────────────────
export type FaceName =
  | "normal"
  | "serious"
  | "happy"
  | "amazed"
  | "angry"
  | "sad"
  | "shocked"
  | "thinking"
  | "worry"
  | "scared"
  | "smirk"
  | "wince";

export interface Face {
  open: number;
  slant: number;
  cheek: number;
  browLy: number;
  browLa: number;
  browRy: number;
  browRa: number;
  smile: number;
  skew: number;
  restW: number;
  restH: number;
  blush: number;
  sweat: number;
  pupil: number;
  look: [number, number];
  tilt: number; // degrees
  tremble: number;
}

const F = (o: Partial<Face>): Face => ({
  open: 1,
  slant: 0,
  cheek: 0,
  browLy: 0,
  browLa: 0,
  browRy: 0,
  browRa: 0,
  smile: 0.2,
  skew: 0,
  restW: 58,
  restH: 0,
  blush: 0,
  sweat: 0,
  pupil: 1,
  look: [0, 0],
  tilt: 0,
  tremble: 0,
  ...o,
});

export const FACES: Record<FaceName, Face> = {
  normal: F({}),
  serious: F({ open: 0.82, slant: 0.12, browLy: 4, browRy: 4, browLa: 5, browRa: 5, smile: -0.05 }),
  happy: F({ open: 0.95, cheek: 1, browLy: -8, browRy: -8, browLa: -4, browRa: -4, smile: 1, restW: 74, restH: 16, blush: 0.55 }),
  amazed: F({ open: 1.18, browLy: -18, browRy: -18, browLa: -3, browRa: -3, smile: 0.6, restW: 66, restH: 18, pupil: 1.1 }),
  angry: F({ open: 0.75, slant: 0.6, browLy: 6, browRy: 6, browLa: 20, browRa: 20, smile: -0.5, restW: 62 }),
  sad: F({ open: 0.62, slant: -0.5, browLy: -2, browRy: -2, browLa: -15, browRa: -15, smile: -0.85, look: [0, 0.6], tilt: -4, restW: 52 }),
  shocked: F({ open: 1.3, browLy: -30, browRy: -30, smile: -0.05, restW: 46, restH: 46, pupil: 0.7 }),
  thinking: F({ open: 0.68, slant: 0.1, browLy: -14, browLa: -6, browRy: 6, browRa: 8, smile: -0.05, look: [0.75, -0.7], tilt: 5, restW: 50 }),
  worry: F({ open: 1, slant: -0.25, browLy: -6, browRy: -6, browLa: -14, browRa: -14, smile: -0.5, sweat: 1, restW: 54 }),
  scared: F({ open: 1.25, slant: -0.2, browLy: -20, browRy: -20, browLa: -16, browRa: -16, smile: -0.6, restW: 54, restH: 24, sweat: 1, pupil: 0.75, tremble: 1 }),
  smirk: F({ open: 0.8, slant: 0.15, browRy: -22, browRa: -8, smile: 0.7, skew: 1, cheek: 0.3, restW: 66, restH: 0 }),
  wince: F({ open: 0.22, slant: -0.1, browLy: 8, browRy: 8, browLa: -12, browRa: -12, smile: -0.9, cheek: 1, restW: 62, restH: 14 }),
};

// ───────────────────────── Drawing helpers ─────────────────────────
function ink(ctx: CanvasRenderingContext2D, w = 7) {
  ctx.lineWidth = w;
  ctx.strokeStyle = C.line;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

function fillStroke(ctx: CanvasRenderingContext2D, fill: string, w = 7) {
  ctx.fillStyle = fill;
  ctx.fill();
  ink(ctx, w);
  ctx.stroke();
}

function drawLegs(ctx: CanvasRenderingContext2D, s: CharState) {
  ctx.lineCap = "round";
  for (const sx of [-1, 1]) {
    const hx = sx * 52 + s.hipShift;
    const hy = -330;
    const fx = sx * 82;
    const fy = -40;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(fx, fy);
    ctx.lineWidth = 98;
    ctx.strokeStyle = C.line;
    ctx.stroke();
    ctx.lineWidth = 84;
    ctx.strokeStyle = C.pants;
    ctx.stroke();
    // hard shadow stripe
    ctx.beginPath();
    ctx.moveTo(hx + 24, hy + 10);
    ctx.lineTo(fx + 24, fy);
    ctx.lineWidth = 26;
    ctx.strokeStyle = C.pantsSh;
    ctx.stroke();
  }
  // shoes (planted)
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * 90, -14, 62, 30, 0, 0, Math.PI * 2);
    fillStroke(ctx, C.shoe, 7);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = C.shoeSh;
    ctx.fillRect(sx * 90 - 70, -8, 140, 40);
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(sx * 90, -14, 62, 30, 0, 0, Math.PI * 2);
    ink(ctx, 7);
    ctx.stroke();
  }
}

function torsoPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(-112, -322);
  ctx.lineTo(-126, -560);
  ctx.quadraticCurveTo(-138, -628, -80, -638);
  ctx.lineTo(-42, -642);
  ctx.quadraticCurveTo(0, -596, 42, -642);
  ctx.lineTo(80, -638);
  ctx.quadraticCurveTo(138, -628, 126, -560);
  ctx.lineTo(112, -322);
  ctx.quadraticCurveTo(0, -296, -112, -322);
  ctx.closePath();
}

function drawTorso(ctx: CanvasRenderingContext2D, s: CharState) {
  // hood behind the neck
  ctx.beginPath();
  ctx.ellipse(0, -650, 104, 44, 0, 0, Math.PI * 2);
  fillStroke(ctx, C.hoodSh, 7);
  // neck
  ctx.beginPath();
  ctx.rect(-34, -712, 68, 84);
  fillStroke(ctx, C.skin, 7);
  ctx.fillStyle = C.skinSh;
  ctx.fillRect(8, -706, 24, 76);
  ctx.beginPath();
  ctx.rect(-34, -712, 68, 84);
  ink(ctx, 7);
  ctx.stroke();

  torsoPath(ctx);
  fillStroke(ctx, C.hood, 7);
  // ONE hard shadow shape
  ctx.save();
  torsoPath(ctx);
  ctx.clip();
  ctx.fillStyle = C.hoodSh;
  ctx.beginPath();
  ctx.moveTo(48, -660);
  ctx.lineTo(150, -660);
  ctx.lineTo(150, -300);
  ctx.lineTo(78, -300);
  ctx.closePath();
  ctx.fill();
  // hem band
  ctx.fillStyle = C.hoodDark;
  ctx.fillRect(-130, -352, 260, 60);
  ctx.restore();
  torsoPath(ctx);
  ink(ctx, 7);
  ctx.stroke();
  // pocket
  ctx.beginPath();
  ctx.moveTo(-70, -470);
  ctx.lineTo(70, -470);
  ctx.lineTo(84, -380);
  ctx.lineTo(-84, -380);
  ctx.closePath();
  ctx.fillStyle = C.hoodSh;
  ctx.fill();
  ink(ctx, 6);
  ctx.stroke();
  // bamboo badge
  ctx.beginPath();
  ctx.roundRect(-14, -560, 28, 70, 6);
  ctx.fillStyle = "#4caf50";
  ctx.fill();
  ink(ctx, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -540);
  ctx.lineTo(14, -540);
  ctx.moveTo(-14, -514);
  ctx.lineTo(14, -514);
  ink(ctx, 4);
  ctx.stroke();
  // drawstrings
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sx * 22, -612);
    ctx.lineTo(sx * 28, -540);
    ctx.lineWidth = 7;
    ctx.strokeStyle = C.line;
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  }
  void s;
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  ex: number,
  ey: number,
  sx: number,
  open: number,
  slant: number,
  cheek: number,
  lx: number,
  ly: number,
  pupil: number,
) {
  const o = Math.max(0, Math.min(1.35, open));
  const ry = 46 * Math.max(1, o);
  const frac = Math.min(1, o);
  const top = ey - ry + (1 - frac) * ry * 1.2;
  let bottom = ey + ry - (1 - frac) * ry * 0.8 - cheek * 14 * frac;
  bottom = Math.max(bottom, top);
  let topIn = top + 34 * Math.max(slant, 0);
  let topOut = top + 34 * Math.max(-slant, 0);
  topIn = Math.min(topIn, Math.max(bottom, top));
  topOut = Math.min(topOut, Math.max(bottom, top));
  const xOut = ex + sx * 64;
  const xIn = ex - sx * 64;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(xOut, topOut);
  ctx.lineTo(xIn, topIn);
  ctx.lineTo(xIn, bottom);
  ctx.lineTo(xOut, bottom);
  ctx.closePath();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(ex, ey, 39, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.save();
  ctx.clip();
  const ix = ex + lx * 13;
  const iy = ey + ly * 16;
  ctx.beginPath();
  ctx.arc(ix, iy, 25 * (0.85 + pupil * 0.15), 0, Math.PI * 2);
  ctx.fillStyle = C.iris;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix, iy, 13 * pupil, 0, Math.PI * 2);
  ctx.fillStyle = "#120c14";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix - 8, iy - 9, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  // iris hard shadow cap
  ctx.beginPath();
  ctx.arc(ix + 10, iy + 12, 5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(ex, ey, 39, ry, 0, 0, Math.PI * 2);
  ink(ctx, 6);
  ctx.stroke();
  ctx.restore();

  // lid lines
  const hw = (y: number) => 39 * Math.sqrt(Math.max(0.02, 1 - Math.pow((y - ey) / ry, 2)));
  ctx.beginPath();
  ctx.moveTo(ex + sx * hw(topOut), topOut);
  ctx.lineTo(ex - sx * hw(topIn), topIn);
  ink(ctx, 9);
  ctx.stroke();
  // little lash flick on outer corner
  ctx.beginPath();
  ctx.moveTo(ex + sx * hw(topOut), topOut);
  ctx.lineTo(ex + sx * (hw(topOut) + 9), topOut - 7);
  ink(ctx, 6);
  ctx.stroke();
}

function drawBrow(ctx: CanvasRenderingContext2D, ex: number, by: number, a: number, sx: number) {
  const k = Math.tan((a * Math.PI) / 180);
  const L = 36;
  const inner = [ex - sx * L, by + L * k];
  const outer = [ex + sx * L, by - L * k];
  ctx.beginPath();
  ctx.moveTo(inner[0], inner[1]);
  ctx.quadraticCurveTo(ex, by - 9, outer[0], outer[1]);
  ctx.lineWidth = 14;
  ctx.strokeStyle = C.hair;
  ctx.lineCap = "round";
  ctx.stroke();
}

function drawMouth(ctx: CanvasRenderingContext2D, s: CharState, mx: number, my: number) {
  const w = s.mouthW;
  const h = s.mouthH;
  const sm = s.smile;
  const cyL = my - sm * 13 - s.skew * 4;
  const cyR = my - sm * 13 + s.skew * 6 * (sm > 0 ? -1 : 0) - (s.skew > 0 ? 5 : 0);
  const xl = mx - w / 2;
  const xr = mx + w / 2;
  if (h < 4) {
    ctx.beginPath();
    ctx.moveTo(xl, cyL);
    ctx.quadraticCurveTo(mx, my + sm * 24 + 2, xr, cyR);
    ink(ctx, 7);
    ctx.stroke();
    if (sm > 0.5) {
      // smile cheek dimples
      ctx.beginPath();
      ctx.moveTo(xl - 6, cyL - 8);
      ctx.lineTo(xl + 2, cyL + 2);
      ctx.moveTo(xr + 6, cyR - 8);
      ctx.lineTo(xr - 2, cyR + 2);
      ink(ctx, 5);
      ctx.stroke();
    }
    return;
  }
  const path = () => {
    ctx.beginPath();
    if (w / h < 1.6 && h > 24) {
      ctx.ellipse(mx, my + h * 0.35, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(xl, cyL);
      ctx.quadraticCurveTo(mx, my - h * 0.3 + sm * -4, xr, cyR);
      ctx.quadraticCurveTo(mx, my + h * 1.75 + (sm < 0 ? -h * 0.4 : 0), xl, cyL);
      ctx.closePath();
    }
  };
  path();
  ctx.fillStyle = C.mouth;
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  if (h > 26) {
    ctx.beginPath();
    ctx.ellipse(mx, my + h * 0.95, w * 0.34, h * 0.32, 0, 0, Math.PI * 2);
    ctx.fillStyle = C.tongue;
    ctx.fill();
  }
  if (h > 9 && w > 48) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(mx - w / 2, my - h * 0.35 - 6, w, Math.min(16, 6 + h * 0.22));
  }
  ctx.restore();
  path();
  ink(ctx, 7);
  ctx.stroke();
}

function hairPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(-160, -780);
  ctx.bezierCurveTo(-205, -985, -70, -1050, 20, -1040);
  ctx.bezierCurveTo(130, -1040, 205, -960, 160, -780);
  ctx.lineTo(150, -846);
  ctx.lineTo(140, -866);
  ctx.lineTo(100, -888);
  ctx.lineTo(88, -858);
  ctx.lineTo(42, -898);
  ctx.lineTo(22, -864);
  ctx.lineTo(-28, -904);
  ctx.lineTo(-46, -868);
  ctx.lineTo(-100, -892);
  ctx.lineTo(-112, -858);
  ctx.lineTo(-150, -878);
  ctx.closePath();
}

function drawHead(ctx: CanvasRenderingContext2D, s: CharState) {
  const turn = s.headTurn;
  const fx = turn * 22;
  ctx.save();
  ctx.translate(0, -690 + s.headY);
  ctx.rotate(s.headTilt);
  ctx.scale(s.headScale, s.headScale);
  ctx.translate(0, 690);

  // ears
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * 148 + turn * 10, -786, 25, 31, 0, 0, Math.PI * 2);
    fillStroke(ctx, C.skin, 7);
    ctx.beginPath();
    ctx.arc(sx * 150 + turn * 10, -786, 10, -1.2, 1.4, sx < 0);
    ink(ctx, 4);
    ctx.stroke();
  }
  // face with ONE hard cheek-shadow shape
  const face = () => {
    ctx.beginPath();
    ctx.ellipse(0, -800, 150, 165, 0, 0, Math.PI * 2);
  };
  face();
  ctx.fillStyle = C.skinSh;
  ctx.fill();
  ctx.save();
  face();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(-26 + turn * 6, -808, 150, 168, 0, 0, Math.PI * 2);
  ctx.fillStyle = C.skin;
  ctx.fill();
  ctx.restore();
  face();
  ink(ctx, 8);
  ctx.stroke();

  // blush
  if (s.blush > 0.02) {
    ctx.globalAlpha = Math.min(1, s.blush);
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * 92 + fx, -736, 28, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = C.blush;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // nose
  ctx.beginPath();
  ctx.moveTo(fx - 7, -758);
  ctx.quadraticCurveTo(fx + 8, -752, fx + 2, -740);
  ink(ctx, 5);
  ctx.stroke();

  // eyes
  const ey = -792;
  const jitter = s.tremble > 0 ? Math.sin(s.time * 50) * 1.6 * s.tremble : 0;
  drawEye(ctx, -62 + fx + jitter, ey, -1, s.eyeL, s.slant, s.cheek, s.lookX, s.lookY, s.pupil);
  drawEye(ctx, 62 + fx + jitter, ey, 1, s.eyeR, s.slant, s.cheek, s.lookX, s.lookY, s.pupil);

  // hair
  ctx.save();
  ctx.translate(turn * 8, 0);
  hairPath(ctx);
  ctx.fillStyle = C.hair;
  ctx.fill();
  ctx.save();
  hairPath(ctx);
  ctx.clip();
  ctx.fillStyle = C.hairSh;
  ctx.beginPath();
  ctx.moveTo(50, -1100);
  ctx.lineTo(260, -1100);
  ctx.lineTo(260, -760);
  ctx.lineTo(70, -760);
  ctx.lineTo(95, -900);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.hairHi;
  ctx.beginPath();
  ctx.moveTo(-120, -990);
  ctx.quadraticCurveTo(-60, -1030, 0, -1022);
  ctx.quadraticCurveTo(-60, -1008, -105, -960);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  hairPath(ctx);
  ink(ctx, 8);
  ctx.stroke();
  ctx.restore();

  // brows
  drawBrow(ctx, -62 + fx, -862 + s.browLy, s.browLa, -1);
  drawBrow(ctx, 62 + fx, -862 + s.browRy, s.browRa, 1);

  // mouth
  drawMouth(ctx, s, fx, -716 + s.mouthH * 0.05);

  // sweat drop
  if (s.sweat > 0.05) {
    const a = Math.min(1, s.sweat);
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(128, -890);
    ctx.quadraticCurveTo(100, -850, 128, -838);
    ctx.quadraticCurveTo(156, -850, 128, -890);
    fillStroke(ctx, "#8fd8ff", 5);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHandShape(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, type: HandType, sx: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const finger = (x0: number, y0: number, x1: number, y1: number, w: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.lineWidth = w + 8;
    ctx.strokeStyle = C.line;
    ctx.stroke();
    ctx.lineWidth = w;
    ctx.strokeStyle = C.skin;
    ctx.stroke();
  };
  const palm = (r: number) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    fillStroke(ctx, C.skin, 7);
    // hard shadow crescent
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = C.skinSh;
    ctx.beginPath();
    ctx.arc(-sx * 0, 0, r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-7, -6, r + 2, 0, Math.PI * 2);
    ctx.fillStyle = C.skin;
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ink(ctx, 7);
    ctx.stroke();
  };
  switch (type) {
    case "open": {
      const spread = [-0.42, -0.14, 0.14, 0.42];
      spread.forEach((a, i) => {
        const len = i === 1 || i === 2 ? 58 : 50;
        finger(Math.sin(a) * 14, -14, Math.sin(a) * len, -Math.cos(a) * len - 8, 15);
      });
      finger(sx * -22, 0, sx * -44, -22, 16);
      palm(28);
      break;
    }
    case "fist": {
      palm(30);
      ctx.beginPath();
      for (const k of [-12, 0, 12]) {
        ctx.moveTo(k, -28);
        ctx.lineTo(k, -14);
      }
      ink(ctx, 4);
      ctx.stroke();
      break;
    }
    case "point": {
      finger(4, -14, 4, -74, 16);
      palm(28);
      finger(sx * -20, -2, sx * -34, -14, 13);
      break;
    }
    case "two": {
      finger(-8, -14, -14, -72, 14);
      finger(14, -14, 20, -72, 14);
      palm(28);
      break;
    }
    case "thumb": {
      palm(29);
      finger(2, -18, 4, -64, 17);
      break;
    }
    case "pointFront": {
      palm(28);
      ctx.beginPath();
      ctx.ellipse(0, -26, 15, 20, 0, 0, Math.PI * 2);
      fillStroke(ctx, C.skin, 6);
      break;
    }
    default:
      palm(27);
  }
  ctx.restore();
}

function drawArm(ctx: CanvasRenderingContext2D, s: CharState, arm: Arm, sx: number) {
  const shx = sx * 118;
  const shy = -604 - s.shoulderUp * 16;
  let tx = arm.x;
  let ty = arm.y;
  if (s.tremble > 0) {
    tx += Math.sin(s.time * 46 + sx) * 2.4 * s.tremble;
    ty += Math.cos(s.time * 41 + sx) * 2.4 * s.tremble;
  }
  let dx = tx - shx;
  let dy = ty - shy;
  let d = Math.hypot(dx, dy);
  const maxD = L1 + L2 - 2;
  const minD = Math.abs(L1 - L2) + 6;
  if (d > maxD) {
    dx = (dx / d) * maxD;
    dy = (dy / d) * maxD;
    d = maxD;
  } else if (d < minD) {
    const scale = minD / Math.max(d, 0.001);
    dx = d < 0.001 ? sx * minD : dx * scale;
    dy = d < 0.001 ? 0 : dy * scale;
    d = minD;
  }
  const px = shx + dx;
  const py = shy + dy;
  const base = Math.atan2(dy, dx);
  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const a = Math.acos(cosA);
  // Choose the outward elbow solution on both sides.  The prior fixed sign
  // bent inward for chest-level poses and made the forearms cross the face.
  const a1 = base + a, a2 = base - a;
  const ang = sx * Math.cos(a1) >= sx * Math.cos(a2) ? a1 : a2;
  const ex = shx + Math.cos(ang) * L1;
  const ey = shy + Math.sin(ang) * L1;
  const fa = Math.atan2(py - ey, px - ex);

  const stroke = (ox: number, oy: number, w: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(shx + ox, shy + oy);
    ctx.lineTo(ex + ox, ey + oy);
    ctx.lineTo(px + ox, py + oy);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  };
  stroke(0, 0, 70, C.line);
  stroke(0, 0, 56, C.hoodSh);
  stroke(-sx * 6, -5, 38, C.hood);
  // cuff
  const cx = px - Math.cos(fa) * 10;
  const cy = py - Math.sin(fa) * 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fillStyle = C.hoodDark;
  ctx.fill();
  ink(ctx, 6);
  ctx.stroke();
  const hx = px + Math.cos(fa) * 20;
  const hy = py + Math.sin(fa) * 20;
  // Purposeful gesture shapes point in the direction defined by the pose,
  // rather than inheriting the forearm angle (which sent pointing fingers sideways).
  const angle = arm.hand === "relaxed" || arm.hand === "fist"
    ? fa + Math.PI / 2 + arm.rot : arm.rot;
  drawHandShape(ctx, hx, hy, angle, arm.hand, sx);
}

export function drawCharacter(ctx: CanvasRenderingContext2D, s: CharState, ox: number, oy: number, sc: number) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(sc, sc);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // flat ground shadow
  ctx.beginPath();
  ctx.ellipse(0, 4, 200, 26, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(20,10,40,0.2)";
  ctx.fill();

  drawLegs(ctx, s);

  ctx.save();
  ctx.translate(s.hipShift * 0.6, -322);
  ctx.rotate(s.lean);
  ctx.scale(1 + 0.008 * s.breath, 1 + 0.015 * s.breath);
  ctx.translate(0, 322);
  drawTorso(ctx, s);
  drawHead(ctx, s);
  drawArm(ctx, s, s.armL, -1);
  drawArm(ctx, s, s.armR, 1);
  ctx.restore();

  ctx.restore();
}
