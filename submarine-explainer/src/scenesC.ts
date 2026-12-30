// Scenes 4 (pressure porthole), 6 (navigation), 7 (sonar ending)
import { OUT, TAU, clamp, lerp, sm, easeOut, backOut, hash, mix, cel, flat, circle, ellipse, rrect, setLight, line, fract } from './util';
import { NILA, TAREK, RAKIB, SUMON } from './character';
import { actor, evalActor, drawActor, handWorld, Frame } from './actor';
import { LINES } from './script';
import { W, H, FONT, drawOcean, bubbles, school, fish, jelly, kelp, subExterior, label, burst, drops, ring, puff } from './world';
import { shake, KEYS } from './scenesA';
import { hud, bnum } from './scenesB';

// ============================================================ SCENE 4 — porthole, pressure
const nila4 = actor(NILA, {
  id: 'nila', x0: 330, y: 1330, scale: 1.3, face: 1, lines: LINES, vol: 0.5, extraBlinks: [35.8, 37.3],
  moves: [{ t0: 36.1, t1: 36.8, x0: 330, x1: 470, face: 1 }, { t0: 38.0, t1: 38.7, x0: 470, x1: 380, face: 1 }],
  acts: [{ t0: 31.3, t1: 32.3, name: 'warn' }, { t0: 32.5, t1: 35.2, name: 'pointAt', p: { wx: 540, wy: 540 } }, { t0: 36.5, t1: 37.9, name: 'hold', p: { wx: 600, wy: 1130, hand: 0 } }, { t0: 38.9, t1: 41.2, name: 'pointAt', p: { wx: 540, wy: 600 } }, { t0: 41.4, t1: 42.9, name: 'explainB' }],
  emo: [{ t: 30.9, e: 'proud', i: 5, tr: 0.01 }, { t: 31.4, e: 'worry', i: 5 }, { t: 33.0, e: 'determined', i: 4 }, { t: 36.2, e: 'cunning', i: 6 }, { t: 37.2, e: 'determined', i: 7 }, { t: 37.9, e: 'smirk', i: 5 }, { t: 39.0, e: 'proud', i: 6 }, { t: 41.0, e: 'joy', i: 5 }],
  look: [{ t: 30.9, gx: -0.4, gy: 0, yaw: 0.2 }, { t: 32.4, gx: 0.8, gy: -0.8, yaw: 0.6 }, { t: 35.6, gx: 0.2, gy: -0.1, yaw: 0.3 }, { t: 36.3, gx: 0.8, gy: 0.2, yaw: 0.6 }, { t: 37.6, gx: -0.4, gy: 0, yaw: 0.2 }, { t: 39.0, gx: 0.7, gy: -0.8, yaw: 0.5 }, { t: 41.6, gx: -0.4, gy: 0, yaw: 0.2 }],
});
const rakib4 = actor(RAKIB, {
  id: 'rakib', x0: 660, y: 1330, scale: 1.3, face: -1, vol: 0.5,
  acts: [{ t0: 32.0, t1: 35.5, name: 'eat' }, { t0: 35.7, t1: 36.6, name: 'cheeks' }, { t0: 37.0, t1: 40.8, name: 'cheeks' }],
  emo: [{ t: 30.9, e: 'excited', i: 7, tr: 0.01 }, { t: 32.0, e: 'joy', i: 5 }, { t: 35.6, e: 'shock', i: 8, tr: 0.1 }, { t: 36.2, e: 'worry', i: 4 }, { t: 36.9, e: 'shock', i: 9, tr: 0.08 }, { t: 37.5, e: 'sad', i: 9 }, { t: 40.5, e: 'sad', i: 5 }, { t: 42.2, e: 'relief', i: 3 }],
  look: [{ t: 30.9, gx: 0.6, gy: 0, yaw: 0.45 }, { t: 33.0, gx: 0.6, gy: -0.8, yaw: 0.5 }, { t: 36.8, gx: 0.8, gy: 0.3, yaw: 0.6 }, { t: 37.8, gx: 0.5, gy: 0.8, yaw: 0.5 }],
});
const tarek4 = actor(TAREK, {
  id: 'tarek', x0: 840, y: 1330, scale: 1.3, face: 1, vol: 0.6,
  acts: [{ t0: 31.7, t1: 32.7, name: 'hold', p: { wx: 965, wy: 1010 } }, { t0: 33.4, t1: 35.4, name: 'proud' }, { t0: 38.5, t1: 40.0, name: 'thumb' }, { t0: 40.2, t1: 43, name: 'proud' }],
  emo: [{ t: 30.9, e: 'joy', i: 5, tr: 0.01 }, { t: 31.8, e: 'determined', i: 5 }, { t: 33.2, e: 'proud', i: 4 }, { t: 35.5, e: 'worry', i: 5 }, { t: 35.7, e: 'shock', i: 6 }, { t: 37.3, e: 'confused', i: 4 }, { t: 38.5, e: 'proud', i: 7 }, { t: 40.5, e: 'joy', i: 6 }],
  look: [{ t: 30.9, gx: 0.5, gy: 0, yaw: 0.5, face: -1 }, { t: 31.6, gx: 0.8, gy: -0.1, yaw: 0.6, face: 1 }, { t: 33.0, gx: 0.6, gy: -0.6, yaw: 0.5, face: -1 }, { t: 37.3, gx: 0.6, gy: 0.2, yaw: 0.5 }, { t: 38.5, gx: 0.6, gy: -0.6, yaw: 0.5 }],
});
let grab: [number, number] | null = null;
const boxDepth = (t: number) => (t < 32.6 ? 20 : 20 + 62 * (t - 32.6));
const CRUSH = 35.6;
function chips(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, k: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1 - 0.58 * k, 1 - 0.38 * k);
  flat(ctx, () => { ctx.moveTo(-28, -42); for (let i = 0; i < 8; i++) ctx.lineTo(-28 + i * 8 + 4, i % 2 ? -42 : -50 + k * 4); ctx.lineTo(28, -42); ctx.lineTo(24 - k * 6, 40); for (let i = 0; i < 8; i++) ctx.lineTo(24 - i * 7 - 3, i % 2 ? 40 : 48); ctx.lineTo(-24, 40); ctx.closePath(); }, '#ff5a2a', OUT, 4);
  circle(ctx, 0, -2, 17, '#ffd93d', OUT, 3.5); ctx.fillStyle = '#e0292d'; ctx.font = `900 18px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('চিপস', 0, 5);
  if (k > 0.1) { ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-20 + i * 11, -30); ctx.lineTo(-14 + i * 9, 30); ctx.stroke(); } }
  ctx.restore();
}
function portholeView(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, R: number) {
  const bd = boxDepth(t), ppm = 2.4;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  for (let k = -6; k < 12; k++) { const dTop = Math.floor((bd - 200 / ppm) / 30) * 30 + k * 30, y = cy + (dTop - bd) * ppm; ctx.fillStyle = mix('#2fb4de', '#06173f', clamp(Math.pow(dTop / 330, 0.8))); ctx.fillRect(cx - R, y, R * 2, 30 * ppm + 2); }
  for (let i = 0; i < 26; i++) { const x = cx - R + hash(i * 2.7) * R * 2, y = cy - R + ((hash(i * 1.9) * R * 2 - (bd - 20) * ppm * 0.9 + 4000) % (R * 2)); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(x, y, 2 + hash(i) * 3, 0, TAU); ctx.fill(); }
  // robot arm
  const retract = clamp((t - 32.6) / 0.25), armY = cy - R - 40 + (t < 32.6 ? 0 : -retract * 300) + 120 * sm((t - 31.8) / 0.7) * (t < 32.6 ? 1 : 0);
  const k = sm((t - CRUSH) / 0.45); const off = (t - 32.6) * 0;
  const bx = cx + Math.sin(t * 1.5) * 6 * (1 - k), by = cy + off + (t < 32.6 ? -120 + 120 * sm((t - 31.8) / 0.7) : 0);
  if (t < 32.9) { cel(ctx, () => rrect(ctx, cx - 14, armY - 200, 28, 330, 8), '#6f7f98', '#44536e', 8, OUT, 5); flat(ctx, () => { ctx.moveTo(cx - 60, by - 62); ctx.lineTo(cx + 60, by - 62); ctx.lineTo(cx + 40, by - 100); ctx.lineTo(cx - 40, by - 100); ctx.closePath(); }, '#8c9db4', OUT, 4); }
  // pressure arrows
  const pa = clamp((bd - 40) / 220) * (1 - k * 0.5);
  if (t > 32.8 && pa > 0.02) for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26, len = 30 + 70 * pa + Math.sin(t * 8 + i) * 6, d0 = 120 + 40 * (1 - k * 0.6); const x1 = bx + Math.cos(a) * (d0 + len), y1 = by + Math.sin(a) * (d0 + len), x2 = bx + Math.cos(a) * d0, y2 = by + Math.sin(a) * d0; line(ctx, x1, y1, x2, y2, '#ff5a4a', 7 + 4 * pa); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 + Math.cos(a + 2.6) * 18, y2 + Math.sin(a + 2.6) * 18); ctx.lineTo(x2 + Math.cos(a - 2.6) * 18, y2 + Math.sin(a - 2.6) * 18); ctx.fillStyle = '#ff5a4a'; ctx.fill(); }
  // box
  ctx.save(); ctx.translate(bx, by + k * 20); ctx.rotate(Math.sin(t * 2) * 0.05 + k * 0.4); ctx.scale(1 - 0.5 * k, 1 - 0.3 * k);
  cel(ctx, () => rrect(ctx, -65, -65, 130, 130, 10), '#d3dde8', '#98a8bc', 22, OUT, 6);
  ctx.fillStyle = '#3d9be0'; ctx.fillRect(-65, -14, 130, 30); ctx.fillStyle = '#fff'; ctx.font = `900 26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('টিন বাক্স', 0, 8);
  if (k > 0) { ctx.strokeStyle = OUT; ctx.lineWidth = 5; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-60 + i * 30, -60); ctx.lineTo(-40 + i * 24 + hash(i) * 20, 0); ctx.lineTo(-62 + i * 32, 60); ctx.globalAlpha = k; ctx.stroke(); ctx.globalAlpha = 1; } ctx.fillStyle = `rgba(20,30,60,${0.35 * k})`; ctx.beginPath(); ctx.moveTo(-65, -65); ctx.lineTo(-20, -10); ctx.lineTo(-65, 50); ctx.fill(); ctx.beginPath(); ctx.moveTo(65, -60); ctx.lineTo(10, 0); ctx.lineTo(65, 60); ctx.fill(); }
  ctx.restore();
  bubbles(ctx, t, cx - 160, cx + 160, cy + R, R * 2, 8, 91, 0.7);
  // hologram: round body diagram
  const hk = sm((t - 38.0) / 0.7) * (t < 43 ? 1 : 0);
  if (hk > 0) {
    ctx.fillStyle = `rgba(4,40,62,${0.88 * hk})`; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.globalAlpha = hk; ctx.strokeStyle = 'rgba(80,255,200,.25)'; ctx.lineWidth = 2; for (let g = -R; g < R; g += 40) { ctx.beginPath(); ctx.moveTo(cx + g, cy - R); ctx.lineTo(cx + g, cy + R); ctx.moveTo(cx - R, cy + g); ctx.lineTo(cx + R, cy + g); ctx.stroke(); }
    const rr = 150 + Math.sin(t * 3) * 2;
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, d0 = rr + 20, len = 46 + Math.sin(t * 6 + i) * 8; const x1 = cx + Math.cos(a) * (d0 + len), y1 = cy + 20 + Math.sin(a) * (d0 + len), x2 = cx + Math.cos(a) * d0, y2 = cy + 20 + Math.sin(a) * d0; line(ctx, x1, y1, x2, y2, '#5fb8ff', 6); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 + Math.cos(a + 0.5) * 17 + Math.cos(a) * 9, y2 + Math.sin(a + 0.5) * 17 + Math.sin(a) * 9); ctx.lineTo(x2 + Math.cos(a - 0.5) * 17 + Math.cos(a) * 9, y2 + Math.sin(a - 0.5) * 17 + Math.sin(a) * 9); ctx.fillStyle = '#5fb8ff'; ctx.fill(); }
    circle(ctx, cx, cy + 20, rr, '#0e2f5a', '#9ff0ff', 6); circle(ctx, cx, cy + 20, rr - 26, '#12406f', '#38c8ff', 4);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t * 0.1; ctx.save(); ctx.translate(cx + Math.cos(a) * (rr - 13), cy + 20 + Math.sin(a) * (rr - 13)); ctx.rotate(a); flat(ctx, () => rrect(ctx, -9, -19, 18, 38, 4), '#f2b632', OUT, 3.5); ctx.restore(); }
    ctx.fillStyle = '#d9fbff'; ctx.font = `800 34px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('গোলাকার সিলিন্ডার', cx, cy + 28);
    ctx.save(); ctx.translate(cx - R * 0.55, cy - R * 0.55); flat(ctx, () => rrect(ctx, -34, -34, 68, 68, 6), '#4a2a2a', '#ff5a4a', 5); line(ctx, -30, -30, 30, 30, '#ff5a4a', 8); line(ctx, 30, -30, -30, 30, '#ff5a4a', 8); ctx.restore();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // glass shine
  ctx.beginPath(); ctx.arc(cx, cy, R - 24, Math.PI * 1.1, Math.PI * 1.42); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R - 24, Math.PI * 1.5, Math.PI * 1.56); ctx.stroke();
  return k_(t);
}
const k_ = (t: number) => sm((t - CRUSH) / 0.45);

export function scene4(ctx: CanvasRenderingContext2D, t: number) {
  setLight(-0.12, -0.98);
  const sk = shake(t, CRUSH, 16, 0.8), sk2 = shake(t, 37.25, 6, 0.4);
  ctx.save(); const z = 1.13 * (1 + 0.035 * ((t - 31) / 12)); ctx.translate(540 + sk.x + sk2.x, 1010 + sk.y + sk2.y); ctx.scale(z, z); ctx.translate(-540, -900);
  // wall
  ctx.fillStyle = '#d3e0ec'; ctx.fillRect(-120, -260, W + 240, 1700);
  for (let x = -60; x < W + 60; x += 180) { ctx.fillStyle = ((x + 60) / 180) % 2 ? '#c6d6e6' : '#d3e0ec'; ctx.fillRect(x, -60, 180, 1250); ctx.strokeStyle = '#a9bdd2'; ctx.lineWidth = 3; ctx.strokeRect(x, -60, 180, 1250); for (const y of [30, 1130]) circle(ctx, x + 14, y, 4, '#8fa6bf', null); }
  ctx.fillStyle = '#9fb2c9'; ctx.fillRect(-60, 1150, W + 120, 190); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-60, 1150); ctx.lineTo(W + 60, 1150); ctx.stroke();
  ctx.fillStyle = '#4e607f'; ctx.fillRect(-120, 1330, W + 240, 900); ctx.fillStyle = '#f2b632'; for (let x = -60; x < W + 60; x += 90) { ctx.beginPath(); ctx.moveTo(x, 1330); ctx.lineTo(x + 45, 1330); ctx.lineTo(x + 25, 1350); ctx.lineTo(x - 20, 1350); ctx.fill(); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-60, 1330); ctx.lineTo(W + 60, 1330); ctx.stroke();
  // ceiling + fan + lights
  ctx.fillStyle = '#3a4a68'; ctx.fillRect(-120, -260, W + 240, 320); ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(-60, 60); ctx.lineTo(W + 60, 60); ctx.stroke();
  for (const lx of [220, 540, 860]) { const fl = hash(Math.floor(t * 12) + lx) > 0.97 ? 0.4 : 1; flat(ctx, () => rrect(ctx, lx - 90, 60, 180, 16, 8), mix('#d8e6f2', '#fffbe0', fl), OUT, 4); ctx.fillStyle = `rgba(255,248,200,${0.1 * fl})`; ctx.beginPath(); ctx.moveTo(lx - 80, 76); ctx.lineTo(lx + 80, 76); ctx.lineTo(lx + 200, 1330); ctx.lineTo(lx - 200, 1330); ctx.fill(); }
  ctx.save(); ctx.translate(950, 190); circle(ctx, 0, 0, 80, '#44546f', OUT, 6); ctx.rotate(t * 9); for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); flat(ctx, () => ctx.ellipse(34, 0, 38, 14, 0, 0, TAU), '#b9c7d8', OUT, 4); } circle(ctx, 0, 0, 10, '#f2b632', OUT, 4); ctx.restore();
  // gauges + pipes
  const dbx = boxDepth(t);
  ctx.save(); ctx.translate(110, 260); circle(ctx, 0, 0, 78, '#4a566e', OUT, 6); circle(ctx, 0, 0, 68, '#f6f2e2', OUT, 4); for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5; line(ctx, Math.cos(a) * 62, Math.sin(a) * 62, Math.cos(a) * 50, Math.sin(a) * 50, OUT, 3); } const a = Math.PI * 0.75 + clamp(dbx / 330) * Math.PI * 1.5; line(ctx, 0, 0, Math.cos(a) * 56, Math.sin(a) * 56, '#e8403f', 5); circle(ctx, 0, 0, 6, OUT, null); ctx.fillStyle = OUT; ctx.font = `800 20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('গভীরতা', 0, 40); ctx.restore();
  for (const px of [36, 1044]) { cel(ctx, () => rrect(ctx, px - 16, -60, 32, 1400, 6), '#2fb6a6', '#1c8678', 8, OUT, 5); for (let k = 0; k < 8; k++) circle(ctx, px, ((t * 90 + k * 170) % 1400) - 60, 5, '#fff', null); }
  // button panel
  flat(ctx, () => rrect(ctx, 920, 930, 110, 150, 14), '#4a5a78', OUT, 6); const pressed = t > 32.3 && t < 32.9; circle(ctx, 975, 1010, 34, '#8a1c1c', OUT, 5); circle(ctx, 975, 1010 - (pressed ? 2 : 8), 26, pressed ? '#ff9a8a' : '#e8403f', OUT, 4); circle(ctx, 975, 970, 8, pressed ? '#3aff7a' : '#555', OUT, 3);
  // porthole
  const PX = 540, PY = 590;
  circle(ctx, PX, PY, 408, '#8fa2ba', OUT, 9); circle(ctx, PX, PY, 372, '#6f819a', OUT, 5);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; circle(ctx, PX + Math.cos(a) * 390, PY + Math.sin(a) * 390, 9, '#c7d3e2', OUT, 3.5); line(ctx, PX + Math.cos(a) * 385, PY + Math.sin(a) * 385, PX + Math.cos(a) * 395, PY + Math.sin(a) * 395, OUT, 2.5); }
  portholeView(ctx, t, PX, PY, 346);
  // depth readout
  const dd = boxDepth(t); hud(ctx, `বাক্সের গভীরতা: ${bnum(Math.min(dd, 340))} মি.`, 540, 175);
  // actors
  const fN = evalActor(nila4, t), fR = evalActor(rakib4, t), fT = evalActor(tarek4, t);
  if (!grab) { grab = handWorld(evalActor(rakib4, 36.5), 1); }
  drawActor(ctx, fR, undefined, t); drawActor(ctx, fT, undefined, t); drawActor(ctx, fN, undefined, t);
  // chips packet
  const crush = sm((t - 37.2) / 0.3);
  if (t >= 32.0 && t < 36.75) { const h = handWorld(fR, 1); chips(ctx, h[0], h[1] - 4, 0.1, 0); }
  else if (t >= 36.75) { const h = handWorld(fN, 1); chips(ctx, h[0] + 6 * crush, h[1] - 18 + 8 * crush, 0.2 + crush * 0.5, crush); }
  drops(ctx, t, 37.25, grab[0] + 30, grab[1], 22, 380, 520, 3, '#f0b14a', 1.3);
  ctx.restore();
  burst(ctx, 'মড়মড়!!', 540, 700, CRUSH + 0.05, t, '#ffe14a', 120, 1.1); burst(ctx, 'ক্রাশ!', 800, 1010, 37.25, t, '#ffb14a', 86, 0.9, 0.12);
  label(ctx, 'পানির চাপ ↓', 800, 260, 33.4, 35.4, t, { col: '#ff9a8a' }); label(ctx, 'টাইটানিয়াম রিং', 540, 980, 38.8, 42.6, t, { col: '#ffe14a', ax: 540, ay: 760 });
}

