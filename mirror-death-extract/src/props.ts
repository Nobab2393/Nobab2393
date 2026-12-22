// Cel-shaded set pieces: room, blood circle, mirror, chair, hearts, brazier, candles, light pools.
import { C, FONT, OUT, roundedRect, shape } from "./draw";

export const CANDLES = [
  { x: 112, y: 1500, h: 84 },
  { x: 222, y: 1652, h: 62 },
  { x: 858, y: 1668, h: 60 },
  { x: 125, y: 560, h: 52 },
  { x: 955, y: 560, h: 52 },
];
export const HEARTS = {
  black: { x: 340, y: 1505 },
  red: { x: 540, y: 1585 },
  ash: { x: 740, y: 1505 },
};
export const BRAZIER = { x: 905, y: 1400 };

export function drawRoom(ctx: C, tint: string) {
  // wall
  ctx.fillStyle = tint === "cold" ? "#252a44" : "#2c2646";
  ctx.fillRect(-400, -400, 1880, 1510);
  // brick lines (flat)
  ctx.strokeStyle = tint === "cold" ? "#1b1f36" : "#211c38";
  ctx.lineWidth = 5;
  for (let r = 0, y = -60; y < 1110; r++, y += 74) {
    ctx.beginPath();
    ctx.moveTo(-400, y);
    ctx.lineTo(1480, y);
    ctx.stroke();
    for (let x = -400 + (r % 2) * 80; x < 1480; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 74);
      ctx.stroke();
    }
  }
  // one hard shadow shape on the left wall
  ctx.fillStyle = "rgba(10,6,24,0.28)";
  ctx.beginPath();
  ctx.moveTo(-400, -400);
  ctx.lineTo(120, -400);
  ctx.lineTo(-30, 1110);
  ctx.lineTo(-400, 1110);
  ctx.closePath();
  ctx.fill();
  // floor
  ctx.fillStyle = tint === "cold" ? "#383357" : "#443758";
  ctx.fillRect(-400, 1110, 1880, 1300);
  ctx.fillStyle = "#2a2140";
  ctx.fillRect(-400, 1110, 1880, 34);
  ctx.strokeStyle = "#2a2140";
  ctx.lineWidth = 5;
  for (let i = -9; i <= 9; i++) {
    ctx.beginPath();
    ctx.moveTo(540 + i * 70, 1144);
    ctx.lineTo(540 + i * 260, 2200);
    ctx.stroke();
  }
  for (const y of [1230, 1370, 1560, 1820]) {
    ctx.beginPath();
    ctx.moveTo(-400, y);
    ctx.lineTo(1480, y);
    ctx.stroke();
  }
}

export function drawBloodCircle(ctx: C, t: number, pulse: number) {
  const cx = 540;
  const cy = 1515;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const blood = "#b3121f";
  const dark = "#6e0a14";
  // shadow of the blood
  for (const [rx, ry, lw] of [
    [440, 132, 16],
    [372, 104, 9],
  ] as number[][]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, rx, ry, 0, 0, Math.PI * 2);
    ctx.lineWidth = lw + 4;
    ctx.strokeStyle = dark;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.lineWidth = lw;
    ctx.strokeStyle = blood;
    ctx.stroke();
  }
  // pentagram
  const pts: [number, number][] = [];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    pts.push([cx + Math.cos(a) * 405, cy + Math.sin(a) * 118]);
  }
  ctx.beginPath();
  [0, 2, 4, 1, 3, 0].forEach((k, i) => (i ? ctx.lineTo(pts[k][0], pts[k][1]) : ctx.moveTo(pts[k][0], pts[k][1])));
  ctx.lineWidth = 8;
  ctx.strokeStyle = blood;
  ctx.stroke();
  // runes between the rings
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = cx + Math.cos(a) * 406;
    const y = cy + Math.sin(a) * 118;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 12);
    ctx.lineTo(x + 6, y + 2);
    ctx.lineTo(x - 6, y + 14);
    ctx.moveTo(x + 8, y - 10);
    ctx.lineTo(x + 8, y + 12);
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // glowing pulse ring
  if (pulse > 0) {
    ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 6);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 455, 142, 0, 0, Math.PI * 2);
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#ff3b3b";
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlaque(ctx: C, t: number, glow: number) {
  shape(ctx, () => roundedRect(ctx, 28, 690, 292, 380, 14), "#6a6475", 7);
  ctx.save();
  ctx.beginPath();
  roundedRect(ctx, 28, 690, 292, 380, 14);
  ctx.clip();
  ctx.fillStyle = "#54505f"; // hard shadow
  ctx.fillRect(210, 690, 120, 380);
  ctx.restore();
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = "center";
  const lines = ["যে হৃদয়ে", "কোনো রক্ত নেই,", "কিন্তু মিশে আছে", "শত বছরের", "পাপ!"];
  lines.forEach((l, i) => {
    ctx.fillStyle = "#8f8a9c";
    ctx.fillText(l, 176 + 2, 760 + i * 58 + 2);
    ctx.fillStyle = glow > 0 ? `rgba(255,${80 + Math.floor(40 * Math.sin(t * 4))},60,1)` : "#2a2535";
    ctx.fillText(l, 176, 760 + i * 58);
  });
  ctx.textAlign = "left";
}

