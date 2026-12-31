// The living doctor's chamber. Every element MOVES on its own cycle, REACTS to the story, or is FUNCTIONAL.
// ONE key light: afternoon sun from camera-left (through an off-screen window). One wind direction: to the right.
import { V, clamp, fract, hash, lerp, sstep, vec, vnoise } from "./math";
import { Ctx, ENV, shape, circle, ellipse, capsule, blob, poly, rrect, line, mix, ink, rgba } from "./cel";

export const FLOOR_Y = 752; // wall base
export const GROUND_Y = 774; // where feet stand
export const X0 = 430;
export const CEIL_Y = 70;
export const DOOR = { hx: 110, w: 100, top: 392 };
export const DESK = { x0: 400, x1: 700, top: 668 };
export const WIND = 1; // +x

export interface Cam { x: number; y: number; z: number; }
export interface WorldState {
  t: number; doorAng: number; docChairX: number; patChairX: number; shake: number; frameAng: number; shelf: number;
  extraReact: number; fanSpeed: number; clockT: number; handover: number; patChairTilt: number;
}

export function layer(c: Ctx, cam: Cam, W: number, H: number, p: number, fn: () => void) {
  c.save();
  c.translate(W / 2, H / 2);
  c.scale(cam.z, cam.z);
  c.translate(-(X0 + (cam.x - X0) * p), -cam.y);
  fn();
  c.restore();
}

const COL = {
  wall: "#f4e5bf", wallS: "#dcc59a", dado: "#7cc2ae", dadoS: "#5aa294", trim: "#efd9a0", ceil: "#e6d7ae", ceilS: "#cdb98c",
  floor: "#cf8a62", floorS: "#b06a56", floorL: "#e2a278", wood: "#a86f45", woodS: "#7e4e4a", woodD: "#5e3548", woodL: "#c58a58",
  sun: "#ffe9a8",
};

function R(c: Ctx, x: number, y: number, w: number, h: number, fill: string, outline?: string, lw = 2) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  if (outline) {
    c.strokeStyle = outline;
    c.lineWidth = lw;
    c.strokeRect(x, y, w, h);
  }
}

// ===================== BACK WALL LAYER =====================
export function drawRoom(c: Ctx, ws: WorldState, cam: Cam, W: number, H: number) {
  const t = ws.t;
  // ---- FAR layer: the outside seen through the window (slowest parallax) ----
  layer(c, cam, W, H, 0.96, () => {
    // ceiling + wall + dado
    R(c, -600, -900, 2000, CEIL_Y + 900, COL.ceil);
    R(c, -600, CEIL_Y - 14, 2000, 14, COL.ceilS);
    R(c, -600, CEIL_Y, 2000, FLOOR_Y - CEIL_Y, COL.wall);
    R(c, -600, CEIL_Y, 2000, 26, COL.wallS); // ambient-occlusion band under ceiling
    R(c, -600, 566, 2000, FLOOR_Y - 566, COL.dado);
    R(c, -600, 558, 2000, 10, COL.trim, "#b99a62", 1.5);
    R(c, -600, 566, 2000, 8, COL.dadoS);
    R(c, -600, FLOOR_Y - 14, 2000, 14, mix(COL.dado, "#3a2a6a", 0.28)); // skirting occlusion
    // window
    const wx = 245, wy = 215, ww = 120, wh = 220;
    c.save();
    c.beginPath();
    c.rect(wx, wy, ww, wh);
    c.clip();
    outside(c, t, wx, wy, ww, wh, cam);
    c.restore();
    // glass reflections drift across
    c.save();
    c.beginPath();
    c.rect(wx, wy, ww, wh);
    c.clip();
    const gl = ((t * 6) % 220) - 60;
    c.fillStyle = "rgba(255,255,255,0.16)";
    c.beginPath();
    c.moveTo(wx + gl, wy + wh);
    c.lineTo(wx + gl + 26, wy + wh);
    c.lineTo(wx + gl + 76, wy);
    c.lineTo(wx + gl + 50, wy);
    c.fill();
    c.restore();
    c.strokeStyle = ink(COL.wood);
    c.lineWidth = 7;
    c.strokeRect(wx, wy, ww, wh);
    c.strokeStyle = COL.wood;
    c.lineWidth = 4;
    c.strokeRect(wx, wy, ww, wh);
    line(c, [vec(wx + ww / 2, wy), vec(wx + ww / 2, wy + wh)], COL.wood, 5);
    line(c, [vec(wx, wy + wh * 0.45), vec(wx + ww, wy + wh * 0.45)], COL.wood, 5);
    R(c, wx - 10, wy + wh + 2, ww + 20, 9, COL.woodL, ink(COL.wood), 2); // sill
    // curtains billow with the wind (+x) and settle
    curtain(c, t, wx - 6, wy - 12, 38, 252, 1);
    curtain(c, t, wx + ww + 6, wy - 12, 38, 252, -1);
    c.fillStyle = COL.woodD;
    c.fillRect(wx - 22, wy - 18, ww + 44, 7);
    // sun patch cast on the back wall by the OFF-SCREEN left window (the scene's single key light)
    const dx = Math.sin(t * 0.05) * 5;
    c.save();
    c.beginPath();
    c.rect(-600, CEIL_Y, 2000, FLOOR_Y - CEIL_Y);
    c.clip();
    c.fillStyle = "rgba(255,236,160,0.5)";
    c.beginPath();
    c.moveTo(398 + dx, 262);
    c.lineTo(528 + dx, 292);
    c.lineTo(528 + dx, 520);
    c.lineTo(398 + dx, 488);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(244,229,191,0.85)"; // window-bar shadows inside the patch
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(463 + dx, 277);
    c.lineTo(463 + dx, 504);
    c.moveTo(398 + dx, 375);
    c.lineTo(528 + dx, 404);
    c.stroke();
    c.restore();

    // wall clock — hands tick/move
    clock(c, ws, 480, 196, 30);
    // anatomy poster with a beating heart
    poster(c, t, 574, 246);
    // framed certificate swings after slams
    certificate(c, ws, 676, 214);
    // shelf with bottles that wobble
    shelf(c, ws, 640, 340);
    // door + corridor + waiting extra
    door(c, ws);
  });
  // ---- ceiling fan (mid-far) ----
  layer(c, cam, W, H, 0.98, () => fan(c, ws, 450, CEIL_Y));
  // ---- floor (action plane) ----
  layer(c, cam, W, H, 1, () => floor(c, ws));
}

