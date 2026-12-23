import type { SceneId } from "./script";

export const W = 1080;
export const H = 1920;
export const GROUND_Y = 1650;
export const FONT = '"Hind Siliguri","Noto Sans Bengali","Nirmala UI","Bangla Sangam MN","Kohinoor Bangla",sans-serif';
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const LINE = "#24313a";

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ease = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
};

function stalk(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  h: number,
  w: number,
  lean: number,
  c: { main: string; shade: string; hi: string; node: string },
) {
  if (h <= 2) return;
  const top = baseY - h;
  const poly = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, baseY);
    ctx.lineTo(x + w / 2, baseY);
    ctx.lineTo(x + w / 2 + lean, top);
    ctx.lineTo(x - w / 2 + lean, top);
    ctx.closePath();
  };
  poly();
  ctx.fillStyle = c.main;
  ctx.fill();
  ctx.save();
  poly();
  ctx.clip();
  // ONE hard shadow
  ctx.fillStyle = c.shade;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.12, baseY);
  ctx.lineTo(x + w / 2, baseY);
  ctx.lineTo(x + w / 2 + lean, top);
  ctx.lineTo(x + w * 0.12 + lean, top);
  ctx.fill();
  ctx.fillStyle = c.hi;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.36, baseY);
  ctx.lineTo(x - w * 0.24, baseY);
  ctx.lineTo(x - w * 0.24 + lean, top);
  ctx.lineTo(x - w * 0.36 + lean, top);
  ctx.fill();
  // nodes
  const sp = Math.max(110, w * 4.2);
  ctx.fillStyle = c.node;
  for (let y = baseY - sp * 0.6; y > top; y -= sp) {
    const off = (lean * (baseY - y)) / h;
    ctx.fillRect(x - w / 2 - 4 + off, y - 6, w + 8, 12);
  }
  ctx.restore();
  poly();
  ctx.lineWidth = Math.max(4, w * 0.09);
  ctx.strokeStyle = LINE;
  ctx.lineJoin = "round";
  ctx.stroke();
}

const GREEN_NEAR = { main: "#4fb858", shade: "#37963f", hi: "#8ee08f", node: "#2f8a3a" };
const GREEN_FAR = { main: "#79cf86", shade: "#5db46b", hi: "#aff0b5", node: "#4fa65c" };

interface Bam {
  x: number;
  h: number;
  w: number;
  lean: number;
  far: boolean;
  order: number;
}
const r1 = rng(7);
const BAMBOOS: Bam[] = [];
for (let i = 0; i < 26; i++) {
  const left = i % 2 === 0;
  const far = i % 3 === 0;
  BAMBOOS.push({
    x: left ? 20 + r1() * 310 : 750 + r1() * 310,
    h: 700 + r1() * 700,
    w: far ? 34 + r1() * 12 : 46 + r1() * 18,
    lean: (left ? 1 : -1) * (10 + r1() * 40),
    far,
    order: r1(),
  });
}
BAMBOOS.sort((a, b) => Number(b.far) - Number(a.far));

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, 110 * s, 46 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 70 * s, y + 8 * s, 70 * s, 34 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 76 * s, y + 10 * s, 76 * s, 34 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 10 * s, y - 34 * s, 62 * s, 44 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
}

function ground(ctx: CanvasRenderingContext2D, main: string, stripe: string) {
  ctx.fillStyle = main;
  ctx.fillRect(0, GROUND_Y - 70, W, H - GROUND_Y + 70);
  ctx.fillStyle = stripe;
  ctx.fillRect(0, GROUND_Y - 70, W, 26);
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 70);
  ctx.lineTo(W, GROUND_Y - 70);
  ctx.lineWidth = 6;
  ctx.strokeStyle = LINE;
  ctx.stroke();
}

