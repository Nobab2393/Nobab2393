// Face acting system: continuous expression parameters + head renderer (cel-shaded).
import { C, INK, SHADOW_DIR, LIGHT, TAU, clamp, mix, style, type Ctx } from './core';

export interface Face {
  eyeL: number; // 0 closed .. 1 open .. 1.3 wide
  eyeR: number;
  happy: number; // cheek-pushed smiling eyes
  squint: number; // lower lid raise
  browL: number; // raise -1..1
  browR: number;
  angL: number; // +angry / -sad (inner corner)
  angR: number;
  pupX: number;
  pupY: number;
  pupS: number;
  mouthOpen: number;
  mouthW: number;
  smileL: number;
  smileR: number;
  teeth: number;
  tongue: number;
  blush: number;
  red: number;
  pale: number;
  sweat: number;
  tears: number;
  wet: number;
  nose: number;
  lines: number;
  vein: number;
  cheek: number;
  tilt: number;
  chin: number;
}

export const NEUTRAL: Face = {
  eyeL: 1, eyeR: 1, happy: 0, squint: 0, browL: 0, browR: 0, angL: 0, angR: 0,
  pupX: 0, pupY: 0, pupS: 1, mouthOpen: 0, mouthW: 1, smileL: 0.08, smileR: 0.05,
  teeth: 0, tongue: 0, blush: 0, red: 0, pale: 0, sweat: 0, tears: 0, wet: 0,
  nose: 0, lines: 0, vein: 0, cheek: 0, tilt: 0, chin: 0,
};

