// Jointed cel-shaded character renderer: IK limbs, foot-planted gait cycles, hands, props, secondary motion,
// per-pose cast shadows (the posed body is projected flat onto the ground from the scene light) + contact shadows.
import { Ctx, TAU, clamp, fract, lerp, mix, rgba, rrect } from "./util";
import { Design, GaitMode, HandKind, Look, Pose, PropKind, Viseme, V2 } from "./types";
import { Face, drawHead } from "./face";
import { cel, capsule, ik2, inkOnly, PathFn, setShadowColour, setShadowMode, inShadowMode } from "./cel";

export const THIGH = 76;
export const SHIN = 70;
export const ANKLE = 12;
export const UARM = 62;
export const FARM = 56;
export const TORSO = 105;
export const NECK = 12;
export const HIP0 = 150;
const OL = 3.4;

// ───────────────────────── designs (locked, never change between scenes) ─────────────────────────
export const ROCKY: Design = {
  id: "rocky", name: "Rocky", bn: "রকি", skin: "#d99363", hair: "#1d1720", hairStyle: "quiff",
  top: "hoodie", topColor: "#f4b400", topAccent: "#ffffff", bottom: "jeans", bottomColor: "#2f4a8a",
  shoe: "#f5f5f0", eye: "#4a2a1a", jaw: 0.92, belly: 0, scale: 1, shoulder: 1.05, chain: true,
  asym: 0.5, habit: "smirks, one brow always leads",
};
export const FARUK: Design = {
  id: "faruk", name: "Faruk the Faki", bn: "ফাঁকিবাজ ফারুক", skin: "#e2a574", hair: "#2a1d18", hairStyle: "curly",
  top: "polo", topColor: "#1fa6a0", topAccent: "#ffffff", bottom: "shorts", bottomColor: "#c9b37a",
  shoe: "#7a4a2a", sandal: true, eye: "#3a2418", jaw: 1.08, belly: 1, scale: 0.97, shoulder: 0.95, glasses: true,
  asym: -0.6, habit: "over-reacts, fake smile, eyes dart",
};
export const WAITER: Design = {
  id: "waiter", name: "Waiter Kalam", bn: "বয় কালাম", skin: "#c98558", hair: "#3b3b3b", hairStyle: "topi",
  top: "vest", topColor: "#f6f6f2", topAccent: "#2b2b3a", bottom: "trousers", bottomColor: "#26262e",
  shoe: "#1d1d22", eye: "#2a1a10", jaw: 0.85, belly: 0.1, scale: 1.04, shoulder: 0.95, mustache: true,
  asym: 0.2, habit: "hides feelings behind a polite face",
};
const SHIRTS = ["#d9534f", "#5b8def", "#3fae6a", "#e58e26", "#8e5bd6", "#e45a9a", "#2aa6b5"];
const SKINS = ["#e2a574", "#c98558", "#d99363", "#b87445", "#edb98a"];
export function makeExtra(seed: number): Design {
  const r = (n: number) => {
    const x = Math.sin((seed + 1) * 91.7 + n * 17.3) * 43758.5453;
    return x - Math.floor(x);
  };
  const fem = r(1) > 0.62;
  return {
    id: "extra" + seed, name: "Extra", bn: "পথচারী", skin: SKINS[Math.floor(r(2) * SKINS.length)],
    hair: ["#1b1414", "#2d2018", "#3a2a20", "#111"][Math.floor(r(3) * 4)], hairStyle: fem ? "long" : r(4) > 0.5 ? "short" : "curly",
    top: fem ? "tee" : r(5) > 0.5 ? "polo" : "tee", topColor: SHIRTS[Math.floor(r(6) * SHIRTS.length)], topAccent: "#ffffff",
    bottom: fem ? "skirt" : r(7) > 0.5 ? "jeans" : "trousers", bottomColor: fem ? SHIRTS[Math.floor(r(8) * SHIRTS.length)] : ["#2c3552", "#4a4036", "#3a3a44"][Math.floor(r(9) * 3)],
    shoe: "#3a2d28", eye: "#2a1a10", jaw: 0.85 + r(10) * 0.25, belly: r(11) > 0.7 ? 0.8 : 0, scale: 0.88 + r(12) * 0.22,
    shoulder: 0.9 + r(13) * 0.15, female: fem, mustache: !fem && r(14) > 0.7, asym: r(15) * 2 - 1, habit: "extra",
  };
}

export const POSE0: Pose = {
  x: 0, y: 0, air: 0, face: 1, yaw: 0, back: 0, hyaw: 0, hipDrop: 0, hipShift: 0, lean: 0, twist: 0, headTilt: 0, nod: 0,
  squash: 1, idle: 1, fnx: 0, fny: 0, fnr: 0, ffx: 0, ffy: 0, ffr: 0, nA: 0.06, nE: 0.18, fA: -0.06, fE: 0.18,
  nhx: 0, nhy: 0, nhw: 0, fhx: 0, fhy: 0, fhw: 0, nhr: 0, fhr: 0, nhs: 1, fhs: 1, gw: 0, gphase: 0, gmode: "walk",
  nhk: "relax", fhk: "relax", nprop: "none", fprop: "none", seated: 0, size: 1,
};

