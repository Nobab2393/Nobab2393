// ───────── FACE ACTING: expressions, mouth shapes, head renderer (works at any yaw) ─────────
import { R, T, cel, crescent, stroke, fill, ell, spline } from './draw';
import { clamp, lerp, mix, normAng, rgba, V2 } from './util';

type Ctx = CanvasRenderingContext2D;

export interface Expr {
  browL: number; browR: number; // raise  -1..1
  angL: number; angR: number; // -1 angry … +1 sad/worried
  openL: number; openR: number; // 0 closed … 1 normal … 1.4 wide
  squint: number; // lower-lid raise / cheek push
  happy: number; // ^ ^ eyes
  lookX: number; lookY: number;
  pupil: number; shine: number; wet: number;
  smile: number; smirk: number; mw: number; mopen: number;
  teeth: number; tongue: number; press: number;
  blush: number; nose: number; forehead: number; sweat: number; vein: number; pale: number; cheek: number;
}

export const NEUTRAL: Expr = {
  browL: 0, browR: 0, angL: 0, angR: 0, openL: 1, openR: 1, squint: 0, happy: 0,
  lookX: 0, lookY: 0, pupil: 1, shine: 1, wet: 0,
  smile: 0.05, smirk: 0, mw: 0, mopen: 0, teeth: 0, tongue: 0, press: 0,
  blush: 0, nose: 0, forehead: 0, sweat: 0, vein: 0, pale: 0, cheek: 0,
};
export const EXKEYS = Object.keys(NEUTRAL) as (keyof Expr)[];

