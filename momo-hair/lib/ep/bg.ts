// @ts-nocheck
/* eslint-disable */
import { clamp, lerp, sstep, TAU, rng, mixColor, W, H } from "./util";

export const GY = 1450; // action ground line
export const OLC = "#1d1a24";
export const FONT = '"Noto Sans Bengali","Hind Siliguri","Kalpurush","Nirmala UI","Vrinda",sans-serif';
const sh = (c, k = 0.2) => mixColor(c, "#201a3a", k);
const lt = (c, k = 0.25) => mixColor(c, "#ffffff", k);

export function gust(T) {
  return clamp(0.55 + 0.3 * Math.sin(T * 0.7) + 0.2 * Math.sin(T * 1.9 + 1) + 0.12 * Math.sin(T * 4.3), 0.1, 1.2);
}
function ol(ctx, w = 5) { ctx.strokeStyle = OLC; ctx.lineWidth = w; ctx.lineJoin = "round"; ctx.lineCap = "round"; }

function cloud(ctx, x, y, s, col, shc) {
  ctx.fillStyle = col;
  const blobs = [[0, 0, 60], [55, -20, 70], [120, 0, 58], [60, 14, 62]];
  for (const [a, b, r] of blobs) { ctx.beginPath(); ctx.arc(x + a * s, y + b * s, r * s, 0, TAU); ctx.fill(); }
  ctx.fillStyle = shc;
  ctx.beginPath(); ctx.ellipse(x + 62 * s, y + 52 * s, 92 * s, 16 * s, 0, 0, Math.PI); ctx.fill();
}
function bird(ctx, x, y, T, s, col = "#2b2a3a") {
  const f = Math.sin(T * 11 + x * 0.1);
  ctx.strokeStyle = col; ctx.lineWidth = 4 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 22 * s, y - f * 10 * s - 4 * s); ctx.quadraticCurveTo(x - 10 * s, y - 6 * s, x, y); ctx.quadraticCurveTo(x + 10 * s, y - 6 * s, x + 22 * s, y - f * 10 * s - 4 * s); ctx.stroke();
}

export function drawSky(ctx, T, mood = "day") {
  const bands = mood === "dusk" ? ["#f6b36a", "#f8c37e", "#fbd592", "#fde4ab"] : ["#7ccdf2", "#92d6f5", "#a9defa", "#c1e8fb"];
  const hs = [0, 260, 520, 780];
  for (let i = 0; i < 4; i++) { ctx.fillStyle = bands[i]; ctx.fillRect(0, hs[i], W, i === 3 ? 700 : 260); }
  // sun (upper-left, main light source) with rotating rays
  const sx = 190, sy = 250;
  ctx.save(); ctx.translate(sx, sy);
  ctx.fillStyle = "rgba(255,240,150,0.35)";
  ctx.rotate(T * 0.05);
  for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(100, -18); ctx.lineTo(210 + 18 * Math.sin(T * 1.3 + i), 0); ctx.lineTo(100, 18); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = mood === "dusk" ? "#ff9a3c" : "#ffe27a"; ctx.beginPath(); ctx.arc(sx, sy, 86, 0, TAU); ctx.fill();
  ctx.fillStyle = mood === "dusk" ? "#ee7a2a" : "#ffd24e"; ctx.beginPath(); ctx.arc(sx, sy, 86, -0.4, 1.9); ctx.arc(sx - 20, sy - 12, 80, 1.9, -0.4, true); ctx.fill();
}
export function drawClouds(ctx, T, cam) {
  const w = gust(T);
  for (let i = 0; i < 5; i++) {
    const sp = 6 + i * 3.2;
    const x = ((i * 430 + T * sp * (0.6 + w * 0.5) - cam * 0.06) % 1700) - 300;
    cloud(ctx, x, 150 + (i * 97) % 380, 0.9 + (i % 3) * 0.3, "#ffffff", "#d3e9f8");
  }
  // birds crossing
  for (let i = 0; i < 3; i++) { const x = ((T * (60 + i * 15) + i * 300) % 1500) - 200; bird(ctx, x, 330 + i * 70 + Math.sin(T * 1.2 + i) * 20, T + i, 0.9); }
}

// ---------------- street layers ----------------
function tileRange(cam, p, period, pad = 1) {
  const left = cam - 540 / 1 - 600, right = cam + 540 + 600;
  const a = Math.floor((left * 1) / period) - pad, b = Math.floor(right / period) + pad;
  return [a, b];
}
const BPAL = ["#f4a6a0", "#f6d28a", "#9fd8c0", "#b7a6e8", "#f2b880", "#8fc3ec", "#e9e0a0"];
const SHOPS = ["চা-নাস্তা", "ফার্মেসি", "মুদি দোকান", "মোবাইল", "সেলুন", "বিরিয়ানি", "কাপড়"];

function farSkyline(ctx, T, cam) {
  const p = 0.22;
  ctx.save(); ctx.translate(cam * (1 - p), 0);
  const base = 1000, per = 190;
  const [a, b] = tileRange(cam * p, p, per);
  for (let i = a; i <= b; i++) {
    const r = rng(i * 31 + 7); const w = 150 + r() * 80, h = 260 + r() * 260, x = i * per + r() * 20;
    ctx.fillStyle = "#a8c3df"; ctx.fillRect(x, base - h, w, h);
    ctx.fillStyle = "#93aecb"; ctx.fillRect(x + w * 0.7, base - h, w * 0.3, h);
    for (let wy = 0; wy < 5; wy++) for (let wx = 0; wx < 3; wx++) { const lit = r() > 0.6; ctx.fillStyle = lit ? "#e7f3ff" : "#86a1c0"; ctx.fillRect(x + 20 + wx * 44, base - h + 24 + wy * 50, 22, 28); }
    if (i % 4 === 0) { // water tank + smoke from chimney drifting with wind
      ctx.fillStyle = "#7f98b6"; ctx.fillRect(x + 40, base - h - 30, 40, 30);
    }
  }
  ctx.restore();
}

