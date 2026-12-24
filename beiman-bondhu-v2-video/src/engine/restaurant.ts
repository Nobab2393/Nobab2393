import { Ctx, H, W, TAU, clamp, lerp, rgba, fillC, fillE, fillR, line, poly, rnd, sm, spring } from "./util";
import { Cam, LOOK_REST, screenSpace, setCam, txt } from "./common";
import { cel, capsule } from "./cel";

export const TABLE_Y = -128;
export const DOOR_X = 880;
export interface RestEnv {
  slam: number;
  doorAngle: number;
  fan: number;
  billT: number;
  alarmT: number;
  billX: number;
}

/** Warm roadside restaurant interior, drawn behind the actors in one continuous world. */
export function drawRestBack(c: Ctx, S: number, cam: Cam, t: number, env: RestEnv) {
  const L = LOOK_REST;
  screenSpace(c, S);
  // warm wall base with a cool evening patch near the open door
  fillR(c, 0, 0, W, H, "#37243c");
  setCam(c, S, cam, 0.22);
  const farX = cam.x * 0.22;
  for (let x = Math.floor((farX - 1300) / 320) * 320; x < farX + 1300; x += 320) {
    fillR(c, x, -960, 300, 700, (x / 320) % 2 ? "#74505b" : "#82555b");
  }
  setCam(c, S, cam, 1);
  const x0 = cam.x - 1500, x1 = cam.x + 1500;
  fillR(c, x0, -890, x1 - x0, 890, "#a06459");
  // painted lower wall, plaster patches and tile seams
  fillR(c, x0, -430, x1 - x0, 430, "#66424d");
  for (let y = -420; y < 0; y += 54) line(c, x0, y, x1, y, rgba("#2b1b2b", 0.32), 3);
  for (let x = Math.floor(x0 / 110) * 110; x < x1; x += 110) line(c, x, -430, x, 0, rgba("#2b1b2b", 0.22), 2);
  fillR(c, x0, -454, x1 - x0, 24, "#382536");
  for (let k = 0; k < 13; k++) {
    const px = -1300 + k * 230;
    fillR(c, px, -800 + rnd(k) * 120, 120 + rnd(k + 3) * 100, 8, rgba("#f2b18a", 0.12));
  }
  // ceiling, fan and hanging warm bulbs
  fillR(c, x0, -960, x1 - x0, 100, "#2c1c31");
  const fanX = 60;
  cel(c, L, capsule(fanX, -940, fanX, -825, 14, 14), "#342635", 110, { ink: 4 });
  c.save();
  c.translate(fanX, -820);
  c.rotate(t * env.fan * 4.8);
  for (let k = 0; k < 4; k++) {
    c.rotate(Math.PI / 2);
    cel(c, L, (p) => { p.beginPath(); p.ellipse(95, 0, 112, 22, 0, 0, TAU); }, "#4a3946", 110, { ink: 4 });
  }
  fillC(c, 0, 0, 24, "#211827");
  c.restore();
  for (const bx of [-660, 520, 1220]) {
    line(c, bx, -890, bx, -760, "#2b1c2c", 6);
    fillC(c, bx, -748, 19, "#ffd794");
    fillC(c, bx, -748, 80, rgba("#ffd794", 0.13));
  }
  // menu boards and framed food photos
  cel(c, L, (p) => { p.beginPath(); p.rect(-890, -740, 350, 260); }, "#2c2130", 250, { ink: 9 });
  txt(c, "আজকের মেনু", -715, -680, 48, "#ffe3a1", { stroke: "#1b1021", sw: 7 });
  const items = ["গরম ভাত", "ডাল + সবজি", "চিকেন রোস্ট", "ঠান্ডা বোতল"];
  items.forEach((s, i) => txt(c, s, -860, -610 + i * 53, 34, "#f6d8b4", { align: "left", sw: 0 }));
  for (const px of [250, 480] as const) {
    cel(c, L, (p) => { p.beginPath(); p.rect(px - 80, -720, 160, 170); }, "#e8d1a8", 170, { ink: 7 });
    fillC(c, px, -635, 56, px === 250 ? "#b93a32" : "#d3913a");
    fillE(c, px, -595, 67, 12, "#39212a");
  }
  // service counter and kitchen doorway
  cel(c, L, (p) => { p.beginPath(); p.rect(300, -455, 350, 320); }, "#4b3038", 320, { ink: 8 });
  fillR(c, 280, -475, 390, 34, "#d6b18a");
  for (let x = 320; x < 630; x += 72) fillR(c, x, -430, 50, 240, "#342431");
  cel(c, L, (p) => { p.beginPath(); p.rect(-1130, -680, 210, 680); }, "#332333", 680, { ink: 8 });
  fillR(c, -1100, -580, 150, 90, "#1d1524");
  txt(c, "রান্নাঘর", -1025, -700, 36, "#e8bf8d", { stroke: "#201224", sw: 6 });

  // open doorway camera-right, leading to the same street as Scene A
  const doorPulse = env.doorAngle * 24;
  cel(c, L, (p) => { p.beginPath(); p.rect(DOOR_X - 45, -580, 260, 580); }, "#2a1c2d", 580, { ink: 10 });
  const glow = clamp(env.doorAngle / 1.2);
  fillR(c, DOOR_X - 20, -550, 210, 550, rgba("#f7a363", 0.18 + glow * 0.32));
  // distant street seen through the door
  fillR(c, DOOR_X - 20, -330, 210, 330, rgba("#34253d", 0.72 * (1 - glow)));
  c.save();
  c.translate(DOOR_X - 42, -570);
  c.transform(1, 0, 0, 1, 0, 0);
  c.rotate(-env.doorAngle * 0.62);
  cel(c, L, (p) => { p.beginPath(); p.rect(0, 0, 236, 570); }, "#6a3d3f", 570, { ink: 7 });
  fillR(c, 24, 36, 188, 220, "#2a1b2b");
  fillC(c, 194, 300, 10, "#ffd56d");
  c.restore();
  // door-frame alarm lamp
  const alarm = clamp(1 - Math.abs(t - env.alarmT) * 2.2);
  fillC(c, DOOR_X + 230, -575, 16 + alarm * 8, rgba("#ff3328", 0.5 + alarm * 0.5));
  // tiled floor and perspective strips
  fillR(c, x0, 0, x1 - x0, 210, "#4a3640");
  for (let y = 0; y < 210; y += 55) line(c, x0, y, x1, y, rgba("#231927", 0.45), 3);
  for (let x = Math.floor(x0 / 150) * 150; x < x1; x += 150) line(c, x, 0, x + (x - cam.x) * 0.18, 210, rgba("#231927", 0.35), 3);
  fillR(c, x0, 0, x1 - x0, 12, "#2a1b27");
  // little wall gecko and drifting steam for life
  const gx = -460 + Math.sin(t * 0.7) * 8;
  c.save(); c.translate(gx, -640); c.rotate(0.2);
  fillE(c, 0, 0, 38, 10, "#7e9468"); fillC(c, 30, -3, 11, "#7e9468");
  line(c, -24, 0, -54, 10, "#7e9468", 5); line(c, -2, -6, -18, -22, "#7e9468", 4); line(c, 10, 7, 0, 24, "#7e9468", 4);
  c.restore();
  void doorPulse;
}

