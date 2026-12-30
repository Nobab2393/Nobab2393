import { clamp, lerp, sat, smooth, TAU, V2, Ctx, noise, hash, frac, shade, mixHex } from "./util";

/* ------------------------------------------------------------------ */
/*  PALETTE (locked character colours)                                 */
/* ------------------------------------------------------------------ */
export const PAL = {
  outline: "#170f1f",
  skin: "#d49a6a",
  skinSh: "#b0714a",
  blush: "#ee6a5c",
  hair: "#2d2433",
  hairSh: "#16101c",
  hairHi: "#54486a",
  shirt: "#f4742f",
  shirtSh: "#c9501f",
  jeans: "#3a5cb0",
  jeansSh: "#27428a",
  belt: "#5b3a1e",
  buckle: "#f0c74a",
  shoe: "#f6f2e8",
  shoeSh: "#cdc6b4",
  sole: "#d8402e",
  eyeWhite: "#fffdf8",
  iris: "#40261a",
  mouthIn: "#5e1829",
  tongue: "#f08a8f",
  teeth: "#fffdf4",
  tear: "#bfe9ff",
};

/* ------------------------------------------------------------------ */
/*  FACE MODEL                                                         */
/* ------------------------------------------------------------------ */
export interface Face {
  bA: number; // brow raise A (-1..1)
  bB: number;
  tA: number; // brow tilt: +angry (inner down) / -sad (inner up)
  tB: number;
  lid: number; // 0 closed .. 1 open .. 1.3 wide
  lt: number; // lid tilt (same convention as brow tilt)
  sq: number; // lower-lid squint / cheek lift 0..1
  es: number; // eye scale
  pu: number; // pupil size
  lx: number; // gaze
  ly: number;
  wet: number; // wet shine
  sm: number; // smile -1..1
  sa: number; // asymmetry (corner B leads)
  op: number; // jaw open (baseline)
  wd: number; // -1 round .. +1 stretched
  te: number; // teeth
  bl: number; // blush / flush
  pa: number; // pale
  sw: number; // sweat
  tr: number; // tears streaming
  no: number; // nose wrinkle
  li: number; // forehead lines
  ve: number; // temple vein
  trm: number; // trembling 0..1
}

export const NEUTRAL: Face = {
  bA: 0, bB: 0.05, tA: 0, tB: 0.03, lid: 1, lt: 0, sq: 0, es: 1, pu: 1, lx: 0, ly: 0, wet: 0,
  sm: 0.1, sa: 0.1, op: 0, wd: 0, te: 0, bl: 0.12, pa: 0, sw: 0, tr: 0, no: 0, li: 0, ve: 0, trm: 0,
};
const F = (o: Partial<Face>): Face => ({ ...NEUTRAL, ...o });