function laundry(ctx, x1, y1, x2, y2, T, seed) {
  ctx.strokeStyle = "#555"; ctx.lineWidth = 3;
  const sag = 24;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2); ctx.stroke();
  const cols = ["#ff6b6b", "#ffd166", "#4ecdc4", "#ffffff", "#8e7dff"];
  const w = gust(T);
  for (let i = 1; i < 5; i++) {
    const u = i / 5; const px = lerp(x1, x2, u), py = lerp(y1, y2, u) + sag * 4 * u * (1 - u);
    const sw = Math.sin(T * 3 + i + seed) * 0.15 + w * 0.35; // swings toward +x (wind)
    ctx.save(); ctx.translate(px, py); ctx.rotate(-sw);
    ctx.fillStyle = cols[(i + seed) % 5]; ol(ctx, 3);
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.lineTo(18 + sw * 14, 54); ctx.lineTo(-10 + sw * 14, 58); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

function building(ctx, x, w, h, base, col, T, seed, fg) {
  const r = rng(seed * 13 + 5);
  ctx.fillStyle = col; ctx.fillRect(x, base - h, w, h);
  ctx.fillStyle = sh(col, 0.22); ctx.fillRect(x + w * 0.78, base - h, w * 0.22, h); // shadow side (light from left)
  ol(ctx, 5); ctx.strokeRect(x, base - h, w, h);
  // floors of windows
  const rows = Math.floor((h - 260) / 150), cols = Math.max(2, Math.floor(w / 130));
  for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < cols; cx++) {
    const wx = x + 24 + cx * ((w - 48) / cols), wy = base - h + 34 + ry * 150, ww = (w - 48) / cols - 26;
    ctx.fillStyle = "#5a7fa6"; ctx.fillRect(wx, wy, ww, 96);
    // window glass reflects moving sky glint
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    const gl = ((T * 40 + seed * 50 + cx * 30 + ry * 20) % (ww + 60)) - 30;
    ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, 96); ctx.clip(); ctx.beginPath(); ctx.moveTo(wx + gl, wy); ctx.lineTo(wx + gl + 18, wy); ctx.lineTo(wx + gl - 22, wy + 96); ctx.lineTo(wx + gl - 40, wy + 96); ctx.fill(); ctx.restore();
    // shutter leaf opens/closes
    const open = 0.5 + 0.5 * Math.sin(T * 0.35 + seed * 3 + cx * 2 + ry);
    ctx.fillStyle = sh("#3d9a6d", 0.1);
    ctx.fillRect(wx, wy, ww * 0.5 * (1 - open * 0.8), 96); ctx.fillRect(wx + ww - ww * 0.5 * (1 - open * 0.8), wy, ww * 0.5 * (1 - open * 0.8), 96);
    ol(ctx, 4); ctx.strokeRect(wx, wy, ww, 96);
    if ((seed + cx + ry) % 4 === 0) { // silhouette person peeks, curtain waves
      ctx.fillStyle = "rgba(255,240,200,0.9)"; const cw = 10 + gust(T) * 8 + Math.sin(T * 2 + cx) * 3;
      ctx.beginPath(); ctx.moveTo(wx + ww, wy); ctx.lineTo(wx + ww - cw - 10, wy); ctx.quadraticCurveTo(wx + ww - 6, wy + 50, wx + ww - cw, wy + 96); ctx.lineTo(wx + ww, wy + 96); ctx.fill();
    }
    ctx.fillStyle = "#333"; ctx.fillRect(wx - 6, wy + 96, ww + 12, 8); // sill
  }
  // AC unit w/ spinning fan
  const ax = x + w - 90, ay = base - h + 150;
  ctx.fillStyle = "#dfe6ee"; ctx.fillRect(ax, ay, 64, 48); ol(ctx, 4); ctx.strokeRect(ax, ay, 64, 48);
  ctx.save(); ctx.translate(ax + 32, ay + 24); ctx.rotate(T * 14 + seed);
  ctx.fillStyle = "#6b7280"; for (let k = 0; k < 3; k++) { ctx.rotate(TAU / 3); ctx.beginPath(); ctx.ellipse(10, 0, 11, 4, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  // roof edge & laundry
  ctx.fillStyle = sh(col, 0.35); ctx.fillRect(x - 6, base - h - 16, w + 12, 20); ol(ctx, 4); ctx.strokeRect(x - 6, base - h - 16, w + 12, 20);
  if (seed % 2 === 0) laundry(ctx, x + 10, base - h + 130 + 90, x + w - 10, base - h + 130 + 90, T, seed);
}

function shopRow(ctx, T, cam, shutters) {
  const p = 0.6;
  ctx.save(); ctx.translate(cam * (1 - p), 0);
  const per = 420, base = 1040;
  const [a, b] = tileRange(cam * p, p, per);
  for (let i = a; i <= b; i++) {
    const r = rng(i * 17 + 3); const x = i * per, w = 380, h = 560 + Math.floor(r() * 3) * 90;
    const col = BPAL[((i % 7) + 7) % 7];
    building(ctx, x, w, h, base, col, T, ((i % 9) + 9) % 9, false);
    // shop
    const shop = SHOPS[((i % 7) + 7) % 7];
    ctx.fillStyle = sh("#3a3550", 0); ctx.fillRect(x + 14, base - 240, w - 28, 240);
    // rolling shutter
    const st = shutters(i, T);
    ctx.fillStyle = "#ffe8b0"; ctx.fillRect(x + 20, base - 232, w - 40, 232 * (1 - st));
    ctx.fillStyle = "#9aa0ad"; ctx.fillRect(x + 20, base - 232, w - 40, 232 * st);
    ctx.strokeStyle = "#7d8390"; ctx.lineWidth = 3; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.moveTo(x + 20, base - 232 + k * 26); ctx.lineTo(x + w - 20, base - 232 + k * 26); ctx.stroke(); }
    // goods + vendor silhouette bob when open
    if (st < 0.5) { ctx.fillStyle = "#e2674a"; for (let k = 0; k < 5; k++) ctx.fillRect(x + 40 + k * 60, base - 120 + (k % 2) * 22, 40, 28); }
    // awning w/ scallops that ruffle in wind
    const aw = ["#e8483d", "#ffffff"];
    for (let k = 0; k < 7; k++) { ctx.fillStyle = aw[k % 2]; const bx = x + 10 + k * ((w - 20) / 7); ctx.beginPath(); ctx.moveTo(bx, base - 250); ctx.lineTo(bx + (w - 20) / 7, base - 250); ctx.lineTo(bx + (w - 20) / 7 + 6 * Math.sin(T * 2.2 + k + i), base - 196); ctx.lineTo(bx + 6 * Math.sin(T * 2.2 + k + i + 1), base - 196); ctx.fill(); }
    // swinging signboard with flickering neon
    const sg = Math.sin(T * 1.6 + i) * 0.05 * gust(T) * 2;
    ctx.save(); ctx.translate(x + w / 2, base - 300); ctx.rotate(sg);
    ctx.fillStyle = "#2a2a3d"; ctx.fillRect(-120, 0, 240, 56); ol(ctx, 4); ctx.strokeRect(-120, 0, 240, 56);
    const flick = Math.sin(T * 17 + i * 5) > -0.85 ? 1 : 0.3;
    ctx.fillStyle = `rgba(255,${200 + (i % 3) * 20},120,${flick})`; ctx.font = `bold 34px ${FONT}`; ctx.textAlign = "center"; ctx.fillText(shop, 0, 40);
    ctx.restore();
  }
  ctx.restore();
}

