// Shared world drawing: living backgrounds are stateless functions of time (scrubbable, deterministic)
import { OUT, TAU, clamp, hash, lerp, mix, sm, cel, flat, circle, ellipse, rrect, backOut, fract } from './util';
import type { Chunk } from './lipsync';

export const W = 1080, H = 1920;
export interface Cam { x: number; y: number; z: number; rot?: number }
export function camBegin(ctx: CanvasRenderingContext2D, c: Cam, f = 1) {
  const cx = 540 + (c.x - 540) * f, cy = 960 + (c.y - 960) * f, z = 1 + (c.z - 1) * f;
  ctx.translate(540, 960); if (c.rot) ctx.rotate(c.rot); ctx.scale(z, z); ctx.translate(-cx, -cy);
}

export const FONT = '"Noto Sans Bengali","Noto Sans","Hind Siliguri",sans-serif';

// ---------------------------------------------------------------- sky
export function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, col = '#ffffff', sh = '#d4ecf7') {
  cel(ctx, () => {
    ctx.moveTo(x - 90 * s, y + 24 * s); ctx.arc(x - 60 * s, y, 32 * s, Math.PI * 0.6, Math.PI * 1.5);
    ctx.arc(x - 10 * s, y - 24 * s, 42 * s, Math.PI * 1.2, Math.PI * 1.95);
    ctx.arc(x + 50 * s, y - 4 * s, 34 * s, Math.PI * 1.45, Math.PI * 0.45); ctx.lineTo(x - 90 * s, y + 24 * s); ctx.closePath();
  }, col, sh, 10 * s, null);
}
export function gull(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, ph: number, col = '#ffffff') {
  const f = Math.sin(t * 9 + ph) * 0.8;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-34, -f * 18); ctx.quadraticCurveTo(-16, -22 - f * 12, 0, 0); ctx.quadraticCurveTo(16, -22 - f * 12, 34, -f * 18); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 3.4; ctx.stroke();
  ellipse(ctx, 0, 2, 9, 6, col, OUT, 2.5); circle(ctx, 8, 0, 1.4, OUT, null);
  ctx.restore();
}

