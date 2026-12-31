// The living background: every element moves, reacts, or can be used. One wind direction (+x), one key light (upper-left).
import { C, TAU, clamp, hash, sstep, setGrade, rgba, lerp, getGrade, Grade } from './util';
import { Ctx, PAL, cel, KEY_LIGHT, roundRectPath } from './draw';

export interface WS {
  t: number; camX: number; wind: number; flash: number; neon: number; beat: number; door: number;
  cup: number; slamT: number; lampOn: number; fanOn: number; rain: number; zoom: number;
}
export const WIN = { x: 470, y: 330, w: 560, h: 790 };
export const DOOR = { x0: 1330, x1: 1660, top: 560, base: 1400 };
export const WALL_BASE = 1400;
const REF = 1180;
const INK = PAL.ink;
const fr = (x: number) => x - Math.floor(x);

function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, shade: string | null = null, ol = 6, r = 0, off = 14) {
  cel(ctx, (dx, dy) => roundRectPath(ctx, x + dx, y + dy, w, h, r), C(fill), shade ? C(shade) : null, KEY_LIGHT, off, ol);
}

const outsideGrade = (flash: number): Grade => ({ tint: [205, 220, 255], amt: 0.45, mul: 0.95 + flash * 0.5 });

// ---------------- OUTSIDE (through the window) ----------------
function drawOutside(ctx: Ctx, ws: WS) {
  const { t } = ws;
  const wx = WIN.x, wy = WIN.y, ww = WIN.w, wh = WIN.h;
  const roadY = wy + wh - 150;
  const prevG = getGrade();
  setGrade(outsideGrade(ws.flash));
  ctx.save();
  ctx.beginPath(); ctx.rect(wx, wy, ww, wh); ctx.clip();
  const dcam = ws.camX - REF;
  const layer = (p: number, fn: () => void) => { ctx.save(); ctx.translate((1 - p) * dcam, 0); fn(); ctx.restore(); };

  // SKY (slowest): cel bands
  layer(0.12, () => {
    ctx.fillStyle = C('#141c40'); ctx.fillRect(wx - 80, wy, ww + 160, wh);
    ctx.fillStyle = C('#1d2858'); ctx.fillRect(wx - 80, wy + 250, ww + 160, 260);
    ctx.fillStyle = C('#2b3a72'); ctx.fillRect(wx - 80, wy + 470, ww + 160, 330);
    // moon behind clouds
    ctx.fillStyle = C('#f3f0d8'); ctx.beginPath(); ctx.arc(wx + 420, wy + 150, 46, 0, TAU); ctx.fill();
    ctx.fillStyle = C('#f3f0d8', 0.18); ctx.beginPath(); ctx.arc(wx + 420, wy + 150, 78, 0, TAU); ctx.fill();
    // drifting clouds (wind +x)
    for (let i = 0; i < 4; i++) {
      const cx0 = wx - 200 + ((t * (14 + i * 6) + i * 260) % (ww + 460));
      const cy = wy + 80 + i * 78 + hash(i) * 30;
      ctx.fillStyle = C(i % 2 ? '#3a4678' : '#2f3a6a');
      ctx.beginPath();
      ctx.ellipse(cx0, cy, 120, 32, 0, 0, TAU); ctx.ellipse(cx0 - 60, cy + 8, 70, 26, 0, 0, TAU); ctx.ellipse(cx0 + 70, cy + 10, 80, 24, 0, 0, TAU);
      ctx.fill();
    }
    // lightning bolt
    if (ws.flash > 0.25) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(wx + 190, wy); ctx.lineTo(wx + 160, wy + 130); ctx.lineTo(wx + 205, wy + 150); ctx.lineTo(wx + 150, wy + 330); ctx.stroke();
    }
  });
  // FAR skyline
  layer(0.25, () => {
    for (let i = 0; i < 9; i++) {
      const bx = wx - 40 + i * 78, bh = 220 + hash(i * 3) * 200, bw = 74;
      ctx.fillStyle = C('#27315f'); ctx.fillRect(bx, roadY - bh, bw, bh + 20);
      for (let j = 0; j < 8; j++) for (let k = 0; k < 3; k++) {
        const on = hash(i * 17 + j * 5 + k) > 0.55;
        const flick = hash(i * 7 + j + Math.floor(t * 0.5 + i)) > 0.96;
        if (on && !flick) { ctx.fillStyle = C('#f6d27a', 0.9); ctx.fillRect(bx + 10 + k * 20, roadY - bh + 14 + j * 28, 11, 14); }
      }
    }
  });
  // MID buildings
  layer(0.45, () => {
    for (let i = 0; i < 5; i++) {
      const bx = wx - 30 + i * 140, bh = 260 + hash(i * 9 + 2) * 170, bw = 128;
      ctx.fillStyle = C(i % 2 ? '#3a4678' : '#334070'); ctx.fillRect(bx, roadY - bh, bw, bh + 20);
      ctx.fillStyle = C('#242d58'); ctx.fillRect(bx + bw - 22, roadY - bh, 22, bh + 20);
      ctx.fillRect(bx + 20, roadY - bh - 26, 40, 26); // water tank
      for (let j = 0; j < 7; j++) for (let k = 0; k < 3; k++) {
        const on = hash(i * 13 + j * 3 + k + 40) > 0.5;
        if (on) { ctx.fillStyle = C(hash(i + j) > 0.7 ? '#ffe9a8' : '#f2c46a'); ctx.fillRect(bx + 14 + k * 32, roadY - bh + 22 + j * 34, 20, 20); }
      }
      // laundry line on one building: waves with wind
      if (i === 1) {
        for (let c = 0; c < 4; c++) {
          const lx = bx + 8 + c * 28, sw = Math.sin(t * 3 + c) * 4 * (0.5 + ws.wind);
          ctx.fillStyle = C(['#e46b6b', '#f1d36a', '#7fc4e8', '#e8e8f0'][c]);
          ctx.beginPath(); ctx.moveTo(lx, roadY - bh + 250); ctx.lineTo(lx + 18, roadY - bh + 250); ctx.lineTo(lx + 22 + sw, roadY - bh + 290); ctx.lineTo(lx + 4 + sw, roadY - bh + 292); ctx.fill();
        }
      }
    }
  });
  // PALM tree (swaying with wind)
  layer(0.62, () => {
    const bx = wx + 470, by = roadY + 10;
    const sway = (0.1 + ws.wind * 0.22) * Math.sin(t * 1.9) + ws.wind * 0.14;
    ctx.strokeStyle = C('#241a2a'); ctx.lineWidth = 26; ctx.lineCap = 'round';
    const tx = bx + sway * 120, ty = by - 420;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + sway * 30, by - 220, tx, ty); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.5 + sway * 0.9 + Math.sin(t * 2.6 + i) * 0.05;
      ctx.strokeStyle = C(i % 2 ? '#1b4a47' : '#235a52'); ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(tx, ty);
      const ex = tx + Math.cos(a) * 130, ey = ty + Math.sin(a) * 90 + 50;
      ctx.quadraticCurveTo(tx + Math.cos(a) * 70, ty + Math.sin(a) * 90 - 20, ex, ey); ctx.stroke();
    }
    // falling leaf (gravity, slower than stone)
    const lp = fr(t * 0.18);
    ctx.fillStyle = C('#2b6a55'); ctx.save(); ctx.translate(tx - 20 + lp * 140 + Math.sin(lp * 18) * 18, ty + 60 + lp * 420); ctx.rotate(Math.sin(lp * 14)); ctx.beginPath(); ctx.ellipse(0, 0, 14, 5, 0, 0, TAU); ctx.fill(); ctx.restore();
  });
  // STREET layer
  layer(0.85, () => {
    ctx.fillStyle = C('#222a4c'); ctx.fillRect(wx - 150, roadY, ww + 300, 200);
    ctx.fillStyle = C('#3a4472'); ctx.fillRect(wx - 150, roadY, ww + 300, 22);
    // wet road reflections of streetlights
    ctx.fillStyle = C('#f6d27a', 0.28); ctx.fillRect(wx + 70, roadY + 40, 26, 90); ctx.fillRect(wx + 380, roadY + 40, 22, 80);
    // lane dashes
    ctx.fillStyle = C('#9aa6d0', 0.6);
    for (let i = 0; i < 9; i++) ctx.fillRect(wx - 100 + i * 100, roadY + 78, 56, 6);
    // streetlights (flicker)
    for (const lx of [wx + 80, wx + 390]) {
      const fl = hash(Math.floor(t * 9) + lx) > 0.93 ? 0.5 : 1;
      ctx.fillStyle = C('#171d3a'); ctx.fillRect(lx - 5, roadY - 300, 10, 310);
      ctx.fillRect(lx - 5, roadY - 300, 48, 8);
      ctx.fillStyle = C('#f9dc8c', fl); ctx.beginPath(); ctx.ellipse(lx + 40, roadY - 288, 22, 9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = `rgba(249,220,140,${0.2 * fl})`; ctx.beginPath(); ctx.moveTo(lx + 24, roadY - 282); ctx.lineTo(lx + 56, roadY - 282); ctx.lineTo(lx + 140, roadY + 10); ctx.lineTo(lx - 50, roadY + 10); ctx.fill();
    }
    // BUS (heavy: slow & steady), wheels rotate at ground speed
    {
      const sp = 120, span = ww + 1500;
      const bx = wx - 520 + ((t * sp + 700) % span);
      const by = roadY + 70;
      cel(ctx, (dx, dy) => roundRectPath(ctx, bx + dx, by - 104 + dy, 300, 108, 16), C('#c9473b'), C('#98302a'), KEY_LIGHT, 14, 6);
      ctx.fillStyle = C('#f4e7a3');
      for (let i = 0; i < 5; i++) ctx.fillRect(bx + 16 + i * 52, by - 90, 40, 34);
      ctx.fillStyle = C('#fff'); ctx.fillRect(bx + 8, by - 40, 284, 8);
      ctx.fillStyle = `rgba(255,240,170,0.22)`; ctx.beginPath(); ctx.moveTo(bx + 300, by - 30); ctx.lineTo(bx + 470, by + 10); ctx.lineTo(bx + 300, by + 8); ctx.fill();
      for (const wxo of [60, 230]) wheel(ctx, bx + wxo, by + 6, 24, (t * sp) / 24);
      ctx.fillStyle = 'rgba(40,40,60,0.5)'; ctx.beginPath(); ctx.arc(bx - 14 - ((t * 3) % 1) * 14, by - 4, 10, 0, TAU); ctx.fill();
    }
    // RICKSHAW (pedals, bell) going the other way
    {
      const sp = 70, span = ww + 900;
      const rx = wx + ww + 300 - ((t * sp + 300) % span);
      const ry = roadY + 124;
      const cyc = (t * sp) / 22;
      wheel(ctx, rx, ry, 22, -cyc); wheel(ctx, rx + 92, ry, 22, -cyc);
      ctx.strokeStyle = C('#171d3a'); ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + 40, ry - 40); ctx.lineTo(rx + 92, ry); ctx.stroke();
      // hood
      cel(ctx, (dx, dy) => { ctx.moveTo(rx + 40 + dx, ry - 44 + dy); ctx.quadraticCurveTo(rx + 70 + dx, ry - 130 + dy, rx + 120 + dx, ry - 70 + dy); ctx.lineTo(rx + 120 + dx, ry - 40 + dy); ctx.lineTo(rx + 40 + dx, ry - 40 + dy); ctx.closePath(); }, C('#2e9e7a'), C('#1f7459'), KEY_LIGHT, 10, 5);
      // rider legs pedal
      const a = -cyc * 1.0;
      ctx.strokeStyle = C('#d9a066'); ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(rx + 20, ry - 64); ctx.lineTo(rx + 28 + Math.cos(a) * 16, ry - 22 + Math.sin(a) * 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx + 20, ry - 64); ctx.lineTo(rx + 28 + Math.cos(a + Math.PI) * 16, ry - 22 + Math.sin(a + Math.PI) * 12); ctx.stroke();
      ctx.fillStyle = C('#e2b84a'); ctx.beginPath(); ctx.ellipse(rx + 18, ry - 88, 12, 20, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C('#d9a066'); ctx.beginPath(); ctx.arc(rx + 18, ry - 118, 12, 0, TAU); ctx.fill();
      ctx.fillStyle = C('#f4c04a', 0.3); ctx.beginPath(); ctx.moveTo(rx - 4, ry - 50); ctx.lineTo(rx - 90, ry - 20); ctx.lineTo(rx - 90, ry); ctx.lineTo(rx - 4, ry - 40); ctx.fill();
    }
    // PEDESTRIANS with umbrellas (extras: different speed, colour, direction)
    for (let i = 0; i < 3; i++) {
      const dir = i === 1 ? -1 : 1, sp = 38 + i * 14;
      const span = ww + 500;
      const raw = (t * sp + i * 330) % span;
      const px = dir > 0 ? wx - 200 + raw : wx + ww + 200 - raw;
      const py = roadY + 20 + i * 5;
      const ph = (t * sp) / 34;
      ctx.strokeStyle = C('#1b2142'); ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py - 54); ctx.lineTo(px + Math.sin(ph) * 14, py); ctx.moveTo(px, py - 54); ctx.lineTo(px - Math.sin(ph) * 14, py); ctx.stroke();
      ctx.fillStyle = C(['#d85a6a', '#e9b44a', '#58a0d8'][i]); ctx.beginPath(); ctx.ellipse(px, py - 82, 15, 30, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C('#d9a066'); ctx.beginPath(); ctx.arc(px, py - 122 + Math.abs(Math.sin(ph)) * 2, 12, 0, TAU); ctx.fill();
      const lean = ws.wind * 0.12;
      ctx.save(); ctx.translate(px + 6, py - 140); ctx.rotate(lean);
      ctx.fillStyle = C(['#3b3f8c', '#8c3b6e', '#2c7c66'][i]);
      ctx.beginPath(); ctx.moveTo(-44, 0); ctx.quadraticCurveTo(0, -52, 44, 0); ctx.quadraticCurveTo(22, -8, 0, 0); ctx.quadraticCurveTo(-22, -8, -44, 0); ctx.fill();
      ctx.strokeStyle = C('#111'); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 62); ctx.stroke();
      ctx.restore();
    }
    // splash rings on the road
    ctx.lineWidth = 3;
    for (let j = 0; j < 22; j++) {
      const ph = fr(t * 1.7 + hash(j * 3.3));
      ctx.strokeStyle = `rgba(190,210,255,${(1 - ph) * 0.6})`;
      ctx.beginPath(); ctx.ellipse(wx - 60 + hash(j) * (ww + 120), roadY + 36 + hash(j * 7) * 150, ph * 22, ph * 7, 0, 0, TAU); ctx.stroke();
    }
  });
  // RAIN (wind +x: streak slope agrees with trees/clothes/umbrellas)
  const slope = 0.2 + ws.wind * 0.18;
  for (let layerI = 0; layerI < 2; layerI++) {
    const n = 90, spd = layerI ? 1350 : 900, len = layerI ? 70 : 40;
    ctx.strokeStyle = layerI ? 'rgba(200,220,255,0.55)' : 'rgba(170,195,245,0.35)';
    ctx.lineWidth = layerI ? 3.2 : 2;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = fr(t * spd / (wh + 100) + hash(i * 1.37 + layerI * 50));
      const y = wy - 50 + p * (wh + 100);
      const x = wx - 100 + hash(i * 2.11 + layerI * 7) * (ww + 200) + p * (wh + 100) * slope;
      ctx.moveTo(x, y); ctx.lineTo(x + len * slope, y + len);
    }
    ctx.stroke();
  }
  // lightning wash
  if (ws.flash > 0.02) { ctx.fillStyle = `rgba(230,240,255,${ws.flash * 0.5})`; ctx.fillRect(wx, wy, ww, wh); }
  // glass: moving reflection band + running drops
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath(); ctx.moveTo(wx + 60, wy); ctx.lineTo(wx + 180, wy); ctx.lineTo(wx + 60, wy + wh); ctx.lineTo(wx - 60, wy + wh); ctx.fill();
  for (let k = 0; k < 9; k++) {
    const per = 6 + hash(k) * 6;
    const p = fr(t / per + hash(k * 9));
    const x = wx + 36 + hash(k * 2.3) * (ww - 72), y = wy + 30 + p * (wh - 60);
    ctx.strokeStyle = 'rgba(210,230,255,0.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x - p * 6, y - 40 - hash(k) * 50); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = 'rgba(225,240,255,0.55)'; ctx.beginPath(); ctx.ellipse(x, y, 6, 8, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  setGrade(prevG);
}

