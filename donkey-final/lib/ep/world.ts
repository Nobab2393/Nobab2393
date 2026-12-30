// Living stage: every element moves on its own cycle, reacts to the story, or is functional.
import { Ctx, TAU, clamp, lerp, smooth, hash, ellipse, roundRect, rgba, pulse, vnoise } from "./util";
import { drawFace, FACE0, Face, Look, ROY, cel } from "./character";
import { drawLedContent, LED_W, LED_H } from "./led";
import { S, E, SPEECH_END } from "./voice";

export const GROUND = 1560;
const OL = "#150f22";

// ------------- crowd reaction timeline (shared with the audio mixer) -------------
export const LAUGH: [number, number, number][] = [
  [E.hook2 + 0.1, 0.9, 0.42],
  [E.hook4 + 0.15, 1.0, 0.5],
  [E.esc2 + 0.05, 1.3, 0.75],
  [E.esc5 + 0.12, 1.0, 0.5],
  [E.tw3 + 0.2, 0.8, 0.4],
  [E.pl6 + 0.2, 1.4, 0.7],
  [E.pl9 + 0.55, 3.4, 1.0],
];
export const GASPS: number[] = [S.hook4 + 0.35, S.esc2 + 0.3, S.esc5 + 0.1, S.pl4 + 0.05];
export const APPLAUSE: [number, number] = [E.pl9 + 1.5, SPEECH_END + 4.0];

export function crowd(t: number) {
  let laugh = 0;
  for (const [a, d, amp] of LAUGH) {
    const u = (t - a) / d;
    if (u < -0.02 || u > 1.25) continue;
    const env = u < 0.12 ? smooth(u / 0.12) : u < 0.5 ? 1 : 1 - smooth((u - 0.5) / 0.75);
    laugh = Math.max(laugh, env * amp);
  }
  let gasp = 0;
  for (const g of GASPS) gasp = Math.max(gasp, pulse(t, g, g + 0.2, 0.08, 0.35));
  const clap = pulse(t, APPLAUSE[0], APPLAUSE[1], 0.5, 0.8);
  return { laugh, gasp, clap };
}

// ------------- layers -------------
function brickWall(ctx: Ctx, t: number, shake: number) {
  ctx.fillStyle = "#211a4d";
  ctx.fillRect(-500, -200, 2080, 1900);
  const bw = 96;
  const bh = 44;
  for (let r = 0; r < 38; r++) {
    const y = 100 + r * bh;
    const off = (r % 2) * (bw / 2);
    for (let c = -6; c < 16; c++) {
      const h = hash(r * 31 + c * 7);
      ctx.fillStyle = h > 0.66 ? "#2b2260" : h > 0.33 ? "#271f58" : "#241c52";
      ctx.fillRect(c * bw + off + 3, y + 3, bw - 6, bh - 6);
    }
  }
  void t; void shake;
}

function stringLights(ctx: Ctx, t: number, laugh: number) {
  for (let row = 0; row < 2; row++) {
    const y0 = 150 + row * 18;
    ctx.strokeStyle = "#0c0818";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = -300; x <= 1380; x += 30) {
      const y = y0 + Math.sin(x * 0.012 + row) * 26 + 34 + Math.sin(t * 1.5 + x * 0.01) * 3 * (1 + laugh * 2);
      if (x === -300) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let x = -280; x <= 1380; x += 70) {
      const y = y0 + Math.sin(x * 0.012 + row) * 26 + 34 + Math.sin(t * 1.5 + x * 0.01) * 3 * (1 + laugh * 2);
      const fl = 0.75 + 0.25 * Math.sin(t * (3 + hash(x) * 6) + x) + (hash(Math.floor(t * 18) + x) > 0.985 ? -0.5 : 0);
      ctx.fillStyle = rgba(row ? "#ffb347" : "#ffe08a", clamp(fl));
      ctx.beginPath();
      ctx.arc(x, y + 12, 9, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba("#ffd27a", 0.14 * clamp(fl));
      ctx.beginPath();
      ctx.arc(x, y + 12, 24, 0, TAU);
      ctx.fill();
    }
  }
}

