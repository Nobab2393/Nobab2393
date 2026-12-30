// 2D cel-shaded jointed character rig, drawn straight to a canvas.
// Everything is flat fills + bold outlines + ONE hard-edged shadow shape per surface.

import type { Design } from "./designs";
import { DEG, TAU, clamp, frac, lerp } from "./util";

export type View = "side" | "front" | "back";
export type Gait = "walk" | "run" | "strut" | "sneak" | "sad";
export type ExprName = "normal" | "happy" | "angry" | "sad" | "shocked" | "thinking" | "scared" | "smug";
export type HandStyle = "open" | "fist" | "point";
export type Prop = "mic" | "bamboo" | "suitcase" | "phone" | "icecream";

export type ArmSpec =
  | { sh: number; el: number; h?: HandStyle }
  | { tx: number; ty: number; h?: HandStyle }
  | null;

export interface Mouth {
  open: number;
  wide: number;
  round: number;
}

export interface Pose {
  view: View;
  facing: 1 | -1;
  x: number;
  y: number; // world ground y (already includes jump lift)
  scale: number;
  t: number;
  moveW: number;
  gait: Gait;
  phase: number; // distance-driven gait phase (cycles)
  crouch: number;
  kneel: number;
  tuck: number;
  lean: number;
  headTilt: number;
  squash: number;
  armN: ArmSpec;
  armF: ArmSpec;
  exprA: ExprName;
  exprB: ExprName;
  exprK: number;
  blink: number;
  eyeX: number;
  eyeY: number;
  mouth: Mouth;
  propN: Prop | null;
  propF: Prop | null;
  lagX: number;
  lagY: number;
  sweat: number;
  tear: number;
  shadow: boolean;
}

export function basePose(): Pose {
  return {
    view: "side",
    facing: 1,
    x: 0,
    y: 0,
    scale: 1,
    t: 0,
    moveW: 0,
    gait: "walk",
    phase: 0,
    crouch: 0,
    kneel: 0,
    tuck: 0,
    lean: 0,
    headTilt: 0,
    squash: 0,
    armN: null,
    armF: null,
    exprA: "normal",
    exprB: "normal",
    exprK: 0,
    blink: 0,
    eyeX: 0,
    eyeY: 0,
    mouth: { open: 0, wide: 1, round: 0 },
    propN: null,
    propF: null,
    lagX: 0,
    lagY: 0,
    sweat: 0,
    tear: 0,
    shadow: true,
  };
}

interface ExprParams {
  lid: number;
  browY: number;
  browRot: number;
  smile: number;
  open: number;
  pupil: number;
}
export const EXPRS: Record<ExprName, ExprParams> = {
  normal: { lid: 0, browY: 0, browRot: 0, smile: 0.15, open: 0, pupil: 1 },
  happy: { lid: 0.12, browY: -3, browRot: -0.05, smile: 0.95, open: 0.1, pupil: 1 },
  angry: { lid: 0.38, browY: 5, browRot: 0.5, smile: -0.7, open: 0, pupil: 0.9 },
  sad: { lid: 0.42, browY: -1, browRot: -0.45, smile: -0.95, open: 0, pupil: 1 },
  shocked: { lid: -0.3, browY: -11, browRot: -0.1, smile: 0, open: 0.8, pupil: 0.55 },
  thinking: { lid: 0.28, browY: -4, browRot: -0.2, smile: -0.1, open: 0, pupil: 1 },
  scared: { lid: -0.18, browY: -9, browRot: -0.4, smile: -0.5, open: 0.3, pupil: 0.62 },
  smug: { lid: 0.3, browY: -4, browRot: 0.12, smile: 0.75, open: 0, pupil: 1 },
};
export const EXPR_NAMES = Object.keys(EXPRS) as ExprName[];

function exprMix(a: ExprName, b: ExprName, k: number): ExprParams {
  const A = EXPRS[a];
  const B = EXPRS[b];
  return {
    lid: lerp(A.lid, B.lid, k),
    browY: lerp(A.browY, B.browY, k),
    browRot: lerp(A.browRot, B.browRot, k),
    smile: lerp(A.smile, B.smile, k),
    open: lerp(A.open, B.open, k),
    pupil: lerp(A.pupil, B.pupil, k),
  };
}

// ---------------- geometry constants (locked proportions) ----------------
const THIGH = 78;
const SHIN = 78;
const ANK = 16;
export const STAND = THIGH + SHIN + ANK; // 172
const TORSO = 96;
const NECK = 16;
const HEAD_RX = 44;
const HEAD_RY = 46;
const UARM = 52;
const FARM = 48;

export interface GaitParams {
  S: number;
  duty: number;
  lift: number;
  drop: number;
  armA: number;
  armEl: number;
  lean: number;
  bob: number;
  sway: number;
}
export const GAITS: Record<Gait, GaitParams> = {
  walk: { S: 72, duty: 0.58, lift: 24, drop: 12, armA: 30, armEl: 22, lean: 3, bob: 5, sway: 4 },
  run: { S: 118, duty: 0.38, lift: 58, drop: 20, armA: 52, armEl: 92, lean: 17, bob: 16, sway: 2 },
  strut: { S: 80, duty: 0.6, lift: 26, drop: 12, armA: 22, armEl: 30, lean: -4, bob: 6, sway: 8 },
  sneak: { S: 50, duty: 0.62, lift: 30, drop: 38, armA: 12, armEl: 40, lean: 14, bob: 3, sway: 2 },
  sad: { S: 52, duty: 0.64, lift: 14, drop: 8, armA: 9, armEl: 10, lean: 13, bob: 2, sway: 2 },
};

type Pt = [number, number];

