import { alpha, bright, clamp, lerp, mix, mulCol } from './util';

// =====================================================================
//  RAFI — jointed 2D cel-shaded puppet.  One rig, front / side / back.
// =====================================================================

export const OL = '#17111f';
export const PAL = {
  skin: '#c98f63',
  skinSh: '#a46f49',
  hair: '#1a1424',
  hairHi: '#443a66',
  hood: '#f5a524',
  hoodSh: '#c97a0e',
  hoodDk: '#e08a10',
  jeans: '#2f4686',
  jeansSh: '#1f2f5e',
  shoe: '#f6f2ea',
  shoeSh: '#cdc6d6',
  sole: '#e2433d',
  blush: '#ef5f76',
  lip: '#8c3b3a',
  mouth: '#5a1a26',
  tongue: '#e8788a',
  white: '#fbfbff',
};

// ---------------- face ----------------
export interface Face {
  brow: number; browL: number; browR: number;
  tiltL: number; tiltR: number;
  openL: number; openR: number;
  lid: number; squint: number; happy: number;
  lookX: number; lookY: number; pupil: number;
  wet: number; tear: number;
  mOpen: number; mWide: number; mRound: number;
  smileL: number; smileR: number;
  teeth: number; tongue: number; bite: number; mDown: number; mSide: number;
  blush: number; pale: number; sweat: number; wrinkle: number; vein: number;
  glasses: number; glassY: number;
}
export const NEUTRAL: Face = {
  brow: 0, browL: 0, browR: 0, tiltL: 0, tiltR: 0, openL: 0.95, openR: 0.95,
  lid: 0, squint: 0, happy: 0, lookX: 0, lookY: 0, pupil: 1, wet: 0, tear: 0,
  mOpen: 0, mWide: 1, mRound: 0, smileL: 0.05, smileR: 0.08, teeth: 0, tongue: 0, bite: 0, mDown: 0, mSide: 0,
  blush: 0, pale: 0, sweat: 0, wrinkle: 0, vein: 0, glasses: 0, glassY: 0,
};
export const EMO: Record<string, Partial<Face>> = {
  neutral: {},
  sad: { brow: -0.05, browL: 0.2, browR: 0.3, tiltL: -0.8, tiltR: -0.6, openL: 0.7, openR: 0.74, lid: -0.5, lookY: 0.55, smileL: -0.75, smileR: -0.55, mWide: 0.8, wet: 0.7, wrinkle: 0.4, mDown: 3 },
  grief: { brow: 0.05, browL: 0.25, browR: 0.35, tiltL: -1, tiltR: -0.9, openL: 0.55, openR: 0.6, lid: -0.7, squint: 0.35, lookY: 0.6, smileL: -1, smileR: -0.9, mWide: 0.7, wet: 1, tear: 1, wrinkle: 0.8, blush: 0.25, mDown: 5 },
  hold: { brow: 0, browL: 0.2, browR: 0.25, tiltL: -0.7, tiltR: -0.5, openL: 0.85, openR: 0.85, lid: -0.3, lookY: -0.1, smileL: -0.2, smileR: -0.05, mWide: 0.9, wet: 0.9, tear: 0.4, wrinkle: 0.3, blush: 0.15 },
  gentle: { brow: 0.1, browL: 0.1, browR: 0.15, tiltL: -0.35, tiltR: -0.25, openL: 0.8, openR: 0.82, smileL: 0.3, smileR: 0.2, wet: 0.4, blush: 0.2, mWide: 0.9 },
  guilt: { brow: 0, browL: 0.2, browR: 0.3, tiltL: -0.9, tiltR: -0.7, openL: 0.78, openR: 0.8, lid: -0.35, lookY: 0.6, lookX: -0.4, smileL: -0.35, smileR: -0.1, mWide: 0.78, wet: 0.5, wrinkle: 0.35, mDown: 2 },
  plan: { brow: 0, browL: 0.35, browR: -0.1, tiltL: 0.2, tiltR: 0.5, openL: 0.62, openR: 0.6, lid: 0.3, squint: 0.2, lookY: 0.05, smileL: 0.35, smileR: 0.75, mWide: 1.0, wet: 0.5, tear: 0, wrinkle: 0 },
  smug: { brow: -0.05, browL: 0.55, browR: -0.1, tiltL: 0.1, tiltR: 0.55, openL: 0.78, openR: 0.7, lid: 0.35, squint: 0.2, smileL: 0.55, smileR: 1, mWide: 1.1, teeth: 0.7, wet: 0.15 },
  savage: { brow: -0.15, browL: 0.1, browR: -0.15, tiltL: 0.7, tiltR: 0.75, openL: 0.7, openR: 0.68, lid: 0.5, squint: 0.3, smileL: 0.4, smileR: 1, mWide: 1.15, teeth: 0.85, nose: 0 } as Partial<Face>,
  anger: { brow: -0.3, tiltL: 1, tiltR: 1, openL: 0.68, openR: 0.68, lid: 0.8, smileL: -0.55, smileR: -0.55, mWide: 1.1, teeth: 1, mOpen: 0.15, wrinkle: 0.4, vein: 1, blush: 0.2 },
  laugh: { brow: 0.35, tiltL: -0.2, tiltR: -0.2, happy: 1, squint: 0.4, smileL: 1, smileR: 1, mWide: 1.3, mOpen: 0.7, teeth: 1, tongue: 0.5, blush: 0.2 },
  joy: { brow: 0.3, openL: 1, openR: 1, happy: 0.7, smileL: 0.9, smileR: 0.9, mWide: 1.25, mOpen: 0.35, teeth: 1, blush: 0.15 },
  shock: { brow: 0.9, openL: 1.25, openR: 1.25, pupil: 0.55, smileL: -0.1, smileR: -0.1, mOpen: 0.8, mWide: 0.6, mRound: 0.5, pale: 0.4, wrinkle: 0.6 },
  smirk: { brow: 0, browL: 0.5, browR: 0, tiltL: 0, tiltR: 0.4, openL: 0.85, openR: 0.75, lid: 0.2, smileL: 0.1, smileR: 0.95, mWide: 1 },
  tired: { brow: -0.1, openL: 0.55, openR: 0.5, lid: -0.1, lookY: 0.4, smileL: -0.2, smileR: -0.2, mWide: 0.85, wet: 0.4, mDown: 2, wrinkle: 0.2 },
  strain: { brow: -0.2, tiltL: 0.6, tiltR: 0.6, openL: 0.4, openR: 0.4, squint: 0.5, smileL: -0.4, smileR: -0.4, mOpen: 0.3, teeth: 1, wrinkle: 0.8, blush: 0.3, sweat: 1 },
  sip: { brow: 0.1, browL: 0.3, tiltL: 0, tiltR: 0.2, openL: 0.55, openR: 0.5, lid: 0.1, happy: 0.35, squint: 0.2, smileL: 0.2, smileR: 0.35, mWide: 0.8 },
};
export function faceOf(name: string, k = 1, base: Face = NEUTRAL): Face {
  const e = EMO[name] || {};
  const out: any = { ...base };
  for (const key in e) out[key] = lerp((base as any)[key] ?? 0, (e as any)[key], k);
  return out as Face;
}
export function mixFace(a: Face, b: Face, t: number): Face {
  const o: any = {};
  for (const k in a) o[k] = lerp((a as any)[k], (b as any)[k], t);
  return o as Face;
}