// ───────────────────────── gait ─────────────────────────
interface Gait { D: number; duty: number; lift: number; bob: number; bobSign: number; lean: number; swing: number; elbow: number; sway: number; drop: number; headBob: number }
export const GAIT: Record<GaitMode, Gait> = {
  walk: { D: 150, duty: 0.62, lift: 24, bob: 6, bobSign: 1, lean: 0.04, swing: 0.55, elbow: 0.32, sway: 4, drop: 4, headBob: 1 },
  run: { D: 330, duty: 0.34, lift: 66, bob: 14, bobSign: -1, lean: 0.34, swing: 0.95, elbow: 1.5, sway: 2, drop: 10, headBob: 1.4 },
  sneak: { D: 112, duty: 0.74, lift: 30, bob: 2, bobSign: 1, lean: 0.12, swing: 0.12, elbow: 0.7, sway: 2, drop: 26, headBob: 0.3 },
  strut: { D: 170, duty: 0.6, lift: 22, bob: 8, bobSign: 1, lean: -0.05, swing: 0.62, elbow: 0.4, sway: 8, drop: 2, headBob: 1.2 },
  sad: { D: 118, duty: 0.72, lift: 10, bob: 3, bobSign: 1, lean: 0.2, swing: 0.16, elbow: 0.2, sway: 2, drop: 6, headBob: 0.4 },
  angry: { D: 165, duty: 0.58, lift: 18, bob: 8, bobSign: 1, lean: 0.14, swing: 0.75, elbow: 0.9, sway: 3, drop: 6, headBob: 1.4 },
};
export const strideOf = (m: GaitMode) => GAIT[m].D;
const warp = (p: number, duty: number) => (p < duty ? (p / duty) * 0.5 : 0.5 + ((p - duty) / (1 - duty)) * 0.5);
function footG(p: number, g: Gait) {
  const Dd = g.D * g.duty;
  if (p < g.duty) {
    const u = p / g.duty;
    const rot = u < 0.14 ? -0.28 * (1 - u / 0.14) : u > 0.72 ? 0.62 * ((u - 0.72) / 0.28) : 0;
    return { x: Dd * (0.5 - u), lift: 0, rot };
  }
  const u = (p - g.duty) / (1 - g.duty);
  const e = u * u * (3 - 2 * u);
  return { x: Dd * (-0.5 + e), lift: g.lift * Math.sin(Math.PI * Math.pow(u, 0.85)), rot: lerp(0.55, -0.32, u) };
}

export interface DrawOpts {
  L: Look;
  t: number;
  v: Viseme;
  speaking: boolean;
  blink: number;
  dragX: number;
  dragY: number;
  seed: number;
  alpha?: number;
  noShadow?: boolean;
}

export function drawCharacter(ctx: Ctx, d: Design, P: Pose, F: Face, o: DrawOpts) {
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  // 1) cast shadow: the actual posed body flattened onto the ground plane by the scene light
  if (!o.noShadow) {
    setShadowMode(true);
    setShadowColour(mix(o.L.shadowCol, "#ffffff", clamp(P.air / 420) * 0.35));
    ctx.save();
    ctx.translate(P.x, P.y);
    ctx.transform(1, 0, -o.L.shadowK, -0.14, 0, 0);
    ctx.translate(0, -P.air);
    body(ctx, d, P, F, o);
    ctx.restore();
    setShadowMode(false);
  }
  // 2) the character itself
  ctx.save();
  ctx.translate(P.x, P.y - P.air);
  body(ctx, d, P, F, o);
  ctx.restore();
  ctx.restore();
}

