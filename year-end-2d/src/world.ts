import { alpha, clamp, frac, hash, lerp, mix, noise, smooth } from './util';
import { OL } from './rig';

// =====================================================================
//  LIVING ROOM + RAINY STREET.  Everything is a pure function of time.
// =====================================================================

export const W = 1080;
export const H = 1920;
export const FLOOR_Y = 1640;
export const WALL_BASE = 1290;
export const WIN = { x: 560, y: 210, w: 380, h: 570 };

export interface WorldState {
  t: number;
  mul: string;       // grade multiply colour
  power: number;     // main bulb 0..1
  neon: number;      // neon lights 0..1
  beat: number;      // 0..1 pulse on the phonk beat
  beatN: number;     // beat count (float)
  flash: number;     // lightning 0..1
  door: number;      // 0 closed .. 1 open (radians-ish 0..1.35)
  swing: number;     // pendulum angle (bulb)
  picSwing: number;  // picture swing
  shelfShake: number;
  fan: number;       // fan angle
  fanSpeed: number;
  camX: number;
  wind: number;      // current wind strength 0..1.4 (blowing to +x)
  cup: { x: number; y: number; held: boolean; tilt: number } | null;
  cat: { arch: number; bob: number; look: number };
  phone: number;
  heat: number;      // steam amount
  rumble: number;
}

const rect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, f: string, o = 0) => {
  c.fillStyle = f; c.fillRect(x, y, w, h);
  if (o) { c.strokeStyle = OL; c.lineWidth = o; c.strokeRect(x, y, w, h); }
};
const rrect = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, f: string, o = 0) => {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill();
  if (o) { c.strokeStyle = OL; c.lineWidth = o; c.lineJoin = 'round'; c.stroke(); }
};
const poly = (c: CanvasRenderingContext2D, pts: number[][], f: string, o = 0) => {
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
  c.fillStyle = f; c.fill(); if (o) { c.strokeStyle = OL; c.lineWidth = o; c.lineJoin = 'round'; c.stroke(); }
};
const circ = (c: CanvasRenderingContext2D, x: number, y: number, r: number, f: string, o = 0) => {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = f; c.fill();
  if (o) { c.strokeStyle = OL; c.lineWidth = o; c.stroke(); }
};

/** ringing pendulum from impulses: [time, amplitude] */
export function ring(t: number, ev: number[][], w: number, tau: number): number {
  let s = 0;
  for (const [t0, a] of ev) if (t > t0) s += a * Math.exp(-(t - t0) / tau) * Math.sin(w * (t - t0));
  return s;
}

export const gust = (t: number) => clamp(0.55 + 0.35 * Math.sin(t * 0.7) + 0.2 * noise(t * 0.9), 0.1, 1.3);

