import { clamp, lerp, rnd, smooth } from "./math";
import type { Mouth } from "./lipsync";

export interface Face {
  bH: number; // overall brow height  (-1..1)
  bHL: number;
  bHR: number; // per-brow lift offset
  bAL: number;
  bAR: number; // brow angle: -1 angry (inner down) .. +1 sad (inner up)
  eL: number;
  eR: number; // eye open 0..1.3
  slL: number;
  slR: number; // lid slant, + = angry
  eSm: number; // happy eye (cheek pushes up)
  px: number;
  py: number; // pupil look
  ps: number; // pupil size
  sm: number; // smile -1..1
  smA: number; // smile asymmetry (smirk)
  mx: number; // mouth shift
  op: number;
  wd: number;
  rd: number;
  teeth: number;
  tongue: number;
  blush: number;
  tear: number; // wet eyes
  cry: number; // falling tears
  sweat: number;
  vein: number;
  nose: number; // nose wrinkle / flare
  pale: number;
  star: number; // sparkle eyes
  tremble: number;
  dart: number; // eyes dart side to side
  bite: number; // lip bite
  jaw: number; // clenched jaw
  tilt: number; // head tilt contribution (rad)
}

export const NEUTRAL: Face = {
  bH: 0, bHL: 0, bHR: 0, bAL: 0, bAR: 0, eL: 1, eR: 1, slL: 0, slR: 0, eSm: 0, px: 0, py: 0, ps: 1,
  sm: 0.12, smA: 0.1, mx: 0, op: 0, wd: 0, rd: 0, teeth: 0, tongue: 0, blush: 0, tear: 0, cry: 0, sweat: 0,
  vein: 0, nose: 0, pale: 0, star: 0, tremble: 0, dart: 0, bite: 0, jaw: 0, tilt: 0,
};