function ik2(
  ax: number,
  ay: number,
  tx: number,
  ty: number,
  l1: number,
  l2: number,
  pick: (x: number, y: number) => number,
): { joint: Pt; end: Pt } {
  let dx = tx - ax;
  let dy = ty - ay;
  const d = Math.hypot(dx, dy) || 0.0001;
  const maxd = l1 + l2 - 0.4;
  const mind = Math.abs(l1 - l2) + 0.4;
  const dd = clamp(d, mind, maxd);
  dx /= d;
  dy /= d;
  const a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const bx = ax + dx * a;
  const by = ay + dy * a;
  const k1: Pt = [bx - dy * h, by + dx * h];
  const k2: Pt = [bx + dy * h, by - dx * h];
  const joint = pick(k1[0], k1[1]) >= pick(k2[0], k2[1]) ? k1 : k2;
  return { joint, end: [ax + dx * dd, ay + dy * dd] };
}

// ---------------- shape helpers ----------------
type PathFn = (c: CanvasRenderingContext2D, dx: number, dy: number) => void;
const OLW = 5;

/** base fill + one hard-edged shade crescent + bold outline */
function shaded(
  c: CanvasRenderingContext2D,
  path: PathFn,
  base: string,
  shade: string,
  outline: string,
  off: Pt = [6, -6],
  ow = OLW,
) {
  c.beginPath();
  path(c, 0, 0);
  c.fillStyle = shade;
  c.fill();
  c.save();
  c.beginPath();
  path(c, 0, 0);
  c.clip();
  c.beginPath();
  path(c, off[0], off[1]);
  c.fillStyle = base;
  c.fill();
  c.restore();
  c.beginPath();
  path(c, 0, 0);
  c.lineWidth = ow;
  c.strokeStyle = outline;
  c.lineJoin = "round";
  c.stroke();
}

const capsule =
  (ax: number, ay: number, bx: number, by: number, r: number): PathFn =>
  (c, dx, dy) => {
    const th = Math.atan2(by - ay, bx - ax);
    c.arc(ax + dx, ay + dy, r, th + Math.PI / 2, th + (3 * Math.PI) / 2);
    c.arc(bx + dx, by + dy, r, th - Math.PI / 2, th + Math.PI / 2);
    c.closePath();
  };

const ellipse =
  (cx: number, cy: number, rx: number, ry: number, rot = 0): PathFn =>
  (c, dx, dy) => {
    c.ellipse(cx + dx, cy + dy, rx, ry, rot, 0, TAU);
  };

const poly =
  (pts: Pt[]): PathFn =>
  (c, dx, dy) => {
    c.moveTo(pts[0][0] + dx, pts[0][1] + dy);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] + dx, pts[i][1] + dy);
    c.closePath();
  };

function flat(c: CanvasRenderingContext2D, path: PathFn, fill: string, outline: string, ow = OLW) {
  c.beginPath();
  path(c, 0, 0);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = ow;
  c.strokeStyle = outline;
  c.lineJoin = "round";
  c.stroke();
}

function line(c: CanvasRenderingContext2D, pts: Pt[], w: number, col: string) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
}

// ---------------- face ----------------
function drawEye(
  c: CanvasRenderingContext2D,
  d: Design,
  cx: number,
  cy: number,
  rx: number,
  ry0: number,
  lid: number,
  slope: number,
  lookX: number,
  lookY: number,
  pupil: number,
) {
  const ry = ry0 * (1 - Math.min(0, lid) * 0.35);
  if (lid > 0.93) {
    // closed eye: a bold curved line
    c.beginPath();
    c.moveTo(cx - rx, cy);
    c.quadraticCurveTo(cx, cy + 6, cx + rx, cy);
    c.lineWidth = 4;
    c.strokeStyle = d.outline;
    c.lineCap = "round";
    c.stroke();
    return;
  }
  c.save();
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  c.clip();
  c.fillStyle = "#ffffff";
  c.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4);
  const pr = 5.8 * pupil + 1;
  const px = cx + lookX * rx * 0.45 + 1;
  const py = cy + lookY * ry * 0.45;
  c.beginPath();
  c.arc(px, py, pr, 0, TAU);
  c.fillStyle = "#1c1424";
  c.fill();
  c.beginPath();
  c.arc(px + 2, py - 2.4, 1.9, 0, TAU);
  c.fillStyle = "#fff";
  c.fill();
  if (lid > 0) {
    const edge = cy - ry + lid * ry * 2;
    c.beginPath();
    c.moveTo(cx - rx - 3, cy - ry - 4);
    c.lineTo(cx + rx + 3, cy - ry - 4);
    c.lineTo(cx + rx + 3, edge + slope);
    c.lineTo(cx - rx - 3, edge - slope);
    c.closePath();
    c.fillStyle = d.skin;
    c.fill();
    c.beginPath();
    c.moveTo(cx - rx - 3, edge - slope);
    c.lineTo(cx + rx + 3, edge + slope);
    c.lineWidth = 3.5;
    c.strokeStyle = d.outline;
    c.stroke();
  }
  c.restore();
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  c.lineWidth = 3;
  c.strokeStyle = d.outline;
  c.stroke();
}

function drawBrow(
  c: CanvasRenderingContext2D,
  d: Design,
  cx: number,
  cy: number,
  len: number,
  rot: number,
  col: string,
) {
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.beginPath();
  c.moveTo(-len / 2, 0);
  c.lineTo(len / 2, 0);
  c.lineWidth = 6.5;
  c.strokeStyle = d.outline;
  c.lineCap = "round";
  c.stroke();
  c.lineWidth = 3.8;
  c.strokeStyle = col;
  c.stroke();
  c.restore();
}