// ---------------------------------------------------------------- ocean (flat cel bands, never gradients)
export function drawOcean(ctx: CanvasRenderingContext2D, t: number, o: { surfY: number; ppm: number; sky?: boolean; ray?: number; snow?: number; deep?: string }) {
  const { surfY, ppm } = o;
  if (surfY > 0) {
    ctx.fillStyle = '#a6e3ff'; ctx.fillRect(0, 0, W, Math.min(H, surfY + 4));
    ctx.fillStyle = '#c5f0ff'; ctx.fillRect(0, Math.max(0, surfY - 260), W, 260);
    for (let i = 0; i < 4; i++) cloud(ctx, ((i * 330 + t * (10 + i * 3)) % 1500) - 200, surfY - 340 - (i % 2) * 120, 1.2 - i * 0.12);
  }
  const bandM = 40;
  const k0 = Math.max(0, Math.floor(-surfY / (bandM * ppm)));
  for (let k = k0; k < k0 + 40; k++) {
    const y = surfY + k * bandM * ppm; if (y > H) break;
    const dd = clamp((k * bandM) / 330);
    ctx.fillStyle = mix('#3ccbec', o.deep || '#06173f', Math.pow(dd, 0.75));
    ctx.fillRect(0, y, W, bandM * ppm + 2);
  }
  // light shafts
  const rayA = o.ray ?? 1;
  if (surfY > -500 && rayA > 0) {
    for (let i = 0; i < 6; i++) {
      const bx = i * 210 - 60 + Math.sin(t * 0.4 + i) * 40, w = 50 + (i % 3) * 22;
      ctx.fillStyle = `rgba(255,255,255,${0.1 * rayA * clamp(1 - (-surfY) / 700)})`;
      ctx.beginPath(); ctx.moveTo(bx, surfY); ctx.lineTo(bx + w, surfY); ctx.lineTo(bx + w - 230, surfY + 1300); ctx.lineTo(bx - 230 - 0, surfY + 1300); ctx.closePath(); ctx.fill();
    }
  }
  if (surfY > -60 && surfY < H) { // surface wave
    ctx.beginPath(); ctx.moveTo(0, surfY + 30);
    for (let x = 0; x <= W; x += 30) ctx.lineTo(x, surfY + Math.sin(x * 0.03 + t * 2) * 7 + Math.sin(x * 0.011 - t * 1.2) * 5);
    ctx.lineTo(W, surfY + 40); ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.beginPath(); for (let x = 0; x <= W; x += 30) { const y = surfY + Math.sin(x * 0.03 + t * 2) * 7 + Math.sin(x * 0.011 - t * 1.2) * 5; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  }
  // marine snow, parallax with depth
  const n = o.snow ?? 36;
  for (let i = 0; i < n; i++) {
    const x = hash(i * 3.1) * W + Math.sin(t * 0.3 + i) * 14, sp = 6 + hash(i * 7.7) * 10;
    const y = ((hash(i * 1.7) * H * 1.2 + t * sp - surfY * 0.4 * (0.4 + hash(i))) % (H * 1.2) + H * 1.2) % (H * 1.2);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(x, y, 1.5 + hash(i * 9) * 2.5, 0, TAU); ctx.fill();
  }
}

export function bubbles(ctx: CanvasRenderingContext2D, t: number, x0: number, x1: number, yb: number, rise: number, n: number, seed: number, alpha = 1, t0 = 0) {
  for (let i = 0; i < n; i++) {
    const sp = 120 + hash(i + seed) * 140, ph = hash(i * 5.3 + seed) * 6;
    const life = rise / sp, tt = (t - t0 + ph * life) % life; if (t < t0) return;
    const y = yb - tt * sp, x = x0 + hash(i * 2.9 + seed) * (x1 - x0) + Math.sin(tt * 5 + i) * 10 + tt * 3;
    const r = 3 + hash(i * 8.1 + seed) * 8 * (0.5 + tt / life * 0.8);
    ctx.globalAlpha = alpha * (1 - Math.pow(tt / life, 3));
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = 'rgba(220,245,255,.45)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.22, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function fish(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, dir: number, t: number, col: string, ph = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  const w = Math.sin(t * 8 + ph) * 0.25;
  ctx.save(); ctx.rotate(w); cel(ctx, () => { ctx.moveTo(-18, 0); ctx.lineTo(-38, -14); ctx.quadraticCurveTo(-32, 0, -38, 14); ctx.closePath(); }, mix(col, '#ffffff', 0.15), mix(col, '#102', 0.3), 3, OUT, 3); ctx.restore();
  cel(ctx, () => ctx.ellipse(0, 0, 26, 15, 0, 0, TAU), col, mix(col, '#0a1030', 0.35), 6, OUT, 3);
  flat(ctx, () => { ctx.moveTo(-6, -13); ctx.quadraticCurveTo(0, -24, 10, -12); ctx.closePath(); }, mix(col, '#fff', 0.25), OUT, 2.5);
  circle(ctx, 13, -3, 3.4, '#fff', OUT, 2); circle(ctx, 14, -3, 1.4, OUT, null);
  ctx.restore();
}
const FISHC = ['#ffb02e', '#ff6b6b', '#ffd93d', '#5ee6c5', '#ff8fd0', '#b8f04a'];
export function school(ctx: CanvasRenderingContext2D, t: number, o: { n: number; y0: number; y1: number; sp: number; s: number; seed: number; dir?: number; camX?: number; alpha?: number }) {
  const d = o.dir ?? 1, span = W + 300;
  for (let i = 0; i < o.n; i++) {
    const hx = hash(i * 1.3 + o.seed), x = (((hx * span + d * o.sp * t * (0.9 + hash(i + o.seed) * 0.3) - (o.camX || 0)) % span) + span) % span - 150;
    const y = o.y0 + hash(i * 4.4 + o.seed) * (o.y1 - o.y0) + Math.sin(t * 1.4 + i) * 12;
    ctx.globalAlpha = o.alpha ?? 1; fish(ctx, x, y, o.s * (0.8 + hash(i * 9 + o.seed) * 0.5), d, t, FISHC[(i + o.seed) % FISHC.length], i); ctx.globalAlpha = 1;
  }
}
export function jelly(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, col = '#ff9de6') {
  const p = Math.sin(t * 2.4) * 0.12;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (1 - p), s * (1 + p));
  ctx.strokeStyle = mix(col, '#fff', 0.3); ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 12, 4); ctx.bezierCurveTo(i * 12 + Math.sin(t * 3 + i) * 10, 30, i * 12 - Math.sin(t * 3 + i) * 10, 50, i * 12 + Math.sin(t * 2 + i) * 8, 76); ctx.stroke(); }
  cel(ctx, () => { ctx.moveTo(-36, 6); ctx.bezierCurveTo(-36, -50, 36, -50, 36, 6); ctx.quadraticCurveTo(0, 16, -36, 6); ctx.closePath(); }, col, mix(col, '#7a2a9a', 0.4), 8, OUT, 3);
  ctx.restore();
}
export function kelp(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, t: number, ph: number, col = '#2fbf71') {
  ctx.beginPath(); ctx.moveTo(x - 9, y);
  const seg = 6;
  const pts: [number, number][] = [];
  for (let i = 0; i <= seg; i++) { const k = i / seg; pts.push([x + Math.sin(t * 1.5 + ph + k * 3) * 26 * k, y - h * k]); }
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px - 9 * (1 - i / seg) - 2, py) : 0));
  for (let i = seg; i >= 0; i--) ctx.lineTo(pts[i][0] + 9 * (1 - i / seg) + 2, pts[i][1]);
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
}