export const PRESETS: Record<string, Partial<Face>> = {
  neutral: {},
  deadpan: { eyeL: 0.7, eyeR: 0.68, browL: -0.2, browR: -0.12, smileL: -0.08, smileR: -0.05, pupS: 0.95, mouthW: 0.85 },
  joy: { happy: 0.6, eyeL: 0.9, eyeR: 0.9, squint: 0.5, browL: 0.55, browR: 0.42, smileL: 0.9, smileR: 0.75, mouthOpen: 0.35, teeth: 0.8, cheek: 1, blush: 0.2, mouthW: 1.25 },
  laugh: { happy: 1, eyeL: 0.8, eyeR: 0.8, squint: 0.9, browL: 0.65, browR: 0.5, smileL: 1, smileR: 0.9, mouthOpen: 0.95, mouthW: 1.4, teeth: 1, tongue: 0.8, cheek: 1, tilt: 0.1, tears: 0.2, wet: 0.6, chin: 0.5 },
  grin: { happy: 0.2, squint: 0.4, browL: 0.3, browR: 0.2, smileL: 1, smileR: 0.95, mouthOpen: 0.12, mouthW: 1.4, teeth: 1, cheek: 0.8 },
  smirk: { eyeL: 0.82, eyeR: 0.62, browL: 0.55, browR: -0.1, angR: 0.3, smileL: -0.05, smileR: 0.95, mouthW: 0.95, squint: 0.3, tilt: -0.06, chin: 0.2 },
  sad: { eyeL: 0.62, eyeR: 0.58, browL: 0.25, browR: 0.2, angL: -1, angR: -0.9, pupY: 0.5, smileL: -0.75, smileR: -0.6, wet: 0.8, tilt: -0.07, mouthW: 0.8, lines: 0.4, chin: -0.5 },
  cry: { eyeL: 0.35, eyeR: 0.32, squint: 0.7, browL: 0.3, browR: 0.3, angL: -1.1, angR: -1.1, mouthOpen: 0.6, mouthW: 1.1, smileL: -0.95, smileR: -0.9, tears: 1, wet: 1, teeth: 0.3, lines: 0.5, blush: 0.3 },
  angry: { eyeL: 0.72, eyeR: 0.7, squint: 0.5, browL: -0.45, browR: -0.5, angL: 1, angR: 1, smileL: -0.5, smileR: -0.55, mouthOpen: 0.1, teeth: 0.8, nose: 0.6, red: 0.5, lines: 0.3 },
  rage: { eyeL: 0.8, eyeR: 0.78, squint: 0.4, browL: -0.7, browR: -0.7, angL: 1.3, angR: 1.3, mouthOpen: 0.7, mouthW: 1.3, teeth: 1, smileL: -0.6, smileR: -0.6, nose: 1, red: 1, vein: 1, lines: 0.7 },
  fear: { eyeL: 1.25, eyeR: 1.22, browL: 0.85, browR: 0.8, angL: -0.6, angR: -0.6, pupS: 0.55, mouthOpen: 0.3, mouthW: 0.75, smileL: -0.4, smileR: -0.35, pale: 1, sweat: 1, lines: 0.5, chin: -0.2 },
  terror: { eyeL: 1.32, eyeR: 1.3, browL: 1, browR: 1, angL: -0.7, angR: -0.7, pupS: 0.4, mouthOpen: 1, mouthW: 0.95, smileL: -0.2, smileR: -0.2, pale: 1, sweat: 1, teeth: 0.5, lines: 0.6 },
  shock: { eyeL: 1.28, eyeR: 1.25, browL: 1, browR: 0.95, pupS: 0.6, mouthOpen: 0.75, mouthW: 0.72, smileL: 0, smileR: 0, chin: 0.3, lines: 0.4 },
  disgust: { eyeL: 0.55, eyeR: 0.55, squint: 0.8, browL: -0.4, browR: -0.35, angL: 0.5, angR: 0.5, nose: 1, smileL: -0.85, smileR: -0.5, mouthOpen: 0.2, teeth: 0.6, tilt: -0.1, mouthW: 0.9 },
  thinking: { eyeL: 0.8, eyeR: 0.75, browL: 0.6, browR: -0.2, angR: 0.4, pupX: 0.6, pupY: -0.7, mouthW: 0.55, smileL: -0.2, smileR: 0.1, tilt: 0.12, lines: 0.3 },
  shame: { eyeL: 0.6, eyeR: 0.6, pupY: 0.8, angL: -0.8, angR: -0.8, browL: 0.15, browR: 0.1, smileL: -0.3, smileR: -0.3, mouthW: 0.6, blush: 1, chin: -0.8, tilt: -0.05 },
  suspicious: { eyeL: 0.55, eyeR: 0.5, squint: 0.5, browL: 0.6, browR: -0.4, angR: 0.6, pupX: 0.8, smileL: 0.1, smileR: -0.1, mouthW: 0.8 },
  sleepy: { eyeL: 0.35, eyeR: 0.33, browL: -0.3, browR: -0.3, smileL: -0.1, smileR: -0.1, mouthOpen: 0.15, tilt: 0.05 },
  bored: { eyeL: 0.5, eyeR: 0.48, browL: -0.4, browR: -0.35, smileL: -0.2, smileR: -0.2, mouthW: 0.8 },
  love: { happy: 0.3, eyeL: 0.82, eyeR: 0.82, browL: 0.3, browR: 0.3, angL: -0.3, angR: -0.3, smileL: 0.6, smileR: 0.6, blush: 1, mouthW: 0.9, wet: 0.4, tilt: 0.08 },
  cunning: { eyeL: 0.6, eyeR: 0.6, squint: 0.6, angL: 0.8, angR: 0.5, browL: -0.1, browR: 0.1, smileL: 0.8, smileR: 0.95, teeth: 1, mouthW: 1.25, mouthOpen: 0.1 },
  plead: { eyeL: 1.1, eyeR: 1.1, browL: 0.5, browR: 0.5, angL: -1, angR: -1, smileL: -0.4, smileR: -0.4, wet: 1, pupS: 1.3, mouthW: 0.7 },
  excited: { eyeL: 1.12, eyeR: 1.12, browL: 0.85, browR: 0.8, smileL: 1, smileR: 0.9, mouthOpen: 0.5, teeth: 1, cheek: 0.7, pupS: 1.15, blush: 0.2, mouthW: 1.2 },
  helpless: { eyeL: 1.18, eyeR: 1.15, browL: 0.7, browR: 0.7, angL: -0.7, angR: -0.7, smileL: 0.55, smileR: 0.45, mouthOpen: 0.3, teeth: 0.5, wet: 0.7, sweat: 0.5, pupS: 1.2, mouthW: 1.0, lines: 0.3 },
  panic: { eyeL: 1.3, eyeR: 1.28, browL: 1, browR: 1, angL: -0.9, angR: -0.9, pupS: 0.45, mouthOpen: 0.9, mouthW: 0.9, smileL: -0.5, smileR: -0.5, pale: 1, sweat: 1, lines: 0.7 },
  whisper: { eyeL: 1.1, eyeR: 1.05, browL: 0.4, browR: 0.3, mouthOpen: 0.12, mouthW: 0.6, smileL: 0, smileR: 0, pupX: 0.3 },
};

export function faceOf(name: string, k = 1): Face {
  const p = PRESETS[name] || {};
  const out = { ...NEUTRAL } as Face;
  (Object.keys(p) as (keyof Face)[]).forEach((key) => {
    out[key] = NEUTRAL[key] + ((p[key] as number) - NEUTRAL[key]) * k;
  });
  return out;
}

