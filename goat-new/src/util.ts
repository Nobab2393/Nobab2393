export type Ctx = CanvasRenderingContext2D;
export type V2 = [number, number];

export const INK = "#1b1424";
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
/** progress of t between a and b (0..1) */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const frac = (x: number) => x - Math.floor(x);
/** damped oscillation (pendulum / bell / door settle) */
export const damped = (t: number, freq: number, decay: number) => (t < 0 ? 0 : Math.exp(-decay * t) * Math.sin(freq * t));

function hexToRgb(h: string): [number, number, number] {
  let s = h.replace("#", "");
  if (s.length === 3) s = s.split("").map((x) => x + x).join("");
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const cache = new Map<string, string>();
/** cel shadow colour: darker with a slight cool hue shift */
export function shade(hex: string, k = 0.74): string {
  const key = hex + k;
  const hit = cache.get(key);
  if (hit) return hit;
  const [r, g, b] = hexToRgb(hex);
  const out = toHex(r * k * 0.96, g * k * 0.98, b * k * 1.04 + 6);
  cache.set(key, out);
  return out;
}
export function tint(hex: string, k = 1.15): string {
  const [r, g, b] = hexToRgb(hex);
  return toHex(r * k + 8, g * k + 8, b * k + 6);
}
export function mix(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return toHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}

/** two-bone IK. returns joint (elbow/knee) position */
export function ik(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, bend: number): { j: V2; e: V2 } {
  let dx = tx - ax;
  let dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const maxD = l1 + l2 - 0.01;
  if (d > maxD) {
    dx = (dx / d) * maxD;
    dy = (dy / d) * maxD;
    d = maxD;
  }
  if (d < 0.5) d = 0.5;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / d;
  const uy = dy / d;
  const jx = ax + ux * a + -uy * h * bend;
  const jy = ay + uy * a + ux * h * bend;
  return { j: [jx, jy], e: [ax + dx, ay + dy] };
}

/** cel fill: flat fill + ONE hard-edged shadow crescent on the side facing away from the light + ink outline.
 *  path() must only add sub-paths (no beginPath). L = vector pointing TOWARD the light (local space). */
export function cel(c: Ctx, path: (c: Ctx) => void, fill: string, shadow: string | null, L: V2, k = 3, ol = 0.9, outline = true) {
  c.beginPath();
  path(c);
  c.fillStyle = fill;
  c.fill();
  if (shadow) {
    c.save();
    c.beginPath();
    path(c);
    c.clip();
    c.beginPath();
    c.rect(-6000, -6000, 12000, 12000);
    c.save();
    c.translate(L[0] * k, L[1] * k);
    path(c);
    c.restore();
    c.fillStyle = shadow;
    c.fill("evenodd");
    c.restore();
  }
  if (outline) {
    c.beginPath();
    path(c);
    c.lineWidth = ol;
    c.strokeStyle = INK;
    c.lineJoin = "round";
    c.stroke();
  }
}

export function limb(c: Ctx, a: V2, b: V2, w: number, col: string, sh: string | null, L: V2, ol = 0.9) {
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.strokeStyle = INK;
  c.lineWidth = w + ol * 2;
  c.stroke();
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
  if (sh) {
    c.save();
    c.translate(-L[0] * w * 0.25, -L[1] * w * 0.25);
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.strokeStyle = sh;
    c.lineWidth = w * 0.5;
    c.stroke();
    c.restore();
  }
}

export function ell(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2);
}

export function rr(c: Ctx, x: number, y: number, w: number, h: number, r = 4) {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.moveTo(x + rad, y);
  c.lineTo(x + w - rad, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rad);
  c.lineTo(x + w, y + h - rad);
  c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  c.lineTo(x + rad, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rad);
  c.lineTo(x, y + rad);
  c.quadraticCurveTo(x, y, x + rad, y);
  c.closePath();
}

/** fill + outline a path in one go */
export function flat(c: Ctx, path: (c: Ctx) => void, fill: string, ol = 4, stroke = INK) {
  c.beginPath();
  path(c);
  c.fillStyle = fill;
  c.fill();
  if (ol > 0) {
    c.lineWidth = ol;
    c.strokeStyle = stroke;
    c.lineJoin = "round";
    c.stroke();
  }
}

export function wrapText(c: Ctx, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (c.measureText(test.replace(/\*/g, "")).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}