// ============================================================ SCENE 6 — navigation
const nila6 = actor(NILA, { id: 'nila', x0: 700, y: 1545, scale: 1.3, face: -1, lines: LINES, vol: 0, extraBlinks: [59.1, 64],
  acts: [{ t0: 55.8, t1: 58.0, name: 'explain' }, { t0: 58.6, t1: 60.5, name: 'pointAt', p: { wx: 900, wy: 1330 } }, { t0: 61.2, t1: 63.2, name: 'explainB' }, { t0: 63.6, t1: 65.8, name: 'balance', p: { k: 0.4 } }],
  emo: [{ t: 54.9, e: 'excited', i: 5, tr: 0.01 }, { t: 55.6, e: 'joy', i: 6 }, { t: 58.6, e: 'excited', i: 7 }, { t: 61.0, e: 'cunning', i: 4 }, { t: 63.6, e: 'awe', i: 5 }, { t: 65.0, e: 'excited', i: 5 }],
  look: [{ t: 54.9, gx: -0.4, gy: 0, yaw: 0.22 }, { t: 58.6, gx: 0.2, gy: 0, yaw: 0.3 }, { t: 60.0, gx: -0.4, gy: 0, yaw: 0.2 }, { t: 63.6, gx: 0.7, gy: 0.1, yaw: 0.5 }], });
