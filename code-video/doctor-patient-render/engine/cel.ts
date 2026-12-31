// Cel-shading toolkit: flat fill + ONE hard-edged form shadow (cast away from the scene light)
// + deep occlusion tone + thin warm SSS edge + tinted outlines (never pure black).
import { V, norm } from "./math";

export type Ctx = CanvasRenderingContext2D;
export type PathFn = (c: Ctx) => void;

/** The scene's ONE declared key light (unit vector pointing TOWARD the light). Sun, camera-left, high. */
export const ENV = {
  light: norm({ x: -0.8, y: -0.6 }) as V,
  warm: "#ffb35a",
};

// ---------- colour helpers ----------
const cache = new Map<string, string>();
function parse(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}
export function mix(a: string, b: string, k: number): string {
  const key = a + b + k.toFixed(3);
  const hit = cache.get(key);
  if (hit) return hit;
  const A = parse(a);
  const B = parse(b);
  const o = A.map((v, i) => Math.round(v + (B[i] - v) * k));
  const r = "#" + o.map((v) => v.toString(16).padStart(2, "0")).join("");
  if (cache.size > 6000) cache.clear();
  cache.set(key, r);
  return r;
}
export const rgba = (hex: string, a: number) => {
  const [r, g, b] = parse(hex);
  return `rgba(${r},${g},${b},${a})`;
};
/** dark saturated version of a colour for outlines (never pure black) */
export const ink = (hex: string, k = 0.72) => mix(hex, "#2a1230", k);

// ---------- path builders ----------
export const circle = (x: number, y: number, r: number): PathFn => (c) => {
  c.moveTo(x + r, y);
  c.arc(x, y, r, 0, Math.PI * 2);
};
export const ellipse = (x: number, y: number, rx: number, ry: number, rot = 0): PathFn => (c) => {
  c.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
};
/** tapered capsule between two world points (a limb segment) */
export const capsule = (a: V, b: V, ra: number, rb: number): PathFn => (c) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const ang = Math.atan2(dy, dx);
  const phi = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  c.moveTo(a.x + Math.cos(ang + phi) * ra, a.y + Math.sin(ang + phi) * ra);
  c.arc(a.x, a.y, ra, ang + phi, ang - phi + Math.PI * 2, false);
  c.arc(b.x, b.y, rb, ang - phi, ang + phi, false);
  c.closePath();
};
/** smooth closed blob through points (quadratic midpoints) */
export const blob = (pts: V[]): PathFn => (c) => {
  const n = pts.length;
  const m0 = { x: (pts[n - 1].x + pts[0].x) / 2, y: (pts[n - 1].y + pts[0].y) / 2 };
  c.moveTo(m0.x, m0.y);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    c.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
  }
  c.closePath();
};
export const poly = (pts: V[]): PathFn => (c) => {
  c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
  c.closePath();
};
export const rrect = (x: number, y: number, w: number, h: number, r: number): PathFn => (c) => {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};

export interface ShapeStyle {
  fill: string;
  shade?: string; // hard form shadow
  deep?: string; // deep occlusion colour (used with deepPath)
  deepPath?: PathFn;
  outline?: string | null;
  lw?: number;
  shift?: number; // how far the lit area is pushed toward light (shadow size)
  sss?: string; // thin warm line at the light/shadow border
  rim?: string; // rim light on the light side
  rule?: CanvasFillRule;
  details?: (c: Ctx) => void; // clipped details
  alpha?: number;
}

const BIG = 9000;
export function shape(c: Ctx, path: PathFn, s: ShapeStyle) {
  const L = ENV.light;
  const rule = s.rule ?? "nonzero";
  if (s.alpha !== undefined) {
    c.save();
    c.globalAlpha = s.alpha;
  }
  c.beginPath();
  path(c);
  c.fillStyle = s.fill;
  c.fill(rule);
  if (s.shade || s.details || s.deepPath || s.rim) {
    c.save();
    c.beginPath();
    path(c);
    c.clip(rule);
    if (s.shade) {
      const sh = s.shift ?? 6;
      c.beginPath();
      c.rect(-BIG, -BIG, BIG * 2, BIG * 2);
      c.save();
      c.translate(L.x * sh, L.y * sh);
      path(c);
      c.restore();
      c.fillStyle = s.shade;
      c.fill("evenodd");
      if (s.sss) {
        c.beginPath();
        c.save();
        c.translate(L.x * sh, L.y * sh);
        path(c);
        c.restore();
        c.strokeStyle = s.sss;
        c.lineWidth = 1.3;
        c.stroke();
      }
    }
    if (s.rim) {
      c.beginPath();
      c.rect(-BIG, -BIG, BIG * 2, BIG * 2);
      c.save();
      c.translate(-L.x * 2.2, -L.y * 2.2);
      path(c);
      c.restore();
      c.fillStyle = s.rim;
      c.fill("evenodd");
    }
    if (s.deepPath) {
      c.beginPath();
      s.deepPath(c);
      c.fillStyle = s.deep ?? s.shade ?? "#000";
      c.fill();
    }
    if (s.details) s.details(c);
    c.restore();
  }
  if (s.outline !== null && s.outline !== undefined) {
    c.beginPath();
    path(c);
    c.strokeStyle = s.outline;
    c.lineWidth = s.lw ?? 2.4;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.stroke();
  }
  if (s.alpha !== undefined) c.restore();
}

export function line(c: Ctx, pts: V[], color: string, w: number, cap: CanvasLineCap = "round") {
  c.beginPath();
  c.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 3) c.quadraticCurveTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y);
  else for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = cap;
  c.lineJoin = "round";
  c.stroke();
}