export function drawChair(c: Ctx, x: number, face: number, t: number, tilt = 0) {
  const L = LOOK_REST;
  c.save();
  c.translate(x, 0);
  c.scale(face, 1);
  c.transform(1, 0, 0, 1, 0, tilt * 12);
  c.rotate(tilt * 0.12);
  // rear legs and seat, built at human scale around y=-120
  cel(c, L, capsule(-76, -20, -66, -150, 16, 16), "#54333a", 190, { ink: 5 });
  cel(c, L, capsule(66, -20, 72, -140, 16, 16), "#54333a", 180, { ink: 5 });
  cel(c, L, capsule(-76, -20, 70, -20, 14, 14), "#4a2d35", 90, { ink: 5 });
  cel(c, L, (p) => { p.beginPath(); p.rect(-96, -142, 190, 26); }, "#8b5045", 170, { ink: 6 });
  cel(c, L, (p) => { p.beginPath(); p.rect(-94, -310, 26, 170); }, "#73403d", 330, { ink: 6 });
  cel(c, L, (p) => { p.beginPath(); p.rect(-94, -322, 190, 24); }, "#935548", 350, { ink: 6 });
  c.restore();
  void t;
}

/** The main table: bill slides across the same surface, then the whole thing rattles on the slam. */
export function drawTable(c: Ctx, t: number, env: RestEnv) {
  const L = LOOK_REST;
  const rattle = t >= env.slam && t < env.slam + 0.65 ? Math.sin(t * 95) * Math.exp(-(t - env.slam) * 8) * 9 : 0;
  c.save();
  c.translate(rattle, rattle * 0.25);
  cel(c, L, (p) => { p.beginPath(); p.rect(-420, TABLE_Y, 840, 42); }, "#9a5d43", 200, { ink: 8 });
  cel(c, L, (p) => { p.beginPath(); p.rect(-390, TABLE_Y + 40, 44, 240); }, "#6a3c37", 250, { ink: 7 });
  cel(c, L, (p) => { p.beginPath(); p.rect(346, TABLE_Y + 40, 44, 240); }, "#6a3c37", 250, { ink: 7 });
  // plates, rice, glasses, water bottle and a wobbling spoon
  fillE(c, -235, TABLE_Y - 8, 102, 19, "#2f1c28");
  fillE(c, -235, TABLE_Y - 17, 94, 17, "#e6dcc4");
  fillE(c, -235, TABLE_Y - 26, 60, 14, "#e8d1a2");
  fillE(c, -235, TABLE_Y - 34, 44, 13, "#b74033");
  fillE(c, 235, TABLE_Y - 9, 100, 18, "#2f1c28");
  fillE(c, 235, TABLE_Y - 18, 92, 16, "#ddd3bd");
  fillE(c, 235, TABLE_Y - 28, 54, 14, "#c39a5c");
  for (const gx of [-80, 420]) {
    fillE(c, gx, TABLE_Y - 10, 35, 9, "#2b2026");
    cel(c, L, (p) => { p.beginPath(); p.rect(gx - 24, TABLE_Y - 85, 48, 75); }, "#c8dcd2", 80, { ink: 4, flat: true });
    fillR(c, gx - 19, TABLE_Y - 48, 38, 40, "#e9a540");
  }
  cel(c, L, (p) => { p.beginPath(); p.rect(330, TABLE_Y - 135, 50, 126); }, "#d4e3dc", 130, { ink: 5, flat: true });
  fillR(c, 336, TABLE_T_CAP(), 38, 28, "#3e8c9d");
  // bill/check presenter slides from the waiter to Faruk
  if (t >= env.billT - 0.05) {
    const bx = env.billX;
    const by = TABLE_Y - 20;
    c.save();
    c.translate(bx, by);
    c.rotate(-0.12 + (t > env.billT ? 0.04 * Math.sin(t * 12) * Math.exp(-(t - env.billT) * 4) : 0));
    cel(c, L, (p) => { p.beginPath(); p.rect(-90, -54, 180, 52); }, "#2d1c2a", 60, { ink: 5 });
    fillR(c, -78, -45, 156, 34, "#f3e2bf");
    txt(c, "বিল", -52, -17, 26, "#7b2d2b", { sw: 0 });
    txt(c, "৳", 48, -17, 28, "#7b2d2b", { sw: 0 });
    c.restore();
  }
  c.restore();
}
function TABLE_T_CAP() { return TABLE_Y - 135; }

