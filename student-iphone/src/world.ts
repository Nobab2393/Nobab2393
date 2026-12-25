import { clamp, rnd, smooth } from "./math";

export const W = 1080;
export const H = 1920;
export const GROUND = 1340; // hero feet line
export const FLOOR_TOP = 1236; // wall base
export const OL = "#2b1d38";

export interface Cam {
  x: number;
  y: number;
  z: number;
  shakeX: number;
  shakeY: number;
}

export interface WorldState {
  t: number;
  door: number; // opening angle (rad)
  slam: number; // decaying shock wobble
  cupOnDesk: boolean;
  board: number; // 0..1 writing progress
  boardPenX: number;
  catAlert: number; // 0..1
  mattressDip: number; // px
  gust: number; // 0..1 wind gust strength (wind always blows to +x)
  lightFlicker: number; // 0..1 tube brightness
  fanSpeed: number; // rad/s
  fanAngle: number;
  boardWins: boolean;
}

export const DESK = { x: 540, w: 340, top: 1092 };
export const BED = { x: 930, w: 290, top: 1176 };
export const WIN = { x: 560, y: 400, w: 300, h: 500 };
export const BOARD = { x: 1280, y: 716, w: 230, h: 330 };

export function applyLayer(ctx: CanvasRenderingContext2D, cam: Cam, p: number) {
  const z = 1 + (cam.z - 1) * p;
  ctx.translate(W / 2 + cam.shakeX * (0.6 + 0.4 * p), H / 2 + cam.shakeY * (0.6 + 0.4 * p));
  ctx.scale(z, z);
  ctx.translate(-(cam.x * p + (W / 2) * (1 - p)), -(cam.y * p + (H / 2) * (1 - p)));
}

function fillStroke(ctx: CanvasRenderingContext2D, fill: string, lw = 5, stroke = OL) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}
function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, lw = 5, r = 0) {
  ctx.beginPath();
  if (r) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  fillStroke(ctx, fill, lw);
}

// =====================================================================
// WALL LAYER: wall, window (living outside world), door, poster, clock
// =====================================================================
export function drawWall(ctx: CanvasRenderingContext2D, s: WorldState, camX: number) {
  const t = s.t;
  ctx.lineJoin = "round";
  // wall: warm golden (home / comedy mood)
  ctx.fillStyle = "#f2d9a6";
  ctx.fillRect(-900, -500, 3600, 1900);
  // wall panel band (one flat shadow tone) + skirting
  ctx.fillStyle = "#e5bc7c";
  ctx.fillRect(-900, 1010, 3600, 380);
  ctx.fillStyle = "#c9985a";
  ctx.fillRect(-900, 1000, 3600, 12);
  // ceiling edge
  ctx.fillStyle = "#d8cdbf";
  ctx.fillRect(-900, -500, 3600, 560);
  ctx.fillStyle = "#b6a998";
  ctx.fillRect(-900, 52, 3600, 14);

  // light-cast shadow of window frame onto the wall (moves with shake only; light is fixed)
  drawWindow(ctx, s, camX);
  drawPoster(ctx, s);
  drawClock(ctx, s);
  drawDoor(ctx, s);
  // power board + switch
  rect(ctx, 250, 960, 54, 80, "#fffaf0", 4, 8);
  rect(ctx, 266, 974, 22, 20, "#cfc7b5", 3, 4);
  rect(ctx, 266, 1004, 22, 20, "#cfc7b5", 3, 4);
  // "NOTES" board on the wall with sticky notes
  ctx.save();
  ctx.translate(430, 960);
  ctx.rotate(Math.sin(t * 24) * s.slam * 0.06);
  rect(ctx, -34, -22, 68, 56, "#ff9ec1", 4, 3);
  ctx.fillStyle = OL;
  ctx.font = "800 17px 'Baloo Da 2', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("ভাড়া!", 0, 12);
  ctx.restore();
}