// ------------------------------------------------------------------ outside
function outside(c: CanvasRenderingContext2D, st: WorldState) {
  const t = st.t;
  const { w, h } = WIN;
  const fl = st.flash;
  // sky bands (cel)
  rect(c, 0, 0, w, 190, '#273264');
  rect(c, 0, 190, w, 150, '#3a4986');
  rect(c, 0, 340, w, 230, '#5a6aa5');
  // drifting rain clouds (parallax far, wind to +x)
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 190 + t * (7 + i * 2.2) + st.camX * -0.05) % 700) - 150;
    const cy = 50 + i * 55;
    c.fillStyle = i % 2 ? '#1d2552' : '#232d5c';
    c.beginPath(); c.ellipse(cx, cy, 120, 28, 0, 0, 7); c.ellipse(cx - 50, cy - 18, 60, 30, 0, 0, 7); c.ellipse(cx + 40, cy - 22, 70, 34, 0, 0, 7); c.fill();
  }
  // far skyline (k .2)
  c.save(); c.translate(st.camX * 0.55, 0);
  for (let i = 0; i < 9; i++) {
    const bw = 50 + hash(i) * 40; const bh = 120 + hash(i + 9) * 150; const bx = -40 + i * 62;
    rect(c, bx, 460 - bh, bw, bh + 120, '#2a3466');
    for (let wy = 0; wy < bh - 20; wy += 24) for (let wx = 8; wx < bw - 10; wx += 16) {
      const on = hash(i * 31 + wy * 3 + wx) > 0.72 + 0.1 * Math.sin(t * 0.3 + i);
      if (on) rect(c, bx + wx, 460 - bh + 12 + wy, 8, 10, '#ffd77a');
    }
  }
  c.restore();
  // mid buildings (k .35) with laundry + antenna
  c.save(); c.translate(st.camX * 0.35, 0);
  rect(c, 210, 300, 150, 320, '#38437a'); rect(c, 220, 280, 130, 24, '#2a3466');
  for (let wy = 0; wy < 5; wy++) for (let wx = 0; wx < 3; wx++) {
    const on = hash(wy * 7 + wx * 13 + 4) > 0.45;
    rect(c, 228 + wx * 40, 320 + wy * 54, 24, 34, on ? '#ffcf70' : '#222b58');
    if (on && wx === 1 && wy === 2) { // someone behind the window moves
      c.fillStyle = '#7a4a2e'; c.beginPath(); c.arc(240 + wx * 40 + Math.sin(t * 0.8) * 5, 352 + wy * 54, 6, 0, 7); c.fill();
    }
  }
  // laundry line on balcony, blown to +x
  const wnd = st.wind;
  c.strokeStyle = '#1b2147'; c.lineWidth = 2; c.beginPath(); c.moveTo(210, 360); c.lineTo(360, 366); c.stroke();
  for (let i = 0; i < 3; i++) {
    const lx = 232 + i * 44; const sw = Math.sin(t * 3 + i) * 3 + wnd * 7;
    poly(c, [[lx, 364], [lx + 20, 365], [lx + 20 + sw, 396], [lx + sw * 0.6, 398]], ['#e6567a', '#6bc1d6', '#f2d36b'][i], 2);
  }
  // antenna + flag
  c.strokeStyle = '#1b2147'; c.lineWidth = 3; c.beginPath(); c.moveTo(300, 280); c.lineTo(300, 240); c.moveTo(286, 252); c.lineTo(314, 252); c.stroke();
  c.restore();
  c.save(); c.translate(st.camX * 0.25, 0);
  rect(c, 20, 330, 140, 300, '#43508c'); rect(c, 26, 316, 128, 18, '#2c3768');
  for (let wy = 0; wy < 4; wy++) for (let wx = 0; wx < 3; wx++) rect(c, 40 + wx * 38, 350 + wy * 60, 22, 36, hash(wy * 5 + wx) > 0.5 ? '#ffd77a' : '#25305f');
  // flag on roof flapping downwind
  c.strokeStyle = '#1b2147'; c.lineWidth = 3; c.beginPath(); c.moveTo(130, 316); c.lineTo(130, 270); c.stroke();
  c.fillStyle = '#e8483f'; c.beginPath(); c.moveTo(130, 272);
  for (let i = 0; i <= 6; i++) c.lineTo(130 + i * 6 + wnd * 4, 272 + Math.sin(t * 9 - i) * 3 * wnd + i * 0.5);
  for (let i = 6; i >= 0; i--) c.lineTo(130 + i * 6 + wnd * 4, 292 + Math.sin(t * 9 - i) * 3 * wnd + i * 0.5);
  c.fill();
  c.restore();
  // street layer k .7
  c.save(); c.translate(st.camX * 0.1, 0);
  rect(c, -20, 470, w + 40, 130, '#2b3157');            // far kerb / shops
  rect(c, -20, 600, w + 40, 20, '#4a5388');
  rect(c, -20, 620, w + 40, 130, '#1f2547');           // road
  rect(c, -20, 748, w + 40, 40, '#3b4577');            // near pavement
  for (let i = 0; i < 8; i++) rect(c, ((i * 70 - t * 28) % 620) - 40, 684, 36, 5, '#8a94c8'); // lane dashes (road moves relative to traffic)
  // shop awning
  for (let i = 0; i < 6; i++) poly(c, [[20 + i * 64, 520], [84 + i * 64, 520], [90 + i * 64, 552], [14 + i * 64, 552]], i % 2 ? '#e8483f' : '#f4e9d0', 2);
  rect(c, 14, 552, 384, 48, '#ffcf70');
  // shopkeeper bobs
  circ(c, 120, 566, 10, '#7a4a2e'); rect(c, 111, 574, 18, 26, '#4a8f6a');
  // tree swaying (k .6)
  const tr = (x: number, base: number, sc: number) => {
    const sw = (Math.sin(t * 1.6 + x) * 4 + wnd * 14) * sc;
    c.strokeStyle = '#3a2a2a'; c.lineWidth = 12 * sc; c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + sw * 0.3, base - 60 * sc, x + sw, base - 120 * sc); c.stroke();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.28; const lx = x + sw * 1.1 + Math.cos(a) * 42 * sc + Math.sin(t * 2.6 + i) * 4 * sc * wnd;
      const ly = base - 150 * sc + Math.sin(a) * 30 * sc + Math.sin(t * 3.1 + i * 2) * 3;
      circ(c, lx, ly, 30 * sc, i % 2 ? '#2d7a55' : '#368a5e', 0);
    }
    for (let i = 0; i < 3; i++) { // falling leaves obey gravity + wind
      const lp = frac(t * 0.28 + i * 0.37 + x * 0.01);
      circ(c, x + sw + Math.sin(lp * 9 + i) * 14 + lp * 70 * wnd, base - 150 * sc + lp * 160 * sc, 4, '#4aa070');
    }
  };
  tr(405, 770, 1);
  // lamp post
  rect(c, 262, 560, 8, 220, '#1b2147');
  circ(c, 266, 556, 11, '#ffe9a0'); poly(c, [[236, 590], [296, 590], [276, 560], [256, 560]], 'rgba(255,230,140,0.18)');
  // power wire + birds
  c.strokeStyle = '#161b3d'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 150); c.quadraticCurveTo(190, 190, 380, 140); c.stroke();
  const scare = clamp((t - 3.35) * 4) * (t < 6 ? 1 : 0) + clamp((t - 12.15) * 4) * (t < 16 ? 1 : 0) + clamp((t - 24.05) * 4);
  for (let i = 0; i < 4; i++) {
    const bx = 90 + i * 34; const by = 168 - Math.sin(((bx) / 380) * 3.14) * 12;
    const fly = (i % 3 === 0 && t > 3.35 && t < 8) ? clamp((t - 3.35 - i * 0.05) * 0.9) : (i === 1 && t > 12.15 && t < 17 ? clamp((t - 12.15) * 0.9) : 0);
    if (fly > 0) {
      const fx = bx + fly * 220 * (1 + i * 0.1); const fy = by - fly * 120 + Math.sin(fly * 18) * 6;
      const fl2 = Math.sin(t * 24 + i) * 8;
      c.strokeStyle = '#10142e'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx - 12, fy + fl2); c.quadraticCurveTo(fx - 5, fy - 4, fx, fy); c.quadraticCurveTo(fx + 5, fy - 4, fx + 12, fy + fl2); c.stroke();
    } else if (scare < 99) {
      circ(c, bx, by - 6, 5, '#10142e'); poly(c, [[bx - 6, by - 6], [bx + 12 + Math.sin(t * 1.3 + i) * 2, by + 2], [bx - 4, by + 2]], '#10142e');
      if (frac(t * 0.3 + i * 0.2) < 0.05) circ(c, bx + 3, by - 7, 1.5, '#fff');
    }
  }
  // rickshaw
  for (const t0 of [1.2, 12.2, 23.2]) {
    const rt = t - t0; if (rt < 0 || rt > 6.5) continue;
    const rx = lerp(430, -110, rt / 6.5); const ry = 706;
    const dist = (430 - rx);
    c.save(); c.translate(rx, ry);
    // splash spray behind wheels
    for (let i = 0; i < 6; i++) circ(c, 40 + ((i * 7 + t * 40) % 24), 40 - ((t * 8 + i * 5) % 14), 2.5, 'rgba(180,200,255,0.6)');
    for (const wx of [-4, 54]) {
      c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.arc(wx, 30, 24, 0, 7); c.stroke();
      for (let k = 0; k < 6; k++) { const a = dist / 24 + (k * Math.PI) / 3; c.lineWidth = 1.5; c.beginPath(); c.moveTo(wx, 30); c.lineTo(wx - Math.cos(a) * 24, 30 + Math.sin(a) * 24); c.stroke(); }
    }
    poly(c, [[-14, 16], [60, 16], [60, 26], [-14, 26]], '#e8483f', 2);
    poly(c, [[0, 14], [50, 14], [44, -20], [6, -20]], '#2f9a8a', 2);
    poly(c, [[-4, -22], [52, -22], [46, -34], [2, -34]], '#f2d36b', 2); // canopy
    circ(c, 70, -2, 8, '#7a4a2e'); rect(c, 62, 6, 15, 16, '#e0a030');  // puller in raincoat
    c.strokeStyle = '#1f2f5e'; c.lineWidth = 6; const pd = Math.sin(dist / 10);
    c.beginPath(); c.moveTo(70, 22); c.lineTo(66 + pd * 8, 38); c.moveTo(72, 22); c.lineTo(76 - pd * 8, 38); c.stroke();
    c.restore();
  }
  // pedestrians with umbrellas (full walk cycles, vary speed, react to thunder)
  const peds = [
    { x0: 40, v: 22, col: '#e8483f', ubase: 705, cl: '#3b7bd9' },
    { x0: 360, v: -30, col: '#2f9a8a', ubase: 730, cl: '#d98a3b' },
    { x0: 200, v: 17, col: '#a35bd0', ubase: 760, cl: '#4a8f6a' },
  ];
  peds.forEach((p, i) => {
    const run = 1 + (Math.abs(t - 3.4) < 1 || Math.abs(t - 12.2) < 1 ? 0.8 : 0);
    const px = ((p.x0 + p.v * run * t + 200) % 700 + 700) % 700 - 160 + (p.v < 0 ? 0 : 0);
    const ph = t * 6 * (Math.abs(p.v) / 22) + i;
    const dirn = Math.sign(p.v);
    c.save(); c.translate(px, p.ubase); c.scale(dirn, 1);
    c.strokeStyle = OL; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -20); c.lineTo(Math.sin(ph) * 9, 14); c.moveTo(0, -20); c.lineTo(-Math.sin(ph) * 9, 14); c.stroke();
    c.strokeStyle = p.cl; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -20); c.lineTo(Math.sin(ph) * 9, 14); c.moveTo(0, -20); c.lineTo(-Math.sin(ph) * 9, 14); c.stroke();
    rrect(c, -9, -52 + Math.abs(Math.sin(ph)) * -2, 18, 34, 7, p.col, 2.5);
    circ(c, 0, -64 + Math.abs(Math.sin(ph)) * -2, 8, '#7a4a2e', 2.5);
    // umbrella tilts into the wind (+x)
    c.save(); c.translate(2, -58); c.rotate(0.25 * wnd + Math.sin(t * 5 + i) * 0.03);
    c.strokeStyle = OL; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -34); c.stroke();
    c.beginPath(); c.moveTo(-30, -34); c.quadraticCurveTo(0, -66, 30, -34); c.quadraticCurveTo(15, -40, 0, -34); c.quadraticCurveTo(-15, -40, -30, -34);
    c.fillStyle = ['#ff7a59', '#59c3ff', '#ffd45e'][i]; c.fill(); c.stroke();
    c.restore();
    c.restore();
  });
  // splash rings (puddles) + rain
  for (let i = 0; i < 26; i++) {
    const ph = frac(t * 1.7 + hash(i) * 3); const rx = hash(i * 3 + 1) * w; const ry = 640 + hash(i * 5 + 2) * 130;
    c.strokeStyle = `rgba(190,210,255,${0.55 * (1 - ph)})`; c.lineWidth = 2;
    c.beginPath(); c.ellipse(rx, ry, 3 + ph * 11, 1.5 + ph * 4, 0, 0, 7); c.stroke();
  }
  c.restore();
  // rain streaks (angle from wind: all consistent, falls down + blown to +x)
  c.strokeStyle = 'rgba(200,220,255,0.55)'; c.lineWidth = 2; c.lineCap = 'round';
  const slant = 0.16 + st.wind * 0.12;
  for (let i = 0; i < 80; i++) {
    const sp = 520 + hash(i) * 260;
    const y = ((t * sp + hash(i + 50) * 1000) % (h + 60)) - 30;
    const x = ((hash(i * 7) * (w + 140)) + y * slant * 0) - 40 + y * slant * 0.0;
    const xx = x + (y * slant);
    c.beginPath(); c.moveTo(((xx % (w + 80)) + w + 80) % (w + 80) - 40, y); c.lineTo((((xx % (w + 80)) + w + 80) % (w + 80)) - 40 + 7 * slant * 3, y + 22); c.stroke();
  }
  // lightning
  if (fl > 0.02) { c.fillStyle = `rgba(235,240,255,${fl * 0.8})`; c.fillRect(0, 0, w, h); }
  if (fl > 0.4) { // bolt
    c.strokeStyle = `rgba(255,255,255,${fl})`; c.lineWidth = 5; c.beginPath(); c.moveTo(250, 0); c.lineTo(232, 90); c.lineTo(262, 100); c.lineTo(226, 210); c.stroke();
  }
}

