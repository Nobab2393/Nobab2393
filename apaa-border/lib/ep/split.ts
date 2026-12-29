// Scene 3: split screen. TOP = New Market tea stall (Aapa sipping tea, hilsa in a bag).
// BOTTOM = the ward (workers with plaster, typing "she has almost arrived" on Facebook).
import { AAPA, CHAI, NURSE, extra, patient } from "./chars";
import { FaceKey } from "./face";
import { gait, idle, mk, sitting } from "./actions";
import { Pose, Wear } from "./rig";
import { LINES, TL, speakerLip } from "./timeline";
import { Cam, View, act, beginView, bird, cloud, envFor, layer, likeIcon, txt } from "./world";
import { Ctx, OL, TAU, capsulePath, cel, clamp, ellipsePath, frac, hash, keys, lerp, lineStroke, noise, rrPath, seg, smooth } from "./util";

const T0 = TL.splitStart;
const ML = { x: -0.5, y: -0.86 };
const MW = 1; // market wind blows right
const WL = { x: -0.2, y: -0.97 };

export const TOP: View = { x: 0, y: 0, w: 1080, h: 950 };
export const BOT: View = { x: 0, y: 970, w: 1080, h: 950 };

// ---------------------------------------------------------------- market
function rickshaw(ctx: Ctx, x: number, y: number, t: number, speed: number, dir: number, hue: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const wr = 46;
  const roll = (x * 1) / wr;
  const bob = Math.sin(t * 9) * 1.5;
  ctx.translate(0, bob);
  // hood + passenger seat
  cel(ctx, (ox, oy) => { ctx.moveTo(-190 + ox, -150 + oy); ctx.quadraticCurveTo(-140 + ox, -250 + oy, -20 + ox, -170 + oy); ctx.lineTo(-20 + ox, -96 + oy); ctx.lineTo(-190 + ox, -96 + oy); ctx.closePath(); }, hue, "#9a2f2a", 5, ML, 8);
  cel(ctx, (ox, oy) => rrPath(ctx, -190 + ox, -96 + oy, 180, 30, 8), "#2f6fb5", "#1f4a7a", 5, ML, 6);
  lineStroke(ctx, [-10, -66, 140, -66, 140, -120], OL, 8);
  lineStroke(ctx, [-10, -66, 140, -66, 140, -120], "#c9ced8", 4);
  cel(ctx, (ox, oy) => rrPath(ctx, 70 + ox, -128 + oy, 50, 16, 6), "#222", null, 4, ML, 3);
  // wheels roll at ground speed
  for (const wx of [-120, 120]) {
    ctx.save();
    ctx.translate(wx, -wr);
    ctx.rotate(roll * dir);
    ctx.beginPath();
    ctx.arc(0, 0, wr, 0, TAU);
    ctx.strokeStyle = OL;
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = "#d9d9e0";
    ctx.lineWidth = 6;
    ctx.stroke();
    for (let i = 0; i < 8; i++) lineStroke(ctx, [0, 0, Math.cos(i * 0.785) * wr, Math.sin(i * 0.785) * wr], "#9aa0ac", 2);
    ctx.restore();
  }
  ctx.restore();
  // puller: seated, pedalling (feet circle on the pedals), hands on the handlebar
  const ph = (x / wr) * 0.9;
  const p = mk({ ...sitting(66, 34), x: x + dir * 150, y: y - 0, face: (dir > 0 ? 1 : -1) as 1 | -1, yaw: 0.9, sit: true });
  p.fA = { x: 34 + Math.cos(ph) * 22, y: -Math.sin(ph) * 22 - 4, r: 0 };
  p.fB = { x: 34 - Math.cos(ph) * 22, y: Math.sin(ph) * 22 - 4, r: 0 };
  p.hA = { x: 48, y: 36 };
  p.hB = { x: 48, y: 36 };
  p.shA = "grip";
  p.shB = "grip";
  p.lean = 0.2;
  p.py = 131 - 66 + Math.abs(Math.sin(ph)) * 2;
  const def = extra(61 + Math.round(x / 1000), { scale: 1.25, outfit: "shirt", hairStyle: "wrap", id: "puller" });
  act(ctx, def, p, [[0, "deadpan", 0.6]], t, null, {}, envFor(ML, t, MW, undefined, true, y), [], 0.5);
  void speed;
}

