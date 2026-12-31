import { Ctx, Pt, PI, clamp, lerp, sstep, hash, noise1, cel, pal, capsule, ell, rrect, smooth, poly, fillPath, line, curve, mulberry } from './gfx';
import { LAY, WorldState } from './director';

const WIN = { x: 70, y: 560, w: 330, h: 520 };
const doorTop = LAY.doorTop, doorBot = LAY.doorBottom;
const HINGE = LAY.doorX + LAY.doorW;

// ───────────────────────── mini people (extras / crowd): walk cycles, blinks, gasps ─────────────────────────
interface Mini { skin: string; shirt: string; pants: string; hair: string; kind?: 'walk' | 'sit' | 'stand'; hat?: boolean; sari?: boolean }
export function mini(ctx: Ctx, m: Mini, x: number, y: number, s: number, dir: number, t: number, phase: number, react: number, seed: number) {
  const kind = m.kind ?? 'walk';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * s, s);
  const sk = pal(m.skin), sh = pal(m.shirt), pa = pal(m.pants), ha = pal(m.hair);
  const w = Math.sin(phase * PI * 2);
  const jump = react > 0.35 ? -Math.abs(Math.sin(t * 17 + seed)) * 10 * react : 0;
  const hipY = kind === 'sit' ? -58 : -92 + jump;
  const bob = kind === 'walk' ? Math.abs(Math.cos(phase * PI * 2)) * 3 : Math.sin(t * 2.2 + seed) * 1.2;
  // legs
  if (kind === 'sit') {
    cel(ctx, capsule(-6, -58, 11, 34, -58, 10), pa, { s2: 5, s1: 2 });
    cel(ctx, capsule(34, -58, 10, 38, -8, 9), pa, { s2: 5, s1: 2 });
    cel(ctx, ell(48, -4, 15, 7), pal('#3a2d30'), { s2: 3, s1: 1 });
  } else {
    for (const sd of [-1, 1]) {
      const a = (sd * w) * (kind === 'walk' ? 0.5 : 0.03);
      const lx = -4 + sd * 5, fx = lx + Math.sin(a) * 46, fy = Math.min(0, -4 - Math.max(0, -Math.cos(a) * 0 + (sd * w > 0.4 ? 8 : 0)));
      cel(ctx, capsule(lx, hipY + bob, 11, fx, fy - 12, 8), pa, { s2: 5, s1: 2 });
      cel(ctx, ell(fx + 7, fy - 5, 14, 6), pal('#3a2d30'), { s2: 3, s1: 1 });
    }
  }
  // torso
  const tp = (c: Ctx) => smooth([[-17, hipY + bob + 4], [17, hipY + bob + 4], [20, hipY + bob - 46], [-19, hipY + bob - 46]])(c);
  if (m.sari) cel(ctx, smooth([[-17, hipY + bob + 4], [17, hipY + bob + 4], [24, hipY + bob + 54], [-24, hipY + bob + 54], [-19, hipY + bob - 46], [20, hipY + bob - 46]]), sh, { s2: 6, s1: 2 });
  else cel(ctx, tp, sh, { s2: 6, s1: 2 });
  // arms
  const sy = hipY + bob - 40;
  for (const sd of [-1, 1]) {
    const up = react > 0.4 ? 1 : 0;
    const a = sd * w * (kind === 'walk' ? 0.55 : 0.05) * (1 - up);
    const hx = 4 + Math.sin(a) * 34 + up * sd * 8, hy = sy + 34 - up * 36;
    cel(ctx, capsule(0, sy, 8, hx, hy, 6.5), sd < 0 ? sk : sk, { s2: 4, s1: 1 });
    fillPath(ctx, ell(hx, hy + 2, 6, 6), sk.b, sk.o, 1.6);
  }
  // head
  const hy = sy - 38 + (react > 0.35 ? -3 : 0);
  cel(ctx, ell(2, hy, 20, 22), sk, { s2: 7, s1: 2, sss: true, line: 2.2 });
  cel(ctx, smooth([[-18, hy - 4], [-14, hy - 22], [4, hy - 28], [22, hy - 14], [20, hy - 4], [8, hy - 14], [-8, hy - 12]]), ha, { s2: 5, s1: 2, line: 2 });
  if (m.hat) cel(ctx, rrect(-20, hy - 26, 44, 12, 5), pal('#f4efe2'), { s2: 4, s1: 1, line: 2 });
  const blink = (t * 0.37 + seed * 0.71) % 3.1 < 0.12 ? 0.1 : 1;
  const eh = (react > 0.35 ? 7 : 5) * blink;
  fillPath(ctx, ell(-3, hy + 1, 4.2, eh), '#fff', '#2a1a2a', 1.4);
  fillPath(ctx, ell(11, hy + 1, 3.6, eh), '#fff', '#2a1a2a', 1.4);
  fillPath(ctx, ell(-2, hy + 1.4, 1.8, Math.min(2.6, eh)), '#1a1020');
  fillPath(ctx, ell(12, hy + 1.4, 1.6, Math.min(2.4, eh)), '#1a1020');
  if (react > 0.35) {
    fillPath(ctx, ell(7, hy + 13, 4.4, 5.6), '#5a1a2a', '#2a1020', 1.4);
    curve(ctx, [-8, hy - 9 - react * 3], [-3, hy - 13], [2, hy - 9], ha.o, 2);
    curve(ctx, [7, hy - 10 - react * 3], [12, hy - 14], [17, hy - 10], ha.o, 2);
  } else {
    curve(ctx, [1, hy + 13], [7, hy + 15], [12, hy + 12], '#2a1020', 2);
  }
  ctx.restore();
}

