// Studio set (S1 + S4), narrator performance, online "revolutionaries".
import { Pose, blankPose, faceAt, FaceKey, ks, lerp, clamp, mkFace, norm2, smooth, hash, TAU, INK, KS } from "./core";
import { computeRig, toLocal, drawProp } from "./rig";
import { idleLayer } from "./motion";
import { Env, PoseFn, actorDraw, armFK, armIK, headOf, seg } from "./stage";
import { NARRATOR, mkExtra } from "./characters";
import { circ, fan, poly, rect, rrect, rainFx, bolt, bubble, star5 } from "./bg";
import { talk } from "./script";

type C = CanvasRenderingContext2D;
export const FONT = `"Noto Sans Bengali","Hind Siliguri","Kalpurush","Nirmala UI","Bangla Sangam MN",sans-serif`;
export const STUDIO_LIGHT = norm2(-0.55, -0.85);
export const FLASH_T = 6.2;

export const NARR_FACE: FaceKey[] = [
  [0, "deadpan"], [1.0, "deadpan"], [1.45, "smug", 0.25], [2.7, "smug"], [3.2, "cunning", 0.3], [6.12, "cunning"], [6.2, "shock", 0.08], [6.9, "shock"], [7.3, "sneer", 0.25],
  [8.8, "sneer"], [9.0, "hope", 0.3], [11.6, "hope"], [12.0, "worry", 0.25], [12.3, "shock", 0.2], [13.4, "deadpan", 0.4], [15.5, "worry", 0.2], [15.72, "pain", 0.05], [16.3, "pain"], [16.9, "bored", 0.5], [19.2, "bored"],
  [19.5, "smug", 0.25], [21.0, "sneer", 0.3], [22.0, "smug", 0.3], [26.2, "cunning", 0.3], [31.2, "cunning"], [31.4, "sneer", 0.2], [33.5, "sneer"],
  [33.8, "smug", 0.3], [35.5, "deadpan", 0.3], [36.8, "sneer", 0.3], [38.0, "sneer"], [39.0, "smug", 0.4], [43, "smug"],
];
const NARR_BLINKS = [1.1, 6.35, 7.4, 12.2, 15.9, 19.4, 31.4, 38.0, 41.0, 42.0];

