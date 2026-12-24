// Full-face acting: expression state, 20 emotions @ intensity, and the head / face renderer (cel-shaded).
import { Ctx, TAU, clamp, fract, lerp, rgba, mix } from "./util";
import { Design, Look, Viseme } from "./types";
import { cel, inShadowMode, PathFn } from "./cel";

export interface Face {
  bLy: number; bRy: number; bLa: number; bRa: number; bsq: number;
  oL: number; oR: number; sq: number; lid: number; happy: number;
  pup: number; shine: number; lx: number; ly: number; wet: number; tears: number;
  mOpen: number; mWide: number; mSL: number; mSR: number; mTeeth: number; mTongue: number;
  mSide: number; mPress: number; mBite: number;
  cheek: number; blush: number; flush: number; nose: number; nostril: number;
  lines: number; vein: number; sweat: number; quiver: number;
}
export type FaceKey = keyof Face;

export const FACE0: Face = {
  bLy: 0, bRy: 0, bLa: 0, bRa: 0, bsq: 0, oL: 1, oR: 1, sq: 0, lid: 0, happy: 0,
  pup: 1, shine: 1, lx: 0, ly: 0, wet: 0, tears: 0,
  mOpen: 0, mWide: 0, mSL: 0.12, mSR: 0.12, mTeeth: 0, mTongue: 0, mSide: 0, mPress: 0, mBite: 0,
  cheek: 0, blush: 0, flush: 0, nose: 0, nostril: 0, lines: 0, vein: 0, sweat: 0, quiver: 0,
};

export function mixFace(a: Face, b: Face, k: number): Face {
  const r = { ...a };
  for (const key of Object.keys(a) as FaceKey[]) r[key] = a[key] + (b[key] - a[key]) * k;
  return r;
}