const tarek6 = actor(TAREK, { id: 'tarek', x0: 340, y: 1545, scale: 1.22, face: -1, vol: 0,
  acts: [{ t0: 55.5, t1: 60.8, name: 'hold', p: { wx: 262, wy: 1350, both: 1 } }, { t0: 60.9, t1: 61.8, name: 'reach', p: { x0: 262, y0: 1350, x1: 230, y1: 1330, both: 1, k: 0.6, str: 0.8 } }, { t0: 62.5, t1: 63.4, name: 'reach', p: { x0: 230, y0: 1330, x1: 285, y1: 1375, both: 1, k: 0.6, str: 0.8 } }, { t0: 63.6, t1: 65.9, name: 'wheel', p: { wx: 262, wy: 1355, r: 22, rate: 2.5 } }],
  emo: [{ t: 54.9, e: 'joy', i: 6, tr: 0.01 }, { t: 57.0, e: 'determined', i: 5 }, { t: 61.0, e: 'determined', i: 7 }, { t: 64.0, e: 'cunning', i: 5 }],
  look: [{ t: 54.9, gx: 0.9, gy: 0, yaw: 0.5 }, { t: 61.0, gx: 0.9, gy: 0.3, yaw: 0.6 }, { t: 62.6, gx: 0.9, gy: -0.3, yaw: 0.6 }] });
