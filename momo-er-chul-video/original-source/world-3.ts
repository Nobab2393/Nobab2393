import { clamp, lerp, smooth, hash, TAU, noise1, mix } from "./math";
import { Ctx, INK, blob, fillShape, rrect } from "./draw";

export type SceneId = "street" | "room" | "studio" | "sheet";
export interface SceneDef { light: { x: number; y: number }; wind: number; shadowLen: number; shadowAlpha: number; grade: { color: string; alpha: number } }
const norm = (x: number, y: number) => { const m = Math.hypot(x, y); return { x: x / m, y: y / m }; };
export const SCENES: Record<SceneId, SceneDef> = {
  street: { light: norm(-0.75, -0.55), wind: 60, shadowLen: 1.5, shadowAlpha: 0.26, grade: { color: "#ffe9c4", alpha: 0.38 } },
  room: { light: norm(-0.3, -0.95), wind: 20, shadowLen: 0.35, shadowAlpha: 0.3, grade: { color: "#ffd2dc", alpha: 0.3 } },
  studio: { light: norm(-0.6, -0.8), wind: 0, shadowLen: 0.7, shadowAlpha: 0.22, grade: { color: "#ffffff", alpha: 0 } },
  sheet: { light: norm(-0.6, -0.8), wind: 0, shadowLen: 0.3, shadowAlpha: 0.18, grade: { color: "#ffffff", alpha: 0 } },
};

export interface Cam { x: number; y: number; z: number }
export function camXform(c: Ctx, cam: Cam, S: number, px: number, py = 1) {
  c.setTransform(S * cam.z, 0, 0, S * cam.z, S * (540 - cam.x * cam.z * px), S * (960 - cam.y * cam.z * py));
}
const screenXform = (c: Ctx, S: number) => c.setTransform(S, 0, 0, S, 0, 0);

/* story-timed world events (shared with story.ts) */
export const EV = {
  plateDown: 5.0, birdsScare: 9.2, brothelDoor: 34.7, roomDoor: 35.95, plateKnock: 10.4,
};

function rect(c: Ctx, x: number, y: number, w: number, h: number, col: string, stroke = false) {
  c.fillStyle = col; c.fillRect(x, y, w, h);
  if (stroke) { c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(x, y, w, h); }
}
const sh = (c: string, k = 0.25) => mix(c, "#3a2458", k);

/* ======================= STREET ======================= */
function skyStreet(c: Ctx, t: number, cam: Cam, S: number) {
  camXform(c, cam, S, 0.0);
  const bands = ["#7a6bc0", "#a874b8", "#d97fa6", "#f58f8a", "#ffae6e", "#ffcf86", "#ffe7a8"];
  const top = -2600, bot = -250;
  const n = bands.length;
  for (let i = 0; i < n; i++) {
    const y0 = lerp(top, bot, (i / n) ** 0.8), y1 = lerp(top, bot, ((i + 1) / n) ** 0.8);
    rect(c, -3000, y0, 8000, y1 - y0 + 2, bands[i]);
  }
  rect(c, -3000, bot, 8000, 1200, "#ffe7a8");
  // sun (low, camera-left) with cel halo bands
  camXform(c, cam, S, 0.03);
  const sx = -520, sy = -470;
  [200, 150, 108].forEach((r, i) => { c.fillStyle = ["rgba(255,225,150,.25)", "rgba(255,210,120,.35)", "#ffe27a"][i]; c.beginPath(); c.arc(sx, sy, r, 0, TAU); c.fill(); });
  c.strokeStyle = "#f7a43a"; c.lineWidth = 5; c.beginPath(); c.arc(sx, sy, 108, 0, TAU); c.stroke();
  // clouds drift (parallax 0.06)
  camXform(c, cam, S, 0.06);
  for (let i = 0; i < 7; i++) {
    const x = ((i * 520 + t * (7 + i * 1.7) + 400) % 3800) - 1000;
    const y = -900 - hash(i) * 520;
    const col = i % 2 ? "#ffd1b8" : "#ffe9d6";
    c.fillStyle = col; c.strokeStyle = "rgba(120,70,120,.45)"; c.lineWidth = 4;
    c.beginPath(); c.ellipse(x, y, 150, 34, 0, 0, TAU); c.ellipse(x - 60, y - 24, 80, 36, 0, 0, TAU); c.ellipse(x + 50, y - 30, 70, 38, 0, 0, TAU); c.fill();
    c.fillStyle = sh(col, 0.2); c.beginPath(); c.ellipse(x + 20, y + 14, 120, 16, 0, 0, Math.PI); c.fill();
  }
  // birds crossing the sky (parallax 0.1)
  camXform(c, cam, S, 0.1);
  for (let i = 0; i < 5; i++) {
    const x = ((t * (40 + i * 6) + i * 260) % 3000) - 700, y = -820 - i * 46 + Math.sin(t * 0.8 + i) * 18;
    const fl = Math.sin(t * 9 + i * 2) * 11;
    c.strokeStyle = "#4a2a52"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(x - 20, y - fl); c.quadraticCurveTo(x - 8, y - 6, x, y); c.quadraticCurveTo(x + 8, y - 6, x + 20, y - fl); c.stroke();
  }
}