function drawDoor(ctx: CanvasRenderingContext2D, s: WorldState) {
  const dx = 24;
  const dw = 190;
  const top = 560;
  const bot = FLOOR_TOP + 6;
  // frame
  rect(ctx, dx - 16, top - 16, dw + 32, bot - top + 16, "#8a5a34", 5);
  // corridor beyond (dark teal) with a far bulb
  ctx.fillStyle = "#6a4660";
  ctx.fillRect(dx, top, dw, bot - top);
  ctx.fillStyle = "#845a78";
  ctx.fillRect(dx, bot - 90, dw, 90);
  const bulb = 0.8 + 0.2 * Math.sin(s.t * 3.1);
  ctx.fillStyle = `rgba(255,214,120,${0.9 * bulb})`;
  ctx.beginPath();
  ctx.arc(dx + 120, top + 70, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,214,120,0.18)";
  ctx.beginPath();
  ctx.arc(dx + 120, top + 70, 52 + Math.sin(s.t * 3) * 4, 0, Math.PI * 2);
  ctx.fill();
  // leaf: hinged on the left, swings toward the camera
  const th = s.door;
  const c = Math.cos(th);
  const sn = Math.sin(th);
  const freeX = dx + dw * c;
  const grow = 1 + 0.2 * sn;
  const hTop = top + 8;
  const hBot = bot;
  ctx.beginPath();
  ctx.moveTo(dx, hTop);
  ctx.lineTo(freeX, hTop - (bot - top) * (grow - 1) * 0.5 + 8);
  ctx.lineTo(freeX, hBot + (bot - top) * (grow - 1) * 0.5 * 0.4);
  ctx.lineTo(dx, hBot);
  ctx.closePath();
  fillStroke(ctx, "#b97a46", 5);
  // panel lines & shade: leaf shows its dark side as it comes toward us
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#8f5a30";
  ctx.fillRect(Math.min(dx, freeX), top - 40, Math.abs(freeX - dx) * 0.5, 800);
  ctx.restore();
  if (c > 0.3) {
    ctx.strokeStyle = "#8f5a30";
    ctx.lineWidth = 5;
    ctx.strokeRect(dx + (freeX - dx) * 0.18, top + 50, (freeX - dx) * 0.64, 190);
    ctx.strokeRect(dx + (freeX - dx) * 0.18, top + 290, (freeX - dx) * 0.64, 220);
    ctx.fillStyle = "#ffd25a";
    ctx.beginPath();
    ctx.arc(freeX - 18 * c, (top + bot) / 2 + 20, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  // floor light spill from the corridor
  if (th > 0.1) {
    ctx.fillStyle = "rgba(255,214,140,0.16)";
    ctx.beginPath();
    ctx.moveTo(dx, bot);
    ctx.lineTo(dx + dw, bot);
    ctx.lineTo(dx + dw + 150, bot + 140);
    ctx.lineTo(dx - 20, bot + 140);
    ctx.fill();
  }
}

function drawPoster(ctx: CanvasRenderingContext2D, s: WorldState) {
  const t = s.t;
  ctx.save();
  ctx.translate(350, 520);
  ctx.rotate(Math.sin(t * 20) * s.slam * 0.07);
  ctx.translate(-350, -520);
  rect(ctx, 270, 520, 170, 340, "#17132a", 5, 10);
  // titanium orange iphone art
  ctx.beginPath();
  ctx.roundRect(300, 560, 110, 210, 18);
  fillStroke(ctx, "#ff8a3d", 4);
  ctx.beginPath();
  ctx.roundRect(308, 568, 94, 194, 12);
  fillStroke(ctx, "#2a2650", 0);
  ctx.fillStyle = "#ffb27a";
  ctx.beginPath();
  ctx.roundRect(316, 576, 38, 40, 9);
  ctx.fill();
  ctx.fillStyle = "#17132a";
  ctx.beginPath();
  ctx.arc(326, 586, 6, 0, Math.PI * 2);
  ctx.arc(344, 586, 6, 0, Math.PI * 2);
  ctx.arc(335, 604, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "800 24px 'Baloo Da 2', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("iPhone 17", 355, 806);
  ctx.fillText("Pro Max", 355, 838);
  // shimmer
  const sh = ((t * 0.35) % 1.6) - 0.3;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(270, 520, 170, 340, 10);
  ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.moveTo(270 + sh * 260, 520);
  ctx.lineTo(300 + sh * 260, 520);
  ctx.lineTo(240 + sh * 260, 860);
  ctx.lineTo(210 + sh * 260, 860);
  ctx.fill();
  ctx.restore();
  // tape
  ctx.fillStyle = "rgba(255,240,170,0.9)";
  ctx.fillRect(335, 508, 40, 18);
  ctx.restore();
}

function drawClock(ctx: CanvasRenderingContext2D, s: WorldState) {
  const t = s.t;
  ctx.save();
  ctx.translate(500, 330);
  ctx.rotate(Math.sin(t * 22) * s.slam * 0.09);
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  fillStroke(ctx, "#fffaf0", 6);
  ctx.fillStyle = OL;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillRect(Math.sin(a) * 38 - 2, -Math.cos(a) * 38 - 2, 4, 4);
  }
  const sec = Math.floor(t) + smooth((t % 1) * 4) * 0; // ticks once per second
  const secA = (sec / 60) * Math.PI * 2 + Math.sin((t % 1) * 20) * Math.exp(-(t % 1) * 12) * 0.05;
  const hand = (a: number, len: number, w: number, col: string) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(a) * len, -Math.cos(a) * len);
    ctx.stroke();
  };
  hand(((10 * 60 + 10 + t / 60) / 720) * Math.PI * 2, 24, 6, OL);
  hand(((10 + t / 60) / 60) * Math.PI * 2, 34, 4.5, OL);
  hand(secA, 38, 2.5, "#e34040");
  ctx.restore();
  // pendulum-less: hang string
}