const sumon6 = actor(SUMON, { id: 'sumon', x0: 940, y: 1545, scale: 1.15, face: -1, vol: 0,
  acts: [{ t0: 56, t1: 59, name: 'chin' }, { t0: 62, t1: 64, name: 'nod' }],
  emo: [{ t: 54.9, e: 'joy', i: 5, tr: 0.01 }, { t: 58, e: 'confused', i: 4 }, { t: 62, e: 'excited', i: 5 }, { t: 64.5, e: 'joy', i: 6 }], look: [{ t: 54.9, gx: 0.6, gy: 0, yaw: 0.5 }] });

const pitch6 = (t: number) => (t < 60.8 ? 0 : t < 62.5 ? -0.24 * sm((t - 60.8) / 0.7) * (1 - 0.0) : t < 63.9 ? lerp(-0.24, 0.2, sm((t - 62.5) / 0.9)) : lerp(0.2, 0, sm((t - 63.9) / 0.8)));
const planes6 = (t: number) => (t < 58.6 ? 0.45 * Math.sin((t - 55) * 3.4) * sm((t - 55) / 0.6) : t < 60.8 ? 0.1 : t < 62.5 ? -0.55 : t < 63.9 ? 0.55 : 0.1);
const yaw6 = (t: number) => (t < 63.8 ? 0 : sm((t - 63.8) / 1.6));
const travel6 = (t: number) => 230 * (t - 55) + (t > 58.6 ? 260 * sm((t - 58.6) / 0.8) * 1 : 0) + (t > 60.5 ? 140 * (t - 60.5) : 0);
const depthY6 = (t: number) => (t < 60.8 ? 0 : t < 62.5 ? 240 * sm((t - 60.8) / 1.7) : 240 - 240 * sm((t - 62.5) / 1.6) * 0.6);

