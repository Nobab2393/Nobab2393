// Shared math + cel-shading helpers
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sm = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 2.2);
export const backOut = (t: number) => {
  t = clamp(t);
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const fract = (x: number) => x - Math.floor(x);
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const OUT = '#15203b';

export function rgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, t: number): string {
  const A = rgb(a), B = rgb(b);
  const r = Math.round(lerp(A[0], B[0], t)), g = Math.round(lerp(A[1], B[1], t)), bl = Math.round(lerp(A[2], B[2], t));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}

// ---------- one scene light (screen-space direction pointing TOWARD the light)
export const LIGHT = { x: -0.5, y: -0.86, tint: '#ffffff', tintA: 0 };
export function setLight(x: number, y: number, tint = '#ffffff', tintA = 0) {
  const l = Math.hypot(x, y) || 1;
  LIGHT.x = x / l; LIGHT.y = y / l; LIGHT.tint = tint; LIGHT.tintA = tintA;
}
export function localDir(ctx: CanvasRenderingContext2D, lx = LIGHT.x, ly = LIGHT.y) {
  const m = ctx.getTransform();
  const det = m.a * m.d - m.b * m.c || 1;
  const x = (m.d * lx - m.c * ly) / det, y = (-m.b * lx + m.a * ly) / det;
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}

// ---------- paths
export function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
export function capsulePath(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, r1: number, r2: number) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.arc(x1, y1, r1, a + Math.PI / 2, a + Math.PI * 1.5);
  ctx.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
}

/** Cel fill: flat base colour + ONE hard-edged shadow shape from the scene light. */
export function cel(
  ctx: CanvasRenderingContext2D, path: () => void, base: string, shade: string,
  amt: number, line: string | null = OUT, lw = 4,
) {
  ctx.save();
  ctx.beginPath(); path(); ctx.fillStyle = shade; ctx.fill();
  if (base !== shade && amt > 0) {
    ctx.save();
    ctx.clip();
    const d = localDir(ctx);
    ctx.translate(d.x * amt, d.y * amt);
    ctx.beginPath(); path(); ctx.fillStyle = base; ctx.fill();
    ctx.restore();
  } else if (base !== shade) {
    ctx.beginPath(); path(); ctx.fillStyle = base; ctx.fill();
  }
  if (line) {
    ctx.beginPath(); path();
    ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.restore();
}
export function outlineOnly(ctx: CanvasRenderingContext2D, path: () => void, lw = 4, line = OUT) {
  ctx.beginPath(); path(); ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
}
export function flat(ctx: CanvasRenderingContext2D, path: () => void, fill: string, line: string | null = OUT, lw = 4) {
  ctx.beginPath(); path(); ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
export function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, line: string | null = OUT, lw = 3) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); }
}
export function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, line: string | null = null, lw = 3, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); }
}
export function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, col: string, lw: number) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
}
export function contactShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a: number) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(0.5, ry), 0, 0, TAU);
  ctx.fillStyle = `rgba(12,20,45,${clamp(a, 0, 0.9)})`; ctx.fill();
}

/** Bangla numerals */
export const bn = (n: number | string) => String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]);

/** Spring helper */
export class Spring {
  x = 0; v = 0;
  step(target: number, k: number, c: number, dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.008)); const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = -k * (this.x - target) - c * this.v;
      this.v += a * h; this.x += this.v * h;
    }
    return this.x;
  }
}
