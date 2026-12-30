// FULL FACE ACTING. The whole face acts together: brows, eyes (size/shape/gaze/shine), mouth corners, cheeks,
// nose, forehead, blush/pale/red, tears, sweat, veins. Expressions morph between keys — they never pop.
import { cel, ell, smoothPath, line, STYLE, setLocalLight, mixCol, type Ctx } from "./gfx";
import { clamp, lerp, smooth, TAU, noise } from "./util";
import type { CharDef } from "./defs";
import type { MouthState } from "./visemes";

export interface Face {
  bhL: number; bhR: number; baL: number; baR: number;
  eoL: number; eoR: number; lid: number; squint: number; happy: number; pupil: number;
  gx: number; gy: number; shine: number; money: number;
  mo: number; mw: number; smL: number; smR: number; teeth: number; tongue: number; press: number;
  blush: number; pale: number; red: number; sweat: number; tear: number; nose: number; cheek: number; jaw: number; vein: number; trem: number;
}
export const FACE_KEYS = [
  "bhL", "bhR", "baL", "baR", "eoL", "eoR", "lid", "squint", "happy", "pupil", "gx", "gy", "shine", "money",
  "mo", "mw", "smL", "smR", "teeth", "tongue", "press", "blush", "pale", "red", "sweat", "tear", "nose", "cheek", "jaw", "vein", "trem",
] as const;

export const NEUTRAL: Face = {
  bhL: 0, bhR: 0, baL: 0, baR: 0, eoL: 1, eoR: 1, lid: 0, squint: 0, happy: 0, pupil: 1, gx: 0, gy: 0, shine: 0.25, money: 0,
  mo: 0, mw: 0, smL: 0.08, smR: 0.08, teeth: 0, tongue: 0, press: 0, blush: 0, pale: 0, red: 0, sweat: 0, tear: 0, nose: 0, cheek: 0, jaw: 0, vein: 0, trem: 0,
};

type P = Partial<Face> & { bh?: number; ba?: number; eo?: number; sm?: number };
function expand(p: P): Partial<Face> {
  const o: Partial<Face> = { ...p };
  if (p.bh !== undefined) { o.bhL ??= p.bh; o.bhR ??= p.bh; }
  if (p.ba !== undefined) { o.baL ??= p.ba; o.baR ??= p.ba; }
  if (p.eo !== undefined) { o.eoL ??= p.eo; o.eoR ??= p.eo; }
  if (p.sm !== undefined) { o.smL ??= p.sm; o.smR ??= p.sm; }
  delete (o as P).bh; delete (o as P).ba; delete (o as P).eo; delete (o as P).sm;
  return o;
}