function interiorRoom(ctx: CanvasRenderingContext2D, t: number, x0: number, y0: number, w: number, h: number, pitch: number) {
  ctx.save(); ctx.beginPath(); rrect(ctx, x0, y0, w, h, 40); ctx.clip();
  ctx.translate(x0 + w / 2, y0 + h * 0.6); ctx.rotate(-pitch * 0.45); ctx.translate(-(x0 + w / 2), -(y0 + h * 0.6));
  ctx.fillStyle = '#e2ebf4'; ctx.fillRect(x0 - 80, y0 - 80, w + 160, h + 160); for (let x = x0 - 40; x < x0 + w + 40; x += 130) { ctx.strokeStyle = '#b6c6d8'; ctx.lineWidth = 3; ctx.strokeRect(x, y0 - 50, 130, h); }
  ctx.fillStyle = '#4a5a78'; ctx.fillRect(x0 - 80, 1500, w + 160, 160); ctx.fillStyle = '#f2b632'; for (let x = x0 - 80; x < x0 + w + 80; x += 80) { ctx.beginPath(); ctx.moveTo(x, 1500); ctx.lineTo(x + 40, 1500); ctx.lineTo(x + 20, 1512); ctx.lineTo(x - 20, 1512); ctx.fill(); }
  // forward viewport with scrolling sea
  flat(ctx, () => rrect(ctx, x0 + 40, y0 + 50, 340, 230, 26), '#6f819a', OUT, 7); ctx.save(); ctx.beginPath(); rrect(ctx, x0 + 54, y0 + 64, 312, 202, 18); ctx.clip();
  ctx.fillStyle = '#1e8bc4'; ctx.fillRect(x0, y0, 420, 300); ctx.fillStyle = '#146aa3'; ctx.fillRect(x0, y0 + 150, 420, 150); const tv = travel6(t);
  for (let i = 0; i < 6; i++) { const x = ((x0 + 60 + i * 130 + tv * 1.6) % 700) - 150; cel(ctx, () => ctx.ellipse(x, y0 + 270, 60, 40, 0, Math.PI, TAU), '#7b8aa6', '#4e5c78', 8, OUT, 4); }
  school(ctx, t, { n: 4, y0: y0 + 90, y1: y0 + 220, sp: 120, s: 0.7, seed: 21, dir: 1 }); ctx.restore();
  for (let i = 0; i < 3; i++) circle(ctx, x0 + 480 + i * 60, y0 + 70, 12, hash(Math.floor(t * 2) + i) > 0.5 ? '#3aff7a' : '#ffd24a', OUT, 3.5);
  // sonar screen
  flat(ctx, () => rrect(ctx, x0 + 650, y0 + 60, 300, 210, 18), '#10213f', OUT, 6); ctx.save(); ctx.beginPath(); rrect(ctx, x0 + 662, y0 + 72, 276, 186, 12); ctx.clip(); ctx.fillStyle = '#0d3b2e'; ctx.fillRect(x0 + 650, y0 + 60, 300, 210); ctx.strokeStyle = '#38ff9a'; ctx.lineWidth = 2; for (let r = 30; r < 160; r += 40) { ctx.beginPath(); ctx.arc(x0 + 800, y0 + 165, r, 0, TAU); ctx.stroke(); } const a = t * 2.2; line(ctx, x0 + 800, y0 + 165, x0 + 800 + Math.cos(a) * 140, y0 + 165 + Math.sin(a) * 140, '#9dffd0', 4); circle(ctx, x0 + 840 + Math.sin(t) * 10, y0 + 130, 5, '#ffffff', null); ctx.restore();
  // helm console
  cel(ctx, () => rrect(ctx, x0 + 20, 1330, 340, 175, 14), '#4a5a78', '#2f3b55', 16, OUT, 6);
  for (let i = 0; i < 5; i++) circle(ctx, x0 + 60 + i * 30, 1470, 8, hash(Math.floor(t * 3) + i) > 0.4 ? '#38ff9a' : '#ff5a4a', OUT, 2.5);
  ctx.restore();
}