export function drawVoid(c: Ctx, S: number, phase: number, beat: number) {
  c.save();
  screenSpace(c, S);
  const g = c.createRadialGradient(W / 2, H * 0.48, 40, W / 2, H * 0.48, 1050);
  g.addColorStop(0, `rgba(116,18,40,${0.42 + beat * 0.2})`);
  g.addColorStop(0.45, "#240b22");
  g.addColorStop(1, "#06030b");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.translate(W / 2, H * 0.46);
  for (let k = 0; k < 22; k++) {
    const a = k / 22 * TAU + phase * (k % 2 ? 0.12 : -0.08);
    const r = 110 + (k % 7) * 92 + beat * 25;
    const x = Math.cos(a) * r * 0.8;
    const y = Math.sin(a) * r;
    const rr = 3 + (k % 4) * 2;
    fillC(c, x, y, rr, rgba(k % 3 ? "#d72b3e" : "#ff8a56", 0.25 + beat * 0.4));
  }
  c.rotate(phase * 0.08);
  for (let k = 0; k < 9; k++) {
    c.beginPath();
    c.ellipse(0, 0, 170 + k * 72, 250 + k * 48, k * 0.3, 0, TAU);
    c.strokeStyle = rgba("#e02638", 0.08 * (1 - k / 11) + beat * 0.025);
    c.lineWidth = 4;
    c.stroke();
  }
  c.restore();
}

void H; void lerp; void sm; void spring;