function wheel(ctx: Ctx, x: number, y: number, r: number, rot: number) {
  ctx.fillStyle = C('#12142a'); ctx.beginPath(); ctx.arc(x, y - r + 4, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = C('#9aa6d0'); ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) { const a = rot + (i * Math.PI) / 2; ctx.beginPath(); ctx.moveTo(x, y - r + 4); ctx.lineTo(x + Math.cos(a) * (r - 4), y - r + 4 + Math.sin(a) * (r - 4)); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(x, y - r + 4, r * 0.35, 0, TAU); ctx.fillStyle = C('#9aa6d0'); ctx.fill();
}

// ---------------- INTERIOR ----------------
function curtain(ctx: Ctx, x0: number, side: number, ws: WS) {
  const { t } = ws;
  const top = 300, bot = 1270;
  const wv = (y: number) => {
    const k = (y - top) / (bot - top);
    return k * k * (Math.sin(t * 1.7 + y * 0.012) * 16 + ws.wind * 46 * (0.5 + 0.5 * Math.sin(t * 0.9 + 1)) + 6) * (0.4 + k);
  };
  const wdt = 96;
  const pts = (dx: number, dy: number) => {
    ctx.moveTo(x0 + dx, top + dy);
    ctx.lineTo(x0 + side * wdt + dx + wv(top) * side * 0 + wv(top), top + dy);
    for (let y = top; y <= bot; y += 40) ctx.lineTo(x0 + side * wdt + wv(y) + dx, y + dy);
    for (let y = bot; y >= top; y -= 40) ctx.lineTo(x0 + wv(y) * 0.25 + dx, y + dy);
    ctx.closePath();
  };
  cel(ctx, pts, C('#B04A63'), C('#7E3149'), KEY_LIGHT, 20, 6.5);
  ctx.strokeStyle = C('#7E3149'); ctx.lineWidth = 4;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    for (let y = top + 10; y <= bot; y += 40) { const x = x0 + side * (wdt * i / 4) + wv(y) * (0.4 + i * 0.15); y === top + 10 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  }
}

function clockFace(ctx: Ctx, x: number, y: number, t: number) {
  cel(ctx, (dx, dy) => { ctx.moveTo(x + dx + 70, y + dy); ctx.arc(x + dx, y + dy, 70, 0, TAU); }, C('#F4EFE2'), C('#CFC8B8'), KEY_LIGHT, 12, 8);
  ctx.strokeStyle = C(INK); ctx.lineWidth = 4;
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; ctx.beginPath(); ctx.moveTo(x + Math.sin(a) * 56, y - Math.cos(a) * 56); ctx.lineTo(x + Math.sin(a) * 64, y - Math.cos(a) * 64); ctx.stroke(); }
  const s = Math.floor(t); const tick = Math.min(1, (t - s) * 6); // ticking second hand w/ little overshoot
  const sa = ((s + 1 - 1 + tick + Math.sin(tick * Math.PI) * 0.12) / 60) * TAU;
  const ma = ((t / 60 + 12) / 60) * TAU, ha = ((t / 3600 + 10.1) / 12) * TAU;
  ctx.lineCap = 'round';
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ha) * 34, y - Math.cos(ha) * 34); ctx.stroke();
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ma) * 50, y - Math.cos(ma) * 50); ctx.stroke();
  ctx.strokeStyle = C('#d33'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - Math.sin(sa) * 10, y + Math.cos(sa) * 10); ctx.lineTo(x + Math.sin(sa) * 56, y - Math.cos(sa) * 56); ctx.stroke();
}

