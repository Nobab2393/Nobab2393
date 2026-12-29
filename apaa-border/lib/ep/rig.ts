// Jointed 2D cel-shaded puppet: IK legs/arms, turnable head, face acting, outfits.
import { Face, NEUTRAL, Vis } from "./face";
import { Ctx, OL, TAU, V2, capsulePath, cel, clamp, ellipsePath, frac, hash, ik, lerp, lineStroke, mixColor, rgba, rrPath } from "./util";
import { drawProp, HeldProp } from "./props";

export type HandShape = "open" | "fist" | "point" | "grip" | "relax" | "thumb" | "palm";
export type HairStyle = "quiff" | "bob" | "spiky" | "cap" | "bald" | "bun" | "wrap";
export type Outfit = "jacket" | "saree" | "panjabi" | "shirt" | "lungi" | "gown";

export interface CharDef {
  id: string;
  name: string;
  skin: string;
  skinSh: string;
  hair: string;
  hairSh: string;
  top: string;
  topSh: string;
  trim: string;
  under: string; // tee / blouse / inner colour
  bottom: string;
  bottomSh: string;
  shoe: string;
  scale: number;
  headS: number;
  hairStyle: HairStyle;
  capColor?: string;
  outfit: Outfit;
  glasses?: "shades" | "round";
  stache?: boolean;
  stubble?: boolean;
  lash?: boolean;
  headband?: string;
  sleeve: "long" | "short";
  sw: number; // shoulder half width
  ww: number; // waist half width
  hw: number; // hip half width
  legR: number;
  armR: number;
  seed: number;
  smirkSide: number; // which side the smirk leads (habit)
  browAsym: number; // one brow habitually higher
}

export interface Foot {
  x: number;
  y: number; // 0 on the ground, negative = lifted
  r: number; // foot angle
}

export interface Pose {
  x: number;
  y: number;
  face: 1 | -1;
  yaw: number; // 0 front .. 1 profile (facing direction)
  back: boolean;
  air: number; // height above ground (jumps)
  px: number;
  py: number;
  lean: number;
  chest: number;
  fA: Foot;
  fB: Foot;
  hA: V2; // hand target relative to shoulder
  hB: V2;
  shA: HandShape;
  shB: HandShape;
  wristA: number;
  wristB: number;
  bendA: number;
  bendB: number;
  aFront: boolean;
  headTurn: number;
  headTilt: number;
  headNod: number;
  squash: number;
  rot: number;
  cloth: number; // hem / scarf flutter
  glasses: number; // 0 on eyes .. 1 lowered on nose
  held: HeldProp[];
  sit: boolean;
  shadow: number;
}

export interface Wear {
  headBand?: boolean;
  castArm?: "A" | "B";
  castLeg?: "A" | "B";
  sling?: boolean;
  bruise?: boolean;
  plaster?: boolean;
  mask?: boolean;
}

export interface Env {
  light: V2; // world vector pointing TOWARDS the light
  t: number;
  wind: number; // +1 blows right, -1 blows left
  tint?: { c: string; a: number };
  low?: boolean; // low detail (extras)
  groundY?: number;
}

export const K = { thigh: 64, shin: 62, upper: 50, fore: 46 };
export const REST_PELVIS = -141;

export function basePose(o: Partial<Pose> = {}): Pose {
  return {
    x: 0, y: 0, face: 1, yaw: 0, back: false, air: 0, px: 0, py: 0, lean: 0, chest: 0,
    fA: { x: -14, y: 0, r: 0 }, fB: { x: 14, y: 0, r: 0 },
    hA: { x: -3, y: 93 }, hB: { x: 3, y: 93 }, shA: "relax", shB: "relax", wristA: 0, wristB: 0,
    bendA: 1, bendB: -1, aFront: true, headTurn: 0, headTilt: 0, headNod: 0, squash: 1, rot: 0,
    cloth: 0, glasses: 0, held: [], sit: false, shadow: 1, ...o,
  };
}

export interface Joints {
  pelvis: V2; waist: V2; neck: V2; head: V2; headAng: number;
  sA: V2; sB: V2; eA: V2; eB: V2; wA: V2; wB: V2;
  hipA: V2; hipB: V2; kA: V2; kB: V2; aA: V2; aB: V2;
  armAngA: number; armAngB: number; cs: number; bodyAng: number; torsoAng: number;
}

function rot(a: number, x: number, y: number): V2 {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: x * c - y * s, y: x * s + y * c };
}

export function solve(def: CharDef, p: Pose, t: number): Joints {
  const bodyAng = p.back ? Math.PI : p.yaw * (Math.PI / 2) * 0.93;
  const cs = Math.cos(bodyAng);
  const ac = Math.abs(cs);
  const breath = Math.sin(t * TAU * 0.27 + def.seed * 3) * 1.1;
  const pelvis = { x: p.px, y: REST_PELVIS + p.py };
  const hipW = def.hw * (0.3 + 0.7 * ac);
  const hipA = { x: pelvis.x - hipW * Math.sign(cs || 1), y: pelvis.y + 5 };
  const hipB = { x: pelvis.x + hipW * Math.sign(cs || 1), y: pelvis.y + 5 };
  const w = rot(p.lean, 0, -40);
  const waist = { x: pelvis.x + w.x, y: pelvis.y + w.y };
  const ta = p.lean + p.chest;
  const n = rot(ta, 0, -52 - breath * 0.6);
  const neck = { x: waist.x + n.x, y: waist.y + n.y };
  const sw = def.sw * cs;
  const sa = rot(ta, -sw, 9 - breath * 0.5);
  const sb = rot(ta, sw, 9 - breath * 0.5);
  const sA = { x: neck.x + sa.x, y: neck.y + sa.y };
  const sB = { x: neck.x + sb.x, y: neck.y + sb.y };
  const headAng = ta + p.headTilt;
  const hh = rot(headAng, 0, -(9 + 43 * def.headS));
  const head = { x: neck.x + hh.x, y: neck.y + hh.y };
  const kd = -1;
  const mir = p.back ? -1 : 1;
  const ankA = { x: p.fA.x * mir, y: p.fA.y - 11 };
  const ankB = { x: p.fB.x * mir, y: p.fB.y - 11 };
  const lA = ik(hipA.x, hipA.y, ankA.x, ankA.y, K.thigh, K.shin, kd);
  const lB = ik(hipB.x, hipB.y, ankB.x, ankB.y, K.thigh, K.shin, kd);
  const aA = ik(sA.x, sA.y, sA.x + p.hA.x * mir, sA.y + p.hA.y, K.upper, K.fore, p.bendA * mir);
  const aB = ik(sB.x, sB.y, sB.x + p.hB.x * mir, sB.y + p.hB.y, K.upper, K.fore, p.bendB * mir);
  return {
    pelvis, waist, neck, head, headAng, sA, sB,
    eA: { x: aA.kx, y: aA.ky }, eB: { x: aB.kx, y: aB.ky }, wA: { x: aA.ex, y: aA.ey }, wB: { x: aB.ex, y: aB.ey },
    hipA, hipB, kA: { x: lA.kx, y: lA.ky }, kB: { x: lB.kx, y: lB.ky }, aA: { x: lA.ex, y: lA.ey }, aB: { x: lB.ex, y: lB.ey },
    armAngA: Math.atan2(aA.ey - aA.ky, aA.ex - aA.kx), armAngB: Math.atan2(aB.ey - aB.ky, aB.ex - aB.kx),
    cs, bodyAng, torsoAng: ta,
  };
}

/** world position helper (ignores whole-body rot) for effects / contact points */
export function toWorld(def: CharDef, p: Pose, v: V2): V2 {
  const S = def.scale;
  const sx = 1 + (1 - p.squash) * 0.5;
  return { x: p.x + p.face * S * sx * v.x, y: p.y - p.air + S * p.squash * v.y };
}

