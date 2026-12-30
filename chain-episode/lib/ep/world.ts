// Living backgrounds. Every element moves on its own cycle, reacts to the story, or is functional.
import { clamp, frac, hash, lerp, smooth, TAU, seg } from './math';
import { cel } from './face';
import type { Light } from './rig';

type Ctx = CanvasRenderingContext2D;
export const W = 1080, H = 1920, GY = 1380;
const OL = '#1c1424';
const R = (c: Ctx, x: number, y: number, w: number, h: number, f: string, s = 0) => {
  c.fillStyle = f; c.fillRect(x, y, w, h);
  if (s) { c.lineWidth = s; c.strokeStyle = OL; c.strokeRect(x, y, w, h); }
};
const EL = (c: Ctx, x: number, y: number, rx: number, ry: number, f: string, s = 0, rot = 0) => {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = f; c.fill();
  if (s) { c.lineWidth = s; c.strokeStyle = OL; c.stroke(); }
};
const SH: [number, number] = [0.5, 0.85];

export const LIGHT_WC: Light = { S: [0.3, 0.95], ls: 0.25, fy: 0.2, gFloor: '#c9e1dc', gShadow: '#8fb4ae', gContact: '#5d827c' };
export const LIGHT_COR: Light = { S: [0.55, 0.84], ls: 0.5, fy: 0.2, gFloor: '#dcd0b6', gShadow: '#aa9d82', gContact: '#756a54' };
export const LIGHT_OFF: Light = { S: [0.78, 0.62], ls: 0.62, fy: 0.16, gFloor: '#c79a68', gShadow: '#96704a', gContact: '#5f452c' };

// ------- the far view seen through windows (sky, clouds, skyline, trees, road traffic, birds, pigeons) -------
export function farView(c: Ctx, T: number, x: number, y: number, w: number, h: number, o: { off?: number; scatter?: number | null; seed?: number; windK?: number }) {
  const off = o.off ?? 0, seed = o.seed ?? 1, wk = o.windK ?? 1;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const bands = ['#7cc8f2', '#98d6f7', '#b6e4fb', '#d3f0fd'];
  bands.forEach((b, i) => R(c, x, y + (h * i) / 4, w, h / 4 + 1, b));
  EL(c, x + w * 0.78, y + h * 0.2, 30, 30, '#fff4b0'); EL(c, x + w * 0.78, y + h * 0.2, 44, 44, 'rgba(255,244,176,0.35)');
  for (let i = 0; i < 4; i++) {
    const sp = 6 + i * 3.2;
    const cx = x + ((((seed * 97 + i * 211 + T * sp * wk + off * 0.06) % (w + 260)) + (w + 260)) % (w + 260)) - 130;
    const cy = y + h * (0.14 + 0.1 * i);
    for (const [dx, dy, r] of [[0, 0, 30], [32, -10, 38], [66, 2, 28], [34, 12, 30]] as number[][]) EL(c, cx + dx, cy + dy, r * 1.2, r * 0.8, '#ffffff');
  }
  // skyline (slow), mid buildings, trees
  const base = y + h * 0.78;
  for (let i = 0; i < 9; i++) {
    const bx = x - 40 + i * (w / 7) - ((off * 0.12) % (w / 7)), bh = 60 + hash(i + seed) * 120;
    R(c, bx, base - bh, w / 8, bh + 40, i % 2 ? '#a9bfd6' : '#b8cce0');
    for (let k = 0; k < 4; k++) R(c, bx + 8, base - bh + 10 + k * 26, 10, 12, 'rgba(255,255,255,0.6)');
  }
  for (let i = 0; i < 6; i++) {
    const tx = x + 30 + i * (w / 5) - ((off * 0.22) % (w / 5)), sway = Math.sin(T * 1.6 + i * 1.7) * 5 * wk;
    R(c, tx - 4, base - 20, 8, 50, '#7a5a3a');
    EL(c, tx + sway, base - 42, 34, 30, '#4aa35a'); EL(c, tx + sway * 1.4 - 12, base - 52, 22, 20, '#5cbc6c');
  }
  // road + traffic (wheels roll at ground speed)
  R(c, x, base + 24, w, h, '#6f7782'); R(c, x, base + 24, w, 6, '#9aa3ad');
  const span = w + 320;
  const bx = ((T * 70 + seed * 80) % span) - 160;
  R(c, bx, base - 30, 120, 52, '#d9453b', 3); for (let k = 0; k < 4; k++) R(c, bx + 8 + k * 28, base - 22, 20, 18, '#cfeaff', 2);
  for (const wx of [bx + 24, bx + 96]) { EL(c, wx, base + 24, 13, 13, '#222', 2); c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.moveTo(wx, base + 24); c.lineTo(wx + Math.cos(bx / 13) * 11, base + 24 + Math.sin(bx / 13) * 11); c.stroke(); }
  const rx = span - (((T * 45 + seed * 150) % span)) - 160;
  R(c, rx, base - 10, 54, 28, '#3aa66c', 2); R(c, rx + 6, base - 34, 40, 24, '#ffd45a', 2);
  for (const wx of [rx + 10, rx + 44]) { EL(c, wx, base + 22, 9, 9, '#222', 2); c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.moveTo(wx, base + 22); c.lineTo(wx + Math.cos(-rx / 9) * 8, base + 22 + Math.sin(-rx / 9) * 8); c.stroke(); }
  // birds crossing (wing flaps)
  for (let i = 0; i < 3; i++) {
    const bxx = x + (((T * (30 + i * 8) + i * 160 + seed * 30) % (w + 80))) - 40, byy = y + h * (0.22 + 0.12 * i) + Math.sin(T * 2 + i) * 8, fl = Math.sin(T * 14 + i * 2) * 7;
    c.strokeStyle = '#2b2b3a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(bxx - 12, byy - fl); c.quadraticCurveTo(bxx - 5, byy - fl * 0.2, bxx, byy); c.quadraticCurveTo(bxx + 5, byy - fl * 0.2, bxx + 12, byy - fl); c.stroke();
  }
  // pigeons on the sill: peck, then scatter upward when startled
  for (let i = 0; i < 3; i++) {
    const px = x + w * (0.2 + 0.3 * i), sy = y + h - 14;
    const sc = o.scatter != null ? T - o.scatter - i * 0.05 : -1;
    if (sc < 0) {
      const peck = Math.max(0, Math.sin(T * 3 + i * 2)) * 8;
      EL(c, px, sy - 10, 14, 10, '#8a93a6', 2); EL(c, px + 12, sy - 20 + peck, 7, 7, '#7a8396', 2); c.fillStyle = '#f0b040'; c.fillRect(px + 18, sy - 20 + peck, 6, 3);
    } else if (sc < 3) {
      const ax = px + sc * (70 + i * 40) * (i % 2 ? -1 : 1), ay = sy - 10 - sc * 240 + sc * sc * 40, fl = Math.sin(sc * 36) * 12;
      EL(c, ax, ay, 14, 9, '#8a93a6', 2); c.strokeStyle = '#6a7388'; c.lineWidth = 4; c.beginPath(); c.moveTo(ax - 4, ay); c.lineTo(ax - 22, ay - fl); c.moveTo(ax + 4, ay); c.lineTo(ax + 22, ay - fl); c.stroke();
    }
  }
  c.restore();
}