function drawMouth(
  c: CanvasRenderingContext2D,
  d: Design,
  mx: number,
  my: number,
  W0: number,
  open: number,
  wide: number,
  round: number,
  smile: number,
) {
  const W = W0 * wide * (1 - 0.4 * round);
  if (open < 0.07) {
    c.beginPath();
    c.moveTo(mx - W / 2, my - smile * 3);
    c.quadraticCurveTo(mx, my + smile * 8, mx + W / 2, my - smile * 3);
    c.lineWidth = 4;
    c.strokeStyle = d.outline;
    c.lineCap = "round";
    c.stroke();
    return;
  }
  const h = 4 + open * 20;
  const w = W * (0.55 + 0.45 * (1 - round * 0.4));
  c.save();
  c.beginPath();
  if (smile > 0.5 && open > 0.2) {
    // grin: flat top, round bottom
    c.moveTo(mx - w / 2, my - 2);
    c.lineTo(mx + w / 2, my - 2);
    c.quadraticCurveTo(mx, my + h * 1.5, mx - w / 2, my - 2);
  } else {
    c.ellipse(mx, my + h * 0.3, w / 2, h / 2, 0, 0, TAU);
  }
  c.fillStyle = "#7a1f2b";
  c.fill();
  c.clip();
  if (h > 10) {
    c.beginPath();
    c.ellipse(mx, my + h * 0.75, w * 0.32, h * 0.28, 0, 0, TAU);
    c.fillStyle = "#e9677a";
    c.fill();
  }
  if (wide > 1.05 || smile > 0.5) {
    c.fillStyle = "#fff";
    c.fillRect(mx - w / 2, my - 3, w, 5);
  }
  c.restore();
  c.beginPath();
  if (smile > 0.5 && open > 0.2) {
    c.moveTo(mx - w / 2, my - 2);
    c.lineTo(mx + w / 2, my - 2);
    c.quadraticCurveTo(mx, my + h * 1.5, mx - w / 2, my - 2);
  } else {
    c.ellipse(mx, my + h * 0.3, w / 2, h / 2, 0, 0, TAU);
  }
  c.lineWidth = 3.6;
  c.strokeStyle = d.outline;
  c.lineJoin = "round";
  c.stroke();
}

// ---------------- hair ----------------
function spikes(c: CanvasRenderingContext2D, d: Design, n: number, a0: number, a1: number, len: number, bounce: number) {
  for (let i = 0; i < n; i++) {
    const a = lerp(a0, a1, i / (n - 1));
    const r = 44;
    const w = 0.2;
    const tipR = r + len * (i % 2 ? 0.78 : 1);
    const p: Pt[] = [
      [Math.cos(a - w) * r, Math.sin(a - w) * r],
      [Math.cos(a) * tipR + bounce * 0.5, Math.sin(a) * tipR + bounce],
      [Math.cos(a + w) * r, Math.sin(a + w) * r],
    ];
    flat(c, poly(p), d.hair, d.outline, 4.5);
  }
}

function hairSide(c: CanvasRenderingContext2D, d: Design, p: Pose, front: boolean) {
  const bounce = clamp(-p.lagY * 0.4, -8, 8);
  if (!front) {
    // behind head: long hair / ponytail / bun
    if (d.hairStyle === "long") {
      const sw = Math.sin(p.t * 3 + d.seed) * 3 + clamp(-p.lagX * 0.25, -34, 34) - p.moveW * 8;
      const pts: Pt[] = [
        [-6, -36],
        [-50, -18],
        [-60 + sw, 56],
        [-52 + sw * 1.2, 96],
        [-26 + sw * 0.8, 90],
        [-12, 40],
        [6, 6],
      ];
      shaded(c, poly(pts), d.hair, d.hairShade, d.outline, [8, -2]);
    }
    if (d.hairStyle === "bun") {
      flat(c, ellipse(-26, -54 + bounce * 0.4, 18, 17), d.hair, d.outline);
    }
    return;
  }
  const cap: PathFn = (cc, dx, dy) => {
    cc.moveTo(41 + dx, -22 + dy);
    cc.arc(dx, dy, 48, -0.5, -Math.PI - 0.95, true);
    cc.lineTo(-14 + dx, 24 + dy);
    cc.lineTo(-11 + dx, 2 + dy);
    cc.lineTo(8 + dx, -14 + dy);
    cc.lineTo(27 + dx, -21 + dy);
    cc.closePath();
  };
  if (d.hairStyle === "spiky") spikes(c, d, 6, -2.9, -0.35, 24, bounce);
  if (d.hairStyle === "slick") flat(c, ellipse(24, -41, 20, 12, -0.25), d.hair, d.outline);
  shaded(c, cap, d.hair, d.hairShade, d.outline, [8, -8]);
  if (d.hairStyle === "cap") {
    // baseball cap: dome + brim
    flat(
      c,
      (cc, dx, dy) => {
        cc.moveTo(-46 + dx, -8 + dy);
        cc.arc(dx, -8 + dy, 47, Math.PI, 0, false);
        cc.lineTo(46 + dx, -8 + dy);
        cc.closePath();
      },
      d.hair === "#222222" ? "#2f3a55" : d.hair,
      d.outline,
    );
    flat(c, capsule(26, -10, 68, -4, 6), "#1f2740", d.outline);
  }
  if (d.hairStyle === "bun") {
    /* bun drawn behind */
  }
}

function hairFront(c: CanvasRenderingContext2D, d: Design, p: Pose, back: boolean) {
  const bounce = clamp(-p.lagY * 0.4, -8, 8);
  const sw = clamp(-p.lagX * 0.12, -12, 12);
  if (d.hairStyle === "long") {
    const pts: Pt[] = [
      [-50, -10],
      [-58 + sw, 60],
      [-52 + sw, 100],
      [52 + sw, 100],
      [58 + sw, 60],
      [50, -10],
    ];
    shaded(c, poly(pts), d.hair, d.hairShade, d.outline, [0, -10]);
  }
  if (d.hairStyle === "bun") flat(c, ellipse(0, -58 + bounce * 0.4, 18, 17), d.hair, d.outline);
  if (d.hairStyle === "spiky") spikes(c, d, 7, -Math.PI + 0.3, -0.3, 24, bounce);
  if (back) {
    shaded(c, ellipse(0, 0, 48, 50), d.hair, d.hairShade, d.outline, [8, -8]);
    if (d.hairStyle === "cap") {
      flat(c, ellipse(0, -14, 49, 36), "#2f3a55", d.outline);
      flat(c, capsule(-14, 6, 14, 6, 5), "#1f2740", d.outline, 4);
    }
    return;
  }
  const cap: PathFn = (cc, dx, dy) => {
    cc.moveTo(-47 + dx, 6 + dy);
    cc.arc(dx, dy, 49, Math.PI - 0.12, 0.12 + Math.PI * 2, false);
    cc.lineTo(46 + dx, 4 + dy);
    cc.lineTo(36 + dx, -14 + dy);
    cc.quadraticCurveTo(10 + dx, -26 + dy, -10 + dx, -20 + dy);
    cc.quadraticCurveTo(-30 + dx, -16 + dy, -38 + dx, -8 + dy);
    cc.lineTo(-44 + dx, 4 + dy);
    cc.closePath();
  };
  shaded(c, cap, d.hair, d.hairShade, d.outline, [8, -8]);
  if (d.hairStyle === "cap") {
    flat(c, ellipse(0, -14, 49, 36), "#2f3a55", d.outline);
    flat(c, capsule(-34, -4, 34, -4, 6), "#1f2740", d.outline);
  }
}

