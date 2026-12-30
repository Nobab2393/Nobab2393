// Full face acting: expression vectors, smooth transitions, blink, lip-sync mixing and the head renderer.
import { Ctx, V2, clamp, lerp, mix, shade, lighten, cel, flat, INK, capsuleShape, circleShape, ellipseShape, polyShape, sstep, rnd, TAU, star, noise } from './util';
import type { Design } from './designs';
import type { Viseme } from './lipsync';

export interface FaceState {
  eyeOpen: number; lidSlant: number; squint: number; pupil: number; gx: number; gy: number;
  browY: number; browAngle: number; browAsym: number;
  smile: number; mouthW: number; open: number; teeth: number; tongue: number; round: number; side: number; lipBite: number;
  blush: number; pale: number; red: number; tearWell: number; tearFall: number; sweat: number; nose: number; nostril: number; vein: number; lines: number; bruise: number; tremble: number; swirl: number; steam: number;
  tilt: number; nod: number; turn: number;
}
export const NEUTRAL: FaceState = {
  eyeOpen: 0.92, lidSlant: 0, squint: 0, pupil: 1, gx: 0, gy: 0, browY: 0, browAngle: 0, browAsym: 0,
  smile: 0.12, mouthW: 1, open: 0, teeth: 0, tongue: 0, round: 0, side: 0, lipBite: 0,
  blush: 0, pale: 0, red: 0, tearWell: 0, tearFall: 0, sweat: 0, nose: 0, nostril: 0, vein: 0, lines: 0, bruise: 0, tremble: 0, swirl: 0, steam: 0,
  tilt: 0, nod: 0, turn: 0.55,
};
type P = Partial<FaceState>;
export const EMO: Record<string, P> = {
  neutral: {},
  smile: { eyeOpen: 0.82, squint: 0.3, browY: 0.12, smile: 0.62, blush: 0.1 },
  happy: { eyeOpen: 0.78, squint: 0.55, browY: 0.3, smile: 0.9, open: 0.3, teeth: 0.8, mouthW: 1.15, blush: 0.2, tilt: 0.06 },
  grin: { eyeOpen: 0.7, squint: 0.6, browY: 0.25, smile: 1, open: 0.26, teeth: 1, mouthW: 1.25, blush: 0.15 },
  laugh: { eyeOpen: 0.22, squint: 1, browY: 0.5, smile: 1, open: 0.9, teeth: 1, tongue: 0.5, mouthW: 1.3, blush: 0.3, tilt: -0.08, nod: -0.12 },
  love: { eyeOpen: 0.6, squint: 0.35, browAngle: 0.3, smile: 0.7, blush: 1, browY: 0.15 },
  sad: { eyeOpen: 0.6, browAngle: 1, browY: -0.05, smile: -0.8, tearWell: 0.7, gy: 0.5, mouthW: 0.85, nod: 0.12, lidSlant: -0.5 },
  cry: { eyeOpen: 0.3, squint: 0.9, browAngle: 1.1, browY: 0.1, smile: -1, open: 0.62, mouthW: 1.2, tearWell: 1, tearFall: 1, tremble: 0.6, nod: 0.1, lidSlant: -0.5 },
  angry: { eyeOpen: 0.78, lidSlant: 1, browAngle: -1, browY: -0.4, smile: -0.55, open: 0.16, teeth: 0.95, nostril: 0.9, red: 0.35, mouthW: 1.1, lines: 0.5, nod: 0.06 },
  rage: { eyeOpen: 0.7, lidSlant: 1.2, browAngle: -1.3, browY: -0.55, smile: -0.4, open: 0.8, teeth: 1, nostril: 1, red: 1, vein: 1, mouthW: 1.3, lines: 0.8, steam: 1, pupil: 0.75, nod: 0.05 },
  fear: { eyeOpen: 1.22, browY: 0.85, browAngle: 0.8, pupil: 0.55, smile: -0.4, open: 0.28, mouthW: 0.9, pale: 0.7, sweat: 1, tremble: 0.8, lines: 0.6 },
  terror: { eyeOpen: 1.38, browY: 1, browAngle: 0.7, pupil: 0.38, smile: -0.2, open: 0.95, mouthW: 1.05, pale: 1, sweat: 1, tremble: 1, lines: 0.8 },
  shock: { eyeOpen: 1.32, browY: 1, pupil: 0.6, smile: 0, open: 0.6, round: 0.55, mouthW: 0.85, pale: 0.35, nod: -0.1, lines: 0.5 },
  disgust: { eyeOpen: 0.6, squint: 0.5, browAngle: -0.5, nose: 1, smile: -0.7, open: 0.2, teeth: 0.7, mouthW: 1.05, nod: -0.06 },
  smirk: { eyeOpen: 0.66, lidSlant: 0.3, browAsym: 1, smile: 0.5, side: 1, browY: 0.1, tilt: 0.05 },
  smug: { eyeOpen: 0.55, lidSlant: 0.25, browY: 0.1, smile: 0.55, side: 0.7, browAsym: 0.6, nod: -0.05, tilt: -0.04 },
  shame: { eyeOpen: 0.55, browAngle: 0.7, smile: -0.25, blush: 0.9, gy: 0.7, gx: -0.2, mouthW: 0.7, nod: 0.2, sweat: 0.4 },
  embarrassed: { eyeOpen: 0.5, squint: 0.6, browAngle: 0.5, browY: 0.25, smile: 0.75, open: 0.3, teeth: 0.7, blush: 1, sweat: 0.7, gy: 0.4, nod: 0.12, tilt: 0.1 },
  cunning: { eyeOpen: 0.6, lidSlant: 0.6, browAngle: -0.7, browY: -0.1, smile: 0.85, open: 0.2, teeth: 1, mouthW: 1.15, side: 0.5 },
  confused: { eyeOpen: 0.95, browAsym: 1, browY: 0.3, smile: -0.1, mouthW: 0.7, gx: 0.4, gy: -0.5, tilt: 0.12, lipBite: 0.5 },
  determined: { eyeOpen: 0.8, lidSlant: 0.55, browAngle: -0.75, browY: -0.25, smile: -0.12, mouthW: 1.05, nostril: 0.4 },
  pain: { eyeOpen: 0.12, squint: 1, browAngle: 0.8, browY: -0.1, teeth: 1, open: 0.3, smile: -0.7, lines: 1, sweat: 0.5, tremble: 0.5 },
  bored: { eyeOpen: 0.45, lidSlant: 0.1, browY: -0.3, smile: -0.1, mouthW: 0.9, nod: 0.04 },
  calm: { eyeOpen: 0.56, lidSlant: 0.1, browY: -0.12, smile: 0.02, mouthW: 0.9, side: 0.2 },
  proud: { eyeOpen: 0.7, browY: 0.2, smile: 0.4, nod: -0.14, tilt: -0.04 },
  dazed: { eyeOpen: 0.85, swirl: 1, open: 0.4, tongue: 1, smile: 0.35, browAngle: 0.4, browAsym: 0.5, tilt: 0.12, bruise: 1, lines: 0.2 },
  worry: { eyeOpen: 0.95, browAngle: 1, browY: 0.3, smile: -0.4, lipBite: 1, lines: 0.8, sweat: 0.3 },
  panting: { eyeOpen: 0.75, browAngle: 0.4, browY: 0.1, open: 0.5, smile: -0.2, teeth: 0.2, sweat: 1, nostril: 1, red: 0.4 },
  shout: { eyeOpen: 0.7, lidSlant: 1, browAngle: -1.1, browY: -0.4, smile: -0.2, open: 1, teeth: 1, mouthW: 1.3, red: 0.8, vein: 0.7, nostril: 1, lines: 0.7 },
  hurt: { eyeOpen: 0.28, squint: 0.8, browAngle: 0.9, smile: -0.8, open: 0.45, teeth: 0.7, bruise: 0.4, tearWell: 0.5, lines: 0.6 },
  relief: { eyeOpen: 0.5, squint: 0.4, browAngle: 0.5, smile: 0.5, open: 0.18, blush: 0.2, nod: 0.08 },
  eating: { eyeOpen: 0.7, squint: 0.4, smile: 0.4, open: 0.2, blush: 0.1, browY: 0.15 },
};
export interface FaceKey { t: number; mix: [string, number][]; dur: number; extra?: P }
/** helper to build keys: K(t, 'angry', .8, dur) or K(t, ['smile',.5,'sad',.3], dur) */
export function K(t: number, e: string | (string | number)[], k = 1, dur = 0.3, extra?: P): FaceKey {
  const m: [string, number][] = [];
  if (typeof e === 'string') m.push([e, k]);
  else { for (let i = 0; i < e.length; i += 2) m.push([e[i] as string, e[i + 1] as number]); if (typeof k === 'number' && e.length % 2 === 1) dur = k; }
  return { t, mix: m, dur, extra };
}
const KEYS = Object.keys(NEUTRAL) as (keyof FaceState)[];
function target(k: FaceKey): FaceState {
  const out = { ...NEUTRAL };
  for (const [name, w] of k.mix) {
    const p = EMO[name] || {};
    for (const key of KEYS) {
      const v = p[key];
      if (v !== undefined) out[key] += (v - NEUTRAL[key]) * w;
    }
  }
  if (k.extra) Object.assign(out, k.extra);
  return out;
}
const tcache = new WeakMap<FaceKey, FaceState>();
const tgt = (k: FaceKey) => { let v = tcache.get(k); if (!v) { v = target(k); tcache.set(k, v); } return v; };
export function faceAt(keys: FaceKey[], t: number): FaceState {
  if (!keys.length) return { ...NEUTRAL };
  let i = -1;
  for (let j = 0; j < keys.length; j++) if (keys[j].t <= t) i = j; else break;
  if (i < 0) return { ...tgt(keys[0]) };
  const cur = tgt(keys[i]);
  const prev = i > 0 ? tgt(keys[i - 1]) : { ...NEUTRAL };
  const gap = i > 0 ? keys[i].t - keys[i - 1].t : 9;
  const dur = Math.max(0.04, Math.min(keys[i].dur, gap));
  const p = sstep(0, dur, t - keys[i].t);
  if (p >= 1) return { ...cur };
  const out = { ...cur };
  for (const key of KEYS) out[key] = lerp(prev[key], cur[key], p);
  return out;
}
/** natural blink every 2-4 s, 0.14 s long, plus extra blinks on emotional beats */
export function blinkAmount(seed: number, t: number, extra: number[] = [], sleepy = 0): number {
  let acc = 0.6 + rnd(seed) * 1.5;
  let amt = 0;
  const dur = 0.15 + sleepy * 0.12;
  for (let i = 0; i < 40 && acc < t + 1; i++) {
    const d = t - acc;
    if (d > 0 && d < dur) amt = Math.max(amt, 1 - Math.abs(d / dur * 2 - 1));
    if (rnd(seed + i * 3.7) > 0.8) { const d2 = t - (acc + 0.26); if (d2 > 0 && d2 < dur) amt = Math.max(amt, 1 - Math.abs(d2 / dur * 2 - 1)); } // double blink
    acc += 2 + rnd(seed + i * 1.3 + 9) * 2;
  }
  for (const e of extra) { const d = t - e; if (d > 0 && d < dur) amt = Math.max(amt, 1 - Math.abs(d / dur * 2 - 1)); }
  return amt;
}
export function mixViseme(f: FaceState, v: Viseme | null, loud: number): FaceState {
  if (!v) return f;
  const o = { ...f };
  const clench = clamp(f.teeth * (f.lidSlant > 0.4 ? 0.7 : 0.3), 0, 0.6);
  o.open = Math.max(0, v.open * (0.5 + 0.5 * loud) * (1 - clench * 0.5) + f.open * 0.18);
  o.mouthW = f.mouthW * v.wide;
  o.round = Math.max(v.round * 0.9, f.round * 0.3);
  o.teeth = Math.max(v.teeth * 0.75, f.teeth * (f.lidSlant > 0.4 ? 1 : 0.5));
  o.tongue = f.tongue * 0.3;
  o.lipBite = 0;
  return o;
}

