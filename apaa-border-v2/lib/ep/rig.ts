import { cel, capsule, ell, rrect, poly, flat, stroke, Ctx, INK, isSil } from "./draw";
import { mix, clamp, lerp, shadeOf } from "./math";
import type { Design, Mods } from "./designs";
import { FaceState, drawFace } from "./face";
import { drawProp, PropSpec } from "./props";

export const DIM = { HEAD_RY: 74, NECK: 12, TORSO: 150, UARM: 82, FARM: 76, THIGH: 98, SHIN: 96, ANKLE: 16 };
export const LEG_LEN = DIM.THIGH + DIM.SHIN + DIM.ANKLE; // 210

export type HandShape = "relaxed" | "fist" | "open" | "point" | "thumbs";
export interface Arm {
  sh: number; // upper-arm angle from straight down (+ = forward / outward)
  el: number; // elbow flexion
  hand: HandShape;
  wr?: number;
  prop?: PropSpec;
}
export interface Leg {
  th: number; // thigh angle from straight down (+ = forward)
  k: number; // knee flexion
  foot: number; // ankle pitch (+ toe down)
}
export interface Pose {
  hx: number;
  hy: number;
  rot: number;
  lean: number;
  breath: number;
  shrug: number;
  headTilt: number;
  headNod: number;
  turn: number;
  near: Arm;
  far: Arm;
  legN: Leg;
  legF: Leg;
  facing: 1 | -1;
  view: "front" | "side" | "back";
  squash: number;
  headSpin?: number;
}

export const arm = (sh = 0.08, el = 0.25, hand: HandShape = "relaxed", prop?: PropSpec): Arm => ({ sh, el, hand, prop });
export const leg = (th = 0, k = 0, foot = 0): Leg => ({ th, k, foot });

export function basePose(): Pose {
  return {
    hx: 0, hy: 0, rot: 0, lean: 0, breath: 0, shrug: 0, headTilt: 0, headNod: 0, turn: 0,
    near: arm(), far: arm(), legN: leg(), legF: leg(),
    facing: 1, view: "side", squash: 0,
  };
}
export function clonePose(p: Pose): Pose {
  return { ...p, near: { ...p.near }, far: { ...p.far }, legN: { ...p.legN }, legF: { ...p.legF } };
}

type V = { x: number; y: number };
export interface Joints {
  up: V; sc: V; nb: V;
  shN: V; shF: V; elN: V; elF: V; wrN: V; wrF: V; a2N: number; a2F: number; a1N: number; a1F: number;
  hipN: V; hipF: V; knN: V; knF: V; anN: V; anF: V;
  head: V; headRot: number;
}
const dir = (a: number) => ({ x: Math.sin(a), y: Math.cos(a) });

export function solve(d: Design, p: Pose): Joints {
  const side = p.view === "side";
  const lean = p.lean;
  const up = { x: Math.sin(lean), y: -Math.cos(lean) };
  const perp = { x: Math.cos(lean), y: Math.sin(lean) };
  const TH = DIM.TORSO;
  const shW = side ? 7 : 54 * d.fat;
  const hipW = side ? 6 : 24 * d.fat;
  const shr = p.shrug * 14;
  const sc = { x: up.x * (TH - 12 - shr), y: up.y * (TH - 12 - shr) };
  const shN = { x: sc.x + perp.x * shW, y: sc.y + perp.y * shW };
  const shF = { x: sc.x - perp.x * shW, y: sc.y - perp.y * shW };
  const doArm = (s: V, a: Arm, near: boolean) => {
    const outS = side ? 1 : near ? 1 : -1;
    const flexS = side ? 1 : near ? -1 : 1;
    const a1 = lean + outS * a.sh;
    const a2 = a1 + flexS * a.el;
    const e = { x: s.x + dir(a1).x * DIM.UARM, y: s.y + dir(a1).y * DIM.UARM };
    const w = { x: e.x + dir(a2).x * DIM.FARM, y: e.y + dir(a2).y * DIM.FARM };
    return { e, w, a1, a2 };
  };
  const an = doArm(shN, p.near, true);
  const af = doArm(shF, p.far, false);
  const doLeg = (h: V, l: Leg) => {
    const k = { x: h.x + dir(l.th).x * DIM.THIGH, y: h.y + dir(l.th).y * DIM.THIGH };
    const sa = l.th - l.k;
    const a = { x: k.x + dir(sa).x * DIM.SHIN, y: k.y + dir(sa).y * DIM.SHIN };
    return { k, a };
  };
  const hipN = { x: hipW, y: 0 };
  const hipF = { x: -hipW, y: 0 };
  const ln = doLeg(hipN, p.legN);
  const lf = doLeg(hipF, p.legF);
  const nb = { x: up.x * (TH - shr * 0.7), y: up.y * (TH - shr * 0.7) };
  const hr = lean + p.headTilt;
  const hd = { x: nb.x + Math.sin(hr) * (DIM.NECK + 64), y: nb.y - Math.cos(hr) * (DIM.NECK + 64) };
  return {
    up, sc, nb, shN, shF, elN: an.e, elF: af.e, wrN: an.w, wrF: af.w, a1N: an.a1, a1F: af.a1, a2N: an.a2, a2F: af.a2,
    hipN, hipF, knN: ln.k, knF: lf.k, anN: ln.a, anF: lf.a, head: hd, headRot: hr,
  };
}