// ------------------------------------------------------------------ interior
function drawDoor(c: CanvasRenderingContext2D, st: WorldState) {
  const x0 = 10; const dw = 190; const top = 380; const bot = WALL_BASE;
  // frame
  rect(c, x0 - 22, top - 24, dw + 44, bot - top + 24, '#4a3a58', 5);
  // corridor behind (with warm spill + moving shadows)
  rect(c, x0, top, dw, bot - top, '#1d2447');
  rect(c, x0, top, dw, 110, '#171c3c');
  rect(c, x0, bot - 90, dw, 90, '#2a3160');
  rect(c, x0 + 120, top + 70, 52, 90, '#3d4b86'); // far window in corridor
  // door leaf hinged on the left, opens away from the camera (perspective)
  const th = st.door;
  const free = x0 + dw * Math.cos(th);
  const sc = 1 - 0.12 * Math.sin(th);
  const tl = top + (1 - sc) * 0.5 * (bot - top) * 0.55; const bl = bot - (1 - sc) * 0.5 * (bot - top) * 0.2;
  poly(c, [[x0, top], [free, tl], [free, bl], [x0, bot]], '#8b5e42', 5);
  if (Math.cos(th) > 0.12) { // panels + knob
    const f = Math.cos(th);
    const pw = (dw - 50) * f;
    c.fillStyle = 'rgba(40,20,20,0.18)';
    c.fillRect(x0 + 25 * f, top + 40, pw, 260); c.fillRect(x0 + 25 * f, top + 340, pw, 380);
    circ(c, free - 20 * f, top + 480, 9, '#f2d36b', 3);
  }
  // light spilling from the gap
  if (th > 0.05) {
    poly(c, [[free, tl], [x0 + dw + 90 * Math.sin(th), top - 30], [x0 + dw + 90 * Math.sin(th), bot + 120], [free, bl]], 'rgba(255,225,150,0.10)');
  }
}

