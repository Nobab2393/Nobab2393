import { clamp, keys, pendulum, rnd, sstep, prog, fract, eBack, eOut, lerp, bn } from "../math";
import { OUT, P, track, drawPerson, STAND_HY, type Ctx, type Light } from "../person";
import { faceTrack, faceFrom } from "../face";
import { drawGoat, goatTrack } from "../goat";
import { IFAT, MOTIUR, KAKU, CONDUCTOR, PASSENGER, extra } from "../cast";
import { W, H, bands, txt, rr, circ, fan, steam, clockFace, phone, crowd, layer, dust, tree, type Cam } from "../world";
import type { SceneDef } from "../engine";
import { person, vo, moveX } from "./common";

const LT: Light = { dir: 1, len: 0.6 };
const TA = 3.8, TB = 5.0, TC = 4.4, TD = 4.0, TE = 5.6;
const S0 = 0, S1 = TA, S2 = TA + TB, S3 = TA + TB + TC, S4 = TA + TB + TC + TD;
const DUR = TA + TB + TC + TD + TE;
const FONTS = "'Noto Sans Bengali','Hind Siliguri','Nirmala UI',sans-serif";

/* ─── A: the counter goes wild ─── */
function viewsText(u: number) {
  const v = u < 1.0 ? 10000 + u * 20000 : u < 2.0 ? 30000 + (u - 1) * 90000 : 120000 + (u - 2) * 600000 + (u > 3 ? (u - 3) * 400000 : 0);
  if (v < 100000) return `${bn(Math.floor(v / 1000))} হাজার`;
  if (v < 10000000) return `${bn((v / 100000).toFixed(1).replace(".0", ""))} লাখ`;
  return `${bn((v / 10000000).toFixed(1))} কোটি`;
}
function renderA(c: Ctx, u: number) {
  bands(c, 0, H, ["#2b1b5e", "#33226e", "#3b2a7e", "#44338e"]);
  // sparks of icons flying (hearts, shares) with gravity-ish arcs
  c.globalAlpha = 1;
  for (let i = 0; i < 26; i++) {
    const t0 = (i * 0.137) % 1;
    const age = fract(u * 0.9 + t0 + i * 0.31);
    const a = (i / 26) * Math.PI * 2 + i;
    const sp = 260 + rnd(i) * 420;
    const x = 540 + Math.cos(a) * sp * age * (0.6 + u * 0.15), y = 840 + Math.sin(a) * sp * age * 0.8 + age * age * 380;
    c.globalAlpha = (1 - age) * clamp(u * 1.2, 0, 1);
    txt(c, ["", "", "", "", ""][i % 5], x, y, 54 + rnd(i + 5) * 28, "#fff");
  }
  c.globalAlpha = 1;
  const sh = Math.sin(u * 30) * clamp(u - 2.4, 0, 1) * 3;
  c.save(); c.translate(540 + sh, 920); c.rotate(Math.sin(u * 2) * 0.01);
  rr(c, -250, -430, 500, 860, 48, "#15121c", OUT, 8);
  rr(c, -226, -402, 452, 804, 28, "#fff6e8", OUT, 0);
  // video area
  c.save(); c.beginPath(); c.roundRect(-226, -402, 452, 440, 28); c.clip();
  bands(c, -402, 38, ["#8fd3f6", "#a6ddf9", "#d9b97e"], -226, 226);
  drawGoat(c, { x: -60, ground: 20, facing: -1, t: u, face: goatTrack(u, [[0, "deadpan"], [3.3, "smug", 0.5]]), tag: "price", scale: 0.5, swing: Math.sin(u * 2) * 0.06, shadow: false });
  c.restore();
  // views counter
  const bump = 1 + Math.max(0, Math.sin(u * 14)) * 0.05 * (u > 1.6 ? 1 : 0);
  c.save(); c.translate(0, 90); c.scale(bump, bump);
  txt(c, " " + viewsText(u), 0, 0, 62, "#d8321f", { stroke: "#fff", sw: 10 });
  c.restore();
  // comments scrolling up
  const cm = ["ভাই কিংবদন্তি ", "১৫ লাখ?! ", "ছাগল ফ্যান ক্লাব জয়েন করলাম", "বাপের টাকা??", "ছাগলটাই আসল হিরো ", "শেয়ার করে দিলাম!"];
  c.save(); c.beginPath(); c.roundRect(-226, 140, 452, 262, 18); c.clip();
  for (let i = 0; i < 8; i++) {
    const y = 380 - ((u * 120 + i * 90) % 720) + 300;
    if (y < 120 || y > 420) continue;
    rr(c, -210, y - 26, 420, 52, 26, i % 2 ? "#ffe9c4" : "#e6f1ff", OUT, 3);
    txt(c, cm[i % cm.length], -190, y, 26, OUT, { align: "left", weight: 700 });
  }
  c.restore();
  c.restore();
  // fan page card (the gag)
  const k = eBack(prog(u, 2.5, 3.0));
  if (k > 0.01) {
    c.save(); c.translate(540, 1420); c.scale(k, k); c.rotate(-0.04);
    rr(c, -330, -90, 660, 180, 30, "#ffffff", OUT, 7);
    circ(c, -245, 0, 62, "#f6ecd4", 6); txt(c, "", -245, 4, 70, "#000");
    txt(c, "ছাগল ফ্যান ক্লাব", 70, -28, 52, OUT, { weight: 900 });
    txt(c, " ২.৫ লাখ ফলোয়ার · পেজ খোলা হয়েছে", 70, 38, 28, "#555", { weight: 700 });
    c.restore();
  }
  // reaction cam — the silent comedian
  c.save(); c.translate(880, 330);
  circ(c, 0, 0, 150, "#ffd59a", 8);
  c.save(); c.beginPath(); c.arc(0, 0, 146, 0, Math.PI * 2); c.clip();
  bands(c, -150, 150, ["#8fd3f6", "#a6ddf9", "#c2e8fc"], -150, 150);
  c.fillStyle = "#d9b97e"; c.fillRect(-150, 90, 300, 80);
  const face = goatTrack(u, [[0, "deadpan"], [1.8, { lid: 0.6, eye: 0.05 }, 0.2], [2.1, "contempt", 0.3], [3.2, { lid: 0.4, lx: 0, smirk: 0.8, brow: 0.5 }, 0.3]]);
  drawGoat(c, { x: -90, ground: 190, facing: -1, t: u, face, tag: "none", scale: 0.62, yaw: keys(u, [[0, 0.5], [2.6, 0.5], [3.3, 0]]), shadow: false });
  c.restore();
  c.restore();
}