export function toWorld(d: Design, p: Pose, pt: V): V {
  const cr = Math.cos(p.rot);
  const sr = Math.sin(p.rot);
  const x = pt.x * cr - pt.y * sr;
  const y = pt.x * sr + pt.y * cr;
  return { x: p.hx + x * d.sc * p.facing, y: p.hy + y * d.sc };
}

export interface DrawOpts {
  t: number;
  lag: V; // secondary-motion drag (hair / cloth) in world px
  mods?: Mods;
  seed?: number;
  tint?: string | null;
}

/* ---------------- parts ---------------- */

function footShape(c: Ctx) {
  c.moveTo(-15, -12);
  c.lineTo(8, -14);
  c.quadraticCurveTo(26, -12, 38, 6);
  c.quadraticCurveTo(43, 16, 32, 17);
  c.lineTo(-15, 17);
  c.quadraticCurveTo(-22, 17, -22, 8);
  c.closePath();
}

function drawLeg(ctx: Ctx, d: Design, p: Pose, J: Joints, near: boolean, o: DrawOpts) {
  const l = near ? p.legN : p.legF;
  const h = near ? J.hipN : J.hipF;
  const k = near ? J.knN : J.knF;
  const a = near ? J.anN : J.anF;
  const cast = !!o.mods?.legCast && near;
  const col = d.outfit === "saree" ? d.skin : d.bottom;
  const colS = d.outfit === "saree" ? d.skinS : d.bottomS;
  const wide = d.outfit === "panjabi" ? 3 : 0;
  cel(ctx, (c) => capsule(c, h.x, h.y, k.x, k.y, 21 + wide, 17 + wide), cast ? "#f3f1ea" : col, cast ? "#c9c6bd" : colS, 5, 10);
  cel(ctx, (c) => capsule(c, k.x, k.y, a.x, a.y, 17 + wide, 12 + wide * 0.6), cast ? "#f3f1ea" : col, cast ? "#c9c6bd" : colS, 5, 9);
  // foot
  const fd = p.view !== "side" ? (near ? 1 : -1) : 1;
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(fd, 1);
  ctx.rotate(l.foot);
  cel(ctx, footShape, d.shoe, shadeOf(d.shoe, 0.35), 5, 7);
  if (!isSil()) {
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.lineTo(34, 12);
    ctx.stroke();
  }
  ctx.restore();
}

function torsoPath(d: Design, p: Pose) {
  const side = p.view === "side";
  const hs = (side ? 37 : 60) * d.fat;
  const hw = (side ? 31 : 47) * d.fat;
  const hp = (side ? 34 : 52) * d.fat;
  const TH = DIM.TORSO;
  return {
    hs, hw, hp,
    path: (c: Ctx) => {
      c.moveTo(-hp, 4);
      c.lineTo(hp, 4);
      c.bezierCurveTo(hp + 2, -20, hw, -40, hw + 2, -62);
      c.bezierCurveTo(hw + 4, -90, hs, -110, hs, -TH + 16);
      c.quadraticCurveTo(hs, -TH, hs - 18, -TH);
      c.lineTo(-(hs - 18), -TH);
      c.quadraticCurveTo(-hs, -TH, -hs, -TH + 16);
      c.bezierCurveTo(-hs, -110, -hw - 4, -90, -hw - 2, -62);
      c.bezierCurveTo(-hw, -40, -hp - 2, -20, -hp, 4);
      c.closePath();
    },
  };
}