function neon(ctx: Ctx, t: number) {
  const on = Math.sin(t * 31) > -0.92 && !(hash(Math.floor(t * 9)) > 0.93);
  ctx.save();
  ctx.translate(176, 800);
  ctx.rotate(-0.04);
  ctx.scale(0.74, 0.74);
  ctx.fillStyle = "#120c26";
  roundRect(ctx, -20, -64, 330, 120, 22);
  ctx.fill();
  ctx.strokeStyle = "#0a0716";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.font = '800 66px "Noto Sans Bengali", sans-serif';
  ctx.textAlign = "left";
  const col = on ? "#ff5fa2" : "#6b2c4c";
  ctx.shadowColor = on ? "#ff5fa2" : "transparent";
  ctx.shadowBlur = on ? 24 : 0;
  ctx.lineWidth = 9;
  ctx.strokeStyle = on ? "rgba(255,95,162,0.35)" : "rgba(0,0,0,0)";
  ctx.strokeText("হাসির রাত", 6, 24);
  ctx.fillStyle = col;
  ctx.fillText("হাসির রাত", 6, 24);
  ctx.shadowBlur = 0;
  ctx.restore();
}

function fanAndClock(ctx: Ctx, t: number) {
  // exhaust fan: spins continuously with a small wobble
  ctx.save();
  ctx.translate(850, 790);
  ctx.fillStyle = "#15102c";
  roundRect(ctx, -70, -70, 140, 140, 14);
  ctx.fill();
  ctx.strokeStyle = "#0a0716";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, TAU);
  ctx.fillStyle = "#0b0818";
  ctx.fill();
  ctx.rotate(t * 11 + Math.sin(t * 3) * 0.05);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = "#7d7aa8";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(36, -10, 54, 18);
    ctx.quadraticCurveTo(24, 20, 0, 6);
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.fillStyle = "#aaa6d0";
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, TAU);
  ctx.fill();
  ctx.restore();
  // wall clock (ticking second hand)
  ctx.save();
  ctx.translate(872, 960);
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, TAU);
  ctx.fillStyle = "#f4efe2";
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#e5483c";
  ctx.stroke();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.sin((i / 12) * TAU) * 48, -Math.cos((i / 12) * TAU) * 48);
    ctx.lineTo(Math.sin((i / 12) * TAU) * 54, -Math.cos((i / 12) * TAU) * 54);
    ctx.stroke();
  }
  const sec = Math.floor(t) + smooth((t % 1) * 5) * 0.25;
  const hands: [number, number, number][] = [[(t / 60) * TAU * 0.2 + 2.2, 32, 6], [(t / 60) * TAU + 0.8, 46, 4]];
  for (const [a, l, w] of hands) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(a) * l, -Math.cos(a) * l);
    ctx.stroke();
  }
  ctx.strokeStyle = "#e5483c";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.sin((sec / 60) * TAU) * 52, -Math.cos((sec / 60) * TAU) * 52);
  ctx.stroke();
  ctx.restore();
}

function frames(ctx: Ctx, t: number, laugh: number) {
  // hanging pictures swing crooked after laughter shakes the wall
  const sw = (x: number, y: number, w: number, h: number, col: string, ph: number) => {
    const ang = Math.sin(t * 3 + ph) * 0.02 + Math.sin(t * 9 + ph) * 0.05 * laugh;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.strokeStyle = "#0a0716";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 4, 0);
    ctx.lineTo(0, -40);
    ctx.lineTo(w / 4, 0);
    ctx.stroke();
    ctx.fillStyle = col;
    roundRect(ctx, -w / 2, 0, w, h, 6);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.arc(-w / 6, h * 0.35, 12, 0, TAU);
    ctx.fill();
    ctx.restore();
  };
  sw(214, 1060, 100, 126, "#ff9e5e", 0);
  sw(330, 1130, 80, 100, "#6f8bff", 1.7);
  sw(760, 1100, 96, 118, "#4de1c1", 3.1);
}

