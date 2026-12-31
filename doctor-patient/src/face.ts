import { Ctx, Pt, PI, RAD, clamp, lerp, cel, pal, smooth, smoothPath, ell, line, curve, fillPath, poly, capsule, hash } from './gfx';

// ───────────────────────── FACE PARAMETERS ─────────────────────────
export interface Face {
  lidL: number; lidR: number; squint: number; happy: number;
  bLy: number; bRy: number; bLa: number; bRa: number;
  pupil: number; mw: number; mo: number; mcl: number; mcr: number; mr: number;
  teeth: number; tongue: number; mpress: number; moff: number; mquiv: number; jaw: number;
  blush: number; red: number; pale: number; nose: number; flare: number; worry: number;
  vein: number; sweat: number; tear: number; gx: number; gy: number;
}
export const FACE_KEYS = [
  'lidL', 'lidR', 'squint', 'happy', 'bLy', 'bRy', 'bLa', 'bRa', 'pupil', 'mw', 'mo', 'mcl', 'mcr', 'mr',
  'teeth', 'tongue', 'mpress', 'moff', 'mquiv', 'jaw', 'blush', 'red', 'pale', 'nose', 'flare', 'worry',
  'vein', 'sweat', 'tear', 'gx', 'gy',
] as (keyof Face)[];

export const NEUTRAL: Face = {
  lidL: 1, lidR: 1, squint: 0, happy: 0, bLy: 0, bRy: 0, bLa: 0, bRa: 0, pupil: 1, mw: 1, mo: 0, mcl: 0.08, mcr: 0.08,
  mr: 0, teeth: 0, tongue: 0, mpress: 0, moff: 0, mquiv: 0, jaw: 0, blush: 0, red: 0, pale: 0, nose: 0, flare: 0,
  worry: 0, vein: 0, sweat: 0, tear: 0, gx: 0, gy: 0,
};