/** emotion presets — blended frame by frame by the director, never swapped */
export const EX: Record<string, Partial<Expr>> = {
  neutral: {},
  deadpan: { openL: 0.74, openR: 0.7, browL: 0.12, browR: -0.12, angL: -0.1, angR: -0.1, smile: -0.05, press: 0.55, pupil: 0.92, smirk: 0.12 },
  host: { smile: 0.5, smirk: 0.3, browL: 0.3, browR: 0.1, openL: 0.95, openR: 0.92, squint: 0.15, cheek: 0.3 },
  curious: { browL: 0.75, browR: 0.1, angL: 0.1, openL: 1.05, openR: 0.95, lookX: 0.4, lookY: -0.2, smile: 0.1, smirk: 0.35, mopen: 0.08 },
  grin: { smile: 0.95, smirk: 0.2, happy: 0.42, browL: 0.5, browR: 0.38, mopen: 0.3, teeth: 1, cheek: 0.8, squint: 0.3, blush: 0.15, shine: 1.3 },
  smirk: { smirk: 1, smile: 0.3, browL: 0.55, browR: -0.2, openL: 0.85, openR: 0.7, squint: 0.2, cheek: 0.3 },
  sly: { smirk: 1, smile: 0.35, browL: 0.65, browR: -0.35, openL: 0.78, openR: 0.6, squint: 0.35, lookX: -0.5, lookY: 0.05, cheek: 0.4, angR: -0.4 },
  shock: { browL: 1, browR: 1, openL: 1.35, openR: 1.35, pupil: 0.55, mopen: 0.65, teeth: 0.25, smile: -0.1, shine: 0.7, forehead: 1, pale: 0.3 },
  pleading: { browL: 0.55, browR: 0.5, angL: 1, angR: 1, openL: 1.2, openR: 1.2, wet: 1, shine: 1.6, pupil: 1.3, smile: -0.3, mopen: 0.08, blush: 0.35, lookY: -0.15 },
  excited: { browL: 0.85, browR: 0.75, openL: 1.25, openR: 1.2, pupil: 1.25, shine: 1.7, smile: 0.65, mopen: 0.3, teeth: 0.8, blush: 0.4, cheek: 0.5 },
  stern: { browL: -0.35, browR: -0.15, angL: -0.7, angR: -0.7, openL: 0.78, openR: 0.78, squint: 0.2, smile: -0.35, press: 0.85, forehead: 0.5, pupil: 0.9, nose: 0.2 },
  appalled: { browL: 1, browR: 0.9, angL: 0.5, angR: 0.5, openL: 1.35, openR: 1.35, pupil: 0.5, mopen: 0.55, smile: -0.45, sweat: 1, pale: 0.55, forehead: 0.9, teeth: 0.15 },
  think: { browL: 0.75, browR: -0.25, lookX: 0.65, lookY: -0.65, press: 0.35, smile: -0.05, openL: 0.9, openR: 0.85, smirk: -0.2 },
  laugh: { happy: 0.85, smile: 0.9, mopen: 0.4, teeth: 1, blush: 0.25, cheek: 1, browL: 0.55, browR: 0.5, squint: 0.4 },
  rage: { angL: -1, angR: -1, browL: -0.7, browR: -0.6, openL: 0.85, openR: 0.85, squint: 0.4, smile: -0.6, teeth: 1, mopen: 0.15, nose: 0.8, vein: 1, blush: 0.7, pupil: 0.7, forehead: 0.7 },
  pain: { openL: 0.25, openR: 0.18, squint: 1, angL: 0.8, angR: 0.8, browL: 0.15, browR: 0.1, mopen: 0.5, teeth: 1, smile: -0.55, wet: 0.5, forehead: 0.8, nose: 0.4, sweat: 0.6 },
  sadflat: { angL: 0.5, angR: 0.55, browL: 0.1, browR: 0.1, openL: 0.7, openR: 0.7, smile: -0.3, lookY: 0.55, wet: 0.35, shine: 0.8, press: 0.2 },
  smug: { smirk: 0.8, smile: 0.4, browL: 0.35, browR: 0.1, openL: 0.65, openR: 0.65, squint: 0.3, cheek: 0.4, lookY: 0.1 },
  deadshrug: { openL: 0.62, openR: 0.6, browL: 0.55, browR: 0.5, angL: 0.25, angR: 0.2, smile: -0.1, press: 0.5, pupil: 0.9, smirk: 0.35 },
  dazed: { openL: 0.85, openR: 0.85, browL: 0.35, browR: 0.1, lookX: -0.3, lookY: -0.4, mopen: 0.2, smile: 0.1, pupil: 0.8 },
  hope: { browL: 0.6, browR: 0.55, angL: 0.6, angR: 0.6, openL: 1.15, openR: 1.15, shine: 1.8, pupil: 1.3, smile: 0.35, mopen: 0.1, blush: 0.3, wet: 0.6 },
  gasp: { browL: 0.95, browR: 0.9, openL: 1.3, openR: 1.3, pupil: 0.6, mopen: 0.8, teeth: 0.3, smile: -0.05, forehead: 0.7 },
  dreamy: { happy: 0.4, smile: 0.55, blush: 0.65, openL: 0.8, openR: 0.8, browL: 0.45, browR: 0.4, lookY: -0.35, lookX: 0.2, shine: 1.5, cheek: 0.5, angL: 0.2, angR: 0.2 },
  bored: { openL: 0.55, openR: 0.5, browL: -0.2, browR: -0.2, smile: -0.2, press: 0.4, lookY: 0.2, pupil: 0.9 },
  cheer: { happy: 0.9, smile: 1, mopen: 0.7, teeth: 1, blush: 0.3, cheek: 1, browL: 0.8, browR: 0.8 },
  wince: { openL: 0.4, openR: 0.4, squint: 0.8, browL: 0.2, browR: 0.2, angL: 0.7, angR: 0.7, smile: -0.4, teeth: 0.9, mopen: 0.25, nose: 0.5 },
  disgust: { nose: 1, openL: 0.7, openR: 0.7, squint: 0.5, browL: -0.3, browR: -0.3, angL: -0.4, angR: -0.4, smile: -0.5, mopen: 0.2, teeth: 0.6, pale: 0.2 },
};

export function expr(name: string): Expr {
  return { ...NEUTRAL, ...(EX[name] || {}) };
}

// ───────── mouth shapes (lip sync visemes) ─────────
export interface Mouth { open: number; wide: number; round: number; teeth: number; tongue: number; press: number }
export const VIS: Record<string, Mouth> = {
  X: { open: 0, wide: 0, round: 0, teeth: 0, tongue: 0, press: 0 },
  MBP: { open: 0, wide: -0.15, round: 0, teeth: 0, tongue: 0, press: 1 },
  AA: { open: 1, wide: 0.1, round: 0, teeth: 0.45, tongue: 0.55, press: 0 },
  EE: { open: 0.3, wide: 0.95, round: 0, teeth: 1, tongue: 0, press: 0 },
  OO: { open: 0.5, wide: -0.8, round: 1, teeth: 0, tongue: 0.2, press: 0 },
  O: { open: 0.68, wide: -0.35, round: 0.75, teeth: 0.1, tongue: 0.3, press: 0 },
  E: { open: 0.55, wide: 0.5, round: 0, teeth: 0.55, tongue: 0.3, press: 0 },
  TD: { open: 0.34, wide: 0.2, round: 0, teeth: 0.75, tongue: 0.9, press: 0 },
  CH: { open: 0.16, wide: 0.55, round: 0, teeth: 1, tongue: 0, press: 0 },
  K: { open: 0.42, wide: 0, round: 0, teeth: 0.15, tongue: 0.4, press: 0 },
  FV: { open: 0.14, wide: 0.3, round: 0, teeth: 1, tongue: 0, press: 0 },
};
export const MOUTH0: Mouth = VIS.X;

