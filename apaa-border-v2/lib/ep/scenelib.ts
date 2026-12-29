import { cel, capsule, ell, rrect, poly, contactShadow, castShadow, Ctx, INK, isSil } from "./draw";
import { clamp, frac, hash, lerp, mix, rgba, shadeOf, wob } from "./math";
import { Design, Mods } from "./designs";
import { drawCharacter, Pose, solve, toWorld } from "./rig";
import { FaceState } from "./face";

export interface Env {
  shot?: string;
  ctx: Ctx;
  t: number; // global time
  lt: number; // time since shot start
  W: number;
  H: number;
}

export interface ActorOpts {
  ground: number;
  mods?: Mods;
  seed?: number;
  wind?: number;
  cast?: boolean; // sun cast shadow
  castH?: number;
  noContact?: boolean;
}

/** draws character with contact shadows under each foot + hair/cloth secondary motion from motion history */
export function actor(
  ctx: Ctx,
  d: Design,
  poseAt: (t: number) => Pose,
  face: FaceState,
  t: number,
  o: ActorOpts
) {
  const p = poseAt(t);
  const p0 = poseAt(t - 0.055);
  const p1 = poseAt(t - 0.11);
  const lagW = {
    x: (p0.hx - p.hx) * 1.9 + (p1.hx - p.hx) * 0.6 + (o.wind ?? 0),
    y: (p0.hy - p.hy) * 1.2,
  };
  const lag = { x: (lagW.x * p.facing) / d.sc, y: lagW.y / d.sc };
  if (!o.noContact) {
    const J = solve(d, p);
    for (const a of [J.anN, J.anF]) {
      const w = toWorld(d, p, a);
      const foot = w.y + 17 * d.sc;
      const h = Math.max(0, o.ground - foot);
      const k = 1 - clamp(h / 70);
      contactShadow(ctx, w.x + 4 * d.sc * p.facing, o.ground + 2, 34 * d.sc * (0.6 + 0.4 * k), 0.12 + 0.3 * k);
    }
    if (o.cast) castShadow(ctx, p.hx, o.ground + 2, 40 * d.sc, (o.castH ?? 520) * d.sc, 0.2);
  }
  drawCharacter(ctx, d, p, face, { t, lag, mods: o.mods, seed: o.seed });
  return p;
}

export function drawFan(ctx: Ctx, x: number, y: number, t: number, size = 130, speed = 12, wobble = 1, color = "#d9d3c4", rod = y) {
  const ang = t * speed;
  const wb = Math.sin(t * 3.1) * 0.04 * wobble;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wb);
  // rod
  ctx.fillStyle = "#555";
  ctx.fillRect(-4, -rod, 8, rod);
  ctx.save();
  ctx.scale(1, 0.26);
  for (let g = 3; g >= 0; g--) {
    const a = ang - g * 0.16;
    ctx.globalAlpha = g === 0 ? 1 : 0.14;
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(a + (i * Math.PI * 2) / 3);
      cel(ctx, (c) => {
        c.moveTo(16, -10);
        c.lineTo(size, -16);
        c.quadraticCurveTo(size + 18, 0, size, 16);
        c.lineTo(16, 10);
        c.closePath();
      }, color, shadeOf(color, 0.3), g === 0 ? 7 : 0, 10);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  cel(ctx, (c) => ell(c, 0, 0, 24, 14), "#bbb4a2", "#8a8474", 4, 6);
  ctx.restore();
}