function drawWindow(ctx: CanvasRenderingContext2D, s: WorldState, camX: number) {
  const t = s.t;
  const { x, y, w, h } = WIN;
  // window recess
  rect(ctx, x - 22, y - 22, w + 44, h + 44, "#fffaf0", 6, 6);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  drawOutside(ctx, s, camX);
  // glass reflection stripes (move with the sun glint)
  const g = Math.sin(t * 0.4) * 10;
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath();
  ctx.moveTo(x + 30 + g, y);
  ctx.lineTo(x + 90 + g, y);
  ctx.lineTo(x + 10 + g, y + h * 0.7);
  ctx.lineTo(x - 50 + g, y + h * 0.7);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.beginPath();
  ctx.moveTo(x + 110 + g, y);
  ctx.lineTo(x + 140 + g, y);
  ctx.lineTo(x + 60 + g, y + h * 0.7);
  ctx.lineTo(x + 30 + g, y + h * 0.7);
  ctx.fill();
  ctx.restore();
  // frame bars
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#fffaf0";
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h * 0.5);
  ctx.lineTo(x + w, y + h * 0.5);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OL;
  ctx.strokeRect(x, y, w, h);
  // sill
  rect(ctx, x - 40, y + h + 14, w + 80, 22, "#efe2c8", 5, 4);

  // curtains billow towards +x (wind direction) and settle with the gust
  const wind = 0.35 + s.gust * 0.65;
  for (const side of [-1, 1]) {
    const baseX = side < 0 ? x - 8 : x + w + 8;
    ctx.beginPath();
    const top = y - 30;
    const bot = y + h + 10;
    ctx.moveTo(baseX, top);
    ctx.lineTo(baseX + side * 70, top);
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      const yy = top + (bot - top) * k;
      const sway = (Math.sin(t * 2.1 + k * 3 + side) * 10 + 14) * wind * k;
      const xx = baseX + side * (70 - k * 12) + sway * 1.0 + (side < 0 ? 0 : 0);
      ctx.lineTo(xx, yy);
    }
    ctx.lineTo(baseX, bot);
    ctx.closePath();
    fillStroke(ctx, side < 0 ? "#ff7a6b" : "#ff7a6b", 5);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#d9564a";
    for (let i = 0; i < 4; i++) ctx.fillRect(baseX + side * (8 + i * 18) - 3, top, 8, 600);
    ctx.restore();
  }
  // curtain rod
  ctx.beginPath();
  ctx.moveTo(x - 90, y - 34);
  ctx.lineTo(x + w + 90, y - 34);
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#6a4a2a";
  ctx.stroke();
  // pot plant on the sill, leaves sway with wind
  ctx.save();
  ctx.translate(x + 30, y + h + 14);
  rect(ctx, -18, -26, 36, 28, "#d9694a", 4, 4);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5 + Math.sin(t * 2 + i) * 0.08 * wind + 0.12 * wind;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * 28, -26 + Math.sin(a) * 28, 9, 22, a + Math.PI / 2, 0, Math.PI * 2);
    fillStroke(ctx, "#4fc26a", 4);
  }
  ctx.restore();
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.arc(30, -12, 32, 0, Math.PI * 2);
  ctx.arc(64, 0, 24, 0, Math.PI * 2);
  ctx.rect(0, 0, 64, 24);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.fillStyle = "#d8ecff";
  ctx.beginPath();
  ctx.rect(-26, 8, 112, 16);
  ctx.fill();
  ctx.restore();
}