// ───────── character looks ─────────
export type HairStyle = 'quiff' | 'bob' | 'bald' | 'curly' | 'cap' | 'long';
export interface Look {
  skin: string; skinShade: string; hair: string; hairShade: string;
  style: HairStyle; stubble?: number; glasses?: boolean; capCol?: string; lip?: string; eye?: string;
}

export interface HeadOpts {
  x: number; y: number; s: number;
  yaw: number; pitch: number; rot: number;
  look: Look; ex: Expr; mouth: Mouth;
  blinkL: number; blinkR: number; // 0 open … 1 shut
  qx: number; qy: number; // hair spring offset (secondary motion)
  t: number;
  glasses: number;
  loud: number; // mouth amplitude
}

const RX = 84, RY = 96;
const headB = (c: Ctx) => {
  c.moveTo(-RX, -10);
  c.bezierCurveTo(-RX, -70, -52, -RY, 0, -RY);
  c.bezierCurveTo(52, -RY, RX, -70, RX, -10);
  c.bezierCurveTo(RX, 40, 58, RY - 4, 0, RY);
  c.bezierCurveTo(-58, RY - 4, -RX, 40, -RX, -10);
  c.closePath();
};

function eyeShape(c: Ctx, hw: number, hh: number) {
  ell(c, 0, 0, hw, hh);
}