function outside(c: Ctx, t: number, x: number, y: number, w: number, h: number, cam: Cam) {
  const par = (cam.x - X0) * -0.35; // extra parallax: the street is far away
  c.save();
  c.translate(par * 0.3, 0);
  R(c, x - 40, y, w + 80, h * 0.42, "#6fbdf0");
  R(c, x - 40, y + h * 0.42, w + 80, h * 0.2, "#9bd6f7");
  R(c, x - 40, y + h * 0.62, w + 80, h * 0.2, "#cdeafc");
  // sun (outside, upper-left — matches the key light direction)
  c.fillStyle = "rgba(255,247,200,0.45)";
  c.beginPath();
  c.arc(x + 16, y + 20, 30, 0, 7);
  c.fill();
  c.fillStyle = "#fff6c0";
  c.beginPath();
  c.arc(x + 16, y + 20, 15, 0, 7);
  c.fill();
  // clouds drift with the wind
  for (let i = 0; i < 3; i++) {
    const sp = 5 + i * 2.5;
    const cx = x - 60 + ((t * sp + i * 90) % (w + 140));
    const cy = y + 22 + i * 36;
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.ellipse(cx, cy, 26, 8, 0, 0, 7);
    c.ellipse(cx + 14, cy - 6, 16, 9, 0, 0, 7);
    c.ellipse(cx - 12, cy - 4, 12, 7, 0, 0, 7);
    c.fill();
    c.fillStyle = "#d9e6fb";
    c.beginPath();
    c.ellipse(cx + 4, cy + 4, 24, 4, 0, 0, 7);
    c.fill();
  }
  // far buildings
  const bld = [[0, 52, 30], [28, 74, 24], [52, 46, 34], [86, 64, 26], [112, 58, 30]];
  bld.forEach(([bx, bh, bw], i) => {
    R(c, x + bx - 8, y + h * 0.78 - bh, bw, bh + 40, i % 2 ? "#b4c4de" : "#a9b9d6");
    for (let k = 0; k < 4; k++) R(c, x + bx - 4 + (k % 2) * 11, y + h * 0.78 - bh + 8 + Math.floor(k / 2) * 16, 6, 8, "#f6e6a6");
  });
  // tree swaying branch by branch
  const sway = Math.sin(t * 1.2) * 0.035 + vnoise(t * 0.6, 3) * 0.03;
  c.save();
  c.translate(x + 96, y + h * 0.8);
  c.rotate(sway);
  c.fillStyle = "#7a5238";
  c.fillRect(-4, -70, 8, 74);
  for (let i = 0; i < 5; i++) {
    const a = Math.sin(t * 1.9 + i * 1.3) * 3;
    c.fillStyle = i % 2 ? "#4aa05a" : "#5cb868";
    c.beginPath();
    c.arc(-14 + i * 8 + a, -78 - (i % 3) * 10, 17, 0, 7);
    c.fill();
  }
  c.restore();
  // leaves fall (slower than stones, downwind)
  for (let i = 0; i < 3; i++) {
    const p = fract(t * 0.13 + i * 0.37);
    c.fillStyle = "#6cc070";
    c.beginPath();
    c.ellipse(x + 80 + p * 50 + Math.sin(p * 14 + i) * 6, y + 40 + p * 150, 3.2, 1.6, p * 9, 0, 7);
    c.fill();
  }
  // street + rickshaw (wheels roll without sliding) + pedestrian
  R(c, x - 40, y + h * 0.8, w + 80, h * 0.2, "#8c8aa0");
  R(c, x - 40, y + h * 0.8, w + 80, 4, "#b9b7cc");
  const per = 15;
  const rp = (t + 1.0) % per;
  const rx = x - 70 + rp * 36;
  rickshaw(c, rx, y + h * 0.8 + 18, t);
  const pp = (t + 6) % 19;
  walker(c, x + w + 40 - pp * 22, y + h * 0.8 + 14, t);
  // crow
  const cp = (t + 3) % 11;
  if (cp < 6) {
    const bx = x - 20 + cp * 34;
    const by = y + 30 + Math.sin(cp * 2.2) * 10 - cp * 3;
    const fl = Math.sin(t * 17) * 7;
    line(c, [vec(bx - 8, by - fl), vec(bx, by), vec(bx + 8, by - fl)], "#2a2540", 2.2);
  }
  c.restore();
}
function rickshaw(c: Ctx, x: number, y: number, t: number) {
  const r = 10;
  const rot = x / r;
  const wheel = (wx: number) => {
    c.strokeStyle = "#2a2540";
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(wx, y, r, 0, 7);
    c.stroke();
    for (let i = 0; i < 6; i++) {
      const a = rot + (i * Math.PI) / 3;
      line(c, [vec(wx, y), vec(wx + Math.cos(a) * r, y + Math.sin(a) * r)], "#6a6580", 1);
    }
  };
  wheel(x - 22);
  wheel(x + 20);
  R(c, x - 22, y - 12, 46, 6, "#e8503c", "#7a2230", 1.5);
  c.fillStyle = "#ffd23c";
  c.beginPath();
  c.moveTo(x - 24, y - 12);
  c.quadraticCurveTo(x - 20, y - 34, x + 2, y - 30);
  c.lineTo(x + 2, y - 12);
  c.fill();
  c.strokeStyle = "#7a2230";
  c.lineWidth = 1.5;
  c.stroke();
  // rider pedals
  const ph = rot * 1.2;
  c.fillStyle = "#5a7ad8";
  c.beginPath();
  c.arc(x + 28, y - 26 + Math.sin(ph * 2) * 0.8, 4.2, 0, 7);
  c.fill();
  R(c, x + 24, y - 21, 8, 12, "#c0392b");
  line(c, [vec(x + 28, y - 9), vec(x + 28 + Math.cos(ph) * 5, y - 2 + Math.sin(ph) * 3)], "#3a2a4a", 2.6);
  line(c, [vec(x + 28, y - 9), vec(x + 28 - Math.cos(ph) * 5, y - 2 - Math.sin(ph) * 3)], "#3a2a4a", 2.6);
  line(c, [vec(x + 20, y), vec(x + 28, y - 10)], "#555", 1.5);
}
function walker(c: Ctx, x: number, y: number, t: number) {
  const ph = t * 5 + x * 0.1;
  line(c, [vec(x, y - 12), vec(x + Math.sin(ph) * 5, y + 4)], "#2a2540", 3);
  line(c, [vec(x, y - 12), vec(x - Math.sin(ph) * 5, y + 4)], "#2a2540", 3);
  R(c, x - 5, y - 30, 10, 20, "#e2744b");
  c.fillStyle = "#c98d62";
  c.beginPath();
  c.arc(x, y - 35, 5.4, 0, 7);
  c.fill();
  line(c, [vec(x, y - 27), vec(x + Math.sin(-ph) * 5, y - 14)], "#c98d62", 2.4);
}

