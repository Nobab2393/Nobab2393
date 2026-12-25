import { Ctx, TAU, V2, hash, noise, lerp, smooth, frac, roundedPoly, clamp, shade } from "./util";
import { PAL } from "./face";

/** World layout (world px). Ground line G is where feet touch. */
export const G = 1400;
export const WIN = { x0: 232, y0: 500, x1: 660, y1: 1068 };
export const DOOR = { hinge: 1550, left: 1262, top: 640, w: 288 };
export const WIND = 1; // one wind direction per scene: blows toward +x

export interface RoomState {
  T: number; // world time (slows down in the "frozen world" beat)
  camX: number;
  doorAngle: number; // 0 closed .. ~1.62 fully open (swings toward camera)
  picSwing: number; // radians
  flicker: number; // 0..1 tube light instability
  tubeOn: number; // 0..1
  lizardX: number;
  lizardTik: number; // 0..1 chirp pulse
  fly: { x: number; y: number; on: boolean };
  slamT: number; // seconds since last slam (for dust/shake of props)
}

const wallC = "#cfe8dc";
const wallSh = "#b4d3c5";
const wainC = "#8fc3b1";
const wainSh = "#74a896";
const ol = PAL.outline;

function stroke(ctx: Ctx, w = 6, c = ol) {
  ctx.lineWidth = w;
  ctx.strokeStyle = c;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
}

/* ------------------------------------------------------------------ */
/* BACK: wall, window (+living outside), bathroom, props, fan, floor  */
/* ------------------------------------------------------------------ */
export function drawRoomBack(ctx: Ctx, s: RoomState, viewX0: number, viewX1: number) {
  const x0 = viewX0 - 100;
  const x1 = viewX1 + 100;
  // wall
  ctx.fillStyle = wallC;
  ctx.fillRect(x0, -400, x1 - x0, G + 400);
  // ambient-occlusion band at ceiling
  ctx.fillStyle = wallSh;
  ctx.fillRect(x0, -400, x1 - x0, 440);
  // wainscot
  ctx.fillStyle = wainC;
  ctx.fillRect(x0, 1010, x1 - x0, G - 1010);
  ctx.fillStyle = wainSh;
  ctx.fillRect(x0, 1010, x1 - x0, 14);
  ctx.fillStyle = ol;
  ctx.fillRect(x0, 1006, x1 - x0, 6);
  // wainscot vertical panel lines
  ctx.strokeStyle = "rgba(23,15,31,0.18)";
  ctx.lineWidth = 4;
  for (let x = Math.floor(x0 / 220) * 220; x < x1; x += 220) {
    ctx.beginPath();
    ctx.moveTo(x, 1024);
    ctx.lineTo(x, G);
    ctx.stroke();
  }
  // peeling-paint patch (flat cel shape)
  ctx.beginPath();
  roundedPoly(ctx, [[860, 700], [940, 690], [972, 760], [900, 800], [850, 770]], 10);
  ctx.fillStyle = "#e9efe3";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(23,15,31,0.35)";
  ctx.stroke();

  drawWindow(ctx, s);
  drawBathroomInterior(ctx, s);
  drawDoorFrame(ctx);
  drawWallProps(ctx, s);
  drawCeiling(ctx, s);
  drawLizard(ctx, s);
  drawFloor(ctx, s, x0, x1);
}