// Each emotion = delta from NEUTRAL at intensity 1.0. Whole face acts together (eyes, brows, mouth corners, cheeks, nose, forehead).
export const EMO: Record<string, Partial<Face>> = {
  normal: {},
  happy: { happy: 0.55, squint: 0.3, bLy: 0.35, bRy: 0.3, mcl: 0.85, mcr: 0.85, mw: 1.15, mo: 0.12, teeth: 0.55, blush: 0.2, pupil: 0.15 },
  laugh: { happy: 1, squint: 0.5, bLy: 0.55, bRy: 0.5, mcl: 1, mcr: 1, mw: 1.35, mo: 0.9, teeth: 1, tongue: 0.7, blush: 0.3, tear: 0.3, mquiv: 0.15 },
  love: { lidL: -0.22, lidR: -0.22, happy: 0.25, bLa: 0.5, bRa: 0.5, bLy: 0.2, bRy: 0.2, mcl: 0.55, mcr: 0.55, blush: 0.85, pupil: 0.25 },
  sad: { lidL: -0.3, lidR: -0.3, bLa: 1, bRa: 1, bLy: -0.1, bRy: -0.1, mcl: -0.9, mcr: -0.9, mw: -0.15, gy: 0.55, tear: 0.4, mquiv: 0.4, pupil: -0.05 },
  cry: { lidL: -0.55, lidR: -0.55, squint: 0.4, bLa: 1.1, bRa: 1.1, bLy: 0.1, bRy: 0.1, mcl: -1.1, mcr: -1.1, mo: 0.75, mw: 0.1, teeth: 0.3, tear: 1, mquiv: 0.9, blush: 0.35, gy: 0.4 },
  angry: { lidL: -0.22, lidR: -0.22, squint: 0.35, bLa: -1, bRa: -1, bLy: -0.5, bRy: -0.5, mcl: -0.6, mcr: -0.6, mpress: 0.8, flare: 0.7, red: 0.35, worry: 0.5 },
  furious: { lidL: -0.3, lidR: -0.3, squint: 0.45, bLa: -1.35, bRa: -1.35, bLy: -0.85, bRy: -0.85, mcl: -0.7, mcr: -0.7, mo: 0.8, mw: 0.25, teeth: 1, flare: 1, red: 0.95, vein: 1, worry: 0.9, pupil: -0.3, nose: 0.5 },
  scared: { lidL: 0.35, lidR: 0.35, bLy: 0.8, bRy: 0.8, bLa: 0.8, bRa: 0.8, pupil: -0.35, mo: 0.32, mw: -0.2, mcl: -0.3, mcr: -0.3, mquiv: 0.7, pale: 0.6, sweat: 0.8, teeth: 0.3 },
  terrified: { lidL: 0.55, lidR: 0.55, bLy: 1.2, bRy: 1.2, bLa: 1, bRa: 1, pupil: -0.55, mo: 1, mw: 0, mcl: -0.4, mcr: -0.4, teeth: 0.6, tongue: 0.5, mquiv: 1, pale: 1, sweat: 1, jaw: 0.5 },
  shocked: { lidL: 0.5, lidR: 0.5, bLy: 1.2, bRy: 1.2, bLa: 0.2, bRa: 0.2, pupil: -0.4, mo: 0.7, mr: 0.45, mw: -0.2, mcl: -0.08, mcr: -0.08, jaw: 0.4, pale: 0.15 },
  disgust: { lidL: -0.3, lidR: -0.3, squint: 0.5, bLa: -0.6, bRa: -0.4, bLy: -0.2, bRy: -0.2, nose: 1, mcl: -0.9, mcr: -0.6, mo: 0.2, teeth: 0.5, mw: -0.1, pale: 0.25 },
  contempt: { lidL: -0.35, lidR: -0.2, bLy: 0.7, bRy: -0.2, bRa: -0.3, mcl: -0.4, mcr: 0.9, moff: 0.45, gx: 0.7, squint: 0.2 },
  ashamed: { lidL: -0.35, lidR: -0.35, bLa: 0.9, bRa: 0.9, mcl: -0.5, mcr: -0.5, mw: -0.3, gy: 0.85, gx: -0.4, blush: 0.9, mquiv: 0.2 },
  greedy: { lidL: -0.15, lidR: -0.15, squint: 0.3, bLa: -0.6, bRa: -0.4, bLy: 0.3, bRy: 0.3, mcl: 1, mcr: 1, mw: 0.3, mo: 0.2, teeth: 1, pupil: 0.25 },
  confused: { lidL: 0, lidR: -0.2, bLy: 0.75, bRy: -0.3, bLa: 0.4, bRa: -0.3, mcl: -0.1, mcr: -0.35, mw: -0.3, moff: -0.4, gx: 0.45, gy: -0.55, worry: 0.3 },
  determined: { lidL: -0.15, lidR: -0.15, bLa: -0.7, bRa: -0.7, bLy: -0.35, bRy: -0.35, mpress: 1, mcl: -0.25, mcr: -0.25, flare: 0.3 },
  pain: { lidL: -0.75, lidR: -0.75, squint: 0.7, bLa: 0.5, bRa: 0.5, bLy: -0.3, bRy: -0.3, mo: 0.5, teeth: 1, mw: 0.2, worry: 1, sweat: 0.7, mcl: -0.6, mcr: -0.6, red: 0.3 },
  bored: { lidL: -0.5, lidR: -0.5, bLy: -0.35, bRy: -0.35, mcl: -0.25, mcr: -0.25, mw: -0.15, gy: 0.2 },
  sleepy: { lidL: -0.65, lidR: -0.65, bLy: -0.2, bRy: -0.2, mcl: -0.1, mcr: -0.1, mo: 0.1 },
  suspicious: { lidL: -0.4, lidR: -0.4, squint: 0.3, bLy: 0.5, bRy: -0.3, bRa: -0.5, bLa: -0.1, mpress: 0.3, mcl: -0.2, mcr: 0.2, gx: 0.85, moff: 0.3 },
  polite: { happy: 0.2, squint: 0.15, bLy: 0.2, bRy: 0.15, mcl: 0.5, mcr: 0.5, mw: 0.05 },
  smirk: { lidL: -0.2, lidR: -0.2, bLy: 0.5, bRy: -0.1, mcl: -0.1, mcr: 0.95, moff: 0.5, squint: 0.2 },
  worried: { lidL: 0.05, lidR: 0.05, bLa: 1, bRa: 1, bLy: 0.3, bRy: 0.3, mcl: -0.4, mcr: -0.4, mpress: 0.5, worry: 0.8, mw: -0.15 },
  annoyed: { lidL: -0.28, lidR: -0.28, bLa: -0.6, bRa: -0.4, bLy: -0.3, bRy: -0.2, mcl: -0.4, mcr: -0.3, mpress: 0.6, flare: 0.3, red: 0.15 },
  hurt: { lidL: -0.15, lidR: -0.15, bLa: 1, bRa: 1, bLy: 0.2, bRy: 0.2, mcl: -0.6, mcr: -0.6, mquiv: 0.5, tear: 0.5, gy: 0.3 },
  deadpan: { lidL: -0.4, lidR: -0.4, bLy: -0.25, bRy: -0.25, mcl: -0.1, mcr: -0.1, mpress: 0.3 },
  awe: { lidL: 0.3, lidR: 0.3, bLy: 1, bRy: 1, pupil: 0.3, mo: 0.5, mr: 0.4, mw: -0.1, jaw: 0.3, blush: 0.2 },
  proud: { lidL: -0.2, lidR: -0.2, happy: 0.3, bLy: 0.3, bRy: 0.25, mcl: 0.7, mcr: 0.7, blush: 0.3, gy: -0.2 },
  innocent: { lidL: 0.15, lidR: 0.15, bLy: 0.35, bRy: 0.3, bLa: 0.5, bRa: 0.4, pupil: 0.2, mcl: 0.4, mcr: 0.4, blush: 0.1 },
  dread: { lidL: 0.25, lidR: 0.25, bLy: 0.6, bRy: 0.6, bLa: 0.9, bRa: 0.9, pupil: -0.25, mpress: 0.4, mcl: -0.5, mcr: -0.5, sweat: 0.5, pale: 0.3 },
  thinking: { lidL: -0.2, lidR: -0.2, bLy: 0.45, bRy: -0.15, mpress: 0.2, mcl: -0.15, mcr: -0.3, moff: -0.35, gx: 0.3, gy: -0.7, mw: -0.25 },
};
export const EMO_NAMES = Object.keys(EMO);

const specCache = new Map<string, Face>();
/** "sad:.5 polite:.3" → mixed face. Layered emotions (smile with wet eyes etc.). */
export function parseExpr(spec: string): Face {
  const hit = specCache.get(spec);
  if (hit) return hit;
  const f: Face = { ...NEUTRAL };
  for (const part of spec.split(/\s+/)) {
    if (!part) continue;
    const [name, w] = part.split(':');
    const k = w === undefined ? 1 : parseFloat(w);
    const e = EMO[name];
    if (!e) continue;
    for (const key of Object.keys(e) as (keyof Face)[]) f[key] += (e[key] as number) * k;
  }
  specCache.set(spec, f);
  return f;
}
export function lerpFace(a: Face, b: Face, t: number): Face {
  const o = { ...a };
  for (const k of FACE_KEYS) o[k] = lerp(a[k], b[k], t);
  return o;
}