type Def = Partial<Face> & { b?: number; ba?: number; o?: number; ms?: number };
const DEF: Record<string, Def> = {
  normal: {},
  happy: { b: 0.35, bRy: 0.25, happy: 0.55, sq: 0.3, cheek: 1, ms: 0.8, mOpen: 0.22, mWide: 0.5, mTeeth: 0.8, blush: 0.15, shine: 1.3 },
  laughing: { b: 0.5, happy: 0.95, sq: 0.5, cheek: 1, ms: 0.95, mOpen: 0.85, mWide: 0.7, mTeeth: 1, mTongue: 0.6, blush: 0.3, tears: 0.3, wet: 0.5 },
  love: { b: 0.15, ba: -0.25, o: 0.8, lid: -0.1, ms: 0.6, mOpen: 0.05, mWide: 0.3, blush: 0.9, shine: 1.5, happy: 0.25, sq: 0.2, pup: 1.25, cheek: 0.6 },
  sad: { b: 0.1, ba: -0.9, o: 0.75, lid: -0.35, ms: -0.75, mOpen: 0.04, wet: 0.8, shine: 0.6, ly: 0.5, quiver: 0.35, lines: 0.3 },
  crying: { b: 0.1, ba: -1, o: 0.5, sq: 0.8, lid: -0.3, ms: -0.85, mOpen: 0.75, mWide: 0.45, mTeeth: 0.2, mTongue: 0.2, wet: 1, tears: 1, blush: 0.45, flush: 0.25, quiver: 1, shine: 0.5, lines: 0.5 },
  angry: { b: -0.35, ba: 0.9, o: 0.75, sq: 0.3, lid: 0.45, ms: -0.4, mPress: 0.7, mTeeth: 0.5, mOpen: 0.05, nostril: 0.7, nose: 0.2, flush: 0.6, pup: 0.75, bsq: 0.5 },
  furious: { b: -0.45, ba: 1.2, o: 0.62, sq: 0.5, lid: 0.6, ms: -0.55, mOpen: 0.55, mWide: 0.65, mTeeth: 1, nostril: 1, nose: 0.5, flush: 1, vein: 1, pup: 0.55, bsq: 0.9, quiver: 0.5, lines: 0.6 },
  scared: { b: 0.8, ba: -0.6, o: 1.2, pup: 0.6, ms: -0.3, mOpen: 0.3, mWide: 0.2, flush: -0.6, sweat: 1, quiver: 0.6, bsq: 0.4 },
  terrified: { b: 1, ba: -0.8, o: 1.35, pup: 0.4, ms: -0.4, mOpen: 0.9, mWide: 0.15, mTeeth: 0.5, flush: -1, sweat: 1, quiver: 1, shine: 0.2, bsq: 0.6, lines: 0.5 },
  shocked: { b: 1, ba: -0.1, o: 1.3, pup: 0.6, mOpen: 0.7, mWide: -0.3, ms: -0.1, flush: -0.3, shine: 0.8 },
  disgusted: { b: -0.1, ba: 0.5, o: 0.55, sq: 0.7, lid: 0.2, nose: 1, ms: -0.8, mOpen: 0.28, mWide: 0.5, mTeeth: 0.7, mSide: 0.3, flush: -0.2, mTongue: 0.4 },
  contempt: { bLy: 0.6, bRy: -0.25, o: 0.6, lid: 0.12, sq: 0.1, mSL: 0.9, mSR: -0.15, mSide: 0.5, lx: 0.8, shine: 0.9 },
  ashamed: { b: -0.1, ba: -0.7, o: 0.6, lid: -0.2, ly: 0.9, lx: -0.5, ms: -0.2, mPress: 0.4, blush: 1, wet: 0.4 },
  greedy: { ba: 0.6, bLy: 0.1, bRy: 0.45, o: 0.8, sq: 0.5, lid: 0.35, ms: 0.9, mOpen: 0.35, mWide: 0.8, mTeeth: 1, shine: 1.6, pup: 1.1 },
  confused: { bLy: 0.8, bRy: -0.3, o: 0.85, lx: 0.7, ly: -0.7, ms: -0.1, mWide: -0.3, mOpen: 0.1, mSide: 0.4, lines: 0.3 },
  determined: { ba: 0.65, b: -0.2, o: 0.85, sq: 0.15, mPress: 1, ms: -0.1, nostril: 0.35, lines: 0.1, bsq: 0.4 },
  pain: { b: 0.1, ba: -0.5, o: 0.2, sq: 1, mOpen: 0.45, mWide: 0.8, mTeeth: 1, ms: -0.6, lines: 1, sweat: 0.6, flush: 0.3, nose: 0.4 },
  bored: { b: -0.4, o: 0.4, lid: -0.1, ms: -0.15, shine: 0.5, ly: 0.2 },
  suspicious: { bLy: 0.5, bRy: -0.3, o: 0.55, sq: 0.35, lx: 0.9, ms: 0.35, mOpen: 0.05, mWide: 0.6, mTeeth: 0.6, sweat: 0.3 },
};
export const EMOTIONS: { id: string; en: string; bn: string }[] = [
  { id: "normal", en: "Normal", bn: "স্বাভাবিক" },
  { id: "happy", en: "Happy", bn: "খুশি" },
  { id: "laughing", en: "Laughing", bn: "অট্টহাসি" },
  { id: "love", en: "Love / Relief", bn: "স্বস্তি / ভালোবাসা" },
  { id: "sad", en: "Sad", bn: "দুঃখী" },
  { id: "crying", en: "Crying", bn: "কান্না" },
  { id: "angry", en: "Angry", bn: "রাগ" },
  { id: "furious", en: "Furious", bn: "মহা ক্ষেপা" },
  { id: "scared", en: "Scared", bn: "ভয়" },
  { id: "terrified", en: "Terrified", bn: "আতঙ্ক" },
  { id: "shocked", en: "Shocked", bn: "শক" },
  { id: "disgusted", en: "Disgusted", bn: "ঘেন্না" },
  { id: "contempt", en: "Contempt / Sarcasm", bn: "তাচ্ছিল্য" },
  { id: "ashamed", en: "Ashamed", bn: "লজ্জিত" },
  { id: "greedy", en: "Greedy / Cunning", bn: "লোভী / ধূর্ত" },
  { id: "confused", en: "Confused / Thinking", bn: "ভাবনা" },
  { id: "determined", en: "Determined", bn: "দৃঢ়" },
  { id: "pain", en: "In pain", bn: "যন্ত্রণা" },
  { id: "bored", en: "Bored / Sleepy", bn: "বিরক্ত" },
  { id: "suspicious", en: "Suspicious / Lying", bn: "সন্দেহ / মিথ্যা" },
];

/** Expression at an intensity (0..1.25 — 0.1–0.3 subtle, 0.4–0.6 clear, 0.7–0.9 big, >1 full cartoon take). */
export function emo(name: string, i = 0.7): Face {
  const d = DEF[name] ?? {};
  const full: Partial<Face> = {};
  if (d.b !== undefined) { full.bLy = d.b; full.bRy = d.b; }
  if (d.ba !== undefined) { full.bLa = d.ba; full.bRa = d.ba; }
  if (d.o !== undefined) { full.oL = d.o; full.oR = d.o; }
  if (d.ms !== undefined) { full.mSL = d.ms; full.mSR = d.ms; }
  for (const k of Object.keys(d) as (keyof Def)[]) {
    if (k === "b" || k === "ba" || k === "o" || k === "ms") continue;
    (full as Record<string, number>)[k] = d[k] as number;
  }
  const f = { ...FACE0 };
  for (const k of Object.keys(full) as FaceKey[]) f[k] = FACE0[k] + ((full[k] as number) - FACE0[k]) * i;
  return f;
}

