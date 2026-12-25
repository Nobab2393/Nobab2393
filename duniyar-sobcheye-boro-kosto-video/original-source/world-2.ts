// Living backgrounds: every element moves, reacts, or is functional. One wind direction (+x), one light per scene.
import { c, cel, bind, lerp, clamp, seg, sm, ease, type PathFn } from './rig';

export const hs = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const R = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): PathFn => (ox, oy) => ctx.rect(x + ox, y + oy, w, h);
const fillR = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c(col); ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1; };
const E = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, col: string, a = 1, rot = 0) => { ctx.globalAlpha = a; ctx.fillStyle = c(col); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, 7); ctx.fill(); ctx.globalAlpha = 1; };

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  for (const [dy, col] of [[3, '#c5d0df'], [0, '#eef3f8']] as [number, string][]) {
    E(ctx, x, y + dy, s, s * 0.45, col); E(ctx, x - s * 0.6, y + dy + 3, s * 0.6, s * 0.32, col); E(ctx, x + s * 0.55, y + dy + 4, s * 0.65, s * 0.34, col); E(ctx, x + s * 0.1, y + dy - s * 0.3, s * 0.5, s * 0.4, col);
  }
}
export function rain(ctx: CanvasRenderingContext2D, t: number, x0: number, y0: number, W: number, H: number, n: number, splashY: number, a = 0.7, sp = 340) {
  ctx.strokeStyle = `rgba(235,245,255,${a})`; ctx.lineWidth = 1.6; ctx.beginPath();
  const slope = 0.22;
  for (let i = 0; i < n; i++) {
    const p = (hs(i + 5) + t * sp / H) % 1, y = y0 + p * H, x = x0 + ((hs(i) * (W + H * slope) + p * H * slope) % (W + H * slope)) - H * slope * 0.5;
    ctx.moveTo(x, y); ctx.lineTo(x + slope * 13, y + 13);
  }
  ctx.stroke();
  ctx.strokeStyle = `rgba(235,245,255,${a * 0.8})`; ctx.lineWidth = 1;
  for (let i = 0; i < n; i += 4) { const p = (hs(i + 90) + t * 1.9) % 1, x = x0 + hs(i + 33) * W; ctx.beginPath(); ctx.ellipse(x, splashY, 2 + p * 9, 0.8 + p * 2.2, 0, 0, 7); ctx.globalAlpha = 1 - p; ctx.stroke(); ctx.globalAlpha = 1; }
}
function crow(ctx: CanvasRenderingContext2D, t: number, wx: number, wy: number, fly: number) {
  const u = t - fly; let x = wx, y = wy;
  if (u > 0) { x += 85 * u + 20 * u * u; y -= 40 * u + 10 * u * u - Math.sin(u * 3) * 4; if (u > 3.2) return; }
  const fl = u > 0, w = Math.sin(t * 24) * (fl ? 11 : 0);
  ctx.fillStyle = c('#1c1a26'); ctx.strokeStyle = c('#1c1a26'); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(x, y - 7, 8, 5, fl ? -0.4 : -0.15, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + 8, y - 11 + (fl ? 0 : Math.sin(t * 2.2) * 0.8), 3.4, 0, 7); ctx.fill();
  ctx.fillStyle = c('#c9a24b'); ctx.beginPath(); ctx.moveTo(x + 11, y - 12); ctx.lineTo(x + 16, y - 10); ctx.lineTo(x + 11, y - 9); ctx.fill();
  ctx.fillStyle = c('#1c1a26'); ctx.beginPath(); ctx.moveTo(x - 6, y - 8); ctx.lineTo(x - 17, y - 5 + (fl ? 0 : Math.sin(t * 3) * 1.5)); ctx.lineTo(x - 6, y - 4); ctx.fill();
  if (fl) { ctx.beginPath(); ctx.moveTo(x - 3, y - 9); ctx.lineTo(x - 12, y - 9 - w * 2); ctx.lineTo(x + 5, y - 9); ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x - 2, y - 3); ctx.moveTo(x + 3, y); ctx.lineTo(x + 3, y - 3); ctx.stroke(); }
}
const wireY = (x: number) => 98 + x * 0.08 + 7 * Math.sin(Math.PI * x / 215);
function outside(ctx: CanvasRenderingContext2D, t: number, px: number, fly: number) {
  fillR(ctx, 0, 0, 215, 330, '#9db4cc'); fillR(ctx, 0, 110, 215, 80, '#b4c5d8'); fillR(ctx, 0, 190, 215, 140, '#cbd7e4');
  for (let i = 0; i < 4; i++) cloud(ctx, ((t * (6 + i * 2.2) + i * 88) % 330) - 60 + px * 0.1, 26 + i * 27, 22 + i * 5);
  ctx.save(); ctx.translate(px * 0.3, 0);
  for (let i = 0; i < 10; i++) { const h = 70 + hs(i) * 80, x = i * 26 - 20; fillR(ctx, x, 330 - h - 20, 24, h + 20, '#8196b2'); fillR(ctx, x + 14, 330 - h - 20, 10, h + 20, '#7186a3');
    for (let j = 0; j < 4; j++) if (hs(i * 7 + j) > 0.55) fillR(ctx, x + 4 + (j % 2) * 8, 330 - h - 10 + j * 14, 5, 6, '#ffe7a0', 0.55 + 0.4 * Math.sin(t * (1 + hs(i + j)) + i * j)); }
  ctx.restore(); ctx.save(); ctx.translate(px * 0.6, 0);
  for (let i = 0; i < 6; i++) { const h = 60 + hs(i + 40) * 60, x = i * 42 - 24; fillR(ctx, x, 330 - h, 38, h, '#5d7391'); fillR(ctx, x + 24, 330 - h, 14, h, '#4d6280'); if (i === 2) { fillR(ctx, x + 8, 330 - h - 16, 18, 16, '#4a5e7a'); fillR(ctx, x + 6, 330 - h - 2, 22, 3, '#2c394d'); }
    for (let j = 0; j < 3; j++) if (hs(i * 5 + j + 60) > 0.4) fillR(ctx, x + 6 + j * 10, 330 - h + 12 + (j % 2) * 20, 6, 8, '#ffd98a', 0.6 + 0.35 * Math.sin(t * 1.7 + i * 3 + j)); }
  ctx.restore();
  // power wire (sways), crow
  ctx.strokeStyle = c('#2b2b36'); ctx.lineWidth = 1.8; ctx.beginPath(); for (let x = -5; x <= 220; x += 5) { const y = wireY(x) + Math.sin(t * 1.4 + x * 0.05) * 0.8; x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
  crow(ctx, t, 150, wireY(150) - 1, fly);
  // laundry line on the opposite balcony: cloth flaps with the wind
  ctx.strokeStyle = c('#3d3d4d'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(10, 205); ctx.lineTo(120, 212); ctx.stroke();
  ['#e55d6e', '#f3c64a', '#4aa3df'].forEach((col, i) => { const x = 25 + i * 32, sw = Math.sin(t * 3.1 + i * 1.7) * 3 + 4; ctx.fillStyle = c(col); ctx.beginPath(); ctx.moveTo(x, 207 + i * 0.6); ctx.lineTo(x + 18, 208.5 + i * 0.6); ctx.lineTo(x + 18 + sw, 232 + i); ctx.lineTo(x + sw * 0.5, 234 + i); ctx.closePath(); ctx.fill(); });
  rain(ctx, t, 0, 0, 215, 330, 46, 322, 0.6, 330);
}
export function windowAt(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, w: number, h: number, px: number, fly: number, step: number, bx: number) {
  bind(ctx);
  cel(ctx, R(ctx, x - 12, y - 12, w + 24, h + 24), '#7a6656', '#5d4c3f', 6, 0, 3);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); ctx.scale(w / 215, h / 330); outside(ctx, t, px, fly); ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.11)'; ctx.beginPath(); ctx.moveTo(x + w * 0.1, y); ctx.lineTo(x + w * 0.3, y); ctx.lineTo(x + w * 0.05, y + h); ctx.lineTo(x - 5, y + h); ctx.fill();
  // rain running down the pane
  ctx.strokeStyle = 'rgba(230,240,255,0.55)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) { const p = (t * (0.12 + hs(i) * 0.1) + hs(i + 3)) % 1, xx = x + 12 + hs(i + 9) * (w - 24); ctx.beginPath(); ctx.moveTo(xx, y + p * h); ctx.lineTo(xx + 1, y + p * h + 14); ctx.stroke(); ctx.fillStyle = 'rgba(230,240,255,0.7)'; ctx.beginPath(); ctx.arc(xx + 1, y + p * h + 15, 2, 0, 7); ctx.fill(); }
  for (let bxx = x + bx; bxx < x + w; bxx += step) { cel(ctx, R(ctx, bxx - 3.5, y - 2, 7, h + 4), '#4a4a58', '#2a2a36', 3, 0, 1.8); }
  for (const f of [0.26, 0.78]) cel(ctx, R(ctx, x - 2, y + h * f - 3, w + 4, 6), '#4a4a58', '#2a2a36', 3, 0, 1.8);
  cel(ctx, R(ctx, x - 18, y + h + 12, w + 36, 14), '#b3a392', '#8f7f6f', 5, 0, 2.5);
  // sill drip obeys gravity + splash ring
  const d = (t * 0.9) % 1; ctx.fillStyle = 'rgba(190,225,250,0.9)'; ctx.beginPath(); ctx.arc(x + w * 0.45, y + h + 28 + 90 * d * d, 2.4, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(190,225,250,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x + w * 0.6, y + h + 12, 3 + ((t * 1.5) % 1) * 9, 1 + ((t * 1.5) % 1) * 2, 0, 0, 7); ctx.stroke();
}
export function curtain(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, w: number, h: number, col: string, shade: string, amp = 1) {
  const b = (Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1) * 0.5 + 1.1) * 9 * amp + 6 * amp;
  const path: PathFn = (ox, oy) => {
    ctx.moveTo(x + ox, y + oy); ctx.lineTo(x + w + ox, y + oy);
    for (let i = 0; i <= 8; i++) { const k = i / 8; ctx.lineTo(x + w - w * k + b * (0.6 + 0.4 * Math.sin(t * 2 + k * 5)) + ox + 0, y + h + Math.sin(t * 2.4 + k * 9) * 4 + oy); }
    ctx.closePath();
  };
  cel(ctx, path, col, shade, 14, 0, 2.5);
}
const fan = (t: number) => { const u = t - 14.05; return u < 0 ? 14 * t : 14.05 * 14 + 1.2 * u + (12.8 * (1 - Math.exp(-0.9 * u))) / 0.9; };
export const fanSpeed = (t: number) => (t < 14.05 ? 14 : 1.2 + 12.8 * Math.exp(-0.9 * (t - 14.05)));
export const doorAngle = (t: number) => { const u = t - 11.05; return u < 0 ? 0 : Math.min(89, 80 * (1 - Math.exp(-4.5 * u) * Math.cos(6 * u))); };