export function narrator(t: number, x: number, y: number, sc: number): Pose {
  const p = blankPose();
  p.x = x; p.y = y; p.scale = sc;
  p.expr = faceAt(t, NARR_FACE);
  p.mods.shades = ks(t, [[0, 1], [0.8, 1], [1.15, 0.5, "o"], [40.85, 0.5], [41.4, 1, "o"]]);
  idleLayer(p, t, NARRATOR.seed, 1);
  p.lean += ks(t, [[0, 0.0], [1.2, 0.05], [6.1, 0.02], [6.3, -0.12, "o"], [7.0, -0.02], [7.4, 0.05]]);
  p.headRot += ks(t, [[0, 0], [1.4, -0.08], [3, 0.05], [36, 0.0]]) + (t > 38 && t < 39.8 ? Math.sin((t - 38) * 11) * 0.12 * seg(t, 38, 39.8, 0.2) : 0);
  const tk = talk(t); p.speak = tk.speak; p.mouthO = tk.o; p.mouthW = tk.w;
  p.headTurn = ks(t, [[0, 0], [1.9, 0.0], [2.2, 0.3], [2.8, 0]]);
  const hd = headOf(p);
  const W = (a: number, b: number, r = 0.18) => seg(t, a, b, r);
  // --- S1 shades pull-down (hand really goes to the glasses)
  const kS = W(0.35, 1.45);
  armIK(p, 0, hd.x + 40, hd.y + 14 + ks(t, [[0.8, 0], [1.15, 34, "o"]]), kS);
  // point at the border
  let w = W(1.9, 2.8); armFK(p, 0, 1.55, 0.2, w); armFK(p, 1, -0.6, -0.9, w * 0.7);
  // zig-zag lightning hand / hand on hip
  w = W(3.1, 5.8); armFK(p, 1, -2.7 + Math.sin(t * 9) * 0.25, -0.2 + Math.sin(t * 13) * 0.3, w); armFK(p, 0, 0.6, -1.5, w);
  w = W(6.1, 7.1); armFK(p, 0, 2.4, 0.4, w); armFK(p, 1, -2.4, -0.4, w); p.shrug += 10 * w;
  w = W(7.3, 8.7); const pump = Math.sin(t * 9);
  armFK(p, 0, 1.9 + 0.5 * pump, 1.5, w); armFK(p, 1, -1.9 + 0.5 * pump, -1.5, w);
  // PIP S2: facepalm on the brick hit
  w = W(15.72, 19.0, 0.12); armIK(p, 0, hd.x + 14, hd.y - 6, w);
  // S3: "know what's the darkest comedy?" open palms, then ghost tea cup, bandage mime, air quotes
  w = W(19.5, 21.7); armFK(p, 0, 1.0, 1.1, w); armFK(p, 1, -1.0, -1.1, w);
  const cupW = W(21.9, 33.0, 0.3);
  if (cupW > 0.01) {
    p.held[0] = "ghostcup";
    const sip = Math.max(seg(t, 23.0, 24.1, 0.25), seg(t, 24.8, 25.9, 0.25), seg(t, 29.0, 29.8, 0.2));
    armIK(p, 0, lerp(hd.x + 56, hd.x + 16, sip), lerp(hd.y + 150, hd.y + 100, sip), cupW);
    p.mods.shades = 0.5;
  }
  w = W(26.4, 31.0); const wa = t * 6;
  armIK(p, 1, hd.x + Math.cos(wa) * 88, hd.y - 6 + Math.sin(wa) * 64, w);
  w = W(31.5, 33.4); const fl = Math.sin(t * 12) * 0.2;
  p.held[0] = w > 0.5 ? null : p.held[0];
  armFK(p, 0, 2.3 + fl, 0.3, w); armFK(p, 1, -2.3 - fl, -0.3, w);
  // S4
  w = W(33.7, 35.3); armFK(p, 0, 2.95, 0.05, w); p.headRot += -0.1 * w;
  w = W(35.5, 37.8); armFK(p, 1, -1.5, -0.3 + Math.sin(t * 3) * 0.2, w);
  w = W(36.8, 37.8); armIK(p, 0, hd.x + 26, hd.y - 30 + Math.sin(t * 14) * 5, w);
  w = W(39.0, 40.6); armFK(p, 0, 0.95, 1.45, w); armFK(p, 1, -0.95, -1.45, w); p.shrug += 26 * w;
  w = W(40.7, 41.6, 0.12); armIK(p, 0, hd.x + 40, hd.y + 6, w);
  return p;
}
export { NARR_BLINKS };

// ----- online revolutionaries behind the desk
const REVOS = [
  { def: mkExtra(11, "tee"), x: 130, d: 0.1 }, { def: mkExtra(12, "hoodie"), x: 330, d: 0.0 },
  { def: mkExtra(13, "shirt"), x: 770, d: 0.22 }, { def: mkExtra(14, "tee"), x: 960, d: 0.05 },
];
export function revoPose(i: number, t: number, deskY: number): Pose {
  const r = REVOS[i];
  const p = blankPose();
  p.x = r.x; p.y = deskY + 130; p.scale = 0.56; p.face = i % 2 ? -1 : 1;
  idleLayer(p, t, r.def.seed, 0.7);
  const dt = t - (FLASH_T + 0.05 + r.d);
  const typing = t < FLASH_T + r.d || t > 33;
  const type = (ph: number) => Math.sin(t * 17 + ph) * 8;
  const tw = (wx: number, wy: number) => toLocal(p, wx, wy);
  if (typing) {
    const a = tw(r.x + 34, deskY + 8 + type(i)), b = tw(r.x - 34, deskY + 8 + type(i + 2));
    armIK(p, 0, a.x, -a.y, 1); armIK(p, 1, b.x, -b.y, 1); p.armFront = [true, true];
    p.headRot += 0.1; p.headTurn = 0;
  }
  const calm: FaceKey[] = [[0, i % 2 ? "cunning" : "think"], [FLASH_T + r.d, i % 2 ? "cunning" : "think"], [FLASH_T + r.d + 0.06, "shock", 0.05], [FLASH_T + r.d + 0.6, "shock"], [FLASH_T + r.d + 0.9, "laugh", 0.2], [9.0, "laugh"],
    [33.0, "think"], [37.9, "think", 0.5], [38.6, "dizzy", 0.4], [43, "dizzy"]];
  p.expr = faceAt(t, calm);
  if (dt > 0 && dt < 3.5) {
    const zap = dt < 0.55;
    const cheer = smooth((dt - 0.5) / 0.15);
    p.armFront = [true, true];
    armFK(p, 0, 2.7 + Math.sin(t * 9 + i) * 0.3, 0.2, cheer); armFK(p, 1, -2.7 - Math.sin(t * 9 + i) * 0.3, -0.2, cheer);
    if (zap) { p.hipLift += Math.sin(t * 60) * 6; p.headRot += Math.sin(t * 50) * 0.08; }
    p.air = cheer * Math.max(0, Math.sin(Math.PI * ((dt - 0.5) * 2.4 % 1))) * 46;
    p.feet = [{ x: 14, lift: p.air > 4 ? 18 : 0, ang: 0 }, { x: -14, lift: p.air > 4 ? 10 : 0, ang: 0 }];
    p.speak = cheer; p.mouthO = 0.5 + 0.5 * Math.sin(t * 12 + i); p.mouthW = -0.2 + 0.3 * Math.sin(t * 7);
  }
  return p;
}