function fan(ctx: Ctx, x: number, y: number, ws: WS) {
  const { t } = ws;
  const osc = Math.sin(t * 0.7);
  const spin = ws.fanOn * (t * 38 + ws.beat * 0);
  // pole + base
  cel(ctx, (dx, dy) => { ctx.moveTo(x + dx + 70, y + 520 + dy); ctx.ellipse(x + dx, y + 520 + dy, 70, 20, 0, 0, TAU); }, C('#59607e'), C('#3c425e'), KEY_LIGHT, 8, 6);
  ctx.fillStyle = C('#59607e'); ctx.strokeStyle = C(INK); ctx.lineWidth = 6;
  ctx.fillRect(x - 8, y + 90, 16, 430); ctx.strokeRect(x - 8, y + 90, 16, 430);
  // head (turns side to side => cage squashes)
  const rx = 78 * (0.45 + 0.55 * Math.abs(Math.cos(osc * 0.9)));
  const off = Math.sin(osc * 0.9) * 22;
  ctx.save(); ctx.translate(x + off, y);
  cel(ctx, (dx, dy) => { ctx.moveTo(dx + rx, dy); ctx.ellipse(dx, dy, rx, 78, 0, 0, TAU); }, C('#dfe6f5', 0.35), null, KEY_LIGHT, 0, 7);
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, rx - 4, 74, 0, 0, TAU); ctx.clip();
  if (ws.fanOn > 0.05) {
    ctx.fillStyle = C('#9fb3e8', 0.28); ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.92, 70, 0, 0, TAU); ctx.fill(); // blade blur
    ctx.fillStyle = C('#7f93cc');
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(spin + (i * TAU) / 3); ctx.scale(rx / 78, 1); ctx.beginPath(); ctx.ellipse(0, -36, 18, 36, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  }
  ctx.restore();
  ctx.strokeStyle = C('#aab4d4'); ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, 0, rx * i / 4, 78 * i / 4, 0, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = C('#59607e'); ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill(); ctx.strokeStyle = C(INK); ctx.stroke();
  ctx.restore();
}

