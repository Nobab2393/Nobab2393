// Scene 1 (harbour hook) + the living X-ray cutaway used by scenes 2, 3, 5
import { OUT, TAU, clamp, lerp, sm, easeOut, hash, mix, cel, flat, circle, ellipse, rrect, setLight, line, fract } from './util';
import { NILA, TAREK, RAKIB, SUMON, DINA, WORKER } from './character';
import { actor, evalActor, drawActor, handWorld, Frame, ActorScript } from './actor';
import { LINES } from './script';
import { W, H, Cam, camBegin, cloud, gull, drawOcean, bubbles, school, jelly, kelp, subExterior, drops, ring, puff, label, burst, FONT } from './world';

const KEYS = (keys: number[][], t: number): Cam => {
  if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2], z: keys[0][3] };
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
    const a = keys[i - 1], b = keys[i], k = sm((t - a[0]) / (b[0] - a[0]));
    return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k), z: lerp(a[3], b[3], k) };
  }
  const l = keys[keys.length - 1]; return { x: l[1], y: l[2], z: l[3] };
};
const shake = (t: number, t0: number, amp: number, dur = 0.7) => { const d = t - t0; if (d < 0 || d > dur) return { x: 0, y: 0 }; const k = (1 - d / dur) ** 2 * amp; return { x: Math.sin(d * 70) * k, y: Math.cos(d * 63) * k }; };

// ============================================================ SCENE 1 — harbour
const nilaS1 = actor(NILA, {
  id: 'nila', x0: 300, y: 1060, scale: 1.3, face: 1, lines: LINES, surface: 'wood', vol: 0.5, extraBlinks: [3.2, 4.4, 6.0],
  moves: [{ t0: 3.8, t1: 4.7, x0: 300, x1: 258, face: 1 }],
  acts: [
    { t0: 0.1, t1: 1.7, name: 'hold', p: { wx: 415, wy: 835, inT: 0.5 } },
    { t0: 1.9, t1: 2.8, name: 'lookDown' },
    { t0: 3.15, t1: 4.4, name: 'shock' }, { t0: 3.15, t1: 4.0, name: 'backStep' },
    { t0: 5.0, t1: 5.9, name: 'handsOut' }, { t0: 5.95, t1: 6.5, name: 'explain' }, { t0: 6.5, t1: 7.2, name: 'point' },
  ],
  emo: [{ t: 0, e: 'smirk', i: 4, tr: 0.01 }, { t: 1.0, e: 'cunning', i: 4 }, { t: 1.7, e: 'confused', i: 4 }, { t: 3.0, e: 'neutral', i: 2, tr: 0.1 }, { t: 3.2, e: 'shock', i: 9, tr: 0.12 }, { t: 4.3, e: 'awe', i: 7 }, { t: 5.0, e: 'confused', i: 5 }, { t: 6.0, e: 'excited', i: 5 }, { t: 6.7, e: 'excited', i: 6 }],
  look: [{ t: 0, gx: -0.4, gy: 0, yaw: 0.14 }, { t: 1.0, gx: 0.75, gy: 0.6, yaw: 0.6 }, { t: 1.8, gx: 0.7, gy: 0.9, yaw: 0.6 }, { t: 2.8, gx: 0.7, gy: 0.2, yaw: 0.6 }, { t: 3.2, gx: 0.8, gy: -0.1, yaw: 0.75, tr: 0.1 }, { t: 4.6, gx: -0.4, gy: 0, yaw: 0.15, tr: 0.4 }],
});
const workerS1 = actor(WORKER, {
  id: 'worker', x0: 40, y: 1060, scale: 1.18, face: 1, surface: 'wood', vol: 0.4,
  moves: [{ t0: 0.2, t1: 3.1, x0: 40, x1: 168, style: 'walk' }, { t0: 4.0, t1: 5.3, x0: 168, x1: -330, style: 'run', face: -1 }],
  acts: [{ t0: 3.3, t1: 4.0, name: 'shock' }, { t0: 3.35, t1: 4.1, name: 'stumble', p: { dir: -1 } }],
  emo: [{ t: 0, e: 'bored', i: 3, tr: 0.01 }, { t: 3.3, e: 'shock', i: 9, tr: 0.1 }, { t: 4.0, e: 'fear', i: 8 }],
  look: [{ t: 0, gx: 0.6, gy: 0.1, yaw: 0.5 }, { t: 3.3, gx: 0.9, gy: -0.1, yaw: 0.8, tr: 0.1 }],
});
const subY1 = (t: number) => { if (t < 3.0) return 2350; const u = clamp((t - 3.0) / 3.0); return lerp(2350, 1175, 1 - (1 - u) ** 3) + Math.sin(t * 1.5) * 5 * clamp((t - 5) / 1.5); };
const TB = 4.3;
let nailRel: [number, number] | null = null;
function wave1(x: number, t: number) { const bump = Math.exp(-((t - TB - 0.8) ** 2) / 1.4) * Math.exp(-Math.abs(x - 830) / 420); return 1130 + Math.sin(x * 0.028 + t * 2.2) * 5 + Math.sin(x * 0.011 - t * 1.3) * 4 + bump * Math.sin(x * 0.03 - t * 6) * 26; }