// ---------------- head ----------------
function drawHead(c: CanvasRenderingContext2D, d: Design, p: Pose, e: ExprParams) {
  const view = p.view;
  const moveBob = 0;
  c.save();
  c.translate(0, moveBob);
  const lidEff = e.lid + (1 - e.lid) * p.blink;
  const slope = e.browRot * 8;
  const mo = Math.max(p.mouth.open, e.open);
  const browCol = d.hair;

  if (view === "side") {
    hairSide(c, d, p, false);
    shaded(c, ellipse(0, 0, HEAD_RX, HEAD_RY), d.skin, d.skinShade, d.outline, [8, -8]);
    // nose
    flat(
      c,
      (cc, dx, dy) => {
        cc.moveTo(HEAD_RX - 3 + dx, 2 + dy);
        cc.quadraticCurveTo(HEAD_RX + 9 + dx, 8 + dy, HEAD_RX - 1 + dx, 13 + dy);
        cc.closePath();
      },
      d.skin,
      d.outline,
      3.5,
    );
    // ear
    flat(c, ellipse(-8, 6, 7, 10), d.skinShade, d.outline, 3.5);
    drawEye(c, d, 22, -4, 9.5, 11.5, lidEff, slope, p.eyeX, p.eyeY, e.pupil);
    drawBrow(c, d, 22 + 2, -23 + e.browY, 26, e.browRot, browCol);
    if (d.glasses) {
      c.beginPath();
      c.arc(22, -4, 16, 0, TAU);
      c.lineWidth = 3.4;
      c.strokeStyle = "#101018";
      c.stroke();
      line(c, [[6, -4], [-6, 0]], 3.4, "#101018");
    }
    drawMouth(c, d, 24, 22, 17, mo, p.mouth.wide, p.mouth.round, e.smile);
    hairSide(c, d, p, true);
    if (p.tear > 0) {
      const k = frac(p.t * 1.2);
      c.beginPath();
      c.ellipse(26, 10 + k * 22, 3.2, 5, 0, 0, TAU);
      c.fillStyle = "#6ec8ff";
      c.globalAlpha = 1 - k * 0.6;
      c.fill();
      c.globalAlpha = 1;
    }
    if (p.sweat > 0) {
      for (let i = 0; i < 2; i++) {
        const k = frac(p.t * 1.5 + i * 0.5);
        const sx = 8 + i * 22;
        const sy = -40 + k * 36;
        c.beginPath();
        c.moveTo(sx, sy - 8);
        c.quadraticCurveTo(sx + 6, sy + 2, sx, sy + 5);
        c.quadraticCurveTo(sx - 6, sy + 2, sx, sy - 8);
        c.fillStyle = "#7fd4ff";
        c.globalAlpha = p.sweat * (1 - k * 0.5);
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = d.outline;
        c.stroke();
        c.globalAlpha = 1;
      }
    }
  } else if (view === "front") {
    if (d.hairStyle === "long") hairFront(c, d, p, false);
    shaded(c, ellipse(-HEAD_RX, 6, 7, 10), d.skinShade, d.skinShade, d.outline, [0, 0], 3.5);
    shaded(c, ellipse(HEAD_RX, 6, 7, 10), d.skinShade, d.skinShade, d.outline, [0, 0], 3.5);
    shaded(c, ellipse(0, 0, HEAD_RX, HEAD_RY), d.skin, d.skinShade, d.outline, [7, -7]);
    if (d.hairStyle !== "long") hairFront(c, d, p, false);
    else {
      // fringe over long hair
      const cap: PathFn = (cc, dx, dy) => {
        cc.moveTo(-47 + dx, 6 + dy);
        cc.arc(dx, dy, 49, Math.PI - 0.12, 0.12 + Math.PI * 2, false);
        cc.lineTo(46 + dx, 4 + dy);
        cc.lineTo(36 + dx, -14 + dy);
        cc.quadraticCurveTo(10 + dx, -26 + dy, -10 + dx, -20 + dy);
        cc.quadraticCurveTo(-30 + dx, -16 + dy, -38 + dx, -8 + dy);
        cc.lineTo(-44 + dx, 4 + dy);
        cc.closePath();
      };
      shaded(c, cap, d.hair, d.hairShade, d.outline, [8, -8]);
    }
    const ex = 17;
    const ey = -2;
    drawEye(c, d, -ex, ey, 9.5, 11.5, lidEff, -slope, p.eyeX, p.eyeY, e.pupil);
    drawEye(c, d, ex, ey, 9.5, 11.5, lidEff, slope, p.eyeX, p.eyeY, e.pupil);
    drawBrow(c, d, -ex, -22 + e.browY, 24, -e.browRot, browCol);
    drawBrow(c, d, ex, -22 + e.browY, 24, e.browRot, browCol);
    if (d.glasses) {
      for (const sx of [-ex, ex]) {
        c.beginPath();
        c.arc(sx, ey, 15.5, 0, TAU);
        c.lineWidth = 3.4;
        c.strokeStyle = "#101018";
        c.stroke();
      }
      line(c, [[-ex + 15, ey], [ex - 15, ey]], 3.4, "#101018");
    }
    line(c, [[-2, 8], [0, 14], [3, 12]], 3.2, d.outline);
    drawMouth(c, d, 0, 26, 24, mo, p.mouth.wide, p.mouth.round, e.smile);
    if (p.tear > 0) {
      const k = frac(p.t * 1.2);
      c.beginPath();
      c.ellipse(-ex - 2, 10 + k * 22, 3.2, 5, 0, 0, TAU);
      c.fillStyle = "#6ec8ff";
      c.fill();
    }
  } else {
    // back
    if (d.hairStyle === "long") hairFront(c, d, p, true);
    shaded(c, ellipse(-HEAD_RX, 6, 7, 10), d.skinShade, d.skinShade, d.outline, [0, 0], 3.5);
    shaded(c, ellipse(HEAD_RX, 6, 7, 10), d.skinShade, d.skinShade, d.outline, [0, 0], 3.5);
    if (d.hairStyle !== "long") hairFront(c, d, p, true);
  }
  c.restore();
}