export function drawBackdrop(ctx: Ctx, ws: WS) {
  const { t, neon } = ws;
  // ---- wall ----
  ctx.fillStyle = C('#6D80AE'); ctx.fillRect(-300, -400, 3200, WALL_BASE + 400);
  ctx.fillStyle = C('#64779F');
  for (let x = -300; x < 2900; x += 160) ctx.fillRect(x, -400, 80, WALL_BASE + 400);
  // ambient occlusion band at top and near the door
  ctx.fillStyle = C('#3d4b72', 0.55); ctx.fillRect(-300, -400, 3200, 420);
  // skirting
  ctx.fillStyle = C('#3F4F78'); ctx.fillRect(-300, WALL_BASE - 44, 3200, 44);
  ctx.strokeStyle = C(INK); ctx.lineWidth = 6; ctx.strokeRect(-300, WALL_BASE - 44, 3200, 44);
  // ---- window ----
  const { x: wx, y: wy, w: ww, h: wh } = WIN;
  drawOutside(ctx, ws);
  ctx.strokeStyle = C(INK);
  // frame + mullions
  ctx.fillStyle = C('#E9E4D8');
  ctx.fillRect(wx - 18, wy - 18, ww + 36, 18); ctx.fillRect(wx - 18, wy + wh, ww + 36, 18);
  ctx.fillRect(wx - 18, wy, 18, wh); ctx.fillRect(wx + ww, wy, 18, wh);
  ctx.fillRect(wx + ww / 2 - 8, wy, 16, wh); ctx.fillRect(wx, wy + wh * 0.42 - 8, ww, 16);
  ctx.lineWidth = 6; ctx.strokeRect(wx - 18, wy - 18, ww + 36, wh + 36); ctx.strokeRect(wx, wy, ww, wh);
  ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh * 0.42); ctx.lineTo(wx + ww, wy + wh * 0.42); ctx.stroke();
  // sill
  box(ctx, wx - 50, wy + wh + 16, ww + 100, 30, '#E9E4D8', '#BDB6A6', 6, 6, 8);
  // curtain rod + curtains (billow with the draft)
  ctx.fillStyle = C('#3a2f3a'); ctx.fillRect(wx - 110, 286, ww + 220, 12); ctx.strokeRect(wx - 110, 286, ww + 220, 12);
  curtain(ctx, wx - 20, -1, ws);
  curtain(ctx, wx + ww + 20, 1, ws);

  // ---- sofa under window ----
  box(ctx, 330, 1190, 560, 150, '#8A4C5E', '#63323F', 7, 26, 18);
  box(ctx, 330, 1290, 560, 110, '#9B596C', '#6F3A49', 7, 22, 16);
  box(ctx, 290, 1250, 80, 150, '#8A4C5E', '#63323F', 7, 24, 14);
  box(ctx, 850, 1250, 80, 150, '#8A4C5E', '#63323F', 7, 24, 14);
  box(ctx, 420, 1215, 130, 90, '#E1A94B', '#B7802A', 6, 18, 12);
  ctx.fillStyle = C('#2c2432'); ctx.fillRect(330, 1396, 18, 22); ctx.fillRect(902, 1396, 18, 22);

  // ---- clock, picture, neon sign ----
  clockFace(ctx, 1495, 380, t);
  {
    const since = t - ws.slamT;
    const ang = (ws.slamT > 0 && since > 0 ? 0.3 * Math.exp(-since / 1.3) * Math.cos(since * 7.5) : 0) + Math.sin(t * 1.1) * 0.012 * (0.5 + ws.wind);
    ctx.save(); ctx.translate(1800, 540); ctx.rotate(ang);
    ctx.strokeStyle = C(INK); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-40, 70); ctx.moveTo(0, 0); ctx.lineTo(40, 70); ctx.stroke();
    box(ctx, -64, 66, 128, 160, '#5A3F34', '#3C2822', 7, 4, 10);
    ctx.fillStyle = C('#F2DDAA'); ctx.fillRect(-48, 82, 96, 128);
    ctx.fillStyle = C('#E26A5A'); ctx.beginPath(); ctx.arc(0, 128, 22, 0, TAU); ctx.fill();
    ctx.fillStyle = C('#6AA8D8'); ctx.beginPath(); ctx.moveTo(-48, 210); ctx.lineTo(-10, 150); ctx.lineTo(48, 210); ctx.fill();
    ctx.restore();
  }
  // neon sign (SORRY) – dead glass tubes until the lights come on
  {
    const fl = neon > 0.01 && neon < 1 ? (hash(Math.floor(t * 30)) > 0.5 ? 1 : 0.25) : 1;
    const on = neon * fl;
    ctx.save(); ctx.translate(1180, 500 + Math.sin(t * 40) * (ws.beat > 0.85 ? 0.8 : 0));
    ctx.font = '900 84px "Arial Black", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = C('#2a2f4d'); ctx.lineWidth = 12; ctx.lineJoin = 'round';
    ctx.strokeText('SORRY', 0, 0);
    ctx.strokeStyle = on > 0.05 ? `rgba(255,${Math.round(90 + 60 * ws.beat)},210,1)` : C('#59618a'); ctx.lineWidth = 6;
    ctx.strokeText('SORRY', 0, 0);
    ctx.restore();
  }

  // ---- side table, lamp, mug ----
  box(ctx, 930, 1150, 200, 26, '#7C5640', '#573A2B', 6, 6, 10);
  ctx.fillStyle = C('#573A2B'); ctx.fillRect(946, 1176, 20, 224); ctx.fillRect(1094, 1176, 20, 224);
  ctx.strokeStyle = C(INK); ctx.lineWidth = 6; ctx.strokeRect(946, 1176, 20, 224); ctx.strokeRect(1094, 1176, 20, 224);
  {
    // lamp
    const lx = 1000, on = ws.lampOn;
    box(ctx, lx - 26, 1126, 52, 24, '#3a3a52', '#26263a', 6, 8, 6);
    ctx.fillStyle = C('#3a3a52'); ctx.fillRect(lx - 5, 1040, 10, 90);
    const swing = ws.slamT > 0 && t > ws.slamT ? Math.sin((t - ws.slamT) * 9) * 6 * Math.exp(-(t - ws.slamT) / 1.1) : 0;
    ctx.save(); ctx.translate(lx, 1040); ctx.rotate(swing * 0.01);
    cel(ctx, (dx, dy) => { ctx.moveTo(-50 + dx, 0 + dy); ctx.lineTo(50 + dx, 0 + dy); ctx.lineTo(34 + dx, -70 + dy); ctx.lineTo(-34 + dx, -70 + dy); ctx.closePath(); }, on > 0.5 ? C('#FFE79A') : C('#B9A874'), on > 0.5 ? C('#F2C94C') : C('#8D7E52'), KEY_LIGHT, 12, 6.5);
    ctx.restore();
    // mug (taken by the hero later)
    if (ws.cup < 0.5) {
      const mx = 1490, my = 1150;
      box(ctx, mx - 30, my - 60, 60, 60, '#F1EADA', '#CFC6B2', 6, 10, 10);
      ctx.strokeStyle = C(INK); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(mx + 34, my - 32, 15, -1.4, 1.4); ctx.stroke();
      ctx.fillStyle = C('#4a2c1c'); ctx.fillRect(mx - 24, my - 54, 48, 10);
      ctx.strokeStyle = 'rgba(230,235,255,0.55)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let k = 0; k <= 12; k++) {
          const u = k / 12;
          const ph = fr(t * 0.45 + i * 0.33);
          const yy = my - 66 - u * 70 - ph * 18;
          const xx = mx - 14 + i * 14 + Math.sin(u * 7 + t * 2.4 + i) * 7 + u * u * ws.wind * 40;
          k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
        }
        ctx.globalAlpha = 0.7 - i * 0.12; ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
  }
  // ---- LED strip on skirting (neon phase) ----
  if (neon > 0.02) {
    const hue = (t * 0.8) % 1;
    const col = `hsl(${(hue * 360 + 280) % 360},100%,62%)`;
    ctx.fillStyle = col; ctx.globalAlpha = neon; ctx.fillRect(-300, WALL_BASE - 54, 3200, 8); ctx.globalAlpha = 1;
  }
  // ---- pedestal fan ----
  fan(ctx, 1830, 860, ws);
}