export function scene6(ctx: CanvasRenderingContext2D, t: number) {
  setLight(-0.22, -0.97);
  ctx.fillStyle = '#0d1b36'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#16294d'; for (let y = 1600; y < H; y += 60) ctx.fillRect(0, y, W, 4);
  const pitch = pitch6(t), tv = travel6(t), dy = depthY6(t), yaw = yaw6(t);
  // ---------- exterior panel
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 940); ctx.clip();
  const zk = t < 58.3 ? 1 : t < 59.2 ? 1 + 0.75 * sm((t - 58.3) / 0.9) : t < 60.9 ? 1.75 : 1.75 - 0.75 * sm((t - 60.9) / 1);
  const zc = { x: 800, y: 470 };
  ctx.translate(zc.x, zc.y); ctx.scale(zk, zk); ctx.translate(-zc.x, -zc.y);
  drawOcean(ctx, t, { surfY: -900 - dy * 2.5, ppm: 3, ray: 0, snow: 50, deep: '#082a5e' });
  ctx.fillStyle = 'rgba(8,30,80,.42)'; ctx.beginPath(); ctx.moveTo(-200, 940); for (let x = -200; x <= 1400; x += 100) ctx.lineTo(x, 620 + Math.sin(((x + tv * 0.15) * 0.006)) * 80 + Math.sin((x + tv * 0.15) * 0.019) * 40 - dy * 0.15 + 160); ctx.lineTo(1400, 940); ctx.fill();
  // far whale silhouette
  { const wx = 1500 - ((t * 30 + 200) % 2100), wy = 260 + Math.sin(t * 0.5) * 20 - dy * 0.15; ctx.fillStyle = 'rgba(10,40,100,.55)'; ctx.beginPath(); ctx.ellipse(wx, wy, 150, 46, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(wx + 140, wy); ctx.lineTo(wx + 210, wy - 40 + Math.sin(t * 2) * 12); ctx.lineTo(wx + 200, wy + 20); ctx.fill(); }
  // mid reef (parallax)
  for (let i = 0; i < 9; i++) { const x = (((i * 260 + tv * 0.5) % 2340) + 2340) % 2340 - 400, bx = 1080 - x, y = 900 - dy * 0.5; const s = 0.8 + hash(i * 3) * 0.7; cel(ctx, () => ctx.ellipse(bx, y, 120 * s, 120 * s, 0, Math.PI, TAU), '#4b6aa0', '#2f4573', 14, OUT, 4); kelp(ctx, bx + 40, y, 110 * s, t, i, '#2a9a6a'); }
  school(ctx, t, { n: 7, y0: 150, y1: 700, sp: 150, s: 0.9, seed: 30, dir: 1, camX: 0 });
  school(ctx, t, { n: 4, y0: 120, y1: 800, sp: 90, s: 0.8, seed: 41, dir: -1 });
  // near seabed
  ctx.beginPath(); ctx.moveTo(-200, 1100); for (let x = -200; x <= 1400; x += 60) ctx.lineTo(x, 880 - dy * 1.0 + Math.sin((x + tv) * 0.01) * 14); ctx.lineTo(1400, 1100); ctx.fillStyle = '#c9b06e'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke();
  // sub
  const subx = 520, suby = 450 + (pitch * 90) + (t > 60.8 ? 0 : Math.sin(t * 1.2) * 6);
  const bankA = (t > 63.8 ? 0.12 : 0);
  ctx.save(); ctx.translate(subx, suby); ctx.rotate(pitch + bankA * yaw); ctx.scale(0.95 * (1 - 0.55 * yaw), 0.95);
  const prop = t * (t > 58.6 ? 34 : 12);
  subExterior(ctx, { t, prop, planes: planes6(t), rudder: yaw > 0 ? 0.9 : 0, spin: t > 58.5 ? 1 : 0, lights: 1, dark: 0 });
  ctx.restore();
  // propeller wash
  { const px = subx + 0.95 * (1 - 0.55 * yaw) * 396 * Math.cos(pitch), py = suby + 396 * 0.95 * Math.sin(pitch); for (let i = 0; i < 26; i++) { const age = fract(t * 1.3 + i / 26), x = px + age * 360, y = py + (hash(i * 2) - 0.5) * 70 * age + age * 40 * Math.sin(pitch) * 8, r = 4 + age * 14 + hash(i) * 5; ctx.globalAlpha = (1 - age) * (t > 58.5 ? 1 : 0.5); circle(ctx, x, y, r, 'rgba(225,246,255,.5)', '#fff', 2.5); } ctx.globalAlpha = 1; }
  // foreground fast streaks
  for (let i = 0; i < 6; i++) { const x = 1300 - (((t * 700 + i * 310) + tv * 1.5) % 1700), y = 100 + hash(i * 4.1) * 780; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 140, y); ctx.stroke(); }
  kelp(ctx, ((1500 - tv * 2.2) % 1800 + 1800) % 1800 - 300, 960, 330, t, 3, '#1f7a52');
  ctx.restore();
  // labels (screen space, adjust for zoom)
  const zp = (x: number, y: number): [number, number] => [zc.x + (x - zc.x) * zk, zc.y + (y - zc.y) * zk];
  let p = zp(subx - 44, suby - 97); label(ctx, 'ডাইভ প্লেন', 250, 190, 56.0, 58.2, t, { ax: p[0], ay: p[1], col: '#ffd24a' });
  p = zp(subx + 376, suby); label(ctx, 'প্রপেলার', 660, 190, 58.9, 60.9, t, { ax: p[0], ay: p[1], col: '#ff9a5a' });
  p = zp(subx - 280, suby + 8 + pitch * -100); label(ctx, 'ডাইভ প্লেন', 280, 700, 61.1, 63.5, t, { ax: p[0], ay: p[1], col: '#ffd24a' });
  p = zp(subx + 350 * (1 - 0.55 * yaw), suby - 60); label(ctx, 'রাডার', 700, 210, 63.9, 66, t, { ax: p[0], ay: p[1], col: '#ff9a5a' });
  burst(ctx, 'ভ্রুম…!', 600, 400, 58.9, t, '#ffd24a', 90, 1.0); burst(ctx, 'সুশশ!', 300, 420, 61.0, t, '#cfeaff', 70, 0.9, 0.1);
  // ---------- interior panel
  const fC = evalActor(tarek6, t), fN = evalActor(nila6, t), fS = evalActor(sumon6, t);
  ctx.save(); ctx.strokeStyle = OUT; interiorRoom(ctx, t, 40, 960, 1000, 600, pitch);
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.restore();
  ctx.save(); ctx.beginPath(); rrect(ctx, 40, 960, 1000, 600, 40); ctx.clip();
  ctx.translate(540, 1260); ctx.rotate(-pitch * 0.45); ctx.translate(-540, -1260);
  drawActor(ctx, fS, undefined, t); drawActor(ctx, fC, undefined, t); drawActor(ctx, fN, undefined, t);
  ctx.restore();
  ctx.beginPath(); rrect(ctx, 40, 960, 1000, 600, 40); ctx.strokeStyle = OUT; ctx.lineWidth = 10; ctx.stroke();
  ctx.beginPath(); rrect(ctx, 20, 940, 1040, 640, 50); ctx.strokeStyle = '#8fa2ba'; ctx.lineWidth = 8; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 940); ctx.lineTo(W, 940); ctx.strokeStyle = 'rgba(0,0,0,0)'; ctx.stroke();
}