// ------------------------------------------------------------------ head rendering
export interface HeadOpts { light: V2; lag: V2; lag2: V2; wind: number; t: number; time2?: number; outline?: number; back?: boolean; front?: boolean }
const eyeSkin = (d: Design, f: FaceState) => mix(mix(d.skin, '#ff5a4a', f.red * 0.55), '#efe3d0', f.pale * 0.45);

export function drawHead(c: Ctx, d: Design, f: FaceState, o: HeadOpts) {
  const R = d.headR;
  const lw = o.outline ?? 5;
  const L = o.light;
  const skin = eyeSkin(d, f);
  const sh = shade(skin, 0.26);
  const tt = o.t;
  const trem = f.tremble ? noise(tt * 40, d.seed) * f.tremble * 0.012 * R : 0;
  const turn = o.front ? -0.29 : f.turn;
  const fx = (0.12 + turn * 0.34) * R;
  const k3 = o.front ? 0 : 1;

  // ---- steam from ears (rage)
  if (f.steam > 0.3) {
    for (let i = 0; i < 4; i++) {
      const k = (tt * 1.6 + i / 4) % 1;
      c.save(); c.globalAlpha = (1 - k) * 0.9 * f.steam;
      flat(c, circleShape(-0.92 * R - k * 18 * (1 + o.wind * 0.4), -0.1 * R - k * R * 1.1, (10 + k * 22) * (R / 64)), '#ffffff', 3.5);
      c.restore();
    }
  }
  // ---- back hair
  drawHairBack(c, d, o, L);
  // ---- head base
  const jaw = d.belly > 0.6 ? 1.07 : 1;
  const pts: V2[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    const sx = Math.cos(a), sy = Math.sin(a);
    const low = sy > 0 ? sy : 0;
    pts.push([sx * R * (1 - low * 0.2 * (2 - jaw)) * (sx > 0 ? 1.01 : 1), sy * R * (sy > 0 ? 1.0 : 0.97) + (sy > 0 ? low * 0.02 * R : 0)]);
  }
  cel(c, polyShape(pts, true), skin, L, R * 0.34, lw, 0.26, sh);
  // near ear
  const earX = o.front ? -0.98 * R : -0.74 * R + (turn - 0.55) * 0.2 * R;
  cel(c, ellipseShape(earX, 0.08 * R, 0.16 * R, 0.22 * R, 0.15), skin, L, R * 0.1, lw * 0.8, 0.26, sh);
  c.beginPath(); c.arc(earX + 0.02 * R, 0.1 * R, 0.07 * R, -1.2, 1.9); c.lineWidth = lw * 0.55; c.strokeStyle = INK; c.stroke();
  if (o.front) cel(c, ellipseShape(-earX, 0.08 * R, 0.16 * R, 0.22 * R, -0.15), skin, L, R * 0.1, lw * 0.8, 0.26, sh);

  // ---- bruises (black eye) under the eye
  const eyeY = -0.06 * R;
  const nearX = fx - 0.34 * R, farX = fx + (o.front ? 0.36 : 0.3) * R;
  if (f.bruise > 0.2) {
    c.save(); c.globalAlpha = clamp(f.bruise * 1.4, 0, 0.88);
    flat(c, ellipseShape(nearX + 0.02 * R, eyeY + 0.04 * R, 0.33 * R, 0.33 * R), '#6a3f8f', 0);
    c.restore();
  }
  // ---- blush
  if (f.blush > 0.03) {
    c.save(); c.globalAlpha = clamp(f.blush, 0, 1) * 0.62;
    flat(c, ellipseShape(fx - 0.3 * R, 0.33 * R, 0.2 * R, 0.11 * R), '#ff5c70', 0);
    flat(c, ellipseShape(fx + (o.front ? 0.4 : 0.55) * R, 0.3 * R, 0.14 * R, 0.1 * R), '#ff5c70', 0);
    c.restore();
  }
  // ---- eyes
  const blinkK = (f as FaceState & { _blink?: number })._blink || 0;
  const eyes = [
    { x: nearX, s: 1, inner: 1, brow: f.browAsym * 0.5 + d.asym * 0.12, open: f.eyeOpen * (1 + d.asym * 0.04) },
    { x: farX, s: o.front ? 1 : 0.86, inner: -1, brow: -f.browAsym * 0.5 - d.asym * 0.06, open: f.eyeOpen * (1 - d.asym * 0.05) },
  ];
  const ery = 0.3 * R;
  for (const e of eyes) {
    const rx = 0.235 * R * e.s;
    const ry = ery * (0.95 + Math.max(0, e.open - 1) * 0.5);
    const open = clamp(e.open * (1 - blinkK), 0, 1.4);
    const cx = e.x + trem, cy = eyeY;
    if (open < 0.2) {
      // closed eye line (curve down for blink/sleep, up-arc for laughing)
      const happy = f.squint > 0.7 && f.smile > 0.4 && !blinkK;
      c.beginPath();
      c.moveTo(cx - rx * 1.05, cy + (happy ? ry * 0.3 : -ry * 0.05));
      c.quadraticCurveTo(cx, cy + (happy ? -ry * 0.95 : ry * 0.55), cx + rx * 1.05, cy + (happy ? ry * 0.3 : -ry * 0.05));
      c.lineWidth = lw * 1.3; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
      if (f.tearWell > 0.5) { c.beginPath(); c.moveTo(cx - rx, cy + ry * 0.45); c.lineTo(cx + rx, cy + ry * 0.45); c.lineWidth = lw * 0.5; c.strokeStyle = '#8fd8ff'; c.stroke(); }
      continue;
    }
    c.save();
    c.beginPath(); ellipseShape(cx, cy, rx, ry)(c); c.clip();
    c.fillStyle = '#fffdf6'; c.fillRect(cx - rx * 2, cy - ry * 2, rx * 4, ry * 4);
    // pupil
    const pr = 0.145 * R * f.pupil * e.s * 1.15;
    const px = cx + f.gx * rx * 0.52 + (f.swirl ? Math.cos(tt * 7) * rx * 0.1 : 0), py = cy + f.gy * ry * 0.45 + (f.swirl ? Math.sin(tt * 7) * ry * 0.1 : 0);
    if (f.swirl > 0.5) {
      c.fillStyle = '#fff'; c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
      c.beginPath();
      for (let a = 0; a < 18; a += 0.25) { const rr = (a / 18) * rx * 0.95; const x = px + Math.cos(a + tt * 9) * rr, y = py + Math.sin(a + tt * 9) * rr; if (a) c.lineTo(x, y); else c.moveTo(x, y); }
      c.lineWidth = lw * 0.6; c.strokeStyle = INK; c.stroke();
    } else {
      c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fillStyle = d.eye; c.fill();
      c.beginPath(); c.arc(px - pr * 0.12, py - pr * 0.1, pr * 0.62, 0, TAU); c.fillStyle = '#4a3638'; c.fill();
      c.beginPath(); c.arc(px, py, pr * 0.42, 0, TAU); c.fillStyle = '#0d0a10'; c.fill();
      // catchlights follow the single light direction; dim when hope dies, bigger when wet
      const cl = 0.28 + f.tearWell * 0.22 + Math.max(0, f.smile) * 0.08 - f.pale * 0.12;
      c.beginPath(); c.arc(px + L[0] * pr * 1.1, py + L[1] * pr * 1.1, pr * cl, 0, TAU); c.fillStyle = '#fff'; c.fill();
      c.beginPath(); c.arc(px - L[0] * pr * 0.5, py - L[1] * pr * 0.55, pr * cl * 0.38, 0, TAU); c.fillStyle = '#ffffffcc'; c.fill();
    }
    if (f.tearWell > 0.05) { c.fillStyle = `rgba(150,225,255,${0.55 * f.tearWell})`; c.fillRect(cx - rx, cy + ry * (0.55 - f.tearWell * 0.35), rx * 2, ry); }
    // upper lid cover (skin) with slant: angry slopes down toward nose, sad slopes down toward the outside
    const yc = cy - ry + 2 * ry * (1 - clamp(open, 0, 1));
    const s = f.lidSlant * ry * 0.42;
    const yo = yc - s, yi = yc + s; // outer / inner
    const ox = cx - e.inner * rx * 1.2, ix = cx + e.inner * rx * 1.2;
    c.beginPath(); c.moveTo(ox - e.inner * 4, yo); c.quadraticCurveTo(cx, (yo + yi) / 2 - ry * 0.07, ix + e.inner * 4, yi);
    c.lineTo(ix + e.inner * 4, cy - ry * 3); c.lineTo(ox - e.inner * 4, cy - ry * 3); c.closePath(); c.fillStyle = skin; c.fill();
    c.beginPath(); c.moveTo(ox, yo); c.quadraticCurveTo(cx, (yo + yi) / 2 - ry * 0.07, ix, yi);
    c.lineWidth = lw * 1.25; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
    // lower lid cover (cheek lift in a real smile / squint)
    if (f.squint > 0.02) {
      const yl = cy + ry - f.squint * ry * 0.95;
      c.beginPath(); c.moveTo(cx - rx * 1.3, yl + ry * 0.3); c.quadraticCurveTo(cx, yl - ry * 0.35, cx + rx * 1.3, yl + ry * 0.3); c.lineTo(cx + rx * 1.3, cy + ry * 3); c.lineTo(cx - rx * 1.3, cy + ry * 3); c.closePath(); c.fillStyle = skin; c.fill();
      c.beginPath(); c.moveTo(cx - rx * 1.1, yl + ry * 0.25); c.quadraticCurveTo(cx, yl - ry * 0.3, cx + rx * 1.1, yl + ry * 0.25); c.lineWidth = lw * 0.8; c.strokeStyle = INK; c.stroke();
    }
    c.restore();
    c.beginPath(); ellipseShape(cx, cy, rx, ry)(c); c.lineWidth = lw * 0.85; c.strokeStyle = INK; c.stroke();
    // brows act WITH the eyes
    const by = eyeY - 0.43 * R - f.browY * 0.2 * R - e.brow * 0.12 * R + (open > 1.05 ? 0.04 * R : 0) + trem * 2;
    const yin = by - 0.17 * R * f.browAngle + (f.lidSlant > 0 ? 0 : 0), yout = by + 0.07 * R * f.browAngle;
    const bx0 = cx - e.inner * rx * 1.15, bx1 = cx + e.inner * rx * 1.0;
    c.beginPath(); c.moveTo(bx0, yout); c.quadraticCurveTo((bx0 + bx1) / 2, (yin + yout) / 2 - 0.07 * R * (1 - Math.abs(f.browAngle) * 0.4), bx1, yin);
    c.lineWidth = 0.115 * R * d.brow * e.s + 2; c.strokeStyle = d.hair === '#17121a' || true ? mix(d.hair, '#000', 0.2) : d.hair; c.lineCap = 'round'; c.stroke();
    if (f.lines > 0.1) { c.globalAlpha = f.lines * 0.55; c.beginPath(); const fy = by - 0.17 * R; c.moveTo(bx0 + 4, fy); c.quadraticCurveTo((bx0 + bx1) / 2, fy - 0.05 * R, bx1 - 4, fy); c.lineWidth = lw * 0.45; c.strokeStyle = sh; c.stroke(); c.globalAlpha = 1; }
  }
  // ---- nose
  const nx = fx + 0.6 * R * k3, ny = 0.22 * R - f.nose * 0.04 * R;
  cel(c, ellipseShape(nx, ny, 0.16 * R * (1 + f.nostril * 0.12), 0.14 * R), skin, L, R * 0.1, lw * 0.85, 0.26, sh);
  if (f.nostril > 0.3) { c.beginPath(); c.arc(nx + 0.04 * R, ny + 0.05 * R, 0.045 * R * f.nostril, 0, TAU); c.fillStyle = INK; c.fill(); }
  if (f.nose > 0.2) { c.beginPath(); c.moveTo(nx - 0.3 * R, ny - 0.18 * R); c.lineTo(nx - 0.1 * R, ny - 0.1 * R); c.moveTo(nx - 0.34 * R, ny - 0.1 * R); c.lineTo(nx - 0.12 * R, ny - 0.03 * R); c.lineWidth = lw * 0.5; c.strokeStyle = INK; c.stroke(); }
  // ---- mouth
  drawMouth(c, d, f, fx, R, lw, trem, o);
  // ---- stubble / beard
  if (d.beard) {
    const b = polyShape([[-0.95 * R, 0.1 * R], [-0.7 * R, 0.62 * R], [-0.2 * R, 0.98 * R], [0.5 * R, 0.96 * R], [0.92 * R, 0.55 * R], [0.98 * R, 0.4 * R], [0.7 * R, 0.5 * R + f.open * 0.2 * R], [fx + 0.3 * R, 0.78 * R + f.open * 0.25 * R], [-0.1 * R, 0.52 * R], [-0.6 * R, 0.3 * R]], true);
    cel(c, b, d.hair, L, R * 0.12, lw * 0.8, 0.25);
    drawMouth(c, d, f, fx, R, lw, trem, o);
  }
  if (d.mustache) {
    const mx = fx + 0.32 * R * k3, my = 0.4 * R - Math.max(0, f.smile) * 0.04 * R - f.open * 0.02 * R + (f.side * 0.02 * R);
    const w = d.mustache === 2 ? 0.46 * R : 0.34 * R, th = d.mustache === 2 ? 0.14 * R : 0.1 * R;
    const lift = Math.max(0, f.smile) * 0.1 * R, sag = Math.max(0, -f.smile) * 0.05 * R;
    const m = polyShape([[mx - w, my + 0.02 * R - lift * 0.6 + sag], [mx - w * 0.5, my - th], [mx, my - th * 0.45], [mx + w * 0.5, my - th], [mx + w, my + 0.02 * R - lift + sag], [mx + w * 0.55, my + th * 0.7], [mx, my + th * 0.4], [mx - w * 0.5, my + th * 0.7]], true);
    cel(c, m, d.hair, L, R * 0.06, lw * 0.7, 0.2);
  }
  // ---- tears (obey gravity), sweat, vein, bandages
  if (f.tearFall > 0.05) {
    for (let i = 0; i < 2; i++) {
      const e = i ? farX : nearX; const k = (tt * 0.95 + i * 0.37) % 1;
      c.save(); c.globalAlpha = clamp(f.tearFall, 0, 1);
      c.beginPath(); c.moveTo(e, eyeY + 0.2 * R); c.lineTo(e + 0.03 * R, eyeY + 0.2 * R + k * 0.7 * R); c.lineWidth = lw * 0.9; c.strokeStyle = '#a5e4ff'; c.stroke();
      const dy = eyeY + 0.2 * R + Math.pow(k, 1.6) * 1.1 * R;
      flat(c, polyShape([[e + 0.03 * R, dy - 0.15 * R], [e + 0.09 * R, dy + 0.03 * R], [e + 0.03 * R, dy + 0.12 * R], [e - 0.03 * R, dy + 0.03 * R]], true), '#8fd8ff', 3);
      c.restore();
    }
    const k = (tt * 1.3) % 1; c.save(); c.globalAlpha = clamp(f.tearFall, 0, 1);
    flat(c, ellipseShape(fx + 0.1 * R, 0.95 * R + k * k * 1.3 * R, 0.06 * R, 0.09 * R), '#8fd8ff', 3); c.restore();
  }
  if (f.sweat > 0.1) {
    for (let i = 0; i < 3; i++) {
      const k = (tt * 1.4 + i / 3) % 1;
      const ang = -2.1 + i * 0.5; const dist = 0.95 * R + k * 0.45 * R;
      const sx = Math.cos(ang) * dist + 0.1 * R, sy = Math.sin(ang) * dist + k * k * 0.5 * R;
      c.save(); c.globalAlpha = (1 - k) * clamp(f.sweat, 0, 1);
      flat(c, polyShape([[sx, sy - 0.14 * R], [sx + 0.075 * R, sy + 0.03 * R], [sx, sy + 0.11 * R], [sx - 0.075 * R, sy + 0.03 * R]], true), '#9be2ff', 3.5); c.restore();
    }
  }
  if (f.vein > 0.2) {
    const vx = fx + 0.2 * R, vy = -0.72 * R; const p = 1 + Math.sin(tt * 18) * 0.12; const s = 0.15 * R * f.vein * p;
    c.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.5; c.arc(vx + Math.cos(a) * s * 0.9, vy + Math.sin(a) * s * 0.9, s * 0.8, a + 2.2, a + 5.0); }
    c.lineWidth = lw * 0.9; c.strokeStyle = '#e8262d'; c.lineCap = 'round'; c.stroke();
  }
  if (f.bruise > 0.5) {
    flat(c, circleShape(fx + 0.35 * R, -0.62 * R, 0.17 * R * (0.5 + f.bruise * 0.5)), mix(skin, '#e86a6a', 0.55), lw * 0.7);
    c.beginPath(); c.arc(fx + 0.3 * R, -0.67 * R, 0.05 * R, 3.4, 5); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke();
  }
  if (f.bruise > 0.75) {
    c.save(); c.translate(fx - 0.5 * R, 0.5 * R); c.rotate(0.5);
    flat(c, (cc) => cc.roundRect(-0.2 * R, -0.07 * R, 0.4 * R, 0.14 * R, 0.06 * R), '#f2d3a6', lw * 0.7);
    c.rotate(-1.0); flat(c, (cc) => cc.roundRect(-0.2 * R, -0.07 * R, 0.4 * R, 0.14 * R, 0.06 * R), '#f2d3a6', lw * 0.7); c.restore();
  }
  if (d.id === 'woman') { /* lipstick drawn via lipCol */ }
  // ---- front hair / hat
  drawHairFront(c, d, f, o, L, R, lw, fx);
}