export function flashAmt(t: number) {
  const d = t - FLASH_T;
  if (d < 0 || d > 0.5) return 0;
  return ks(d, [[0, 0], [0.04, 1], [0.12, 0.15], [0.2, 0.8], [0.5, 0]]);
}

const TVTXT = "ব্রেকিং নিউজ: আপা নাকি বর্ডারে?!  ★  অনলাইনে তুমুল উত্তেজনা  ★  কামব্যাক আসন্ন?!  ";
export function studioBG(c: C, t: number, tvMode: 0 | 1, flash: number) {
  rect(c, -100, -100, 1280, 1400, "#34488a");
  rect(c, -100, 1060, 1280, 200, "#2b3d78"); // wainscot band
  rect(c, -100, 1052, 1280, 12, "#6f7fc0");
  for (let i = 0; i < 6; i++) rect(c, 20 + i * 190, 0, 5, 1060, "rgba(20,30,70,0.18)");
  // spot pool on wall (cel band, from the top-left studio light)
  c.fillStyle = "rgba(255,224,150,0.13)"; c.beginPath(); c.ellipse(500, 640, 420, 520, 0, 0, TAU); c.fill();
  c.fillStyle = "rgba(255,224,150,0.1)"; c.beginPath(); c.ellipse(480, 640, 280, 400, 0, 0, TAU); c.fill();
  // floor
  rect(c, -100, 1260, 1280, 700, "#222b4a");
  for (let i = 0; i < 9; i++) { c.strokeStyle = "rgba(255,255,255,0.07)"; c.lineWidth = 4; c.beginPath(); c.moveTo(540 + (i - 4) * 90, 1260); c.lineTo(540 + (i - 4) * 330, 1960); c.stroke(); }
  c.fillStyle = "rgba(255,230,160,0.1)"; c.beginPath(); c.ellipse(540, 1620, 460, 130, 0, 0, TAU); c.fill();
  // ---- TV (moving picture + ticker)
  rrect(c, 40, 230, 500, 330, 18, "#15151f", 7);
  c.save(); c.beginPath(); c.roundRect(58, 246, 464, 298, 10); c.clip();
  rect(c, 58, 246, 464, 298, tvMode ? "#f7e3b0" : "#1f4fbf");
  if (tvMode === 0) {
    for (let i = 0; i < 6; i++) rect(c, 58, 246 + ((i * 60 + t * 40) % 300), 464, 22, "rgba(255,255,255,0.08)");
    // map + blinking pin (the "border")
    poly(c, [[120, 360], [230, 300], [330, 330], [400, 290], [470, 360], [420, 440], [300, 460], [190, 430]], "#3f8f5a", 4);
    c.strokeStyle = "#fff"; c.setLineDash([12, 8]); c.lineWidth = 4; c.beginPath(); c.moveTo(250, 300); c.lineTo(290, 460); c.stroke(); c.setLineDash([]);
    const pulse = 1 + 0.3 * Math.sin(t * 8); circ(c, 270 + Math.sin(t) * 6, 390, 16 * pulse, "#ff3b3b", 4);
    c.fillStyle = "#e02a2a"; c.fillRect(70, 256, 82, 34); c.fillStyle = "#fff"; c.font = `900 24px ${FONT}`; c.textAlign = "center"; c.fillText("● LIVE", 111, 280);
    c.fillStyle = "#d81e1e"; c.fillRect(58, 470, 464, 74); c.fillStyle = "#fff"; c.font = `900 38px ${FONT}`; c.textAlign = "left";
    const off = (t * 150) % 1500; c.fillText(TVTXT + TVTXT, 70 - off, 520);
  } else {
    // tea vs pills split
    rect(c, 58, 246, 232, 298, "#ffe2a8"); rect(c, 290, 246, 232, 298, "#ffd0d0");
    const cx = 174, cy = 420; poly(c, [[cx - 44, cy - 50], [cx + 44, cy - 50], [cx + 34, cy + 60], [cx - 34, cy + 60]], "#e9f4f7", 5);
    c.fillStyle = "#c0742c"; c.fillRect(cx - 40, cy - 30, 80, 80);
    c.strokeStyle = "#fff"; c.lineWidth = 7; c.lineCap = "round";
    for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i * 0.33) % 1; c.globalAlpha = 1 - ph; c.beginPath(); c.moveTo(cx - 20 + i * 20, cy - 60 - ph * 50); c.quadraticCurveTo(cx - 8 + i * 20, cy - 90 - ph * 50, cx - 20 + i * 20, cy - 110 - ph * 50); c.stroke(); }
    c.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { const ph = (t * 0.8 + i * 0.25) % 1; c.save(); c.translate(330 + i * 55, 270 + ph * 270); c.rotate(t * 3 + i); rrect(c, -16, -8, 32, 16, 8, i % 2 ? "#ff4f5e" : "#fffdf0", 3); c.restore(); }
  }
  c.restore();
  c.fillStyle = `rgba(160,200,255,${0.05 + 0.04 * Math.sin(t * 31)})`; c.fillRect(58, 246, 464, 298);
  rect(c, 270, 560, 40, 70, "#15151f"); rrect(c, 200, 620, 180, 24, 8, "#15151f");
  // ---- window with storm
  rrect(c, 640, 170, 390, 480, 14, "#171f40", 8);
  c.save(); c.beginPath(); c.rect(650, 180, 370, 460); c.clip();
  rect(c, 650, 180, 370, 460, "#1a2450");
  for (let i = 0; i < 3; i++) { const cxp = ((t * 22 + i * 190) % 560) - 120; circ(c, 650 + cxp, 250 + i * 90, 70 + i * 12, "#2a3566"); circ(c, 700 + cxp, 270 + i * 90, 56, "#2a3566"); }
  // distant city lights
  for (let i = 0; i < 9; i++) { rect(c, 660 + i * 42, 540 - (i * 37) % 80, 34, 140, "#10163a"); if (hash(i + Math.floor(t * 0.5)) > 0.6) rect(c, 668 + i * 42, 560 - (i * 37) % 80, 8, 10, "#ffd75a"); }
  rainFx(c, t, 650, 180, 370, 460, 1.6, 60);
  if (flash > 0.02) { c.globalAlpha = Math.min(1, flash); rect(c, 650, 180, 370, 460, "#e8f1ff"); bolt(c, 880, 180, 300, 3); c.globalAlpha = 1; }
  c.restore();
  c.strokeStyle = "#171f40"; c.lineWidth = 10; c.beginPath(); c.moveTo(835, 170); c.lineTo(835, 650); c.moveTo(640, 410); c.lineTo(1030, 410); c.stroke();
  // curtains billow with the draught + storm
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? 612 : 1058, bil = Math.sin(t * 1.7 + side) * 10 + Math.sin(t * 4.1 + side * 2) * 4 * (0.5 + flash);
    c.beginPath(); c.moveTo(x0, 150); c.lineTo(x0 + side * 120 + bil * 0.2, 150);
    c.bezierCurveTo(x0 + side * 150 + bil, 300, x0 + side * 90 + bil * 1.6, 480, x0 + side * 130 + bil * 1.2, 690);
    c.lineTo(x0 - side * 10, 690); c.closePath(); c.fillStyle = "#c2427a"; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
    c.save(); c.clip(); c.strokeStyle = "rgba(60,10,40,0.35)"; c.lineWidth = 8; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x0 + side * (20 + i * 28), 150); c.lineTo(x0 + side * (30 + i * 34) + bil, 690); c.stroke(); } c.restore();
  }
  rect(c, 620, 650, 430, 22, "#8a8fb8");
  // ceiling fan (never frozen, wobbles)
  fan(c, 540, 70, 230, t, 11 + Math.sin(t * 0.7) * 0.4, "#e9e3d2");
  // wall clock
  circ(c, 585, 150, 52, "#f7f3e6", 6); c.strokeStyle = INK; c.lineWidth = 6; c.lineCap = "round";
  c.beginPath(); c.moveTo(585, 150); c.lineTo(585 + Math.sin(t * 0.02) * 24, 150 - Math.cos(t * 0.02) * 24); c.stroke();
  c.beginPath(); c.moveTo(585, 150); c.lineTo(585 + Math.sin(t * 6.28 / 60 * 5) * 36, 150 - Math.cos(t * 6.28 / 60 * 5) * 36); c.lineWidth = 3.5; c.stroke();
  c.beginPath(); c.moveTo(585, 150); c.lineTo(585 + Math.sin(Math.floor(t)) * 40, 150 - Math.cos(Math.floor(t)) * 40); c.lineWidth = 2; c.strokeStyle = "#d22"; c.stroke();
  // hanging cable swinging in the foreground-ish
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(980, 0); c.quadraticCurveTo(990 + Math.sin(t * 1.2) * 14, 160, 970 + Math.sin(t * 1.2 + 0.5) * 26, 300); c.stroke();
  circ(c, 970 + Math.sin(t * 1.2 + 0.5) * 26, 312, 16, "#ffd75a", 4);
}
export function revoDesk(c: C, t: number, deskY: number) {
  // laptop backs with glowing logo (drawn after the people, before the desk front)
  for (let i = 0; i < REVOS.length; i++) {
    const x = REVOS[i].x;
    c.fillStyle = `rgba(120,220,255,${0.16 + 0.05 * Math.sin(t * 20 + i)})`; c.beginPath(); c.ellipse(x, deskY - 70, 110, 90, 0, 0, TAU); c.fill();
    rrect(c, x - 70, deskY - 100, 140, 100, 8, "#aab4c4", 5);
    circ(c, x, deskY - 52, 12, "#fff", 3);
    rrect(c, x - 76, deskY - 4, 152, 10, 4, "#8892a4", 4);
  }
  rect(c, -20, deskY, 1120, 32, "#a8723f"); rect(c, -20, deskY + 32, 1120, 230, "#7a4b2a");
  rect(c, -20, deskY, 1120, 8, "#c99362"); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(-20, deskY, 1120, 262);
  // mugs, phone buzzing on desk
  const bz = Math.sin(t * 50) * (Math.floor(t * 2) % 4 === 0 ? 2.5 : 0);
  rrect(c, 520 + bz, deskY - 14, 40, 20, 5, "#222", 3); rect(c, 526 + bz, deskY - 11, 28, 12, "rgba(150,230,255,0.95)");
}