const P = (o: Partial<Face>): Partial<Face> => o;
export const PRESETS: Record<string, Partial<Face>> = {
  neutral: P({}),
  stunned: P({ bH: 0.45, bHL: 0.25, bHR: 0.05, bAL: 0.5, bAR: 0.35, eL: 1.15, eR: 1.08, ps: 0.7, sm: -0.15, smA: -0.2, op: 0.18, rd: 0.35, sweat: 0.7, pale: 0.35, tilt: 0.04 }),
  shock: P({ bH: 0.95, bHL: 0.1, bAL: 0.25, bAR: 0.2, eL: 1.3, eR: 1.3, ps: 0.45, sm: -0.1, op: 0.6, rd: 0.7, pale: 0.6, sweat: 0.6 }),
  dream: P({ bH: 0.55, bAL: 0.35, bAR: 0.25, eL: 1.2, eR: 1.2, ps: 1.3, star: 1, sm: 0.6, smA: 0.2, op: 0.22, wd: 0.4, blush: 0.55, tilt: -0.06, py: -0.2 }),
  worry: P({ bH: 0.3, bAL: 0.9, bAR: 0.75, eL: 0.9, eR: 0.9, ps: 0.85, py: 0.35, sm: -0.45, smA: -0.2, bite: 0.5, sweat: 0.4, tear: 0.2, tremble: 0.3 }),
  helpless: P({ bH: 0.15, bAL: 1, bAR: 0.85, eL: 0.8, eR: 0.75, ps: 0.95, py: 0.55, sm: -0.75, smA: -0.25, op: 0.08, tear: 0.8, tremble: 0.55, pale: 0.25, sweat: 0.25, tilt: 0.1 }),
  cry: P({ bH: 0.1, bAL: 1, bAR: 1, eL: 0.55, eR: 0.5, py: 0.4, sm: -0.95, op: 0.35, wd: 0.7, teeth: 0.2, tear: 1, cry: 1, tremble: 1, blush: 0.3, tilt: 0.12 }),
  gulp: P({ bH: 0.5, bAL: 0.6, bAR: 0.6, eL: 1.2, eR: 1.2, ps: 0.55, sm: -0.3, op: 0.12, sweat: 1, pale: 0.5 }),
  scheme: P({ bH: 0.1, bHL: 0.45, bHR: -0.25, bAL: 0.05, bAR: -0.7, eL: 0.78, eR: 0.7, slL: 0.15, slR: 0.4, eSm: 0.25, px: 0.7, sm: 0.85, smA: 0.75, mx: 0.15, op: 0.08, wd: 0.8, teeth: 0.55, blush: 0.12, tilt: -0.09 }),
  grin: P({ bH: 0.55, bHL: 0.1, eL: 0.8, eR: 0.8, eSm: 0.8, sm: 1, smA: 0.25, op: 0.35, wd: 1, teeth: 1, blush: 0.28, tilt: -0.05 }),
  laugh: P({ bH: 0.5, eL: 0.4, eR: 0.4, eSm: 1, sm: 1, op: 0.85, wd: 0.8, teeth: 1, tongue: 0.7, blush: 0.4, tear: 0.4, tilt: -0.1 }),
  excited: P({ bH: 0.85, bHL: 0.15, eL: 1.18, eR: 1.15, ps: 1.2, sm: 1, op: 0.45, wd: 0.85, teeth: 0.9, blush: 0.35, tilt: -0.04 }),
  wink: P({ bH: 0.4, bHL: 0.35, bHR: -0.25, bAR: -0.4, eL: 1.05, eR: 0.0, eSm: 0.45, sm: 1, smA: 0.5, op: 0.3, wd: 1, teeth: 1, blush: 0.28, tilt: -0.08, px: 0.2 }),
  determined: P({ bH: -0.25, bAL: -0.85, bAR: -0.8, eL: 0.88, eR: 0.88, slL: 0.5, slR: 0.5, ps: 0.9, sm: -0.05, smA: 0, jaw: 1, nose: 0.3, tilt: 0.02 }),
  think: P({ bH: 0.2, bHL: 0.65, bHR: -0.2, bAR: -0.4, eL: 0.85, eR: 0.7, px: 0.75, py: -0.75, sm: -0.12, smA: 0.3, op: 0.1, rd: 0.3, tilt: -0.1 }),
  smug: P({ bH: 0.1, bHL: 0.3, bHR: 0.1, bAL: 0.1, bAR: -0.2, eL: 0.62, eR: 0.6, eSm: 0.2, sm: 0.65, smA: 0.6, mx: 0.1, tilt: 0.05 }),
  plead: P({ bH: 0.65, bAL: 1, bAR: 1, eL: 1.25, eR: 1.25, ps: 1.4, star: 0.4, sm: -0.2, op: 0.15, rd: 0.2, tear: 0.5, blush: 0.15, tilt: 0.12 }),
  deadpan: P({ bH: -0.2, eL: 0.62, eR: 0.62, ps: 0.9, sm: -0.02, smA: 0 }),
  sidegrin: P({ bH: 0.2, bHL: 0.3, bAR: -0.3, eL: 0.85, eR: 0.8, eSm: 0.4, px: -0.8, sm: 0.7, smA: 0.5, op: 0.1, wd: 0.8, teeth: 0.4, blush: 0.2 }),
  warm: P({ bH: 0.35, bAL: 0.2, bAR: 0.15, eL: 0.85, eR: 0.85, eSm: 0.55, sm: 0.8, op: 0.12, wd: 0.7, blush: 0.4, tilt: -0.06 }),
  gasp: P({ bH: 0.9, eL: 1.3, eR: 1.25, ps: 0.5, sm: 0, op: 0.7, rd: 0.8, pale: 0.2 }),
  bored: P({ bH: -0.15, bAL: 0.1, bAR: 0.1, eL: 0.55, eR: 0.5, ps: 0.9, sm: -0.1, tilt: 0.06 }),
  amused: P({ bH: 0.4, bHL: 0.2, eL: 0.9, eR: 0.9, eSm: 0.55, sm: 0.8, smA: 0.3, op: 0.25, wd: 0.9, teeth: 0.7, blush: 0.15 }),
};