function drawSkirt(ctx: Ctx, d: Design, p: Pose, J: Joints, o: DrawOpts) {
  if (d.outfit !== "saree" && d.outfit !== "panjabi" && d.outfit !== "coat") return;
  const { hp } = torsoPath(d, p);
  const ax = (J.anN.x + J.anF.x) / 2;
  const kx = (J.knN.x + J.knF.x) / 2;
  const ky = (J.knN.y + J.knF.y) / 2;
  const lagx = clamp(o.lag.x * 0.7, -40, 40);
  let hemY: number;
  let hw: number;
  let hx: number;
  if (d.outfit === "saree") {
    hemY = Math.min(J.anN.y, J.anF.y) - 12;
    hw = 58 + Math.abs(J.anN.x - J.anF.x) * 0.35;
    hx = ax * 0.9;
  } else if (d.outfit === "panjabi") {
    hemY = ky + 10;
    hw = 62;
    hx = kx;
  } else {
    hemY = ky - 6;
    hw = 60;
    hx = kx;
  }
  const rot = p.rot;
  void rot;
  ctx.save();
  const sway = Math.sin(o.t * 2.2 + (o.seed ?? 0)) * 3;
  const path = (c: Ctx) => {
    c.moveTo(-hp - 2, -6);
    c.lineTo(hp + 2, -6);
    c.bezierCurveTo(hp + 8, hemY * 0.35, hx + hw + lagx * 0.5 + sway, hemY * 0.7, hx + hw + lagx + sway, hemY);
    c.quadraticCurveTo(hx + lagx * 0.8, hemY + 12 + Math.abs(lagx) * 0.15, hx - hw + lagx, hemY);
    c.bezierCurveTo(hx - hw + lagx * 0.5 - sway, hemY * 0.7, -hp - 8, hemY * 0.35, -hp - 2, -6);
    c.closePath();
  };
  const fill = d.outfit === "saree" ? d.top : d.outfit === "coat" ? d.top : d.top;
  cel(ctx, path, fill, d.topS, 5, 14);
  if (!isSil()) {
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    if (d.outfit === "saree") {
      ctx.fillStyle = d.trim ?? "#2b6cb0";
      ctx.fillRect(-200, hemY - 22, 400, 40);
      ctx.strokeStyle = d.topS;
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 14, 0);
        ctx.quadraticCurveTo(i * 20 + lagx * 0.2, hemY * 0.5, i * 26 + lagx * 0.6, hemY - 22);
        ctx.stroke();
      }
    } else {
      ctx.strokeStyle = d.topS;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(lagx * 0.1, hemY - 6);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    path(ctx);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawTorso(ctx: Ctx, d: Design, p: Pose, J: Joints, o: DrawOpts) {
  const side = p.view === "side";
  const T = torsoPath(d, p);
  const TH = DIM.TORSO;
  ctx.save();
  ctx.rotate(p.lean);
  const b = 1 + p.breath * 0.013;
  ctx.scale(b, 1 + p.breath * 0.016);
  const base = d.outfit === "saree" ? d.inner ?? d.top : d.top;
  const baseS = d.outfit === "saree" ? shadeOf(base, 0.3) : d.topS;
  cel(ctx, T.path, base, baseS, 5.5, 15);
  if (!isSil() && p.view !== "back") {
    ctx.save();
    ctx.beginPath();
    T.path(ctx);
    ctx.clip();
    const sh = baseS;
    if (d.outfit === "jacket") {
      if (!side) {
        cel(ctx, (c) => poly(c, [[-16, -TH - 2], [16, -TH - 2], [13, 6], [-13, 6]]), d.inner ?? "#fff", shadeOf(d.inner ?? "#fff", 0.2), 0, 8);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-16, -TH);
        ctx.lineTo(-13, 6);
        ctx.moveTo(16, -TH);
        ctx.lineTo(13, 6);
        ctx.stroke();
        ctx.fillStyle = d.trim ?? "#fff";
        ctx.fillRect(-90, -20, 180, 24);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-90, -20);
        ctx.lineTo(90, -20);
        ctx.stroke();
      } else {
        ctx.fillStyle = d.inner ?? "#fff";
        ctx.fillRect(14, -TH, 40, TH + 6);
      }
    } else if (d.outfit === "saree") {
      // pallu: diagonal drape with border
      const w = 34;
      const pallu = (c: Ctx) => poly(c, [[-T.hs - 6, -TH - 4], [-T.hs + w, -TH - 4], [T.hp + 6, 4], [T.hp - w + 6, 8]]);
      cel(ctx, pallu, d.top, d.topS, 4, 10);
      ctx.strokeStyle = d.trim ?? "#2b6cb0";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-T.hs + w + 2, -TH);
      ctx.lineTo(T.hp + 2, 4);
      ctx.stroke();
    } else if (d.outfit === "panjabi" || d.outfit === "shirt") {
      ctx.strokeStyle = sh;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -TH + 18);
      ctx.lineTo(0, 6);
      ctx.stroke();
      ctx.fillStyle = d.trim ?? "#fff";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, -TH + 38 + i * 26, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, -TH);
      ctx.lineTo(0, -TH + 18);
      ctx.lineTo(14, -TH);
      ctx.stroke();
    } else if (d.outfit === "coat") {
      ctx.fillStyle = d.inner ?? "#6aa7d8";
      ctx.beginPath();
      poly(ctx, [[-18, -TH], [18, -TH], [14, 6], [-14, 6]]);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, -TH);
      ctx.lineTo(-14, 6);
      ctx.moveTo(18, -TH);
      ctx.lineTo(14, 6);
      ctx.stroke();
    } else {
      ctx.strokeStyle = sh;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -TH + 4, 26, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
    ctx.restore();
  } else if (!isSil() && p.view === "back") {
    ctx.strokeStyle = d.topS;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -TH + 6);
    ctx.lineTo(0, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHand(ctx: Ctx, d: Design, shape: HandShape, a2: number, wr: number, ts: number, wrist: V) {
  ctx.save();
  ctx.translate(wrist.x, wrist.y);
  ctx.rotate(-a2 + wr);
  const S = d.skin;
  const SS = d.skinS;
  const fist = () => cel(ctx, (c) => ell(c, 0, 14, 14.5, 15), S, SS, 5, 8);
  const thumb = (x2: number, y2: number) => cel(ctx, (c) => capsule(c, ts * 8, 6, x2, y2, 5.5, 4.8), S, SS, 4.5, 5);
  const finger = (x: number, y: number, x2: number, y2: number) => cel(ctx, (c) => capsule(c, x, y, x2, y2, 4.2, 3.7), S, SS, 4, 4);
  if (shape === "open") {
    cel(ctx, (c) => ell(c, 0, 13, 13.5, 12), S, SS, 5, 8);
    const xs = [-9, -3, 3, 9];
    xs.forEach((x, i) => finger(x, 20, x * 1.9, 41 - Math.abs(i - 1.5) * 3));
    thumb(ts * 21, 24);
  } else if (shape === "point") {
    fist();
    finger(-ts * 3, 22, -ts * 3, 53);
    thumb(ts * 13, 19);
  } else if (shape === "fist") {
    fist();
    if (!isSil()) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 7 - ts * 2, 22);
        ctx.lineTo(i * 7 - ts * 2, 28);
        ctx.stroke();
      }
    }
    thumb(ts * 12, 22);
  } else if (shape === "thumbs") {
    fist();
    thumb(ts * 6, -9);
  } else {
    cel(ctx, (c) => ell(c, 0, 13, 12.5, 14.5), S, SS, 5, 8);
    thumb(ts * 12, 21);
  }
  ctx.restore();
}