export function drawClouds(ctx: Ctx, t: number, W: number, y: number, speed: number, n: number, color: string, seed = 1, scale = 1) {
  for (let i = 0; i < n; i++) {
    const w = (140 + hash(i + seed) * 140) * scale;
    const x = ((hash(i * 7 + seed) * (W + 500) + t * speed * (0.7 + hash(i + 3) * 0.6)) % (W + 500)) - 250;
    const yy = y + hash(i * 3 + seed) * 120 * scale;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, yy, w, w * 0.28, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.35, yy - w * 0.16, w * 0.45, w * 0.26, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.25, yy - w * 0.22, w * 0.5, w * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** birds fly with wing flaps; `scatter` time makes them burst upward when startled */
export function drawBirds(ctx: Ctx, t: number, W: number, y: number, n: number, speed: number, scatter = -1, scale = 1) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4 * scale;
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const per = (W + 300) / speed;
    let x = ((t + hash(i) * per) % per) * speed - 150;
    let yy = y + hash(i * 5) * 140 + Math.sin(t * 0.8 + i) * 14;
    if (scatter >= 0 && t > scatter) {
      const q = t - scatter;
      yy -= q * q * 120 + q * 160;
      x += q * (80 + hash(i) * 100) * (i % 2 ? 1 : -1);
    }
    const flap = Math.sin(t * (11 + hash(i) * 4) + i * 2) * 11 * scale;
    ctx.beginPath();
    ctx.moveTo(x - 18 * scale, yy - flap * 0.8);
    ctx.quadraticCurveTo(x - 8 * scale, yy - flap - 4, x, yy);
    ctx.quadraticCurveTo(x + 8 * scale, yy - flap - 4, x + 18 * scale, yy - flap * 0.8);
    ctx.stroke();
  }
}