function tree(ctx, x, base, s, T, seed, wind) {
  const lean = wind * 14 * s + Math.sin(T * 1.7 + seed) * 4 * s;
  ctx.fillStyle = "#8a5a35"; ol(ctx, 5);
  ctx.beginPath(); ctx.moveTo(x - 18 * s, base); ctx.quadraticCurveTo(x - 10 * s + lean * 0.3, base - 160 * s, x - 8 * s + lean, base - 300 * s); ctx.lineTo(x + 12 * s + lean, base - 300 * s); ctx.quadraticCurveTo(x + 12 * s + lean * 0.3, base - 160 * s, x + 20 * s, base); ctx.closePath(); ctx.fill(); ctx.stroke();
  const blobs = [[0, -340, 110], [-90, -290, 80], [90, -290, 85], [-30, -420, 80], [50, -400, 70]];
  blobs.forEach(([bx, by, r], k) => {
    const sw = Math.sin(T * 2.1 + k * 1.3 + seed) * 8 * s + lean * 1.3;
    ctx.fillStyle = "#58b868"; ctx.beginPath(); ctx.arc(x + bx * s + sw, base + by * s, r * s, 0, TAU); ctx.fill();
  });
  blobs.forEach(([bx, by, r], k) => { // cel shadow on the side away from the sun (lower-right)
    const sw = Math.sin(T * 2.1 + k * 1.3 + seed) * 8 * s + lean * 1.3;
    ctx.fillStyle = "#3d9150"; ctx.beginPath(); ctx.arc(x + bx * s + sw + r * 0.22 * s, base + by * s + r * 0.2 * s, r * 0.78 * s, -0.7, 1.9); ctx.arc(x + bx * s + sw + 4, base + by * s + 8 * s, r * 0.62 * s, 1.9, -0.7, true); ctx.fill();
  });
  // falling leaves drift with wind (+x), slow flutter
  for (let k = 0; k < 4; k++) {
    const ph = ((T * 0.22 + k * 0.25 + seed * 0.1) % 1);
    const lx = x + (k - 1.5) * 50 * s + ph * 160 * wind + Math.sin(ph * 12 + k) * 24;
    const ly = base - 300 * s + ph * 300 * s;
    ctx.fillStyle = "#7fd07f"; ctx.save(); ctx.translate(lx, ly); ctx.rotate(ph * 9 + k); ctx.beginPath(); ctx.ellipse(0, 0, 9, 4, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
}

function pole(ctx, x, base, T, crowsFlee) {
  ctx.fillStyle = "#6e6a78"; ctx.fillRect(x - 9, base - 620, 18, 620); ol(ctx, 4); ctx.strokeRect(x - 9, base - 620, 18, 620);
  ctx.fillRect(x - 90, base - 600, 180, 12);
  // wires sag + sway
  ctx.strokeStyle = "#222"; ctx.lineWidth = 3;
  for (let k = 0; k < 3; k++) { const sy = base - 596 + k * 4; ctx.beginPath(); ctx.moveTo(x - 90, sy); ctx.quadraticCurveTo(x - 330, sy + 70 + Math.sin(T * 1.5 + k) * 6, x - 700, sy); ctx.moveTo(x + 90, sy); ctx.quadraticCurveTo(x + 330, sy + 70 + Math.sin(T * 1.5 + k) * 6, x + 700, sy); ctx.stroke(); }
  // crows sit on wire, flee on loud noise
  for (let k = 0; k < 3; k++) {
    const fx = x + 190 + k * 70, fy = base - 560 + 20;
    const t0 = crowsFlee + k * 0.12;
    if (T < t0) { // idle perched: head tilt, tail flick
      ctx.fillStyle = "#23222e"; ctx.beginPath(); ctx.ellipse(fx, fy - 14, 22, 14, -0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(fx + 20, fy - 26 + Math.sin(T * 2 + k) * 2, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = "#e6a23c"; ctx.beginPath(); ctx.moveTo(fx + 28, fy - 28); ctx.lineTo(fx + 40, fy - 24); ctx.lineTo(fx + 28, fy - 22); ctx.fill();
      ctx.strokeStyle = "#23222e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx - 18, fy - 14); ctx.lineTo(fx - 40, fy - 8 + Math.sin(T * 5 + k) * 4); ctx.stroke();
    } else { const u = T - t0; const px = fx + u * 280 + 40, py = fy - 20 - u * 220 + u * u * 30; if (py > -50) bird(ctx, px, py, T + k, 1.5, "#23222e"); }
  }
}

function rickshaw(ctx, x, y, dir, T, renderRider) {
  const wr = 40;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  const rot = (x * dir) / wr;
  const wheel = (wx) => {
    ctx.save(); ctx.translate(wx, -wr); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(0, 0, wr, 0, TAU); ctx.fill();
    ctx.fillStyle = "#cfd3da"; ctx.beginPath(); ctx.arc(0, 0, wr - 8, 0, TAU); ctx.fill();
    ctx.rotate(rot * dir); ctx.strokeStyle = "#555"; ctx.lineWidth = 3; for (let k = 0; k < 6; k++) { ctx.rotate(TAU / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wr - 8, 0); ctx.stroke(); }
    ctx.restore();
  };
  // chassis
  ctx.fillStyle = "#e84a3a"; ol(ctx, 5);
  ctx.beginPath(); ctx.roundRect(-150, -120, 190, 60, 10); ctx.fill(); ctx.stroke();
  // hood w/ tassels
  ctx.fillStyle = "#f2c230"; ctx.beginPath(); ctx.moveTo(-160, -120); ctx.quadraticCurveTo(-150, -230, -40, -236); ctx.lineTo(40, -120); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e84a3a"; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(-150 + k * 36, -118 + Math.sin(T * 6 + k) * 2, 6, 0, TAU); ctx.fill(); }
  ctx.fillStyle = "#4a90d9"; ctx.fillRect(-120, -118, 120, 18);
  wheel(-110); wheel(70);
  ctx.strokeStyle = OLC; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(40, -90); ctx.lineTo(140, -90); ctx.lineTo(120, -30); ctx.stroke();
  wheel(150);
  ctx.restore();
  if (renderRider) renderRider(x + dir * 150, y, dir);
}

function bus(ctx, x, y, dir, T, braking) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  const nose = braking ? 0.04 : 0;
  ctx.rotate(nose);
  ctx.fillStyle = "#2f7fe0"; ol(ctx, 6);
  ctx.beginPath(); ctx.roundRect(-300, -250, 600, 190, 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#f2c230"; ctx.fillRect(-296, -140, 592, 28);
  for (let k = 0; k < 6; k++) { // windows w/ bobbing passengers
    const wx = -270 + k * 90; ctx.fillStyle = "#bfe6f9"; ctx.fillRect(wx, -226, 70, 70); ol(ctx, 4); ctx.strokeRect(wx, -226, 70, 70);
    ctx.fillStyle = k % 2 ? "#444" : "#6a3b25"; ctx.beginPath(); ctx.arc(wx + 35, -184 + Math.sin(T * 5 + k * 2) * 3, 17, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = "#fff6c8"; ctx.beginPath(); ctx.arc(285, -106, 14, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,246,200,0.3)"; ctx.beginPath(); ctx.moveTo(296, -112); ctx.lineTo(480, -150); ctx.lineTo(480, -60); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.translate(x, y);
  for (const wx of [-190, 190]) {
    ctx.save(); ctx.translate(wx * dir, -46); ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.fill(); ctx.fillStyle = "#cfd3da"; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill();
    ctx.rotate((x * dir) / 46 * dir); ctx.fillStyle = "#555"; for (let k = 0; k < 5; k++) { ctx.rotate(TAU / 5); ctx.fillRect(10, -3, 12, 6); } ctx.restore();
  }
  // exhaust puffs rise and drift downwind (+x) gradually
  for (let k = 0; k < 5; k++) { const ph = ((T * 0.7 + k * 0.2) % 1); ctx.fillStyle = `rgba(210,210,220,${0.7 * (1 - ph)})`; ctx.beginPath(); ctx.arc(-dir * 310 + ph * 120 * gust(T) , -60 - ph * 90, 12 + ph * 24, 0, TAU); ctx.fill(); }
  ctx.restore();
}

export function drawRoad(ctx, T, cam, renderRider) {
  // road band (y 1010-1170)
  ctx.fillStyle = "#6a6e84"; ctx.fillRect(cam - 2000, 1040, 4000, 150);
  ctx.fillStyle = "#585c70"; ctx.fillRect(cam - 2000, 1040, 4000, 12);
  ctx.fillStyle = "#f4e7a1";
  for (let x = Math.floor((cam - 1500) / 140) * 140; x < cam + 1500; x += 140) ctx.fillRect(x, 1120, 70, 8);
  // wet puddle w/ moving reflection
  ctx.fillStyle = "#8fa6c8"; ctx.beginPath(); ctx.ellipse(1500, 1160, 160, 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(1440 + Math.sin(T * 2) * 30, 1156, 40, 4);
}
export function drawTraffic(ctx, T, cam, renderRider, o = {}) {
  // rickshaw loop (period 18s), bus loop (period 29s, right->left), motorbike
  const rx = ((T * 130 + 400) % 4200) - 1100 + (cam - 540);
  const rickX = ((T * 130) % 3400) - 800 + 0;
  rickshaw(ctx, (cam - 1000) + (((T * 120 + 300) % 3200)), 1150, 1, T, renderRider);
  bus(ctx, (cam + 1900) - (((T * 170 + 800) % 4300)), 1165, -1, T, o.braking);
  // second rickshaw other lane
  rickshaw(ctx, (cam + 1500) - (((T * 95 + 1200) % 3300)), 1100, -1, T, renderRider);
}

export function sidewalk(ctx, T, cam, tint = "#e3d3ae") {
  ctx.fillStyle = "#c9b98f"; ctx.fillRect(cam - 2500, 1186, 5000, 14); // curb
  ctx.fillStyle = tint; ctx.fillRect(cam - 2500, 1200, 5000, 2200);
  ctx.strokeStyle = "#cdbb90"; ctx.lineWidth = 3;
  for (let x = Math.floor((cam - 1500) / 120) * 120; x < cam + 1500; x += 120) { ctx.beginPath(); ctx.moveTo(x, 1200); ctx.lineTo(x - 60, 1950); ctx.stroke(); }
  for (let y = 1330; y < 1950; y += 150) { ctx.beginPath(); ctx.moveTo(cam - 1500, y); ctx.lineTo(cam + 1500, y); ctx.stroke(); }
}

export function drawStreetFar(ctx, T, cam, env) {
  farSkyline(ctx, T, cam);
  // trees (parallax 0.45)
  ctx.save(); ctx.translate(cam * (1 - 0.45), 0);
  const per = 640; const [a, b] = tileRange(cam * 0.45, 0.45, per);
  for (let i = a; i <= b; i++) tree(ctx, i * per + 200, 1040, 0.8, T, i + 40, gust(T));
  ctx.restore();
  shopRow(ctx, T, cam, env.shutters || ((i, T) => (Math.sin(T * 0.25 + i * 2.1) > 0.3 ? 1 : 0)));
  // poles with wires
  ctx.save(); ctx.translate(cam * (1 - 0.8), 0);
  const pp = 1300; const [c0, c1] = tileRange(cam * 0.8, 0.8, pp);
  for (let i = c0; i <= c1; i++) pole(ctx, i * pp + 330, 1180, T, i === 0 ? env.crowsFlee ?? 6.0 : 1e9);
  ctx.restore();
  drawRoad(ctx, T, cam, null);
  drawTraffic(ctx, T, cam, env.renderRider, env);
  sidewalk(ctx, T, cam, env.walkTint);
}

// -------------- foreground (faster parallax) ---------------
export function drawStreetFore(ctx, T, cam, env) {
  const p = 1.45;
  ctx.save(); ctx.translate(cam * (1 - p), 0);
  const per = 1900;
  const [a, b] = tileRange(cam * p, p, per);
  for (let i = a; i <= b; i++) {
    const x = i * per + 100 + (((i % 3) + 3) % 3) * 300;
    // hanging branch with leaves, swaying with gust
    const sw = Math.sin(T * 1.6 + i) * 10 + gust(T) * 16;
    ctx.strokeStyle = "#6b4630"; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(x - 160, -20); ctx.quadraticCurveTo(x + 40, 40 + sw * 0.2, x + 210 + sw, 150); ctx.stroke();
    for (let k = 0; k < 7; k++) { ctx.fillStyle = k % 2 ? "#3d9150" : "#58b868"; ctx.save(); ctx.translate(x - 20 + k * 38 + sw * (k / 7), 50 + k * 14 + Math.sin(T * 2 + k) * 6); ctx.rotate(0.4 + Math.sin(T * 2.4 + k) * 0.15); ctx.beginPath(); ctx.ellipse(0, 26, 24, 62, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    // wind-blown dust & paper
    const ph = ((T * 0.18 + i * 0.37) % 1);
    ctx.fillStyle = "#fff"; ol(ctx, 3); ctx.save(); ctx.translate(x - 300 + ph * 1400, 1560 + Math.sin(ph * 14) * 40 - ph * 60); ctx.rotate(ph * 20); ctx.fillRect(-14, -10, 28, 20); ctx.strokeRect(-14, -10, 28, 20); ctx.restore();
  }
  ctx.restore();
}

// ---------------- momo stall ----------------
export const STALL_X = 1130;
export function stallBack(ctx, T, env) {
  const x = STALL_X, sk = env.shake || 0;
  // back panel + menu board + shelf
  ctx.fillStyle = "#e6c48d"; ctx.fillRect(x - 230, 800, 560, 650);
  ctx.fillStyle = sh("#e6c48d", 0.2); ctx.fillRect(x + 220, 800, 110, 650);
  ol(ctx, 5); ctx.strokeRect(x - 230, 800, 560, 650);
  ctx.fillStyle = "#2a2a3d"; ctx.fillRect(x - 190, 880, 230, 150); ctx.strokeRect(x - 190, 880, 230, 150);
  ctx.fillStyle = "#fff"; ctx.font = `bold 40px ${FONT}`; ctx.textAlign = "left";
  ctx.fillText("মোমো  ৮০৳", x - 170, 940); ctx.fillText("ফ্রাইড  ১০০৳", x - 170, 992);
  // shelf w/ jars, wobble on shake
  ctx.fillStyle = "#8a5a35"; ctx.fillRect(x + 70, 1080, 230, 14);
  for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(x + 110 + k * 70, 1080); ctx.rotate(Math.sin(T * 30) * sk * 0.08); ctx.fillStyle = ["#e84a3a", "#f2c230", "#5bb86a"][k]; ctx.fillRect(-20, -60, 40, 60); ctx.strokeRect(-20, -60, 40, 60); ctx.restore(); }
  // table fan oscillating, blowing toward +x
  const fx = x + 230, fy = 1250;
  ctx.save(); ctx.translate(fx, fy);
  ctx.fillStyle = "#4a4f63"; ctx.fillRect(-8, 0, 16, 60); ctx.fillRect(-34, 56, 68, 12);
  ctx.rotate(Math.sin(T * 0.8) * 0.35);
  ctx.fillStyle = "#cfd8e3"; ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.fill(); ol(ctx, 4); ctx.stroke();
  ctx.fillStyle = "#6b7280"; ctx.save(); ctx.rotate(T * 22); for (let k = 0; k < 4; k++) { ctx.rotate(TAU / 4); ctx.beginPath(); ctx.ellipse(24, 0, 22, 8, 0, 0, TAU); ctx.fill(); } ctx.restore();
  ctx.restore();
  // awning
  ctx.save();
  ctx.translate(0, Math.sin(T * 40) * sk * 3);
  const cols = ["#e8483d", "#fff"];
  for (let k = 0; k < 10; k++) { ctx.fillStyle = cols[k % 2]; const bx = x - 260 + k * 62; ctx.beginPath(); ctx.moveTo(bx, 700); ctx.lineTo(bx + 62, 700); ctx.lineTo(bx + 62 + 6 * Math.sin(T * 2 + k), 800); ctx.lineTo(bx + 6 * Math.sin(T * 2 + k + 1), 800); ctx.closePath(); ctx.fill(); ol(ctx, 3); ctx.stroke(); }
  ctx.fillStyle = "#c4382d"; ctx.fillRect(x - 280, 680, 640, 30); ctx.strokeRect(x - 280, 680, 640, 30);
  ctx.restore();
  // posts
  ctx.fillStyle = "#8a5a35"; ctx.fillRect(x - 270, 700, 18, 750); ctx.fillRect(x + 330, 700, 18, 750);
  // banner flapping downwind
  ctx.save(); ctx.translate(x - 250, 730);
  ctx.fillStyle = "#f2c230"; ol(ctx, 4);
  const fl = gust(T);
  ctx.beginPath(); ctx.moveTo(0, 0); for (let k = 0; k <= 10; k++) ctx.lineTo(k * 56, Math.sin(T * 5 - k * 0.9) * 10 * fl * (k / 10)); for (let k = 10; k >= 0; k--) ctx.lineTo(k * 56, 70 + Math.sin(T * 5 - k * 0.9) * 10 * fl * (k / 10)); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#c4382d"; ctx.font = `bold 44px ${FONT}`; ctx.textAlign = "left"; ctx.fillText("গরম গরম মোমো!", 40, 52);
  ctx.restore();
  // hanging bulb swings after bumps (pendulum)
  const sw = Math.sin(T * 3.1) * 0.03 + sk * Math.sin(T * 14) * 0.2;
  ctx.save(); ctx.translate(x + 40, 810); ctx.rotate(sw);
  ctx.strokeStyle = "#222"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 110); ctx.stroke();
  ctx.fillStyle = "#ffe98a"; ctx.beginPath(); ctx.arc(0, 128, 20, 0, TAU); ctx.fill(); ol(ctx, 3); ctx.stroke();
  ctx.fillStyle = "rgba(255,233,138,0.18)"; ctx.beginPath(); ctx.arc(0, 128, 60 + Math.sin(T * 9) * 3, 0, TAU); ctx.fill();
  ctx.restore();
}
export function stallFront(ctx, T, env) {
  const x = STALL_X, sk = env.shake || 0, off = Math.sin(T * 52) * sk * 4;
  // counter
  ctx.save(); ctx.translate(0, off);
  ctx.fillStyle = "#b9763e"; ctx.fillRect(x - 220, 1262, 560, 220);
  ctx.fillStyle = sh("#b9763e", 0.25); ctx.fillRect(x + 220, 1262, 120, 220);
  ctx.fillStyle = "#d9954f"; ctx.fillRect(x - 232, 1240, 584, 28);
  ol(ctx, 5); ctx.strokeRect(x - 220, 1262, 560, 220); ctx.strokeRect(x - 232, 1240, 584, 28);
  ctx.fillStyle = "#6b3f1c"; ctx.fillRect(x - 200, 1300, 520, 12);
  // steamer
  const sx = x + 60, sy = 1240;
  ctx.fillStyle = "#b9bdc6"; ctx.fillRect(sx - 70, sy - 140, 140, 140); ol(ctx, 5); ctx.strokeRect(sx - 70, sy - 140, 140, 140);
  ctx.fillStyle = "#9da2ad"; ctx.fillRect(sx + 30, sy - 140, 40, 140);
  ctx.save(); ctx.translate(sx, sy - 140 + Math.sin(T * 30) * 1.5); ctx.fillStyle = "#cfd3da"; ctx.fillRect(-80, -26, 160, 28); ctx.strokeRect(-80, -26, 160, 28); ctx.fillStyle = "#444"; ctx.fillRect(-12, -42, 24, 18); ctx.restore();
  // steam: rises, drifts +x with wind, expands & fades
  for (let k = 0; k < 8; k++) {
    const ph = ((T * 0.55 + k / 8) % 1);
    const wd = gust(T);
    ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - ph)})`;
    ctx.beginPath(); ctx.arc(sx - 20 + Math.sin(ph * 8 + k) * 14 + ph * ph * 150 * wd, sy - 200 - ph * 260, 20 + ph * 34, 0, TAU); ctx.fill();
  }
  // plates + chilli sauce bottle
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(x - 120, 1240, 50, 12, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e84a3a"; ctx.save(); ctx.translate(x - 190 + Math.sin(T * 40) * sk * 3, 1240); ctx.fillRect(-14, -70, 28, 70); ctx.strokeRect(-14, -70, 28, 70); ctx.restore();
  ctx.restore();
}
export function tableAndStool(ctx, T, env) {
  // small table where customer sits (center x 760)
  const x = 830;
  ctx.save(); ctx.translate(0, Math.sin(T * 50) * (env.shakeTable || 0) * 5);
  ctx.fillStyle = "#e9d9b8"; ol(ctx, 5);
  ctx.beginPath(); ctx.ellipse(x, 1236, 100, 24, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#b9763e"; ctx.fillRect(x - 10, 1236, 20, 214); ctx.strokeRect(x - 10, 1236, 20, 214);
  ctx.fillStyle = "rgba(60,40,70,0.35)"; ctx.beginPath(); ctx.ellipse(x + 30, 1452, 100, 16, 0, 0, TAU); ctx.fill();
  ctx.restore();
}
export function stool(ctx, x, y, tilt = 0, T = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = "#6b4630"; ol(ctx, 5);
  ctx.fillRect(-28, -128, 10, 128); ctx.fillRect(18, -128, 10, 128);
  ctx.fillStyle = "#e84a3a"; ctx.beginPath(); ctx.roundRect(-46, -148, 92, 26, 10); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------------- pink hotel (chase end) ----------------
export const HOTEL_X = 4800;
export function hotel(ctx, T, doorAng, env) {
  const x = HOTEL_X, w = 760;
  ctx.fillStyle = "#f08ab4"; ctx.fillRect(x, 520, w, 930);
  ctx.fillStyle = sh("#f08ab4", 0.25); ctx.fillRect(x + w * 0.8, 520, w * 0.2, 930);
  ol(ctx, 6); ctx.strokeRect(x, 520, w, 930);
  // windows with colored light flicker
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const wx = x + 50 + c * 170, wy = 580 + r * 190; const lit = Math.sin(T * 0.6 + c * 2 + r * 3) > -0.4;
    ctx.fillStyle = lit ? "#ffd1ea" : "#7a4f78"; ctx.fillRect(wx, wy, 110, 130); ol(ctx, 4); ctx.strokeRect(wx, wy, 110, 130);
    if (lit) { ctx.fillStyle = "rgba(210,70,130,0.55)"; const cw = 22 + Math.sin(T * 2 + c) * 6; ctx.fillRect(wx, wy, cw, 130); ctx.fillRect(wx + 110 - cw, wy, cw, 130); }
  }
  // sign
  ctx.fillStyle = "#2a1630"; ctx.fillRect(x + 120, 400, 520, 120); ctx.strokeRect(x + 120, 400, 520, 120);
  const fk = Math.sin(T * 13) > -0.8 ? 1 : 0.35;
  ctx.fillStyle = `rgba(255,120,190,${fk})`; ctx.font = `bold 64px ${FONT}`; ctx.textAlign = "center"; ctx.fillText("হোটেল গোলাপ", x + 380, 482);
  // door frame (dark inside) + door leaf swinging on hinge
  const dx = x + 290, dw = 190, dt = 1100;
  ctx.fillStyle = "#2a1630"; ctx.fillRect(dx, dt, dw, 350); ctx.strokeRect(dx, dt, dw, 350);
  ctx.fillStyle = "rgba(255,150,190,0.25)"; ctx.fillRect(dx, dt, dw, 350);
  ctx.save(); ctx.translate(dx + dw, dt); ctx.scale(Math.cos(doorAng), 1);
  ctx.fillStyle = "#8a3a58"; ctx.fillRect(-dw, 0, dw, 350); ctx.strokeRect(-dw, 0, dw, 350);
  ctx.fillStyle = "#f2c230"; ctx.beginPath(); ctx.arc(-24, 180, 9, 0, TAU); ctx.fill();
  ctx.restore();
  // lantern string swinging
  ctx.strokeStyle = "#222"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 40, 640); ctx.quadraticCurveTo(x + w / 2, 760 + Math.sin(T * 1.7) * 14, x + w + 40, 640); ctx.stroke();
  for (let k = 1; k < 7; k++) {
    const u = k / 7; const px = lerp(x - 40, x + w + 40, u), py = 640 + 4 * 60 * u * (1 - u) + Math.sin(T * 1.7) * 14 * 2 * u * (1 - u) * 2;
    const sw = Math.sin(T * 2.4 + k) * 0.18 + gust(T) * 0.14;
    ctx.save(); ctx.translate(px, py); ctx.rotate(-sw); ctx.fillStyle = "#ff3b5c"; ol(ctx, 3);
    ctx.beginPath(); ctx.ellipse(0, 34, 22, 30, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,180,80,0.28)"; ctx.beginPath(); ctx.arc(0, 34, 44 + Math.sin(T * 9 + k) * 3, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

// ---------------- interior room ----------------
export function drawRoomBack(ctx, T, env) {
  // wall (pink wallpaper stripes), skirting, floor planks
  ctx.fillStyle = "#e8a0c0"; ctx.fillRect(0, 0, W, 1430);
  for (let x = 0; x < W; x += 90) { ctx.fillStyle = "#df90b4"; ctx.fillRect(x, 0, 36, 1430); }
  ctx.fillStyle = "#b04a7a"; ctx.fillRect(0, 1380, W, 50);
  ctx.fillStyle = "#b4784a"; ctx.fillRect(0, 1430, W, 500);
  ctx.strokeStyle = "#8f5a34"; ctx.lineWidth = 4;
  for (let k = 0; k < 8; k++) { const y = 1430 + k * 62; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // window right (light source) with moving curtains and cel light shaft
  const wx = 790, wy = 360, ww = 230, wh = 400;
  ctx.fillStyle = "#9fdcf8"; ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = "#fff"; cloud(ctx, wx + 20 + ((T * 12) % 260) - 130, wy + 90, 0.6, "#fff", "#d3e9f8");
  ctx.save(); ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip(); ctx.restore();
  ol(ctx, 8); ctx.strokeRect(wx, wy, ww, wh); ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
  const bil = 24 + gust(T) * 34 + Math.sin(T * 2) * 8;
  ctx.fillStyle = "#fff3c9"; ctx.beginPath(); ctx.moveTo(wx - 10, wy - 20); ctx.lineTo(wx + 70, wy - 20); ctx.quadraticCurveTo(wx + 40 - bil, wy + 200, wx + 80 - bil * 1.4, wy + wh + 20); ctx.lineTo(wx - 10, wy + wh + 20); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx + ww + 10, wy - 20); ctx.lineTo(wx + ww - 70, wy - 20); ctx.quadraticCurveTo(wx + ww - 40 - bil, wy + 200, wx + ww - 80 - bil * 1.4, wy + wh + 20); ctx.lineTo(wx + ww + 10, wy + wh + 20); ctx.fill(); ctx.stroke();
  // light shaft on floor (from the right)
  ctx.fillStyle = "rgba(255,240,170,0.28)"; ctx.beginPath(); ctx.moveTo(wx, wy + wh); ctx.lineTo(wx + ww, wy + wh); ctx.lineTo(wx + ww - 380, 1900); ctx.lineTo(wx - 520, 1900); ctx.fill();
  // clock (ticks)
  ctx.save(); ctx.translate(300, 330); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, 64, 0, TAU); ctx.fill(); ol(ctx, 6); ctx.stroke();
  ctx.strokeStyle = "#222"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(T * 0.01) * 30, -Math.cos(T * 0.01) * 30); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(Math.floor(T) * 6 * Math.PI / 180) * 50, -Math.cos(Math.floor(T) * 6 * Math.PI / 180) * 50); ctx.stroke(); ctx.restore();
  // picture frames, swing after door slam
  const sl = env.slam || 0;
  ctx.save(); ctx.translate(520, 320); ctx.rotate(Math.sin(T * 9) * sl * 0.25); ctx.fillStyle = "#f2c230"; ctx.fillRect(-60, 0, 120, 150); ol(ctx, 5); ctx.strokeRect(-60, 0, 120, 150); ctx.fillStyle = "#8fc3ec"; ctx.fillRect(-46, 14, 92, 122); ctx.fillStyle = "#58b868"; ctx.fillRect(-46, 100, 92, 36); ctx.restore();
  // ceiling fan: spins, wobbles, light flicker
  ctx.fillStyle = "#333"; ctx.fillRect(536, 0, 8, 130);
  ctx.save(); ctx.translate(540, 130 + 0); ctx.scale(1, 0.28); ctx.rotate(T * 11);
  ctx.fillStyle = "#e9e3d3"; ol(ctx, 5);
  for (let k = 0; k < 3; k++) { ctx.rotate(TAU / 3); ctx.beginPath(); ctx.roundRect(24, -26, 250, 52, 20); ctx.fill(); ctx.stroke(); }
  ctx.restore();
  // hanging pink bulb (flickers)
  const fl = Math.sin(T * 23) > -0.92 ? 1 : 0.5;
  ctx.save(); ctx.translate(250, 0); ctx.rotate(Math.sin(T * 1.9) * 0.03 + (env.slam || 0) * Math.sin(T * 8) * 0.12);
  ctx.strokeStyle = "#222"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 230); ctx.stroke();
  ctx.fillStyle = `rgba(255,120,190,${fl})`; ctx.beginPath(); ctx.arc(0, 250, 26, 0, TAU); ctx.fill(); ol(ctx, 3); ctx.stroke();
  ctx.fillStyle = `rgba(255,120,190,${0.16 * fl})`; ctx.beginPath(); ctx.arc(0, 250, 150, 0, TAU); ctx.fill();
  ctx.restore();
}

/** bed alcove behind a translucent curtain, with silhouettes. Drawn before actors in front of it. */
export function drawAlcove(ctx, T, env) {
  const x = 440, w = 380, top = 700;
  // bed
  ctx.fillStyle = "#7a4a8a"; ol(ctx, 6); ctx.fillRect(x, 1250, w, 60); ctx.strokeRect(x, 1250, w, 60);
  ctx.fillStyle = "#f6e3ef"; ctx.fillRect(x + 10, 1180 + Math.sin(T * 3) * 2, w - 20, 80); ctx.strokeRect(x + 10, 1180 + Math.sin(T * 3) * 2, w - 20, 80);
  ctx.fillStyle = "#6a3a7a"; ctx.fillRect(x - 14, 1130, 24, 300); ctx.fillRect(x + w - 10, 1130, 24, 300);
  // silhouettes (non-explicit): two dark shapes close together, lamp-lit through the curtain
  const lean = env.lean || 0;
  ctx.fillStyle = "#3a1d4a";
  ctx.beginPath(); ctx.ellipse(x + 100, 1100, 130, 40, 0, 0, TAU); ctx.fill(); // girl lying (silhouette)
  ctx.beginPath(); ctx.arc(x + 235, 1070, 36, 0, TAU); ctx.fill(); // head
  ctx.save(); ctx.translate(x + 160, 1010); ctx.rotate(-0.25 - lean * 0.1 + Math.sin(T * 2.6) * 0.05); ctx.beginPath(); ctx.ellipse(0, 0, 70, 38, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-74, -4, 34, 0, TAU); ctx.fill(); ctx.restore();
  // curtain (translucent, sways)
  const sway = Math.sin(T * 1.5) * 8 + gust(T) * 10;
  ctx.fillStyle = "rgba(255,225,240,0.86)"; ol(ctx, 4);
  ctx.beginPath(); ctx.moveTo(x - 20, top);
  for (let k = 0; k <= 12; k++) ctx.lineTo(x - 20 + k * ((w + 40) / 12), top + 6 + (k % 2) * 6);
  for (let k = 12; k >= 0; k--) ctx.lineTo(x - 20 + k * ((w + 40) / 12) + Math.sin(T * 1.8 + k * 0.7) * 6 + sway * 0.4, 1440);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(220,150,190,0.7)"; ctx.lineWidth = 4;
  for (let k = 1; k < 8; k++) { ctx.beginPath(); ctx.moveTo(x - 20 + k * ((w + 40) / 8), top + 8); ctx.quadraticCurveTo(x - 20 + k * ((w + 40) / 8) + sway, 1050, x - 20 + k * ((w + 40) / 8) + Math.sin(T * 1.8 + k) * 6, 1440); ctx.stroke(); }
  ctx.fillStyle = "#555"; ctx.fillRect(x - 40, top - 12, w + 80, 12);
  // heart censor puffs rise (cute, family-friendly): drift up & fade
  for (let k = 0; k < 3; k++) { const ph = (T * 0.4 + k / 3) % 1; ctx.fillStyle = `rgba(255,70,120,${1 - ph})`; heart(ctx, x + 190 + Math.sin(ph * 6 + k) * 40, 1000 - ph * 280, 16 + k * 3); }
}
function heart(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x, y + s * 0.6); ctx.bezierCurveTo(x - s * 1.6, y - s * 0.4, x - s * 0.5, y - s * 1.3, x, y - s * 0.4); ctx.bezierCurveTo(x + s * 0.5, y - s * 1.3, x + s * 1.6, y - s * 0.4, x, y + s * 0.6); ctx.fill(); }
export function drawDoorway(ctx, T, ang) {
  // door on left wall: frame, open leaf swinging with momentum
  const x = 40, w = 230, y = 760, h = 680;
  ctx.fillStyle = "#2a1630"; ol(ctx, 8); ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "rgba(255,255,230," + (0.1 + 0.25 * sstep(ang / 1.2)) + ")"; ctx.fillRect(x, y, w, h); // corridor light spills in when open
  ctx.save(); ctx.translate(x, y); ctx.scale(Math.cos(ang), 1); ctx.fillStyle = "#8a3a58"; ctx.fillRect(0, 0, w, h); ctx.strokeRect(0, 0, w, h);
  ctx.fillStyle = "#f2c230"; ctx.beginPath(); ctx.arc(w - 26, 360, 12, 0, TAU); ctx.fill(); ctx.restore();
  if (ang > 0.15) { ctx.fillStyle = "rgba(255,255,220,0.2)"; ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + 400, y + 300); ctx.lineTo(x + w + 400, 1900); ctx.lineTo(x + w, y + h); ctx.fill(); }
}