function farCity(c: Ctx, t: number, cam: Cam, S: number) {
  camXform(c, cam, S, 0.22);
  for (let i = -6; i < 24; i++) {
    const x = i * 140, h = 260 + hash(i * 3.1) * 300, w = 120 + hash(i * 1.7) * 40;
    const col = mix("#b9739f", "#d68a9f", hash(i * 5.3));
    rect(c, x, -h - 40, w, h + 40, col, true);
    rect(c, x + w * 0.72, -h - 40 + 2, w * 0.28 - 2, h + 38, sh(col, 0.3));
    for (let r = 0; r < Math.floor(h / 50); r++) for (let k = 0; k < 3; k++) {
      const lit = hash(i * 17 + r * 3 + k) > 0.55;
      const flick = lit && hash(i + r * 9 + Math.floor(t * 0.4 + k)) > 0.97;
      c.fillStyle = lit && !flick ? "#ffe39a" : "#8a5a86"; c.fillRect(x + 14 + k * 34, -h - 20 + r * 50, 18, 26);
    }
    if (i % 5 === 0) { // water tank
      rect(c, x + 20, -h - 80, 56, 40, "#9a6a8f", true);
    }
    if (i === 3) { // cell tower w/ blinking light
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 50, -h - 40); c.lineTo(x + 50, -h - 180); c.moveTo(x + 30, -h - 40); c.lineTo(x + 50, -h - 160); c.lineTo(x + 70, -h - 40); c.stroke();
      c.fillStyle = Math.sin(t * 4) > 0 ? "#ff3b3b" : "#6a2a3a"; c.beginPath(); c.arc(x + 50, -h - 186, 7, 0, TAU); c.fill();
    }
  }
  // smoke rises & drifts with the wind (same direction everywhere)
  for (let k = 0; k < 6; k++) {
    const ph = (t * 0.12 + k / 6) % 1;
    c.globalAlpha = (1 - ph) * 0.5; c.fillStyle = "#f6dfe0";
    c.beginPath(); c.arc(440 + ph * 90, -560 - ph * 260, 18 + ph * 34, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}

function tree(c: Ctx, x: number, t: number, s = 1) {
  c.save(); c.translate(x, 0); c.scale(s, s);
  c.fillStyle = "#7a4b3a"; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(-18, -200, -10, -330); c.lineTo(14, -330); c.quadraticCurveTo(24, -190, 30, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "#5a3328"; c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(8, -190, 12, -330); c.lineTo(14, -330); c.quadraticCurveTo(24, -190, 30, 0); c.closePath(); c.fill();
  const cl: [number, number, number][] = [[-120, -400, 110], [0, -480, 130], [120, -410, 108], [-40, -380, 100], [60, -360, 90]];
  cl.forEach(([cx, cy, r], i) => {
    const sw = Math.sin(t * 1.3 + i * 1.7) * (6 + i) + 22 * Math.sin(t * 0.6 + i); // branch-by-branch sway, leaning with the wind
    const x0 = cx + sw + 14, y0 = cy + Math.sin(t * 2 + i) * 3;
    c.fillStyle = i % 2 ? "#4f9e4a" : "#5db356"; c.strokeStyle = INK; c.lineWidth = 5;
    c.beginPath(); c.arc(x0, y0, r, 0, TAU); c.fill(); c.stroke();
    c.save(); c.beginPath(); c.arc(x0, y0, r, 0, TAU); c.clip();
    c.fillStyle = "#3d8240"; c.beginPath(); c.rect(-4000, -4000, 8000, 8000); c.save(); c.translate(-r * 0.35 * 0.75, -r * 0.35 * 0.55); c.arc(x0, y0, r, 0, TAU, true); c.restore(); c.fill("evenodd"); c.restore();
  });
  // falling leaves
  for (let k = 0; k < 4; k++) {
    const ph = (t * 0.22 + k * 0.27 + x * 0.001) % 1;
    c.save(); c.translate(-80 + k * 70 + ph * 140 + Math.sin(ph * 12 + k) * 20, -360 + ph * 360); c.rotate(ph * 9 + k);
    c.fillStyle = "#7fc45a"; c.beginPath(); c.ellipse(0, 0, 10, 5, 0, 0, TAU); c.fill(); c.restore();
  }
  c.restore();
}

function pole(c: Ctx, x: number, t: number, wireTo?: number) {
  c.fillStyle = "#6f5a62"; c.strokeStyle = INK; c.lineWidth = 5;
  c.fillRect(x - 11, -720, 22, 720); c.strokeRect(x - 11, -720, 22, 720);
  c.fillRect(x - 70, -700, 140, 14); c.strokeRect(x - 70, -700, 140, 14);
  if (wireTo !== undefined) {
    for (let w = 0; w < 3; w++) {
      const sag = 60 + Math.sin(t * 1.1 + w) * 4;
      c.strokeStyle = "#2a1c30"; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 55 + w * 55, -690); c.quadraticCurveTo((x + wireTo) / 2 - 55 + w * 55, -690 + sag + Math.sin(t * 1.6 + w * 2) * 5, wireTo - 55 + w * 55, -690); c.stroke();
    }
  }
}

function birdOnWire(c: Ctx, x: number, y: number, t: number, i: number, scareT: number) {
  const age = t - scareT;
  c.save();
  if (age > 0 && age + i * 0.07 > 0) {
    const a = age - i * 0.05;
    if (a < 0) { drawSitBird(c, x, y, t, i); c.restore(); return; }
    const fx = x + a * (160 + i * 40) * (i % 2 ? 1 : 1.2), fy = y - a * (190 + i * 20) + a * a * 12;
    const fl = Math.sin(a * 26 + i) * 16;
    c.strokeStyle = "#4a2a52"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(fx - 20, fy - fl); c.quadraticCurveTo(fx - 8, fy - 8, fx, fy); c.quadraticCurveTo(fx + 8, fy - 8, fx + 20, fy - fl); c.stroke();
    c.fillStyle = "#4a2a52"; c.beginPath(); c.ellipse(fx, fy + 2, 9, 6, 0, 0, TAU); c.fill();
  } else drawSitBird(c, x, y, t, i);
  c.restore();
}
function drawSitBird(c: Ctx, x: number, y: number, t: number, i: number) {
  const hop = Math.max(0, Math.sin(t * 2.3 + i * 4)) > 0.95 ? -6 : 0;
  c.fillStyle = "#4a2a52"; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.ellipse(x, y - 14 + hop, 14, 11, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.arc(x + 12, y - 24 + hop + Math.sin(t * 3 + i) * 2, 7, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = "#f2a03a"; c.beginPath(); c.moveTo(x + 18, y - 25 + hop); c.lineTo(x + 28, y - 22 + hop); c.lineTo(x + 18, y - 21 + hop); c.fill();
  c.beginPath(); c.moveTo(x - 12, y - 12 + hop); c.lineTo(x - 28, y - 8 + hop + Math.sin(t * 4 + i) * 3); c.lineTo(x - 12, y - 18 + hop); c.fillStyle = "#4a2a52"; c.fill();
}

function shopfront(c: Ctx, x: number, w: number, col: string, t: number, i: number, kind: number) {
  const h = 560;
  rect(c, x, -h, w, h, col, true);
  rect(c, x + w * 0.8, -h + 2, w * 0.2 - 2, h - 4, sh(col, 0.28));
  rect(c, x - 6, -h - 22, w + 12, 26, sh(col, 0.4), true);
  // upper windows with curtains billowing in the wind
  for (let k = 0; k < 2; k++) {
    const wx = x + 36 + k * (w / 2 - 10), wy = -h + 60;
    rect(c, wx, wy, 70, 100, "#ffd98a", true);
    const bil = Math.sin(t * 1.7 + i + k) * 8 + 10 + Math.sin(t * 0.7 + k) * 6;
    c.fillStyle = k % 2 ? "#e0457b" : "#3aa8a0";
    c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 22, wy); c.quadraticCurveTo(wx + 30 + bil, wy + 50, wx + 18 + bil * 0.5, wy + 100); c.lineTo(wx, wy + 100); c.closePath(); c.fill(); c.stroke();
  }
  // shop opening
  const sx = x + 24, sw = w - 48, sy = -300;
  rect(c, sx, sy, sw, 300, "#3a2a3e", true);
  // inside: ceiling fan spinning + hanging bulb
  const fx = sx + sw / 2, fy = sy + 24;
  c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, sy); c.lineTo(fx, fy); c.stroke();
  const ang = t * 11 + i;
  c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(fx, fy, 56, 7, 0, 0, TAU); c.fill();
  c.strokeStyle = "#e7d8c0"; c.lineWidth = 6; c.beginPath(); c.moveTo(fx - 56 * Math.cos(ang), fy - 5 * Math.sin(ang)); c.lineTo(fx + 56 * Math.cos(ang), fy + 5 * Math.sin(ang)); c.stroke();
  const bulb = 0.8 + 0.2 * Math.sin(t * 30 + i * 3) * (hash(Math.floor(t * 2) + i) > 0.8 ? 1 : 0);
  c.fillStyle = `rgba(255,220,130,${bulb})`; c.beginPath(); c.arc(sx + 40, sy + 60 + Math.sin(t * 1.8 + i) * 3, 14, 0, TAU); c.fill();
  // shelves with goods
  for (let r = 0; r < 3; r++) for (let k = 0; k < Math.floor(sw / 32); k++) {
    c.fillStyle = ["#e0457b", "#f2c14e", "#3aa8a0", "#fff"][(k + r + i) % 4]; c.fillRect(sx + 12 + k * 32, sy + 90 + r * 62, 22, 34);
  }
  // rolling shutter (partially down on kind 1, bobbing slowly)
  if (kind === 1) {
    const down = 70 + Math.sin(t * 0.5 + i) * 60 + 60;
    c.fillStyle = "#a6a2b8"; c.fillRect(sx, sy, sw, down); c.strokeStyle = "#7a768f"; c.lineWidth = 3;
    for (let k = 0; k < down; k += 14) { c.beginPath(); c.moveTo(sx, sy + k); c.lineTo(sx + sw, sy + k); c.stroke(); }
    c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(sx, sy, sw, down);
  }
  // awning (flaps with wind)
  const fl = Math.sin(t * 2.2 + i) * 5;
  c.fillStyle = i % 2 ? "#e0457b" : "#f2a03a"; c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.moveTo(sx - 14, sy - 6); c.lineTo(sx + sw + 14, sy - 6); c.lineTo(sx + sw + 24, sy + 36 + fl); c.lineTo(sx - 24, sy + 36 + fl * 0.6); c.closePath(); c.fill(); c.stroke();
  for (let k = 0; k < sw / 30; k++) { c.fillStyle = "rgba(255,255,255,.55)"; c.fillRect(sx + k * 30 - 6, sy - 4, 14, 38 + fl * 0.8); }
  // swinging signboard (pendulum, hangs from two visible points)
  const swing = Math.sin(t * 1.9 + i * 2) * 0.12 + 0.05;
  c.save(); c.translate(x + w - 28, -h + 214); c.rotate(swing);
  c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, 26); c.moveTo(26, 0); c.lineTo(26, 26); c.stroke();
  rect(c, -36, 24, 72, 56, "#ffe27a", true); c.fillStyle = INK; c.font = "bold 24px 'Noto Sans Bengali','Nirmala UI',sans-serif"; c.textAlign = "center"; c.fillText(["চা", "মিষ্টি", "পান", "দই"][i % 4], 0, 60);
  c.restore();
  // laundry line
  if (i % 2 === 0) {
    const ly = -h + 190;
    c.strokeStyle = "#2a1c30"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 20, ly); c.quadraticCurveTo(x + w * 0.5, ly + 20, x + w + 20, ly); c.stroke();
    for (let k = 0; k < 4; k++) {
      const lx = x + 20 + k * (w / 4.5), sw2 = Math.sin(t * 2.4 + k + i) * 0.22 + 0.1;
      c.save(); c.translate(lx, ly + 8); c.rotate(sw2); c.fillStyle = ["#fff", "#6ad0ff", "#ff9bb5", "#ffe27a"][k]; c.strokeStyle = INK; c.lineWidth = 3;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(34, 0); c.lineTo(36, 54); c.quadraticCurveTo(18, 62 + Math.sin(t * 3 + k) * 3, 2, 54); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
  }
}