// ───────────────────────── window / outdoor ─────────────────────────
function rickshaw(ctx: Ctx, x: number, y: number, s: number, t: number, ride: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const wr = ride * 0.06;
  const wheel = (wx: number, r: number) => {
    fillPath(ctx, ell(wx, -r, r, r), 'rgba(0,0,0,0)', '#2a1f30', 4);
    for (let i = 0; i < 8; i++) {
      const a = wr + (i * PI) / 4;
      line(ctx, [[wx, -r], [wx + Math.cos(a) * r, -r + Math.sin(a) * r]], '#4a4258', 1.6);
    }
    fillPath(ctx, ell(wx, -r, 4, 4), '#d6c48a');
  };
  wheel(-52, 24); wheel(54, 24);
  cel(ctx, smooth([[-60, -30], [44, -30], [50, -62], [-58, -62]]), pal('#e84a5f'), { s2: 6, s1: 2, line: 2.4 });
  cel(ctx, smooth([[-62, -62], [-8, -96], [46, -66]]), pal('#ffd23f'), { s2: 6, s1: 2, line: 2.4 });
  // passengers
  cel(ctx, ell(-22, -76, 11, 11), pal('#d9a073'), { s2: 4, s1: 1, line: 2 });
  cel(ctx, ell(8, -74, 10, 11), pal('#c58b5e'), { s2: 4, s1: 1, line: 2 });
  // rider pedalling
  const pd = Math.sin(wr * 2);
  cel(ctx, ell(82, -74, 10, 11), pal('#b87a4e'), { s2: 4, s1: 1, line: 2 });
  cel(ctx, capsule(82, -62, 8, 84, -34, 8), pal('#3d74bd'), { s2: 4, s1: 1, line: 2 });
  line(ctx, [[82, -34], [76 + pd * 12, -16 - Math.abs(pd) * 4]], '#3a2d30', 6);
  line(ctx, [[54, -24], [82, -34], [84, -48]], '#2a1f30', 3.4);
  ctx.restore();
}
function bus(ctx: Ctx, x: number, y: number, s: number, ride: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  cel(ctx, rrect(-120, -128, 240, 108, 10), pal('#3aa7d6'), { s2: 8, s1: 3, line: 2.6 });
  cel(ctx, rrect(-120, -50, 240, 14, 0), pal('#f4efe2'), { s2: 3, s1: 1, line: 0 });
  for (let i = 0; i < 6; i++) fillPath(ctx, rrect(-108 + i * 36, -112, 28, 34, 4), '#d6f1ff', '#1f4f68', 2);
  for (const wx of [-78, 70]) {
    fillPath(ctx, ell(wx, -18, 19, 19), '#2a2530', '#14101a', 3);
    const a = ride * 0.05;
    for (let i = 0; i < 4; i++) line(ctx, [[wx, -18], [wx + Math.cos(a + i * 1.57) * 15, -18 + Math.sin(a + i * 1.57) * 15]], '#9a93a8', 2.4);
  }
  ctx.restore();
}
function tree(ctx: Ctx, x: number, y: number, s: number, t: number, wind: number, seed: number, col: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  cel(ctx, poly([[-8, 0], [8, 0], [5, -120], [-5, -120]]), pal('#7a4e33'), { s2: 4, s1: 1, line: 2 });
  const blobs = [[0, -150, 52], [-40, -122, 38], [40, -126, 40], [-16, -190, 36], [24, -180, 34], [-52, -166, 30], [54, -164, 28]];
  blobs.forEach((b, i) => {
    const sway = Math.sin(t * (1.4 + wind * 0.6) + seed + i * 0.9) * (3 + wind * 5) + noise1(t * 0.9 + i, seed) * 3;
    cel(ctx, ell(b[0] + sway * (1 + (-b[1] - 120) / 90), b[1] + Math.cos(t * 1.2 + i + seed) * 1.5, b[2], b[2] * 0.9), pal(col), { s2: 10, s1: 4, line: 2.2 });
  });
  ctx.restore();
}
function bird(ctx: Ctx, x: number, y: number, s: number, t: number, seed: number) {
  const f = Math.sin(t * 14 + seed) * 9;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-18, f); ctx.quadraticCurveTo(-8, -10 + f * 0.3, 0, 0); ctx.quadraticCurveTo(8, -10 + f * 0.3, 18, f);
  ctx.strokeStyle = '#2d2a3c'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();
  fillPath(ctx, ell(0, 1, 4, 3.4), '#2d2a3c');
  ctx.restore();
}