// ───────── mirror ─────────
const arch = (ctx: C, inset: number) => {
  ctx.moveTo(270 + inset, 650 - inset);
  ctx.lineTo(270 + inset, 250);
  ctx.arc(540, 250, 270 - inset, Math.PI, 0);
  ctx.lineTo(810 - inset, 650 - inset);
  ctx.closePath();
};

export function mirrorGlassClip(ctx: C) {
  ctx.beginPath();
  arch(ctx, 40);
  ctx.clip();
}

export function drawMirrorBack(ctx: C, glow: number, t: number) {
  shape(ctx, () => arch(ctx, 0), "#6a5638", 8);
  shape(ctx, () => arch(ctx, 22), "#3f3120", 5);
  // glass
  shape(ctx, () => arch(ctx, 40), glow > 0 ? "#1d5a3a" : "#1b2b36", 6);
  if (glow > 0) {
    ctx.save();
    ctx.beginPath();
    arch(ctx, 40);
    ctx.clip();
    ctx.fillStyle = "#35c46b";
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 7);
    ctx.fillRect(250, -40, 600, 700);
    ctx.restore();
  }
}

export function drawMirrorFront(ctx: C, glow: number, t: number) {
  ctx.save();
  ctx.beginPath();
  arch(ctx, 40);
  ctx.clip();
  // flat glass shine (hard edged)
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  ctx.beginPath();
  ctx.moveTo(330, 640);
  ctx.lineTo(450, 640);
  ctx.lineTo(640, 30);
  ctx.lineTo(520, 30);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(500, 640);
  ctx.lineTo(540, 640);
  ctx.lineTo(730, 30);
  ctx.lineTo(690, 30);
  ctx.closePath();
  ctx.fill();
  // blood smears + handprint streaks on the glass
  ctx.strokeStyle = "#8c0f1b";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  for (const [x1, y1, x2, y2] of [
    [350, 120, 372, 330],
    [690, 160, 668, 400],
    [560, 40, 548, 160],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x2, y2 + 8, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#8c0f1b";
    ctx.fill();
  }
  // crack
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(740, 520);
  ctx.lineTo(690, 470);
  ctx.lineTo(704, 430);
  ctx.lineTo(660, 380);
  ctx.moveTo(690, 470);
  ctx.lineTo(640, 490);
  ctx.stroke();
  ctx.restore();
  // frame ornaments: studs + skull
  ctx.fillStyle = "#d8c89a";
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    shape(ctx, () => ctx.arc(540 + Math.cos(a) * 256, 250 + Math.sin(a) * 256, 8, 0, Math.PI * 2), "#d8c89a", 4);
  }
  shape(ctx, () => ctx.arc(540, -8, 30, 0, Math.PI * 2), "#e8dcc0", 5);
  shape(ctx, () => roundedRect(ctx, 520, 14, 40, 20, 6), "#e8dcc0", 5);
  shape(ctx, () => ctx.ellipse(527, -8, 8, 10, 0, 0, Math.PI * 2), OUT, 0);
  shape(ctx, () => ctx.ellipse(553, -8, 8, 10, 0, 0, Math.PI * 2), OUT, 0);
  // blood on the frame
  ctx.fillStyle = "#a3121f";
  for (const [x, len] of [
    [292, 190],
    [770, 260],
    [488, 70],
  ]) {
    shape(ctx, () => roundedRect(ctx, x - 7, 20, 14, len, 7), "#a3121f", 3);
    shape(ctx, () => ctx.arc(x, 20 + len + 4, 10, 0, Math.PI * 2), "#a3121f", 3);
  }
  if (glow > 0) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 9);
    ctx.beginPath();
    arch(ctx, -6);
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#6dff9c";
    ctx.stroke();
    ctx.restore();
  }
}