function clock(c: CanvasRenderingContext2D, st: WorldState) {
  const x = 392; const y = 300; const r = 54; const t = st.t;
  circ(c, x, y, r + 8, '#2c2438', 5); circ(c, x, y, r, '#f7f0e0', 3);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; c.strokeStyle = '#2c2438'; c.lineWidth = i % 3 ? 2 : 4; c.beginPath(); c.moveTo(x + Math.sin(a) * (r - 6), y - Math.cos(a) * (r - 6)); c.lineTo(x + Math.sin(a) * (r - 13), y - Math.cos(a) * (r - 13)); c.stroke(); }
  const sec = Math.floor(t) + smooth((frac(t) - 0.0) * 8) * 1; // ticking hand
  const hand = (a: number, l: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); c.stroke(); };
  hand(5.2 + t * 0.0005, 28, 5, '#2c2438'); hand(1.0 + t * 0.0105, 40, 4, '#2c2438'); hand((sec / 60) * 6.283, 44, 2, '#e8483f');
  circ(c, x, y, 4, '#e8483f');
}

function picture(c: CanvasRenderingContext2D, st: WorldState) {
  const sw = st.picSwing + Math.sin(st.t * 0.9) * 0.004;
  c.save(); c.translate(335, 440); c.rotate(sw);
  c.strokeStyle = OL; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(-48, 46); c.moveTo(0, 0); c.lineTo(48, 46); c.stroke();
  rect(c, -62, 46, 124, 150, '#5a3f2e', 5); rect(c, -50, 58, 100, 126, '#cfe0d0', 3);
  // a little sunny hill painting
  circ(c, 20, 90, 14, '#ffd45e'); poly(c, [[-50, 184], [-10, 120], [20, 150], [50, 130], [50, 184]], '#4aa070', 2);
  c.restore();
}

function neonSign(c: CanvasRenderingContext2D, st: WorldState) {
  const on = st.neon * (0.88 + 0.12 * Math.sin(st.t * 60) * (hash(Math.floor(st.t * 20)) > 0.9 ? 1 : 0));
  const x = 232; const y = 706;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const col = on > 0.3 ? '#ff4fd8' : '#4b3a63';
  const sh = on > 0.3 ? 'rgba(255,79,216,0.35)' : null;
  c.font = '900 80px Impact, "Arial Black", sans-serif'; c.textAlign = 'left';
  if (sh) { c.strokeStyle = sh; c.lineWidth = 22; c.strokeText('2026', x, y); }
  c.strokeStyle = col; c.lineWidth = 7; c.strokeText('2026', x, y);
  if (on > 0.3) { c.strokeStyle = '#ffd0f4'; c.lineWidth = 2.5; c.strokeText('2026', x, y); }
  // bolt
  c.strokeStyle = on > 0.3 ? '#35e6ff' : '#3a4a63'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(x + 232, y - 80); c.lineTo(x + 210, y - 36); c.lineTo(x + 234, y - 36); c.lineTo(x + 212, y + 6); c.stroke();
}

function shelf(c: CanvasRenderingContext2D, st: WorldState) {
  const sh = st.shelfShake;
  const y = 900;
  rect(c, 240, y, 280, 18, '#5a3f2e', 4);
  poly(c, [[270, y + 18], [270, y + 60], [300, y + 18]], '#4a3324', 3); poly(c, [[490, y + 18], [490, y + 60], [460, y + 18]], '#4a3324', 3);
  // books (wobble on thunder / slam)
  const cols = ['#e8483f', '#3b7bd9', '#f2d36b', '#4aa070'];
  for (let i = 0; i < 4; i++) { c.save(); c.translate(262 + i * 20, y); c.rotate(sh * (0.06 + i * 0.01) * (i % 2 ? 1 : -1)); rect(c, -9, -70 - i * 4, 18, 70 + i * 4, cols[i], 3); c.restore(); }
  // plant pot with leaves swaying
  c.save(); c.translate(500, y); c.rotate(sh * 0.05);
  poly(c, [[-26, 0], [26, 0], [20, -40], [-20, -40]], '#d9714e', 4);
  for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6 + Math.sin(st.t * 2 + i) * 0.06 + st.wind * 0.04; c.save(); c.translate(0, -40); c.rotate(a); c.beginPath(); c.ellipse(0, -34, 12, 36, 0, 0, 7); c.fillStyle = i % 2 ? '#3a9a62' : '#2f8454'; c.fill(); c.strokeStyle = OL; c.lineWidth = 3; c.stroke(); c.restore(); }
  c.restore();
  // bluetooth speaker pulses on the beat
  const b = st.beat; const bx = 372;
  rrect(c, bx - 40, y - 118, 80, 118, 12, '#262234', 5);
  for (const [cy, r] of [[y - 82, 21], [y - 36, 28]] as number[][]) {
    const rr = r * (1 + 0.09 * b);
    circ(c, bx, cy, rr, '#15121f', 3); circ(c, bx, cy, rr * 0.55, '#3a3350', 0); circ(c, bx - 3, cy - 3, rr * 0.18, '#6b628a', 0);
  }
  if (st.neon > 0.3) for (let i = 0; i < 5; i++) { const hgt = 4 + 14 * Math.abs(Math.sin(st.beatN * 3.14 + i * 1.3)) * (0.5 + b); rect(c, bx - 32 + i * 14, y - 112 - 0 + (14 - hgt) * 0 - 6, 8, 5, 'rgba(0,0,0,0)'); rect(c, bx - 30 + i * 13, y - 124 - hgt, 9, hgt, i % 2 ? '#35e6ff' : '#ff4fd8'); }
}