function drawOutdoors(ctx: Ctx, ws: WorldState, t: number, camX: number) {
  const sh = (camX - 585);
  const W = WIN;
  // sky: cel bands
  const bands = ['#79c5f5', '#94d2f8', '#b4e0fa', '#d3eefc', '#ecf8ff'];
  const bh = (W.h * 0.62) / bands.length;
  bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(W.x - 10, W.y + i * bh, W.w + 20, bh + 1); });
  // sun + glow
  ctx.fillStyle = 'rgba(255,244,190,0.45)';
  ctx.beginPath(); ctx.arc(W.x + 70, W.y + 70, 62 + Math.sin(t * 1.3) * 3, 0, PI * 2); ctx.fill();
  fillPath(ctx, ell(W.x + 70, W.y + 70, 34, 34), '#fff4c2');
  // clouds drifting at different speeds (never frozen)
  const clouds: [number, number, number, number][] = [[40, 120, 1, 7], [210, 70, 0.7, 11], [290, 190, 1.2, 5], [-40, 230, 0.8, 9]];
  for (const [cx, cy, sc, sp] of clouds) {
    const xx = ((cx + t * sp + sh * 0.02) % (W.w + 220)) - 110 + W.x;
    ctx.fillStyle = '#fff';
    for (const [dx, dy, r] of [[0, 0, 26], [28, -8, 32], [58, 2, 24], [-26, 6, 20]] as number[][]) {
      ctx.beginPath(); ctx.arc(xx + dx * sc, W.y + cy + dy * sc, r * sc, 0, PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(170,200,235,0.55)';
    ctx.beginPath(); ctx.ellipse(xx + 16 * sc, W.y + cy + 18 * sc, 52 * sc, 8 * sc, 0, 0, PI * 2); ctx.fill();
  }
  // far buildings (slow parallax)
  ctx.save();
  ctx.translate(sh * 0.1, 0);
  const bcols = ['#c8b8d8', '#d7c4b4', '#b9cbe0', '#e0cfbf', '#c2d5c0'];
  for (let i = 0; i < 7; i++) {
    const bx = W.x - 20 + i * 62, bh2 = 120 + hash(i * 3.1) * 140;
    cel(ctx, rrect(bx, W.y + 345 - bh2, 56, bh2 + 80, 0), pal(bcols[i % 5]), { s2: 8, s1: 3, line: 1.8 });
    for (let wy = 0; wy < bh2 - 20; wy += 28) for (let wx = 0; wx < 2; wx++) {
      const lit = hash(i * 7 + wy + wx * 3) > 0.55;
      fillPath(ctx, (c) => c.rect(bx + 10 + wx * 24, W.y + 345 - bh2 + 12 + wy, 14, 16), lit ? '#ffe9a0' : '#8fa8c8');
    }
  }
  ctx.restore();
  // trees (mid, sway branch by branch; wind scales with the fan / loud gusts)
  ctx.save();
  ctx.translate(sh * 0.2, 0);
  tree(ctx, W.x + 60, W.y + 440, 1.0, t, 0.6, 1, '#4faa5a');
  tree(ctx, W.x + 300, W.y + 450, 0.85, t, 0.8, 4, '#5fbb62');
  ctx.restore();
  // street: ground band, road, vehicles, pedestrians
  const gy = W.y + 400;
  ctx.fillStyle = '#7e8a8e'; ctx.fillRect(W.x - 10, gy, W.w + 20, 140);
  ctx.fillStyle = '#c9c1ae'; ctx.fillRect(W.x - 10, gy, W.w + 20, 22);
  ctx.fillStyle = '#5b6770'; ctx.fillRect(W.x - 10, gy + 70, W.w + 20, 80);
  for (let i = 0; i < 8; i++) { ctx.fillStyle = '#e8dfa6'; ctx.fillRect(W.x + ((i * 70 - t * 40) % 560 + 560) % 560 - 100, gy + 104, 40, 5); }
  ctx.save();
  ctx.translate(sh * 0.34, 0);
  // rickshaw crossing (brakes when something loud happens)
  const rs = clamp(1 - ws.loud * 0.9, 0.1, 1);
  const rx = ((t * 62 * (0.4 + rs * 0.6)) % 700) - 150;
  rickshaw(ctx, W.x + rx, gy + 108, 0.95, t, rx * 2.1);
  const bx = 640 - ((t * 34) % 900);
  bus(ctx, W.x + bx, gy + 144, 0.8, -bx * 1.6);
  // pedestrians
  const peds: Mini[] = [
    { skin: '#c58b5e', shirt: '#e84a5f', pants: '#3d4560', hair: '#241a28' },
    { skin: '#e2ab7b', shirt: '#4faa5a', pants: '#6a5acd', hair: '#4a3a2a', sari: true },
    { skin: '#b87a4e', shirt: '#ffd23f', pants: '#2c4a7a', hair: '#1d1620', hat: true },
    { skin: '#d9a073', shirt: '#3aa7d6', pants: '#7a4e33', hair: '#241a28' },
  ];
  peds.forEach((m, i) => {
    const sp = (14 + i * 5) * (i % 2 ? -1 : 1);
    const px = ((i * 120 + t * sp) % 520 + 520) % 520 - 100;
    const react = clamp(ws.loud - 0.15, 0, 1);
    const moving = react < 0.35;
    const ph = moving ? (t * 1.3 + i * 0.3) % 1 : 0;
    mini(ctx, m, W.x + px, gy + 54 + (i % 2) * 6, 0.62 + (i % 2) * 0.04, sp > 0 ? 1 : -1, t, ph, react, i * 5 + 1);
  });
  ctx.restore();
  // birds: flap, scatter upward when startled
  const scare = clamp(ws.loud, 0, 1.5);
  for (let i = 0; i < 4; i++) {
    const bxx = ((i * 97 + t * (24 + i * 7)) % 480) - 70;
    const byy = 150 + i * 36 + Math.sin(t * 1.1 + i) * 10 - scare * (70 + i * 40);
    bird(ctx, W.x + bxx + scare * 40, W.y + byy, 0.7, t, i * 2);
  }
  // glass reflection streak (moves)
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  const rf = ((t * 20) % 500) - 120;
  ctx.beginPath();
  ctx.moveTo(W.x + rf, W.y); ctx.lineTo(W.x + rf + 46, W.y); ctx.lineTo(W.x + rf - 120, W.y + W.h); ctx.lineTo(W.x + rf - 166, W.y + W.h); ctx.fill();
  ctx.restore();
}

// ───────────────────────── back layer: room ─────────────────────────
export function drawRoom(ctx: Ctx, ws: WorldState, t: number, camX: number) {
  const gust = 0.5 + 0.5 * noise1(t * 0.4, 3);
  // wall
  const wallP = pal('#f3dba9');
  ctx.fillStyle = wallP.b; ctx.fillRect(-500, -300, 2400, 1730);
  // lower wainscot band
  ctx.fillStyle = '#8fb5a2'; ctx.fillRect(-500, 1215, 2400, 215);
  ctx.fillStyle = '#7aa08c'; ctx.fillRect(-500, 1215, 2400, 10);
  ctx.fillStyle = '#e9c98a'; ctx.fillRect(-500, 1212, 2400, 4);
  // ambient-occlusion corners (flat cel tone)
  ctx.fillStyle = 'rgba(110,80,150,0.10)'; ctx.fillRect(-500, -300, 2400, 80);
  // sunlight patch cast on the wall by the window (same key light, camera-left): shifts slowly with time
  const sx = t * 0.6;
  ctx.fillStyle = 'rgba(255,243,196,0.34)';
  ctx.beginPath();
  ctx.moveTo(440 + sx, 640); ctx.lineTo(800 + sx, 700); ctx.lineTo(800 + sx, 1130); ctx.lineTo(440 + sx, 1060); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(190,150,100,0.35)'; // mullion shadows
  ctx.fillRect(440 + sx, 840, 400, 12);
  ctx.beginPath(); ctx.moveTo(600 + sx, 600); ctx.lineTo(616 + sx, 600); ctx.lineTo(616 + sx, 1200); ctx.lineTo(600 + sx, 1200); ctx.fill();
  // moving tree-branch shadows inside the patch
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = 'rgba(160,120,110,0.28)';
    ctx.beginPath(); ctx.ellipse(500 + i * 70 + sx + Math.sin(t * 1.5 + i) * 8, 700 + (i % 2) * 120 + Math.cos(t * 1.2 + i) * 5, 34, 26, 0.3, 0, PI * 2); ctx.fill();
  }
  ctx.restore();

  // window (frame, outdoor scene clipped inside)
  const W = WIN;
  ctx.save();
  ctx.beginPath(); ctx.rect(W.x, W.y, W.w, W.h); ctx.clip();
  drawOutdoors(ctx, ws, t, camX);
  ctx.restore();
  fillPath(ctx, (c) => { c.rect(W.x - 18, W.y - 18, W.w + 36, 18); c.rect(W.x - 18, W.y + W.h, W.w + 36, 26); c.rect(W.x - 18, W.y, 18, W.h); c.rect(W.x + W.w, W.y, 18, W.h); }, '#8a5632', '#4a2a1c', 3);
  fillPath(ctx, (c) => { c.rect(W.x + W.w / 2 - 6, W.y, 12, W.h); c.rect(W.x, W.y + W.h * 0.45, W.w, 12); }, '#8a5632', '#4a2a1c', 2.4);
  fillPath(ctx, (c) => c.rect(W.x - 30, W.y + W.h + 26, W.w + 60, 12), '#b57a4a', '#4a2a1c', 3);
  // curtains billow with the fan breeze, settle when it stops
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? W.x - 62 : W.x + W.w + 12;
    const sw = Math.sin(t * 1.6 + side) * 7 * (0.4 + gust) + Math.sin(t * 3.1 + side * 2) * 3 * gust + ws.slam * 4;
    const cp = pal('#d96a7a');
    const path = (c: Ctx) => {
      c.moveTo(x0, W.y - 34);
      c.lineTo(x0 + 56, W.y - 34);
      c.bezierCurveTo(x0 + 56 + sw, W.y + 200, x0 + 60 - sw * 1.2, W.y + 360, x0 + 54 + sw * 1.4, W.y + 600);
      c.lineTo(x0 + 4 + sw * 1.4, W.y + 600);
      c.bezierCurveTo(x0 + 6 - sw * 1.2, W.y + 360, x0 + 2 + sw, W.y + 200, x0, W.y - 34);
    };
    cel(ctx, path, cp, { s2: 14, s1: 5, line: 2.6 });
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x0 + i * 14, W.y - 30);
      ctx.bezierCurveTo(x0 + i * 14 + sw, W.y + 200, x0 + i * 14 - sw, W.y + 360, x0 + i * 14 + sw * 1.2, W.y + 600);
      ctx.strokeStyle = cp.o; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }
  fillPath(ctx, (c) => c.rect(W.x - 90, W.y - 46, W.w + 190, 12), '#5b3a28', '#2a1a1c', 2.4);

  // wall clock (second hand ticks; minute hand creeps)
  const ck = { x: 590, y: 640, r: 58 };
  ctx.save();
  ctx.translate(ck.x, ck.y);
  ctx.rotate(Math.sin(ws.slam * 0.6) * 0.04);
  cel(ctx, ell(0, 0, ck.r + 8, ck.r + 8), pal('#7a4e33'), { s2: 8, line: 3 });
  fillPath(ctx, ell(0, 0, ck.r, ck.r), '#fffaf0', '#2a1a1c', 2.4);
  for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; line(ctx, [[Math.sin(a) * (ck.r - 9), -Math.cos(a) * (ck.r - 9)], [Math.sin(a) * (ck.r - 3), -Math.cos(a) * (ck.r - 3)]], '#3a2d30', i % 3 === 0 ? 4 : 2); }
  const sec = Math.floor(t), fr = t - sec;
  const sa = ((sec % 60) * 6 + Math.max(0, Math.sin(fr * 18)) * Math.exp(-fr * 12) * 4) * (PI / 180);
  const ma = ((10 * 6 + t / 10) * PI) / 180, ha = ((10 * 30 + 10 * 0.5) * PI) / 180;
  line(ctx, [[0, 0], [Math.sin(ha) * 28, -Math.cos(ha) * 28]], '#2a1a1c', 5);
  line(ctx, [[0, 0], [Math.sin(ma) * 42, -Math.cos(ma) * 42]], '#2a1a1c', 3.4);
  line(ctx, [[-Math.sin(sa) * 10, Math.cos(sa) * 10], [Math.sin(sa) * 48, -Math.cos(sa) * 48]], '#d93a3a', 1.8);
  fillPath(ctx, ell(0, 0, 4, 4), '#d93a3a');
  ctx.restore();
  // anatomy chart + certificate: hang from nails, swing after any slam
  const hang = (x: number, y: number, k: number, draw: () => void) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(ws.slam * 0.5) * 0.05 * k + Math.sin(t * 0.8 + k) * 0.004); draw(); ctx.restore();
  };
  hang(800, 520, 1, () => {
    fillPath(ctx, (c) => c.rect(-100, 0, 200, 380), '#fff6e2', '#7a4e33', 5);
    line(ctx, [[-100, 0], [0, -22], [100, 0]], '#4a2a1c', 2);
    fillPath(ctx, ell(0, 70, 26, 28), '#e8b090', '#7a4e33', 2.4);
    fillPath(ctx, rrect(-34, 100, 68, 120, 18), '#e08a8a', '#7a4e33', 2.4);
    fillPath(ctx, ell(-12, 140, 12, 16), '#c04a5a', '#7a4e33', 1.8);
    fillPath(ctx, ell(14, 150, 14, 20), '#d98a6a', '#7a4e33', 1.8);
    line(ctx, [[-34, 120], [-62, 190]], '#7a4e33', 8); line(ctx, [[34, 120], [62, 190]], '#7a4e33', 8);
    line(ctx, [[-14, 220], [-20, 330]], '#7a4e33', 9); line(ctx, [[14, 220], [20, 330]], '#7a4e33', 9);
    ctx.fillStyle = '#7a4e33'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ANATOMY', 0, 360);
  });
  hang(525, 735, 2, () => {
    fillPath(ctx, (c) => c.rect(-82, 0, 164, 118), '#fbf3dc', '#5b3a28', 6);
    line(ctx, [[-82, 0], [0, -20], [82, 0]], '#4a2a1c', 2);
    ctx.fillStyle = '#7a4e33'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('MBBS  FCPS', 0, 46); ctx.fillStyle = '#b05a3a'; ctx.fillRect(-52, 64, 104, 4); ctx.fillRect(-36, 78, 72, 4);
    fillPath(ctx, ell(48, 96, 12, 12), '#d9a53a', '#7a4e33', 2);
  });

  // ceiling fan: blades spin continuously, wobble, blur arcs
  drawFan(ctx, t, ws);

  // floor
  const fl = 1424;
  ctx.fillStyle = '#c0925c'; ctx.fillRect(-500, fl, 2400, 700);
  ctx.fillStyle = '#6b4a35'; ctx.fillRect(-500, fl - 14, 2400, 18);
  ctx.fillStyle = '#8a6040'; ctx.fillRect(-500, fl + 4, 2400, 6);
  for (let k = 0; k < 9; k++) {
    const y = fl + 6 + Math.pow(k, 1.55) * 14;
    ctx.fillStyle = k % 2 ? 'rgba(120,80,50,0.10)' : 'rgba(255,230,180,0.08)';
    ctx.fillRect(-500, y, 2400, 18 + k * 7);
    ctx.fillStyle = 'rgba(100,66,40,0.5)'; ctx.fillRect(-500, y, 2400, 2);
  }
  // sun patch on floor
  ctx.fillStyle = 'rgba(255,243,196,0.30)';
  ctx.beginPath(); ctx.moveTo(470 + sx, 1450); ctx.lineTo(880 + sx, 1450); ctx.lineTo(960 + sx, 1640); ctx.lineTo(540 + sx, 1640); ctx.fill();
  ctx.fillStyle = 'rgba(190,150,110,0.3)'; ctx.fillRect(650 + sx, 1450, 14, 190);

  drawDoor(ctx, ws, t);
  // potted plant beside the door (leaves sway in the fan breeze)
  drawPlant(ctx, 1010, 1426, t, gust, 1);
}