function body(c: Ctx, d: Design, P: Pose, F: Face, o: DrawOpts) {
  const L = o.L;
  const t = o.t;
  const main = !inShadowMode();
  const gm = GAIT[P.gmode];
  const gw = clamp(P.gw);
  const th = (clamp(P.yaw) * Math.PI) / 2;
  const cs = Math.cos(th);
  c.save();
  c.scale(P.face * d.scale * P.size, d.scale * P.size);
  c.scale(1 + (1 - P.squash) * 0.55, P.squash);
  const idle = P.idle * (1 - gw * 0.85);
  const br = Math.sin(t * TAU * 0.27 + o.seed * 3) * idle;
  const swayX = (Math.sin(t * TAU * 0.11 + o.seed * 5) * 6 + Math.sin(t * TAU * 0.37 + o.seed) * 1.6) * idle;
  const pN = fract(P.gphase);
  const pF = fract(P.gphase + 0.5);
  const fN = footG(pN, gm);
  const fF = footG(pF, gm);
  const cph = Math.cos(4 * Math.PI * (pN - gm.duty / 2));
  const bobDown = gm.bobSign > 0 ? (gm.bob * (1 - cph)) / 2 : (gm.bob * (1 + cph)) / 2;
  const hipH = HIP0 - P.hipDrop - gw * (gm.drop + bobDown) - br * 0.8;
  const hipX = P.hipShift + swayX * 0.6 + gw * gm.sway * Math.sin(TAU * pN) * (1 - P.yaw);
  const legSep = lerp(19, 4, clamp(P.yaw));
  const nHip = { x: -legSep + hipX, y: -hipH };
  const fHip = { x: legSep + hipX, y: -hipH };
  const nFoot = { x: lerp(-legSep + P.fnx, hipX + fN.x - legSep * 0.2, gw), l: lerp(P.fny, -fN.lift, gw), r: lerp(P.fnr, fN.rot, gw) };
  const fFoot = { x: lerp(legSep + P.ffx, hipX + fF.x + legSep * 0.2, gw), l: lerp(P.ffy, -fF.lift, gw), r: lerp(P.ffr, fF.rot, gw) };

  // contact shadows (follow the exact contact point, fade as the foot lifts)
  if (main) {
    for (const f of [nFoot, fFoot]) {
      const lift = -f.l;
      const a = clamp(0.4 - lift / 70) + 0.05;
      c.beginPath();
      c.ellipse(f.x + 10 * lerp(0.2, 1, P.yaw), P.air > 1 ? 4 : 3, 30 - lift * 0.2, 7 - lift * 0.05, 0, 0, TAU);
      c.fillStyle = rgba(L.contact, a);
      c.fill();
    }
  }
  const poleN: V2 = { x: lerp(-0.28, 1, P.yaw), y: 0 };
  const poleF: V2 = { x: lerp(0.28, 1, P.yaw), y: 0 };
  const farPants = mix(d.bottomColor, "#000", 0.12);
  drawLeg(c, d, L, fHip, fFoot, poleF, farPants, P, true);
  drawLeg(c, d, L, nHip, nFoot, poleN, d.bottomColor, P, false);

  // ── torso space ──
  c.save();
  c.translate(hipX, -hipH);
  const lean = P.lean + gw * gm.lean + (swayX * -0.0016) + (gw > 0.2 ? 0.0 : 0);
  c.rotate(lean);
  c.scale(1, 1 + 0.012 * br);
  // skirts / lungi sit on the hips, drawn before the torso hem
  drawLowerGarment(c, d, L, P, o);
  // neck
  cel(c, L, capsule(0, -TORSO + 6, 0, -TORSO - NECK, 24, 22), d.skin, 24, { ink: OL });
  // shoulders
  const S = lerp(4, 40 * d.shoulder, cs);
  const sy = -TORSO + 13;
  const shN = { x: -S, y: sy };
  const shF = { x: S, y: sy };
  const gA = (ph: number, s: number) => s * gm.swing * Math.cos(TAU * warp(ph, gm.duty));
  const armN = { a: lerp(P.nA, -gA(pN, 1), gw), e: lerp(P.nE, gm.elbow * (0.9 + 0.1 * Math.sin(TAU * pN)), gw) };
  const armF = { a: lerp(P.fA, gA(pN, 1), gw), e: lerp(P.fE, gm.elbow * (0.9 + 0.1 * Math.cos(TAU * pN)), gw) };
  const farBehind = P.yaw > 0.45 && !P.back;
  const polF: V2 = { x: P.yaw < 0.15 ? 1 : -1, y: 0.35 };
  const polN: V2 = { x: -1, y: 0.35 };
  const farCol = mix(d.topColor, "#000", 0.1);
  if (farBehind) drawArm(c, d, L, shF, armF, P.fhx, P.fhy, P.fhw, polF, P.fhk, P.fhr, P.fhs, P.fprop, farCol, true, t);
  // torso
  drawTorso(c, d, L, P, o, lean, br);
  // head
  c.save();
  const hAmp = gm.headBob * gw;
  c.translate(clamp(o.dragX * 0.0, 0, 0), -TORSO - NECK + 4);
  c.rotate(P.headTilt - lean * 0.5 + clamp(o.dragX * 0.0015 * P.face, -0.1, 0.1));
  c.translate(0, -58 + P.nod * 3 + Math.sin(TAU * pN * 2) * 1.6 * hAmp + br * -1.2 + clamp(o.dragY * 0.04, -4, 4));
  const hy = clamp(P.yaw + P.hyaw, -1.3, 1.3);
  if (hy < 0) c.scale(-1, 1);
  drawHead(c, d, F, {
    L, yaw: Math.min(1, Math.abs(hy)), back: P.back, v: o.v, speaking: o.speaking, blink: o.blink, t,
    dragX: o.dragX * P.face, dragY: o.dragY, seed: o.seed, nod: P.nod,
  });
  c.restore();
  if (!farBehind) drawArm(c, d, L, shF, armF, P.fhx, P.fhy, P.fhw, polF, P.fhk, P.fhr, P.fhs, P.fprop, farCol, false, t);
  drawArm(c, d, L, shN, armN, P.nhx, P.nhy, P.nhw, polN, P.nhk, P.nhr, P.nhs, P.nprop, d.topColor, false, t);
  c.restore();
  c.restore();
}

