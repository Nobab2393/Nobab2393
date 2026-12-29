// S3: split screen — Apa sips tea at New Market (top) vs. Karim plastering & posting (bottom).
import { Pose, blankPose, faceAt, FaceKey, ks, lerp, norm2, hash, TAU, INK, clamp, smooth, EX, backOut } from "./core";
import { computeRig, toWorld } from "./rig";
import { WALK, applyGait, idleLayer, mkTrack, landings } from "./motion";
import { Env, actorDraw, armFK, armIK, headOf, seg } from "./stage";
import { APA, KORMI, mkExtra } from "./characters";
import { circ, fan, poly, rect, rrect, wheel, cloud, bird, bubble } from "./bg";
import { FONT } from "./studioScene";

type C = CanvasRenderingContext2D;
export const T0 = 19.2;
const LIGHT_TOP = norm2(-0.6, -0.8), LIGHT_BOT = norm2(0, -1);
const PEDS = [{ def: mkExtra(51, "shirt"), x0: -150, v: 95, y: 662, f: 1 as const }, { def: mkExtra(52, "tee", "cap"), x0: 1250, v: -80, y: 676, f: -1 as const }];
const PTR = mkTrack(0, 14.5, 0.5, 0.7);
const pedRoot = (i: number) => (s: number) => PEDS[i].x0 + PEDS[i].v * s;

const APA_FACE: FaceKey[] = [[0, "proud"], [2.4, "smile", 0.4], [3.1, "bliss", 0.5], [4.3, "bliss"], [4.6, "smile", 0.3], [5.1, "bliss", 0.4], [6.2, "bliss"], [6.6, "proud", 0.4], [9.4, "bliss", 0.5], [10.4, "bliss"], [10.8, "smug", 0.5], [14.4, "bliss", 0.8]];
export function apaPose(s: number): Pose {
  const p = blankPose();
  p.x = 420; p.y = 890; p.scale = 0.98; p.face = 1;
  idleLayer(p, s, APA.seed, 1.1);
  p.expr = faceAt(s, APA_FACE);
  p.held = ["cup", "fishbag"];
  p.headTurn = 0.35;
  const sip = Math.max(seg(s, 3.0, 4.3, 0.3), seg(s, 5.0, 6.2, 0.3), seg(s, 9.4, 10.5, 0.3));
  const hd = headOf(p);
  armIK(p, 0, lerp(hd.x + 52, hd.x + 30, sip), lerp(hd.y + 150, hd.y + 98, sip), 1);
  p.headRot += -0.16 * sip + Math.sin(s * 1.3) * 0.03; p.shrug += 6 * sip;
  p.arms[1] = { a: 0.12 + Math.sin(s * 1.9) * 0.05, b: 0.15 };
  p.hipX += Math.sin(s * 1.6) * 6;
  return p;
}