function drawWindow(ctx: Ctx, s: RoomState) {
  const { x0, y0, x1, y1 } = WIN;
  const T = s.T;
  // ---- outside (clipped to opening) ----
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.clip();
  const par = s.camX * 0.1; // far layers lag behind the camera → parallax
  // sky bands
  const bands = ["#7d93a8", "#93a8ba", "#adc0cd", "#c5d3dc"];
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(x0, y0 + (i * (y1 - y0)) / 4, x1 - x0, (y1 - y0) / 4 + 2);
  });
  // far clouds (slowest)
  const cloud = (cx: number, cy: number, sc: number, col: string, shc: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    const blobs: [number, number, number][] = [[-70, 6, 42], [-22, -18, 52], [34, -8, 46], [80, 8, 36], [0, 14, 56]];
    ctx.beginPath();
    for (const [bx, by, br] of blobs) {
      ctx.moveTo(bx + br, by);
      ctx.arc(bx, by, br, 0, TAU);
    }
    ctx.fillStyle = col;
    ctx.fill();
    // one hard shadow shape on the underside
    ctx.save();
    ctx.beginPath();
    for (const [bx, by, br] of blobs) {
      ctx.moveTo(bx + br, by);
      ctx.arc(bx, by, br, 0, TAU);
    }
    ctx.clip();
    ctx.fillStyle = shc;
    ctx.fillRect(-140, 22, 300, 80);
    ctx.restore();
    ctx.restore();
  };
  const span = 760;
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 330 + T * 9 + par * 0.4) % span) + x0 - 120;
    cloud(cx, y0 + 70 + i * 52 + (i % 2) * 30, 1.05 - i * 0.1, "#9fb2c1", "#8399ab");
  }
  for (let i = 0; i < 2; i++) {
    const cx = ((i * 450 + T * 22 + 60 + par * 0.7) % span) + x0 - 140;
    cloud(cx, y0 + 190 + i * 60, 1.3, "#7e92a6", "#697d92");
  }
  // distant skyline (parallax 0.9)
  ctx.save();
  ctx.translate(par * 0.5, 0);
  const bs = [0, 70, 150, 215, 300, 360, 440, 520];
  bs.forEach((bx, i) => {
    const h = 130 + hash(i * 3.3) * 130;
    const w = 54 + hash(i * 5.1) * 30;
    ctx.fillStyle = i % 2 ? "#5f7389" : "#6d8197";
    ctx.fillRect(x0 - 20 + bx, y1 - h, w, h);
    ctx.fillStyle = ol;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x0 - 20 + bx, y1 - h, 4, h);
    ctx.globalAlpha = 1;
    // lit windows blink on/off slowly
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 2; c++) {
        const on = hash(i * 17 + r * 3 + c + Math.floor(T / (6 + hash(i + r) * 5))) > 0.55;
        if (!on) continue;
        ctx.fillStyle = "#f4d98a";
        ctx.fillRect(x0 - 20 + bx + 10 + c * 24, y1 - h + 18 + r * 26, 12, 14);
      }
  });
  ctx.restore();
  // palm tree swaying with the wind (branch by branch)
  ctx.save();
  ctx.translate(x1 - 80 + par * 0.3, y1);
  const sway = 0.05 + 0.04 * noise(T * 0.7) + 0.03 * Math.sin(T * 1.9);
  ctx.rotate(sway);
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.quadraticCurveTo(-4, -140, 8, -290);
  ctx.lineTo(24, -290);
  ctx.quadraticCurveTo(12, -140, 20, 0);
  ctx.closePath();
  ctx.fillStyle = "#6b5a49";
  ctx.fill();
  stroke(ctx, 5);
  ctx.translate(16, -292);
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.62 + Math.sin(T * 2.4 + i * 1.3) * 0.07 + sway * 1.2;
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(26, -70, 12, -140 + Math.sin(T * 3 + i) * 6);
    ctx.quadraticCurveTo(-8, -76, 0, 0);
    ctx.fillStyle = i % 2 ? "#2f6b52" : "#3b7d60";
    ctx.fill();
    stroke(ctx, 4);
    ctx.restore();
  }
  ctx.restore();
  // crow crossing the sky (wing flaps, vary path)
  {
    const cyc = 17;
    const u = frac(T / cyc + 0.3);
    const bx = x0 - 60 + u * (x1 - x0 + 160);
    const by = y0 + 110 + Math.sin(u * 7) * 26 + u * 30;
    const flap = Math.sin(T * 13) * 0.7;
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = "#1e1a26";
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 7, 0, 0, TAU);
    ctx.fill();
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(sd * 18, -20 * (0.5 + flap), sd * 36, -6 + 16 * flap);
      ctx.quadraticCurveTo(sd * 18, -4, 0, 4);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(15, -2);
    ctx.lineTo(25, 0);
    ctx.lineTo(15, 3);
    ctx.fill();
    ctx.restore();
  }
  // rain – one wind direction for rain, palm, curtain, hair
  ctx.strokeStyle = "rgba(225,240,250,0.8)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  const H = y1 - y0;
  for (let i = 0; i < 70; i++) {
    const sp = 900 + hash(i * 1.7) * 500;
    const yy = ((hash(i * 9.1) * H + T * sp) % (H + 60)) - 30;
    const xx = x0 + ((hash(i * 4.3) * (x1 - x0 + 200) + (T * sp * 0.22 * WIND) + yy * 0.22) % (x1 - x0 + 200)) - 100;
    ctx.beginPath();
    ctx.moveTo(xx, y0 + yy);
    ctx.lineTo(xx + 7, y0 + yy + 30);
    ctx.stroke();
  }
  ctx.restore();

  // ---- frame, sill ----
  ctx.beginPath();
  ctx.rect(x0 - 16, y0 - 16, x1 - x0 + 32, y1 - y0 + 32);
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.fillStyle = "#f2ead8";
  ctx.fill("evenodd");
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 - 16, y0 - 16, x1 - x0 + 32, y1 - y0 + 32);
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.clip("evenodd");
  ctx.fillStyle = "#d8cdb4"; // cel shadow on frame (away from the light = right/bottom)
  ctx.fillRect(x1 - 10, y0 - 20, 40, y1 - y0 + 60);
  ctx.fillRect(x0 - 20, y1 - 8, x1 - x0 + 50, 30);
  ctx.restore();
  ctx.beginPath();
  ctx.rect(x0 - 16, y0 - 16, x1 - x0 + 32, y1 - y0 + 32);
  stroke(ctx, 7);
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  stroke(ctx, 7);
  // sill slab
  ctx.beginPath();
  roundedPoly(ctx, [[x0 - 40, y1 + 14], [x1 + 40, y1 + 14], [x1 + 30, y1 + 44], [x0 - 30, y1 + 44]], 6);
  ctx.fillStyle = "#e5dcc6";
  ctx.fill();
  stroke(ctx, 7);
  // drips off the sill (gravity!)
  for (let i = 0; i < 3; i++) {
    const p = frac(s.T * 0.5 + i * 0.37);
    const dx = x0 + 60 + i * 150;
    const dy = y1 + 44 + p * p * 220;
    ctx.globalAlpha = 1 - smooth((p - 0.8) / 0.2);
    ctx.beginPath();
    ctx.ellipse(dx, dy, 5, 8, 0, 0, TAU);
    ctx.fillStyle = "#cdeeff";
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // ---- iron grill ----
  const bars = [290, 385, 480, 575];
  ctx.fillStyle = "#3a4558";
  for (const bx of bars) {
    ctx.beginPath();
    ctx.rect(bx - 8, y0, 16, y1 - y0);
    ctx.fill();
    stroke(ctx, 4.5);
    ctx.fillStyle = "#566379";
    ctx.fillRect(bx - 5, y0 + 4, 4, y1 - y0 - 8); // cel highlight strip (light from left)
    ctx.fillStyle = "#3a4558";
  }
  for (const by of [600, 900]) {
    ctx.beginPath();
    ctx.rect(x0, by - 8, x1 - x0, 16);
    ctx.fill();
    stroke(ctx, 4.5);
    for (const bx of bars) {
      ctx.beginPath();
      ctx.arc(bx, by, 14, 0, TAU);
      ctx.fillStyle = "#4a566b";
      ctx.fill();
      stroke(ctx, 4);
      ctx.fillStyle = "#3a4558";
    }
  }
  // ---- curtain (left), billows with the wind and settles ----
  const gust = 0.5 + 0.5 * Math.sin(T_(s) * 0.9) * Math.sin(T_(s) * 0.37 + 1);
  ctx.beginPath();
  const cl = x0 - 26;
  ctx.moveTo(cl - 14, y0 - 40);
  ctx.lineTo(cl + 110, y0 - 40);
  const pts: V2[] = [];
  for (let i = 0; i <= 8; i++) {
    const v = i / 8;
    const y = y0 - 40 + v * (y1 - y0 + 20);
    const bil = (24 + gust * 70) * Math.sin(v * 2.6 + s.T * 1.6) * v + gust * 36 * v;
    pts.push([cl + 110 + bil, y]);
  }
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(cl - 14, y1 - 30);
  ctx.closePath();
  ctx.fillStyle = "#e29b9a";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#c27676";
  for (let i = 0; i < 3; i++) ctx.fillRect(cl + 10 + i * 34, y0 - 40, 12, y1 - y0 + 60);
  ctx.restore();
  stroke(ctx, 6);
  // rod
  ctx.beginPath();
  ctx.moveTo(x0 - 70, y0 - 44);
  ctx.lineTo(x1 + 60, y0 - 44);
  stroke(ctx, 10);
  ctx.strokeStyle = "#8a6b4a";
  ctx.lineWidth = 5;
  ctx.stroke();
}
const T_ = (s: RoomState) => s.T;