function drawFan(ctx: Ctx, t: number, ws: WorldState) {
  const hx = 560 + Math.sin(t * 2.1) * 1.8, hy = 440 + Math.cos(t * 2.7) * 1.2;
  line(ctx, [[560, -200], [hx, hy - 20]], '#4a4258', 8);
  const spin = (t * 12.5) % (PI * 2);
  // blur trail then crisp blades
  for (let pass = 0; pass < 4; pass++) {
    const alpha = pass === 3 ? 1 : 0.14;
    for (let b = 0; b < 3; b++) {
      const a = spin - pass * 0.16 + (b * PI * 2) / 3;
      const bx = Math.cos(a), by = Math.sin(a);
      ctx.globalAlpha = alpha;
      const px = hx + bx * 220, py = hy + by * 30 + 6;
      cel(ctx, smooth([[hx + bx * 24, hy + by * 4], [hx + bx * 110 - by * 4, hy + by * 15 - 12], [px, py - 7], [px + 8, py + 6], [hx + bx * 110, hy + by * 15 + 14]]), pal('#e8e1d0'), { s2: 6, s1: 2, line: pass === 3 ? 2.4 : 0 });
    }
  }
  ctx.globalAlpha = 1;
  cel(ctx, ell(hx, hy + 6, 34, 20), pal('#5a4a6a'), { s2: 6, s1: 2, line: 2.6 });
  void ws;
}