// ───────────────────────── legs ─────────────────────────
function drawLeg(c: Ctx, d: Design, L: Look, hip: V2, foot: { x: number; l: number; r: number }, pole: V2, pants: string, P: Pose, far: boolean) {
  const ax = foot.x;
  const ay = -ANKLE + foot.l;
  const k = ik2(hip.x, hip.y, ax, ay, THIGH, SHIN, pole);
  const shorts = d.bottom === "shorts" || d.bottom === "skirt";
  const skirtLen = d.bottom === "skirt" ? 1 : 0;
  const thigh = capsule(hip.x, hip.y, k.ex, k.ey, 32, 26);
  const shin = capsule(k.ex, k.ey, k.hx, k.hy, 25, 19);
  const skin = far ? mix(d.skin, "#000", 0.08) : d.skin;
  inkOnly(c, L, thigh, OL);
  inkOnly(c, L, shin, OL);
  drawShoe(c, d, L, k.hx, k.hy, foot.r, P.yaw, far, true);
  cel(c, L, shin, shorts ? skin : pants, 22, { ink: 0 });
  cel(c, L, thigh, shorts && !skirtLen ? pants : skirtLen ? skin : pants, 28, { ink: 0 });
  drawShoe(c, d, L, k.hx, k.hy, foot.r, P.yaw, far, false);
  // knee fold
  if (!inShadowMode() && !shorts) {
    c.strokeStyle = rgba(L.ink, 0.25);
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(k.ex, k.ey, 8, 0, Math.PI * 0.8);
    c.stroke();
  }
  // shorts hem
  if (d.bottom === "shorts" && !inShadowMode()) {
    const mx = lerp(hip.x, k.ex, 0.78);
    const my = lerp(hip.y, k.ey, 0.78);
    c.save();
    c.translate(mx, my);
    c.rotate(Math.atan2(k.ey - hip.y, k.ex - hip.x));
    c.fillStyle = L.ink;
    c.fillRect(-1.5, -14, 3, 28);
    c.restore();
  }
}

function drawShoe(c: Ctx, d: Design, L: Look, ax: number, ay: number, rot: number, yaw: number, far: boolean, inkPass: boolean) {
  c.save();
  c.translate(ax, ay);
  c.rotate(rot);
  const sx = lerp(0.62, 1, clamp(yaw));
  c.scale(sx, 1);
  c.translate(lerp(-4, 0, clamp(yaw)), 0);
  const shoe: PathFn = (p) => {
    p.beginPath();
    p.moveTo(-15, -9);
    p.lineTo(9, -11);
    p.quadraticCurveTo(30, -9, 40, 3);
    p.quadraticCurveTo(48, 12, 36, 15);
    p.lineTo(-14, 15);
    p.quadraticCurveTo(-22, 13, -15, -9);
    p.closePath();
  };
  if (inkPass) {
    inkOnly(c, L, shoe, OL);
  } else {
    const col = far ? mix(d.shoe, "#000", 0.12) : d.shoe;
    if (d.sandal) {
      cel(c, L, shoe, d.skin, 20, { ink: OL });
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-17, 9);
        p.lineTo(40, 9);
        p.quadraticCurveTo(48, 12, 38, 16);
        p.lineTo(-16, 16);
        p.closePath();
      }, d.shoe, 8, { ink: 2.6, flat: true });
      if (!inShadowMode()) {
        c.strokeStyle = d.shoe;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-6, -8);
        c.lineTo(6, 8);
        c.moveTo(20, -6);
        c.lineTo(8, 8);
        c.stroke();
      }
    } else {
      cel(c, L, shoe, col, 22, { ink: OL });
      if (!inShadowMode()) {
        // sole + toe cap
        c.fillStyle = rgba(L.ink, 0.85);
        c.fillRect(-15, 11, 53, 4);
        c.strokeStyle = rgba(L.ink, 0.35);
        c.lineWidth = 2;
        c.beginPath();
        c.arc(30, 4, 9, Math.PI * 1.1, Math.PI * 0.2, true);
        c.stroke();
      }
    }
  }
  c.restore();
}