export function drawHead(c: Ctx, o: HeadOpts) {
  const { look, ex } = o;
  const hy = normAng(o.yaw);
  const sH = Math.sin(hy), cH = Math.cos(hy);
  const flat = !!R.flat;
  const skinC = mix(look.skin, '#e9dccb', ex.pale * 0.55);
  const skinS = mix(look.skinShade, '#bfae9d', ex.pale * 0.5);
  const pit = Math.sin(o.pitch) * 42; // features slide down when looking down
  const back = cH < -0.3;

  c.save();
  c.translate(o.x, o.y);
  c.rotate(o.rot);
  c.scale(o.s, o.s);
  // light direction expressed in the head's rotated local space
  const cr = Math.cos(-o.rot), sr = Math.sin(-o.rot);
  const lx = (R.lx * cr - R.ly * sr), ly = (R.lx * sr + R.ly * cr);
  const lw = R.lw / o.s;

  const hairBackB = (cc: Ctx) => {
    const ox = -sH * 16;
    switch (look.style) {
      case 'quiff': ell(cc, ox, -14, 92, 104); break;
      case 'bob': {
        cc.moveTo(ox - 94, -10);
        cc.bezierCurveTo(ox - 100, -118, ox + 100, -118, ox + 94, -10);
        cc.lineTo(ox + 100, 74);
        cc.quadraticCurveTo(ox + 84, 96, ox + 56, 80);
        cc.lineTo(ox - 56, 80);
        cc.quadraticCurveTo(ox - 84, 96, ox - 100, 74);
        cc.closePath();
        break;
      }
      case 'long': {
        cc.moveTo(ox - 92, -10);
        cc.bezierCurveTo(ox - 100, -118, ox + 100, -118, ox + 92, -10);
        cc.lineTo(ox + 96, 150);
        cc.quadraticCurveTo(ox, 170, ox - 96, 150);
        cc.closePath();
        break;
      }
      case 'curly': {
        for (let i = 0; i < 9; i++) {
          const a = Math.PI * (1.05 + (i / 8) * 0.9);
          const px = ox + Math.cos(a) * 82, py = -12 + Math.sin(a) * 92;
          cc.moveTo(px + 38, py);
          cc.arc(px, py, 38, 0, Math.PI * 2);
        }
        break;
      }
      case 'cap': ell(cc, ox, -6, 88, 98); break;
      default: break;
    }
  };

  const hairFrontB = (cc: Ctx) => {
    const sh = -sH * 38; // cap slides to the back of the skull when the head turns
    const qx = o.qx, qy = o.qy;
    switch (look.style) {
      case 'quiff': {
        cc.moveTo(sh - 87, 6);
        cc.bezierCurveTo(sh - 100, -62, sh - 66, -112, sh - 10, -116);
        cc.bezierCurveTo(sh + 6 + qx * 0.3, -134 + qy * 0.5, sh + 54 + qx, -146 + qy, sh + 84 + qx, -112 + qy * 0.6);
        cc.bezierCurveTo(sh + 98, -86, sh + 92, -24, sh + 87, 6);
        cc.bezierCurveTo(sh + 80, -22, sh + 72, -36, sh + 56, -48);
        cc.bezierCurveTo(sh + 30, -64, sh - 10, -66, sh - 36, -54);
        cc.bezierCurveTo(sh - 58, -46, sh - 72, -34, sh - 76, -20);
        cc.closePath();
        break;
      }
      case 'bob': {
        cc.moveTo(sh - 88, 0);
        cc.bezierCurveTo(sh - 96, -76, sh - 60, -112, sh, -112);
        cc.bezierCurveTo(sh + 60, -112, sh + 96, -76, sh + 88, 0);
        cc.bezierCurveTo(sh + 70, -24, sh + 44, -54, sh + 6, -58);
        cc.bezierCurveTo(sh - 30, -52, sh - 60, -26, sh - 88, 0);
        cc.closePath();
        break;
      }
      case 'long': {
        cc.moveTo(sh - 88, 14);
        cc.bezierCurveTo(sh - 96, -76, sh - 60, -112, sh, -112);
        cc.bezierCurveTo(sh + 60, -112, sh + 96, -76, sh + 88, 14);
        cc.bezierCurveTo(sh + 74, -30, sh + 44, -62, sh + 0, -64);
        cc.bezierCurveTo(sh - 44, -62, sh - 74, -30, sh - 88, 14);
        cc.closePath();
        break;
      }
      case 'curly': {
        for (let i = 0; i < 6; i++) {
          const px = sh - 66 + i * 26, py = -64 - Math.sin((i / 5) * Math.PI) * 26;
          cc.moveTo(px + 28, py);
          cc.arc(px, py, 28, 0, Math.PI * 2);
        }
        break;
      }
      case 'bald': {
        for (const s of [-1, 1]) ell(cc, sh * 0.3 + s * 80, -6, 11, 30);
        break;
      }
      case 'cap': {
        cc.moveTo(-90, -22);
        cc.bezierCurveTo(-96, -118, 96, -118, 90, -22);
        cc.bezierCurveTo(50, -34, -50, -34, -90, -22);
        cc.closePath();
        break;
      }
    }
  };

  const hairCol = look.style === 'cap' ? look.hair : look.hair;

  // ── hair (back mass)
  if (look.style !== 'bald') cel(c, hairBackB, hairCol, look.hairShade, 10, lw, lx, ly);

  // ── ears that sit behind the head silhouette
  const earAz = (s: number) => s * (Math.PI / 2) + hy;
  const drawEar = (s: number) => {
    const a = earAz(s);
    const ex_ = Math.sin(a) * (RX + 3);
    const vis = Math.cos(a);
    const w = 8 + Math.abs(vis) * 7;
    cel(c, (cc) => ell(cc, ex_, 10 + pit * 0.3, w, 22), skinC, skinS, 4, lw, lx, ly);
    if (!flat && vis > 0.2) fill(c, (cc) => ell(cc, ex_ + s * -1, 12 + pit * 0.3, w * 0.45, 12), skinS);
  };
  for (const s of [-1, 1]) if (Math.cos(earAz(s)) <= 0.12) drawEar(s);

  // ── skull
  if (back) {
    cel(c, headB, hairCol, look.hairShade, 12, lw, lx, ly);
    for (const s of [-1, 1]) if (Math.cos(earAz(s)) > 0.12) drawEar(s);
    // nape part line
    if (!flat) stroke(c, (cc) => { cc.moveTo(-sH * 10, -90); cc.quadraticCurveTo(-sH * 16 + 6, -40, -sH * 12, 10); }, 3, look.hairShade);
    c.restore();
    return;
  }

  c.beginPath();
  headB(c);
  c.fillStyle = flat ? (R.flat as string) : T(skinC);
  c.fill();
  if (flat) {
    for (const s of [-1, 1]) if (Math.cos(earAz(s)) > 0.12) drawEar(s);
    if (look.style !== 'bald') cel(c, hairFrontB, hairCol, look.hairShade, 10, lw, lx, ly);
    c.restore();
    return;
  }

  // ── features, clipped to the skull
  c.save();
  c.beginPath();
  headB(c);
  c.clip();

  // stubble (flat darker patch with a clean lip window)
  if (look.stubble) {
    const stub = mix(skinC, look.hair, look.stubble);
    const so = sH * 30;
    fill(c, (cc) => {
      cc.moveTo(so - 92, -14);
      cc.quadraticCurveTo(so - 74, 44 + pit * 0.4, so - 30, 42 + pit * 0.4);
      cc.lineTo(so + 30, 42 + pit * 0.4);
      cc.quadraticCurveTo(so + 74, 44 + pit * 0.4, so + 92, -14);
      cc.lineTo(so + 100, 130);
      cc.lineTo(so - 100, 130);
      cc.closePath();
    }, stub);
    fill(c, (cc) => ell(cc, sH * 70, 56 + pit, 38, 22), skinC);
    fill(c, (cc) => ell(cc, sH * 70, 36 + pit, 24, 12), skinC);
  }

  // blush / cheek lift
  const bl = clamp(ex.blush, 0, 1);
  for (const s of [-1, 1]) {
    const a = s * 0.78 + hy;
    const cx = Math.sin(a) * RX * 0.98, vis = Math.cos(a);
    if (vis > 0.1) {
      if (bl > 0.02) fill(c, (cc) => ell(cc, cx, 36 + pit - ex.cheek * 4, 22 * vis, 11), mix(skinC, '#e0505a', 0.35 + 0.5 * bl));
    }
  }

  // forehead lines
  if (ex.forehead > 0.08) {
    for (let i = 0; i < 3; i++) {
      stroke(c, (cc) => { cc.moveTo(-26 + sH * 40, -64 + pit + i * 9); cc.quadraticCurveTo(0 + sH * 40, -70 + pit + i * 9 - ex.forehead * 3, 26 + sH * 40, -64 + pit + i * 9); }, 3, skinS);
    }
  }

  // eyes & brows
  const eyeY = -2 + pit;
  for (const s of [1, -1]) {
    const a = s * 0.47 + hy;
    const vis = Math.cos(a);
    const side = s > 0 ? 'L' : 'R';
    const brow = side === 'L' ? ex.browL : ex.browR;
    const ang = side === 'L' ? ex.angL : ex.angR;
    const op0 = side === 'L' ? ex.openL : ex.openR;
    const blink = side === 'L' ? o.blinkL : o.blinkR;
    // brows: they act WITH the eyes
    const bvis = Math.cos(s * 0.55 + hy);
    if (bvis > 0.05 || vis > 0.05) {
      const bxo = Math.sin(s * 0.82 + hy) * RX * 0.88, bxi = Math.sin(s * 0.14 + hy) * RX * 0.9;
      const by = -44 + pit - brow * 20 - ex.forehead * 3;
      const yo = by + ang * 7 + 2, yi = by - ang * 18 + (ang < 0 ? -ang * 8 : 0);
      stroke(c, (cc) => { cc.moveTo(bxo, yo); cc.quadraticCurveTo((bxo + bxi) / 2, Math.min(yo, yi) - 9 + brow * -2, bxi, yi); }, 12, look.hair);
    }
    if (vis <= 0.06) continue;
    const exx = Math.sin(a) * RX * 0.86;
    c.save();
    c.translate(exx, eyeY);
    c.scale(Math.max(0.2, vis), 1);
    const hw = 25, hh = 29;
    const k = clamp(op0 * (1 - blink), 0, 1.4);
    const wide = k > 1 ? 1 + (k - 1) * 0.3 : 1;
    // sclera
    c.beginPath();
    eyeShape(c, hw, hh * wide);
    c.fillStyle = T('#fffdf6');
    c.fill();
    c.save();
    c.beginPath();
    eyeShape(c, hw, hh * wide);
    c.clip();
    // pupil + catchlights (consistent with the key light: upper-left)
    const pr = 14.5 * ex.pupil * (1 + ex.wet * 0.12);
    const px = ex.lookX * 10 * (s > 0 ? 1 : 1) + 0, py = ex.lookY * 10 + (ex.wet > 0.5 ? 2 : 0);
    fill(c, (cc) => ell(cc, px, py, pr, pr * 1.04), look.eye || '#17101c');
    fill(c, (cc) => ell(cc, px - 4.5, py - 5.5, 4.6 * ex.shine, 4.6 * ex.shine), '#ffffff');
    fill(c, (cc) => ell(cc, px + 5, py + 5, 2.3 * ex.shine, 2.3 * ex.shine), '#ffffff');
    if (ex.wet > 0.05) {
      c.beginPath();
      ell(c, 0, hh * 0.78, hw * 0.9, 7 + ex.wet * 6);
      c.fillStyle = rgba('#a9dcff', 0.5 + ex.wet * 0.3);
      c.fill();
    }
    // lids (skin coloured, flat) — upper lid slants with the emotion, lower lid pushes up on squint / happy
    const cover = (1 - clamp(k, 0, 1)) * (hh * 2) + hh * 0.1 + ex.squint * hh * 0.12;
    const yTop = -hh + cover;
    const inner = -ang * 15 * (k > 0.1 ? 1 : 0.2);
    const outer = ang * 5;
    const yO = yTop + outer, yI = yTop + inner;
        const xOut = (s > 0 ? 1 : -1) * hw * 1.25, xIn = -xOut;
    const closedBulge = (1 - clamp(k, 0, 1)) * 8;
    c.beginPath();
    c.moveTo(xOut, -hh - 12);
    c.lineTo(xOut, yO);
    c.quadraticCurveTo(0, (yO + yI) / 2 - 7 + closedBulge, xIn, yI);
    c.lineTo(xIn, -hh - 12);
    c.closePath();
    c.fillStyle = T(skinC);
    c.fill();
    const lowH = clamp(ex.squint * 0.34 + ex.happy * 0.98 + ex.cheek * 0.04, 0, 1) * hh * 2;
    const arch = ex.happy * hh * 0.7 + 2;
    if (lowH > 1) {
      c.beginPath();
      c.moveTo(-hw * 1.3, hh + 12);
      c.lineTo(-hw * 1.3, hh - lowH + 4);
      c.quadraticCurveTo(0, hh - lowH - arch, hw * 1.3, hh - lowH + 4);
      c.lineTo(hw * 1.3, hh + 12);
      c.closePath();
      c.fillStyle = T(skinC);
      c.fill();
      c.beginPath();
      c.moveTo(-hw * 1.3, hh - lowH + 4);
      c.quadraticCurveTo(0, hh - lowH - arch, hw * 1.3, hh - lowH + 4);
      c.lineWidth = 5;
      c.strokeStyle = R.ink;
      c.stroke();
    }
    c.restore();
    // lid line + outline
    c.beginPath();
    c.moveTo(xOut, yO);
    c.quadraticCurveTo(0, (yO + yI) / 2 - 7 + closedBulge, xIn, yI);
    c.lineWidth = 7.5;
    c.strokeStyle = R.ink;
    c.lineCap = 'round';
    c.stroke();
    if (k > 0.12) {
      c.beginPath();
      eyeShape(c, hw, hh * wide);
      c.lineWidth = 2.6;
      c.stroke();
    }
    // lash flick at the outer corner
    c.beginPath();
    c.moveTo(xOut, yO);
    c.lineTo(xOut + (s > 0 ? 9 : -9), yO - 6);
    c.lineWidth = 5;
    c.stroke();
    c.restore();
    // tear drops running with gravity
    if (ex.wet > 0.8) {
      const ph = (o.t * 0.7 + (s > 0 ? 0 : 0.5)) % 1;
      const tx = exx + s * 6, ty = eyeY + hh + ph * 70;
      fill(c, (cc) => { cc.moveTo(tx, ty - 9); cc.quadraticCurveTo(tx + 6, ty + 2, tx, ty + 7); cc.quadraticCurveTo(tx - 6, ty + 2, tx, ty - 9); }, '#b9e4ff');
    }
  }

  // mouth
  {
    const m = o.mouth;
    const mx = Math.sin(hy) * RX * 0.97, mvis = Math.max(0.16, cH);
    const my = 56 + pit;
    drawMouth(c, mx, my, mvis, m, ex, o.loud);
  }

  // glasses
  if (o.glasses > 0.02) {
    const g = o.glasses;
    const gy = -2 + pit - (1 - g) * 40;
    c.globalAlpha = Math.min(1, g * 1.6);
    for (const s of [1, -1]) {
      const a = s * 0.47 + hy;
      const vis = Math.cos(a);
      if (vis <= 0.05) continue;
      const gx = Math.sin(a) * RX * 0.86;
      c.save();
      c.translate(gx, gy);
      c.scale(Math.max(0.2, vis), 1);
      c.beginPath();
      c.ellipse(0, 0, 37, 36, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(210,235,255,0.28)';
      c.fill();
      c.lineWidth = 7;
      c.strokeStyle = '#161018';
      c.stroke();
      c.beginPath();
      c.moveTo(-18, -22);
      c.lineTo(-4, -26);
      c.lineWidth = 4;
      c.strokeStyle = 'rgba(255,255,255,0.8)';
      c.stroke();
      c.restore();
    }
    if (Math.cos(hy) > 0.2) stroke(c, (cc) => { cc.moveTo(Math.sin(0.47 + hy) * RX * 0.98 - 32 * Math.cos(0.47 + hy), gy - 4); cc.quadraticCurveTo(sH * RX, gy - 14, Math.sin(-0.47 + hy) * RX * 0.98 + 32 * Math.cos(-0.47 + hy), gy - 4); }, 6, '#161018');
    c.globalAlpha = 1;
  }

  // one hard cel shadow shape on the face (right/lower, away from the key light)
  crescent(c, headB, skinS, 13, lx, ly);
  c.restore(); // end clip

  // head outline
  stroke(c, headB, lw);

  c.save();
  c.translate(0,0);
  // nose
  {
    const nx = sH * RX * 0.98;
    const protr = sH * 24 * Math.min(1, Math.abs(sH) * 1.3);
    const wr = ex.nose;
    c.beginPath();
    c.moveTo(nx + sH * 2, 6 + pit);
    c.quadraticCurveTo(nx + protr * 1.1, 24 + pit, nx + protr, 30 + pit);
    c.quadraticCurveTo(nx + protr * 0.5 + (cH > 0.3 ? 10 : 0), 38 + pit, nx + sH * 2 + (cH > 0.3 ? -10 : 0), 34 + pit);
    c.quadraticCurveTo(nx + (cH > 0.3 ? -14 : 0), 26 + pit, nx + sH * 2, 6 + pit);
    c.fillStyle = T(mix(skinC, skinS, 0.55));
    c.fill();
    c.lineWidth = 3.6;
    c.strokeStyle = R.ink;
    c.lineJoin = 'round';
    c.stroke();
    if (wr > 0.1 && cH > 0.2) {
      for (const s of [-1, 1]) stroke(c, (cc) => { cc.moveTo(nx + s * 8, 8 + pit); cc.quadraticCurveTo(nx + s * 14, 0 + pit - wr * 3, nx + s * 22, 6 + pit); }, 3, R.ink);
    }
  }

  c.restore();

  // anger vein + sweat (cartoon, drawn outside the clip)
  if (ex.vein > 0.2) {
    const vx = 46 + sH * 20, vy = -62 + pit;
    const sc = 0.7 + ex.vein * 0.5;
    stroke(c, (cc) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.3; cc.moveTo(vx, vy); cc.quadraticCurveTo(vx + Math.cos(a + 0.5) * 8 * sc, vy + Math.sin(a + 0.5) * 8 * sc, vx + Math.cos(a) * 15 * sc, vy + Math.sin(a) * 15 * sc); } }, 5, '#d1262d');
  }
  if (ex.sweat > 0.1) {
    for (let i = 0; i < 2; i++) {
      const ph = (o.t * 0.9 + i * 0.5) % 1;
      const sx = (i ? -1 : 1) * (RX + 16) + (i ? -1 : 1) * ph * 10, sy = -40 + ph * 90;
      c.globalAlpha = Math.min(1, ex.sweat * (1 - ph * 0.6));
      fill(c, (cc) => { cc.moveTo(sx, sy - 14); cc.quadraticCurveTo(sx + 10, sy + 4, sx, sy + 12); cc.quadraticCurveTo(sx - 10, sy + 4, sx, sy - 14); }, '#bfe6ff');
      stroke(c, (cc) => { cc.moveTo(sx, sy - 14); cc.quadraticCurveTo(sx + 10, sy + 4, sx, sy + 12); cc.quadraticCurveTo(sx - 10, sy + 4, sx, sy - 14); }, 2.5);
      c.globalAlpha = 1;
    }
  }

  // ears in front when the head is turned
  for (const s of [-1, 1]) if (Math.cos(earAz(s)) > 0.12) drawEar(s);

  // ── hair front
  if (look.style === 'cap') {
    const capCol = look.capCol || '#3a7bd5';
    cel(c, hairFrontB, capCol, mix(capCol, '#000000', 0.28), 10, lw, lx, ly);
    cel(c, (cc) => ell(cc, sH * 46, -30, 62, 13), mix(capCol, '#000000', 0.12), mix(capCol, '#000000', 0.38), 5, lw, lx, ly);
  } else if (look.style !== 'bald' || true) {
    cel(c, hairFrontB, hairCol, look.hairShade, 10, lw, lx, ly);
    // glossy cel highlight on hair
    if (look.style === 'quiff' || look.style === 'bob' || look.style === 'long') {
      const sh = -sH * 38;
      stroke(c, (cc) => { cc.moveTo(sh - 30, -92); cc.quadraticCurveTo(sh + 6, -112, sh + 44, -104); }, 5, mix(look.hair, '#ffffff', 0.35));
    }
    if (look.style === 'bald') {
      fill(c, (cc) => ell(cc, -22 - sH * 10, -66, 15, 7, -0.5), mix(skinC, '#ffffff', 0.35));
    }
  }
  c.restore();
}

