import { clamp, lerp, sstep, rnd, fract, noise1 } from "./math";
import { OUT, drawPerson, P, withIdle, gait, type Ctx, type Light, type PersonSpec, type Pose, DEF_LIGHT } from "./person";
import { faceTrack, finishFace, faceFrom, lerpFace, type Face } from "./face";
import { extra } from "./cast";

export const W = 1080;
export const H = 1920;
export const FONT = "'Noto Sans Bengali','Hind Siliguri','Nirmala UI','Vrinda','Bangla Sangam MN','Segoe UI Emoji',sans-serif";

export interface Cam { x: number; y: number; z: number; shake: number; roll?: number }
export const CAM0: Cam = { x: 0, y: 0, z: 1, shake: 0 };

export function layer(c: Ctx, camX: number, f: number, fn: () => void, camY = 0, fy = 0) {
  c.save(); c.translate(-camX * f, -camY * fy); fn(); c.restore();
}
export function bands(c: Ctx, y0: number, y1: number, colors: string[], x0 = -400, x1 = W + 400) {
  const h = (y1 - y0) / colors.length;
  colors.forEach((col, i) => { c.fillStyle = col; c.fillRect(x0, y0 + i * h, x1 - x0, h + 1); });
}
export function txt(c: Ctx, s: string, x: number, y: number, size: number, fill: string, o: { stroke?: string; sw?: number; align?: CanvasTextAlign; weight?: number; base?: CanvasTextBaseline; rot?: number } = {}) {
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot);
  c.font = `${o.weight ?? 800} ${size}px ${FONT}`; c.textAlign = o.align ?? "center"; c.textBaseline = o.base ?? "middle"; c.lineJoin = "round";
  if (o.stroke) { c.strokeStyle = o.stroke; c.lineWidth = o.sw ?? size * 0.18; c.strokeText(s, 0, 0); }
  c.fillStyle = fill; c.fillText(s, 0, 0); c.restore();
}
export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke = OUT, lw = 6) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = "round"; c.stroke(); }
}
export function circ(c: Ctx, x: number, y: number, r: number, fill: string, lw = 5, stroke = OUT) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
}