// ---------------- hands ----------------
export interface HandShape { curl: number; spread: number; thumb: number; point?: number }
export const HAND = {
  relax: { curl: 0.45, spread: 0.12, thumb: 0.35 } as HandShape,
  open: { curl: 0.04, spread: 0.28, thumb: 0.9 } as HandShape,
  flat: { curl: 0, spread: 0.04, thumb: 0.15 } as HandShape,
  fist: { curl: 1, spread: 0, thumb: 0.1 } as HandShape,
  point: { curl: 1, spread: 0, thumb: 0.5, point: 1 } as HandShape,
  grip: { curl: 0.8, spread: 0.05, thumb: 0.2 } as HandShape,
  pinch: { curl: 0.55, spread: 0.1, thumb: 0.15 } as HandShape,
};

// ---------------- pose ----------------
export interface Foot { x: number; y: number; r: number }
export interface HandT { x: number; y: number; shape: HandShape; rot?: number; elbow?: number; ax?: number; ay?: number; absK?: number }
export interface Pose {
  x: number; floorY: number; facing: 1 | -1; view: number; back: boolean;
  pelvisH: number; pelvisX: number;
  lean: number; sway: number; breath: number; shrug: number; squash: number;
  nod: number; tilt: number; yaw: number; headPush: number;
  footA: Foot; footB: Foot;
  handA: HandT; handB: HandT;
  hair: number; hairBounce: number; strings: number; scale: number;
  propA?: (ctx: CanvasRenderingContext2D, x: number, y: number, a: number) => void;
  propB?: (ctx: CanvasRenderingContext2D, x: number, y: number, a: number) => void;
  propBFront?: boolean;
}
export function basePose(): Pose {
  return {
    x: 540, floorY: 1640, facing: 1, view: 0, back: false,
    pelvisH: 308, pelvisX: 0, lean: 0, sway: 0, breath: 0, shrug: 0, squash: 0,
    nod: 0, tilt: 0, yaw: 0, headPush: 0,
    footA: { x: -40, y: 0, r: 0 }, footB: { x: 40, y: 0, r: 0 },
    handA: { x: -8, y: 218, shape: HAND.relax }, handB: { x: 8, y: 218, shape: HAND.relax },
    hair: 0, hairBounce: 0, strings: 0, scale: 0.95,
  };
}

export interface Env {
  tint: string; bright: number; rim: string | null; time: number; silhouette?: string | null;
}
export const ENV_DEFAULT: Env = { tint: '#ffffff', bright: 1, rim: null, time: 0 };

export interface Skel {
  handA: { x: number; y: number; a: number }; handB: { x: number; y: number; a: number };
  head: { x: number; y: number; r: number }; mouth: { x: number; y: number };
  footA: { x: number; y: number }; footB: { x: number; y: number };
  shoulder: { x: number; y: number };
}

// ---------------- module state ----------------
let SIL: string | null = null;
let ENV: Env = ENV_DEFAULT;
let SHD: [number, number] = [-0.8, -0.6]; // direction towards the light (local)
const cache = new Map<string, string>();
function C(col: string): string {
  if (SIL) return SIL;
  const key = col + ENV.tint + ENV.bright;
  let v = cache.get(key);
  if (!v) {
    v = bright(mulCol(col, ENV.tint), ENV.bright);
    cache.set(key, v);
  }
  return v;
}

type PathFn = (c: CanvasRenderingContext2D) => void;
function shape(
  ctx: CanvasRenderingContext2D, path: PathFn, fill: string, shadow?: string | null, mag = 10, ol = 5,
  rim?: string | null, rimMag = 5,
) {
  ctx.beginPath(); path(ctx); ctx.fillStyle = C(fill); ctx.fill();
  if (!SIL && shadow) {
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    ctx.beginPath(); path(ctx); ctx.translate(SHD[0] * mag, SHD[1] * mag); path(ctx);
    ctx.fillStyle = C(shadow); ctx.fill('evenodd'); ctx.restore();
  }
  if (!SIL && rim) {
    ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
    ctx.beginPath(); path(ctx); ctx.translate(SHD[0] * rimMag, SHD[1] * rimMag * 0.3); path(ctx);
    ctx.fillStyle = rim; ctx.fill('evenodd'); ctx.restore();
  }
  if (!SIL && ol) {
    ctx.beginPath(); path(ctx); ctx.lineWidth = ol; ctx.strokeStyle = OL; ctx.lineJoin = 'round'; ctx.stroke();
  }
}