export interface HeadOpts {
  L: Look;
  yaw: number; // 0..1 (mirror is handled by the caller)
  back: number;
  v: Viseme;
  speaking: boolean;
  blink: number;
  t: number;
  dragX: number;
  dragY: number;
  seed: number;
  nod: number;
  gs?: number;
}

const HW = 59;
export const headPath = (d: Design, grow = 0): PathFn => {
  const jw = d.jaw;
  return (c) => {
    const w = HW + grow;
    c.beginPath();
    c.moveTo(0, -62 - grow);
    c.bezierCurveTo(w * 0.6, -62 - grow, w, -38, w, -4);
    c.bezierCurveTo(w, 34 * jw + 4, w * 0.55 * jw + 6, 62 + grow, 0, 62 + grow);
    c.bezierCurveTo(-w * 0.55 * jw - 6, 62 + grow, -w, 34 * jw + 4, -w, -4);
    c.bezierCurveTo(-w, -38, -w * 0.6, -62 - grow, 0, -62 - grow);
    c.closePath();
  };
};

function hairFront(c: Ctx, d: Design, o: HeadOpts) {
  const L = o.L;
  const sway = clamp(o.dragX * 0.004, -0.25, 0.25);
  c.save();
  c.translate(o.yaw * 12, 0);
  c.translate(0, -8);
  c.rotate(sway);
  c.translate(0, 8);
  if (o.back) {
    cel(c, L, headPath(d, 3), d.hair, 120, { k: 0.2 });
    c.restore();
    return;
  }
  switch (d.hairStyle) {
    case "quiff": {
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-62, 4);
        p.bezierCurveTo(-70, -60, -34, -88, 4, -86);
        p.bezierCurveTo(40, -104, 82, -74, 64, -4);
        p.bezierCurveTo(56, -30, 34, -48, 12, -38);
        p.bezierCurveTo(-12, -30, -42, -44, -62, 4);
        p.closePath();
      }, d.hair, 110, { k: 0.22 });
      break;
    }
    case "short": {
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-61, 2);
        p.bezierCurveTo(-68, -64, -30, -76, 4, -74);
        p.bezierCurveTo(40, -76, 70, -60, 61, 0);
        p.bezierCurveTo(52, -30, 30, -42, 0, -40);
        p.bezierCurveTo(-30, -40, -50, -30, -61, 2);
        p.closePath();
      }, d.hair, 100, { k: 0.22 });
      break;
    }
    case "long": {
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-63, 30);
        p.bezierCurveTo(-76, -60, -30, -84, 6, -80);
        p.bezierCurveTo(48, -80, 78, -54, 63, 30);
        p.bezierCurveTo(58, -20, 40, -44, 6, -44);
        p.bezierCurveTo(-30, -44, -56, -20, -63, 30);
        p.closePath();
      }, d.hair, 100, { k: 0.22 });
      break;
    }
    case "curly": {
      cel(c, L, (p) => {
        p.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = Math.PI * (1.02 + i * 0.12);
          const cx = Math.cos(a) * 54;
          const cy = -8 + Math.sin(a) * 62;
          p.moveTo(cx + 22, cy);
          p.arc(cx, cy, 22, 0, TAU);
        }
        p.moveTo(36, -66);
        p.arc(0, -66, 36, 0, TAU);
      }, d.hair, 110, { k: 0.22, ink: 3.4 });
      // forehead patch so curls hug the face
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-50, -34);
        p.bezierCurveTo(-30, -52, 30, -52, 50, -34);
        p.bezierCurveTo(30, -42, -30, -42, -50, -34);
        p.closePath();
      }, d.hair, 40, { ink: 0 });
      break;
    }
    case "topi": {
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-54, -22);
        p.bezierCurveTo(-60, -80, 60, -80, 54, -22);
        p.bezierCurveTo(30, -34, -30, -34, -54, -22);
        p.closePath();
      }, "#f4f1e6", 90, { k: 0.22 });
      // crochet pattern
      c.strokeStyle = rgba("#b8b09a", 0.9);
      c.lineWidth = 2.2;
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.moveTo(i * 15, -34 - Math.abs(i) * 1.5);
        c.lineTo(i * 12, -62 + Math.abs(i) * 5);
        c.stroke();
      }
      // grey side hair
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-58, -12);
        p.quadraticCurveTo(-64, -34, -50, -34);
        p.lineTo(-50, -4);
        p.closePath();
      }, d.hair, 20, { ink: 2 });
      break;
    }
  }
  c.restore();
}