/* ─── B: tea stall ─── */
export function drawBus(c: Ctx, x: number, gy: number, t: number, speed: number, s = 1) {
  c.save(); c.translate(x, gy + Math.sin(t * 9) * 1.5); c.scale(s, s);
  c.fillStyle = "rgba(30,14,50,0.25)"; c.beginPath(); c.ellipse(20, 6, 290, 16, 0, 0, 7); c.fill();
  rr(c, -280, -280, 560, 250, 34, "#f2b630", OUT, 7);
  c.fillStyle = "#d9962a"; c.fillRect(-276, -90, 552, 40);
  c.fillStyle = "#3f9be0"; c.fillRect(-276, -150, 552, 20);
  for (let i = 0; i < 5; i++) {
    rr(c, -250 + i * 100, -250, 84, 80, 10, "#bfe6ff", OUT, 5);
    const hb = Math.sin(t * 8 + i) * 2;
    circ(c, -208 + i * 100, -202 + hb, 20, ["#c58a5c", "#a87650", "#e0aa7c", "#8d5f3d", "#d9a07a"][i], 4);
  }
  txt(c, "সুপার লাইন", 0, -112, 34, "#fff", { stroke: OUT, sw: 7 });
  for (const wx of [-170, 170]) {
    c.save(); c.translate(wx, -20); circ(c, 0, 0, 44, "#2a2a32", 6); c.rotate((t * speed) / 44);
    circ(c, 0, 0, 24, "#b7bfcb", 4); c.strokeStyle = OUT; c.lineWidth = 5;
    for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(-22, 0); c.lineTo(22, 0); c.stroke(); }
    c.restore();
  }
  c.restore();
}
function renderB(c: Ctx, u: number) {
  bands(c, -100, 1020, ["#9ad8f7", "#b3e1fa", "#cdecfc"]);
  layer(c, u * 40, 0.3, () => { for (let i = -1; i < 6; i++) { c.fillStyle = ["#e7c9a6", "#d9b6c9", "#b9d3e8"][((i % 3) + 3) % 3]; c.strokeStyle = OUT; c.lineWidth = 6; c.fillRect(i * 280, 560 - (i % 2) * 70, 250, 460); c.strokeRect(i * 280, 560 - (i % 2) * 70, 250, 460); for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 3 ? "#7fb7e0" : "#ffe27a"; c.fillRect(i * 280 + 30 + j * 70, 620 - (i % 2) * 70, 44, 60); } } });
  bands(c, 1000, 1260, ["#6a6a75", "#62626d", "#5a5a65"]);
  c.fillStyle = "#e9e9e9"; for (let i = 0; i < 8; i++) c.fillRect(((i * 220 - u * 300) % 1800) - 200, 1130, 110, 10);
  const bx = 1500 - u * 480;
  drawBus(c, bx, 1200, u, 480, 0.8);
  if (bx > -300 && bx < 1100) { for (let i = 0; i < 4; i++) { const a = fract(u * 1.5 + i / 4); c.fillStyle = `rgba(90,90,100,${(1 - a) * 0.6})`; c.beginPath(); c.arc(bx + 250 + a * 120, 1160 - a * 40, 14 + a * 24, 0, 7); c.fill(); } }
  // stall
  c.fillStyle = "#ead7ad"; c.fillRect(-50, 250, W + 100, 810);
  c.fillStyle = "#cdb98a"; c.fillRect(-50, 960, W + 100, 100);
  c.strokeStyle = OUT; c.lineWidth = 7; c.strokeRect(-50, 250, W + 100, 810);
  // shelf + jars
  c.fillStyle = "#8a6a45"; c.fillRect(620, 560, 400, 16); c.strokeRect(620, 560, 400, 16);
  for (let i = 0; i < 5; i++) rr(c, 640 + i * 76, 484, 58, 76, 10, ["#ff9b54", "#8fd46b", "#ffd23f", "#ff6b4a", "#5ab3e8"][i], OUT, 5);
  // hanging bananas sway
  c.save(); c.translate(160, 300); c.rotate(Math.sin(u * 1.6) * 0.06); c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 90); c.stroke();
  for (let i = 0; i < 5; i++) { c.fillStyle = "#ffd83a"; c.beginPath(); c.ellipse(-30 + i * 15, 130, 12, 50, 0.4 - i * 0.2, 0, 7); c.fill(); c.stroke(); } c.restore();
  rr(c, 300, 420, 240, 120, 14, "#fff", OUT, 6); txt(c, "চা ১০ টাকা", 420, 470, 44, "#d8321f", { weight: 900 });
  fan(c, 540, 300, u, 1, 1.3);
  c.save(); c.translate(540, 250); c.restore();
  // kettle on stove
  c.save(); c.translate(330, 1010);
  rr(c, -70, -20, 140, 30, 8, "#4a4a55", OUT, 5);
  for (let i = -2; i <= 2; i++) { const fl = 22 + Math.sin(u * 16 + i * 2) * 8; c.fillStyle = "#ffa733"; c.beginPath(); c.moveTo(i * 22 - 8, -20); c.quadraticCurveTo(i * 22, -20 - fl * 1.6, i * 22 + 8, -20); c.fill(); }
  rr(c, -50, -130, 100, 95, 16, "#b7bfcb", OUT, 6); c.save(); c.translate(0, -135); c.rotate(Math.sin(u * 20) * 0.02); rr(c, -34, -16, 68, 18, 8, "#8d96a6", OUT, 5); c.restore();
  c.restore();
  steam(c, 330, 880, u, 3, 4, 0.5);
  // Kaku behind the counter: counts sugar, freezes at the phone
  const dips = [0.5, 1.1, 1.7];
  const cupX = 640, cupY = 1255;
  const pulseT = dips.reduce((a, d) => Math.max(a, Math.exp(-Math.pow((u - d) * 7, 2))), 0);
  const frozen = u > 2.5;
  const spoonDown = u > 3.4;
  person(c, KAKU, {
    x: 800, gy: 1490, facing: -1, t: u, seed: 14, scale: 1.0, light: LT,
    pose: (t) => track(t, [[0, { hRw: 1, hRx: 160, hRy: -235 - 55, lean: 0.12, neck: 0.1, yaw: 0.6, aLs: 0.3, aLe: 0.5 }], [2.4, { hRw: 1, hRx: 160, hRy: -285, lean: 0.12, neck: 0.1, yaw: 0.6, aLs: 0.3, aLe: 0.5 }], [3.2, { hRw: 1, hRx: 160, hRy: -170, lean: 0.08, neck: 0.05, yaw: 0.3, aLs: 0.3 }], [3.6, { hRw: 1, hRx: 150, hRy: -140, lean: 0.06, yaw: 0.2 }], [5.2, { hRw: 0, lean: 0.0, yaw: 0.2, aRs: 0.1, aRe: 0.4 }]]),
    face: (t) => faceTrack(t, [[0, "polite"], [2.4, "gasp", 0.12], [3.0, "numb", 0.6], [4.2, "deadpan", 0.6]]),
    handR: (cc, x, y) => { if (!spoonDown) { cc.save(); cc.translate(x, y); cc.rotate(0.2); cc.strokeStyle = OUT; cc.lineWidth = 11; cc.beginPath(); cc.moveTo(0, 8); cc.lineTo(2, 60); cc.stroke(); cc.strokeStyle = "#cfd8e3"; cc.lineWidth = 5; cc.stroke(); circ(cc, 2, 64, 9, "#cfd8e3", 4); cc.restore(); } },
  });
  void pulseT; void frozen;
  // counter in front
  c.fillStyle = "#9a7040"; c.fillRect(-50, 1250, W + 100, 700); c.strokeRect(-50, 1250, W + 100, 700);
  c.fillStyle = "#b88a55"; c.fillRect(-50, 1250, W + 100, 36);
  // cup + saucer + steam, spoon on counter later
  c.save(); c.translate(cupX + (u < 2.4 ? 0 : 0), cupY);
  rr(c, -50, -62, 100, 70, 16, "#fff", OUT, 6); c.fillStyle = "#c98a4a"; c.fillRect(-40, -56, 80, 10);
  c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 12, 70, 12, 0, 0, 7); c.fill(); c.stroke();
  c.restore();
  steam(c, cupX, cupY - 60, u, 8, 3, 0.3);
  for (let i = 0; i < 3; i++) { const d = dips[i]; if (u > d && u < d + 0.9) { const a = (u - d) / 0.9; c.globalAlpha = 1 - a; txt(c, bn(i + 1), cupX + 30, cupY - 100 - a * 110, 70, "#ffe03a", { stroke: "#d8321f", sw: 12 }); c.globalAlpha = 1; } }
  if (spoonDown) { c.strokeStyle = OUT; c.lineWidth = 11; c.beginPath(); c.moveTo(cupX - 140, cupY + 30); c.lineTo(cupX - 80, cupY + 22); c.stroke(); c.strokeStyle = "#cfd8e3"; c.lineWidth = 5; c.stroke(); circ(c, cupX - 150, cupY + 31, 9, "#cfd8e3", 4); }
  // customer with the 15-lakh phone
  const cx = 220;
  person(c, extra(61), {
    x: cx, gy: 1570, facing: 1, t: u, seed: 61, scale: 1.1, light: LT,
    pose: (t) => track(t, [[0, { hRw: 1, hRx: 120, hRy: -360, lean: -0.04, yaw: 0.6, aLs: 0.2, aLe: 0.4 }], [5.2, { hRw: 1, hRx: 120, hRy: -360, lean: -0.04, yaw: 0.6 }]]),
    face: (t) => faceTrack(t, [[0, "polite"], [1.9, "suspicious", 0.6], [3.0, "smug", 0.5]]),
    handR: (cc, x, y) => { phone(cc, x + 12, y - 44, 0.1, "#ffffff", true, 1.7, (c2) => { txt(c2, "১৫", 0, -30, 26, "#d8321f", { weight: 900 }); txt(c2, "লাখ", 0, -2, 18, "#d8321f", { weight: 900 }); }); },
  });
  // gag: price pops over the phone
  const pk = eBack(prog(u, 2.0, 2.4));
  c.save(); c.translate(380, 1100); c.scale(pk, pk); txt(c, "১৫ লাখ!", 0, 0, 80, "#ffe03a", { stroke: "#d8321f", sw: 18, rot: -0.08 }); c.restore();
}

