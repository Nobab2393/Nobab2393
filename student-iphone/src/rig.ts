import { clamp, mixColor } from "./math";
import { drawHead, type Face, type HeadColors } from "./face";
import type { Mouth } from "./lipsync";

export interface Design extends HeadColors {
  name: string;
  top: string;
  topSh: string;
  topIn: string;
  pants: string;
  pantsSh: string;
  shoe: string;
  shoeSh: string;
  sole: string;
  outfit: "hoodie" | "polo";
}

export const HERO: Design = {
  name: "রাফি (Rafi)",
  skin: "#e3a468",
  skinSh: "#c47e45",
  hair: "#1f1a33",
  hairHi: "#4a4478",
  outline: "#1b1326",
  eyeWhite: "#fffdf7",
  iris: "#5a3a22",
  mouthIn: "#5e1727",
  tongue: "#ef6f7e",
  blush: "#ee6f62",
  hairStyle: "quiff",
  top: "#f6b92a",
  topSh: "#d18d10",
  topIn: "#9a6208",
  pants: "#3d6cb3",
  pantsSh: "#2b4d8a",
  shoe: "#fbf8f0",
  shoeSh: "#cbc3b3",
  sole: "#e34b4b",
  outfit: "hoodie",
};

export const ROOMIE: Design = {
  ...HERO,
  name: "তুহিন (Tuhin)",
  skin: "#c98d5a",
  skinSh: "#a86d3c",
  hair: "#2a1a14",
  hairHi: "#5b3f33",
  iris: "#2f1f16",
  hairStyle: "curly",
  glasses: true,
  beard: false,
  top: "#3fb58a",
  topSh: "#2b8a68",
  topIn: "#1f6b50",
  pants: "#6b6f7e",
  pantsSh: "#4b4e5c",
  shoe: "#e9e1d0",
  shoeSh: "#b8ad98",
  sole: "#444",
  outfit: "polo",
};

export interface V2 {
  x: number;
  y: number;
}
export interface ArmPose {
  ang: number; // 0 = hanging, +pi/2 = forward, pi = up
  reach: number; // 0..1 of full length
  wx: number;
  wy: number;
  w: number; // blend to world target
  hand: "open" | "fist" | "point" | "flat";
  hold: string; // '', calc, note, phone, marker, cup
  osc: number;
  oscF: number;
  rot: number;
}
export interface FootPose {
  x: number;
  y: number; // lift
  rot: number;
}
export interface Pose {
  hipX: number;
  crouch: number;
  rootY: number;
  lean: number;
  breath: number;
  headTilt: number;
  headNod: number;
  turn: number;
  squash: number;
  footL: FootPose;
  footR: FootPose;
  armL: ArmPose;
  armR: ArmPose;
}

export const defArm = (): ArmPose => ({ ang: 0.1, reach: 0.96, wx: 0, wy: 0, w: 0, hand: "open", hold: "", osc: 0, oscF: 12, rot: 0 });
export const defPose = (): Pose => ({
  hipX: 0, crouch: 6, rootY: 0, lean: 0, breath: 0, headTilt: 0, headNod: 0, turn: 0, squash: 1,
  footL: { x: -52, y: 0, rot: 0 }, footR: { x: 52, y: 0, rot: 0 }, armL: defArm(), armR: defArm(),
});

export interface PropState {
  calcText: string;
  phone: "dark" | "feed" | "qr";
  cupSteam: boolean;
}
export interface CharOpts {
  x: number;
  y: number;
  facing: number;
  t: number;
  lagX: number;
  lagY: number;
  blink: number;
  mouth: Mouth & { energy: number };
  tint: string;
  tintAmt: number;
  props: PropState;
  seed: number;
  shadowAlpha?: number;
  scale?: number;
  back?: boolean;
}
export interface Anchors {
  head: V2;
  handL: V2;
  handR: V2;
  chest: V2;
  footL: V2;
  footR: V2;
}

const S = 0.85;
export const HIP_H = 310;
const ANK = 28;
const TH = 150;
const SHN = 150;
const TORSO = 185;
const SW = 78;
const A1 = 118;
const A2 = 108;
const LIGHT = { x: 0.55, y: -0.83 }; // direction TOWARDS the light (window: upper right)