// limb chain: outlines first, then fills, then cel shadow strips
function limb(
  ctx: CanvasRenderingContext2D, pts: [number, number][], ws: number[], fill: string, shadow: string, ol = 5,
  tint?: number,
) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!SIL) {
    ctx.strokeStyle = OL;
    for (let i = 0; i < pts.length - 1; i++) {
      ctx.lineWidth = ws[i] + ol * 2;
      ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
    }
  }
  const f = tint ? mix(fill, '#000000', tint) : fill;
  const s = tint ? mix(shadow, '#000000', tint) : shadow;
  ctx.strokeStyle = C(f);
  for (let i = 0; i < pts.length - 1; i++) {
    ctx.lineWidth = ws[i];
    ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
  }
  if (SIL) return;
  ctx.strokeStyle = C(s); ctx.lineCap = 'butt';
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0]; const dy = pts[i + 1][1] - pts[i][1];
    const d = Math.hypot(dx, dy) || 1; let nx = -dy / d; let ny = dx / d;
    if (nx * -SHD[0] + ny * -SHD[1] < 0) { nx = -nx; ny = -ny; }
    const w = ws[i];
    const a = 0.27 * w;
    ctx.lineWidth = 0.38 * w;
    const sx = 0.0;
    ctx.beginPath();
    ctx.moveTo(pts[i][0] + nx * a + dx / d * sx, pts[i][1] + ny * a);
    ctx.lineTo(pts[i + 1][0] + nx * a, pts[i + 1][1] + ny * a);
    ctx.stroke();
  }
  ctx.lineCap = 'round';
}

function ik(
  ax: number, ay: number, tx: number, ty: number, l1: number, l2: number,
  score: (x: number, y: number) => number,
) {
  let dx = tx - ax; let dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const maxd = l1 + l2 - 0.8;
  if (d > maxd) { dx = (dx / d) * maxd; dy = (dy / d) * maxd; d = maxd; }
  if (d < 8) { d = 8; if (Math.hypot(dx, dy) < 1) { dx = 0; dy = 8; } }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = dx / Math.hypot(dx, dy); const uy = dy / Math.hypot(dx, dy);
  const mx = ax + ux * a; const my = ay + uy * a;
  const k1: [number, number] = [mx - uy * h, my + ux * h];
  const k2: [number, number] = [mx + uy * h, my - ux * h];
  const k = score(k1[0], k1[1]) >= score(k2[0], k2[1]) ? k1 : k2;
  return { k, e: [ax + dx, ay + dy] as [number, number] };
}

// ---------------- hands ----------------
function drawHand(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, h: HandShape, thumbSide: number, tint: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const sk = mix(PAL.skin, '#000', tint);
  const ssh = mix(PAL.skinSh, '#000', tint);
  const caps = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    ctx.lineCap = 'round';
    if (!SIL) { ctx.strokeStyle = OL; ctx.lineWidth = w + 7; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.strokeStyle = C(sk); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  // thumb behind palm when curled
  const tAng = thumbSide * (0.35 + h.thumb * 0.9);
  const palm: PathFn = (c) => { c.roundRect(-4, -19, 42, 38, 15); };
  const pt = h.point ?? 0;
  const fl = [27, 31, 29, 23];
  // fingers (straight ones behind palm edge, curled ones on top)
  const fingers: { i: number; cur: number }[] = [];
  for (let i = 0; i < 4; i++) fingers.push({ i, cur: i === 1 && pt ? 0 : h.curl });
  // draw straight fingers first
  fingers.forEach(({ i, cur }) => {
    if (cur > 0.6) return;
    const yy = (i - 1.5) * 9.6;
    const a = (i - 1.5) * h.spread * 0.55;
    const L = fl[i] * (1 - cur * 0.9) + 10;
    const sx = 32; const ex = sx + Math.cos(a) * L; const ey = yy + Math.sin(a) * L + yy * 0.0;
    caps(sx, yy, ex, ey, 10.5);
  });
  shape(ctx, palm, sk, ssh, 7, 4.5);
  // thumb
  {
    const bx = 8; const by = thumbSide * 15;
    const tx = bx + Math.cos(tAng * thumbSide) * 24; const ty = by + Math.sin(tAng) * 26;
    if (h.curl > 0.6) caps(bx + 8, by * 0.7, bx + 28, by * 0.5, 11);
    else caps(bx, by, tx, ty, 11);
  }
  // curled fingers = knuckle bumps on top of palm
  fingers.forEach(({ i, cur }) => {
    if (cur <= 0.6) return;
    const yy = (i - 1.5) * 9.6;
    const L = 8 + (1 - cur) * 20;
    caps(30, yy, 30 + L, yy, 10.5);
    if (!SIL) { ctx.strokeStyle = C(ssh); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30 + L * 0.4, yy - 4); ctx.lineTo(30 + L * 0.4, yy + 4); ctx.stroke(); }
  });
  ctx.restore();
}

// ---------------- face ----------------
function eyePath(c: CanvasRenderingContext2D, ry: number) { c.ellipse(0, 0, 21, ry, 0, 0, Math.PI * 2); }