/* ─── C: bus interior ─── */
function renderC(c: Ctx, u: number) {
  const sway = Math.sin(u * 1.7) * 7;
  bands(c, 0, 1920, ["#cfe3f0", "#c4dbea"]);
  // window with rushing scenery (parallax: far hills slow, trees faster, poles fastest)
  c.save(); c.beginPath(); c.rect(60, 330, 960, 430); c.clip();
  bands(c, 330, 760, ["#8fd3f6", "#a6ddf9", "#c2e8fc"], 60, 1020);
  layer(c, u * 100, 1, () => { c.fillStyle = "#74b86a"; for (let i = -1; i < 6; i++) { c.beginPath(); c.ellipse(i * 400 + 100, 790, 300, 150, 0, 0, 7); c.fill(); } });
  layer(c, u * 420, 1, () => { for (let i = -1; i < 12; i++) tree(c, i * 330, 800, 0.55, 0, 0, i, "#4fae5a", "#348a42"); });
  layer(c, u * 1100, 1, () => { for (let i = -1; i < 10; i++) { c.fillStyle = "#5a4630"; c.fillRect(i * 700, 330, 26, 460); } });
  c.restore();
  c.strokeStyle = OUT; c.lineWidth = 12; c.strokeRect(60, 330, 960, 430);
  c.fillStyle = "#8a96a6"; c.fillRect(0, 0, W, 300); c.strokeStyle = OUT; c.lineWidth = 8; c.strokeRect(-10, -10, W + 20, 310);
  fan(c, 540, 40, u, 1.0, 1.4);
  // straps swing with sway
  for (let i = 0; i < 5; i++) { c.save(); c.translate(120 + i * 210, 300); c.rotate(Math.sin(u * 1.7 + i * 0.3) * 0.12); c.strokeStyle = OUT; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 150); c.stroke(); c.beginPath(); c.ellipse(0, 175, 28, 24, 0, 0, 7); c.stroke(); c.restore(); }
  // floor and seats
  bands(c, 1480, 1920, ["#6d7480", "#646b77"]);
  c.save(); c.translate(sway * 0.5, 0);
  rr(c, 560, 920, 440, 360, 30, "#2f7fc6", OUT, 7);
  rr(c, 540, 1380, 520, 110, 24, "#2a6fb0", OUT, 7);
  // passengers: sitting with phones, reacting
  for (const [i, px] of [[0, 140], [1, 400]] as [number, number][]) {
    person(c, extra(70 + i), {
      x: px, gy: 1560, facing: 1, t: u, seed: 70 + i, scale: 1.05, light: LT,
      pose: () => P({ hy: -150, fLx: 110, fRx: 90, aRs: 1.3, aRe: 1.3, lean: 0.05, neck: 0.25, byaw: 0.8, yaw: 0.7 }),
      face: () => faceTrack(u, [[0, "gape"], [1.5, "suspicious", 0.5], [3, "gasp", 0.2]]),
      handR: (cc, x, y) => phone(cc, x + 16, y - 36, 0.1, "#8ad4ff", true, 1.1),
    });
    rr(c, px - 70, 1430, 300, 100, 20, "#2a6fb0", OUT, 7);
  }
  // fare scene: passenger shows the video, conductor demands fare
  const talk = prog(u, 0.8, 3.6);
  person(c, PASSENGER, {
    x: 800, gy: 1560, facing: -1, t: u, seed: 7, scale: 1.08, light: LT,
    pose: (t) => track(t, [[0, { hy: -150, fLx: 110, fRx: 85, hRw: 1, hRx: 120, hRy: -280, lean: 0.02, byaw: 0.8, yaw: 0.5 }], [1.0, { hy: -150, fLx: 110, fRx: 85, hRw: 1, hRx: 120, hRy: -290, hLw: 1, hLx: 110, hLy: -250, lean: 0.07, neck: -0.05, byaw: 0.8, yaw: 0.4 }], [4.4, { hy: -150, fLx: 110, fRx: 85, hRw: 1, hRx: 125, hRy: -300, hLw: 1, hLx: 115, hLy: -240 + Math.sin(t * 6) * 6, lean: 0.08, byaw: 0.8, yaw: 0.4 }]]),
    face: (t) => faceTrack(t, [[0, "polite"], [0.9, "worry", 0.4, 0.7], [3.0, "sad", 0.5, 0.5]]),
    handR: (cc, x, y) => phone(cc, x + 10, y - 40, 0.05, "#ffffff", true, 1.5, (c2) => { txt(c2, "১৫", 0, -30, 24, "#d8321f", { weight: 900 }); txt(c2, "লাখ", 0, -4, 16, "#d8321f", { weight: 900 }); }),
  });
  c.restore();
  const lean = Math.sin(u * 1.7 + 0.5) * 0.04;
  person(c, CONDUCTOR, {
    x: 330, gy: 1590, facing: 1, t: u, seed: 8, scale: 1.1, light: LT,
    pose: (t) => track(t, [[0, { hRw: 1, hRx: 110, hRy: -300, lean: 0.05 + lean, yaw: 0.6 }], [3.2, { hRw: 1, hRx: 110, hRy: -300, lean: 0.05 + lean, yaw: 0.6 }], [3.6, { hRw: 1, hRx: 30, hRy: -450, lean: 0.12, neck: 0.25, yaw: 0.5 }], [4.4, { hRw: 1, hRx: 30, hRy: -450, lean: 0.12, neck: 0.25 }]]),
    face: (t) => faceTrack(t, [[0, "stern"], [1.6, "bored", 0.5], [3.2, "think", 0.3], [3.6, "numb", 0.25], [4.2, "deadpan", 0.3]]),
    handL: undefined,
  });
  // speech bubble — a comic caption (VO plays, mouths stay closed)
  const bk = eBack(prog(u, 1.1, 1.5)) * (1 - prog(u, 3.8, 4.1));
  if (bk > 0.01) {
    c.save(); c.translate(760, 1040 + Math.sin(u * 3) * 4); c.scale(bk, bk);
    rr(c, -250, -110, 500, 150, 34, "#fff", OUT, 7);
    c.beginPath(); c.moveTo(-40, 36); c.lineTo(-10, 100); c.lineTo(20, 36); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke();
    c.fillStyle = "#fff"; c.fillRect(-46, 30, 70, 14);
    txt(c, "ভাই, ছাগলের তুলনায়", 0, -66, 36, OUT, { weight: 800 }); txt(c, "আমি গরিব, ছাড় দিন।", 0, -22, 36, OUT, { weight: 800 });
    c.restore();
  }
}