function drawPlant(ctx: Ctx, x: number, y: number, t: number, gust: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  cel(ctx, smooth([[-44, -90], [44, -90], [34, 0], [-34, 0]]), pal('#c0573a'), { s2: 10, s1: 4, line: 3 });
  for (let i = 0; i < 7; i++) {
    const a = -PI / 2 + (i - 3) * 0.34;
    const sw = Math.sin(t * 2 + i * 1.3) * 0.07 * (0.5 + gust * 1.2);
    const L = 150 + (i % 3) * 30;
    const ex = Math.cos(a + sw) * L, ey = -90 + Math.sin(a + sw) * L;
    cel(ctx, smooth([[0, -86], [ex * 0.5 + 18, -90 + (ey + 90) * 0.5], [ex, ey], [ex * 0.5 - 18, -90 + (ey + 90) * 0.5]]), pal(i % 2 ? '#3f9a52' : '#56b45e'), { s2: 8, s1: 3, line: 2.4 });
  }
  ctx.restore();
}

function drawDoor(ctx: Ctx, ws: WorldState, t: number) {
  const X = LAY.doorX, W = LAY.doorW;
  // corridor behind the door
  ctx.save();
  ctx.beginPath(); ctx.rect(X, doorTop, W, doorBot - doorTop); ctx.clip();
  ctx.fillStyle = '#fff4d4'; ctx.fillRect(X, doorTop, W, doorBot - doorTop);
  ctx.fillStyle = '#f0dfae'; ctx.fillRect(X, doorTop, W, 70);
  ctx.fillStyle = '#d8d0c0'; ctx.fillRect(X, doorBot - 150, W, 150);
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#c9c0ae' : '#e3dccd'; ctx.fillRect(X + i * 40 - 10, doorBot - 150, 40, 150); }
  ctx.fillStyle = '#b9ad94'; ctx.fillRect(X, doorBot - 152, W, 6);
  // far window glow + sign
  fillPath(ctx, (c) => c.rect(X + 130, doorTop + 140, 70, 110), '#bfe6ff', '#7a4e33', 4);
  fillPath(ctx, (c) => c.rect(X + 20, doorTop + 60, 80, 34), '#2f7a5a', '#1f4a38', 3);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('WAITING', X + 28, doorTop + 83);
  // bench + waiting people (react to the shouting)
  const react = clamp(ws.loud - 0.1, 0, 1);
  cel(ctx, rrect(X + 6, doorBot - 118, 150, 14, 4), pal('#8a5632'), { s2: 4, s1: 1, line: 2.4 });
  line(ctx, [[X + 20, doorBot - 104], [X + 20, doorBot - 60]], '#4a2a1c', 6);
  line(ctx, [[X + 142, doorBot - 104], [X + 142, doorBot - 60]], '#4a2a1c', 6);
  mini(ctx, { skin: '#c58b5e', shirt: '#6a5acd', pants: '#3d4560', hair: '#241a28', kind: 'sit' }, X + 42, doorBot - 66, 0.92, 1, t, 0, react, 3);
  mini(ctx, { skin: '#d9a073', shirt: '#e84a5f', pants: '#2c4a7a', hair: '#4a3a2a', kind: 'sit', sari: true }, X + 100, doorBot - 66, 0.9, -1, t, 0, react, 7);
  mini(ctx, { skin: '#b87a4e', shirt: '#ffd23f', pants: '#3d4560', hair: '#1d1620', kind: 'stand', hat: true }, X + 186, doorBot - 6, 0.88, -1, t, 0, react, 11);
  // light spill brightens the corridor while open
  ctx.restore();
  // frame
  fillPath(ctx, (c) => { c.rect(X - 16, doorTop - 20, W + 32, 20); c.rect(X - 16, doorTop, 16, doorBot - doorTop); c.rect(X + W, doorTop, 16, doorBot - doorTop); }, '#7a4e33', '#3a2018', 3);
  // door leaf: hinged on the right, swings toward camera with momentum; opening leaf narrows and grows towards the viewer
  const a = (ws.door * PI) / 180;
  const fx = X + W - Math.max(10, W * Math.cos(a));
  const ext = Math.sin(a) * 38;
  const leaf = [[X + W, doorTop], [fx, doorTop - ext], [fx, doorBot + ext * 0.5], [X + W, doorBot]] as Pt[];
  const lp = pal(a > 1.2 ? '#8a5230' : '#a8693a');
  cel(ctx, poly(leaf), lp, { s2: Math.max(4, 16 * Math.cos(a)), s1: 3, line: 3 });
  if (a < 1.3) {
    const w = Math.abs(fx - (X + W));
    ctx.save(); ctx.beginPath(); poly(leaf)(ctx); ctx.clip();
    for (const [py, ph] of [[doorTop + 50, 220], [doorTop + 320, 360]]) fillPath(ctx, (c) => c.rect(fx + w * 0.14, py, w * 0.72, ph), 'rgba(0,0,0,0)', lp.o, 3);
    fillPath(ctx, ell(fx + w * 0.12, (doorTop + doorBot) / 2 + 10, 8, 8), '#f1c24a', '#4a2a1c', 2);
    ctx.restore();
  }
  // light spilling through the doorway onto the floor
  const spill = clamp(Math.sin(a), 0, 1);
  if (spill > 0.02) {
    ctx.fillStyle = `rgba(255,246,206,${0.34 * spill})`;
    ctx.beginPath(); ctx.moveTo(X + 4, doorBot); ctx.lineTo(X + W - 8, doorBot); ctx.lineTo(X + W - 160, 1700); ctx.lineTo(X - 260, 1700); ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.2 * spill})`;
    ctx.beginPath(); ctx.moveTo(X + 40, doorBot); ctx.lineTo(X + W - 60, doorBot); ctx.lineTo(X + W - 220, 1700); ctx.lineTo(X - 160, 1700); ctx.fill();
  }
}

// ───────────────────────── middle objects (functional furniture) ─────────────────────────
export function drawChair(ctx: Ctx, ws: WorldState, t: number) {
  const cx = ws.chairX, gy = LAY.dY;
  const roll = (cx - LAY.chairX);
  ctx.save();
  ctx.translate(cx, gy);
  // base + wheels (rotate with roll distance)
  const dk = pal('#3d4560');
  cel(ctx, poly([[-70, -26], [70, -26], [62, -14], [-62, -14]]), dk, { s2: 4, s1: 1, line: 2.4 });
  for (const wx of [-62, 0, 62]) {
    fillPath(ctx, ell(wx, -10, 11, 11), '#2a2530', '#14101a', 2.4);
    const a = roll * 0.09;
    line(ctx, [[wx, -10], [wx + Math.cos(a) * 9, -10 + Math.sin(a) * 9]], '#9a93a8', 2);
  }
  cel(ctx, poly([[-8, -150], [8, -150], [7, -26], [-7, -26]]), dk, { s2: 4, s1: 1, line: 2.4 });
  ctx.save();
  ctx.translate(0, -150);
  ctx.rotate(ws.chairRot);
  const cp = pal('#5a78b8');
  cel(ctx, rrect(-66, -34, 132, 36, 14), cp, { s2: 10, s1: 4, line: 3 });
  cel(ctx, smooth([[-72, -30], [-50, -30], [-46, -280], [-74, -276]]), cp, { s2: 10, s1: 4, line: 3 });
  line(ctx, [[-60, -240], [-58, -60]], pal('#5a78b8').h, 3);
  ctx.restore();
  ctx.restore();
  // contact shadow
  ctx.fillStyle = 'rgba(70,40,110,0.28)';
  ctx.beginPath(); ctx.ellipse(cx + 20, gy + 4, 90, 12, 0, 0, PI * 2); ctx.fill();
}

export function drawDesk(ctx: Ctx, ws: WorldState, t: number) {
  const L = LAY.deskL, R = LAY.deskR, top = LAY.deskTop;
  const sh = ws.deskShake;
  // contact + cast shadow of the desk on the floor
  ctx.fillStyle = 'rgba(70,40,110,0.26)';
  ctx.beginPath(); ctx.moveTo(L + 20, 1500); ctx.lineTo(R + 150, 1500); ctx.lineTo(R + 190, 1546); ctx.lineTo(L + 60, 1546); ctx.fill();
  // legs
  cel(ctx, poly([[R - 34, top + 26], [R - 6, top + 26], [R - 6, 1532], [R - 34, 1532]]), pal('#8a5632'), { s2: 7, s1: 2, line: 2.8 });
  cel(ctx, poly([[L + 8, top + 26], [L + 30, top + 26], [L + 30, 1486], [L + 8, 1486]]), pal('#6e4426'), { s2: 6, s1: 2, line: 2.6 });
  // drawer unit on the patient side
  cel(ctx, rrect(R - 150, top + 26, 118, 150, 4), pal('#9a6338'), { s2: 8, s1: 3, line: 2.8 });
  for (let i = 0; i < 2; i++) { fillPath(ctx, (c) => c.rect(R - 140, top + 38 + i * 68, 98, 56), 'rgba(0,0,0,0)', '#4a2a1c', 2.4); fillPath(ctx, ell(R - 92, top + 66 + i * 68, 7, 4), '#e8c15a', '#4a2a1c', 1.6); }
  // slab top: thick edge + lighter top surface
  ctx.save();
  ctx.translate(0, sh * 1.6);
  cel(ctx, poly([[L, top], [R, top], [R - 8, top + 28], [L + 6, top + 28]]), pal('#b0713f'), { s2: 8, s1: 3, line: 3 });
  cel(ctx, poly([[L + 10, top - 20], [R + 16, top - 20], [R, top], [L, top]]), pal('#d49a62'), { s2: 6, s1: 2, line: 2.6, sss: true });
  ctx.restore();
  // things on the desk — all shake/rattle when it is hit
  const dy = Math.abs(sh) * 5 * (sh > 0 ? 1 : 0.6);
  // prescription pad + pen
  cel(ctx, poly([[430, top - 14 - dy * 0.3], [520, top - 14 - dy * 0.3], [530, top - 22 - dy * 0.3], [440, top - 22 - dy * 0.3]]), pal('#fffaf0'), { s2: 3, s1: 1, line: 2.2 });
  line(ctx, [[444, top - 18 - dy * 0.3], [510, top - 18 - dy * 0.3]], '#b8c4d8', 1.6);
  ctx.save(); ctx.translate(560 + sh * 3, top - 16 - dy); ctx.rotate(0.15 + sh * 0.2);
  line(ctx, [[-24, 0], [24, 0]], '#2252a8', 6); line(ctx, [[24, 0], [32, 0]], '#222', 4);
  ctx.restore();
  // tea cup with steam + ripples
  const cxp = 590 + sh * 2, cyp = top - 22 - dy * 1.4;
  cel(ctx, poly([[cxp - 22, cyp - 30], [cxp + 22, cyp - 30], [cxp + 16, cyp], [cxp - 16, cyp]]), pal('#fffaf0'), { s2: 6, s1: 2, line: 2.6 });
  curve(ctx, [cxp + 22, cyp - 24], [cxp + 40, cyp - 18], [cxp + 17, cyp - 6], '#4a2a1c', 3.2);
  fillPath(ctx, ell(cxp, cyp - 30, 22, 5), '#a8602a', '#4a2a1c', 2);
  ctx.strokeStyle = 'rgba(255,230,190,0.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cxp + Math.sin(t * 9) * 2, cyp - 30, 10 + Math.abs(sh) * 5, 2.4, 0, 0, PI * 2); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.55 + i * 0.33) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - p)})`; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cxp - 6 + Math.sin(p * 7 + i) * 6, cyp - 38 - p * 70); ctx.quadraticCurveTo(cxp + Math.sin(p * 7 + i + 1) * 12, cyp - 60 - p * 70, cxp + 4 + Math.sin(p * 6 + i) * 8, cyp - 80 - p * 70); ctx.stroke();
  }
  // desk lamp: swings on its hinge after being hit
  ctx.save(); ctx.translate(R - 24, top - 20 - dy * 0.5); ctx.rotate(sh * 0.07 + ws.slam * 0.05);
  cel(ctx, rrect(-26, -4, 52, 10, 4), pal('#3d4560'), { s2: 4, s1: 1, line: 2.4 });
  line(ctx, [[0, -2], [-10, -78], [30, -120]], '#3d4560', 6);
  cel(ctx, smooth([[8, -128], [58, -112], [46, -92], [4, -108]]), pal('#e8b83a'), { s2: 6, s1: 2, line: 2.4 });
  ctx.fillStyle = 'rgba(255,230,150,0.35)'; ctx.beginPath(); ctx.moveTo(14, -100); ctx.lineTo(54, -94); ctx.lineTo(80, -20); ctx.lineTo(-10, -20); ctx.fill();
  ctx.restore();
}