function drawMouth(c: Ctx, d: Design, f: FaceState, fx: number, R: number, lw: number, trem: number, o: HeadOpts) {
  const mx = fx + 0.3 * R * (o.front ? 0 : 1), my = 0.56 * R + f.open * 0.03 * R;
  const w = 0.27 * R * f.mouthW * (1 - f.round * 0.42) * (1 + (f.turn - 0.55) * -0.1);
  const sm = f.smile;
  const side = f.side * 0.07 * R;
  const Ly = my - sm * 0.1 * R - side * (f.side > 0 ? 0 : 1) + trem * 3;
  const Ry = my - sm * 0.1 * R - side * 1.2 + trem * 3; // smirk: far corner leads
  const Lx = mx - w, Rx = mx + w;
  const hU = 0.012 * R + f.open * 0.07 * R + f.round * 0.05 * R;
  const hL = 0.012 * R + f.open * 0.3 * R * (1 + f.round * 0.1);
  const a = lerp(0.42, 0.04, f.round);
  const dip = sm * 0.07 * R;
  const cyU = (Ly + Ry) / 2 + dip - hU * 1.33, cyL = (Ly + Ry) / 2 + dip + hL * 1.33 + (f.open > 0.05 ? 0 : 0);
  const path = (cc: Ctx) => {
    cc.moveTo(Lx, Ly);
    cc.bezierCurveTo(Lx + w * 2 * a, cyU, Rx - w * 2 * a, cyU, Rx, Ry);
    cc.bezierCurveTo(Rx - w * 2 * a, cyL, Lx + w * 2 * a, cyL, Lx, Ly);
    cc.closePath();
  };
  if (f.open < 0.04 && f.teeth < 0.2) {
    // closed: single expressive line (corners carry the emotion)
    c.beginPath(); c.moveTo(Lx, Ly); c.quadraticCurveTo(mx, (Ly + Ry) / 2 + dip * 2, Rx, Ry);
    c.lineWidth = lw * 1.05; c.strokeStyle = d.id === 'woman' ? d.lipCol : INK; c.lineCap = 'round'; c.stroke();
    if (f.lipBite > 0.3) { flat(c, ellipseShape(mx + 0.05 * R, my + 0.04 * R, 0.14 * R, 0.05 * R), '#fffdf6', lw * 0.5); }
    if (sm > 0.3) { // cheek crease lifts with a real smile
      c.beginPath(); c.arc(Lx - 0.03 * R, Ly - 0.02 * R, 0.07 * R, 2.8, 4.9); c.lineWidth = lw * 0.55; c.stroke();
    }
    return;
  }
  c.save();
  c.beginPath(); path(c); c.fillStyle = '#5a1822'; c.fill(); c.clip();
  if (f.tongue > 0.05 || f.open > 0.35) { flat(c, ellipseShape(mx, my + hL * 1.0, w * 0.6, (0.06 + f.tongue * 0.07) * R + hL * 0.45), '#ee7f8e', 0); }
  const teethH = (hU + hL) * (0.1 + f.teeth * 0.55) + 0.02 * R * f.teeth;
  if (f.teeth > 0.1) {
    c.fillStyle = '#fffdf6'; c.fillRect(Lx - 4, my - hU * 1.2 - 4 + dip, w * 2 + 8, teethH + hU * 1.2 + (f.open < 0.2 ? hL * 1.4 : 0));
    if (f.open < 0.3) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(Lx, my + dip + 1); c.lineTo(Rx, my + dip + 1); for (let i = 1; i < 5; i++) { c.moveTo(Lx + (w * 2 * i) / 5, my - hU + dip); c.lineTo(Lx + (w * 2 * i) / 5, my + hL * 0.9 + dip); } c.stroke(); }
  }
  c.restore();
  c.beginPath(); path(c); c.lineWidth = lw * 1.05; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
  if (d.id === 'woman') { c.beginPath(); path(c); c.lineWidth = lw * 0.5; c.strokeStyle = d.lipCol; c.stroke(); }
}