function hairBack(c: Ctx, d: Design, o: HeadOpts) {
  if (d.hairStyle === "long") {
    cel(c, o.L, (p) => {
      p.beginPath();
      p.moveTo(-66, -30);
      p.bezierCurveTo(-90, 40, -70, 120, -40, 128);
      p.lineTo(40, 128);
      p.bezierCurveTo(70, 120, 90, 40, 66, -30);
      p.closePath();
    }, d.hair, 120, { k: 0.2 });
  } else if (d.hairStyle === "quiff" || d.hairStyle === "curly") {
    cel(c, o.L, (p) => {
      p.beginPath();
      p.ellipse(-8 - o.yaw * 14, -18, 54, 50, 0, 0, TAU);
    }, d.hair, 100, { k: 0.2 });
  }
}

function drawEye(c: Ctx, d: Design, f: Face, o: HeadOpts, ex: number, ey: number, sc: number, open: number, innerSign: number, seedOff: number) {
  if (sc < 0.14) return;
  const L = o.L;
  const rx = 14.5 * sc;
  const ry = 16.5 + Math.max(0, open - 1) * 9;
  const hp = f.happy;
  const hv = clamp((hp - 0.45) / 0.25); // eye swaps to the ^ ^ arc only past the midpoint (no ghosting)
  const lidTop = clamp(1 - Math.min(open, 1.0) + hp * 0.4, 0, 1);
  const upper = -ry + ry * 1.25 * lidTop;
  const lower = ry - ry * 0.75 * Math.max(lidTop, (f.sq + hp * 0.5) * 0.75);
  const slope = f.lid;
  const yIn = upper + slope * rx * 0.95;
  const yOut = upper - slope * rx * 0.55;
  const xo = -innerSign * (rx + 4);
  const xi = innerSign * (rx + 4);
  const upCtrl = (yIn + yOut) / 2 - 3 + lidTop * 5;
  const loCtrl = lower - 4 - f.cheek * 3;
  const lidClips = () => {
    // visible opening = between the upper lid curve and the lower lid curve
    c.beginPath();
    c.moveTo(xo, yOut);
    c.quadraticCurveTo(0, upCtrl, xi, yIn);
    c.lineTo(xi, ry + 16);
    c.lineTo(xo, ry + 16);
    c.closePath();
    c.clip();
    c.beginPath();
    c.moveTo(xo, lower + 4);
    c.quadraticCurveTo(0, loCtrl, xi, lower + 4);
    c.lineTo(xi, -ry - 16);
    c.lineTo(xo, -ry - 16);
    c.closePath();
    c.clip();
  };
  c.save();
  c.translate(ex, ey);
  c.globalAlpha = 1 - hv;
  // eyeball, iris, pupil, catchlights — clipped to the eye opening (no paint-over, so cel shadow stays intact)
  c.save();
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, TAU);
  c.clip();
  lidClips();
  c.fillStyle = "#fffdf6";
  c.fillRect(-rx - 6, -ry - 6, rx * 2 + 12, ry * 2 + 12);
  const ir = 10 * (0.78 + 0.22 * clamp(f.pup, 0.4, 1.3)) * (0.82 + sc * 0.18);
  const ix = clamp(f.lx * 5.5 + o.yaw * 5.5, -(rx - ir * 0.55), rx - ir * 0.55);
  const iy = clamp(f.ly * 5.5, -6, 6);
  c.beginPath();
  c.arc(ix, iy, ir, 0, TAU);
  c.fillStyle = d.eye;
  c.fill();
  c.beginPath();
  c.arc(ix, iy, ir * 0.55 * clamp(f.pup, 0.45, 1.3), 0, TAU);
  c.fillStyle = "#120a14";
  c.fill();
  const sh = clamp(f.shine, 0, 1.8);
  c.beginPath();
  c.arc(ix + L.lx * 3.4, iy + L.ly * 3.6, 3.5 * sh * sc + 0.2, 0, TAU);
  c.fillStyle = "#fff";
  c.fill();
  c.beginPath();
  c.arc(ix - L.lx * 3.2, iy - L.ly * 3.0, 1.7 * sh * sc, 0, TAU);
  c.fill();
  if (f.wet > 0.05) {
    c.fillStyle = rgba("#9fd8ff", 0.55 * f.wet);
    c.beginPath();
    c.ellipse(0, ry * 0.78, rx * 0.95, 4 + f.wet * 5, 0, 0, TAU);
    c.fill();
  }
  c.restore();
  // outline of the visible eye shape
  c.save();
  lidClips();
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, TAU);
  c.strokeStyle = L.ink;
  c.lineWidth = 3.2;
  c.stroke();
  c.restore();
  // lower lid line when squinting / closing
  if (lower < ry - 0.5) {
    c.beginPath();
    c.moveTo(xo, lower + 4);
    c.quadraticCurveTo(0, loCtrl, xi, lower + 4);
    c.strokeStyle = rgba(L.ink, 0.75);
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.stroke();
  }
  // lash line (upper lid edge)
  c.beginPath();
  c.moveTo(xo, yOut);
  c.quadraticCurveTo(0, upCtrl, xi, yIn);
  c.strokeStyle = L.ink;
  c.lineWidth = 4.4;
  c.lineCap = "round";
  c.stroke();
  if (d.female) {
    c.beginPath();
    c.moveTo(xo, yOut);
    c.lineTo(xo - innerSign * -5, yOut - 5);
    c.stroke();
  }
  c.globalAlpha = 1;
  // happy ^ ^ arc (cross-fades with the open eye)
  if (hv > 0.02) {
    c.globalAlpha = hv;
    c.beginPath();
    c.arc(0, 9, rx * 0.98, Math.PI * 1.1, Math.PI * 1.9);
    c.strokeStyle = L.ink;
    c.lineWidth = 5.2;
    c.stroke();
    c.globalAlpha = 1;
  }
  // tears (flipped so they always run DOWN on screen, even when the head is upside-down)
  if (f.tears > 0.04) {
    c.save();
    c.scale(1, o.gs ?? 1);
    const k = f.tears;
    c.fillStyle = rgba("#a9defc", 0.8);
    c.beginPath();
    c.moveTo(-3.5, ry - 4);
    c.lineTo(3.5, ry - 4);
    c.lineTo(2 + innerSign * -2, ry + 6 + 34 * k);
    c.lineTo(-2 + innerSign * -2, ry + 6 + 34 * k);
    c.closePath();
    c.fill();
    const u = fract(o.t * 0.85 + o.seed * 0.37 + seedOff);
    if (k > 0.35) {
      const dy = ry + 10 + u * 58;
      c.beginPath();
      c.arc(-innerSign * 1.5, dy, 4.5 * k * (1 - u * 0.4), 0, TAU);
      c.fillStyle = rgba("#bfe9ff", 0.95 * (1 - u * 0.6));
      c.fill();
      c.strokeStyle = rgba(L.ink, 0.35);
      c.lineWidth = 1.4;
      c.stroke();
    }
    c.restore();
  }
  c.restore();
}