// ---------------- Scene A: grey rainy window (close-up) ----------------
export function roomA(ctx: CanvasRenderingContext2D, t: number, camx: number) {
  bind(ctx);
  fillR(ctx, -400, -200, 1400, 1300, '#c6b9aa'); fillR(ctx, -400, 900, 1400, 300, '#8d7b6a'); fillR(ctx, -400, 892, 1400, 8, '#6f5f50');
  const px = (camx - 270) * -0.4;
  windowAt(ctx, t, 76, 476, 203, 320, px, 2.9, 28, 3);
  curtain(ctx, t, 50, 436, 62, 356, '#85799f', '#665c80', 1);
  // window light patch on wall (the single light source)
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(289, 480); ctx.lineTo(600, 560); ctx.lineTo(600, 900); ctx.lineTo(289, 800); ctx.fill();
  cel(ctx, R(ctx, 372, 520, 70, 84), '#8a6f5a', '#6a523f', 5, 0, 2.5); fillR(ctx, 378, 526, 58, 72, '#dbcfbd');
}
export function fgA(ctx: CanvasRenderingContext2D, t: number) {
  // hanging bulb cord swings in the wind (foreground, parallax faster)
  const a = 0.08 + Math.sin(t * 1.5) * 0.05 + Math.sin(t * 3.7) * 0.02, bx = 408 + Math.sin(a) * 140, by = 440 + Math.cos(a) * 140 - 140 + 140;
  ctx.strokeStyle = c('#222'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(408, 330); ctx.lineTo(bx, by); ctx.stroke();
  cel(ctx, (ox, oy) => { ctx.moveTo(bx + ox + 9, by + 12 + oy); ctx.arc(bx + ox, by + 12 + oy, 9, 0, 7); }, '#d9d4c4', '#a8a290', 4, 0, 2.2);
}
export function wallShadow(ctx: CanvasRenderingContext2D, hx: number, hy: number, hip: number, lightX: number) {
  ctx.fillStyle = 'rgba(30,20,50,0.14)'; const dx = -lightX * 46;
  ctx.beginPath(); ctx.ellipse(hx + dx, hy + 6, 41, 45, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.roundRect(hx + dx - 40, hy + 58, 80, hip - hy - 20, 14); ctx.fill();
}

// ---------------- Scene B: warm bedroom + washroom door ----------------
export function roomB(ctx: CanvasRenderingContext2D, t: number, camx: number, catHop: number) {
  bind(ctx);
  const sh = Math.max(0, t - 14.05);
  fillR(ctx, -400, 0, 1700, 300, '#e3d3b8'); fillR(ctx, -400, 296, 1700, 6, '#b79f7c');
  fillR(ctx, -400, 300, 1700, 600, '#f1d9b0'); fillR(ctx, -400, 780, 1700, 120, '#e4c796'); fillR(ctx, -400, 776, 1700, 5, '#c4a572');
  fillR(ctx, -400, 900, 1700, 300, '#b98a5e'); for (let x = -400; x < 1300; x += 60) fillR(ctx, x, 900, 2, 300, '#8d6540');
  fillR(ctx, -400, 900, 1700, 6, '#7a5330');
  // warm light patch from the window (left) onto the floor + wall, with moving curtain shadow
  const sway = Math.sin(t * 1.3) * 6; ctx.fillStyle = 'rgba(255,240,190,0.22)'; ctx.beginPath(); ctx.moveTo(190, 430); ctx.lineTo(320, 430); ctx.lineTo(560 + sway, 900); ctx.lineTo(300 + sway, 900); ctx.fill();
  ctx.fillStyle = 'rgba(120,80,40,0.09)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); const xx = 215 + i * 26; ctx.moveTo(xx, 430); ctx.lineTo(xx + 7, 430); ctx.lineTo(xx + 280 + sway + i * 20, 900); ctx.lineTo(xx + 272 + sway + i * 20, 900); ctx.fill(); }
  // washroom (bright practical light) + door on hinges with momentum
  const a = doorAngle(t), ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180);
  cel(ctx, R(ctx, 28, 596, 134, 304), '#8d6d4c', '#6d523a', 6, 0, 3);
  fillR(ctx, 40, 610, 110, 290, '#d7eef0'); for (let y = 640; y < 900; y += 32) fillR(ctx, 40, y, 110, 2, '#a9cfd6'); fillR(ctx, 40, 610, 110, 290, '#fffbe0', 0.1 + 0.05 * Math.sin(t * 9));
  cel(ctx, R(ctx, 96, 740, 46, 20), '#f5f5f5', '#c9d1d6', 4, 0, 2); fillR(ctx, 112, 760, 14, 140, '#e8edf0'); cel(ctx, R(ctx, 70, 660, 34, 44), '#bfe3ee', '#8dbfcf', 5, 0, 2);
  const tw = Math.sin(t * 2.2) * 3 + (a > 5 ? Math.sin(t * 5) * 2 * Math.exp(-(t - 11.2)) : 0); ctx.fillStyle = c('#e55d6e'); ctx.beginPath(); ctx.moveTo(52, 640); ctx.lineTo(74, 640); ctx.lineTo(74 + tw, 700); ctx.lineTo(54 + tw, 702); ctx.fill();
  if (a > 2) { ctx.fillStyle = `rgba(255,248,205,${0.3 * Math.min(1, a / 40)})`; ctx.beginPath(); ctx.moveTo(40 + 110 * ca, 900); ctx.lineTo(150, 900); ctx.lineTo(150 + 220 * sa, 960); ctx.lineTo(40 + 110 * ca + 60, 960); ctx.fill(); }
  const dw = 110 * ca, ft = 610 + 22 * sa, fb = 900 - 5 * sa;
  cel(ctx, (ox, oy) => { ctx.moveTo(40 + ox, 610 + oy); ctx.lineTo(40 + dw + ox, ft + oy); ctx.lineTo(40 + dw + ox, fb + oy); ctx.lineTo(40 + ox, 900 + oy); ctx.closePath(); }, '#b06f3d', '#85502b', 14, 0, 3);
  if (dw > 18) { fillR(ctx, 40 + dw * 0.18, 650, dw * 0.64, 90, '#9a5e32'); E(ctx, 40 + dw * 0.86, 770, 5, 5, '#f3c64a'); }
  // wall clock: second hand ticks with overshoot; keeps ticking in the silence
  const cx = 470, cy = 470; cel(ctx, (ox, oy) => { ctx.moveTo(cx + 30 + ox, cy + oy); ctx.arc(cx + ox, cy + oy, 30, 0, 7); }, '#fffdf4', '#d8d2bc', 8, 0, 3);
  for (let i = 0; i < 12; i++) { ctx.fillStyle = c('#222'); ctx.save(); ctx.translate(cx, cy); ctx.rotate(i * Math.PI / 6); ctx.fillRect(-1, -27, 2, i % 3 ? 3 : 6); ctx.restore(); }
  const sf = t % 1, sec = Math.floor(t) * 6 + (sf < 0.12 ? -3 * Math.cos(sf / 0.12 * Math.PI * 1.5) * (1 - sf / 0.12) + 0 : 0) * 0 + Math.sin(Math.min(sf, 0.25) * 25) * 1.2 * Math.exp(-sf * 12);
  ctx.strokeStyle = c('#222'); ctx.lineWidth = 2.5; ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.0017 * 6 + 1); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -16); ctx.stroke(); ctx.rotate(t * 0.00014 + 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -22); ctx.stroke();
  ctx.restore(); ctx.save(); ctx.translate(cx, cy); ctx.rotate(sec * Math.PI / 180); ctx.strokeStyle = c('#d33'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -25); ctx.stroke(); ctx.restore();
  // framed picture swings after the CLACK shock-wave
  const sw = sh > 0 ? Math.sin(sh * 9) * 0.32 * Math.exp(-sh * 1.2) : 0; ctx.save(); ctx.translate(385, 420); ctx.rotate(sw); ctx.strokeStyle = c('#222'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(0, -16); ctx.lineTo(22, 0); ctx.stroke();
  cel(ctx, R(ctx, -34, 0, 68, 92), '#7a4f2b', '#5a3a1e', 6, 0, 2.5); fillR(ctx, -27, 7, 54, 78, '#a9d1b8'); fillR(ctx, -27, 56, 54, 29, '#6fae8a'); E(ctx, 8, 28, 9, 9, '#ffe27a'); ctx.restore();
  // window (left of the character => light comes from the left) + curtain
  windowAt(ctx, t, 190, 430, 130, 290, (camx - 270) * -0.35, 14.1, 26, 3);
  curtain(ctx, t, 168, 410, 40, 300, '#e97a7a', '#c05656', 0.9);
  // ceiling fan: hangs from the ceiling, wobbles, never freezes instantly
  const th = fan(t), w = fanSpeed(t), hx = 330 + Math.sin(t * 7) * 1.5 * (w / 14), hy = 410;
  ctx.strokeStyle = c('#4a4036'); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(330, 300); ctx.lineTo(hx, hy - 8); ctx.stroke();
  if (w > 7) { E(ctx, hx, hy + 2, 92, 14, '#cbbfa9', 0.35); for (let i = 0; i < 4; i++) { const g = th + i * Math.PI / 2; E(ctx, hx + Math.cos(g) * 55, hy + 2 + Math.sin(g) * 8, 38, 5, '#8a7a62', 0.25); } }
  for (let i = 0; i < 4; i++) { const g = th + i * Math.PI / 2, depth = Math.sin(g), len = 92, bw = 16 + depth * 5; const bx = hx + Math.cos(g) * len, by = hy + 2 + depth * 12;
    ctx.globalAlpha = w > 7 ? 0.55 : 1; ctx.strokeStyle = c(depth > 0 ? '#2a2018' : '#2a2018'); ctx.fillStyle = c(depth > 0 ? '#d9cdb4' : '#b9ab90'); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(hx, hy + 2); ctx.quadraticCurveTo((hx + bx) / 2, by - bw * 0.45 * 0.5, bx, by - bw * 0.25 * 0.5); ctx.lineTo(bx, by + bw * 0.25 * 0.5); ctx.quadraticCurveTo((hx + bx) / 2, by + bw * 0.45 * 0.5 + 2, hx, hy + 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
  E(ctx, hx, hy + 4, 14, 9, '#4a4036'); ctx.strokeStyle = c('#1a1024'); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(hx, hy + 4, 14, 9, 0, 0, 7); ctx.stroke();
  // table with phone (buzzes), cup of tea (steam follows the wind, rattles on shock)
  cel(ctx, R(ctx, 425, 744, 112, 12), '#a8683a', '#7e4c26', 5, 0, 2.5); for (const lx of [432, 520]) cel(ctx, R(ctx, lx, 756, 10, 144), '#a8683a', '#7e4c26', 4, 0, 2.5);
  const buz = t > 21.3 && t < 22.1 ? Math.sin(t * 90) * 1.8 * (1 - ((t - 21.3) % 0.3) / 0.6) : 0;
  const ph = (t > 21.3 && t < 22.1) ? 1 : 0; ctx.save(); ctx.translate(452 + buz, 742); cel(ctx, R(ctx, -16, -6, 32, 6), '#2b2f3a', '#12141a', 3, 0, 2); fillR(ctx, -14, -5.5, 28, 3.5, ph ? '#9be7ff' : '#3a4a60'); ctx.restore();
  if (ph) { ctx.strokeStyle = 'rgba(155,231,255,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(452, 740, 28 + ((t * 4) % 1) * 20, 8 + ((t * 4) % 1) * 6, 0, 0, 7); ctx.stroke(); }
  const rat = sh > 0 && sh < 0.7 ? Math.sin(sh * 70) * 2.2 * (1 - sh / 0.7) : 0;
  ctx.save(); ctx.translate(500 + rat, 744); cel(ctx, (ox, oy) => { ctx.moveTo(-12 + ox, -22 + oy); ctx.lineTo(12 + ox, -22 + oy); ctx.lineTo(9 + ox, oy); ctx.lineTo(-9 + ox, oy); ctx.closePath(); }, '#f5f0e8', '#cfc6b4', 6, 0, 2.2);
  fillR(ctx, -10, -21, 20, 3, '#a8541f'); ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.2; for (let i = 0; i < 3; i++) { ctx.beginPath(); for (let k = 0; k <= 10; k++) { const p = (k / 10 + t * 0.5 + i / 3) % 1, y = 722 - p * 46, x = 500 + Math.sin(p * 9 + i * 2 + t * 2) * 4 + p * p * 30; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.globalAlpha = 0.5; ctx.stroke(); ctx.globalAlpha = 1; }
  // the cat: breathes, tail swishes, ears flick, watches him, hops at the CLACK
  const hop = catHop > 0 && catHop < 0.45 ? 46 * 4 * (catHop / 0.45) * (1 - catHop / 0.45) : 0, cxx = 440, cyy = 900 - hop;
  ctx.fillStyle = 'rgba(30,20,40,0.25)'; ctx.beginPath(); ctx.ellipse(cxx + 18, 902, 38 - hop * 0.3, 6, 0, 0, 7); ctx.fill();
  const br = Math.sin(t * 2.6) * 1.2, startled = t > 14.05;
  ctx.strokeStyle = c('#c97a2b'); ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cxx + 36, cyy - 8); ctx.quadraticCurveTo(cxx + 58, cyy - 8 - 12 * Math.sin(t * (startled ? 5 : 1.8)), cxx + 62 + Math.sin(t * 2) * 4, cyy - 34 - (startled ? 14 : 0)); ctx.stroke(); ctx.lineCap = 'butt';
  cel(ctx, (ox, oy) => { ctx.moveTo(cxx + 38 + ox, cyy - 18 + oy); ctx.ellipse(cxx + 12 + ox, cyy - 18 - br + oy, 28, 20 + br, 0, 0, 7); }, '#e0913a', '#b8701f', 10, 0, 2.5);
  const lk = clamp((camx - 200) / 200); const hxx = cxx - 8 - lk * 0, hyy = cyy - 40 - (startled ? 6 : 0);
  cel(ctx, (ox, oy) => { ctx.moveTo(hxx + 16 + ox, hyy + oy); ctx.ellipse(hxx + ox, hyy + oy, 16, 14, 0, 0, 7); }, '#e0913a', '#b8701f', 6, 0, 2.5);
  const ef = Math.max(0, Math.sin(t * 0.9 + 1) - 0.92) * 40 + (startled ? 4 : 0);
  for (const s of [-1, 1]) cel(ctx, (ox, oy) => { ctx.moveTo(hxx + s * 14 + ox, hyy - 6 + oy); ctx.lineTo(hxx + s * 12 + ox + (s > 0 ? ef : 0), hyy - 26 - (startled ? 4 : 0) + oy); ctx.lineTo(hxx + s * 2 + ox, hyy - 12 + oy); ctx.closePath(); }, '#e0913a', '#b8701f', 4, 0, 2);
  const cb = (t % 3.4) < 0.14 ? 0.15 : 1, ew = startled ? 5 : 3.6;
  for (const s of [-1, 1]) { E(ctx, hxx + s * 6 + 4, hyy - 1, ew, ew * 1.4 * cb, '#c8ff6a'); E(ctx, hxx + s * 6 + 4 + (startled ? 0 : 1), hyy - 1, startled ? 1.2 : 1.6, 3.2 * cb, '#111'); }
  ctx.strokeStyle = c(OUTc); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hxx + 3, hyy + 5); ctx.lineTo(hxx + 6, hyy + 7); ctx.lineTo(hxx + 9, hyy + 5); ctx.stroke();
  // second hand of the story: dust motes riding the same wind
  for (let i = 0; i < 14; i++) { const x = ((hs(i) * 700 + t * (10 + hs(i + 4) * 8)) % 700) - 80, y = 460 + hs(i + 20) * 380 + Math.sin(t * 0.8 + i) * 12; E(ctx, x, y, 1.5, 1.5, '#fff', 0.4 + 0.3 * Math.sin(t + i)); }
}
const OUTc = '#1a1024';
export function fgB(ctx: CanvasRenderingContext2D, t: number) {
  // foreground potted plant: leaves sway in the same wind, closest layer
  cel(ctx, (ox, oy) => { ctx.moveTo(526 + ox, 840 + oy); ctx.lineTo(600 + ox, 840 + oy); ctx.lineTo(590 + ox, 912 + oy); ctx.lineTo(536 + ox, 912 + oy); ctx.closePath(); }, '#c25b3a', '#93401f', 10, 0, 3);
  for (let i = 0; i < 6; i++) { const ang = -2.6 + i * 0.42, sway = Math.sin(t * 1.7 + i) * 0.07 + 0.06; const g = ang + sway, ex = 563 + Math.cos(g) * 90, ey = 840 + Math.sin(g) * 90;
    cel(ctx, (ox, oy) => { ctx.moveTo(563 + ox, 840 + oy); ctx.quadraticCurveTo(563 + Math.cos(g - 0.3) * 50 + ox, 840 + Math.sin(g - 0.3) * 50 + oy, ex + ox, ey + oy); ctx.quadraticCurveTo(563 + Math.cos(g + 0.3) * 50 + ox, 840 + Math.sin(g + 0.3) * 50 + oy, 563 + ox, 840 + oy); }, '#3fae5a', '#2a7e3f', 6, 0, 2.5); }
}
void lerp; void seg; void sm; void ease;