// ---------------- props ----------------
function drawProp(c: CanvasRenderingContext2D, d: Design, prop: Prop, hx: number, hy: number, ang: number, p: Pose) {
  c.save();
  c.translate(hx, hy);
  if (prop === "mic") {
    c.rotate(ang);
    flat(c, capsule(0, 4, 0, 34, 5), "#2a2a35", d.outline, 4);
    flat(c, ellipse(0, 40, 11, 12), "#9aa1b5", d.outline, 4);
    c.beginPath();
    c.arc(0, 40, 5, 0, TAU);
    c.fillStyle = "#4a4f63";
    c.fill();
  } else if (prop === "bamboo") {
    c.rotate(0.12 * 1 + Math.sin(p.t * 1.7) * 0.01);
    for (let i = 0; i < 3; i++) {
      const ox = (i - 1) * 12;
      const len = 250 - i * 30;
      flat(c, capsule(ox, 20, ox + i * 3, 20 - len, 8), "#7bc043", d.outline, 4);
      for (let n = 1; n < 5; n++) line(c, [[ox - 8, 20 - n * 50], [ox + 8, 20 - n * 50]], 3, "#2e5f1f");
    }
  } else if (prop === "suitcase") {
    const swing = clamp(p.lagX * 0.006, -0.5, 0.5) + Math.sin(p.phase * TAU) * 0.07 * p.moveW;
    c.rotate(swing);
    line(c, [[0, 0], [0, 26]], 5, d.outline);
    flat(c, (cc, dx, dy) => cc.roundRect(-34 + dx, 24 + dy, 68, 82, 10), "#8c2f39", d.outline, 5);
    c.beginPath();
    c.rect(-34, 56, 68, 8);
    c.fillStyle = "#e8b4bc";
    c.fill();
    flat(c, (cc, dx, dy) => cc.roundRect(-14 + dx, 16 + dy, 28, 12, 4), "#444", d.outline, 3);
    c.beginPath();
    c.arc(-20, 110, 6, 0, TAU);
    c.arc(20, 110, 6, 0, TAU);
    c.fillStyle = "#222";
    c.fill();
  } else if (prop === "phone") {
    c.rotate(ang * 0.2);
    flat(c, (cc, dx, dy) => cc.roundRect(-9 + dx, -34 + dy, 22, 40, 4), "#1b1f2b", d.outline, 3.5);
    c.beginPath();
    c.rect(-6, -30, 16, 30);
    c.fillStyle = "#9ee7ff";
    c.fill();
  } else if (prop === "icecream") {
    flat(c, poly([[-9, -2], [9, -2], [0, 36]]), "#e8b05f", d.outline, 3.5);
    flat(c, ellipse(0, -10, 13, 12), "#ff8fb8", d.outline, 3.5);
    flat(c, ellipse(1, -24, 10, 9), "#fff2c9", d.outline, 3.5);
  }
  c.restore();
}

// ---------------- arms ----------------
function armPoints(
  spec: ArmSpec,
  sx: number,
  sy: number,
  view: View,
  side: 1 | -1, // +1 near (screen right in front view), -1 far
  fallbackSh: number,
  fallbackEl: number,
): { elbow: Pt; hand: Pt; foreAng: number; style: HandStyle } {
  const style: HandStyle = spec?.h ?? "open";
  if (spec && "tx" in spec) {
    const tx = view === "side" ? spec.tx : spec.tx * side;
    const r = ik2(sx, sy, sx + tx, sy + spec.ty, UARM, FARM, (x, y) => y);
    const fa = Math.atan2(r.end[0] - r.joint[0], r.end[1] - r.joint[1]);
    return { elbow: r.joint, hand: r.end, foreAng: fa, style };
  }
  const sh = (spec && "sh" in spec ? spec.sh : fallbackSh) * DEG;
  const el = (spec && "el" in spec ? spec.el : fallbackEl) * DEG;
  if (view === "side") {
    const ex = sx + Math.sin(sh) * UARM;
    const ey = sy + Math.cos(sh) * UARM;
    const fa = sh + el;
    return { elbow: [ex, ey], hand: [ex + Math.sin(fa) * FARM, ey + Math.cos(fa) * FARM], foreAng: fa, style };
  }
  const ex = sx + side * Math.sin(sh) * UARM;
  const ey = sy + Math.cos(sh) * UARM;
  const fa = sh - el;
  return {
    elbow: [ex, ey],
    hand: [ex + side * Math.sin(fa) * FARM, ey + Math.cos(fa) * FARM],
    foreAng: fa,
    style,
  };
}