function drawBrow(c: Ctx, d: Design, f: Face, o: HeadOpts, ex: number, ey: number, sc: number, raise: number, ang: number, innerSign: number) {
  if (sc < 0.14) return;
  const hl = 17.5 * sc;
  const by = ey - 29 - raise * 15 - (f.oL > 1.1 ? 3 : 0);
  const sq = f.bsq * 7 * innerSign;
  const inner = { x: ex + innerSign * hl + sq, y: by + ang * 11 };
  const outer = { x: ex - innerSign * hl + sq * 0.6, y: by - ang * 7 };
  const arch = -5 + Math.abs(ang) * 3 - Math.max(0, raise) * 2;
  c.beginPath();
  c.moveTo(outer.x, outer.y);
  c.quadraticCurveTo((inner.x + outer.x) / 2, (inner.y + outer.y) / 2 + arch, inner.x, inner.y);
  c.strokeStyle = d.female ? mix(d.hair, "#000", 0.2) : mix(d.hair, "#000", 0.15);
  c.lineWidth = 8.5 - (d.female ? 3 : 0);
  c.lineCap = "round";
  c.stroke();
}

function drawMouth(c: Ctx, d: Design, f: Face, o: HeadOpts, cx: number, sc: number, cs: number) {
  const L = o.L;
  const sp = o.speaking;
  const v = o.v;
  const jit = f.quiver > 0 ? Math.sin(o.t * 58 + o.seed) * 1.6 * f.quiver : 0;
  let open = sp ? clamp(f.mOpen * 0.35 + v.open * (1 - f.mPress * 0.55)) : f.mOpen;
  if (sp && f.mOpen > 0.5) open = clamp(open + f.mOpen * 0.25);
  const wideE = clamp(f.mWide * (sp ? 0.5 : 1) + (sp ? v.wide * 0.95 - v.round * 1.0 : 0), -1, 1.3);
  const closedLips = sp ? v.closed : 0;
  open *= 1 - closedLips;
  const teethAmt = clamp(Math.max(f.mTeeth, sp ? v.teeth * 0.8 : 0));
  const hw = 17 * (1 + wideE * 0.42) * (0.5 + 0.5 * cs) * sc * (1 - f.mPress * 0.1);
  const cy = 41 + o.nod * 2 + jit;
  const oPx = open * 25;
  const smL = f.mSL * (sp ? 0.85 : 1);
  const smR = f.mSR * (sp ? 0.85 : 1);
  const xl = cx - hw + f.mSide * 5 - 0;
  const xr = cx + hw + f.mSide * 5;
  const yl = cy - smL * 10;
  const yr = cy - smR * 10;
  const avgY = (yl + yr) / 2;
  const sideShift = f.mSide * 5;
  if (oPx < 2) {
    // closed lips: the corners carry the emotion
    const flat = f.mPress;
    const mid = cy + 4 * (1 - flat) - (smL + smR) * 0.5 * 1.5;
    c.beginPath();
    c.moveTo(xl, yl);
    c.quadraticCurveTo(cx + sideShift, 2 * mid - avgY, xr, yr);
    c.strokeStyle = L.ink;
    c.lineWidth = 4.8 + flat * 1.8;
    c.lineCap = "round";
    c.stroke();
    if (f.mBite > 0.1) {
      c.beginPath();
      c.rect(cx - 8, cy - 1, 16, 7 * f.mBite);
      c.fillStyle = "#fff";
      c.fill();
      c.strokeStyle = L.ink;
      c.lineWidth = 2;
      c.stroke();
    }
    if (teethAmt > 0.55 && f.mPress > 0.3) {
      // clenched teeth strip
      const tw = hw * 1.5;
      c.beginPath();
      c.rect(cx - tw / 2 + sideShift, cy - 3, tw, 9);
      c.fillStyle = "#fff";
      c.fill();
      c.strokeStyle = L.ink;
      c.lineWidth = 2.6;
      c.stroke();
      for (let i = -1; i <= 1; i++) line2(c, cx + sideShift + i * tw * 0.25, cy - 3, cx + sideShift + i * tw * 0.25, cy + 6, L.ink, 1.6);
    }
    return;
  }
  const upMid = cy - 2 - smL * 0.5;
  const loMid = cy + oPx;
  const path: PathFn = (p) => {
    p.beginPath();
    p.moveTo(xl, yl);
    p.quadraticCurveTo(cx + sideShift, 2 * upMid - avgY, xr, yr);
    p.quadraticCurveTo(cx + sideShift, 2 * loMid - avgY + (smL + smR) * -2, xl, yl);
    p.closePath();
  };
  path(c);
  c.fillStyle = "#3b0d1c";
  c.fill();
  c.save();
  path(c);
  c.clip();
  if (f.mTongue > 0.05 || oPx > 12) {
    c.beginPath();
    c.ellipse(cx + sideShift, cy + oPx * 0.95, hw * 0.62, Math.max(3, oPx * (0.3 + f.mTongue * 0.25)), 0, 0, TAU);
    c.fillStyle = "#ee6c7a";
    c.fill();
  }
  if (teethAmt > 0.05) {
    const th = Math.min(oPx * 0.55, 12 + teethAmt * 3) * (0.5 + teethAmt * 0.5);
    c.fillStyle = "#fffdf4";
    c.fillRect(xl - 2, cy - 14, hw * 2 + 4 + sideShift, th + 14 - 0 + (yl - cy) * 0);
    if (teethAmt > 0.7 && oPx > 12) c.fillRect(xl - 2, cy + oPx - Math.min(oPx * 0.4, 9), hw * 2 + 4, 12);
  }
  c.restore();
  path(c);
  c.strokeStyle = L.ink;
  c.lineWidth = 4.2;
  c.lineJoin = "round";
  c.stroke();
}
function line2(c: Ctx, x1: number, y1: number, x2: number, y2: number, col: string, lw: number) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.stroke();
}