// ───────── chair ─────────
export function drawChairBack(ctx: C) {
  shape(ctx, () => roundedRect(ctx, 352, 880, 376, 400, 20), "#5a3a2a", 7);
  ctx.save();
  ctx.beginPath();
  roundedRect(ctx, 352, 880, 376, 400, 20);
  ctx.clip();
  ctx.fillStyle = "#3f281d";
  ctx.fillRect(610, 870, 140, 420);
  ctx.restore();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 5;
  for (const x of [440, 540, 640]) {
    ctx.beginPath();
    ctx.moveTo(x, 890);
    ctx.lineTo(x, 1270);
    ctx.stroke();
  }
  shape(ctx, () => roundedRect(ctx, 338, 862, 404, 44, 14), "#6e4631", 7);
}
export function drawChairFront(ctx: C) {
  for (const x of [338, 718]) {
    shape(ctx, () => roundedRect(ctx, x, 1250, 30, 230, 8), "#5a3a2a", 6);
  }
  shape(ctx, () => roundedRect(ctx, 326, 1196, 428, 58, 14), "#6e4631", 7);
}

// ───────── hearts ─────────
export type HeartKind = "black" | "red" | "ash";
export function drawHeart(ctx: C, x: number, y: number, kind: HeartKind, t: number, scale = 1, rot = 0) {
  const col = { black: ["#1b1b24", "#0b0b10", "#3a3a4a"], red: ["#c1121f", "#7d0b14", "#ff6b6b"], ash: ["#a4a4a6", "#6f6f76", "#d6d6d8"] }[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);
  // ground shadow
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 58, 62, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  const heart = () => {
    ctx.moveTo(0, 52);
    ctx.bezierCurveTo(-78, 0, -62, -60, -26, -58);
    ctx.bezierCurveTo(-8, -57, 0, -44, 0, -34);
    ctx.bezierCurveTo(0, -44, 8, -57, 26, -58);
    ctx.bezierCurveTo(62, -60, 78, 0, 0, 52);
    ctx.closePath();
  };
  shape(ctx, heart, col[0], 7);
  ctx.save();
  ctx.beginPath();
  heart();
  ctx.clip();
  ctx.fillStyle = col[1];
  ctx.beginPath();
  ctx.moveTo(24, -70);
  ctx.bezierCurveTo(60, -20, 40, 20, 4, 60);
  ctx.lineTo(90, 60);
  ctx.lineTo(90, -70);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // shine
  ctx.beginPath();
  ctx.moveTo(-44, -30);
  ctx.quadraticCurveTo(-52, -46, -30, -46);
  ctx.lineWidth = 7;
  ctx.strokeStyle = col[2];
  ctx.lineCap = "round";
  ctx.stroke();
  // stone cracks / veins
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (kind === "red") {
    ctx.moveTo(-14, -20);
    ctx.lineTo(-4, -6);
    ctx.lineTo(-18, 6);
    ctx.moveTo(18, -10);
    ctx.lineTo(8, 12);
    ctx.stroke();
    // fresh blood drips
    ctx.fillStyle = "#ff3040";
    for (const [dx, len] of [
      [-22, 22],
      [8, 30],
      [30, 16],
    ]) {
      shape(ctx, () => roundedRect(ctx, dx - 4, 40, 8, len, 4), "#e11d2e", 3);
    }
  } else if (kind === "black") {
    ctx.moveTo(-20, -30);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-24, 10);
    ctx.lineTo(-10, 28);
    ctx.stroke();
  } else {
    ctx.moveTo(-22, -22);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-26, 14);
    ctx.moveTo(20, -26);
    ctx.lineTo(10, -2);
    ctx.stroke();
    // drifting ash
    ctx.fillStyle = "rgba(210,210,215,0.9)";
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.5 + i / 6) % 1;
      ctx.beginPath();
      ctx.arc(-40 + i * 16 + Math.sin(t * 2 + i) * 6, 30 - u * 120, 4 - u * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ───────── fire ─────────
export function drawFlame(ctx: C, x: number, y: number, size: number, t: number, seed = 0) {
  if (size <= 0.02) return;
  const layers: [string, number][] = [
    ["#ff5a14", 1],
    ["#ffb021", 0.74],
    ["#fff1a6", 0.45],
  ];
  layers.forEach(([c, k], li) => {
    const h = 130 * size * k;
    const w = 64 * size * k;
    const sway = Math.sin(t * 9 + seed + li) * 7 * size;
    ctx.beginPath();
    ctx.moveTo(x - w, y);
    ctx.bezierCurveTo(x - w * 1.1, y - h * 0.45, x - w * 0.2 + sway, y - h * 0.6, x + sway * 1.6, y - h);
    ctx.bezierCurveTo(x + w * 0.3 + sway, y - h * 0.55, x + w * 1.1, y - h * 0.4, x + w, y);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    if (li === 0) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = OUT;
      ctx.lineJoin = "round";
      ctx.stroke();
    }
  });
}