function led(ctx: Ctx, t: number, laugh: number) {
  const x = 160;
  const y = 170;
  // bezel
  ctx.fillStyle = "#0b0818";
  roundRect(ctx, x - 22, y - 22, LED_W + 44, LED_H + 44, 22);
  ctx.fill();
  ctx.strokeStyle = "#3a3270";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  drawLedContent(ctx, t, 1);
  ctx.restore();
  // bezel LEDs chase around
  for (let i = 0; i < 40; i++) {
    const u = i / 40;
    const on = Math.sin(t * 6 - u * 24) > 0.2;
    const px = x - 12 + u * (LED_W + 24);
    ctx.fillStyle = on ? "#ffd23f" : "#4a3d10";
    ctx.beginPath();
    ctx.arc(px, y - 12, 3.5, 0, TAU);
    ctx.arc(px, y + LED_H + 12, 3.5, 0, TAU);
    ctx.fill();
  }
  void laugh;
}

export function drawFarLayer(ctx: Ctx, t: number) {
  const c = crowd(t);
  brickWall(ctx, t, 0);
  neon(ctx, t);
  fanAndClock(ctx, t);
  frames(ctx, t, c.laugh);
  led(ctx, t, c.laugh);
  stringLights(ctx, t, c.laugh);
}

// sweeping stage lights + the key spotlight beam (one declared key: upper-left front)
export function drawBeams(ctx: Ctx, t: number, targetX: number) {
  // coloured sweepers (flat shapes)
  const sweep = (x0: number, col: string, ph: number) => {
    const a = Math.sin(t * 0.7 + ph) * 0.35;
    ctx.save();
    ctx.translate(x0, 70);
    ctx.rotate(a * (x0 < 540 ? -1 : 1) + (x0 < 540 ? 0.35 : -0.35));
    ctx.fillStyle = rgba(col, 0.1);
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.lineTo(160, 1500);
    ctx.lineTo(-160, 1500);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  sweep(100, "#4de1c1", 0);
  sweep(980, "#ff5fa2", 2);
  // key spot beam from the top-left lamp to the comedian
  const lx = 300;
  ctx.fillStyle = "rgba(255,240,200,0.12)";
  ctx.beginPath();
  ctx.moveTo(lx - 24, 60);
  ctx.lineTo(lx + 24, 60);
  ctx.lineTo(targetX + 330, GROUND + 70);
  ctx.lineTo(targetX - 300, GROUND + 70);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,240,200,0.10)";
  ctx.beginPath();
  ctx.moveTo(lx - 12, 60);
  ctx.lineTo(lx + 12, 60);
  ctx.lineTo(targetX + 200, GROUND + 60);
  ctx.lineTo(targetX - 170, GROUND + 60);
  ctx.closePath();
  ctx.fill();
  // dust motes drifting in the beam
  for (let i = 0; i < 46; i++) {
    const u = (t * (0.02 + hash(i) * 0.03) + hash(i + 40)) % 1;
    const y = 80 + u * (GROUND - 60);
    const bx = lerp(lx, targetX, u) + (hash(i + 7) - 0.5) * (60 + u * 480) + Math.sin(t * 0.8 + i) * 12;
    ctx.fillStyle = `rgba(255,248,220,${0.25 + 0.3 * Math.sin(t * 2 + i) ** 2})`;
    ctx.beginPath();
    ctx.arc(bx, y, 1.8 + hash(i + 3) * 1.8, 0, TAU);
    ctx.fill();
  }
  // truss + lamps
  ctx.fillStyle = "#0b0818";
  ctx.fillRect(-500, 0, 2080, 66);
  ctx.strokeStyle = "#2f2a5c";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = -500; x < 1580; x += 60) {
    ctx.moveTo(x, 4);
    ctx.lineTo(x + 30, 62);
    ctx.lineTo(x + 60, 4);
  }
  ctx.stroke();
  for (const [x, col] of [[300, "#fff2cf"], [540, "#ffd9a0"], [780, "#cfe7ff"]] as [number, string][]) {
    ctx.fillStyle = "#1a1530";
    roundRect(ctx, x - 26, 40, 52, 46, 8);
    ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, 88, 22, 9, 0, 0, TAU);
    ctx.fill();
  }
}