function bulb(c: CanvasRenderingContext2D, st: WorldState) {
  const x0 = 250;
  c.save(); c.translate(x0, 0); c.rotate(st.swing);
  c.strokeStyle = OL; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 300); c.stroke();
  poly(c, [[-14, 296], [14, 296], [56, 358], [-56, 358]], '#2a3a5e', 5);
  poly(c, [[-14, 296], [14, 296], [24, 324], [8, 328], [-6, 310]], 'rgba(255,255,255,0.18)');
  const p = st.power;
  circ(c, 0, 364, 17, p > 0.2 ? '#fff1b5' : '#6d7494', 4);
  c.restore();
}

function fan(c: CanvasRenderingContext2D, st: WorldState) {
  const x = 760;
  rect(c, x - 5, 0, 10, 40, '#2c2438', 3);
  // motor
  rrect(c, x - 34, 36, 68, 26, 10, '#3a3358', 4);
  c.save(); c.translate(x, 54); c.scale(1, 0.2);
  const wob = Math.sin(st.t * 3.3) * 0.02 * (st.fanSpeed > 2 ? 1 : 0);
  for (let i = 0; i < 4; i++) {
    c.save(); c.rotate(st.fan + (i * Math.PI) / 2 + wob);
    c.fillStyle = st.fanSpeed > 6 ? 'rgba(210,200,230,0.55)' : '#cfc6e0'; c.beginPath(); c.roundRect(28, -26, 220, 52, 26); c.fill();
    c.strokeStyle = OL; c.lineWidth = st.fanSpeed > 6 ? 5 : 14; c.stroke();
    c.restore();
  }
  c.restore();
  circ(c, x, 58, 20, '#ffd45e', 4);
  // pull-chain (swings)
  c.strokeStyle = '#2c2438'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 14, 62); c.lineTo(x + 18 + st.swing * 40, 120); c.stroke(); circ(c, x + 18 + st.swing * 40, 124, 5, '#ffd45e', 2);
}

function curtains(c: CanvasRenderingContext2D, st: WorldState) {
  const t = st.t; const wd = st.wind;
  const top = 186; const bot = 1010;
  c.strokeStyle = OL; c.lineWidth = 6; c.beginPath(); c.moveTo(470, top - 8); c.lineTo(1050, top - 8); c.stroke();
  circ(c, 466, top - 8, 10, '#f2d36b', 3); circ(c, 1054, top - 8, 10, '#f2d36b', 3);
  const panel = (x0: number, x1: number, side: number) => {
    const pts: number[][] = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const y = top + ((bot - top) * i) / n; const k = i / n;
      const bil = (Math.sin(t * 1.6 + k * 4 + side) * 0.5 + 0.5) * wd * 38 * k * k + Math.sin(t * 0.8 + k * 2) * 3 * k;
      pts.push([x1 + bil, y]);
    }
    const back: number[][] = [];
    for (let i = n; i >= 0; i--) { const y = top + ((bot - top) * i) / n; const k = i / n; const bil = (Math.sin(t * 1.6 + k * 4 + side) * 0.5 + 0.5) * wd * 38 * k * k * 0.8; back.push([x0 + bil, y]); }
    poly(c, [...pts, ...back], '#c8567a', 5);
    c.strokeStyle = 'rgba(120,30,70,0.35)'; c.lineWidth = 7;
    for (let f = 1; f < 4; f++) {
      c.beginPath();
      for (let i = 0; i <= n; i++) { const y = top + ((bot - top) * i) / n; const k = i / n; const bil = (Math.sin(t * 1.6 + k * 4 + side + f * 0.4) * 0.5 + 0.5) * wd * 38 * k * k; const x = lerp(x0, x1, f / 4) + bil; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke();
    }
  };
  panel(486, 586, 0); panel(912, 1012, 2);
}