/* ───────── sky / nature ───────── */
export function sun(c: Ctx, x: number, y: number, r: number, col = "#ffe27a", t = 0) {
  c.fillStyle = "rgba(255,240,170,0.35)"; c.beginPath(); c.arc(x, y, r * 1.55 + Math.sin(t * 1.3) * 4, 0, Math.PI * 2); c.fill();
  c.fillStyle = "rgba(255,240,170,0.5)"; c.beginPath(); c.arc(x, y, r * 1.25, 0, Math.PI * 2); c.fill();
  circ(c, x, y, r, col, 0);
}
export function cloud(c: Ctx, x: number, y: number, s: number, col = "#ffffff", sh = "#dce8f5") {
  c.save(); c.translate(x, y); c.scale(s, s);
  const p = () => { c.beginPath(); c.arc(-60, 10, 42, 0, 7); c.arc(-12, -14, 56, 0, 7); c.arc(48, -2, 46, 0, 7); c.arc(88, 14, 32, 0, 7); c.rect(-90, 8, 200, 40); };
  p(); c.fillStyle = sh; c.fill(); c.save(); c.translate(0, -9); p(); c.clip(); c.restore();
  c.beginPath(); c.arc(-60, 6, 40, 0, 7); c.arc(-12, -18, 54, 0, 7); c.arc(48, -6, 44, 0, 7); c.arc(88, 10, 30, 0, 7); c.rect(-90, 6, 200, 30); c.fillStyle = col; c.fill();
  c.restore();
}
export function clouds(c: Ctx, t: number, camX: number, y: number, n = 4, speed = 12, col = "#fff", sh = "#dce8f5") {
  for (let i = 0; i < n; i++) {
    const span = W + 700;
    const x = ((i * span) / n + t * speed * (0.7 + rnd(i) * 0.6) - camX * 0.05) % span;
    cloud(c, x - 300, y + rnd(i * 3) * 120 - 40, 0.9 + rnd(i + 9) * 0.7, col, sh);
  }
}
export function birds(c: Ctx, t: number, seed: number, y: number, n = 3, col = "#2b2433") {
  for (let i = 0; i < n; i++) {
    const sp = 70 + rnd(seed + i) * 50;
    const x = ((t * sp + i * 260 + seed * 100) % (W + 400)) - 200;
    const yy = y + Math.sin(t * 0.9 + i * 2) * 26 + i * 34;
    const fl = Math.sin(t * 11 + i * 2);
    c.strokeStyle = col; c.lineWidth = 5; c.lineCap = "round";
    c.beginPath(); c.moveTo(x - 24, yy - fl * 14); c.quadraticCurveTo(x - 10, yy - 12 - fl * 8, x, yy); c.quadraticCurveTo(x + 10, yy - 12 - fl * 8, x + 24, yy - fl * 14); c.stroke();
  }
}
export function tree(c: Ctx, x: number, gy: number, s: number, t: number, wind: number, seed: number, leaf = "#4fae5a", leafSh = "#348a42") {
  c.save(); c.translate(x, gy); c.scale(s, s);
  c.fillStyle = "#7a5230"; c.strokeStyle = OUT; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(-14, -140, -10, -260); c.lineTo(14, -260); c.quadraticCurveTo(18, -140, 26, 0); c.closePath(); c.fill(); c.stroke();
  const sw = (Math.sin(t * 1.6 + seed) * 0.6 + 0.6 + noise1(t * 0.7, seed)) * wind;
  const blobs: [number, number, number][] = [[-70, -290, 78], [60, -300, 84], [0, -370, 90], [-10, -250, 80], [110, -250, 60]];
  blobs.forEach(([bx, by, r], i) => {
    const o = sw * (8 + i * 3) * (-by / 300);
    c.beginPath(); c.arc(bx + o, by + Math.sin(t * 2 + i + seed) * 3, r, 0, 7); c.fillStyle = leafSh; c.fill(); c.lineWidth = 6; c.stroke();
  });
  blobs.forEach(([bx, by, r], i) => {
    const o = sw * (8 + i * 3) * (-by / 300);
    c.beginPath(); c.arc(bx + o - 10, by - 8 + Math.sin(t * 2 + i + seed) * 3, r * 0.82, 0, 7); c.fillStyle = leaf; c.fill();
  });
  // falling leaf (gravity: slow flutter)
  const ph = fract(t * 0.23 + rnd(seed)); c.fillStyle = leaf;
  c.save(); c.translate(-30 + ph * 40 * wind + Math.sin(ph * 14) * 18, -280 + ph * 280); c.rotate(ph * 9);
  c.beginPath(); c.ellipse(0, 0, 11, 5, 0, 0, 7); c.fill(); c.stroke(); c.restore();
  c.restore();
}
export function banner(c: Ctx, x: number, y: number, w: number, h: number, t: number, col: string, text: string, wind = 1, sz = 46, tcol = "#fff") {
  const N = 12;
  c.save();
  c.strokeStyle = OUT; c.lineWidth = 6;
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i <= N; i++) { const u = i / N; c.lineTo(x + u * w, y + Math.sin(t * 3.2 * wind + u * 5 + x) * 9 * u * wind); }
  for (let i = N; i >= 0; i--) { const u = i / N; c.lineTo(x + u * w, y + h + Math.sin(t * 3.2 * wind + u * 5 + x) * 9 * u * wind); }
  c.closePath(); c.fill(); c.stroke();
  c.save(); c.translate(x + w / 2, y + h / 2 + Math.sin(t * 3.2 * wind + 2.5 + x) * 5 * wind);
  c.rotate(Math.sin(t * 3.2 * wind + 2.5 + x) * 0.015 * wind);
  txt(c, text, 0, 0, sz, tcol, { stroke: OUT, sw: 7 }); c.restore();
  c.restore();
}
export function bunting(c: Ctx, x0: number, x1: number, y: number, t: number, wind = 1) {
  const n = Math.floor((x1 - x0) / 70);
  const cols = ["#ff5a5a", "#ffd23f", "#3fb6ff", "#6bd36b", "#ff8bd0"];
  c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath();
  for (let i = 0; i <= n; i++) { const x = x0 + (i / n) * (x1 - x0); const yy = y + Math.sin((i / n) * Math.PI) * 40; i ? c.lineTo(x, yy) : c.moveTo(x, yy); }
  c.stroke();
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) / n) * (x1 - x0); const yy = y + Math.sin(((i + 0.5) / n) * Math.PI) * 40;
    const sw = Math.sin(t * 4 * wind + i * 0.8) * 6 * wind;
    c.fillStyle = cols[i % cols.length]; c.beginPath(); c.moveTo(x - 16, yy); c.lineTo(x + 16, yy); c.lineTo(x + sw, yy + 44); c.closePath(); c.fill(); c.stroke();
  }
}
export function stall(c: Ctx, x: number, gy: number, w: number, awn: string, t: number, seed: number, goods = true) {
  const h = 330;
  c.save(); c.translate(x, gy);
  c.fillStyle = "#8a6a45"; c.strokeStyle = OUT; c.lineWidth = 6;
  c.fillRect(8, -h, 14, h); c.strokeRect(8, -h, 14, h); c.fillRect(w - 22, -h, 14, h); c.strokeRect(w - 22, -h, 14, h);
  c.fillStyle = "#b88a55"; c.fillRect(0, -110, w, 110); c.strokeRect(0, -110, w, 110);
  c.fillStyle = "#9a7040"; c.fillRect(0, -110, w, 20);
  // awning with stripes, flapping hem
  const fl = Math.sin(t * 3 + seed) * 6;
  c.beginPath(); c.moveTo(-14, -h + 10); c.lineTo(w + 14, -h + 10); c.lineTo(w + 20, -h + 80 + fl); c.lineTo(-20, -h + 80 - fl); c.closePath(); c.fillStyle = awn; c.fill(); c.stroke();
  c.save(); c.clip(); c.fillStyle = "rgba(255,255,255,0.55)";
  for (let i = 0; i < w / 40; i++) if (i % 2) c.fillRect(-20 + i * 40, -h, 40, 120);
  c.restore();
  // hanging bulb swings
  const sw = Math.sin(t * 1.7 + seed) * 0.12;
  c.save(); c.translate(w * 0.5, -h + 78); c.rotate(sw); c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 46); c.stroke();
  circ(c, 0, 58, 13, "#fff3a8", 4); c.restore();
  if (goods) for (let i = 0; i < w / 44; i++) { circ(c, 24 + i * 44, -126 - (i % 2) * 6, 17, ["#ff6b4a", "#ffd23f", "#8fd46b"][(i + seed) % 3], 4); }
  c.restore();
}
export function dust(c: Ctx, x: number, gy: number, t: number, seed: number, n = 6, wind = 1, spread = 70, col = "214,190,150", big = 1) {
  for (let i = 0; i < n; i++) {
    const age = fract(t / 1.7 + i / n + rnd(seed + i));
    const px = x + (rnd(seed * 3 + i) - 0.5) * spread + wind * age * 110;
    const py = gy - 6 - age * (60 + rnd(i) * 40);
    c.fillStyle = `rgba(${col},${(1 - age) * 0.6})`; c.beginPath(); c.arc(px, py, (9 + age * 28) * big, 0, 7); c.fill();
  }
}
export function steam(c: Ctx, x: number, y: number, t: number, seed: number, n = 3, wind = 0.4, col = "255,255,255") {
  for (let i = 0; i < n; i++) {
    const age = fract(t * 0.55 + i / n + rnd(seed + i));
    const px = x + Math.sin(age * 7 + i + seed) * 9 * (0.4 + age) + wind * age * 40;
    c.fillStyle = `rgba(${col},${(1 - age) * 0.8})`; c.beginPath(); c.ellipse(px, y - age * 90, 9 + age * 14, 12 + age * 12, 0, 0, 7); c.fill();
  }
}
export function smoke(c: Ctx, x: number, y: number, t: number, t0: number, n = 5) {
  const dt = t - t0; if (dt < 0) return;
  for (let i = 0; i < n; i++) {
    const age = clamp(dt * 0.6 - i * 0.12, 0, 1.2); if (age <= 0 || age > 1) continue;
    const px = x + Math.sin(age * 6 + i * 2) * 20 + age * 14, py = y - age * 150 - i * 6;
    c.fillStyle = `rgba(150,150,160,${(1 - age) * 0.85})`; c.strokeStyle = `rgba(29,20,36,${(1 - age) * 0.9})`; c.lineWidth = 4;
    c.beginPath(); c.arc(px, py, 18 + age * 22, 0, 7); c.fill(); c.stroke();
  }
}
export function fan(c: Ctx, x: number, y: number, t: number, speed = 1, s = 1, off = false, offAt = 0) {
  // spins up, wobbles, slows to a stop after being switched off (never instantly frozen)
  let ang = t * speed * 11;
  if (off) { const d = Math.max(0, t - offAt); const dec = 2.2; ang = offAt * speed * 11 + (speed * 11 * (1 - Math.exp(-dec * d))) / dec; }
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = OUT; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -200); c.lineTo(0, -16); c.stroke();
  const wob = Math.sin(t * 7) * 0.012 * speed;
  c.rotate(wob);
  for (let i = 0; i < 3; i++) {
    const a = ang + (i * Math.PI * 2) / 3;
    const dx = Math.cos(a) * 150, dd = Math.sin(a);
    c.fillStyle = dd > 0 ? "#e8ecf2" : "#b7bfcb"; c.lineWidth = 5;
    c.beginPath(); c.ellipse(dx / 2, dd * 4, Math.abs(dx) / 2, 11, 0, 0, 7); c.fill(); c.stroke();
  }
  if (speed > 0.8) { c.fillStyle = "rgba(220,230,245,0.35)"; c.beginPath(); c.ellipse(0, 0, 160, 15, 0, 0, 7); c.fill(); }
  rr(c, -26, -14, 52, 26, 12, "#8d96a6", OUT, 5);
  c.restore();
}
export function clockFace(c: Ctx, x: number, y: number, r: number, t: number, tick = true) {
  circ(c, x, y, r, "#fffdf2", 6);
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82); c.lineTo(x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92); c.stroke(); }
  const sec = tick ? Math.floor(t) + (1 - Math.exp(-(t - Math.floor(t)) * 18)) * 0.9 : t;
  const hand = (a: number, l: number, w: number, col = OUT) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * r * l, y - Math.cos(a) * r * l); c.stroke(); };
  hand(sec * 0.1 + 1, 0.5, 7); hand(sec * 0.6 + 2, 0.75, 5); hand(sec * Math.PI * 2 / 60 * 1, 0.82, 3, "#d33");
  circ(c, x, y, 6, OUT, 0);
}
export function lightPool(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, steps = 3) {
  for (let i = steps; i >= 1; i--) { c.fillStyle = col.replace("A", String(0.1 + (steps - i) * 0.06)); c.beginPath(); c.ellipse(x, y, (rx * i) / steps, (ry * i) / steps, 0, 0, 7); c.fill(); }
}
export function phone(c: Ctx, x: number, y: number, ang: number, screen: string, glow = true, s = 1, fn?: (c: Ctx) => void) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
  if (glow) { c.fillStyle = "rgba(200,235,255,0.22)"; c.beginPath(); c.arc(0, -30, 80, 0, 7); c.fill(); }
  rr(c, -28, -74, 56, 104, 10, "#1a1a24", OUT, 5);
  c.fillStyle = screen; c.beginPath(); c.roundRect(-23, -66, 46, 88, 5); c.fill();
  if (fn) { c.save(); c.beginPath(); c.roundRect(-23, -66, 46, 88, 5); c.clip(); fn(c); c.restore(); }
  c.restore();
}
export function dotGrid(c: Ctx, col: string, a = 0.12) { c.fillStyle = col; c.globalAlpha = a; for (let y = 0; y < H; y += 60) for (let x = 0; x < W; x += 60) { c.beginPath(); c.arc(x + (y % 120 ? 30 : 0), y, 5, 0, 7); c.fill(); } c.globalAlpha = 1; }