export function drawRevos(c: C, t: number, env: Env, deskY: number) {
  REVOS.forEach((r, i) => {
    const fn: PoseFn = (tt) => revoPose(i, tt, deskY);
    const p = fn(t);
    void p;
    actorDraw(c, r.def, fn, t, env, { shadow: false });
    // electric zap crackle around them
    const dt = t - (FLASH_T + 0.05 + r.d);
    if (dt > 0 && dt < 0.55) {
      c.strokeStyle = "#fff35a"; c.lineWidth = 7; c.lineJoin = "round";
      for (let k = 0; k < 4; k++) {
        c.beginPath(); const a0 = (k / 4) * TAU + t * 20; let px = r.x + Math.cos(a0) * 70, py = deskY - 220 + Math.sin(a0) * 120;
        c.moveTo(px, py); for (let s = 0; s < 4; s++) { px += (hash(k + s + Math.floor(t * 30)) - 0.5) * 50; py += (hash(k * 3 + s + Math.floor(t * 30)) - 0.5) * 50; c.lineTo(px, py); } c.stroke();
      }
    }
    if (dt > 0.7 && dt < 3.3) bubble(c, r.x + (i % 2 ? -50 : 50), deskY - 400 - (i % 2) * 30, 190, 66, "বিপ্লব!", clamp((dt - 0.7) * 6, 0, 1) * (dt > 3 ? clamp((3.3 - dt) * 3, 0, 1) : 1), 0);
  });
}