function windowFrame(c: CanvasRenderingContext2D, st: WorldState) {
  const { x, y, w, h } = WIN;
  rect(c, x - 18, y - 18, w + 36, h + 36, '#e9e2f2', 6);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); outside(c, st); c.restore();
  // glass: reflection bands + running droplets
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = 'rgba(255,255,255,0.08)'; poly(c, [[x + 40, y], [x + 120, y], [x + 20, y + h], [x - 60, y + h]], 'rgba(255,255,255,0.07)');
  poly(c, [[x + 170, y], [x + 190, y], [x + 90, y + h], [x + 70, y + h]], 'rgba(255,255,255,0.06)');
  for (let i = 0; i < 12; i++) {
    const dx = x + 20 + hash(i * 3) * (w - 40); const ph = frac(st.t * (0.09 + hash(i) * 0.08) + hash(i + 7));
    const stop = Math.floor(ph * 4) / 4; const dy = y + (stop + Math.pow(frac(ph * 4), 3) * 0.25) * h;
    c.fillStyle = 'rgba(210,230,255,0.55)'; c.beginPath(); c.ellipse(dx, dy, 3.5, 5.5, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(210,230,255,0.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(dx, dy - 40 * clamp(frac(ph * 4) * 2)); c.lineTo(dx, dy); c.stroke();
  }
  c.restore();
  // frame cross + sill
  rect(c, x + w / 2 - 6, y, 12, h, '#e9e2f2', 4); rect(c, x, y + h * 0.42 - 6, w, 12, '#e9e2f2', 4);
  rect(c, x - 30, y + h + 14, w + 60, 26, '#d8cfe8', 5);
  // rain drips on the sill ledge (gravity)
  for (let i = 0; i < 6; i++) { const p = frac(st.t * 0.7 + i * 0.31); circ(c, x + 40 + i * 62, y + h + 40 + p * p * 40, 3, `rgba(190,215,255,${1 - p})`); }
}

function sofaAndCat(c: CanvasRenderingContext2D, st: WorldState) {
  const t = st.t;
  // sofa
  rrect(c, 800, 1040, 340, 260, 36, '#2f6f7c', 6);
  rrect(c, 820, 1090, 140, 170, 30, '#3a8795', 4); rrect(c, 970, 1090, 140, 170, 30, '#3a8795', 4);
  rrect(c, 790, 1250, 360, 150, 30, '#2f6f7c', 6);
  c.save(); c.beginPath(); c.roundRect(790, 1250, 360, 150, 30); c.clip(); c.fillStyle = 'rgba(15,10,40,0.22)'; c.fillRect(1010, 1250, 200, 150); c.restore();
  rect(c, 810, 1400, 18, 70, '#3a2a2a', 4); rect(c, 1110, 1400, 18, 70, '#3a2a2a', 4);
  // cushion
  c.save(); c.translate(1050, 1196); c.rotate(-0.2); rrect(c, -48, -48, 96, 96, 18, '#f2d36b', 5); c.restore();
  // cat
  const cx = 925; const cy = 1258;
  const arch = st.cat.arch; const bob = st.cat.bob;
  c.save(); c.translate(cx, cy);
  // tail (swish on a cycle; tap on beat)
  const tw = Math.sin(t * 2.1) * 0.5 + (st.beat * 0.4);
  c.strokeStyle = OL; c.lineWidth = 30; c.lineCap = 'round'; c.beginPath(); c.moveTo(34, -10); c.quadraticCurveTo(80, -10 + tw * 20, 70 + arch * 10, -80 + tw * 40 - arch * 20); c.stroke();
  c.strokeStyle = '#2b2538'; c.lineWidth = 22; c.beginPath(); c.moveTo(34, -10); c.quadraticCurveTo(80, -10 + tw * 20, 70 + arch * 10, -80 + tw * 40 - arch * 20); c.stroke();
  // body
  const body = (cc: CanvasRenderingContext2D) => { cc.ellipse(0, -44, 50 * (1 + arch * 0.12), 56 * (1 + arch * 0.1), 0, 0, 7); };
  c.beginPath(); body(c); c.fillStyle = '#2b2538'; c.fill();
  c.save(); c.beginPath(); body(c); c.clip(); c.beginPath(); body(c); c.translate(-9, -7); body(c); c.fillStyle = '#17131f'; c.fill('evenodd'); c.restore();
  c.beginPath(); body(c); c.strokeStyle = OL; c.lineWidth = 5; c.stroke();
  if (arch > 0.1) { // fur puffs: spiky outline
    c.fillStyle = '#2b2538'; for (let i = 0; i < 9; i++) { const a = -Math.PI + (i / 8) * Math.PI; const rr = 56; poly(c, [[Math.cos(a - 0.12) * rr, -44 + Math.sin(a - 0.12) * rr], [Math.cos(a) * (rr + 22 * arch), -44 + Math.sin(a) * (rr + 22 * arch)], [Math.cos(a + 0.12) * rr, -44 + Math.sin(a + 0.12) * rr]], '#2b2538', 3); }
  }
  // chest + paws
  c.beginPath(); c.ellipse(0, -26, 22, 32, 0, 0, 7); c.fillStyle = '#f4efe6'; c.fill();
  for (const px of [-18, 18]) { c.beginPath(); c.ellipse(px, 2, 14, 10, 0, 0, 7); c.fillStyle = '#f4efe6'; c.fill(); c.strokeStyle = OL; c.lineWidth = 3.5; c.stroke(); }
  // head (bobs to the phonk beat)
  c.save(); c.translate(-4, -106 + bob * 4); c.rotate(st.cat.look * 0.4 + Math.sin(st.beatN * Math.PI) * (st.neon > 0.3 ? 0.14 : 0));
  const earF = Math.sin(t * 0.9 + 3) > 0.96 ? 0.2 : 0; // ear flick
  for (const s of [-1, 1]) {
    const flick = s > 0 ? earF * 6 : 0;
    poly(c, [[s * 12, -22], [s * 40 + flick, -62 - arch * 4], [s * 38, -10]], '#2b2538', 4);
    poly(c, [[s * 18, -22], [s * 36 + flick, -50], [s * 34, -14]], '#e08aa0');
  }
  c.beginPath(); c.ellipse(0, 0, 44, 36, 0, 0, 7); c.fillStyle = '#2b2538'; c.fill();
  c.save(); c.beginPath(); c.ellipse(0, 0, 44, 36, 0, 0, 7); c.clip(); c.beginPath(); c.ellipse(0, 0, 44, 36, 0, 0, 7); c.translate(-7, -5); c.ellipse(0, 0, 44, 36, 0, 0, 7); c.fillStyle = '#17131f'; c.fill('evenodd'); c.restore();
  c.beginPath(); c.ellipse(0, 0, 44, 36, 0, 0, 7); c.strokeStyle = OL; c.lineWidth = 5; c.stroke();
  const blink = frac(t / 3.3 + 0.2) > 0.972 ? 1 : 0;
  const half = st.neon > 0.3 ? 0.55 : 0;
  for (const s of [-1, 1]) {
    const open = (blink ? 0.05 : 1) * (1 - half * 0.5) * (1 + arch * 0.3);
    c.save(); c.translate(s * 17, -3); c.beginPath(); c.ellipse(0, 0, 11, 12 * open, 0, 0, 7); c.fillStyle = '#9be37a'; c.fill(); c.strokeStyle = OL; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#0c0912'; c.beginPath(); c.ellipse(st.cat.look * 4, 0, 3 * (1 - arch * 0.5) + 0.8, 10 * open, 0, 0, 7); c.fill(); circ(c, -3, -4 * open, 2.4, '#fff'); c.restore();
  }
  poly(c, [[-5, 8], [5, 8], [0, 14]], '#e08aa0', 2);
  c.strokeStyle = OL; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(-6, 22, -12, 16); c.moveTo(0, 14); c.quadraticCurveTo(6, 22, 12, 16); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(s * 20, 12 + i * 3); c.lineTo(s * 52, 8 + i * 8 - 4); c.stroke(); }
  c.restore();
  c.restore();
}