function cart(c: Ctx, t: number, wind: number) {
  const x = 560;
  // wheels
  c.strokeStyle = INK; c.lineWidth = 5;
  for (const wx of [x - 130, x + 130]) { c.fillStyle = "#4a3a48"; c.beginPath(); c.arc(wx, -48, 48, 0, TAU); c.fill(); c.stroke(); c.fillStyle = "#cfc3b8"; c.beginPath(); c.arc(wx, -48, 18, 0, TAU); c.fill(); c.stroke(); }
  rect(c, x - 180, -230, 360, 130, "#c4572f", true);
  rect(c, x + 80, -228, 98, 126, sh("#c4572f", 0.3));
  rect(c, x - 190, -250, 380, 26, "#8a4a32", true);
  // steamer stack
  for (let i = 0; i < 3; i++) { const yy = -250 - i * 44; rect(c, x - 80, yy - 40, 130, 40, i % 2 ? "#d8d4de" : "#e8e4ee", true); }
  rect(c, x - 90, -250 - 3 * 44 - 8, 150, 12, "#b7b0c4", true);
  // lid rattles
  const rat = Math.sin(t * 40) * 1.2;
  c.save(); c.translate(0, rat); rect(c, x - 70, -250 - 3 * 44 - 28, 110, 20, "#cfc8da", true); c.restore();
  // steam rises and is pushed by the wind
  for (let k = 0; k < 9; k++) {
    const ph = (t * 0.55 + k / 9) % 1;
    c.globalAlpha = (1 - ph) * 0.8; c.fillStyle = "#fff"; c.strokeStyle = "rgba(90,60,90,.35)"; c.lineWidth = 3;
    c.beginPath(); c.arc(x - 10 + Math.sin(ph * 9 + k) * 12 + ph * wind * 1.4, -420 - ph * 260, 16 + ph * 30, 0, TAU); c.fill(); c.stroke();
  }
  c.globalAlpha = 1;
  // signboard
  rect(c, x - 140, -420 - 72 - 40, 0, 0, "#000");
  c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 168, -250); c.lineTo(x - 168, -490); c.lineTo(x - 80, -490); c.stroke();
  const sw = Math.sin(t * 2.1) * 0.06;
  c.save(); c.translate(x - 150, -488); c.rotate(sw);
  c.beginPath(); c.moveTo(-8, 0); c.lineTo(-8, 18); c.moveTo(150, 0); c.lineTo(150, 18); c.stroke();
  rect(c, -20, 16, 190, 62, "#ffe27a", true); c.fillStyle = "#d6452f"; c.font = "900 36px 'Noto Sans Bengali','Nirmala UI',sans-serif"; c.textAlign = "center"; c.fillText("গরম মোমো", 75, 60);
  c.restore();
  // hanging bulb, swinging
  const bs = Math.sin(t * 1.7) * 0.15;
  c.save(); c.translate(x + 150, -500); c.rotate(bs); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 60); c.stroke();
  const fl = hash(Math.floor(t * 12)) > 0.93 ? 0.35 : 1;
  c.fillStyle = `rgba(255,222,120,${fl})`; c.beginPath(); c.arc(0, 72, 16, 0, TAU); c.fill(); c.stroke(); c.restore();
}