// ───────────────────────── VISEMES (lip sync shapes) ─────────────────────────
export interface Vis { mo: number; mw: number; mr: number; teeth: number; tongue: number; mpress: number }
export const VIS: Record<string, Vis> = {
  X: { mo: 0, mw: 0, mr: 0, teeth: 0, tongue: 0, mpress: 0 },
  AA: { mo: 0.95, mw: 0.05, mr: 0, teeth: 0.55, tongue: 0.35, mpress: 0 },
  E: { mo: 0.55, mw: 0.2, mr: 0, teeth: 0.7, tongue: 0.2, mpress: 0 },
  EE: { mo: 0.3, mw: 0.5, mr: 0, teeth: 1, tongue: 0, mpress: 0 },
  O: { mo: 0.65, mw: -0.38, mr: 0.85, teeth: 0.15, tongue: 0.2, mpress: 0 },
  OO: { mo: 0.35, mw: -0.55, mr: 1, teeth: 0, tongue: 0, mpress: 0 },
  M: { mo: 0, mw: -0.05, mr: 0, teeth: 0, tongue: 0, mpress: 1 },
  T: { mo: 0.28, mw: 0.05, mr: 0, teeth: 0.8, tongue: 0.3, mpress: 0 },
  K: { mo: 0.4, mw: -0.05, mr: 0, teeth: 0.35, tongue: 0.5, mpress: 0 },
  S: { mo: 0.12, mw: 0.35, mr: 0, teeth: 1, tongue: 0, mpress: 0 },
  F: { mo: 0.15, mw: 0.2, mr: 0, teeth: 0.9, tongue: 0, mpress: 0 },
  A: { mo: 0.45, mw: 0, mr: 0, teeth: 0.3, tongue: 0.2, mpress: 0 },
};
/** Merge a speech viseme into the emotional face: corners / cheeks / brows keep the emotion, the mouth opening follows the words. */
export function speakFace(base: Face, v: Vis, amp: number): Face {
  const f = { ...base };
  f.mo = v.mo * amp + base.mo * 0.35;
  f.mw = base.mw + v.mw;
  f.mr = v.mr;
  f.teeth = Math.max(v.teeth * amp * 0.9, base.teeth * 0.8);
  f.tongue = v.tongue * amp;
  f.mpress = v.mpress > 0 ? v.mpress : base.mpress * 0.25;
  f.jaw = base.jaw + v.mo * amp * 0.18;
  return f;
}

// ───────────────────────── LOOK (per character head design) ─────────────────────────
export interface Look {
  R: number; skin: string; hair: string; hairStyle: 'doc' | 'pat'; iris: string; browC: string;
  stache: string; beard?: string; glasses?: boolean; eyeRx: number; eyeRy: number; lip: string;
  age: number; earS: number; sclera: string;
}

export interface HeadState {
  face: Face; yaw: number; pitch: number; t: number; back?: boolean; hairSw: number; hairLift: number; tearFall?: boolean;
}

function facePts(R: number, yaw: number, jd: number, pitch: number): Pt[] {
  const nb = Math.max(0, yaw - 0.6) * R * 0.55;
  const sh = yaw * R * 0.1;
  const k = 1.1;
  const p = pitch * R * 0.05;
  return [
    [sh * 0.5, -R * 1.02 * k + p],
    [R * 0.7 * k, -R * 0.82 * k],
    [R * 0.98 * k, -R * 0.28 * k],
    [R * 0.98 * k + nb, R * 0.2 * k],
    [R * 0.74 * k + sh, R * 0.78 * k + jd * 0.6],
    [R * 0.1 + sh, R * 1.03 * k + jd],
    [-R * 0.56 * k + sh * 0.4, R * 0.84 * k + jd * 0.6],
    [-R * 0.99 * k, R * 0.2 * k],
    [-R * 0.99 * k, -R * 0.3 * k],
    [-R * 0.7 * k, -R * 0.82 * k],
  ];
}