// ───────────────────────── torso & clothes ─────────────────────────
function torsoPath(d: Design, yaw: number, extra = 0): PathFn {
  const th = (yaw * Math.PI) / 2;
  const cs = Math.cos(th);
  const ws = lerp(50, 92, cs) * d.shoulder;
  const wh = lerp(46, 70, cs);
  const hb = lerp(wh / 2 + d.belly * 14, wh / 2 + 2, yaw);
  const hf = lerp(wh / 2 + d.belly * 14, wh / 2 + d.belly * 30, yaw);
  return (c) => {
    c.beginPath();
    c.moveTo(-wh / 2, 12 + extra);
    c.bezierCurveTo(-hb - 4, -20, -hb, -58, -ws / 2 + 2, -TORSO + 14);
    c.quadraticCurveTo(-ws / 2, -TORSO, -ws / 2 + 18, -TORSO);
    c.lineTo(ws / 2 - 18, -TORSO);
    c.quadraticCurveTo(ws / 2, -TORSO, ws / 2 - 2, -TORSO + 14);
    c.bezierCurveTo(hf, -58, hf + 4, -20, wh / 2, 12 + extra);
    c.closePath();
  };
}

function drawLowerGarment(c: Ctx, d: Design, L: Look, P: Pose, o: DrawOpts) {
  if (d.bottom !== "skirt") return;
  const dx = clamp(o.dragX * P.face * 0.1, -14, 14);
  const wh = lerp(46, 70, Math.cos((P.yaw * Math.PI) / 2));
  cel(c, L, (p) => {
    p.beginPath();
    p.moveTo(-wh / 2, 6);
    p.quadraticCurveTo(-wh / 2 - 16 + dx, 46, -wh / 2 - 22 + dx, 74);
    p.quadraticCurveTo(0, 86, wh / 2 + 22 + dx, 74);
    p.quadraticCurveTo(wh / 2 + 16 + dx, 46, wh / 2, 6);
    p.closePath();
  }, d.bottomColor, 70, { ink: OL });
}

