// Character sheet (front / 3-4 / side-walk / back + face states) and walk-cycle strip, drawn with the same rig.
import { Ctx, TAU, roundRect } from "./util";
import { drawActor, drawFace, ROY, POSE0, FACE0, HANDS, Actor, Pose, Face } from "./character";
import { FX, comedianAt } from "./choreo";

const FONT = '"Noto Sans Bengali", sans-serif';
const INK = "#1a1220";

function mk(x: number, y: number, s: number, pose: Partial<Pose>, face: Partial<Face>, extra: Partial<Actor> = {}): Actor {
  return {
    x, y, scale: s, pose: { ...POSE0, ...pose }, face: { ...FACE0, ...FX.neutral, ...face }, look: ROY,
    feet: { ax: -62, ay: 0, bx: 62, by: 0, ap: 0, bp: 0, ac: 1, bc: 1 }, pelvisDX: 0, dirX: 0,
    breath: 0.2, time: 0.3, sec: { hair: 0, chain: 4, hem: 2, tuft: 2 }, mic: "A", ...extra,
  };
}
function text(ctx: Ctx, s: string, x: number, y: number, size: number, fill = INK, align: CanvasTextAlign = "center", weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}
function ground(ctx: Ctx, x: number, y: number, w: number) {
  ctx.fillStyle = "rgba(26,18,32,0.18)";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, w, 14, 0, 0, TAU);
  ctx.fill();
}

export function drawCharacterSheet(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#f6efe0";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffe08a";
  ctx.fillRect(0, 0, w, 120);
  text(ctx, "চরিত্র শিট — রনি, স্ট্যান্ড-আপ কমেডিয়ান", 48, 78, 54, INK, "left");
  text(ctx, "CHARACTER SHEET · 2D CEL-SHADED · LOCKED DESIGN", w - 48, 76, 28, "#7a5a00", "right");
  const feetY = 612;
  const S = 0.52;
  const cols = [270, 700, 1130, 1560];
  const views: [string, string, Actor][] = [
    ["সামনে · FRONT", "front", mk(cols[0], feetY, S, { ax: -26, ay: 112, aF: HANDS.grip, aR: 0.22, bx: 16, by: 262 }, { smL: 0.2, smR: 0.3 }, { mic: "A" })],
    ["৩/৪ · THREE-QUARTER", "34", mk(cols[1], feetY, S, { turn: 0.55, twist: 14, ax: -26, ay: 112, aF: HANDS.grip, aR: 0.22, bx: 150, by: 70, bF: HANDS.open, bR: -0.4, tilt: 0.05 }, { smL: 0.1, smR: 0.55, turn: 0.2 }, { mic: "A" })],
    ["পাশ · SIDE / WALK", "side", mk(cols[2], feetY, S, { side: 1, lean: 0.05, ax: -26, ay: 112, aF: HANDS.grip, aR: 0.22, bx: 70, by: 240, legMode: 1, fax: -95, fay: 0, fbx: 80, fby: -46, turn: 0.3 }, {}, { mic: "A", dirX: 1, feet: { ax: -95, ay: 0, bx: 80, by: -46, ap: 0.45, bp: -0.2, ac: 1, bc: 1 } })],
    ["পেছন · BACK", "back", mk(cols[3], feetY, S, { ax: 16, ay: 262, bx: 16, by: 262 }, {}, { mic: null, back: true })],
  ];
  for (const [label, , a] of views) {
    ground(ctx, a.x, feetY, 120);
    drawActor(ctx, a);
    text(ctx, label, a.x, feetY + 50, 28, INK);
  }
  // face states
  text(ctx, "FACE STATES · মুখের অভিব্যক্তি", 48, 722, 30, INK, "left");
  const faces: [string, string, Partial<Face>][] = [
    ["ডেডপ্যান", "deadpan", { ...FX.stare }],
    ["আনন্দ", "joy", { ...FX.grin }],
    ["রাগ", "anger", { ...FX.docroar }],
    ["শক", "shock", { ...FX.shock }],
    ["দুঃখ", "sad", { ...FX.sad }],
    ["আশা", "hopeful", { ...FX.hopeful }],
    ["চিন্তা", "thinking", { ...FX.thinking }],
    ["ভয়", "fear", { ...FX.fear }],
  ];
  const fs = 0.62;
  faces.forEach(([bn, en, f], i) => {
    const cx = 130 + i * 237;
    const cy = 925;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(fs, fs);
    drawFace(ctx, { ...FACE0, ...f, turn: 0 }, ROY, { time: 0.5 + i * 0.07, tuft: 0, sec: 0 });
    ctx.restore();
    text(ctx, bn + " · " + en, cx, 1048, 24, INK);
  });
  // palette
  const pal: [string, string][] = [["#cf9468", "skin"], ["#23212f", "hair"], ["#f4b630", "jacket"], ["#f7f3e9", "tee"], ["#4470c9", "jeans"], ["#f8f6ef", "shoes"], ["#e5483c", "accent"]];
  pal.forEach(([c, n], i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(w - 560 + i * 78, 698, 20, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    text(ctx, n, w - 560 + i * 78, 742, 16, INK, "center", 700);
  });
  void roundRect;
}

export function drawWalkStrip(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = "#f6efe0";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffe08a";
  ctx.fillRect(0, 0, w, 90);
  text(ctx, "WALK CYCLE — alternating legs · opposite arm swing · heel-to-toe roll · planted feet", 40, 58, 34, INK, "left");
  const times = [0.5, 0.62, 0.74, 0.86, 0.98, 1.1, 1.22, 1.34];
  const gy = h - 120;
  ctx.fillStyle = "#c79a62";
  ctx.fillRect(0, gy, w, 14);
  times.forEach((t, i) => {
    const f = comedianAt(t);
    const cx = 130 + i * ((w - 200) / 7);
    const a = { ...f.actor, x: cx, y: gy, scale: 0.34, mic: f.actor.mic, time: t };
    // contact marks where the planted feet are (they stay put while the body moves)
    ctx.fillStyle = "rgba(26,18,32,0.35)";
    for (const ft of f.feetWorld) {
      ctx.beginPath();
      ctx.ellipse(cx + (ft.x - f.px) * 0.34, gy + 6, 16 * (1 - Math.min(0.5, ft.lift / 80)), 5, 0, 0, TAU);
      ctx.fill();
    }
    drawActor(ctx, a);
    text(ctx, "t=" + t.toFixed(2) + "s", cx, h - 40, 24, INK, "center", 700);
  });
}