// ───────────────────────── EYE ─────────────────────────
interface EyeO {
  cx: number; cy: number; rx: number; ry: number; lid: number; squint: number; happy: number; tilt: number; side: number;
  gx: number; gy: number; pupil: number; iris: string; sclera: string; skin: string; tear: number; lash: string; t: number;
}
function drawEye(ctx: Ctx, o: EyeO) {
  const wide = Math.max(0, o.lid - 1);
  const ry0 = o.ry * (1 + wide * 0.55);
  const rx0 = o.rx * (1 + wide * 0.18);
  const cover = (1 - Math.min(o.lid, 1)) * ry0 * 1.75;
  const lowCover = o.squint * ry0 * 0.55;
  const N = 14;
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const u = -1 + (2 * i) / N;
    const inner = -o.side * u;
    const e = Math.sqrt(Math.max(0, 1 - u * u)) * ry0;
    const slant = -o.tilt * ry0 * 0.62 * inner;
    const x = o.cx + u * rx0;
    let ty = Math.max(o.cy - e, o.cy - ry0 + cover + slant);
    let by = Math.min(o.cy + e, o.cy + ry0 - lowCover - o.happy * ry0 * 1.75 * (1 - u * u * 0.55));
    if (by < ty) {
      const m = (by + ty) / 2;
      ty = m;
      by = m;
    }
    top.push([x, ty]);
    bot.push([x, by]);
  }
  let maxH = 0;
  for (let i = 0; i <= N; i++) maxH = Math.max(maxH, bot[i][1] - top[i][1]);
  const lashW = 4.6;
  if (maxH < 2.2) {
    // closed eye: ‿ (sleep/blink) or ^ (joy)
    const dir = o.happy > 0.45 ? -1 : 1;
    const yy = o.cy + (dir > 0 ? ry0 * 0.15 : ry0 * 0.35);
    ctx.beginPath();
    ctx.moveTo(o.cx - rx0, yy - dir * ry0 * 0.1 + (o.side * o.tilt * -4));
    ctx.quadraticCurveTo(o.cx, yy + dir * ry0 * 0.55, o.cx + rx0, yy - dir * ry0 * 0.1 + o.side * o.tilt * 4);
    ctx.strokeStyle = o.lash;
    ctx.lineWidth = lashW;
    ctx.lineCap = 'round';
    ctx.stroke();
    return;
  }
  const ap = (c: Ctx) => {
    c.moveTo(top[0][0], top[0][1]);
    for (let i = 1; i <= N; i++) c.lineTo(top[i][0], top[i][1]);
    for (let i = N; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]);
    c.closePath();
  };
  ctx.save();
  ctx.beginPath();
  ap(ctx);
  ctx.clip();
  ctx.fillStyle = o.sclera;
  ctx.fillRect(o.cx - rx0 - 2, o.cy - ry0 - 2, rx0 * 2 + 4, ry0 * 2 + 4);
  // iris + pupil
  const ir = Math.min(rx0 * 0.86, ry0 * 0.92) * (0.92 + 0.12 * Math.min(o.pupil, 1.5));
  const ix = o.cx + clamp(o.gx, -1.2, 1.2) * (rx0 - ir * 0.7);
  const iy = o.cy + clamp(o.gy, -1.2, 1.2) * ry0 * 0.42;
  const ip = pal(o.iris);
  fillPath(ctx, ell(ix, iy, ir, ir), ip.b);
  ctx.save();
  ctx.beginPath();
  ctx.arc(ix, iy, ir, 0, PI * 2);
  ctx.clip();
  fillPath(ctx, ell(ix + 5, iy + 9, ir * 1.1, ir * 1.0), ip.h); // lit lower crescent (rim bounce)
  fillPath(ctx, ell(ix - 2, iy - 8, ir * 1.05, ir * 0.95), ip.b);
  ctx.restore();
  const pr = ir * clamp(0.5 * o.pupil, 0.22, 0.72);
  fillPath(ctx, ell(ix, iy, pr, pr), '#1a1020');
  // catchlights follow key light (up-left)
  const wet = clamp(o.tear, 0, 1);
  fillPath(ctx, ell(ix - ir * 0.34, iy - ir * 0.36, ir * (0.26 + wet * 0.08), ir * (0.26 + wet * 0.08)), '#ffffff');
  fillPath(ctx, ell(ix + ir * 0.28, iy + ir * 0.3, ir * 0.12, ir * 0.12), 'rgba(255,255,255,0.85)');
  // upper-lid cel shadow
  ctx.fillStyle = 'rgba(70,40,110,0.30)';
  const sh = ry0 * 0.42;
  ctx.beginPath();
  ctx.moveTo(top[0][0], top[0][1] - 1);
  for (let i = 1; i <= N; i++) ctx.lineTo(top[i][0], top[i][1] - 1);
  for (let i = N; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1] + sh);
  ctx.closePath();
  ctx.fill();
  // wet water-line
  if (wet > 0.12) {
    ctx.fillStyle = 'rgba(150,215,255,0.55)';
    ctx.beginPath();
    for (let i = 0; i <= N; i++) ctx.lineTo(bot[i][0], bot[i][1] - ry0 * 0.5 * wet - 1);
    for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1] + 1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // lid lines: thick upper lash line, thin lower lid
  ctx.beginPath();
  ctx.moveTo(top[0][0], top[0][1]);
  for (let i = 1; i <= N; i++) ctx.lineTo(top[i][0], top[i][1]);
  ctx.strokeStyle = o.lash;
  ctx.lineWidth = lashW;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bot[0][0], bot[0][1]);
  for (let i = 1; i <= N; i++) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.strokeStyle = pal(o.skin).o;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBrow(ctx: Ctx, cx: number, by: number, rx: number, ry: number, raise: number, ang: number, side: number, color: string, th: number) {
  const y = by - raise * ry * 0.95;
  const xi = cx - side * rx * 0.85;
  const xo = cx + side * rx * 1.2;
  const yi = y - ang * ry * 0.8;
  const yo = y + ang * ry * 0.35;
  const arch = ry * (0.38 - Math.abs(Math.min(ang, 0)) * 0.22);
  const cxm = (xi + xo) / 2, cym = (yi + yo) / 2 - arch;
  const top: Pt[] = [], bot: Pt[] = [];
  const S = 8;
  for (let i = 0; i <= S; i++) {
    const s = i / S;
    const px = (1 - s) * (1 - s) * xi + 2 * (1 - s) * s * cxm + s * s * xo;
    const py = (1 - s) * (1 - s) * yi + 2 * (1 - s) * s * cym + s * s * yo;
    const w = th * (0.5 + 0.5 * Math.sin(PI * clamp(s * 0.85 + 0.08, 0, 1))) * (1 - 0.35 * s * s);
    top.push([px, py - w / 2]);
    bot.push([px, py + w / 2]);
  }
  ctx.beginPath();
  ctx.moveTo(top[0][0], top[0][1]);
  for (let i = 1; i <= S; i++) ctx.lineTo(top[i][0], top[i][1]);
  for (let i = S; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// ───────────────────────── MOUTH ─────────────────────────
function drawMouth(ctx: Ctx, L: Look, F: Face, cx: number, cy: number, yaw: number, t: number) {
  const R = L.R;
  const W = Math.max(R * 0.16, R * 0.46 * F.mw * (1 - 0.45 * F.mr) * (1 - 0.22 * yaw));
  const q = F.mquiv > 0.02 ? Math.sin(t * 46) * F.mquiv * 2.2 : 0;
  const Hm = R * 0.5 * F.mo + F.jaw * R * 0.12;
  const cl = F.mcl * R * 0.14, cr = F.mcr * R * 0.14;
  const mx = cx + F.moff * R * 0.1;
  const lx = mx - W / 2, rxp = mx + W / 2;
  const ly = cy - cl + q, ry = cy - cr - q;
  const dark = '#2a1020';
  if (Hm < 2.4 && F.mr < 0.2) {
    // closed — lips as expressive line, corner dimples on smile
    const sag = F.mpress > 0.5 ? 0 : (cl + cr) * 0.22;
    const cp: Pt = [mx, cy + sag + (F.mpress > 0.5 ? 0 : 2.5)];
    if (L.beard || F.mcl + F.mcr > 0.5) {
      // lip patch so the mouth reads inside beard / on smile
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo(cp[0], cp[1] - 2, rxp, ry);
      ctx.quadraticCurveTo(cp[0], cp[1] + 11 + F.mcl * 2, lx, ly);
      ctx.fillStyle = L.lip;
      ctx.fill();
    }
    curve(ctx, [lx, ly], cp, [rxp, ry], dark, 3.6 + F.mpress * 1.2);
    if (F.mcl > 0.45) curve(ctx, [lx - 3, ly - 6], [lx - 7, ly - 1], [lx - 2, ly + 5], pal(L.skin).o, 2.2);
    if (F.mcr > 0.45) curve(ctx, [rxp + 3, ry - 6], [rxp + 7, ry - 1], [rxp + 2, ry + 5], pal(L.skin).o, 2.2);
    if (F.teeth > 0.7 && F.mpress > 0.3) {
      // clenched teeth strip
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(lx + 2, ly - 1);
      ctx.quadraticCurveTo(cp[0], cp[1] - 5, rxp - 2, ry - 1);
      ctx.lineTo(rxp - 2, ry + 9);
      ctx.quadraticCurveTo(cp[0], cp[1] + 9, lx + 2, ly + 9);
      ctx.closePath();
      ctx.fillStyle = '#fbf6e8';
      ctx.fill();
      ctx.strokeStyle = dark;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.lineWidth = 1.6;
      for (let i = 1; i < 5; i++) line(ctx, [[lx + (W * i) / 5, cp[1] - 2], [lx + (W * i) / 5, cp[1] + 8]], dark, 1.6);
      ctx.restore();
    }
    return;
  }
  const upC: Pt = [mx, Math.min(ly, ry) - Hm * 0.12 - (F.mcl + F.mcr) * 1.2];
  const loC: Pt = [mx, Math.max(ly, ry) + Hm * 1.38 + F.mr * Hm * 0.3];
  const mouthPath = (c: Ctx) => {
    c.moveTo(lx, ly);
    c.quadraticCurveTo(upC[0], upC[1], rxp, ry);
    c.quadraticCurveTo(loC[0], loC[1], lx, ly);
    c.closePath();
  };
  ctx.save();
  ctx.beginPath();
  mouthPath(ctx);
  ctx.fillStyle = '#5a1a2a';
  ctx.fill();
  ctx.clip();
  // tongue
  if (F.tongue > 0.05 || Hm > R * 0.18) {
    const tw = W * 0.55;
    fillPath(ctx, ell(mx + W * 0.02, cy + Hm * 0.98, tw / 2, Hm * (0.28 + F.tongue * 0.18)), '#e0637a');
  }
  // upper teeth
  if (F.teeth > 0.05) {
    const th = Math.min(Hm * 0.52, R * 0.13) * (0.4 + F.teeth * 0.6) + 2;
    ctx.fillStyle = '#fbf6e8';
    ctx.beginPath();
    ctx.moveTo(lx - 2, Math.min(ly, ry) - 6);
    ctx.lineTo(rxp + 2, Math.min(ly, ry) - 6);
    ctx.lineTo(rxp + 2, Math.max(ly, ry) + th * 0.55 - 2);
    ctx.quadraticCurveTo(mx, Math.max(ly, ry) + th + (cl + cr) * 0.1, lx - 2, Math.max(ly, ry) + th * 0.55 - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(120,90,170,0.22)';
    ctx.fillRect(lx, Math.min(ly, ry) - 4, W, 3);
  }
  ctx.restore();
  ctx.beginPath();
  mouthPath(ctx);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 3.4;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

// ───────────────────────── HEAD ─────────────────────────
export function drawHead(ctx: Ctx, L: Look, h: HeadState) {
  const R = L.R;
  let yaw = h.yaw;
  const F = h.face;
  ctx.save();
  if (yaw < 0) {
    ctx.scale(-1, 1);
    yaw = -yaw;
  }
  yaw = clamp(yaw, 0, 1);
  const sk = pal(L.skin);
  const hairP = pal(L.hair);
  const jd = F.jaw * R * 0.22;
  const pitchY = h.pitch * R * 0.2;
  const fx = yaw * R * 0.4;
  const pts = facePts(R, yaw, jd, h.pitch);
  const facePath = smooth(pts);

  if (h.back) {
    // back of the head: hair mass, ears, nape
    const ears = (sx: number) => cel(ctx, ell(sx * R * 1.0, R * 0.12, R * 0.15, R * 0.24), sk, { line: 2.4 });
    ears(-1);
    ears(1);
    cel(ctx, facePath, hairP, { s2: 16, line: 3 });
    cel(ctx, smooth([[-R * 0.5, R * 0.62], [0, R * 0.78], [R * 0.5, R * 0.62], [0, R * 0.9]]), sk, { line: 0, s2: 6 });
    if (L.hairStyle === 'pat') {
      const sp: Pt[] = [];
      for (let i = 0; i < 7; i++) {
        const a = -PI * 0.95 + (i / 6) * PI * 0.9;
        sp.push([Math.cos(a) * R * 0.95, Math.sin(a) * R * 1.0]);
        sp.push([Math.cos(a + 0.12) * R * (1.28 + 0.1 * Math.sin(i * 3 + h.t * 9) * h.hairLift) + h.hairSw * 40, Math.sin(a + 0.12) * R * 1.3]);
      }
      cel(ctx, (c) => { c.moveTo(sp[0][0], sp[0][1]); for (const p of sp) c.lineTo(p[0], p[1]); c.closePath(); }, hairP, { line: 2.6, s2: 10 });
    }
    ctx.restore();
    return;
  }

  // ── back hair
  if (L.hairStyle === 'doc') {
    cel(ctx, smooth([[-R * 0.98, -R * 0.35], [-R * 1.12, R * 0.15], [-R * 0.9, R * 0.45], [-R * 0.75, R * 0.1]]), hairP, { line: 2.4, s2: 8 });
  }
  // far ear
  if (yaw < 0.55) {
    const ex = R * 0.98 * (1 - yaw * 1.8);
    cel(ctx, ell(ex, R * 0.08 + pitchY * 0.4, R * 0.14 * L.earS, R * 0.24 * L.earS), sk, { line: 2.4, s2: 8, s1: 3 });
  }
  // face
  cel(ctx, facePath, sk, { sss: true, s1: 6, s2: 16, line: 3.2 });
  ctx.save();
  ctx.beginPath();
  facePath(ctx);
  ctx.clip();
  if (F.red > 0.02) {
    ctx.fillStyle = `rgba(232,56,40,${clamp(F.red, 0, 1) * 0.36})`;
    ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
  }
  if (F.pale > 0.02) {
    ctx.fillStyle = `rgba(205,232,205,${clamp(F.pale, 0, 1) * 0.5})`;
    ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
  }
  // hair-cast shadow on forehead (one hard cel shape)
  ctx.fillStyle = 'rgba(74,48,120,0.20)';
  ctx.beginPath();
  ctx.moveTo(-R * 1.2, -R * 0.62);
  ctx.quadraticCurveTo(0, -R * 0.2 + pitchY * 0.5, R * 1.2, -R * 0.55);
  ctx.lineTo(R * 1.2, -R * 1.3);
  ctx.lineTo(-R * 1.2, -R * 1.3);
  ctx.fill();
  // blush
  if (F.blush > 0.03) {
    const a = clamp(F.blush, 0, 1.2) * 0.5;
    fillPath(ctx, ell(fx - R * 0.5, R * 0.34 + pitchY, R * 0.2, R * 0.1), `rgba(255,86,110,${a})`);
    fillPath(ctx, ell(fx + R * 0.48 * (1 - yaw * 0.5), R * 0.34 + pitchY, R * 0.17 * (1 - yaw * 0.5), R * 0.1), `rgba(255,86,110,${a})`);
    if (F.blush > 0.6) for (let i = 0; i < 3; i++) line(ctx, [[fx - R * 0.6 + i * 9, R * 0.3 + pitchY], [fx - R * 0.55 + i * 9, R * 0.4 + pitchY]], 'rgba(220,40,80,0.55)', 2);
  }
  ctx.restore();

  // near ear
  {
    const ex = -R * (1.0 - 0.78 * yaw);
    cel(ctx, ell(ex, R * 0.1 + pitchY * 0.4, R * 0.15 * L.earS, R * 0.25 * L.earS), sk, { line: 2.4, s2: 8, s1: 3 });
    curve(ctx, [ex + 1, R * 0.02], [ex - 4, R * 0.1], [ex + 1, R * 0.2], sk.o, 1.6);
  }

  // ── features
  const eyeY = -R * 0.06 + pitchY;
  const erx = L.eyeRx, ery = L.eyeRy;
  const fEye = { x: fx + R * 0.4 * (1 - 0.35 * yaw), w: 1 - 0.5 * yaw };
  const nEye = { x: fx - R * 0.42 * (1 + 0.1 * yaw), w: 1 };
  const aL = (F.bLa + (F.bLa < 0 ? 0 : 0)) as number;
  const tilt = (a: number) => clamp(a, -1.4, 1.2);
  const lookx = F.gx + yaw * 0.34;
  const eyeCommon = { cy: eyeY, ry: ery, squint: F.squint, happy: clamp(F.happy, 0, 1), gx: lookx, gy: F.gy, pupil: F.pupil, iris: L.iris, sclera: L.sclera, skin: L.skin, tear: F.tear, lash: sk.o, t: h.t };
  // near eye (left on screen) uses "L" params, far eye uses "R"
  drawEye(ctx, { ...eyeCommon, cx: nEye.x, rx: erx * nEye.w, lid: F.lidL, tilt: tilt(aL), side: -1 });
  drawEye(ctx, { ...eyeCommon, cx: fEye.x, rx: erx * fEye.w, lid: F.lidR, tilt: tilt(F.bRa), side: 1 });
  // nose
  {
    const nx = fx + yaw * R * 0.3, ny = R * 0.26 + pitchY;
    const bx = fx + yaw * R * 0.06;
    const nw = F.nose;
    curve(ctx, [bx, R * 0.0 + pitchY], [bx + R * 0.03, ny - R * 0.06], [nx + R * 0.08, ny + R * 0.04], sk.o, 2.8);
    curve(ctx, [nx + R * 0.08, ny + R * 0.04], [nx + R * 0.02, ny + R * 0.14 - nw * 3], [nx - R * 0.1, ny + R * 0.08 - nw * 2], sk.o, 2.8);
    fillPath(ctx, ell(nx + R * 0.045, ny - R * 0.03, R * 0.035, R * 0.05), sk.h);
    if (F.flare > 0.15) {
      const fl = F.flare * 3.5;
      curve(ctx, [nx - R * 0.12, ny + R * 0.08], [nx - R * 0.16 - fl, ny + R * 0.04], [nx - R * 0.1, ny + R * 0.02 - fl * 0.3], sk.o, 2.2);
    }
    if (nw > 0.15) for (let i = 0; i < 3; i++) line(ctx, [[bx - 8 + i * 8, R * 0.06 + pitchY - i], [bx - 4 + i * 8, R * 0.13 + pitchY - i]], sk.o, 2);
  }
  // glasses (before brows so brows ride above)
  if (L.glasses) {
    const gr = erx * 1.62;
    const lens = (cx: number, w: number) => {
      ctx.beginPath();
      ctx.ellipse(cx, eyeY, gr * w, gr * 0.98, 0, 0, PI * 2);
      ctx.fillStyle = 'rgba(190,225,255,0.20)';
      ctx.fill();
      ctx.lineWidth = 4.4;
      ctx.strokeStyle = '#2b2336';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, eyeY, gr * w * 0.78, PI * 1.05, PI * 1.38);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 3.2;
      ctx.stroke();
    };
    lens(nEye.x, 1);
    lens(fEye.x, fEye.w * 0.95 + 0.05);
    curve(ctx, [nEye.x + gr, eyeY - 3], [fx, eyeY - 10], [fEye.x - gr * fEye.w, eyeY - 3], '#2b2336', 3.6);
    line(ctx, [[nEye.x - gr, eyeY - 2], [-R * (1.0 - 0.78 * yaw), eyeY - 6]], '#2b2336', 3.4);
  }
  // brows
  const bth = R * 0.085;
  const browBase = eyeY - ery * 1.72;
  drawBrow(ctx, nEye.x, browBase, erx * nEye.w, ery, F.bLy, F.bLa, -1, L.browC, bth);
  drawBrow(ctx, fEye.x, browBase, erx * fEye.w, ery, F.bRy, F.bRa, 1, L.browC, bth);
  // forehead lines (age + worry/effort)
  {
    const a = clamp(L.age + F.worry * 0.8 + Math.max(F.bLy, F.bRy, 0) * 0.35, 0, 1);
    if (a > 0.08) {
      const n = a > 0.6 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const yy = -R * 0.58 - i * 11 + pitchY * 0.3;
        ctx.globalAlpha = clamp(a * 0.9, 0, 0.75);
        curve(ctx, [fx - R * 0.35, yy + 2], [fx, yy - 6 - F.worry * 3], [fx + R * 0.32 * (1 - yaw * 0.4), yy + 2], sk.o, 2);
        ctx.globalAlpha = 1;
      }
    }
  }
  // mouth
  const mouthY = R * 0.58 + pitchY + F.jaw * R * 0.1;
  const mouthX = fx + yaw * R * 0.1;
  if (L.beard) {
    const bp = pal(L.beard);
    const bpath = smooth([
      [-R * 0.95, R * 0.12], [-R * 0.8, R * 0.62 + jd * 0.5], [-R * 0.4, R * 0.98 + jd], [R * 0.1 + yaw * R * 0.1, R * 1.22 + jd],
      [R * 0.62, R * 0.98 + jd], [R * 0.98 + yaw * 0.05 * R, R * 0.5], [R * 0.92 + yaw * 0.05 * R, R * 0.16],
      [R * 0.55, R * 0.42], [R * 0.2, R * 0.42 + pitchY * 0.2], [-R * 0.1, R * 0.42], [-R * 0.55, R * 0.42], [-R * 0.9, R * 0.3],
    ]);
    ctx.save();
    ctx.beginPath();
    facePath(ctx);
    ctx.clip();
    ctx.translate(0, 0);
    cel(ctx, bpath, bp, { line: 0, s2: 14, s1: 5 });
    ctx.restore();
    // mouth patch + beard edge line
    drawMouth(ctx, L, F, mouthX, mouthY, yaw, h.t);
  } else {
    drawMouth(ctx, L, F, mouthX, mouthY, yaw, h.t);
  }
  // moustache
  {
    const sp = pal(L.stache);
    const my = mouthY - R * 0.17 - Math.max(F.mcl, F.mcr, 0) * 2;
    const w = R * (L.beard ? 0.62 : 0.5);
    const lift = F.nose * 5 + Math.max(0, F.mo) * 2;
    const sx = mouthX;
    const st = smooth([
      [sx - w, my + 9], [sx - w * 0.55, my - 6 - lift], [sx, my - 2 - lift], [sx + w * 0.55 * (1 - yaw * 0.3), my - 6 - lift],
      [sx + w * (1 - yaw * 0.3), my + 9], [sx + w * 0.5, my + 14], [sx, my + 7], [sx - w * 0.5, my + 14],
    ]);
    cel(ctx, st, sp, { line: 2, s2: 6, s1: 2 });
  }
  // dimples / smile lines
  if (F.mcl + F.mcr > 1.0 && !L.beard) {
    curve(ctx, [mouthX - R * 0.36, mouthY - 10], [mouthX - R * 0.46, mouthY + 4], [mouthX - R * 0.34, mouthY + 14], sk.o, 2);
  }
  // ── front hair
  drawFrontHair(ctx, L, h, yaw, fx, pitchY, hairP);
  // temple vein
  if (F.vein > 0.1) {
    const vx = fx + R * 0.62 * (1 - yaw * 0.4), vy = -R * 0.5 + pitchY;
    const s = 9 * F.vein;
    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(0.3);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      curve(ctx, [Math.cos(a) * 3, Math.sin(a) * 3], [Math.cos(a + 0.9) * s * 0.8, Math.sin(a + 0.9) * s * 0.8], [Math.cos(a) * s * 1.5, Math.sin(a) * s * 1.5], '#d02828', 3.6);
    }
    ctx.restore();
  }
  // tears (run down with gravity, drip off chin) + sweat (cartoon flies)
  if (F.tear > 0.55) {
    for (let k = 0; k < 2; k++) {
      const ex = k === 0 ? nEye.x : fEye.x;
      for (let j = 0; j < 2; j++) {
        const ph = ((h.t * 0.9 + j * 0.5 + k * 0.23) % 1);
        const yy = eyeY + ery + ph * ph * R * 1.05 + 6;
        const xx = ex + (k === 0 ? -1 : 1) * (R * 0.04 + ph * 4);
        if (yy < R * 1.15) {
          ctx.fillStyle = 'rgba(120,200,255,0.9)';
          ctx.beginPath();
          ctx.moveTo(xx, yy - 9);
          ctx.quadraticCurveTo(xx + 6, yy + 1, xx, yy + 6);
          ctx.quadraticCurveTo(xx - 6, yy + 1, xx, yy - 9);
          ctx.fill();
          ctx.strokeStyle = 'rgba(40,110,190,0.9)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
    }
  }
  if (F.sweat > 0.25) {
    for (let j = 0; j < 3; j++) {
      const ph = (h.t * 1.3 + j * 0.37) % 1;
      const sx = R * (0.85 + j * 0.12) * (j % 2 ? -1 : 1) + (j % 2 ? -1 : 1) * ph * 14;
      const sy = -R * 0.75 + j * 14 + ph * ph * 60 * F.sweat;
      ctx.globalAlpha = clamp(1.4 - ph, 0, 1) * clamp(F.sweat * 1.2, 0, 1);
      ctx.fillStyle = 'rgba(140,215,255,0.95)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 11);
      ctx.quadraticCurveTo(sx + 8, sy + 2, sx, sy + 8);
      ctx.quadraticCurveTo(sx - 8, sy + 2, sx, sy - 11);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,110,190,0.9)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function drawFrontHair(ctx: Ctx, L: Look, h: HeadState, yaw: number, fx: number, pitchY: number, hp: ReturnType<typeof pal>) {
  const R = L.R;
  const sw = h.hairSw * 30;
  const k = 1.08;
  if (L.hairStyle === 'doc') {
    const sh = yaw * R * 0.12;
    const outer: Pt[] = [[-R * 1.0 * k, -R * 0.2], [-R * 0.97 * k, -R * 0.76], [-R * 0.4, -R * 1.14 * k], [R * 0.4, -R * 1.14 * k], [R * 0.98 * k, -R * 0.74], [R * 1.0 * k, -R * 0.22]];
    const inner: Pt[] = [[R * 0.92 + sh, -R * 0.36], [R * 0.6 + sh, -R * 0.64], [R * 0.28 + sh, -R * 0.52], [-R * 0.1 + sh, -R * 0.74], [-R * 0.55 + sh * 0.5, -R * 0.68], [-R * 0.92, -R * 0.4]];
    const path = (c: Ctx) => {
      c.moveTo(outer[0][0], outer[0][1]);
      c.bezierCurveTo(outer[1][0], outer[1][1], outer[2][0], outer[2][1], outer[3][0] - 10 + sw * 0.2, outer[3][1]);
      c.bezierCurveTo(outer[4][0] - 10, outer[4][1], outer[5][0], outer[5][1] - 10, outer[5][0] - 4, outer[5][1]);
      for (const p of inner) c.lineTo(p[0], p[1] + pitchY * 0.4);
      c.closePath();
    };
    cel(ctx, path, hp, { line: 2.8, s2: 10, s1: 3 });
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(0, -R * 0.1, R * 1.0, PI * 1.12, PI * 1.36);
    ctx.strokeStyle = hp.h;
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.restore();
  } else {
    // messy tuft hair with spikes (secondary motion via hairSw / hairLift)
    const sh = yaw * R * 0.1;
    const base: Pt[] = [];
    const segs = 9;
    for (let i = 0; i <= segs; i++) {
      const a = -PI * 1.02 + (i / segs) * PI * 1.04;
      base.push([Math.cos(a) * R * 1.06, Math.sin(a) * R * 1.06 - R * 0.05]);
    }
    const path = (c: Ctx) => {
      c.moveTo(-R * 1.02, -R * 0.1);
      for (let i = 0; i <= segs; i++) {
        const b = base[i];
        const a = -PI * 1.02 + (i / segs) * PI * 1.04;
        const len = R * (0.34 + 0.16 * Math.sin(i * 2.3 + 1)) * (1 + 0.15 * h.hairLift);
        const tx = Math.cos(a) * (R * 1.06 + len) + sw * (0.4 + i * 0.08) + (i % 2 ? 6 : -5);
        const ty = Math.sin(a) * (R * 1.06 + len) - R * 0.05 + Math.sin(h.t * 3 + i) * 1.5 - h.hairLift * 6;
        const mx = (b[0] + (i < segs ? base[i + 1][0] : b[0])) / 2;
        c.lineTo(b[0] - 5, b[1] + 4);
        if (i > 0 && i < segs) c.lineTo(tx, ty);
        c.lineTo(mx + 5, b[1] + 6);
      }
      c.lineTo(R * 1.04, -R * 0.12);
      // hairline across the forehead (low, messy fringe)
      c.lineTo(R * 0.86 + sh, -R * 0.42);
      c.lineTo(R * 0.6 + sh, -R * 0.56);
      c.lineTo(R * 0.4 + sh, -R * 0.4);
      c.lineTo(R * 0.12 + sh, -R * 0.62);
      c.lineTo(-R * 0.18 + sh, -R * 0.44);
      c.lineTo(-R * 0.45 + sh * 0.5, -R * 0.64);
      c.lineTo(-R * 0.72, -R * 0.42);
      c.lineTo(-R * 0.98, -R * 0.26);
      c.closePath();
    };
    cel(ctx, path, hp, { line: 2.8, s2: 12, s1: 4 });
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(0, -R * 0.1, R * 1.0, PI * 1.12, PI * 1.38);
    ctx.strokeStyle = hp.h;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
  }
  void poly; void capsule; void smoothPath; void line; void hash; void RAD;
}