const RAW: Record<string, P> = {
  neutral: {},
  calm: { sm: 0.1, lid: 0.1 },
  smile: { bh: 0.2, sm: 0.7, cheek: 0.55, squint: 0.15, shine: 0.5 },
  grin: { bh: 0.35, happy: 0.6, sm: 1, mo: 0.38, mw: 0.9, teeth: 1, cheek: 1, shine: 0.7, blush: 0.1 },
  joy: { bh: 0.55, happy: 0.8, sm: 1, mo: 0.6, mw: 0.85, teeth: 1, cheek: 1, blush: 0.25, shine: 0.9 },
  smirk: { bhL: 0.55, bhR: -0.1, baL: -0.25, baR: -0.35, lid: 0.28, squint: 0.2, smL: 1, smR: 0.1, cheek: 0.3, gx: 0.5 },
  sly: { bh: -0.18, ba: -0.55, lid: 0.35, squint: 0.3, smL: 0.55, smR: 0.0, pupil: 0.92, gx: 0.2 },
  mystery: { bh: -0.32, ba: -0.6, lid: 0.3, squint: 0.32, sm: -0.05, press: 0.35, pupil: 0.85, shine: 0.15 },
  serious: { bh: -0.3, ba: -0.55, lid: 0.18, sm: -0.2, press: 0.55 },
  thinking: { bhL: 0.7, bhR: -0.2, baL: 0.2, lid: 0.15, gx: 0.6, gy: -0.8, sm: -0.1, mw: -0.5, mo: 0.04 },
  suspicious: { bhL: 0.6, bhR: -0.45, baR: -0.6, lid: 0.4, squint: 0.4, sm: -0.12, gx: 0.85, press: 0.3 },
  money: { eo: 1.28, bh: 0.85, money: 1, mo: 0.75, mw: 0.85, sm: 1, teeth: 1, cheek: 0.8, shine: 1 },
  proud: { bh: 0.15, ba: -0.15, lid: 0.18, smL: 0.85, smR: 0.55, cheek: 0.5, shine: 0.5 },
  frozen: { bh: 0.3, sm: 0.55, eo: 1.05, cheek: 0.1, sweat: 0.25, shine: 0.3, gx: 0.15 },
  buffer: { bhL: 0.7, bhR: 0.1, baL: 0.5, eo: 1.12, sm: 0.1, mw: -0.3, mo: 0.1, gy: -0.45, gx: -0.4, sweat: 0.55, pale: 0.12 },
  disbelief: { bh: 0.95, ba: 0.25, eo: 1.32, pupil: 0.72, mo: 0.45, mw: -0.1, sm: -0.45, jaw: 0.35, pale: 0.25, sweat: 0.5, trem: 0.4 },
  annoyed: { bh: -0.2, ba: -0.55, lid: 0.25, squint: 0.35, sm: -0.5, press: 0.6, nose: 0.25, red: 0.15 },
  angry: { bh: -0.55, ba: -1, eo: 1.02, squint: 0.55, pupil: 0.7, sm: -0.85, mo: 0.14, mw: 0.45, teeth: 1, nose: 0.6, red: 0.55, vein: 0.5 },
  rage: { bh: -0.85, ba: -1, eo: 1.2, squint: 0.4, pupil: 0.52, sm: -1, mo: 0.95, mw: 0.75, teeth: 1, tongue: 0.4, red: 1, vein: 1, nose: 1, jaw: 0.2, trem: 0.3 },
  shock: { bh: 1, ba: 0.15, eo: 1.5, pupil: 0.5, mo: 0.7, mw: -0.25, pale: 0.4, sm: -0.2, sweat: 0.3 },
  take: { bh: 1, ba: 0.2, eo: 1.65, pupil: 0.38, mo: 1, mw: -0.15, jaw: 1, pale: 0.7, sweat: 1, sm: -0.3, trem: 0.6, shine: 0 },
  deadpan: { bh: -0.05, lid: 0.36, sm: -0.14, press: 0.25, eo: 0.96 },
  cold: { bh: -0.12, ba: -0.25, lid: 0.4, sm: -0.04, press: 0.2, eo: 0.98, pupil: 0.9 },
  gloat: { bhL: 0.35, bhR: -0.1, baL: -0.3, lid: 0.4, squint: 0.25, smL: 0.5, smR: 0.1, cheek: 0.3 },
  fake: { bh: 0.5, ba: 0.9, eo: 0.95, sm: -0.6, mo: 0.18, shine: 0.9, tear: 0.35, trem: 0.5 },
  laugh: { bh: 0.5, happy: 1, sm: 1, mo: 0.95, mw: 0.8, teeth: 1, tongue: 0.5, cheek: 1, blush: 0.3, shine: 0.6 },
  curious: { bhL: 0.75, bhR: 0.55, eo: 1.12, sm: 0.1, shine: 0.6, mo: 0.05 },
  gasp: { bh: 0.8, ba: 0.2, eo: 1.3, pupil: 0.65, mo: 0.55, mw: -0.3, pale: 0.15, sm: -0.1 },
  bored: { bh: -0.1, lid: 0.6, sm: -0.15, press: 0.2, eo: 0.95 },
  worry: { bh: 0.5, ba: 0.8, eo: 1.1, sm: -0.3, mo: 0.06, trem: 0.4, sweat: 0.3, shine: 0.7 },
};
export const EMO: Record<string, Partial<Face>> = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, expand(v)]));

export function mixFace(a: Face, b: Face, t: number): Face {
  const o = { ...a };
  for (const k of FACE_KEYS) o[k] = lerp(a[k], b[k], t);
  return o;
}
export function emoTarget(name: string, k = 1): Face {
  const e = EMO[name] ?? {};
  const o = { ...NEUTRAL };
  for (const key of FACE_KEYS) if (e[key] !== undefined) o[key] = lerp(NEUTRAL[key], e[key] as number, k);
  return o;
}

export interface EmoKey { t: number; e: string; k?: number; d?: number }
const cache = new WeakMap<EmoKey[], Face[]>();
export function faceAt(keys: EmoKey[], t: number): Face {
  if (!keys.length) return { ...NEUTRAL };
  let tg = cache.get(keys);
  if (!tg) {
    tg = keys.map((k) => emoTarget(k.e, k.k ?? 1));
    cache.set(keys, tg);
  }
  let i = -1;
  for (let j = 0; j < keys.length; j++) if (keys[j].t <= t) i = j;
  if (i < 0) return { ...tg[0] };
  const a = i > 0 ? tg[i - 1] : tg[0];
  const u = clamp((t - keys[i].t) / Math.max(0.04, keys[i].d ?? 0.24));
  return mixFace(a, tg[i], smooth(u));
}

export interface HeadState {
  x: number; y: number; rot: number; turn: number; pitch: number;
  F: Face; blink: number; t: number; lag: [number, number];
  back: boolean; mouth: MouthState | null; amp: number; chew: number; seed: number;
}