const KFACE: FaceKey[] = [[0, "pain"], [2.5, "worry", 0.5], [6.8, "pain", 0.3], [8.0, "worry", 0.2], [8.5, "pain", 0.08], [8.9, "worry", 0.2], [9.8, "pain", 0.08], [10.3, "worry", 0.3], [11.2, "sad", 0.4], [12.1, { ...EX.forced, tear: 1, shine: 1, sweat: 0.2 }, 0.4], [13.6, { ...EX.cry, mo: 0.2, sL: 0.3, sR: 0.3, tear: 1 }, 0.8]];
export function kormiPose(s: number): Pose {
  const p = blankPose();
  p.x = 400; p.y = 890; p.scale = 1; p.face = 1;
  idleLayer(p, s, KORMI.seed, 0.6);
  p.mods = { bandage: true, cast: 2 };
  p.expr = faceAt(s, KFACE);
  p.lean += 0.09; p.headRot += 0.14; p.headTurn = 0.15;
  p.arms[1] = { a: 0.4, b: 1.65 };
  p.armFront = [true, true];
  const wrap = seg(s, 7.0, 11.0, 0.3);
  const hd = headOf(p);
  if (wrap < 0.01 || s > 11.1) {
    p.held[0] = "phone";
    armIK(p, 0, 70 + Math.sin(s * 15) * 3, -(-300) * -1 + 0, 0); // placeholder keeps types happy
    const typ = s < 7.0 ? 1 : seg(s, 11.1, 15, 0.25);
    armIK(p, 0, 74 + Math.sin(s * 16) * 3, -(hd.y + 200) + 0 - 0, 0);
    armIK(p, 0, 74 + Math.sin(s * 16) * 3, hd.y + 200 + Math.sin(s * 14) * 3, Math.max(typ, s < 7 ? 1 : 0));
  } else {
    const a = s * 6.5;
    armIK(p, 0, hd.x + Math.cos(a) * 92, hd.y - 4 + Math.sin(a) * 70, wrap);
    p.headRot += Math.sin(s * 3) * 0.04;
  }
  return p;
}
const PAT = mkExtra(41, "tee", "short");
const patFace: FaceKey[] = [[0, "smile"], [3, "laugh", 0.3], [4, "smile", 0.4], [8, "worry", 0.4], [9.5, "laugh", 0.3], [11, "smile", 0.4], [13, "laugh", 0.3]];
function patientPose(s: number): Pose {
  const p = blankPose();
  p.x = 890; p.y = 724; p.scale = 0.62; p.face = 1;
  p.hipH = 66; p.roll = -Math.PI / 2 + Math.sin(s * 1.3) * 0.01;
  p.feet = [{ x: 8, lift: 66 - 226, ang: 0.3 }, { x: -8, lift: 66 - 226, ang: -0.2 }];
  p.arms = [{ a: Math.PI / 2 + Math.sin(s * 14) * 0.03, b: 0.12 }, { a: 0.2, b: 0.1 }];
  p.held[0] = "phone"; p.mods = { bandage: true, cast: 2 };
  p.expr = faceAt(s, patFace); p.breath = Math.sin(s * 2.2) * 0.5 + 0.5;
  p.headTurn = -0.2;
  return p;
}
function pedPose(i: number, s: number): Pose {
  const p = blankPose(); p.y = PEDS[i].y; p.scale = 0.5; p.face = PEDS[i].f;
  applyGait(p, s, PTR, pedRoot(i), WALK);
  p.expr = faceAt(s, [[0, i ? "smile" : "bored"], [5, i ? "think" : "smile"], [10, "bored"]]);
  return p;
}
function pullerPose(x: number, dir: 1 | -1, t: number): Pose {
  const p = blankPose(); p.x = x; p.y = 690; p.scale = 0.42; p.face = dir;
  const th = -(x * dir) / 40; // pedals turn with the wheels (no sliding)
  p.hipH = 205; p.lean = 0.2;
  const f = (k: number) => ({ x: 40 + 55 * Math.cos(th + k), lift: 95 + 55 * Math.sin(th + k) - 14, ang: 0.1 * Math.cos(th + k) });
  p.feet = [f(0), f(Math.PI)];
  p.arms = [{ a: 0, b: 0, ik: { x: 150, y: 330, bend: -1 } }, { a: 0, b: 0, ik: { x: 150, y: 330, bend: -1 } }];
  p.armFront = [true, true]; p.expr = faceAt(t, [[0, "deadpan"]]); p.headTurn = 0.2;
  return p;
}
const PULLER = mkExtra(61, "shirt", "turban");
function rickshaw(c: C, x: number, dir: 1 | -1, t: number, env: Env) {
  const rot = (x * dir) / 46;
  c.save(); c.translate(x, 690); c.scale(dir, 1); c.lineCap = "round";
  wheel(c, -100, -48, 48, rot); wheel(c, 88, -44, 44, rot * 1.05);
  c.strokeStyle = INK; c.lineWidth = 12;
  c.beginPath(); c.moveTo(88, -44); c.lineTo(63, -139); c.moveTo(17, -40); c.lineTo(-8, -92); c.moveTo(17, -40); c.lineTo(-100, -48); c.moveTo(63, -139); c.lineTo(-8, -92); c.stroke();
  c.strokeStyle = "#d8262f"; c.lineWidth = 6; c.stroke();
  rrect(c, -190, -100, 140, 24, 6, "#ffd23f", 5);
  c.beginPath(); c.moveTo(-190, -100); c.quadraticCurveTo(-190, -230, -100, -230); c.quadraticCurveTo(-30, -230, -48, -100); c.closePath(); c.fillStyle = "#2f9ae0"; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  c.save(); c.clip(); c.fillStyle = "#ff5a3c"; for (let i = 0; i < 4; i++) c.fillRect(-190 + i * 38, -240, 19, 160); c.restore();
  c.restore();
  void env;
}