// ------- generic swinging door (hinged leaf, perspective-squeezed, holds its state) -------
export function door(c: Ctx, x: number, y: number, w: number, h: number, a: number, o: { hinge: 'L' | 'R'; away?: boolean; col: string; sh: string; inner: string; shake?: number; frame?: string; handle?: boolean; slats?: boolean }) {
  c.save();
  c.translate(o.shake ?? 0, 0);
  R(c, x - 14, y - 14, w + 28, h + 14, o.frame ?? '#6b4a2f', 5);
  R(c, x, y, w, h, o.inner);
  if (a > 0.04) { c.fillStyle = 'rgba(255,240,190,0.12)'; c.fillRect(x, y, w, h); }
  const cw = Math.cos(a), sn = Math.sin(a);
  const hx = o.hinge === 'L' ? x : x + w;
  const fx = o.hinge === 'L' ? x + w * cw : x + w - w * cw;
  const hf = h * (1 + (o.away ? -0.1 : 0.1) * sn), dy = (h - hf) / 2;
  const leaf = () => { c.beginPath(); c.moveTo(hx, y); c.lineTo(fx, y + dy); c.lineTo(fx, y + h - dy); c.lineTo(hx, y + h); c.closePath(); };
  cel(c, leaf, o.col, o.sh, SH, Math.max(8, w * 0.18 * (1 - cw) + 8), 5);
  if (o.slats && cw > 0.2) { c.strokeStyle = 'rgba(28,20,36,0.5)'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const yy = y + h * (0.12 + i * 0.03); const px = lerp(hx, fx, 0.5); c.beginPath(); c.moveTo(lerp(hx, fx, 0.2), yy); c.lineTo(lerp(hx, fx, 0.8), yy + (px - hx) * 0); c.stroke(); } }
  if (o.handle !== false && cw > 0.12) EL(c, o.hinge === 'L' ? fx - 14 * cw - 4 : fx + 14 * cw + 4, y + h * 0.52, 7, 7, '#e8d9a0', 3);
  c.restore();
}