/** draws the head, centred on (hs.x, hs.y) */
export function drawHead(ctx: Ctx, d: CharDef, hs: HeadState) {
  const { hrx: rx, hry: ry0 } = d.b;
  const F = hs.F;
  const sil = STYLE.sil;
  const jawS = ry0 * F.jaw * 0.2;
  const ry = ry0 + jawS * 0.5;
  const cyO = jawS * 0.5;
  const T = clamp(hs.turn, -1, 1);
  const aT = Math.abs(T);
  const sg = T >= 0 ? 1 : -1;
  const cosT = Math.cos(aT * 0.7);
  const fx = T * 0.3 * rx;
  const fy = hs.pitch * 0.14 * ry + cyO;
  const c = d.c;
  const skin = mixCol(mixCol(c.skin, "#f0ead2", F.pale * 0.55), "#e8392f", F.red * 0.55);
  const skinSh = mixCol(mixCol(c.skinSh, "#c9c3a4", F.pale * 0.5), "#b8231f", F.red * 0.5);

  ctx.save();
  ctx.translate(hs.x, hs.y);
  ctx.rotate(hs.rot);
  setLocalLight(hs.rot);

  const headPath = () => {
    const ch = d.b.chin;
    smoothPath(ctx, [
      [0, -ry + cyO], [rx * 0.8, -ry * 0.72 + cyO], [rx, -ry * 0.1 + cyO], [rx * (0.5 + 0.42 * ch), ry * 0.66 + cyO],
      [0, ry + cyO], [-rx * (0.5 + 0.42 * ch), ry * 0.66 + cyO], [-rx, -ry * 0.1 + cyO], [-rx * 0.8, -ry * 0.72 + cyO],
    ]);
  };

  // --- back hair / hair mass behind head
  drawHairBack(ctx, d, rx, ry, cyO, hs);

  // --- ears (far ear hidden when turned)
  const ear = (s: number) => {
    const near = s * T < 0;
    const vis = aT < 0.12 ? 1 : near ? 1 : clamp(1 - aT * 1.6);
    if (vis < 0.08) return;
    const ex = s * rx * (near ? 1 - 0.46 * aT : 0.98 - 0.3 * aT);
    const onFace = near && aT > 0.35;
    if (onFace) return; // drawn after face
    cel(ctx, () => ell(ctx, ex, 0.08 * ry + cyO, rx * 0.14 * vis, ry * 0.18), skin, skinSh, 5, 5);
  };
  if (!hs.back) {
    ear(-1);
    ear(1);
  } else {
    for (const s of [-1, 1]) cel(ctx, () => ell(ctx, s * rx * 0.98, 0.08 * ry + cyO, rx * 0.14, ry * 0.18), skin, skinSh, 5, 5);
  }

  // --- neck-side jaw + head
  cel(ctx, headPath, skin, skinSh, rx * 0.2, 6.5);

  if (sil) {
    drawHairFront(ctx, d, rx, ry, cyO, hs);
    ctx.restore();
    setLocalLight(0);
    return;
  }
  if (hs.back) {
    drawHairFront(ctx, d, rx, ry, cyO, hs);
    ctx.restore();
    setLocalLight(0);
    return;
  }

  // near ear drawn on the face in 3/4 turn
  if (aT > 0.35) {
    const s = -sg;
    cel(ctx, () => ell(ctx, s * rx * (1 - 0.5 * aT), 0.08 * ry + cyO, rx * 0.13, ry * 0.17), skin, skinSh, 5, 5);
  }

  // --- red anger tint stripes / stubble
  if (d.look.stubble) {
    ctx.save();
    ctx.beginPath();
    headPath();
    ctx.clip();
    ctx.fillStyle = "rgba(20,14,10,0.30)";
    ctx.beginPath();
    ctx.moveTo(-rx * 1.1, 0.25 * ry + fy);
    ctx.quadraticCurveTo(0, 0.55 * ry + fy, rx * 1.1, 0.25 * ry + fy);
    ctx.lineTo(rx * 1.1, ry * 1.2);
    ctx.lineTo(-rx * 1.1, ry * 1.2);
    ctx.fill();
    ctx.restore();
  }

  // --- features
  const eyeDx = 0.4 * rx * cosT;
  const eyeY = -0.03 * ry + fy;
  const erx0 = 0.215 * rx * d.look.eye;
  const ery0 = 0.3 * ry * d.look.eye;
  const hab = d.habit;
  const eyes = [
    { s: -1, o: F.eoL, bh: F.bhL, ba: F.baL, sm: F.smL },
    { s: 1, o: F.eoR, bh: F.bhR, ba: F.baR, sm: F.smR },
  ];

  // cheeks / blush
  if (F.blush > 0.02 || F.cheek > 0.4) {
    for (const e of eyes) {
      const bx = fx + e.s * eyeDx * 1.12;
      const by = fy + 0.33 * ry;
      ctx.save();
      ctx.globalAlpha = clamp(F.blush * 0.85);
      ctx.fillStyle = "#ff5f6b";
      ctx.beginPath();
      ell(ctx, bx, by, rx * 0.2, ry * 0.1);
      ctx.fill();
      ctx.restore();
      if (F.blush > 0.2) {
        ctx.globalAlpha = clamp(F.blush);
        for (let i = -1; i <= 1; i++) line(ctx, [[bx + i * 9 - 3, by - 6], [bx + i * 9 + 4, by + 6]], 2.6, "#d8283a");
        ctx.globalAlpha = 1;
      }
    }
  }

  for (const e of eyes) {
    const s = e.s;
    const farEye = s * T > 0;
    const sx = farEye ? 1 - 0.3 * aT : 1 + 0.05 * aT;
    const ecx = fx + s * eyeDx;
    const erx = erx0 * sx;
    const ery = ery0;
    // tremble
    const tr = F.trem * 1.6;
    const jx = noise(hs.t * 30 + s) * tr;
    const jy = noise(hs.t * 28 + s * 3 + 9) * tr;
    drawEye(ctx, d, ecx + jx, eyeY + jy, erx, ery, e.o * (1 - hs.blink), F, s, hs.t, T);
  }

  // brows (act WITH the eyes)
  for (const e of eyes) {
    const s = e.s;
    const farEye = s * T > 0;
    const sx = farEye ? 1 - 0.3 * aT : 1 + 0.05 * aT;
    const ecx = fx + s * eyeDx;
    const erx = erx0 * sx;
    const base = eyeY - ery0 * 1.5 - e.bh * 21 + (e.o - 1) * -10 * 0 - Math.max(0, e.o - 1) * 26;
    const jit = noise(hs.t * 1.3 + s * 7 + hs.seed) * 1.4 + noise(hs.t * 33 + s) * F.trem * 1.8;
    const inX = ecx - s * erx * 0.9;
    const outX = ecx + s * erx * 1.25;
    const inY = base - e.ba * 17 + jit;
    const outY = base + e.ba * 6 + jit;
    const midY = (inY + outY) / 2 - 6 - Math.max(0, e.bh) * 4;
    ctx.beginPath();
    ctx.moveTo(outX, outY);
    ctx.quadraticCurveTo((inX + outX) / 2, midY, inX, inY);
    ctx.lineWidth = 11 * d.look.browW * (0.82 + 0.2 * Math.max(0, -e.ba));
    ctx.strokeStyle = c.brow;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  // forehead lines: worry / surprise
  const fh = clamp((F.bhL + F.bhR) / 2 - 0.45) * 2 + F.trem * 0.3;
  if (fh > 0.05) {
    ctx.globalAlpha = clamp(fh);
    for (let i = 0; i < 2; i++) {
      const yy = eyeY - ery0 * 2.35 - i * 13;
      ctx.beginPath();
      ctx.moveTo(fx - rx * 0.38, yy + 3);
      ctx.quadraticCurveTo(fx, yy - 4, fx + rx * 0.38, yy + 3);
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = skinSh;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const gl = clamp(-(F.baL + F.baR) / 2 - 0.45) * 2;
  if (gl > 0.05) {
    ctx.globalAlpha = clamp(gl);
    for (const o of [-5, 5]) line(ctx, [[fx + o, eyeY - ery0 * 2.0], [fx + o * 0.7, eyeY - ery0 * 1.35]], 3.4, skinSh);
    ctx.globalAlpha = 1;
  }

  // nose
  const nx = fx * 1.28 + sg * aT * rx * 0.06;
  const ny = fy + 0.3 * ry;
  const nw = rx * 0.085;
  cel(ctx, () => ell(ctx, nx, ny, nw * (1 + F.nose * 0.5), ry * 0.065), skinSh, null, 0, 3.4);
  if (F.nose > 0.2) {
    ctx.globalAlpha = clamp(F.nose);
    for (const o of [-1, 1]) line(ctx, [[nx + o * nw * 1.8, ny - 20], [nx + o * nw * 0.7, ny - 10]], 3.2, skinSh);
    ctx.globalAlpha = 1;
  }

  // mouth + moustache
  drawMouth(ctx, d, rx, ry, fx * 1.12, fy + 0.6 * ry, cosT, aT, F, hs, skinSh);

  // sweat
  if (F.sweat > 0.08) {
    const n = F.sweat > 0.7 ? 3 : F.sweat > 0.3 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const ph = (hs.t * 0.9 + i * 0.37) % 1;
      const side = i % 2 === 0 ? 1 : -1;
      const x0 = side * rx * (0.95 + ph * 0.18);
      const y0 = -ry * 0.55 + ph * ry * 0.45 + ph * ph * 40;
      const sz = 8 + 4 * F.sweat;
      ctx.globalAlpha = clamp(F.sweat * 1.5) * (1 - ph * 0.5);
      cel(ctx, () => { ctx.moveTo(x0, y0 - sz * 1.6); ctx.quadraticCurveTo(x0 + sz, y0, x0, y0 + sz * 0.7); ctx.quadraticCurveTo(x0 - sz, y0, x0, y0 - sz * 1.6); }, "#9fe3ff", "#62b7e6", 3, 3);
      ctx.globalAlpha = 1;
    }
  }
  // tears: well, then fall with gravity
  if (F.tear > 0.08) {
    for (const e of eyes) {
      const ecx = fx + e.s * eyeDx;
      const ph = (hs.t * 0.8 + (e.s > 0 ? 0.3 : 0)) % 1;
      const by = eyeY + ery0 * 0.9;
      ctx.globalAlpha = clamp(F.tear * 1.2);
      cel(ctx, () => ell(ctx, ecx, by, erx0 * 0.9, 5 + F.tear * 5), "#bfeeff", null, 0, 2.5);
      if (F.tear > 0.5) {
        const yy = by + ph * ph * 120;
        cel(ctx, () => { ctx.moveTo(ecx, yy - 12); ctx.quadraticCurveTo(ecx + 8, yy + 2, ecx, yy + 8); ctx.quadraticCurveTo(ecx - 8, yy + 2, ecx, yy - 12); }, "#bfeeff", "#7fc6e8", 3, 2.5);
      }
      ctx.globalAlpha = 1;
    }
  }

  drawHairFront(ctx, d, rx, ry, cyO, hs);

  // temple vein pops in cartoon rage (branching pulsing vein)
  if (F.vein > 0.15) {
    const vx = rx * 0.6;
    const vy = -ry * 0.58;
    const k = F.vein * (1 + 0.14 * Math.sin(hs.t * 22));
    ctx.save();
    ctx.translate(vx, vy);
    ctx.scale(k, k);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [w, col] of [[11, STYLE.ol], [6, "#d8262b"]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(-6, 18);
      ctx.quadraticCurveTo(10, 4, 0, -10);
      ctx.quadraticCurveTo(-8, -20, 6, -30);
      ctx.moveTo(4, 2);
      ctx.quadraticCurveTo(16, -2, 24, 8);
      ctx.moveTo(-2, -12);
      ctx.quadraticCurveTo(-16, -14, -22, -24);
      ctx.stroke();
    }
    ctx.restore();
  }
  void hab;
  ctx.restore();
  setLocalLight(0);
}

function drawEye(ctx: Ctx, d: CharDef, cx: number, cy: number, rx: number, ry: number, o: number, F: Face, s: number, t: number, T: number) {
  const c = d.c;
  const lidAmt = clamp(F.lid + (d.habit.lid > 0 ? d.habit.lid * (1 - F.eoL * 0.2) : 0), 0, 0.95);
  const sx = rx * (1 + Math.max(0, o - 1) * 0.12);
  const oy = ry * clamp(o, 0.03, 1.6);
  if (F.happy > 0.45 || o < 0.07) {
    const a = o < 0.07 ? 1 : (F.happy - 0.45) / 0.55;
    ctx.beginPath();
    if (o < 0.07 && F.happy <= 0.45) {
      ctx.moveTo(cx - sx * 1.05, cy + ry * 0.05);
      ctx.quadraticCurveTo(cx, cy + ry * 0.38, cx + sx * 1.05, cy + ry * 0.05);
    } else {
      ctx.moveTo(cx - sx * 1.05, cy + ry * 0.35);
      ctx.quadraticCurveTo(cx, cy - ry * (0.75 * a + 0.1), cx + sx * 1.05, cy + ry * 0.35);
    }
    ctx.lineWidth = 8.5;
    ctx.strokeStyle = STYLE.ol;
    ctx.lineCap = "round";
    ctx.stroke();
    return;
  }
  const eyePath = () => ell(ctx, cx, cy, sx, oy);
  ctx.beginPath();
  eyePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  eyePath();
  ctx.clip();
  // iris + pupil
  const ir = Math.min(sx * 0.82, oy * 0.98) * (0.9 + 0.1 * F.pupil);
  const px = cx + clamp(F.gx, -1, 1) * (sx - ir * 0.55) * 0.9 + T * sx * 0.12;
  const py = cy + clamp(F.gy, -1, 1) * Math.max(0, oy - ir * 0.5) * 0.8;
  if (F.money < 0.05) {
    ctx.beginPath();
    ctx.arc(px, py, ir, 0, TAU);
    ctx.fillStyle = c.iris;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, ir * 0.52 * F.pupil, 0, TAU);
    ctx.fillStyle = "#06040a";
    ctx.fill();
    // catchlights follow the single scene light (upper-left)
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(px - ir * 0.34, py - ir * 0.38, ir * (0.24 + 0.1 * F.shine), 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(px + ir * 0.3, py + ir * 0.34, ir * 0.1, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    const r = Math.min(sx, oy) * 1.0;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.96, 0, TAU);
    ctx.fillStyle = "#ffd23f";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#b8841a";
    ctx.stroke();
    ctx.fillStyle = "#7a4a00";
    ctx.font = `800 ${Math.round(r * 1.5)}px "Baloo Da 2","Noto Sans Bengali",sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("৳", cx, cy + r * 0.12);
    ctx.fillStyle = "#fff8";
    ctx.beginPath();
    ctx.arc(cx - r * 0.45, cy - r * 0.45, r * 0.18, 0, TAU);
    ctx.fill();
  }
  if (F.shine > 0.6) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath();
    ctx.arc(px + ir * 0.5, py - ir * 0.5, ir * 0.12 * F.shine, 0, TAU);
    ctx.fill();
  }
  // heavy lid (suspicion, boredom, deadpan) + squint (cheek pushes the lower lid up)
  if (lidAmt > 0.02) {
    const ly = cy - oy + 2 * oy * lidAmt;
    ctx.fillStyle = c.skin;
    ctx.fillRect(cx - sx * 1.3, cy - oy * 1.4, sx * 2.6, ly - (cy - oy * 1.4));
    ctx.beginPath();
    ctx.moveTo(cx - sx * 1.2, ly);
    ctx.lineTo(cx + sx * 1.2, ly);
    ctx.lineWidth = 6;
    ctx.strokeStyle = STYLE.ol;
    ctx.stroke();
  }
  const sq = clamp(F.squint + F.cheek * 0.2);
  if (sq > 0.02) {
    const ly = cy + oy - 2 * oy * sq * 0.55;
    ctx.fillStyle = c.skin;
    ctx.fillRect(cx - sx * 1.3, ly, sx * 2.6, oy * 1.4);
    ctx.beginPath();
    ctx.moveTo(cx - sx * 1.2, ly);
    ctx.quadraticCurveTo(cx, ly - 3 - sq * 4, cx + sx * 1.2, ly);
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = STYLE.ol;
    ctx.stroke();
  }
  ctx.restore();
  // outline + bold upper lash
  ctx.beginPath();
  eyePath();
  ctx.lineWidth = 5;
  ctx.strokeStyle = STYLE.ol;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, sx, oy, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.stroke();
  void s;
  void t;
}

function drawMouth(ctx: Ctx, d: CharDef, rx: number, ry: number, mx: number, my0: number, cosT: number, aT: number, F: Face, hs: HeadState, skinSh: string) {
  const c = d.c;
  const m = hs.mouth;
  const amp = hs.amp;
  let open = F.mo;
  let w = F.mw;
  let teeth = F.teeth;
  let press = F.press;
  if (m && m.speaking) {
    const v = m.open * amp;
    open = Math.max(v, F.mo * 0.35 * (1 - m.open));
    open = lerp(F.mo * 0.4, open, 0.92);
    w = lerp(F.mw, m.w, 0.72);
    teeth = Math.max(F.teeth * 0.7, m.teeth * 0.8);
    press = m.press > 0.5 ? 1 : F.press * 0.3;
    if (m.press > 0.5) open = 0;
  }
  // chewing (paan): small rhythmic jaw
  const ch = hs.chew;
  let my = my0;
  let mxo = mx;
  if (ch > 0) {
    const ph = hs.t * 5.2;
    open = Math.max(open, 0.1 + 0.1 * Math.abs(Math.sin(ph)) * ch);
    mxo += Math.sin(ph * 0.5) * 6 * ch;
    my += Math.abs(Math.sin(ph)) * 3 * ch;
  }
  const H = open * ry * 0.55;
  const hw = rx * 0.29 * (1 + 0.5 * w) * cosT * (1 - press * 0.1);
  const lift = 15;
  const cL = F.smL * lift - press * 2;
  const cR = F.smR * lift - press * 2;
  const trem = F.trem * 1.3;
  const xL = mxo - hw + noise(hs.t * 26) * trem;
  const xR = mxo + hw + noise(hs.t * 27 + 4) * trem;
  const yL = my - cL;
  const yR = my - cR;
  const avg = (F.smL + F.smR) / 2;
  const sagU = my + avg * 10 - H * 0.04;
  const sagL = my + H + avg * 12;
  const qc = (y0: number, y1: number, mid: number) => 2 * mid - (y0 + y1) / 2;

  // moustache behind lips: drawn after mouth for correct overlap; compute below
  if (H < 3) {
    ctx.beginPath();
    ctx.moveTo(xL, yL);
    ctx.quadraticCurveTo(mxo, qc(yL, yR, sagU), xR, yR);
    ctx.lineWidth = press > 0.5 ? 7 : 6;
    ctx.strokeStyle = STYLE.ol;
    ctx.lineCap = "round";
    ctx.stroke();
    // lip tint on smiles
    if (d.id === "karim") {
      ctx.beginPath();
      ctx.moveTo(xL, yL + 4);
      ctx.quadraticCurveTo(mxo, qc(yL, yR, sagU) + 8, xR, yR + 4);
      ctx.lineWidth = 8;
      ctx.strokeStyle = c.lip;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(xL, yL);
      ctx.quadraticCurveTo(mxo, qc(yL, yR, sagU), xR, yR);
      ctx.lineWidth = 5.5;
      ctx.strokeStyle = STYLE.ol;
      ctx.stroke();
    }
    // smile creases
    if (avg > 0.5 && F.cheek > 0.3) {
      for (const [x, y, s] of [[xL, yL, -1], [xR, yR, 1]] as const) line(ctx, [[x + s * 7, y - 12], [x + s * 12, y + 2], [x + s * 6, y + 12]], 3.4, skinSh);
    }
  } else {
    const mouthPath = () => {
      ctx.moveTo(xL, yL);
      ctx.quadraticCurveTo(mxo, qc(yL, yR, sagU), xR, yR);
      ctx.quadraticCurveTo(mxo + hw * 0.05, qc(yL, yR, sagL) + (H > 30 ? 4 : 0), xL, yL);
      ctx.closePath();
    };
    ctx.beginPath();
    mouthPath();
    ctx.fillStyle = "#4b0f1c";
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    mouthPath();
    ctx.clip();
    if (teeth > 0.05) {
      const th = Math.min(H * 0.55, 8 + 14 * teeth);
      ctx.fillStyle = c.tooth;
      ctx.beginPath();
      ctx.moveTo(xL - 4, Math.min(yL, yR) - 8);
      ctx.lineTo(xR + 4, Math.min(yL, yR) - 8);
      ctx.lineTo(xR + 4, yR + th);
      ctx.quadraticCurveTo(mxo, qc(yL, yR, sagU) + th, xL - 4, yL + th);
      ctx.fill();
    }
    if (H > 14) {
      ctx.fillStyle = "#e5636f";
      ctx.beginPath();
      ctx.ellipse(mxo, sagL - 3 + F.tongue * -2, hw * 0.52, Math.max(4, H * (0.3 + F.tongue * 0.2)), 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    mouthPath();
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = STYLE.ol;
    ctx.lineJoin = "round";
    ctx.stroke();
    if (d.id === "karim") {
      ctx.beginPath();
      ctx.moveTo(xL, yL);
      ctx.quadraticCurveTo(mxo, qc(yL, yR, sagU), xR, yR);
      ctx.quadraticCurveTo(mxo, qc(yL, yR, sagL), xL, yL);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.lip;
      ctx.stroke();
    }
  }

  // moustache
  const st = d.look.stash;
  if (st !== "none") {
    const sy = Math.min(yL, yR) - 7 + avg * -4;
    const col = d.c.hair;
    const shd = d.c.hairSh;
    if (st === "bushy") {
      for (const s of [-1, 1]) {
        cel(ctx, () => smoothPath(ctx, [[mxo, sy - 3], [mxo + s * hw * 0.8, sy - 14 - avg * 3], [mxo + s * hw * 1.45, sy + 8 - avg * 8], [mxo + s * hw * 0.8, sy + 16], [mxo, sy + 8]]), col, shd, 7, 5);
      }
    } else if (st === "handle") {
      for (const s of [-1, 1]) {
        cel(ctx, () => {
          smoothPath(ctx, [[mxo, sy - 2], [mxo + s * hw * 0.7, sy - 10], [mxo + s * hw * 1.5, sy + 6], [mxo + s * hw * 1.95, sy - 12 - avg * 6], [mxo + s * hw * 1.65, sy + 14], [mxo + s * hw * 0.6, sy + 13], [mxo, sy + 7]]);
        }, col, shd, 6, 5);
      }
    } else {
      line(ctx, [[mxo - hw * 1.1, sy + 8], [mxo - hw * 0.4, sy - 2], [mxo, sy + 2], [mxo + hw * 0.4, sy - 2], [mxo + hw * 1.1, sy + 8]], 7, col);
    }
  }
  void aT;
}

function drawHairBack(ctx: Ctx, d: CharDef, rx: number, ry: number, cyO: number, hs: HeadState) {
  const c = d.c;
  const lag = hs.lag;
  const h = d.look.hair;
  if (h === "messy") {
    cel(ctx, () => ell(ctx, lag[0] * 0.1, -0.1 * ry + cyO, rx * 1.06, ry * 1.03), c.hair, c.hairSh, 8, 6);
  } else if (h === "long") {
    cel(ctx, () => smoothPath(ctx, [[-rx * 1.1, -ry * 0.4 + cyO], [-rx * 0.8, -ry * 1.1 + cyO], [0, -ry * 1.2 + cyO], [rx * 0.8, -ry * 1.1 + cyO], [rx * 1.1, -ry * 0.4 + cyO], [rx * 1.15 + lag[0] * 0.4, ry * 1.5], [rx * 0.4 + lag[0] * 0.8, ry * 2.1], [-rx * 0.4 + lag[0] * 0.8, ry * 2.1], [-rx * 1.15 + lag[0] * 0.4, ry * 1.5]]), c.hair, c.hairSh, 10, 6);
  } else if (h === "cap" || h === "slick") {
    cel(ctx, () => ell(ctx, 0, -0.1 * ry + cyO, rx * 1.03, ry * 1.0), h === "cap" ? c.hair : c.hair, c.hairSh, 6, 6);
  }
}

function drawHairFront(ctx: Ctx, d: CharDef, rx: number, ry: number, cyO: number, hs: HeadState) {
  const c = d.c;
  const lag = hs.lag;
  const h = d.look.hair;
  const y0 = cyO;
  if (hs.back) {
    cel(ctx, () => ell(ctx, 0, -0.04 * ry + y0, rx * 1.04, ry * 1.01), c.hair, c.hairSh, 10, 6);
    if (h !== "cap") {
      ctx.globalAlpha = 0.55;
      for (const k of [-0.5, 0, 0.5]) line(ctx, [[k * rx, -ry * 0.85 + y0], [k * rx * 1.25, -ry * 0.1 + y0], [k * rx * 0.9, ry * 0.5 + y0]], 4, "#8b8697");
      ctx.globalAlpha = 1;
    }
    if (h === "cap") cel(ctx, () => { ctx.moveTo(-rx * 0.9, -ry * 0.28 + y0); ctx.quadraticCurveTo(0, -ry * 1.35 + y0, rx * 0.9, -ry * 0.28 + y0); ctx.quadraticCurveTo(0, -ry * 0.1 + y0, -rx * 0.9, -ry * 0.28 + y0); }, "#fbf8f0", "#d6d0c0", 9, 6);
    return;
  }
  const T = hs.turn;
  const fx = T * 0.14 * rx;
  if (h === "messy") {
    const wob = lag[0] * 0.35;
    cel(ctx, () => {
      smoothPath(ctx, [[-rx * 1.0, -ry * 0.12 + y0], [-rx * 1.06, -ry * 0.62 + y0], [-rx * 0.6, -ry * 1.12 + y0], [0, -ry * 1.22 + y0 + lag[1] * 0.2], [rx * 0.6, -ry * 1.12 + y0], [rx * 1.06, -ry * 0.62 + y0], [rx * 1.0, -ry * 0.12 + y0]], false);
      const sp = [[0.82, -0.42], [0.66, -0.62], [0.46, -0.36], [0.28, -0.66], [0.08, -0.34], [-0.14, -0.66], [-0.36, -0.36], [-0.56, -0.6], [-0.8, -0.32]];
      for (const p of sp) ctx.lineTo(p[0] * rx + fx + wob * (1 - Math.abs(p[0])) * 0.6, p[1] * ry + y0 + lag[1] * 0.25);
      ctx.closePath();
    }, c.hair, c.hairSh, 12, 6.5);
    // tuft (ahoge) with spring follow-through
    const tw = lag[0] * 0.9 + Math.sin(hs.t * 2.2) * 3;
    cel(ctx, () => {
      ctx.moveTo(-rx * 0.12, -ry * 1.12 + y0);
      ctx.quadraticCurveTo(-rx * 0.1 + tw * 0.4, -ry * 1.5 + y0, rx * 0.18 + tw, -ry * 1.52 + y0 - lag[1] * 0.4);
      ctx.quadraticCurveTo(rx * 0.04 + tw * 0.5, -ry * 1.3 + y0, rx * 0.12, -ry * 1.12 + y0);
      ctx.closePath();
    }, c.hair, c.hairSh, 5, 5);
  } else if (h === "cap") {
    cel(ctx, () => {
      ctx.moveTo(-rx * 0.94, -ry * 0.3 + y0);
      ctx.bezierCurveTo(-rx * 0.96, -ry * 1.28 + y0, rx * 0.96, -ry * 1.28 + y0, rx * 0.94, -ry * 0.3 + y0);
      ctx.quadraticCurveTo(0, -ry * 0.12 + y0 + 6, -rx * 0.94, -ry * 0.3 + y0);
      ctx.closePath();
    }, "#fbf8f0", "#d6d0c0", 12, 6.5);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-rx * 0.94, -ry * 0.3 + y0);
    ctx.bezierCurveTo(-rx * 0.96, -ry * 1.28 + y0, rx * 0.96, -ry * 1.28 + y0, rx * 0.94, -ry * 0.3 + y0);
    ctx.clip();
    ctx.strokeStyle = "rgba(120,110,90,0.6)";
    ctx.lineWidth = 2.5;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * rx * 0.26, -ry * 1.3 + y0);
      ctx.lineTo(i * rx * 0.3, -ry * 0.25 + y0);
      ctx.stroke();
    }
    for (let j = 0; j < 3; j++) {
      ctx.beginPath();
      ctx.moveTo(-rx, -ry * (0.5 + j * 0.25) + y0);
      ctx.quadraticCurveTo(0, -ry * (0.38 + j * 0.25) + y0, rx, -ry * (0.5 + j * 0.25) + y0);
      ctx.stroke();
    }
    ctx.restore();
    // grey side hair
    for (const s of [-1, 1]) cel(ctx, () => ell(ctx, s * rx * 0.97, -0.02 * ry + y0, rx * 0.1, ry * 0.2), c.hair, c.hairSh, 4, 4.5);
  } else if (h === "slick") {
    cel(ctx, () => {
      smoothPath(ctx, [[-rx * 1.0, -ry * 0.05 + y0], [-rx * 1.05, -ry * 0.7 + y0], [-rx * 0.5, -ry * 1.12 + y0], [rx * 0.3, -ry * 1.14 + y0], [rx * 1.04, -ry * 0.7 + y0], [rx * 1.0, -ry * 0.05 + y0]], false);
      ctx.lineTo(rx * 0.86, -ry * 0.42 + y0);
      ctx.lineTo(rx * 0.42, -ry * 0.62 + y0);
      ctx.lineTo(rx * 0.05, -ry * 0.46 + y0);
      ctx.lineTo(-rx * 0.3, -ry * 0.7 + y0);
      ctx.lineTo(-rx * 0.62, -ry * 0.5 + y0);
      ctx.lineTo(-rx * 0.86, -ry * 0.34 + y0);
      ctx.closePath();
    }, c.hair, c.hairSh, 10, 6.5);
    line(ctx, [[-rx * 0.1, -ry * 1.1 + y0], [-rx * 0.28, -ry * 0.72 + y0]], 3, "#6c6c78");
  } else if (h === "long") {
    cel(ctx, () => {
      smoothPath(ctx, [[-rx * 1.05, ry * 0.3 + y0], [-rx * 1.08, -ry * 0.6 + y0], [-rx * 0.5, -ry * 1.15 + y0], [rx * 0.5, -ry * 1.15 + y0], [rx * 1.08, -ry * 0.6 + y0], [rx * 1.05, ry * 0.3 + y0]], false);
      ctx.quadraticCurveTo(rx * 0.7, -ry * 0.35 + y0, rx * 0.1, -ry * 0.62 + y0);
      ctx.quadraticCurveTo(-rx * 0.5, -ry * 0.3 + y0, -rx * 1.05, ry * 0.3 + y0);
      ctx.closePath();
    }, c.hair, c.hairSh, 9, 6);
    cel(ctx, () => ell(ctx, 0, -ry * 1.28 + y0, rx * 0.3, ry * 0.22), c.hair, c.hairSh, 5, 5);
  }
}