function curtain(c: Ctx, t: number, x: number, y: number, w: number, h: number, dir: number) {
  // wind from the left -> both curtains billow to the right (+x); gusts rise and fall
  const gust = 0.55 + 0.45 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1);
  const pts: V[] = [vec(x, y)];
  const n = 6;
  const wob = (k: number) => (Math.sin(t * 1.6 + k * 1.1) * 3 + 5 + 9 * gust * k) * 1;
  const fold = dir > 0 ? 1 : 1;
  for (let i = 0; i <= n; i++) pts.push(vec(x + w * dir * 0.5 * (1 + (i % 2 ? 0.2 : -0.1)) + wob(i / n) * fold, y + (h * i) / n));
  pts.push(vec(x, y + h));
  shape(c, poly(pts), { fill: "#f0867a", shade: "#c95f73", shift: 8, outline: ink("#f0867a"), lw: 2.2 });
}

function clock(c: Ctx, ws: WorldState, x: number, y: number, r: number) {
  shape(c, circle(x, y, r + 5), { fill: COL.woodL, shade: COL.woodS, shift: 4, outline: ink(COL.wood), lw: 2.4 });
  shape(c, circle(x, y, r), { fill: "#fffaf0", shade: "#d9d4ee", shift: 6, outline: ink("#fffaf0", 0.5), lw: 1.5 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(c, [vec(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84), vec(x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94)], "#3a2a4a", 2);
  }
  const s = ws.clockT;
  const sec = Math.floor(s) + sstep((s % 1) * 6) * 0.9 + Math.sin((s % 1) * 24) * 0.0; // tick-tick
  const hr = (s / 43200) * 2 * Math.PI - Math.PI / 2;
  const mn = (s / 3600) * 2 * Math.PI - Math.PI / 2;
  line(c, [vec(x, y), vec(x + Math.cos(hr) * r * 0.5, y + Math.sin(hr) * r * 0.5)], "#2a1a3a", 3.4);
  line(c, [vec(x, y), vec(x + Math.cos(mn) * r * 0.76, y + Math.sin(mn) * r * 0.76)], "#2a1a3a", 2.6);
  const sa = (sec / 60) * Math.PI * 2 - Math.PI / 2;
  line(c, [vec(x - Math.cos(sa) * 6, y - Math.sin(sa) * 6), vec(x + Math.cos(sa) * r * 0.86, y + Math.sin(sa) * r * 0.86)], "#d6463f", 1.4);
  c.fillStyle = "#d6463f";
  c.beginPath();
  c.arc(x, y, 2.4, 0, 7);
  c.fill();
}

function poster(c: Ctx, t: number, x: number, y: number) {
  shape(c, rrect(x - 44, y - 6, 88, 134, 4), { fill: "#fffdf3", shade: "#e0daf0", shift: 5, outline: ink("#fffdf3"), lw: 2.4 });
  c.fillStyle = "#3a5aa0";
  c.font = "700 9px sans-serif";
  c.textAlign = "center";
  c.fillText("BODY", x, y + 8);
  // body silhouette
  c.fillStyle = "#f0c8a0";
  c.beginPath();
  c.arc(x, y + 28, 11, 0, 7);
  c.fill();
  c.strokeStyle = "#a86a50";
  c.lineWidth = 1.5;
  c.stroke();
  R(c, x - 14, y + 40, 28, 40, "#f0c8a0", "#a86a50", 1.5);
  R(c, x - 12, y + 80, 10, 36, "#f0c8a0", "#a86a50", 1.5);
  R(c, x + 2, y + 80, 10, 36, "#f0c8a0", "#a86a50", 1.5);
  // beating heart
  const b = 1 + Math.max(0, Math.sin(t * 7)) * 0.28 * (Math.sin(t * 3.5) > -0.2 ? 1 : 0.2);
  c.save();
  c.translate(x + 3, y + 54);
  c.scale(b, b);
  c.fillStyle = "#e23a55";
  c.beginPath();
  c.moveTo(0, 6);
  c.bezierCurveTo(-10, -2, -6, -10, 0, -4);
  c.bezierCurveTo(6, -10, 10, -2, 0, 6);
  c.fill();
  c.restore();
  line(c, [vec(x - 4, y + 48), vec(x - 4, y + 70)], "#7fb0e0", 2);
  line(c, [vec(x + 6, y + 50), vec(x + 8, y + 72)], "#9ad08a", 2);
}

function certificate(c: Ctx, ws: WorldState, x: number, y: number) {
  c.save();
  c.translate(x, y - 22);
  c.rotate(ws.frameAng);
  line(c, [vec(0, 0), vec(-26, 22)], "#6a4a3a", 1.4);
  line(c, [vec(0, 0), vec(26, 22)], "#6a4a3a", 1.4);
  c.translate(0, 22);
  shape(c, rrect(-34, 0, 68, 50, 3), { fill: "#fff6dc", shade: "#e0d2b6", shift: 4, outline: ink(COL.wood), lw: 4 });
  R(c, -26, 10, 52, 3, "#c9a03a");
  R(c, -22, 20, 44, 2, "#b8a888");
  R(c, -22, 27, 36, 2, "#b8a888");
  c.fillStyle = "#d6463f";
  c.beginPath();
  c.arc(20, 38, 5, 0, 7);
  c.fill();
  c.restore();
}

function shelf(c: Ctx, ws: WorldState, x: number, y: number) {
  const w = ws.shelf;
  R(c, x - 6, y + 2, 132, 7, COL.woodL, ink(COL.wood), 2);
  line(c, [vec(x + 6, y + 9), vec(x + 6, y + 26)], COL.wood, 4);
  line(c, [vec(x + 110, y + 9), vec(x + 110, y + 26)], COL.wood, 4);
  const bottles: [number, number, string][] = [[14, 36, "#e8963c"], [38, 44, "#58b0d8"], [60, 30, "#8ac96a"], [82, 40, "#c878d8"]];
  bottles.forEach(([bx, bh, col], i) => {
    c.save();
    c.translate(x + bx, y + 2);
    c.rotate(w * (0.9 + i * 0.2) * Math.sin(ws.t * 22 + i));
    shape(c, rrect(-9, -bh, 18, bh, 4), { fill: col, shade: mix(col, "#2a1a6a", 0.35), shift: 5, outline: ink(col), lw: 2 });
    R(c, -4, -bh - 8, 8, 9, "#f4efe0", ink("#f4efe0"), 1.5);
    R(c, -7, -bh * 0.7, 14, 10, "#fffaf0");
    c.restore();
  });
  // books lean
  R(c, x + 92, y - 34, 9, 36, "#d6463f", ink("#d6463f"), 1.5);
  R(c, x + 101, y - 30, 8, 32, "#3a5aa0", ink("#3a5aa0"), 1.5);
}

function fan(c: Ctx, ws: WorldState, x: number, y: number) {
  const t = ws.t;
  const wob = Math.sin(t * 1.7) * 1.4;
  c.save();
  c.translate(x + wob * 0.4, 0);
  line(c, [vec(0, y), vec(wob * 0.5, y + 44)], "#6a4a5a", 4);
  const fy = y + 50;
  shape(c, ellipse(wob * 0.5, fy, 24, 11), { fill: "#b8a0c8", shade: "#8070a8", shift: 5, outline: ink("#b8a0c8"), lw: 2.2 });
  const om = ws.fanSpeed * 16;
  const th = t * om;
  const blades = [0, 1, 2, 3].map((i) => th + (i * Math.PI) / 2);
  // motion blur ring
  c.fillStyle = `rgba(150,110,80,${0.1 + 0.12 * Math.min(1, ws.fanSpeed)})`;
  c.beginPath();
  c.ellipse(wob * 0.5, fy + 5, 96, 12, 0, 0, 7);
  c.fill();
  blades
    .map((a) => ({ a, z: Math.sin(a) }))
    .sort((p, q) => p.z - q.z)
    .forEach(({ a, z }) => {
      const tx = Math.cos(a) * 94;
      const ty = Math.sin(a) * 11;
      const col = z < 0 ? "#7e5238" : "#a8703f";
      shape(c, capsule(vec(wob * 0.5, fy + 5), vec(wob * 0.5 + tx, fy + 5 + ty), 6, 11 * (0.5 + 0.5 * Math.abs(Math.cos(a)))), { fill: col, shade: mix(col, "#2a1a4a", 0.35), shift: 3, outline: ink(col), lw: 1.8 });
    });
  c.restore();
}

function floor(c: Ctx, ws: WorldState) {
  const t = ws.t;
  R(c, -600, FLOOR_Y, 2000, 700, COL.floor);
  R(c, -600, FLOOR_Y, 2000, 16, COL.floorS); // occlusion where wall meets floor
  // tile seams in perspective
  c.strokeStyle = rgba(COL.floorS, 0.75);
  c.lineWidth = 2;
  for (let k = 0; k < 9; k++) {
    const yy = FLOOR_Y + Math.pow(k + 0.6, 1.55) * 9;
    line(c, [vec(-600, yy), vec(1400, yy)], rgba(COL.floorS, 0.75), 2);
  }
  for (let i = -14; i < 22; i++) {
    const xt = 430 + i * 60;
    const xb = 430 + i * 150;
    line(c, [vec(xt, FLOOR_Y), vec(xb, 1500)], rgba(COL.floorS, 0.75), 2);
  }
  // sun patch on the floor (same key light), drifts slowly
  const dx = Math.sin(t * 0.05) * 6;
  c.fillStyle = "rgba(255,226,150,0.38)";
  c.beginPath();
  c.moveTo(300 + dx, 770);
  c.lineTo(470 + dx, 770);
  c.lineTo(560 + dx, 930);
  c.lineTo(350 + dx, 930);
  c.fill();
  // corridor light spills when the door is open (a visible second practical source)
  const open = sstep(ws.doorAng / 1.2);
  if (open > 0.02) {
    c.fillStyle = `rgba(255,246,205,${0.42 * open})`;
    c.beginPath();
    c.moveTo(118, 752);
    c.lineTo(212, 752);
    c.lineTo(330, 960);
    c.lineTo(150, 960);
    c.fill();
  }
}

// ===================== DOOR (functional) + corridor + waiting-room extra =====================
function door(c: Ctx, ws: WorldState) {
  const { hx, w, top } = DOOR;
  const ang = ws.doorAng;
  const bottom = FLOOR_Y;
  // frame
  R(c, hx - 12, top - 14, w + 24, bottom - top + 14, COL.woodD);
  // corridor (bright warm light)
  R(c, hx, top, w, bottom - top, "#fff0c4");
  R(c, hx, top + 150, w, bottom - top - 150, "#f6dca0");
  R(c, hx, bottom - 14, w, 14, "#d8b27c");
  // distant corridor window
  R(c, hx + 62, top + 40, 30, 60, "#bfe6fb", "#a07850", 2);
  // bench + waiting extra
  R(c, hx + 6, bottom - 60, 80, 8, "#9a6a48", "#5e3548", 1.5);
  line(c, [vec(hx + 12, bottom - 52), vec(hx + 12, bottom)], "#5e3548", 4);
  line(c, [vec(hx + 80, bottom - 52), vec(hx + 80, bottom)], "#5e3548", 4);
  if (ang > 0.2) extra(c, ws, hx + 46, bottom - 60);
}

/** the door leaf is drawn AFTER characters so a person behind it (or leaving through it) is correctly hidden */
export function doorLeaf(c: Ctx, ws: WorldState) {
  const { hx, w, top } = DOOR;
  const ang = ws.doorAng;
  const bottom = FLOOR_Y;
  // leaf (hinged at left, swings toward the viewer: perspective trapezoid)
  const cw = Math.cos(ang);
  const sn = Math.sin(ang);
  const lw = Math.max(5, w * cw);
  const grow = 26 * sn;
  const pts = [vec(hx, top), vec(hx + lw, top - grow), vec(hx + lw, bottom + grow * 0.4), vec(hx, bottom)];
  const shadeK = 0.15 + sn * 0.3;
  shape(c, poly(pts), {
    fill: mix("#b97d4c", "#8a5a55", shadeK), shade: "#8c5a50", shift: 7, outline: ink("#b97d4c"), lw: 3,
    details: (cc) => {
      const p = (k: number, yk: number) => vec(hx + lw * k, lerp(top, top - grow, k) * (1 - yk) + lerp(bottom, bottom + grow * 0.4, k) * yk);
      cc.strokeStyle = rgba("#6a3f44", 0.7);
      cc.lineWidth = 2.2;
      for (const [a, b] of [[0.14, 0.08], [0.14, 0.52]] as number[][]) {
        const p0 = p(a, b);
        const p1 = p(0.86, b);
        const p2 = p(0.86, b + 0.38);
        const p3 = p(a, b + 0.38);
        cc.beginPath();
        cc.moveTo(p0.x, p0.y);
        cc.lineTo(p1.x, p1.y);
        cc.lineTo(p2.x, p2.y);
        cc.lineTo(p3.x, p3.y);
        cc.closePath();
        cc.stroke();
      }
    },
  });
  const hp = vec(hx + lw * 0.88, (top + bottom) / 2 + 14);
  c.fillStyle = "#e9c46a";
  c.beginPath();
  c.arc(hp.x, hp.y, 4.4, 0, 7);
  c.fill();
  c.strokeStyle = "#7a5a2a";
  c.lineWidth = 1.5;
  c.stroke();
}
function extra(c: Ctx, ws: WorldState, x: number, y: number) {
  const t = ws.t;
  const r = ws.extraReact;
  const br = Math.sin(t * 2.2) * 0.8;
  // body (seated, newspaper) — reacts to shouts: lowers paper, eyes widen, flinches
  const flinch = r * 3;
  shape(c, rrect(x - 14, y - 44 + br - flinch, 28, 40, 9), { fill: "#e2a03c", shade: "#b87a3c", shift: 6, outline: ink("#e2a03c"), lw: 2 });
  shape(c, capsule(vec(x - 8, y - 6), vec(x - 14, y + 2), 6, 5), { fill: "#2f3a70", shade: "#202450", shift: 3, outline: ink("#2f3a70"), lw: 1.6 });
  const hy = y - 56 + br - flinch;
  shape(c, circle(x, hy, 12), { fill: "#c98d62", shade: "#ac6a5e", shift: 5, outline: ink("#c98d62"), lw: 2 });
  shape(c, ellipse(x - 1, hy - 8, 12, 6), { fill: "#2a2430", outline: null });
  const bl = fract(t / 3.1) < 0.04 ? 0.1 : 1;
  for (const sd of [-4.5, 4.5]) {
    c.fillStyle = "#fff";
    c.beginPath();
    c.ellipse(x + sd + r * -2, hy - 1, 3 + r * 1.4, 3.4 * bl + r * 1.2, 0, 0, 7);
    c.fill();
    c.fillStyle = "#1a1020";
    c.beginPath();
    c.arc(x + sd - 1.5 - r * 2, hy - 1, 1.6, 0, 7);
    c.fill();
  }
  line(c, [vec(x - 8, hy - 7 - r * 3), vec(x - 2, hy - 8 - r * 3.5)], "#2a2430", 1.6);
  line(c, [vec(x + 2, hy - 8 - r * 3.5), vec(x + 8, hy - 7 - r * 3)], "#2a2430", 1.6);
  c.fillStyle = "#6a1a2a";
  c.beginPath();
  c.ellipse(x - 1, hy + 6, 3 + r * 1.5, 1 + r * 3.2, 0, 0, 7);
  c.fill();
  // newspaper drops from the face when startled
  const pd = r * 20;
  c.save();
  c.translate(x - 4, y - 36 + pd + br);
  c.rotate(-0.08 - r * 0.25);
  shape(c, rrect(-18, -22, 36, 34, 2), { fill: "#f4f1e6", shade: "#cfc9de", shift: 4, outline: "#6a6580", lw: 1.5 });
  for (let k = 0; k < 4; k++) R(c, -14, -17 + k * 6, 28, 2, "#8a859c");
  c.restore();
}

// ===================== MID LAYER PIECES (drawn between characters) =====================
export function drawDocChair(c: Ctx, ws: WorldState) {
  const x = ws.docChairX;
  const y = GROUND_Y;
  // swivel chair: rolling base, post, seat (hidden by desk), tall backrest behind the doctor
  line(c, [vec(x - 26, y - 6), vec(x + 28, y - 6)], "#3a3450", 5);
  c.fillStyle = "#2a2540";
  for (const wx of [-26, 2, 28]) {
    c.beginPath();
    c.arc(x + wx, y - 3, 4.5, 0, 7);
    c.fill();
  }
  line(c, [vec(x + 2, y - 8), vec(x + 2, y - 56)], "#5a5470", 6);
  shape(c, rrect(x - 4, y - 700 + 700 - 118, 36, 76, 12), { fill: "#8a3a52", shade: "#5e2a4e", shift: 8, outline: ink("#8a3a52"), lw: 2.6 });
  shape(c, rrect(x - 36, y - 74, 70, 14, 6), { fill: "#8a3a52", shade: "#5e2a4e", shift: 6, outline: ink("#8a3a52"), lw: 2.4 });
}
export function drawPatChair(c: Ctx, ws: WorldState) {
  const x = ws.patChairX;
  const y = GROUND_Y;
  c.save();
  c.translate(x, y);
  c.rotate(ws.patChairTilt);
  c.translate(-x, -y);
  // backrest on the left (he faces right)
  shape(c, rrect(x - 42, y - 150, 10, 90, 4), { fill: COL.woodL, shade: COL.woodS, shift: 4, outline: ink(COL.wood), lw: 2.4 });
  line(c, [vec(x - 37, y - 130), vec(x - 37, y - 70)], COL.woodS, 2);
  shape(c, rrect(x - 42, y - 70, 84, 11, 4), { fill: "#c9885a", shade: COL.woodS, shift: 4, outline: ink(COL.wood), lw: 2.4 });
  for (const lx of [-36, 30]) shape(c, rrect(x + lx, y - 60, 7, 60, 2), { fill: COL.woodL, shade: COL.woodS, shift: 3, outline: ink(COL.wood), lw: 2 });
  c.restore();
}
export function drawDesk(c: Ctx, ws: WorldState, t: number) {
  const { x0, x1, top } = DESK;
  const sh = ws.shake;
  const y = GROUND_Y;
  // panel + drawers
  shape(c, rrect(x0 + 6, top + 14, x1 - x0 - 12, y - top - 14, 3), { fill: COL.wood, shade: COL.woodS, shift: 10, outline: ink(COL.wood), lw: 2.8 });
  for (let i = 0; i < 2; i++) {
    const dx = x0 + 22 + i * 130;
    shape(c, rrect(dx, top + 28, 112, 40, 4), { fill: COL.woodL, shade: COL.woodS, shift: 6, outline: ink(COL.wood), lw: 2 });
    R(c, dx + 44, top + 44, 24, 6, "#e9c46a", "#7a5a2a", 1.5);
  }
  // name plate
  shape(c, rrect(x0 + 120, top + 82, 110, 20, 3), { fill: "#e9c46a", shade: "#c49a46", shift: 4, outline: "#7a5a2a", lw: 1.8 });
  c.fillStyle = "#4a2a1a";
  c.font = '700 12px "Hind Siliguri", sans-serif';
  c.textAlign = "center";
  c.fillText("ডা. হক · MBBS", x0 + 175, top + 96);
  // slab (shakes when slammed)
  c.save();
  c.translate(0, sh);
  shape(c, rrect(x0 - 8, top, x1 - x0 + 16, 16, 4), { fill: "#c58a58", shade: COL.woodS, shift: 5, outline: ink(COL.wood), lw: 2.8 });
  R(c, x0 - 4, top + 1.5, x1 - x0 + 8, 2.5, "#e7b27c");
  // items hop at different phases — cause and effect
  const hop = (k: number) => Math.min(0, sh * (1.8 + k * 0.5));
  // tea cup with steam rising downwind (+x drift)
  const cx = 462;
  const ch = hop(0.2);
  shape(c, rrect(cx - 14, top - 22 + ch, 28, 22, 5), { fill: "#fffaf0", shade: "#cfc8e6", shift: 5, outline: ink("#fffaf0"), lw: 2 });
  c.strokeStyle = ink("#fffaf0");
  c.lineWidth = 2.4;
  c.beginPath();
  c.arc(cx + 15, top - 12 + ch, 6, -1.3, 1.3);
  c.stroke();
  const rip = Math.sin(t * 30) * Math.abs(sh) * 0.3;
  R(c, cx - 11, top - 20 + ch + rip, 22, 4, "#b8733c");
  for (let i = 0; i < 3; i++) {
    const p = fract(t * 0.45 + i * 0.33);
    c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - p)})`;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(cx - 6 + i * 6, top - 26 + ch);
    c.bezierCurveTo(cx - 6 + i * 6 + Math.sin(p * 7) * 4 + p * 14, top - 40 + ch - p * 14, cx + i * 6 + p * 22, top - 48 + ch - p * 22, cx + 2 + i * 6 + p * 34, top - 56 + ch - p * 34);
    c.stroke();
  }
  // papers flutter in the fan breeze
  const fl = Math.sin(t * 5.2) * 1.5 + Math.sin(t * 8.1) * 0.8 + hop(1) * 0.4;
  c.fillStyle = "#fff9e8";
  c.strokeStyle = "#7a758f";
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(520, top + hop(0.8));
  c.lineTo(580, top + hop(0.8));
  c.lineTo(584 + fl, top - 4 + fl * 0.3 + hop(0.8));
  c.lineTo(530, top - 5 + hop(0.8));
  c.closePath();
  c.fill();
  c.stroke();
  for (let i = 0; i < 3; i++) R(c, 532 + i * 3, top - 3 + hop(0.8), 40 - i * 4, 1.6, "#9a95b0");
  // pen stand + stamp
  shape(c, rrect(652, top - 26 + hop(1.2), 18, 26, 3), { fill: "#3a5aa0", shade: "#2a3a78", shift: 5, outline: ink("#3a5aa0"), lw: 2 });
  line(c, [vec(658, top - 26 + hop(1.2)), vec(655 + Math.sin(sh * 3) * 2, top - 42 + hop(1.2))], "#d6463f", 2.6);
  line(c, [vec(664, top - 26 + hop(1.2)), vec(668 + Math.sin(sh * 3) * 2, top - 40 + hop(1.2))], "#2a2a2a", 2.6);
  // service bell (dings on slam)
  shape(c, ellipse(615, top - 7 + hop(1.5), 11, 7), { fill: "#e9c46a", shade: "#c49a46", shift: 4, outline: "#7a5a2a", lw: 1.8 });
  c.restore();
}

// ===================== FOREGROUND (parallax 1.3) + overlays =====================
export function drawForeground(c: Ctx, ws: WorldState, cam: Cam, W: number, H: number) {
  const t = ws.t;
  // door jamb / wall left of the door hides characters leaving through it
  layer(c, cam, W, H, 0.96, () => {
    doorLeaf(c, ws);
    R(c, -600, CEIL_Y - 14, 600 + DOOR.hx - 12, FLOOR_Y - CEIL_Y + 14 + 10, COL.wall);
    R(c, -600, 566, 600 + DOOR.hx - 12, FLOOR_Y - 566, COL.dado);
    R(c, -600, 558, 600 + DOOR.hx - 12, 10, COL.trim);
    R(c, -600, CEIL_Y, 600 + DOOR.hx - 12, 26, COL.wallS);
    R(c, DOOR.hx - 12, CEIL_Y, 12, FLOOR_Y - CEIL_Y, COL.woodD);
    R(c, -600, FLOOR_Y, 600 + DOOR.hx - 12, 800, COL.floor);
    R(c, -600, FLOOR_Y, 600 + DOOR.hx - 12, 16, COL.floorS);
  });
  // foreground plant leaves (parallax 1.28), sway in the wind
  layer(c, cam, W, H, 1.28, () => {
    const bx = 130;
    const by = GROUND_Y + 150;
    shape(c, poly([vec(bx - 30, by - 60), vec(bx + 30, by - 60), vec(bx + 22, by + 20), vec(bx - 22, by + 20)]), { fill: "#d6643c", shade: "#a8404a", shift: 9, outline: ink("#d6643c"), lw: 3 });
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.32 + Math.sin(t * 1.3 + i) * 0.05 + 0.04;
      const l = 130 + (i % 3) * 18;
      const tip = vec(bx + Math.cos(a) * l, by - 60 + Math.sin(a) * l);
      const mid = vec(bx + Math.cos(a) * l * 0.5 + 12, by - 60 + Math.sin(a) * l * 0.5);
      c.beginPath();
      c.moveTo(bx, by - 60);
      c.quadraticCurveTo(mid.x - 14, mid.y, tip.x, tip.y);
      c.quadraticCurveTo(mid.x + 14, mid.y, bx, by - 60);
      c.fillStyle = i % 2 ? "#3f9a58" : "#52b36a";
      c.fill();
      c.strokeStyle = ink("#3f9a58");
      c.lineWidth = 2.4;
      c.stroke();
    }
  });
}

/** screen-space atmosphere: god-rays from the off-screen window, dust motes, vignette, grain, bloom */
export function drawAtmosphere(c: Ctx, t: number, W: number, H: number, frame: number, flash = 0) {
  c.save();
  // god-rays in the key-light direction (from upper-left)
  c.fillStyle = "rgba(255,240,190,0.07)";
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    const o = i * 70 + Math.sin(t * 0.3 + i) * 6;
    c.moveTo(-60 + o * 0.2, -40);
    c.lineTo(30 + o * 0.2, -40);
    c.lineTo(250 + o * 1.2, H * 0.78);
    c.lineTo(110 + o * 1.2, H * 0.78);
    c.fill();
  }
  // dust motes: fall slowly, drift downwind, twinkle
  for (let i = 0; i < 46; i++) {
    const sp = 0.012 + hash(i) * 0.02;
    const ph = fract(t * sp + hash(i + 9));
    const x = ((hash(i + 3) * W * 0.9 + ph * 120 * WIND + Math.sin(t * 0.5 + i) * 10) % (W + 20)) - 10;
    const y = ph * H * 0.8;
    const a = 0.25 + 0.4 * Math.abs(Math.sin(t * 1.4 + i));
    c.fillStyle = `rgba(255,244,200,${a})`;
    c.beginPath();
    c.arc(x, y, 0.9 + hash(i + 5) * 1.5, 0, 7);
    c.fill();
  }
  // vignette
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.78);
  g.addColorStop(0, "rgba(40,10,50,0)");
  g.addColorStop(1, "rgba(40,10,50,0.28)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // warm bloom on the light side
  const b = c.createLinearGradient(0, 0, W * 0.6, H * 0.5);
  b.addColorStop(0, "rgba(255,226,150,0.10)");
  b.addColorStop(1, "rgba(255,226,150,0)");
  c.fillStyle = b;
  c.fillRect(0, 0, W, H);
  // film grain
  c.fillStyle = "rgba(30,10,40,0.06)";
  for (let i = 0; i < 90; i++) c.fillRect(hash(frame * 13 + i) * W, hash(frame * 7 + i * 3) * H, 1.4, 1.4);
  if (flash > 0) {
    c.fillStyle = `rgba(255,255,255,${flash})`;
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}

/** hard cel cast shadow + contact shadows. contact shadow lightens when a foot lifts, darkens when planted */
export function drawShadows(c: Ctx, o: { x: number; shadowCenter: number; spread: number; foots: { p: V; lift: number }[]; k: number; seated?: boolean }) {
  const L = ENV.light;
  const len = 70;
  c.save();
  c.fillStyle = "rgba(70,38,96,0.3)";
  c.beginPath();
  c.ellipse(o.shadowCenter - L.x * len * 0.7, GROUND_Y + 9, o.spread * (0.9 + o.k * 0.2), 9 * (0.6 + o.k * 0.4), 0, 0, 7);
  c.fill();
  for (const f of o.foots) {
    const a = clamp(0.62 - f.lift / 40, 0.12, 0.62);
    c.fillStyle = `rgba(52,24,76,${a})`;
    c.beginPath();
    c.ellipse(f.p.x + 6, GROUND_Y + 3, 21 * (1 - Math.min(0.5, f.lift / 60)), 5.4, 0, 0, 7);
    c.fill();
  }
  c.restore();
}
export function propShadow(c: Ctx, x: number, w: number, a = 0.3) {
  c.fillStyle = `rgba(70,38,96,${a})`;
  c.beginPath();
  c.ellipse(x + 40, GROUND_Y + 8, w, 9, 0, 0, 7);
  c.fill();
}
void vnoise;