function drawBathroomInterior(ctx: Ctx, s: RoomState) {
  const { left, hinge, top } = DOOR;
  const ang = s.doorAngle;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, hinge - left, G - top);
  ctx.clip();
  // dark when closed (the light is on inside – a warm line under the door is drawn later)
  ctx.fillStyle = "#b9dcd0";
  ctx.fillRect(left, top, hinge - left, G - top);
  // tile grid
  ctx.strokeStyle = "rgba(23,15,31,0.22)";
  ctx.lineWidth = 3;
  for (let x = left; x < hinge; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, G);
    ctx.stroke();
  }
  for (let y = top; y < G; y += 48) {
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(hinge, y);
    ctx.stroke();
  }
  // cel shadow on the side away from the lamp
  ctx.fillStyle = "rgba(60,110,100,0.35)";
  ctx.fillRect(left, top, 60, G - top);
  // floor
  ctx.fillStyle = "#86a89b";
  ctx.fillRect(left, G - 70, hinge - left, 70);
  // bulb glow (warm, flickers a hair)
  const flick = 0.9 + 0.1 * Math.sin(s.T * 31) * hash(Math.floor(s.T * 12));
  for (let i = 3; i >= 1; i--) {
    ctx.beginPath();
    ctx.arc(1405, top + 34, 40 + i * 42, 0, TAU);
    ctx.fillStyle = `rgba(255,214,120,${0.12 * flick})`;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(1405, top);
  ctx.lineTo(1405, top + 20);
  stroke(ctx, 4);
  ctx.beginPath();
  ctx.arc(1405, top + 38, 20, 0, TAU);
  ctx.fillStyle = "#fff3b0";
  ctx.fill();
  stroke(ctx, 5);
  // tap + dripping water (gravity), bucket and mug
  ctx.beginPath();
  roundedPoly(ctx, [[1290, 1020], [1330, 1020], [1330, 1034], [1300, 1034], [1300, 1060], [1290, 1060]], 4);
  ctx.fillStyle = "#c9d3da";
  ctx.fill();
  stroke(ctx, 4.5);
  const p = frac(s.T * 0.8);
  const dy = 1060 + p * p * 300;
  ctx.globalAlpha = dy < G - 70 ? 1 : 0;
  ctx.beginPath();
  ctx.ellipse(1295, dy, 5, 8, 0, 0, TAU);
  ctx.fillStyle = "#9fdcff";
  ctx.fill();
  ctx.globalAlpha = 1;
  // splash ring on the floor when the drop lands
  const lt = (p - Math.sqrt((G - 70 - 1060) / 300)) * 1.25;
  if (lt > 0 && lt < 0.4) {
    ctx.beginPath();
    ctx.ellipse(1295, G - 62, 8 + lt * 60, 3 + lt * 10, 0, 0, TAU);
    ctx.strokeStyle = `rgba(30,70,110,${0.7 * (1 - lt / 0.4)})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // bucket
  ctx.beginPath();
  roundedPoly(ctx, [[1296, 1250], [1388, 1250], [1376, 1362], [1308, 1362]], 8);
  ctx.fillStyle = "#3d8fd6";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#2a6fae";
  ctx.fillRect(1350, 1240, 60, 130);
  ctx.restore();
  stroke(ctx, 5);
  ctx.beginPath();
  ctx.moveTo(1296, 1256);
  ctx.quadraticCurveTo(1342, 1200, 1388, 1256);
  stroke(ctx, 5);
  // mug (জগ) beside it
  ctx.beginPath();
  roundedPoly(ctx, [[1410, 1314], [1456, 1314], [1452, 1362], [1414, 1362]], 6);
  ctx.fillStyle = "#e64f4f";
  ctx.fill();
  stroke(ctx, 5);
  // steam wisps rising with a slight drift (+x wind from the door)
  if (ang > 0.2) {
    for (let i = 0; i < 4; i++) {
      const q = frac(s.T * 0.25 + i * 0.25);
      ctx.beginPath();
      const sx = 1330 + i * 60 + Math.sin(s.T * 1.3 + i) * 12 + q * 24;
      const sy = 1000 - q * 280;
      ctx.ellipse(sx, sy, 30 + q * 22, 16 + q * 10, 0, 0, TAU);
      ctx.fillStyle = `rgba(255,255,255,${0.22 * (1 - q)})`;
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDoorFrame(ctx: Ctx) {
  const { left, hinge, top } = DOOR;
  ctx.beginPath();
  ctx.rect(left - 24, top - 26, hinge - left + 48, G - top + 26);
  ctx.rect(left, top, hinge - left, G - top);
  ctx.fillStyle = "#e8dcc2";
  ctx.fill("evenodd");
  ctx.beginPath();
  ctx.rect(left - 24, top - 26, hinge - left + 48, G - top + 26);
  stroke(ctx, 7);
  ctx.beginPath();
  ctx.rect(left, top, hinge - left, G - top);
  stroke(ctx, 6);
  // sign
  ctx.beginPath();
  roundedPoly(ctx, [[1370, top - 120], [1440, top - 120], [1440, top - 58], [1370, top - 58]], 10);
  ctx.fillStyle = "#4aa3df";
  ctx.fill();
  stroke(ctx, 5);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(1405, top - 104, 8, 0, TAU);
  ctx.fill();
  ctx.fillRect(1394, top - 92, 22, 24);
}

/** door slab – drawn AFTER the hero (it swings toward the camera) */
export function drawDoorSlab(ctx: Ctx, s: RoomState) {
  const { hinge, top, w } = DOOR;
  const th = s.doorAngle;
  const free = hinge - w * Math.cos(th);
  const sn = Math.sin(th);
  const yT0 = top;
  const yB0 = G;
  const yT1 = top - 46 * sn;
  const yB1 = G + 22 * sn;
  const back = th > Math.PI / 2;
  const base = back ? "#8a552f" : "#b07442";
  const dark = back ? "#6b3f20" : "#8d5a30";
  const P = (u: number, v: number): V2 => {
    const x = lerp(hinge, free, u);
    const yt = lerp(yT0, yT1, u);
    const yb = lerp(yB0, yB1, u);
    return [x, lerp(yt, yb, v)];
  };
  const quad = (u0: number, v0: number, u1: number, v1: number) => {
    const a = P(u0, v0);
    const b = P(u1, v0);
    const c = P(u1, v1);
    const d = P(u0, v1);
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]);
    ctx.lineTo(d[0], d[1]);
    ctx.closePath();
  };
  ctx.beginPath();
  quad(0, 0, 1, 1);
  ctx.fillStyle = base;
  ctx.fill();
  // ONE cel shadow shape: strip on the free-edge side
  ctx.save();
  ctx.beginPath();
  quad(0, 0, 1, 1);
  ctx.clip();
  ctx.beginPath();
  quad(0.72, 0, 1, 1);
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.restore();
  // panels
  for (const [v0, v1] of [[0.07, 0.45], [0.52, 0.93]] as const) {
    ctx.beginPath();
    quad(0.14, v0, 0.86, v1);
    ctx.strokeStyle = "rgba(23,15,31,0.55)";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.beginPath();
  quad(0, 0, 1, 1);
  stroke(ctx, 7);
  // knob
  if (!back) {
    const k = P(0.14, 0.55);
    ctx.beginPath();
    ctx.arc(k[0], k[1], 14 * Math.max(0.35, Math.cos(th)), 0, TAU);
    ctx.fillStyle = "#f0c74a";
    ctx.fill();
    stroke(ctx, 5);
  }
  // light line under the closed door (bulb is on inside)
  if (th < 0.05) {
    ctx.fillStyle = "rgba(255,226,140,0.9)";
    ctx.fillRect(DOOR.left + 2, G - 7, hinge - DOOR.left - 4, 6);
  }
}

/** warm light spill on the floor from the open door (a second visible practical) */
export function drawDoorSpill(ctx: Ctx, s: RoomState) {
  const a = Math.min(1, s.doorAngle / 0.9);
  if (a < 0.02) return;
  ctx.beginPath();
  ctx.moveTo(DOOR.left, G);
  ctx.lineTo(DOOR.hinge, G);
  ctx.lineTo(DOOR.hinge - 120, 1960);
  ctx.lineTo(DOOR.left - 620, 1960);
  ctx.closePath();
  ctx.fillStyle = `rgba(255,214,120,${0.24 * a})`;
  ctx.fill();
}

function drawWallProps(ctx: Ctx, s: RoomState) {
  // wall clock
  const cx = 1010;
  const cy = 520;
  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, TAU);
  ctx.fillStyle = "#fffdf6";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#e6e0cf";
  ctx.beginPath();
  ctx.arc(cx + 28, cy + 28, 66, 0, TAU);
  ctx.arc(cx, cy, 68, 0, TAU);
  ctx.fill("evenodd");
  ctx.restore();
  stroke(ctx, 8);
  ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * 54, cy - Math.cos(a) * 54);
    ctx.lineTo(cx + Math.sin(a) * 62, cy - Math.cos(a) * 62);
    ctx.stroke();
  }
  const sec = Math.floor(s.T);
  const sub = s.T - sec;
  const tick = sub < 0.12 ? Math.sin((sub / 0.12) * Math.PI * 0.5) * 1.2 - (sub > 0.06 ? 0.2 : 0) : 1;
  const sa = ((sec + Math.min(1, tick)) / 60) * TAU;
  const hand = (a: number, l: number, w: number, c: string) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l);
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  };
  hand(((s.T / 3600 / 12) + 0.4) * TAU * 12, 34, 7, ol);
  hand(((s.T / 60 / 60) + 0.13) * TAU, 50, 5, ol);
  hand(sa, 54, 3, "#d62b2b");
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, TAU);
  ctx.fillStyle = "#d62b2b";
  ctx.fill();

  // calendar (page flutters in the breeze)
  ctx.save();
  ctx.translate(868, 470);
  ctx.beginPath();
  roundedPoly(ctx, [[-46, 0], [46, 0], [46, 130], [-46, 130]], 6);
  ctx.fillStyle = "#fff8e1";
  ctx.fill();
  stroke(ctx, 5);
  ctx.fillStyle = "#e8554e";
  ctx.fillRect(-46, 0, 92, 30);
  ctx.strokeRect(-46, 0, 92, 30);
  ctx.fillStyle = "#4b3b5e";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) ctx.fillRect(-34 + c * 20, 46 + r * 22, 12, 10);
  ctx.save();
  ctx.translate(46, 130);
  ctx.rotate(-0.1 - 0.12 * (0.5 + 0.5 * Math.sin(s.T * 3.1)) * 0.8);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-34, 0);
  ctx.lineTo(0, -30);
  ctx.closePath();
  ctx.fillStyle = "#fffdf3";
  ctx.fill();
  stroke(ctx, 3);
  ctx.restore();
  ctx.restore();

  // framed picture – swings from its nail after the door slam
  ctx.save();
  ctx.translate(1180, 400);
  ctx.rotate(s.picSwing);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-52, 130);
  ctx.moveTo(0, 0);
  ctx.lineTo(52, 130);
  stroke(ctx, 3);
  ctx.beginPath();
  roundedPoly(ctx, [[-70, 120], [70, 120], [70, 290], [-70, 290]], 6);
  ctx.fillStyle = "#8a5a36";
  ctx.fill();
  stroke(ctx, 6);
  ctx.beginPath();
  ctx.rect(-54, 136, 108, 138);
  ctx.fillStyle = "#ffd9a0";
  ctx.fill();
  ctx.fillStyle = "#e86f4f";
  ctx.beginPath();
  ctx.arc(8, 215, 24, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#4f7f6a";
  ctx.beginPath();
  ctx.moveTo(-54, 274);
  ctx.lineTo(-20, 196);
  ctx.lineTo(10, 248);
  ctx.lineTo(30, 214);
  ctx.lineTo(54, 274);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.rect(-54, 136, 108, 138);
  stroke(ctx, 4);
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, TAU);
  ctx.fillStyle = "#b8b8b8";
  ctx.fill();
  stroke(ctx, 3);
  ctx.restore();
}

function drawCeiling(ctx: Ctx, s: RoomState) {
  // ceiling fan: continuous spin, slight wobble, slows when the world slows
  const fx = 1000;
  const wob = Math.sin(s.T * 6.1) * 3;
  ctx.save();
  ctx.translate(fx + wob, 0);
  ctx.beginPath();
  ctx.rect(-5, -50, 10, 170);
  ctx.fillStyle = "#6f6a76";
  ctx.fill();
  stroke(ctx, 4);
  const spin = s.T * 2.3 * TAU;
  const blades: { a: number; z: number }[] = [];
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * TAU) / 3;
    blades.push({ a, z: Math.sin(a) });
  }
  blades.sort((a, b) => a.z - b.z);
  ctx.translate(0, 150);
  for (const b of blades) {
    const x = Math.cos(b.a) * 200;
    const y = Math.sin(b.a) * 30;
    const sc = 1 + b.z * 0.18;
    ctx.save();
    ctx.translate(x * 0.52, y * 0.52);
    ctx.rotate(Math.atan2(y, x) * 0.2);
    ctx.scale(sc, sc * 0.5 + 0.3);
    ctx.beginPath();
    ctx.ellipse(0, 0, 112, 25, 0, 0, TAU);
    ctx.fillStyle = b.z > 0 ? "#a68a62" : "#8a7050";
    ctx.fill();
    stroke(ctx, 5);
    ctx.restore();
  }
  // motion-blur disc
  ctx.beginPath();
  ctx.ellipse(0, 0, 216, 36, 0, 0, TAU);
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fill();
  // motor housing
  ctx.beginPath();
  ctx.ellipse(0, -6, 40, 22, 0, 0, TAU);
  ctx.fillStyle = "#8b8794";
  ctx.fill();
  stroke(ctx, 5);
  ctx.restore();

  // tube light (practical) – flickers on bad voltage
  const tx = 1330;
  const ty = 120;
  const fl = hash(Math.floor(s.T * 24) * 1.37);
  const bad = s.flicker;
  const on = s.tubeOn * (bad > 0.01 ? (fl > 0.35 + bad * 0.35 ? 1 : 0.15) : 1);
  ctx.beginPath();
  roundedPoly(ctx, [[tx - 150, ty - 14], [tx + 150, ty - 14], [tx + 150, ty + 14], [tx - 150, ty + 14]], 10);
  ctx.fillStyle = on > 0.5 ? "#f4fbff" : "#cfd6da";
  ctx.fill();
  stroke(ctx, 6);
  if (on > 0.5) {
    ctx.beginPath();
    ctx.moveTo(tx - 150, ty + 16);
    ctx.lineTo(tx + 150, ty + 16);
    ctx.lineTo(tx + 380, 1400);
    ctx.lineTo(tx - 380, 1400);
    ctx.closePath();
    ctx.fillStyle = "rgba(215,238,255,0.09)";
    ctx.fill();
  }
}

function drawLizard(ctx: Ctx, s: RoomState) {
  const x = s.lizardX;
  const y = 300;
  const T = s.T;
  const mov = Math.sin(T * 0.6) > 0.7 ? 1 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12 + Math.sin(T * 0.5) * 0.02);
  const tail = Math.sin(T * 2.2) * 14;
  // tail
  ctx.beginPath();
  ctx.moveTo(-40, 0);
  ctx.bezierCurveTo(-80, 6 + tail, -110, -14 - tail, -150, 8 + tail * 0.5);
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.strokeStyle = ol;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#d9b987";
  ctx.stroke();
  // legs
  const stepP = mov ? Math.sin(T * 9) * 6 : 0;
  for (const [lx, ly, d] of [[-24, 10, 1], [26, 10, -1], [-20, -8, -1], [28, -8, 1]] as const) {
    ctx.beginPath();
    ctx.moveTo(lx, ly * 0.4);
    ctx.lineTo(lx + 12 * d + stepP * d, ly * 2.2);
    ctx.lineTo(lx + 22 * d, ly * 2.2 + 4);
    ctx.lineWidth = 9;
    ctx.strokeStyle = ol;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#d9b987";
    ctx.stroke();
  }
  // body
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 15 + Math.sin(T * 2) * 1, 0, 0, TAU);
  ctx.fillStyle = "#e6c99a";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#cfae7c";
  ctx.fillRect(-60, 3, 120, 20);
  ctx.restore();
  stroke(ctx, 5);
  // head
  ctx.save();
  ctx.translate(52, -2);
  ctx.rotate(0.15 + Math.sin(T * 0.8) * 0.12);
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 14, 0, 0, TAU);
  ctx.fillStyle = "#e6c99a";
  ctx.fill();
  stroke(ctx, 5);
  ctx.beginPath();
  ctx.arc(8, -6, 6, 0, TAU);
  ctx.fillStyle = "#fff";
  ctx.fill();
  stroke(ctx, 3);
  ctx.beginPath();
  ctx.arc(10, -6, 2.5, 0, TAU);
  ctx.fillStyle = ol;
  ctx.fill();
  // throat pulse when it chirps
  if (s.lizardTik > 0.02) {
    ctx.beginPath();
    ctx.ellipse(6, 10, 9 + s.lizardTik * 6, 6 + s.lizardTik * 5, 0, 0, TAU);
    ctx.fillStyle = "#f08a8f";
    ctx.fill();
    stroke(ctx, 3);
  }
  ctx.restore();
  ctx.restore();
  if (s.lizardTik > 0.05) {
    ctx.save();
    ctx.translate(x + 100, y - 50 - s.lizardTik * 10);
    ctx.rotate(-0.1);
    ctx.font = '900 40px "Noto Sans Bengali", "Hind Siliguri", sans-serif';
    ctx.textAlign = "left";
    ctx.lineWidth = 8;
    ctx.strokeStyle = ol;
    ctx.fillStyle = "#fff3a0";
    ctx.strokeText("টিক্ টিক্ টিক্", 0, 0);
    ctx.fillText("টিক্ টিক্ টিক্", 0, 0);
    ctx.restore();
  }
}

function drawFloor(ctx: Ctx, s: RoomState, x0: number, x1: number) {
  const y1 = 2100;
  ctx.fillStyle = "#e3cfa6";
  ctx.fillRect(x0, G, x1 - x0, y1 - G);
  // skirting
  ctx.fillStyle = "#b99a63";
  ctx.fillRect(x0, G - 6, x1 - x0, 12);
  // far tiles row bands (cel): alternating darker rows
  const rows = [0, 40, 95, 165, 255, 370, 515, 700];
  for (let i = 0; i < rows.length - 1; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = "rgba(180,140,80,0.16)";
      ctx.fillRect(x0, G + rows[i], x1 - x0, rows[i + 1] - rows[i]);
    }
    ctx.beginPath();
    ctx.moveTo(x0, G + rows[i]);
    ctx.lineTo(x1, G + rows[i]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(23,15,31,0.28)";
    ctx.stroke();
  }
  const vp = 1000;
  for (let x = Math.floor((x0 - 1200) / 200) * 200; x < x1 + 1200; x += 200) {
    ctx.beginPath();
    ctx.moveTo(x, G);
    ctx.lineTo(vp + (x - vp) * 2.9, G + 700);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(23,15,31,0.28)";
    ctx.stroke();
  }
  // window daylight on the floor: light shape + cast bar shadows (light from upper-left)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(WIN.x0, G);
  ctx.lineTo(WIN.x1, G);
  ctx.lineTo(WIN.x1 + 420, G + 380);
  ctx.lineTo(WIN.x0 + 150, G + 380);
  ctx.closePath();
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = "rgba(60,70,90,0.22)";
  for (const bx of [290, 385, 480, 575]) {
    ctx.beginPath();
    ctx.moveTo(bx - 8, G);
    ctx.lineTo(bx + 8, G);
    ctx.lineTo(bx + 8 + 330, G + 380);
    ctx.lineTo(bx - 8 + 330, G + 380);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawDoorSpill(ctx, s);
}

/* ------------------------------------------------------------------ */
/* FLY (living animal reacting to the hero)                           */
/* ------------------------------------------------------------------ */
export function drawFly(ctx: Ctx, s: RoomState) {
  if (!s.fly.on) return;
  const { x, y } = s.fly;
  const fl = Math.sin(s.T * 90) * 0.5 + 0.5;
  ctx.save();
  ctx.translate(x, y);
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(d * 7, -8, 9, 5 + fl * 4, d * -0.6, 0, TAU);
    ctx.fillStyle = "rgba(220,240,255,0.85)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ol;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 6, 0, 0, TAU);
  ctx.fillStyle = "#1c1824";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-6, -2, 3, 0, TAU);
  ctx.fillStyle = "#c33";
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* FOREGROUND layer (screen-space-ish parallax: moves faster)         */
/* ------------------------------------------------------------------ */
export function drawForeground(ctx: Ctx, s: RoomState, cam: { cx: number; cy: number; z: number }, rainAmt: number) {
  const T = s.T;
  const vw = 1080 / cam.z;
  const vh = 1920 / cam.z;
  const L = cam.cx - vw / 2;
  const Tp = cam.cy - vh / 2;
  const px = cam.cx * 0.35; // closer layer → extra scroll
  // dust motes drifting in the window light (they float on air currents, not up/down by themselves)
  for (let i = 0; i < 26; i++) {
    const x = L + ((hash(i * 7.3) * vw * 1.2 + T * (8 + hash(i) * 14) * WIND - px) % (vw * 1.2));
    const y = Tp + ((hash(i * 2.9) * vh + T * (4 + hash(i + 5) * 8)) % vh);
    ctx.globalAlpha = 0.25 + 0.35 * hash(i * 1.1);
    ctx.beginPath();
    ctx.arc(x, y, (2 + hash(i * 3.1) * 3) / cam.z + 1, 0, TAU);
    ctx.fillStyle = "#fffbe8";
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // near rain streaks blowing past the lens (only when the window is in view)
  if (rainAmt > 0.02) {
    ctx.strokeStyle = `rgba(235,245,255,${0.35 * rainAmt})`;
    ctx.lineCap = "round";
    for (let i = 0; i < 16; i++) {
      const sp = 1500 + hash(i * 3.3) * 800;
      const y = Tp + ((hash(i * 5.7) * vh + T * sp) % (vh + 200)) - 100;
      const x = L + ((hash(i * 1.9) * vw + T * sp * 0.22 + y * 0.22) % vw);
      ctx.lineWidth = (5 + hash(i) * 4) / cam.z;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 24 / cam.z, y + 110 / cam.z);
      ctx.stroke();
    }
  }
  // hanging wire with a small dangling plug swaying across the top (foreground, parallax)
  ctx.save();
  ctx.translate(-px * 0.2, 0);
  ctx.beginPath();
  const wy = Tp + 34;
  ctx.moveTo(L - 100, wy);
  for (let i = 0; i <= 12; i++) {
    const x = L - 100 + (i / 12) * (vw + 200);
    const y = wy + Math.sin((i / 12) * Math.PI) * 50 + Math.sin(T * 1.2 + i * 0.5) * 3;
    ctx.lineTo(x, y);
  }
  ctx.lineWidth = 5 / cam.z + 2;
  ctx.strokeStyle = "#1c1624";
  ctx.stroke();
  ctx.restore();
}

export { clamp };