function tableSet(c: Ctx, t: number) {
  const tx = 1030;
  rect(c, tx, -168, 190, 16, "#9b6a45", true);
  c.strokeStyle = INK; c.lineWidth = 5; c.fillStyle = "#7a4e32";
  for (const lx of [tx + 12, tx + 168]) { c.fillRect(lx, -152, 12, 152); c.strokeRect(lx, -152, 12, 152); }
  // stool (rests on the ground)
  rect(c, 940, -88, 70, 14, "#c89b6a", true); c.fillStyle = "#a07848"; c.fillRect(950, -74, 8, 74); c.fillRect(992, -74, 8, 74); c.strokeRect(950, -74, 8, 74); c.strokeRect(992, -74, 8, 74);
  // plate on table
  if (t >= EV.plateDown) {
    const kn = t >= EV.plateKnock ? Math.min(1, (t - EV.plateKnock) * 3) : 0;
    c.save(); c.translate(1100 + kn * 30, -170 + kn * 8); c.rotate(kn * 0.35);
    fillShape(c, (q) => q.ellipse(0, 0, 58, 11, 0, 0, TAU), "#f1f5f9", true, 4);
    for (let i = 0; i < 4; i++) { if (t >= 6.1 && i === 0) continue; fillShape(c, (q) => { q.ellipse(-26 + i * 20, -9, 14, 10, 0, 0, TAU); }, "#fbf6ea", true, 3); }
    c.restore();
  }
}