export function drawDoorway(ctx: Ctx, _ws: WS) {
  const { x0, x1, top, base } = DOOR;
  // hallway interior (warm light)
  ctx.fillStyle = C('#F7DCA0', 1); ctx.fillRect(x0, top, x1 - x0, base - top);
  ctx.fillStyle = C('#E6BE82'); ctx.fillRect(x0, top, x1 - x0, 60);
  ctx.fillStyle = C('#B98A5C'); ctx.fillRect(x0, base - 110, x1 - x0, 110);
  ctx.fillStyle = C('#FFF1C9'); ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, top + 14, 90, 20, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = C('#D8A46C'); ctx.fillRect(x0 + 60, top + 150, 90, 120);
  ctx.strokeStyle = C(INK); ctx.lineWidth = 5; ctx.strokeRect(x0 + 60, top + 150, 90, 120);
  ctx.lineWidth = 6; ctx.strokeRect(x0, top, x1 - x0, base - top);
}
export function drawDoorFront(ctx: Ctx, ws: WS) {
  const { x0, x1, top, base } = DOOR;
  const a = ws.door;
  const wd = x1 - x0;
  // trim
  ctx.fillStyle = C('#E9E4D8');
  ctx.fillRect(x0 - 22, top - 22, wd + 44, 22); ctx.fillRect(x0 - 22, top, 22, base - top); ctx.fillRect(x1, top, 22, base - top);
  ctx.strokeStyle = C(INK); ctx.lineWidth = 6; ctx.strokeRect(x0 - 22, top - 22, wd + 44, base - top + 22);
  // leaf hinged on the right jamb, swings toward camera
  const fx = x1 - wd * Math.cos(a), s = Math.sin(a);
  const tA = top, bA = base;
  const tB = top - 26 * s, bB = base + 80 * s;
  const leaf = (dx: number, dy: number) => { ctx.moveTo(x1 + dx, tA + dy); ctx.lineTo(fx + dx, tB + dy); ctx.lineTo(fx + dx, bB + dy); ctx.lineTo(x1 + dx, bA + dy); ctx.closePath(); };
  cel(ctx, leaf, C(a > 0.05 ? '#7B4E36' : '#8A5A3C'), C('#583624'), KEY_LIGHT, 22, 7);
  // panels
  ctx.strokeStyle = C('#583624'); ctx.lineWidth = 5;
  const lerpP = (u: number, v: number) => [lerp(x1, fx, u), lerp(lerp(tA, tB, u), lerp(bA, bB, u), v)];
  ctx.beginPath();
  for (const [u0, u1, v0, v1] of [[0.12, 0.88, 0.07, 0.45], [0.12, 0.88, 0.55, 0.93]]) {
    const p = [lerpP(u0, v0), lerpP(u1, v0), lerpP(u1, v1), lerpP(u0, v1)];
    ctx.moveTo(p[0][0], p[0][1]); p.slice(1).forEach((q) => ctx.lineTo(q[0], q[1])); ctx.closePath();
  }
  ctx.stroke();
  const k = lerpP(0.9, 0.52);
  ctx.fillStyle = C('#F2C94C'); ctx.beginPath(); ctx.arc(k[0], k[1], 12, 0, TAU); ctx.fill(); ctx.strokeStyle = C(INK); ctx.lineWidth = 4; ctx.stroke();
}