const SH_ENV = (t: number): Env => ({ t, light: STUDIO_LIGHT, wind: 0, shadowCol: "#1a2142", sx: 0.3 });
export function renderStudio(c: C, t: number, which: 1 | 4) {
  const env = SH_ENV(t);
  const z = which === 1 ? ks(t, [[0, 1], [8.8, 1.07]]) : ks(t, [[33.6, 1.0], [37.9, 1.06], [41.5, 1.16]]);
  c.save();
  c.translate(540, 1100); c.scale(z, z); c.translate(-540, -1100);
  const fl = which === 1 ? flashAmt(t) : 0;
  studioBG(c, t, which === 1 ? 0 : 1, fl);
  drawRevos(c, t, env, 1040);
  revoDesk(c, t, 1040);
  const [x, y, sc] = which === 1 ? [540, 1620, 1.12] : [540, 1760, 1.4];
  actorDraw(c, NARRATOR, (tt) => narrator(tt, x, y, sc), t, env, { blinks: NARR_BLINKS });
  if (fl > 0.02) { c.globalAlpha = fl * 0.55; rect(c, -100, -100, 1280, 2200, "#e6f0ff"); c.globalAlpha = 1; }
  c.restore();
}
export const PILL_N = 16;
export function pillTimes() {
  const o: number[] = [];
  for (let i = 0; i < PILL_N; i++) o.push(40.6 + hash(i + 5) * 1.2 + Math.sqrt((2 * 1900) / 3600));
  return o;
}
export function renderEndCard(c: C, t: number) {
  const dummy = blankPose();
  for (let i = 0; i < PILL_N; i++) {
    const t0 = 40.6 + hash(i + 5) * 1.2; const dt = t - t0; if (dt < 0) continue;
    const floor = 1780 + hash(i + 9) * 80;
    const y = bounceYLocal(dt, -90, floor);
    const rot = dt < 1.2 ? dt * (4 + hash(i) * 6) : 0.5 + i;
    c.save(); c.translate(70 + hash(i) * 940, y); c.rotate(rot); c.scale(1.6, 1.6);
    drawProp(c, "pill", { x: 0, y: 0, ang: 0 }, { t, light: STUDIO_LIGHT }, dummy, STUDIO_LIGHT, { x: 0, y: 0 });
    c.restore();
  }
  const u = (t - 40.4) / 0.5; if (u <= 0) return;
  const s = 1 + Math.max(0, 1 - u) * 0.0; const k = u < 1 ? 0.6 + 0.4 * Math.min(1.25, 1 + (1 - Math.pow(1 - Math.min(1, u), 3)) * 0.1) * Math.min(1, u * 1.3) : 1;
  c.save(); c.translate(540, 400); c.scale(k * s, k * s); c.globalAlpha = Math.min(1, u * 2);
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  const rows: [string, string][][] = [[["আপা ", "#fff"], ["চায়ে চুমুক", "#ffe14a"], [" দেয়,", "#fff"]], [["কর্মীরা ", "#fff"], ["ব্যথানাশক ট্যাবলেট", "#ffe14a"], [" খায়! 💀👇", "#fff"]]];
  rows.forEach((row, ri) => {
    c.font = `900 ${ri ? 56 : 66}px ${FONT}`;
    const widths = row.map((r) => c.measureText(r[0]).width); const tot = widths.reduce((a, b) => a + b, 0);
    const fit = Math.min(1, 980 / (tot * k * s)); c.save(); c.scale(fit, fit);
    let x = -tot / 2; c.textAlign = "left";
    row.forEach((r, i) => { c.lineWidth = 18; c.strokeStyle = INK; c.strokeText(r[0], x, ri * 92); c.fillStyle = r[1]; c.fillText(r[0], x, ri * 92); x += widths[i]; });
    c.restore();
  });
  c.restore();
}
function bounceYLocal(dt: number, y0: number, floor: number) {
  const g = 3600; let y = y0, v = 0, t = dt;
  for (let i = 0; i < 6; i++) {
    const tf = (-v + Math.sqrt(v * v + 2 * g * (floor - y))) / g;
    if (t < tf) return y + v * t + 0.5 * g * t * t;
    const vi = v + g * tf; t -= tf; y = floor; v = -Math.abs(vi) * 0.42; if (Math.abs(v) < 80) return floor;
  }
  return floor;
}
void star5; void idleLayer; void mkFace; void computeRig; void lerp;