// ------------------------------------------------------------------
// ground shadow + contact shadows
// ------------------------------------------------------------------
export function groundShadow(ctx: Ctx, def: CharDef, p: Pose, env: Env, j: Joints) {
  if (p.shadow <= 0) return;
  const S = def.scale;
  const L = env.light;
  const elong = clamp(-L.x / (-L.y + 0.25), -2.2, 2.2);
  const lift = clamp(p.air / 260);
  const wide = Math.abs(p.rot) > 0.7 ? 1.9 : 1;
  const gy = (env.groundY ?? p.y);
  ctx.save();
  ctx.translate(p.x, gy);
  // cast shadow: stretched away from the light, shrinks/lightens as the body rises
  ctx.fillStyle = `rgba(26,16,36,${0.26 * (1 - lift * 0.7) * p.shadow})`;
  ctx.beginPath();
  ctx.ellipse(elong * 46 * S * (1 + (1 - lift) * 0.3), 2 * S, (44 + Math.abs(elong) * 34) * S * (1 - lift * 0.4) * wide, 9 * S * (1 - lift * 0.3), 0, 0, TAU);
  ctx.fill();
  // contact shadows follow each foot and fade as it lifts
  for (const [f, jj] of [[p.fA, j.aA], [p.fB, j.aB]] as Array<[Foot, V2]>) {
    const lifted = clamp(-f.y / 22) + lift;
    const a = 0.5 * (1 - clamp(lifted)) * p.shadow;
    if (a <= 0.01) continue;
    ctx.fillStyle = `rgba(26,16,36,${a})`;
    ctx.beginPath();
    ctx.ellipse(p.face * S * (jj.x + 8) + (0), 2 * S, 21 * S, 5.5 * S, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------
// MAIN DRAW
// ------------------------------------------------------------------
export function drawActor(
  ctx: Ctx,
  def: CharDef,
  p: Pose,
  face: Face,
  blink: number,
  vis: Vis | null,
  wear: Wear,
  env: Env
) {
  const t = env.t;
  const S = def.scale;
  const j = solve(def, p, t);
  const T = (c: string) => (env.tint ? mixColor(c, env.tint.c, env.tint.a) : c);
  const L = env.light;
  const low = !!env.low;
  groundShadow(ctx, def, p, env, j);

  const sx = 1 + (1 - p.squash) * 0.5;
  ctx.save();
  ctx.translate(p.x, p.y - p.air);
  ctx.scale(p.face * S * sx, S * p.squash);
  if (p.rot) {
    ctx.translate(0, REST_PELVIS);
    ctx.rotate(p.rot);
    ctx.translate(0, -REST_PELVIS);
  }
  const ac = Math.abs(j.cs);
  const front = ac > 0.6 && !p.back;
  const skin = T(def.skin);
  const skinSh = T(def.skinSh);
  const top = T(def.top);
  const topSh = T(def.topSh);
  const bot = T(def.bottom);
  const botSh = T(def.bottomSh);
  const trim = T(def.trim);
  const under = T(def.under);
  const long = def.outfit === "saree" || def.outfit === "lungi";
  const lw = low ? 3.4 : 3;

  // ---------- legs ----------
  const drawLeg = (hip: V2, knee: V2, ank: V2, f: Foot, side: "A" | "B") => {
    const r1 = def.legR * (long ? 1.55 : 1);
    const r2 = def.legR * 0.8 * (long ? 1.5 : 1);
    const cast = wear.castLeg === side;
    // shoe first (under trousers)
    const len = lerp(25, 42, j.bodyAng / (Math.PI * 0.47) > 1 ? 1 : clamp(j.bodyAng / (Math.PI * 0.47)));
    ctx.save();
    ctx.translate(ank.x, ank.y);
    ctx.rotate(f.r);
    const fx = len * 0.26 * (p.back ? -0.2 : 1);
    cel(ctx, (ox, oy) => ellipsePath(ctx, fx + ox, 7 + oy, len * 0.5, 8.6), T(def.shoe), mixColor(T(def.shoe), "#000000", 0.35), lw, L, 4);
    ctx.fillStyle = T("#f3efe6");
    ctx.beginPath();
    ctx.ellipse(fx, 13.2, len * 0.46, 2.4, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    const legCol = def.outfit === "saree" ? bot : bot;
    cel(ctx, (ox, oy) => capsulePath(ctx, hip.x + ox, hip.y + oy, knee.x + ox, knee.y + oy, r1, r2 + 1), legCol, botSh, lw, L, 5);
    cel(ctx, (ox, oy) => capsulePath(ctx, knee.x + ox, knee.y + oy, ank.x + ox, ank.y + oy, r2 + 1, r2 - 1), legCol, botSh, lw, L, 5);
    if (long) {
      // hem band
      const a = { x: lerp(knee.x, ank.x, 0.72), y: lerp(knee.y, ank.y, 0.72) };
      const b = { x: lerp(knee.x, ank.x, 0.9), y: lerp(knee.y, ank.y, 0.9) };
      const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      const nx = Math.cos(ang);
      const ny = Math.sin(ang);
      ctx.beginPath();
      ctx.moveTo(a.x + nx * r2 * 0.99, a.y + ny * r2 * 0.99);
      ctx.lineTo(b.x + nx * r2 * 0.93, b.y + ny * r2 * 0.93);
      ctx.lineTo(b.x - nx * r2 * 0.93, b.y - ny * r2 * 0.93);
      ctx.lineTo(a.x - nx * r2 * 0.99, a.y - ny * r2 * 0.99);
      ctx.closePath();
      ctx.fillStyle = trim;
      ctx.fill();
    }
    if (cast) {
      cel(ctx, (ox, oy) => capsulePath(ctx, lerp(knee.x, ank.x, 0.1) + ox, lerp(knee.y, ank.y, 0.1) + oy, lerp(knee.x, ank.x, 0.8) + ox, lerp(knee.y, ank.y, 0.8) + oy, r2 + 5, r2 + 4), T("#f4f1ea"), T("#c9c4b8"), lw, L, 4);
      lineStroke(ctx, [lerp(knee.x, ank.x, 0.3) - 5, lerp(knee.y, ank.y, 0.3), lerp(knee.x, ank.x, 0.4) + 5, lerp(knee.y, ank.y, 0.45)], "#4a6fd0", 2);
    }
  };
  if (p.sit) {
    drawLeg(j.hipA, j.kA, j.aA, p.fA, "A");
    drawLeg(j.hipB, j.kB, j.aB, p.fB, "B");
  } else {
    // far leg first: the one with smaller x in profile
    const aFirst = j.aA.x - j.aB.x < 0 || front;
    if (aFirst) {
      drawLeg(j.hipB, j.kB, j.aB, p.fB, "B");
      drawLeg(j.hipA, j.kA, j.aA, p.fA, "A");
    } else {
      drawLeg(j.hipA, j.kA, j.aA, p.fA, "A");
      drawLeg(j.hipB, j.kB, j.aB, p.fB, "B");
    }
  }

  // ---------- arms ----------
  const sleeveCol = def.sleeve === "long" ? top : skin;
  const drawArm = (s: V2, e: V2, w: V2, ang: number, shape: HandShape, wrist: number, side: "A" | "B") => {
    const r = def.armR;
    const sleeve = def.sleeve === "long";
    const upCol = def.outfit === "saree" ? under : top;
    const upSh = def.outfit === "saree" ? mixColor(under, "#000000", 0.28) : topSh;
    cel(ctx, (ox, oy) => capsulePath(ctx, s.x + ox, s.y + oy, e.x + ox, e.y + oy, r + 1.5, r), upCol, upSh, lw, L, 4);
    const fcol = sleeve ? top : skin;
    const fsh = sleeve ? topSh : skinSh;
    cel(ctx, (ox, oy) => capsulePath(ctx, e.x + ox, e.y + oy, w.x + ox, w.y + oy, r, r * 0.82), fcol, fsh, lw, L, 4);
    if (sleeve) {
      const a = { x: lerp(e.x, w.x, 0.8), y: lerp(e.y, w.y, 0.8) };
      ctx.beginPath();
      capsulePath(ctx, a.x, a.y, w.x, w.y, r * 0.86, r * 0.84);
      ctx.fillStyle = trim;
      ctx.fill();
    }
    if (wear.castArm === side) {
      cel(ctx, (ox, oy) => capsulePath(ctx, lerp(e.x, w.x, 0.15) + ox, lerp(e.y, w.y, 0.15) + oy, lerp(e.x, w.x, 0.95) + ox, lerp(e.y, w.y, 0.95) + oy, r + 5, r + 4), T("#f4f1ea"), T("#c9c4b8"), lw, L, 4);
      lineStroke(ctx, [lerp(e.x, w.x, 0.4) - 3, lerp(e.y, w.y, 0.4) - 4, lerp(e.x, w.x, 0.5) + 3, lerp(e.y, w.y, 0.55) + 3], "#4a6fd0", 2);
    }
    const thumbSide = side === "B" && j.cs > 0.4 && !p.back ? 1 : -1;
    drawHand(ctx, w.x, w.y, ang + wrist, shape, thumbSide, skin, skinSh, L, low);
  };
  const heldFor = (side: "A" | "B") => p.held.filter((h) => h.hand === side);
  const drawHeld = (side: "A" | "B", w: V2) => {
    for (const h of heldFor(side)) drawProp(ctx, h, w.x, w.y, def, env, T);
  };
  const aFront = p.aFront || ac > 0.7;
  const armA = () => {
    drawArm(j.sA, j.eA, j.wA, j.armAngA, p.shA, p.wristA, "A");
    drawHeld("A", j.wA);
  };
  if (!aFront) armA();

  // ---------- tunic / long clothes under torso ----------
  const rotTorso = j.torsoAng;
  if (def.outfit === "panjabi" || def.outfit === "gown") {
    const hemY = j.pelvis.y + (def.outfit === "panjabi" ? 46 : 34);
    const fl = p.cloth * 8;
    cel(
      ctx,
      (ox, oy) => {
        ctx.moveTo(j.pelvis.x - def.hw - 4 + ox, j.pelvis.y - 12 + oy);
        ctx.lineTo(j.pelvis.x + def.hw + 4 + ox, j.pelvis.y - 12 + oy);
        ctx.quadraticCurveTo(j.pelvis.x + def.hw + 15 + fl * 0.6 + ox, hemY - 20 + oy, j.pelvis.x + def.hw + 14 + fl + ox, hemY + oy);
        ctx.quadraticCurveTo(j.pelvis.x + fl + ox, hemY + 7 + oy, j.pelvis.x - def.hw - 14 + fl + ox, hemY + oy);
        ctx.quadraticCurveTo(j.pelvis.x - def.hw - 15 + fl * 0.6 + ox, hemY - 20 + oy, j.pelvis.x - def.hw - 4 + ox, j.pelvis.y - 12 + oy);
        ctx.closePath();
      },
      top, topSh, lw, L, 8
    );
    ctx.beginPath();
    ctx.moveTo(j.pelvis.x - def.hw - 14 + fl, hemY - 2);
    ctx.quadraticCurveTo(j.pelvis.x + fl, hemY + 5, j.pelvis.x + def.hw + 14 + fl, hemY - 2);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  if (long) {
    // drape between the legs (saree / lungi)
    const mx = (j.kA.x + j.kB.x) / 2;
    const my = (j.kA.y + j.kB.y) / 2;
    cel(
      ctx,
      (ox, oy) => {
        ctx.moveTo(j.hipA.x - 4 + ox, j.hipA.y - 6 + oy);
        ctx.lineTo(j.hipB.x + 4 + ox, j.hipB.y - 6 + oy);
        ctx.lineTo(j.kB.x + def.legR * 0.9 + ox, j.kB.y + 6 + oy);
        ctx.quadraticCurveTo(mx + ox, my + 16 + p.cloth * 3 + oy, j.kA.x - def.legR * 0.9 + ox, j.kA.y + 6 + oy);
        ctx.closePath();
      },
      bot, botSh, lw, L, 6, null
    );
  }

  // ---------- torso ----------
  const tw = 0.5 + 0.5 * ac;
  const sA2 = { x: j.neck.x - (def.sw * tw + 3) * Math.cos(rotTorso), y: j.neck.y - (def.sw * tw + 3) * Math.sin(rotTorso) + 8 };
  const sB2 = { x: j.neck.x + (def.sw * tw + 3) * Math.cos(rotTorso), y: j.neck.y + (def.sw * tw + 3) * Math.sin(rotTorso) + 8 };
  const wl = { x: j.waist.x - def.ww * tw, y: j.waist.y };
  const wr = { x: j.waist.x + def.ww * tw, y: j.waist.y };
  const hl = { x: j.pelvis.x - (def.hw + 4) * (0.6 + 0.4 * ac), y: j.pelvis.y + 8 };
  const hr = { x: j.pelvis.x + (def.hw + 4) * (0.6 + 0.4 * ac), y: j.pelvis.y + 8 };
  const torsoBuild = (ox: number, oy: number) => {
    ctx.moveTo(hl.x + ox, hl.y + oy);
    ctx.lineTo(wl.x + ox, wl.y + oy);
    ctx.quadraticCurveTo(wl.x - 3 + ox, (wl.y + sA2.y) / 2 + oy, sA2.x + ox, sA2.y + oy);
    ctx.quadraticCurveTo((sA2.x + j.neck.x) / 2 + ox, sA2.y - 8 + oy, j.neck.x + ox, j.neck.y - 4 + oy);
    ctx.quadraticCurveTo((sB2.x + j.neck.x) / 2 + ox, sB2.y - 8 + oy, sB2.x + ox, sB2.y + oy);
    ctx.quadraticCurveTo(wr.x + 3 + ox, (wr.y + sB2.y) / 2 + oy, wr.x + ox, wr.y + oy);
    ctx.lineTo(hr.x + ox, hr.y + oy);
    ctx.closePath();
  };
  const torsoCol = def.outfit === "saree" ? under : top;
  const torsoSh = def.outfit === "saree" ? mixColor(under, "#000000", 0.28) : topSh;
  // neck
  cel(ctx, (ox, oy) => capsulePath(ctx, j.neck.x + ox, j.neck.y + 2 + oy, j.head.x + ox, j.head.y + 20 + oy, 9, 9), skin, skinSh, lw, L, 5);
  cel(ctx, torsoBuild, torsoCol, torsoSh, lw + 0.4, L, 9);
  if (front) {
    if (def.outfit === "jacket") {
      // tee V + zip + collar
      ctx.beginPath();
      ctx.moveTo(j.neck.x - 11 * ac, j.neck.y - 1);
      ctx.lineTo(j.neck.x + 11 * ac, j.neck.y - 1);
      ctx.lineTo(j.waist.x + 6 * ac, j.waist.y + 4);
      ctx.lineTo(j.waist.x - 6 * ac, j.waist.y + 4);
      ctx.closePath();
      ctx.fillStyle = under;
      ctx.fill();
      ctx.strokeStyle = OL;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      lineStroke(ctx, [j.neck.x - 13 * ac, j.neck.y - 2, j.neck.x - 4 * ac, j.neck.y + 9], OL, 2.6);
      lineStroke(ctx, [j.neck.x + 13 * ac, j.neck.y - 2, j.neck.x + 4 * ac, j.neck.y + 9], OL, 2.6);
      // mic clip
      ctx.fillStyle = "#222";
      ctx.beginPath();
      ctx.arc(j.neck.x + 17 * ac, j.neck.y + 22, 3.6, 0, TAU);
      ctx.fill();
    } else if (def.outfit === "panjabi") {
      lineStroke(ctx, [j.neck.x, j.neck.y + 2, j.waist.x, j.waist.y + 10], trim, 5);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(lerp(j.neck.x, j.waist.x, 0.2 + i * 0.28), lerp(j.neck.y, j.waist.y + 10, 0.2 + i * 0.28), 2.2, 0, TAU);
        ctx.fill();
      }
      // party badge
      ctx.fillStyle = "#e23d3d";
      ctx.beginPath();
      ctx.arc(j.neck.x + 16 * ac, j.neck.y + 24, 6, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = OL;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (def.outfit === "shirt" || def.outfit === "gown") {
      lineStroke(ctx, [j.neck.x, j.neck.y + 6, j.waist.x, j.waist.y + 4], mixColor(top, "#000000", 0.25), 2.4);
    }
  }
  if (def.outfit === "saree") {
    // pallu: diagonal drape from shoulder A across chest, hanging behind
    const flutter = p.cloth * 6;
    cel(
      ctx,
      (ox, oy) => {
        ctx.moveTo(sA2.x - 2 + ox, sA2.y - 3 + oy);
        ctx.lineTo(sA2.x + 15 + ox, sA2.y - 3 + oy);
        ctx.lineTo(wr.x + 6 + ox, wr.y + 6 + oy);
        ctx.lineTo(hr.x + 10 + flutter + ox, hr.y + 40 + oy);
        ctx.lineTo(wl.x - 4 + flutter * 0.5 + ox, wl.y + 22 + oy);
        ctx.quadraticCurveTo(sA2.x - 6 + ox, (sA2.y + wl.y) / 2 + oy, sA2.x - 2 + ox, sA2.y - 3 + oy);
        ctx.closePath();
      },
      top, topSh, lw, L, 8
    );
    // saree border
    lineStroke(ctx, [sA2.x + 10, sA2.y - 1, wr.x + 3, wr.y + 5, hr.x + 8 + flutter, hr.y + 36], trim, 5);
    // skirt top (waist wrap)
    ctx.beginPath();
    ctx.moveTo(hl.x - 3, hl.y - 6);
    ctx.lineTo(hr.x + 3, hr.y - 6);
    ctx.lineTo(hr.x + 5, hr.y + 14);
    ctx.lineTo(hl.x - 5, hl.y + 14);
    ctx.closePath();
    ctx.fillStyle = bot;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = OL;
    ctx.stroke();
    lineStroke(ctx, [hl.x - 4, hl.y + 11, hr.x + 4, hr.y + 11], trim, 4);
  }
  if (def.outfit === "lungi") {
    // lungi wrap at the hips
    ctx.beginPath();
    ctx.moveTo(hl.x - 4, hl.y - 6);
    ctx.lineTo(hr.x + 4, hr.y - 6);
    ctx.lineTo(hr.x + 6, hr.y + 16);
    ctx.lineTo(hl.x - 6, hl.y + 16);
    ctx.closePath();
    ctx.fillStyle = bot;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = OL;
    ctx.stroke();
    lineStroke(ctx, [hl.x - 4, hl.y + 4, hr.x + 4, hr.y + 4], trim, 3);
  }
  // sling / scarf accessories
  if (wear.sling) {
    ctx.beginPath();
    ctx.moveTo(sA2.x + 4, sA2.y - 2);
    ctx.quadraticCurveTo(j.neck.x + 6, j.neck.y + 34, wr.x + 6, wr.y + 10);
    ctx.strokeStyle = OL;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = T("#f4f1ea");
    ctx.lineWidth = 7;
    ctx.stroke();
  }
  if (def.outfit === "panjabi") {
    // party scarf hanging from neck, flutters with wind / movement
    const fl = p.cloth * 14 + env.wind * 10;
    cel(
      ctx,
      (ox, oy) => {
        ctx.moveTo(j.neck.x - 14 + ox, j.neck.y - 2 + oy);
        ctx.quadraticCurveTo(j.neck.x + 2 + ox, j.neck.y + 8 + oy, j.neck.x + 16 + ox, j.neck.y - 2 + oy);
        ctx.lineTo(j.neck.x + 22 + fl * 0.4 + ox, j.neck.y + 46 + oy);
        ctx.lineTo(j.neck.x + 10 + fl * 0.4 + ox, j.neck.y + 50 + oy);
        ctx.lineTo(j.neck.x + 6 + ox, j.neck.y + 12 + oy);
        ctx.lineTo(j.neck.x - 6 + ox, j.neck.y + 12 + oy);
        ctx.closePath();
      },
      T("#d93a3a"), T("#a52626"), lw, L, 5
    );
    lineStroke(ctx, [j.neck.x + 12 + fl * 0.4, j.neck.y + 34, j.neck.x + 21 + fl * 0.4, j.neck.y + 33], T("#0f8a4b"), 4);
  }

  // ---------- head ----------
  ctx.save();
  ctx.translate(j.head.x, j.head.y);
  ctx.rotate(j.headAng);
  ctx.scale(def.headS, def.headS);
  const theta = (p.back ? Math.PI : j.bodyAng) + p.headTurn;
  drawHead(ctx, def, face, blink, vis, wear, theta, p, env, T, low, p.back);
  ctx.restore();

  if (aFront) armA();
  drawArm(j.sB, j.eB, j.wB, j.armAngB, p.shB, p.wristB, "B");
  drawHeld("B", j.wB);
  ctx.restore();
}

// ------------------------------------------------------------------
// HANDS
// ------------------------------------------------------------------
function drawHand(ctx: Ctx, x: number, y: number, ang: number, shape: HandShape, ts: number, skin: string, sh: string, L: V2, low: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  const finger = (x1: number, y1: number, x2: number, y2: number, r: number) => {
    cel(ctx, (ox, oy) => capsulePath(ctx, x1 + ox, y1 + oy, x2 + ox, y2 + oy, r, r * 0.9), skin, null, 2.2, L, 2);
  };
  if (low) {
    cel(ctx, (ox, oy) => ellipsePath(ctx, 7 + ox, oy, 8, 7), skin, sh, 2.6, L, 3);
    ctx.restore();
    return;
  }
  const palm = (cx: number, rx: number, ry: number) => cel(ctx, (ox, oy) => ellipsePath(ctx, cx + ox, oy, rx, ry), skin, sh, 2.6, L, 3);
  switch (shape) {
    case "open":
    case "palm": {
      finger(8, -5, 19, -7.5, 2.9);
      finger(9, -1.8, 21, -2.6, 3);
      finger(9, 1.8, 20.5, 3, 3);
      finger(8, 5, 17.5, 8, 2.7);
      palm(6.5, 8, 7.4);
      finger(3, ts * 5, 10, ts * 13, 3.2);
      break;
    }
    case "relax": {
      finger(9, -4.5, 18, -4, 2.8);
      finger(9.5, -1.5, 19, -0.5, 2.9);
      finger(9, 2, 18, 3.8, 2.9);
      finger(8, 5, 15.5, 7.5, 2.6);
      palm(6, 7.8, 7.2);
      finger(3, ts * 5, 9, ts * 11, 3);
      break;
    }
    case "point": {
      palm(7, 8.5, 7.6);
      finger(10, 0, 29, 0, 3);
      finger(5, ts * 5, 11, ts * 3, 3);
      break;
    }
    case "thumb": {
      palm(7, 9, 8);
      finger(6, ts * 5, 8, ts * 20, 3.4);
      break;
    }
    case "grip":
    case "fist":
    default: {
      palm(7.5, 9.2, 8.2);
      lineStroke(ctx, [14, -4, 14.5, -1, 14.5, 2, 14, 5], OL, 1.6);
      finger(7, ts * 5.6, 14, ts * 2, 3.2);
      break;
    }
  }
  ctx.restore();
}

// ------------------------------------------------------------------
// HEAD + FACE
// ------------------------------------------------------------------
function hairPoly(ctx: Ctx, ox: number, oy: number, rx: number, ry: number, yh: (x: number) => number, cx = 0) {
  const N = 34;
  for (let i = 0; i <= N; i++) {
    const x = -rx + (2 * rx * i) / N;
    const k = Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx)));
    const px = x + cx;
    if (i === 0) ctx.moveTo(px + ox, -ry * k + oy);
    else ctx.lineTo(px + ox, -ry * k + oy);
  }
  for (let i = N; i >= 0; i--) {
    const x = -rx + (2 * rx * i) / N;
    const k = Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx)));
    const y = Math.max(-ry * k, Math.min(yh(x + cx), ry * k));
    ctx.lineTo(x + cx + ox, y + oy);
  }
  ctx.closePath();
}