function drawEye(ctx: CanvasRenderingContext2D, side: number, f: Face, open: number, brow: number, time: number, scale: number) {
  // side -1 = screen-left eye; inner corner towards x=0
  const inner = -side; // +1 => inner is at +x
  const full = 27 * (open > 1 ? 1 + (open - 1) * 0.9 : 1);
  ctx.save(); ctx.scale(scale, scale);
  const tilt = f.lid * 9;
  const lidY = -full + (1 - Math.min(open, 1)) * full * 2 + (open > 1 ? 0 : 0);
  const lowY = full - f.squint * 22 - f.happy * 20;
  if (f.happy > 0.55) {
    // happy ^ eye
    ctx.lineCap = 'round'; ctx.strokeStyle = SIL || OL; ctx.lineWidth = 7.5;
    ctx.beginPath(); ctx.moveTo(-21, 8); ctx.quadraticCurveTo(0, -20 - f.happy * 6, 21, 8); ctx.stroke();
    ctx.restore(); return;
  }
  // sclera + iris
  ctx.save(); ctx.beginPath(); eyePath(ctx, full); ctx.clip();
  ctx.fillStyle = C(PAL.white); ctx.fillRect(-30, -full - 4, 60, full * 2 + 8);
  const ix = f.lookX * 7.5; const iy = f.lookY * 8;
  const ir = 14.5 * (0.7 + 0.3 * f.pupil);
  ctx.fillStyle = C('#4a2a1a'); ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 7); ctx.fill();
  ctx.fillStyle = C('#4a2a1a'); ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 7); ctx.fill();
  ctx.fillStyle = C('#0c0912'); ctx.beginPath(); ctx.arc(ix, iy, 8.2 * f.pupil + 2.5, 0, 7); ctx.fill();
  // catchlights (light from upper-left: constant)
  ctx.fillStyle = '#ffffff';
  const shine = 1 + f.wet * 0.45;
  ctx.beginPath(); ctx.arc(ix - 5.5, iy - 6.5, 4.8 * shine, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ix + 5, iy + 5, 2.3, 0, 7); ctx.fill();
  if (f.wet > 0.05) {
    ctx.fillStyle = `rgba(170,225,255,${0.22 + f.wet * 0.4})`;
    ctx.beginPath(); ctx.ellipse(0, full - 3, 21, 4 + f.wet * 8, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
  const yi = lidY + tilt; const yo = lidY - tilt;
  ctx.save(); ctx.beginPath(); eyePath(ctx, full); ctx.clip();
  const xi = inner * 26; const xo = -inner * 26;
  const lidPath = () => {
    ctx.beginPath();
    ctx.moveTo(xi, -80); ctx.lineTo(xi, yi);
    ctx.quadraticCurveTo(0, (yi + yo) / 2 + (1 - Math.min(open, 1)) * 7, xo, yo);
    ctx.lineTo(xo, -80); ctx.closePath();
  };
  lidPath(); ctx.fillStyle = C(PAL.skin); ctx.fill();
  // lower lid (cheek lift)
  if (lowY < full - 1) {
    ctx.beginPath(); ctx.moveTo(-30, 60); ctx.lineTo(-30, lowY + 4);
    ctx.quadraticCurveTo(0, lowY - 7, 30, lowY + 4); ctx.lineTo(30, 60); ctx.closePath();
    ctx.fillStyle = C(PAL.skin); ctx.fill();
  }
  ctx.restore();
  if (!SIL) {
    // outline of the visible eye
    ctx.save();
    ctx.beginPath(); ctx.rect(-40, -80, 80, 160); lidPathClip(ctx, xi, yi, xo, yo, open);
    ctx.clip('evenodd');
    ctx.beginPath(); eyePath(ctx, full); ctx.lineWidth = 6; ctx.strokeStyle = OL; ctx.stroke();
    ctx.restore();
    // lid line + lash flick
    ctx.lineCap = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(xi * 0.92, yi); ctx.quadraticCurveTo(0, (yi + yo) / 2 + (1 - Math.min(open, 1)) * 7, xo * 1.02, yo); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(xo, yo); ctx.lineTo(xo + -inner * -0 + (-inner) * 7, yo - 6); ctx.stroke();
    // tears
    if (f.tear > 0.1) {
      const per = 2.1;
      const ph = ((time + (side > 0 ? 0.8 : 0)) % per) / per;
      const y = lowY + ph * ph * 110;
      const sz = 8 * clamp(f.tear * 1.2);
      ctx.fillStyle = 'rgba(160,220,255,0.9)'; ctx.strokeStyle = 'rgba(70,140,200,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(inner * -4, y - sz * 1.6); ctx.quadraticCurveTo(inner * -4 + sz, y, inner * -4, y + sz * 0.9);
      ctx.quadraticCurveTo(inner * -4 - sz, y, inner * -4, y - sz * 1.6); ctx.fill(); ctx.stroke();
      // wet streak
      ctx.strokeStyle = 'rgba(150,215,255,0.55)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(inner * -4, lowY + 2); ctx.lineTo(inner * -4, Math.min(y - 6, lowY + 80)); ctx.stroke();
    }
  }
  ctx.restore();
  void brow;
}
function lidPathClip(ctx: CanvasRenderingContext2D, xi: number, yi: number, xo: number, yo: number, open: number) {
  ctx.moveTo(xi, -80); ctx.lineTo(xi, yi);
  ctx.quadraticCurveTo(0, (yi + yo) / 2 + (1 - Math.min(open, 1)) * 7, xo, yo);
  ctx.lineTo(xo, -80); ctx.closePath();
}

function drawBrow(ctx: CanvasRenderingContext2D, side: number, f: Face, raise: number, tilt: number, time: number) {
  const inner = -side;
  const baseY = -44 - raise * 22 + (f.tear > 0.3 || f.wet > 0.8 ? Math.sin(time * 38 + side) * 0.9 : 0);
  const iy = baseY + tilt * 15; const oy = baseY - tilt * 7 + (tilt < 0 ? 5 : 0);
  const ix = inner * 9; const ox = -inner * 31;
  const my = (iy + oy) / 2 - 8 - Math.max(0, raise) * 5;
  ctx.lineCap = 'round'; ctx.strokeStyle = SIL || C(PAL.hair);
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(ix, iy); ctx.quadraticCurveTo((ix + ox) / 2, my, ox, oy); ctx.stroke();
}

function drawMouth(ctx: CanvasRenderingContext2D, f: Face) {
  const round = f.mRound;
  const w = 27 * f.mWide * (1 - round * 0.5);
  const base = 0;
  const cyL = base - f.smileL * 15; const cyR = base - f.smileR * 15;
  const sm = (f.smileL + f.smileR) / 2;
  const ctrl = base + sm * 15 - (f.mOpen > 0.05 ? 3 : 0);
  const op = f.mOpen * (1 + round * 0.3);
  const hgt = op * 40;
  const xl = -w + f.mSide; const xr = w + f.mSide;
  const upper = (c: CanvasRenderingContext2D) => {
    c.moveTo(xl, cyL); c.bezierCurveTo(xl + w * 0.55, ctrl - 1, xr - w * 0.55, ctrl - 1, xr, cyR);
  };
  if (op < 0.05) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = SIL || OL; ctx.lineWidth = 6;
    ctx.beginPath(); upper(ctx); ctx.stroke();
    // dimples
    if (!SIL && sm > 0.4) {
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(xl - 4, cyL - 3, 6, 1.2, 2.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(xr + 4, cyR - 3, 6, 0.2, 1.95); ctx.stroke();
    }
    if (f.bite > 0.1 && !SIL) {
      ctx.fillStyle = C(PAL.white); ctx.strokeStyle = OL; ctx.lineWidth = 3.5;
      for (const sx of [-7, 7]) { ctx.beginPath(); ctx.roundRect(sx - 7 + f.mSide, ctrl * 0.5 - 2, 14, 13 * f.bite, 3); ctx.fill(); ctx.stroke(); }
    }
    return;
  }
  const mp = (c: CanvasRenderingContext2D) => {
    upper(c);
    c.bezierCurveTo(xr - w * 0.2, ctrl + hgt * 1.3, xl + w * 0.2, ctrl + hgt * 1.3, xl, cyL);
    c.closePath();
  };
  ctx.beginPath(); mp(ctx); ctx.fillStyle = C(PAL.mouth); ctx.fill();
  if (!SIL) {
    ctx.save(); ctx.beginPath(); mp(ctx); ctx.clip();
    if (f.tongue > 0.02) {
      ctx.fillStyle = C(PAL.tongue); ctx.beginPath();
      ctx.ellipse(f.mSide, ctrl + hgt * 0.95, w * 0.62, hgt * 0.45 * (0.4 + f.tongue), 0, 0, 7); ctx.fill();
    }
    if (f.teeth > 0.02) {
      ctx.fillStyle = C(PAL.white);
      ctx.fillRect(xl - 4, ctrl - 14, w * 2 + 8, 14 + Math.min(hgt * 0.5, 7 + f.teeth * 7) + 2);
      ctx.strokeStyle = 'rgba(30,20,40,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(f.mSide, ctrl - 6); ctx.lineTo(f.mSide, ctrl + 8); ctx.stroke();
    }
    ctx.restore();
    ctx.lineJoin = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.beginPath(); mp(ctx); ctx.stroke();
  }
}

function drawGlasses(ctx: CanvasRenderingContext2D, f: Face) {
  if (f.glasses < 0.01 || SIL) return;
  ctx.save(); ctx.translate(0, 8 + f.glassY);
  const lens = (c: CanvasRenderingContext2D, x: number) => { c.roundRect(x - 34, -22, 68, 46, [8, 8, 26, 26]); };
  ctx.lineWidth = 8; ctx.strokeStyle = OL; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-34, -6); ctx.lineTo(-92, -10); ctx.moveTo(34 + 40, -6); ctx.lineTo(132, -10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2 - 0, -8); ctx.quadraticCurveTo(0, -18, 2, -8); ctx.moveTo(-6, -8); ctx.lineTo(6, -8); ctx.stroke();
  for (const x of [-40, 40]) {
    ctx.beginPath(); lens(ctx, x); ctx.fillStyle = C('#0b0a14'); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); lens(ctx, x); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(x - 24, -22); ctx.lineTo(x - 8, -22); ctx.lineTo(x - 26, 24); ctx.lineTo(x - 36, 24); ctx.fill();
    ctx.fillStyle = 'rgba(255,60,200,0.5)';
    ctx.beginPath(); ctx.moveTo(x + 8, -22); ctx.lineTo(x + 14, -22); ctx.lineTo(x - 4, 24); ctx.lineTo(x - 10, 24); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

const headPath: PathFn = (c) => {
  c.moveTo(0, -104);
  c.bezierCurveTo(54, -104, 96, -66, 96, -8);
  c.bezierCurveTo(96, 56, 56, 106, 0, 106);
  c.bezierCurveTo(-56, 106, -96, 56, -96, -8);
  c.bezierCurveTo(-96, -66, -54, -104, 0, -104);
  c.closePath();
};

export interface HeadOpts { yaw: number; shiftY: number; back: boolean; time: number; hair: number; bounce: number; pale: number; rim: string | null }

export function drawHead(ctx: CanvasRenderingContext2D, f: Face, o: HeadOpts) {
  const yaw = o.yaw;
  // ears
  for (const s of [-1, 1]) {
    const ex = s * 94 * (1 - Math.abs(yaw) * 0.12);
    if (Math.abs(yaw) > 0.55 && s === Math.sign(yaw)) continue;
    shape(ctx, (c) => c.ellipse(ex + yaw * 4, 12, 14, 23, 0, 0, 7), PAL.skin, PAL.skinSh, 6, 5);
    if (!SIL && !o.back) { ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex + yaw * 4 + s * -2, 12, 6, -1.2, 1.2, s > 0); ctx.stroke(); }
  }
  // head
  const skin = mix(PAL.skin, '#d6d9e8', f.pale * 0.4);
  shape(ctx, headPath, o.back ? PAL.skin : skin, PAL.skinSh, 20, 5.5, o.rim, 5);
  if (SIL) { hairShape(ctx, o, f); return; }
  if (!o.back) {
    ctx.save(); ctx.beginPath(); headPath(ctx); ctx.clip();
    // face group
    ctx.translate(yaw * 38, o.shiftY); ctx.scale(1 - Math.abs(yaw) * 0.2, 1);
    // blush
    if (f.blush > 0.02) {
      ctx.fillStyle = alpha(C(PAL.blush), 0.42 * clamp(f.blush));
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 58, 44, 22, 13, 0, 0, 7); ctx.fill(); }
    }
    // cheeks lift lines
    const sm = (f.smileL + f.smileR) / 2;
    if (sm > 0.45 || f.happy > 0.3) {
      ctx.strokeStyle = C(PAL.skinSh); ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 52, 40, 24, s > 0 ? 0.25 : Math.PI - 1.4, s > 0 ? 1.4 : Math.PI - 0.25); ctx.stroke(); }
    }
    // forehead wrinkles
    if (f.wrinkle > 0.1) {
      ctx.strokeStyle = C(PAL.skinSh); ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        ctx.beginPath(); ctx.moveTo(-26, -68 + i * 11 - f.brow * 10); ctx.quadraticCurveTo(0, -75 + i * 11 - f.brow * 10, 26, -68 + i * 11 - f.brow * 10);
        ctx.globalAlpha = clamp(f.wrinkle * 1.2); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    // nose
    ctx.strokeStyle = SIL || OL; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3, 26); ctx.quadraticCurveTo(-11, 38, -1, 41); ctx.quadraticCurveTo(7, 43, 9, 38); ctx.stroke();
    if (f.vein > 0.3) { // anger vein
      ctx.strokeStyle = '#e03a3a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(56, -60); ctx.lineTo(66, -66); ctx.moveTo(56, -60); ctx.lineTo(60, -50); ctx.moveTo(56, -60); ctx.lineTo(48, -66); ctx.stroke();
    }
    // eyes + brows
    const wk = Math.abs(yaw);
    const sL = yaw > 0 ? 1.05 : 1 - wk * 0.15; const sR = yaw > 0 ? 1 - wk * 0.15 : 1.05;
    ctx.save(); ctx.translate(-37, 7); drawEye(ctx, -1, f, f.openL, f.browL, o.time, sL); ctx.restore();
    ctx.save(); ctx.translate(37, 7); drawEye(ctx, 1, f, f.openR, f.browR, o.time, sR); ctx.restore();
    ctx.save(); ctx.translate(-37, 7); drawBrow(ctx, -1, f, f.brow + f.browL, f.tiltL, o.time); ctx.restore();
    ctx.save(); ctx.translate(37, 7); drawBrow(ctx, 1, f, f.brow + f.browR, f.tiltR, o.time); ctx.restore();
    // mouth
    ctx.save(); ctx.translate(0, 66 + f.mDown); drawMouth(ctx, f); ctx.restore();
    // sweat
    if (f.sweat > 0.1) {
      ctx.fillStyle = 'rgba(170,225,255,0.95)'; ctx.strokeStyle = 'rgba(60,130,190,1)'; ctx.lineWidth = 2.5;
      const ph = (o.time * 1.3) % 1;
      for (const [sx, sy, d] of [[62, -50, 0], [-70, -30, 0.5]]) {
        const y = sy + ((ph + d) % 1) * 55; ctx.beginPath(); ctx.moveTo(sx, y - 14); ctx.quadraticCurveTo(sx + 9, y + 3, sx, y + 8); ctx.quadraticCurveTo(sx - 9, y + 3, sx, y - 14); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }
  hairShape(ctx, o, f);
  if (!o.back) { ctx.save(); ctx.translate(yaw * 38, o.shiftY); ctx.scale(1 - Math.abs(yaw) * 0.2, 1); drawGlasses(ctx, f); ctx.restore(); }
}

