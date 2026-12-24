import { drawCelArmsGesture, drawCelHead, MouthViseme } from "../celRenderer";
import { DEFAULT_FACE_STATES, DR_SAYAN_DESIGN } from "../design-seed";
import type { EyeState, EyelineDirection, FaceEmotion, GestureType, MouthMode } from "../types";
import { Acting, CamKey, Emotion, Gesture, clamp, smooth } from "./engine";
import { MORGUE3, MORGUE3_CUES, Morgue3Props } from "./story";

export const W = 1080;
export const H = 1920;
const OUT = "#0d0a10";
const FONT = "'Noto Sans Bengali', sans-serif";
const design = DR_SAYAN_DESIGN;
const faceStates = DEFAULT_FACE_STATES;
type Ctx = CanvasRenderingContext2D;
export interface Morgue3Images {
  opening: HTMLImageElement;
  flashes: HTMLImageElement[];
}

const fillRect = (ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, stroke?: string, lw = 1) => {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
};
const ellipse = (ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke?: string, lw = 1) => {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
};
const line = (ctx: Ctx, points: number[], stroke: string, width: number) => {
  ctx.beginPath(); ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke();
};
const text = (ctx: Ctx, value: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = "center", stroke?: string, lw = 0) => {
  ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  if (stroke && lw) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = "round"; ctx.strokeText(value, x, y); }
  ctx.fillStyle = color; ctx.fillText(value, x, y);
};
const hash01 = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const latest = <T extends { t: number }>(items: T[], t: number): T | undefined => {
  let found: T | undefined;
  for (const item of items) { if (item.t <= t) found = item; else break; }
  return found;
};
const activeFx = <T extends { t: number; hold: number }>(items: T[], t: number) => {
  const item = latest(items, t);
  if (!item || t > item.t + item.hold) return undefined;
  const p = clamp((t - item.t) / item.hold);
  const amount = p < 0.18 ? p / 0.18 : p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1;
  return { item, amount };
};
const samplePos = (items: Array<{ t: number; x: number }>, t: number) => {
  const cur = latest(items, t) ?? items[0];
  const next = items.find(v => v.t > t);
  if (!next) return cur.x;
  return cur.x + (next.x - cur.x) * smooth((t - cur.t) / (next.t - cur.t));
};
const sampleGaze = (acting: Acting, t: number) => {
  const cur = latest(acting.gaze, t) ?? acting.gaze[0];
  const next = acting.gaze.find(v => v.t > t);
  if (!next) return cur;
  const p = smooth((t - cur.t) / (next.t - cur.t));
  return { x: cur.x + (next.x - cur.x) * p, y: cur.y + (next.y - cur.y) * p };
};
export function cameraAt(keys: CamKey[], t: number) {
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
  let x = 0, y = 0, r = 0;
  for (const s of MORGUE3.shakes) {
    if (t >= s.t && t < s.t + s.dur) {
      const decay = 1 - (t - s.t) / s.dur;
      x += Math.sin(t * 89) * s.amp * decay;
      y += Math.cos(t * 67) * s.amp * 0.62 * decay;
      r += Math.sin(t * 53) * 0.0024 * decay * (s.amp / 18);
    }
  }
  return { x, y, r };
}
function wrapText(ctx: Ctx, value: string, maxWidth: number, fontSize: number) {
  ctx.font = `900 ${fontSize}px ${FONT}`;
  const words = value.split(/\s+/); const lines: string[] = []; let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) { lines.push(current); current = word; }
    else current = test;
  }
  if (current) lines.push(current);
  return lines;
}
function mapGesture(pose: string): GestureType {
  const map: Record<string, GestureType> = {
    fearUp: "fear_defensive", freezeAir: "shock_freeze_drop", gasp: "shock_freeze_drop",
    clench: "anger_fist_jab", chest: "sad_hand_heart", reachWhite: "pry_door",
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
function drawTag(
  ctx: Ctx, value: string, x: number, y: number,
  color = "#f8fafc", maxWidth = 280,
) {
  // Fit the complete Bengali label inside its autopsy-table footprint. Long
  // state labels (for example “টেবিল ৩ — খালি”) shrink instead of clipping.
  let size = 25;
  ctx.font = `900 ${size}px ${FONT}`;
  const measured = ctx.measureText(value).width;
  if (measured > maxWidth - 30) size = Math.max(18, size * (maxWidth - 30) / measured);
  ctx.font = `900 ${size}px ${FONT}`;
  const width = Math.min(maxWidth, Math.ceil(ctx.measureText(value).width) + 30);
  fillRect(ctx, x - width / 2, y - 28, width, 42, "#d8d2bd", OUT, 3);
  text(ctx, value, x, y, size, color === "#f8fafc" ? "#3f261a" : color);
}
function drawCorpse(ctx: Ctx, x: number, y: number, kind: "kasem" | "professor" | "liftman", reveal: number, t: number) {
  if (reveal <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(reveal);
  ctx.translate(x, y);
  // Stainless autopsy cradle and hard cel shadow.
  fillRect(ctx, -150, 78, 300, 30, "#52666c", OUT, 6);
  fillRect(ctx, -120, 108, 18, 86, "#3c4d52", OUT, 5);
  fillRect(ctx, 102, 108, 18, 86, "#3c4d52", OUT, 5);
  // Pale body, deliberately illustrated rather than photographic.
  const skin = kind === "kasem" ? "#a89a86" : "#b8c4c4";
  const skinShadow = kind === "kasem" ? "#746858" : "#7e9295";
  ellipse(ctx, -104, 20, 46, 40, skin, OUT, 5);
  ctx.fillStyle = skinShadow;
  ctx.beginPath(); ctx.ellipse(-91, 26, 22, 32, -0.2, -1.4, 1.5); ctx.fill();
  if (kind === "professor") {
    ctx.fillStyle = "#d8d8d8";
    ctx.beginPath(); ctx.arc(-112, -4, 38, Math.PI, Math.PI * 2); ctx.lineTo(-74, -10); ctx.lineTo(-83, -28); ctx.lineTo(-120, -24); ctx.closePath(); ctx.fill();
  } else if (kind === "liftman") {
    ctx.fillStyle = "#263642"; ctx.fillRect(-145, -20, 82, 20); ctx.fillRect(-135, -38, 58, 22);
    ctx.fillStyle = "#c49a35"; ctx.fillRect(-137, -20, 64, 5);
  } else {
    ctx.fillStyle = "#5c5c58"; ctx.fillRect(-140, -12, 72, 12);
  }
  // Closed eyes and a still mouth.
  line(ctx, [-124, 15, -110, 15], OUT, 4); line(ctx, [-101, 15, -87, 15], OUT, 4);
  line(ctx, [-115, 38, -96, 38], "#51382f", 4);
  ctx.fillStyle = kind === "liftman" ? "#263642" : kind === "professor" ? "#d9e1e5" : "#5a5148";
  ctx.beginPath(); ctx.moveTo(-66, -2); ctx.lineTo(110, 4); ctx.lineTo(132, 72); ctx.lineTo(-58, 68); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = kind === "professor" ? "#aebdc4" : kind === "liftman" ? "#182731" : "#443d37";
  ctx.beginPath(); ctx.moveTo(54, 2); ctx.lineTo(110, 4); ctx.lineTo(132, 72); ctx.lineTo(84, 70); ctx.closePath(); ctx.fill();
  if (kind === "professor") {
    line(ctx, [-54, 6, 108, 14], "#8e1620", 8);
    fillRect(ctx, 35, 24, 35, 30, "#f3f4f6", OUT, 2);
    text(ctx, "HEAD", 52, 45, 12, "#8e1620");
  }
  const drop = kind === "kasem" ? Math.sin(clamp((t - 5.75) / 0.7) * Math.PI) * 32 * reveal : 0;
  line(ctx, [60, 60, 74, 108 + drop], skin, 22);
  line(ctx, [60, 60, 74, 108 + drop], OUT, 4);
  ellipse(ctx, 75, 112 + drop, 15, 12, skin, OUT, 3);
  ctx.restore();
}

/** Cold cel-shaded minus-one morgue, tables, exit and story props. */
export function MorgueBackdrop(ctx: Ctx, p: Morgue3Props, t: number) {
  ctx.save();
  fillRect(ctx, -300, -300, 1680, 2520, "#101920");
  fillRect(ctx, 40, 110, 1000, 1450, "#1b2b31", "#080d11", 12);
  // Hard cel tile blocks, matching Part 1's flat shape language.
  for (let y = 150; y < 1510; y += 150) {
    line(ctx, [50, y, 1030, y], "#294047", 3);
    for (let x = 90 + ((y / 150) % 2) * 70; x < 1030; x += 140) line(ctx, [x, y, x, y + 150], "#294047", 3);
  }
  fillRect(ctx, 40, 1450, 1000, 430, "#142127");
  line(ctx, [40, 1450, 1040, 1450], "#070b0e", 9);
  for (let i = 0; i < 8; i++) line(ctx, [80 + i * 135, 1450, 20 + i * 155, 1900], "#20343a", 3);
  // Ceiling fluorescent tubes and their hard-edged light pools.
  const flicker = 0.84 + Math.sin(t * 19) * 0.08 + Math.sin(t * 41) * 0.04;
  ctx.save(); ctx.globalAlpha = clamp(flicker, 0.62, 1);
  fillRect(ctx, 310, 150, 460, 24, "#d8fff3", "#476168", 4);
  ctx.restore();
  ctx.fillStyle = "rgba(137,221,199,0.055)";
  ctx.beginPath(); ctx.moveTo(330, 178); ctx.lineTo(750, 178); ctx.lineTo(950, 1430); ctx.lineTo(130, 1430); ctx.closePath(); ctx.fill();
  // Minus-one sign and exit route.
  fillRect(ctx, 90, 220, 255, 74, "#071116", "#426069", 5);
  text(ctx, "মাইনাস ১ — মর্গ", 217, 270, 34, "#a8f0dc");
  fillRect(ctx, 812, 510, 204, 760, "#24373d", "#080d11", 10);
  fillRect(ctx, 838, 548, 152, 280, "#779095", "#132229", 7);
  // Corridor silhouette seen through wired glass.
  if (p.footsteps > 0) {
    const walk = clamp((t - 6.6) / 2.3);
    const sx = 850 + walk * 85;
    ctx.save(); ctx.globalAlpha = p.footsteps * 0.76;
    ellipse(ctx, sx, 638, 35, 44, "#080b0e");
    ctx.fillStyle = "#080b0e"; ctx.beginPath(); ctx.moveTo(sx - 60, 800); ctx.lineTo(sx - 40, 680); ctx.quadraticCurveTo(sx, 650, sx + 40, 680); ctx.lineTo(sx + 64, 800); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 6; i++) line(ctx, [840, 560 + i * 45, 988, 560 + i * 45], "#40565c", 2);
  fillRect(ctx, 824, 1110, 180, 56, "#8e1620", OUT, 4);
  text(ctx, "EXIT / এক্সিট", 914, 1150, 28, "#ffffff");
  // Doorknob and broken key.
  ellipse(ctx, 850, 925, 18, 18, "#b6a557", OUT, 4);
  if (p.keyBreak > 0) {
    const k = p.keyBreak;
    ctx.save(); ctx.translate(850, 925); ctx.rotate(-0.25 - k * 0.4);
    fillRect(ctx, 0, -6, 58 * (1 - k * 0.25), 12, "#d8c56a", OUT, 3);
    ctx.restore();
    ctx.save(); ctx.translate(850 + 50 * k, 925 + 80 * k); ctx.rotate(0.8 + k * 2.4);
    fillRect(ctx, 0, -6, 52, 12, "#d8c56a", OUT, 3);
    line(ctx, [52, 0, 68, 0], "#d8c56a", 8); line(ctx, [57, 0, 57, 12], "#d8c56a", 8);
    ctx.restore();
    if (k < 0.45) {
      ctx.save(); ctx.globalAlpha = 1 - k / 0.45;
      for (let i = 0; i < 7; i++) {
        const a = i * Math.PI * 2 / 7;
        line(ctx, [854, 925, 854 + Math.cos(a) * (28 + k * 90), 925 + Math.sin(a) * (28 + k * 90)], "#ffe584", 4);
      }
      ctx.restore();
    }
  } else {
    fillRect(ctx, 850, 919, 78, 12, "#d8c56a", OUT, 3);
    line(ctx, [910, 925, 910, 940], "#d8c56a", 8); line(ctx, [924, 925, 924, 936], "#d8c56a", 8);
  }
  // Three autopsy tables: one, two and the fateful three.
  const tableY = [1190, 1190, 1110];
  const tableX = [205, 875, 540];
  for (let i = 0; i < 3; i++) {
    const x = tableX[i], y = tableY[i];
    const reveal = i === 0 ? Math.max(p.kashemDead, p.sheetReveal) : i === 1 ? p.sheetReveal : (1 - p.table3Empty) * p.sheetReveal;
    ctx.save();
    if (i === 2) {
      const glow = p.table3Empty;
      if (glow > 0) {
        ctx.save(); ctx.globalAlpha = glow * 0.22; ellipse(ctx, x, y, 190, 120, "#ff2038"); ctx.restore();
      }
    }
    fillRect(ctx, x - 145, y + 65, 290, 30, "#5f7479", OUT, 6);
    fillRect(ctx, x - 115, y + 95, 20, 140, "#3a4d53", OUT, 5);
    fillRect(ctx, x + 95, y + 95, 20, 140, "#3a4d53", OUT, 5);
    if (i !== 2 || p.table3Empty < 0.5) {
      // Sheet remains on table three until the empty-table reveal.
      const sheetOff = i === 0
        ? Math.max(p.sheetReveal, p.kashemDead)
        : i === 2 ? Math.max(p.sheetReveal, p.table3Empty) : p.sheetReveal;
      if (sheetOff < 0.98) {
        ctx.save(); ctx.globalAlpha = 1 - sheetOff * 0.75;
        ctx.translate(0, sheetOff * 85);
        ctx.fillStyle = i === 2 ? "#d4ddd9" : "#c5d0ce";
        ctx.beginPath(); ctx.moveTo(x - 132, y + 50); ctx.lineTo(x - 118, y - 30); ctx.quadraticCurveTo(x, y - 70, x + 118, y - 30); ctx.lineTo(x + 132, y + 50); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.stroke();
        ctx.fillStyle = "#aebfbb"; ctx.beginPath(); ctx.moveTo(x + 38, y - 50); ctx.lineTo(x + 118, y - 30); ctx.lineTo(x + 132, y + 50); ctx.lineTo(x + 75, y + 35); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    if (i === 2 && p.table3Empty > 0) {
      ctx.save(); ctx.globalAlpha = p.table3Empty;
      ctx.translate(0, p.table3Empty * 100);
      ctx.fillStyle = "#c5d0ce"; ctx.beginPath(); ctx.moveTo(x - 130, y + 64); ctx.lineTo(x - 85, y + 88); ctx.lineTo(x + 115, y + 82); ctx.lineTo(x + 85, y + 40); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    if (i === 0) drawCorpse(ctx, x, y + 20, "kasem", reveal, t);
    if (i === 1) drawCorpse(ctx, x, y - 10, "professor", reveal, t);
    if (i === 2 && p.table3Empty < 0.65) drawCorpse(ctx, x, y + 20, "liftman", (1 - p.table3Empty) * p.sheetReveal, t);
    drawTag(ctx, i === 2 && p.table3Empty > 0.5 ? "টেবিল ৩ — খালি" : `টেবিল ${["১", "২", "৩"][i]}`, x, y + 270, i === 2 ? "#ffccd3" : "#f8fafc");
  }
  // Dom Kasem's clipboard and intercom voice activity.
  if (p.kashemDead > 0) {
    ctx.save(); ctx.globalAlpha = p.kashemDead;
    fillRect(ctx, 74, 970, 160, 110, "#c8b994", OUT, 5);
    text(ctx, "ডোম কাশেম", 154, 1014, 26, "#392b23");
    line(ctx, [98, 1032, 212, 1032], "#70614d", 3);
    line(ctx, [98, 1048, 192, 1048], "#70614d", 3);
    ctx.restore();
  }
  fillRect(ctx, 90, 525, 148, 190, "#152128", "#46606a", 7);
  for (let i = 0; i < 5; i++) line(ctx, [115, 570 + i * 26, 214, 570 + i * 26], "#5a7179", 8);
  const intercom = clamp(p.recorder * 0.7 + (t > 18.1 && t < 20.1 ? 1 : 0));
  if (intercom > 0) {
    ctx.save(); ctx.globalAlpha = intercom;
    ellipse(ctx, 164, 550, 10, 10, "#ff2438");
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = "#ff7180"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(164, 550, 22 + i * 15 + (t * 28) % 15, -0.8, 0.8); ctx.stroke();
    }
    ctx.restore();
  }
  // Suspended cold vapour and dust, restrained to preserve clean cel art.
  for (let i = 0; i < 14; i++) {
    const dx = 130 + hash01(i + 4) * 810;
    const dy = 330 + ((hash01(i + 30) * 850 + t * (10 + hash01(i) * 13)) % 900);
    ctx.save(); ctx.globalAlpha = 0.08 + hash01(i + 60) * 0.1;
    ellipse(ctx, dx + Math.sin(t * 0.7 + i) * 18, dy, 3 + hash01(i) * 3, 3 + hash01(i + 1) * 3, "#d8fff5");
    ctx.restore();
  }
  // Lift return after the confession.
  if (p.liftReturn > 0) {
    const open = p.liftReturn;
    ctx.save(); ctx.globalAlpha = open;
    fillRect(ctx, 390, 350, 300, 720, "#080b0f", "#56676c", 10);
    const glow = ctx.createLinearGradient(0, 360, 0, 1060);
    glow.addColorStop(0, "rgba(255,231,166,0.34)"); glow.addColorStop(1, "rgba(255,231,166,0.02)");
    ctx.fillStyle = glow; ctx.fillRect(408, 368, 264, 684);
    fillRect(ctx, 405, 365, 132 * (1 - open), 680, "#344850", "#111b20", 6);
    fillRect(ctx, 685 - 132 * (1 - open), 365, 132 * (1 - open), 680, "#344850", "#111b20", 6);
    ellipse(ctx, 540, 330, 24, 24, "#ffd36a", OUT, 4);
    text(ctx, "▲", 540, 339, 26, "#704713");
    ctx.restore();
  }
  ctx.restore();
}

function drawSayan(ctx: Ctx, t: number, p: Morgue3Props) {
  const a = MORGUE3.acting;
  const emotion = (latest(a.emo, t)?.e ?? "normal") as Emotion;
  const mapped = mapEmotion(emotion);
  const face = faceStates[mapped] ?? faceStates.normal;
  const gaze = sampleGaze(a, t);
  const eyeState: EyeState = emotion === "angry" ? "narrow" : emotion === "sad" ? "half_closed" : emotion === "shocked" || emotion === "fear" ? "wide" : "open";
  const tremble = a.trembleAt(t);
  const breathe = Math.sin(t * 2.4) * 2.6;
  const sway = Math.sin(t * 0.9) * 2.5;
  const entry = smooth(t / 1.35);
  const baseX = 240 + (samplePos(a.pos, t) - 240) * entry;
  const charX = baseX + sway + tremble * (Math.sin(t * 39) * 1.3 + Math.sin(t * 61) * 0.6);
  const charY = 1110 + breathe * 0.4 + Math.sin(t * 2.4) * 0.6;
  const scale = 2.96;
  const bodyFx = activeFx(a.body, t);
  const headFx = activeFx(a.head, t);
  const gestureFx = activeFx(a.gestures, t);
  const gesture: Gesture = gestureFx?.item ?? latest(a.gestures, t) ?? { t: 0, hold: 1, pose: "fearUp" };
  const walking = t < 1.35;
  const step = walking ? Math.sin(t * 12) * 13 * (1 - entry) : 0;
  ctx.save(); ctx.translate(charX, charY);
  const shrink = bodyFx?.item.fx === "shrink" ? 1 - bodyFx.amount * 0.045 : 1;
  ctx.scale(scale * shrink, scale * shrink);
  if (bodyFx?.item.fx === "lean") ctx.rotate(0.045 * bodyFx.amount);
  if (bodyFx?.item.fx === "back") ctx.translate(-18 * bodyFx.amount, 0);
  ctx.rotate(Math.sin(t * 0.9) * 0.005 + tremble * Math.sin(t * 29) * 0.0015);
  // Part 1's planted trouser shapes, with a small entry step.
  ctx.fillStyle = design.trousers; ctx.strokeStyle = design.outline; ctx.lineWidth = 4;
  ctx.fillRect(-34, 96 + Math.max(0, step) * 0.2, 28, 110 - Math.max(0, step) * 0.2); ctx.strokeRect(-34, 96 + Math.max(0, step) * 0.2, 28, 110 - Math.max(0, step) * 0.2);
  ctx.fillRect(6, 96 + Math.max(0, -step) * 0.2, 28, 110 - Math.max(0, -step) * 0.2); ctx.strokeRect(6, 96 + Math.max(0, -step) * 0.2, 28, 110 - Math.max(0, -step) * 0.2);
  ctx.fillStyle = design.trousersShadow; ctx.fillRect(20, 96 + Math.max(0, -step) * 0.2, 14, 110 - Math.max(0, -step) * 0.2);
  ctx.save(); ctx.translate(0, breathe * 0.65);
  ctx.fillStyle = design.coat; ctx.beginPath(); ctx.moveTo(-54, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(-62, 118); ctx.closePath(); ctx.fill();
  ctx.fillStyle = design.coatShadow; ctx.beginPath(); ctx.moveTo(16, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(22, 118); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = design.outline; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-54, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(-62, 118); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = design.shirt; ctx.beginPath(); ctx.moveTo(-20, -22); ctx.lineTo(0, 26); ctx.lineTo(20, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "#0F172A"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -10, 26, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.fillStyle = "#94A3B8"; ctx.beginPath(); ctx.arc(-22, 18, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#FFFFFF"; ctx.fillRect(18, 22, 18, 24); ctx.strokeRect(18, 22, 18, 24);
  ctx.fillStyle = design.badgeAccent; ctx.fillRect(18, 22, 18, 6);
  ctx.fillStyle = design.skin; ctx.fillRect(-13, -44, 26, 24); ctx.strokeRect(-13, -44, 26, 24);
  const head = headFx?.item.fx;
  const hx = head === "shake" ? Math.sin(t * 47) * 5 * (headFx?.amount ?? 0) : 0;
  const nod = Math.sin(t * 2.2) * 0.55;
  const hy = (head === "pullBack" ? -10 * (headFx?.amount ?? 0) : head === "down" ? 10 * (headFx?.amount ?? 0) : 0) + nod;
  const tilt = head === "tilt" ? 0.1 * (headFx?.amount ?? 0) : Math.sin(t * 1.1) * 0.022;
  const mouthMode: MouthMode = emotion === "happy" ? "talk_smile" : emotion === "shocked" || emotion === "fear" ? "silent_gasp" : emotion === "sad" ? "silent_pressed" : "silent_rest";
  const blink = a.blinks.some(b => Math.abs(t - b) < 0.065) || ((t + 0.7) % 2.9 > 2.75 && (t + 0.7) % 2.9 < 2.85);
  ctx.save(); ctx.translate(hx, -72 + hy); ctx.rotate(tilt);
  drawCelHead({
    ctx, design, emotion: mapped, eyeState, eyeline: mapEyeline(gaze.x, gaze.y),
    browAngle: face.browAngle, browHeight: face.browHeight, mouthMode,
    viseme: "CLOSED", jawDrop: 0, isBlinking: blink, sweatDrop: !!face.sweatDrop,
    pupilScale: face.pupilScale, bloodSpotForehead: false, t,
  });
  ctx.restore();
  if (p.bloodyHands > 0) {
    // Raised blood-stained palms, timed to the silent reveal.
    const raise = p.bloodyHands;
    ctx.save(); ctx.globalAlpha = clamp(raise * 1.4);
    const hand = (hx2: number, hy2: number, mirror: number) => {
      ctx.save(); ctx.translate(hx2, hy2); ctx.scale(mirror, 1);
      line(ctx, [mirror * 38, -4, hx2 * 0.65, hy2 * 0.65], design.coat, 20);
      line(ctx, [mirror * 38, -4, hx2 * 0.65, hy2 * 0.65], OUT, 4);
      ctx.fillStyle = design.skin; ctx.strokeStyle = OUT; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-15, -22, 30, 36, 9); ctx.fill(); ctx.stroke();
      for (let f = 0; f < 4; f++) {
        ctx.beginPath(); ctx.roundRect(-14 + f * 8, -38 - (f % 2) * 4, 7, 23, 4); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = "#a80f20"; ctx.beginPath(); ctx.ellipse(0, -5, 12, 17, 0.2, 0, Math.PI * 2); ctx.fill();
      line(ctx, [-7, 14, -5, 30 + Math.sin(t * 4) * 4], "#c40f22", 5);
      ctx.restore();
    };
    hand(-74, -40 * raise, 1); hand(74, -40 * raise, -1);
    ctx.restore();
  } else {
    drawCelArmsGesture({ ctx, design, gesture: mapGesture(gesture.pose), amount: gestureFx?.amount ?? 0, t: t + tremble * 0.04, flashlightOn: false });
  }
  ctx.restore();
  ctx.restore();
  // Recorder visible in the coat pocket, with rotating reels and tape hiss waves.
  if (p.recorder > 0) {
    const r = p.recorder;
    ctx.save(); ctx.globalAlpha = clamp(r * 1.5);
    const rx = charX + 64 * scale * 0.72;
    const ry = charY - 10 * scale;
    ctx.translate(rx, ry); ctx.rotate(-0.12);
    fillRect(ctx, -58, -45, 116, 90, "#232b31", OUT, 6);
    fillRect(ctx, -46, -33, 92, 36, "#8ba3a0", OUT, 3);
    for (const x of [-24, 24]) {
      ctx.save(); ctx.translate(x, -14); ctx.rotate(t * 4 + x);
      ellipse(ctx, 0, 0, 13, 13, "#172026", OUT, 3);
      for (let i = 0; i < 4; i++) line(ctx, [0, 0, Math.cos(i * Math.PI / 2) * 10, Math.sin(i * Math.PI / 2) * 10], "#b7c8c4", 2);
      ctx.restore();
    }
    ellipse(ctx, 38, 27, 6, 6, "#ff2438");
    text(ctx, "REC", -26, 34, 19, "#f3f4f6");
    ctx.restore();
    ctx.save(); ctx.globalAlpha = r * 0.6;
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = "#a8f0dc"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(rx + 70, ry, 28 + i * 18 + (t * 30) % 18, -0.7, 0.7); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawKillerShadow(ctx: Ctx, t: number, p: Morgue3Props) {
  if (p.killerReveal <= 0) return;
  const r = p.killerReveal;
  // The MPD alter is staged as a second, separate figure screen-right rather
  // than a dark outline hidden behind Sayan. Sayan stays screen-left.
  const x = 740 + Math.sin(t * 1.4) * 10;
  ctx.save(); ctx.translate(x + 58 * (1 - r), 0);
  // A restrained red rim keeps the black silhouette readable on the cold wall.
  ctx.save(); ctx.globalAlpha = r * 0.28;
  ellipse(ctx, 0, 860, 132, 162, "#7f0c1d");
  ctx.fillStyle = "#7f0c1d"; ctx.beginPath(); ctx.moveTo(-164, 1398); ctx.lineTo(-104, 970); ctx.quadraticCurveTo(0, 894, 104, 970); ctx.lineTo(164, 1398); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = r * 0.88;
  ellipse(ctx, 0, 860, 116, 148, "#05070a");
  ctx.fillStyle = "#05070a"; ctx.beginPath(); ctx.moveTo(-150, 1390); ctx.lineTo(-90, 970); ctx.quadraticCurveTo(0, 900, 90, 970); ctx.lineTo(150, 1390); ctx.closePath(); ctx.fill();
  const eye = 0.78 + Math.sin(t * 8) * 0.2;
  ellipse(ctx, -38, 842, 15 * eye, 10 * eye, "#ff1838");
  ellipse(ctx, 38, 842, 15 * eye, 10 * eye, "#ff1838");
  ctx.strokeStyle = "#b40e22"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-52, 915); ctx.quadraticCurveTo(0, 970, 54, 908); ctx.stroke();
  ctx.restore();
}

/** Character, foreground props, and reveal overlays. */
export function MorgueFront(ctx: Ctx, p: Morgue3Props, t: number) {
  ctx.save();
  drawKillerShadow(ctx, t, p);
  drawSayan(ctx, t, p);
  if (p.table3Empty > 0) {
    ctx.save(); ctx.globalAlpha = p.table3Empty * 0.8;
    text(ctx, "৩", 540, 1065 - p.table3Empty * 30, 94, "#ff2438", "center", OUT, 8);
    ctx.restore();
  }
  ctx.restore();
}

export function drawMorgue3Overlays(ctx: Ctx, p: Morgue3Props, t: number) {
  if (p.hookText > 0) {
    const intro = smooth(t / 0.35);
    ctx.save(); ctx.globalAlpha = p.hookText * intro;
    ctx.translate(0, 20 * (1 - intro));
    const lines = wrapText(ctx, "মর্গের ৩ নম্বর টেবিলে সায়ানের নাম কেন?!", 900, 62);
    lines.forEach((value, i) => text(ctx, value, 540, 1440 + i * 76, 62, i ? "#ff2438" : "#ffd23f", "center", OUT, 10));
    ctx.restore();
  }
  if (p.openLoopText > 0) {
    ctx.save(); ctx.globalAlpha = p.openLoopText;
    const lines = wrapText(ctx, "লাশ তিনটা… কিন্তু খুনি কে?", 880, 58);
    lines.forEach((value, i) => text(ctx, value, 540, 1440 + i * 72, 58, i ? "#ff2438" : "#ffd23f", "center", OUT, 10));
    ctx.restore();
  }
  if (p.countdown > 0 && p.trilogyCard <= 0) {
    ctx.save(); ctx.globalAlpha = p.countdown;
    fillRect(ctx, 690, 170, 300, 176, "#05070a", "#40545c", 8);
    text(ctx, "ডেথ-কাউন্টডাউন", 840, 216, 27, "#9fd8ce");
    const pop = 1 + 0.04 * (1 - clamp((((t - 0.3) % 1) + 1) % 1 / 0.16));
    ctx.translate(840, 310); ctx.scale(pop, pop); ctx.translate(-840, -310);
    text(ctx, p.timerText, 840, 316, 88, "#ff2438");
    ctx.restore();
  }
  if (p.tableText && p.trilogyCard <= 0 && p.loopTrap <= 0) {
    text(ctx, p.tableText, 540, 1585, 36, p.table3Empty > 0.5 ? "#ff8b98" : "#b8d8d2", "center", OUT, 6);
  }
}

export function drawFlashback(ctx: Ctx, p: Morgue3Props, images: Morgue3Images, t: number) {
  if (p.flashbackIndex < 0) return;
  const image = images.flashes[p.flashbackIndex];
  ctx.save(); ctx.globalAlpha = 1;
  if (image?.complete) ctx.drawImage(image, 0, 0, W, H);
  else { fillRect(ctx, 0, 0, W, H, "#17080d"); }
  ctx.fillStyle = p.flashbackIndex % 2 ? "rgba(20,90,110,0.16)" : "rgba(140,10,25,0.16)";
  ctx.fillRect(0, 0, W, H);
  if ((t * 24) % 5.28 < 1.32) { ctx.globalAlpha = 0.38; fillRect(ctx, 0, 0, W, H, "#e9ffff"); }
  ctx.restore();
}

export function drawLoopTrap(ctx: Ctx, p: Morgue3Props, images: Morgue3Images, t: number) {
  if (p.loopTrap <= 0) return;
  const baseAlpha = clamp(p.loopTrap * 1.5);
  const elapsed = Math.max(0, t - MORGUE3_CUES.loopAt);
  // The exact Part 1 frame is the first loop-trap image. A slow digital push
  // and tiny handheld drift then keep the five-second comparison shot alive.
  const push = 1 + 0.04 * smooth(elapsed / 4.9);
  const driftX = Math.sin(elapsed * 0.9) * 4;
  const driftY = Math.cos(elapsed * 0.7) * 3;
  ctx.save(); ctx.globalAlpha = baseAlpha;
  ctx.translate(W / 2 + driftX, H / 2 + driftY);
  ctx.scale(push, push); ctx.translate(-W / 2, -H / 2);
  if (images.opening.complete) ctx.drawImage(images.opening, 0, 0, W, H);
  else fillRect(ctx, 0, 0, W, H, "#1e2733");
  // The devil alteration follows the same camera transform as Sayan's head.
  const smile = p.devilSmile;
  if (smile > 0) {
    ctx.save();
    ctx.translate(540, 918);
    ctx.rotate(-0.05);
    const stretch = 0.85 + smile * 0.3;
    ctx.scale(stretch, 0.85 + smile * 0.15);
    // Cover only the original fearful mouth with the same hard-cel skin shape.
    ctx.fillStyle = design.skin;
    ctx.beginPath(); ctx.ellipse(0, 0, 48, 29, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = design.skinShadow;
    ctx.beginPath(); ctx.ellipse(18, 4, 24, 24, 0, -1.4, 1.5); ctx.fill();
    ctx.fillStyle = "#31070d"; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-42, -5); ctx.quadraticCurveTo(-20, -26, 0, -18); ctx.quadraticCurveTo(28, -28, 46, -8);
    ctx.quadraticCurveTo(34, 28, 0, 26); ctx.quadraticCurveTo(-30, 22, -42, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Distorted teeth and two red corner hooks.
    ctx.fillStyle = "#f4ead8";
    for (let i = 0; i < 6; i++) {
      const x = -30 + i * 12;
      ctx.beginPath(); ctx.moveTo(x, -13 + Math.abs(i - 2.5) * 2); ctx.lineTo(x + 10, -10 + Math.abs(i - 2.5)); ctx.lineTo(x + 7, 2 + (i % 2) * 5); ctx.closePath(); ctx.fill();
    }
    line(ctx, [-42, -5, -55, -17], "#8e0c1c", 6);
    line(ctx, [46, -8, 59, -20], "#8e0c1c", 6);
    ctx.restore();
    // Pinpoint devil catchlights, still confined to the original eye region.
    ctx.save(); ctx.globalAlpha = baseAlpha * smile * 0.8;
    ellipse(ctx, 501, 841, 5, 5, "#ff2438"); ellipse(ctx, 579, 841, 5, 5, "#ff2438");
    ctx.restore();
  }
  ctx.restore();
  // A faint travelling scan line supplies motion without obscuring the clue.
  ctx.save(); ctx.globalAlpha = baseAlpha * 0.09;
  fillRect(ctx, 0, (elapsed * 173) % H, W, 2, "#b7fff0");
  ctx.restore();
}

export function drawTrilogyCard(ctx: Ctx, p: Morgue3Props, t: number) {
  if (p.trilogyCard <= 0) return;
  const r = p.trilogyCard;
  ctx.save(); ctx.globalAlpha = r;
  fillRect(ctx, 0, 0, W, H, "#07080d");
  const breathe = 0.5 + 0.5 * Math.sin((t - 43) * 2.1);
  ctx.fillStyle = `rgba(125,12,28,${0.12 + breathe * 0.08})`;
  ctx.beginPath(); ctx.arc(540, 800, 430 + breathe * 30, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const x = 260 + i * 280;
    ctx.save(); ctx.translate(x, 565 + Math.sin(t * 1.7 + i) * 8);
    ctx.strokeStyle = i === 2 ? "#ff2438" : "#607984"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 78, 0, Math.PI * 2); ctx.stroke();
    text(ctx, String(i + 1), 0, 28, 92, i === 2 ? "#ff2438" : "#d5e5e7");
    ctx.restore();
  }
  const zoom = 1 + 0.012 * clamp((t - 43) / 2);
  ctx.translate(540, 960); ctx.scale(zoom, zoom); ctx.translate(-540, -960);
  const titleLines = wrapText(ctx, "TRILOGY COMPLETE — রহস্যের সমাধান!", 930, 67);
  titleLines.forEach((value, i) => text(ctx, value, 540, 820 + i * 82, 67, i ? "#ff2438" : "#ffd23f", "center", OUT, 8));
  const ctaLines = wrapText(ctx, "পরের নতুন হরর সিরিজ মিস না করতে এখনই Follow করো!", 890, 46);
  fillRect(ctx, 76, 1040, 928, Math.max(160, ctaLines.length * 68 + 62), "#8e1620", OUT, 6);
  ctaLines.forEach((value, i) => text(ctx, value, 540, 1115 + i * 64, 46, "#ffffff"));
  text(ctx, "TABLE 3 · THE FINAL LOOP", 540, 1380, 31, "#718a92");
  ctx.restore();
}

function keywordFragments(keys: string[]): string[] {
  const fragments = new Set<string>();
  for (const key of keys) {
    const words = key.split(/\s+/).filter(Boolean);
    for (let size = words.length; size >= 1; size--) for (let i = 0; i + size <= words.length; i++) fragments.add(words.slice(i, i + size).join(" "));
  }
  return [...fragments].sort((a, b) => b.length - a.length);
}
export function drawSubtitles(ctx: Ctx, t: number, p: Morgue3Props) {
  if (p.trilogyCard > 0) return;
  const beat = MORGUE3.lines.find(l => t >= l.start && t < l.start + l.dur);
  if (!beat) return;
  const fontSize = 42;
  const lines = wrapText(ctx, beat.text, W * 0.86, fontSize);
  const lineH = fontSize * 1.32;
  const startY = H * 0.86 - ((lines.length - 1) * lineH) / 2;
  const fragments = keywordFragments(beat.keys.filter(Boolean));
  const escaped = fragments.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matcher = escaped.length ? new RegExp(`(${escaped.join("|")})`, "g") : null;
  const intro = smooth((t - beat.start) / 0.18);
  ctx.save(); ctx.globalAlpha = intro; ctx.translate(0, 14 * (1 - intro));
  lines.forEach((value, i) => {
    const y = startY + i * lineH;
    const parts = matcher ? value.split(matcher).filter(Boolean) : [value];
    ctx.font = `900 ${fontSize}px ${FONT}`;
    const widths = parts.map(part => ctx.measureText(part).width);
    let x = W / 2 - widths.reduce((a, b) => a + b, 0) / 2;
    ctx.textAlign = "left";
    parts.forEach((part, j) => {
      ctx.font = `900 ${fontSize}px ${FONT}`; ctx.lineWidth = 7; ctx.strokeStyle = "#07090D"; ctx.lineJoin = "round";
      ctx.strokeText(part, x, y); ctx.fillStyle = fragments.includes(part) ? "#FACC15" : "#FFFFFF"; ctx.fillText(part, x, y); x += widths[j];
    });
  });
  ctx.restore();
}