// ============================================================ SCENE 7 — sonar ending
const nila7 = actor(NILA, { id: 'nila', x0: 540, y: 1500, scale: 1.0, face: 1, lines: LINES, vol: 0, extraBlinks: [67.2, 67.6, 73.0],
  acts: [{ t0: 66.4, t1: 68.8, name: 'explainB' }, { t0: 69.2, t1: 70.3, name: 'think' }, { t0: 70.5, t1: 72.0, name: 'handsOut' }, { t0: 72.1, t1: 73.5, name: 'shrug' }, { t0: 73.8, t1: 75.2, name: 'point' }],
  emo: [{ t: 65.5, e: 'excited', i: 5, tr: 0.01 }, { t: 66.6, e: 'worry', i: 3 }, { t: 68.0, e: 'suspicious', i: 5 }, { t: 69.3, e: 'sad', i: 4 }, { t: 70.5, e: 'confused', i: 5 }, { t: 72.0, e: 'shock', i: 4 }, { t: 72.9, e: 'cunning', i: 5 }, { t: 73.9, e: 'wink', i: 8 }],
  look: [{ t: 65.5, gx: -0.4, gy: 0, yaw: 0.22 }, { t: 67.6, gx: 0.7, gy: 0.4, yaw: 0.55 }, { t: 69.0, gx: -0.4, gy: 0, yaw: 0.2 }, { t: 72.0, gx: -0.4, gy: 0, yaw: 0.1 }] });
const tarek7 = actor(TAREK, { id: 'tarek', x0: 200, y: 1500, scale: 1.0, face: 1, vol: 0, acts: [{ t0: 69, t1: 70, name: 'nod' }], emo: [{ t: 65.5, e: 'determined', i: 5, tr: 0.01 }, { t: 68.5, e: 'worry', i: 4 }, { t: 71, e: 'bored', i: 5 }], look: [{ t: 65.5, gx: 0.7, gy: 0, yaw: 0.5 }] });
const rakib7 = actor(RAKIB, { id: 'rakib', x0: 880, y: 1500, scale: 1.0, face: -1, vol: 0, emo: [{ t: 65.5, e: 'excited', i: 5, tr: 0.01 }, { t: 67.5, e: 'bored', i: 4 }, { t: 69.5, e: 'sleepy', i: 8 }, { t: 72.5, e: 'sleepy', i: 10 }], look: [{ t: 65.5, gx: 0.5, gy: 0, yaw: 0.4 }], acts: [{ t0: 69.5, t1: 75, name: 'lookDown' }] });