function drawKettle(ctx: Ctx, t: number, x: number, y: number) {
  // stove + dancing flame
  cel(ctx, (ox, oy) => rrPath(ctx, x - 50 + ox, y - 30 + oy, 100, 30, 5), "#4a4a56", "#2c2c36", 5, ML, 6);
  for (let i = 0; i < 5; i++) {
    const h = 20 + Math.sin(t * 17 + i * 2) * 8 + hash(Math.floor(t * 12) + i) * 6;
    ctx.beginPath();
    ctx.moveTo(x - 30 + i * 15 - 7, y - 30);
    ctx.quadraticCurveTo(x - 30 + i * 15 + MW * 4, y - 30 - h * 0.6, x - 30 + i * 15 + MW * 6, y - 30 - h);
    ctx.quadraticCurveTo(x - 30 + i * 15 + 2, y - 30 - h * 0.5, x - 30 + i * 15 + 7, y - 30);
    ctx.fillStyle = i % 2 ? "#ffb02e" : "#ff6a2e";
    ctx.fill();
  }
  // kettle: lid rattles
  const rat = Math.sin(t * 40) * 1.6;
  cel(ctx, (ox, oy) => { ctx.moveTo(x - 46 + ox, y - 36 + oy); ctx.lineTo(x + 46 + ox, y - 36 + oy); ctx.lineTo(x + 34 + ox, y - 120 + oy); ctx.lineTo(x - 34 + ox, y - 120 + oy); ctx.closePath(); }, "#c9ced8", "#8f96a6", 5, ML, 8);
  cel(ctx, (ox, oy) => ellipsePath(ctx, x + ox, y - 126 + rat + oy, 36, 10), "#aeb4c2", "#7e8596", 4, ML, 4);
  lineStroke(ctx, [x + 40, y - 100, x + 78, y - 120, x + 90, y - 140], OL, 10);
  lineStroke(ctx, [x + 40, y - 100, x + 78, y - 120, x + 90, y - 140], "#c9ced8", 5);
  // steam jet whistles out of the spout and bends with the wind
  for (let i = 0; i < 6; i++) {
    const ph = frac(t * 1.2 + i / 6);
    ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - ph)})`;
    ctx.beginPath();
    ctx.arc(x + 94 + ph * 40 * MW, y - 144 - ph * 90, 8 + ph * 18, 0, TAU);
    ctx.fill();
  }
}

export function marketCam(t: number): Cam {
  const u = seg(t, T0, TL.splitEnd);
  return { x: lerp(-30, 40, u), y: -310, z: lerp(1.0, 1.08, u) };
}

const MF: FaceKey[] = [];
{
  const L6 = LINES.L6;
  MF.push([0, "happy", 0.6]);
  let k = L6.start - 0.5;
  while (k < TL.splitEnd + 1) {
    MF.push([k, "relief", 0.6, 0.3], [k + 0.7, "sip", 1, 0.25], [k + 1.7, "bliss", 1, 0.3], [k + 2.6, "happy", 0.7, 0.4]);
    k += 3.6;
  }
}

export function drawMarket(ctx: Ctx, view: View, t: number) {
  const cam = marketCam(t);
  beginView(ctx, view, cam, t);
  const gy = 0;
  // sky + far buildings (slow)
  layer(ctx, cam, 0.08, () => {
    ctx.fillStyle = "#8fd3f0";
    ctx.fillRect(cam.x - 1500, -1800, 3000, 1200);
    ctx.fillStyle = "#bfe8f4";
    ctx.fillRect(cam.x - 1500, -900, 3000, 300);
    for (let i = 0; i < 5; i++) cloud(ctx, cam.x + ((i * 520 + t * 16) % 2600) - 1300, -1050 + (i % 2) * 120, 1.3, "#ffffff", "#dbe9f0");
    for (let i = 0; i < 4; i++) bird(ctx, cam.x + 800 - ((t * (70 + i * 12) + i * 220) % 1900), -1150 - i * 36, 1, t + i);
  });
  layer(ctx, cam, 0.45, () => {
    for (let i = -8; i < 9; i++) {
      const bx = Math.floor(cam.x / 260) * 260 + i * 260;
      const h = 380 + hash(Math.round(bx / 260)) * 260;
      const cols = ["#d9a066", "#c4786a", "#9cb6c9", "#d8c27a"];
      ctx.fillStyle = cols[Math.abs(Math.round(bx / 260)) % 4];
      ctx.fillRect(bx, -h - 120, 240, h);
      ctx.fillStyle = "rgba(60,40,30,0.18)";
      ctx.fillRect(bx + 170, -h - 120, 70, h);
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 3; c++) {
          const lit = hash(bx * 0.1 + r * 3 + c) > 0.5;
          ctx.fillStyle = lit ? "#ffe9a8" : "#5f7f98";
          ctx.fillRect(bx + 22 + c * 70, -h - 90 + r * 80, 40, 52);
        }
    }
    // overhead wires with crows
    ctx.strokeStyle = OL;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cam.x - 1500, -700);
    ctx.quadraticCurveTo(cam.x, -640, cam.x + 1500, -720);
    ctx.stroke();
  });
  // New Market shopfronts (mid)
  layer(ctx, cam, 0.72, () => {
    ctx.fillStyle = "#e6d3a8";
    ctx.fillRect(cam.x - 1500, -420, 3000, 420);
    for (let i = -6; i < 7; i++) {
      const sx = Math.floor(cam.x / 330) * 330 + i * 330;
      const idx = Math.round(sx / 330);
      cel(ctx, (ox, oy) => rrPath(ctx, sx + 20 + ox, -360 + oy, 290, 330, 6), ["#2b6a8c", "#8c3b2b", "#3d7a4a", "#6b4a8c"][Math.abs(idx) % 4], "#00000033", 5, ML, 8);
      // shutter that rolls up and down on its own cycle
      const open = smooth(clamp(Math.sin(t * 0.25 + idx * 1.3) * 2 + 0.6));
      ctx.fillStyle = "#b9bcc6";
      ctx.fillRect(sx + 28, -352, 274, 150 * (1 - open) + 20);
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      for (let k = 0; k < 8; k++) ctx.fillRect(sx + 28, -352 + k * 20, 274, 2);
      // awning flaps in the wind
      ctx.beginPath();
      ctx.moveTo(sx + 5, -372);
      ctx.lineTo(sx + 315, -372);
      for (let k = 0; k <= 8; k++) ctx.lineTo(sx + 315 - k * 38.75, -330 + Math.sin(t * 4 + k * 0.9 + idx) * 6 + MW * 4);
      ctx.closePath();
      ctx.fillStyle = idx % 2 ? "#e8553a" : "#f2c14e";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = OL;
      ctx.stroke();
    }
    // signboard swings from its two chains
    ctx.save();
    ctx.translate(cam.x * 0 + 40, -470);
    ctx.rotate(Math.sin(t * 1.9) * 0.05 + MW * 0.03);
    lineStroke(ctx, [-150, -40, -150, 0], OL, 5);
    lineStroke(ctx, [150, -40, 150, 0], OL, 5);
    cel(ctx, (ox, oy) => rrPath(ctx, -190 + ox, oy, 380, 100, 14), "#d8262f", "#a31a22", 6, ML, 8);
    txt(ctx, "নিউমার্কেট", 0, 52, 62, "#ffffff", 900);
    ctx.restore();
  });
  // street + traffic (action layer ground)
  ctx.fillStyle = "#6b6f7e";
  ctx.fillRect(cam.x - 1500, -70, 3000, 130);
  ctx.fillStyle = "#f3e9b0";
  for (let i = -14; i < 14; i++) ctx.fillRect(Math.floor(cam.x / 200) * 200 + i * 200, -12, 100, 8);
  const speed = 210;
  rickshaw(ctx, ((t - T0) * speed) % 3000 - 1100, -22, t, speed, 1, "#d8433a");
  rickshaw(ctx, 1500 - ((t - T0 + 3) * 170) % 3000, -4, t, 170, -1, "#3a8ad8");
  // pavement
  ctx.fillStyle = "#d9d2c0";
  ctx.fillRect(cam.x - 1500, 60, 3000, 700);
  ctx.fillStyle = "#c2bba7";
  for (let i = -14; i < 14; i++) ctx.fillRect(Math.floor(cam.x / 150) * 150 + i * 150, 60, 5, 700);
  ctx.fillStyle = "#bcb49c";
  ctx.fillRect(cam.x - 1500, 56, 3000, 10);
  // pedestrians: full walk cycles, varied speed/direction/size
  const walkers = [
    { x0: -900, v: 120, d: 1, i: 5, y: 36 },
    { x0: 800, v: 95, d: -1, i: 14, y: 30 },
    { x0: -300, v: 150, d: 1, i: 22, y: 44 },
  ];
  for (const w of walkers) {
    const dist = (t - T0) * w.v;
    const x = w.x0 + w.d * dist;
    const def = { ...extra(w.i), scale: 1.4 };
    const g = gait("walk", dist, def.scale, w.d as 1 | -1);
    const p = mk({ ...g, x, y: w.y, face: w.d as 1 | -1 });
    p.held = w.i === 14 ? [{ kind: "bag", hand: "A", ang: Math.sin(t * 6) * 0.15 }] : [];
    if (w.i === 14) p.hA = { x: 6, y: 80 };
    // heads turn toward the commotion (the stall)
    const near = Math.max(0, 1 - Math.abs(x - 140) / 420);
    p.headTurn = -w.d * near * 0.5;
    act(ctx, def, p, [[0, "neutral", 1], [3 + w.i * 0.1, "happy", 0.5, 0.5], [7, "neutral"]], t, null, {}, envFor(ML, t, MW, undefined, true, w.y), [], 0.6);
  }
  // ---- tea stall (counter) ----
  const cx = -170;
  // canopy flaps in the wind
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-440, -520);
  ctx.lineTo(180, -520);
  for (let k = 0; k <= 10; k++) ctx.lineTo(180 - k * 62, -470 + Math.sin(t * 3.4 + k * 0.8) * 9 + MW * 6);
  ctx.closePath();
  ctx.fillStyle = "#2f8f5a";
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = "#f6f4ee";
  for (let k = 0; k < 5; k++) ctx.fillRect(-420 + k * 125, -516, 62, 40);
  ctx.restore();
  lineStroke(ctx, [-430, -510, -430, 0], OL, 14);
  lineStroke(ctx, [-430, -510, -430, 0], "#8a5a38", 8);
  lineStroke(ctx, [170, -510, 170, 0], OL, 14);
  lineStroke(ctx, [170, -510, 170, 0], "#8a5a38", 8);
  // hanging bananas + bulb swing from their hooks
  for (const [hx, kind] of [[-330, 0], [-60, 1]] as Array<[number, number]>) {
    ctx.save();
    ctx.translate(hx, -490);
    ctx.rotate(Math.sin(t * 1.7 + hx) * 0.07 + MW * 0.04);
    lineStroke(ctx, [0, 0, 0, 70], OL, 5);
    if (kind === 0) {
      for (let i = 0; i < 5; i++) cel(ctx, (ox, oy) => capsulePath(ctx, -16 + i * 8 + ox, 70 + oy, -6 + i * 8 + ox, 130 + oy, 8, 6), "#f2d23a", "#c4a420", 3, ML, 4);
    } else {
      ctx.fillStyle = "#ffe88a";
      ctx.beginPath();
      ctx.arc(0, 86, 16, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = OL;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }
  // seller behind the counter (talks, stirs, laughs)
  {
    const p = mk({ ...idle(t, 9, 1, 0.5), x: cx, y: 0, face: 1 });
    const stir = (t * 3) % TAU;
    p.hB = { x: 40 + Math.cos(stir) * 12, y: 36 + Math.sin(stir) * 8 };
    p.shB = "grip";
    p.headTurn = 0.2;
    act(ctx, { ...CHAI, scale: 1.7 }, p, [[0, "happy", 0.6], [T0 + 3, "laugh", 0.6, 0.4], [T0 + 4.2, "grin", 0.6, 0.4], [T0 + 7, "happy", 0.5]], t, null, {}, envFor(ML, t, MW, undefined, false, 0));
  }
  // counter
  cel(ctx, (ox, oy) => ctx.rect(-330 + ox, -200 + oy, 520, 200), "#b9763b", "#8a5628", 6, ML, 14);
  cel(ctx, (ox, oy) => rrPath(ctx, -350 + ox, -222 + oy, 560, 28, 8), "#d9944f", "#a8692f", 6, ML, 8);
  drawKettle(ctx, t, -250, -222);
  // glass stack + biscuit jar
  for (let i = 0; i < 3; i++) cel(ctx, (ox, oy) => rrPath(ctx, -140 + i * 34 + ox, -262 + oy, 28, 40, 4), "rgba(230,245,250,0.9)", "rgba(180,210,225,0.9)", 3, ML, 4);
  cel(ctx, (ox, oy) => rrPath(ctx, -20 + ox, -290 + oy, 56, 68, 10), "rgba(240,220,170,0.9)", "rgba(200,170,110,0.9)", 4, ML, 6);
  // oscillating table fan blows the canopy and steam
  {
    const osc = Math.sin(t * 0.9) * 0.45;
    ctx.save();
    ctx.translate(120, -222);
    lineStroke(ctx, [0, 0, 0, -50], OL, 10);
    ctx.translate(0, -62);
    ctx.scale(Math.cos(osc), 1);
    ctx.beginPath();
    ctx.arc(0, 0, 40, 0, TAU);
    ctx.fillStyle = "rgba(200,206,216,0.8)";
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 5;
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = t * 24 + (i * TAU) / 3;
      cel(ctx, (ox, oy) => capsulePath(ctx, ox, oy, Math.cos(a) * 32 + ox, Math.sin(a) * 32 + oy, 5, 9), "#3a6ea5", null, 3, ML, 3);
    }
    ctx.restore();
  }
  // Aapa on a stool: sips tea (cup rises, tilts, steam), hilsa bag swings from her hand
  {
    const S = 1.7;
    const p = mk({ ...sitting(62, 52), x: 330, y: 0, face: -1, yaw: 0.55 });
    p.sit = true;
    const cyc = (t - (LINES.L6.start - 0.5)) % 3.6;
    const u = cyc < 0 ? 0 : cyc / 3.6;
    const lift = smooth(seg(u, 0.08, 0.3)) * (1 - smooth(seg(u, 0.55, 0.72)));
    const tilt = smooth(seg(u, 0.3, 0.42)) * (1 - smooth(seg(u, 0.48, 0.58)));
    p.hB = { x: lerp(32, 14, lift), y: lerp(52, -18, lift) };
    p.shB = "grip";
    p.hA = { x: 20, y: 62 };
    p.shA = "grip";
    const bagSwing = Math.sin(t * 2.6) * 0.14 * Math.exp(-((t * 0.25) % 1)) + MW * 0.03 + Math.sin(t * 1.1) * 0.05;
    p.held = [
      { kind: "cup", hand: "B", ang: -tilt * 0.5 },
      { kind: "bag", hand: "A", ang: bagSwing },
    ];
    p.headTurn = -0.45 + Math.sin(t * 0.6) * 0.06;
    p.headNod = -tilt * 0.12;
    p.headTilt = tilt * -0.1;
    p.lean = 0.04 + Math.sin(t * 1.5) * 0.01;
    p.cloth = Math.sin(t * 2) * 0.3 + MW * 0.6;
    p.aFront = true;
    act(ctx, { ...AAPA, scale: S * AAPA.scale }, p, MF, t, null, {}, envFor(ML, t, MW, undefined, false, 0), [], 0.3);
    // stool
    cel(ctx, (ox, oy) => rrPath(ctx, 280 + ox, -118 + oy, 110, 22, 8), "#8a5a38", "#5f3d25", 5, ML, 6);
    lineStroke(ctx, [296, -98, 286, 0], OL, 9);
    lineStroke(ctx, [374, -98, 384, 0], OL, 9);
  }
  // foreground: hanging wire + drifting dust (faster than the action layer)
  layer(ctx, cam, 1.3, () => {
    for (let i = 0; i < 18; i++) {
      const px = cam.x - 700 + ((hash(i) * 1600 + t * (30 + hash(i + 3) * 40)) % 1600);
      const py = -900 + hash(i + 40) * 1000 + Math.sin(t + i) * 20;
      ctx.fillStyle = "rgba(255,248,220,0.5)";
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, TAU);
      ctx.fill();
    }
  });
  ctx.restore();
}

// ---------------------------------------------------------------- ward
const WP = [patient(0), patient(1), patient(2)];
const L8 = LINES.L8;
const L7 = LINES.L7;

function post(ctx: Ctx, t: number, x: number, y: number, s: number, a: number) {
  const u = clamp((t - L8.start) / 2.4);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(s, s);
  cel(ctx, (ox, oy) => rrPath(ctx, -190 + ox, -110 + oy, 380, 220, 22), "#ffffff", "#dfe6f2", 6, WL, 8);
  ctx.fillStyle = "#2f7df6";
  ctx.beginPath();
  ctx.arc(-150, -70, 24, 0, TAU);
  ctx.fill();
  txt(ctx, "কর্মী কালু", -105, -78, 26, "#1b1f2a", 900, "left");
  txt(ctx, "এইমাত্র · 🌐".replace("🌐", "•"), -105, -50, 18, "#6b7285", 700, "left");
  txt(ctx, "নেত্রী কিন্তু প্রায়", 0, -10, 34, "#1b1f2a", 900);
  txt(ctx, "চলেই এসেছে!", 0, 28, 34, "#1b1f2a", 900);
  likeIcon(ctx, -150, 82, 0.7);
  txt(ctx, String(3 + Math.floor(u * 129)), -120, 82, 24, "#2f7df6", 900, "left");
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const st = L8.start + 0.3 + i * 0.35;
    const k = (t - st) / 1.2;
    if (k > 0 && k < 1) likeIcon(ctx, x + 120 + Math.sin(k * 6 + i) * 24, y - 100 - k * 150, 0.8, 1 - k);
  }
}

export function wardCam(t: number): Cam {
  const u = seg(t, L8.start - 0.4, L8.end);
  return { x: lerp(0, -40, smooth(u)), y: lerp(-390, -370, smooth(u)), z: lerp(1.0, 1.22, smooth(u)) };
}

export function drawWard(ctx: Ctx, view: View, t: number) {
  const cam = wardCam(t);
  beginView(ctx, view, cam, t);
  const flick = hash(Math.floor(t * 13)) > 0.94 ? 0.5 : 1;
  ctx.fillStyle = "#cfe5df";
  ctx.fillRect(-1500, -1800, 3000, 1800);
  ctx.fillStyle = "#b4d3cb";
  ctx.fillRect(-1500, -520, 3000, 520);
  ctx.fillStyle = "#e6e0cc";
  ctx.fillRect(-1500, 0, 3000, 900);
  ctx.fillStyle = "#cfc8b0";
  for (let i = -8; i < 9; i++) ctx.fillRect(i * 200, 0, 5, 900);
  // window with rain, curtain, drips
  layer(ctx, cam, 0.9, () => {
    ctx.fillStyle = "#5a6a9a";
    ctx.fillRect(250, -1020, 290, 360);
    ctx.save();
    ctx.beginPath();
    ctx.rect(250, -1020, 290, 360);
    ctx.clip();
    for (let i = 0; i < 36; i++) {
      const x = 250 + hash(i) * 330;
      const y = -1020 + ((hash(i + 9) * 800 + t * 700) % 420) - 30;
      lineStroke(ctx, [x, y, x - 10, y + 28], "rgba(210,230,255,0.7)", 2.4);
    }
    ctx.restore();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 10;
    ctx.strokeRect(250, -1020, 290, 360);
    ctx.fillStyle = "#e8a0a8";
    ctx.beginPath();
    ctx.moveTo(240, -1040);
    ctx.lineTo(350, -1040);
    for (let k = 0; k <= 8; k++) ctx.lineTo(340 + Math.sin(t * 1.6 + k) * 8 * (k / 8), -1040 + (k / 8) * 400);
    ctx.lineTo(240, -640);
    ctx.fill();
    ctx.stroke();
    // door (opens: nurse comes in with the medicine tray)
  });
  // tube light flickers; ceiling fan spins
  ctx.fillStyle = `rgba(255,255,245,${flick})`;
  ctx.fillRect(-260, -1320, 520, 18);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 4;
  ctx.strokeRect(-260, -1320, 520, 18);
  ctx.save();
  ctx.translate(-380, -1230);
  lineStroke(ctx, [0, -200, 0, 0], OL, 8);
  for (let i = 0; i < 3; i++) {
    const a = t * 9 + (i * TAU) / 3;
    cel(ctx, (ox, oy) => capsulePath(ctx, Math.cos(a) * 24 + ox, Math.sin(a) * 5 + oy, Math.cos(a) * 150 + ox, Math.sin(a) * 26 + oy, 10, 14), "#e8e8ee", "#b3b3c0", 4, WL, 5);
  }
  ctx.restore();
  // beds
  const beds = [-380, 20, 400];
  beds.forEach((bx, i) => {
    cel(ctx, (ox, oy) => rrPath(ctx, bx - 170 + ox, -120 + oy, 340, 46, 12), "#8a93a6", "#5c6478", 5, WL, 8);
    lineStroke(ctx, [bx - 150, -76, bx - 150, 0], OL, 9);
    lineStroke(ctx, [bx + 150, -76, bx + 150, 0], OL, 9);
    cel(ctx, (ox, oy) => rrPath(ctx, bx - 170 + ox, -178 + oy, 340, 62, 16), "#f3f6f7", "#cfd8dc", 5, WL, 8);
    cel(ctx, (ox, oy) => rrPath(ctx, bx - 190 + ox, -330 + oy, 36, 210, 10), "#8a93a6", "#5c6478", 5, WL, 8);
  });
  // heart monitor (beeps) + IV stand with falling drops
  ctx.save();
  ctx.translate(-570, -420);
  cel(ctx, (ox, oy) => rrPath(ctx, -90 + ox, -70 + oy, 180, 140, 12), "#2b2f3a", "#16181f", 5, WL, 8);
  ctx.fillStyle = "#06140c";
  ctx.fillRect(-76, -56, 152, 84);
  ctx.beginPath();
  for (let i = 0; i <= 76; i++) {
    const x = -76 + i * 2;
    const ph = frac((x + 76) / 152 - t * 0.6);
    let y = 0;
    if (ph > 0.42 && ph < 0.46) y = -30 * ((ph - 0.42) / 0.04);
    else if (ph >= 0.46 && ph < 0.5) y = -30 + 56 * ((ph - 0.46) / 0.04);
    else if (ph >= 0.5 && ph < 0.53) y = 26 - 26 * ((ph - 0.5) / 0.03);
    if (i === 0) ctx.moveTo(x, y - 6);
    else ctx.lineTo(x, y - 6);
  }
  ctx.strokeStyle = "#4dff88";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
  // patients
  const cfg: Array<{ i: number; x: number; s: number; wear: Wear }> = [
    { i: 0, x: -380, s: 1.55, wear: { castArm: "A", plaster: true } },
    { i: 1, x: 20, s: 1.95, wear: { headBand: true, castArm: "B", bruise: true, sling: true } },
    { i: 2, x: 400, s: 1.55, wear: { castLeg: "B", headBand: false, plaster: true } },
  ];
  cfg.forEach((c, k) => {
    const def = { ...WP[c.i], scale: c.s * WP[c.i].scale };
    const p = mk({ ...sitting(14, 100), ...idle(t, 20 + k, 1, 0.5), sit: true, x: c.x, y: -150, face: 1, yaw: 0.55 });
    Object.assign(p, sitting(14, 100), { face: 1, yaw: 0.45, x: c.x, y: -150, lean: -0.02 });
    p.py = 131 - 12;
    p.fA = { x: 95, y: -2, r: 0 };
    p.fB = { x: 120, y: -2, r: 0 };
    // typing with thumbs: both hands hold the phone, thumbs tap on a beat
    const tap = Math.sin(t * 12 + k * 2) * 2;
    p.hB = { x: 40, y: 30 + tap };
    p.hA = { x: 34, y: 34 - tap };
    p.shA = "grip";
    p.shB = "grip";
    p.held = [{ kind: "phone", hand: "B", ang: -0.5 }];
    p.headNod = 0.25;
    p.headTurn = k === 1 ? 0 : -0.1;
    p.aFront = true;
    let tr: FaceKey[];
    if (k === 1) {
      tr = [[0, "deadpan", 0.6], [L7.start - 0.2, "proud", 0.8, 0.4], [L7.start + 1.6, "grin", 0.8, 0.4], [L8.start - 0.15, "think", 0.5, 0.2], [L8.start, "proud", 1.1, 0.2], [L8.end, "smirk", 0.8, 0.3], [L8.end + 0.8, "pain", 0.8, 0.3]];
      p.headNod = lerp(0.25, -0.02, smooth(seg(t, L8.start - 0.2, L8.start + 0.2)));
      p.headTilt = Math.sin(t * 4) * 0.02;
    } else if (k === 0) {
      tr = [[0, "pain", 0.7], [L7.start + 1.2, "laugh", 0.7, 0.3], [L7.start + 3, "happy", 0.6, 0.4], [L8.start, "smirk", 0.7, 0.3]];
    } else {
      tr = [[0, "deadpan", 0.7], [L7.start + 0.5, "sleepy", 0.9, 0.5], [L7.start + 2.4, "doubt", 0.7, 0.3], [L8.start + 0.2, "grimace", 0.6, 0.3]];
    }
    act(ctx, def, p, tr, t, k === 1 ? speakerLip("worker", t) : null, c.wear, envFor(WL, t, 0, undefined, k !== 1, -150), [L8.start - 0.1, L7.start + 1.5], 0.7);
    // blanket over the legs
    cel(ctx, (ox, oy) => rrPath(ctx, c.x + 10 + ox, -250 + oy, 190, 96, 24), ["#7ec8e3", "#f2b85a", "#a8d08d"][k], "#00000033", 5, WL, 10);
  });
  // crutches leaning on the bed fall over with a clatter (gravity: angle accelerates then bounces)
  {
    const tf = L7.start + 2.1;
    const u = t - tf;
    const fall = u < 0 ? 0 : Math.min(1.5, 0.5 * 5.5 * u * u);
    const bounce = u > 0.55 ? Math.abs(Math.sin((u - 0.55) * 11)) * 0.12 * Math.exp(-(u - 0.55) * 4) : 0;
    ctx.save();
    ctx.translate(560, 0);
    ctx.rotate(-0.12 - fall + bounce);
    lineStroke(ctx, [0, 0, -10, -320], OL, 14);
    lineStroke(ctx, [0, 0, -10, -320], "#c9a46a", 8);
    lineStroke(ctx, [-30, -250, 10, -250], OL, 12);
    ctx.restore();
  }
  // pain-killer strip on the bedside table with a tablet that pops out (gravity)
  ctx.save();
  cel(ctx, (ox, oy) => rrPath(ctx, 200 + ox, -230 + oy, 120, 14, 3), "#c9ced8", "#9aa0ac", 4, WL, 4);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i === 3 && t > L8.end ? "#00000000" : "#f6f4ee";
    ctx.beginPath();
    ctx.arc(224 + i * 28, -240, 8, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  // nurse enters through a door that swings on its hinge
  {
    const open = smooth(seg(t, L7.start + 1.0, L7.start + 1.8)) * (1 - smooth(seg(t, L8.end + 0.2, L8.end + 0.8)));
    ctx.save();
    ctx.translate(-760, -420);
    ctx.fillStyle = "#e6c88a";
    ctx.fillRect(-10, -10, 20, 10);
    ctx.restore();
    void open;
  }
  // facebook post + likes (floats above the typing worker)
  const pa = smooth(seg(t, L8.start - 0.15, L8.start + 0.15)) * (1 - smooth(seg(t, L8.end + 0.4, L8.end + 0.9)));
  if (pa > 0.01) post(ctx, t, 250, -720, 0.78 * (0.9 + pa * 0.1), pa);
  // foreground: drifting dust + a swinging IV bag pole at the edge
  layer(ctx, cam, 1.3, () => {
    for (let i = 0; i < 14; i++) {
      const px = cam.x - 700 + ((hash(i) * 1500 + t * (14 + hash(i + 3) * 20)) % 1500);
      const py = -1000 + hash(i + 40) * 1000 + Math.sin(t * 0.8 + i) * 18;
      ctx.fillStyle = "rgba(255,255,240,0.5)";
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, TAU);
      ctx.fill();
    }
  });
  ctx.restore();
}

export { NURSE, noise, keys };
