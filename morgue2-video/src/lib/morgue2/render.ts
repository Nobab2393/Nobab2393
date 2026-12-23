import { drawCelArmsGesture, drawCelHead, MouthViseme } from "../celRenderer";
import { DEFAULT_FACE_STATES, DR_SAYAN_DESIGN } from "../design-seed";
import type { EyeState, EyelineDirection, FaceEmotion, GestureType, MouthMode } from "../types";
import { Acting, CamKey, Emotion, Gesture, clamp, smooth } from "./engine";
import { MORGUE2, MorgueProps } from "./story";

const W = 1080;
const H = 1920;
const OUT = "#0d0a10";
const FONT = "'Noto Sans Bengali', sans-serif";
const design = DR_SAYAN_DESIGN;
const faceStates = DEFAULT_FACE_STATES;

type Ctx = CanvasRenderingContext2D;
const fillRect = (ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, stroke?: string, lw = 1) => {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
};
const ellipse = (ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke?: string, lw = 1) => {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
};
const line = (ctx: Ctx, points: number[], stroke: string, width: number) => {
  ctx.beginPath(); ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
};
const text = (ctx: Ctx, value: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center", stroke?: string, lw = 0) => {
  ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  if (stroke && lw) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(value, x, y); }
  ctx.fillStyle = color; ctx.fillText(value, x, y);
};
const latest = <T extends { t: number }>(items: T[], t: number): T | undefined => {
  let found: T | undefined;
  for (const item of items) { if (item.t <= t) found = item; else break; }
  return found;
};
const activeFx = <T extends { t: number; hold: number }>(items: T[], t: number): { item: T; amount: number } | undefined => {
  const item = latest(items, t);
  if (!item || t > item.t + item.hold) return undefined;
  const p = clamp((t - item.t) / item.hold);
  const amount = p < 0.2 ? p / 0.2 : p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1;
  return { item, amount };
};
const samplePos = (items: Array<{ t: number; x: number }>, t: number) => {
  const cur = latest(items, t) ?? items[0];
  const next = items.find((v) => v.t > t);
  if (!next) return cur.x;
  return cur.x + (next.x - cur.x) * smooth((t - cur.t) / (next.t - cur.t));
};
const sampleGaze = (acting: Acting, t: number) => {
  const cur = latest(acting.gaze, t) ?? acting.gaze[0];
  const next = acting.gaze.find((v) => v.t > t);
  if (!next) return cur;
  const p = smooth((t - cur.t) / (next.t - cur.t));
  return { x: cur.x + (next.x - cur.x) * p, y: cur.y + (next.y - cur.y) * p };
};
function cameraAt(keys: CamKey[], t: number) {
  let a = keys[0];
  let b: CamKey | undefined;
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].t <= t) { a = keys[i]; b = keys[i + 1]; } else break;
  }
  if (!b || b.cut) return { cx: a.cx, cy: a.cy, z: a.z };
  const p = smooth((t - a.t) / Math.max(0.001, b.t - a.t));
  return { cx: a.cx + (b.cx - a.cx) * p, cy: a.cy + (b.cy - a.cy) * p, z: a.z + (b.z - a.z) * p };
}
function shakeAt(t: number) {
  let x = 0, y = 0;
  for (const s of MORGUE2.shakes) {
    if (t >= s.t && t < s.t + s.dur) {
      const decay = 1 - (t - s.t) / s.dur;
      x += Math.sin(t * 93) * s.amp * decay;
      y += Math.cos(t * 71) * s.amp * 0.65 * decay;
    }
  }
  return { x, y };
}
function drawMorgueLayer(ctx: Ctx, amount: number) {
  if (amount <= 0) return;
  ctx.save(); ctx.globalAlpha = amount;
  fillRect(ctx, 60, 120, 960, 1560, "#14242a");
  fillRect(ctx, 60, 120, 960, 1560, "#1b2c31", "#263a40", 12);
  // Cold fluorescent ceiling strip and green reflected light.
  fillRect(ctx, 270, 160, 540, 26, "#b8e3d8", "#37545a", 4);
  ctx.fillStyle = "rgba(91,190,165,0.10)";
  ctx.beginPath(); ctx.moveTo(290, 190); ctx.lineTo(790, 190); ctx.lineTo(940, 1240); ctx.lineTo(140, 1240); ctx.closePath(); ctx.fill();
  // Stainless-steel body drawers on both sides of the cracked mirror.
  for (const x of [82, 778]) {
    for (let row = 0; row < 3; row++) {
      const y = 410 + row * 238;
      fillRect(ctx, x, y, 220, 208, row === 1 && x > 500 ? "#26363a" : "#304247", "#0b1417", 8);
      fillRect(ctx, x + 14, y + 16, 192, 18, "#587078");
      fillRect(ctx, x + 82, y + 76, 56, 12, "#93a7ab", "#172529", 3);
      text(ctx, row === 1 && x > 500 ? "03" : "", x + 110, y + 150, 34, "#9fb4b7");
    }
  }
  // Autopsy table and floor drain in the basement morgue.
  fillRect(ctx, 320, 1215, 440, 46, "#60777b", "#0b1417", 7);
  fillRect(ctx, 370, 1260, 24, 150, "#41575c");
  fillRect(ctx, 720, 1260, 24, 150, "#41575c");
  for (let i = 0; i < 5; i++) line(ctx, [455 + i * 38, 1390, 455 + i * 38, 1460], "#172529", 7);
  ctx.restore();
}
function drawLiftBackdrop(ctx: Ctx, p: MorgueProps, t: number) {
  const flicker = p.liftFall > 0 && p.liftFall < 1 ? (Math.sin(t * 40) > 0 ? 1 : 0.55) : 1;
  ctx.save(); ctx.globalAlpha = flicker;
  fillRect(ctx, -300, -300, 1680, 2520, "#11161c");
  fillRect(ctx, 60, 120, 960, 1560, "#1d2731", "#39434e", 18);
  fillRect(ctx, 150, 210, 780, 1040, "#243444", "#0e141b", 10);
  ctx.beginPath(); ctx.moveTo(210, 1250); ctx.lineTo(520, 210); ctx.lineTo(660, 210); ctx.lineTo(350, 1250); ctx.closePath();
  ctx.fillStyle = "rgba(46,67,86,0.5)"; ctx.fill();
  drawMorgueLayer(ctx, p.liftFall);
  if (p.threeShadows > 0) {
    ctx.save(); ctx.globalAlpha = p.threeShadows * 0.92;
    for (const [i, cx] of [330, 540, 750].entries()) {
      const cy = 520 + (i % 2) * 36;
      ellipse(ctx, cx, cy, 86, 112, "#0b0e12", "#000000", 6);
      ellipse(ctx, cx - 30, cy - 20, 13, 13, "#c40f22");
      ellipse(ctx, cx + 30, cy - 20, 13, 13, "#c40f22");
      ctx.beginPath(); ctx.moveTo(cx - 110, 1250); ctx.lineTo(cx - 70, 660);
      ctx.quadraticCurveTo(cx, 610, cx + 70, 660); ctx.lineTo(cx + 110, 1250); ctx.closePath();
      ctx.fillStyle = "#27333a"; ctx.fill(); ctx.strokeStyle = "#000000"; ctx.lineWidth = 7; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 40, 760); ctx.quadraticCurveTo(cx - 10, 880, cx - 32, 1020);
      ctx.moveTo(cx + 46, 720); ctx.quadraticCurveTo(cx + 30, 870, cx + 68, 1020);
      ctx.strokeStyle = "#8f0d1d"; ctx.lineWidth = 20; ctx.lineCap = "round"; ctx.stroke();
    }
    ctx.restore();
  }
  if (p.kickCrack > 0) {
    const bloodRun = 140 + 360 * p.bloodFlow + 12 * Math.sin(t * 4) * p.kickCrack;
    ctx.save(); ctx.globalAlpha = p.kickCrack; ctx.lineCap = "round";
    const cracks = [[540,980,380,760],[540,980,700,720],[540,980,760,1040],[540,980,330,1120],[540,980,560,1250]];
    for (const c of cracks) line(ctx, c, "#dfeaf2", 6);
    line(ctx, [430,860,650,850], "#dfeaf2", 4); line(ctx, [420,1080,680,1100], "#dfeaf2", 4);
    ctx.beginPath(); ctx.moveTo(540, 980); ctx.quadraticCurveTo(550, 980 + bloodRun, 534, 980 + bloodRun + 90);
    ctx.strokeStyle = "#c40f22"; ctx.lineWidth = 16; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(470, 900); ctx.quadraticCurveTo(462, 900 + bloodRun * 0.7, 474, 900 + bloodRun * 0.7 + 70);
    ctx.strokeStyle = "#a50d1e"; ctx.lineWidth = 11; ctx.stroke();
    ctx.restore();
  }
  fillRect(ctx, 700, 250, 300, 210, "#05070a", "#39434e", 8);
  if (p.countdown > 0) {
    ctx.save(); ctx.globalAlpha = p.countdown;
    text(ctx, p.timerText, 850, 345, 92, "#ff2438");
    ctx.restore();
  }
  text(ctx, p.floorText, 850, 412, 40, "#ffd23f");
  fillRect(ctx, 60, 250, 340, 120, "#05070a", "#39434e", 7);
  text(ctx, p.weightText, 230, 325, p.weight240 > 0.5 ? 30 : 38, p.weight240 > 0.5 ? "#ff2438" : "#9fd8ff");
  ctx.save(); ctx.globalAlpha = 0.35 + p.intercom * 0.65;
  fillRect(ctx, 110, 430, 150, 190, "#161d24", "#39434e", 7);
  for (let i = 0; i < 5; i++) line(ctx, [135,475 + i * 30,235,475 + i * 30], "#5a6a76", 9);
  if (p.intercom > 0) ellipse(ctx, 185, 452, 11, 11, "#ff2438");
  ctx.restore();
  if (p.professorReveal > 0) {
    ctx.save(); ctx.globalAlpha = p.professorReveal;
    ellipse(ctx, 720, 600, 104, 132, "#c9a184", OUT, 8);
    ctx.beginPath(); ctx.moveTo(620, 540); ctx.quadraticCurveTo(720, 430, 820, 540); ctx.lineTo(820, 500); ctx.quadraticCurveTo(720, 420, 620, 500); ctx.closePath(); ctx.fillStyle = "#d8d8d8"; ctx.fill();
    ellipse(ctx, 682, 590, 14, 14, "#111111"); ellipse(ctx, 758, 590, 14, 14, "#111111");
    ctx.beginPath(); ctx.moveTo(675, 690); ctx.quadraticCurveTo(720, 660, 765, 690); ctx.strokeStyle = "#5a2c1c"; ctx.lineWidth = 10; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(585, 1250); ctx.lineTo(625, 760); ctx.quadraticCurveTo(720, 705, 815, 760); ctx.lineTo(855, 1250); ctx.closePath();
    ctx.fillStyle = "#e8eef2"; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.stroke();
    fillRect(ctx, 688, 820, 64, 90, "#b4141e");
    text(ctx, "HEAD", 720, 878, 30, "#ffffff");
    ctx.restore();
  }
  ctx.restore();
}
function mapGesture(pose: string): GestureType {
  const map: Record<string, GestureType> = {
    fearUp: "fear_defensive", freezeAir: "shock_freeze_drop", pointFloor: "press_alarm",
    gasp: "shock_freeze_drop", pointBox: "hold_flashlight_up", chest: "sad_hand_heart",
    chin: "thinking_chin", clench: "anger_fist_jab", reachWhite: "pry_door",
  };
  return map[pose] ?? "idle_breathe";
}
function mapEmotion(e: Emotion): FaceEmotion {
  return e === "fear" ? "shocked" : e === "normal" ? "normal" : e;
}
function mapEyeline(x: number, y: number): EyelineDirection {
  if (y < -0.35) return "up";
  if (y > 0.4) return "down";
  if (x < -0.35) return "left";
  if (x > 0.35) return "right";
  return "camera";
}
function drawBlackEyes(ctx: Ctx, amount: number, eyeH: number) {
  ctx.save(); ctx.globalAlpha = amount;
  for (const ex of [-14, 14]) {
    ellipse(ctx, ex, -8, 11.5, eyeH + 1.5, "#000000");
    ctx.beginPath(); ctx.moveTo(ex - 4, -8 + eyeH * 0.5);
    ctx.quadraticCurveTo(ex - 7, 18, ex - 2, 46);
    ctx.quadraticCurveTo(ex + 3, 22, ex + 4, -8 + eyeH * 0.5);
    ctx.fillStyle = "rgba(0,0,0,0.82)"; ctx.fill();
  }
  ctx.restore();
}
function drawCharacter(ctx: Ctx, t: number, p: MorgueProps) {
  const a = MORGUE2.acting;
  const emotion = (latest(a.emo, t)?.e ?? "normal") as Emotion;
  const mappedEmotion = mapEmotion(emotion);
  const face = faceStates[mappedEmotion] ?? faceStates.normal;
  const gaze = sampleGaze(a, t);
  const eyeState: EyeState = emotion === "angry" ? "narrow" : emotion === "sad" ? "half_closed" : emotion === "shocked" || emotion === "fear" ? "wide" : "open";
  const charX = samplePos(a.pos, t);
  const charY = 1100 + Math.sin(t * 2.4) * 2.6 * 0.4;
  const scale = 2.96;
  const bodyFx = activeFx(a.body, t);
  const headFx = activeFx(a.head, t);
  const gestureFx = activeFx(a.gestures, t);
  const gesture: Gesture = gestureFx?.item ?? latest(a.gestures, t) ?? { t: 0, hold: 1, pose: "fearUp" };
  const tremble = a.trembleAt(t);
  ctx.save();
  ctx.translate(charX, charY);
  const shrink = bodyFx?.item.fx === "shrink" ? 1 - bodyFx.amount * 0.05 : 1;
  ctx.scale(scale * shrink, scale * shrink);
  if (bodyFx?.item.fx === "lean") ctx.rotate(0.04 * bodyFx.amount);
  if (bodyFx?.item.fx === "back") ctx.translate(-20 * bodyFx.amount, 0);
  const breathe = Math.sin(t * 2.4) * 2.6;
  // Legs — the right leg snaps toward the mirror on the scripted kick.
  ctx.fillStyle = design.trousers; ctx.strokeStyle = design.outline; ctx.lineWidth = 4;
  ctx.fillRect(-34, 96, 28, 110); ctx.strokeRect(-34, 96, 28, 110);
  if (p.kickAnim > 0.001) {
    ctx.save(); ctx.translate(20, 96); ctx.rotate(-1.25 * p.kickAnim);
    ctx.fillStyle = design.trousers; ctx.fillRect(0, 0, 28, 110); ctx.strokeRect(0, 0, 28, 110);
    ctx.fillStyle = design.trousersShadow; ctx.fillRect(14, 0, 14, 110);
    ctx.fillStyle = "#0A0D12"; ctx.fillRect(-2, 103, 34, 15);
    ctx.restore();
  } else {
    ctx.fillRect(6, 96, 28, 110); ctx.strokeRect(6, 96, 28, 110);
    ctx.fillStyle = design.trousersShadow; ctx.fillRect(20, 96, 14, 110);
  }
  // Torso
  ctx.save(); ctx.translate(0, breathe * 0.65);
  ctx.beginPath(); ctx.moveTo(-54, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(-62, 118); ctx.closePath();
  ctx.fillStyle = design.coat; ctx.fill();
  ctx.beginPath(); ctx.moveTo(16, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(22, 118); ctx.closePath(); ctx.fillStyle = design.coatShadow; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-54, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(-62, 118); ctx.closePath();
  ctx.strokeStyle = design.outline; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, -22); ctx.lineTo(0, 26); ctx.lineTo(20, -22); ctx.closePath(); ctx.fillStyle = design.shirt; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -10, 26, 0.15, Math.PI - 0.15); ctx.strokeStyle = "#0F172A"; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = "#94A3B8"; ctx.beginPath(); ctx.arc(-22, 18, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#FFFFFF"; ctx.fillRect(18, 22, 18, 24); ctx.strokeRect(18, 22, 18, 24); ctx.fillStyle = design.badgeAccent; ctx.fillRect(18, 22, 18, 6);
  ctx.fillStyle = design.skin; ctx.fillRect(-13, -44, 26, 24); ctx.strokeRect(-13, -44, 26, 24);
  // Head
  const head = headFx?.item.fx;
  const hx = head === "shake" ? Math.sin(t * 50) * 6 * (headFx?.amount ?? 0) : 0;
  const hy = head === "pullBack" ? -12 * (headFx?.amount ?? 0) : head === "down" ? 12 * (headFx?.amount ?? 0) : 0;
  const tilt = head === "tilt" ? 0.12 * (headFx?.amount ?? 0) : Math.sin(t * 1.1) * 0.025;
  const line = MORGUE2.lines.find((l) => t >= l.start && t < l.start + l.dur);
  let viseme: MouthViseme = "CLOSED";
  let jawDrop = 0;
  let mouthMode: MouthMode = emotion === "happy" ? "talk_smile" : emotion === "shocked" || emotion === "fear" ? "silent_gasp" : "silent_pressed";
  if (line?.id === "e1") {
    const p = clamp((t - line.start) / line.dur);
    const idx = Math.min(line.say.length - 1, Math.floor(p * line.say.length));
    const ch = line.say[idx] ?? "";
    viseme = /[মবপ]/.test(ch) || /[\s।,.!?…]/.test(ch) ? "CLOSED" : /[আঅা]/.test(ch) ? "AA" : /[উঊওৌুূো]/.test(ch) ? "OO" : /[ইঈএঐিীেৈ]/.test(ch) ? "EE" : "SMALL";
    jawDrop = viseme === "CLOSED" ? 0 : 4;
    mouthMode = "talk_scared_tremble";
  }
  const blink = a.blinks.some((b) => Math.abs(t - b) < 0.065) || (() => { const cycle = (t + 0.7) % 2.9; return cycle > 2.75 && cycle < 2.85; })();
  ctx.save(); ctx.translate(hx, -72 + hy); ctx.rotate(tilt);
  drawCelHead({
    ctx, design, emotion: mappedEmotion, eyeState, eyeline: mapEyeline(gaze.x, gaze.y),
    browAngle: face.browAngle, browHeight: face.browHeight, mouthMode, viseme, jawDrop,
    isBlinking: blink, sweatDrop: !!face.sweatDrop, pupilScale: face.pupilScale,
    bloodSpotForehead: false, t,
  });
  if (p.blackEyes > 0) {
    const eyeH = eyeState === "wide" ? 11.5 : eyeState === "half_closed" ? 5.5 : eyeState === "narrow" ? 4.8 : 8.5;
    drawBlackEyes(ctx, p.blackEyes, eyeH);
  }
  ctx.restore();
  drawCelArmsGesture({
    ctx, design, gesture: mapGesture(gesture.pose), amount: gestureFx?.amount ?? 0,
    t: t + tremble * 0.05, flashlightOn: false,
  });
  ctx.restore();
  ctx.restore();
}
function drawLiftFrontWorld(ctx: Ctx, p: MorgueProps) {
  if (p.professorHand > 0) {
    ctx.save(); ctx.globalAlpha = p.professorHand; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(760, 700); ctx.quadraticCurveTo(660, 760, 585, 800); ctx.strokeStyle = "#c9a184"; ctx.lineWidth = 52; ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(585 - i * 8, 800 + i * 16); ctx.quadraticCurveTo(541 - i * 8, 826 + i * 16, 515 - i * 8, 818 + i * 16);
      ctx.strokeStyle = "#b98f6e"; ctx.lineWidth = 22; ctx.stroke();
    }
    ctx.restore();
  }
  if (p.mirrorEnding > 0) {
    ctx.save(); ctx.globalAlpha = p.mirrorEnding; ctx.lineCap = "round";
    line(ctx, [540,1240,540,1080], "#c9a184", 44);
    line(ctx, [540,1120,430,1010], "#c9a184", 44); line(ctx, [540,1100,500,960], "#c9a184", 44);
    line(ctx, [540,1100,585,955], "#c9a184", 44); line(ctx, [540,1120,655,1005], "#c9a184", 44);
    line(ctx, [540,1010,360,820], "#dfeaf2", 5); line(ctx, [540,1010,730,800], "#dfeaf2", 5);
    line(ctx, [540,1010,770,1120], "#dfeaf2", 5); line(ctx, [540,1010,320,1160], "#dfeaf2", 5);
    ctx.restore();
  }
}
function drawScreenOverlay(ctx: Ctx, p: MorgueProps, t: number) {
  if (p.noPulse > 0) {
    ctx.save(); ctx.globalAlpha = p.noPulse;
    fillRect(ctx, 90, 1240, 360, 110, "#05070a", "#39434e", 7);
    line(ctx, [115,1295,230,1295,270,1255,315,1335,355,1295,425,1295], "#35e0ff", 8);
    line(ctx, [115,1295,425,1295], "#ff2438", 6);
    text(ctx, "পালস: নেই", 270, 1385, 40, "#9fd8ff");
    ctx.restore();
  }
  if (p.phoneAmmu > 0) {
    ctx.save(); ctx.globalAlpha = p.phoneAmmu; ctx.translate(810, 1290); ctx.rotate(Math.sin(t * 30) * 2 * Math.PI / 180); ctx.translate(-810, -1290);
    fillRect(ctx, 680, 1120, 260, 340, "#0a0d11", "#39434e", 9);
    ellipse(ctx, 810, 1220, 54, 54, "#27333a");
    text(ctx, "আ", 810, 1241, 54, "#ffffff");
    text(ctx, "আম্মু", 810, 1350, 64, "#ffffff");
    text(ctx, "কল আসছে...", 810, 1410, 36, "#7CFC9A");
    ctx.restore();
  }
  if (p.hookText > 0) {
    ctx.save(); ctx.globalAlpha = p.hookText;
    text(ctx, "আয়নায় ৩ জন...", 540, 1380, 72, "#ffd23f", "center", OUT, 11);
    text(ctx, "কিন্তু পেছনে তাকালে ফাঁকা কেন?! 😱", 540, 1480, 64, "#ff2438", "center", OUT, 11);
    ctx.restore();
  }
  if (p.openLoopText > 0) {
    ctx.save(); ctx.globalAlpha = p.openLoopText;
    text(ctx, "কিন্তু আসল সত্যিটা এখনো বাকি...", 540, 1450, 70, "#ffd23f", "center", OUT, 10);
    ctx.restore();
  }
  if (p.finaleCard > 0) {
    ctx.save(); ctx.globalAlpha = p.finaleCard;
    // Barely perceptible breathing light keeps the held end card alive.
    const breathe = 0.5 + 0.5 * Math.sin((t - 43) * Math.PI * 1.4);
    fillRect(ctx, 0, 0, W, H, `rgb(${5 + Math.round(breathe * 6)},5,${10 + Math.round(breathe * 8)})`);
    // Slow cinematic push through the held card; no static freeze plateau.
    const endZoom = 1 + 0.012 * clamp((t - 43.5) / 1.5);
    ctx.translate(W / 2, H / 2); ctx.scale(endZoom, endZoom); ctx.translate(-W / 2, -H / 2);
    text(ctx, "PART 3 (FINALE)", 540, 740, 92, "#ffd23f");
    text(ctx, "TOMORROW", 540, 860, 110, "#ffffff");
    text(ctx, "আগামীকাল রাত ৮টায়", 540, 990, 72, "#7CFC9A");
    ctx.fillStyle = "#b4141e"; ctx.beginPath(); ctx.roundRect(70, 1080, 940, 150, 42); ctx.fill();
    text(ctx, "সব রহস্যের শেষ দেখতে Follow করে রাখো!", 540, 1178, 46, "#ffffff");
    ctx.restore();
  }
}
function wrapText(ctx: Ctx, value: string, maxWidth: number, fontSize: number) {
  ctx.font = `900 ${fontSize}px ${FONT}`;
  const words = value.split(/\s+/); const lines: string[] = []; let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) { lines.push(current); current = word; } else current = test;
  }
  if (current) lines.push(current);
  return lines;
}
function keywordFragments(keys: string[]): string[] {
  const fragments = new Set<string>();
  for (const key of keys) {
    const words = key.split(/\s+/).filter(Boolean);
    for (let size = words.length; size >= 1; size--) {
      for (let i = 0; i + size <= words.length; i++) fragments.add(words.slice(i, i + size).join(" "));
    }
  }
  return [...fragments].sort((a, b) => b.length - a.length);
}
function drawSubtitles(ctx: Ctx, t: number) {
  const beat = MORGUE2.lines.find((l) => t >= l.start && t < l.start + l.dur);
  if (!beat) return;
  const fontSize = 42;
  const lines = wrapText(ctx, beat.text, W * 0.86, fontSize);
  const lineH = fontSize * 1.32;
  const startY = H * 0.86 - ((lines.length - 1) * lineH) / 2;
  const fragments = keywordFragments(beat.keys.filter(Boolean));
  const escaped = fragments.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matcher = escaped.length ? new RegExp(`(${escaped.join("|")})`, "g") : null;
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  lines.forEach((value, i) => {
    const y = startY + i * lineH;
    const parts = matcher ? value.split(matcher).filter(Boolean) : [value];
    ctx.font = `900 ${fontSize}px ${FONT}`;
    const widths = parts.map((part) => ctx.measureText(part).width);
    let x = W / 2 - widths.reduce((a, b) => a + b, 0) / 2;
    ctx.textAlign = "left";
    parts.forEach((part, j) => {
      ctx.font = `900 ${fontSize}px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = "#07090D"; ctx.lineJoin = "round";
      ctx.strokeText(part, x, y); ctx.fillStyle = fragments.includes(part) ? "#FACC15" : "#FFFFFF"; ctx.fillText(part, x, y); x += widths[j];
    });
  });
  ctx.restore();
}
export function drawMorgue2Frame(ctx: Ctx, t: number) {
  const p = MORGUE2.props(t) as MorgueProps;
  const cam = cameraAt(MORGUE2.cam, t);
  const shake = shakeAt(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#05070a"; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.cx + shake.x, -cam.cy + shake.y);
  drawLiftBackdrop(ctx, p, t);
  drawCharacter(ctx, t, p);
  drawLiftFrontWorld(ctx, p);
  ctx.restore();
  ctx.save(); ctx.fillStyle = "rgba(30,100,140,0.045)"; ctx.fillRect(0, 0, W, H); ctx.restore();
  drawScreenOverlay(ctx, p, t);
  if (p.glitch > 0) {
    ctx.save(); ctx.globalAlpha = 0.25;
    for (let i = 0; i < 10; i++) { const y = (i * 197 + t * 730) % H; fillRect(ctx, 0, y, W, 3 + (i % 4), i % 2 ? "#35e0ff" : "#ff2438"); }
    ctx.restore();
  }
  drawSubtitles(ctx, t);
}
export { MORGUE2, W, H };