export function drawHead(c: Ctx, d: Design, f: Face, o0: HeadOpts) {
  const m = c.getTransform();
  const gdet = m.a * m.d - m.b * m.c || 1;
  const gy = m.a / gdet;
  const o: HeadOpts = { ...o0, gs: gy >= 0 ? 1 : -1 };
  const L = o.L;
  const shadow = inShadowMode();
  const yaw = clamp(o.yaw, 0, 1);
  const th = (yaw * Math.PI) / 2;
  const cs = Math.cos(th);
  const sn = Math.sin(th);
  hairBack(c, d, o);
  // ears (front/3-4 view sit behind the head)
  const earY = 8;
  if (!shadow && o.back < 0.5) {
    for (const s of [-1, 1]) {
      const vis = s < 0 ? 1 : cs;
      if (vis < 0.25) continue;
      cel(c, L, (p) => {
        p.beginPath();
        p.ellipse(s * (HW - 2) * (s < 0 ? 1 : 1), earY, 10 * vis, 15, 0, 0, TAU);
      }, d.skin, 28, { ink: 3 });
    }
  } else if (shadow) {
    /* shadow silhouette only */
  } else {
    for (const s of [-1, 1])
      cel(c, L, (p) => {
        p.beginPath();
        p.ellipse(s * (HW - 2), earY, 10, 15, 0, 0, TAU);
      }, d.skin, 28, { ink: 3 });
  }
  cel(c, L, headPath(d), d.skin, 124, { ink: 4.2, k: 0.24 });
  if (shadow) {
    hairFront(c, d, o);
    return;
  }
  if (o.back > 0.5) {
    hairFront(c, d, o);
    return;
  }
  // clip to head for blush / flush overlays
  c.save();
  headPath(d)(c);
  c.clip();
  if (Math.abs(f.flush) > 0.02) {
    c.fillStyle = f.flush > 0 ? rgba("#ff3b2f", f.flush * 0.34) : rgba("#9fe0c8", -f.flush * 0.38);
    c.fillRect(-80, -80, 160, 160);
  }
  c.restore();

  const fx = sn * 33 + o.nod * 0;
  const nodY = o.nod * 7;
  const eyeY = 3 + nodY;
  const ex1 = fx - 29 * cs;
  const ex2 = fx + 29 * cs;
  const scA = 1 - 0.1 * yaw;
  const scB = Math.max(0, (cs - 0.12) / 0.88) * 0.9 + 0.1 * cs;
  const blinkK = 1 - o.blink;

  // cheeks / blush
  if (f.blush > 0.03) {
    c.fillStyle = rgba("#ff5a73", f.blush * 0.55);
    c.beginPath();
    c.ellipse(ex1 - 3 * cs, eyeY + 24, 13 * scA, 7.5, 0, 0, TAU);
    c.fill();
    if (scB > 0.3) {
      c.beginPath();
      c.ellipse(ex2 + 3, eyeY + 24, 13 * scB, 7.5, 0, 0, TAU);
      c.fill();
    }
  }
  // nose
  if (yaw > 0.2) {
    const k = clamp((yaw - 0.2) / 0.8);
    cel(c, L, (p) => {
      p.beginPath();
      p.moveTo(HW - 8, 6 + nodY);
      p.quadraticCurveTo(HW + 14 * k, 18 + nodY, HW + 12 * k, 26 + nodY);
      p.quadraticCurveTo(HW + 4 * k, 33 + nodY, HW - 8, 30 + nodY);
      p.closePath();
    }, d.skin, 20, { ink: 3.2 });
  }
  c.globalAlpha = 1 - clamp(yaw * 1.4);
  if (c.globalAlpha > 0.02) {
    c.beginPath();
    c.moveTo(fx - 4, eyeY + 16);
    c.quadraticCurveTo(fx + 1, eyeY + 28, fx + 7, eyeY + 21);
    c.strokeStyle = rgba(L.ink, 0.85);
    c.lineWidth = 3.2;
    c.lineCap = "round";
    c.stroke();
    if (f.nostril > 0.05) {
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(fx + s * (7 + f.nostril * 2.5), eyeY + 23, 2.4 + f.nostril * 2.2, Math.PI * (s < 0 ? 0.2 : 0.8), Math.PI * (s < 0 ? 1.0 : 1.8) + (s < 0 ? 0 : 0.0));
        c.strokeStyle = rgba(L.ink, 0.9);
        c.lineWidth = 2.4;
        c.stroke();
      }
    }
  }
  c.globalAlpha = 1;
  if (f.nose > 0.05) {
    c.strokeStyle = rgba(L.ink, 0.8 * f.nose);
    c.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) {
      c.beginPath();
      c.moveTo(fx + i * 6 - 5, eyeY + 8);
      c.quadraticCurveTo(fx + i * 6, eyeY + 3 - f.nose * 3, fx + i * 6 + 5, eyeY + 8);
      c.stroke();
    }
  }
  // eyes
  drawEye(c, d, f, o, ex1, eyeY, scA, f.oL * blinkK, 1, 0);
  drawEye(c, d, f, o, ex2, eyeY, scB, f.oR * blinkK, -1, 0.43);
  // glasses
  if (d.glasses) {
    c.strokeStyle = L.ink;
    c.lineWidth = 3.8;
    const rr = 22;
    for (const [ex, sc] of [[ex1, scA], [ex2, scB]] as [number, number][]) {
      if (sc < 0.2) continue;
      c.beginPath();
      c.ellipse(ex, eyeY, rr * sc, rr, 0, 0, TAU);
      c.stroke();
      c.beginPath();
      c.arc(ex, eyeY, rr * 0.8, Math.PI * 1.15, Math.PI * 1.4);
      c.strokeStyle = rgba("#ffffff", 0.7);
      c.lineWidth = 3;
      c.stroke();
      c.strokeStyle = L.ink;
      c.lineWidth = 3.8;
    }
    if (scB > 0.3) line2(c, ex1 + 22 * scA, eyeY - 2, ex2 - 22 * scB, eyeY - 2, L.ink, 3.4);
    if (yaw > 0.5) line2(c, ex1 - 20, eyeY - 4, -HW + 8, eyeY - 6, L.ink, 3.4);
  }
  // cheek lift crease
  if (f.cheek > 0.05) {
    c.strokeStyle = rgba(L.ink, 0.45 * f.cheek);
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(ex1, eyeY + 14, 15 * scA, Math.PI * 0.15, Math.PI * 0.85);
    c.stroke();
    if (scB > 0.3) {
      c.beginPath();
      c.arc(ex2, eyeY + 14, 15 * scB, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
    }
  }
  // mouth
  drawMouth(c, d, f, o, fx + yaw * 6, 1 - 0.1 * yaw, cs);
  // mustache
  if (d.mustache) {
    cel(c, L, (p) => {
      p.beginPath();
      const w = 26 * (0.55 + 0.45 * cs);
      const y = 29 + nodY;
      p.moveTo(fx + yaw * 6, y - 2);
      p.quadraticCurveTo(fx + yaw * 6 + w * 0.5, y - 9, fx + yaw * 6 + w, y + 4);
      p.quadraticCurveTo(fx + yaw * 6 + w * 0.5, y + 2, fx + yaw * 6, y + 6);
      p.quadraticCurveTo(fx + yaw * 6 - w * 0.5, y + 2, fx + yaw * 6 - w, y + 4);
      p.quadraticCurveTo(fx + yaw * 6 - w * 0.5, y - 9, fx + yaw * 6, y - 2);
      p.closePath();
    }, mix(d.hair, "#000", 0.2), 20, { ink: 2.6 });
  }
  // side ear
  if (yaw > 0.35) {
    const k = clamp((yaw - 0.35) / 0.65);
    cel(c, L, (p) => {
      p.beginPath();
      p.ellipse(-10 + (1 - k) * 40, 8, 11 * k, 16, 0, 0, TAU);
    }, d.skin, 26, { ink: 3 });
  }
  // forehead worry lines
  if (f.lines > 0.05) {
    c.strokeStyle = rgba(L.ink, 0.5 * f.lines);
    c.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(fx, -14 + i * 7 - 40 * 0 + nodY, 22 - i * 3, Math.PI * 1.25, Math.PI * 1.75);
      c.stroke();
    }
  }
  hairFront(c, d, o);
  // brows (drawn over the hair line so raised brows stay readable)
  drawBrow(c, d, f, o, ex1, eyeY, scA, f.bLy, f.bLa, 1);
  drawBrow(c, d, f, o, ex2, eyeY, scB, f.bRy, f.bRa, -1);
  // rage vein
  if (f.vein > 0.05) {
    const pul = 1 + 0.18 * Math.sin(o.t * 16);
    c.save();
    c.translate(34 * cs + 4, -46);
    c.scale(f.vein * pul, f.vein * pul);
    c.strokeStyle = "#ff2b2b";
    c.lineWidth = 4.2;
    c.lineCap = "round";
    for (const [a, b, e, g] of [[-9, -2, -2, -2], [9, -2, 2, -2], [-9, 8, -2, 3], [9, 8, 2, 3]]) {
      c.beginPath();
      c.moveTo(a, b);
      c.quadraticCurveTo(a * 0.4, b * 0.2, e, g);
      c.stroke();
    }
    c.restore();
  }
  // cartoon sweat drops (fall under gravity)
  if (f.sweat > 0.05) {
    for (let i = 0; i < 3; i++) {
      const u = fract(o.t * 0.9 + i * 0.34 + o.seed * 0.1);
      const sx = (i === 1 ? 1 : -1) * (HW + 8 + i * 9) * (i === 2 ? 0.8 : 1);
      const sy = (o.gs ?? 1) * (-52 + u * u * 120 + i * 14 - u * 20);
      c.globalAlpha = f.sweat * (1 - u * 0.8);
      c.beginPath();
      c.moveTo(sx, sy - 9);
      c.quadraticCurveTo(sx + 7, sy + 2, sx, sy + 7);
      c.quadraticCurveTo(sx - 7, sy + 2, sx, sy - 9);
      c.fillStyle = "#8fd3ff";
      c.fill();
      c.strokeStyle = rgba(L.ink, 0.7);
      c.lineWidth = 2;
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  void lerp;
}
