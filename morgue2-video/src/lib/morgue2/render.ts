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
const hash01 = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const pulse = (t: number, at: number, width: number) => clamp(1 - Math.abs(t - at) / width);
const drawGlow = (ctx: Ctx, x: number, y: number, radius: number, color: string, alpha: number) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  const parentAlpha = ctx.globalAlpha;
  ctx.save();
  ctx.globalAlpha = parentAlpha * alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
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
  let x = 0, y = 0, r = 0;
  for (const s of MORGUE2.shakes) {
    if (t >= s.t && t < s.t + s.dur) {
      const decay = 1 - (t - s.t) / s.dur;
      x += Math.sin(t * 93) * s.amp * decay;
      y += Math.cos(t * 71) * s.amp * 0.65 * decay;
      r += Math.sin(t * 57) * 0.0028 * decay * (s.amp / 18);
    }
  }
  return { x, y, r };
}
function drawMorgueLayer(ctx: Ctx, amount: number, t: number) {
  if (amount <= 0) return;
  ctx.save(); ctx.globalAlpha = amount;
  fillRect(ctx, 60, 120, 960, 1560, "#14242a");
  fillRect(ctx, 60, 120, 960, 1560, "#1b2c31", "#263a40", 12);
  // Cold fluorescent ceiling strip: uneven ballast flicker and moving light.
  const tube = 0.82 + 0.12 * Math.sin(t * 23) + 0.06 * Math.sin(t * 47);
  ctx.save(); ctx.globalAlpha = amount * clamp(tube, 0.55, 1);
  fillRect(ctx, 270, 160, 540, 26, "#d4fff2", "#37545a", 4);
  ctx.restore();
  ctx.fillStyle = `rgba(91,190,165,${0.075 + 0.025 * Math.sin(t * 11)})`;
  ctx.beginPath(); ctx.moveTo(290, 190); ctx.lineTo(790, 190); ctx.lineTo(940, 1240); ctx.lineTo(140, 1240); ctx.closePath(); ctx.fill();
  // Slow dust motes in the cold light give the wide morgue shot depth.
  for (let i = 0; i < 15; i++) {
    const dx = 210 + hash01(i + 2) * 660;
    const dy = 260 + ((hash01(i + 20) * 900 + t * (12 + hash01(i) * 18)) % 900);
    ctx.globalAlpha = amount * (0.12 + hash01(i + 40) * 0.16);
    ellipse(ctx, dx + Math.sin(t * 0.8 + i) * 14, dy, 2 + hash01(i) * 2.5, 2 + hash01(i + 1) * 2.5, "#d5fff5");
  }
  ctx.globalAlpha = amount;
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
  drawMorgueLayer(ctx, p.liftFall, t);
  if (p.liftFall > 0 && p.liftFall < 1) {
    // Vertical parallax streaks sell the accelerating drop into the morgue.
    ctx.save(); ctx.globalAlpha = Math.sin(p.liftFall * Math.PI) * 0.65;
    for (let i = 0; i < 18; i++) {
      const x = 90 + hash01(i + 120) * 900;
      const y = (hash01(i + 130) * 1500 + t * (1300 + hash01(i) * 900)) % 1700 - 100;
      line(ctx, [x, y, x + (i % 2 ? 10 : -8), y + 130 + hash01(i) * 150], i % 3 ? "#6d8b98" : "#d2e8ed", 3 + (i % 3));
    }
    ctx.restore();
  }
  if (p.fallImpact > 0) {
    ctx.save(); ctx.globalAlpha = p.fallImpact * 0.3;
    fillRect(ctx, -300, -300, 1680, 2520, "#d9f4ef"); ctx.restore();
  }
  if (p.threeShadows > 0) {
    ctx.save();
    for (const [i, cx] of [330, 540, 750].entries()) {
      const cy = 520 + (i % 2) * 36;
      const sway = Math.sin(t * 1.65 + i * 1.7) * (8 + i * 2);
      const breathe = 1 + Math.sin(t * 2.1 + i) * 0.025;
      const reach = p.shadowReach * (38 + i * 9);
      const flicker = 0.82 + 0.18 * Math.sin(t * 13 + i * 2.1);
      // Offset afterimages make the figures feel like unstable reflections.
      for (let trail = 2; trail >= 0; trail--) {
        const ghostX = cx + sway - sway * trail * 0.34;
        ctx.save();
        ctx.translate(ghostX, 0);
        ctx.scale(breathe, 2 - breathe);
        ctx.globalAlpha = p.threeShadows * (trail === 0 ? 0.9 * flicker : 0.07);
        if (trail > 0) ctx.translate((i - 1) * trail * 7, 0);
        ellipse(ctx, 0, cy, 86, 112, "#0b0e12", "#000000", 6);
        ctx.beginPath(); ctx.moveTo(-110, 1250); ctx.lineTo(-70, 660);
        ctx.quadraticCurveTo(0, 610, 70, 660); ctx.lineTo(110, 1250); ctx.closePath();
        ctx.fillStyle = "#27333a"; ctx.fill(); ctx.strokeStyle = "#000000"; ctx.lineWidth = 7; ctx.stroke();
        if (trail === 0) {
          // Long reflection-only arms reach toward Sayan, never outside the glass.
          ctx.lineCap = "round";
          ctx.strokeStyle = "#111920"; ctx.lineWidth = 38;
          ctx.beginPath(); ctx.moveTo(-66, 700); ctx.quadraticCurveTo(-120 - reach, 820, -135 - reach, 980 + reach * 0.3); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(66, 700); ctx.quadraticCurveTo(120 + reach, 820, 135 + reach, 980 + reach * 0.3); ctx.stroke();
          ctx.strokeStyle = "#8f0d1d"; ctx.lineWidth = 16;
          ctx.beginPath(); ctx.moveTo(-40, 760); ctx.quadraticCurveTo(-10, 880, -32, 1020);
          ctx.moveTo(46, 720); ctx.quadraticCurveTo(30, 870, 68, 1020); ctx.stroke();
          drawGlow(ctx, -30, cy - 20, 34, "#ff102d", 0.45);
          drawGlow(ctx, 30, cy - 20, 34, "#ff102d", 0.45);
          ellipse(ctx, -30, cy - 20, 10 + p.threeShadows * 3, 12, "#ff2438");
          ellipse(ctx, 30, cy - 20, 10 + p.threeShadows * 3, 12, "#ff2438");
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
  // Mirror glass: moving diagonal reflection, ripples and a hard metal frame.
  ctx.save();
  ctx.beginPath(); ctx.rect(178, 246, 724, 978); ctx.clip();
  const glass = ctx.createLinearGradient(180, 250, 900, 1200);
  glass.addColorStop(0, "rgba(150,210,225,0.10)");
  glass.addColorStop(0.45, "rgba(30,60,80,0.015)");
  glass.addColorStop(1, "rgba(140,190,210,0.075)");
  ctx.fillStyle = glass; ctx.fillRect(178, 246, 724, 978);
  const sheenX = 80 + ((t * 92) % 1120);
  const sheen = ctx.createLinearGradient(sheenX - 100, 0, sheenX + 100, 0);
  sheen.addColorStop(0, "rgba(220,250,255,0)");
  sheen.addColorStop(0.5, `rgba(220,250,255,${0.035 + p.threeShadows * 0.025})`);
  sheen.addColorStop(1, "rgba(220,250,255,0)");
  ctx.fillStyle = sheen; ctx.fillRect(sheenX - 110, 246, 220, 978);
  if (p.threeShadows > 0 || p.kickCrack > 0) {
    for (let i = 0; i < 5; i++) {
      const yy = 360 + i * 165 + Math.sin(t * 2.4 + i) * 10;
      ctx.strokeStyle = `rgba(170,220,230,${0.035 + p.kickCrack * 0.035})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(190, yy); ctx.bezierCurveTo(390, yy - 24, 690, yy + 28, 890, yy - 8); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = "#4f626e"; ctx.lineWidth = 10; ctx.strokeRect(178, 246, 724, 978);
  if (p.kickCrack > 0) {
    const crackGrow = clamp(p.kickCrack * 1.35);
    const bloodRun = 140 + 360 * p.bloodFlow + 12 * Math.sin(t * 4) * p.kickCrack;
    ctx.save(); ctx.globalAlpha = p.kickCrack; ctx.lineCap = "round";
    const cracks = [
      [540,980,380,760],[540,980,700,720],[540,980,790,1010],
      [540,980,320,1120],[540,980,560,1250],[540,980,280,900],
      [540,980,820,820],[540,980,430,650],[540,980,680,1180],
    ];
    for (const [i, c] of cracks.entries()) {
      const local = clamp(crackGrow * 1.4 - i * 0.055);
      const ex = c[0] + (c[2] - c[0]) * local;
      const ey = c[1] + (c[3] - c[1]) * local;
      line(ctx, [c[0], c[1], ex, ey], "#e7f3f7", i % 3 === 0 ? 7 : 4);
      if (local > 0.62) {
        const bx = c[0] + (c[2] - c[0]) * 0.58;
        const by = c[1] + (c[3] - c[1]) * 0.58;
        line(ctx, [bx, by, bx + (i % 2 ? 62 : -58), by - 36], "#b9d0d9", 3);
      }
    }
    line(ctx, [430,860,650,850], "#dfeaf2", 4); line(ctx, [420,1080,680,1100], "#dfeaf2", 4);
    // Small flying shards with individual trajectories.
    for (let i = 0; i < 10; i++) {
      const a = hash01(i + 90) * Math.PI * 2;
      const dist = crackGrow * (45 + hash01(i + 3) * 150);
      const sx = 540 + Math.cos(a) * dist;
      const sy = 980 + Math.sin(a) * dist + p.bloodFlow * 80 * hash01(i);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a + t * (i % 2 ? 4 : -4));
      ctx.fillStyle = "rgba(205,235,242,0.65)";
      ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(12, 0); ctx.lineTo(-4, 12); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.beginPath(); ctx.moveTo(540, 980); ctx.quadraticCurveTo(550, 980 + bloodRun, 534, 980 + bloodRun + 90);
    ctx.strokeStyle = "#c40f22"; ctx.lineWidth = 16; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(470, 900); ctx.quadraticCurveTo(462, 900 + bloodRun * 0.7, 474, 900 + bloodRun * 0.7 + 70);
    ctx.strokeStyle = "#a50d1e"; ctx.lineWidth = 11; ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const dropY = 1010 + ((t * (95 + i * 17) + i * 73) % 260);
      const dropX = 455 + i * 36 + Math.sin(t * 3 + i) * 5;
      ellipse(ctx, dropX, dropY, 5 + (i % 2) * 2, 12 + (i % 3) * 4, i % 2 ? "#8f0d1d" : "#c40f22");
    }
    ctx.restore();
  }
  if (p.impactFlash > 0) drawGlow(ctx, 540, 980, 260, "#dff8ff", p.impactFlash * 0.7);
  const impactBump = Math.sin(p.liftFall * Math.PI) * 12 + p.fallImpact * 8;
  ctx.save(); ctx.translate(0, impactBump);
  fillRect(ctx, 700, 250, 300, 210, "#05070a", "#39434e", 8);
  if (p.countdown > 0) {
    const tickPhase = ((t - 0.3) % 1 + 1) % 1;
    const tickPop = 1 + 0.045 * (1 - clamp(tickPhase / 0.16));
    ctx.save(); ctx.globalAlpha = p.countdown;
    ctx.translate(850, 345); ctx.scale(tickPop, tickPop); ctx.translate(-850, -345);
    text(ctx, p.timerText, 850, 345, 92, "#ff2438");
    ctx.restore();
  }
  text(ctx, p.floorText, 850, 412, 40, "#ffd23f");
  fillRect(ctx, 60, 250, 340, 120, "#05070a", "#39434e", 7);
  const weightPop = 1 + Math.sin(p.weight240 * Math.PI) * 0.16;
  ctx.save(); ctx.translate(230, 325); ctx.scale(weightPop, weightPop); ctx.translate(-230, -325);
  text(ctx, p.weightText, 230, 325, p.weight240 > 0.5 ? 30 : 38, p.weight240 > 0.5 ? "#ff2438" : "#9fd8ff");
  ctx.restore(); ctx.restore();
  ctx.save(); ctx.globalAlpha = 0.35 + p.intercom * 0.65;
  const speakerShake = p.intercom * (Math.sin(t * 38) * 2.5 + Math.sin(t * 61) * 1.2);
  ctx.translate(speakerShake, 0);
  fillRect(ctx, 110, 430, 150, 190, "#161d24", "#39434e", 7);
  for (let i = 0; i < 5; i++) {
    const vibration = p.intercom * Math.sin(t * 42 + i * 1.4) * 5;
    line(ctx, [135,475 + i * 30,235 + vibration,475 + i * 30], "#5a6a76", 9);
  }
  if (p.intercom > 0) {
    drawGlow(ctx, 185, 452, 42, "#ff1838", p.intercom * (0.45 + 0.35 * Math.sin(t * 12)));
    ellipse(ctx, 185, 452, 11, 11, "#ff2438");
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = p.intercom * (0.4 - i * 0.1);
      ctx.strokeStyle = "#ff6a78"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(185, 452, 24 + i * 16 + (t * 35) % 16, -0.8, 0.8); ctx.stroke();
    }
  }
  ctx.restore();
  if (p.professorReveal > 0) {
    const reveal = p.professorReveal;
    ctx.save(); ctx.globalAlpha = reveal;
    ctx.translate(125 * (1 - reveal), 65 * (1 - reveal));
    ctx.translate(720, 760); ctx.scale(0.82 + reveal * 0.18, 0.82 + reveal * 0.18); ctx.translate(-720, -760);
    ctx.rotate(Math.sin(t * 1.8) * 0.012 * reveal);
    ctx.beginPath(); ctx.moveTo(585, 1250); ctx.lineTo(625, 760); ctx.quadraticCurveTo(720, 705, 815, 760); ctx.lineTo(855, 1250); ctx.closePath();
    ctx.fillStyle = "#e8eef2"; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = "#c5d0d8"; ctx.beginPath(); ctx.moveTo(742, 742); ctx.lineTo(815, 760); ctx.lineTo(855, 1250); ctx.lineTo(770, 1250); ctx.closePath(); ctx.fill();
    ellipse(ctx, 720, 600, 104, 132, "#c9a184", OUT, 8);
    ctx.fillStyle = "#b5876b"; ctx.beginPath(); ctx.ellipse(756, 610, 58, 112, 0.1, -1.2, 1.4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(620, 540); ctx.quadraticCurveTo(720, 430, 820, 540); ctx.lineTo(820, 500); ctx.quadraticCurveTo(720, 420, 620, 500); ctx.closePath(); ctx.fillStyle = "#d8d8d8"; ctx.fill();
    const professorBlink = (t % 3.7) > 3.56;
    if (professorBlink) {
      line(ctx, [668,590,696,590], "#111111", 7); line(ctx, [744,590,772,590], "#111111", 7);
    } else {
      ellipse(ctx, 682, 590, 14, 14, "#111111"); ellipse(ctx, 758, 590, 14, 14, "#111111");
      ellipse(ctx, 686, 586, 4, 4, "#f5d7c4"); ellipse(ctx, 762, 586, 4, 4, "#f5d7c4");
    }
    ctx.beginPath(); ctx.moveTo(664, 558); ctx.quadraticCurveTo(682, 548, 698, 558); ctx.moveTo(742, 558); ctx.quadraticCurveTo(760, 546, 778, 560); ctx.strokeStyle = "#6d6d6d"; ctx.lineWidth = 8; ctx.stroke();
    const smile = clamp((p.blackEyes - 0.1) / 0.7);
    ctx.beginPath(); ctx.moveTo(675, 690); ctx.quadraticCurveTo(720, 660 + smile * 38, 765, 690); ctx.strokeStyle = "#5a2c1c"; ctx.lineWidth = 10; ctx.stroke();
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
function drawBlackEyes(ctx: Ctx, amount: number, eyeH: number, t: number) {
  ctx.save(); ctx.globalAlpha = amount;
  for (const ex of [-14, 14]) {
    ellipse(ctx, ex, -8, 11.5, eyeH + 1.5, "#000000");
    const drip = 42 + Math.sin(t * 2.2 + ex) * 8;
    ctx.beginPath(); ctx.moveTo(ex - 4, -8 + eyeH * 0.5);
    ctx.quadraticCurveTo(ex - 7, 18, ex - 2, drip);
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
  const tremble = a.trembleAt(t);
  const breathe = Math.sin(t * 2.4) * 2.6;
  const idleSway = Math.sin(t * 0.85) * 4.5;
  const fallBounce = Math.sin(p.liftFall * Math.PI);
  const kick = p.kickAnim;
  const trembleX = tremble * (Math.sin(t * 41) * 1.7 + Math.sin(t * 67) * 0.8);
  const trembleY = tremble * Math.cos(t * 47) * 0.8;
  const charX = samplePos(a.pos, t) + idleSway + trembleX;
  const charY = 1100 + breathe * 0.4 + fallBounce * 22 + kick * 8 + trembleY;
  const scale = 2.96;
  const bodyFx = activeFx(a.body, t);
  const headFx = activeFx(a.head, t);
  const gestureFx = activeFx(a.gestures, t);
  const gesture: Gesture = gestureFx?.item ?? latest(a.gestures, t) ?? { t: 0, hold: 1, pose: "fearUp" };
  ctx.save();
  ctx.translate(charX, charY);
  const shrink = bodyFx?.item.fx === "shrink" ? 1 - bodyFx.amount * 0.05 : 1;
  const squash = 1 + fallBounce * 0.035 + kick * 0.025;
  ctx.scale(scale * shrink * squash, scale * shrink / squash);
  if (bodyFx?.item.fx === "lean") ctx.rotate(0.055 * bodyFx.amount);
  if (bodyFx?.item.fx === "back") ctx.translate(-24 * bodyFx.amount, 0);
  ctx.rotate(Math.sin(t * 0.85) * 0.006 + tremble * Math.sin(t * 31) * 0.002);

  const drawLeg = (hipX: number, hipY: number, thighAngle: number, kneeBend: number, kicking = false) => {
    const thigh = 61, shin = 59;
    const kx = hipX + Math.cos(thighAngle) * thigh;
    const ky = hipY + Math.sin(thighAngle) * thigh;
    const shinAngle = thighAngle + kneeBend;
    const ax = kx + Math.cos(shinAngle) * shin;
    const ay = ky + Math.sin(shinAngle) * shin;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = design.outline; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = design.trousers; ctx.lineWidth = 21;
    ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = design.outline; ctx.lineWidth = 25;
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.strokeStyle = kicking ? design.trousers : design.trousersShadow; ctx.lineWidth = 17;
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(shinAngle - Math.PI / 2);
    ctx.fillStyle = "#0A0D12"; ctx.strokeStyle = design.outline; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-12, -8, kicking ? 40 : 34, 17, 6); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  // Planted supporting leg with a soft knee, plus a two-segment kicking leg.
  drawLeg(-20, 96, Math.PI / 2 + Math.sin(t * 0.85) * 0.025, 0.08 + Math.sin(t * 2.4) * 0.015);
  drawLeg(20, 96, Math.PI / 2 - 1.72 * kick, 0.3 * (1 - kick) + 0.025, true);
  // Torso — breathing volume, counter-sway and follow-through.
  ctx.save(); ctx.translate(0, breathe * 0.65);
  ctx.rotate(Math.sin(t * 0.85 + 0.4) * 0.008);
  ctx.scale(1 + Math.sin(t * 2.4) * 0.004, 1 - Math.sin(t * 2.4) * 0.003);
  ctx.beginPath(); ctx.moveTo(-54, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(-62, 118); ctx.closePath();
  ctx.fillStyle = design.coat; ctx.fill();
  ctx.beginPath(); ctx.moveTo(16, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(22, 118); ctx.closePath(); ctx.fillStyle = design.coatShadow; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-54, -22); ctx.lineTo(54, -22); ctx.lineTo(62, 118); ctx.lineTo(-62, 118); ctx.closePath();
  ctx.strokeStyle = design.outline; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, -22); ctx.lineTo(0, 26); ctx.lineTo(20, -22); ctx.closePath(); ctx.fillStyle = design.shirt; ctx.fill(); ctx.stroke();
  const stethSwing = Math.sin(t * 2.4 + 0.6) * 0.07 + kick * 0.12 + fallBounce * 0.08;
  ctx.save(); ctx.translate(0, -10); ctx.rotate(stethSwing); ctx.translate(0, 10);
  ctx.beginPath(); ctx.arc(0, -10, 26, 0.15, Math.PI - 0.15); ctx.strokeStyle = "#0F172A"; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = "#94A3B8"; ctx.beginPath(); ctx.arc(-22, 18, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#FFFFFF"; ctx.fillRect(18, 22, 18, 24); ctx.strokeRect(18, 22, 18, 24); ctx.fillStyle = design.badgeAccent; ctx.fillRect(18, 22, 18, 6);
  ctx.fillStyle = design.skin; ctx.fillRect(-13, -44, 26, 24); ctx.strokeRect(-13, -44, 26, 24);
  // Head
  const head = headFx?.item.fx;
  const line = MORGUE2.lines.find((l) => t >= l.start && t < l.start + l.dur);
  const directAddress = line?.id === "e1";
  const nod = directAddress ? Math.sin(t * 9) * 1.5 : Math.sin(t * 2.4 + 0.4) * 0.8;
  const hx = (head === "shake" ? Math.sin(t * 50) * 6 * (headFx?.amount ?? 0) : 0) + Math.sin(t * 1.3) * 0.6;
  const hy = (head === "pullBack" ? -12 * (headFx?.amount ?? 0) : head === "down" ? 12 * (headFx?.amount ?? 0) : 0) + nod;
  const tilt = (head === "tilt" ? 0.12 * (headFx?.amount ?? 0) : Math.sin(t * 1.1) * 0.025) + (directAddress ? Math.sin(t * 2.2) * 0.015 : 0);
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
    drawBlackEyes(ctx, p.blackEyes, eyeH, t);
  }
  if ((emotion === "shocked" || emotion === "fear") && !p.blackEyes) {
    const dropPhase = (t * 0.85) % 1;
    ctx.save(); ctx.globalAlpha = Math.sin(dropPhase * Math.PI) * 0.8;
    ellipse(ctx, 35, -28 + dropPhase * 42, 4.5, 8, "#BAE6FD");
    ctx.restore();
  }
  ctx.restore();
  drawCelArmsGesture({
    ctx, design, gesture: mapGesture(gesture.pose), amount: gestureFx?.amount ?? 0,
    t: t + tremble * 0.05, flashlightOn: false,
  });
  // Coat tails lag behind body movement and settle with a soft flutter.
  const coatSwing = Math.sin(t * 3.1) * 0.07 + kick * 0.18 + fallBounce * 0.12;
  ctx.fillStyle = design.coatShadow; ctx.strokeStyle = design.outline; ctx.lineWidth = 4;
  ctx.save(); ctx.translate(-38, 104); ctx.rotate(coatSwing);
  ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.lineTo(13, 42); ctx.lineTo(-23, 37); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.translate(38, 104); ctx.rotate(-coatSwing * 0.8);
  ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.lineTo(23, 38); ctx.lineTo(-13, 42); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.restore();
}
function drawLiftFrontWorld(ctx: Ctx, p: MorgueProps, t: number) {
  if (p.professorHand > 0) {
    const reach = p.professorHand;
    const flex = Math.sin(t * 5.2) * 7 * reach;
    ctx.save(); ctx.globalAlpha = reach; ctx.lineCap = "round";
    ctx.translate(170 * (1 - reach), -85 * (1 - reach));
    ctx.translate(650, 790); ctx.scale(0.76 + reach * 0.24, 0.76 + reach * 0.24); ctx.translate(-650, -790);
    ctx.rotate(-0.18 * (1 - reach));
    ctx.strokeStyle = OUT; ctx.lineWidth = 60;
    ctx.beginPath(); ctx.moveTo(760, 700); ctx.quadraticCurveTo(660, 760, 585, 800); ctx.stroke();
    ctx.strokeStyle = "#c9a184"; ctx.lineWidth = 50;
    ctx.beginPath(); ctx.moveTo(760, 700); ctx.quadraticCurveTo(660, 760, 585, 800); ctx.stroke();
    ctx.strokeStyle = "#a97b5d"; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(720, 724); ctx.quadraticCurveTo(650, 774, 594, 800); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const fingerFlex = flex * (0.55 + i * 0.14);
      ctx.strokeStyle = OUT; ctx.lineWidth = 27;
      ctx.beginPath(); ctx.moveTo(585 - i * 8, 800 + i * 16);
      ctx.quadraticCurveTo(541 - i * 8, 826 + i * 16 + fingerFlex, 515 - i * 8, 818 + i * 16 + fingerFlex); ctx.stroke();
      ctx.strokeStyle = "#c9a184"; ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(585 - i * 8, 800 + i * 16);
      ctx.quadraticCurveTo(541 - i * 8, 826 + i * 16 + fingerFlex, 515 - i * 8, 818 + i * 16 + fingerFlex); ctx.stroke();
    }
    ctx.restore();
  }
  if (p.mirrorEnding > 0) {
    const reach = p.mirrorEnding;
    const flex = Math.sin(t * 4.1) * 9;
    ctx.save(); ctx.globalAlpha = reach; ctx.lineCap = "round";
    ctx.translate(540, 1110); ctx.scale(0.72 + reach * 0.28, 0.72 + reach * 0.28); ctx.translate(-540, -1110);
    ctx.translate(0, 65 * (1 - reach));
    const arm = (points: number[], width: number) => {
      line(ctx, points, OUT, width + 10); line(ctx, points, "#c9a184", width);
    };
    arm([540,1240,540,1080], 44);
    arm([540,1120,430,1010 + flex * 0.25], 42);
    arm([540,1100,500,960 - flex * 0.3], 42);
    arm([540,1100,585,955 + flex * 0.3], 42);
    arm([540,1120,655,1005 - flex * 0.25], 42);
    const crackGrow = clamp(reach * 1.4);
    const cracks = [[540,1010,360,820],[540,1010,730,800],[540,1010,770,1120],[540,1010,320,1160]];
    for (const [i, c] of cracks.entries()) {
      const g = clamp(crackGrow * 1.5 - i * 0.1);
      line(ctx, [c[0], c[1], c[0] + (c[2] - c[0]) * g, c[1] + (c[3] - c[1]) * g], "#dfeaf2", 5);
    }
    ctx.restore();
  }
}
function drawScreenOverlay(ctx: Ctx, p: MorgueProps, t: number) {
  if (p.noPulse > 0) {
    ctx.save(); ctx.globalAlpha = p.noPulse;
    fillRect(ctx, 90, 1240, 360, 110, "#05070a", "#39434e", 7);
    const scan = (t * 130) % 310;
    line(ctx, [115,1295,230,1295,270,1255,315,1335,355,1295,425,1295], "#35e0ff", 8);
    line(ctx, [115,1295,425,1295], "#ff2438", 6);
    line(ctx, [115 + scan,1248,115 + scan,1342], "rgba(255,255,255,0.28)", 3);
    text(ctx, "পালস: নেই", 270, 1385, 40, "#9fd8ff");
    ctx.restore();
  }
  if (p.phoneAmmu > 0) {
    const enter = p.phoneAmmu;
    ctx.save(); ctx.globalAlpha = enter;
    ctx.translate(100 * (1 - enter), 0);
    ctx.translate(810, 1290); ctx.rotate(Math.sin(t * 30) * 2.5 * Math.PI / 180); ctx.translate(-810, -1290);
    fillRect(ctx, 680, 1120, 260, 340, "#0a0d11", "#39434e", 9);
    drawGlow(ctx, 810, 1220, 90, "#3b82f6", 0.15 + 0.1 * Math.sin(t * 5));
    ellipse(ctx, 810, 1220, 54, 54, "#27333a");
    text(ctx, "আ", 810, 1241, 54, "#ffffff");
    text(ctx, "আম্মু", 810, 1350, 64, "#ffffff");
    text(ctx, "কল আসছে...", 810, 1410, 36, "#7CFC9A");
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = enter * (0.55 - i * 0.14);
      ctx.strokeStyle = "#7CFC9A"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(810, 1220, 70 + i * 22 + (t * 28) % 22, -0.9, 0.9); ctx.stroke();
    }
    ctx.restore();
  }
  if (p.hookText > 0) {
    const intro = smooth(t / 0.35);
    ctx.save(); ctx.globalAlpha = p.hookText * intro;
    ctx.translate(0, 22 * (1 - intro));
    text(ctx, "আয়নায় ৩ জন...", 540, 1380, 72, "#ffd23f", "center", OUT, 11);
    text(ctx, "কিন্তু পেছনে তাকালে ফাঁকা কেন?! 😱", 540, 1480, 64, "#ff2438", "center", OUT, 11);
    ctx.restore();
  }
  if (p.openLoopText > 0) {
    ctx.save(); ctx.globalAlpha = p.openLoopText;
    ctx.translate(30 * (1 - p.openLoopText), 0);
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
  const intro = smooth((t - beat.start) / 0.18);
  ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.globalAlpha = intro;
  ctx.translate(0, 14 * (1 - intro));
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
function drawFilmFinish(ctx: Ctx, t: number, p: MorgueProps) {
  const vignette = ctx.createRadialGradient(W / 2, H * 0.47, 380, W / 2, H * 0.47, 1120);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(0.7, "rgba(0,0,0,0.08)");
  vignette.addColorStop(1, "rgba(0,0,0,0.43)");
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
  if (p.impactFlash > 0 || p.fallImpact > 0) {
    ctx.save(); ctx.globalAlpha = p.impactFlash * 0.13 + p.fallImpact * 0.1;
    ctx.fillStyle = p.impactFlash > p.fallImpact ? "#dff8ff" : "#c8fff1";
    ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // Deterministic fine grain avoids a sterile vector look while preserving faces.
  const frame = Math.floor(t * 24);
  ctx.save();
  for (let i = 0; i < 110; i++) {
    const x = hash01(i * 3 + frame * 7) * W;
    const y = hash01(i * 5 + frame * 11) * H;
    const bright = hash01(i + frame) > 0.5;
    ctx.globalAlpha = 0.018 + hash01(i * 7 + frame) * 0.025;
    ctx.fillStyle = bright ? "#ffffff" : "#000000";
    ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 3));
  }
  ctx.restore();
}

export function drawMorgue2Frame(ctx: Ctx, t: number) {
  const p = MORGUE2.props(t) as MorgueProps;
  const cam = cameraAt(MORGUE2.cam, t);
  const shake = shakeAt(t);
  const driftX = Math.sin(t * 0.63) * 3.2 + Math.sin(t * 1.37) * 1.1;
  const driftY = Math.cos(t * 0.51) * 2.4;
  const roll = shake.r + Math.sin(t * 0.41) * 0.0022;
  const zoom = cam.z * (1 + p.cameraPunch * 0.022);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#05070a"; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.rotate(roll); ctx.scale(zoom, zoom);
  ctx.translate(-cam.cx + shake.x + driftX, -cam.cy + shake.y + driftY);
  drawLiftBackdrop(ctx, p, t);
  drawCharacter(ctx, t, p);
  drawLiftFrontWorld(ctx, p, t);
  ctx.restore();
  ctx.save(); ctx.fillStyle = "rgba(30,100,140,0.045)"; ctx.fillRect(0, 0, W, H); ctx.restore();
  drawScreenOverlay(ctx, p, t);
  drawFilmFinish(ctx, t, p);
  if (p.glitch > 0) {
    ctx.save(); ctx.globalAlpha = 0.28 * p.glitch;
    for (let i = 0; i < 14; i++) {
      const y = (i * 151 + t * 930) % H;
      const sliceH = 3 + (i % 4);
      const shift = Math.sin(t * 80 + i) * 22 * p.glitch;
      fillRect(ctx, shift, y, W, sliceH, i % 2 ? "#35e0ff" : "#ff2438");
    }
    ctx.restore();
  }
  drawSubtitles(ctx, t);
}
export { MORGUE2, W, H };