const PINGS = [67.0, 69.0, 71.0, 73.0];
function darkSea(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = '#071a3d'; ctx.fillRect(0, 0, W, 940); ctx.fillStyle = '#05142f'; ctx.fillRect(0, 320, W, 620); ctx.fillStyle = '#030d22'; ctx.fillRect(0, 640, W, 300);
  for (let i = 0; i < 40; i++) { const x = hash(i * 3.3) * W, y = (hash(i * 1.1) * 940 + t * 6 * (0.4 + hash(i))) % 940; ctx.fillStyle = 'rgba(120,200,255,.35)'; ctx.beginPath(); ctx.arc(x, y, 1.5 + hash(i) * 2, 0, TAU); ctx.fill(); }
  jelly(ctx, 880 + Math.sin(t * 0.5) * 30, 700 - ((t * 10) % 40), 0.8, t, '#6fe0ff'); jelly(ctx, 140, 220 + Math.sin(t * 0.4) * 20, 0.6, t, '#c88bff');
  // ghost target + rocks revealed by pings
  const sx = 520 - (t - 66) * 14, sy = 470;
  const reveal = (x: number, y: number) => { let a = 0.12; for (const pt of PINGS) { const age = t - pt; if (age > 0 && age < 2.4) { const r = age * 620, d = Math.hypot(x - (sx - 370), y - sy); a = Math.max(a, Math.exp(-(((r - d) / 90) ** 2)) * (1 - age / 2.4)); } } return a; };
  { const gx = 900, gy = 270, a = reveal(gx, gy); ctx.save(); ctx.translate(gx, gy); ctx.scale(-0.45, 0.45); ctx.globalAlpha = 0.25 + a * 0.75; ctx.strokeStyle = '#5ff2ff'; ctx.lineWidth = 7; ctx.fillStyle = `rgba(20,80,120,${0.25 + a * 0.6})`; ctx.beginPath(); ctx.moveTo(-390, 2); ctx.bezierCurveTo(-384, -46, -290, -74, -170, -76); ctx.lineTo(170, -76); ctx.bezierCurveTo(270, -74, 340, -42, 392, -10); ctx.lineTo(392, 12); ctx.bezierCurveTo(340, 42, 270, 72, 170, 74); ctx.lineTo(-170, 74); ctx.bezierCurveTo(-290, 72, -384, 52, -392, 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeRect(-80, -150, 130, 76); ctx.restore(); }
  for (const [rx, rs] of [[130, 1.0], [760, 1.3]] as [number, number][]) { const a = reveal(rx, 860); ctx.globalAlpha = 0.3 + a * 0.7; ctx.fillStyle = `rgba(30,60,110,${0.5 + a * 0.4})`; ctx.strokeStyle = '#5ff2ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(rx - 160 * rs, 940); ctx.lineTo(rx - 90 * rs, 790); ctx.lineTo(rx - 20 * rs, 830); ctx.lineTo(rx + 70 * rs, 760); ctx.lineTo(rx + 170 * rs, 940); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }
  // our sub: dark, only portholes lit
  ctx.save(); ctx.translate(sx, sy + Math.sin(t * 0.9) * 8); ctx.scale(0.85, 0.85); subExterior(ctx, { t, prop: t * 8, planes: 0.05, rudder: 0, spin: 0, lights: 1, dark: 0.62 });
  for (let i = 0; i < 6; i++) { const x = -240 + i * 52 + (i > 2 ? 150 : 0); if (x > -150 && x < 60) continue; ctx.fillStyle = 'rgba(255,230,140,.35)'; ctx.beginPath(); ctx.arc(x, -24, 22 + Math.sin(t * 2 + i) * 2, 0, TAU); ctx.fill(); }
  ctx.restore();
  // sonar rings from the bow
  for (const pt of PINGS) { const age = t - pt; if (age > 0 && age < 2.6) { ctx.globalAlpha = (1 - age / 2.6) * 0.9; for (let k = 0; k < 3; k++) { const r = Math.max(0, age - k * 0.12) * 620; ctx.beginPath(); ctx.arc(sx - 330, sy, r, 0, TAU); ctx.strokeStyle = k === 0 ? '#9ff6ff' : '#3fbfe6'; ctx.lineWidth = 7 - k * 2; ctx.stroke(); } ctx.globalAlpha = 1; } }
}
function sonarRoom(ctx: CanvasRenderingContext2D, t: number, R: { x: number; y: number; w: number; h: number }, grow: number) {
  setLight(-0.3, 0.55);
  ctx.save(); ctx.beginPath(); rrect(ctx, R.x, R.y, R.w, R.h, 40 * (1 - grow)); ctx.clip();
  ctx.fillStyle = '#0a1830'; ctx.fillRect(R.x, R.y, R.w, R.h);
  const cx = R.x + R.w / 2, cy = R.y + R.h * 0.5, rad = R.h * 0.4;
  ctx.fillStyle = '#04281f'; ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.fill(); ctx.strokeStyle = '#38ff9a'; ctx.lineWidth = 3; for (let k = 1; k <= 4; k++) { ctx.beginPath(); ctx.arc(cx, cy, (rad * k) / 4, 0, TAU); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(cx - rad, cy); ctx.lineTo(cx + rad, cy); ctx.moveTo(cx, cy - rad); ctx.lineTo(cx, cy + rad); ctx.stroke();
  const a = t * 1.8; for (let k = 0; k < 18; k++) { ctx.fillStyle = `rgba(56,255,154,${0.2 * (1 - k / 18)})`; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rad, a - k * 0.05 - 0.05, a - k * 0.05); ctx.fill(); }
  line(ctx, cx, cy, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, '#9dffd0', 5);
  for (const [bx, by] of [[0.5, -0.3], [-0.4, 0.2], [0.2, 0.5]]) { const d = fract((a - Math.atan2(by, bx)) / TAU); ctx.globalAlpha = clamp(1 - d * 1.5); circle(ctx, cx + bx * rad, cy + by * rad, 9, '#d9fff0', null); ctx.globalAlpha = 1; }
  // tally calendar
  const days = Math.floor(clamp((t - 70.3) / 3.0) * 60); const calX = R.x + R.w * 0.04, calY = R.y + R.h * 0.1;
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(calX, calY, R.w * 0.22, R.h * 0.2); ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 4; for (let i = 0; i < Math.min(days, 60); i++) { const g = Math.floor(i / 5), p = i % 5, gx = calX + 14 + (g % 4) * (R.w * 0.052), gy = calY + 14 + Math.floor(g / 4) * (R.h * 0.058); if (p < 4) { ctx.beginPath(); ctx.moveTo(gx + p * 9, gy); ctx.lineTo(gx + p * 9, gy + R.h * 0.04); ctx.stroke(); } else { ctx.beginPath(); ctx.moveTo(gx - 4, gy + R.h * 0.034); ctx.lineTo(gx + 40, gy + 4); ctx.stroke(); } }
  if (t > 70.2) { ctx.fillStyle = '#ffe14a'; ctx.font = `900 ${Math.round(R.h * 0.05)}px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`দিন ${bnum(days)}`, calX, calY + R.h * 0.25); }
  // characters
  const base = R.h / 600;
  const place = (f: Frame, x: number, S: number, feet: number) => { f.x = x; f.S = S; f.y = feet; };
  const fT = evalActor(tarek7, t), fR = evalActor(rakib7, t), fN = evalActor(nila7, t);
  place(fT, R.x + R.w * 0.2, 0.95 * base * (1 - 0.5 * grow), R.y + R.h * 0.96); place(fR, R.x + R.w * 0.84, 0.95 * base * (1 - 0.5 * grow), R.y + R.h * 0.96);
  const SN = lerp(1.35 * base, 2.7, grow); place(fN, R.x + R.w * 0.5, SN, R.y + R.h * (0.5 + 0.1 * grow) + 294 * SN * 0.98);
  drawActor(ctx, fT, undefined, t); drawActor(ctx, fR, undefined, t);
  ctx.fillStyle = 'rgba(3,10,26,.5)'; ctx.fillRect(R.x, R.y, R.w, R.h);
  if (t > 69.6) for (let i = 0; i < 3; i++) { const k = fract((t - 69.6) * 0.5 + i / 3); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#cfe8ff'; ctx.font = `900 ${34 + k * 26}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('z', R.x + R.w * 0.84 + 40 + k * 50, R.y + R.h * 0.4 - k * 120); ctx.globalAlpha = 1; }
  drawActor(ctx, fN, undefined, t);
  ctx.fillStyle = `rgba(56,255,154,${0.07 + 0.03 * Math.sin(t * 5)})`; ctx.fillRect(R.x, R.y, R.w, R.h);
  ctx.restore();
  ctx.beginPath(); rrect(ctx, R.x, R.y, R.w, R.h, 40 * (1 - grow)); ctx.strokeStyle = OUT; ctx.lineWidth = 10 * (1 - grow); ctx.stroke();
}
export function scene7(ctx: CanvasRenderingContext2D, t: number) {
  setLight(-0.3, -0.9);
  ctx.fillStyle = '#050d1c'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 940); ctx.clip(); darkSea(ctx, t); ctx.restore();
  const grow = sm((t - 71.4) / 2.0);
  const R = { x: lerp(40, 0, grow), y: lerp(960, 0, grow), w: lerp(1000, W, grow), h: lerp(600, H, grow) };
  sonarRoom(ctx, t, R, grow);
  label(ctx, 'সোনার', 770, 230, 67.0, 69.0, t, { ax: 470, ay: 470, col: '#5ff2ff' });
  for (const pt of PINGS) burst(ctx, 'পিঙ…', 300, 760, pt, t, '#5ff2ff', 70, 0.9, -0.1);
  // CTA
  if (t > 73.6) {
    const k = backOut((t - 73.6) / 0.35), bob = Math.sin(t * 6) * 6;
    ctx.save(); ctx.translate(540, 330 + bob); ctx.scale(k, k);
    flat(ctx, () => { rrect(ctx, -170, -110, 340, 200, 60); ctx.moveTo(-60, 88); ctx.lineTo(-100, 150); ctx.lineTo(-10, 90); }, '#ffe14a', OUT, 10);
    for (let i = 0; i < 3; i++) circle(ctx, -70 + i * 70, -10 - Math.max(0, Math.sin(t * 8 + i)) * 12, 18, OUT, null);
    ctx.restore();
  }
  void easeOut; void ellipse; void fish; void puff; void ring; void KEYS; void cel; void mix; void hud; void drawOcean;
}