function dog(c: Ctx, x: number, y: number, dir: number, t: number, moving: boolean) {
  const ph = moving ? t * 11 : 0;
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.strokeStyle = INK; c.lineWidth = 4; c.fillStyle = "#c08a52";
  const leg = (lx: number, a: number, far: boolean) => { c.fillStyle = far ? "#9a6a3a" : "#c08a52"; c.save(); c.translate(lx, -42); c.rotate(Math.sin(a) * 0.6); c.beginPath(); c.roundRect(-6, 0, 12, 42, 5); c.fill(); c.stroke(); c.restore(); };
  leg(-30, ph + Math.PI, true); leg(30, ph, true);
  c.fillStyle = "#c08a52"; c.beginPath(); c.ellipse(0, -56, 50, 26, 0, 0, TAU); c.fill(); c.stroke();
  leg(-30, ph, false); leg(30, ph + Math.PI, false);
  c.beginPath(); c.arc(54, -74 + Math.sin(ph * 2) * (moving ? 2 : 0), 20, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = "#9a6a3a"; c.beginPath(); c.ellipse(46, -88 + Math.sin(t * 3) * 2, 8, 16, 0.3, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(60, -78, 3.5, 0, TAU); c.fill(); c.beginPath(); c.arc(74, -72, 4, 0, TAU); c.fill();
  c.strokeStyle = "#c08a52"; c.lineWidth = 8; c.beginPath(); c.moveTo(-48, -62); c.quadraticCurveTo(-70, -80 + Math.sin(t * 14) * 12, -72, -96 + Math.sin(t * 14) * 14); c.stroke();
  c.restore();
}

function rickshaw(c: Ctx, x: number, y: number, dir: number, t: number, speed: number) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  const wheelA = (x * dir) / 52 * (dir > 0 ? 1 : -1);
  void speed;
  const wheel = (wx: number, r: number) => {
    c.save(); c.translate(wx, -r); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
    c.lineWidth = 2.5; for (let i = 0; i < 8; i++) { const a = wheelA + (i * TAU) / 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.stroke(); } c.restore();
  };
  wheel(-70, 54); wheel(-170, 40); wheel(100, 54);
  // hood + seat
  c.fillStyle = "#e0457b"; c.strokeStyle = INK; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-190, -150); c.quadraticCurveTo(-170, -300, -60, -290); c.lineTo(-40, -150); c.closePath(); c.fill(); c.stroke();
  rect(c, -190, -110, 150, 34, "#3aa8a0", true);
  rect(c, -40, -134, 130, 18, "#6b4a2b", true);
  // puller pedals (cycles)
  const pa = t * 7;
  c.fillStyle = "#e9a23b"; c.beginPath(); c.arc(40, -230, 22, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = "#2a8bd8"; c.fillRect(24, -208, 34, 70); c.strokeRect(24, -208, 34, 70);
  c.strokeStyle = "#2a8bd8"; c.lineWidth = 16; c.lineCap = "round";
  c.beginPath(); c.moveTo(40, -142); c.lineTo(52 + Math.cos(pa) * 18, -100 + Math.sin(pa) * 16); c.stroke();
  c.beginPath(); c.moveTo(40, -142); c.lineTo(52 + Math.cos(pa + Math.PI) * 18, -100 + Math.sin(pa + Math.PI) * 16); c.stroke();
  // bell dings
  if (Math.sin(t * 5) > 0.97) { c.fillStyle = "#ffe27a"; c.font = "bold 28px sans-serif"; c.fillText("ting!", 70, -270); }
  c.restore();
}

function brothel(c: Ctx, t: number, doorAng: number) {
  const x0 = 3500, w = 800, h = 800;
  const col = "#d8588f";
  rect(c, x0, -h, w, h, col, true);
  rect(c, x0 + w * 0.82, -h + 2, w * 0.18 - 2, h - 4, sh(col, 0.3));
  rect(c, x0 - 10, -h - 28, w + 20, 32, sh(col, 0.45), true);
  // windows with figures behind curtains and warm light
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
    const wx = x0 + 50 + k * 175, wy = -h + 70 + r * 220;
    rect(c, wx, wy, 120, 150, "#ffcf7a", true);
    const pass = ((t * 0.18 + k * 0.31 + r * 0.17) % 1);
    if (hash(k * 7 + r * 3) > 0.35) { c.fillStyle = "rgba(60,20,60,.65)"; c.beginPath(); c.arc(wx + 20 + pass * 80, wy + 70, 18, 0, TAU); c.fill(); c.fillRect(wx + 4 + pass * 80, wy + 90, 32, 60); }
    const bil = Math.sin(t * 1.6 + k + r) * 9 + 14;
    c.fillStyle = "#7a2a6a"; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx + 40, wy); c.quadraticCurveTo(wx + 50 + bil, wy + 70, wx + 34 + bil * 0.4, wy + 150); c.lineTo(wx, wy + 150); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(wx + 120, wy); c.lineTo(wx + 84, wy); c.quadraticCurveTo(wx + 76 - bil, wy + 70, wx + 90 - bil * 0.4, wy + 150); c.lineTo(wx + 120, wy + 150); c.closePath(); c.fill(); c.stroke();
  }
  // neon sign (flickers)
  const fl = hash(Math.floor(t * 14)) > 0.9 ? 0.25 : 1;
  const sy = -h + 480;
  rect(c, x0 + 160, sy, 480, 100, "#2a1030", true);
  c.save(); c.shadowColor = "#ff4fb0"; c.shadowBlur = 26 * fl; c.globalAlpha = 0.4 + fl * 0.6;
  c.fillStyle = "#ff8fd0"; c.font = "900 64px 'Noto Sans Bengali','Nirmala UI','Vrinda',sans-serif"; c.textAlign = "center"; c.fillText("গোলাপি মহল", x0 + 400, sy + 72); c.restore();
  c.fillStyle = Math.sin(t * 5) > -0.2 ? "#ff3b3b" : "#7a1a2a"; c.beginPath(); c.arc(x0 + 700, sy + 50, 36, 0, TAU); c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
  c.fillStyle = "#fff"; c.font = "bold 30px sans-serif"; c.fillText("18+", x0 + 700, sy + 60);
  // door frame + door (hinged on the left, swings with momentum)
  const dx = x0 + 245, dw = 110, dh = 300;
  rect(c, dx - 14, -dh - 14, dw + 28, dh + 14, "#2a1030", true);
  c.fillStyle = "#ffb86b"; c.fillRect(dx, -dh, dw, dh); // warm light spills from inside
  c.fillStyle = "#7a2a6a"; for (let k = 0; k < 7; k++) c.fillRect(dx + 4 + k * 15, -dh, 4, 20 + hash(k) * 40);
  const sx = Math.cos(doorAng);
  c.save(); c.translate(dx, 0); c.scale(Math.max(0.12, sx), 1);
  rect(c, 0, -dh, dw, dh, "#6b3a2b", true); rect(c, 14, -dh + 24, dw - 28, 100, "#85503a", true); rect(c, 14, -dh + 160, dw - 28, 110, "#85503a", true);
  c.fillStyle = "#ffe27a"; c.beginPath(); c.arc(dw - 16, -dh * 0.45, 7, 0, TAU); c.fill(); c.restore();
  // light spill on the ground (cel wedge) when open
  if (doorAng > 0.05) { c.fillStyle = `rgba(255,190,110,${Math.min(0.5, doorAng * 0.4)})`; c.beginPath(); c.moveTo(dx, 0); c.lineTo(dx + dw, 0); c.lineTo(dx + dw + 160, 90); c.lineTo(dx - 60, 90); c.closePath(); c.fill(); }
  // neon glow wash on ground
  c.fillStyle = `rgba(255,79,176,${0.12 * fl})`; c.beginPath(); c.ellipse(x0 + 400, 40, 420, 36, 0, 0, TAU); c.fill();
}

export function doorAngle(t: number) {
  const a = EV.brothelDoor;
  if (t < a) return 0;
  if (t < a + 0.3) return 1.25 * smooth((t - a) / 0.3);
  if (t < a + 0.55) return 1.25;
  if (t < a + 1.05) { const u = (t - a - 0.55) / 0.5; return 1.25 * Math.pow(1 - u, 2) * (1 + 0.3 * Math.cos(u * 14)) * 0.9 + 0.05 * Math.sin(u * 20) * (1 - u); }
  if (t < a + 1.15) return 0;
  const b = a + 1.15; // goons shove it open and it stays open
  return 1.3 * smooth((t - b) / 0.3);
}
export function roomDoorAngle(t: number) {
  const a = EV.roomDoor;
  if (t < a) return 0;
  const u = t - a;
  return 1.35 * (1 - Math.exp(-u * 12) * Math.cos(u * 18) * 0.9);
}