function drawArm(ctx: Ctx, d: Design, p: Pose, J: Joints, near: boolean, o: DrawOpts) {
  const a = near ? p.near : p.far;
  const s = near ? J.shN : J.shF;
  const e = near ? J.elN : J.elF;
  const w = near ? J.wrN : J.wrF;
  const a2 = near ? J.a2N : J.a2F;
  const long = d.sleeve === "long";
  const cast = !!o.mods?.cast && near;
  const sleeve = d.outfit === "saree" ? d.inner ?? d.top : d.top;
  const sleeveS = shadeOf(sleeve, 0.3);
  const ts = p.view !== "side" ? (near ? -1 : 1) : 1;
  // upper arm
  cel(ctx, (c) => capsule(c, s.x, s.y, e.x, e.y, 15, 13), d.skin, d.skinS, 5, 8);
  const f = long ? 1 : 0.62;
  cel(ctx, (c) => capsule(c, s.x, s.y, s.x + (e.x - s.x) * f, s.y + (e.y - s.y) * f, 16, 14), sleeve, sleeveS, 5, 9);
  // forearm
  if (cast) {
    cel(ctx, (c) => capsule(c, e.x, e.y, w.x, w.y, 20, 18), "#f6f4ee", "#cfcbc0", 5, 11);
    if (!isSil()) {
      ctx.strokeStyle = "#8c8a84";
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i++) {
        const q = i / 4;
        const x = lerp(e.x, w.x, q);
        const y = lerp(e.y, w.y, q);
        const nx = Math.cos(a2) * 18;
        const ny = -Math.sin(a2) * 18;
        ctx.beginPath();
        ctx.moveTo(x - nx, y - ny);
        ctx.lineTo(x + nx, y + ny);
        ctx.stroke();
      }
      ctx.fillStyle = "#3aa0d8";
      ctx.font = "700 13px sans-serif";
      ctx.save();
      ctx.translate(lerp(e.x, w.x, 0.5), lerp(e.y, w.y, 0.5));
      ctx.rotate(-a2 + Math.PI / 2 + (p.view !== "side" ? 0 : 0));
      ctx.fillText("GWS", -14, 4);
      ctx.restore();
    }
  } else {
    cel(ctx, (c) => capsule(c, e.x, e.y, w.x, w.y, 13, 11), d.skin, d.skinS, 5, 8);
    if (long) {
      cel(ctx, (c) => capsule(c, e.x, e.y, lerp(e.x, w.x, 0.9), lerp(e.y, w.y, 0.9), 14.5, 13), sleeve, sleeveS, 5, 9);
    }
  }
  if (o.mods?.sling && near) {
    cel(ctx, (c) => poly(c, [[e.x - 14, e.y + 6], [w.x + 16, w.y + 6], [w.x + 6, w.y + 36], [e.x - 6, e.y + 30]]), "#d8c8a0", "#b3a278", 4, 8);
  }
  // prop sits in the hand: drawn before fingers so hands really grip
  if (a.prop) {
    const grip = { x: w.x + Math.sin(a2) * 12, y: w.y + Math.cos(a2) * 12 };
    ctx.save();
    ctx.translate(grip.x, grip.y);
    const follow = a.prop.follow;
    ctx.rotate((follow ? Math.PI - a2 : 0) + (a.prop.rot ?? 0));
    drawProp(ctx, a.prop, o.t);
    ctx.restore();
  }
  drawHand(ctx, d, a.hand, a2, a.wr ?? 0, ts, w);
}