export function drawFloor(ctx: Ctx, ws: WS) {
  const { t, neon } = ws;
  const y0 = WALL_BASE;
  ctx.fillStyle = C('#8A6150'); ctx.fillRect(-300, y0, 3200, 700);
  ctx.strokeStyle = C('#6C4A3D'); ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i < 9; i++) { const y = y0 + 20 + i * i * 7 + i * 24; ctx.moveTo(-300, y); ctx.lineTo(2900, y); }
  for (let x = -300; x < 2900; x += 240) for (let r = 0; r < 4; r++) { const ya = y0 + r * r * 14 + r * 40, yb = y0 + (r + 1) * (r + 1) * 14 + (r + 1) * 40; ctx.moveTo(x + (r % 2) * 120, ya); ctx.lineTo(x + (r % 2) * 120, yb); }
  ctx.stroke();
  // rug under the stage (hero + props rest ON it)
  ctx.fillStyle = C('#45306E'); ctx.beginPath(); ctx.ellipse(1180, 1580, 600, 120, 0, 0, TAU); ctx.fill();
  ctx.lineWidth = 7; ctx.strokeStyle = C(INK); ctx.stroke();
  ctx.fillStyle = C('#6B4FA8'); ctx.beginPath(); ctx.ellipse(1180, 1580, 500, 92, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = C('#F0B84C'); ctx.beginPath(); ctx.ellipse(1180, 1580, 360, 62, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = C('#45306E'); ctx.beginPath(); ctx.ellipse(1180, 1580, 330, 54, 0, 0, TAU); ctx.fill();
  // window moonlight shafts (cel bands) – cut by mullion shadows
  const shaftA = 0.17 * (1 - neon * 0.6);
  ctx.fillStyle = rgba('#cfe0ff', shaftA);
  const sh = 460;
  for (const [a, b] of [[WIN.x, WIN.x + WIN.w / 2 - 10], [WIN.x + WIN.w / 2 + 10, WIN.x + WIN.w]]) {
    ctx.beginPath(); ctx.moveTo(a, y0); ctx.lineTo(b, y0); ctx.lineTo(b + sh, 1980); ctx.lineTo(a + sh, 1980); ctx.fill();
  }
  // hallway light spill through the open door
  if (ws.door > 0.05) {
    ctx.fillStyle = `rgba(255,224,150,${0.3 * Math.min(1, ws.door)})`;
    ctx.beginPath(); ctx.moveTo(DOOR.x0, y0); ctx.lineTo(DOOR.x1, y0); ctx.lineTo(DOOR.x1 - 80, 1760); ctx.lineTo(DOOR.x0 - 420, 1760); ctx.fill();
  }
  // neon pools on the floor (hard-edged cel bands)
  if (neon > 0.02) {
    const c1 = `hsla(${(t * 40 + 300) % 360},100%,60%,${0.2 * neon})`;
    const c2 = `hsla(${(t * 40 + 190) % 360},100%,60%,${0.16 * neon})`;
    ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(1000, 1600, 520, 110, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(1400, 1640, 420, 86, 0, 0, TAU); ctx.fill();
  }
}

export function drawForeground(ctx: Ctx, ws: WS) {
  const { t } = ws;
  const p = 1.4;
  const shift = (1 - p) * ws.camX;
  ctx.save();
  ctx.translate(shift, 0);
  // hanging plant at the left edge (sways)
  const hx = p * REF - 520;
  const sw = Math.sin(t * 1.3) * 0.05 + ws.wind * 0.06;
  ctx.save(); ctx.translate(hx, -200); ctx.rotate(sw);
  ctx.strokeStyle = C('#241a2a'); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 560); ctx.stroke();
  cel(ctx, (dx, dy) => { ctx.moveTo(-60 + dx, 560 + dy); ctx.lineTo(60 + dx, 560 + dy); ctx.lineTo(44 + dx, 640 + dy); ctx.lineTo(-44 + dx, 640 + dy); ctx.closePath(); }, C('#C9694B'), C('#97452F'), KEY_LIGHT, 12, 7);
  for (let i = 0; i < 9; i++) {
    const a = -2.7 + i * 0.37 + Math.sin(t * 2 + i) * 0.04 + ws.wind * 0.08;
    ctx.strokeStyle = C('#12301f'); ctx.lineWidth = 36; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 566); ctx.quadraticCurveTo(Math.cos(a) * 80, 566 + Math.sin(a) * 40 + 40, Math.cos(a) * 160, 566 + 120 + i * 8); ctx.stroke();
    ctx.strokeStyle = C(i % 2 ? '#2d7a4a' : '#3a9058'); ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(0, 566); ctx.quadraticCurveTo(Math.cos(a) * 80, 566 + Math.sin(a) * 40 + 40, Math.cos(a) * 160, 566 + 120 + i * 8); ctx.stroke();
  }
  ctx.restore();
  // dust motes drifting in the window light
  ctx.fillStyle = 'rgba(210,225,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const x = 700 + hash(i * 5) * 800 + Math.sin(t * 0.3 + i) * 30 + ((t * 8 * (0.5 + hash(i))) % 200), y = 600 + hash(i * 3) * 800 + Math.sin(t * 0.5 + i * 2) * 20;
    ctx.beginPath(); ctx.arc(x - 90, y, 2 + hash(i) * 3, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawGlows(ctx: Ctx, ws: WS) {
  const { t, neon } = ws;
  if (neon > 0.02) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const beat = ws.beat;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(255,60,200,${(0.07 + 0.05 * beat) * neon})`;
      ctx.beginPath(); ctx.ellipse(1180, 500, 260 + i * 140, 140 + i * 90, 0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = `rgba(40,220,255,${0.08 * neon})`; ctx.beginPath(); ctx.ellipse(1750, 1250, 380, 360, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  if (ws.lampOn > 0.5) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,200,90,0.12)'; ctx.beginPath(); ctx.ellipse(1000, 1010, 150, 130, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,200,90,0.1)'; ctx.beginPath(); ctx.ellipse(1000, 1010, 90, 80, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  void t; void clamp; void sstep;
}