export const EMOTIONS: Record<string, Face> = {
  neutral: NEUTRAL,
  joy: F({ bA: 0.5, bB: 0.62, tA: -0.1, tB: -0.1, lid: 0.4, sq: 0.9, wet: 0.2, sm: 1, sa: 0.2, op: 0.5, wd: 0.7, te: 1, bl: 0.4 }),
  sad: F({ bA: 0.12, bB: 0.05, tA: -0.95, tB: -0.8, lid: 0.62, lt: -0.8, wet: 0.85, sm: -0.8, sa: -0.15, wd: -0.1, bl: 0.28, trm: 0.35, ly: 0.35 }),
  anger: F({ bA: -0.5, bB: -0.38, tA: 1, tB: 1, lid: 0.72, lt: 0.9, sq: 0.35, pu: 0.85, sm: -0.7, op: 0.25, wd: 0.7, te: 1, bl: 0.85, no: 0.7, li: 0.7, ve: 1, trm: 0.2 }),
  fear: F({ bA: 0.9, bB: 0.8, tA: -0.8, tB: -0.7, lid: 1.28, es: 1.1, pu: 0.55, sm: -0.4, op: 0.5, wd: 0.25, te: 0.6, pa: 0.6, sw: 0.9, trm: 0.8, bl: 0 }),
  shock: F({ bA: 1, bB: 0.95, lid: 1.3, es: 1.12, pu: 0.55, sm: 0, op: 0.95, wd: -0.25, te: 0.4, pa: 0.3, bl: 0 }),
  disgust: F({ bA: -0.2, bB: -0.05, tA: 0.55, tB: 0.35, lid: 0.62, lt: 0.3, sq: 0.55, sm: -0.75, op: 0.3, wd: 0.5, te: 0.85, no: 1, li: 0.3 }),
  smirk: F({ bA: 0.75, bB: -0.2, tA: -0.1, tB: 0.4, lid: 0.7, lt: 0.35, sq: 0.2, lx: 0.5, sm: 0.65, sa: 1, bl: 0.15 }),
  shame: F({ bA: 0, bB: 0, tA: -0.8, tB: -0.75, lid: 0.55, lt: -0.4, lx: -0.4, ly: 0.8, sm: -0.4, bl: 0.85, wet: 0.35 }),
  think: F({ bA: 0.85, bB: -0.1, tB: 0.35, lid: 0.82, lx: 0.55, ly: -0.65, sm: -0.1, sa: 0.7, op: 0.05 }),
  pain: F({ bA: -0.2, bB: -0.25, tA: 0.55, tB: 0.6, lid: 0.35, lt: 0.4, sq: 0.95, sm: -0.85, op: 0.35, wd: 0.85, te: 1, li: 0.9, sw: 0.8, pa: 0.25, trm: 0.6, wet: 0.5 }),
  sleepy: F({ bA: -0.4, bB: -0.45, lid: 0.34, sm: 0, op: 0.22, wd: -0.2, ly: 0.3 }),
  // ---- story specific ----
  numb: F({ bA: 0.12, bB: 0.02, tA: -0.6, tB: -0.5, lid: 0.66, lt: -0.5, wet: 0.6, sm: -0.3, wd: -0.1, bl: 0.1, ly: -0.1 }),
  hurried: F({ bA: -0.15, bB: 0, tA: 0.55, tB: 0.6, lid: 0.8, sm: -0.2, op: 0.08, bl: 0.35, sw: 0.45, ly: 0.9, wd: 0.2 }),
  relief: F({ bA: 0.35, bB: 0.28, tA: -0.4, tB: -0.4, lid: 0.55, sq: 0.35, sm: 0.8, sa: 0.3, op: 0.15, bl: 0.4, wet: 0.2, wd: 0.4 }),
  horror: F({ bA: 1, bB: 0.88, tA: -0.85, tB: -0.8, lid: 1.3, es: 1.14, pu: 0.34, sh: 0, sm: -0.35, op: 0.6, wd: 0.05, te: 0.5, pa: 0.9, sw: 1, trm: 0.55, wet: 0.5, bl: 0 } as Partial<Face>),
  frozenPain: F({ bA: 0.8, bB: 0.7, tA: -0.9, tB: -0.8, lid: 0.95, es: 1.05, pu: 0.45, sm: -0.6, op: 0.22, wd: 0.5, te: 0.9, pa: 0.85, sw: 1, trm: 0.7, wet: 0.9, li: 0.6, tr: 0 }),
  whimper: F({ bA: 0.5, bB: 0.45, tA: -1, tB: -0.9, lid: 0.45, lt: -0.5, sq: 0.7, sm: -0.9, op: 0.28, wd: 0.6, te: 0.9, pa: 0.7, sw: 1, trm: 0.9, wet: 1, li: 0.8, tr: 0.7 }),
  solemn: F({ bA: 0.2, bB: 0.1, tA: -0.4, tB: -0.3, lid: 0.8, sm: -0.2, pa: 0.5, sw: 0.7, wet: 0.9, tr: 0.8, trm: 0.5, op: 0.05 }),
};

const FACE_KEYS = Object.keys(NEUTRAL) as (keyof Face)[];
export function mixFace(a: Face, b: Face, t: number): Face {
  const o = { ...a };
  for (const k of FACE_KEYS) o[k] = lerp(a[k], b[k], t);
  return o;
}
/** emotion preset at intensity k (can exceed 1 for a "full cartoon take") */
export function emo(name: string, k = 1): Face {
  const e = EMOTIONS[name] ?? NEUTRAL;
  return mixFace(NEUTRAL, e, k);
}

/** Deterministic blink schedule: every 2-4 s, 1-2 frames fully closed. extra = emotional beat blinks */
const blinkTimes: number[] = [];
(function build() {
  let t = 1.1;
  for (let i = 0; i < 40; i++) {
    blinkTimes.push(t);
    t += 2.0 + hash(i * 3.7 + 1) * 2.0;
  }
})();
export function blinkAmount(t: number, extra: number[] = [], slow = 1): number {
  let amt = 0;
  const all = blinkTimes.concat(extra);
  for (const b of all) {
    const d = (t - b) / slow;
    // close 0.05s, hold 0.05s, open 0.09s (≈ 1-2 frames closed @24fps)
    if (d > -0.001 && d < 0.2) {
      let a = 0;
      if (d < 0.05) a = d / 0.05;
      else if (d < 0.1) a = 1;
      else a = 1 - (d - 0.1) / 0.1;
      amt = Math.max(amt, sat(a));
    }
  }
  return amt;
}

/* ------------------------------------------------------------------ */
/*  helpers                                                            */
/* ------------------------------------------------------------------ */
type PathFn = (ctx: Ctx) => void;

