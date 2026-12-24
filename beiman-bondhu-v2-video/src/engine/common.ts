// Shared camera, lighting presets, text + particle helpers.
import { Ctx, H, W, clamp, fract, rnd, rgba } from "./util";
import { Look } from "./types";

export interface Cam {
  x: number;
  y: number;
  zoom: number;
}

export const FONT = '"Baloo Da 2","Noto Sans Bengali","Hind Siliguri","Nirmala UI",sans-serif';

// ONE declared light per scene — direction, colour temperature and shadow length are fixed for the scene.
export const LOOK_STREET: Look = { lx: -0.72, ly: -0.69, tint: "#ffb15e", tintAmt: 0.16, shade: "#5a3b86", shadeAmt: 0.5, ink: "#1a1022", shadowCol: "#8c7392", shadowK: 0.85, contact: "#2a1530" };
export const LOOK_DESERT: Look = { lx: -0.8, ly: -0.6, tint: "#ff8a3d", tintAmt: 0.2, shade: "#7a2f66", shadeAmt: 0.5, ink: "#1d0f1c", shadowCol: "#a85d45", shadowK: 1.05, contact: "#4a1a22" };
export const LOOK_REST: Look = { lx: -0.62, ly: -0.78, tint: "#ffd9a0", tintAmt: 0.12, shade: "#5a4a7a", shadeAmt: 0.45, ink: "#1a1022", shadowCol: "#8a7a78", shadowK: 0.45, contact: "#2a1a1a" };
export const LOOK_VOID: Look = { lx: -0.5, ly: -0.85, tint: "#ff3b2a", tintAmt: 0.22, shade: "#2a0a2e", shadeAmt: 0.6, ink: "#0e0610", shadowCol: "#2a0c20", shadowK: 0.3, contact: "#0e0610" };

export function setCam(c: Ctx, S: number, cam: Cam, px = 1, py = 1) {
  const z = cam.zoom;
  c.setTransform(S * z, 0, 0, S * z, S * (W / 2 - cam.x * px * z), S * (H * 0.5 - cam.y * py * z));
}
export const screenSpace = (c: Ctx, S: number) => c.setTransform(S, 0, 0, S, 0, 0);

export function shakeAt(t: number, amp: number) {
  if (amp <= 0) return { x: 0, y: 0 };
  const k = Math.floor(t * 24);
  return { x: (rnd(k * 1.37) - 0.5) * amp, y: (rnd(k * 2.11 + 4) - 0.5) * amp };
}

export function txt(c: Ctx, s: string, x: number, y: number, size: number, col: string, o?: { stroke?: string; sw?: number; align?: CanvasTextAlign; weight?: string; rot?: number }) {
  c.save();
  c.translate(x, y);
  if (o?.rot) c.rotate(o.rot);
  c.font = `${o?.weight ?? "800"} ${size}px ${FONT}`;
  c.textAlign = o?.align ?? "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  if (o?.stroke) {
    c.strokeStyle = o.stroke;
    c.lineWidth = o.sw ?? size * 0.16;
    c.strokeText(s, 0, 0);
  }
  c.fillStyle = col;
  c.fillText(s, 0, 0);
  c.restore();
}

/** Wrap a world position around the camera so looping traffic / crowds always exist near the view. */
export function wrapX(raw: number, camX: number, span: number) {
  let m = (raw - camX + span / 2) % span;
  if (m < 0) m += span;
  return camX + m - span / 2;
}

export function cloud(c: Ctx, x: number, y: number, s: number, top: string, bottom: string) {
  const blobs = [[0, 0, 60], [70, -18, 76], [150, 0, 64], [60, 20, 56], [110, 18, 52]];
  c.fillStyle = bottom;
  for (const [bx, by, r] of blobs) {
    c.beginPath();
    c.arc(x + bx * s, y + by * s + 10 * s, r * s, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = top;
  for (const [bx, by, r] of blobs) {
    c.beginPath();
    c.arc(x + bx * s - 6 * s, y + by * s - 4 * s, r * s * 0.92, 0, Math.PI * 2);
    c.fill();
  }
}

export function bird(c: Ctx, x: number, y: number, s: number, ph: number, col: string) {
  const f = Math.sin(ph) * 0.7;
  c.strokeStyle = col;
  c.lineWidth = 3.4 * s;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x - 16 * s, y - 8 * s * f - 2);
  c.quadraticCurveTo(x - 7 * s, y - 12 * s * f - 6 * s, x, y);
  c.quadraticCurveTo(x + 7 * s, y - 12 * s * f - 6 * s, x + 16 * s, y - 8 * s * f - 2);
  c.stroke();
}

/** Cel flame (flat shapes) */
export function flame(c: Ctx, x: number, y: number, s: number, t: number, seed = 0) {
  const w = Math.sin(t * 11 + seed * 3) * 0.12;
  const layers: [string, number][] = [["#d9261c", 1], ["#ff7a1a", 0.78], ["#ffd23a", 0.5], ["#fff6c0", 0.24]];
  for (const [col, k] of layers) {
    c.beginPath();
    const h = 90 * s * k * (1 + 0.12 * Math.sin(t * 15 + seed));
    const wd = 34 * s * k;
    c.moveTo(x - wd, y);
    c.bezierCurveTo(x - wd * 1.2, y - h * 0.4, x - wd * 0.3 + w * h * 0.5, y - h * 0.6, x + w * h, y - h);
    c.bezierCurveTo(x + wd * 0.5 + w * h * 0.5, y - h * 0.55, x + wd * 1.2, y - h * 0.35, x + wd, y);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
}

/** deterministic particle position helper: returns 0..1 life and a seed */
export function life(t: number, period: number, off: number) {
  return fract(t / period + off);
}

export function dim(c: Ctx, col: string, a: number) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = rgba(col, clamp(a));
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
}