export function drawCurtains(ctx: Ctx, t: number, gust: number) {
  for (const s of [-1, 1]) {
    const edge = s < 0 ? 118 : 962;
    ctx.beginPath();
    ctx.moveTo(s < 0 ? -500 : 1580, 40);
    ctx.lineTo(edge, 40);
    for (let y = 40; y <= 1620; y += 30) {
      const sway = Math.sin(y * 0.012 + t * 1.3 + s) * 10 * (0.5 + y / 1600) * (1 + gust * 1.6);
      ctx.lineTo(edge + s * (-sway - y * 0.02 * 0), y);
    }
    ctx.lineTo(s < 0 ? -500 : 1580, 1620);
    ctx.closePath();
    ctx.fillStyle = "#7a1d45";
    ctx.fill();
    // folds
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 9; i++) {
      const fx = edge + s * (-i * 40 - 24);
      ctx.fillStyle = i % 2 ? "#5e1435" : "#8a2350";
      ctx.beginPath();
      ctx.moveTo(fx, 40);
      for (let y = 40; y <= 1620; y += 40) ctx.lineTo(fx + Math.sin(y * 0.012 + t * 1.3 + i) * 8, y);
      ctx.lineTo(fx + 36 * -s, 1620);
      ctx.lineTo(fx + 36 * -s, 40);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(edge, 40);
    for (let y = 40; y <= 1620; y += 30) {
      const sway = Math.sin(y * 0.012 + t * 1.3 + s) * 10 * (0.5 + y / 1600) * (1 + gust * 1.6);
      ctx.lineTo(edge + s * -sway, y);
    }
    ctx.stroke();
  }
}