export function mixFace(a: Face, b: Face, t: number): Face {
  const o = { ...a } as Face;
  (Object.keys(o) as (keyof Face)[]).forEach((k) => {
    o[k] = lerp(a[k], b[k], t);
  });
  return o;
}
export function presetFace(name: string, k = 1): Face {
  const base = { ...NEUTRAL, ...(PRESETS[name] ?? {}) } as Face;
  return k >= 1 ? base : mixFace(NEUTRAL, base, k);
}

export interface FaceKey {
  t: number;
  e: string;
  k?: number;
  tr?: number;
}

export function faceAt(keys: FaceKey[], t: number): Face {
  const f0 = (i: number) => presetFace(keys[i].e, keys[i].k ?? 1);
  if (t <= keys[0].t) return f0(0);
  for (let i = 0; i < keys.length - 1; i++) {
    const n = keys[i + 1];
    if (t < n.t) {
      const tr = Math.max(0.1, n.tr ?? 0.3);
      const u = smooth((t - (n.t - tr)) / tr);
      if (u <= 0) return f0(i);
      return mixFace(f0(i), f0(i + 1), u);
    }
  }
  return f0(keys.length - 1);
}

// ---------- blinking ----------
const blinkCache = new Map<number, number[]>();
function blinkTimes(seed: number): number[] {
  let b = blinkCache.get(seed);
  if (!b) {
    b = [];
    let tt = 0.6 + rnd(seed) * 1.6;
    let i = 0;
    while (tt < 40) {
      b.push(tt);
      tt += 2 + rnd(seed * 7.7 + ++i) * 2; // every 2-4 s
    }
    blinkCache.set(seed, b);
  }
  return b;
}
/** returns 0 (open) .. 1 (fully closed). ~0.17s blink = 4 frames @24fps */
export function blinkAt(t: number, seed: number, extra: number[] = []): number {
  const all = blinkTimes(seed).concat(extra);
  let c = 0;
  for (const b of all) {
    const u = (t - b) / 0.17;
    if (u < 0 || u > 1) continue;
    const v = u < 0.3 ? u / 0.3 : u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
    c = Math.max(c, smooth(v));
  }
  return c;
}

// ---------- drawing ----------
export interface HeadColors {
  skin: string;
  skinSh: string;
  hair: string;
  hairHi: string;
  outline: string;
  eyeWhite: string;
  iris: string;
  mouthIn: string;
  tongue: string;
  blush: string;
  glasses?: boolean;
  hairStyle: "quiff" | "curly";
  beard?: boolean;
}

export interface HeadOpts {
  turn: number; // -1..1 look direction (local +x)
  nod: number; // + = chin down
  side: number; // local x sign of the SHADOW side
  lagX: number;
  lagY: number;
  t: number;
  blink: number;
  mouth: Mouth & { energy: number };
  seed: number;
  back?: boolean;
}