export function drawBrazier(ctx: C, fire: number, smoke: number, t: number) {
  const { x, y } = BRAZIER;
  for (const dx of [-62, 0, 62]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 0.2, y + 100);
    ctx.lineTo(x + dx, y + 232);
    ctx.lineWidth = 20;
    ctx.strokeStyle = OUT;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#4a4a56";
    ctx.stroke();
  }
  const bowl = () => {
    ctx.moveTo(x - 108, y);
    ctx.lineTo(x + 108, y);
    ctx.quadraticCurveTo(x + 100, y + 112, x, y + 122);
    ctx.quadraticCurveTo(x - 100, y + 112, x - 108, y);
    ctx.closePath();
  };
  shape(ctx, bowl, "#3d3d4a", 7);
  ctx.save();
  ctx.beginPath();
  bowl();
  ctx.clip();
  ctx.fillStyle = "#292933";
  ctx.fillRect(x + 28, y - 4, 90, 140);
  ctx.restore();
  shape(ctx, () => ctx.ellipse(x, y, 108, 24, 0, 0, Math.PI * 2), fire > 0.05 ? "#d94a12" : "#1b1b20", 6);
  if (fire > 0.05) {
    drawFlame(ctx, x - 40, y, fire * 0.7, t, 1);
    drawFlame(ctx, x + 34, y, fire * 0.8, t, 2);
    drawFlame(ctx, x, y + 4, fire * 1.1, t, 0);
  }
  if (smoke > 0) {
    ctx.fillStyle = "rgba(190,190,205,0.55)";
    for (let i = 0; i < 5; i++) {
      const u = (t * 0.45 + i / 5) % 1;
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 2 + i * 2) * 28, y - u * 240, (12 + u * 24) * smoke, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawCandle(ctx: C, x: number, y: number, h: number, lit: boolean, smoke: number, t: number, seed: number) {
  shape(ctx, () => ctx.ellipse(x, y + 4, 34, 10, 0, 0, Math.PI * 2), "#3a3140", 4);
  shape(ctx, () => roundedRect(ctx, x - 16, y - h, 32, h, 6), "#efe3c6", 5);
  ctx.fillStyle = "#c9b996";
  ctx.fillRect(x + 3, y - h + 3, 10, h - 6);
  shape(ctx, () => roundedRect(ctx, x - 16, y - h, 10, 22, 5), "#f8f0dc", 3);
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x, y - h - 10);
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  if (lit) {
    const fl = 1 + Math.sin(t * 13 + seed) * 0.12;
    drawFlame(ctx, x, y - h - 6, 0.34 * fl, t, seed);
  } else if (smoke > 0) {
    ctx.fillStyle = "rgba(190,190,205,0.5)";
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.7 + i / 3 + seed) % 1;
      ctx.beginPath();
      ctx.arc(x + Math.sin(t * 3 + i + seed) * 10, y - h - 14 - u * 110, (5 + u * 10) * smoke, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// hard-edged light pool (3 concentric steps — no soft gradient)
export function drawLightPool(ctx: C, x: number, y: number, r: number, rgb: string, a: number) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const k of [1, 0.66, 0.36]) {
    ctx.beginPath();
    ctx.arc(x, y, r * k, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${rgb},${a})`;
    ctx.fill();
  }
  ctx.restore();
}