function drawArm(
  c: CanvasRenderingContext2D,
  d: Design,
  s: Pt,
  a: { elbow: Pt; hand: Pt; foreAng: number; style: HandStyle },
  far: boolean,
) {
  const sleeve = far ? d.topShade : d.topColor;
  const sleeveShade = far ? d.topShade : d.topShade;
  const skin = far ? d.skinShade : d.skin;
  const skinShade = d.skinShade;
  const longSleeve = d.sleeve === "long";
  // forearm
  if (longSleeve) shaded(c, capsule(a.elbow[0], a.elbow[1], a.hand[0], a.hand[1], 11), sleeve, sleeveShade, d.outline, [4, -4]);
  else shaded(c, capsule(a.elbow[0], a.elbow[1], a.hand[0], a.hand[1], 10), skin, skinShade, d.outline, [4, -4]);
  // upper arm (sleeve)
  shaded(c, capsule(s[0], s[1], a.elbow[0], a.elbow[1], 13), sleeve, sleeveShade, d.outline, [4, -4]);
  if (d.top === "suit") {
    // white cuff
    const dx = a.hand[0] - a.elbow[0];
    const dy = a.hand[1] - a.elbow[1];
    const L = Math.hypot(dx, dy) || 1;
    const cx = a.hand[0] - (dx / L) * 10;
    const cy = a.hand[1] - (dy / L) * 10;
    flat(c, capsule(cx, cy, cx + (dx / L) * 2, cy + (dy / L) * 2, 11.5), "#fafafa", d.outline, 3.5);
  }
  // hand: mitt (never any fingers to melt) + optional pointing finger
  if (a.style === "point") {
    const fx = Math.sin(a.foreAng);
    const fy = Math.cos(a.foreAng);
    flat(c, capsule(a.hand[0], a.hand[1], a.hand[0] + fx * 22, a.hand[1] + fy * 22, 4.6), skin, d.outline, 3.5);
  }
  shaded(c, ellipse(a.hand[0], a.hand[1], a.style === "fist" ? 11.5 : 11, a.style === "fist" ? 11.5 : 12), skin, skinShade, d.outline, [3, -3], 4);
  if (a.style === "open") {
    const fx = Math.sin(a.foreAng);
    const fy = Math.cos(a.foreAng);
    flat(c, capsule(a.hand[0] + fx * 4, a.hand[1] + fy * 4, a.hand[0] + fx * 11 + fy * 3, a.hand[1] + fy * 11 - fx * 3, 3.6), skin, d.outline, 3);
  }
}

// ---------------- legs ----------------
function drawLeg(
  c: CanvasRenderingContext2D,
  d: Design,
  hip: Pt,
  ankle: Pt,
  footAng: number,
  far: boolean,
  view: View,
  outward: number,
) {
  const r = ik2(hip[0], hip[1], ankle[0], ankle[1], THIGH, SHIN, view === "side" ? (x) => x : (x) => x * outward);
  const knee = r.joint;
  const an = r.end;
  const pants = far ? d.pantsShade : d.pants;
  shaded(c, capsule(hip[0], hip[1], knee[0], knee[1], 17), pants, d.pantsShade, d.outline, [5, -3]);
  shaded(c, capsule(knee[0], knee[1], an[0], an[1], 13.5), pants, d.pantsShade, d.outline, [4, -3]);
  const shoe = far ? d.shoeShade : d.shoes;
  if (view === "side") {
    const rot = (x: number, y: number): Pt => {
      const cs = Math.cos(-footAng);
      const sn = Math.sin(-footAng);
      return [an[0] + x * cs - y * sn, an[1] + x * sn + y * cs];
    };
    const heel = rot(-9, 7);
    const toe = rot(25, 7);
    shaded(c, capsule(heel[0], heel[1], toe[0], toe[1], 9.5), shoe, d.shoeShade, d.outline, [3, -3], 4.5);
  } else {
    shaded(c, capsule(an[0] - 8 * outward * 0, an[1] + 6, an[0] + 15 * outward, an[1] + 7, 9.5), shoe, d.shoeShade, d.outline, [3, -3], 4.5);
  }
}