function ik(a: V2, t: V2, l1: number, l2: number, pref: V2): { mid: V2; end: V2 } {
  const dx = t.x - a.x;
  const dy = t.y - a.y;
  const d0 = Math.hypot(dx, dy) || 1;
  const d = clamp(d0, Math.abs(l1 - l2) + 2, l1 + l2 - 0.5);
  const ux = dx / d0;
  const uy = dy / d0;
  const aa = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - aa * aa));
  const px = a.x + ux * aa;
  const py = a.y + uy * aa;
  const nx = -uy;
  const ny = ux;
  const c1 = { x: px + nx * h, y: py + ny * h };
  const c2 = { x: px - nx * h, y: py - ny * h };
  const d1 = (c1.x - px) * pref.x + (c1.y - py) * pref.y;
  const d2 = (c2.x - px) * pref.x + (c2.y - py) * pref.y;
  return { mid: d1 >= d2 ? c1 : c2, end: { x: a.x + ux * d, y: a.y + uy * d } };
}

export function drawCharacter(ctx: CanvasRenderingContext2D, d: Design, pose: Pose, face: Face, o: CharOpts): Anchors {
  const facing = o.facing;
  const sc = (o.scale ?? 1) * S;
  const pal = (c: string) => (o.tintAmt > 0.001 ? mixColor(c, o.tint, o.tintAmt) : c);
  const OUT = d.outline;
  const sideLocal = -facing; // local-x sign of the shadow side (light from world right)
  const lL = { x: LIGHT.x * facing, y: LIGHT.y };
  const sq = pose.squash;
  const lift = pose.rootY;

  const anchors: Anchors = { head: { x: 0, y: 0 }, handL: { x: 0, y: 0 }, handR: { x: 0, y: 0 }, chest: { x: 0, y: 0 }, footL: { x: 0, y: 0 }, footR: { x: 0, y: 0 } };
  const toWorld = (p: V2): V2 => ({ x: o.x + facing * sc * (1 + (1 - sq) * 0.5) * p.x, y: o.y + sc * sq * p.y });

  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(facing * sc * (1 + (1 - sq) * 0.5), sc * sq);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // ---------- ground shadows (cast + contact) ----------
  const sa = (o.shadowAlpha ?? 0.26) * clamp(1 - lift / 260, 0.25, 1);
  const shrink = clamp(1 - lift / 400, 0.5, 1);
  ctx.fillStyle = `rgba(30,14,50,${sa})`;
  ctx.beginPath();
  ctx.ellipse(sideLocal * 105 * shrink, 6, 120 * shrink, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(sideLocal * 215 * shrink, 6, 38 * shrink, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const f of [pose.footL, pose.footR]) {
    const k = clamp(1 - (f.y + lift) / 90, 0, 1);
    ctx.fillStyle = `rgba(20,8,36,${0.22 + 0.34 * k})`;
    ctx.beginPath();
    ctx.ellipse(f.x + 8, 5, 54 * (0.7 + 0.3 * k), 11 * (0.6 + 0.4 * k), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------- skeleton ----------
  const hip: V2 = { x: pose.hipX, y: -(HIP_H - pose.crouch + pose.rootY) };
  const hipL: V2 = { x: hip.x - 32, y: hip.y };
  const hipR: V2 = { x: hip.x + 32, y: hip.y };
  const L = pose.lean;
  const u: V2 = { x: Math.cos(L), y: Math.sin(L) };
  const v: V2 = { x: Math.sin(L), y: -Math.cos(L) };
  const br = pose.breath;
  const tp = (a: number, b: number): V2 => ({ x: hip.x + u.x * a + v.x * b, y: hip.y + u.y * a + v.y * b });

  const limbShade = (pts: V2[], w: number, col: string, shCol: string) => {
    ctx.lineWidth = w * 0.44;
    ctx.strokeStyle = shCol;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      let nx = -dy / len;
      let ny = dx / len;
      if (nx * lL.x + ny * lL.y > 0) {
        nx = -nx;
        ny = -ny;
      }
      const off = w * 0.27;
      ctx.beginPath();
      ctx.moveTo(a.x + nx * off, a.y + ny * off);
      ctx.lineTo(b.x + nx * off, b.y + ny * off);
      ctx.stroke();
    }
    void col;
  };
  const limb = (pts: V2[], w: number, col: string, shCol: string) => {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = w + 12;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    limbShade(pts, w, col, shCol);
  };

  // ---------- legs ----------
  const legs: { hj: V2; f: FootPose; side: number }[] = [
    { hj: hipL, f: pose.footL, side: -1 },
    { hj: hipR, f: pose.footR, side: 1 },
  ];
  const ankles: V2[] = [];
  for (const lg of legs) {
    const target: V2 = { x: lg.f.x, y: -(ANK + lg.f.y) };
    const r = ik(lg.hj, target, TH, SHN, { x: 1, y: 0.15 });
    ankles.push(r.end);
    limb([lg.hj, r.mid, r.end], 56, pal(d.pants), pal(d.pantsSh));
    // sneaker
    ctx.save();
    ctx.translate(r.end.x, r.end.y);
    ctx.rotate(lg.f.rot);
    const shoe = () => {
      ctx.beginPath();
      ctx.moveTo(-36, -20);
      ctx.quadraticCurveTo(-6, -34, 18, -26);
      ctx.quadraticCurveTo(64, -16, 70, 12);
      ctx.lineTo(70, 28);
      ctx.lineTo(-38, 28);
      ctx.quadraticCurveTo(-46, 4, -36, -20);
      ctx.closePath();
    };
    shoe();
    ctx.fillStyle = pal(d.shoe);
    ctx.fill();
    ctx.save();
    shoe();
    ctx.clip();
    ctx.fillStyle = pal(d.shoeSh);
    ctx.fillRect(-60, 6 * (1 - 0), 140, 12); // shade band along the lower half (away from light)
    ctx.fillStyle = pal(d.sole);
    ctx.fillRect(-60, 16, 140, 14);
    ctx.restore();
    shoe();
    ctx.lineWidth = 6;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, -18);
    ctx.lineTo(44, -2);
    ctx.moveTo(14, -22);
    ctx.lineTo(28, -6);
    ctx.stroke();
    ctx.restore();
  }
  anchors.footL = toWorld({ x: ankles[0].x, y: 0 });
  anchors.footR = toWorld({ x: ankles[1].x, y: 0 });

  // ---------- pelvis ----------
  ctx.beginPath();
  ctx.roundRect(hip.x - 66, hip.y - 26, 132, 76, 26);
  ctx.fillStyle = pal(d.pants);
  ctx.fill();
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(hip.x - 66, hip.y - 26, 132, 76, 26);
  ctx.clip();
  ctx.fillStyle = pal(d.pantsSh);
  ctx.fillRect(sideLocal < 0 ? hip.x - 70 : hip.x + 8, hip.y - 30, 66, 90);
  ctx.restore();

  // ---------- head position ----------
  const tilt = pose.headTilt + face.tilt;
  const hr = L * 0.55 + tilt;
  const neck = tp(0, TORSO + 2 + br * 3);
  const headC: V2 = { x: neck.x + Math.sin(hr) * 112, y: neck.y - Math.cos(hr) * 112 };
  anchors.head = toWorld(headC);
  anchors.chest = toWorld(tp(0, TORSO * 0.6));

  // ---------- hood ring (behind head) ----------
  if (d.outfit === "hoodie") {
    ctx.beginPath();
    ctx.ellipse(neck.x, neck.y - 6, 70, 34, L, 0, Math.PI * 2);
    ctx.fillStyle = pal(d.topSh);
    ctx.fill();
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  }

  // ---------- torso ----------
  const torsoPath = () => {
    const hm = d.outfit === "hoodie" ? -10 : -2;
    ctx.beginPath();
    const P = (a: number, b: number) => tp(a, b);
    const m = P(-72, hm);
    ctx.moveTo(m.x, m.y);
    let p = P(72, hm);
    ctx.lineTo(p.x, p.y);
    let c = P(86, 62);
    p = P(78, 124);
    ctx.quadraticCurveTo(c.x, c.y, p.x, p.y);
    c = P(94, 152);
    p = P(62, TORSO - 6 + br * 3);
    ctx.quadraticCurveTo(c.x, c.y, p.x, p.y);
    c = P(30, TORSO + 8 + br * 3);
    p = P(0, TORSO + 4 + br * 3);
    ctx.quadraticCurveTo(c.x, c.y, p.x, p.y);
    p = P(-62, TORSO - 6 + br * 3);
    c = P(-30, TORSO + 8 + br * 3);
    ctx.quadraticCurveTo(c.x, c.y, p.x, p.y);
    c = P(-94, 152);
    p = P(-78, 124);
    ctx.quadraticCurveTo(c.x, c.y, p.x, p.y);
    c = P(-86, 62);
    p = P(-72, hm);
    ctx.quadraticCurveTo(c.x, c.y, p.x, p.y);
    ctx.closePath();
  };
  torsoPath();
  ctx.fillStyle = pal(d.top);
  ctx.fill();
  ctx.save();
  torsoPath();
  ctx.clip();
  // ONE hard cel shadow on the side away from the light + hem fold
  const sh = (a: number, b: number) => tp(a, b);
  ctx.fillStyle = pal(d.topSh);
  ctx.beginPath();
  const sd = sideLocal;
  let q = sh(sd * 110, -20);
  ctx.moveTo(q.x, q.y);
  q = sh(sd * 28, -20);
  ctx.lineTo(q.x, q.y);
  let qc = sh(sd * 14, 90);
  q = sh(sd * 34, 150);
  ctx.quadraticCurveTo(qc.x, qc.y, q.x, q.y);
  q = sh(sd * 40, 210);
  ctx.lineTo(q.x, q.y);
  q = sh(sd * 110, 210);
  ctx.lineTo(q.x, q.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  torsoPath();
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = OUT;
  ctx.stroke();

  if (o.back) {
    // plain back: just a centre seam
    ctx.lineWidth = 4;
    ctx.beginPath();
    const a0 = tp(0, 10);
    const a1 = tp(0, TORSO - 30);
    ctx.moveTo(a0.x, a0.y);
    ctx.lineTo(a1.x, a1.y);
    ctx.stroke();
  } else if (d.outfit === "hoodie") {
    // kangaroo pocket
    ctx.lineWidth = 5;
    ctx.beginPath();
    let a = tp(-52, 24);
    ctx.moveTo(a.x, a.y);
    a = tp(-44, 70);
    ctx.lineTo(a.x, a.y);
    a = tp(44, 70);
    ctx.lineTo(a.x, a.y);
    a = tp(52, 24);
    ctx.lineTo(a.x, a.y);
    ctx.stroke();
    // drawstrings swing with motion
    const sw = clamp(o.lagX * 0.6, -16, 16);
    for (const s2 of [-1, 1]) {
      const a1 = tp(s2 * 16, TORSO - 8);
      const a2 = tp(s2 * 18 + sw, 128 + o.lagY * 0.3);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.quadraticCurveTo(a1.x + s2 * 4, (a1.y + a2.y) / 2, a2.x, a2.y);
      ctx.strokeStyle = "#fffdf5";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(a2.x, a2.y + 4, 5, 0, Math.PI * 2);
      ctx.fillStyle = OUT;
      ctx.fill();
    }
  } else {
    // polo collar + placket
    ctx.fillStyle = pal(d.topSh);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 5;
    for (const s2 of [-1, 1]) {
      ctx.beginPath();
      const a = tp(s2 * 8, TORSO - 20);
      const b = tp(s2 * 52, TORSO - 2);
      const c2 = tp(s2 * 26, TORSO + 14);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    let a = tp(0, TORSO - 20);
    ctx.moveTo(a.x, a.y);
    a = tp(0, TORSO - 80);
    ctx.lineTo(a.x, a.y);
    ctx.stroke();
  }

  // ---------- head ----------
  ctx.save();
  ctx.translate(headC.x, headC.y);
  ctx.rotate(hr);
  const hc: HeadColors = {
    ...d,
    skin: pal(d.skin),
    skinSh: pal(d.skinSh),
    hair: pal(d.hair),
    hairHi: pal(d.hairHi),
  };
  drawHead(ctx, hc, face, {
    turn: pose.turn,
    nod: pose.headNod + o.mouth.open * 0.15,
    side: sideLocal,
    lagX: o.lagX * facing,
    lagY: o.lagY,
    t: o.t,
    blink: o.blink,
    mouth: o.mouth,
    seed: o.seed,
    back: o.back,
  });
  ctx.restore();

  // ---------- arms ----------
  const shoulders: { p: V2; side: number; a: ArmPose }[] = [
    { p: tp(-SW + 6, TORSO - 16 + br * 3), side: -1, a: pose.armL },
    { p: tp(SW - 6, TORSO - 16 + br * 3), side: 1, a: pose.armR },
  ];
  const armLen = A1 + A2;
  for (const sh2 of shoulders) {
    const a = sh2.a;
    const ang = a.ang + a.osc * Math.sin(o.t * a.oscF + sh2.side);
    const rch = clamp(a.reach + a.osc * 0.25 * Math.sin(o.t * a.oscF * 0.5 + 1.3), 0.15, 1);
    let tx = Math.sin(ang) * rch * armLen;
    let ty = Math.cos(ang) * rch * armLen;
    if (a.w > 0.001) {
      const wx = ((a.wx - o.x) * facing) / sc - sh2.p.x;
      const wy = (a.wy - o.y) / sc - sh2.p.y;
      tx += (wx - tx) * a.w;
      ty += (wy - ty) * a.w;
    }
    const r = ik(sh2.p, { x: sh2.p.x + tx, y: sh2.p.y + ty }, A1, A2, { x: sh2.side * 0.35, y: 0.9 });
    const hand = r.end;
    const pts = [sh2.p, r.mid, hand];
    if (d.outfit === "polo") {
      limb(pts, 40, pal(d.skin), pal(d.skinSh));
      const m2 = { x: sh2.p.x + (r.mid.x - sh2.p.x) * 0.62, y: sh2.p.y + (r.mid.y - sh2.p.y) * 0.62 };
      limb([sh2.p, m2], 50, pal(d.top), pal(d.topSh));
    } else {
      limb(pts, 42, pal(d.top), pal(d.topSh));
      // cuff
      const fa0 = Math.atan2(hand.y - r.mid.y, hand.x - r.mid.x);
      ctx.save();
      ctx.translate(hand.x - Math.cos(fa0) * 12, hand.y - Math.sin(fa0) * 12);
      ctx.rotate(fa0 + Math.PI / 2);
      ctx.beginPath();
      ctx.roundRect(-24, -8, 48, 16, 6);
      ctx.fillStyle = pal(d.topSh);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.restore();
    }
    const fa = Math.atan2(hand.y - r.mid.y, hand.x - r.mid.x);
    if (a.hold) drawProp(ctx, a.hold, hand, fa, a.rot, o, pal, OUT);
    drawHand(ctx, hand, fa, a.hand, a.hold !== "", sh2.side, pal(d.skin), pal(d.skinSh), OUT, sideLocal);
    if (sh2.side < 0) anchors.handL = toWorld(hand);
    else anchors.handR = toWorld(hand);
  }
  ctx.restore();
  return anchors;
}

function drawHand(ctx: CanvasRenderingContext2D, h: V2, fa: number, kind: string, holding: boolean, side: number, skin: string, skinSh: string, OUT: string, shadeSide: number) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(fa - Math.PI / 2);
  // pointing finger
  if (kind === "point" && !holding) {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 40);
    ctx.stroke();
    ctx.strokeStyle = skin;
    ctx.lineWidth = 11;
    ctx.stroke();
  }
  // palm
  const rr = kind === "fist" || holding ? 21 : 22;
  ctx.beginPath();
  ctx.ellipse(0, 6, rr, kind === "flat" ? 28 : rr, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = skinSh;
  ctx.fillRect(shadeSide > 0 ? 6 : -40, -30, 34, 80);
  ctx.restore();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  if (kind === "open" || kind === "flat") {
    // thumb (one thumb, four-finger mitten silhouette)
    ctx.beginPath();
    ctx.ellipse(side * -19, 2, 8, 13, side * 0.5, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 6, rr - 3, kind === "flat" ? 25 : rr - 3, 0, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-8, 22);
    ctx.lineTo(-8, 30);
    ctx.moveTo(2, 24);
    ctx.lineTo(2, 32);
    ctx.moveTo(12, 22);
    ctx.lineTo(12, 29);
    ctx.stroke();
  } else if (kind === "fist") {
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-12, 14);
    ctx.lineTo(12, 14);
    ctx.moveTo(-6, 8);
    ctx.lineTo(-6, 20);
    ctx.moveTo(4, 8);
    ctx.lineTo(4, 20);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProp(ctx: CanvasRenderingContext2D, kind: string, h: V2, fa: number, rot: number, o: CharOpts, pal: (c: string) => string, OUT: string) {
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(rot + (fa - Math.PI / 2) * 0.3);
  ctx.lineJoin = "round";
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUT;
  if (kind === "calc") {
    ctx.translate(0, -30);
    ctx.beginPath();
    ctx.roundRect(-40, -58, 80, 116, 10);
    ctx.fillStyle = pal("#3c3f4d");
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#b8f2c6";
    ctx.fillRect(-32, -50, 64, 26);
    ctx.fillStyle = "#14301c";
    ctx.font = "800 20px 'Baloo Da 2', monospace";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(o.props.calcText, 29, -36);
    const cols = ["#ff7b54", "#ffd25a", "#8fd0ff"];
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = c === 3 ? cols[0] : r === 0 ? cols[2] : "#e9e6f0";
        ctx.fillRect(-31 + c * 16.5, -16 + r * 18, 13, 13);
      }
  } else if (kind === "note") {
    ctx.translate(0, -10);
    drawNote(ctx, 20, 96, 46, 0, pal);
  } else if (kind === "phone") {
    ctx.translate(0, -34);
    phone(ctx, o, pal, OUT);
  } else if (kind === "marker") {
    ctx.rotate(0.5);
    ctx.translate(0, -26);
    ctx.beginPath();
    ctx.roundRect(-9, -42, 18, 84, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#2a62e8";
    ctx.fillRect(-9, -42, 18, 22);
    ctx.fillRect(-9, 30, 18, 12);
    ctx.beginPath();
    ctx.moveTo(-6, 42);
    ctx.lineTo(0, 54);
    ctx.lineTo(6, 42);
    ctx.fillStyle = "#2a62e8";
    ctx.fill();
    ctx.stroke();
  } else if (kind === "cup") {
    ctx.translate(0, -26);
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.lineTo(26, -24);
    ctx.lineTo(20, 28);
    ctx.lineTo(-20, 28);
    ctx.closePath();
    ctx.fillStyle = "#fff6e6";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#b9722f";
    ctx.fillRect(-23, -22, 46, 9);
    ctx.fillStyle = "#e0a05a";
    ctx.fillRect(-18, 10, 36, 8);
    if (o.props.cupSteam) {
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 5;
      for (let i = 0; i < 2; i++) {
        const ph = (o.t * 0.8 + i * 0.5) % 1;
        ctx.beginPath();
        ctx.moveTo(-8 + i * 18, -30);
        ctx.bezierCurveTo(-18 + i * 18 + Math.sin(ph * 6) * 6, -50 - ph * 10, 2 + i * 18, -62 - ph * 10, -6 + i * 18 + 7 * ph, -84 - ph * 18);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function phone(ctx: CanvasRenderingContext2D, o: { t: number; props: PropState }, pal: (c: string) => string, OUT: string) {
  ctx.beginPath();
  ctx.roundRect(-27, -50, 54, 100, 9);
  ctx.fillStyle = pal("#26232f");
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  const mode = o.props.phone;
  ctx.fillStyle = mode === "dark" ? "#2e3a5c" : mode === "qr" ? "#ffffff" : "#6fd0ff";
  ctx.fillRect(-22, -44, 44, 88);
  if (mode === "qr") {
    for (let r = 0; r < 7; r++)
      for (let c = 0; c < 6; c++) {
        if ((r * 5 + c * 3 + r * c) % 3 === 0 || (r < 2 && c < 2)) {
          ctx.fillStyle = "#e2136e";
          ctx.fillRect(-18 + c * 6.2, -38 + r * 6.2, 5, 5);
        }
      }
    const sy = -44 + ((o.t * 1.4) % 1) * 88;
    ctx.fillStyle = "rgba(60,255,150,0.9)";
    ctx.fillRect(-22, sy, 44, 3);
  } else if (mode === "feed") {
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 4; i++) ctx.fillRect(-17, -36 + i * 20 + ((o.t * 20) % 20), 34, 8);
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.moveTo(-22, -44);
    ctx.lineTo(0, -44);
    ctx.lineTo(-22, -10);
    ctx.fill();
  }
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.roundRect(-9, -47, 18, 5, 2);
  ctx.fill();
}

export function drawNote(ctx: CanvasRenderingContext2D, value: number, w: number, h: number, alpha: number, pal: (c: string) => string = (c) => c) {
  const col: Record<number, [string, string]> = {
    10: ["#f08a7a", "#c85a4a"],
    20: ["#c9a76a", "#9c7c40"],
    50: ["#8ccf9a", "#5aa56c"],
    100: ["#b79be0", "#8a6bc0"],
  };
  const [c1, c2] = col[value] ?? col[20];
  void alpha;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 5);
  ctx.fillStyle = pal(c1);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#1b1326";
  ctx.stroke();
  ctx.fillStyle = pal(c2);
  ctx.fillRect(-w / 2 + 5, h / 2 - 15, w - 10, 10);
  ctx.beginPath();
  ctx.arc(-w / 4, -2, h * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = pal(c2);
  ctx.fill();
  ctx.fillStyle = "#1b1326";
  ctx.font = `800 ${Math.round(h * 0.42)}px 'Baloo Da 2', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${value}৳`, w * 0.22, -h * 0.08);
}