/* ---------------- hair & head ---------------- */

function hairBack(ctx: Ctx, d: Design, lag: V) {
  if (d.hairStyle === "bob") {
    cel(ctx, (c) => {
      c.moveTo(-72, -20);
      c.bezierCurveTo(-82, -86, 80, -86, 72, -20);
      c.lineTo(76 + lag.x * 0.5, 46 + lag.y * 0.2);
      c.quadraticCurveTo(0, 74 + lag.y * 0.3, -76 + lag.x * 0.5, 46);
      c.closePath();
    }, d.hair, d.hairS, 5, 14);
  } else if (d.hairStyle === "bun") {
    cel(ctx, (c) => ell(c, 0 + lag.x * 0.15, -96 + lag.y * 0.1, 24, 22), d.hair, d.hairS, 5, 8);
  }
}

function hairFront(ctx: Ctx, d: Design, lag: V, t: number) {
  const H = d.hair;
  const HS = d.hairS;
  const lx = lag.x * 0.35;
  const ly = lag.y * 0.25;
  switch (d.hairStyle) {
    case "quiff": {
      cel(ctx, (c) => {
        c.moveTo(-70, -6);
        c.bezierCurveTo(-78, -64, -40, -88, 4, -88);
        c.bezierCurveTo(50, -88, 78, -62, 70, -6);
        c.bezierCurveTo(66, -34, 54, -46, 34, -50);
        c.bezierCurveTo(14, -40, -22, -42, -46, -30);
        c.bezierCurveTo(-58, -22, -64, -14, -70, -6);
        c.closePath();
      }, H, HS, 5, 12);
      // swooping quiff
      cel(ctx, (c) => {
        c.moveTo(-50, -70);
        c.bezierCurveTo(-40 + lx, -106 + ly, 30 + lx, -112 + ly, 72 + lx * 1.6, -78 + ly);
        c.bezierCurveTo(60 + lx, -66, 44, -62, 26, -64);
        c.bezierCurveTo(4, -76, -26, -78, -50, -70);
        c.closePath();
      }, H, HS, 5, 12);
      break;
    }
    case "bob": {
      cel(ctx, (c) => {
        c.moveTo(-74, -2);
        c.bezierCurveTo(-84, -84, 84, -84, 74, -2);
        c.bezierCurveTo(74, -26, 56, -50, 30, -56);
        c.bezierCurveTo(10, -44, -36, -46, -50, -30);
        c.bezierCurveTo(-62, -24, -70, -14, -74, -2);
        c.closePath();
      }, H, HS, 5, 12);
      for (const s of [-1, 1]) {
        cel(ctx, (c) => {
          c.moveTo(s * 58, -40);
          c.bezierCurveTo(s * 86, -30, s * 84, 20, s * (76 + lx * 0.2), 50 + ly);
          c.quadraticCurveTo(s * 62, 54, s * 56, 30);
          c.bezierCurveTo(s * 54, 4, s * 54, -24, s * 58, -40);
          c.closePath();
        }, H, HS, 5, 10);
      }
      if (d.hairAccent) {
        cel(ctx, (c) => {
          c.moveTo(-14, -82);
          c.quadraticCurveTo(0, -60, -30, -46);
          c.quadraticCurveTo(-14, -62, -4, -82);
          c.closePath();
        }, d.hairAccent, d.hairAccent, 0, 0);
      }
      break;
    }
    case "short":
    case "side": {
      cel(ctx, (c) => {
        c.moveTo(-70, -6);
        c.bezierCurveTo(-78, -78, 78, -78, 70, -6);
        c.lineTo(62, -30);
        for (let i = 0; i < 6; i++) c.lineTo(48 - i * 19 + lx * (i / 6), -46 - (i % 2) * 8);
        c.lineTo(-62, -30);
        c.closePath();
      }, H, HS, 5, 12);
      break;
    }
    case "bun": {
      cel(ctx, (c) => {
        c.moveTo(-70, -4);
        c.bezierCurveTo(-78, -84, 78, -84, 70, -4);
        c.bezierCurveTo(60, -40, 20, -52, 0, -58);
        c.bezierCurveTo(-20, -52, -60, -40, -70, -4);
        c.closePath();
      }, H, HS, 5, 12);
      break;
    }
    case "topi": {
      cel(ctx, (c) => {
        c.moveTo(-60, -34);
        c.bezierCurveTo(-64, -92, 64, -92, 60, -34);
        c.quadraticCurveTo(0, -44, -60, -34);
        c.closePath();
      }, d.capColor ?? "#f1ead6", shadeOf(d.capColor ?? "#f1ead6", 0.22), 5, 12);
      if (!isSil()) {
        ctx.strokeStyle = shadeOf(d.capColor ?? "#f1ead6", 0.35);
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 22, -41);
          ctx.lineTo(i * 14, -80);
          ctx.stroke();
        }
      }
      break;
    }
    case "cap": {
      cel(ctx, (c) => {
        c.moveTo(-68, -30);
        c.bezierCurveTo(-72, -96, 72, -96, 68, -30);
        c.closePath();
      }, d.capColor ?? "#ddd", shadeOf(d.capColor ?? "#ddd", 0.25), 5, 12);
      cel(ctx, (c) => {
        c.moveTo(8, -36);
        c.quadraticCurveTo(70, -52, 96, -30);
        c.quadraticCurveTo(60, -28, 8, -26);
        c.closePath();
      }, shadeOf(d.capColor ?? "#ddd", 0.15), shadeOf(d.capColor ?? "#ddd", 0.4), 5, 8);
      break;
    }
    default: {
      cel(ctx, (c) => {
        c.moveTo(-68, -12);
        c.bezierCurveTo(-72, -40, -62, -50, -52, -50);
        c.lineTo(-62, -12);
        c.closePath();
        c.moveTo(68, -12);
        c.bezierCurveTo(72, -40, 62, -50, 52, -50);
        c.lineTo(62, -12);
        c.closePath();
      }, H, HS, 4, 6);
    }
  }
  void t;
}