// ---------------------------------------------------------------- submarine (exterior, bow = -x)
export interface SubExt { t: number; prop: number; planes: number; rudder: number; spin?: number; lights?: number; dark?: number }
export function subExterior(ctx: CanvasRenderingContext2D, o: SubExt) {
  const hull = '#6a82a3', hullS = '#3a4c6b';
  // stern planes + rudder (behind hull)
  ctx.save(); ctx.translate(352, -4);
  cel(ctx, () => { ctx.moveTo(-6, -50); ctx.lineTo(34, -112); ctx.lineTo(48, -108); ctx.lineTo(40, -30); ctx.closePath(); }, '#f2b632', '#c58a14', 5, OUT, 4);
  ctx.save(); ctx.translate(30, 0); ctx.rotate(-o.rudder * 0.5); cel(ctx, () => rrect(ctx, -2, -112, 16, 112, 4), '#ff7a1a', '#c9530a', 4, OUT, 3.5); ctx.restore();
  ctx.save(); ctx.rotate(o.planes * 0.7); ctx.translate(14, 0); cel(ctx, () => ctx.ellipse(0, 0, 36, 9, 0, 0, TAU), '#f2b632', '#c58a14', 4, OUT, 3.5); ctx.restore();
  ctx.restore();
  // propeller
  ctx.save(); ctx.translate(396, 0);
  cel(ctx, () => ctx.ellipse(0, 0, 14, 20, 0, 0, TAU), '#4a566e', '#2c3650', 4, OUT, 3.5);
  const sp = o.spin ?? 0;
  if (sp > 0.6) { ctx.fillStyle = 'rgba(210,235,255,.35)'; ctx.beginPath(); ctx.ellipse(8, 0, 12, 62, 0, 0, TAU); ctx.fill(); }
  for (let b = 0; b < 3; b++) { const a = o.prop + (b * TAU) / 3, c = Math.cos(a), sg = Math.sin(a); const L = 62 * sg; ctx.save(); ctx.translate(6, 0); ctx.rotate(0); cel(ctx, () => { ctx.moveTo(-4, 0); ctx.quadraticCurveTo(10 + 8 * c, L * 0.5, 2 * c, L); ctx.quadraticCurveTo(-12 - 6 * c, L * 0.5, -4, 0); ctx.closePath(); }, '#f2b632', '#b8800f', 4, OUT, 3.5); ctx.restore(); }
  circle(ctx, 4, 0, 8, '#7a879f', OUT, 3);
  ctx.restore();
  // hull
  const hullPath = () => {
    ctx.moveTo(-392, 2); ctx.bezierCurveTo(-384, -46, -290, -74, -170, -76); ctx.lineTo(170, -76);
    ctx.bezierCurveTo(270, -74, 340, -42, 392, -10); ctx.lineTo(392, 12); ctx.bezierCurveTo(340, 42, 270, 72, 170, 74); ctx.lineTo(-170, 74); ctx.bezierCurveTo(-290, 72, -384, 52, -392, 2); ctx.closePath();
  };
  cel(ctx, hullPath, hull, hullS, 26, null);
  ctx.save(); ctx.beginPath(); hullPath(); ctx.clip();
  ctx.fillStyle = '#8d3535'; ctx.fillRect(-400, 38, 800, 50);
  ctx.fillStyle = '#d7e4f5'; ctx.fillRect(-400, -4, 800, 4);
  ctx.restore();
  ctx.beginPath(); hullPath(); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.lineJoin = 'round'; ctx.stroke();
  // portholes
  for (let i = 0; i < 6; i++) { const x = -240 + i * 52 + (i > 2 ? 150 : 0); if (x > -150 && x < 60) continue; circle(ctx, x, -24, 11, o.lights ? '#ffe9a0' : '#9fc4e8', OUT, 3.5); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 5, -30, 3, 8); }
  // hull number
  ctx.fillStyle = '#fff'; ctx.font = `900 34px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('SS-07', 236, 20);
  // bow planes
  ctx.save(); ctx.translate(-296, 6); ctx.rotate(o.planes * 0.9); cel(ctx, () => ctx.ellipse(0, 0, 34, 9, 0, 0, TAU), '#f2b632', '#c58a14', 4, OUT, 3.5); ctx.restore();
  // sail
  const sail = () => { ctx.moveTo(-100, -70); ctx.lineTo(-84, -150); ctx.quadraticCurveTo(-80, -166, -62, -166); ctx.lineTo(24, -166); ctx.quadraticCurveTo(44, -166, 48, -148); ctx.lineTo(70, -70); ctx.closePath(); };
  ctx.beginPath(); ctx.moveTo(-6, -166); ctx.lineTo(-6, -226); ctx.lineTo(10, -226); ctx.strokeStyle = OUT; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = '#9fb3cf'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28, -166); ctx.lineTo(28, -204); ctx.strokeStyle = OUT; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#9fb3cf'; ctx.lineWidth = 4; ctx.stroke();
  cel(ctx, sail, hull, hullS, 22, OUT, 5);
  for (let i = 0; i < 3; i++) circle(ctx, -52 + i * 34, -124, 10, o.lights ? '#ffe9a0' : '#9fc4e8', OUT, 3.5);
  // sail dive planes ("wings")
  ctx.save(); ctx.translate(-46, -102); ctx.rotate(o.planes * 1.0); cel(ctx, () => ctx.ellipse(0, 0, 56, 10, 0, 0, TAU), '#f2b632', '#c58a14', 4, OUT, 3.5); ctx.restore();
  if (o.dark) { ctx.fillStyle = `rgba(2,8,30,${o.dark})`; ctx.beginPath(); ctx.moveTo(-392, 2); ctx.bezierCurveTo(-384, -46, -290, -74, -170, -76); ctx.lineTo(170, -76); ctx.bezierCurveTo(270, -74, 340, -42, 392, -10); ctx.lineTo(392, 12); ctx.bezierCurveTo(340, 42, 270, 72, 170, 74); ctx.lineTo(-170, 74); ctx.bezierCurveTo(-290, 72, -384, 52, -392, 2); ctx.closePath(); ctx.fill(); }
}

// ---------------------------------------------------------------- particles
export function drops(ctx: CanvasRenderingContext2D, t: number, t0: number, x: number, y: number, n: number, spread: number, up: number, seed: number, col = '#e8f8ff', life = 1.4) {
  const dt = t - t0; if (dt < 0 || dt > life) return;
  for (let i = 0; i < n; i++) {
    const vx = (hash(i + seed) - 0.5) * spread * 2, vy = -up * (0.4 + hash(i * 3 + seed) * 0.8), g = 1900;
    const px = x + vx * dt, py = y + vy * dt + 0.5 * g * dt * dt, r = 3 + hash(i * 7 + seed) * 5;
    ctx.globalAlpha = clamp(1 - dt / life);
    ctx.beginPath(); ctx.ellipse(px, py, r * 0.8, r * 1.2, Math.atan2(vy + g * dt, vx) - Math.PI / 2, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, t0: number, t: number, maxR: number, dur = 1.2, col = '#fff', flatten = 0.25, lw = 5) {
  const k = (t - t0) / dur; if (k < 0 || k > 1) return;
  ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.ellipse(x, y, maxR * Math.sqrt(k), maxR * Math.sqrt(k) * flatten, 0, 0, TAU); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); ctx.globalAlpha = 1;
}
export function puff(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, n: number, seed: number, vx: number, vy: number, col = '#fff', life = 1.2, t0 = 0, size = 16) {
  for (let i = 0; i < n; i++) {
    const tt = fract((t - t0) / life + hash(i + seed)); if (t < t0) return;
    const px = x + vx * tt * life + (hash(i * 3 + seed) - 0.5) * 30, py = y + vy * tt * life, r = size * (0.5 + tt * 1.4);
    ctx.globalAlpha = (1 - tt) * 0.9; circle(ctx, px, py, r, col, OUT, 2.5);
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- text overlays
export function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, t0: number, t1: number, t: number, o: { ax?: number; ay?: number; col?: string; size?: number; fg?: string } = {}) {
  if (t < t0 || t > t1) return;
  const k = backOut((t - t0) / 0.28), out = clamp((t1 - t) / 0.2);
  const s = k * out; if (s <= 0.01) return;
  const size = o.size ?? 44;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = `800 ${size}px ${FONT}`; const w = ctx.measureText(text).width + 52;
  if (o.ax !== undefined) {
    const dx = o.ax - x, dy = (o.ay ?? 0) - y;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx / s, dy / s); ctx.strokeStyle = OUT; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = o.col || '#ffe14a'; ctx.lineWidth = 5; ctx.stroke();
    circle(ctx, dx / s, dy / s, 11 + Math.sin(t * 8) * 2, o.col || '#ffe14a', OUT, 4);
  }
  flat(ctx, () => rrect(ctx, -w / 2, -size * 0.8, w, size * 1.5, size * 0.5), o.col || '#ffe14a', OUT, 6);
  ctx.fillStyle = o.fg || '#15203b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, -size * 0.05);
  ctx.restore();
}
export function burst(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, t0: number, t: number, col = '#ffe14a', size = 90, dur = 1.1, rot = -0.12) {
  const dt = t - t0; if (dt < 0 || dt > dur) return;
  const s = backOut(dt / 0.18) * clamp((dur - dt) / 0.2) * (1 + 0.03 * Math.sin(dt * 30));
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot + Math.sin(dt * 14) * 0.02); ctx.scale(s, s);
  ctx.beginPath(); const n = 14; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, r = (i % 2 ? 0.8 : 1.25) * size * 1.15 * (1 + 0.06 * Math.sin(i * 3.1)); ctx.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 0.85); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.strokeText(text, 0, 4); ctx.fillStyle = '#e0292d'; ctx.fillText(text, 0, 4);
  ctx.restore();
}
export function subtitle(ctx: CanvasRenderingContext2D, ch: Chunk | null, t: number, yBottom = 1740) {
  if (!ch) return;
  const size = 58, maxW = 950;
  ctx.font = `800 ${size}px ${FONT}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  const sp = ctx.measureText(' ').width + 4;
  const lines: { w: string; key: boolean; x: number }[][] = [[]]; let cx = 0;
  for (const wd of ch.words) {
    const w = ctx.measureText(wd.w).width;
    if (cx + w > maxW && lines[lines.length - 1].length) { lines.push([]); cx = 0; }
    lines[lines.length - 1].push({ ...wd, x: cx }); cx += w + sp;
  }
  const pop = backOut((t - ch.t0) / 0.16); const sc = 0.92 + 0.08 * pop;
  const lh = size * 1.32, y0 = yBottom - (lines.length - 1) * lh;
  ctx.save(); ctx.translate(540, yBottom - lines.length * lh * 0.5); ctx.scale(sc, sc); ctx.translate(-540, -(yBottom - lines.length * lh * 0.5));
  lines.forEach((ln, li) => {
    const last = ln[ln.length - 1]; const tw = last.x + ctx.measureText(last.w).width; const ox = (W - tw) / 2; const y = y0 + li * lh;
    ctx.lineJoin = 'round'; ctx.lineWidth = 15; ctx.strokeStyle = '#0b1226';
    for (const w of ln) ctx.strokeText(w.w, ox + w.x, y);
    for (const w of ln) { ctx.fillStyle = w.key ? '#ffe14a' : '#ffffff'; ctx.fillText(w.w, ox + w.x, y); }
  });
  ctx.restore();
}
export function vignette(ctx: CanvasRenderingContext2D, a: number, col = '2,8,30') {
  if (a <= 0) return;
  ctx.fillStyle = `rgba(${col},${a})`; ctx.fillRect(0, 0, W, H);
}
export { lerp, sm };
