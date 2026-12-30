import { OUT, LIGHT } from "./rig";
import { clamp, hash, frac } from "./math";

export type C2 = CanvasRenderingContext2D;
export const FONT = '"Noto Sans Bengali","Hind Siliguri","Nirmala UI","Vrinda",sans-serif';

export const rr = (ctx: C2, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

/** flat fill + hard outline */
export function shape(ctx: C2, fill: string, ol = 4, stroke = OUT) {
  ctx.fillStyle = fill;
  ctx.fill();
  if (ol > 0) {
    ctx.lineWidth = ol;
    ctx.strokeStyle = stroke;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

/** rectangle with a hard cel shadow strip on the side away from the light */
export function celRect(ctx: C2, x: number, y: number, w: number, h: number, fill: string, shade: string, ol = 4, r = 0, side = 0.2) {
  rr(ctx, x, y, w, h, r);
  shape(ctx, fill, ol);
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = shade;
  // light comes from the upper-left -> shadow on the right + bottom
  ctx.fillRect(x + w * (1 - side), y, w * side + 2, h);
  ctx.restore();
  rr(ctx, x, y, w, h, r);
  if (ol > 0) {
    ctx.lineWidth = ol;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }
}

export function circle(ctx: C2, x: number, y: number, r: number, fill: string, ol = 4) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  shape(ctx, fill, ol);
}

export function cloud(ctx: C2, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const blobs: [number, number, number][] = [[-70, 10, 42], [-24, -14, 56], [32, -6, 48], [78, 14, 36]];
  ctx.fillStyle = "#bfe0f2";
  ctx.beginPath();
  for (const [bx, by, br] of blobs) {
    ctx.moveTo(bx + br, by + 8);
    ctx.arc(bx, by + 8, br, 0, Math.PI * 2);
  }
  ctx.rect(-112, 26, 224, 28);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (const [bx, by, br] of blobs) {
    ctx.moveTo(bx + br, by);
    ctx.arc(bx, by, br, 0, Math.PI * 2);
  }
  ctx.rect(-112, 14, 224, 22);
  ctx.fill();
  ctx.restore();
}

export function star(ctx: C2, x: number, y: number, r1: number, r2: number, n: number, rotA: number, fill: string, ol = 4) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = rotA + (i * Math.PI) / n;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  shape(ctx, fill, ol);
}

export function wind(t: number) {
  return 0.55 + 0.35 * Math.sin(t * 0.43) + 0.2 * Math.sin(t * 1.27 + 1.3);
}

/** projectile with bounce + roll-out, returns world pos (ground y = gy) */
export function ballistic(t: number, t0: number, x0: number, y0: number, vx: number, vy: number, e = 0.42, gy = 0, g = 2400) {
  let dt = t - t0;
  if (dt < 0) return { x: x0, y: y0, rest: false, v: 0 };
  let x = x0;
  let y = y0;
  let vyy = vy;
  let v = vx;
  for (let i = 0; i < 7; i++) {
    const disc = vyy * vyy + 2 * g * (gy - y);
    const tf = (-vyy + Math.sqrt(Math.max(0, disc))) / g;
    if (dt < tf) {
      return { x: x + v * dt, y: y + vyy * dt + 0.5 * g * dt * dt, rest: false, v };
    }
    x += v * tf;
    y = gy;
    vyy = -(vyy + g * tf) * e;
    dt -= tf;
    v *= 0.9;
    if (Math.abs(vyy) < 90) break;
  }
  // rolling to rest
  const k = 2.6;
  return { x: x + (v * (1 - Math.exp(-k * dt))) / k, y: gy, rest: true, v: v * Math.exp(-k * dt) };
}

export function momoDraw(ctx: C2, x: number, y: number, r: number, rotA: number, bite = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotA);
  ctx.beginPath();
  ctx.moveTo(-r, 4);
  ctx.bezierCurveTo(-r, -r * 1.2, r, -r * 1.2, r, 4);
  ctx.quadraticCurveTo(0, r * 0.65, -r, 4);
  ctx.closePath();
  shape(ctx, "#fff4de", 3.5);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#e6cfa6";
  ctx.beginPath();
  ctx.ellipse(r * 0.5, r * 0.3, r * 0.9, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff4de";
  ctx.beginPath();
  ctx.ellipse(-r * 0.1, -r * 0.1, r * 0.8, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 2.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.28, -r * 0.62 + Math.abs(i) * r * 0.1);
    ctx.lineTo(i * r * 0.12, -r * 0.05);
    ctx.stroke();
  }
  if (bite > 0) {
    ctx.fillStyle = "#ffd88a";
    ctx.beginPath();
    ctx.arc(r * 0.95, -r * 0.1, r * 0.42 * bite, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function plateDraw(ctx: C2, x: number, y: number, rot: number, momos: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, 48, 11, 0, 0, Math.PI * 2);
  shape(ctx, "#fdfdfd", 3.5);
  ctx.beginPath();
  ctx.ellipse(0, -1, 36, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#dbe6ef";
  ctx.fill();
  for (let i = 0; i < momos; i++) momoDraw(ctx, -22 + i * 15, -11 - (i % 2) * 6, 11, 0.1 * i, 0);
  // chutney
  ctx.fillStyle = "#e0402b";
  ctx.beginPath();
  ctx.ellipse(34, -3, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  void t;
  ctx.restore();
}

/** limp hair strand with pendulum motion */
export function hairStrand(ctx: C2, x: number, y: number, t: number, len = 110, sway = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#16111c";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const n = 14;
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    ctx.lineTo(Math.sin(t * 3.1 - k * 2.2) * 14 * k * sway + Math.sin(k * 7 + t) * 3, k * len);
  }
  ctx.stroke();
  ctx.restore();
}

export function speedLines(ctx: C2, W: number, H: number, t: number, dirSign: number, strength: number) {
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * strength})`;
  ctx.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const y = hash(i * 3.1) * H;
    const len = 160 + hash(i * 7.7) * 420;
    const sp = 2800 + hash(i * 1.9) * 2400;
    const x = frac(hash(i * 5.3) - dirSign * t * sp / (W + 700)) * (W + 700) - 350;
    ctx.lineWidth = 3 + hash(i * 2.3) * 6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * dirSign * -1 * -1, y);
    ctx.stroke();
  }
  ctx.restore();
}

export const L = LIGHT;
export { clamp };
