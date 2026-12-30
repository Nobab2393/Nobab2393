// Shared world helpers: view/camera, parallax, text, effects, actor wrapper.
import { CharDef, Env, Pose, Wear, drawActor } from "./rig";
import { FaceKey, blinkAt, faceAt, lipAt, LipTrack } from "./face";
import { Ctx, OL, TAU, V2, clamp, frac, hash, lerp, noise, rrPath, smooth } from "./util";

export const W = 1080;
export const H = 1920;
export const FONT = "'Noto Sans Bengali','Hind Siliguri','Kalpurush','Nirmala UI','Vrinda',sans-serif";

export interface Cam {
  x: number;
  y: number;
  z: number;
  shake?: number;
}
export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}
export const FULL: View = { x: 0, y: 0, w: W, h: H };

/** set up clip + camera transform for a viewport. Call ctx.restore() after drawing. */
export function beginView(ctx: Ctx, v: View, cam: Cam, t: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(v.x, v.y, v.w, v.h);
  ctx.clip();
  const sh = cam.shake || 0;
  const ox = sh ? noise(t * 38, 1) * sh : 0;
  const oy = sh ? noise(t * 41, 2) * sh : 0;
  ctx.translate(v.x + v.w / 2 + ox, v.y + v.h / 2 + oy);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
}

/** parallax layer: p=1 moves with the action layer, p<1 slower (far), p>1 faster (foreground) */
export function layer(ctx: Ctx, cam: Cam, p: number, fn: () => void, py = 1) {
  ctx.save();
  ctx.translate(cam.x * (1 - p), cam.y * (1 - py));
  fn();
  ctx.restore();
}

export function txt(
  ctx: Ctx, s: string, x: number, y: number, size: number, color: string, weight = 700,
  align: CanvasTextAlign = "center", stroke?: string, sw = 0
) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  if (stroke && sw) {
    ctx.lineJoin = "round";
    ctx.strokeStyle = stroke;
    ctx.lineWidth = sw;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ------------------------------------------------------------------
// actor wrapper: blink + lip sync + expression track in one call
// ------------------------------------------------------------------
export function act(
  ctx: Ctx, def: CharDef, pose: Pose, track: FaceKey[], t: number, lip: LipTrack | null, wear: Wear,
  env: Env, extraBlinks: number[] = [], lookDrift = 1
) {
  const f = { ...faceAt(track, t) };
  // alive eyes: tiny saccades
  f.lookX += noise(t * 1.3 + def.seed, def.seed) * 0.12 * lookDrift;
  f.lookY += noise(t * 1.1 + def.seed * 2, def.seed) * 0.08 * lookDrift;
  const blink = blinkAt(t, def.seed, extraBlinks);
  const { vis, speaking } = lipAt(lip, t);
  drawActor(ctx, def, pose, f, blink, speaking ? vis : null, wear, env);
}

export function envFor(light: V2, t: number, wind = 0, tint?: Env["tint"], low = false, groundY?: number): Env {
  return { light, t, wind, tint, low, groundY };
}

// ------------------------------------------------------------------
// effects
// ------------------------------------------------------------------
export function impactStar(ctx: Ctx, x: number, y: number, r: number, rot = 0, color = "#ffe14a") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  const n = 9;
  for (let i = 0; i < n * 2; i++) {
    const rr = i % 2 === 0 ? r : r * 0.46;
    const a = (i / (n * 2)) * TAU;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.beginPath();
  const m = 7;
  for (let i = 0; i < m * 2; i++) {
    const rr = i % 2 === 0 ? r * 0.55 : r * 0.28;
    const a = (i / (m * 2)) * TAU + 0.3;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = "#fff6c8";
  ctx.fill();
  ctx.restore();
}

export function speedLines(ctx: Ctx, x: number, y: number, dir: number, t: number, n = 9, len = 220, col = "rgba(255,255,255,0.8)") {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const h = hash(i * 3.3 + Math.floor(t * 20));
    const yy = y + (i - n / 2) * 34 + h * 12;
    const l = len * (0.5 + h * 0.6);
    const xx = x + dir * (h * 120);
    ctx.lineWidth = 3 + h * 4;
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx + dir * l, yy);
    ctx.stroke();
  }
  ctx.restore();
}

/** dust puff: expanding ring of flat circles. u = seconds since impact */
export function dustBurst(ctx: Ctx, x: number, y: number, u: number, size = 1, col = "rgba(214,196,160,0.85)", dirs = [-1, 1]) {
  if (u < 0 || u > 1.1) return;
  const k = u / 1.1;
  for (const d of dirs) {
    for (let i = 0; i < 4; i++) {
      const r = (14 + i * 6) * size * (0.5 + k);
      const px = x + d * (20 + i * 18 + k * 90) * size;
      const py = y - (6 + i * 5) * size - Math.sin(k * Math.PI) * 24 * size;
      ctx.fillStyle = col.replace("0.85", String(0.85 * (1 - k)));
      ctx.beginPath();
      ctx.arc(px, py, r, 0, TAU);
      ctx.fill();
    }
  }
}