/* ─── D: Ifat melts ─── */
function drawSun(c: Ctx, x: number, y: number, rot: number, s: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.fillStyle = "#15121c"; c.strokeStyle = OUT; c.lineWidth = 6;
  for (const sg of [-1, 1]) { c.beginPath(); c.roundRect(sg * 40 - 36, -20, 72, 56, [8, 8, 24, 24]); c.fill(); c.stroke(); }
  c.beginPath(); c.moveTo(-6, -2); c.lineTo(6, -2); c.stroke(); c.restore();
}
function renderD(c: Ctx, u: number) {
  bands(c, 0, H, ["#ff9ec7", "#ffb3d4", "#ffc7e0", "#ffd9ea"]);
  c.save(); c.translate(540, 760); c.rotate(u * 0.25);
  for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.fillStyle = i % 2 ? "rgba(255,255,255,0.25)" : "rgba(255,60,120,0.12)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(1800, -150); c.lineTo(1800, 150); c.closePath(); c.fill(); }
  c.restore();
  const qs = 1 + Math.sin(u * 3) * 0.05 + eOut(prog(u, 0, 1.2)) * 0.9;
  c.save(); c.translate(540, 560); c.scale(qs * 0.7, qs * 0.7); txt(c, "?", 0, 0, 700, "#fff3a8", { stroke: "#c4101b", sw: 60 }); c.restore();
  // ringing phones around him
  const calls = ["অচেনা নম্বর", "সাংবাদিক ভাই", "ফুপু ", "বাবা ", "অফিস", "ইউটিউবার"];
  const pos: [number, number][] = [[170, 760], [910, 720], [150, 1100], [930, 1060], [260, 440], [820, 470]];
  calls.forEach((nm, i) => {
    const a = eBack(prog(u, 0.3 + i * 0.35, 0.65 + i * 0.35));
    if (a < 0.01) return;
    const shake = Math.sin(u * 40 + i) * 0.1;
    c.save(); c.translate(pos[i][0], pos[i][1]); c.rotate(shake); c.scale(a * 1.6, a * 1.6);
    for (let r = 0; r < 2; r++) { const ph = fract(u * 2 + r * 0.5 + i * 0.2); c.strokeStyle = `rgba(200,16,27,${1 - ph})`; c.lineWidth = 5; c.beginPath(); c.arc(0, -20, 55 + ph * 40, -2.4, -0.7); c.stroke(); }
    phone(c, 0, 0, 0, "#c9f7d0", false, 1, (c2) => { txt(c2, "", 0, -30, 30, "#000"); txt(c2, nm, 0, 4, 11, OUT, { weight: 800 }); });
    c.restore();
  });
  const fallK = u > 2.1;
  const J = person(c, IFAT, {
    x: 540, gy: 1500, facing: 1, t: u, seed: 2, scale: 1.3, light: { dir: 1, len: 0.3 }, view: "front",
    pose: (t) => track(t, [[0, {}], [0.6, { hy: STAND_HY }], [1.2, { hLw: 1, hLx: 62, hLy: -470, hRw: 1, hRx: -62, hRy: -470, hy: STAND_HY + 6 }], [3.9, { hLw: 1, hLx: 62, hLy: -460, hRw: 1, hRx: -62, hRy: -460, hy: STAND_HY + 26, lean: 0.02, nod: 0.3 }]]),
    face: (t) => {
      const f = faceTrack(t, [[0, "grin"], [0.7, "worry", 0.35], [1.6, "fear", 0.5], [2.6, "melt", 0.9], [3.6, "melt", 0.3]]);
      f.sunDrop = keys(t, [[0.6, 0], [2.0, 1.15]]);
      f.sun = fallK ? 0 : 1;
      return f;
    },
    blinks: [1.55],
  });
  // sunglasses fall with gravity and bounce
  if (fallK) {
    const d = u - 2.1;
    const g = 2400;
    let y = J.head.y - 20 + 0.5 * g * d * d, vy = g * d, bounces = 0, x = J.head.x + d * 40;
    const floor = 1480;
    // simple analytic bounce
    let yy = J.head.y - 20; let v = 0; let tt = 0; const step = 1 / 120; yy = J.head.y - 20; v = 0;
    while (tt < d) { v += g * step; yy += v * step; if (yy > floor) { yy = floor; v = -v * 0.42; bounces++; } tt += step; }
    y = yy; void vy; void bounces; void x;
    drawSun(c, J.head.x + 6 + d * 40, y, d * 4 + 0.3, 0.9);
  }
}