// ------------------------------------------------------------------ hair & hats
function tip(lag: V2, k: number, wind: number): V2 { return [lag[0] * k + wind * k * 6, lag[1] * k]; }
export function drawHairBack(c: Ctx, d: Design, o: HeadOpts, L: V2) {
  const R = d.headR, hc = d.hair;
  const lw = o.outline ?? 5;
  switch (d.hairStyle) {
    case 'messy': {
      const t1 = tip(o.lag, 1, o.wind), t2 = tip(o.lag2, 1.3, o.wind);
      const p: V2[] = [[-0.4 * R, -0.9 * R], [-1.12 * R + t1[0], -0.5 * R + t1[1]], [-1.38 * R + t2[0], -0.2 * R + t2[1]], [-1.0 * R + t1[0] * 0.6, 0.05 * R], [-1.12 * R + t2[0], 0.34 * R + t2[1]], [-0.8 * R, 0.22 * R], [-0.7 * R, -0.2 * R]];
      cel(c, polyShape(p, false), hc, L, R * 0.15, lw, 0.3); break;
    }
    case 'bun': {
      const t = tip(o.lag, 0.6, o.wind);
      cel(c, circleShape(-0.25 * R + t[0], -1.28 * R + t[1], 0.3 * R), hc, L, R * 0.1, lw, 0.3);
      cel(c, polyShape([[-0.5 * R, -0.9 * R], [-1.1 * R + t[0], -0.3 * R], [-0.95 * R + t[0], 0.12 * R], [-0.6 * R, -0.1 * R]], true), hc, L, R * 0.1, lw, 0.3); break;
    }
    case 'slick': cel(c, polyShape([[-0.6 * R, -0.9 * R], [-1.1 * R, -0.3 * R], [-1.05 * R, 0.1 * R], [-0.6 * R, -0.2 * R]], true), hc, L, R * 0.1, lw, 0.3); break;
    default: break;
  }
}
function drawHairFront(c: Ctx, d: Design, f: FaceState, o: HeadOpts, L: V2, R: number, lw: number, fx: number) {
  const hc = d.hair;
  switch (d.hairStyle) {
    case 'messy': {
      const a = tip(o.lag, 1, o.wind), b = tip(o.lag2, 1.5, o.wind), s = tip(o.lag, 0.5, o.wind);
      const p: V2[] = [
        [-1.05 * R, 0.14 * R], [-1.1 * R, -0.4 * R], [-0.95 * R + s[0], -0.9 * R], [-0.7 * R + s[0], -1.18 * R + s[1]], [-0.55 * R + b[0], -1.5 * R + b[1]], [-0.2 * R + a[0], -1.15 * R + a[1]],
        [0.15 * R + b[0], -1.52 * R + b[1]], [0.45 * R + a[0], -1.15 * R + a[1]], [0.85 * R + b[0] * 0.8, -1.3 * R + b[1] * 0.8], [0.98 * R + a[0] * 0.5, -0.78 * R],
        [1.02 * R, -0.36 * R], [0.82 * R, -0.5 * R], [0.64 * R, -0.28 * R], [0.45 * R, -0.58 * R], [0.22 * R, -0.34 * R], [0.0, -0.62 * R], [-0.22 * R, -0.36 * R], [-0.5 * R, -0.52 * R], [-0.66 * R, -0.2 * R], [-0.78 * R, 0.05 * R],
      ];
      cel(c, polyShape(p, false), hc, L, R * 0.18, lw, 0.32);
      const ah = tip(o.lag2, 2.2, o.wind);
      cel(c, capsuleShape([0.2 * R, -1.2 * R], [0.5 * R + ah[0] * 0.5, -1.62 * R + ah[1] * 0.4], 0.07 * R, 0.04 * R), hc, L, R * 0.03, lw * 0.8, 0.3);
      break;
    }
    case 'chef': {
      const t = tip(o.lag, 0.5, o.wind);
      cel(c, polyShape([[-1.0 * R, 0.1 * R], [-1.05 * R, -0.35 * R], [-0.8 * R, -0.5 * R], [-0.75 * R, -0.05 * R]], true), hc, L, R * 0.1, lw, 0.3);
      const hat = d.hat || '#fff';
      cel(c, polyShape([[-0.95 * R, -0.5 * R], [-1.0 * R, -0.95 * R], [-0.8 * R, -1.35 * R + t[1]], [-0.35 * R + t[0] * 0.5, -1.62 * R + t[1]], [0.2 * R + t[0], -1.7 * R + t[1]], [0.7 * R + t[0], -1.5 * R + t[1]], [1.0 * R + t[0] * 0.5, -1.0 * R], [1.0 * R, -0.5 * R], [0.1 * R, -0.58 * R]], true), hat, L, R * 0.16, lw, 0.18, '#cfd2dc');
      flat(c, (cc) => cc.roundRect(-1.0 * R, -0.62 * R, 2.0 * R, 0.2 * R, 0.08 * R), mix(hat, '#c9c9d8', 0.35), lw * 0.9);
      break;
    }
    case 'bald': {
      cel(c, polyShape([[-1.0 * R, 0.08 * R], [-1.07 * R, -0.25 * R], [-0.86 * R, -0.28 * R], [-0.78 * R, 0.0 * R]], true), hc, L, R * 0.08, lw * 0.8, 0.3);
      c.beginPath(); c.ellipse(-0.2 * R, -0.78 * R, 0.28 * R, 0.1 * R, -0.4, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fill();
      break;
    }
    case 'bandana': {
      const t = tip(o.lag, 0.8, o.wind), t2 = tip(o.lag2, 1.2, o.wind);
      cel(c, polyShape([[-1.04 * R, 0.0], [-1.06 * R, -0.5 * R], [-0.7 * R, -1.0 * R], [-0.1 * R, -1.2 * R], [0.7 * R, -1.0 * R], [1.0 * R, -0.5 * R], [1.0 * R, -0.34 * R], [-0.2 * R, -0.45 * R], [-0.6 * R, -0.2 * R]], true), d.accent, L, R * 0.15, lw, 0.28);
      cel(c, polyShape([[-1.0 * R, -0.35 * R], [-1.4 * R + t[0], -0.1 * R + t[1]], [-1.9 * R + t2[0], -0.25 * R + t2[1]], [-1.4 * R + t2[0] * 0.7, -0.45 * R + t[1]]], false), d.accent, L, R * 0.1, lw * 0.9, 0.28);
      cel(c, polyShape([[-1.0 * R, -0.3 * R], [-1.3 * R + t[0], 0.15 * R + t[1] * 1.3], [-1.7 * R + t2[0], 0.3 * R + t2[1] * 1.3], [-1.2 * R + t[0] * 0.6, -0.1 * R]], false), d.accent, L, R * 0.1, lw * 0.9, 0.28);
      break;
    }
    case 'bun': {
      cel(c, polyShape([[-1.04 * R, 0.0], [-1.0 * R, -0.5 * R], [-0.6 * R, -0.96 * R], [0.1 * R, -1.1 * R], [0.8 * R, -0.85 * R], [1.0 * R, -0.4 * R], [0.6 * R, -0.55 * R], [0.0, -0.62 * R], [-0.5 * R, -0.5 * R], [-0.8 * R, -0.1 * R]], true), hc, L, R * 0.15, lw, 0.3);
      break;
    }
    case 'slick': {
      cel(c, polyShape([[-1.04 * R, 0.0], [-1.0 * R, -0.55 * R], [-0.6 * R, -1.0 * R], [0.1 * R, -1.12 * R], [0.8 * R, -0.9 * R], [1.0 * R, -0.45 * R], [0.7 * R, -0.62 * R], [0.2 * R, -0.7 * R], [-0.4 * R, -0.55 * R], [-0.8 * R, -0.1 * R]], true), hc, L, R * 0.15, lw, 0.3);
      c.beginPath(); c.moveTo(-0.3 * R, -0.92 * R); c.quadraticCurveTo(0.2 * R, -1.02 * R, 0.6 * R, -0.85 * R); c.lineWidth = lw * 0.7; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.stroke();
      break;
    }
    case 'cap': {
      const hat = d.hat || '#e0525a';
      cel(c, polyShape([[-1.04 * R, -0.25 * R], [-1.0 * R, -0.75 * R], [-0.5 * R, -1.15 * R], [0.2 * R, -1.2 * R], [0.8 * R, -0.95 * R], [1.02 * R, -0.5 * R], [1.0 * R, -0.35 * R]], true), hat, L, R * 0.15, lw, 0.25);
      cel(c, polyShape([[0.8 * R, -0.5 * R], [1.45 * R, -0.42 * R], [1.5 * R, -0.3 * R], [0.9 * R, -0.3 * R]], true), mix(hat, '#000', 0.2), L, R * 0.08, lw * 0.9, 0.25);
      break;
    }
    default: break;
  }
  if (d.id === 'woman') {
    cel(c, polyShape([[-1.04 * R, 0.5 * R], [-1.1 * R, -0.4 * R], [-0.7 * R, -1.05 * R], [0.1 * R, -1.15 * R], [0.8 * R, -0.9 * R], [1.0 * R, -0.4 * R], [0.5 * R, -0.62 * R], [-0.1 * R, -0.5 * R], [-0.5 * R, -0.2 * R], [-0.7 * R, 0.5 * R]], true), d.hair, L, R * 0.15, lw, 0.3);
  }
  void f; void fx; void star; void lighten;
}