function streetBack(c: Ctx, t: number, cam: Cam, S: number) {
  skyStreet(c, t, cam, S);
  farCity(c, t, cam, S);
  // mid skyline: large trees far away (parallax 0.55)
  camXform(c, cam, S, 0.55);
  for (let i = 0; i < 9; i++) tree(c, -200 + i * 520 + hash(i) * 120, t + i, 0.55);
  // action layer
  camXform(c, cam, S, 1);
  // back wall near cart + shop fronts
  rect(c, -400, -560, 2000, 560, "#e8b58a", true);
  rect(c, -400, -560, 2000, 60, "#cf9068");
  c.fillStyle = "rgba(120,60,50,.18)"; for (let i = 0; i < 40; i++) c.fillRect(-400 + i * 50, -500, 3, 500);
  // posters on wall (one flaps in the wind)
  [[140, "#ffd23f"], [860, "#6ad0ff"], [1320, "#ff9bb5"]].forEach(([px, col], i) => {
    c.save(); c.translate(px as number, -420); c.rotate(Math.sin(t * 2 + i) * 0.03); rect(c, 0, 0, 120, 160, col as string, true); c.fillStyle = INK; c.fillRect(14, 20, 92, 10); c.fillRect(14, 44, 70, 8); c.restore();
  });
  shopfront(c, 1700, 340, "#f2a03a", t, 0, 0);
  shopfront(c, 2040, 330, "#5fb7c9", t, 1, 1);
  shopfront(c, 2370, 340, "#b78ad8", t, 2, 0);
  shopfront(c, 2710, 340, "#8ed07a", t, 3, 1);
  shopfront(c, 3050, 450, "#f28aa0", t, 4, 0);
  brothel(c, t, doorAngle(t));
  // ground
  const gy = 0;
  rect(c, -600, gy, 5600, 70, "#f0cfa4");
  rect(c, -600, gy + 70, 5600, 900, "#c9a07a");
  c.fillStyle = "#b58a68"; c.fillRect(-600, gy + 70, 5600, 8);
  c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(-600, gy); c.lineTo(5000, gy); c.moveTo(-600, gy + 70); c.lineTo(5000, gy + 70); c.stroke();
  c.fillStyle = "#f4e7c9"; for (let i = -3; i < 40; i++) c.fillRect(i * 170, gy + 330, 90, 10);
  // puddle with moving reflection shimmer
  c.fillStyle = "rgba(160,200,230,.55)"; c.beginPath(); c.ellipse(1450, gy + 160, 170, 22, 0, 0, TAU); c.fill();
  c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 3; for (let i = 0; i < 3; i++) { const ph = (t * 0.6 + i / 3) % 1; c.beginPath(); c.ellipse(1450 + (i - 1) * 50, gy + 160, 18 + ph * 40, 4 + ph * 8, 0, 0, TAU); c.globalAlpha = 1 - ph; c.stroke(); c.globalAlpha = 1; }
  // poles + wires, trees, parked stuff
  pole(c, 1500, t, 2550); pole(c, 2550, t, 3550); pole(c, 3550, t);
  for (let i = 0; i < 4; i++) birdOnWire(c, 1440 + i * 38, -690 + 3, t, i, EV.birdsScare);
  tree(c, 1650, t, 1.0);
  tree(c, 3020, t + 3, 1.15);
  cart(c, t, SCENES.street.wind);
  tableSet(c, t);
  // cat on the wall
  const catT = Math.sin(t * 1.1);
  c.save(); c.translate(260, -560); c.fillStyle = "#555"; c.strokeStyle = INK; c.lineWidth = 4;
  c.beginPath(); c.ellipse(0, -22, 38, 22, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(34, -40, 17, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(24, -54); c.lineTo(28, -72); c.lineTo(38, -56); c.fill(); c.beginPath(); c.moveTo(38, -56); c.lineTo(46, -70); c.lineTo(48, -52); c.fill();
  c.strokeStyle = "#555"; c.lineWidth = 8; c.beginPath(); c.moveTo(-36, -18); c.quadraticCurveTo(-70, -30 + catT * 14, -66, -62 + catT * 22); c.stroke(); c.restore();
  // dogs roam
  const dx = ((t * 70) % 2600) + 1700;
  dog(c, 3200 - ((t * 85 + 400) % 2400), 40, -1, t, true);
  dog(c, dx > 3600 ? dx - 2600 : dx, 6 + 40, 1, t + 3, true);
  // basket of tomatoes (obstacle in the chase)
  const bx = 2300;
  const hitT = 33.28;
  const kn = t > hitT ? Math.min(1, (t - hitT) * 2.2) : 0;
  c.save(); c.translate(bx + kn * 130, 0); c.rotate(kn * 1.1);
  c.fillStyle = "#c8975a"; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(-60, -80); c.lineTo(60, -80); c.lineTo(46, 0); c.lineTo(-46, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = "#8a6238"; c.lineWidth = 3; for (let k = -2; k < 3; k++) { c.beginPath(); c.moveTo(k * 22, -80); c.lineTo(k * 18, 0); c.stroke(); }
  if (t < hitT) for (let k = 0; k < 5; k++) { c.fillStyle = "#e53935"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(-40 + k * 20, -88 - (k % 2) * 8, 15, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}

function streetFront(c: Ctx, t: number, cam: Cam, S: number) {
  // rickshaw lane in front of the sidewalk
  camXform(c, cam, S, 1);
  const rx = 4200 - ((t * 210 + 2400) % 5200);
  rickshaw(c, rx, 330, -1, t, 210);
  const rx2 = -400 + ((t * 170 + 1200) % 5200);
  rickshaw(c, rx2, 400, 1, t + 2, 170);
  // foreground layer: lamp-post & hanging wires & leaves (moves fastest)
  camXform(c, cam, S, 1.45);
  const post = (x: number) => { c.fillStyle = "#3b2d45"; c.strokeStyle = INK; c.lineWidth = 6; c.fillRect(x - 14, -1500, 28, 1900); c.strokeRect(x - 14, -1500, 28, 1900); c.fillStyle = "rgba(0,0,0,.0)"; };
  post(2100); post(3300); post(4100);
  c.globalAlpha = 0.9;
  for (let i = 0; i < 6; i++) {
    const lx = ((i * 700 + t * 36 + cam.x * 0.2) % 4200) - 800, ly = -1050 + hash(i) * 500 + (t * 40 + i * 120) % 700;
    c.save(); c.translate(lx, ly); c.rotate(t * 1.2 + i); c.fillStyle = "#79c05a"; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 22, 10, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
  }
  c.globalAlpha = 1;
  // warm sun-dust motes (atmosphere)
  camXform(c, cam, S, 1.2);
  for (let i = 0; i < 18; i++) { const mx = ((i * 331 + t * 22) % 3600) - 300, my = -900 + hash(i * 2) * 900 + Math.sin(t + i) * 12; c.fillStyle = "rgba(255,240,190,.55)"; c.beginPath(); c.arc(mx, my, 3 + hash(i) * 3, 0, TAU); c.fill(); }
}

/* ======================= ROOM ======================= */
function roomBack(c: Ctx, t: number, cam: Cam, S: number) {
  camXform(c, cam, S, 0.85);
  rect(c, -900, -1600, 3400, 1700, "#2f8397");
  // wall stripes (cel)
  for (let i = -10; i < 40; i++) rect(c, i * 80, -1600, 40, 1250, "#378fa4");
  rect(c, -900, -360, 3400, 360, "#a8325f"); // wainscot
  c.fillStyle = "#8a2750"; c.fillRect(-900, -360, 3400, 14);
  rect(c, -900, -780, 3400, 30, "#f2c14e");
  camXform(c, cam, S, 1);
  // floor
  rect(c, -900, 0, 3400, 800, "#a06b4a"); c.strokeStyle = "#7a4a34"; c.lineWidth = 4;
  for (let i = -10; i < 40; i++) { c.beginPath(); c.moveTo(i * 150, 0); c.lineTo(i * 150 - 90, 800); c.stroke(); }
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-900, 0); c.lineTo(2500, 0); c.stroke();
  // pink neon bleeding from the street window
  const fl = hash(Math.floor(t * 10)) > 0.9 ? 0.5 : 1;
  // window (left)
  rect(c, 80, -700, 190, 280, "#251a45", true);
  c.fillStyle = `rgba(255,79,176,${0.5 * fl})`; c.fillRect(86, -694, 178, 268);
  c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(175, -700); c.lineTo(175, -420); c.moveTo(80, -560); c.lineTo(270, -560); c.stroke();
  // curtain billowing with the fan
  const bil = Math.sin(t * 2.2) * 14 + 22;
  c.fillStyle = "#f2c14e"; c.beginPath(); c.moveTo(60, -720); c.lineTo(150, -720); c.quadraticCurveTo(130 + bil, -560, 150 + bil * 0.5, -400); c.lineTo(60, -400); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(290, -720); c.lineTo(205, -720); c.quadraticCurveTo(216 - bil, -560, 200 - bil * 0.5, -400); c.lineTo(290, -400); c.closePath(); c.fill(); c.stroke();
  // bed
  const sag = (t > 36 && t < 57) ? 5 : 0;
  rect(c, 110, -110, 420, 110, "#6b3a2b", true);
  rect(c, 80, -330, 40, 330, "#5a2f23", true);
  rect(c, 120, -160 + sag, 400, 56, "#f4efe6", true); rect(c, 120, -122 + sag, 400, 18, "#d9d3c6");
  rect(c, 140, -204 + sag, 120, 46, "#ffb7c9", true);
  c.fillStyle = "#e0457b"; c.fillRect(300, -160 + sag, 200, 40); c.strokeRect(300, -160 + sag, 200, 40);
  // clock with ticking second hand
  c.save(); c.translate(760, -640); c.fillStyle = "#fff6dc"; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.fill(); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(t * 0.01) * 28, -Math.cos(t * 0.01) * 28); c.stroke();
  c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(t * 0.12) * 40, -Math.cos(t * 0.12) * 40); c.stroke();
  c.strokeStyle = "#e0262d"; c.lineWidth = 2.5; const tk = Math.floor(t) * (TAU / 60); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(tk) * 46, -Math.cos(tk) * 46); c.stroke(); c.restore();
  // hanging picture (swings after the door slam)
  const since = t - EV.roomDoor;
  const pa = since > 0 ? Math.exp(-since * 0.9) * Math.sin(since * 7) * 0.35 : 0;
  c.save(); c.translate(960, -720); c.rotate(pa); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(-40, 50); c.moveTo(0, 0); c.lineTo(40, 50); c.stroke();
  rect(c, -60, 46, 120, 150, "#f2c14e", true); rect(c, -46, 60, 92, 122, "#6ad0ff"); c.fillStyle = "#ffe27a"; c.beginPath(); c.arc(0, 100, 20, 0, TAU); c.fill(); c.restore();
  // lizard crawling on the wall
  const lz = 1100 - ((t * 22) % 700);
  c.save(); c.translate(lz, -560); c.fillStyle = "#9bbf6a"; c.strokeStyle = INK; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, 0, 24, 8, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(-26, 0, 8, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(24, 0); c.quadraticCurveTo(48, Math.sin(t * 6) * 8, 62, Math.sin(t * 6) * 12); c.stroke();
  for (const [lx, ly] of [[-10, -8], [-10, 8], [10, -8], [10, 8]]) { c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + Math.sin(t * 9 + lx) * 5, ly + (ly > 0 ? 9 : -9)); c.stroke(); }
  c.restore();
  // ceiling fan, wobbling & spinning; table-lamp style hanging bulb swinging in its wind
  const fx = 640, fy = -760;
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(fx, -1000); c.lineTo(fx, fy); c.stroke();
  c.fillStyle = "#e8e0d0"; c.beginPath(); c.ellipse(fx, fy, 24, 14, 0, 0, TAU); c.fill(); c.stroke();
  const wob = Math.sin(t * 5) * 2;
  const ang = t * 18;
  c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.ellipse(fx + wob, fy + 10, 170, 14, 0, 0, TAU); c.fill();
  c.strokeStyle = "#f4e7c9"; c.lineWidth = 14; c.lineCap = "round";
  for (let k = 0; k < 3; k++) { const a = ang + (k * TAU) / 3; c.beginPath(); c.moveTo(fx + wob, fy + 10); c.lineTo(fx + wob + Math.cos(a) * 160, fy + 10 + Math.sin(a) * 12); c.stroke(); }
  // bulb
  const bs = Math.sin(t * 1.5) * 0.12 + Math.sin(t * 5.1) * 0.02;
  c.save(); c.translate(430, -1000); c.rotate(bs); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 250); c.stroke();
  const fk = hash(Math.floor(t * 9)) > 0.96 ? 0.5 : 1;
  c.fillStyle = `rgba(255,236,150,${fk})`; c.beginPath(); c.arc(0, 268, 22, 0, TAU); c.fill(); c.stroke();
  // light cone: one flat cel wedge
  c.fillStyle = `rgba(255,236,170,${0.16 * fk})`; c.beginPath(); c.moveTo(-14, 284); c.lineTo(14, 284); c.lineTo(520, 1000); c.lineTo(-520, 1000); c.closePath(); c.fill();
  c.restore();
  // moth circling the bulb
  const ma = t * 4.2; const mx = 430 + Math.sin(bs) * 250 + Math.cos(ma) * 54, my = -732 + Math.sin(ma * 1.3) * 30;
  c.fillStyle = "#d9c9a8"; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(mx, my, 8 + Math.sin(t * 40) * 3, 5, 0, 0, TAU); c.fill(); c.stroke();
  // door on the right wall
  const dx = 1240, dh = 560, ang2 = roomDoorAngle(t);
  rect(c, dx - 20, -dh - 20, 220, dh + 20, "#3a2030", true);
  const open = smooth(ang2 / 1.3);
  c.fillStyle = `rgb(${Math.round(lerp(90, 255, open))},${Math.round(lerp(50, 190, open))},${Math.round(lerp(60, 110, open))})`; c.fillRect(dx, -dh, 180, dh);
  c.save(); c.translate(dx + 180, 0); c.scale(-Math.max(0.1, Math.cos(ang2)), 1);
  rect(c, 0, -dh, 180, dh, "#7a4a32", true); rect(c, 22, -dh + 40, 136, 200, "#8e5a3e", true); rect(c, 22, -dh + 280, 136, 220, "#8e5a3e", true);
  c.fillStyle = "#ffe27a"; c.beginPath(); c.arc(30, -dh * 0.45, 9, 0, TAU); c.fill(); c.restore();
  // wall fan: oscillating table fan on a stool at the far left
  const fa = Math.sin(t * 0.8) * 0.5;
  c.save(); c.translate(1010, -300); c.strokeStyle = INK; c.lineWidth = 5; c.fillStyle = "#8ad0e8";
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 300); c.stroke(); c.rotate(fa * 0.4); c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = "#fff"; c.lineWidth = 8; const bl = t * 30; c.beginPath(); c.moveTo(-Math.cos(bl) * 40, -Math.sin(bl) * 40); c.lineTo(Math.cos(bl) * 40, Math.sin(bl) * 40); c.stroke(); c.restore();
}
function roomFront(c: Ctx, t: number, cam: Cam, S: number) {
  camXform(c, cam, S, 1.25);
  // potted plant at the left foreground, fronds sway
  c.save(); c.translate(-250, 40);
  c.fillStyle = "#c4572f"; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-60, -150); c.lineTo(60, -150); c.lineTo(44, 60); c.lineTo(-44, 60); c.closePath(); c.fill(); c.stroke();
  for (let i = 0; i < 6; i++) { const a = -1.2 + i * 0.48 + Math.sin(t * 1.6 + i) * 0.08; c.save(); c.translate(0, -150); c.rotate(a); c.fillStyle = "#3f9d4e"; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(30, -120, 0, -240); c.quadraticCurveTo(-30, -120, 0, 0); c.fill(); c.stroke(); c.restore(); }
  c.restore();
  // drifting dust in the lamp light
  camXform(c, cam, S, 1.1);
  for (let i = 0; i < 14; i++) { const mx = 300 + ((i * 211 + t * 14) % 700), my = -700 + hash(i) * 600 + Math.sin(t * 0.8 + i) * 14; c.fillStyle = "rgba(255,245,200,.5)"; c.beginPath(); c.arc(mx, my, 2.5 + hash(i + 3) * 2, 0, TAU); c.fill(); }
}