// ------- ceiling fan seen from the side: spins, wobbles, spins down -------
function sideFan(c: Ctx, x: number, y: number, ang: number, speed: number, wob: number) {
  c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - 60); c.lineTo(x + wob * 0.3, y); c.stroke();
  EL(c, x + wob * 0.3, y + 4, 22, 11, '#6c6f7a', 4);
  for (let i = 0; i < 3; i++) {
    const a = ang + (i * TAU) / 3, px = Math.cos(a) * 150, depth = Math.sin(a);
    c.save(); c.translate(x + wob * 0.3, y + 10 + wob * 0.05);
    c.globalAlpha = speed > 6 ? 0.35 : 1;
    EL(c, px / 2, depth * 7, Math.abs(px) / 2 + 6, 7 + Math.abs(depth) * 4, i % 2 ? '#9b7b55' : '#8b6a45', 3);
    c.restore();
  }
  if (speed > 6) { c.save(); c.globalAlpha = 0.22; EL(c, x + wob * 0.3, y + 10, 160, 14, '#d8c7a8'); c.restore(); }
}

// ------- WASHROOM -------
export interface WCState { bright: number; fan: number; fanSpd: number; doorEnt: number; doorCub: number; shake: number; scatter: number | null; wobble?: number; glow?: number }
export function washroom(c: Ctx, T: number, s: WCState) {
  // wall tiles
  R(c, -300, 0, W + 600, GY, '#c3e6dc');
  c.strokeStyle = '#8fc1b4'; c.lineWidth = 3;
  for (let x = -240; x < W + 300; x += 120) { c.beginPath(); c.moveTo(x, 260); c.lineTo(x, GY); c.stroke(); }
  for (let y = 260; y < GY; y += 100) { c.beginPath(); c.moveTo(-300, y); c.lineTo(W + 300, y); c.stroke(); }
  R(c, -300, 0, W + 600, 260, '#e9efe9'); R(c, -300, 256, W + 600, 10, '#9fb6b0');
  R(c, -300, 1000, W + 600, GY - 1000, '#4f9c93');
  c.strokeStyle = '#3a7d75'; c.lineWidth = 3;
  for (let x = -240; x < W + 300; x += 120) { c.beginPath(); c.moveTo(x, 1000); c.lineTo(x, GY); c.stroke(); }
  for (let y = 1090; y < GY; y += 90) { c.beginPath(); c.moveTo(-300, y); c.lineTo(W + 300, y); c.stroke(); }
  R(c, -300, 994, W + 600, 14, '#2f6d66', 3);
  // floor
  R(c, -300, GY, W + 600, H - GY + 300, '#cfe6e0');
  c.strokeStyle = '#a8cbc4'; c.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const yy = GY + i * i * 9 + 14; c.beginPath(); c.moveTo(-300, yy); c.lineTo(W + 300, yy); c.stroke(); }
  for (let x = -1400; x <= 2500; x += 190) { c.beginPath(); c.moveTo(540 + (x - 540) * 0.25, GY); c.lineTo(x, H + 100); c.stroke(); }
  R(c, -300, GY - 2, W + 600, 8, '#7fb0a6');
  // high frosted window with the living outside
  c.save(); c.translate(s.shake * 0.4, 0);
  farView(c, T, 90, 380, 230, 180, { seed: 3, scatter: s.scatter, windK: 0.8 });
  c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(90, 380, 230, 180);
  R(c, 203, 380, 6, 180, '#e5e5e5', 0); c.strokeStyle = OL; c.lineWidth = 8; c.strokeRect(90, 380, 230, 180);
  R(c, 78, 560, 254, 16, '#d9d9d2', 4);
  c.restore();
  // exhaust fan on the wall
  c.save(); c.translate(s.shake * 0.3, 0);
  R(c, 760, 380, 170, 170, '#d6d9d6', 5); EL(c, 845, 465, 66, 66, '#2a2f34', 4);
  for (let i = 0; i < 4; i++) { const a = s.fan + (i * TAU) / 4; c.save(); c.translate(845, 465); c.rotate(a); c.globalAlpha = s.fanSpd > 8 ? 0.45 : 1; EL(c, 0, -30, 14, 32, '#b9c4c8', 3); c.restore(); }
  if (s.fanSpd > 8) { c.globalAlpha = 0.18; EL(c, 845, 465, 62, 62, '#e6f2f4'); c.globalAlpha = 1; }
  EL(c, 845, 465, 9, 9, '#555', 3);
  c.restore();
  // mirror (moving shine sweeps across the glass)
  c.save(); c.translate(s.shake * 0.3, 0);
  R(c, 246, 540, 262, 350, '#7d8e95', 5);
  c.save(); c.beginPath(); c.rect(258, 552, 238, 326); c.clip(); R(c, 258, 552, 238, 326, '#dff3f6');
  c.fillStyle = 'rgba(255,255,255,0.55)'; const sx = 258 + ((T * 45) % 420) - 120; c.beginPath(); c.moveTo(sx, 552); c.lineTo(sx + 36, 552); c.lineTo(sx - 70, 878); c.lineTo(sx - 106, 878); c.closePath(); c.fill();
  c.fillStyle = `rgba(255,255,235,${0.4 * s.bright})`; c.fillRect(258, 552, 238, 40);
  c.restore(); c.restore();
  // sink: tap drips (grow, fall with gravity, splash ring)
  cel(c, () => { c.beginPath(); c.roundRect(240, 930, 280, 70, [8, 8, 40, 40]); }, '#f5f7f7', '#c4cfd2', SH, 14, 5);
  R(c, 340, 1000, 80, 370, '#e6ecec', 4); R(c, 336, 1356, 88, 24, '#c4cfd2', 4);
  R(c, 378, 884, 16, 46, '#b8c2c6', 4); R(c, 370, 880, 54, 14, '#b8c2c6', 4);
  const per = 1.9, u = frac(T / per), tipY = 912;
  if (u < 0.32) EL(c, 420, tipY + 6 + u * 14, 3 + u * 12, 4 + u * 16, '#a8e0ff', 2);
  else if (u < 0.45) { const tt = (u - 0.32) * per; const dy = 0.5 * 2200 * tt * tt; if (tipY + 8 + dy < 975) EL(c, 420, tipY + 8 + dy, 5, 9, '#a8e0ff', 2); }
  if (u >= 0.43) { const k = (u - 0.43) * per; if (k < 0.9) { c.globalAlpha = 1 - k / 0.9; c.strokeStyle = '#7ab8d8'; c.lineWidth = 3; c.beginPath(); c.ellipse(420, 978, 8 + k * 60, 3 + k * 8, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
  // leaking valve pipe + soap shelf: drops arc and splash
  R(c, 622, 270, 22, 730, '#9aa3a8', 4); R(c, 614, 820, 38, 18, '#7d868b', 4); EL(c, 633, 900, 26, 26, '#c8372d', 5); R(c, 628, 874, 10, 52, '#c8372d', 0);
  cel(c, () => { c.beginPath(); c.roundRect(560, 1110, 130, 16, 3); }, '#d7ddde', '#a7b1b4', SH, 6, 4);
  EL(c, 625, 1104, 36, 9, '#f4f4f4', 3);
  const u2 = frac(T / 1.35 + 0.3);
  if (u2 < 0.28) EL(c, 633, 936 + u2 * 20, 3 + u2 * 10, 4 + u2 * 14, '#a8e0ff', 2);
  else if (u2 < 0.4) { const tt = (u2 - 0.28) * 1.35; const dy = 0.5 * 2200 * tt * tt; if (936 + dy < 1095) EL(c, 633, 944 + dy, 4, 8, '#a8e0ff', 2); }
  else if (u2 < 0.62) { const k = (u2 - 0.4) * 1.35; for (let i = -1; i <= 1; i++) { const px = 633 + i * 26 * k * 3, py = 1096 - (90 * k - 600 * k * k) * (i === 0 ? 1 : 0.6); EL(c, px, Math.min(py, 1100), 3, 4, '#a8e0ff'); } }
  // cubicle: partition + working door
  R(c, -300, 620, 630, 720, '#c9d4d8', 5); R(c, -300, 620, 630, 20, '#aebbc0', 3);
  door(c, 44, 660, 250, 670, s.doorCub, { hinge: 'L', away: false, col: '#8ea6b3', sh: '#6c8593', inner: '#2f3b42', frame: '#aebbc0', slats: true, shake: s.shake * 0.5 });
  if (s.doorCub > 0.2) { cel(c, () => { c.beginPath(); c.roundRect(150, 1150, 110, 170, 30); }, '#f1f3f3', '#c4cfd2', SH, 12, 4); R(c, 160, 960, 90, 140, '#e1e7e7', 3); }
  // entrance door + light spill
  door(c, 800, 640, 240, 740, s.doorEnt, { hinge: 'R', away: false, col: '#b88a58', sh: '#8f6538', inner: '#ffefc2', shake: s.shake });
  if (s.doorEnt > 0.1) { c.fillStyle = `rgba(255,240,190,${0.25 * Math.min(1, s.doorEnt)})`; c.beginPath(); c.moveTo(800, GY); c.lineTo(1040, GY); c.lineTo(1000, H); c.lineTo(620, H); c.closePath(); c.fill(); }
  R(c, 835, 560, 170, 60, '#f1f1ea', 4); c.fillStyle = '#1c1424'; c.font = '900 40px system-ui, Arial'; c.textAlign = 'center'; c.fillText('WC', 920, 604);
  // bucket + mug: wobble when the room shakes
  const wb = (s.wobble ?? 0) * 8;
  cel(c, () => { c.beginPath(); c.moveTo(690 + wb, 1318); c.lineTo(790 + wb, 1318); c.lineTo(778, 1412); c.lineTo(702, 1412); c.closePath(); }, '#3b82d6', '#2a5fa8', SH, 18, 5);
  R(c, 690 + wb, 1312, 100, 10, '#2d63ad', 4);
  cel(c, () => { c.beginPath(); c.roundRect(718 + wb * 1.4, 1280, 36, 34, 5); }, '#e0453a', '#b02f27', SH, 8, 4);
  // light pool on the floor + fixture
  c.fillStyle = `rgba(255,255,230,${0.2 * s.bright})`; c.beginPath(); c.ellipse(520, 1540, 470, 130, 0, 0, TAU); c.fill();
  c.fillStyle = `rgba(255,255,230,${0.16 * s.bright})`; c.beginPath(); c.ellipse(520, 1540, 300, 80, 0, 0, TAU); c.fill();
  cel(c, () => { c.beginPath(); c.roundRect(290, 262, 460, 30, 8); }, '#f4f4ee', '#c8c9c0', SH, 8, 5);
  c.fillStyle = `rgba(255,255,${200 + 55 * s.bright},${0.55 + 0.4 * s.bright})`; c.fillRect(304, 292, 432, 10);
  c.fillStyle = `rgba(255,255,230,${0.1 * s.bright})`; c.beginPath(); c.moveTo(300, 300); c.lineTo(740, 300); c.lineTo(1000, GY); c.lineTo(40, GY); c.closePath(); c.fill();
  // steam wisps
  for (let i = 0; i < 4; i++) { const ph = frac(T * 0.16 + i * 0.25); c.globalAlpha = 0.18 * (1 - ph); EL(c, 160 + i * 230 + Math.sin(T + i) * 20, 1300 - ph * 700, 50 + ph * 40, 24 + ph * 30, '#ffffff'); c.globalAlpha = 1; }
}
export function washroomFx(c: Ctx, s: WCState, T: number) {
  const dark = clamp(1 - s.bright, 0, 1) * 0.6;
  if (dark > 0.01) { c.fillStyle = `rgba(8,18,38,${dark})`; c.fillRect(-300, 0, W + 600, H + 300); }
  if ((s.glow ?? 0) > 0.01) { c.fillStyle = `rgba(255,235,170,${(s.glow ?? 0) * 0.28})`; c.fillRect(-300, 0, W + 600, H + 300); }
  void T;
}

// ------- CORRIDOR (parallax: far sky < wall < action < foreground) -------
export interface CorState { camX: number; door: number; shake: number; sign: number; scatter: number | null; fan: number; fanSpd: number; flash?: number }
export const DOOR_X = 2380, DOOR_W = 240, DOOR_Y = 680, DOOR_H = 700;
export function corridorBack(c: Ctx, T: number, s: CorState) {
  const cx = s.camX;
  c.save(); c.translate(cx, 0); // world -> screen identity space for full-width bands
  R(c, -400, 0, W + 800, 330, '#f3efe6'); R(c, -400, 330, W + 800, 20, '#cfc5ae', 3);
  R(c, -400, 350, W + 800, 1030, '#f2e3c2');
  R(c, -400, 1010, W + 800, 370, '#9a6b43'); R(c, -400, 1004, W + 800, 14, '#6e4a2c', 3);
  c.restore();
  // floor: polished tiles (parallax scroll) with window-light reflections
  R(c, cx - 400, GY, W + 800, H - GY + 300, '#e1d6bd');
  c.strokeStyle = '#c6b999'; c.lineWidth = 3;
  const tx0 = Math.floor((cx - 600) / 220) * 220;
  for (let x = tx0; x < cx + W + 700; x += 220) { c.beginPath(); c.moveTo(x, GY); c.lineTo(cx + 540 + (x - cx - 540) * 1.9, H + 200); c.stroke(); }
  for (let i = 0; i < 8; i++) { const yy = GY + i * i * 11 + 16; c.beginPath(); c.moveTo(cx - 400, yy); c.lineTo(cx + W + 400, yy); c.stroke(); }
  R(c, cx - 400, GY - 2, W + 800, 10, '#8f7a58');
  for (const wx of [250, 1050, 1850, 2650]) {
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(wx, GY + 10); c.lineTo(wx + 260, GY + 10); c.lineTo(wx + 420, H); c.lineTo(wx - 40, H); c.closePath(); c.fill();
  }
  // windows with the living world outside
  for (let i = 0; i < 4; i++) {
    const wx = [210, 1010, 1810, 2760][i];
    farView(c, T, wx, 420, 300, 400, { off: cx - wx, seed: i + 1, scatter: i === 3 ? s.scatter : null });
    c.strokeStyle = OL; c.lineWidth = 8; c.strokeRect(wx, 420, 300, 400); R(c, wx + 147, 420, 6, 400, '#6e4a2c', 0); R(c, wx, 618, 300, 6, '#6e4a2c', 0);
    R(c, wx - 14, 820, 328, 18, '#d9c8a2', 4);
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.moveTo(wx + 20, 430); c.lineTo(wx + 120, 430); c.lineTo(wx + 40, 810); c.lineTo(wx - 40, 810); c.closePath(); c.fill();
  }
  // office doors, notice board (papers flutter in fan wind), clock, fire extinguisher
  for (const dx of [700, 1500, 3200]) door(c, dx, 700, 200, 680, 0, { hinge: 'L', col: '#8b5a34', sh: '#693f20', inner: '#331f12', handle: true });
  for (const [dx, nm] of [[728, 'HR'], [1528, 'ADMIN'], [3228, 'MD']] as [number, string][]) { R(c, dx, 640, 144, 40, '#f0ebe0', 4); c.fillStyle = OL; c.font = '800 24px system-ui'; c.textAlign = 'center'; c.fillText(nm, dx + 72, 668); }
  R(c, 1180, 520, 220, 160, '#b88a58', 6);
  for (let i = 0; i < 5; i++) { const fl = Math.sin(T * 4 + i * 1.3) * 5; c.save(); c.translate(1198 + i * 40, 540 + (i % 2) * 60); c.rotate(fl * 0.012); R(c, 0, 0, 30, 42 + fl, ['#fff', '#ffe7a3', '#cfe9ff', '#ffd0d0', '#fff'][i], 2); c.restore(); }
  EL(c, 980, 560, 50, 50, '#ffffff', 6); c.strokeStyle = OL; c.lineWidth = 4;
  const tm = T * 0.5; c.beginPath(); c.moveTo(980, 560); c.lineTo(980 + Math.sin(0.4) * 26, 560 - Math.cos(0.4) * 26); c.stroke();
  c.beginPath(); c.moveTo(980, 560); c.lineTo(980 + Math.sin(-0.6) * 36, 560 - Math.cos(-0.6) * 36); c.stroke();
  c.strokeStyle = '#d4232c'; c.lineWidth = 2; c.beginPath(); c.moveTo(980, 560); c.lineTo(980 + Math.sin(tm * TAU) * 40, 560 - Math.cos(tm * TAU) * 40); c.stroke();
  R(c, 1620, 1020, 34, 100, '#d4232c', 4);
  // WC door (functional): sign swings after knocks
  door(c, DOOR_X, DOOR_Y, DOOR_W, DOOR_H, s.door, { hinge: 'L', away: true, col: '#b99060', sh: '#8f6a3e', inner: '#fff2c9', shake: s.shake, frame: '#5a3c22' });
  c.save(); c.translate(DOOR_X + DOOR_W / 2 + s.shake, 590); c.rotate(s.sign * 0.25);
  c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(-40, -30); c.lineTo(-30, 0); c.moveTo(40, -30); c.lineTo(30, 0); c.stroke();
  R(c, -80, 0, 160, 70, '#2c7be0', 5); c.fillStyle = '#fff'; c.font = '900 44px system-ui'; c.textAlign = 'center'; c.fillText('WC', 0, 50); c.restore();
  // ceiling: tube panels + fans (spin, wobble, spin down)
  for (const lx of [200, 800, 1500, 2200, 2900]) { cel(c, () => { c.beginPath(); c.roundRect(lx, 300, 260, 22, 6); }, '#ffffff', '#d7d2c5', SH, 6, 4); c.fillStyle = 'rgba(255,255,230,0.12)'; c.beginPath(); c.moveTo(lx, 322); c.lineTo(lx + 260, 322); c.lineTo(lx + 330, 700); c.lineTo(lx - 70, 700); c.closePath(); c.fill(); }
  for (const fx of [520, 1300, 2100, 2900]) sideFan(c, fx, 150, s.fan + fx, s.fanSpd, Math.sin(T * 2.3 + fx) * 3 * Math.min(1, s.fanSpd / 8));
}
export function corridorFront(c: Ctx, T: number, s: CorState) {
  const cx = s.camX;
  for (const px of [900, 1550, 3000]) { // foreground pillars + plants move faster than the action layer
    c.save(); c.translate(cx * (1 - 1.45), 0);
    cel(c, () => { c.beginPath(); c.rect(px, 0, 150, H + 200); }, '#d9cfba', '#b3a78c', SH, 30, 6);
    R(c, px - 10, 1000, 170, 24, '#8a6a44', 5);
    c.restore();
  }
  c.save(); c.translate(cx * (1 - 1.7), 0);
  const px = 1500; // potted plant: leaves sway with the fan wind
  cel(c, () => { c.beginPath(); c.moveTo(px, 1530); c.lineTo(px + 150, 1530); c.lineTo(px + 128, 1700); c.lineTo(px + 22, 1700); c.closePath(); }, '#c0663a', '#8f4624', SH, 26, 6);
  for (let i = 0; i < 7; i++) { const a = -2.7 + i * 0.4, sw = Math.sin(T * 2.1 + i) * 0.1 * (0.5 + s.fanSpd / 20); c.save(); c.translate(px + 75, 1530); c.rotate(a + sw + 1.57 - 1.57); const L = 190 + (i % 3) * 30; cel(c, () => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-34, -L * 0.5, 0, -L); c.quadraticCurveTo(34, -L * 0.5, 0, 0); }, '#3f9a4f', '#2b7239', SH, 14, 5); c.restore(); }
  c.restore();
  if ((s.flash ?? 0) > 0) { c.fillStyle = `rgba(255,255,255,${s.flash})`; c.fillRect(s.camX - 400, 0, W + 800, H + 200); }
}