export function drawHead(ctx: CanvasRenderingContext2D, c: HeadColors, f: Face, o: HeadOpts) {
  const OL = 6;
  const t = o.t;
  const trem = f.tremble;
  const shake = (s: number) => Math.sin(t * 38 + s) * trem;
  const turnX = o.turn * 20;
  const nodY = o.nod * 14;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (o.back) {
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sd * 98, 10, 20, 26, 0, 0, Math.PI * 2);
      ctx.fillStyle = c.skin;
      ctx.fill();
      ctx.lineWidth = OL;
      ctx.strokeStyle = c.outline;
      ctx.stroke();
    }
    const bp = () => {
      ctx.beginPath();
      ctx.moveTo(-104, 30);
      ctx.bezierCurveTo(-130, -120, -50, -152, 6, -150);
      ctx.bezierCurveTo(78, -152, 130, -112, 104, 30);
      ctx.bezierCurveTo(100, 90, 50, 112, 0, 112);
      ctx.bezierCurveTo(-50, 112, -100, 90, -104, 30);
      ctx.closePath();
    };
    bp();
    ctx.fillStyle = c.hair;
    ctx.fill();
    ctx.save();
    bp();
    ctx.clip();
    ctx.fillStyle = c.hairHi;
    ctx.beginPath();
    ctx.moveTo(-o.side * 112, -160);
    ctx.lineTo(-o.side * 20, -160);
    ctx.quadraticCurveTo(-o.side * 52, -100, -o.side * 82, -40);
    ctx.lineTo(-o.side * 112, 0);
    ctx.fill();
    ctx.restore();
    bp();
    ctx.lineWidth = OL + 1;
    ctx.strokeStyle = c.outline;
    ctx.stroke();
    return;
  }

  // ----- ears -----
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 98 + turnX * 0.3, 10, 20, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.skin;
    ctx.fill();
    ctx.lineWidth = OL;
    ctx.strokeStyle = c.outline;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(s * 98 + turnX * 0.3, 12, 8, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.skinSh;
    ctx.fill();
  }

  // ----- face shape -----
  const facePath = () => {
    ctx.beginPath();
    ctx.moveTo(-98, -18);
    ctx.bezierCurveTo(-98, -92, -52, -112, 0, -112);
    ctx.bezierCurveTo(52, -112, 98, -92, 98, -18);
    ctx.bezierCurveTo(98, 52, 60, 108, 0, 110);
    ctx.bezierCurveTo(-60, 108, -98, 52, -98, -18);
    ctx.closePath();
  };
  facePath();
  ctx.fillStyle = c.skin;
  ctx.fill();
  ctx.save();
  facePath();
  ctx.clip();
  // pallor overlay (flat)
  if (f.pale > 0.02) {
    ctx.globalAlpha = clamp(f.pale) * 0.35;
    ctx.fillStyle = "#e9e3d2";
    ctx.fillRect(-110, -120, 220, 240);
    ctx.globalAlpha = 1;
  }
  // ONE hard cel shadow: crescent on the side facing away from the light
  const s = o.side;
  ctx.fillStyle = c.skinSh;
  ctx.beginPath();
  ctx.moveTo(s * 110, -120);
  ctx.lineTo(s * (66 - turnX * s * 0.3), -120);
  ctx.quadraticCurveTo(s * (46 - turnX * s * 0.3), -10, s * (62 - turnX * s * 0.3), 52);
  ctx.quadraticCurveTo(s * 46, 98, s * 6, 114);
  ctx.lineTo(s * 110, 120);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  facePath();
  ctx.lineWidth = OL + 1;
  ctx.strokeStyle = c.outline;
  ctx.stroke();

  // ----- cheeks / blush -----
  if (f.blush > 0.02) {
    ctx.fillStyle = c.blush;
    ctx.globalAlpha = clamp(f.blush) * 0.6;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sd * 62 + turnX * 0.8, 40 + nodY * 0.4, 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ----- hair (over the face, under eyes/brows) -----
  drawHair(ctx, c, o, f);

  // ----- eyes -----
  const blink = o.blink;
  const dartX = f.dart * Math.sin(t * 11) * 0.9;
  for (const sd of [-1, 1]) {
    const isL = sd === -1;
    const openBase = isL ? f.eL : f.eR;
    const open = clamp(openBase * (1 - blink), 0, 1.35);
    const slant = isL ? f.slL : f.slR;
    const ex = sd * 41 + turnX + shake(sd);
    const ey = -4 + nodY * 0.5;
    const rx = 25;
    const ry = 30;
    const eryEff = ry * Math.min(1.1, 0.7 + open * 0.3);
    ctx.save();
    ctx.translate(ex, ey);
    // eye white
    const eyePath = () => {
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, eryEff, 0, 0, Math.PI * 2);
    };
    eyePath();
    ctx.fillStyle = c.eyeWhite;
    ctx.fill();
    ctx.save();
    eyePath();
    ctx.clip();
    // pupil
    const pr = 13.5 * f.ps;
    const lookX = clamp(f.px + o.turn * 0.55 + dartX, -1.2, 1.2) * 12;
    const lookY = clamp(f.py, -1, 1) * 10 + nodY * 0.2;
    ctx.beginPath();
    ctx.arc(lookX, lookY, Math.max(8, pr + 4), 0, Math.PI * 2);
    ctx.fillStyle = c.iris;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lookX, lookY, Math.max(4, pr * 0.62), 0, Math.PI * 2);
    ctx.fillStyle = "#0f0a18";
    ctx.fill();
    // catchlights (light comes from -side)
    const cl = -s;
    const dim = 1 - clamp(f.pale) * 0.0;
    ctx.fillStyle = "#fff";
    ctx.globalAlpha = dim * (f.tear > 0.5 ? 1 : 0.95);
    ctx.beginPath();
    ctx.arc(lookX + cl * 5, lookY - 6, 4.6 + f.star * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lookX - cl * 5, lookY + 5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (f.star > 0.05) {
      // sparkle stars (dreaming of the phone)
      const sp = 0.7 + 0.3 * Math.sin(t * 9 + sd);
      ctx.fillStyle = "#fff";
      for (const [dx, dy, r] of [[-5, -3, 8], [6, 6, 5]] as number[][]) {
        const R = r * f.star * sp;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rr = i % 2 ? R * 0.28 : R;
          ctx.lineTo(lookX + dx + Math.cos(a) * rr, lookY + dy + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    // wet shine band
    if (f.tear > 0.05) {
      ctx.fillStyle = "rgba(150,210,255,0.85)";
      ctx.beginPath();
      ctx.ellipse(0, eryEff * (0.98 - f.tear * 0.42) + eryEff * 0.5, rx + 4, eryEff * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // upper lid (skin colour, slanted)
    const cover = clamp(1 - open, 0, 1) * 2 * eryEff; // from top
    const lid = -eryEff + cover;
    const inner = -sd; // inner end direction
    const yIn = lid + slant * 15;
    const yOut = lid - slant * 6;
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.moveTo(-rx - 4, -eryEff - 6);
    ctx.lineTo(rx + 4, -eryEff - 6);
    ctx.lineTo(inner > 0 ? rx + 4 : -rx - 4, inner > 0 ? yIn : yIn);
    ctx.lineTo(inner > 0 ? -rx - 4 : rx + 4, yOut);
    ctx.closePath();
    ctx.fill();
    // happy-eye cheek push
    if (f.eSm > 0.03 && (isL || openBase > 0.3)) {
      const cy = eryEff * (2.3 - 1.85 * f.eSm);
      ctx.beginPath();
      ctx.ellipse(0, cy, rx * 1.6, eryEff * 1.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = c.skin;
      ctx.fill();
      if (f.eSm > 0.35) {
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(0, cy, rx * 1.6, eryEff * 1.3, 0, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
    }
    ctx.restore();
    // outline of lid line
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 5.5;
    if (open < 0.9 && f.eSm < 0.5) {
      ctx.beginPath();
      const x1 = inner > 0 ? rx : -rx;
      const x2 = -x1;
      ctx.moveTo(x2, lid - slant * 6);
      ctx.lineTo(x1, lid + slant * 15);
      ctx.stroke();
    }
    // top lash line + eye outline
    ctx.lineWidth = 5;
    eyePath();
    ctx.globalAlpha = open < 0.9 ? 0.0 : 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (open >= 0.9) {
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, eryEff, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.lineWidth = 7;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ----- nose -----
  ctx.strokeStyle = c.outline;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(turnX * 1.0 - 3, 22 + nodY * 0.6);
  ctx.quadraticCurveTo(turnX * 1.0 + 8 + f.nose * 4, 32 + nodY * 0.6, turnX * 1.0 - 2, 36 + nodY * 0.6);
  ctx.stroke();
  if (f.nose > 0.05) {
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(turnX - 9 + i * 6 - 4, 6 + nodY * 0.5 + i * 0.0);
      ctx.lineTo(turnX - 5 + i * 6 + 4, 3 + nodY * 0.5);
      ctx.globalAlpha = clamp(f.nose);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // ----- brows -----
  ctx.strokeStyle = c.hair;
  ctx.lineWidth = 12;
  for (const sd of [-1, 1]) {
    const isL = sd === -1;
    const h = f.bH + (isL ? f.bHL : f.bHR);
    const ang = isL ? f.bAL : f.bAR;
    const cx = sd * 43 + turnX + shake(sd * 2) * 1.5;
    const cy = -64 - h * 26 + nodY * 0.4 + shake(sd * 3) * 1.5;
    const yIn = cy - ang * 15;
    const yOut = cy + ang * 9;
    const xi = cx - sd * 22;
    const xo = cx + sd * 24;
    ctx.beginPath();
    ctx.moveTo(xi, yIn);
    ctx.quadraticCurveTo(cx, cy - 7 - Math.abs(ang) * -2, xo, yOut);
    ctx.stroke();
  }

  // ----- mouth -----
  drawMouth(ctx, c, f, o, turnX, nodY);

  // ----- glasses -----
  if (c.glasses) {
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 6;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(sd * 41 + turnX - 33, -40 + nodY * 0.5, 66, 62, 18);
      ctx.stroke();
      ctx.fillStyle = "rgba(190,235,255,0.22)";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(turnX - 8, -14 + nodY * 0.5);
    ctx.lineTo(turnX + 8, -14 + nodY * 0.5);
    ctx.stroke();
  }

  // ----- tears / sweat / vein -----
  if (f.cry > 0.05) {
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const ph = ((t * 0.85 + k * 0.5 + (sd > 0 ? 0.23 : 0)) % 1 + 1) % 1;
        const ty = 22 + ph * ph * 120; // accelerates with gravity
        const tx = sd * (52 - ph * 4) + turnX;
        ctx.globalAlpha = clamp(f.cry) * (1 - ph * 0.5);
        ctx.fillStyle = "#9edcff";
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(tx, ty - 13);
        ctx.quadraticCurveTo(tx + 9, ty + 3, tx, ty + 8);
        ctx.quadraticCurveTo(tx - 9, ty + 3, tx, ty - 13);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  if (f.sweat > 0.05) {
    const ph = (t * 0.7) % 1;
    const sx = -s * (96 + ph * 14);
    const sy = -70 + ph * ph * 70;
    ctx.globalAlpha = clamp(f.sweat) * (1 - ph * 0.6);
    ctx.fillStyle = "#bfeaff";
    ctx.strokeStyle = c.outline;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 18);
    ctx.quadraticCurveTo(sx + 12, sy + 2, sx, sy + 10);
    ctx.quadraticCurveTo(sx - 12, sy + 2, sx, sy - 18);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (f.vein > 0.05) {
    ctx.strokeStyle = "#e0262e";
    ctx.lineWidth = 6;
    const k = 1 + Math.sin(t * 16) * 0.12;
    ctx.save();
    ctx.translate(-s * 66, -92);
    ctx.scale(k, k);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      const a = (i * Math.PI) / 2 + 0.4;
      ctx.arc(Math.cos(a) * 12, Math.sin(a) * 12, 10, a + Math.PI * 0.55, a + Math.PI * 1.45);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawMouth(ctx: CanvasRenderingContext2D, c: HeadColors, f: Face, o: HeadOpts, turnX: number, nodY: number) {
  const m = o.mouth;
  const en = m.energy;
  // merge facial emotion with lip-sync (viseme)
  let op: number;
  let wd: number;
  let rd: number;
  if (m.speaking) {
    op = clamp(f.op * 0.35 + m.open * en * (0.85 + Math.max(0, f.sm) * 0.0), 0, 1.15);
    wd = clamp(f.wd * 0.5 + m.wide + Math.max(0, f.sm) * 0.25, 0, 1.2);
    rd = clamp(f.rd * 0.4 + m.round, 0, 1);
  } else {
    op = f.op;
    wd = f.wd;
    rd = f.rd;
  }
  const trem = f.tremble;
  const sm = f.sm + Math.sin(o.t * 34) * 0.12 * trem;
  const cx = turnX * 0.75 + f.mx * 16;
  const cy = 62 + nodY * 0.7;
  const cw = Math.max(10, 24 + 16 * wd - 13 * rd + sm * 6);
  const lcY = cy - sm * 15 - f.smA * 7; // left corner
  const rcY = cy - sm * 15 + f.smA * 7;
  const xl = cx - cw;
  const xr = cx + cw;
  const mid = (lcY + rcY) / 2;
  const sag = 20 * sm;
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = c.outline;
  if (op < 0.06) {
    ctx.beginPath();
    ctx.moveTo(xl, lcY);
    ctx.quadraticCurveTo(cx, mid + sag * 1.6, xr, rcY);
    ctx.stroke();
    if (f.bite > 0.1) {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.roundRect(cx - 12, mid + sag * 0.8 - 2, 22, 11, 4);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (f.jaw > 0.3) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-98 + 30, 54);
      ctx.lineTo(-98 + 36, 76);
      ctx.moveTo(98 - 30, 54);
      ctx.lineTo(98 - 36, 76);
      ctx.stroke();
    }
  } else {
    const drop = op * 62;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(xl, lcY);
      ctx.bezierCurveTo(xl + (xr - xl) * 0.3 - rd * 6, mid + sag * 0.8 - 5 - rd * 7, xr - (xr - xl) * 0.3 + rd * 6, mid + sag * 0.8 - 5 - rd * 7, xr, rcY);
      ctx.bezierCurveTo(xr + rd * 10, rcY + drop * 1.25, xl - rd * 10, lcY + drop * 1.25, xl, lcY);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = c.mouthIn;
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    const teeth = clamp(Math.max(f.teeth, m.speaking ? 0.55 * (1 - rd) : 0));
    if (teeth > 0.05) {
      ctx.fillStyle = "#fffdf5";
      ctx.fillRect(xl - 10, Math.min(lcY, rcY) - 12, xr - xl + 20, 12 + 14 * teeth + op * 4);
    }
    ctx.fillStyle = c.tongue;
    ctx.beginPath();
    ctx.ellipse(cx, mid + drop * 1.0 + 8, cw * 0.62, 14 + drop * 0.35 + f.tongue * 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    path();
    ctx.stroke();
  }
  // smile creases (cheeks lift in a real smile)
  if (sm > 0.45) {
    ctx.lineWidth = 4;
    ctx.globalAlpha = clamp((sm - 0.45) * 1.6);
    for (const [x, y, d] of [[xl, lcY, -1], [xr, rcY, 1]] as number[][]) {
      ctx.beginPath();
      ctx.arc(x + d * 8, y - 2, 11, d < 0 ? Math.PI * 0.6 : Math.PI * 1.4 - Math.PI * 0.8 + Math.PI * 0.0, d < 0 ? Math.PI * 1.4 : Math.PI * 0.4 + Math.PI * 0.0, d > 0);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- hair (drawn after face so it sits on top) ----------
export function drawHair(ctx: CanvasRenderingContext2D, c: HeadColors, o: HeadOpts, f: Face) {
  const OL = 6.5;
  const lx = clamp(o.lagX, -30, 30);
  const ly = clamp(o.lagY, -30, 30);
  const wob = Math.sin(o.t * 7) * 1.2;
  const s = o.side;
  const turnX = o.turn * 12;
  const up = f.bH * -4;
  ctx.lineJoin = "round";
  const path = () => {
    ctx.beginPath();
    if (c.hairStyle === "curly") {
      // curly bumps
      ctx.moveTo(-104, 0);
      const n = 9;
      for (let i = 0; i <= n; i++) {
        const a = Math.PI + (i / n) * Math.PI;
        const r = 112 + (i % 2 ? 8 : 20);
        const px = Math.cos(a) * r + lx * 0.5 * (i / n);
        const py = Math.sin(a) * (r + 2) - 14 + ly * 0.5;
        ctx.quadraticCurveTo(Math.cos(a - Math.PI / n) * (r + 22), Math.sin(a - Math.PI / n) * (r + 22) - 14, px, py);
      }
      ctx.lineTo(104, -2);
      ctx.lineTo(88, -56);
      ctx.quadraticCurveTo(40, -80, 0, -76);
      ctx.quadraticCurveTo(-40, -80, -88, -56);
      ctx.closePath();
    } else {
      ctx.moveTo(-106, 8);
      ctx.bezierCurveTo(-120, -118, -50, -150 + up, 10 + lx * 0.3, -148 + up);
      ctx.bezierCurveTo(78, -152 + up, 124, -112, 106, 8);
      ctx.lineTo(94, -34);
      // fringe, spiky, tips follow motion lag
      const tips: [number, number, number, number][] = [
        [80, -70, 62 + lx * 0.6, -94],
        [56, -74, 42 + lx, -64 + ly * 0.8],
        [34, -62, 14 + lx * 1.1, -92 + wob],
        [4, -62, -14 + lx * 1.1, -58 + ly],
        [-24, -76, -46 + lx, -86 + wob],
        [-52, -66, -70 + lx * 0.8, -62 + ly * 0.6],
        [-80, -78, -92 + lx * 0.5, -48],
      ];
      for (const [cxp, cyp, txp, typ] of tips) {
        ctx.lineTo(cxp + turnX * 0.4, cyp);
        ctx.lineTo(txp + turnX * 0.4, typ);
      }
      ctx.lineTo(-94, -34);
      ctx.lineTo(-106, 8);
      ctx.closePath();
    }
  };
  path();
  ctx.fillStyle = c.hair;
  ctx.fill();
  ctx.save();
  path();
  ctx.clip();
  // one hard highlight on the lit side (opposite the shadow)
  ctx.fillStyle = c.hairHi;
  ctx.beginPath();
  ctx.moveTo(-s * 112, -160);
  ctx.lineTo(-s * 20, -160);
  ctx.quadraticCurveTo(-s * 52, -120, -s * 82, -92);
  ctx.quadraticCurveTo(-s * 98, -70, -s * 112, -60);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  path();
  ctx.lineWidth = OL;
  ctx.strokeStyle = c.outline;
  ctx.stroke();
  // cowlick tuft
  if (c.hairStyle === "quiff") {
    ctx.beginPath();
    ctx.moveTo(-14, -142 + up);
    ctx.quadraticCurveTo(10 + lx * 1.4, -186 + ly + up, 44 + lx * 1.8, -176 + ly * 1.5 + up);
    ctx.quadraticCurveTo(26 + lx * 1.2, -158 + up, 22, -142 + up);
    ctx.closePath();
    ctx.fillStyle = c.hair;
    ctx.fill();
    ctx.lineWidth = OL;
    ctx.stroke();
  }
  // forehead hair-cast shadow band (ONE hard shape) under the fringe
  if (c.beard) {
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.moveTo(-70, 70);
    ctx.quadraticCurveTo(0, 150, 70, 70);
    ctx.quadraticCurveTo(0, 118, -70, 70);
    ctx.fill();
  }
}