function hairShape(ctx: CanvasRenderingContext2D, o: HeadOpts, f: Face) {
  const yaw = o.yaw;
  const lift = -f.brow * 3;
  // back/volume hair behind face edge
  if (o.back) {
    shape(ctx, (c) => {
      c.moveTo(-100, 10); c.bezierCurveTo(-112, -110, -50, -146, 0, -146); c.bezierCurveTo(54, -146, 112, -110, 100, 10);
      c.bezierCurveTo(96, 50, 70, 78, 40, 86); c.quadraticCurveTo(0, 70, -40, 86); c.bezierCurveTo(-70, 78, -96, 50, -100, 10); c.closePath();
    }, PAL.hair, '#0c0814', 22, 6, o.rim, 5);
    if (!SIL) { ctx.strokeStyle = C(PAL.hairHi); ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-14, -46, 70, 3.7, 4.65); ctx.stroke(); }
  } else {
    const sx = yaw * 10;
    shape(ctx, (c) => {
      c.moveTo(-99 + sx, -4);
      c.bezierCurveTo(-112 + sx, -104 + lift, -52, -142 + lift, 0 + sx, -140 + lift);
      c.bezierCurveTo(56 + sx, -142 + lift, 114 + sx, -104 + lift, 99 + sx, -4);
      c.lineTo(92 + sx, -26); c.lineTo(80 + sx, -56 + lift); c.lineTo(62 + sx, -34); c.lineTo(36 + sx, -70 + lift);
      c.lineTo(14 + sx, -38); c.lineTo(-10 + sx, -72 + lift); c.lineTo(-30 + sx, -36); c.lineTo(-58 + sx, -66 + lift);
      c.lineTo(-76 + sx, -30); c.lineTo(-92 + sx, -26); c.closePath();
    }, PAL.hair, '#0c0814', 20, 6, o.rim, 5);
    if (!SIL) {
      ctx.strokeStyle = C(PAL.hairHi); ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(sx - 4, -34, 92, 3.75, 4.55); ctx.stroke();
    }
  }
  // cowlick tuft with secondary motion
  const sw = o.hair; const bo = o.bounce;
  shape(ctx, (c) => {
    c.moveTo(-26, -132 + lift); c.quadraticCurveTo(-18 + sw * 30, -188 + bo + lift, 6 + sw * 70, -196 + bo + lift + Math.abs(sw) * 14);
    c.quadraticCurveTo(10 + sw * 34, -160 + bo * 0.5 + lift, 30, -132 + lift); c.closePath();
  }, PAL.hair, null, 0, 5.5);
}