function drawTorso(c: Ctx, d: Design, L: Look, P: Pose, o: DrawOpts, lean: number, br: number) {
  const yaw = P.yaw;
  const cs = Math.cos((yaw * Math.PI) / 2);
  const extra = d.top === "panjabi" ? 54 : 0;
  const tp = torsoPath(d, yaw, extra);
  const dx = clamp(o.dragX * P.face * 0.12, -16, 16);
  const ws = lerp(50, 92, cs) * d.shoulder;
  if (P.back < 0.5 && d.top === "hoodie") {
    // hood bunched behind the neck
    cel(c, L, (p) => {
      p.beginPath();
      p.ellipse(-10 - yaw * 8 + dx * 0.3, -TORSO + 2, 40 * (0.6 + cs * 0.4), 22, 0, 0, TAU);
    }, mix(d.topColor, "#000", 0.08), 40, { ink: OL });
  }
  const base = d.top === "vest" ? d.topColor : d.topColor;
  cel(c, L, tp, base, 110, { ink: OL, k: 0.22 });
  if (inShadowMode()) return;
  c.save();
  tp(c);
  c.clip();
  // hem band
  if (d.top === "hoodie") {
    c.fillStyle = rgba(L.ink, 0.22);
    c.fillRect(-60, 2, 120, 12);
  }
  c.restore();
  const front = P.back < 0.5;
  if (front) {
    const side = yaw;
    if (d.top === "hoodie") {
      // kangaroo pocket
      c.beginPath();
      c.moveTo(-26 * (1 - side * 0.6), -22);
      c.lineTo(26 * (1 - side * 0.6), -22);
      c.lineTo(32 * (1 - side * 0.6), -50);
      c.lineTo(-32 * (1 - side * 0.6), -50);
      c.closePath();
      c.strokeStyle = rgba(L.ink, 0.5);
      c.lineWidth = 2.6;
      c.stroke();
      // drawstrings swing with the body
      for (const s of [-1, 1]) {
        const sx = s * 9 * (1 - side * 0.8) + 2 * side;
        const sw = clamp(dx * 0.4 + Math.sin(o.t * 3 + s) * 0.6 - lean * 6, -7, 7);
        c.beginPath();
        c.moveTo(sx, -TORSO + 6);
        c.quadraticCurveTo(sx + sw * 0.5, -TORSO + 26, sx + sw, -TORSO + 44 + br * 0.5);
        c.strokeStyle = "#fff";
        c.lineWidth = 3.4;
        c.lineCap = "round";
        c.stroke();
        c.beginPath();
        c.arc(sx + sw, -TORSO + 46, 3.2, 0, TAU);
        c.fillStyle = L.ink;
        c.fill();
      }
      // hoodie neckline
      c.beginPath();
      c.ellipse(side * 6, -TORSO + 2, 20 * (1 - side * 0.4), 8, 0, 0, Math.PI);
      c.fillStyle = mix(d.topColor, "#000", 0.35);
      c.fill();
      c.strokeStyle = rgba(L.ink, 0.9);
      c.lineWidth = 3;
      c.stroke();
    } else if (d.top === "polo") {
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-20, -TORSO);
        p.lineTo(-4, -TORSO + 4);
        p.lineTo(-12, -TORSO + 22);
        p.closePath();
        p.moveTo(20, -TORSO);
        p.lineTo(4, -TORSO + 4);
        p.lineTo(12, -TORSO + 22);
        p.closePath();
      }, d.topAccent, 10, { ink: 2.6 });
      c.strokeStyle = rgba(L.ink, 0.6);
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(0, -TORSO + 6);
      c.lineTo(0, -TORSO + 44);
      c.stroke();
      for (let i = 0; i < 2; i++) {
        c.beginPath();
        c.arc(0, -TORSO + 18 + i * 14, 2.6, 0, TAU);
        c.fillStyle = L.ink;
        c.fill();
      }
      // chest stripe
      c.fillStyle = rgba(d.topAccent, 0.9);
      c.fillRect(-46, -TORSO + 56, 92, 7);
    } else if (d.top === "vest") {
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(-ws / 2 + 4, -TORSO + 8);
        p.lineTo(-13, -TORSO);
        p.lineTo(0, -TORSO + 46);
        p.lineTo(13, -TORSO);
        p.lineTo(ws / 2 - 4, -TORSO + 8);
        p.lineTo(lerp(34, 26, side) + 2, 10);
        p.lineTo(-lerp(34, 26, side) - 2, 10);
        p.closePath();
      }, d.topAccent, 60, { ink: OL, k: 0.2 });
      // bow tie
      cel(c, L, (p) => {
        p.beginPath();
        p.moveTo(0, -TORSO + 5);
        p.lineTo(-15, -TORSO - 3);
        p.lineTo(-15, -TORSO + 13);
        p.closePath();
        p.moveTo(0, -TORSO + 5);
        p.lineTo(15, -TORSO - 3);
        p.lineTo(15, -TORSO + 13);
        p.closePath();
      }, "#d93a3a", 10, { ink: 2.4 });
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(0, -TORSO + 60 + i * 14, 2.4, 0, TAU);
        c.fillStyle = "#e9c36a";
        c.fill();
      }
    } else if (d.top === "tee") {
      c.beginPath();
      c.ellipse(side * 4, -TORSO + 2, 17, 8, 0, 0, Math.PI);
      c.strokeStyle = rgba(L.ink, 0.8);
      c.lineWidth = 3;
      c.stroke();
    } else if (d.top === "panjabi") {
      c.strokeStyle = rgba(L.ink, 0.6);
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(0, -TORSO + 4);
      c.lineTo(0, -TORSO + 56);
      c.stroke();
    }
    if (d.chain) {
      const sw = clamp(dx * 0.35 + Math.sin(o.t * 2.4) * 0.5, -8, 8);
      c.beginPath();
      c.moveTo(-14, -TORSO + 2);
      c.quadraticCurveTo(-8 + sw * 0.3, -TORSO + 38, side * 6 + sw, -TORSO + 42);
      c.quadraticCurveTo(8 + sw * 0.3, -TORSO + 38, 14, -TORSO + 2);
      c.strokeStyle = L.ink;
      c.lineWidth = 6;
      c.stroke();
      c.strokeStyle = "#f1cf55";
      c.lineWidth = 3;
      c.stroke();
      c.beginPath();
      c.arc(side * 6 + sw, -TORSO + 46, 7, 0, TAU);
      c.fillStyle = "#f1cf55";
      c.fill();
      c.strokeStyle = L.ink;
      c.lineWidth = 2.6;
      c.stroke();
    }
    // belt for trousers / jeans
    if (d.bottom === "trousers" || d.bottom === "jeans") {
      c.fillStyle = rgba(L.ink, 0.5);
      c.fillRect(-lerp(34, 24, side), 4, lerp(68, 48, side), 5);
    }
  }
}