export function scene1(ctx: CanvasRenderingContext2D, t: number) {
  setLight(-0.55, -0.83);
  const sh = shake(t, TB, 16, 0.9);
  const cam = KEYS([[0, 400, 880, 1.95], [0.95, 410, 890, 1.9], [1.5, 440, 1020, 1.55], [2.4, 480, 1330, 1.2], [3.3, 540, 960, 1.0]], t);
  cam.x += sh.x; cam.y += sh.y;
  const fN = evalActor(nilaS1, t), fW = evalActor(workerS1, t);
  if (!nailRel) { const f = evalActor(nilaS1, 1.0); nailRel = handWorld(f, 1); }
  // ---- sky layer
  ctx.save(); camBegin(ctx, cam, 0.15);
  ctx.fillStyle = '#dcf5ff'; ctx.fillRect(-400, -400, 1900, 3600);
  const bands = ['#4cbcf2', '#7fd3fb', '#b4e8fd', '#dcf5ff'];
  bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-300, -400 + i * 380, 1700, 400); });
  ctx.save(); ctx.translate(190, 250); ctx.rotate(t * 0.1); ctx.fillStyle = '#ffe98a';
  for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(100, -12); ctx.lineTo(160 + Math.sin(t * 2 + i) * 10, 0); ctx.lineTo(100, 12); ctx.fill(); }
  ctx.restore(); circle(ctx, 190, 250, 84, '#ffd84a', OUT, 6); ellipse(ctx, 215, 275, 60, 55, '#ffc21f', null);
  for (let i = 0; i < 5; i++) cloud(ctx, ((i * 360 + t * (14 + i * 4)) % 1700) - 280, 150 + (i % 3) * 190, 1.3 - i * 0.1);
  ctx.restore();
  // ---- gulls (far)
  ctx.save(); camBegin(ctx, cam, 0.4);
  for (let i = 0; i < 5; i++) {
    const sp = 60 + i * 18, x0 = hash(i * 3.3) * 1300, scare = Math.max(0, t - TB);
    const x = ((x0 + t * sp) % 1400) - 150, y = 330 + i * 85 + Math.sin(t * 1.3 + i) * 25 - scare * scare * 90 * (0.5 + i * 0.2);
    gull(ctx, x, y, 0.8 + (i % 3) * 0.2, t, i);
  }
  ctx.restore();
  // ---- far harbour
  ctx.save(); camBegin(ctx, cam, 0.55);
  for (let i = 0; i < 9; i++) { const bx = 470 + i * 78, bh = 90 + hash(i * 5) * 190; cel(ctx, () => rrect(ctx, bx, 1130 - bh, 70, bh + 600, 4), '#86abd6', '#5f86b7', 14, OUT, 3); for (let r = 0; r < bh / 34 - 1; r++) for (let c = 0; c < 3; c++) { const on = hash(i * 7 + r * 3 + c + Math.floor(t * 0.15)) > 0.55; ctx.fillStyle = on ? '#fff3b0' : '#b9d6f2'; ctx.fillRect(bx + 8 + c * 20, 1130 - bh + 14 + r * 34, 13, 18); } }
  // lighthouse
  cel(ctx, () => { ctx.moveTo(1010, 1130); ctx.lineTo(1030, 840); ctx.lineTo(1070, 840); ctx.lineTo(1090, 1130); ctx.lineTo(1090, 1700); ctx.lineTo(1010, 1700); ctx.closePath(); }, '#f5f5f5', '#c8d3e0', 16, OUT, 4);
  ctx.fillStyle = '#e8403f'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(1017 + i * 0 , 880 + i * 85); ctx.lineTo(1083 - 0, 880 + i * 85); ctx.lineTo(1086, 915 + i * 85); ctx.lineTo(1014, 915 + i * 85); ctx.fill(); }
  flat(ctx, () => rrect(ctx, 1026, 800, 48, 40, 6), '#ffe98a', OUT, 4); flat(ctx, () => { ctx.moveTo(1018, 800); ctx.lineTo(1050, 768); ctx.lineTo(1082, 800); ctx.closePath(); }, '#e8403f', OUT, 4);
  ctx.fillStyle = `rgba(255,240,150,${0.2 + 0.2 * Math.sin(t * 3)})`; ctx.beginPath(); ctx.moveTo(1050, 820); ctx.lineTo(560, 770 + Math.sin(t * 2) * 30); ctx.lineTo(560, 880 + Math.sin(t * 2) * 30); ctx.closePath(); ctx.fill();
  // crane
  ctx.save(); ctx.translate(700, 1130);
  flat(ctx, () => rrect(ctx, -14, -430, 28, 1000, 3), '#f2b632', OUT, 4); ctx.save(); ctx.translate(0, -430); ctx.rotate(Math.sin(t * 0.35) * 0.04);
  flat(ctx, () => rrect(ctx, -170, -16, 330, 28, 3), '#f2b632', OUT, 4);
  const sw = Math.sin(t * 1.3) * 0.12, hx = 110 + Math.sin(t * 0.3) * 30;
  line(ctx, hx, 12, hx + Math.sin(sw) * 190, 200, OUT, 5);
  ctx.save(); ctx.translate(hx + Math.sin(sw) * 190, 200); ctx.rotate(sw); flat(ctx, () => rrect(ctx, -46, 0, 92, 52, 4), '#e8403f', OUT, 4); ctx.restore();
  ctx.restore(); ctx.restore();
  // sailboat
  { const bx = 600, by = 1130 + Math.sin(t * 1.6) * 5, rk = Math.sin(t * 1.4) * 0.05 + Math.max(0, t - TB) * 0 + Math.sin(t * 5) * 0.07 * Math.exp(-((t - TB - 1.3) ** 2) / 2);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(rk);
    flat(ctx, () => { ctx.moveTo(-60, -8); ctx.lineTo(60, -8); ctx.lineTo(40, 22); ctx.lineTo(-44, 22); ctx.closePath(); }, '#e8403f', OUT, 4);
    line(ctx, 0, -8, 0, -150, OUT, 5);
    flat(ctx, () => { ctx.moveTo(6, -146); ctx.quadraticCurveTo(50 + Math.sin(t * 3) * 6, -80, 54, -26); ctx.lineTo(6, -26); ctx.closePath(); }, '#ffffff', OUT, 4);
    ctx.restore(); }
  ctx.restore();
  // ---- mid world
  ctx.save(); camBegin(ctx, cam, 1);
  // water body (cut-away), flat cel bands
  const wb = ['#38c5e9', '#2daad8', '#2290c6', '#1878b3'];
  ctx.beginPath(); ctx.moveTo(-300, 1130); for (let x = -300; x <= 1400; x += 20) ctx.lineTo(x, wave1(x, t)); ctx.lineTo(1400, 2300); ctx.lineTo(-300, 2300); ctx.closePath(); ctx.save(); ctx.clip();
  wb.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-300, 1120 + i * 190, 1700, 200); });
  for (let i = 0; i < 6; i++) { const bx = i * 230 - 100 + Math.sin(t * 0.4 + i) * 40; ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.beginPath(); ctx.moveTo(bx, 1130); ctx.lineTo(bx + 60, 1130); ctx.lineTo(bx - 200, 1900); ctx.lineTo(bx - 280, 1900); ctx.closePath(); ctx.fill(); }
  // seabed
  ctx.fillStyle = '#e4c67f'; ctx.beginPath(); ctx.moveTo(-300, 1830); for (let x = -300; x <= 1400; x += 60) ctx.lineTo(x, 1830 + Math.sin(x * 0.02) * 10); ctx.lineTo(1400, 2300); ctx.lineTo(-300, 2300); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  for (const [x, s] of [[520, 1], [700, 0.8], [1000, 1.1], [1150, 0.9]]) kelp(ctx, x, 1832, 170 * s, t, x);
  for (const [x, r] of [[600, 40], [900, 55], [1080, 36]]) cel(ctx, () => ctx.ellipse(x, 1836, r * 1.4, r, 0, Math.PI, TAU), '#8a93a8', '#5e6679', 10, OUT, 4);
  school(ctx, t, { n: 7, y0: 1260, y1: 1740, sp: 40, s: 0.9, seed: 3, dir: -1 });
  school(ctx, t, { n: 4, y0: 1500, y1: 1780, sp: 25, s: 0.7, seed: 8, dir: 1, alpha: 0.9 });
  bubbles(ctx, t, 400, 460, 1800, 700, 6, 2, 0.8);
  ctx.restore();
  // ---- sub (behind pier, in front of water bg)
  const sy = subY1(t), u = clamp((t - 3) / 3);
  ctx.save(); ctx.translate(830, sy); ctx.rotate(0.05 * (1 - u) * (t > 3 ? 1 : 0)); subExterior(ctx, { t, prop: t * 3, planes: Math.sin(t * 1.2) * 0.1, rudder: 0, spin: 0, lights: 1 }); ctx.restore();
  // submerged tint over sub
  ctx.save(); ctx.beginPath(); ctx.moveTo(-300, 1130); for (let x = -300; x <= 1400; x += 20) ctx.lineTo(x, wave1(x, t)); ctx.lineTo(1400, 2400); ctx.lineTo(-300, 2400); ctx.closePath(); ctx.fillStyle = 'rgba(40,170,220,.22)'; ctx.fill(); ctx.restore();
  // pier
  for (const px of [50, 230, 372]) { cel(ctx, () => rrect(ctx, px - 17, 1098, 34, 740, 6), '#8a5a30', '#5f3b1c', 10, OUT, 4); for (let k = 0; k < 4; k++) circle(ctx, px - 8 + (k % 2) * 14, 1150 + k * 9, 4, '#d9d3c0', OUT, 2); }
  ctx.fillStyle = 'rgba(40,170,220,.35)'; ctx.fillRect(0, 1132, 420, 710);
  line(ctx, 50, 1220, 230, 1640, OUT, 12); line(ctx, 50, 1220, 230, 1640, '#6a4423', 6); line(ctx, 230, 1220, 372, 1640, OUT, 12); line(ctx, 230, 1220, 372, 1640, '#6a4423', 6);
  cel(ctx, () => rrect(ctx, -60, 1060, 480, 46, 6), '#c08450', '#8d5a2d', 12, OUT, 5);
  ctx.strokeStyle = '#6f4522'; ctx.lineWidth = 3; for (let x = -40; x < 420; x += 64) { ctx.beginPath(); ctx.moveTo(x, 1062); ctx.lineTo(x, 1104); ctx.stroke(); }
  cel(ctx, () => rrect(ctx, 344, 1010, 34, 52, 8), '#3a4a63', '#232e45', 8, OUT, 4); circle(ctx, 361, 1008, 20, '#52678a', OUT, 4);
  // waterline foam + wave crest
  ctx.beginPath(); ctx.moveTo(-300, 1170); for (let x = -300; x <= 1400; x += 20) ctx.lineTo(x, wave1(x, t)); ctx.lineTo(1400, 1170); ctx.fillStyle = 'rgba(255,255,255,0)'; ctx.fill();
  ctx.beginPath(); for (let x = -300; x <= 1400; x += 20) { const y = wave1(x, t); x === -300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.translate(0, 5); ctx.stroke(); ctx.translate(0, -5);
  for (let k = 0; k < 3; k++) ring(ctx, 830, 1136, TB + k * 0.28, t, 520, 1.5, '#ffffff', 0.09, 8);
  drops(ctx, t, TB, 800, 1120, 30, 340, 980, 5, '#e8f8ff', 1.6); drops(ctx, t, TB + 0.1, 960, 1120, 18, 260, 720, 12, '#e8f8ff', 1.4);
  if (t > TB && t < TB + 3.2) for (let k = 0; k < 14; k++) { const x = 480 + k * 52, a = clamp(1 - (t - TB - 0.3) / 2.8); ctx.strokeStyle = `rgba(255,255,255,${0.7 * a})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, 1056 + (k % 3) * 6); ctx.lineTo(x + 2, 1096 + ((t * 120 + k * 17) % 34)); ctx.stroke(); }
  // nail
  const g = 2500, rel = nailRel!;
  const tS = 1.0 + Math.sqrt((2 * (1130 - rel[1])) / g);
  const drawNail = (x: number, y: number, r: number) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); cel(ctx, () => { ctx.moveTo(-3.5, 0); ctx.lineTo(3.5, 0); ctx.lineTo(3.5, 36); ctx.lineTo(0, 46); ctx.lineTo(-3.5, 36); ctx.closePath(); }, '#aeb8c8', '#6c778c', 3, OUT, 2.5); flat(ctx, () => ctx.ellipse(0, -1, 10, 4.5, 0, 0, TAU), '#c8d1de', OUT, 3); ctx.restore(); };
  if (t < 1.0) drawNail(rel[0], rel[1] - 2, 0);
  else if (t < tS) { const d = t - 1.0; drawNail(rel[0], rel[1] + 0.5 * g * d * d, d * 3); }
  else { const d = t - tS, y = Math.min(1790, 1130 + 520 * d); drawNail(rel[0] + Math.sin(d * 6) * 22 * clamp(1 - d / 2.6), y, Math.sin(d * 6) * 0.6 + 0.2); bubbles(ctx, t, rel[0] - 10, rel[0] + 10, y, 120, 3, 77, 0.9, tS); }
  ring(ctx, rel[0], 1134, tS, t, 150, 1.0, '#fff', 0.22, 6); drops(ctx, t, tS, rel[0], 1126, 12, 120, 480, 31, '#e8f8ff', 1.0);
  // actors
  drawActor(ctx, fW, undefined, t); drawActor(ctx, fN, { B: (c) => { if (t < 1.0) { c.save(); c.rotate(0.0); } if (t < 1.0) c.restore(); } }, t);
  ctx.restore();
  // ---- foreground
  ctx.save(); camBegin(ctx, cam, 1.35);
  cel(ctx, () => rrect(ctx, -20, -300, 46, 1400, 8), '#6a7488', '#454e60', 10, OUT, 5);
  flat(ctx, () => rrect(ctx, 20, 400, 22, 14, 3), '#3a4256', OUT, 3);
  { const sw2 = Math.sin(t * 1.7) * 0.15 + Math.max(0, 1 - Math.abs(t - TB - 0.6)) * Math.sin(t * 10) * 0.2; ctx.save(); ctx.translate(26, 420); ctx.rotate(sw2); line(ctx, 0, 0, 0, 150, OUT, 9); line(ctx, 0, 0, 0, 150, '#d8b46a', 5); circle(ctx, 0, 170, 26, '#e8403f', OUT, 5); ctx.fillStyle = '#fff'; ctx.fillRect(-26, 165, 52, 9); ctx.restore(); }
  ctx.restore();
  // dim on drop
  const dim = t > 2.4 && t < 3.3 ? sm((t - 2.4) / 0.6) * 0.35 : t >= 3.3 && t < 4.0 ? 0.35 * (1 - sm((t - 3.3) / 0.7)) : 0;
  if (dim > 0) { ctx.fillStyle = `rgba(2,10,30,${dim})`; ctx.fillRect(0, 0, W, H); }
  burst(ctx, 'ঝপ!', 650, 1000, tS, t, '#fff17a', 70, 0.8); burst(ctx, 'ঝপাস!!', 640, 880, TB, t, '#ffe14a', 100, 1.1, 0.1);
  label(ctx, 'লোহার পেরেক', 640, 700, 0.4, 2.0, t, { ax: rel[0], ay: rel[1] - 6, col: '#ffe14a' });
}

// ============================================================ CUTAWAY (scenes 2, 3, 5)
export interface Cut {
  t: number; cam: Cam; tilt: number; depth: number; tank: number; trimF: number; trimA: number; trimFlow: number;
  vent: number; flood: number; blast: number; valveAng: number; lever: [number, number] | null; alarm: number; hl: number;
  actors: Frame[]; props?: Record<string, any>; front?: (c: CanvasRenderingContext2D) => void;
}
const hullC = '#587197', hullS = '#34476a';
function pipe(ctx: CanvasRenderingContext2D, pts: number[][], w: number, col: string) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const p = () => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
  p(); ctx.strokeStyle = OUT; ctx.lineWidth = w + 7; ctx.stroke();
  p(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  p(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = w * 0.22; ctx.translate(-w * 0.2, -w * 0.2); ctx.stroke(); ctx.translate(w * 0.2, w * 0.2);
}
function flow(ctx: CanvasRenderingContext2D, pts: number[][], t: number, sp: number, col = '#fff', n = 9) {
  let L = 0; const seg: number[] = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  for (let k = 0; k < n; k++) {
    let d = ((((t * sp) / L + k / n) % 1) + 1) % 1 * L, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; }
    const f = d / seg[i], x = lerp(pts[i][0], pts[i + 1][0], f), y = lerp(pts[i][1], pts[i + 1][1], f);
    circle(ctx, x, y, 5, col, null);
  }
}
function wheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, col = '#e8403f') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); flat(ctx, () => rrect(ctx, -r, -4.5, r * 2, 9, 4), col, OUT, 3.5); }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.strokeStyle = OUT; ctx.lineWidth = 13; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke();
  circle(ctx, 0, 0, 9, '#ffd24a', OUT, 3.5); ctx.restore();
}
function dial(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, v: number, t: number, lab: string) {
  circle(ctx, x, y, r + 7, '#4a566e', OUT, 4); circle(ctx, x, y, r, '#f6f2e2', OUT, 3);
  for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5; line(ctx, x + Math.cos(a) * (r - 4), y + Math.sin(a) * (r - 4), x + Math.cos(a) * (r - 13), y + Math.sin(a) * (r - 13), OUT, 2.5); }
  const a = Math.PI * 0.75 + clamp(v) * Math.PI * 1.5 + Math.sin(t * 20) * 0.01; line(ctx, x, y, x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10), '#e8403f', 4); circle(ctx, x, y, 5, OUT, null);
  ctx.fillStyle = OUT; ctx.font = `800 ${r * 0.32}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(lab, x, y + r * 0.62);
}
function tube(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, on: number, t: number) {
  flat(ctx, () => rrect(ctx, x - w / 2, y, w, h, h / 2), mix('#d8e6f2', '#fffbe0', on), OUT, 4);
  void t;
}

export function cutaway(ctx: CanvasRenderingContext2D, c: Cut) {
  const { t, cam } = c;
  setLight(-0.22, -0.97);
  // ---------- ocean (screen space)
  const subToScreenY = (y: number) => 960 + (y - cam.y) * cam.z;
  const ppm = 3.4 * cam.z;
  const surfY = subToScreenY(-390) - c.depth * ppm;
  drawOcean(ctx, t, { surfY, ppm, snow: 40 });
  school(ctx, t, { n: 5, y0: 140, y1: 560, sp: 70, s: 0.9, seed: 12, dir: 1, alpha: surfY < 1500 ? 0.95 : 0 });
  school(ctx, t, { n: 5, y0: 1500, y1: 1860, sp: 55, s: 1.0, seed: 4, dir: -1 });
  jelly(ctx, 920 + Math.sin(t * 0.4) * 60, 1650 - ((t * 20) % 80), 1.0, t);
  jelly(ctx, 150 + Math.sin(t * 0.3) * 40, 260 + ((t * 14) % 60), 0.8, t, '#9de6ff');
  // vent bubbles above hull (screen space)
  const ventSX = (vx: number) => 540 + (vx - cam.x) * cam.z, ventSY = subToScreenY(-620);
  if (c.vent > 0.05) for (const vx of [640, 1120]) bubbles(ctx, t, ventSX(vx) - 24, ventSX(vx) + 24, ventSY, 520 * cam.z, Math.round(14 * c.vent), vx, 1);
  // ---------- sub frame
  ctx.save();
  ctx.translate(540, 960); ctx.rotate(c.tilt); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  const vx0 = cam.x - 560 / cam.z - 80, vx1 = cam.x + 560 / cam.z + 80;
  const vis = (a: number, b: number) => b >= vx0 && a <= vx1;
  // outer hull
  cel(ctx, () => rrect(ctx, -90, -620, 3260, 900, 340), hullC, hullS, 36, OUT, 10);
  // top casing void
  flat(ctx, () => rrect(ctx, 130, -600, 2880, 140, 30), '#c4d7e8', OUT, 5);
  // interior room
  flat(ctx, () => rrect(ctx, 130, -470, 2880, 470, 22), '#e9f0f6', OUT, 6);
  // ---- back wall panels
  ctx.save(); ctx.beginPath(); rrect(ctx, 134, -466, 2872, 462, 20); ctx.clip();
  for (let x = 150; x < 3010; x += 130) { if (!vis(x, x + 130)) continue; ctx.fillStyle = ((x / 130) | 0) % 2 ? '#dde7f1' : '#e9f0f6'; ctx.fillRect(x, -470, 130, 470); ctx.strokeStyle = '#b6c6d8'; ctx.lineWidth = 2; ctx.strokeRect(x, -470, 130, 470); for (const yy of [-440, -40]) { circle(ctx, x + 12, yy, 3, '#9fb2c6', null); circle(ctx, x + 118, yy, 3, '#9fb2c6', null); } }
  ctx.fillStyle = '#5a6a86'; ctx.fillRect(130, -34, 2880, 34); ctx.fillStyle = '#f2b632'; for (let x = 130; x < 3010; x += 60) { if (!vis(x, x + 60)) continue; ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x + 30, -6); ctx.lineTo(x + 18, 0); ctx.lineTo(x - 12, 0); ctx.fill(); }
  // ceiling pipes
  pipe(ctx, [[130, -438], [3010, -438]], 14, '#f09a3a'); pipe(ctx, [[130, -410], [3010, -410]], 10, '#5d8fd0');
  if (vis(300, 1400)) { flow(ctx, [[300, -438], [1400, -438]], t, 120, '#fff7c0', 8); }
  // lights
  for (const lx of [340, 760, 1180, 1600, 2020, 2440, 2860]) { if (!vis(lx - 90, lx + 90)) continue; const fl = hash(Math.floor(t * 12) + lx) > 0.96 && ((lx / 7) | 0) % 2 === 0 ? 0.4 : 1; tube(ctx, lx, -462, 150, 14, fl, t); ctx.fillStyle = `rgba(255,248,200,${0.14 * fl})`; ctx.beginPath(); ctx.moveTo(lx - 70, -448); ctx.lineTo(lx + 70, -448); ctx.lineTo(lx + 150, 0); ctx.lineTo(lx - 150, 0); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // ---------- ROOM 1: control room fixtures (150..1300)
  if (vis(150, 1320)) {
    // helm console
    cel(ctx, () => rrect(ctx, 168, -160, 210, 160, 10), '#4a5a78', '#2f3b55', 14, OUT, 5);
    flat(ctx, () => rrect(ctx, 180, -300, 120, 100, 8), '#10213f', OUT, 5);
    ctx.save(); ctx.beginPath(); rrect(ctx, 184, -296, 112, 92, 6); ctx.clip(); ctx.fillStyle = '#0d3b2e'; ctx.fillRect(180, -300, 120, 100);
    ctx.strokeStyle = '#38ff9a'; ctx.lineWidth = 2.5; for (let r = 20; r < 90; r += 25) { ctx.beginPath(); ctx.arc(240, -250, r, 0, TAU); ctx.stroke(); }
    const sa = t * 2.4; line(ctx, 240, -250, 240 + Math.cos(sa) * 70, -250 + Math.sin(sa) * 70, '#8fffc0', 3); ctx.restore();
    for (let i = 0; i < 5; i++) circle(ctx, 200 + i * 28, -130, 7, hash(Math.floor(t * 2) + i) > 0.5 ? '#38ff9a' : (i % 2 ? '#ff5a4a' : '#ffd24a'), OUT, 2.5);
    // depth gauge
    dial(ctx, 470, -330, 70, c.depth / 300, t, 'গভীরতা');
    // tank level glass
    flat(ctx, () => rrect(ctx, 880, -430, 70, 270, 12), '#44546f', OUT, 5); flat(ctx, () => rrect(ctx, 898, -414, 34, 238, 10), '#f2fbff', OUT, 3.5);
    ctx.save(); ctx.beginPath(); rrect(ctx, 898, -414, 34, 238, 10); ctx.clip(); ctx.fillStyle = '#2f98e6'; const lh = 238 * c.tank; ctx.fillRect(898, -176 - lh, 34, lh + 2); ctx.fillStyle = '#fff'; ctx.fillRect(898, -178 - lh, 34, 4); ctx.restore();
    ctx.fillStyle = OUT; ctx.font = `800 20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('ট্যাংক', 915, -440);
    // clock
    circle(ctx, 1240, -380, 36, '#fff', OUT, 5); const ts = t % 60; line(ctx, 1240, -380, 1240 + Math.sin(ts / 60 * TAU) * 28, -380 - Math.cos(ts / 60 * TAU) * 28, '#e8403f', 2.5); line(ctx, 1240, -380, 1240 + Math.sin(t * 0.02) * 20, -380 - Math.cos(t * 0.02) * 20, OUT, 4);
    // periscope column
    cel(ctx, () => rrect(ctx, 1262, -600, 38, 600, 8), '#7e8fa8', '#4f5f7a', 8, OUT, 5);
    // alarm beacon
    ctx.save(); ctx.translate(600, -420); flat(ctx, () => rrect(ctx, -16, 0, 32, 10, 3), '#444', OUT, 3); circle(ctx, 0, -4, 16, c.alarm > 0 ? (Math.sin(t * 10) > 0 ? '#ff4a3a' : '#b32a22') : '#a02a2a', OUT, 4);
    if (c.alarm > 0) { ctx.fillStyle = `rgba(255,70,50,${0.14 * (0.5 + 0.5 * Math.sin(t * 10))})`; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-130, 330); ctx.lineTo(130, 330); ctx.lineTo(10, 0); ctx.fill(); } ctx.restore();
    // hanging mini-picture swings with the sub
    ctx.save(); ctx.translate(720, -440); ctx.rotate(Math.sin(t * 2.3) * 0.04 - c.tilt * 2.2 * 0.5 + Math.sin(t * 5) * 0.03 * c.alarm); line(ctx, 0, 0, -22, 40, OUT, 2.5); line(ctx, 0, 0, 22, 40, OUT, 2.5);
    flat(ctx, () => rrect(ctx, -36, 36, 72, 58, 4), '#fff2c2', OUT, 4); circle(ctx, 0, 66, 14, '#ffb02e', OUT, 3); ctx.restore();
    // vent pipes & valve wheels
    for (const vx of [640, 1120]) {
      pipe(ctx, [[vx, 70], [vx, -590]], 30, '#2fb6a6');
      for (const yy of [-120, -380]) flat(ctx, () => rrect(ctx, vx - 24, yy, 48, 16, 4), '#8c9db4', OUT, 3.5);
      wheel(ctx, vx, -250, 34, c.valveAng * (vx === 1120 ? 1 : 0.85));
      circle(ctx, vx + 44, -300, 9, c.vent > 0.05 ? '#3aff7a' : '#ff4a3a', OUT, 3);
      flat(ctx, () => rrect(ctx, vx - 28, -604 - c.vent * 22, 56, 14, 5), '#ffd24a', OUT, 4);
    }
    if (c.vent > 0.05) for (const vx of [640, 1120]) { puff(ctx, t, vx, -620, 7, vx, 20, -120, '#ffffff', 0.7, 0, 14 * c.vent); }
  }
  // ---------- ROOM 2: air bank + lever (1320..1800)
  if (vis(1300, 1830)) {
    for (let i = 0; i < 4; i++) { const x = 1420 + i * 84; cel(ctx, () => rrect(ctx, x - 32, -330, 64, 330, 30), '#e8403f', '#a82a2a', 14, OUT, 5); flat(ctx, () => rrect(ctx, x - 12, -356, 24, 30, 5), '#d4a73c', OUT, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 28, -230, 56, 14); }
    pipe(ctx, [[1420, -356], [1420, -400], [1740, -400], [1740, 40], [1100, 40]], 16, '#e8403f');
    if (c.blast > 0.05) flow(ctx, [[1420, -356], [1420, -400], [1740, -400], [1740, 40], [1100, 40]], t, 520 * c.blast, '#ffffff', 16);
    dial(ctx, 1560, -430, 38, 0.8 - c.blast * 0.45, t, 'বার');
    flat(ctx, () => rrect(ctx, 1262, -300, 70, 160, 8), '#4a5a78', OUT, 5); circle(ctx, 1290, -230, 14, '#b9c7d8', OUT, 4);
    ctx.fillStyle = '#fff'; ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('এয়ার ব্লাস্ট', 1297, -310);
    if (c.lever) { const [ex, ey] = c.lever; line(ctx, 1290, -230, ex, ey, OUT, 17); line(ctx, 1290, -230, ex, ey, '#cfd8e4', 9); circle(ctx, ex, ey, 17, '#e8403f', OUT, 4.5); }
    else { line(ctx, 1290, -230, 1344, -370, OUT, 17); line(ctx, 1290, -230, 1344, -370, '#cfd8e4', 9); circle(ctx, 1344, -370, 17, '#e8403f', OUT, 4.5); }
  }
  // ---------- hatch door between rooms
  if (vis(1790, 1880)) {
    const open = clamp(Math.min(...c.actors.map((a) => 1 - Math.abs(a.x - 1830) / 170)));
    flat(ctx, () => rrect(ctx, 1790, -420, 80, 420, 6), '#35425c', OUT, 5);
    ctx.save(); ctx.beginPath(); rrect(ctx, 1796, -414, 68, 414, 4); ctx.clip(); ctx.translate(0, -open * 360); cel(ctx, () => rrect(ctx, 1796, -414, 68, 414, 4), '#9aa9c0', '#6f7f98', 12, null); circle(ctx, 1830, -210, 22, '#7c8ba3', OUT, 4); wheel(ctx, 1830, -210, 14, open * 5, '#f2b632'); ctx.restore();
  }
  // ---------- ROOM 3: mess (1880..2560)
  if (vis(1880, 2700)) {
    // porthole w/ fish
    circle(ctx, 1980, -300, 62, '#8da0b8', OUT, 6); ctx.save(); ctx.beginPath(); ctx.arc(1980, -300, 50, 0, TAU); ctx.clip(); ctx.fillStyle = '#2aa6d6'; ctx.fillRect(1920, -360, 120, 120); ctx.fillStyle = '#1e86bf'; ctx.fillRect(1920, -300, 120, 60); fishAt(ctx, 1980 + ((t * 20) % 140) - 70, -300, t); ctx.restore();
    // menu board
    flat(ctx, () => rrect(ctx, 2180, -420, 150, 90, 8), '#2c3a55', OUT, 5); ctx.fillStyle = '#fff'; ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('আজকের মেনু', 2255, -388); ctx.fillStyle = '#ffe14a'; ctx.fillText('ডাল-ভাত', 2255, -354);
    // ceiling fan (spins)
    ctx.save(); ctx.translate(2320, -440); line(ctx, 0, 0, 0, 18, OUT, 6); ctx.translate(0, 22); circle(ctx, 0, 0, 9, '#8c9db4', OUT, 3.5);
    for (let k = 0; k < 3; k++) { const a = t * 11 + (k * TAU) / 3; const bx = Math.cos(a) * 84; ctx.save(); ctx.rotate(0); flat(ctx, () => ctx.ellipse(bx * 0.5, 4, Math.abs(bx) * 0.5 + 6, 5, 0, 0, TAU), '#c9a96a', OUT, 3); ctx.restore(); }
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(0, 4, 86, 8, 0, 0, TAU); ctx.fill(); ctx.restore();
    // hanging lamp (pendulum, reacts to tilt)
    ctx.save(); ctx.translate(2160, -462); ctx.rotate(Math.sin(t * 2.2) * 0.04 - c.tilt * 3.2 + Math.sin(t * 7) * 0.03 * Math.abs(c.tilt) * 10); line(ctx, 0, 0, 0, 74, OUT, 4); flat(ctx, () => { ctx.moveTo(-26, 110); ctx.lineTo(-10, 74); ctx.lineTo(10, 74); ctx.lineTo(26, 110); ctx.closePath(); }, '#f2b632', OUT, 4); circle(ctx, 0, 112, 9, '#fff6b0', OUT, 3); ctx.fillStyle = 'rgba(255,240,150,.18)'; ctx.beginPath(); ctx.moveTo(-20, 114); ctx.lineTo(-120, 460); ctx.lineTo(120, 460); ctx.lineTo(20, 114); ctx.fill(); ctx.restore();
    // fridge
    cel(ctx, () => rrect(ctx, 2480, -330, 110, 330, 10), '#dfe8f2', '#a9b8cb', 16, OUT, 5); line(ctx, 2480, -190, 2590, -190, OUT, 4); line(ctx, 2570, -300, 2570, -230, '#6a7a92', 6); line(ctx, 2570, -170, 2570, -110, '#6a7a92', 6);
    ctx.fillStyle = '#e8403f'; ctx.fillRect(2496, -300, 18, 16);
    // table + food
    cel(ctx, () => rrect(ctx, 2196, -128, 250, 14, 5), '#c08450', '#8d5a2d', 6, OUT, 4); flat(ctx, () => rrect(ctx, 2312, -114, 18, 114, 3), '#6a7a92', OUT, 4); flat(ctx, () => rrect(ctx, 2270, -6, 100, 8, 3), '#6a7a92', OUT, 4);
    const tl = c.props?.slide || 0;
    for (const [fx, col] of [[2240, '#ffffff'], [2320, '#ffffff'], [2400, '#ffffff']] as [number, string][]) { const sx = fx + tl; flat(ctx, () => ctx.ellipse(sx, -136, 30, 8, 0, 0, TAU), col, OUT, 3); flat(ctx, () => ctx.ellipse(sx, -144, 22, 11, 0, Math.PI, TAU), '#fffbe8', OUT, 3); puff(ctx, t, sx, -158, 3, fx, 4, -50, '#ffffff', 1.4, 0, 8); }
    flat(ctx, () => rrect(ctx, 2290 + tl * 0.6, -170, 40, 36, 6), '#e8403f', OUT, 4); // pot
    // stools
    for (const [sx, d] of [[2130, 1], [2010, 1], [2500, -1], [2620, -1]] as [number, number][]) { flat(ctx, () => rrect(ctx, sx - 30, -74, 60, 12, 5), '#e8403f', OUT, 4); flat(ctx, () => rrect(ctx, sx - 6, -62, 12, 62, 3), '#6a7a92', OUT, 3.5); flat(ctx, () => rrect(ctx, sx - 22, -4, 44, 8, 3), '#6a7a92', OUT, 3.5); flat(ctx, () => rrect(ctx, sx - d * 30 - 5, -150, 10, 80, 4), '#e8403f', OUT, 4); }
  }
  // ---------- ROOM 4: engine (2700..3000)
  if (vis(2650, 3020)) {
    cel(ctx, () => rrect(ctx, 2740, -300, 220, 300, 14), '#5a6a86', '#38455f', 16, OUT, 5);
    ctx.save(); ctx.translate(2850, -150); ctx.rotate(t * 5); flat(ctx, () => ctx.arc(0, 0, 66, 0, TAU), '#8c9db4', OUT, 5); for (let k = 0; k < 6; k++) { ctx.rotate(TAU / 6); flat(ctx, () => rrect(ctx, 14, -9, 44, 18, 6), '#cfd8e4', OUT, 3); } circle(ctx, 0, 0, 12, '#f2b632', OUT, 4); ctx.restore();
    line(ctx, 2960, -60, 3060, -60, OUT, 22); line(ctx, 2960, -60, 3060, -60, '#9aa9c0', 12);
    ctx.fillStyle = '#e8403f'; ctx.font = `800 22px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('ইঞ্জিন', 2850, -320);
  }
  // ---------- BALLAST TANKS (below the floor)
  flat(ctx, () => rrect(ctx, 130, 0, 2880, 240, 22), '#d3e5f2', OUT, 6);
  const bays: [number, number, number, string?][] = [[140, 430, c.trimF, 'trim'], [470, 2420, c.tank, 'main'], [2450, 3000, c.trimA, 'trim']];
  const hlA = 0.5 + 0.5 * Math.sin(t * 7);
  for (const [a, b, lv, kind] of bays) {
    if (!vis(a, b)) continue;
    ctx.save(); ctx.beginPath(); rrect(ctx, a, 8, b - a, 226, 10); ctx.clip();
    ctx.fillStyle = '#f2f9ff'; ctx.fillRect(a, 8, b - a, 226);
    if (kind === 'main') for (let x = a + 325; x < b; x += 325) { ctx.fillStyle = '#9fb3c8'; ctx.fillRect(x - 6, 8, 12, 226); }
    const wy = 234 - lv * 222;
    ctx.beginPath(); ctx.moveTo(a, 240); for (let x = a; x <= b; x += 16) ctx.lineTo(x, wy + Math.sin(x * 0.045 + t * 3) * (4 + 7 * (c.flood + c.blast + Math.abs(c.trimFlow)) ) + Math.sin(c.tilt * 0) ); ctx.lineTo(b, 240); ctx.closePath(); ctx.fillStyle = '#2f98e6'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(a, 240); for (let x = a; x <= b; x += 16) ctx.lineTo(x, wy + 30 + Math.sin(x * 0.04 - t * 2) * 5); ctx.lineTo(b, 240); ctx.closePath(); ctx.fillStyle = '#1d6dc2'; ctx.fill();
    ctx.beginPath(); for (let x = a; x <= b; x += 16) { const y = wy + Math.sin(x * 0.045 + t * 3) * (4 + 7 * (c.flood + c.blast + Math.abs(c.trimFlow))); x === a ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.stroke();
    if (lv > 0.05) bubbles(ctx, t, a + 10, b - 10, 232, 200 * lv, Math.round((b - a) / 70 * (0.3 + c.flood + c.blast)), a, 0.8);
    // air pocket label zone: highlight pulse
    if (c.hl > 0 && kind === 'main') { ctx.fillStyle = `rgba(255,225,74,${0.28 * c.hl * hlA})`; ctx.fillRect(a, 8, b - a, 226); }
    ctx.restore();
    ctx.lineWidth = 5; ctx.strokeStyle = c.hl > 0 && kind === 'main' ? `rgba(255,200,40,${0.4 + 0.6 * c.hl * hlA})` : OUT; ctx.beginPath(); rrect(ctx, a, 8, b - a, 226, 10); ctx.stroke();
  }
  // trim pipe + pump
  pipe(ctx, [[290, 30], [2740, 30]], 14, '#f09a3a');
  if (Math.abs(c.trimFlow) > 0.02) flow(ctx, c.trimFlow > 0 ? [[2740, 30], [290, 30]] : [[290, 30], [2740, 30]], t, 420 * Math.abs(c.trimFlow), '#cfeaff', 22);
  circle(ctx, 1460, 30, 30, '#5a6a86', OUT, 5); ctx.save(); ctx.translate(1460, 30); ctx.rotate(t * 9 * Math.abs(c.trimFlow)); for (let k = 0; k < 3; k++) { ctx.rotate(TAU / 3); flat(ctx, () => rrect(ctx, 0, -5, 22, 10, 4), '#f2b632', OUT, 2.5); } ctx.restore();
  // vent pipe down into tank (connects wheels)
  // ---- flood ports + water exchange with the sea
  flat(ctx, () => rrect(ctx, 130, 240, 2880, 36, 10), '#33456a', OUT, 5);
  if (vis(450, 2450)) for (let i = 0; i < 8; i++) {
    const px = 560 + i * 250; if (!vis(px - 60, px + 60)) continue;
    flat(ctx, () => rrect(ctx, px - 40, 244, 80, 28, 6), '#0f1a30', OUT, 3.5); ctx.fillStyle = '#4a5f86'; for (let k = 0; k < 5; k++) ctx.fillRect(px - 34 + k * 16, 246, 6, 24);
    if (c.flood > 0.05) for (let k = 0; k < 6; k++) { const ph = fract(t * 2.2 + k / 6 + i * 0.13); ctx.strokeStyle = `rgba(160,225,255,${0.9 * c.flood})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(px - 28 + k * 11, 330 - ph * 100); ctx.lineTo(px - 28 + k * 11 + (k - 2.5) * 1.5, 260 - ph * 60); ctx.stroke(); }
    if (c.blast > 0.05) for (let k = 0; k < 6; k++) { const ph = fract(t * 2.8 + k / 6 + i * 0.21); ctx.strokeStyle = `rgba(255,255,255,${0.9 * c.blast})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(px - 28 + k * 11, 276 + ph * 20); ctx.lineTo(px - 28 + k * 11 + (k - 2.5) * 3, 276 + ph * 130); ctx.stroke(); }
    if (c.flood > 0.05 || c.blast > 0.05) bubbles(ctx, t, px - 40, px + 40, 420, 150, 2, i + 40, 0.9);
  }
  // pipes labels
  ctx.fillStyle = OUT; ctx.font = `800 24px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('ট্রিম', 285, 215); ctx.fillText('ট্রিম', 2725, 215);
  // ---------- actors
  for (const f of c.actors) drawActor(ctx, f, undefined, t);
  c.front?.(ctx);
  // foreground cables (parallax)
  ctx.save(); ctx.translate(-(cam.x - 1500) * 0.1, 0);
  for (const cx of [420, 1300, 2300]) { ctx.beginPath(); ctx.moveTo(cx - 200, -470); ctx.quadraticCurveTo(cx, -330 + Math.sin(t * 1.5 + cx) * 12, cx + 200, -470); ctx.strokeStyle = OUT; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = '#2d3b5a'; ctx.lineWidth = 6; ctx.stroke(); }
  ctx.restore();
  ctx.restore();
}
function fishAt(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(0.6, 0.6); ellipse(ctx, 0, 0, 24, 13, '#ffb02e', OUT, 3.5); ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-38, -12 + Math.sin(t * 8) * 4); ctx.lineTo(-38, 12 + Math.sin(t * 8) * 4); ctx.closePath(); ctx.fillStyle = '#ff7a1a'; ctx.fill(); ctx.stroke(); circle(ctx, 12, -3, 3, '#fff', OUT, 2); ctx.restore();
}
export const sPoint = (cam: Cam, x: number, y: number): [number, number] => [540 + (x - cam.x) * cam.z, 960 + (y - cam.y) * cam.z];

// shared exports for actors helpers
export { KEYS, shake, easeOut };
export type { ActorScript };
export { TAREK, RAKIB, SUMON, DINA, NILA, WORKER };
export { actor, evalActor, LINES, label, burst, mix, cel, line, easeOut as _eo, sm as _sm, circle as _c };