function sideTable(c: CanvasRenderingContext2D, st: WorldState) {
  const x = 745; const top = 1215; const wd = 140;
  // contact shadow
  c.fillStyle = 'rgba(14,10,30,0.4)'; c.beginPath(); c.ellipse(x + wd / 2, FLOOR_Y + 2, 84, 11, 0, 0, 7); c.fill();
  rect(c, x + 14, top + 14, 14, FLOOR_Y - top - 14, '#5a3f2e', 4); rect(c, x + wd - 28, top + 14, 14, FLOOR_Y - top - 14, '#5a3f2e', 4);
  rrect(c, x, top, wd, 22, 6, '#8b5e42', 5);
  rect(c, x + 14, top + 22, wd - 28, 12, '#6e4a34', 3);
  // phone (glows + buzzes)
  const buzz = (st.phone > 0.01) ? Math.sin(st.t * 90) * 2 * st.phone : 0;
  rrect(c, x + 12 + buzz, top - 8, 44, 8, 3, '#1b1626', 3);
  if (st.phone > 0.01 || frac(st.t / 7) < 0.02) { c.fillStyle = 'rgba(150,220,255,0.35)'; c.beginPath(); c.ellipse(x + 34 + buzz, top - 6, 36, 8, 0, 0, 7); c.fill(); }
  // cup (if not held)
  if (st.cup && !st.cup.held) drawCup(c, st.cup.x, st.cup.y, 0, st);
  c.strokeStyle = 'rgba(0,0,0,0)';
}

export function drawCup(c: CanvasRenderingContext2D, x: number, y: number, tilt: number, st: WorldState, steam = true) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  if (steam && st.heat > 0.02) { // steam rises and drifts downwind (+x)
    for (let i = 0; i < 4; i++) {
      const p = frac(st.t * 0.6 + i * 0.25); const sx = Math.sin(p * 8 + i) * 6 + p * 26 * (0.4 + st.wind * 0.5);
      c.strokeStyle = `rgba(235,240,255,${(1 - p) * 0.8 * st.heat})`; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(sx - 6 + (i - 1.5) * 10, -38 - p * 70); c.quadraticCurveTo(sx + 5 + (i - 1.5) * 10, -48 - p * 70, sx + (i - 1.5) * 10, -58 - p * 80); c.stroke();
    }
  }
  poly(c, [[-26, -36], [26, -36], [21, 0], [-21, 0]], '#fbfbff', 4.5);
  c.save(); c.beginPath(); c.moveTo(-26, -36); c.lineTo(26, -36); c.lineTo(21, 0); c.lineTo(-21, 0); c.closePath(); c.clip(); c.fillStyle = '#d8d2e8'; c.fillRect(8, -40, 30, 44); c.fillStyle = '#e8483f'; c.fillRect(-30, -22, 60, 8); c.restore();
  c.beginPath(); c.ellipse(0, -36, 26, 6, 0, 0, 7); c.fillStyle = '#6b3d22'; c.fill(); c.strokeStyle = OL; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.arc(28, -20, 12, -1.5, 1.5); c.lineWidth = 6; c.stroke();
  c.restore();
}

// ------------------------------------------------------------------ main
export function drawWorldBack(c: CanvasRenderingContext2D, st: WorldState) {
  const t = st.t;
  // wall
  rect(c, -420, -20, W + 840, WALL_BASE + 20, '#8e98c2');
  // wainscot
  rect(c, -420, 1030, W + 840, WALL_BASE - 1030, '#6f7aa8');
  rect(c, -420, 1024, W + 840, 12, '#a9b2d8', 3);
  for (let x = -400; x < W + 400; x += 150) rect(c, x, 1060, 110, 190, 'rgba(20,20,60,0.12)');
  rect(c, -420, 0, W + 840, 40, '#6a5a86'); // crown
  // wall paper subtle stripes
  c.fillStyle = 'rgba(255,255,255,0.05)'; for (let x = -400; x < W + 400; x += 90) c.fillRect(x, 40, 34, 990);
  // floor
  rect(c, -420, WALL_BASE, W + 840, H - WALL_BASE + 40, '#b98a60');
  rect(c, -420, WALL_BASE, W + 840, 22, '#4a3324');
  for (let i = 0; i < 10; i++) {
    const y = WALL_BASE + 22 + i * i * 4.4 + i * 14;
    c.fillStyle = 'rgba(60,30,20,0.28)'; c.fillRect(-420, y, W + 840, 3);
  }
  for (let r = 0; r < 9; r++) for (let k = 0; k < 14; k++) {
    const y = WALL_BASE + 22 + r * r * 4.4 + r * 14; const nx = (k * 140 + (r % 2) * 70 - 420);
    c.fillStyle = 'rgba(60,30,20,0.2)'; c.fillRect(nx, y, 3, r * 9 + 16);
  }
  // rug
  c.save(); c.beginPath(); c.moveTo(60, 1560); c.lineTo(1020, 1560); c.lineTo(1120, 1850); c.lineTo(-40, 1850); c.closePath();
  c.fillStyle = '#6a4a86'; c.fill(); c.strokeStyle = OL; c.lineWidth = 5; c.stroke();
  c.beginPath(); c.moveTo(100, 1585); c.lineTo(980, 1585); c.lineTo(1070, 1828); c.lineTo(10, 1828); c.closePath(); c.strokeStyle = '#f2d36b'; c.lineWidth = 6; c.stroke();
  c.restore();

  // door, window etc.
  drawDoor(c, st);
  clock(c, st);
  picture(c, st);
  neonSign(c, st);
  shelf(c, st);
  windowFrame(c, st);
  curtains(c, st);
  // ceiling LED strip (neon)
  rect(c, -420, 40, W + 840, 8, st.neon > 0.3 ? '#35e6ff' : '#4a4468');
  sofaAndCat(c, st);
  fan(c, st);
  bulb(c, st);
  sideTable(c, st);
  void t; void alpha; void mix; void H;
}