// ------- bench (extras sit ON it) -------
export function bench(c: Ctx, x: number, w: number) {
  R(c, x, 1110, w, 20, '#7a4f2d', 4); R(c, x, 1130, w, 140, '#9a6b43', 4);
  cel(c, () => { c.beginPath(); c.rect(x - 6, 1274, w + 12, 22); }, '#b98250', '#8a5a33', SH, 8, 5);
  for (const lx of [x + 14, x + w - 34]) R(c, lx, 1296, 20, 84, '#5a3c22', 4);
}

// ------- OFFICE (interview), staged in profile so light stays on one side -------
export interface OffState { fan: number; fanSpd: number; curtain: number; fly: { x: number; y: number }; steam: number; flash?: number }
export function office(c: Ctx, T: number, s: OffState) {
  R(c, -300, 0, W + 600, 1400, '#e8d3a6'); R(c, -300, 1010, W + 600, 380, '#c7a374'); R(c, -300, 1004, W + 600, 14, '#8a6540', 3);
  // floor (wood)
  R(c, -300, GY, W + 600, H - GY + 300, '#b98a58');
  c.strokeStyle = '#97703f'; c.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const yy = GY + i * i * 9 + 18; c.beginPath(); c.moveTo(-300, yy); c.lineTo(W + 300, yy); c.stroke(); }
  R(c, -300, GY - 2, W + 600, 10, '#6f4c2b');
  // window (left = main light source) with billowing curtains and the street alive outside
  farView(c, T, 40, 330, 250, 520, { seed: 5, windK: 1.4 });
  c.strokeStyle = OL; c.lineWidth = 8; c.strokeRect(40, 330, 250, 520); R(c, 162, 330, 6, 520, '#7a5a38', 0);
  const bil = (Math.sin(T * 1.3) + Math.sin(T * 2.9) * 0.5) * 0.5 + 0.5;
  for (const side of [0, 1]) {
    const x0 = side ? 290 : 40, dir = side ? -1 : 1;
    cel(c, () => { c.beginPath(); c.moveTo(x0, 300); c.lineTo(x0 + dir * 90, 300); c.bezierCurveTo(x0 + dir * (86 + bil * 40 * (side ? -1 : 1) * -1), 520, x0 + dir * (60 - bil * 30), 700, x0 + dir * (80 + bil * 60), 880); c.lineTo(x0, 880); c.closePath(); }, '#d96a6a', '#b04848', SH, 20, 5);
  }
  R(c, 20, 290, 290, 16, '#6e4a2c', 4);
  // sunbeam from the window + dust motes (declared main light: window, camera-left)
  c.fillStyle = 'rgba(255,240,190,0.16)'; c.beginPath(); c.moveTo(290, 400); c.lineTo(290, 850); c.lineTo(900, 1390); c.lineTo(700, 1000); c.closePath(); c.fill();
  for (let i = 0; i < 16; i++) { const ph = frac(T * 0.05 + i * 0.137), mx = 300 + ph * 470 + Math.sin(T * 0.8 + i) * 14, my = 420 + ph * 560 + Math.cos(T * 0.6 + i * 2) * 16; c.globalAlpha = 0.6; EL(c, mx, my, 3, 3, '#fff'); c.globalAlpha = 1; }
  // wall clock, certificates (swing), poster
  EL(c, 560, 420, 62, 62, '#fffdf4', 6); c.strokeStyle = OL; c.lineWidth = 5; const ha = 0.7, ma = 5.0; c.beginPath(); c.moveTo(560, 420); c.lineTo(560 + Math.sin(ha) * 30, 420 - Math.cos(ha) * 30); c.moveTo(560, 420); c.lineTo(560 + Math.sin(ma) * 46, 420 - Math.cos(ma) * 46); c.stroke();
  c.strokeStyle = '#d4232c'; c.lineWidth = 2; c.beginPath(); c.moveTo(560, 420); c.lineTo(560 + Math.sin(T * TAU / 60 * 1) * 52 * 1, 420 - Math.cos(T * 6.28) * 52); c.stroke();
  for (const [fx, fy] of [[760, 400], [900, 430]]) { c.save(); c.translate(fx + 50, fy - 30); c.rotate(Math.sin(T * 1.5 + fx) * 0.012); R(c, -50, 0, 100, 74, '#fff8e0', 5); R(c, -36, 14, 72, 8, '#c8a94a'); R(c, -36, 32, 50, 6, '#b9b9b0'); c.restore(); }
  // ceiling fan + hanging lamp
  R(c, -300, 0, W + 600, 90, '#f1eee6'); sideFan(c, 600, 190, s.fan, s.fanSpd, Math.sin(T * 2.1) * 3 * Math.min(1, s.fanSpd / 8));
  // desk (edge-on) with laptop, tea cup + steam, papers lifted by the fan breeze
  cel(c, () => { c.beginPath(); c.rect(400, 1160, 290, 26); }, '#8a5a34', '#5e3a1f', SH, 8, 6);
  R(c, 414, 1186, 22, 194, '#6e4626', 5); R(c, 654, 1186, 22, 194, '#6e4626', 5); R(c, 436, 1230, 218, 110, '#7a4e2c', 5);
  cel(c, () => { c.beginPath(); c.moveTo(430, 1160); c.lineTo(520, 1160); c.lineTo(540, 1080); c.lineTo(520, 1080); c.closePath(); }, '#9aa2ad', '#6d7480', SH, 10, 5);
  R(c, 520, 1080, 18, 80, '#2a2f38', 0); c.fillStyle = `rgba(150,220,255,${0.5 + 0.2 * Math.sin(T * 8)})`; c.fillRect(522, 1084, 10, 70);
  cel(c, () => { c.beginPath(); c.roundRect(600, 1116, 36, 44, [4, 4, 14, 14]); }, '#ffffff', '#d3d9e2', SH, 8, 4);
  for (let i = 0; i < 3; i++) { const ph = frac(T * 0.5 + i * 0.33 + s.steam); c.globalAlpha = 0.5 * (1 - ph); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(610 + i * 10, 1110); c.quadraticCurveTo(604 + i * 10 + Math.sin(T * 3 + i) * 8, 1090 - ph * 40, 612 + i * 10, 1070 - ph * 80); c.stroke(); c.globalAlpha = 1; }
  c.save(); c.translate(660, 1158); c.rotate(-0.04 - 0.05 * Math.max(0, Math.sin(T * 3.1))); R(c, -40, -6, 80, 6, '#fffef4', 3); c.restore();
  // the fly (functional: the interviewer's eyes follow it)
  EL(c, s.fly.x, s.fly.y, 5, 3.5, '#222'); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.beginPath(); c.ellipse(s.fly.x - 2, s.fly.y - 4, 5, 2.5, Math.sin(T * 60) * 0.6, 0, TAU); c.stroke();
}

export { seg, smooth };