/* ───────── crowd extras: real people, never mannequins ───────── */
export type Act = "idle" | "phone" | "whisper" | "cheer" | "think" | "photo" | "gasp" | "calc" | "laugh" | "arms" | "point" | "bow" | "walk";
export function actPose(act: Act, t: number, seed: number): Pose {
  const w = Math.sin(t * 2.4 + seed);
  const ph = seed * 1.7;
  switch (act) {
    case "phone": return P({ aRs: 1.35, aRe: 1.2, hRw: 0, aLs: 0.1, aLe: 0.5, lean: 0.05, neck: 0.22, yaw: 0.7 });
    case "photo": return P({ hRw: 1, hRx: 95, hRy: -330 + w * 3, hLw: 1, hLx: 80, hLy: -320, lean: -0.03, neck: 0.05 });
    case "whisper": return P({ aRs: 1.7, aRe: 1.9, lean: 0.1 + Math.sin(t * 1.5 + ph) * 0.02, neck: 0.1, yaw: 0.8 });
    case "cheer": return P({ aRs: 2.6 + w * 0.2, aLs: 2.4 - w * 0.2, aRe: 0.3, aLe: 0.3, hy: STANDHY + Math.abs(Math.sin(t * 5 + ph)) * -26, lean: -0.05 });
    case "think": return P({ aRs: 1.9, aRe: 2.1, lean: 0.03, neck: -0.05, yaw: 0.6 });
    case "gasp": return P({ aRs: 1.9, aRe: 2.3, aLs: 0.3, lean: -0.1, neck: -0.12, hx: -12 });
    case "calc": return P({ hRw: 1, hRx: 70, hRy: -300, aLs: 0.6, aLe: 1.2, lean: 0.06, neck: 0.15 });
    case "laugh": return P({ aRs: 0.9, aRe: 1.8, aLs: 0.7, aLe: 1.6, lean: -0.1 + Math.sin(t * 9 + ph) * 0.03, neck: -0.2, hy: STANDHY + Math.sin(t * 9 + ph) * 3 });
    case "arms": return P({ aRs: 0.7, aRe: 2.3, aLs: 0.6, aLe: 2.3 });
    case "point": return P({ aRs: 1.5, aRe: 0.1, lean: 0.04 });
    case "bow": return P({ lean: 0.25 + Math.sin(t * 2 + ph) * 0.03, neck: 0.1 });
    default: return P();
  }
}
const STANDHY = -(118 + 116) * 0.965 - 15;
export function moodFace(mood: string, t: number, seed: number, alt = "polite"): Face {
  const k = 0.6 + 0.4 * Math.sin(t * 0.9 + seed * 2);
  const f = lerpFace(faceFrom(alt, 0.5), faceFrom(mood), clamp(k + 0.15, 0.3, 1));
  return finishFace(f, t, { seed, asym: rnd(seed) * 2 - 1 });
}
export interface CrowdOpts { seed: number; x: number; gy: number; t: number; act?: Act; mood?: string; facing?: 1 | -1; scale?: number; light?: Light; spec?: PersonSpec; alpha?: number; look?: number; walkDist?: number; vel?: number; bump?: number }
export function crowd(c: Ctx, o: CrowdOpts) {
  const spec = o.spec ?? extra(o.seed);
  const act = o.act ?? "idle";
  const pz = (tt: number) => (o.walkDist !== undefined ? gait(o.walkDist + (tt - o.t) * (o.vel ?? 0) * (o.facing ?? 1)) : actPose(act, tt, o.seed));
  const pose = withIdle(pz(o.t), o.t, o.seed, o.walkDist !== undefined ? 0.2 : 1);
  const face = moodFace(o.mood ?? "polite", o.t, o.seed);
  const prev = withIdle(pz(o.t - 0.08), o.t - 0.08, o.seed, o.walkDist !== undefined ? 0.2 : 1);
  return drawPerson(c, spec, {
    x: o.x, ground: o.gy, facing: o.facing ?? 1, pose, prev, face, t: o.t, scale: o.scale ?? 1, light: o.light ?? DEF_LIGHT, seed: o.seed, alpha: o.alpha,
    handR: act === "phone" || act === "photo" ? (cc, x, y, a) => phone(cc, x, y, a + 3.14 + (act === "photo" ? -0.2 : 0.3), "#8ad4ff", true, 0.8) : undefined,
    handL: act === "photo" ? undefined : undefined,
  });
}

/** stepped cel vignette + colour grade */
export function grade(c: Ctx, col: string, a: number) { c.save(); c.globalCompositeOperation = "multiply"; c.globalAlpha = a; c.fillStyle = col; c.fillRect(-500, -500, W + 1000, H + 1000); c.restore(); }
export function lerpN(a: number, b: number, k: number) { return lerp(a, b, sstep(k)); }