export interface HeadSpec {
  skin: string;
  skinSh: string;
  hair: string;
  hairHi: string;
  style: 'quiff' | 'bald' | 'long' | 'cap' | 'hijab' | 'bun' | 'bob';
  brow: string;
  cap?: string;
  glasses?: boolean;
  mustache?: boolean;
  lip?: string;
}

export interface HeadOpts {
  x: number;
  y: number;
  r: number;
  rot: number;
  turn: number; // -1 (left) .. 0 front .. 1 (right)
  back?: boolean;
  tuft?: number; // hair tuft rotation spring
  tuftY?: number;
  t?: number;
  noFace?: boolean;
}

const WHITE = '#fbf8f0';
const IRIS = '#3b2417';

function headPath(ctx: Ctx, rx: number, ry: number) {
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.bezierCurveTo(rx * 0.62, -ry, rx, -ry * 0.55, rx, -ry * 0.05);
  ctx.bezierCurveTo(rx, ry * 0.55, rx * 0.55, ry, 0, ry);
  ctx.bezierCurveTo(-rx * 0.55, ry, -rx, ry * 0.55, -rx, -ry * 0.05);
  ctx.bezierCurveTo(-rx, -ry * 0.55, -rx * 0.62, -ry, 0, -ry);
  ctx.closePath();
}

