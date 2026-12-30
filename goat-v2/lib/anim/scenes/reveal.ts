import { clamp, keys, pendulum, rnd, sstep, prog, fract, eBack, eOut, lerp } from "../math";
import { OUT, P, track, STAND_HY, type Ctx, type Light, type Pose } from "../person";
import { faceTrack, faceFrom, visemeTrack } from "../face";
import { drawGoat, goatTrack } from "../goat";
import { MOTIUR, YOUNG_MOTIUR, KAKU, DADI, KID_IFAT, IFAT, CONDUCTOR, extra } from "../cast";
import { W, H, bands, txt, rr, circ, fan, steam, phone, crowd, lightPool, type Cam } from "../world";
import type { SceneDef } from "../engine";
import { person, vo, steps } from "./common";

const LT: Light = { dir: 1, len: 0.55 };
const FONTS = "'Noto Sans Bengali','Hind Siliguri','Nirmala UI',sans-serif";

/* ═════════ TV studio ═════════ */
function studioBg(c: Ctx, t: number) {
  bands(c, 0, 1500, ["#15204a", "#1b2a5e", "#22346e", "#2a3f80"]);
  // animated LED wall
  for (let i = 0; i < 4; i++) {
    const x = 40 + i * 255;
    rr(c, x, 330, 235, 420, 14, "#0e1530", OUT, 6);
    c.save(); c.beginPath(); c.roundRect(x + 8, 338, 219, 404, 8); c.clip();
    for (let j = 0; j < 9; j++) { c.fillStyle = `hsl(${215 + 28 * Math.sin(t * 0.7 + i * 1.3 + j * 0.35)},62%,${38 + 12 * Math.sin(t * 1.6 + j + i)}%)`; c.fillRect(x + 8, 338 + j * 46, 219, 46); }
    c.restore();
  }
  // breaking news bar with scrolling ticker
  rr(c, 0, 130, W, 86, 0, "#c4101b", OUT, 6);
  txt(c, "ব্রেকিং নিউজ", 190, 173, 52, "#fff", { weight: 900 });
  c.save(); c.beginPath(); c.rect(380, 134, 700, 78); c.clip();
  const tk = "বিশেষ সংবাদ সম্মেলন · অভিযোগ তদন্তাধীন · নাট্যরূপায়িত স্যাটায়ার · ";
  txt(c, tk + tk, 380 - ((t * 140) % 900), 173, 40, "#fff6c4", { align: "left", weight: 800 });
  c.restore();
  bands(c, 1500, 1920, ["#0d1430", "#0a1028"]);
  c.fillStyle = "rgba(120,170,255,0.12)"; for (let i = 0; i < 6; i++) c.fillRect(((i * 220 + t * 30) % 1400) - 200, 1510, 120, 400);
}
function micCluster(c: Ctx, t: number, k: number, fx: number, fy: number) {
  const mics: { sx: number; sy: number; ex: number; ey: number; col: string; id: string }[] = [
    { sx: -380, sy: 760, ex: -112, ey: 18, col: "#e63946", id: "১" }, { sx: -420, sy: 1000, ex: -150, ey: 100, col: "#2a9d8f", id: "৭" },
    { sx: 1500, sy: 800, ex: 120, ey: 10, col: "#ffbe0b", id: "৯" }, { sx: 1500, sy: 1040, ex: 150, ey: 96, col: "#3a86ff", id: "৩" },
    { sx: -380, sy: 1300, ex: -82, ey: 150, col: "#8338ec", id: "৫" }, { sx: 1500, sy: 1300, ex: 84, ey: 138, col: "#ff5d8f", id: "২" },
    { sx: 540, sy: 1950, ex: 20, ey: 168, col: "#06d6a0", id: "৪" },
 ];
  mics.forEach((m, i) => {
    const e = sstep(clamp(k * 1.05 - i * 0.03));
    const jit = Math.sin(t * 5 + i) * 3;
    const x = lerp(m.sx, fx + m.ex, e) + jit, y = lerp(m.sy, fy + m.ey, e) + Math.cos(t * 4 + i) * 3;
    const a = Math.atan2(y - m.sy, x - m.sx);
    c.save(); c.translate(x, y); c.rotate(a);
    c.strokeStyle = OUT; c.lineWidth = 30; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 0); c.lineTo(-1800, 0); c.stroke();
    c.strokeStyle = "#2a2a35"; c.lineWidth = 18; c.stroke();
    circ(c, 0, 0, 34, m.col, 6); circ(c, 0, 0, 16, "rgba(0,0,0,0.25)", 0);
    c.restore();
  });
}
function flashFx(c: Ctx, t: number, times: number[]) {
  let a = 0; for (const f of times) { const d = t - f; if (d >= 0 && d < 0.12) a = Math.max(a, 0.4 * (1 - d / 0.12)); }
  if (a > 0) { c.fillStyle = `rgba(255,255,255,${a})`; c.fillRect(-600, -400, W + 1200, 2800); }
}
function fly(c: Ctx, t: number, tEnd: number, land: [number, number]) {
  const d = Math.min(t, tEnd);
  let x: number, y: number;
  if (t < tEnd - 0.5) { x = 540 + Math.sin(d * 3.1) * 230 + Math.sin(d * 7) * 20; y = 900 + Math.sin(d * 4.3) * 110 + Math.cos(d * 9) * 12; }
  else { const k = sstep((t - (tEnd - 0.5)) / 0.5); const sx = 540 + Math.sin((tEnd - 0.5) * 3.1) * 230, sy = 900 + Math.sin((tEnd - 0.5) * 4.3) * 110; x = lerp(sx, land[0], k); y = lerp(sy, land[1], k); }
  const flap = t < tEnd ? Math.sin(t * 90) : 0;
  c.fillStyle = "rgba(200,230,255,0.7)"; c.strokeStyle = OUT; c.lineWidth = 2;
  c.beginPath(); c.ellipse(x - 5, y - 8, 9, 4 + Math.abs(flap) * 4, -0.5, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(x + 5, y - 8, 9, 4 + Math.abs(flap) * 4, 0.5, 0, 7); c.fill(); c.stroke();
  circ(c, x, y, 7, "#111", 2);
}
function podium(c: Ctx) {
  rr(c, 300, 1380, 480, 560, 24, "#2f4e9a", OUT, 8);
  rr(c, 280, 1360, 520, 44, 12, "#3b62c0", OUT, 7);
  c.fillStyle = "#ffe03a"; c.fillRect(330, 1460, 420, 12); c.fillStyle = "#fff"; c.fillRect(330, 1490, 420, 8);
  txt(c, "সংবাদ সম্মেলন", 540, 1560, 44, "#fff", { weight: 900 });
}
const mPose = (t: number, stop: number): Pose => track(t, [
  [0, { hRw: 1, hRx: 82, hRy: -205, hLw: 1, hLx: 74, hLy: -205, lean: 0.03, neck: 0.0, yaw: 0.25, byaw: 0.35 }],
  [stop, { hRw: 1, hRx: 82, hRy: -205, hLw: 1, hLx: 74, hLy: -205, lean: 0.03, yaw: 0.25, byaw: 0.35 }],
  [stop + 0.4, { hRw: 1, hRx: 125, hRy: -420, hLw: 1, hLx: 74, hLy: -205, lean: -0.05, neck: -0.07, yaw: 0.2, byaw: 0.35 }],
  [stop + 4, { hRw: 1, hRx: 125, hRy: -420 + Math.sin(t * 10) * 3, hLw: 1, hLx: 74, hLy: -205, lean: -0.07, neck: -0.09, yaw: 0.2, byaw: 0.35 }],
]);

const A_DUR = 3.2;
function renderStudioA(c: Ctx, t: number) {
  studioBg(c, t);
  person(c, MOTIUR, {
    x: 540, gy: 1500, facing: 1, t, seed: 3, scale: 1.12, light: LT, pose: (u) => mPose(u, 99),
    face: (u) => faceTrack(u, [[0, "stern"], [1.4, "clench", 1.0, 0.5], [2.6, "clench", 0.8, 0.8]]),
  });
  podium(c);
  micCluster(c, t, sstep(t / 3.4) * 0.92, 570, 985);
  flashFx(c, t, [0.5, 1.2, 1.7, 2.3, 2.6, 3.0]);
}
const B_DUR = 4.4;
const DLG2 = { t: 2.0, dur: 1.9, text: "ও আমার *ছেলে* *না!*" };
const DLG2_TRACK = visemeTrack("ও আমার ছেলে না!", DLG2.t + 0.05, DLG2.dur - 0.1);
function renderStudioB(c: Ctx, t: number) {
  studioBg(c, 3.6 + t * 0.2);
  person(c, MOTIUR, {
    x: 540, gy: 1500, facing: 1, t: t + 3.6, seed: 3, scale: 1.12, light: LT, dlg: DLG2_TRACK, emo: 1.0, idle: 0.6,
    pose: (u) => mPose(u, 1.2),
    face: (u) => { const r = u - 3.6; const f = faceTrack(r, [[0, "clench"], [1.1, "stern", 0.4], [DLG2.t - 0.1, "angry", 0.15, 0.7], [DLG2.t + 2.0, "stern", 0.4], [3.55, "worry", 0.1, 0.5], [3.8, "stern", 0.3]]); if (r > 3.55 && r < 3.85) f.lx = -0.9; return f; },
    blinks: [3.95, DLG2.t + 1.9],
  });
  podium(c);
  micCluster(c, t, 0.93 + Math.sin(t * 1.5) * 0.01, 570, 985);
  if (t < 1.6) fly(c, t, 1.0, [650, 1040]); else fly(c, t, 1.0, [650, 1040]);
  flashFx(c, t, [2.05, 2.9, 3.0, 3.8, 4.3]);
}

/* ═════════ shock montage — the nation freezes ═════════ */
function panelFrame(c: Ctx, x: number, y: number, w: number, h: number, k: number, fn: (c: Ctx) => void) {
  const e = eBack(k);
  if (e <= 0.01) return;
  c.save(); c.translate(x + w / 2, y + h / 2); c.scale(e, e); c.translate(-w / 2, -h / 2);
  c.beginPath(); c.roundRect(0, 0, w, h, 18); c.save(); c.clip(); fn(c); c.restore();
  c.lineWidth = 9; c.strokeStyle = "#fff"; c.stroke(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke();
  c.restore();
}
const SH_DUR = 5.6;
function renderShock(c: Ctx, t: number) {
  bands(c, -100, H + 100, ["#0f1530", "#141b3c"]);
  // freeze-frame flash on entry
  const PH = 305, X = 40, WW = 1000;
  const frozen = (k: number) => Math.min(t, k);
  // 1: tea stall, cup frozen mid-air
  panelFrame(c, X, 120, WW, PH, prog(t, 0.1, 0.5), (cc) => {
    bands(cc, 0, PH, ["#ead7ad", "#e3cf9f"], 0, WW); cc.fillStyle = "#9a7040"; cc.fillRect(0, 240, WW, 80);
    rr(cc, 40, 30, 200, 100, 10, "#fff", OUT, 5); txt(cc, "চা ১০ টাকা", 140, 80, 38, "#d8321f", { weight: 900 });
    fan(cc, 520, 40, t, 1, 0.9);
    person(cc, KAKU, { x: 700, gy: 300, facing: -1, t: 0.4 + (t > 3.6 ? t : 0), seed: 14, scale: 0.46, light: LT, idle: 0.0, pose: () => P({ hRw: 1, hRx: 38, hRy: -445, lean: -0.05, neck: -0.08, byaw: 0.8 }), face: () => faceFrom("gasp"), handR: (c2, x, y) => { rr(c2, x - 30, y - 62, 56, 54, 8, "#fff", OUT, 5); } });
    person(cc, extra(61), { x: 330, gy: 300, facing: 1, t: 0.4, seed: 61, scale: 0.46, light: LT, idle: 0.0, pose: () => P({ hRw: 1, hRx: 100, hRy: -360, byaw: 0.8 }), face: () => faceFrom("shock"), handR: (c2, x, y) => phone(c2, x + 12, y - 40, 0.1, "#ffffff", true, 1.2, (c3) => { c3.fillStyle = "#c4101b"; c3.fillRect(-23, -66, 46, 20); txt(c3, "ব্রেকিং", 0, -56, 12, "#fff", { weight: 900 }); }) });
    steam(cc, 662, 130, t, 5, 3, 0.2);
    // cup "frozen" — a drip hangs in the air
    cc.fillStyle = "#c98a4a"; cc.beginPath(); cc.ellipse(676, 160, 6, 10, 0, 0, 7); cc.fill();
  });
  // 2: bus — everyone bows to phones
  panelFrame(c, X, 445, WW, PH, prog(t, 0.8, 1.2), (cc) => {
    bands(cc, 0, PH, ["#cfe3f0", "#c4dbea"], 0, WW); cc.fillStyle = "#8fd3f6"; cc.fillRect(40, 30, 920, 120); cc.strokeStyle = OUT; cc.lineWidth = 7; cc.strokeRect(40, 30, 920, 120);
    for (let i = 0; i < 6; i++) { cc.fillStyle = "#74b86a"; cc.beginPath(); cc.arc(((i * 220 - t * 300) % 1200 + 1200) % 1200 - 100, 150, 70, Math.PI, 0); cc.fill(); }
    fan(cc, 500, 0, t, 1, 0.8);
    cc.fillStyle = "#646b77"; cc.fillRect(0, 262, WW, 60);
    for (let i = 0; i < 4; i++) {
      person(cc, extra(70 + i), { x: 120 + i * 210, gy: 290, facing: 1, t: 0.4, seed: 70 + i, scale: 0.44, light: LT, idle: 0.0, pose: () => P({ hy: -150, fLx: 110, fRx: 90, aRs: 1.3, aRe: 1.3, lean: 0.12, neck: 0.32, byaw: 0.8, yaw: 0.7 }), face: () => faceFrom("gape"), handR: (c2, x, y) => phone(c2, x + 16, y - 36, 0.1, "#8ad4ff", true, 1.1) });
      rr(cc, 70 + i * 210, 190, 160, 70, 12, "#2a6fb0", OUT, 5);
    }
    person(cc, CONDUCTOR, { x: 930, gy: 300, facing: -1, t: 0.4, seed: 8, scale: 0.46, light: LT, idle: 0.0, pose: () => P({ aRs: 1.9, aRe: 2.3, lean: -0.1, neck: -0.1 }), face: () => faceFrom("shock") });
  });
  // 3: dadi drops her paan
  panelFrame(c, X, 770, WW, PH, prog(t, 1.5, 1.9), (cc) => {
    bands(cc, 0, PH, ["#f3d9d2", "#ecccc4"], 0, WW); cc.fillStyle = "#b98a62"; cc.fillRect(0, 250, WW, 80);
    rr(cc, 700, 40, 200, 180, 8, "#9ed8ff", OUT, 6);
    cc.fillStyle = "#4fae5a"; cc.beginPath(); cc.ellipse(120, 215, 42, 38, 0, 0, 7); cc.fill(); cc.stroke();
    rr(cc, 90, 225, 60, 45, 8, "#c0623a", OUT, 5);
    person(cc, DADI, { x: 480, gy: 296, facing: 1, t: 0.5, seed: 30, scale: 0.5, light: LT, idle: 0.0, pose: () => P({ aRs: 1.2, aRe: 0.6, aLs: 0.9, aLe: 0.4, lean: -0.1, neck: -0.12, byaw: 0.8 }), face: () => faceFrom("gape") });
    // the paan falls with real gravity and bounces
    const d = Math.max(0, t - 2.0);
    let y = 150, v = 0, tt = 0; const step = 1 / 120;
    while (tt < d) { v += 2200 * step; y += v * step; if (y > 262) { y = 262; v = -v * 0.35; } tt += step; }
    cc.save(); cc.translate(590 + Math.min(d, 1) * 12, y); cc.rotate(d * 6);
    cc.fillStyle = "#3f9a4f"; cc.strokeStyle = OUT; cc.lineWidth = 4; cc.beginPath(); cc.moveTo(0, -16); cc.lineTo(14, 12); cc.lineTo(-14, 12); cc.closePath(); cc.fill(); cc.stroke(); cc.restore();
    if (d > 0.5 && y >= 258) { cc.fillStyle = "#c4101b"; cc.beginPath(); cc.ellipse(620, 268, 20, 5, 0, 0, 7); cc.fill(); }
  });
  // 4: the goat on a hat TV — stops chewing, turns to camera
  panelFrame(c, X, 1095, WW, PH, prog(t, 2.5, 2.9), (cc) => {
    bands(cc, 0, PH, ["#8fd3f6", "#a6ddf9", "#c2e8fc"], 0, WW); bands(cc, 220, PH, ["#d9b97e", "#cfae70"], 0, WW);
    rr(cc, 600, 70, 260, 190, 16, "#33343d", OUT, 7); cc.fillStyle = "#101820"; cc.fillRect(618, 88, 224, 140);
    cc.fillStyle = "#c4101b"; cc.fillRect(618, 190, 224, 38); txt(cc, "ব্রেকিং নিউজ", 730, 209, 26, "#fff", { weight: 900 });
    cc.fillStyle = "#e2b48a"; cc.beginPath(); cc.arc(730, 140, 30, 0, 7); cc.fill(); cc.fillStyle = "#6f6e7c"; cc.beginPath(); cc.arc(730, 125, 30, Math.PI, 0); cc.fill();
    const turn = sstep((t - 4.0) / 0.9);
    drawGoat(cc, { x: 330, ground: 285, facing: -1, t, scale: 0.4, tag: "price", swing: pendulum(t, [[4.0, 0.2]], 1.4, 1.3), yaw: lerp(-0.9, 0, turn), dip: lerp(0.9, 0, turn),
      face: goatTrack(t, [[0, { lid: 0.5, chew: 1 }], [3.9, { lid: 0.3, chew: 0 }, 0.1], [4.5, "shock", 0.35]]), light: LT });
    // grass tuft
    cc.fillStyle = "#4fae5a"; cc.strokeStyle = OUT; cc.lineWidth = 4; for (let i = 0; i < 5; i++) { cc.beginPath(); cc.moveTo(160 + i * 12, 285); cc.lineTo(156 + i * 12 + Math.sin(t * 2 + i) * 3, 250); cc.lineTo(168 + i * 12, 285); cc.fill(); cc.stroke(); }
  });
  void frozen;
  // flash at "freeze"
  const fl = Math.max(0, 0.5 - t * 1.6); if (fl > 0) { c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(0, 0, W, H); }
}

/* ═════════ the album + Ifat in front of the TV ═════════ */
function toyGoat(c: Ctx, x: number, y: number, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = "#f6ecd4"; c.strokeStyle = OUT; c.lineWidth = 4;
  c.beginPath(); c.ellipse(0, 0, 22, 13, 0, 0, 7); c.fill(); c.stroke(); circ(c, 20, -12, 10, "#f6ecd4", 4);
  c.beginPath(); c.moveTo(18, -20); c.lineTo(14, -30); c.moveTo(24, -20); c.lineTo(28, -30); c.stroke();
  for (const lx of [-14, -6, 8, 16]) { c.beginPath(); c.moveTo(lx, 8); c.lineTo(lx, 22); c.stroke(); }
  c.restore();
}
function renderAlbum(c: Ctx, t: number) {
  bands(c, 0, H, ["#6b4a30", "#5f4129"]);
  // table warm lamp pool, light from upper left
  lightPool(c, 540, 860, 760, 700, "rgba(255,226,150,A)", 4);
  c.save(); c.translate(540, 860);
  // album cover and pages
  rr(c, -490, -420, 980, 840, 24, "#7a1f2b", OUT, 9);
  rr(c, -460, -390, 460, 780, 8, "#f4e9d0", OUT, 6); rr(c, 0, -390, 460, 780, 8, "#f1e3c4", OUT, 6);
  c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 8; c.beginPath(); c.moveTo(0, -390); c.lineTo(0, 390); c.stroke();
  const sepia = (cc: Ctx, w: number, h: number) => { cc.fillStyle = "rgba(150,100,40,0.22)"; cc.fillRect(0, 0, w, h); };
  const photo = (x: number, y: number, w: number, h: number, rot: number, fn: (cc: Ctx) => void) => {
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(rot); c.translate(-w / 2, -h / 2);
    rr(c, -14, -14, w + 28, h + 28, 4, "#fffdf6", OUT, 5);
    c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); fn(c); sepia(c, w, h); c.restore();
    c.restore();
  };
  // page 1 (left): father and little son smiling
  photo(-420, -330, 380, 330, -0.03, (cc) => {
    bands(cc, 0, 330, ["#cfe3f0", "#bcd7e8"], 0, 380); cc.fillStyle = "#79b36a"; cc.fillRect(0, 250, 380, 80);
    person(cc, YOUNG_MOTIUR, { x: 140, gy: 320, facing: 1, t, seed: 3, scale: 0.46, light: LT, idle: 0.3, pose: () => P({ aLs: 0.2, aLe: 0.4, hLw: 1, hLx: 70, hLy: -190, byaw: 0.5, yaw: 0.2 }), face: () => faceFrom("grin", 0.8) });
    person(cc, KID_IFAT, { x: 230, gy: 320, facing: -1, t, seed: 5, scale: 0.9, light: LT, idle: 0.4, pose: () => P({ aRs: 0.1, aRe: 0.3, byaw: 0.5, yaw: 0.2 }), face: () => faceFrom("joy", 0.9) });
  });
  photo(-420, 40, 380, 300, 0.03, (cc) => { bands(cc, 0, 300, ["#ffe7b3", "#ffd98a"], 0, 380); txt(cc, "১ম জন্মদিন ", 190, 150, 44, "#7a1f2b", { weight: 900 }); });
  // page 2 (right): little Ifat with a toy goat (fate's joke)
  const flip = sstep((t - 3.0) / 0.8);
  photo(40, -330, 380, 380, 0.02, (cc) => {
    bands(cc, 0, 380, ["#cfe3f0", "#bcd7e8"], 0, 380); cc.fillStyle = "#79b36a"; cc.fillRect(0, 290, 380, 90);
    person(cc, KID_IFAT, { x: 190, gy: 360, facing: 1, t, seed: 5, scale: 1.05, light: LT, idle: 0.5, pose: () => P({ hRw: 1, hRx: 88, hRy: -170, aLs: 0.2, byaw: 0.6, yaw: 0.3 }), face: () => faceFrom("joy", 0.9), handR: (c2, x, y) => toyGoat(c2, x + 6, y - 6, 1.1) });
  });
  txt(c, "আমার ছোট্ট সোনা ", 230, 120, 40, "#7a1f2b", { weight: 800, rot: -0.03 });
  // pointing arrow gag on the toy
  const pk = eBack(prog(t, 1.7, 2.1)) * (1 - prog(t, 3.0, 3.3));
  if (pk > 0.01) { c.save(); c.translate(310, 0); c.scale(pk, pk); txt(c, "", 0, 0, 90, "#000"); txt(c, "ভাগ্যের পরিহাস!", 0, 80, 38, "#c4101b", { stroke: "#fff", sw: 8 }); c.restore(); }
  // page turn
  if (flip > 0 && flip < 1) { c.save(); c.translate(0, 0); c.scale(1 - flip * 2, 1); rr(c, 0, -390, 460, 780, 8, flip < 0.5 ? "#f1e3c4" : "#f4e9d0", OUT, 6); c.restore(); }
  c.restore();
  // hand turning the page
  const hk = sstep((t - 2.7) / 0.5) * (1 - sstep((t - 3.6) / 0.5));
  if (hk > 0.01) { c.save(); c.translate(1100 - hk * 560 - flip * 300, 1180); c.rotate(-0.4); rr(c, 0, -30, 240, 70, 30, "#f2e8cc", OUT, 6); circ(c, 8, 4, 36, "#e2aa7c", 6); c.restore(); }
  // gentle camera feel: dust motes drift in the lamp light
  for (let i = 0; i < 14; i++) { const a = fract(t * 0.08 + i * 0.11); c.fillStyle = "rgba(255,240,200,0.5)"; c.beginPath(); c.arc((i * 193) % 1080 + Math.sin(t + i) * 20, 1700 - a * 1500, 3 + (i % 3), 0, 7); c.fill(); }
}
const TVF = (t: number) => 0.55 + 0.3 * Math.sin(t * 17) * Math.sin(t * 5.3) + 0.15 * Math.sin(t * 41);
function renderTVroom(c: Ctx, t: number) {
  bands(c, 0, 1500, ["#1a1c33", "#171930", "#14162b"]); bands(c, 1500, H, ["#2a2540", "#241f38"]);
  // TV with the frozen news face; light flickers (cool) across the room
  const fl = TVF(t);
  rr(c, 640, 640, 400, 560, 18, "#25252f", OUT, 8);
  c.save(); c.beginPath(); c.roundRect(660, 660, 360, 440, 8); c.clip();
  c.fillStyle = `rgba(150,190,255,${0.7 + fl * 0.25})`; c.fillRect(660, 660, 360, 440);
  c.fillStyle = "#e2aa7c"; c.beginPath(); c.arc(840, 840, 80, 0, 7); c.fill(); c.fillStyle = "#6f6e7c"; c.beginPath(); c.arc(840, 805, 80, Math.PI, 0); c.fill();
  c.fillStyle = "#1d1424"; c.fillRect(790, 835, 20, 8); c.fillRect(840, 835, 20, 8); c.fillStyle = "#3b3b4a"; c.fillRect(760, 920, 160, 200);
  c.fillStyle = "#c4101b"; c.fillRect(660, 1020, 360, 80); txt(c, "ও আমার ছেলে না!", 840, 1060, 34, "#fff", { weight: 900 });
  c.restore();
  // cool flicker pool onto the sofa side (stepped cel)
  for (let i = 3; i >= 1; i--) { c.fillStyle = `rgba(130,170,255,${(0.05 + fl * 0.05) * (4 - i)})`; c.beginPath(); c.ellipse(540, 1250, 150 + i * 190, 120 + i * 140, 0, 0, 7); c.fill(); }
  // sofa
  rr(c, 60, 1050, 520, 330, 40, "#5a3b7a", OUT, 8); rr(c, 40, 1240, 560, 220, 40, "#6b4890", OUT, 8);
  person(c, IFAT, {
    x: 300, gy: 1520, facing: 1, t, seed: 2, scale: 1.18, light: { dir: 1, len: 0.5 },
    pose: (u) => track(u, [[0, { hy: -150, fLx: 120, fRx: 100, aRs: 0.5, aRe: 1.4, aLs: 0.5, aLe: 1.5, lean: 0.12, neck: 0.1, yaw: 0.8, byaw: 0.85 }], [6.5, { hy: -146, fLx: 120, fRx: 100, hRw: 1, hRx: 55, hRy: -420, aLs: 0.7, aLe: 1.6, lean: 0.2, neck: 0.3, yaw: 0.8, byaw: 0.85 }]]),
    face: (u) => {
      const f = faceTrack(u, [[0, "numb"], [1.2, "sad", 0.9], [3.2, "cry", 1.2, 0.9]]);
      if (u > 2.2) { f.mO = 0; f.teeth = 0; f.mS = -0.8 + Math.sin(u * 38) * 0.18 * clamp(u - 2.2); f.bA = 1; }
      f.sun = 0;
      return f;
    },
    idle: 0.6,
  });
}
const AL_DUR = 11.4;
function renderAlbumRoom(c: Ctx, t: number) {
  if (t < 5.8) renderAlbum(c, t); else renderTVroom(c, t - 5.8);
}

export const studioA: SceneDef = {
  id: "studioA", name: "০০:৪৫ টিভি স্টুডিও", dur: A_DUR, render: renderStudioA, amb: "studio", music: () => 0.3, grade: ["#e8eeff", 0.1],
  cam: (t) => ({ x: 0, y: 0, z: 1 + t * 0.012, shake: 0 }),
  sfx: [{ t: 0.0, type: "jingle", vol: 0.7 }, ...[0.5, 1.2, 1.7, 2.3, 2.6, 3.0].map((d) => ({ t: d, type: "shutter", vol: 0.6 }))],
};
export const studioB: SceneDef = {
  id: "studioB", name: "০০:৫০ নীরবতা + অস্বীকার", dur: B_DUR, render: renderStudioB, amb: undefined, music: () => 0, grade: ["#e8eeff", 0.1],
  cam: (t) => ({ x: 0, y: keys(t, [[1.8, 0], [2.0, 30]]), z: keys(t, [[0, 1.05], [1.9, 1.08], [2.15, 1.4], [4.4, 1.46]]), shake: t > 2.0 && t < 2.35 ? 9 : 0 }),
  dlg: [{ t: DLG2.t, dur: DLG2.dur, who: "motiur", text: DLG2.text, pitch: 0.7 }],
  sfx: [{ t: 0.0, type: "fly", vol: 0.8 }, { t: 0.9, type: "fly", vol: 0.5 }, { t: 2.05, type: "shutter" }, { t: 2.9, type: "shutter" }, { t: 3.0, type: "shutter", vol: 0.7 }, { t: 3.8, type: "shutter", vol: 0.6 }, { t: 4.3, type: "shutter", vol: 0.5 }],
  texts: [],
};
export const shockScene: SceneDef = {
  id: "shock", name: "০০:৫৫ স্ক্রিন ফ্রিজ — সারা দেশের শক", dur: SH_DUR, render: renderShock, amb: undefined, music: () => 0, grade: ["#e8eeff", 0.05],
  cam: (t) => ({ x: 0, y: 0, z: 1, shake: t < 0.3 ? 8 : 0 }),
  vo: [vo(0.4, "তখন টিভিতে এসে বাবা বললেন: *'ও* *আমার* *ছেলে* *না।'*")],
  sfx: [{ t: 0.05, type: "jingle" }, { t: 0.1, type: "whoosh", vol: 0.5 }, { t: 0.85, type: "whoosh", vol: 0.5 }, { t: 1.55, type: "whoosh", vol: 0.5 }, { t: 2.0, type: "gasp", vol: 0.6 }, { t: 2.5, type: "whoosh", vol: 0.5 }, { t: 2.9, type: "pop" }, { t: 4.0, type: "boing", vol: 0.6 }, { t: 4.5, type: "bleat", vol: 0.5 }],
};
export const albumScene: SceneDef = {
  id: "album", name: "০১:০২ অ্যালবাম + ইফাতের ভেঙে পড়া", dur: AL_DUR, render: renderAlbumRoom, amb: "night", music: () => 0, grade: ["#fff0d8", 0.06],
  cam: (t) => ({ x: 0, y: t < 5.8 ? keys(t, [[0, 0], [5.8, -40]]) : 0, z: t < 5.8 ? keys(t, [[0, 1], [1.6, 1], [2.4, 1.18], [3.4, 1.18], [5.8, 1.0]]) : keys(t - 5.8, [[0, 1], [6.2, 1.2]]), shake: 0 }),
  vo: [vo(0.4, "ছেলেটা তখন নিজের বাবার মুখে নিজের *পরিচয়* শুনছিল।"), vo(3.7, "বাবার দাবি, ছেলেটি তাঁর *দ্বিতীয়* *স্ত্রীর* সন্তান।"), vo(6.8, "ভাবো একবার, বাবা-ছেলের সম্পর্ক টিকল না, কিন্তু ছাগলের *দর-দাম* ঠিকই টিকে গেল।")],
  sfx: [{ t: 0.5, type: "page" }, { t: 2.8, type: "page" }, { t: 3.1, type: "paper", vol: 0.5 }, { t: 5.9, type: "tick" }, { t: 8.2, type: "sad", vol: 0.3 }],
};
void rnd; void STAND_HY; void eOut; void fan; void phone; void crowd; void bands; void txt; void FONTS; void steps;