function sceneBamboo(ctx: CanvasRenderingContext2D, st: number, gt: number) {
  ctx.fillStyle = "#bfe9ff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#d9f3ff";
  ctx.fillRect(0, 900, W, 700);
  ctx.beginPath();
  ctx.arc(860, 300, 150, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe98a";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(860, 300, 110, 0, Math.PI * 2);
  ctx.fillStyle = "#fff6c2";
  ctx.fill();
  cloud(ctx, ((gt * 9 + 200) % 1500) - 200, 470, 1.1);
  cloud(ctx, ((gt * 6 + 800) % 1500) - 200, 700, 0.8);
  // hills
  ctx.beginPath();
  ctx.moveTo(0, 1450);
  ctx.quadraticCurveTo(250, 1250, 520, 1440);
  ctx.quadraticCurveTo(800, 1260, 1080, 1430);
  ctx.lineTo(1080, 1620);
  ctx.lineTo(0, 1620);
  ctx.closePath();
  ctx.fillStyle = "#93dca2";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = LINE;
  ctx.stroke();
  ground(ctx, "#7cc96a", "#62b256");
  const grow = 0.3 + 0.7 * ease(st / 7);
  BAMBOOS.forEach((b, i) => {
    const gi = Math.max(0, Math.min(1, grow * 1.6 - (i / BAMBOOS.length) * 0.6));
    const sway = Math.sin(gt * 0.8 + i) * 4;
    stalk(ctx, b.x, GROUND_Y - 40, b.h * ease(gi), b.w, b.lean + sway, b.far ? GREEN_FAR : GREEN_NEAR);
  });
}

function eiffel(ctx: CanvasRenderingContext2D, cx: number, baseY: number, hgt: number) {
  const s = hgt / 580;
  const p = (x: number, y: number) => [cx + x * s, baseY - y * s] as const;
  ctx.beginPath();
  const pts = [
    [-95, 0],
    [-48, 230],
    [-26, 400],
    [-6, 560],
    [0, 580],
    [6, 560],
    [26, 400],
    [48, 230],
    [95, 0],
  ];
  pts.forEach(([x, y], i) => {
    const [px, py] = p(x, y);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = "#9a6a47";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#74492f";
  ctx.beginPath();
  const [a0, a1] = p(10, 600);
  ctx.moveTo(a0, a1);
  const [b0, b1] = p(120, 600);
  ctx.lineTo(b0, b1);
  const [c0, c1] = p(120, 0);
  ctx.lineTo(c0, c1);
  const [d0, d1] = p(40, 0);
  ctx.lineTo(d0, d1);
  ctx.fill();
  ctx.strokeStyle = "#5a371f";
  ctx.lineWidth = 4;
  for (const y of [120, 230, 330, 400, 480]) {
    ctx.beginPath();
    const [x0, y0] = p(-100, y);
    const [x1, y1] = p(100, y);
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  // X braces
  for (const [y0, y1] of [
    [0, 230],
    [230, 400],
  ]) {
    ctx.beginPath();
    const w0 = 95 - y0 * 0.2;
    const w1 = 95 - y1 * 0.2;
    let [x0, yy0] = p(-w0, y0);
    let [x1, yy1] = p(w1, y1);
    ctx.moveTo(x0, yy0);
    ctx.lineTo(x1, yy1);
    [x0, yy0] = p(w0, y0);
    [x1, yy1] = p(-w1, y1);
    ctx.moveTo(x0, yy0);
    ctx.lineTo(x1, yy1);
    ctx.stroke();
  }
  // arch
  ctx.beginPath();
  const [ax, ay] = p(0, 0);
  ctx.ellipse(ax, ay, 40 * s, 120 * s, 0, Math.PI, 0);
  ctx.fillStyle = "#d9f3ff";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    const [px, py] = p(x, y);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.lineWidth = 6;
  ctx.strokeStyle = LINE;
  ctx.stroke();
}

function person(ctx: CanvasRenderingContext2D, x: number, y: number, col: string, t: number, i: number) {
  const bob = Math.sin(t * 1.2 + i * 1.7) * 2;
  const yy = y + bob;
  ctx.lineWidth = 4;
  ctx.strokeStyle = LINE;
  // arms up
  ctx.beginPath();
  ctx.moveTo(x - 16, yy - 40);
  ctx.lineTo(x - 30, yy - 78);
  ctx.moveTo(x + 16, yy - 40);
  ctx.lineTo(x + 30, yy - 78);
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x - 20, yy - 54, 40, 62, 12);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = LINE;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, yy - 76, 22, 0, Math.PI * 2);
  ctx.fillStyle = "#ffd3a8";
  ctx.fill();
  ctx.stroke();
  // eyes + open mouth "হাঁ"
  ctx.fillStyle = LINE;
  ctx.beginPath();
  ctx.arc(x - 8, yy - 80, 3, 0, Math.PI * 2);
  ctx.arc(x + 8, yy - 80, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, yy - 66, 6, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#7a1f3d";
  ctx.fill();
}

function sceneTower(ctx: CanvasRenderingContext2D, st: number, gt: number) {
  ctx.fillStyle = "#8fd3ff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#b5e4ff";
  ctx.fillRect(0, 1000, W, 600);
  ctx.beginPath();
  ctx.arc(130, 260, 100, 0, Math.PI * 2);
  ctx.fillStyle = "#fff2a0";
  ctx.fill();
  cloud(ctx, ((gt * 8 + 500) % 1500) - 200, 380, 1);
  cloud(ctx, ((gt * 5 + 100) % 1500) - 200, 640, 0.7);
  // skyline
  const r = rng(3);
  for (let layer = 0; layer < 2; layer++) {
    let x = -20;
    while (x < W) {
      const w = 90 + r() * 90;
      const h = (layer === 0 ? 260 : 170) + r() * 220;
      const top = GROUND_Y - 70 - h;
      ctx.fillStyle = layer === 0 ? "#7aa2d6" : "#5f88c2";
      ctx.fillRect(x, top, w, h + 10);
      ctx.fillStyle = layer === 0 ? "#5f88c2" : "#4a72ad";
      ctx.fillRect(x + w * 0.62, top, w * 0.38, h + 10);
      ctx.fillStyle = layer === 0 ? "#cfe6ff" : "#a9ceff";
      for (let wy = top + 24; wy < top + h - 10; wy += 38) {
        for (let wx = x + 14; wx < x + w * 0.55; wx += 28) ctx.fillRect(wx, wy, 14, 18);
      }
      ctx.lineWidth = 5;
      ctx.strokeStyle = LINE;
      ctx.strokeRect(x, top, w, h + 10);
      x += w + (layer === 0 ? 4 : 10);
    }
    if (layer === 0) {
      // Eiffel stands in the second layer's place (in front of far skyline)
    }
  }
  eiffel(ctx, 175, GROUND_Y - 70, 560);
  ctx.font = `700 40px ${FONT}`;
  ctx.textAlign = "center";
  ctx.lineWidth = 10;
  ctx.strokeStyle = LINE;
  ctx.strokeText("আইফেল টাওয়ার", 175, 1010);
  ctx.fillStyle = "#fff";
  ctx.fillText("আইফেল টাওয়ার", 175, 1010);

  // The giant bamboo tower rises
  const rise = ease(st / 2.4);
  const stalks = 6;
  for (let i = 0; i < stalks; i++) {
    const off = i - (stalks - 1) / 2;
    const sx = 780 + off * 96;
    stalk(ctx, sx, GROUND_Y - 40, 2300 * rise, 96, -off * 34, i % 2 ? GREEN_NEAR : { ...GREEN_NEAR, main: "#58c262" });
  }
  // rope bands
  ctx.lineCap = "round";
  for (let k = 0; k < 6; k++) {
    const y = GROUND_Y - 160 - k * 300;
    if (y < GROUND_Y - 2300 * rise) continue;
    const frac = (GROUND_Y - 40 - y) / 2300;
    const half = 3 * 96 + (frac * -34 * 2.5) * 1.0;
    ctx.beginPath();
    ctx.moveTo(780 - half - 24, y);
    ctx.lineTo(780 + half + 24, y);
    ctx.lineWidth = 22;
    ctx.strokeStyle = LINE;
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#c98a4b";
    ctx.stroke();
  }
  ground(ctx, "#a9b3c6", "#8b97ae");
  // lane marks
  ctx.fillStyle = "#fff";
  for (let x = 40; x < W; x += 180) ctx.fillRect(x, GROUND_Y + 120, 100, 14);
  // crowd looking up with open mouths
  const cols = ["#ff6b6b", "#4dabf7", "#ffd43b", "#9775fa", "#51cf66", "#ff922b"];
  const peopleOpacity = ease((st - 1.2) / 1.2);
  if (peopleOpacity > 0) {
    ctx.globalAlpha = peopleOpacity;
    for (let i = 0; i < 14; i++) {
      const x = 30 + i * 78 + (i % 2) * 14;
      person(ctx, x, GROUND_Y - 30 + (i % 3) * 10, cols[i % cols.length], gt, i);
    }
    ctx.globalAlpha = 1;
  }
  // label
  const labelA = ease((st - 2.2) / 0.6);
  if (labelA > 0) {
    ctx.globalAlpha = labelA;
    ctx.font = `700 46px ${FONT}`;
    ctx.lineWidth = 11;
    ctx.strokeStyle = LINE;
    ctx.strokeText("তোমার বাঁশের টাওয়ার", 690, 280);
    ctx.fillStyle = "#ffe14d";
    ctx.fillText("তোমার বাঁশের টাওয়ার", 690, 280);
    ctx.globalAlpha = 1;
  }
}

function sceneRed(ctx: CanvasRenderingContext2D, st: number, gt: number) {
  ctx.fillStyle = "#d62828";
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(540, 760);
  ctx.rotate(gt * 0.03);
  const n = 24;
  ctx.fillStyle = "#b81d28";
  for (let i = 0; i < n; i += 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 2400, (i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // dark tower silhouette
  ctx.beginPath();
  ctx.moveTo(380, GROUND_Y - 60);
  ctx.lineTo(540, -100);
  ctx.lineTo(1020, -100);
  ctx.lineTo(1100, GROUND_Y - 60);
  ctx.closePath();
  ctx.fillStyle = "#4a0a10";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#240407";
  ctx.stroke();
  ctx.strokeStyle = "#7a1620";
  ctx.lineWidth = 16;
  for (let y = 300; y < GROUND_Y; y += 280) {
    ctx.beginPath();
    ctx.moveTo(500 - (y - 300) * 0.1, y);
    ctx.lineTo(1040, y);
    ctx.stroke();
  }
  ground(ctx, "#7a0f19", "#5d0b13");
  // flash at the cut
  const f = Math.exp(-st * 7) * 0.9;
  if (f > 0.01) {
    ctx.fillStyle = `rgba(255,255,255,${f})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function heart(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, split: number) {
  const path = (half: -1 | 1) => {
    ctx.beginPath();
    ctx.save();
    ctx.translate(cx + half * split, cy + (half > 0 ? split * 0.5 : 0));
    ctx.rotate(half * split * 0.004);
    ctx.moveTo(0, -20 * s);
    if (half < 0) {
      ctx.bezierCurveTo(-30 * s, -80 * s, -110 * s, -60 * s, -100 * s, 0);
      ctx.bezierCurveTo(-95 * s, 50 * s, -30 * s, 90 * s, 0, 130 * s);
      ctx.lineTo(18 * s, 80 * s);
      ctx.lineTo(-14 * s, 50 * s);
      ctx.lineTo(16 * s, 14 * s);
      ctx.lineTo(0, -20 * s);
    } else {
      ctx.moveTo(0, -20 * s);
      ctx.bezierCurveTo(30 * s, -80 * s, 110 * s, -60 * s, 100 * s, 0);
      ctx.bezierCurveTo(95 * s, 50 * s, 30 * s, 90 * s, 0, 130 * s);
      ctx.lineTo(18 * s, 80 * s);
      ctx.lineTo(-14 * s, 50 * s);
      ctx.lineTo(16 * s, 14 * s);
      ctx.closePath();
    }
    ctx.restore();
  };
  for (const half of [-1, 1] as const) {
    ctx.save();
    ctx.translate(cx + half * split, cy + (half > 0 ? split * 0.5 : 0));
    ctx.rotate(half * split * 0.004);
    ctx.translate(-cx, -cy);
    ctx.beginPath();
    const dx = cx;
    const dy = cy;
    ctx.moveTo(dx, dy - 20 * s);
    if (half < 0) {
      ctx.bezierCurveTo(dx - 30 * s, dy - 80 * s, dx - 110 * s, dy - 60 * s, dx - 100 * s, dy);
      ctx.bezierCurveTo(dx - 95 * s, dy + 50 * s, dx - 30 * s, dy + 90 * s, dx, dy + 130 * s);
    } else {
      ctx.bezierCurveTo(dx + 30 * s, dy - 80 * s, dx + 110 * s, dy - 60 * s, dx + 100 * s, dy);
      ctx.bezierCurveTo(dx + 95 * s, dy + 50 * s, dx + 30 * s, dy + 90 * s, dx, dy + 130 * s);
    }
    ctx.lineTo(dx + 18 * s, dy + 80 * s);
    ctx.lineTo(dx - 14 * s, dy + 50 * s);
    ctx.lineTo(dx + 16 * s, dy + 14 * s);
    ctx.closePath();
    ctx.fillStyle = "#ff4d7d";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#d92d62";
    ctx.fillRect(dx + (half > 0 ? 30 * s : -20 * s), dy - 100 * s, 100 * s, 260 * s);
    ctx.restore();
    ctx.lineWidth = 7;
    ctx.strokeStyle = LINE;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.restore();
  }
  void path;
}

function sceneHeart(ctx: CanvasRenderingContext2D, st: number, gt: number) {
  ctx.fillStyle = "#f8d9ff";
  ctx.fillRect(0, 0, W, H);
  const r = rng(11);
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(r() * W, r() * 1400, 60 + r() * 120, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? "#ffc9ec" : "#e9c8ff";
    ctx.fill();
  }
  heart(ctx, 270, 560, 1.6, 6 + 16 * ease(st / 3));
  heart(ctx, 830, 1000, 1.0, 5 + 10 * ease(st / 3));
  ground(ctx, "#e9a2d8", "#d889c6");
  // floating emoji (gentle upward drift)
  const items = [
    { e: "😂", x: 150, o: 0, s: 110 },
    { e: "💔", x: 380, o: 420, s: 96 },
    { e: "😂", x: 640, o: 800, s: 120 },
    { e: "💔", x: 900, o: 250, s: 100 },
    { e: "😂", x: 960, o: 1000, s: 90 },
    { e: "💔", x: 60, o: 1150, s: 90 },
  ];
  ctx.textAlign = "center";
  for (const it of items) {
    const y = 1500 - ((gt * 70 + it.o) % 1500);
    const x = it.x + Math.sin(gt * 0.9 + it.o) * 18;
    ctx.font = `${it.s}px ${EMOJI}`;
    ctx.globalAlpha = Math.min(1, Math.max(0, (y - 20) / 200));
    const yy = y + 200 > 1500 ? 1500 : y;
    if (it.e === "💔") {
      heart(ctx, x, yy - it.s * .35, it.s / 260, 4);
    } else {
      ctx.save(); ctx.translate(x, yy - it.s * .4); const q = it.s / 100;
      ctx.scale(q,q); ctx.fillStyle="#ffcf40"; ctx.strokeStyle="#68401a"; ctx.lineWidth=4;
      ctx.beginPath(); ctx.arc(0,0,40,0,Math.PI*2); ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-26,-9);ctx.quadraticCurveTo(-15,-20,-5,-8);ctx.moveTo(5,-8);ctx.quadraticCurveTo(15,-20,26,-9);ctx.stroke();
      ctx.beginPath();ctx.arc(0,2,23,0,Math.PI);ctx.fillStyle="#622c33";ctx.fill();ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
}

export function drawScene(ctx: CanvasRenderingContext2D, id: SceneId, sceneTime: number, globalTime: number) {
  ctx.textAlign = "left";
  switch (id) {
    case "bamboo":
      sceneBamboo(ctx, sceneTime, globalTime);
      break;
    case "tower":
      sceneTower(ctx, sceneTime, globalTime);
      break;
    case "red":
      sceneRed(ctx, sceneTime, globalTime);
      break;
    case "heart":
      sceneHeart(ctx, sceneTime, globalTime);
      break;
  }
  ctx.textAlign = "left";
}

// ───────────────────────── Overlays ─────────────────────────
function outlinedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fill: string, lw: number) {
  ctx.lineJoin = "round";
  ctx.lineWidth = lw;
  ctx.strokeStyle = "#1b1230";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function drawSubtitle(
  ctx: CanvasRenderingContext2D,
  words: string[],
  keys: string[],
  baseColor: string,
  label?: string,
) {
  if (!words.length) return;
  const size = 74;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const space = ctx.measureText(" ").width + 6;
  const widths = words.map((w) => ctx.measureText(w).width);
  const total = widths.reduce((a, b) => a + b, 0) + space * (words.length - 1);
  const rows: number[][] = [];
  if (total <= 960) rows.push(words.map((_, i) => i));
  else {
    const half = Math.ceil(words.length / 2);
    rows.push(words.slice(0, half).map((_, i) => i));
    rows.push(words.slice(half).map((_, i) => i + half));
  }
  const lineH = size * 1.3;
  const startY = rows.length === 1 ? 1800 : 1770;
  if (label) {
    ctx.font = `700 38px ${FONT}`;
    ctx.textAlign = "center";
    outlinedText(ctx, label, 540, startY - size - 14, "#9be7ff", 9);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = "left";
  }
  rows.forEach((row, ri) => {
    const rw = row.reduce((a, i) => a + widths[i], 0) + space * (row.length - 1);
    let x = 540 - rw / 2;
    const y = startY + ri * lineH;
    for (const i of row) {
      const isKey = keys.some((k) => words[i].includes(k));
      outlinedText(ctx, words[i], x, y, isKey ? "#ffe14d" : baseColor, 16);
      x += widths[i] + space;
    }
  });
}

export function drawTitle(ctx: CanvasRenderingContext2D, alpha: number, scale: number) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(540, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = "center";
  ctx.font = `700 118px ${FONT}`;
  outlinedText(ctx, "পৃথিবীর সবচেয়ে", 0, -20, "#ffffff", 24);
  outlinedText(ctx, "বড় বাঁশ!", 0, 120, "#ffe14d", 24);
  ctx.restore();
  ctx.textAlign = "left";
}

export function drawEndCard(ctx: CanvasRenderingContext2D, a: number) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(540, 300 + (1 - a) * 30);
  ctx.beginPath();
  ctx.roundRect(-400, -90, 800, 180, 50);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#1b1230";
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = `700 80px ${FONT}`;
  ctx.fillStyle = "#1b1230";
  ctx.fillText("কমেন্টে জানাও", 40, 28);
  ctx.fillStyle = "#1b1230"; ctx.beginPath(); ctx.roundRect(-341,-38,82,58,14); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-318,18); ctx.lineTo(-328,34); ctx.lineTo(-292,18); ctx.fill();
  ctx.fillStyle = "#fff"; for (const x of [-321,-300,-279]) {ctx.beginPath();ctx.arc(x,-9,4,0,Math.PI*2);ctx.fill();}
  ctx.restore();
  ctx.textAlign = "left";
}