function drawOutside(ctx: CanvasRenderingContext2D, s: WorldState, camX: number) {
  const t = s.t;
  const { x, y, w, h } = WIN;
  const off = (camX - 700) * 0.04; // subtle inner parallax (farther things move less)
  // sky bands
  ctx.fillStyle = "#74cdfa";
  ctx.fillRect(x, y, w, 120);
  ctx.fillStyle = "#9ddcff";
  ctx.fillRect(x, y + 120, w, 110);
  ctx.fillStyle = "#c7efff";
  ctx.fillRect(x, y + 230, w, 90);
  ctx.fillStyle = "#fff0c2";
  ctx.fillRect(x, y + 320, w, 120);
  // sun (upper right = the scene's single light source)
  const sx = x + 232;
  const sy = y + 86;
  ctx.fillStyle = "rgba(255,240,150,0.35)";
  ctx.beginPath();
  ctx.arc(sx, sy, 66 + Math.sin(t * 1.5) * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.15);
  ctx.fillStyle = "rgba(255,240,150,0.55)";
  for (let i = 0; i < 10; i++) {
    ctx.rotate((Math.PI * 2) / 10);
    ctx.fillRect(-4, -78, 8, 24);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(sx, sy, 40, 0, Math.PI * 2);
  fillStroke(ctx, "#ffd84a", 0);
  // clouds drift to +x with the wind (different speeds & heights)
  const cl = [
    { sp: 9, y: 80, sc: 1.1, o: 40 },
    { sp: 14, y: 170, sc: 0.8, o: 220 },
    { sp: 6, y: 250, sc: 1.4, o: 120 },
  ];
  for (const c of cl) {
    const cx = ((t * c.sp + c.o + off * 0.5) % 520) - 120 + x;
    cloud(ctx, cx, y + c.y, c.sc);
  }
  // far buildings (slow parallax)
  const farOff = off * 0.5;
  for (let i = 0; i < 9; i++) {
    const bx = x - 30 + i * 46 + farOff;
    const bh = 120 + rnd(i * 3.1) * 110;
    ctx.fillStyle = i % 2 ? "#8aa6d4" : "#7f9bcc";
    ctx.fillRect(bx, y + 430 - bh, 44, bh);
    ctx.fillStyle = "#6a86b8";
    ctx.fillRect(bx + 28, y + 430 - bh, 16, bh);
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 2; c++) {
        const lit = rnd(i * 17 + r * 5 + c) > 0.55;
        ctx.fillStyle = lit ? "#ffe9a0" : "#5a76a8";
        ctx.fillRect(bx + 6 + c * 16, y + 430 - bh + 14 + r * 24, 10, 12);
      }
  }
  // palm tree (sways in wind)
  const px = x + 70 + off;
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  const gust = 0.5 + s.gust * 0.8;
  const sw = Math.sin(t * 1.4) * 6 * gust + 8 * gust;
  ctx.beginPath();
  ctx.moveTo(px, y + 470);
  ctx.quadraticCurveTo(px + 6, y + 330, px + sw, y + 250);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.52 + Math.sin(t * 2.3 + i * 1.3) * 0.08 * gust + 0.12 * gust;
    ctx.save();
    ctx.translate(px + sw, y + 250);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(26, -46, 6, -96);
    ctx.quadraticCurveTo(-14, -48, 0, 0);
    fillStroke(ctx, i % 2 ? "#3fae5a" : "#52c46c", 0);
    ctx.restore();
  }
  // power wire with birds (they scatter at the BOOM)
  const wy = y + 150;
  ctx.strokeStyle = "#2b1d38";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 10, wy + 6);
  ctx.quadraticCurveTo(x + w / 2, wy + 24, x + w + 10, wy - 4);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const bx0 = x + 90 + i * 34;
    const by0 = wy + 18 - Math.abs(i - 1.5) * -3;
    const lt = 0.1 + i * 0.07;
    if (t < lt) {
      // perched, tiny head bob
      bird(ctx, bx0, by0 - 8, 0, 0.9, false, t + i);
    } else {
      const u = t - lt;
      const bx = bx0 + u * (90 + i * 30);
      const by = by0 - 8 - u * (130 + i * 20) + 0.5 * 60 * u * u * 0.2;
      bird(ctx, bx, by, Math.sin(u * 20 + i) , 0.9, true, t + i);
    }
  }
  // regular flock crossing later
  for (let i = 0; i < 5; i++) {
    const u = t - 19 - i * 0.25;
    if (u > 0 && u < 6) bird(ctx, x - 40 + u * 70, y + 90 + i * 14 + Math.sin(u * 2 + i) * 14, 1, 0.8, true, t * 1.1 + i);
  }
  // street
  const sy2 = y + 440;
  ctx.fillStyle = "#6f7186";
  ctx.fillRect(x, sy2, w, 70);
  ctx.fillStyle = "#8b8da3";
  ctx.fillRect(x, sy2, w, 12);
  ctx.fillStyle = "#e8e4d4";
  for (let i = -1; i < 8; i++) ctx.fillRect(x + ((i * 60 - t * 40) % 480), sy2 + 38, 30, 5);
  // rickshaw (wheels rotate at ground speed) + pedalling rider
  const rs = 62;
  const rx = x - 120 + ((t * rs + 60) % 640);
  rickshaw(ctx, rx, sy2 + 56, (rx / 24), t);
  // pedestrian walking opposite direction
  const pxw = x + w + 40 - ((t * 24 + 150) % 460);
  walker(ctx, pxw, sy2 + 50, t);
  // bus passes slowly
  if (t > 12 && t < 22) {
    const bx = x - 190 + (t - 12) * 48;
    bus(ctx, bx, sy2 + 56, bx / 22);
  }
}

function bird(ctx: CanvasRenderingContext2D, x: number, y: number, flap: number, sc: number, flying: boolean, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  ctx.strokeStyle = "#2b1d38";
  ctx.fillStyle = "#2b1d38";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  if (flying) {
    const f = Math.sin(t * 18) * 12;
    ctx.beginPath();
    ctx.moveTo(-16, -f * 0.5 - 4);
    ctx.quadraticCurveTo(-8, -f - 8, 0, 0);
    ctx.quadraticCurveTo(8, -f - 8, 16, -f * 0.5 - 4);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7 + Math.sin(t * 3) * 1.5, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-17, 8);
    ctx.stroke();
  }
  void flap;
  ctx.restore();
}

function wheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#2b1d38";
  ctx.stroke();
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) {
    const aa = a + (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(aa) * r, y + Math.sin(aa) * r);
    ctx.stroke();
  }
}
function rickshaw(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, t: number) {
  const bob = Math.abs(Math.sin(t * 5)) * 1.5;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.fillStyle = "rgba(30,14,50,0.25)";
  ctx.beginPath();
  ctx.ellipse(-8, bob + 2, 46, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  wheel(ctx, -40, -12, 12, rot);
  wheel(ctx, 36, -12, 12, rot);
  // hood
  ctx.beginPath();
  ctx.moveTo(-50, -40);
  ctx.quadraticCurveTo(-30, -78, 0, -62);
  ctx.lineTo(0, -34);
  ctx.closePath();
  fillStroke(ctx, "#ff5a5a", 3);
  ctx.fillStyle = "#ffd25a";
  ctx.fillRect(-48, -34, 50, 16);
  // rider pedalling
  const pa = t * 7;
  ctx.strokeStyle = "#2b1d38";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(24, -42);
  ctx.lineTo(28 + Math.cos(pa) * 6, -24 + Math.sin(pa) * 6);
  ctx.moveTo(24, -42);
  ctx.lineTo(28 + Math.cos(pa + Math.PI) * 6, -24 + Math.sin(pa + Math.PI) * 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(24, -54, 8, 0, Math.PI * 2);
  fillStroke(ctx, "#e3a468", 3);
  ctx.fillStyle = "#3d6cb3";
  ctx.fillRect(17, -46, 15, 8);
  // bell flash
  if (Math.sin(t * 2.2) > 0.95) {
    ctx.fillStyle = "#ffd25a";
    ctx.beginPath();
    ctx.arc(36, -48, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function walker(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#2b1d38";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  const ph = t * 5;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(Math.sin(ph) * 9, Math.max(0, Math.cos(ph)) * -3);
  ctx.moveTo(0, -20);
  ctx.lineTo(Math.sin(ph + Math.PI) * 9, Math.max(0, Math.cos(ph + Math.PI)) * -3);
  ctx.stroke();
  ctx.fillStyle = "#8a4bd6";
  ctx.fillRect(-8, -48, 16, 30);
  ctx.beginPath();
  ctx.arc(0, -56, 8, 0, Math.PI * 2);
  fillStroke(ctx, "#d49060", 3);
  ctx.restore();
}
function bus(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(30,14,50,0.25)";
  ctx.fillRect(-4, -2, 168, 6);
  ctx.beginPath();
  ctx.roundRect(0, -76, 170, 66, 8);
  fillStroke(ctx, "#2fa8d8", 3);
  ctx.fillStyle = "#e9f8ff";
  for (let i = 0; i < 5; i++) ctx.fillRect(10 + i * 30, -66, 22, 24);
  ctx.fillStyle = "#ffe14a";
  ctx.fillRect(0, -30, 170, 8);
  wheel(ctx, 36, -8, 12, rot);
  wheel(ctx, 134, -8, 12, rot);
  ctx.restore();
}

// =====================================================================
// MID LAYER: floor, rug, desk, laptop, cat, bed, easel
// =====================================================================
export function drawFloor(ctx: CanvasRenderingContext2D, s: WorldState) {
  // wood floor
  ctx.fillStyle = "#c98b52";
  ctx.fillRect(-900, FLOOR_TOP, 3600, 1400);
  ctx.fillStyle = "#b9763f";
  for (let i = 0; i < 14; i++) {
    ctx.fillRect(-900, FLOOR_TOP + 30 + i * i * 6 + i * 20, 3600, 4);
  }
  for (let r = 0; r < 6; r++)
    for (let c = -3; c < 24; c++) {
      const y0 = FLOOR_TOP + r * r * 14 + r * 40;
      ctx.fillRect(c * 140 + (r % 2) * 70, y0, 4, 34 + r * 12);
    }
  ctx.fillStyle = "#8f5a30";
  ctx.fillRect(-900, FLOOR_TOP - 4, 3600, 10);
  // window light patch on the floor (light from upper right, lands down-left)
  const flick = 0.85 + 0.15 * Math.sin(s.t * 0.7);
  ctx.fillStyle = `rgba(255,240,170,${0.3 * flick})`;
  ctx.beginPath();
  ctx.moveTo(470, FLOOR_TOP + 6);
  ctx.lineTo(790, FLOOR_TOP + 6);
  ctx.lineTo(640, 1560);
  ctx.lineTo(270, 1560);
  ctx.fill();
  // moving shadow of window bars inside the patch
  ctx.fillStyle = "rgba(170,100,50,0.28)";
  ctx.beginPath();
  ctx.moveTo(620, FLOOR_TOP + 6);
  ctx.lineTo(640, FLOOR_TOP + 6);
  ctx.lineTo(500, 1560);
  ctx.lineTo(470, 1560);
  ctx.fill();
  // rug
  ctx.beginPath();
  ctx.ellipse(560, 1470, 330, 70, 0, 0, Math.PI * 2);
  fillStroke(ctx, "#e25d6a", 5);
  ctx.beginPath();
  ctx.ellipse(560, 1470, 250, 48, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffd25a";
  ctx.lineWidth = 6;
  ctx.stroke();
}

export function drawDesk(ctx: CanvasRenderingContext2D, s: WorldState) {
  const t = s.t;
  const { x, w, top } = DESK;
  const bot = FLOOR_TOP + 70;
  // legs
  rect(ctx, x + 14, top, 22, bot - top, "#9b6a3a", 5);
  rect(ctx, x + w - 36, top, 22, bot - top, "#9b6a3a", 5);
  // drawer
  rect(ctx, x + 60, top + 18, w - 120, 80, "#b07a44", 5, 4);
  rect(ctx, x + w / 2 - 20, top + 50, 40, 12, "#ffd25a", 3, 6);
  // top
  rect(ctx, x - 10, top - 16, w + 20, 24, "#c8924f", 5, 4);
  // contact shadow
  ctx.fillStyle = "rgba(30,14,50,0.22)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2 - 40, bot + 4, w / 2 + 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // laptop (screen flicker)
  const lx = x + 130;
  const ty = top - 16;
  ctx.beginPath();
  ctx.roundRect(lx, ty - 98, 126, 92, 8);
  fillStroke(ctx, "#2c2a3a", 5);
  const fl = 0.85 + 0.15 * Math.sin(t * 9);
  ctx.fillStyle = `rgba(110,210,255,${fl})`;
  ctx.fillRect(lx + 8, ty - 90, 110, 76);
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 4; i++) ctx.fillRect(lx + 16, ty - 80 + i * 16 + ((t * 18) % 16) * 0.0, 60 + ((i * 23) % 40), 7);
  rect(ctx, lx - 14, ty - 8, 154, 10, "#555", 4, 3);
  // cat on desk: tail flick, ear twitch, startled by the boom
  cat(ctx, x + 280, ty, s);
  // cup of tea (only when not in the hero's hand)
  if (s.cupOnDesk) {
    const rat = Math.sin(t * 34) * s.slam * 3;
    ctx.save();
    ctx.translate(x + 64 + rat, ty);
    ctx.beginPath();
    ctx.moveTo(-26, -52);
    ctx.lineTo(26, -52);
    ctx.lineTo(20, 0);
    ctx.lineTo(-20, 0);
    ctx.closePath();
    fillStroke(ctx, "#fff6e6", 5);
    ctx.fillStyle = "#b9722f";
    ctx.fillRect(-23, -50, 46, 9);
    ctx.fillStyle = "#e0a05a";
    ctx.fillRect(-18, -18, 36, 8);
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    const lean = 6 + s.gust * 12;
    for (let i = 0; i < 2; i++) {
      const ph = (t * 0.8 + i * 0.5) % 1;
      ctx.beginPath();
      ctx.moveTo(-8 + i * 16, -58);
      ctx.bezierCurveTo(-18 + i * 16 + Math.sin(ph * 6) * 5, -78, 6 + i * 16 + lean * ph, -88, -4 + i * 16 + lean * ph * 2, -112 - ph * 12);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function cat(ctx: CanvasRenderingContext2D, x: number, y: number, s: WorldState) {
  const t = s.t;
  const a = s.catAlert;
  ctx.save();
  ctx.translate(x, y);
  const arch = a * 16;
  // tail
  ctx.strokeStyle = "#2b1d38";
  ctx.lineWidth = 17;
  ctx.lineCap = "round";
  const tf = Math.sin(t * (2.2 + a * 8)) * (12 + a * 10);
  ctx.beginPath();
  ctx.moveTo(26, -8);
  ctx.quadraticCurveTo(60, -10 - arch, 62 + tf * 0.4, -52 - arch * 1.5 + tf * 0.2);
  ctx.stroke();
  ctx.strokeStyle = "#f2a24a";
  ctx.lineWidth = 9;
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.ellipse(0, -28 - arch * 0.6, 40, 28 + arch * 0.6, 0, 0, Math.PI * 2);
  fillStroke(ctx, "#f2a24a", 5);
  ctx.fillStyle = "#d27f26";
  ctx.beginPath();
  ctx.ellipse(18, -22 - arch * 0.4, 20, 20, 0, -1.2, 1.9);
  ctx.fill();
  // head
  const hx = -30;
  const hy = -48 - arch * 0.4;
  ctx.beginPath();
  ctx.arc(hx, hy, 22, 0, Math.PI * 2);
  fillStroke(ctx, "#f2a24a", 5);
  const tw = Math.max(0, Math.sin(t * 0.9 + 2)) > 0.97 ? 5 : 0;
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx + sd * 8, hy - 16);
    ctx.lineTo(hx + sd * 20 + (sd > 0 ? tw : 0), hy - 38 - a * 4);
    ctx.lineTo(hx + sd * 22, hy - 8);
    ctx.closePath();
    fillStroke(ctx, "#f2a24a", 4);
  }
  const bl = (Math.sin(t * 0.7 + 1) > 0.985 || (t % 3.7) > 3.6) && a < 0.2;
  ctx.fillStyle = "#2b1d38";
  for (const sd of [-1, 1]) {
    if (bl) {
      ctx.fillRect(hx + sd * 9 - 5, hy - 2, 10, 3);
    } else {
      ctx.beginPath();
      ctx.ellipse(hx + sd * 9, hy - 2, 4 + a * 2, 5 + a * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.moveTo(hx - 3, hy + 6);
  ctx.lineTo(hx + 3, hy + 6);
  ctx.lineTo(hx, hy + 10);
  ctx.fill();
  ctx.restore();
}

export function drawBed(ctx: CanvasRenderingContext2D, s: WorldState) {
  const { x, w, top } = BED;
  const dip = s.mattressDip;
  const bot = FLOOR_TOP + 80;
  // headboard + frame
  rect(ctx, x + w - 24, top - 160, 24, bot - top + 160, "#8a5a34", 5, 6);
  rect(ctx, x, top + 30, w, bot - top - 30, "#9b6a3a", 5, 4);
  ctx.fillStyle = "rgba(30,14,50,0.22)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, bot + 6, w / 2 + 14, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // mattress sinks near the sitter and springs back
  ctx.beginPath();
  ctx.moveTo(x - 6, top + 40);
  ctx.lineTo(x - 6, top - 6);
  ctx.quadraticCurveTo(x + w * 0.22, top - 12 + dip * 1.6, x + w * 0.5, top - 10 + dip * 0.4);
  ctx.lineTo(x + w - 20, top - 10);
  ctx.lineTo(x + w - 20, top + 40);
  ctx.closePath();
  fillStroke(ctx, "#6bc4e8", 5);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#4aa6cc";
  for (let i = 0; i < 6; i++) ctx.fillRect(x + 20 + i * 48, top - 30, 18, 100);
  ctx.restore();
  // pillow
  ctx.beginPath();
  ctx.roundRect(x + w - 90, top - 44, 74, 40, 16);
  fillStroke(ctx, "#fffaf0", 5);
}

export function drawEasel(ctx: CanvasRenderingContext2D, s: WorldState) {
  const t = s.t;
  const { x, y, w, h } = BOARD;
  const bot = GROUND + 30;
  // legs with wheels
  ctx.strokeStyle = "#5a5a6a";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + 30, y + h);
  ctx.lineTo(x + 6, bot - 10);
  ctx.moveTo(x + w - 30, y + h);
  ctx.lineTo(x + w - 6, bot - 10);
  ctx.moveTo(x + w / 2, y + h);
  ctx.lineTo(x + w / 2, bot - 6);
  ctx.stroke();
  ctx.fillStyle = "rgba(30,14,50,0.22)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2 - 40, bot + 6, w / 2 + 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  // board
  rect(ctx, x, y, w, h, "#fbfbff", 7, 8);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 4, y + 4, w - 8, h - 8);
  ctx.clip();
  ctx.fillStyle = "#dfe4f2";
  ctx.fillRect(x + w * 0.55, y, w, h); // one cel shade on the side away from light is on the LEFT; light-side glare instead
  ctx.fillStyle = "#fbfbff";
  ctx.fillRect(x + w * 0.55, y, w, h);
  ctx.fillStyle = "#e6eaf7";
  ctx.fillRect(x, y, w * 0.12, h);
  ctx.restore();
  // header
  ctx.fillStyle = "#e34b4b";
  ctx.fillRect(x + 4, y + 4, w - 8, 44);
  ctx.fillStyle = "#fff";
  ctx.font = "800 28px 'Baloo Da 2', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("🏆 LEADERBOARD", x + w / 2, y + 36);
  // handwriting reveal
  const p = clamp(s.board);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 8, y + 52, w - 16, h - 60);
  ctx.clip();
  ctx.fillStyle = "#2a62e8";
  ctx.textAlign = "left";
  ctx.font = "800 30px 'Baloo Da 2', sans-serif";
  const p1 = clamp(p / 0.72);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y + 60, 10 + (w - 10) * p1, 90);
  ctx.clip();
  ctx.save();
  ctx.translate(x + 18, y + 118);
  ctx.rotate(-0.03);
  ctx.fillText("TOP DONOR:", 0, 0);
  ctx.restore();
  ctx.restore();
  const p2 = clamp((p - 0.72) / 0.28);
  if (p2 > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y + 140, 10 + (w - 10) * p2, 190);
    ctx.clip();
    ctx.fillStyle = "#e34b4b";
    ctx.font = "800 130px 'Baloo Da 2', sans-serif";
    ctx.fillText("?", x + w - 96, y + 262);
    ctx.restore();
  }
  // underline scribble
  if (p > 0.3) {
    ctx.strokeStyle = "#2a62e8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    const ux = x + 18;
    const n = Math.floor(clamp((p - 0.3) / 0.4) * 14);
    for (let i = 0; i <= n; i++) {
      const xx = ux + i * 14;
      const yy = y + 136 + (i % 2 ? 6 : 0);
      i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
  if (s.boardWins) {
    // sparkle on completion
    for (let i = 0; i < 3; i++) {
      const a = t * 4 + i * 2;
      ctx.fillStyle = "#ffd25a";
      const sx = x + w - 30 + Math.cos(a) * 16;
      const sy = y + h - 40 + Math.sin(a) * 12 - i * 30;
      star(ctx, sx, sy, 10);
    }
  }
  // marker tray
  rect(ctx, x + 10, y + h + 2, w - 20, 14, "#8a8a9a", 4, 3);
}

export function star(ctx: CanvasRenderingContext2D, x: number, y: number, R: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rr = i % 2 ? R * 0.3 : R;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

// =====================================================================
// CEILING LAYER: tube light + spinning fan (wobbles)
// =====================================================================
export function drawCeiling(ctx: CanvasRenderingContext2D, s: WorldState) {
  const t = s.t;
  // tube light
  const fl = s.lightFlicker;
  ctx.beginPath();
  ctx.roundRect(150, 70, 280, 24, 10);
  fillStroke(ctx, "#cfd4e0", 5);
  ctx.beginPath();
  ctx.roundRect(160, 94, 260, 16, 8);
  fillStroke(ctx, fl > 0.6 ? "#fffbe0" : "#b9b6a0", 4);
  if (fl > 0.6) {
    ctx.fillStyle = `rgba(255,250,200,${0.18 * fl})`;
    ctx.beginPath();
    ctx.moveTo(160, 110);
    ctx.lineTo(420, 110);
    ctx.lineTo(520, 330);
    ctx.lineTo(60, 330);
    ctx.fill();
  }
  // fan
  const cx = 700;
  const cy = 190;
  ctx.strokeStyle = OL;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(cx, 66);
  ctx.lineTo(cx, cy - 18);
  ctx.stroke();
  const wob = Math.sin(t * 3.3) * 0.02;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(wob);
  const fast = clamp(s.fanSpeed / 14);
  if (fast > 0.5) {
    ctx.fillStyle = `rgba(90,80,120,${0.14 * fast})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 172, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    const a = s.fanAngle + (i * Math.PI * 2) / 3;
    const bx = Math.cos(a) * 170;
    const by = Math.sin(a) * 28;
    const depth = Math.sin(a);
    ctx.save();
    ctx.translate(bx * 0.5, by * 0.5);
    ctx.rotate(Math.atan2(by, bx));
    ctx.beginPath();
    ctx.ellipse(0, 0, 90, 13 + depth * 3, 0, 0, Math.PI * 2);
    ctx.globalAlpha = fast > 0.7 ? 0.7 : 1;
    fillStroke(ctx, "#8f7bd1", 5);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 18, 0, 0, Math.PI * 2);
  fillStroke(ctx, "#4a3f78", 5);
  ctx.restore();
}

// =====================================================================
// FOREGROUND: clothes line with towel/shirt (fastest parallax), dust motes
// =====================================================================
export function drawForeground(ctx: CanvasRenderingContext2D, s: WorldState) {
  const t = s.t;
  const wind = 0.4 + s.gust * 0.9;
  // clothes-line rope hanging from the left wall into the frame
  ctx.strokeStyle = "#3a2a2a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-420, 360);
  ctx.quadraticCurveTo(-120, 440, 230, 330);
  ctx.stroke();
  // towel swinging from the rope (pendulum, pushed by wind)
  const swing = Math.sin(t * 1.9) * 0.06 * wind + 0.07 * wind;
  ctx.save();
  ctx.translate(-70, 410);
  ctx.rotate(swing);
  ctx.beginPath();
  ctx.moveTo(-60, 0);
  ctx.lineTo(60, 0);
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    ctx.lineTo(60 - k * 120 + Math.sin(t * 3 + k * 5) * 5 * wind, 250 + Math.sin(t * 2.4 + k * 7) * 6 * wind);
  }
  ctx.closePath();
  fillStroke(ctx, "#3fd0c0", 6);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#2aa89a";
  ctx.fillRect(-60, 160, 120, 20);
  ctx.fillRect(-60, 200, 120, 20);
  ctx.fillRect(-60, 0, 38, 300);
  ctx.restore();
  ctx.fillStyle = "#ffd25a";
  ctx.fillRect(-50, -8, 16, 26);
  ctx.fillRect(34, -8, 16, 26);
  ctx.restore();
  // fly buzzing in the foreground
  const fx = 760 + Math.sin(t * 1.3) * 260 + Math.sin(t * 7) * 12;
  const fy = 560 + Math.cos(t * 1.7) * 120 + Math.cos(t * 9) * 8;
  ctx.fillStyle = "#2b1d38";
  ctx.beginPath();
  ctx.arc(fx, fy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.beginPath();
  ctx.ellipse(fx - 4, fy - 6, 6, 3, Math.sin(t * 80) * 0.6, 0, Math.PI * 2);
  ctx.ellipse(fx + 4, fy - 6, 6, 3, -Math.sin(t * 80) * 0.6, 0, Math.PI * 2);
  ctx.fill();
}

/** dust motes drifting in the window light shaft (wind pushes them to +x) */
export function drawShaft(ctx: CanvasRenderingContext2D, s: WorldState) {
  const t = s.t;
  ctx.fillStyle = "rgba(255,246,190,0.12)";
  ctx.beginPath();
  ctx.moveTo(WIN.x, WIN.y);
  ctx.lineTo(WIN.x + 120, WIN.y);
  ctx.lineTo(WIN.x - 300, FLOOR_TOP + 330);
  ctx.lineTo(WIN.x - 560, FLOOR_TOP + 330);
  ctx.fill();
  ctx.fillStyle = "rgba(255,246,190,0.08)";
  ctx.beginPath();
  ctx.moveTo(WIN.x + 160, WIN.y);
  ctx.lineTo(WIN.x + 300, WIN.y);
  ctx.lineTo(WIN.x - 60, FLOOR_TOP + 330);
  ctx.lineTo(WIN.x - 240, FLOOR_TOP + 330);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,230,0.75)";
  for (let i = 0; i < 26; i++) {
    const sp = 6 + rnd(i) * 10;
    const x0 = WIN.x - 560 + rnd(i * 1.7) * 700;
    const y0 = WIN.y + rnd(i * 2.9) * 880;
    const x = ((x0 + t * sp * (0.6 + s.gust)) % 760) + WIN.x - 560;
    const y = y0 + Math.sin(t * 0.8 + i) * 14 + t * 3 * rnd(i * 4.2);
    const yy = WIN.y + ((y - WIN.y) % 880);
    ctx.beginPath();
    ctx.arc(x, yy, 2.2 + rnd(i * 5) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}