/** rain falls at a wind-set angle; splash rings appear where drops land */
export function drawRain(ctx: Ctx, t: number, x0: number, y0: number, w: number, h: number, wind: number, density = 60, splashY: number | null = null, color = "rgba(190,220,255,0.65)") {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  const sp = 900;
  for (let i = 0; i < density; i++) {
    const ph = frac(t * (sp / h) * (0.8 + hash(i) * 0.4) + hash(i * 13));
    const x = x0 + hash(i * 3.3) * (w + 200) - 100 + ph * h * wind;
    const y = y0 + ph * (h + 40) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + wind * 18, y + 18);
    ctx.stroke();
    if (splashY !== null && ph > 0.92) {
      const r = (ph - 0.92) * 220;
      ctx.beginPath();
      ctx.ellipse(x, splashY + hash(i) * 20, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawSteam(ctx: Ctx, x: number, y: number, t: number, wind = 0, n = 6, size = 1, color = "rgba(255,255,255,0.7)") {
  for (let i = 0; i < n; i++) {
    const ph = frac(t * 0.55 + i / n);
    const px = x + Math.sin(ph * 6 + i * 2) * 10 * size + wind * ph * 40;
    const py = y - ph * 90 * size;
    ctx.fillStyle = color.replace(/[\d.]+\)$/, (1 - ph) * 0.65 + ")");
    ctx.beginPath();
    ctx.ellipse(px, py, (6 + ph * 14) * size, (8 + ph * 12) * size, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTree(ctx: Ctx, x: number, baseY: number, h: number, t: number, seed: number, wind = 1, leaf = "#4c9a4a", leafS = "#2f6e3b") {
  const sway = Math.sin(t * 1.4 + seed) * 6 * wind + wob(t * 0.7, seed) * 4 * wind;
  cel(ctx, (c) => {
    c.moveTo(x - 14, baseY);
    c.quadraticCurveTo(x - 8, baseY - h * 0.5, x - 6 + sway * 0.5, baseY - h * 0.8);
    c.lineTo(x + 6 + sway * 0.5, baseY - h * 0.8);
    c.quadraticCurveTo(x + 8, baseY - h * 0.5, x + 14, baseY);
    c.closePath();
  }, "#7a5236", "#563723", 4, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + seed;
    const lx = x + sway + Math.cos(a) * h * 0.2 + Math.sin(t * 1.9 + i + seed) * 5 * wind;
    const ly = baseY - h * 0.88 + Math.sin(a) * h * 0.1;
    cel(ctx, (c) => ell(c, lx, ly, h * 0.28, h * 0.22), leaf, leafS, 4, 14);
  }
  cel(ctx, (c) => ell(c, x + sway * 1.2, baseY - h * 0.98, h * 0.3, h * 0.24), leaf, leafS, 4, 14);
}

/** cloth flag: wave travels along, pinned at the pole */
export function drawFlag(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, color: string, wind = 1, stripe?: string, text?: string) {
  const n = 12;
  const pts: number[][] = [];
  const pts2: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const q = i / n;
    const dy = Math.sin(t * 5 * wind - q * 5) * 9 * q * wind;
    const dx = (i / n) * w * (1 - 0.06 * Math.abs(Math.sin(t * 5 * wind - q * 5)));
    pts.push([x + dx, y + dy]);
    pts2.push([x + dx, y + h + dy]);
  }
  cel(ctx, (c) => poly(c, [...pts, ...pts2.reverse()]), color, shadeOf(color, 0.3), 4, 10);
  if (stripe) {
    ctx.save();
    ctx.beginPath();
    poly(ctx, [...pts, ...pts.map((p) => [p[0], p[1] + h]).reverse()]);
    ctx.clip();
    ctx.fillStyle = stripe;
    ctx.fillRect(x, y + h * 0.4, w + 20, h * 0.2);
    ctx.restore();
  }
  void text;
}

export function drawWheel(ctx: Ctx, x: number, y: number, r: number, rot: number, tire = "#2a2630") {
  cel(ctx, (c) => ell(c, x, y, r, r), tire, null, 5, 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = "#cfcfd8";
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.82, 0);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** reference ground-contact ellipse for objects (vehicles, furniture) */
export const contact = contactShadow;

/** subtle full-frame colour grade (mood) */
export function grade(ctx: Ctx, W: number, H: number, color: string, a: number) {
  ctx.fillStyle = rgba(color, a);
  ctx.fillRect(0, 0, W, H);
}

export function lightning(t: number, t0: number) {
  if (t0 < 0 || t < t0) return 0;
  const q = t - t0;
  const a = q < 0.05 ? 1 : q < 0.12 ? 0.2 : q < 0.2 ? 0.9 : Math.exp(-(q - 0.2) * 7);
  return clamp(a);
}

export { capsule, ell, rrect, poly, cel, mix, lerp, isSil };

/** world point -> character root-local coords (for IK reaching) */
export function toLocal(d: Design, p: Pose, w: { x: number; y: number }) {
  return { x: (w.x - p.hx) / (d.sc * p.facing), y: (w.y - p.hy) / d.sc };
}

export function drawCat(ctx: Ctx, x: number, y: number, t: number, lookX = 0, color = "#8a8f9c") {
  ctx.save();
  ctx.translate(x, y);
  const tail = Math.sin(t * 2.6) * 0.6;
  cel(ctx, (c) => {
    c.moveTo(26, -6);
    c.quadraticCurveTo(76, -10 + tail * 20, 66 + tail * 24, -72);
    c.lineTo(52 + tail * 22, -72);
    c.quadraticCurveTo(54, -32, 22, -24);
    c.closePath();
  }, color, shadeOf(color, 0.3), 4, 8);
  cel(ctx, (c) => ell(c, 0, -30, 40, 30), color, shadeOf(color, 0.3), 5, 10);
  const hx = -16 + lookX * 6;
  const bob = Math.sin(t * 5) * 2;
  cel(ctx, (c) => ell(c, hx, -68 + bob, 28, 24), color, shadeOf(color, 0.3), 5, 8);
  for (const s of [-1, 1])
    cel(ctx, (c) => poly(c, [[hx + s * 8, -82 + bob], [hx + s * 24, -102 + bob + (Math.sin(t * 9) > 0.96 ? 6 : 0)], [hx + s * 22, -78 + bob]]), color, shadeOf(color, 0.3), 4, 4);
  const bl = frac(t * 0.37) > 0.95 ? 0.2 : 1;
  ctx.fillStyle = "#fff";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(hx + s * 10, -70 + bob, 7, 7 * bl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(hx + s * 10 + lookX * 3, -70 + bob, 3, 6 * bl, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
  }
  ctx.restore();
}