/* ─── E: office door  Motiur ─── */
function renderEdoor(c: Ctx, u: number) {
  bands(c, 0, H, ["#6f7f8c", "#667684", "#5d6c79"]);
  c.fillStyle = "#4a5764"; c.fillRect(0, 1480, W, 500);
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? "#566472" : "#4a5764"; c.fillRect(i * 200 - (u * 20) % 200, 1480, 200, 500); }
  // door
  const open = sstep((u - 1.0) / 0.8);
  c.fillStyle = "#2a1d14"; c.fillRect(250, 360, 580, 1120); c.strokeStyle = OUT; c.lineWidth = 9; c.strokeRect(250, 360, 580, 1120);
  // interior glow spills out
  c.fillStyle = `rgba(255,236,170,${0.15 + open * 0.55})`; c.fillRect(270, 380, 540, 1090);
  c.fillStyle = `rgba(255,230,150,${open * 0.3})`; c.beginPath(); c.moveTo(270, 1470); c.lineTo(810, 1470); c.lineTo(1000 + open * 300, 1920); c.lineTo(80 - open * 300, 1920); c.fill();
  c.save(); c.translate(270, 0); c.scale(1 - open * 0.82, 1);
  c.fillStyle = "#8a5a35"; c.fillRect(0, 380, 540, 1090); c.strokeRect(0, 380, 540, 1090);
  c.fillStyle = "#7a4c2a"; c.fillRect(40, 440, 200, 380); c.fillRect(300, 440, 200, 380); c.fillRect(40, 880, 200, 520); c.fillRect(300, 880, 200, 520);
  circ(c, 480, 960, 18, "#f2c230", 5);
  c.restore();
  // nameplate (rotates loose? stays) with big title
  c.save(); c.translate(540, 300); rr(c, -330, -80, 660, 160, 14, "#d6b25a", OUT, 8);
  txt(c, "মতিউর সাহেব", 0, -22, 54, "#2a1d14", { weight: 900 }); txt(c, "সদস্য, রাজস্ব বিভাগ", 0, 38, 36, "#2a1d14", { weight: 800 });
  c.restore();
  // flickering corridor tube light
  const fl = Math.sin(u * 37) > 0.7 && u < 0.9 ? 0.4 : 1;
  c.fillStyle = `rgba(255,255,230,${fl})`; rr(c, 380, 40, 320, 28, 12, `rgba(255,255,235,${fl})`, OUT, 5);
}
function renderEroom(c: Ctx, u: number) {
  bands(c, 0, 1500, ["#dfe9ee", "#d5e1e8", "#cbd9e2"]);
  // window with blinds, daylight from left
  c.fillStyle = "#9ed8ff"; c.fillRect(60, 300, 330, 420); c.strokeStyle = OUT; c.lineWidth = 8; c.strokeRect(60, 300, 330, 420);
  for (let i = 0; i < 9; i++) { c.fillStyle = "#f2efe4"; c.fillRect(60, 300 + i * 46 + Math.sin(u * 2 + i) * 1.5, 330, 30); c.strokeRect(60, 300 + i * 46, 330, 30); }
  c.fillStyle = "rgba(255,240,180,0.18)"; c.beginPath(); c.moveTo(60, 720); c.lineTo(390, 720); c.lineTo(650, 1500); c.lineTo(250, 1500); c.fill();
  clockFace(c, 820, 420, 90, u + 3, true);
  // picture frame swings slightly
  c.save(); c.translate(600, 250); c.rotate(Math.sin(u * 1.4) * 0.02); rr(c, -80, 0, 160, 110, 8, "#f0d9a0", OUT, 6); c.fillStyle = "#6aa6d8"; c.fillRect(-64, 16, 128, 78); c.restore();
  fan(c, 540, 60, u, 1, 1.3);
  bands(c, 1500, 1920, ["#8b6a4a", "#826243"]);
  // chair + Motiur seated, desk in front
  rr(c, 420, 900, 360, 520, 40, "#3a3a46", OUT, 7);
  const lensFx = (cc: Ctx, r: number) => { cc.fillStyle = "#1b1b24"; cc.fillRect(-r, -r, r * 2, r * 2); cc.fillStyle = "#8affb0"; cc.font = `800 ${r * 0.62}px ${FONTS}`; cc.textAlign = "center"; cc.textBaseline = "middle"; const v = Math.floor(100000 * Math.pow(1.7, u * 2)); cc.fillText(bn(v > 9999999 ? "∞" : v.toLocaleString("en-US")), 0, 0); };
  person(c, MOTIUR, {
    x: 600, gy: 1560, facing: -1, t: u, seed: 3, scale: 1.18, light: LT, lensFx,
    pose: (t) => track(t, [[0, { hy: -146, fLx: 110, fRx: 90, hRw: 1, hRx: 112, hRy: -300, lean: 0.05, neck: 0.12, yaw: 0.55, byaw: 0.85, aLs: 0.3, aLe: 0.5 }], [3, { hy: -146, fLx: 110, fRx: 90, hRw: 1, hRx: 112, hRy: -305, lean: 0.1, neck: 0.12, yaw: 0.55, byaw: 0.85 }]]),
    face: (t) => faceTrack(t, [[0, "worry", 0.1], [0.6, "numb", 0.5], [1.8, "clench", 0.8, 0.8], [3.6, "clench", 0.6, 1]]),
    idle: 0.5,
    handR: (cc, x, y) => phone(cc, x + 14, y - 40, 0.15, "#c8ffd8", true, 1.2),
  });
  // desk in front; cup trembles, tea ripples
  c.fillStyle = "#7a5230"; c.fillRect(-50, 1350, W + 100, 700); c.strokeStyle = OUT; c.lineWidth = 8; c.strokeRect(-50, 1350, W + 100, 700);
  c.fillStyle = "#946640"; c.fillRect(-50, 1350, W + 100, 34);
  const tr = Math.sin(u * 60) * 2.2 * clamp(0.4 + u * 0.3, 0, 1);
  c.save(); c.translate(250 + tr, 1336);
  rr(c, -46, -62, 92, 66, 14, "#fff", OUT, 6); c.fillStyle = "#c98a4a"; c.beginPath(); c.ellipse(0, -50, 38, 6 + Math.abs(Math.sin(u * 30)) * 2, 0, 0, 7); c.fill();
  c.strokeStyle = OUT; c.lineWidth = 6; c.beginPath(); c.arc(50, -30, 18, -1.5, 1.5); c.stroke();
  c.fillStyle = "#fff"; c.beginPath(); c.ellipse(0, 6, 64, 11, 0, 0, 7); c.fill(); c.stroke(); c.restore();
  steam(c, 250, 1270, u, 2, 3, 0.1);
  // buzzing phone vibrates on desk
  c.save(); c.translate(860 + Math.sin(u * 55) * 3, 1340); c.rotate(0.15); rr(c, -26, -14, 52, 90, 8, "#1a1a24", OUT, 5); c.fillStyle = "#8ad4ff"; c.fillRect(-20, -8, 40, 70); c.restore();
}
function renderE(c: Ctx, u: number) {
  if (u < 1.8) {
    renderEdoor(c, u);
  } else renderEroom(c, u - 1.8);
}