function drawBandage(ctx: Ctx, amount: number, lag: V, t: number) {
  if (amount <= 0.02 || isSil()) return;
  ctx.save();
  const dome = (c: Ctx) => {
    c.moveTo(-70, -16);
    c.bezierCurveTo(-76, -98, 76, -98, 70, -16);
    c.quadraticCurveTo(40, -36, 0, -30);
    c.quadraticCurveTo(-40, -36, -70, -16);
    c.closePath();
  };
  ctx.save();
  ctx.beginPath();
  dome(ctx);
  ctx.clip();
  const n = Math.ceil(amount * 8);
  for (let i = 0; i < n; i++) {
    const a = Math.min(1, amount * 8 - i);
    const y = -92 + i * 11;
    ctx.fillStyle = i % 2 ? "#ece9e0" : "#fbfaf6";
    ctx.beginPath();
    ctx.moveTo(-90, y + 24);
    ctx.lineTo(-90 + 180 * a, y - 6 + 24 - 24 * a);
    ctx.lineTo(-90 + 180 * a, y + 8 + 24 - 24 * a);
    ctx.lineTo(-90, y + 36);
    ctx.fill();
  }
  ctx.restore();
  if (amount > 0.99) {
    cel(ctx, dome, "#f7f5ef", "#d2cfc4", 5, 13);
    ctx.save();
    ctx.beginPath();
    dome(ctx);
    ctx.clip();
    ctx.strokeStyle = "#bdb9ad";
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-90, -80 + i * 14);
      ctx.lineTo(90, -52 + i * 14 - 20);
      ctx.stroke();
    }
    ctx.restore();
    // loose tail
    cel(ctx, (c) => {
      c.moveTo(60, -38);
      c.quadraticCurveTo(84 + lag.x * 0.4, -22, 78 + lag.x * 0.6, 4 + Math.sin(t * 3) * 3);
      c.lineTo(66 + lag.x * 0.5, 2);
      c.quadraticCurveTo(70, -20, 52, -34);
      c.closePath();
    }, "#f7f5ef", "#d2cfc4", 4, 5);
  } else {
    ctx.beginPath();
    dome(ctx);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBeardStubble(ctx: Ctx, d: Design) {
  if (d.beard !== "stubble" || isSil()) return;
  ctx.save();
  ctx.beginPath();
  headPath(ctx);
  ctx.clip();
  ctx.fillStyle = "rgba(40,28,52,0.34)";
  ctx.beginPath();
  ctx.moveTo(-70, 20);
  ctx.quadraticCurveTo(-36, 34, -26, 52);
  ctx.quadraticCurveTo(0, 36, 26, 52);
  ctx.quadraticCurveTo(36, 34, 70, 20);
  ctx.lineTo(70, 90);
  ctx.lineTo(-70, 90);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function headPath(c: Ctx) {
  c.moveTo(0, -74);
  c.bezierCurveTo(46, -74, 70, -42, 68, -2);
  c.bezierCurveTo(66, 36, 40, 74, 0, 74);
  c.bezierCurveTo(-40, 74, -66, 36, -68, -2);
  c.bezierCurveTo(-70, -42, -46, -74, 0, -74);
  c.closePath();
}

function drawHead(ctx: Ctx, d: Design, p: Pose, face: FaceState, J: Joints, o: DrawOpts) {
  const skin = d.skin;
  const lag = o.lag;
  ctx.save();
  ctx.translate(J.head.x, J.head.y);
  ctx.rotate(J.headRot + (p.headSpin ?? 0));
  const back = p.view === "back";
  const mods = o.mods;
  if (!back) hairBack(ctx, d, lag);
  else hairBack(ctx, d, lag);
  // ears
  for (const s of [-1, 1]) cel(ctx, (c) => ell(c, s * 68, 6, 11, 15), skin, d.skinS, 4.5, 5);
  const skinNow = mix(mix(skin, "#dfe8ff", face.pale * 0.45), "#e24a3a", face.red * 0.38);
  const skinS = mix(mix(d.skinS, "#dfe8ff", face.pale * 0.35), "#b02a28", face.red * 0.3);
  cel(ctx, headPath, skinNow, skinS, 5.5, 16);
  drawBeardStubble(ctx, d);
  if (back) {
    cel(ctx, (c) => {
      c.moveTo(-70, -4);
      c.bezierCurveTo(-80, -100, 80, -100, 70, -4);
      c.bezierCurveTo(66, 36, 40, 56, 0, 58);
      c.bezierCurveTo(-40, 56, -66, 36, -70, -4);
      c.closePath();
    }, d.hairStyle === "bald" ? d.skin : d.hairStyle === "topi" || d.hairStyle === "cap" ? d.capColor ?? d.hair : d.hair, d.hairS, 5, 14);
  } else {
    drawFace(ctx, d, face, skin, { turn: p.turn, nod: p.headNod, t: o.t, seed: o.seed ?? 0 }, mods);
    hairFront(ctx, d, lag, o.t);
  }
  if (!back && mods?.headBandage) drawBandage(ctx, 1, lag, o.t);
  if (!back && mods?.bandageWrap) drawBandage(ctx, mods.bandageWrap, lag, o.t);
  if (!back && mods?.bandAid && !isSil()) {
    ctx.save();
    ctx.translate(-40, 28);
    ctx.rotate(-0.5);
    cel(ctx, (c) => rrect(c, -18, -7, 36, 14, 6), "#f3cfa6", "#d6a878", 3.5, 4);
    ctx.fillStyle = "#e9b98a";
    ctx.fillRect(-5, -7, 10, 14);
    ctx.restore();
  }
  ctx.restore();
}

function drawNeck(ctx: Ctx, d: Design, p: Pose, J: Joints) {
  const n0 = J.nb;
  cel(ctx, (c) => capsule(c, n0.x, n0.y + 8, J.head.x, J.head.y + 20, 17, 17), d.skin, d.skinS, 5, 9);
}

function drawScarf(ctx: Ctx, d: Design, p: Pose, J: Joints, o: DrawOpts) {
  if (!d.scarf) return;
  const n = J.nb;
  const lx = clamp(o.lag.x * 0.5, -30, 30);
  const w = Math.sin(o.t * 5) * 3;
  cel(ctx, (c) => capsule(c, n.x - 24, n.y + 10, n.x + 24, n.y + 10, 12, 12), d.scarf!, shadeOf(d.scarf!, 0.3), 5, 8);
  for (const s of [0, 1]) {
    const x0 = n.x + (s ? 16 : -6);
    const y0 = n.y + 16;
    cel(ctx, (c) => {
      c.moveTo(x0, y0);
      c.lineTo(x0 + 26, y0);
      c.lineTo(x0 + 30 + lx * (1 + s * 0.3) + w, y0 + 86 + s * 12);
      c.lineTo(x0 + 6 + lx * (1 + s * 0.3) + w, y0 + 90 + s * 12);
      c.closePath();
    }, d.scarf!, shadeOf(d.scarf!, 0.3), 4.5, 8);
    if (!isSil()) {
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0 + 3 + lx * 0.5, y0 + 30);
      ctx.lineTo(x0 + 28 + lx * 0.5, y0 + 30);
      ctx.moveTo(x0 + 4 + lx * 0.9, y0 + 58);
      ctx.lineTo(x0 + 29 + lx * 0.9, y0 + 58);
      ctx.stroke();
    }
  }
}

/* ---------------- character ---------------- */

export function drawCharacter(ctx: Ctx, d: Design, p: Pose, face: FaceState, o: DrawOpts) {
  const J = solve(d, p);
  ctx.save();
  ctx.translate(p.hx, p.hy);
  ctx.scale(p.facing * d.sc, d.sc);
  if (p.squash) {
    const G = 190;
    ctx.translate(0, G);
    ctx.scale(1 + p.squash * 0.55, 1 - p.squash);
    ctx.translate(0, -G);
  }
  ctx.rotate(p.rot);
  const side = p.view === "side";
  if (side) drawArm(ctx, d, p, J, false, o);
  drawLeg(ctx, d, p, J, false, o);
  drawLeg(ctx, d, p, J, true, o);
  drawSkirt(ctx, d, p, J, o);
  drawTorso(ctx, d, p, J, o);
  if (!side) drawArm(ctx, d, p, J, false, o);
  drawNeck(ctx, d, p, J);
  drawScarf(ctx, d, p, J, o);
  drawHead(ctx, d, p, face, J, o);
  drawArm(ctx, d, p, J, true, o);
  ctx.restore();
}