function fillOutline(ctx: Ctx, fill: string, lw = 5) {
  ctx.fillStyle = C(fill);
  ctx.fill();
  if (!style.sil) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = C(INK);
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function drawHead(ctx: Ctx, spec: HeadSpec, f: Face, o: HeadOpts) {
  const R = o.r;
  const rx = R * 0.96;
  const ry = R * 1.04;
  const turn = clamp(o.turn, -1, 1);
  const t = o.t || 0;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.rot + f.tilt);
  const lw = Math.max(3, R * 0.045);
  // light direction in head-local space (so cel shading sweeps when the head turns)
  const ca = Math.cos(-(o.rot + f.tilt));
  const sa = Math.sin(-(o.rot + f.tilt));
  const ldx = LIGHT[0] * ca - LIGHT[1] * sa;
  const ldy = LIGHT[0] * sa + LIGHT[1] * ca;

  const skin = mix(mix(spec.skin, '#d9473d', f.red * 0.5), '#cdbfa0', f.pale * 0.55);
  const skinSh = mix(mix(spec.skinSh, '#a82f30', f.red * 0.5), '#9c9078', f.pale * 0.55);
  const hairC = spec.hair;

  // ----- back hair -----
  const st = spec.style;
  if (st === 'long' || st === 'bob') {
    const len = st === 'long' ? ry * 2.0 : ry * 1.15;
    ctx.beginPath();
    ctx.moveTo(-rx * 1.12, -ry * 0.2);
    ctx.bezierCurveTo(-rx * 1.3, ry * 0.8, -rx * 1.2, len, -rx * 0.7, len);
    ctx.lineTo(rx * 0.7, len);
    ctx.bezierCurveTo(rx * 1.2, len, rx * 1.3, ry * 0.8, rx * 1.12, -ry * 0.2);
    ctx.bezierCurveTo(rx * 1.2, -ry * 1.2, -rx * 1.2, -ry * 1.2, -rx * 1.12, -ry * 0.2);
    fillOutline(ctx, hairC, lw);
  }
  if (st === 'hijab') {
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.15, rx * 1.2, ry * 1.2, 0, 0, TAU);
    fillOutline(ctx, spec.cap || '#7a3b8c', lw);
  }
  if (st === 'bun') {
    ctx.beginPath();
    ctx.arc(0, -ry * 1.22, R * 0.34, 0, TAU);
    fillOutline(ctx, hairC, lw);
  }
  // ears
  for (const s of [-1, 1]) {
    if (turn * s > 0.55 && !o.back) continue;
    const ex = s * rx * 0.97 + turn * s * -2;
    ctx.beginPath();
    ctx.ellipse(ex, ry * 0.08, R * 0.16, R * 0.22, 0, 0, TAU);
    fillOutline(ctx, skin, lw * 0.8);
    if (!style.sil) {
      ctx.beginPath();
      ctx.ellipse(ex + s * 2, ry * 0.1, R * 0.07, R * 0.12, 0, 0, TAU);
      ctx.fillStyle = C(skinSh);
      ctx.fill();
    }
  }
  // ----- head shape -----
  headPath(ctx, rx, ry);
  fillOutline(ctx, o.back ? hairC : skin, lw);
  if (o.back) {
    if (!style.sil) {
      // back-of-head cel highlight and hair swirl
      ctx.save();
      headPath(ctx, rx, ry);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(-rx * 0.35, -ry * 0.45, R * 0.55, Math.PI * 0.9, Math.PI * 1.7);
      ctx.strokeStyle = C(spec.hairHi);
      ctx.lineWidth = R * 0.12;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (style.sil) {
    drawHairFront(ctx, spec, rx, ry, R, o, lw, skin);
    ctx.restore();
    return;
  }

  // cel shadow on head (one hard crescent on the side away from the light)
  ctx.save();
  headPath(ctx, rx, ry);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(-rx * 2, -ry * 2, rx * 4, ry * 4);
  ctx.ellipse(ldx * R * 0.2, ldy * R * 0.16, rx * 1.02, ry * 1.0, 0, 0, TAU);
  ctx.fillStyle = C(skinSh);
  ctx.fill('evenodd');
  // forehead shadow under fringe
  if (spec.style !== 'bald' && spec.style !== 'cap') {
    ctx.beginPath();
    ctx.rect(-rx, -ry * 0.62, rx * 2, ry * 0.3);
    ctx.fillStyle = C(skinSh);
    ctx.globalAlpha = 0.0; // fringe draws its own shadow
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  const tx = turn * R * 0.42;
  const chinShift = f.chin * R * 0.06;
  const ey = -R * 0.02 + chinShift;
  const ed = R * 0.37 * (1 - 0.18 * Math.abs(turn));
  const eyes: [number, number][] = [
    [-1, f.eyeL],
    [1, f.eyeR],
  ];

  // blush / cheek colour
  if (f.blush > 0.02) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(tx + s * R * 0.55 * (1 - 0.25 * Math.abs(turn)), R * 0.3 + chinShift, R * 0.17, R * 0.1, 0, 0, TAU);
      ctx.fillStyle = mix(skin, '#e8455b', f.blush * 0.6);
      ctx.fill();
    }
  }
  // nose
  {
    const nx = tx * 1.35;
    const ny = R * 0.16 + chinShift;
    const dir = turn >= 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(nx - dir * R * 0.015, ny - R * 0.15);
    ctx.quadraticCurveTo(nx + dir * R * (0.05 + Math.abs(turn) * 0.1), ny - R * 0.02, nx + dir * R * 0.02, ny + R * 0.04);
    ctx.quadraticCurveTo(nx - R * 0.03, ny + R * 0.07, nx - R * 0.08 - f.nose * R * 0.03, ny + R * 0.03);
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = lw * 0.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (f.nose > 0.1) {
      // wrinkle across the bridge
      ctx.lineWidth = lw * 0.55;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(nx - R * 0.1, ny - R * (0.16 + i * 0.05));
        ctx.quadraticCurveTo(nx, ny - R * (0.21 + i * 0.05), nx + R * 0.1, ny - R * (0.16 + i * 0.05));
        ctx.globalAlpha = clamp(f.nose, 0, 1);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }
  // eyes
  for (const [s, open] of eyes) {
    const ws = 1 - 0.38 * Math.max(0, turn * s) + 0.1 * Math.max(0, -turn * s);
    const o2 = clamp(open, 0, 1.32);
    const wide = Math.max(0, o2 - 1);
    const rxE = R * 0.185 * ws * (1 + wide * 0.25);
    const ryE = R * 0.255 * (1 + wide * 0.55);
    const cx = tx + s * ed * (0.4 + 0.6 * ws) + (s * turn > 0 ? -turn * s * R * 0.04 : 0);
    const cy = ey;
    const angry = s < 0 ? f.angL : f.angR;
    const slant = clamp(angry, -1.3, 1.3);
    const dr = (1 - Math.min(1, o2)) * ryE * 1.3 + f.happy * ryE * 0.45;
    const br = ryE * 2 * (f.squint * 0.19 + f.happy * 0.5 + (1 - Math.min(1, o2)) * 0.35 + (s < 0 ? 0 : 0));
    const innerX = cx - s * rxE;
    const outerX = cx + s * rxE;
    const topY = cy - ryE;
    const lidIn = topY + dr + slant * ryE * 0.5;
    const lidOut = topY + dr - slant * ryE * 0.3;
    const lidMid = (lidIn + lidOut) / 2 - ryE * 0.22 * (o2 > 0.45 ? 1 : (o2 - 0.05) / 0.4) + (o2 < 0.15 ? ryE * 0.18 * (1 - o2 / 0.15) : 0);

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rxE, ryE, 0, 0, TAU);
    ctx.clip();
    ctx.fillStyle = WHITE;
    ctx.fillRect(cx - rxE * 1.3, cy - ryE * 1.3, rxE * 2.6, ryE * 2.6);
    // eye shadow under lid
    ctx.fillStyle = '#d9d4e6';
    ctx.beginPath();
    ctx.ellipse(cx, cy - ryE * 0.4, rxE * 1.1, ryE * 0.55, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = WHITE;
    ctx.fillRect(cx - rxE * 1.3, cy + ryE * 0.05, rxE * 2.6, ryE * 2);
    // iris / pupil
    const pr = rxE * 0.78 * f.pupS * (1 + wide * 0.1);
    const px = cx + clamp(f.pupX, -1, 1) * rxE * 0.42 + turn * rxE * 0.15;
    const py = cy + clamp(f.pupY, -1, 1) * ryE * 0.4;
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr * 1.18, 0, 0, TAU);
    ctx.fillStyle = IRIS;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 0.58, pr * 0.7, 0, 0, TAU);
    ctx.fillStyle = INK;
    ctx.fill();
    // catchlights follow the main light (top-left) and dim with sadness
    const shine = clamp(1 - Math.max(0, -slant) * 0.35 + f.wet * 0.2, 0.3, 1);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = shine;
    ctx.beginPath();
    ctx.arc(px + ldx * pr * 0.42, py + ldy * pr * 0.42, pr * 0.27, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px - ldx * pr * 0.4, py - ldy * pr * 0.4, pr * 0.12, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    // wet shine band
    if (f.wet > 0.05) {
      ctx.fillStyle = mix('#fbf8f0', '#9ad5ff', 0.7);
      ctx.globalAlpha = clamp(f.wet, 0, 1) * 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, cy + ryE * 0.78, rxE * 1.05, ryE * 0.22 * (0.6 + f.wet * 0.8), 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // upper lid (skin) with slant
    ctx.beginPath();
    ctx.moveTo(outerX + s * rxE * 0.3, topY - ryE * 0.6);
    ctx.lineTo(innerX - s * rxE * 0.3, topY - ryE * 0.6);
    ctx.lineTo(innerX - s * rxE * 0.3, lidIn);
    ctx.lineTo(innerX, lidIn);
    ctx.quadraticCurveTo((innerX + outerX) / 2, lidMid * 2 - (lidIn + lidOut) / 2, outerX, lidOut);
    ctx.lineTo(outerX + s * rxE * 0.3, lidOut);
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();
    // lower lid
    if (br > 0.5) {
      const by = cy + ryE - br;
      ctx.beginPath();
      ctx.moveTo(outerX + s * rxE * 0.3, cy + ryE * 1.6);
      ctx.lineTo(outerX + s * rxE * 0.3, by + ryE * 0.1);
      ctx.lineTo(outerX, by + ryE * 0.1);
      ctx.quadraticCurveTo(cx, by - Math.min(br, ryE) * (0.45 + f.happy * 0.5), innerX, by + ryE * 0.1);
      ctx.lineTo(innerX - s * rxE * 0.3, by + ryE * 0.1);
      ctx.lineTo(innerX - s * rxE * 0.3, cy + ryE * 1.6);
      ctx.closePath();
      ctx.fillStyle = skin;
      ctx.fill();
      ctx.strokeStyle = C(INK);
      ctx.lineWidth = lw * 0.55;
      ctx.stroke();
    }
    ctx.restore();
    // lid line (the thick lash line)
    ctx.beginPath();
    ctx.moveTo(innerX, lidIn);
    ctx.quadraticCurveTo((innerX + outerX) / 2, lidMid * 2 - (lidIn + lidOut) / 2, outerX, lidOut);
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = lw * (o2 < 0.2 ? 1.3 : 1.15);
    ctx.lineCap = 'round';
    ctx.stroke();
    // lash flick at outer end
    ctx.beginPath();
    ctx.moveTo(outerX, lidOut);
    ctx.lineTo(outerX + s * rxE * 0.35, lidOut - ryE * 0.18);
    ctx.lineWidth = lw * 0.9;
    ctx.stroke();
    // eye outline (thin)
    if (o2 > 0.25 && br < ryE * 0.3) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rxE, ryE, 0, 0.05 * Math.PI, 0.95 * Math.PI);
      ctx.lineWidth = lw * 0.5;
      ctx.stroke();
    }
    // cheek lift line under smiling eye
    if (f.cheek > 0.2) {
      ctx.beginPath();
      ctx.arc(cx, cy + ryE * 1.25, rxE * 0.95, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.strokeStyle = C(skinSh);
      ctx.lineWidth = lw * 0.8;
      ctx.globalAlpha = clamp(f.cheek, 0, 1);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // eyebrows (act WITH the eyes)
    const braise = s < 0 ? f.browL : f.browR;
    const by0 = -R * 0.43 + chinShift;
    const lift = braise * R * 0.17;
    const inX = tx + s * ed * 0.3 * (0.4 + 0.6 * ws);
    const outX = tx + s * (ed + rxE * 1.25) * (0.35 + 0.65 * ws);
    const inY = by0 - lift + slant * R * 0.11;
    const outY = by0 - lift - slant * R * 0.055 + (slant < 0 ? 0 : 0);
    const archBrow = R * (0.045 - Math.max(0, slant) * 0.03 + Math.max(0, braise) * 0.02);
    // brow as tapered thick stroke
    ctx.beginPath();
    ctx.moveTo(inX, inY);
    ctx.quadraticCurveTo((inX + outX) / 2, (inY + outY) / 2 - archBrow, outX, outY);
    ctx.strokeStyle = C(spec.brow);
    ctx.lineWidth = R * 0.085;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // forehead lines + vein
  if (f.lines > 0.1) {
    ctx.strokeStyle = C(skinSh);
    ctx.lineWidth = lw * 0.6;
    ctx.globalAlpha = clamp(f.lines, 0, 1);
    for (let i = 0; i < 3; i++) {
      const yy = -R * (0.62 + i * 0.07) + chinShift;
      ctx.beginPath();
      ctx.moveTo(tx - R * (0.3 - i * 0.04), yy);
      ctx.quadraticCurveTo(tx, yy - R * 0.04, tx + R * (0.3 - i * 0.04), yy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (f.vein > 0.3) {
    ctx.strokeStyle = '#c2252b';
    ctx.lineWidth = lw * 0.7;
    const vx = tx + R * 0.52;
    const vy = -R * 0.66;
    ctx.beginPath();
    ctx.moveTo(vx - 10, vy - 4);
    ctx.quadraticCurveTo(vx, vy + 4, vx + 10, vy - 6);
    ctx.moveTo(vx - 4, vy - 14);
    ctx.quadraticCurveTo(vx + 2, vy, vx - 2, vy + 12);
    ctx.stroke();
  }

  // mouth
  drawMouth(ctx, spec, f, R, tx, R * 0.52 + chinShift, skinSh, lw);

  // hair front + accessories
  drawHairFront(ctx, spec, rx, ry, R, o, lw, skin);
  if (spec.glasses) {
    ctx.strokeStyle = C('#222');
    ctx.lineWidth = lw * 0.9;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(tx + s * ed * 0.95, ey, R * 0.27, R * 0.28, 0, 0, TAU);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(tx - ed * 0.95 + R * 0.27, ey);
    ctx.lineTo(tx + ed * 0.95 - R * 0.27, ey);
    ctx.stroke();
  }
  // sweat beads on the temple (cartoon): bob with time
  if (f.sweat > 0.1) {
    const a = clamp(f.sweat, 0, 1);
    for (let i = 0; i < 2; i++) {
      const sx = (i === 0 ? 1 : -1) * rx * (0.86 + 0.08 * Math.sin(t * 7 + i));
      const sy = -R * 0.42 + ((t * 60 + i * 40) % 80) * 0.5 * (a > 0.8 ? 1 : 0.3);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.14);
      ctx.quadraticCurveTo(R * 0.1, -R * 0.02, 0, R * 0.05);
      ctx.quadraticCurveTo(-R * 0.1, -R * 0.02, 0, -R * 0.14);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#9fdcff';
      ctx.fill();
      ctx.lineWidth = lw * 0.6;
      ctx.strokeStyle = C(INK);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawMouth(ctx: Ctx, spec: HeadSpec, f: Face, R: number, tx: number, my: number, skinSh: string, lw: number) {
  const hw = R * 0.27 * clamp(f.mouthW, 0.3, 1.6);
  const cl = my - f.smileL * R * 0.12;
  const cr = my - f.smileR * R * 0.12;
  const avg = (f.smileL + f.smileR) / 2;
  const openH = clamp(f.mouthOpen, 0, 1.1) * R * 0.38;
  const ctrlU = my + avg * R * 0.17 + (openH > 1 ? -R * 0.02 : 0);
  const lx = tx - hw;
  const rx = tx + hw;
  if (spec.mustache) {
    ctx.beginPath();
    ctx.moveTo(tx, my - R * 0.2);
    ctx.quadraticCurveTo(tx - hw * 0.9, my - R * 0.26, tx - hw * 1.15, my - R * 0.08 + (cl - my) * 0.5);
    ctx.quadraticCurveTo(tx - hw * 0.4, my - R * 0.13, tx, my - R * 0.12);
    ctx.quadraticCurveTo(tx + hw * 0.4, my - R * 0.13, tx + hw * 1.15, my - R * 0.08 + (cr - my) * 0.5);
    ctx.quadraticCurveTo(tx + hw * 0.9, my - R * 0.26, tx, my - R * 0.2);
    ctx.fillStyle = C(spec.hair);
    ctx.fill();
  }
  if (openH < 1.5) {
    // closed / pressed lips
    ctx.beginPath();
    ctx.moveTo(lx, cl);
    ctx.quadraticCurveTo(tx, ctrlU + R * 0.015, rx, cr);
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = lw * 1.15;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (f.teeth > 0.5 && f.mouthOpen > 0.02) {
      // clenched teeth sliver
    }
  } else {
    const ctrlL = ctrlU + openH * 2;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(lx, cl);
      ctx.quadraticCurveTo(tx, ctrlU, rx, cr);
      ctx.quadraticCurveTo(tx, ctrlL, lx, cl);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = C('#4a0f1e');
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    const upperMid = 0.25 * cl + 0.5 * ctrlU + 0.25 * cr;
    if (f.teeth > 0.05) {
      ctx.fillStyle = WHITE;
      ctx.fillRect(lx - 4, upperMid - 4, hw * 2 + 8, 4 + openH * (0.3 + f.teeth * 0.45));
    }
    if (f.tongue > 0.05 || openH > R * 0.2) {
      ctx.beginPath();
      ctx.ellipse(tx, upperMid + openH * 1.0, hw * 0.6, openH * (0.35 + f.tongue * 0.25), 0, 0, TAU);
      ctx.fillStyle = C('#e2566e');
      ctx.fill();
    }
    ctx.restore();
    path();
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = lw * 1.1;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // mouth-corner dimples on real smiles
  if (f.cheek > 0.3) {
    ctx.strokeStyle = C(INK);
    ctx.lineWidth = lw * 0.6;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      const cx = tx + s * (hw + R * 0.045);
      const cy = s < 0 ? cl : cr;
      ctx.beginPath();
      ctx.moveTo(cx + s * R * 0.015, cy - R * 0.05);
      ctx.quadraticCurveTo(cx + s * R * 0.05, cy, cx + s * R * 0.015, cy + R * 0.05);
      ctx.stroke();
    }
  }
  // lip bite hint when teeth show with closed-ish mouth
  void skinSh;
}

function drawHairFront(ctx: Ctx, spec: HeadSpec, rx: number, ry: number, R: number, o: HeadOpts, lw: number, skin: string) {
  const hair = spec.hair;
  const st = spec.style;
  const hi = spec.hairHi;
  const clipHead = () => {
    headPath(ctx, rx * 1.5, ry * 1.6);
  };
  void clipHead;
  const cel = (path: () => void) => {
    path();
    fillOutline(ctx, hair, lw);
    if (style.sil) return;
    ctx.save();
    path();
    ctx.clip();
    // highlight band on the lit side (top-left) – one hard cel shape
    ctx.beginPath();
    ctx.arc(-rx * 0.25, -ry * 0.35, R * 0.92, Math.PI * 1.02, Math.PI * 1.58);
    ctx.strokeStyle = C(hi);
    ctx.lineWidth = R * 0.14;
    ctx.stroke();
    ctx.restore();
  };
  if (st === 'quiff' || st === 'bun' || st === 'bob' || st === 'long') {
    if (st === 'quiff') {
      // spring-driven quiff tuft (secondary motion)
      ctx.save();
      ctx.translate(rx * 0.05, -ry * 1.0 + (o.tuftY || 0));
      ctx.rotate(o.tuft || 0);
      ctx.beginPath();
      ctx.moveTo(-rx * 0.42, ry * 0.05);
      ctx.bezierCurveTo(-rx * 0.4, -ry * 0.45, rx * 0.1, -ry * 0.62, rx * 0.72, -ry * 0.46);
      ctx.bezierCurveTo(rx * 0.3, -ry * 0.34, rx * 0.35, -ry * 0.1, rx * 0.5, ry * 0.06);
      ctx.closePath();
      fillOutline(ctx, hair, lw);
      if (!style.sil) {
        ctx.beginPath();
        ctx.moveTo(-rx * 0.22, -ry * 0.05);
        ctx.quadraticCurveTo(0, -ry * 0.38, rx * 0.4, -ry * 0.4);
        ctx.strokeStyle = C(hi);
        ctx.lineWidth = R * 0.08;
        ctx.stroke();
      }
      ctx.restore();
    }
    cel(() => {
      ctx.beginPath();
      ctx.moveTo(-rx * 1.0, -ry * 0.05);
      ctx.bezierCurveTo(-rx * 1.18, -ry * 0.8, -rx * 0.6, -ry * 1.2, 0, -ry * 1.15);
      ctx.bezierCurveTo(rx * 0.6, -ry * 1.2, rx * 1.18, -ry * 0.8, rx * 1.0, -ry * 0.05);
      ctx.lineTo(rx * 0.93, -ry * 0.2);
      if (st === 'long' || st === 'bob') {
        ctx.lineTo(rx * 0.7, -ry * 0.58);
        ctx.quadraticCurveTo(rx * 0.1, -ry * 0.78, -rx * 0.5, -ry * 0.62);
        ctx.lineTo(-rx * 0.78, -ry * 0.5);
        ctx.lineTo(-rx * 0.93, -ry * 0.2);
      } else {
        ctx.lineTo(rx * 0.8, -ry * 0.62);
        ctx.lineTo(rx * 0.5, -ry * 0.56);
        ctx.lineTo(rx * 0.24, -ry * 0.8);
        ctx.lineTo(-rx * 0.1, -ry * 0.6);
        ctx.lineTo(-rx * 0.42, -ry * 0.78);
        ctx.lineTo(-rx * 0.74, -ry * 0.58);
        ctx.lineTo(-rx * 0.93, -ry * 0.2);
      }
      ctx.closePath();
    });
  } else if (st === 'bald') {
    // ring of side hair + shine
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * rx * 0.95, -ry * 0.1, R * 0.12, R * 0.32, s * 0.1, 0, TAU);
      fillOutline(ctx, hair, lw * 0.8);
    }
    if (!style.sil) {
      ctx.beginPath();
      ctx.ellipse(-rx * 0.35, -ry * 0.72, R * 0.22, R * 0.08, -0.5, 0, TAU);
      ctx.fillStyle = '#ffffff55';
      ctx.fill();
    }
  } else if (st === 'cap') {
    const capC = spec.cap || '#c0392b';
    ctx.beginPath();
    ctx.moveTo(-rx * 1.02, -ry * 0.18);
    ctx.bezierCurveTo(-rx * 1.1, -ry * 1.0, rx * 1.1, -ry * 1.0, rx * 1.02, -ry * 0.18);
    ctx.quadraticCurveTo(0, -ry * 0.34, -rx * 1.02, -ry * 0.18);
    fillOutline(ctx, capC, lw);
    const bd = o.turn >= 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(bd * rx * 0.2, -ry * 0.3);
    ctx.quadraticCurveTo(bd * rx * 1.0, -ry * 0.42, bd * rx * (1.2 + Math.abs(o.turn) * 0.5), -ry * 0.16);
    ctx.quadraticCurveTo(bd * rx * 0.6, -ry * 0.18, bd * rx * 0.1, -ry * 0.2);
    ctx.closePath();
    fillOutline(ctx, mix(capC, '#000000', 0.2), lw);
  } else if (st === 'hijab') {
    const c = spec.cap || '#7a3b8c';
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.12, rx * 1.2, ry * 1.2, 0, 0, TAU);
    ctx.moveTo(rx * 0.86, ry * 0.08);
    ctx.bezierCurveTo(rx * 0.9, ry * 0.7, rx * 0.4, ry * 0.98, 0, ry * 0.98);
    ctx.bezierCurveTo(-rx * 0.4, ry * 0.98, -rx * 0.9, ry * 0.7, -rx * 0.86, ry * 0.08);
    ctx.bezierCurveTo(-rx * 0.88, -ry * 0.62, -rx * 0.4, -ry * 0.66, 0, -ry * 0.62);
    ctx.bezierCurveTo(rx * 0.4, -ry * 0.66, rx * 0.88, -ry * 0.62, rx * 0.86, ry * 0.08);
    ctx.fillStyle = C(c);
    ctx.fill('evenodd');
    if (!style.sil) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = C(INK);
      ctx.stroke();
    }
  }
  void skin;
}

export { SHADOW_DIR };