function drawHead(
  ctx: Ctx, def: CharDef, f: Face, blink: number, vis: Vis | null, wear: Wear, th: number, p: Pose,
  env: Env, T: (c: string) => string, low: boolean, back: boolean
) {
  const L = env.light;
  const t = env.t;
  const RX = 40;
  const RY = 43;
  const Rf = 34;
  const sinT = Math.sin(th);
  const cosT = Math.cos(th);
  const skin = T(def.skin);
  const skinSh = T(def.skinSh);
  const hair = T(def.hair);
  const hairSh = T(def.hairSh);
  const nod = Math.sin(p.headNod) * 26;
  const trem = f.tremble ? Math.sin(t * 38) * f.tremble * 1.4 : 0;
  const lw = low ? 3.2 : 3;
  const gx = (phi: number) => Math.sin(phi + th) * Rf;
  const gz = (phi: number) => Math.cos(phi + th);
  const style = def.hairStyle;

  // ---- back hair mass ----
  if (style === "bob") {
    cel(ctx, (ox, oy) => ellipsePath(ctx, -sinT * 7 + ox, 9 + oy, 47, 51), hair, hairSh, lw, L, 8);
  } else if (style === "bun") {
    cel(ctx, (ox, oy) => ellipsePath(ctx, -sinT * 30 + ox, -50 + oy, 15, 14), hair, hairSh, lw, L, 5);
  }
  // ears behind head when at the silhouette
  const ears = [-1, 1].map((s) => {
    const phi = s * (Math.PI / 2);
    return { s, x: Math.sin(phi + th) * 41, z: Math.cos(phi + th) };
  });
  const drawEar = (e: { s: number; x: number; z: number }) => {
    if (e.z < -0.05) return;
    cel(ctx, (ox, oy) => ellipsePath(ctx, e.x + ox, 6 + nod * 0.3 + oy, 6.5 * Math.max(0.35, e.z + 0.3), 10), skin, skinSh, 2.6, L, 3);
  };
  for (const e of ears) if (Math.abs(e.x) > 30) drawEar(e);

  // ---- skull ----
  cel(
    ctx,
    (ox, oy) => {
      ctx.moveTo(-RX + ox, -2 + oy);
      ctx.bezierCurveTo(-RX + ox, -RY * 1.35 + oy, RX + ox, -RY * 1.35 + oy, RX + ox, -2 + oy);
      ctx.bezierCurveTo(RX + 1 + ox, 24 + oy, 22 + ox, RY + oy, ox, RY + oy);
      ctx.bezierCurveTo(-22 + ox, RY + oy, -RX - 1 + ox, 24 + oy, -RX + ox, -2 + oy);
      ctx.closePath();
    },
    skin, skinSh, lw + 0.3, L, 10
  );
  for (const e of ears) if (Math.abs(e.x) <= 30) drawEar(e);

  // flush / pale overlays (flat translucent cel tint)
  if (f.flush > 0.05 || f.pale > 0.05) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, RX - 1, RY - 1, 0, 0, TAU);
    ctx.clip();
    if (f.flush > 0.05) {
      ctx.fillStyle = `rgba(235,60,60,${0.3 * f.flush})`;
      ctx.fillRect(-60, -60, 120, 120);
    }
    if (f.pale > 0.05) {
      ctx.fillStyle = `rgba(225,240,225,${0.34 * f.pale})`;
      ctx.fillRect(-60, -60, 120, 120);
    }
    ctx.restore();
  }

  // ---- beard / stubble (cel patch, drawn before mouth) ----
  if (def.stubble && !back) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, RX - 0.5, RY - 0.5, 0, 0, TAU);
    ctx.clip();
    ctx.fillStyle = rgba(def.hair.length === 7 ? def.hair : "#222222", 0.36);
    ctx.beginPath();
    const cx = sinT * 6;
    ctx.moveTo(-46 + cx, 6);
    ctx.quadraticCurveTo(-30 + cx, 18, -14 + cx, 16);
    ctx.quadraticCurveTo(cx, 12, 14 + cx, 16);
    ctx.quadraticCurveTo(30 + cx, 18, 46 + cx, 6);
    ctx.lineTo(46, 60);
    ctx.lineTo(-46, 60);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---- front hair ----
  const hx = sinT * 6;
  const yhFor: Record<string, (x: number) => number> = {
    quiff: (x) => -23 + 33 * Math.pow(clamp(Math.abs(x - hx) / 41), 2.6) + (x - hx) * 0.1,
    bob: (x) => -27 + 52 * Math.pow(clamp(Math.abs(x - hx) / 42), 2.0),
    spiky: (x) => -25 + 22 * Math.pow(clamp(Math.abs(x - hx) / 41), 3),
    cap: (x) => -19 + 8 * Math.pow(clamp(Math.abs(x - hx) / 41), 2),
    wrap: (x) => -14 + 6 * Math.pow(clamp(Math.abs(x - hx) / 41), 2),
    bun: (x) => -26 + 32 * Math.pow(clamp(Math.abs(x - hx) / 41), 2.4),
    bald: (x) => 6 + 40 * (1 - Math.pow(clamp(Math.abs(x - hx) / 41), 6)) * -1 + -46,
  };
  const yh0 = yhFor[style] || yhFor.quiff;
  const yh = back ? () => 120 : yh0;
  const capCol = style === "cap" || style === "wrap" ? T(def.capColor || "#2f6fb5") : hair;
  const capSh = style === "cap" || style === "wrap" ? mixColor(capCol, "#000000", 0.3) : hairSh;
  if (style === "bald" && !back) {
    // only a fringe of hair above the ears
    cel(ctx, (ox, oy) => { hairPoly(ctx, ox, oy, RX + 2, RY + 3, (x) => 4 + 0 * x, 0); }, hair, null, 0, L, 3, null);
  } else {
    cel(ctx, (ox, oy) => hairPoly(ctx, ox, oy, RX + 3, RY + 4, yh, 0), capCol, capSh, lw, L, 9);
  }
  if (style === "quiff") {
    // quiff tuft swept in the facing direction
    cel(
      ctx,
      (ox, oy) => {
        const dx = sinT * 10;
        ctx.moveTo(-22 + dx + ox, -48 + oy);
        ctx.bezierCurveTo(-18 + dx + ox, -78 + oy, 22 + dx + ox, -86 + oy, 44 + dx * 0.4 + ox, -62 + oy);
        ctx.bezierCurveTo(30 + dx + ox, -62 + oy, 18 + dx + ox, -54 + oy, 20 + dx + ox, -46 + oy);
        ctx.closePath();
      },
      hair, hairSh, lw, L, 8
    );
  }
  if (style === "spiky") {
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (1.12 + i * 0.19);
      const bx = Math.cos(a) * (RX + 1) + hx * 0.6;
      const by = Math.sin(a) * (RY + 2);
      const tipx = Math.cos(a) * (RX + 14) + hx * 0.8 + (i - 2) * 1.5;
      const tipy = Math.sin(a) * (RY + 20);
      cel(
        ctx,
        (ox, oy) => {
          ctx.moveTo(bx - 9 + ox, by + 3 + oy);
          ctx.lineTo(tipx + ox, tipy + oy);
          ctx.lineTo(bx + 9 + ox, by + 3 + oy);
          ctx.closePath();
        },
        hair, hairSh, lw, L, 5
      );
    }
  }
  if (style === "cap") {
    // brim in facing direction
    const bx = sinT * 30;
    cel(ctx, (ox, oy) => ellipsePath(ctx, bx + ox, -17 + oy, 31 + 20 * Math.abs(sinT), 7.5 + 2 * Math.abs(sinT)), capCol, capSh, lw, L, 5);
  }
  if (style === "wrap") {
    lineStroke(ctx, [-34 + hx, -22, -8 + hx, -34, 22 + hx, -30], mixColor(capCol, "#ffffff", 0.35), 3);
    lineStroke(ctx, [-38 + hx, -12, 0 + hx, -24, 36 + hx, -14], mixColor(capCol, "#ffffff", 0.35), 3);
  }

  if (back) {
    // back of head: hair whorl, no face
    if (wear.headBand) drawBandage(ctx, th, T, L, true);
    return;
  }

  // ---- headband (worker) ----
  if (def.headband && !wear.headBand) {
    const col = T(def.headband);
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const phi = -Math.PI / 2 + (Math.PI * i) / 24;
      const x = Math.sin(phi + th) * (RX + 2.5);
      const y = -24 + 4.5 * Math.cos(phi + th) * (1 - Math.abs(sinT) * 0.2);
      if (Math.cos(phi + th) < -0.1) continue;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 10;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = col;
    ctx.stroke();
    ctx.restore();
    // knot tails fluttering behind the head
    if (Math.abs(sinT) > 0.2) {
      const dir = Math.sign(sinT);
      const x0 = -sinT * (RX + 1);
      const fl = (env.wind * p.face * 8 + p.cloth * 10 + Math.sin(t * 7 + def.seed) * 3) * 1;
      const pts = [x0, -22, x0 - dir * 10 + fl * 0.4, -15, x0 - dir * 21 + fl, -4];
      lineStroke(ctx, pts, OL, 8);
      lineStroke(ctx, pts, col, 4.5);
    }
  }
  if (wear.headBand) drawBandage(ctx, th, T, L, false);

  // ---- face features ----
  // cheeks / blush
  if (f.blush > 0.04 && !low) {
    for (const s of [-1, 1]) {
      const phi = s * 0.85;
      const z = gz(phi);
      if (z < 0.1) continue;
      ctx.fillStyle = `rgba(255,95,120,${0.5 * f.blush})`;
      ctx.beginPath();
      ctx.ellipse(gx(phi), 15 + nod, 9 * z + 2, 5.5, 0, 0, TAU);
      ctx.fill();
    }
  }
  if (wear.bruise) {
    const phi = 0.52;
    const z = gz(phi);
    if (z > 0.1) {
      ctx.fillStyle = "rgba(110,60,150,0.55)";
      ctx.beginPath();
      ctx.ellipse(gx(phi), 16 + nod, 8 * z + 1, 5, 0, 0, TAU);
      ctx.fill();
    }
  }
  // forehead worry lines
  const worry = Math.max(f.tilt, 0) * 0.8 + Math.max(f.browL, f.browR, 0) * 0.5 + Math.max(-f.browL, 0) * 0.3;
  if (worry > 0.45 && !low) {
    ctx.globalAlpha = clamp((worry - 0.4) * 1.1);
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-14 + sinT * 10, -33 - i * 5.5 + nod * 0.4);
      ctx.quadraticCurveTo(sinT * 10, -36 - i * 5.5 + nod * 0.4, 14 + sinT * 10, -33 - i * 5.5 + nod * 0.4);
      ctx.strokeStyle = skinSh;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // eyes
  const eyeY = 3 + nod;
  const eyes: Array<{ x: number; f: number; s: number }> = [];
  for (const s of [-1, 1]) {
    const phi = s * 0.52;
    const z = gz(phi);
    if (z < 0.1) continue;
    eyes.push({ x: gx(phi), f: Math.pow(z, 0.75), s });
  }
  const browY = -17 + nod;
  for (const e of eyes) {
    const asym = e.s === -1 ? 0 : def.browAsym;
    drawEye(ctx, def, f, e.x, eyeY, e.f, e.s, blink, e.s === 1 ? f.wink : 0, L, skin, skinSh, t, low);
    // brows
    const raise = e.s === -1 ? f.browL : f.browR;
    const w = 21 * e.f;
    const inner = e.x - e.s * w * 0.5;
    const outer = e.x + e.s * w * 0.5;
    const by = browY - raise * 11 - asym * 6 + trem;
    const iy = by - f.tilt * 8 + (f.nose * 2);
    const oy2 = by + f.tilt * 3.5;
    ctx.beginPath();
    ctx.moveTo(inner, iy);
    ctx.quadraticCurveTo((inner + outer) / 2, Math.min(iy, oy2) - 3.5 - Math.max(raise, 0) * 2, outer, oy2);
    ctx.strokeStyle = OL;
    ctx.lineWidth = def.lash ? 5.6 : 8;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.strokeStyle = hair;
    ctx.lineWidth = def.lash ? 3.2 : 5.4;
    ctx.stroke();
  }

  // nose
  {
    const z = gz(0);
    const nx = gx(0);
    const ny = 13 + nod + f.nose * -1.5;
    const prot = Math.abs(sinT);
    if (z > -0.2) {
      const tip = (Rf + 9) * sinT;
      cel(
        ctx,
        (ox, oy) => {
          ctx.moveTo(nx - 1 + ox, ny - 9 + oy);
          ctx.quadraticCurveTo(tip + ox + Math.sign(sinT || 1) * 2 * prot, ny + 1 + oy, nx + (tip - nx) * 0.9 + ox, ny + 4 + oy);
          ctx.quadraticCurveTo(nx + ox, ny + 6.5 + oy, nx - 4 + ox, ny + 4 + oy);
          ctx.closePath();
        },
        skin, skinSh, 2.6, L, 3
      );
      if (f.nose > 0.3) {
        lineStroke(ctx, [nx - 8, ny - 7, nx - 3, ny - 10], skinSh, 2);
        lineStroke(ctx, [nx + 8, ny - 7, nx + 3, ny - 10], skinSh, 2);
      }
    }
  }

  // mouth
  drawMouth(ctx, def, f, vis, gx(0), 26 + nod + f.nose * -1, gz(0), th, trem, L, T, low);

  // moustache
  if (def.stache) {
    const z = gz(0);
    if (z > -0.1) {
      const mx = gx(0);
      const my = 19 + nod;
      const w = 20 * Math.max(0.3, z);
      ctx.beginPath();
      ctx.moveTo(mx, my - 2);
      ctx.quadraticCurveTo(mx - w * 0.6, my - 6, mx - w, my + 3);
      ctx.quadraticCurveTo(mx - w * 0.5, my + 4, mx, my + 3);
      ctx.quadraticCurveTo(mx + w * 0.5, my + 4, mx + w, my + 3);
      ctx.quadraticCurveTo(mx + w * 0.6, my - 6, mx, my - 2);
      ctx.fillStyle = hair;
      ctx.fill();
      ctx.strokeStyle = OL;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }
  if (wear.plaster) {
    const phi = -0.78;
    const z = gz(phi);
    if (z > 0.15) {
      ctx.save();
      ctx.translate(gx(phi), 12 + nod);
      ctx.rotate(-0.5);
      ctx.fillStyle = T("#f2d2a8");
      ctx.fillRect(-9 * z, -4, 18 * z, 8);
      ctx.strokeStyle = OL;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-9 * z, -4, 18 * z, 8);
      ctx.restore();
    }
  }

  // glasses
  if (def.glasses) drawGlasses(ctx, def, th, nod, p.glasses, L, T, gx, gz, t);

  // sweat + tears
  if (!low) {
    if (f.sweat > 0.15) {
      for (let i = 0; i < 3; i++) {
        const ph = frac(t * 0.9 + i / 3);
        const side = i % 2 === 0 ? -1 : 1;
        const x = side * (RX - 4 + ph * 12) * 0.95;
        const y = -26 + ph * 30 + i * 4;
        ctx.fillStyle = `rgba(120,200,255,${(1 - ph) * f.sweat})`;
        ctx.strokeStyle = `rgba(26,16,36,${(1 - ph) * f.sweat})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y - 6);
        ctx.quadraticCurveTo(x + 5, y + 2, x, y + 4);
        ctx.quadraticCurveTo(x - 5, y + 2, x, y - 6);
        ctx.fill();
        ctx.stroke();
      }
    }
    if (f.tear > 0.25) {
      for (const e of eyes) {
        const run = f.tear;
        const ph = frac(t * 0.55 + e.s * 0.3);
        const y0 = eyeY + 9;
        const len = 8 + run * 22;
        ctx.strokeStyle = `rgba(150,215,255,${0.85 * run})`;
        ctx.lineWidth = 3.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(e.x + e.s * 1, y0);
        ctx.lineTo(e.x + e.s * 3, y0 + len * Math.min(1, ph * 1.6 + 0.3));
        ctx.stroke();
        // drop falls with gravity off the chin
        const dropY = y0 + len + ph * ph * 60;
        ctx.fillStyle = `rgba(150,215,255,${0.9 * (1 - ph) * run})`;
        ctx.beginPath();
        ctx.ellipse(e.x + e.s * 3, dropY, 2.6, 3.6, 0, 0, TAU);
        ctx.fill();
      }
    }
  }
}

function drawBandage(ctx: Ctx, th: number, T: (c: string) => string, L: V2, back: boolean) {
  ctx.save();
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 28; i++) {
    const phi = -Math.PI + (Math.PI * 2 * i) / 28;
    const z = Math.cos(phi + th);
    const x = Math.sin(phi + th) * 43;
    const y = -26 + 5.5 * z;
    if (z < -0.15 && !back) {
      started = false;
      continue;
    }
    if (!started) {
      ctx.moveTo(x, y);
      started = true;
    } else ctx.lineTo(x, y);
  }
  ctx.lineWidth = 17;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.lineWidth = 12.5;
  ctx.strokeStyle = T("#f7f4ec");
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#c9c4b8";
  ctx.setLineDash([5, 4]);
  ctx.stroke();
  ctx.setLineDash([]);
  // cross patch
  const z = Math.cos(0.9 + th);
  if (z > 0.1 || back) {
    ctx.translate(Math.sin(0.9 + th) * 42, -34);
    ctx.rotate(0.3);
    ctx.fillStyle = T("#f7f4ec");
    ctx.strokeStyle = OL;
    ctx.lineWidth = 2.4;
    rrPath(ctx, -9, -9, 18, 18, 3);
    ctx.fill();
    ctx.stroke();
    lineStroke(ctx, [-4, 0, 4, 0], "#d94a4a", 2.6);
    lineStroke(ctx, [0, -4, 0, 4], "#d94a4a", 2.6);
  }
  ctx.restore();
}

function drawEye(
  ctx: Ctx, def: CharDef, f: Face, ex: number, ey: number, fr: number, s: number, blink: number,
  wink: number, L: V2, skin: string, skinSh: string, t: number, low: boolean
) {
  const rx = 8.8 * fr;
  const ryBase = low ? 9 : 10.6;
  const open = clamp(f.eye, 0, 1.45) * (1 - blink) * (1 - wink);
  const ry = Math.max(0.2, ryBase * open);
  const innerX = -s * rx;
  if (ry < 2.2) {
    // closed eye: lash line (arches up when happy)
    const arch = f.cheek > 0.5 ? -5 : 3.5;
    ctx.beginPath();
    ctx.moveTo(ex - rx - 1, ey + 1);
    ctx.quadraticCurveTo(ex, ey + 1 + arch * 1.5, ex + rx + 1, ey + 1);
    ctx.strokeStyle = OL;
    ctx.lineWidth = 3.6;
    ctx.lineCap = "round";
    ctx.stroke();
    if (def.lash) lineStroke(ctx, [ex + s * rx, ey + 1, ex + s * (rx + 5), ey - 3], OL, 2.6);
    return;
  }
  ctx.save();
  ctx.translate(ex, ey);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.fillStyle = "#fbfbff";
  ctx.fill();
  ctx.save();
  ctx.clip();
  // iris / pupil
  const pr = Math.min(ry * 0.95, 6.4 * f.pupil * Math.max(0.65, fr));
  const gx = clamp(f.lookX, -1, 1) * rx * 0.45;
  const gy = clamp(f.lookY, -1, 1) * ry * 0.35;
  if (f.dizzy > 0.3) {
    ctx.beginPath();
    for (let a = 0; a < 14; a += 0.3) {
      const r = a * 0.5;
      const x = Math.cos(a + t * 9) * r;
      const y = Math.sin(a + t * 9) * r;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = OL;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else {
    ctx.fillStyle = "#2a1a14";
    ctx.beginPath();
    ctx.ellipse(gx, gy, pr * 0.95, Math.min(ry, pr * 1.05), 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#0b0610";
    ctx.beginPath();
    ctx.ellipse(gx, gy, pr * 0.58, pr * 0.62, 0, 0, TAU);
    ctx.fill();
    // catch-light on the light side, bigger/wetter when tearing
    const wet = f.tear;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(gx + L.x * 2.6, gy + L.y * 2.4 - 0.5, 2.1 + wet * 1.3, 0, TAU);
    ctx.fill();
    if (f.eye > 0.55) {
      ctx.beginPath();
      ctx.arc(gx - L.x * 2.4, gy - L.y * 1.8 + 2, 1 + wet, 0, TAU);
      ctx.fill();
    }
  }
  // slanted upper lid (angry: inner corner down, sad: outer corner down)
  const dIn = Math.max(0, -f.tilt) * ry * 1.0 + Math.max(0, f.nose) * 1.5;
  const dOut = Math.max(0, f.tilt) * ry * 0.85;
  if (dIn > 0.4 || dOut > 0.4) {
    const yIn = -ry + dIn;
    const yOut = -ry + dOut;
    const xOut = -innerX;
    const at = (x: number) => lerp(yIn, yOut, (x - innerX) / (xOut - innerX));
    ctx.beginPath();
    ctx.moveTo(-rx - 4, -ry - 6);
    ctx.lineTo(rx + 4, -ry - 6);
    ctx.lineTo(rx + 4, at(rx + 4));
    ctx.lineTo(-rx - 4, at(-rx - 4));
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-rx - 4, at(-rx - 4));
    ctx.lineTo(rx + 4, at(rx + 4));
    ctx.strokeStyle = OL;
    ctx.lineWidth = 3.4;
    ctx.stroke();
  } else {
    // upper lid line
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, Math.PI, TAU);
    ctx.strokeStyle = OL;
    ctx.lineWidth = 4.2;
    ctx.stroke();
  }
  // cheek lift = lower lid pushes up (real smile squeezes the eyes)
  if (f.cheek > 0.08) {
    const yb = ry - f.cheek * ry * 1.05;
    ctx.beginPath();
    ctx.moveTo(-rx - 4, ry + 6);
    ctx.lineTo(-rx - 4, yb + 3);
    ctx.quadraticCurveTo(0, yb - f.cheek * ry * 0.75, rx + 4, yb + 3);
    ctx.lineTo(rx + 4, ry + 6);
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-rx - 4, yb + 3);
    ctx.quadraticCurveTo(0, yb - f.cheek * ry * 0.75, rx + 4, yb + 3);
    ctx.strokeStyle = OL;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.strokeStyle = OL;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  if (def.lash) {
    lineStroke(ctx, [s * rx * 0.85, -ry * 0.55, s * (rx + 5), -ry * 0.95 - 3], OL, 2.8);
    lineStroke(ctx, [s * rx * 0.6, -ry * 0.85, s * (rx + 2), -ry - 5], OL, 2.4);
  }
  ctx.restore();
}

function drawMouth(
  ctx: Ctx, def: CharDef, f: Face, vis: Vis | null, mx: number, my: number, z: number, th: number,
  trem: number, L: V2, T: (c: string) => string, low: boolean
) {
  if (z < -0.15) return;
  const fr = Math.max(0.22, z);
  const speaking = vis && (vis.o > 0.02 || vis.press > 0.4 || vis.w !== 1);
  // combine emotion mouth and viseme (emotion keeps the corners, visemes drive the jaw)
  let open = f.open;
  let width = f.width;
  let teeth = f.teeth;
  let press = 0;
  if (vis && speaking) {
    open = Math.max(f.open * 0.4, vis.o * (0.8 + f.open * 0.45));
    width = f.width * vis.w;
    teeth = Math.max(f.teeth * 0.8, vis.teeth * 0.9);
    press = vis.press;
    if (press > 0.5) open = 0;
  }
  const hw = 12.5 * width * fr;
  const sm = f.smile;
  const lead = def.smirkSide;
  const cornerLift = (side: number) => {
    const sk = f.smirk * (side === lead ? 8 : -1.5);
    return -(sm * 7.5) - sk;
  };
  const cL = cornerLift(-1) + trem * 0.6;
  const cR = cornerLift(1) + trem * 0.4;
  const mid = (cL + cR) / 2;
  const ctl = mid + sm * 9 + (press ? 1.5 : 0);
  const h = open * 20 * (low ? 0.9 : 1);
  ctx.save();
  ctx.translate(mx, my);
  if (h < 1.8) {
    // closed / pressed / smiling lips: a single expressive line
    ctx.beginPath();
    ctx.moveTo(-hw, cL);
    ctx.quadraticCurveTo(0, ctl, hw, cR);
    ctx.strokeStyle = OL;
    ctx.lineWidth = press ? 4.2 : 3.6;
    ctx.lineCap = "round";
    ctx.stroke();
    if (teeth > 0.6 && sm > 0.4) {
      // grin through closed lips shows teeth
      ctx.beginPath();
      ctx.moveTo(-hw, cL);
      ctx.quadraticCurveTo(0, ctl + 6, hw, cR);
      ctx.quadraticCurveTo(0, ctl + 1, -hw, cL);
      ctx.fillStyle = "#fbfbff";
      ctx.fill();
      ctx.stroke();
    }
  } else {
    const bot = ctl + h * 1.25;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(-hw, cL);
      ctx.quadraticCurveTo(0, ctl, hw, cR);
      ctx.quadraticCurveTo(hw * 0.9, bot * 0.92 + (cR) * 0.2, 0, bot);
      ctx.quadraticCurveTo(-hw * 0.9, bot * 0.92 + (cL) * 0.2, -hw, cL);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = T("#4a1620");
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    if (teeth > 0.15) {
      ctx.fillStyle = "#fbfbff";
      ctx.fillRect(-hw - 2, ctl - 8, hw * 2 + 4, 6 + teeth * 6 + (h > 10 ? 2 : 0));
      if (teeth > 0.8 && h > 6) ctx.fillRect(-hw - 2, bot - 8, hw * 2 + 4, 5);
    }
    if (h > 7) {
      ctx.fillStyle = T("#e8667a");
      ctx.beginPath();
      ctx.ellipse(0, bot - 2, hw * 0.55, Math.max(2, h * 0.28), 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    path();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 3.4;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  // smile creases
  if (sm > 0.55 && !low) {
    lineStroke(ctx, [-hw - 3, cL - 5, -hw - 5, cL + 1], OL, 1.8);
    lineStroke(ctx, [hw + 3, cR - 5, hw + 5, cR + 1], OL, 1.8);
  }
  ctx.restore();
}

function drawGlasses(
  ctx: Ctx, def: CharDef, th: number, nod: number, lower: number, L: V2, T: (c: string) => string,
  gx: (p: number) => number, gz: (p: number) => number, t: number
) {
  const drop = lower * 24;
  ctx.save();
  ctx.translate(0, drop + nod);
  ctx.rotate(lower * 0.1 * Math.cos(th));
  const lens = [-1, 1]
    .map((s) => ({ s, x: gx(s * 0.52), z: gz(s * 0.52) }))
    .filter((e) => e.z > 0.08);
  const shades = def.glasses === "shades";
  // arms to the ears
  for (const e of lens) {
    const ear = Math.sin(e.s * (Math.PI / 2) + th) * 41;
    if (Math.cos(e.s * (Math.PI / 2) + th) > -0.1) lineStroke(ctx, [e.x + e.s * 12 * e.z, 2, ear, 4], OL, 3.2);
  }
  if (lens.length === 2) lineStroke(ctx, [lens[0].x + 12 * lens[0].z, 3, lens[1].x - 12 * lens[1].z, 3], OL, 4);
  for (const e of lens) {
    const w = (shades ? 15.5 : 13.2) * Math.pow(e.z, 0.75);
    const hgt = shades ? 11.5 : 13;
    if (shades) {
      cel(ctx, (ox, oy) => rrPath(ctx, e.x - w + ox, 3 - hgt + 1 + oy, w * 2, hgt * 2 - 2, 7), "#171420", null, 3.4, L, 3);
      ctx.fillStyle = "rgba(255,255,255,0.78)";
      ctx.beginPath();
      ctx.moveTo(e.x - w * 0.5, 3 - hgt + 4);
      ctx.lineTo(e.x - w * 0.05, 3 - hgt + 4);
      ctx.lineTo(e.x - w * 0.55, 3 + hgt - 4);
      ctx.lineTo(e.x - w * 0.85, 3 + hgt - 4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(e.x, 3, w, hgt, 0, 0, TAU);
      ctx.fillStyle = "rgba(190,225,255,0.28)";
      ctx.fill();
      ctx.strokeStyle = T("#5a3a22");
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.beginPath();
      ctx.moveTo(e.x - w * 0.6, 3 - hgt * 0.5);
      ctx.lineTo(e.x - w * 0.2, 3 - hgt * 0.7);
      ctx.lineTo(e.x - w * 0.7, 3 + hgt * 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }
  void t;
  ctx.restore();
}

export { NEUTRAL, hash };
