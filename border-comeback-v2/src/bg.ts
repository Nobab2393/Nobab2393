// Living-background helpers: everything animates from time (no state), obeying one wind + one light per scene.
import { TAU, clamp, hash, lerp, smooth, INK, vnoise } from "./core";
type C = CanvasRenderingContext2D;

export const rect = (c: C, x: number, y: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
export function rrect(c: C, x: number, y: number, w: number, h: number, r: number, f: string, lw = 0, s = INK) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = s; c.stroke(); }
}
export function circ(c: C, x: number, y: number, r: number, f: string, lw = 0, s = INK) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = s; c.stroke(); }
}
export function poly(c: C, pts: number[][], f: string, lw = 0, s = INK) {
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fillStyle = f; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = s; c.lineJoin = "round"; c.stroke(); }
}
export function cloud(c: C, x: number, y: number, s: number, f: string, sh: string) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = sh; c.beginPath(); c.ellipse(0, 18, 130, 34, 0, 0, TAU); c.fill();
  c.fillStyle = f; c.beginPath(); c.arc(-60, 0, 40, 0, TAU); c.arc(-10, -22, 54, 0, TAU); c.arc(52, -4, 44, 0, TAU); c.rect(-100, 0, 190, 22); c.fill();
  c.restore();
}
export function bird(c: C, x: number, y: number, s: number, t: number, ph: number, col = "#2a2233") {
  const f = Math.sin(t * 14 + ph) * 0.9;
  c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = col; c.lineWidth = 5; c.lineCap = "round";
  c.beginPath(); c.moveTo(-26, -f * 14 - 4); c.quadraticCurveTo(-10, -f * 18 - 14, 0, 0); c.quadraticCurveTo(10, -f * 18 - 14, 26, -f * 14 - 4); c.stroke();
  c.restore();
}
export function tree(c: C, x: number, y: number, s: number, t: number, wind: number, seed: number, leaf: string, leaf2: string, trunk = "#6a4a34") {
  const gust = 0.5 + 0.5 * vnoise(t * 0.6 + seed);
  const sw = (Math.sin(t * 1.4 + seed * 3) * 0.025 + wind * (0.05 + 0.06 * gust));
  c.save(); c.translate(x, y); c.scale(s, s);
  const tx = sw * 220, ty = -230;
  c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = 34; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(tx * 0.3, -110, tx * 0.9, ty); c.stroke();
  c.strokeStyle = trunk; c.lineWidth = 24; c.stroke();
  const blobs: [number, number, number][] = [[-70, -250, 78], [60, -270, 84], [-5, -320, 90], [-110, -300, 60], [100, -320, 60]];
  blobs.forEach((b, i) => {
    const lag = Math.sin(t * 2.2 + i * 1.3 + seed) * 6 + wind * 14 * (0.6 + gust * 0.6);
    circ(c, tx + b[0] + lag * 1.2, b[1] + Math.sin(t * 1.7 + i) * 3, b[2], i % 2 ? leaf : leaf2, 5);
  });
  // falling leaves obey gravity + wind
  for (let k = 0; k < 3; k++) {
    const ph = ((t * 0.22 + k * 0.33 + hash(seed + k)) % 1);
    circ(c, tx + (hash(k + seed) - 0.5) * 160 + wind * ph * 260 + Math.sin(ph * 9) * 16, -240 + ph * 240, 6, leaf, 2);
  }
  c.restore();
}
export function grass(c: C, x: number, y: number, s: number, t: number, wind: number, seed: number, col: string, col2: string) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const h = 60 + hash(seed + i) * 50, sw = (Math.sin(t * 2.2 + i + seed) * 6 + wind * 18 * (0.7 + 0.3 * vnoise(t * 0.7 + seed))) * (h / 90);
    const ox = (i - 3) * 9;
    c.beginPath(); c.moveTo(ox, 0); c.quadraticCurveTo(ox + sw * 0.3, -h * 0.6, ox + sw + (i - 3) * 3, -h);
    c.strokeStyle = INK; c.lineWidth = 11; c.stroke(); c.strokeStyle = i % 2 ? col : col2; c.lineWidth = 6.5; c.stroke();
  }
  c.restore();
}
export function flag(c: C, x: number, y: number, t: number, wind: number, col: string, col2: string, seed = 0) {
  c.strokeStyle = INK; c.lineWidth = 12; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 360); c.stroke();
  c.strokeStyle = "#d8d2c4"; c.lineWidth = 6; c.stroke();
  const L = 190, H = 110;
  const pts: number[][] = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([x + wind * u * L, y - 350 + Math.sin(t * 6 - u * 6 + seed) * 13 * u + u * 0]); }
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  for (let i = 10; i >= 0; i--) c.lineTo(pts[i][0], pts[i][1] + H);
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
  c.save(); c.clip(); c.fillStyle = col2; c.fillRect(Math.min(x, x + wind * L) , y - 350 + H * 0.4, L, H * 0.2); c.restore();
}
export function fan(c: C, x: number, y: number, r: number, t: number, speed: number, col = "#e8e2d0", wob = 1) {
  c.save(); c.translate(x, y);
  c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(0, -400); c.lineTo(0, -14); c.stroke();
  c.translate(Math.sin(t * 3) * 1.5 * wob, 0); c.scale(1, 0.3);
  const a = t * speed;
  c.globalAlpha = 0.28; for (let k = 1; k <= 3; k++) blades(c, r, a - k * 0.35, col); // motion blur ghosts
  c.globalAlpha = 1; blades(c, r, a, col);
  c.restore();
  circ(c, x, y, 20, "#6b625a", 5);
}
function blades(c: C, r: number, a: number, col: string) {
  for (let i = 0; i < 3; i++) {
    c.save(); c.rotate(a + (i * TAU) / 3);
    c.beginPath(); c.ellipse(r * 0.55, 0, r * 0.46, r * 0.17, 0, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
    c.restore();
  }
}
export function wheel(c: C, x: number, y: number, r: number, rot: number) {
  circ(c, x, y, r, "rgba(0,0,0,0)", 0);
  c.lineWidth = 10; c.strokeStyle = INK; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.lineWidth = 4; c.strokeStyle = "#cfd6dd";
  for (let i = 0; i < 8; i++) { const a = rot + (i * TAU) / 8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); }
  c.lineWidth = 5; c.strokeStyle = "#e7ecf0"; c.beginPath(); c.arc(x, y, r - 4, 0, TAU); c.stroke();
  circ(c, x, y, 7, "#8d96a0", 3);
}
export function rainFx(c: C, t: number, x0: number, y0: number, w: number, h: number, wind: number, n = 70, col = "rgba(190,215,255,0.8)") {
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.strokeStyle = col; c.lineWidth = 3; c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const sp = 900 + hash(i) * 500, ph = hash(i * 3.3);
    const yy = ((t * sp + ph * h) % (h + 60));
    const xx = x0 + ((hash(i * 7.7) * w + wind * -yy * 0.35 + w * 3) % w);
    c.beginPath(); c.moveTo(xx, y0 + yy - 40); c.lineTo(xx + wind * 14, y0 + yy); c.stroke();
  }
  c.restore();
}
export function bolt(c: C, x: number, y: number, len: number, seed: number) {
  c.beginPath(); c.moveTo(x, y);
  let px = x, py = y;
  for (let i = 0; i < 7; i++) { px += (hash(seed + i) - 0.5) * 90; py += len / 7; c.lineTo(px, py); }
  c.strokeStyle = "#fff7b0"; c.lineWidth = 14; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
  c.strokeStyle = "#fff"; c.lineWidth = 5; c.stroke();
}
export function star5(c: C, x: number, y: number, r: number, col: string, rot = 0) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + (i * Math.PI) / 5 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
}
export function dust(c: C, x: number, y: number, age: number, s = 1, col = "rgba(232,214,180,0.85)") {
  if (age < 0 || age > 0.7) return;
  const u = age / 0.7;
  c.save(); c.globalAlpha = (1 - u) * 0.9; c.fillStyle = col;
  for (let i = 0; i < 4; i++) { const sd = i < 2 ? -1 : 1; circ(c, x + sd * (10 + u * 46 * (1 + (i % 2) * 0.5)) * s, y - 8 - u * 26 * s * (i % 2 ? 1 : 0.6), (10 + u * 14) * s, col); }
  c.restore();
}
export function impactStar(c: C, x: number, y: number, age: number, r = 90) {
  if (age < 0 || age > 0.35) return;
  const u = age / 0.35; const rr = r * (0.5 + u);
  c.save(); c.globalAlpha = 1 - u * 0.6; star5(c, x, y, rr, "#ffe14a", u); c.restore();
  c.strokeStyle = "#fff"; c.lineWidth = 6; c.globalAlpha = 1 - u;
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + 0.3; c.beginPath(); c.moveTo(x + Math.cos(a) * rr * 0.9, y + Math.sin(a) * rr * 0.9); c.lineTo(x + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr * 1.5); c.stroke(); }
  c.globalAlpha = 1;
}
export function bubble(c: C, x: number, y: number, w: number, h: number, text: string, grow: number, tailX = 0) {
  if (grow <= 0) return;
  c.save(); c.translate(x, y); c.scale(grow, grow);
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, h / 2); c.moveTo(tailX - 14, h / 2 - 2); c.lineTo(tailX + 6, h / 2 + 30); c.lineTo(tailX + 16, h / 2 - 2);
  c.fillStyle = "#fff"; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
  c.fillStyle = INK; c.font = `800 ${Math.round(h * 0.5)}px "Noto Sans Bengali","Hind Siliguri","Nirmala UI",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 0, 2);
  c.restore();
}
/** ballistic motion with floor bounces: returns y offset (positive down) from start y given initial vy (up negative) */
export function bounceY(tt: number, y0: number, vy: number, floor: number, g = 2400, e = 0.42) {
  if (tt < 0) return y0;
  let y = y0, v = vy, t = tt;
  for (let i = 0; i < 6; i++) {
    const disc = v * v + 2 * g * (floor - y);
    const tf = (-v + Math.sqrt(Math.max(0, disc))) / g;
    if (t < tf) return y + v * t + 0.5 * g * t * t;
    t -= tf; y = floor; v = -Math.sqrt(Math.max(0, disc)) * e; if (Math.abs(v) < 60) return floor;
  }
  return floor;
}
export function slide(t: number, a: number, b: number, d: number) { return smooth((t - a) / d) * (b - a) + a; }
export { clamp, lerp };