export function drawStool(ctx: Ctx, ws: WorldState) {
  const gy = LAY.pY;
  const sx = ws.stoolX;
  ctx.fillStyle = 'rgba(70,40,110,0.28)';
  ctx.beginPath(); ctx.ellipse(sx + 24, gy + 4, 74, 11, 0, 0, PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(sx + (ws.stoolRot < -0.2 ? 40 : 0), gy);
  ctx.rotate(ws.stoolRot);
  const wp = pal('#a97a4a');
  for (const [dx, k] of [[-44, 1], [42, 1], [-6, 0.6]] as number[][]) {
    cel(ctx, poly([[dx * 0.55 - 6, -128], [dx * 0.55 + 6, -128], [dx + 6, 0], [dx - 6, 0]]), wp, { s2: 4, s1: 1, line: 2.4 });
    void k;
  }
  line(ctx, [[-36, -50], [34, -50]], wp.o, 4);
  cel(ctx, rrect(-62, -150, 124, 28, 12), pal('#c48a52'), { s2: 8, s1: 3, line: 3, sss: true });
  ctx.restore();
}

export function drawItems(ctx: Ctx, kind: 'paper' | 'book', x: number, y: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (kind === 'paper') {
    cel(ctx, poly([[-34, -26], [30, -30], [34, 28], [-30, 30]]), pal('#fffaf0'), { s2: 4, s1: 1, line: 2.4 });
    for (let i = 0; i < 4; i++) line(ctx, [[-22, -14 + i * 11], [20, -16 + i * 11]], '#8aa0c8', 2);
    line(ctx, [[-22, 20], [6, 16]], '#d33', 2.4);
  } else {
    cel(ctx, rrect(-32, -22, 64, 44, 4), pal('#3a5fb0'), { s2: 6, s1: 2, line: 2.6 });
    fillPath(ctx, (c) => c.rect(-26, -16, 6, 32), '#fff4cf');
    ctx.fillStyle = '#fff4cf'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('MEDICINE', 6, 4);
  }
  ctx.restore();
}

// ───────────────────────── foreground layer (fastest parallax) ─────────────────────────
export function drawForeground(ctx: Ctx, ws: WorldState, t: number, camX: number) {
  const gust = 0.5 + 0.5 * noise1(t * 0.4, 3);
  ctx.save();
  ctx.translate(-0.42 * (camX - 585), 0);
  const blur = (ctx as any).filter !== undefined;
  if (blur) (ctx as any).filter = 'blur(5px)';
  // big plant leaves bottom-left (close to the lens)
  for (let i = 0; i < 5; i++) {
    const a = -PI / 2 - 0.9 + i * 0.42 + Math.sin(t * 1.5 + i) * 0.05 * (0.6 + gust);
    const L = 420 + (i % 2) * 90;
    const bx = -110, by = 2020;
    const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L;
    cel(ctx, smooth([[bx, by], [(bx + ex) / 2 + 60, (by + ey) / 2], [ex, ey], [(bx + ex) / 2 - 60, (by + ey) / 2 + 10]]), pal(i % 2 ? '#2f8a4a' : '#3da356'), { s2: 20, s1: 7, line: 3 });
  }
  if (blur) (ctx as any).filter = 'none';
  ctx.restore();
  // hanging wire / pendant with sway at the top
  ctx.save();
  ctx.translate(-0.3 * (camX - 585), 0);
  const sw = Math.sin(t * 1.1) * 6 + ws.slam * 5;
  line(ctx, [[1000, -300], [1000 + sw * 0.4, 330], [1000 + sw, 420]], '#2f2a38', 3);
  ctx.restore();
}
void lerp; void sstep; void mulberry;