/** grade + light pools: drawn after the back layer, before characters */
export function drawLighting(c: CanvasRenderingContext2D, st: WorldState) {
  c.save();
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = st.mul; c.fillRect(-420, -20, W + 840, H + 40);
  c.restore();
  c.save();
  c.globalCompositeOperation = 'screen';
  // pendulum lamp (main light, camera-left): two flat bands of light
  if (st.power > 0.02) {
    const a = st.swing; const lx = 250 + Math.sin(a) * 364; const ly = Math.cos(a) * 364;
    c.fillStyle = `rgba(255,205,120,${0.13 * st.power})`;
    poly(c, [[lx - 30, ly], [lx + 30, ly], [lx + 330, FLOOR_Y + 80], [lx - 330, FLOOR_Y + 80]], c.fillStyle as string);
    c.fillStyle = `rgba(255,215,140,${0.12 * st.power})`;
    poly(c, [[lx - 20, ly], [lx + 20, ly], [lx + 170, FLOOR_Y + 80], [lx - 170, FLOOR_Y + 80]], c.fillStyle as string);
    c.fillStyle = `rgba(255,200,110,${0.2 * st.power})`; c.beginPath(); c.ellipse(lx + 120, FLOOR_Y + 40, 330, 70, 0, 0, 7); c.fill();
    c.fillStyle = `rgba(255,230,170,${0.9 * st.power})`; c.beginPath(); c.arc(lx, ly + 2, 24, 0, 7); c.fill();
  }
  // moonlight through the window (cool) lands as a parallelogram on the floor, shifts with flash
  c.fillStyle = `rgba(140,170,255,${0.08 + st.flash * 0.25})`;
  poly(c, [[600, 1350], [900, 1350], [820, 1850], [380, 1850]], c.fillStyle as string);
  // neon spill: magenta from the left sign, cyan from the ceiling strip on the right
  if (st.neon > 0.02) {
    const n = st.neon; const pl = 0.9 + 0.1 * st.beat;
    c.fillStyle = `rgba(255,60,200,${0.20 * n * pl})`; c.fillRect(-420, 560, 940, 430);
    c.fillStyle = `rgba(255,60,200,${0.18 * n * pl})`; c.beginPath(); c.ellipse(260, FLOOR_Y + 20, 420, 110, 0, 0, 7); c.fill();
    c.fillStyle = `rgba(40,230,255,${0.12 * n})`; c.fillRect(-420, 40, W + 840, 260);
    c.fillStyle = `rgba(40,230,255,${0.16 * n})`; c.beginPath(); c.ellipse(860, FLOOR_Y + 60, 380, 90, 0, 0, 7); c.fill();
  }
  c.restore();
  if (st.flash > 0.01) { c.fillStyle = `rgba(210,225,255,${st.flash * 0.28})`; c.fillRect(-420, -20, W + 840, H + 40); }
}

export function drawWorldFront(c: CanvasRenderingContext2D, st: WorldState) {
  const t = st.t; const wd = st.wind;
  // foreground hanging plant (k 1.5) — sways downwind
  c.save(); c.translate(-st.camX * 0.5, 0);
  const x0 = 1000;
  c.strokeStyle = OL; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, -10); c.lineTo(x0, 150); c.stroke();
  poly(c, [[x0 - 40, 150], [x0 + 40, 150], [x0 + 30, 215], [x0 - 30, 215]], '#d9714e', 5);
  for (let i = 0; i < 6; i++) {
    const bx = x0 - 30 + i * 12; const len = 140 + hash(i) * 150;
    c.strokeStyle = OL; c.lineWidth = 9; c.beginPath();
    const sw = Math.sin(t * 1.4 + i * 0.8) * 8 + wd * 22;
    c.moveTo(bx, 205); c.quadraticCurveTo(bx + sw * 0.5, 205 + len * 0.5, bx + sw, 205 + len); c.stroke();
    c.strokeStyle = i % 2 ? '#3a9a62' : '#2f8454'; c.lineWidth = 5; c.beginPath(); c.moveTo(bx, 205); c.quadraticCurveTo(bx + sw * 0.5, 205 + len * 0.5, bx + sw, 205 + len); c.stroke();
    for (let k = 1; k <= 4; k++) { const f = k / 4.4; const lx = bx + sw * f * f * 1.0 + Math.sin(t * 2 + k) * 2; circ(c, lx + (k % 2 ? 7 : -7), 205 + len * f, 9, i % 2 ? '#43b574' : '#34996a', 2.5); }
  }
  c.restore();
  // dust motes drift in lamp light (k 1.3)
  c.save();
  for (let i = 0; i < 26; i++) {
    const sp = 6 + hash(i) * 10; const x = ((hash(i * 3) * 1300 + t * sp + st.camX * -0.3) % 1300) - 110;
    const y = ((hash(i * 5 + 1) * 1900 + t * (8 + hash(i + 3) * 10)) % 1900);
    c.fillStyle = `rgba(255,240,210,${0.15 + 0.2 * hash(i + 11)})`; c.beginPath(); c.arc(x, y, 2 + hash(i + 9) * 3, 0, 7); c.fill();
  }
  c.restore();
}