// ───────────────────────── arms & hands ─────────────────────────
function drawArm(
  c: Ctx, d: Design, L: Look, sh: V2, fk: { a: number; e: number }, hx: number, hy: number, hw: number, pole: V2,
  hk: HandKind, hr: number, hs: number, prop: PropKind, sleeve: string, far: boolean, t: number
) {
  const f1 = { x: sh.x + Math.sin(fk.a) * UARM + Math.sin(fk.a + fk.e) * FARM, y: sh.y + Math.cos(fk.a) * UARM + Math.cos(fk.a + fk.e) * FARM };
  const tx = lerp(f1.x, sh.x + hx, clamp(hw));
  const ty = lerp(f1.y, sh.y + hy, clamp(hw));
  const k = ik2(sh.x, sh.y, tx, ty, UARM, FARM, pole);
  const long = d.top === "hoodie" || d.top === "vest";
  const upper = capsule(sh.x, sh.y, k.ex, k.ey, 22, 19);
  const fore = capsule(k.ex, k.ey, k.hx, k.hy, 18, 15);
  const skin = far ? mix(d.skin, "#000", 0.08) : d.skin;
  inkOnly(c, L, upper, OL);
  inkOnly(c, L, fore, OL);
  cel(c, L, fore, long ? sleeve : skin, 16, { ink: 0 });
  cel(c, L, upper, sleeve, 20, { ink: 0 });
  if (!inShadowMode()) {
    // cuff for long sleeves
    if (long) {
      const th = Math.atan2(k.hy - k.ey, k.hx - k.ex);
      c.save();
      c.translate(k.hx, k.hy);
      c.rotate(th);
      c.fillStyle = mix(sleeve, "#000", 0.25);
      c.fillRect(-9, -8.5, 7, 17);
      c.strokeStyle = L.ink;
      c.lineWidth = 2;
      c.strokeRect(-9, -8.5, 7, 17);
      c.restore();
    }
    // elbow crease
    c.strokeStyle = rgba(L.ink, 0.22);
    c.lineWidth = 2;
    c.beginPath();
    c.arc(k.ex, k.ey, 6, 0, Math.PI * 0.7);
    c.stroke();
  }
  const th = Math.atan2(k.hy - k.ey, k.hx - k.ex);
  drawHand(c, L, hk, skin, k.hx, k.hy, th + hr, hs, prop, t);
}

function drawHand(c: Ctx, L: Look, kind: HandKind, skin: string, wx: number, wy: number, ang: number, s: number, prop: PropKind, t: number) {
  c.save();
  c.translate(wx, wy);
  c.rotate(ang);
  c.scale(s, s);
  const palm: PathFn = (p) => {
    p.beginPath();
    rrect(p, -2, -11, 25, 22, 8);
  };
  const finger = (x: number, y: number, len: number, a: number, w = 7) => {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    cel(c, L, capsule(0, 0, len, 0, w, w - 0.8), skin, 8, { ink: 2.6, k: 0.2 });
    c.restore();
  };
  const thumb = (a: number, len = 15) => {
    c.save();
    c.translate(8, -9);
    c.rotate(a);
    cel(c, L, capsule(0, 0, len, 0, 8.6, 7.4), skin, 8, { ink: 2.8, k: 0.2 });
    c.restore();
  };
  const fan = (angs: number[], lens: number[]) => {
    const ys = [-8, -2.8, 2.8, 8];
    for (let i = 0; i < 4; i++) finger(20, ys[i], lens[i], angs[i]);
  };
  switch (kind) {
    case "open":
      thumb(-0.95);
      cel(c, L, palm, skin, 22, { ink: 2.8 });
      fan([-0.3, -0.1, 0.1, 0.3], [14, 17, 16, 13]);
      break;
    case "palm":
      thumb(-0.7);
      cel(c, L, palm, skin, 22, { ink: 2.8 });
      fan([-0.05, -0.02, 0.02, 0.05], [15, 18, 17, 14]);
      break;
    case "claw":
      thumb(-1.1, 13);
      cel(c, L, palm, skin, 22, { ink: 2.8 });
      fan([-0.55, -0.2, 0.2, 0.55], [11, 14, 13, 10]);
      break;
    case "relax":
      thumb(-0.8, 13);
      cel(c, L, palm, skin, 22, { ink: 2.8 });
      fan([0.15, 0.25, 0.35, 0.45], [11, 13, 12, 10]);
      break;
    case "fist":
    case "grip":
      cel(c, L, palm, skin, 22, { ink: 2.8 });
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(22, -8 + i * 5.3, 3.6, -Math.PI / 2, Math.PI / 2);
        c.fillStyle = skin;
        c.fill();
        c.strokeStyle = L.ink;
        c.lineWidth = 2;
        c.stroke();
      }
      thumb(kind === "grip" ? -0.2 : 0.35, 13);
      break;
    case "thumb":
      cel(c, L, palm, skin, 22, { ink: 2.8 });
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.arc(22, -4 + i * 4.5, 3.4, -Math.PI / 2, Math.PI / 2);
        c.fillStyle = skin;
        c.fill();
        c.strokeStyle = L.ink;
        c.lineWidth = 2;
        c.stroke();
      }
      thumb(-1.5, 18);
      break;
    case "point":
      cel(c, L, palm, skin, 22, { ink: 2.8 });
      for (let i = 1; i < 4; i++) {
        c.beginPath();
        c.arc(21, -3 + i * 4.8, 3.3, -Math.PI / 2, Math.PI / 2);
        c.fillStyle = skin;
        c.fill();
        c.strokeStyle = L.ink;
        c.lineWidth = 2;
        c.stroke();
      }
      finger(20, -7.5, 24, 0, 7.4);
      thumb(0.2, 12);
      break;
    case "pointcam": {
      // finger pointing straight into the lens: huge foreshortened fingertip with a nail
      cel(c, L, palm, skin, 22, { ink: 2.8 });
      for (let i = 1; i < 4; i++) {
        c.beginPath();
        c.arc(21, -3 + i * 4.8, 3.5, -Math.PI / 2, Math.PI / 2);
        c.fillStyle = skin;
        c.fill();
        c.strokeStyle = L.ink;
        c.lineWidth = 2;
        c.stroke();
      }
      const tipPulse = 1 + 0.04 * Math.sin(t * 20);
      cel(c, L, (p) => {
        p.beginPath();
        p.ellipse(19, -7, 12 * tipPulse, 10.5 * tipPulse, 0, 0, TAU);
      }, skin, 14, { ink: 3 });
      c.beginPath();
      c.ellipse(21, -7, 5.2, 4.4, 0, 0, TAU);
      c.fillStyle = mix(skin, "#fff", 0.55);
      c.fill();
      c.strokeStyle = rgba(L.ink, 0.7);
      c.lineWidth = 1.6;
      c.stroke();
      thumb(0.3, 11);
      break;
    }
  }
  if (prop !== "none") drawProp(c, L, prop, t);
  c.restore();
}