function chip(c: C, x: number, y: number, text: string, col: string) {
  c.font = `900 40px ${FONT}`; const w = c.measureText(text).width + 50;
  rrect(c, x, y, w, 62, 31, col, 6); c.fillStyle = INK; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(text, x + 25, y + 33);
}

function drawMarket(c: C, t: number, s: number) {
  const env: Env = { t, light: LIGHT_TOP, wind: 0.3, shadowCol: "#b9a47c", sx: 0.3 };
  rect(c, 0, 0, 1080, 940, "#9fdcff");
  [0, 1, 2].forEach((i) => cloud(c, ((i * 420 + t * 14) % 1500) - 200, 70 + i * 22, 0.8, "#fff", "#dcefff"));
  for (let i = 0; i < 4; i++) bird(c, 1200 - ((t * 110 + i * 70) % 1500), 120 + i * 24 + Math.sin(t * 2 + i) * 8, 0.6, t, i);
  rect(c, 0, 90, 1080, 480, "#f2dfae"); rect(c, 0, 90, 1080, 24, "#d6b878");
  // three bays: tea stall (fan, kettle), fish stall, shutter shop
  const awn = ["#d8262f", "#2f9ae0", "#2ea35a"];
  for (let i = 0; i < 3; i++) {
    const x = i * 360;
    rect(c, x + 14, 190, 332, 370, i === 0 ? "#fff1cf" : i === 1 ? "#ffe9c2" : "#e8f0e8");
    c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(x + 14, 190, 332, 370);
    poly(c, [[x, 190], [x + 360, 190], [x + 340, 150], [x + 20, 150]], awn[i], 6);
    for (let k = 0; k < 6; k++) poly(c, [[x + k * 60, 190], [x + k * 60 + 30, 190], [x + k * 60 + 28 + 2, 150], [x + k * 60 + 18, 150]], "rgba(255,255,255,0.6)");
    const sway = Math.sin(t * 1.5 + i) * 3 + 2; // awning scallops flutter in the breeze
    for (let k = 0; k < 6; k++) { circ(c, x + 30 + k * 60 + sway * 0.2, 192, 15, awn[i], 4); }
  }
  // tea stall: fan, kettle on flame with steam, tea man
  fan(c, 190, 232, 90, t, 9 + Math.sin(t * 0.5) * 0.3, "#fff");
  rect(c, 40, 470, 300, 90, "#8b5a34"); c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(40, 470, 300, 90);
  poly(c, [[60, 470], [110, 470], [105, 420], [64, 420]], "#c0c6cf", 5); rect(c, 100, 440, 28, 8, "#c0c6cf");
  for (let i = 0; i < 3; i++) { const ph = (t * 0.8 + i * 0.33) % 1; c.globalAlpha = 1 - ph; c.strokeStyle = "#fff"; c.lineWidth = 6; c.beginPath(); c.moveTo(130 + i * 6, 440 - ph * 60); c.quadraticCurveTo(140 + i * 6 + ph * 20, 410 - ph * 60, 130 + i * 6 + ph * 14, 380 - ph * 70); c.stroke(); c.globalAlpha = 1; }
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(70 + i * 14, 466); c.quadraticCurveTo(76 + i * 14, 446 - Math.sin(t * 12 + i) * 6, 70 + i * 14, 430 - Math.sin(t * 12 + i * 2) * 8); c.strokeStyle = "#ff8a1e"; c.lineWidth = 7; c.stroke(); }
  // fish stall: hilsa on ice, hanging bulb swings
  rect(c, 400, 480, 300, 80, "#6aa6c9"); c.strokeStyle = INK; c.strokeRect(400, 480, 300, 80);
  for (let i = 0; i < 4; i++) { c.save(); c.translate(440 + i * 70, 478); c.rotate(-0.1 + i * 0.06); c.beginPath(); c.ellipse(0, 0, 44, 16, 0, 0, TAU); c.fillStyle = "#cfdbe8"; c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); circ(c, -28, -3, 3.5, INK); c.restore(); }
  const bs = Math.sin(t * 1.9) * 0.18; c.save(); c.translate(560, 190); c.rotate(bs); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 60); c.stroke(); circ(c, 0, 76, 16, "#ffe27a", 4); c.fillStyle = "rgba(255,230,120,0.25)"; c.beginPath(); c.arc(0, 76, 44, 0, TAU); c.fill(); c.restore();
  // shutter shop (rolls up and down)
  const rise = smooth(Math.sin(s * 0.7) * 1.4 + 0.3);
  rect(c, 740, 200, 300, 350, "#cdd9e8");
  rrect(c, 790, 320, 90, 110, 8, "#fff", 4); rect(c, 800, 330, 70, 80, "#ffb3b3");
  const sh = 350 * (1 - rise); rect(c, 740, 200, 300, sh, "#8793a6"); for (let i = 0; i < sh / 22; i++) rect(c, 740, 200 + i * 22, 300, 4, "#6d788b"); c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(740, 200, 300, 350);
  // signboard
  rrect(c, 250, 96, 580, 70, 14, "#1f4fbf", 6); c.fillStyle = "#fff"; c.font = `900 48px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("নিউমার্কেট", 540, 133);
  if (hash(Math.floor(t * 7)) > 0.93) { c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(250, 96, 580, 70); } // neon flicker
  // road + traffic
  rect(c, 0, 570, 1080, 140, "#6d7280"); for (let i = -1; i < 8; i++) rect(c, i * 160 + ((t * 40) % 160), 636, 80, 8, "#f3e9b0");
  rect(c, 0, 566, 1080, 10, "#9aa0ad");
  const rx = -300 + 200 * (s - 0.5), rx2 = 1500 - 190 * (s - 8);
  const peds = [0, 1];
  // pedestrians (full walk cycles, background plane)
  peds.forEach((i) => actorDraw(c, PEDS[i].def, (tt) => pedPose(i, tt - T0), t, env));
  if (rx > -400 && rx < 1400) { actorDraw(c, PULLER, (tt) => pullerPose(-300 + 200 * (tt - T0 - 0.5), 1, tt), t, { ...env, shadowCol: "#4f5463" }); rickshaw(c, rx, 1, t, env); }
  if (rx2 > -400 && rx2 < 1500 && s > 8) { actorDraw(c, mkExtra(62, "tee", "cap"), (tt) => pullerPose(1500 - 190 * (tt - T0 - 8), -1, tt), t, { ...env, shadowCol: "#4f5463" }); rickshaw(c, rx2, -1, t, env); }
  // sidewalk
  rect(c, 0, 706, 1080, 234, "#dfcfa8"); rect(c, 0, 700, 1080, 12, "#b9a47c");
  for (let i = 0; i < 9; i++) { c.strokeStyle = "rgba(120,96,50,0.25)"; c.lineWidth = 4; c.beginPath(); c.moveTo(i * 150, 712); c.lineTo(i * 200 - 100, 940); c.stroke(); }
  actorDraw(c, APA, apaPose, s, env, { blinks: [1.1, 4.6, 6.7] });
  // puddle/steam reflection hint: shopping flies? (none) ; tag
  chip(c, 24, 22, "ওপারে • নিউমার্কেট", "#ffe14a");
}

function drawWard(c: C, t: number, s: number) {
  const env: Env = { t, light: LIGHT_BOT, wind: 0, shadowCol: "#7f908a", sx: 0.0 };
  rect(c, 0, 0, 1080, 940, "#d3ecd9"); rect(c, 0, 610, 1080, 330, "#a8b9b1");
  rect(c, 0, 596, 1080, 16, "#7f968c");
  for (let i = 0; i < 9; i++) { c.strokeStyle = "rgba(60,90,80,0.2)"; c.lineWidth = 4; c.beginPath(); c.moveTo(540 + (i - 4) * 80, 612); c.lineTo(540 + (i - 4) * 240, 940); c.stroke(); }
  // tube light flicker
  const on = hash(Math.floor(t * 9)) > 0.1 || s < 1;
  rrect(c, 260, 28, 420, 26, 10, on ? "#f6fff2" : "#9aa59a", 5);
  if (on) { c.fillStyle = "rgba(255,255,240,0.16)"; poly(c, [[260, 54], [680, 54], [880, 600], [60, 600]], "rgba(255,255,240,0.1)"); }
  fan(c, 880, 50, 100, t, 6 + Math.sin(t * 0.4) * 0.3, "#f1efe3");
  // wall clock ticks, red cross
  circ(c, 960, 190, 50, "#fff", 6); c.strokeStyle = INK; c.lineCap = "round"; c.lineWidth = 6; c.beginPath(); c.moveTo(960, 190); c.lineTo(960, 160); c.stroke();
  c.lineWidth = 3; const sa = Math.floor(t) * 0.1047 * 1; c.beginPath(); c.moveTo(960, 190); c.lineTo(960 + Math.sin(sa * 6) * 40, 190 - Math.cos(sa * 6) * 40); c.stroke();
  rrect(c, 90, 110, 110, 110, 14, "#fff", 6); c.fillStyle = "#d8262f"; c.fillRect(124, 134, 42, 62); c.fillRect(110, 152, 70, 26);
  // drip stand with swinging bag and falling drops
  c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(110, 900); c.lineTo(110, 380); c.lineTo(180, 380); c.stroke(); c.strokeStyle = "#c0c6cf"; c.lineWidth = 5; c.stroke();
  c.save(); c.translate(180, 380); c.rotate(Math.sin(t * 1.4) * 0.06); rrect(c, -24, 0, 48, 90, 12, "rgba(210,240,255,0.9)", 5); rect(c, -18, 30, 36, 54, "#8fd0f0"); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 90); c.lineTo(0, 130); c.stroke();
  const ph = (t * 1.1) % 1; circ(c, 0, 140 + ph * ph * 120, 5 * (1 - ph * 0.3), "#8fd0f0", 2); c.restore();
  // bed + patient
  rect(c, 690, 724, 360, 30, "#f2f2f2"); c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(690, 724, 360, 30);
  rect(c, 700, 754, 12, 130, "#8d97a3"); rect(c, 1030, 754, 12, 130, "#8d97a3");
  c.beginPath(); c.ellipse(750, 714, 52, 18, 0, 0, TAU); c.fillStyle = "#fff"; c.fill(); c.stroke();
  actorDraw(c, PAT, patientPose, s, env, { shadow: false, blinks: [2, 7] });
  rect(c, 690, 724, 360, 12, "rgba(60,120,200,0.9)"); // blanket edge in front
  // Karim
  const kp = kormiPose(s);
  actorDraw(c, KORMI, kormiPose, s, env, { blinks: [1.4, 5.6, 8.5, 12.2] });
  // bandage roll strip while wrapping
  if (s > 7.2 && s < 10.9) {
    const rig = computeRig(kp); const hnd = toWorld(kp, rig.hands[0]); const hd = toWorld(kp, rig.head);
    c.strokeStyle = INK; c.lineWidth = 20; c.lineCap = "round"; c.beginPath(); c.moveTo(hnd.x, hnd.y); c.quadraticCurveTo((hnd.x + hd.x) / 2 + 30, (hnd.y + hd.y) / 2 + 20, hd.x, hd.y - 36); c.stroke();
    c.strokeStyle = "#fbfaf4"; c.lineWidth = 13; c.stroke(); circ(c, hnd.x, hnd.y, 20, "#fbfaf4", 5);
  }
  // Facebook post card with ticking likes (captioning!)
  const u = (s - 12.2) / 0.45;
  if (u > 0) {
    const k = backOut(Math.min(1, u));
    c.save(); c.translate(540, 190); c.scale(k, k);
    rrect(c, -400, -90, 800, 190, 22, "#fff", 7); rect(c, -400, -90, 800, 14, "#1877f2");
    circ(c, -340, -28, 30, "#ffd23f", 5); c.fillStyle = INK; c.font = `800 26px ${FONT}`; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("করিম • এইমাত্র", -296, -40); c.fillStyle = "#6a7a90"; c.font = `600 20px ${FONT}`; c.fillText("🌐 পাবলিক", -296, -12);
    c.fillStyle = INK; c.font = `900 38px ${FONT}`; c.fillText("নেত্রী কিন্তু প্রায় চলেই এসেছে! 🙏", -370, 40);
    const likes = Math.floor(ks(s, [[12.4, 0], [14.4, 1204]]));
    c.fillStyle = "#4a5a70"; c.font = `700 24px ${FONT}`; c.fillText(`👍❤️😢  ${likes}`, -370, 82);
    c.restore();
    for (let i = 0; i < 5; i++) { const ph = ((s - 12.6 - i * 0.35) / 1.8); if (ph > 0 && ph < 1) { c.globalAlpha = 1 - ph; c.font = "46px sans-serif"; c.textAlign = "center"; c.fillText(["👍", "😢", "❤️", "👍", "😂"][i], 220 + i * 90 + Math.sin(ph * 7 + i) * 18, 330 - ph * 160); c.globalAlpha = 1; } }
  }
  chip(c, 24, 640, "এপারে • মাঠ হাসপাতাল", "#ff9ec2");
}

export function drawSplit(c: C, s: number) {
  const t = s + T0;
  const dz = ks(s, [[0, 1], [7, 1], [14.4, 1.0]]);
  void dz;
  c.save(); c.beginPath(); c.rect(0, 0, 1080, 940); c.clip(); drawMarket(c, t, s);
  const dimT = ks(s, [[0, 0], [6.7, 0], [7.5, 0.5, "s"], [14.4, 0.5]]);
  c.fillStyle = `rgba(14,18,44,${dimT})`; c.fillRect(0, 0, 1080, 940); c.restore();
  c.save(); c.translate(0, 980); c.beginPath(); c.rect(0, 0, 1080, 940); c.clip(); drawWard(c, t, s);
  const dimB = ks(s, [[0, 0], [2.2, 0], [2.9, 0.5, "s"], [6.7, 0.5], [7.4, 0, "s"]]);
  c.fillStyle = `rgba(14,18,44,${dimB})`; c.fillRect(0, 0, 1080, 940); c.restore();
  rect(c, 0, 940, 1080, 40, "#14102a"); rect(c, 0, 954, 1080, 12, "#ffe14a");
  // split reveal: wipe in
  const wipe = ks(s, [[0, 0], [0.5, 1, "o"]]);
  if (wipe < 1) { c.fillStyle = "#14102a"; c.fillRect(0, 0, 1080, 1920 * (1 - wipe)); }
}
export const splitSfx: [number, string, number?][] = (() => {
  const o: [number, string, number?][] = [];
  PEDS.forEach((_, i) => landings(PTR).forEach((l) => { if (l % 2 < 0.5 && i === 0) o.push([l + T0, "step", 0.15]); }));
  [3.4, 5.5, 9.8].forEach((x) => o.push([x + T0, "sip"], [x + 0.9 + T0, "ahh", 0.6]));
  [2.4, 7.3].forEach((x) => o.push([x + T0, "bell", 0.8]));
  [3.2, 5.0, 8.0].forEach((x) => o.push([x + T0, "bell", 0.5]));
  [8.5, 9.8].forEach((x) => o.push([x + T0, "gasp", 0.7]));
  for (let k = 0; k < 14; k++) o.push([11.3 + k * 0.17 + T0, "click", 0.6]);
  o.push([12.25 + T0, "notify"], [12.9 + T0, "pop", 0.6], [13.5 + T0, "pop", 0.6], [0.1 + T0, "swish"], [13.9 + T0, "pop", 0.6]);
  return o;
})();
void clamp; void lerp; void bubble;