function cutCam(t: number): Cam {
  if (t < S1) return { x: 0, y: 0, z: 1.0 + t * 0.012, shake: 0 };
  if (t < S2) return { x: 0, y: 0, z: 1.0 + (t - S1) * 0.01, shake: 0 };
  if (t < S3) return { x: 0, y: 0, z: 1, shake: 1.2 };
  if (t < S4) return { x: 0, y: 0, z: 1 + (t - S3) * 0.02, shake: 0 };
  const u = t - S4;
  if (u < 1.8) return { x: 0, y: 0, z: 1 + sstep(u / 1.8) * 0.5, shake: 0 };
  return { x: 0, y: keys(u, [[1.8, 0], [5.6, -40]]), z: keys(u, [[1.8, 1.0], [5.6, 1.22]]), shake: 0 };
}
export const viralScene: SceneDef = {
  id: "viral", name: "০০:২০ ওপেন লুপ — ভাইরাল", dur: DUR, cam: cutCam,
  render: (c, t, cam) => {
    void cam;
    if (t < S1) renderA(c, t);
    else if (t < S2) renderB(c, t - S1);
    else if (t < S3) renderC(c, t - S2);
    else if (t < S4) renderD(c, t - S3);
    else renderE(c, t - S4);
  },
  amb: "phone", music: (t) => (t > S4 + 1.8 ? 0 : 0.5),
  grade: ["#fff3e0", 0.08],
  texts: [{ t0: S4 + 0.5, t1: S4 + 5.2, text: "এত টাকা এলো\nকোথা থেকে? ", style: "hook", y: 230, size: 76 }],
  vo: [vo(0.4, "ভিডিও *ভাইরাল।*"), vo(S1 + 0.2, "কিন্তু মানুষ ছাগলের দিকে তাকাল না।"), vo(S1 + 2.7, "তারা তাকাল ছাগলের *মালিকের* *বাবার* দিকে।"), vo(S2 + 0.3, "জানা গেল, বাবা *রাজস্ব* বিভাগের বড় কর্মকর্তা।"), vo(S3 + 0.1, "সরকারি বেতনে *পনেরো* *লাখের* ছাগল?"), vo(S3 + 2.3, "হিসাবটা মিলছিল না।"), vo(S3 + 3.8, "ছাগলও মেলাতে পারত না, সে শুধু *অঙ্কে* *কাঁচা।*")],
  sfx: [{ t: 0.2, type: "notif" }, { t: 1.0, type: "notif" }, { t: 2.0, type: "notif" }, { t: 2.6, type: "pop" }, { t: 3.3, type: "bleat", vol: 0.5 },
    { t: S1 + 0.5, type: "tick" }, { t: S1 + 1.1, type: "tick" }, { t: S1 + 1.7, type: "tick" }, { t: S1 + 2.45, type: "gasp", vol: 0.6 }, { t: S1 + 2.5, type: "clink" }, { t: S1 + 3.4, type: "clink", vol: 0.6 }, { t: S1 + 1.4, type: "honk", vol: 0.4 },
    { t: S2 + 1.1, type: "pop" }, { t: S2 + 3.7, type: "sad", vol: 0.5 },
    ...[0.3, 0.65, 1.0, 1.35, 1.7, 2.05].map((d) => ({ t: S3 + d, type: "notif", vol: 0.8 })), { t: S3 + 2.1, type: "pop" }, { t: S3 + 2.5, type: "clink" }, { t: S3 + 2.9, type: "clink", vol: 0.6 }, { t: S3 + 3.3, type: "clink", vol: 0.3 },
    { t: S4 + 1.0, type: "door" }, { t: S4 + 1.8, type: "tock" }, { t: S4 + 2.8, type: "tick" }, { t: S4 + 3.8, type: "tock" }, { t: S4 + 4.8, type: "tick" }],
};
void rnd; void lerp; void pendulum; void moveX; void faceFrom; void dust; void crowd; void drawPerson; void eOut; void txt;