export function drawFloor(ctx: Ctx, t: number, spotX: number, laugh: number) {
  const top = 1440;
  const bot = 1780;
  ctx.fillStyle = "#4a2918";
  ctx.fillRect(-500, top, 2080, bot - top);
  // planks with perspective rows
  let y = top;
  let h = 18;
  let row = 0;
  while (y < bot) {
    for (let x = -520; x < 1600; x += 170) {
      const off = (row % 2) * 85;
      const v = hash(row * 13 + Math.floor((x + off) / 170));
      ctx.fillStyle = v > 0.66 ? "#6a3a22" : v > 0.33 ? "#5f341f" : "#563019";
      ctx.fillRect(x + off + 2, y + 1.5, 166, h - 3);
    }
    y += h;
    h *= 1.14;
    row++;
  }
  // key-light pool on the floor: two hard cel bands that follow the performer
  ctx.fillStyle = "rgba(255,236,190,0.16)";
  ctx.beginPath();
  ctx.ellipse(spotX + 40, GROUND + 28, 400, 92, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(255,240,205,0.17)";
  ctx.beginPath();
  ctx.ellipse(spotX + 30, GROUND + 26, 270, 64, 0, 0, TAU);
  ctx.fill();
  // gaffer-tape mark where he lands
  ctx.strokeStyle = "#f4efe2";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(512, GROUND + 22);
  ctx.lineTo(568, GROUND + 40);
  ctx.moveTo(568, GROUND + 22);
  ctx.lineTo(512, GROUND + 40);
  ctx.stroke();
  // front lip
  ctx.fillStyle = "#1a0f1c";
  ctx.fillRect(-500, 1720, 2080, 70);
  ctx.fillStyle = "#f4b630";
  ctx.fillRect(-500, 1716, 2080, 8);
  void t; void laugh;
}

// ---------- props on stage: monitor speaker (pumps with laughter), stool + bottle ----------
export function drawStageProps(ctx: Ctx, t: number, laugh: number, walkerX: number) {
  // speaker monitor
  const pump = 1 + Math.sin(t * 28) * 0.03 * laugh;
  ctx.save();
  ctx.translate(860, GROUND + 70);
  ctx.fillStyle = "#17122b";
  ctx.beginPath();
  ctx.moveTo(-60, 0);
  ctx.lineTo(60, 0);
  ctx.lineTo(48, -80);
  ctx.lineTo(-48, -80);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = "#2d2750";
  ctx.beginPath();
  ctx.ellipse(0, -36, 30 * pump, 24 * pump, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4a4388";
  ctx.beginPath();
  ctx.ellipse(0, -36, 11 * pump, 9 * pump, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  // stool + bottle (water ripples/jiggles when stage shakes)
  ctx.save();
  ctx.translate(226, GROUND - 100);
  ctx.scale(0.86, 0.86);
  ctx.fillStyle = "rgba(10,6,20,0.45)";
  ctx.beginPath();
  ctx.ellipse(40, 14, 70, 14, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#0d0a18";
  ctx.lineWidth = 10;
  for (const lx of [-22, 22]) {
    ctx.beginPath();
    ctx.moveTo(lx * 0.6, -170);
    ctx.lineTo(lx * 1.6, 8);
    ctx.stroke();
  }
  ctx.fillStyle = "#8a5a3a";
  ctx.beginPath();
  ctx.ellipse(0, -176, 50, 14, 0, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.stroke();
  const jig = Math.sin(t * 40) * 2 * laugh + Math.max(0, 1 - Math.abs(walkerX - 226) / 300) * 0;
  ctx.fillStyle = "rgba(160,220,255,0.9)";
  roundRect(ctx, -14, -250, 28, 66, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#4aa8e0";
  ctx.beginPath();
  ctx.moveTo(-12, -214 + jig);
  ctx.quadraticCurveTo(0, -218 - jig, 12, -214 + jig);
  ctx.lineTo(12, -188);
  ctx.lineTo(-12, -188);
  ctx.fill();
  ctx.fillStyle = "#e5483c";
  ctx.fillRect(-10, -262, 20, 14);
  ctx.restore();
}

// ---------- patrons (faces!) at the on-stage VIP tables ----------
interface PatronSpec { x: number; look: Look; shirt: string; seed: number; side: 1 | -1 }
const PATRONS: PatronSpec[] = [
  { x: 116, side: 1, seed: 3, shirt: "#6f8bff", look: { ...ROY, skin: "#e0aa7e", skinSh: "#bd855a", hair: "#2a1c2e", hairSh: "#180f1c", hairHi: "#6a4f7a", hairStyle: "bun", glasses: true, jacket: "#6f8bff" } },
  { x: 968, side: -1, seed: 8, shirt: "#4de1c1", look: { ...ROY, skin: "#b87a52", skinSh: "#935c3a", hair: "#cfcfd8", hairSh: "#a3a3b3", hairHi: "#ffffff", hairStyle: "bald", stache: true, jacket: "#4de1c1" } },
];
function patronFace(seed: number, t: number, c: ReturnType<typeof crowd>, bored: number): Face {
  const f: Face = { ...FACE0 };
  const lat = c.laugh;
  const g = c.gasp;
  const listen = Math.sin(t * 0.8 + seed) * 0.5 + 0.5;
  // listening: small brow moves, side glance, slow smile
  f.bL = -4 - listen * 6; f.bR = -8 + listen * 4; f.smL = 0.12 + listen * 0.15; f.smR = 0.2; f.mW = 0.4;
  f.lx = Math.sin(t * 0.5 + seed) * 0.6; f.ly = -0.1; f.lidL = 0.92; f.lidR = 0.92;
  if (bored > 0) { f.lidL = 0.55; f.lidR = 0.55; f.bL = 6; f.bR = 6; f.smL = -0.1; f.smR = -0.1; }
  // laugh: eyes become ^ ^, huge grin, head shakes
  f.smL = lerp(f.smL, 0.95, lat); f.smR = lerp(f.smR, 1, lat);
  f.mO = lat * (0.55 + 0.35 * Math.abs(Math.sin(t * 13 + seed)));
  f.teeth = lat; f.squint = lerp(f.squint, 0.85, lat); f.arc = lat * 0.9; f.lidL = lerp(f.lidL, 0.2, lat); f.lidR = lerp(f.lidR, 0.2, lat);
  f.blush = lat * 0.6; f.mW = lerp(f.mW, 0.9, lat); f.bL = lerp(f.bL, -14, lat); f.bR = lerp(f.bR, -14, lat);
  f.wet = lat * 0.6;
  // gasp
  f.bL = lerp(f.bL, -30, g); f.bR = lerp(f.bR, -30, g); f.mO = Math.max(f.mO, g * 0.7); f.mR = g * 0.5; f.pup = lerp(1, 0.55, g);
  f.lidL = lerp(f.lidL, 1, g); f.lidR = lerp(f.lidR, 1, g); f.smL = lerp(f.smL, 0, g); f.smR = lerp(f.smR, 0, g);
  f.teeth = lerp(f.teeth, 0, g);
  // blink
  const bt = (t * 0.33 + hash(seed) * 3) % 1;
  f.blink = bt > 0.93 ? Math.sin(((bt - 0.93) / 0.07) * Math.PI) : 0;
  f.turn = -0.25 * Math.sign(seed % 2 ? 1 : -1);
  return f;
}
export function drawPatrons(ctx: Ctx, t: number) {
  const c = crowd(t);
  for (const P of PATRONS) {
    ctx.save();
    ctx.translate(0, -92);
    const shake = c.laugh * Math.sin(t * 16 + P.seed) * 7;
    const bobY = c.laugh * Math.abs(Math.sin(t * 12 + P.seed)) * -10 + Math.sin(t * 1.6 + P.seed) * 2;
    const hx = P.x + shake;
    const hy = 1330 + bobY;
    // shoulders
    cel(ctx, (cc) => roundRect(cc, hx - 20, hy + 40, 40, 70, 12), P.look.skin, P.look.skinSh, { outline: OL, ow: 4, k: 8 });
    cel(ctx, (cc) => roundRect(cc, hx - 92, hy + 84, 184, 190, 56), P.shirt, "#00000033".length ? "#3a4a9c" : null, { outline: OL, ow: 4.5, k: 12 });
    // head
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(0.62, 0.62);
    ctx.rotate(c.laugh * Math.sin(t * 9 + P.seed) * 0.08 - c.laugh * 0.12 * P.side);
    drawFace(ctx, patronFace(P.seed, t, c, P.seed === 8 ? 0.0 : 0), P.look, { time: t, tuft: 0, sec: 0 });
    ctx.restore();
    // table with candle and drink
    ctx.fillStyle = "#2a1a26";
    ctx.beginPath();
    ctx.ellipse(P.x, 1498, 120, 30, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillRect(P.x - 12, 1498, 24, 70);
    ctx.fillStyle = "#17101a";
    ctx.fillRect(P.x - 50, 1566, 100, 14);
    // glass of juice with ripples
    const gx = P.x + P.side * -52;
    ctx.fillStyle = "rgba(200,230,255,0.85)";
    roundRect(ctx, gx - 15, 1448, 30, 52, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff9e5e";
    ctx.beginPath();
    const rip = Math.sin(t * 30 + P.seed) * 3 * c.laugh;
    ctx.moveTo(gx - 13, 1470 + rip);
    ctx.quadraticCurveTo(gx, 1466 - rip, gx + 13, 1470 + rip);
    ctx.lineTo(gx + 13, 1498);
    ctx.lineTo(gx - 13, 1498);
    ctx.fill();
    // candle flame flickers
    const cx = P.x + P.side * 50;
    ctx.fillStyle = "#f4efe2";
    ctx.fillRect(cx - 7, 1468, 14, 30);
    const fl = vnoise(t * 9 + P.seed) * 6;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(cx, 1436 - fl);
    ctx.quadraticCurveTo(cx + 12, 1456, cx, 1468);
    ctx.quadraticCurveTo(cx - 12, 1456, cx, 1436 - fl);
    ctx.fill();
    ctx.fillStyle = "rgba(255,200,120,0.12)";
    ctx.beginPath();
    ctx.arc(cx, 1456, 46 + fl, 0, TAU);
    ctx.fill();
    // spit-take at the final punchline (old man): spray flies on parabolic arcs
    if (P.seed === 8) {
      const st = t - (E.pl9 + 0.75);
      if (st > 0 && st < 0.9) {
        for (let i = 0; i < 16; i++) {
          const vx = -(220 + hash(i) * 380);
          const vy = -(60 + hash(i + 4) * 260);
          const px = hx - 40 + vx * st;
          const py = hy + 150 + vy * st + 0.5 * 1500 * st * st;
          ctx.fillStyle = "#ff9e5e";
          ctx.beginPath();
          ctx.arc(px, py, 5 + hash(i + 9) * 5, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
}

// ---------- foreground audience silhouettes (react: laugh bob, phones, clapping) ----------
export function drawAudienceFront(ctx: Ctx, t: number) {
  const c = crowd(t);
  const xs = [30, 190, 350, 520, 690, 860, 1030];
  const hairs = ["bun", "spiky", "cap", "round", "bun", "curly", "cap"];
  void hairs;
  for (let i = 0; i < xs.length; i++) {
    const ph = hash(i * 3.3) * 6;
    const lat = c.laugh * (0.7 + 0.3 * hash(i + 1));
    const bob = Math.abs(Math.sin(t * (9 + hash(i) * 5) + ph)) * 20 * lat + Math.sin(t * 1.4 + ph) * 3;
    const tilt = Math.sin(t * 6 + ph) * 0.08 * lat - lat * 0.12 * (i % 2 ? 1 : -1);
    const x = xs[i];
    const y = 1900 - (i % 2) * 40 - bob;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt * 0.4);
    // shoulders/body
    ctx.fillStyle = "#1a1438";
    ctx.beginPath();
    ctx.ellipse(0, 90, 130, 120, 0, Math.PI, TAU);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#04030a";
    ctx.stroke();
    // rim light from key light (upper-left)
    ctx.strokeStyle = "rgba(255,230,190,0.6)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 90, 126, 116, 0, Math.PI * 1.02, Math.PI * 1.42);
    ctx.stroke();
    ctx.save();
    ctx.rotate(tilt);
    ctx.fillStyle = "#211a48";
    ctx.beginPath();
    ctx.ellipse(0, -22, 62, 74, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#04030a";
    ctx.lineWidth = 6;
    ctx.stroke();
    const hs = hairs[i];
    ctx.fillStyle = "#130e28";
    if (hs === "bun") {
      ctx.beginPath();
      ctx.arc(0, -108, 28, 0, TAU);
      ctx.fill();
      ctx.stroke();
    } else if (hs === "spiky") {
      for (let k = -3; k <= 3; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 16 - 9, -82);
        ctx.lineTo(k * 18, -122 - Math.abs(k) * -4);
        ctx.lineTo(k * 16 + 9, -82);
        ctx.fill();
      }
    } else if (hs === "cap") {
      ctx.beginPath();
      ctx.ellipse(0, -70, 66, 30, 0, Math.PI, TAU);
      ctx.fill();
      ctx.stroke();
    }
    // rim on head
    ctx.strokeStyle = "rgba(255,230,190,0.75)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, -22, 58, 70, 0, Math.PI * 1.1, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
    // clapping hands / phone
    if (c.clap > 0.05 && i % 2 === 0) {
      const cl = Math.abs(Math.sin(t * 11 + ph));
      ctx.fillStyle = "#130e28";
      ctx.strokeStyle = "#04030a";
      ctx.lineWidth = 5;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(s * (14 + cl * 40) * c.clap, -118, 20, 28, s * 0.2, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
    }
    if (i === 2 || i === 5) {
      const up = smooth((t - (i === 2 ? S.esc5 - 1.2 : S.pl7 - 0.5)) / 0.6);
      if (up > 0) {
        ctx.save();
        ctx.translate(i === 2 ? 70 : -70, -90 - up * 80);
        ctx.rotate(i === 2 ? 0.1 : -0.1);
        ctx.fillStyle = "#04030a";
        roundRect(ctx, -22, -40, 44, 76, 7);
        ctx.fill();
        ctx.fillStyle = hash(Math.floor(t * 2) + i) > 0.5 ? "#6f8bff" : "#9fe6ff";
        roundRect(ctx, -18, -35, 36, 66, 4);
        ctx.fill();
        // camera flash on laughs
        if (lerp(0, 1, c.laugh) > 0.6 && Math.sin(t * 17 + i) > 0.92) {
          ctx.fillStyle = "rgba(255,255,255,0.8)";
          ctx.beginPath();
          ctx.arc(0, -42, 26, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