/** rain with consistent wind angle; splashes are drawn by the caller on surfaces */
export function rainStreaks(ctx: Ctx, x0: number, y0: number, w: number, h: number, t: number, wind: number, density = 90, col = "rgba(200,225,255,0.55)", speed = 1500, len = 38) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  const slant = wind * 0.28;
  ctx.beginPath();
  for (let i = 0; i < density; i++) {
    const sp = speed * (0.8 + hash(i * 1.7) * 0.5);
    const px = x0 + hash(i * 5.3) * (w + 200);
    const py = y0 + ((hash(i * 9.1) * 3000 + t * sp) % (h + 120)) - 60;
    const sx = px - (py - y0) * slant * 0;
    ctx.moveTo(sx, py);
    ctx.lineTo(sx + slant * len, py + len);
  }
  ctx.stroke();
  ctx.restore();
}

export function cloud(ctx: Ctx, x: number, y: number, s: number, col: string, shade: string) {
  const parts: Array<[number, number, number]> = [[0, 0, 60], [55, -18, 50], [105, 2, 56], [50, 18, 62], [-40, 18, 40], [140, 20, 38]];
  ctx.fillStyle = shade;
  for (const [px, py, r] of parts) {
    ctx.beginPath();
    ctx.arc(x + px * s, y + py * s + 10 * s, r * s, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = col;
  for (const [px, py, r] of parts) {
    ctx.beginPath();
    ctx.arc(x + px * s, y + py * s, r * s, 0, TAU);
    ctx.fill();
  }
}

export function bird(ctx: Ctx, x: number, y: number, s: number, t: number, col = "#1a1024") {
  const f = Math.sin(t * 14 + x * 0.1) * 0.8;
  ctx.strokeStyle = col;
  ctx.lineWidth = 4 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y - 10 * s * f);
  ctx.quadraticCurveTo(x - 10 * s, y - 14 * s * f - 4 * s, x, y);
  ctx.quadraticCurveTo(x + 10 * s, y - 14 * s * f - 4 * s, x + 22 * s, y - 10 * s * f);
  ctx.stroke();
}

export function glowBands(ctx: Ctx, x: number, y: number, r: number, col: string, a: number) {
  // cel-banded glow: three flat translucent rings
  for (let i = 3; i >= 1; i--) {
    ctx.fillStyle = col.replace("A", String(a * (0.16 + (3 - i) * 0.1)));
    ctx.beginPath();
    ctx.arc(x, y, r * (0.45 + i * 0.28), 0, TAU);
    ctx.fill();
  }
}

export function likeIcon(ctx: Ctx, x: number, y: number, s: number, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#2f7df6";
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  rrPath(ctx, -12, -2, 8, 14, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-3, 11);
  ctx.lineTo(-3, -1);
  ctx.lineTo(3, -12);
  ctx.quadraticCurveTo(10, -12, 7, -3);
  ctx.lineTo(14, -3);
  ctx.quadraticCurveTo(17, -2, 15, 3);
  ctx.lineTo(13, 10);
  ctx.quadraticCurveTo(12, 12, 9, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function skull(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#f6f4ee";
  ctx.strokeStyle = OL;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-30, 8);
  ctx.bezierCurveTo(-46, -50, 46, -50, 30, 8);
  ctx.lineTo(18, 14);
  ctx.lineTo(18, 30);
  ctx.lineTo(-18, 30);
  ctx.lineTo(-18, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = OL;
  ctx.beginPath();
  ctx.ellipse(-13, -2, 9, 11, 0, 0, TAU);
  ctx.ellipse(13, -2, 9, 11, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(-4, 16);
  ctx.lineTo(4, 16);
  ctx.closePath();
  ctx.fill();
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 8, 20);
    ctx.lineTo(i * 8, 30);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------
// subtitles: thick white letters, dark outline, key words yellow
// ------------------------------------------------------------------
export function subtitle(ctx: Ctx, text: string, cx: number, cy: number, maxW = 960, size = 62) {
  const parts: Array<{ w: string; key: boolean }> = [];
  let key = false;
  for (const tok of text.split(/(\*)/)) {
    if (tok === "*") key = !key;
    else if (tok) for (const w of tok.split(/(\s+)/)) if (w) parts.push({ w, key });
  }
  ctx.font = `900 ${size}px ${FONT}`;
  // wrap to lines
  const lines: Array<Array<{ w: string; key: boolean; wd: number }>> = [[]];
  let cur = 0;
  for (const p of parts) {
    const wd = ctx.measureText(p.w).width;
    if (cur + wd > maxW && !/^\s+$/.test(p.w) && lines[lines.length - 1].length) {
      lines.push([]);
      cur = 0;
    }
    if (lines[lines.length - 1].length === 0 && /^\s+$/.test(p.w)) continue;
    lines[lines.length - 1].push({ ...p, wd });
    cur += wd;
  }
  const lh = size * 1.28;
  const y0 = cy - ((lines.length - 1) * lh) / 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  lines.forEach((ln, i) => {
    const total = ln.reduce((a, b) => a + b.wd, 0);
    let x = cx - total / 2;
    for (const p of ln) {
      ctx.lineWidth = size * 0.2;
      ctx.strokeStyle = "#140c1c";
      ctx.strokeText(p.w, x, y0 + i * lh);
      ctx.fillStyle = p.key ? "#ffd92e" : "#ffffff";
      ctx.fillText(p.w, x, y0 + i * lh);
      x += p.wd;
    }
  });
}

export { clamp, frac, lerp, smooth };
export type { Pose };