function drawMouth(c: Ctx, cx: number, cy: number, sx: number, m: Mouth, ex: Expr, loud: number) {
  const wide = clamp(m.wide + ex.mw, -1, 1.2);
  const roundK = m.round;
  const press = Math.max(m.press, ex.press * (m.open < 0.05 ? 1 : 0));
  let hw = 25 * (1 + wide * 0.5) * (1 - roundK * 0.3) * (1 - press * 0.22);
  const open = clamp((m.open * loud + ex.mopen * (1 - Math.min(1, m.open * 1.4))), 0, 1.25);
  const sm = ex.smile, sk = ex.smirk;
  const yL = -sm * 11 - Math.max(sk, 0) * 10 + Math.max(-sk, 0) * 3 + press * 2 * (sm < 0 ? 1 : 0);
  const yR = -sm * 11 - Math.max(-sk, 0) * 10 + Math.max(sk, 0) * 3 + press * 2 * (sm < 0 ? 1 : 0);
  c.save();
  c.translate(cx, cy);
  c.scale(sx, 1);
  const xl = hw, xr = -hw;
  const inkc = R.ink;
  if (open < 0.07) {
    c.beginPath();
    c.moveTo(xr, yR);
    c.quadraticCurveTo(0, (yL + yR) / 2 + sm * 15 + 3 + (sm < 0 ? -sm * -4 : 0) * 0, xl, yL);
    c.lineWidth = 5.4 + press * 1.5;
    c.strokeStyle = inkc;
    c.lineCap = 'round';
    c.stroke();
    // smile creases / cheek lines show the smile reaches the eyes
    if (sm > 0.35) {
      for (const s of [-1, 1]) stroke(c, (cc) => { const yy = s > 0 ? yL : yR; cc.moveTo(s * (hw + 6), yy - 6); cc.quadraticCurveTo(s * (hw + 13), yy + 2, s * (hw + 8), yy + 11); }, 3.4);
    }
    c.restore();
    return;
  }
  const base = (yL + yR) / 2;
  const uTop = base - open * 7 - 1;
  const lBot = base + open * (30 + roundK * 4) + 5;
  const shape: Build2 = (cc) => {
    cc.moveTo(xr, yR);
    cc.bezierCurveTo(xr * 0.5, uTop - 3 - roundK * 8, xl * 0.5, uTop - 3 - roundK * 8, xl, yL);
    cc.bezierCurveTo(xl * (0.85 - roundK * 0.1), lBot + roundK * 6, xr * (0.85 - roundK * 0.1), lBot + roundK * 6, xr, yR);
    cc.closePath();
  };
  c.beginPath();
  shape(c);
  c.fillStyle = T('#40101e');
  c.fill();
  c.save();
  c.clip();
  if (m.tongue + ex.tongue > 0.05) {
    const tg = clamp(m.tongue + ex.tongue, 0, 1);
    c.beginPath();
    c.ellipse(0, lBot - 6, hw * 0.55, 6 + 9 * tg * Math.min(1, open * 1.5), 0, 0, Math.PI * 2);
    c.fillStyle = T('#e7707e');
    c.fill();
  }
  const teeth = clamp(m.teeth + ex.teeth, 0, 1);
  if (teeth > 0.05) {
    c.fillStyle = T('#fffdf5');
    c.beginPath();
    c.rect(-hw * 1.1, uTop - 4, hw * 2.2, 10 + teeth * 6);
    c.fill();
    if (teeth > 0.7 && open > 0.3) {
      c.beginPath();
      c.rect(-hw * 0.8, lBot - 12, hw * 1.6, 9);
      c.fill();
    }
    c.beginPath();
    c.moveTo(-hw, uTop + 7 + teeth * 6);
    c.lineTo(hw, uTop + 7 + teeth * 6);
    c.lineWidth = 2;
    c.strokeStyle = 'rgba(40,16,30,0.55)';
    c.stroke();
  }
  c.restore();
  c.beginPath();
  shape(c);
  c.lineWidth = 5;
  c.strokeStyle = inkc;
  c.lineJoin = 'round';
  c.stroke();
  if (sm > 0.45) {
    for (const s of [-1, 1]) stroke(c, (cc) => { const yy = s > 0 ? yL : yR; cc.moveTo(s * (hw + 6), yy - 8); cc.quadraticCurveTo(s * (hw + 14), yy + 2, s * (hw + 8), yy + 12); }, 3.4);
  }
  c.restore();
  void lerp; void spline; void (null as unknown as V2);
}
type Build2 = (c: Ctx) => void;