/** Flat fill + ONE hard-edged cel shadow shape (side facing away from the light) + outline */
export function celFill(
  ctx: Ctx,
  path: PathFn,
  fill: string,
  shadow: string | null,
  L: V2,
  off: number,
  outline: string | null = PAL.outline,
  lw = 7,
  extra?: () => void,
) {
  ctx.beginPath();
  path(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  if (shadow) {
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    ctx.beginPath();
    ctx.rect(-3000, -3000, 6000, 6000);
    ctx.save();
    ctx.translate(L[0] * off, L[1] * off);
    path(ctx);
    ctx.restore();
    ctx.fillStyle = shadow;
    ctx.fill("evenodd");
    ctx.restore();
  }
  if (extra) extra();
  if (outline) {
    ctx.beginPath();
    path(ctx);
    ctx.lineWidth = lw;
    ctx.strokeStyle = outline;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

function headPath(ctx: Ctx) {
  ctx.moveTo(0, -108);
  ctx.bezierCurveTo(62, -108, 101, -70, 101, -8);
  ctx.bezierCurveTo(101, 52, 64, 113, 0, 113);
  ctx.bezierCurveTo(-64, 113, -101, 52, -101, -8);
  ctx.bezierCurveTo(-101, -70, -62, -108, 0, -108);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/*  HEAD                                                               */
/* ------------------------------------------------------------------ */
export interface HeadSpec {
  face: Face;
  yaw: number; // radians, + = face turns toward local +x
  pitch: number; // -1 up .. +1 down
  view: "front" | "side" | "back";
  L: V2; // light direction in head-local space (towards light)
  hairLag: V2; // follow-through offset for hair tufts (local px)
  time: number;
  gray?: boolean;
}

export function drawHead(ctx: Ctx, h: HeadSpec) {
  if (h.view === "back") return drawHeadBack(ctx, h);
  if (h.view === "side") return drawHeadSide(ctx, h);
  const f = h.face;
  const t = h.time;
  const L = h.L;
  const R = 92;
  const phi = clamp(h.yaw, -1.2, 1.2);
  const pitchY = h.pitch * 16;
  const trem = f.trm;
  const jit = (k: number, a = 1) => Math.sin(t * 52 + k * 7.1) * trem * 1.8 * a;

  // ---- skin base + cel shadow ----
  celFill(ctx, headPath, PAL.skin, PAL.skinSh, L, 30, PAL.outline, 7);

  // pale (fear / sickness) tint, flat
  if (f.pa > 0.02) {
    ctx.save();
    ctx.beginPath();
    headPath(ctx);
    ctx.clip();
    ctx.fillStyle = `rgba(214,230,214,${0.5 * sat(f.pa)})`;
    ctx.fillRect(-200, -200, 400, 400);
    ctx.restore();
  }

  // ---- ears ----
  for (const s of [-1, 1]) {
    const a = s * (Math.PI / 2) + phi;
    const vis = Math.cos(a);
    if (vis < -0.06) continue;
    const ex = 99 * Math.sin(a);
    ctx.save();
    ctx.translate(ex, 10 + pitchY * 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, 15 * Math.max(0.55, Math.abs(vis) + 0.5), 24, 0, 0, TAU);
    ctx.fillStyle = PAL.skin;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = PAL.outline;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 1, 2, 7, 0, TAU);
    ctx.lineWidth = 4;
    ctx.strokeStyle = PAL.skinSh;
    ctx.stroke();
    ctx.restore();
  }
  // redraw head skin over ear inner part so ears sit behind the face edge
  ctx.save();
  ctx.beginPath();
  headPath(ctx);
  ctx.fillStyle = PAL.skin;
  ctx.fill();
  ctx.beginPath();
  headPath(ctx);
  ctx.clip();
  ctx.beginPath();
  ctx.rect(-3000, -3000, 6000, 6000);
  ctx.save();
  ctx.translate(L[0] * 30, L[1] * 30);
  headPath(ctx);
  ctx.restore();
  ctx.fillStyle = PAL.skinSh;
  ctx.fill("evenodd");
  if (f.pa > 0.02) {
    ctx.fillStyle = `rgba(214,230,214,${0.5 * sat(f.pa)})`;
    ctx.fillRect(-200, -200, 400, 400);
  }
  ctx.restore();
  ctx.beginPath();
  headPath(ctx);
  ctx.lineWidth = 7;
  ctx.strokeStyle = PAL.outline;
  ctx.stroke();

  // ---- blush ----
  const blushA = sat(f.bl) * (1 - sat(f.pa) * 0.8);
  if (blushA > 0.03) {
    for (const s of [-1, 1]) {
      const a = s * 0.62 + phi;
      const vis = Math.cos(a);
      if (vis < 0.15) continue;
      ctx.save();
      ctx.beginPath();
      headPath(ctx);
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(R * 0.95 * Math.sin(a), 36 + pitchY, 28 * vis, 17, 0, 0, TAU);
      ctx.fillStyle = `rgba(238,90,84,${0.5 * blushA})`;
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- nose ----
  {
    const nx = 98 * Math.sin(phi) * 0.92;
    const ny = 24 + pitchY;
    const prot = Math.sin(phi) * 16;
    ctx.save();
    ctx.translate(nx, ny);
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.strokeStyle = PAL.outline;
    ctx.beginPath();
    ctx.moveTo(-4 + prot * 0.3, -14);
    ctx.quadraticCurveTo(-8 + prot * 0.5, 8, prot * 0.9 + 6, 12);
    ctx.quadraticCurveTo(prot * 0.5 + 14, 14, prot + 12, 8);
    ctx.stroke();
    if (f.no > 0.05) {
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-12 + i * 10, -24 - f.no * 2);
        ctx.quadraticCurveTo(-8 + i * 10, -30 - f.no * 5, -4 + i * 10, -24 - f.no * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---- eyes ----
  const sqAuto = Math.max(f.sq, 0.62 * Math.max(0, f.sm - 0.1)); // real smiles lift the cheeks / eyes
  for (const s of [-1, 1]) {
    const a = s * 0.43 + phi;
    let vis = Math.cos(a);
    vis = Math.max(vis, 0.3);
    let ex = R * Math.sin(a);
    const limit = 99 - 20 - 18 * vis;
    ex = clamp(ex, -limit, limit);
    drawEye(ctx, h, s, ex, -4 + pitchY, vis, sqAuto, jit(s));
  }

  // ---- mouth ----
  {
    const mvis = Math.max(Math.cos(phi), 0.5);
    const mx = 86 * Math.sin(phi);
    drawMouth(ctx, h, mx, 62 + pitchY * 1.1, mvis);
  }

  // ---- forehead lines ----
  if (f.li > 0.05) {
    ctx.save();
    ctx.translate(98 * Math.sin(phi) * 0.45, -64 + pitchY * 0.5);
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.strokeStyle = PAL.skinSh;
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 8) * f.li;
      ctx.beginPath();
      ctx.moveTo(-w, i * 11);
      ctx.quadraticCurveTo(0, i * 11 - 6, w, i * 11);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- hair ----
  drawHairFront(ctx, h, phi, pitchY);

  // ---- brows (always on top of hair) ----
  for (const s of [-1, 1]) {
    const a = s * 0.43 + phi;
    let vis = Math.max(Math.cos(a), 0.34);
    let bx = R * Math.sin(a);
    const limit = 99 - 24 - 14 * vis;
    bx = clamp(bx, -limit, limit);
    const raise = s < 0 ? f.bA : f.bB;
    const tilt = s < 0 ? f.tA : f.tB;
    const by = -57 + pitchY - raise * 24 + jit(s + 3) * 1.5;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(-s * tilt * 0.5 + (s < 0 ? 0.02 : -0.02));
    const len = 33 * vis + 8;
    const arch = raise > 0.3 ? 8 : 5 - tilt * 3;
    ctx.beginPath();
    ctx.moveTo(-len, 3);
    ctx.quadraticCurveTo(0, -arch * 1.3, len, 3);
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.strokeStyle = PAL.hairSh;
    ctx.stroke();
    ctx.restore();
  }

  // ---- temple vein (cartoon rage) ----
  if (f.ve > 0.3) {
    ctx.save();
    ctx.translate(70 * Math.cos(phi * 0.5), -70);
    const p = 1 + 0.12 * Math.sin(t * 18);
    ctx.scale(p, p);
    ctx.strokeStyle = "#d62b2b";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      ctx.beginPath();
      ctx.moveTo(dx * 3, dy * 3);
      ctx.quadraticCurveTo(dx * 12, dy * 3, dx * 14, dy * 13);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- sweat drops (cartoon) ----
  if (f.sw > 0.05) {
    const n = f.sw > 0.7 ? 3 : f.sw > 0.35 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const p = frac(t * 0.42 + i * 0.37 + 0.1);
      const bx = [-84, 78, 58][i] * (0.9 + 0.1 * Math.cos(phi));
      const by0 = [-44, -62, -20][i];
      const grow = smooth(p / 0.35);
      const fall = Math.max(0, (p - 0.5) / 0.5);
      const y = by0 + fall * fall * 120 + pitchY;
      const alpha = 1 - smooth((p - 0.85) / 0.15);
      ctx.save();
      ctx.globalAlpha = alpha * sat(f.sw * 1.6);
      ctx.translate(bx, y);
      ctx.scale(0.35 + 0.65 * grow, 0.35 + 0.65 * grow);
      drop(ctx, 15, 30, "#cdeeff", PAL.outline);
      ctx.restore();
    }
  }

  // ---- tears (obey gravity) ----
  if (f.tr > 0.03) {
    for (const s of [-1, 1]) {
      const a = s * 0.43 + phi;
      const vis = Math.max(Math.cos(a), 0.34);
      let ex = R * Math.sin(a);
      const limit = 99 - 20 - 18 * vis;
      ex = clamp(ex, -limit, limit);
      const p = frac(t * 0.5 + (s > 0 ? 0.31 : 0));
      const len = Math.min(1, p / 0.6) * 95 * sat(f.tr * 1.3);
      const y0 = 26 + pitchY;
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.moveTo(ex, y0);
      ctx.lineTo(ex + s * 3, y0 + len);
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.strokeStyle = PAL.tear;
      ctx.stroke();
      if (p < 0.62) {
        ctx.beginPath();
        ctx.arc(ex + s * 3, y0 + len, 8, 0, TAU);
        ctx.fillStyle = PAL.tear;
        ctx.fill();
      } else {
        const fall = (p - 0.62) / 0.38;
        ctx.translate(ex + s * 3, y0 + 95 * sat(f.tr * 1.3) + fall * fall * 170);
        ctx.globalAlpha = 1 - fall * 0.7;
        drop(ctx, 10, 20, PAL.tear, PAL.outline);
      }
      ctx.restore();
    }
  }
}

function drop(ctx: Ctx, w: number, hgt: number, fill: string, stroke: string) {
  ctx.beginPath();
  ctx.moveTo(0, -hgt * 0.55);
  ctx.bezierCurveTo(w * 0.9, hgt * 0.1, w, hgt * 0.5, 0, hgt * 0.5);
  ctx.bezierCurveTo(-w, hgt * 0.5, -w * 0.9, hgt * 0.1, 0, -hgt * 0.55);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-w * 0.28, hgt * 0.12, w * 0.18, 0, TAU);
  ctx.fillStyle = "#fff";
  ctx.fill();
}

function drawEye(ctx: Ctx, h: HeadSpec, s: number, cx: number, cy: number, vis: number, sqAuto: number, jit: number) {
  const f = h.face;
  const wideAmt = Math.max(1, f.lid);
  const ry = 31 * f.es * (1 + (wideAmt - 1) * 0.6);
  const rx = 25 * f.es * (1 + (wideAmt - 1) * 0.25) * (0.55 + 0.45 * vis);
  const cover = 1 - Math.min(1, Math.max(0, f.lid));
  const ycClosed = 0.28 * ry;
  const yL0 = ry * 1.12 - sqAuto * ry * 0.95;
  const yU0 = -ry * 1.12;
  const lowAmt = smooth(Math.max(0, (cover - 0.5) * 2));
  const L = h.L;

  ctx.save();
  ctx.translate(cx, cy + jit);
  // sclera
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.fillStyle = PAL.eyeWhite;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // iris
  const gx = clamp(f.lx, -1, 1) * rx * 0.46 + Math.sin(h.yaw) * rx * 0.1 * 0;
  const gy = clamp(f.ly, -1, 1) * ry * 0.42;
  const ri = 17.5 * (0.62 + 0.38 * f.pu) * (0.9 + 0.1 * f.es);
  ctx.beginPath();
  ctx.ellipse(gx, gy, ri * (0.7 + 0.3 * vis), ri * 1.12, 0, 0, TAU);
  ctx.fillStyle = PAL.iris;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(gx, gy, ri * 0.52 * (0.55 + 0.45 * f.pu) * (0.7 + 0.3 * vis), ri * 0.6 * (0.55 + 0.45 * f.pu), 0, 0, TAU);
  ctx.fillStyle = "#0a0608";
  ctx.fill();
  // catch-lights follow the single scene light
  const shine = 0.35 + 0.65 * (1 - f.pa * 0.3);
  ctx.beginPath();
  ctx.arc(gx + L[0] * 7, gy + L[1] * 7 - 1, 6.2 * shine + f.wet * 1.5, 0, TAU);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(gx - L[0] * 6, gy - L[1] * 6 + 3, 2.6, 0, TAU);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fill();
  // wet shine band
  if (f.wet > 0.05) {
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.92, rx * 1.05, ry * 0.3 * (0.5 + f.wet * 0.7), 0, 0, TAU);
    ctx.fillStyle = `rgba(190,232,255,${0.75 * sat(f.wet)})`;
    ctx.fill();
  }
  // ---- eyelids ----
  const u = (x: number) => -s * (x / rx); // +1 inner
  const yUp = (x: number) => {
    const uu = u(x);
    const base = lerpN(yU0, ycClosed, cover);
    const curve = lerpN(-5, 7, cover) * (1 - (x / (rx * 1.3)) ** 2);
    return base + f.lt * 9 * uu + curve;
  };
  const yLow = (x: number) => {
    const base = lerpN(yL0, ycClosed + 1.5, lowAmt);
    const curve = -sqAuto * 12 * (1 - (x / (rx * 1.3)) ** 2);
    return Math.max(base + curve, yUp(x) + (cover > 0.97 ? 0 : 0));
  };
  const xs = [-1.4, -1, -0.5, 0, 0.5, 1, 1.4].map((k) => k * rx);
  ctx.fillStyle = PAL.skin;
  ctx.beginPath();
  ctx.moveTo(xs[0], -ry * 2);
  ctx.lineTo(xs[6], -ry * 2);
  for (let i = 6; i >= 0; i--) ctx.lineTo(xs[i], yUp(xs[i]));
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(xs[0], ry * 2);
  ctx.lineTo(xs[6], ry * 2);
  for (let i = 6; i >= 0; i--) ctx.lineTo(xs[i], yLow(xs[i]));
  ctx.closePath();
  ctx.fill();
  // lid edge lines
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = PAL.outline;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    if (i === 0) ctx.moveTo(xs[i], yUp(xs[i]));
    else ctx.lineTo(xs[i], yUp(xs[i]));
  }
  ctx.stroke();
  if (sqAuto > 0.25 || cover > 0.6) {
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      if (i === 0) ctx.moveTo(xs[i], yLow(xs[i]));
      else ctx.lineTo(xs[i], yLow(xs[i]));
    }
    ctx.stroke();
  }
  ctx.restore();
  // eye outline – only where the aperture is open (lids carry their own lines)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(xs[0], yUp(xs[0]));
  for (let i = 1; i < 7; i++) ctx.lineTo(xs[i], yUp(xs[i]));
  for (let i = 6; i >= 0; i--) ctx.lineTo(xs[i], yLow(xs[i]));
  ctx.closePath();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.lineWidth = 9;
  ctx.strokeStyle = PAL.outline;
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}
const lerpN = (a: number, b: number, t: number) => a + (b - a) * t;

export interface MouthShape {
  open: number;
  wide: number;
}

function drawMouth(ctx: Ctx, h: HeadSpec, mx: number, my: number, vis: number) {
  const f = h.face;
  const t = h.time;
  const trem = f.trm * Math.sin(t * 47) * 1.6;
  const round = Math.max(0, -f.wd);
  let W = 40 * (1 + 0.5 * f.wd) * (1 + 0.2 * Math.max(0, f.sm)) * (0.55 + 0.45 * vis);
  W = Math.max(W, 18);
  const cy = my + trem * 0.4;
  const sm = f.sm;
  const yA = cy - sm * 15 + f.sa * 3;
  const yB = cy - sm * 15 - f.sa * 9;
  const xA = mx - W / 2;
  const xB = mx + W / 2;
  const u = sm * 24 - round * 12 + (f.te > 0.8 && f.op < 0.1 ? 0 : 0);
  const l = u + f.op * 66 + round * 16 * f.op;
  const c1 = 0.33;
  const midU = cy + 0.75 * u;
  const upper = (c: Ctx) => {
    c.moveTo(xA, yA);
    c.bezierCurveTo(mx - W * c1, cy + u + (yA - cy) * 0.2, mx + W * c1, cy + u + (yB - cy) * 0.2, xB, yB);
  };
  const lower = (c: Ctx) => {
    c.bezierCurveTo(mx + W * c1, cy + l + (yB - cy) * 0.2, mx - W * c1, cy + l + (yA - cy) * 0.2, xA, yA);
  };
  const isOpen = f.op > 0.06;
  if (isOpen) {
    ctx.beginPath();
    upper(ctx);
    lower(ctx);
    ctx.closePath();
    ctx.fillStyle = PAL.mouthIn;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // teeth (upper row) – show more with energy
    const th = f.te * Math.min(24, 9 + f.op * 36);
    if (th > 2) {
      ctx.fillStyle = PAL.teeth;
      ctx.fillRect(xA - 4, cy - 60, W + 8, midU - (cy - 60) + th);
    }
    // tongue
    if (f.op > 0.3) {
      ctx.beginPath();
      ctx.ellipse(mx, cy + 0.75 * l - 2, W * 0.3, 11 + f.op * 5, 0, 0, TAU);
      ctx.fillStyle = PAL.tongue;
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    upper(ctx);
    lower(ctx);
    ctx.closePath();
    ctx.lineWidth = 6;
    ctx.lineJoin = "round";
    ctx.strokeStyle = PAL.outline;
    ctx.stroke();
    // teeth row separation line when clenched / grimace
    if (f.te > 0.7 && f.op < 0.5 && f.op > 0.06) {
      ctx.beginPath();
      ctx.moveTo(xA + 4, cy + 0.75 * (u + l) * 0.5);
      ctx.lineTo(xB - 4, cy + 0.75 * (u + l) * 0.5);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(23,15,31,0.55)";
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    upper(ctx);
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = PAL.outline;
    ctx.stroke();
  }
  // smile dimples / frown creases
  if (Math.abs(sm) > 0.45) {
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.strokeStyle = PAL.skinSh;
    for (const [x, y, d] of [[xA, yA, -1], [xB, yB, 1]] as const) {
      ctx.beginPath();
      if (sm > 0) {
        ctx.moveTo(x + d * 6, y - 8);
        ctx.quadraticCurveTo(x + d * 12, y, x + d * 6, y + 9);
      } else {
        ctx.moveTo(x + d * 5, y + 4);
        ctx.quadraticCurveTo(x + d * 11, y + 12, x + d * 6, y + 22);
      }
      ctx.stroke();
    }
  }
  // chin quiver line
  if (f.trm > 0.4 && sm < -0.3) {
    ctx.beginPath();
    ctx.ellipse(mx, cy + 34 + trem, 14, 5, 0, 0.1, Math.PI - 0.1);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = PAL.skinSh;
    ctx.stroke();
  }
}

/* ---------------- hair ---------------- */
function drawHairFront(ctx: Ctx, h: HeadSpec, phi: number, pitchY: number) {
  const L = h.L;
  const lag = h.hairLag;
  const sp = Math.sin(phi) * 30;
  const back = Math.max(0, phi) * 56;
  const backR = Math.max(0, -phi) * 56;
  const fy = pitchY * 0.6;
  const path = (c: Ctx) => {
    c.moveTo(-104, 26);
    c.bezierCurveTo(-122, -44, -96, -130, 0, -130);
    c.bezierCurveTo(96, -130, 122, -44, 104, 26);
    c.lineTo(92 - backR, 26);
    c.lineTo(90 - backR, -20);
    const pts: V2[] = [
      [72, -44], [56, -66], [40, -42], [18, -74], [-4, -48], [-24, -76], [-44, -44], [-66, -64], [-82, -34],
    ];
    for (const p of pts) c.lineTo(p[0] + sp + lag[0] * 0.5 * (0.6 + Math.abs(p[1]) / 90), p[1] + fy + lag[1] * 0.3);
    c.lineTo(-90 + back, -18);
    c.lineTo(-92 + back, 26);
    c.closePath();
  };
  celFill(ctx, path, PAL.hair, PAL.hairSh, L, 26, PAL.outline, 7, () => {
    // one clean highlight band (cel gloss)
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-70, -108);
    ctx.quadraticCurveTo(-20 + L[0] * 20, -126 + L[1] * 10, 40, -112);
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.strokeStyle = PAL.hairHi;
    ctx.stroke();
    ctx.restore();
  });
  // ahoge tuft with follow-through
  ctx.save();
  ctx.translate(8 + sp * 0.3, -122);
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.quadraticCurveTo(-4 + lag[0] * 0.5, -26 + lag[1] * 0.3, 20 + lag[0] * 1.3, -44 + lag[1] * 0.6);
  ctx.quadraticCurveTo(14 + lag[0] * 0.6, -16, 16, 8);
  ctx.closePath();
  ctx.fillStyle = PAL.hair;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = PAL.outline;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
  // fringe cast shadow on forehead (one hard cel shape) is implied by the hair shadow
}

function drawHeadBack(ctx: Ctx, h: HeadSpec) {
  const L = h.L;
  const lag = h.hairLag;
  // skin neck-side + ears
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(s * 99, 14, 15, 24, 0, 0, TAU);
    ctx.fillStyle = PAL.skin;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = PAL.outline;
    ctx.stroke();
  }
  const path = (c: Ctx) => {
    c.moveTo(-106, 38);
    c.bezierCurveTo(-124, -50, -96, -130, 0, -130);
    c.bezierCurveTo(96, -130, 124, -50, 106, 38);
    c.lineTo(86, 70);
    c.lineTo(62, 56);
    c.lineTo(40, 82 + lag[1] * 0.2);
    c.lineTo(16, 60);
    c.lineTo(-8, 84 + lag[1] * 0.2);
    c.lineTo(-34, 58);
    c.lineTo(-60, 80);
    c.lineTo(-86, 62);
    c.closePath();
  };
  celFill(ctx, path, PAL.hair, PAL.hairSh, L, 40, PAL.outline, 7, () => {
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-60, -100);
    ctx.quadraticCurveTo(0, -128, 60, -100);
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.strokeStyle = PAL.hairHi;
    ctx.stroke();
    // swirl crown line
    ctx.beginPath();
    ctx.arc(10, -70, 20, 0.5, 4.8);
    ctx.lineWidth = 5;
    ctx.strokeStyle = PAL.hairSh;
    ctx.stroke();
    ctx.restore();
  });
  ctx.save();
  ctx.translate(8, -124);
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.quadraticCurveTo(-4 + lag[0] * 0.5, -26, 20 + lag[0] * 1.3, -44 + lag[1] * 0.6);
  ctx.quadraticCurveTo(14 + lag[0] * 0.6, -16, 16, 8);
  ctx.closePath();
  ctx.fillStyle = PAL.hair;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = PAL.outline;
  ctx.stroke();
  ctx.restore();
}

/** True profile head (character sheet "side view"). Faces +x. */
function drawHeadSide(ctx: Ctx, h: HeadSpec) {
  const f = h.face;
  const L = h.L;
  const lag = h.hairLag;
  // nose bump drawn first (protrudes past outline)
  celFill(ctx, headPath, PAL.skin, PAL.skinSh, L, 30, PAL.outline, 7);
  ctx.beginPath();
  ctx.moveTo(98, 6);
  ctx.quadraticCurveTo(128, 18, 120, 38);
  ctx.quadraticCurveTo(112, 46, 98, 42);
  ctx.closePath();
  ctx.fillStyle = PAL.skin;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = PAL.outline;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(96, 8);
  ctx.lineTo(96, 40);
  ctx.strokeStyle = PAL.skin;
  ctx.lineWidth = 9;
  ctx.stroke();
  // ear
  ctx.beginPath();
  ctx.ellipse(-8, 14, 18, 28, 0, 0, TAU);
  ctx.fillStyle = PAL.skin;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = PAL.outline;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-6, 14, 9, 0.6, 4.9);
  ctx.lineWidth = 4;
  ctx.strokeStyle = PAL.skinSh;
  ctx.stroke();
  // blush
  ctx.beginPath();
  ctx.ellipse(52, 40, 20, 13, 0, 0, TAU);
  ctx.fillStyle = "rgba(238,90,84,0.35)";
  ctx.fill();
  // eye (single, almond)
  const ex = 62;
  const ey = -4;
  const open = clamp(f.lid, 0.1, 1.2);
  ctx.save();
  ctx.translate(ex, ey);
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 30 * open, 0, 0, TAU);
  ctx.fillStyle = PAL.eyeWhite;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(6, 0, 12, 18 * Math.min(open, 1), 0, 0, TAU);
  ctx.fillStyle = PAL.iris;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(8, 0, 6, 0, TAU);
  ctx.fillStyle = "#0a0608";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(6 + L[0] * 4, -5, 4.5, 0, TAU);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 30 * open, 0, 0, TAU);
  ctx.lineWidth = 5;
  ctx.strokeStyle = PAL.outline;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -30 * open + 2);
  ctx.quadraticCurveTo(0, -30 * open - 6, 18, -30 * open + 4);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
  // brow
  ctx.save();
  ctx.translate(60, -56 - f.bB * 20);
  ctx.rotate(-f.tB * 0.4 * -1);
  ctx.beginPath();
  ctx.moveTo(-22, 4);
  ctx.quadraticCurveTo(0, -8, 24, 4);
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.strokeStyle = PAL.hairSh;
  ctx.stroke();
  ctx.restore();
  // mouth
  ctx.beginPath();
  ctx.moveTo(78, 64);
  ctx.quadraticCurveTo(92, 64 + f.sm * 10, 104, 58 - f.sm * 8);
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.strokeStyle = PAL.outline;
  ctx.stroke();
  // hair covering back / top, fringe at front
  const path = (c: Ctx) => {
    c.moveTo(-104, 46);
    c.bezierCurveTo(-124, -50, -96, -130, 0, -130);
    c.bezierCurveTo(80, -130, 120, -80, 106, -26);
    c.lineTo(88, -42);
    c.lineTo(76, -64 + lag[1] * 0.2);
    c.lineTo(58, -40);
    c.lineTo(38, -72);
    c.lineTo(18, -44);
    c.lineTo(4, -20);
    c.lineTo(8, 24);
    c.lineTo(-20, 38);
    c.lineTo(-40, 60);
    c.closePath();
  };
  celFill(ctx, path, PAL.hair, PAL.hairSh, L, 28, PAL.outline, 7, () => {
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-50, -108);
    ctx.quadraticCurveTo(0, -128, 60, -108);
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.strokeStyle = PAL.hairHi;
    ctx.stroke();
    ctx.restore();
  });
  ctx.save();
  ctx.translate(0, -124);
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.quadraticCurveTo(-4 + lag[0] * 0.5, -26, 20 + lag[0] * 1.3, -44 + lag[1] * 0.6);
  ctx.quadraticCurveTo(14 + lag[0] * 0.6, -16, 16, 8);
  ctx.closePath();
  ctx.fillStyle = PAL.hair;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = PAL.outline;
  ctx.stroke();
  ctx.restore();
}

export { noise, mixHex, shade };