/* ======================= STUDIO / SHEET ======================= */
function studioBack(c: Ctx, t: number, cam: Cam, S: number) {
  camXform(c, cam, S, 0);
  const g = c.createLinearGradient(0, -1800, 0, 600);
  g.addColorStop(0, "#5aa9e6"); g.addColorStop(1, "#d6efff");
  c.fillStyle = g; c.fillRect(-4000, -2400, 9000, 3600);
  camXform(c, cam, S, 0.2);
  c.fillStyle = "#8ccaa8"; for (let i = -3; i < 14; i++) { c.beginPath(); c.moveTo(i * 500, -150); c.lineTo(i * 500 + 250, -520 - hash(i) * 260); c.lineTo(i * 500 + 500, -150); c.fill(); }
  camXform(c, cam, S, 0.5);
  for (let i = -4; i < 18; i++) { c.fillStyle = "#5fb37c"; c.beginPath(); c.arc(i * 300, -240 - 30 * Math.sin(i), 70, 0, TAU); c.fill(); c.fillStyle = "#7a5a46"; c.fillRect(i * 300 - 6, -170, 12, 170); }
  // clouds & birds for living background
  camXform(c, cam, S, 0.08);
  for (let i = 0; i < 6; i++) { const x = ((i * 600 + t * 12) % 4200) - 800; c.fillStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.ellipse(x, -1000 - i * 60, 160, 36, 0, 0, TAU); c.fill(); }
  camXform(c, cam, S, 1);
  rect(c, -3000, 0, 12000, 900, "#e8d5a8");
  rect(c, -3000, 0, 12000, 10, "#fff2c8");
  c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(-3000, 0); c.lineTo(9000, 0); c.stroke();
  for (let i = -6; i < 40; i++) { c.fillStyle = "#fff6dc"; c.fillRect(i * 200 - 3, 0, 6, 26); c.fillStyle = INK; c.font = "bold 22px sans-serif"; c.textAlign = "center"; c.fillText(String(i * 200), i * 200, 56); }
  // rolling props to test collisions/gravity: crate (heavy) and ball (light)
  c.fillStyle = "#c8975a"; c.strokeStyle = INK; c.lineWidth = 5; c.fillRect(1550, -110, 110, 110); c.strokeRect(1550, -110, 110, 110);
}
function sheetBack(c: Ctx, cam: Cam, S: number) {
  screenXform(c, S);
  c.fillStyle = "#f7ecd6"; c.fillRect(0, 0, 1080, 1920);
  c.fillStyle = "rgba(180,120,90,.12)"; for (let y = 0; y < 1920; y += 60) for (let x = (y / 60) % 2 ? 30 : 0; x < 1080; x += 60) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); }
  void cam;
}

export function drawWorld(c: Ctx, id: SceneId, layer: "back" | "front", t: number, cam: Cam, S: number) {
  c.save();
  if (layer === "back") {
    if (id === "street") streetBack(c, t, cam, S);
    else if (id === "room") roomBack(c, t, cam, S);
    else if (id === "studio") studioBack(c, t, cam, S);
    else sheetBack(c, cam, S);
  } else {
    if (id === "street") streetFront(c, t, cam, S);
    else if (id === "room") roomFront(c, t, cam, S);
  }
  c.restore();
  void clamp; void noise1; void blob; void rrect;
}