// ---------------- main draw ----------------
export function drawActor(c: CanvasRenderingContext2D, d: Design, p: Pose) {
  const sc = p.scale * d.height;
  const e = exprMix(p.exprA, p.exprB, p.exprK);
  const gp = GAITS[p.gait];
  const view = p.view;
  const side = view === "side";
  const t = p.t;
  const seed = d.seed;
  const mw = p.moveW;
  const breath = Math.sin((t / 3.6) * TAU + seed);

  // contact shadow (flat)
  if (p.shadow) {
    c.save();
    c.translate(p.x, p.y);
    c.scale(sc, sc);
    const lift = Math.max(0, p.y);
    void lift;
    c.beginPath();
    c.ellipse(0, 2, 58 - p.tuck * 0.2, 11, 0, 0, TAU);
    c.fillStyle = "rgba(20,12,40,0.28)";
    c.fill();
    c.restore();
  }

  c.save();
  c.translate(p.x, p.y);
  c.scale(sc * p.facing * (1 + p.squash), sc * (1 - p.squash));
  c.lineCap = "round";
  c.lineJoin = "round";

  // ----- pelvis -----
  const sway = Math.sin(t * 0.5 + seed) * 4 * (1 - mw);
  const phN = frac(p.phase);
  const phF = frac(p.phase + 0.5);
  const bobUp = (() => {
    if (p.gait === "run") return gp.bob * (0.5 + 0.5 * Math.cos(TAU * 2 * (phN - 0.43)));
    return gp.bob * (0.5 - 0.5 * Math.cos(TAU * 2 * phN));
  })();
  const idleY = -(STAND - 5 - p.crouch + breath * 0.7);
  const gaitY = -(STAND - gp.drop + bobUp - p.crouch * 0.5);
  let pelY = lerp(idleY, gaitY, mw);
  let pelX = lerp(sway, Math.sin(TAU * phN) * gp.sway * 0.5, mw);
  pelY = lerp(pelY, -78, p.kneel);
  if (!side) pelX = sway * 0.5;
  const pel: Pt = [pelX, pelY];

  // ----- feet targets -----
  const footTarget = (k: number): { ax: number; ay: number; ang: number } => {
    const ph = k === 0 ? phN : phF;
    const idleX = side ? (k === 0 ? 11 : -13) : k === 0 ? 21 : -21;
    let ax = pelX + idleX;
    let ay = -ANK;
    let ang = 0;
    if (side && mw > 0.001) {
      let gx: number;
      let gy = 0;
      let ga: number;
      if (ph < gp.duty) {
        const u = ph / gp.duty;
        gx = gp.S / 2 - gp.S * u;
        ga = lerp(0.35, -0.45, u);
      } else {
        const u = (ph - gp.duty) / (1 - gp.duty);
        const eu = u * u * (3 - 2 * u);
        gx = -gp.S / 2 + gp.S * eu;
        gy = gp.lift * Math.sin(Math.PI * u);
        ga = lerp(-0.45, 0.35, u);
      }
      ax = lerp(ax, pelX + gx, mw);
      ay = lerp(ay, -ANK - gy, mw);
      ang = lerp(0, ga, mw);
    }
    if (side && p.kneel > 0) {
      ax = lerp(ax, k === 0 ? -54 : -62, p.kneel);
      ay = lerp(ay, -12, p.kneel);
      ang = lerp(ang, -1.2, p.kneel);
    }
    ay -= p.tuck * (k === 0 ? 1 : 0.8);
    return { ax, ay, ang };
  };
  const fN = footTarget(0);
  const fF = footTarget(1);

  // ----- spine, head -----
  const leanDeg = p.lean + gp.lean * mw * (p.gait === "run" ? 1 : 0.9);
  const lean = side ? leanDeg * DEG : 0;
  const spine: Pt = [Math.sin(lean), -Math.cos(lean)];
  const shY = breath * 0.9;
  const sho: Pt = [pel[0] + spine[0] * TORSO, pel[1] + spine[1] * TORSO - shY];
  const headRot = (p.headTilt + (side ? leanDeg * 0.25 : 0)) * DEG;
  const neck: Pt = [sho[0] + spine[0] * NECK, sho[1] + spine[1] * NECK];
  const headC: Pt = [neck[0] + Math.sin(headRot) * 48, neck[1] - Math.cos(headRot) * 48];

  // trailing secondary motion: back scarf
  const drawScarfBack = () => {
    if (!d.scarf || !side) return;
    const pts: Pt[] = [[neck[0] - 4, neck[1] + 6]];
    for (let i = 1; i <= 5; i++) {
      const sw = Math.sin(t * 5 - i * 0.9 + seed) * (4 + mw * 5) * i * 0.35;
      const trail = clamp(-p.lagX * 0.1, -22, 22) * i * 0.4 - i * (7 + mw * 4);
      pts.push([neck[0] - 4 + trail - (side ? 0 : 0), neck[1] + 6 + i * 17 + sw - mw * i * 3]);
    }
    line(c, pts, 17, d.outline);
    line(c, pts, 10, d.scarf);
  };

  // ----- hips + legs -----
  const hipN: Pt = side ? [pel[0] + 1, pel[1]] : [pel[0] + 17, pel[1]];
  const hipF: Pt = side ? [pel[0] - 1, pel[1]] : [pel[0] - 17, pel[1]];
  // ----- arms -----
  const shN: Pt = side ? [sho[0] + 1, sho[1] + 2] : [sho[0] + 43, sho[1] + 4];
  const shF: Pt = side ? [sho[0] - 1, sho[1] + 2] : [sho[0] - 43, sho[1] + 4];
  const swingN = -gp.armA * Math.cos(TAU * phN) * mw;
  const swingF = gp.armA * Math.cos(TAU * phN) * mw;
  const idleSh = 4 + breath * 1.6;
  const frontSh = view === "side" ? 0 : 6;
  const autoShN = lerp(idleSh + frontSh, swingN + gp.armA * 0.2, mw);
  const autoShF = lerp(idleSh * 0.8 + frontSh, swingF + gp.armA * 0.2, mw);
  const autoElN = lerp(10 + breath, gp.armEl * (0.7 + 0.3 * Math.max(0, Math.cos(TAU * phN))) , mw);
  const autoElF = lerp(8, gp.armEl * (0.7 + 0.3 * Math.max(0, -Math.cos(TAU * phN))), mw);
  const aN = armPoints(p.armN, shN[0], shN[1], view, 1, autoShN, autoElN);
  const aF = armPoints(p.armF, shF[0], shF[1], view, -1, autoShF, autoElF);

  // far arm/leg first
  if (side) drawScarfBack();
  if (side && d.hairStyle === "long") {
    /* long hair behind head is drawn in head */
  }
  drawLeg(c, d, hipF, [fF.ax, fF.ay], fF.ang, true, view, -1);
  drawLeg(c, d, hipN, [fN.ax, fN.ay], fN.ang, false, view, 1);
  drawArm(c, d, shF, aF, true);
  if (p.propF) drawProp(c, d, p.propF, aF.hand[0], aF.hand[1], aF.foreAng, p);

  // ----- torso -----
  const A: Pt = [pel[0], pel[1] + 6];
  const B: Pt = [sho[0] - spine[0] * 12, sho[1] - spine[1] * 12 + 4];
  const tw = 30 + breath * 0.6;
  if (side) {
    // kurti flare (secondary motion) drawn behind torso
    if (d.top === "kurti") {
      const fl = clamp(-p.lagX * 0.12, -16, 16) + Math.sin(TAU * phN * 2) * 3 * mw;
      const skirt: Pt[] = [
        [pel[0] - 26, pel[1] - 10],
        [pel[0] + 26, pel[1] - 10],
        [pel[0] + 38 + fl * 0.6, pel[1] + 74],
        [pel[0] - 38 + fl, pel[1] + 74],
      ];
      shaded(c, poly(skirt), d.topColor, d.topShade, d.outline, [9, -2]);
      line(c, [[skirt[3][0] + 3, skirt[3][1] - 8], [skirt[2][0] - 3, skirt[2][1] - 8]], 4, d.accent);
    }
    shaded(c, capsule(A[0], A[1], B[0], B[1], tw), d.topColor, d.topShade, d.outline, [8, -3]);
    // details
    if (d.top === "hoodie") {
      // pocket + hem + hood bump at neck
      c.beginPath();
      c.moveTo(pel[0] - 6, pel[1] - 4);
      c.quadraticCurveTo(pel[0] + 14, pel[1] - 20, pel[0] + 26, pel[1] - 2);
      c.lineWidth = 3.5;
      c.strokeStyle = d.outline;
      c.stroke();
      flat(c, capsule(B[0] - 2, B[1] + 2, B[0] - 10, B[1] - 6, 11), d.topShade, d.outline, 4);
      line(c, [[sho[0] + 14, sho[1] - 2], [sho[0] + 16, sho[1] + 30]], 3.5, d.accent);
    }
    if (d.top === "suit") {
      line(c, [[sho[0] + 8, sho[1] - 4], [pel[0] + 20, pel[1] - 10]], 3.5, d.outline);
      flat(c, poly([[sho[0] + 9, sho[1] - 6], [sho[0] + 24, sho[1] + 10], [sho[0] + 12, sho[1] + 22]]), "#fafafa", d.outline, 3.5);
      const flap = clamp(-p.lagX * 0.05, -8, 8);
      flat(c, poly([[sho[0] + 16, sho[1] + 8], [sho[0] + 24 + flap, sho[1] + 54], [sho[0] + 14 + flap, sho[1] + 62], [sho[0] + 8, sho[1] + 30]]), d.accent, d.outline, 3.5);
    }
    if (d.top === "kurti") {
      line(c, [[sho[0] + 12, sho[1] - 2], [sho[0] + 14, sho[1] + 24]], 4, d.accent);
    }
    // neck
    flat(c, capsule(neck[0] - 1, neck[1] + 6, headC[0] - 2, headC[1] + 30, 9), d.skin, d.outline, 4);
  } else {
    const pyy = pel[1];
    const syy = sho[1];
    const path: PathFn = (cc, dx, dy) => {
      cc.moveTo(pel[0] - 34 + dx, pyy + 20 + dy);
      cc.lineTo(pel[0] + 34 + dx, pyy + 20 + dy);
      cc.quadraticCurveTo(pel[0] + 46 + dx, pyy - 30 + dy, pel[0] + 44 + dx, syy + 8 + dy);
      cc.quadraticCurveTo(pel[0] + dx, syy - 16 + dy, pel[0] - 44 + dx, syy + 8 + dy);
      cc.quadraticCurveTo(pel[0] - 46 + dx, pyy - 30 + dy, pel[0] - 34 + dx, pyy + 20 + dy);
      cc.closePath();
    };
    if (d.top === "kurti") {
      const skirt: Pt[] = [
        [pel[0] - 34, pyy],
        [pel[0] + 34, pyy],
        [pel[0] + 46, pyy + 76],
        [pel[0] - 46, pyy + 76],
      ];
      shaded(c, poly(skirt), d.topColor, d.topShade, d.outline, [10, -2]);
    }
    shaded(c, path, d.topColor, d.topShade, d.outline, [9, -3]);
    flat(c, capsule(neck[0], neck[1] + 8, neck[0], neck[1] - 4, 10), d.skin, d.outline, 4);
    if (view === "front") {
      if (d.top === "hoodie") {
        line(c, [[sho[0] - 12, sho[1] + 6], [sho[0] - 14, sho[1] + 36]], 3.5, d.accent);
        line(c, [[sho[0] + 12, sho[1] + 6], [sho[0] + 14, sho[1] + 36]], 3.5, d.accent);
        flat(c, (cc, dx, dy) => cc.roundRect(pel[0] - 26 + dx, pyy - 18 + dy, 52, 22, 8), d.topShade, d.outline, 3.5);
      }
      if (d.top === "suit") {
        flat(c, poly([[sho[0] - 14, sho[1] - 6], [sho[0] + 14, sho[1] - 6], [sho[0], sho[1] + 44]]), "#fafafa", d.outline, 3.5);
        flat(c, poly([[sho[0] - 6, sho[1] + 2], [sho[0] + 6, sho[1] + 2], [sho[0] + 9, sho[1] + 50], [sho[0], sho[1] + 62], [sho[0] - 9, sho[1] + 50]]), d.accent, d.outline, 3.5);
        line(c, [[sho[0] - 14, sho[1] - 6], [sho[0] - 30, pyy - 20]], 3.5, d.outline);
        line(c, [[sho[0] + 14, sho[1] - 6], [sho[0] + 30, pyy - 20]], 3.5, d.outline);
      }
      if (d.top === "kurti") {
        flat(c, ellipse(sho[0], sho[1] + 2, 16, 10), d.skin, d.outline, 3.5);
        line(c, [[sho[0] - 20, sho[1] + 22], [sho[0] + 20, sho[1] + 22]], 4, d.accent);
      }
      if (d.scarf) {
        line(c, [[sho[0] - 40, sho[1] + 4], [sho[0] - 6, sho[1] + 24], [sho[0] + 38, sho[1] + 4]], 20, d.outline);
        line(c, [[sho[0] - 40, sho[1] + 4], [sho[0] - 6, sho[1] + 24], [sho[0] + 38, sho[1] + 4]], 13, d.scarf);
      }
    }
  }
  if (side && d.scarf) {
    // front part of the dupatta, over the shoulder
    line(c, [[sho[0] - 8, sho[1] + 2], [sho[0] + 12, sho[1] + 14], [sho[0] + 10, sho[1] + 46]], 17, d.outline);
    line(c, [[sho[0] - 8, sho[1] + 2], [sho[0] + 12, sho[1] + 14], [sho[0] + 10, sho[1] + 46]], 10, d.scarf);
  }

  // ----- head -----
  c.save();
  c.translate(headC[0], headC[1]);
  c.rotate(headRot + Math.max(0, p.mouth.open) * 0.012);
  drawHead(c, d, p, e);
  c.restore();

  // near arm last
  drawArm(c, d, shN, aN, false);
  if (p.propN) drawProp(c, d, p.propN, aN.hand[0], aN.hand[1], aN.foreAng, p);
  c.restore();
}

/** Estimated eye position etc. is not needed outside – keep API small. */
export const SPEAK_BODY = { STAND, TORSO };