// ---------------- main draw ----------------
const dir = (a: number) => [Math.sin(a), -Math.cos(a)];

export function drawCharacter(ctx: CanvasRenderingContext2D, p: Pose, face: Face, env: Env = ENV_DEFAULT, sil: string | null = null): Skel {
  ENV = env; SIL = sil;
  SHD = [-0.8 * p.facing, -0.6];
  const S = p.scale;
  const v = p.view;
  const sq = p.squash;
  const sk: Skel = {
    handA: { x: 0, y: 0, a: 0 }, handB: { x: 0, y: 0, a: 0 }, head: { x: 0, y: 0, r: 0 }, mouth: { x: 0, y: 0 },
    footA: { x: 0, y: 0 }, footB: { x: 0, y: 0 }, shoulder: { x: 0, y: 0 },
  };
  ctx.save();
  ctx.translate(p.x, p.floorY); ctx.scale(p.facing * S * (1 + sq), S * (1 - sq));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const hipHalf = lerp(40, 10, v);
  const shHalf = lerp(70, 9, v);
  const ph = p.pelvisH;
  const pel = [p.pelvisX, -ph];
  const th = p.lean + p.sway;
  const torsoLen = 225 * (1 + 0.012 * p.breath);
  const [tdx, tdy] = dir(th);
  const S0 = [pel[0] + tdx * torsoLen, pel[1] + tdy * torsoLen - p.shrug * 0];
  const px = Math.cos(th); const py = Math.sin(th);
  const shA = [S0[0] - px * shHalf, S0[1] - py * shHalf - p.shrug];
  const shB = [S0[0] + px * shHalf, S0[1] + py * shHalf - p.shrug];
  sk.shoulder = { x: S0[0], y: S0[1] };
  // head
  const hr = th * 0.55 + p.tilt + p.nod * v * 0.5;
  const [hdx, hdy] = dir(hr);
  const neck = 24 + p.shrug * -0.3;
  const hc = [S0[0] + tdx * neck + hdx * 98 + p.headPush, S0[1] + tdy * neck + hdy * 98 + Math.abs(p.nod) * 7 + 0 - p.shrug * 0.5];
  sk.head = { x: hc[0], y: hc[1], r: hr };
  sk.mouth = { x: hc[0], y: hc[1] + 66 };

  // ---- contact shadows (flat cel ellipses) ----
  if (!SIL) {
    for (const ft of [p.footA, p.footB]) {
      const lift = clamp(ft.y / 60);
      ctx.fillStyle = `rgba(14,10,30,${0.5 * (1 - lift * 0.8)})`;
      ctx.beginPath(); ctx.ellipse(ft.x + 12, 4, lerp(54, 36, lift), lerp(11, 7, lift), 0, 0, 7); ctx.fill();
    }
  }

  // ---- legs ----
  const legs = [
    { hip: [pel[0] - hipHalf, pel[1]], ft: p.footA, out: -1, key: 'A' },
    { hip: [pel[0] + hipHalf, pel[1]], ft: p.footB, out: 1, key: 'B' },
  ];
  const drawShoe = (ft: Foot, out: number) => {
    ctx.save(); ctx.translate(ft.x, -(28 + ft.y)); ctx.rotate(-ft.r + out * 0.3 * (1 - v));
    const sc = lerp(0.62, 1, v); ctx.scale(sc, 1); ctx.translate(lerp(10, 0, v), 0);
    const sp: PathFn = (c) => {
      c.moveTo(-24, -10); c.bezierCurveTo(-30, 8, -28, 22, -22, 28); c.lineTo(52, 28); c.bezierCurveTo(70, 28, 74, 14, 62, 8);
      c.bezierCurveTo(46, 2, 30, -8, 16, -20); c.lineTo(-12, -22); c.closePath();
    };
    shape(ctx, sp, PAL.shoe, PAL.shoeSh, 8, 5);
    if (!SIL) {
      ctx.save(); ctx.beginPath(); sp(ctx); ctx.clip(); ctx.fillStyle = C(PAL.sole); ctx.fillRect(-40, 19, 130, 14); ctx.restore();
      ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(24, -2); ctx.moveTo(26, 0); ctx.lineTo(36, 5); ctx.stroke();
      ctx.beginPath(); sp(ctx); ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.restore();
  };
  const order = v > 0.5 ? [legs[0], legs[1]] : [legs[0], legs[1]];
  for (const L of order) {
    const ax = L.ft.x; const ay = -(28 + L.ft.y);
    const fw = lerp(L.out, 1, v);
    const r = ik(L.hip[0], L.hip[1], ax, ay, 150, 142, (x, y) => x * fw + y * 0.05);
    const w = SIL ? 56 : 56;
    drawShoe(L.ft, L.out);
    limb(ctx, [[L.hip[0], L.hip[1]], r.k, r.e], [58, 48], PAL.jeans, PAL.jeansSh, 5, L.key === 'A' && v > 0.5 ? 0.18 : 0);
    void w;
    if (L.key === 'A') sk.footA = { x: ax, y: ay + 28 }; else sk.footB = { x: ax, y: ay + 28 };
    if (!SIL) { // jeans seam + knee crease
      ctx.strokeStyle = 'rgba(15,20,50,0.55)'; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(r.k[0] - 6, r.k[1] - 4); ctx.lineTo(r.k[0] + 6, r.k[1] + 8); ctx.stroke();
    }
  }
  // ---- hand helpers ----
  const armJoints = (sh: number[], h: HandT, key: 'A' | 'B') => {
    const outSign = key === 'A' ? -1 : lerp(-1, 1, 1 - v);
    const ak = h.absK ?? 0; const tx = lerp(sh[0] + h.x, h.ax ?? 0, ak); const ty = lerp(sh[1] + h.y, h.ay ?? 0, ak);
    const sc = (x: number, y: number) => y * 1 + outSign * x * 0.6 * (1 + (h.elbow ?? 0) * 3) + (h.elbow ?? 0) * 40 * x;
    const r = ik(sh[0], sh[1], tx, ty, 118, 108, sc);
    const fx = r.e[0] - r.k[0]; const fy = r.e[1] - r.k[1];
    return { elbow: r.k, wrist: r.e, ang: Math.atan2(fy, fx) + (h.rot ?? 0) };
  };
  const aJ = armJoints(shA, p.handA, 'A');
  const bJ = armJoints(shB, p.handB, 'B');
  const drawArm = (sh: number[], J: ReturnType<typeof armJoints>, h: HandT, key: 'A' | 'B', prop?: Pose['propA'], far = false) => {
    const tint = far ? 0.18 : 0;
    limb(ctx, [[sh[0], sh[1]], J.elbow, J.wrist], [46, 40], PAL.hood, PAL.hoodSh, 5, tint);
    if (!SIL) { // cuff
      const dx = J.wrist[0] - J.elbow[0]; const dy = J.wrist[1] - J.elbow[1]; const d = Math.hypot(dx, dy) || 1;
      ctx.lineCap = 'butt'; ctx.strokeStyle = OL; ctx.lineWidth = 46;
      const cx = J.wrist[0] - (dx / d) * 4; const cy = J.wrist[1] - (dy / d) * 4;
      ctx.beginPath(); ctx.moveTo(cx - (dx / d) * 12, cy - (dy / d) * 12); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.strokeStyle = C(mix(PAL.hoodDk, '#000', tint)); ctx.lineWidth = 38;
      ctx.beginPath(); ctx.moveTo(cx - (dx / d) * 10, cy - (dy / d) * 10); ctx.lineTo(cx - (dx / d) * 1, cy - (dy / d) * 1); ctx.stroke(); ctx.lineCap = 'round';
    }
    if (prop && !SIL) prop(ctx, J.wrist[0], J.wrist[1], J.ang);
    drawHand(ctx, J.wrist[0], J.wrist[1], J.ang, h.shape, key === 'A' ? -1 : 1, tint);
    const wp = { x: J.wrist[0] + Math.cos(J.ang) * 22, y: J.wrist[1] + Math.sin(J.ang) * 22, a: J.ang };
    if (key === 'A') sk.handA = wp; else sk.handB = wp;
  };

  // far arm first when in profile
  if (v > 0.5) drawArm(shA, aJ, p.handA, 'A', p.propA, true);

  // ---- torso ----
  ctx.save(); ctx.translate(pel[0], pel[1]); ctx.rotate(th);
  const ws = lerp(160, 118, v); const wh = lerp(142, 104, v);
  const hood = (c: CanvasRenderingContext2D) => { c.ellipse(0, -torsoLen + 4, lerp(66, 50, v), 30, 0, 0, 7); };
  if (!SIL) shape(ctx, hood, PAL.hoodDk, PAL.hoodSh, 6, 5);
  const torso: PathFn = (c) => {
    c.moveTo(-ws / 2, -torsoLen + 22);
    c.quadraticCurveTo(-ws / 2 + 2, -torsoLen + 2, -ws * 0.28, -torsoLen + 2);
    c.quadraticCurveTo(0, -torsoLen - 8 + p.breath * 3, ws * 0.28, -torsoLen + 2);
    c.quadraticCurveTo(ws / 2 - 2, -torsoLen + 2, ws / 2, -torsoLen + 22);
    c.bezierCurveTo(ws / 2 + 4, -120, wh / 2 + 10, -40, wh / 2 + 6, -6);
    c.quadraticCurveTo(0, 10, -wh / 2 - 6, -6);
    c.bezierCurveTo(-wh / 2 - 10, -40, -ws / 2 - 4, -120, -ws / 2, -torsoLen + 22);
    c.closePath();
  };
  shape(ctx, torso, PAL.hood, PAL.hoodSh, 28, 5.5, env.rim, 6);
  if (!SIL) {
    // hem band
    ctx.save(); ctx.beginPath(); torso(ctx); ctx.clip();
    ctx.fillStyle = C(PAL.hoodDk); ctx.fillRect(-120, -26, 240, 40);
    ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-120, -26); ctx.lineTo(120, -26); ctx.stroke();
    ctx.restore();
    if (!p.back) {
      // kangaroo pocket
      const pw = lerp(100, 60, v);
      const pocket: PathFn = (c) => { c.moveTo(-pw / 2, -98); c.lineTo(pw / 2, -98); c.lineTo(pw / 2 + 14, -34); c.lineTo(-pw / 2 - 14, -34); c.closePath(); };
      shape(ctx, pocket, PAL.hood, PAL.hoodSh, 10, 4);
      // badge star
      ctx.fillStyle = C('#fffbe8'); ctx.strokeStyle = OL; ctx.lineWidth = 3.5;
      const bx = lerp(-36, 22, v); const by = -torsoLen + 78;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? 7 : 16; const a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(bx + Math.cos(a) * rr, by + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // drawstrings (secondary motion)
      for (const s of [-1, 1]) {
        const x0 = s * lerp(16, 8, v); const y0 = -torsoLen + 22;
        const sw = p.strings + s * 0.05;
        const x1 = x0 + Math.sin(sw) * 70; const y1 = y0 + Math.cos(sw) * 70;
        ctx.strokeStyle = OL; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.3, y0 + 36, x1, y1); ctx.stroke();
        ctx.strokeStyle = C('#fff7e0'); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x0 + (x1 - x0) * 0.3, y0 + 36, x1, y1); ctx.stroke();
        ctx.fillStyle = C('#1a1424'); ctx.beginPath(); ctx.arc(x1, y1 + 2, 5, 0, 7); ctx.fill();
      }
    } else {
      // back: hood bag + seam
      const bag: PathFn = (c) => { c.moveTo(-50, -torsoLen + 8); c.quadraticCurveTo(0, -torsoLen + 120, 50, -torsoLen + 8); c.quadraticCurveTo(0, -torsoLen + 40, -50, -torsoLen + 8); c.closePath(); };
      shape(ctx, bag, PAL.hoodDk, PAL.hoodSh, 8, 4);
      ctx.strokeStyle = OL; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(0, -torsoLen + 40); ctx.lineTo(0, -30); ctx.stroke();
    }
  }
  ctx.restore();

  // neck
  {
    const nb = [S0[0], S0[1]]; const nt = [S0[0] + tdx * (neck + 12), S0[1] + tdy * (neck + 12)];
    limb(ctx, [[nb[0], nb[1] - p.shrug * 0.6], [nt[0], nt[1] - p.shrug * 0.5]], [46], PAL.skin, PAL.skinSh, 5);
  }
  // head
  ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(hr);
  ctx.scale(1 + sq * 0.5, 1 - sq * 0.5);
  drawHead(ctx, face, { yaw: p.yaw, shiftY: p.nod * 34, back: p.back, time: env.time, hair: p.hair, bounce: p.hairBounce, pale: face.pale, rim: env.rim });
  ctx.restore();

  if (v <= 0.5) drawArm(shA, aJ, p.handA, 'A', p.propA);
  drawArm(shB, bJ, p.handB, 'B', p.propB);

  // world coords for skeleton
  const toW = (q: { x: number; y: number }) => ({ x: p.x + q.x * p.facing * S, y: p.floorY + q.y * S });
  const out: any = {};
  for (const k of ['handA', 'handB', 'head', 'mouth', 'footA', 'footB', 'shoulder'] as const) {
    out[k] = { ...(sk as any)[k], ...toW((sk as any)[k]) };
  }
  ctx.restore();
  SIL = null;
  return out as Skel;
}

// cast shadow: the same puppet flattened onto the floor, opaque cel colour
export function drawCastShadow(ctx: CanvasRenderingContext2D, p: Pose, face: Face, color: string, k: number, m: number) {
  ctx.save();
  const f = p.floorY;
  ctx.transform(1, 0, -k, m, k * f, f * (1 - m));
  drawCharacter(ctx, { ...p, propA: undefined, propB: undefined }, face, ENV_DEFAULT, color);
  ctx.restore();
}

/** a head-only chip for the character sheet */
export function drawFaceChip(ctx: CanvasRenderingContext2D, f: Face, yaw: number, time = 0) {
  ENV = ENV_DEFAULT; SIL = null; SHD = [-0.8, -0.6];
  drawHead(ctx, f, { yaw, shiftY: 0, back: false, time, hair: 0.02, bounce: 0, pale: f.pale, rim: null });
}
export function drawHandChip(ctx: CanvasRenderingContext2D, h: HandShape) {
  ENV = ENV_DEFAULT; SIL = null; SHD = [-0.8, -0.6];
  drawHand(ctx, 0, 0, 0, h, 1, 0);
}