function drawProp(c: Ctx, L: Look, k: PropKind, t: number) {
  c.save();
  c.translate(12, 0);
  switch (k) {
    case "cup":
      cel(c, L, (p) => { p.beginPath(); rrect(p, 2, -12, 22, 24, 5); }, "#f6efe0", 20, { ink: 3 });
      c.fillStyle = "#d33";
      c.fillRect(2, -4, 22, 5);
      c.beginPath();
      c.arc(26, 0, 7, -Math.PI / 2, Math.PI / 2);
      c.strokeStyle = L.ink;
      c.lineWidth = 3;
      c.stroke();
      break;
    case "wallet": {
      // open + EMPTY wallet, flaps in the air
      const flap = Math.sin(t * 9) * 0.15;
      cel(c, L, (p) => { p.beginPath(); rrect(p, 0, -20, 34, 40, 5); }, "#6b3d1f", 30, { ink: 3 });
      c.fillStyle = "#2a1608";
      c.fillRect(4, -16, 26, 32);
      c.save();
      c.translate(4, -16);
      c.rotate(flap);
      cel(c, L, (p) => { p.beginPath(); rrect(p, 0, 0, 24, 14, 3); }, "#8a5126", 10, { ink: 2.2 });
      c.restore();
      break;
    }
    case "bill":
      cel(c, L, (p) => { p.beginPath(); p.moveTo(0, -18); p.lineTo(30, -16); p.lineTo(32, 20); p.lineTo(2, 18); p.closePath(); }, "#fffbe8", 24, { ink: 2.6 });
      c.strokeStyle = rgba(L.ink, 0.55);
      c.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(6, -10 + i * 8);
        c.lineTo(26, -9 + i * 8);
        c.stroke();
      }
      break;
    case "phone":
      cel(c, L, (p) => { p.beginPath(); rrect(p, 2, -15, 20, 30, 4); }, "#222", 16, { ink: 2.6 });
      c.fillStyle = "#7fd6ff";
      c.fillRect(4.5, -12, 15, 24);
      break;
    case "brush":
      c.strokeStyle = "#8a5a2a";
      c.lineWidth = 7;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-4, 0);
      c.lineTo(58, 0);
      c.stroke();
      cel(c, L, (p) => { p.beginPath(); rrect(p, 50, -17, 34, 34, 6); }, "#e23b22", 24, { ink: 3 });
      break;
    case "chili":
      cel(c, L, (p) => { p.beginPath(); p.moveTo(0, -6); p.quadraticCurveTo(38, -16, 54, 14); p.quadraticCurveTo(30, 6, 0, 8); p.closePath(); }, "#e0241b", 14, { ink: 2.8 });
      c.fillStyle = "#2f9a3a";
      c.fillRect(-6, -7, 8, 14);
      break;
    case "tray":
      cel(c, L, (p) => { p.beginPath(); rrect(p, -20, -6, 84, 9, 4); }, "#c9ccd1", 8, { ink: 2.8 });
      break;
    case "plate":
      cel(c, L, (p) => { p.beginPath(); p.ellipse(10, 0, 8, 26, 0, 0, TAU); }, "#fdfdf8", 10, { ink: 2.6 });
      break;
    case "spoon":
      c.strokeStyle = "#d8dbe0";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-2, 0);
      c.lineTo(34, 0);
      c.stroke();
      cel(c, L, (p) => { p.beginPath(); p.ellipse(40, 0, 9, 6, 0, 0, TAU); }, "#d8dbe0", 8, { ink: 2.2 });
      break;
    case "fork":
      c.strokeStyle = "#d8dbe0";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-2, 0);
      c.lineTo(34, 0);
      c.stroke();
      break;
  }
  c.restore();
}
