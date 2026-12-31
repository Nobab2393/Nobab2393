// Low-level cel-shading helpers: one hard-edged shadow shape per surface + bold outlines.
import { C } from './util';

export type Ctx = CanvasRenderingContext2D;
export interface Light { x: number; y: number }

/** ONE declared key light for the whole film: upper-left (window / neon sign), travelling to lower-right. */
export const KEY_LIGHT: Light = (() => {
  const x = 0.66, y = 0.55, l = Math.hypot(x, y);
  return { x: x / l, y: y / l };
})();

export const PAL = {
  ink: '#241519',
  skin: '#CF9462', skinSh: '#A96F46', blush: '#EE7A6E',
  hair: '#33283B', hairSh: '#1B1323',
  hoodie: '#F4B233', hoodieSh: '#CD8A17', hoodieDk: '#B3770F', cuff: '#E69B1F',
  jeans: '#406098', jeansSh: '#2D4573', jeansHi: '#6683BD',
  shoe: '#F7F3EA', shoeSh: '#CBC3B3', sole: '#E2483D',
  teeth: '#FFF8EA', mouthIn: '#5A1F28', tongue: '#E8707F',
  sclera: '#FFFFFF', scleraSh: '#CFD6EC', iris: '#5B361E', irisSh: '#3A2012', pupil: '#120a09',
  chain: '#DDE3EE', pendant: '#FFD54A',
};

export function cel(
  ctx: Ctx,
  path: (dx: number, dy: number) => void,
  fill: string,
  shade: string | null,
  L: Light,
  off: number,
  ol: number,
  ink: string = C(PAL.ink),
) {
  ctx.beginPath();
  path(0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  if (shade && off > 0) {
    ctx.save();
    ctx.beginPath();
    path(0, 0);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(-4000, -4000, 8000, 8000);
    path(-L.x * off, -L.y * off);
    ctx.fillStyle = shade;
    ctx.fill('evenodd');
    ctx.restore();
  }
  if (ol > 0) {
    ctx.beginPath();
    path(0, 0);
    ctx.lineWidth = ol;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = ink;
    ctx.stroke();
  }
}

export interface Seg { x0: number; y0: number; x1: number; y1: number; w: number }

/** chain of tapered capsules (limbs): outline pass, fill pass, then ONE shadow strip per segment on the side away from the light */
export function limb(ctx: Ctx, segs: Seg[], fill: string, shade: string, L: Light, ol: number, ink: string = C(PAL.ink)) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  for (const s of segs) {
    ctx.lineWidth = s.w + ol * 2;
    ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke();
  }
  ctx.strokeStyle = fill;
  for (const s of segs) {
    ctx.lineWidth = s.w;
    ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke();
  }
  ctx.strokeStyle = shade;
  for (const s of segs) {
    const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
    const len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    const d = nx * L.x + ny * L.y; // >0 : this normal faces away from the light
    const k = Math.max(-1, Math.min(1, d * 2.2));
    const sw = s.w * 0.4;
    const o = (s.w / 2 - sw / 2) * k;
    ctx.lineWidth = sw;
    ctx.beginPath();
    ctx.moveTo(s.x0 + nx * o, s.y0 + ny * o);
    ctx.lineTo(s.x1 + nx * o, s.y1 + ny * o);
    ctx.stroke();
  }
}

export function ellipsePath(cx: number, cy: number, rx: number, ry: number, rot = 0) {
  return (dx: number, dy: number, ctx: Ctx) => {
    ctx.moveTo(cx + dx + rx * Math.cos(rot), cy + dy + rx * Math.sin(rot));
    ctx.ellipse(cx + dx, cy + dy, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, Math.PI * 2);
  };
}

export function poly(ctx: Ctx, pts: number[], dx = 0, dy = 0, close = true) {
  ctx.moveTo(pts[0] + dx, pts[1] + dy);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] + dx, pts[i + 1] + dy);
  if (close) ctx.closePath();
}

export function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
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
