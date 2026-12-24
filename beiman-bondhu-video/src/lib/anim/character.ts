import { Face, NEUTRAL } from "./face";
import {
  LIGHT, OUTLINE, TAU, capsuleP, cel, clamp, ellipseP, flat, lerp, mix, polyP, rectP, shade,
} from "./util";

export type Hand = "open" | "fist" | "point" | "pointCam" | "relax" | "grip" | "palm";

export interface Pose {
  x: number; y: number; lift: number; facing: 1 | -1; scale: number; rot: number; yaw: number;
  lean: number; sway: number; squash: number; seat: number;
  thL: number; knL: number; ftL: number; thR: number; knR: number; ftR: number;
  shL: number; elL: number; shR: number; elR: number;
  headTilt: number; headNod: number; headTurn: number; breath: number;
  handL: Hand; handR: Hand;
}

export const POSE_NUM: (keyof Pose)[] = [
  "x", "y", "lift", "scale", "rot", "yaw", "lean", "sway", "squash", "seat", "thL", "knL", "ftL", "thR", "knR", "ftR",
  "shL", "elL", "shR", "elR", "headTilt", "headNod", "headTurn", "breath",
];

export function P(o: Partial<Pose> = {}): Pose {
  return {
    x: 0, y: 0, lift: 0, facing: 1, scale: 1, rot: 0, yaw: 0, lean: 0, sway: 0, squash: 1, seat: 0,
    thL: 0, knL: 0, ftL: 0, thR: 0, knR: 0, ftR: 0,
    shL: 0.1, elL: 0.2, shR: -0.1, elR: 0.2,
    headTilt: 0, headNod: 0, headTurn: 0, breath: 0,
    handL: "relax", handR: "relax",
    ...o,
  };
}
export function mixPose(a: Pose, b: Pose, w: number): Pose {
  const o = { ...b };
  for (const k of POSE_NUM) (o as unknown as Record<string, number>)[k] = lerp(a[k] as number, b[k] as number, w);
  o.facing = b.facing;
  o.handL = w < 0.5 ? a.handL : b.handL;
  o.handR = w < 0.5 ? a.handR : b.handR;
  return o;
}
/** Blend only the keys present in `part` over `base` (gesture overlays). */
export function overlay(base: Pose, part: Partial<Pose>, w: number): Pose {
  const o = { ...base };
  for (const k of Object.keys(part) as (keyof Pose)[]) {
    const v = part[k];
    if (typeof v === "number") (o as unknown as Record<string, number>)[k] = lerp(base[k] as number, v, w);
    else if (typeof v === "string" && k !== "facing" && w > 0.3) (o as unknown as Record<string, unknown>)[k] = v;
  }
  return o;
}

export interface CharDef {
  id: string;
  name: string;
  skin: string;
  hair: string;
  hairStyle: "spiky" | "curly" | "short" | "cap" | "bun" | "topi" | "bald";
  top: string;
  accent: string;
  sleeve: "long" | "short";
  hoodie?: boolean;
  bottom: string;
  shorts?: boolean;
  shoe: string;
  sole?: string;
  bodyW: number;
  belly: number;
  accessory?: "chain" | "print" | "bowtie" | "apron" | "none";
  stache?: boolean;
  asym: { brow: number; mouth: number; tilt: number };
  over: number; // expression exaggeration habit
  eyeCol?: string;
}

export const RAFI: CharDef = {
  id: "rafi", name: "রাফি (রোস্টার)", skin: "#d99a62", hair: "#1d1626", hairStyle: "spiky",
  top: "#15a5a0", accent: "#e9f7f4", sleeve: "long", hoodie: true, bottom: "#2c3f7a", shoe: "#f4f1ea", sole: "#d6453d",
  bodyW: 1.0, belly: 0, accessory: "chain", asym: { brow: 1, mouth: 1, tilt: 0.05 }, over: 1,
};
export const TANVIR: CharDef = {
  id: "tanvir", name: "তানভীর (বিল-ফাঁকি)", skin: "#e0a86f", hair: "#4a2c1a", hairStyle: "curly",
  top: "#f4c430", accent: "#ff7a3d", sleeve: "short", bottom: "#c9b27a", shorts: true, shoe: "#7a4a2a", sole: "#4a2c1a",
  bodyW: 1.14, belly: 14, accessory: "print", stache: true, asym: { brow: -1, mouth: -1, tilt: -0.04 }, over: 1.28,
};
export const WAITER: CharDef = {
  id: "waiter", name: "ওয়েটার", skin: "#c98550", hair: "#161018", hairStyle: "short", top: "#f7f7f2", accent: "#1b1226",
  sleeve: "long", bottom: "#22222e", shoe: "#15121a", bodyW: 0.92, belly: 0, accessory: "bowtie", stache: true,
  asym: { brow: 1, mouth: 1, tilt: 0 }, over: 0.9,
};
export function extraDef(i: number): CharDef {
  const skins = ["#e0a86f", "#c98550", "#f0bd8a", "#a96a3c", "#d99a62"];
  const tops = ["#d8483f", "#3b7fd1", "#7b4bb8", "#4aa35a", "#e08a2e", "#c43d7f", "#2a9d8f"];
  const bots = ["#2c3f7a", "#3a3a44", "#6b4a2a", "#4a4f7a"];
  const hs: CharDef["hairStyle"][] = ["short", "cap", "bun", "topi", "bald", "short", "curly"];
  return {
    id: "x" + i, name: "এক্সট্রা", skin: skins[i % 5], hair: ["#161018", "#2a1a10", "#3a2a22"][i % 3], hairStyle: hs[i % 7],
    top: tops[(i * 3) % 7], accent: "#ffffff", sleeve: i % 2 ? "short" : "long", bottom: bots[i % 4], shoe: "#2a2230",
    bodyW: 0.9 + (i % 3) * 0.1, belly: (i % 4) * 4, accessory: "none", stache: i % 3 === 0,
    asym: { brow: i % 2 ? 1 : -1, mouth: i % 2 ? -1 : 1, tilt: 0 }, over: 1,
  };
}

const L1 = 74, L2 = 74, FOOT = 13, UA = 60, FA = 56, TORSO = 108, HEADR = 70;

export interface Rig {
  H: [number, number]; S: [number, number];
  hipA: [number, number]; hipB: [number, number];
  kneeA: [number, number]; kneeB: [number, number]; ankA: [number, number]; ankB: [number, number];
  shA: [number, number]; shB: [number, number];
  elA: [number, number]; elB: [number, number]; wrA: [number, number]; wrB: [number, number];
  C: [number, number]; hipY: number;
}

/** Forward kinematics. Feet are auto-planted: hip height is solved from the lowest foot. */
export function solve(p: Pose, d: CharDef): Rig {
  const reach = (th: number, kn: number) => L1 * Math.cos(th) + L2 * Math.cos(th - kn);
  const hipY = p.seat > 0 ? -p.seat : -(Math.max(reach(p.thL, p.knL), reach(p.thR, p.knR)) + FOOT);
  const hw = 24 * d.bodyW * (1 - 0.8 * p.yaw) + 3;
  const hipL: [number, number] = [p.sway + hw, hipY]; // near leg
  const hipR: [number, number] = [p.sway - hw, hipY];
  const leg = (h: [number, number], th: number, kn: number) => {
    const k: [number, number] = [h[0] + L1 * Math.sin(th), h[1] + L1 * Math.cos(th)];
    const a: [number, number] = [k[0] + L2 * Math.sin(th - kn), k[1] + L2 * Math.cos(th - kn)];
    return { k, a };
  };
  const lL = leg(hipL, p.thL, p.knL);
  const lR = leg(hipR, p.thR, p.knR);
  const H: [number, number] = [p.sway, hipY];
  const S: [number, number] = [H[0] + TORSO * Math.sin(p.lean), H[1] - TORSO * Math.cos(p.lean)];
  const sw = 44 * d.bodyW * (1 - 0.6 * p.yaw) + 4;
  const shL: [number, number] = [S[0] + sw * Math.cos(p.lean), S[1] + sw * Math.sin(p.lean) + 8];
  const shR: [number, number] = [S[0] - sw * Math.cos(p.lean), S[1] - sw * Math.sin(p.lean) + 8];
  const arm = (s: [number, number], a: number, e: number) => {
    const el: [number, number] = [s[0] + UA * Math.sin(a), s[1] + UA * Math.cos(a)];
    const wr: [number, number] = [el[0] + FA * Math.sin(a + e), el[1] + FA * Math.cos(a + e)];
    return { el, wr };
  };
  const aL = arm(shL, p.shL, p.elL);
  const aR = arm(shR, p.shR, p.elR);
  const ah = p.lean * 0.5 + p.headTilt;
  const C: [number, number] = [S[0] + (HEADR + 8) * Math.sin(ah), S[1] - (HEADR + 8) * Math.cos(ah) + p.headNod];
  return {
    H, S, hipA: hipL, hipB: hipR, kneeA: lL.k, kneeB: lR.k, ankA: lL.a, ankB: lR.a, shA: shL, shB: shR,
    elA: aL.el, elB: aR.el, wrA: aL.wr, wrB: aR.wr, C, hipY,
  };
}

export interface DrawX {
  t: number;
  lagX: number; // secondary-motion lag in px (world, +x = body moving right -> hair lags left => pass negative)
  lagY: number;
  back?: boolean;
  bust?: boolean;
  noShadow?: boolean;
  tintCol?: string;
  tintAmt?: number;
  speaking?: boolean;
  seed?: number;
}

function dropP(x: number, y: number, s: number) {
  const p = new Path2D();
  p.moveTo(x, y - 11 * s);
  p.quadraticCurveTo(x + 8 * s, y + 1 * s, x, y + 8 * s);
  p.quadraticCurveTo(x - 8 * s, y + 1 * s, x, y - 11 * s);
  return p;
}

export interface MouthShape { open: number; wide: number; round: number }

export function drawCharacter(
  ctx: CanvasRenderingContext2D, d: CharDef, pose: Pose, face: Face, mouth: MouthShape, x: DrawX,
) {
  const K = (c: string) => (x.tintAmt ? mix(c, x.tintCol ?? "#ffffff", x.tintAmt) : c);
  const rig = solve(pose, d);
  const sc = pose.scale;
  const fx = pose.facing;
  const sq = pose.squash;

  // ---------- ground shadows (cast + contact) ----------
  if (!x.bust && !x.noShadow) {
    ctx.save();
    ctx.translate(pose.x, pose.y);
    const lk = 1 / (1 + pose.lift / 110);
    const ratio = clamp(Math.abs(LIGHT.x / (LIGHT.y || -0.01)), 0.15, 2.4);
    const dirX = LIGHT.x > 0 ? -1 : 1; // falls away from the light
    const sdx = dirX * ratio * 70 * sc;
    ctx.fillStyle = `rgba(24,12,44,${0.26 * lk})`;
    ctx.fill(ellipseP(sdx * 0.6, 3, (46 + ratio * 70) * sc * lk, 15 * sc * lk));
    for (const a of [rig.ankA, rig.ankB]) {
      const gx = a[0] * fx * sc;
      const h = (-FOOT - a[1] - 0) * -1; // height above ground (px, local)
      const hh = clamp((-a[1] - FOOT) / 40 - pose.lift / 40, 0, 1.2);
      ctx.fillStyle = `rgba(24,12,44,${0.5 * (1 - clamp(hh, 0, 1)) * lk})`;
      void h;
      ctx.fill(ellipseP(gx + 4 * fx * sc, 2, 26 * sc * (1 - 0.4 * hh), 8 * sc * (1 - 0.4 * hh)));
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(pose.x, pose.y - pose.lift * sc);
  if (pose.rot) {
    ctx.translate(0, rig.hipY * sc * 0.5);
    ctx.rotate(pose.rot);
    ctx.translate(0, -rig.hipY * sc * 0.5);
  }
  ctx.scale(fx * sc * (1 / Math.sqrt(sq)), sc * sq);

  const skin = d.skin;
  const sk = shade(skin, 0.8);
  const lagX = x.lagX * fx; // local
  const lagY = x.lagY;
  const top = d.top;
  const bot = d.bottom;

  const drawLeg = (hip: [number, number], knee: [number, number], ank: [number, number], ft: number) => {
    ctx.save();
    if (d.shorts) {
      // thigh in shorts colour, shin skin
      cel(ctx, capsuleP(knee[0], knee[1], ank[0], ank[1], 14, 10.5), K(skin), K(sk), { depth: 8 });
      cel(ctx, capsuleP(hip[0], hip[1], knee[0], knee[1], 19, 16), K(bot), K(shade(bot, 0.78)), { depth: 10 });
    } else {
      cel(ctx, capsuleP(knee[0], knee[1], ank[0], ank[1], 15.5, 12), K(bot), K(shade(bot, 0.76)), { depth: 9 });
      cel(ctx, capsuleP(hip[0], hip[1], knee[0], knee[1], 19, 16), K(bot), K(shade(bot, 0.76)), { depth: 10 });
    }
    // shoe
    ctx.translate(ank[0], ank[1]);
    ctx.rotate(-ft);
    const rx = lerp(15, 25, pose.yaw);
    const cx = lerp(2, 10, pose.yaw);
    cel(ctx, ellipseP(cx, FOOT - 9, rx, 11), K(d.shoe), K(shade(d.shoe, 0.75)), { depth: 6, lw: 4.5 });
    flat(ctx, rectP(cx - rx + 2, FOOT - 5, rx * 2 - 4, 6, 3), K(d.sole ?? "#ddd"), false);
    ctx.restore();
  };

  const drawHand = (wr: [number, number], el: [number, number], shape: Hand) => {
    const ang = Math.atan2(wr[0] - el[0], wr[1] - el[1]); // direction angle from down
    ctx.save();
    ctx.translate(wr[0], wr[1]);
    ctx.rotate(-ang);
    const s2 = K(skin), s3 = K(sk);
    const fing = (x1: number, y1: number, x2: number, y2: number, r = 5.5) =>
      cel(ctx, capsuleP(x1, y1, x2, y2, r, r * 0.9), s2, s3, { depth: 3, lw: 3.5 });
    if (shape === "open" || shape === "palm") {
      const spread = shape === "open" ? 0.5 : 0.18;
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * spread * 0.6;
        fing(Math.sin(a) * 6 + (i - 1.5) * 7, 24, Math.sin(a) * 26 + (i - 1.5) * 8, 24 + Math.cos(a) * 21, 5);
      }
      fing(-12, 10, -26, 26, 6);
      cel(ctx, ellipseP(0, 15, 16, 18), s2, s3, { depth: 5, lw: 4 });
    } else if (shape === "fist" || shape === "grip") {
      cel(ctx, ellipseP(0, 16, 17, 16), s2, s3, { depth: 5, lw: 4.5 });
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-9 + i * 9, 22); ctx.lineTo(-9 + i * 9, 30); ctx.stroke(); }
    } else if (shape === "point") {
      fing(0, 20, 2, 56, 6);
      cel(ctx, ellipseP(0, 14, 15, 14), s2, s3, { depth: 5, lw: 4 });
      cel(ctx, ellipseP(-12, 12, 6, 8), s2, s3, { depth: 3, lw: 3 });
    } else if (shape === "pointCam") {
      ctx.rotate(ang); // upright: fingertip comes toward the viewer
      cel(ctx, ellipseP(0, 4, 25, 22), s2, s3, { depth: 7, lw: 5 });
      cel(ctx, ellipseP(0, -34, 15, 28), s2, s3, { depth: 7, lw: 5 });
      flat(ctx, ellipseP(0, -54, 8, 6), K("#f5d6c0"), true, 3);
    } else {
      cel(ctx, ellipseP(0, 16, 14, 17), s2, s3, { depth: 5, lw: 4 });
      fing(-11, 10, -20, 24, 5.5);
    }
    ctx.restore();
  };

  const drawArm = (sh: [number, number], el: [number, number], wr: [number, number], hand: Hand) => {
    const longS = d.sleeve === "long";
    // forearm
    cel(ctx, capsuleP(el[0], el[1], wr[0], wr[1], 12.5, 10.5), K(longS ? top : skin), K(shade(longS ? top : skin, 0.78)), { depth: 7 });
    if (longS) flat(ctx, capsuleP(lerp(el[0], wr[0], 0.82), lerp(el[1], wr[1], 0.82), wr[0], wr[1], 11.5, 10.5), K(d.hoodie ? shade(top, 0.86) : d.accent), true, 3.5);
    cel(ctx, capsuleP(sh[0], sh[1], el[0], el[1], 15.5, 13), K(top), K(shade(top, 0.76)), { depth: 9 });
    drawHand(wr, el, hand);
  };

  // ---------- far arm + far leg ----------
  if (!x.bust) drawLeg(rig.hipB, rig.kneeB, rig.ankB, pose.ftR);
  drawArm(rig.shB, rig.elB, rig.wrB, pose.handR);

  // ---------- torso ----------
  ctx.save();
  ctx.translate(rig.H[0], rig.H[1]);
  ctx.rotate(pose.lean);
  const T = TORSO;
  const swd = (44 * d.bodyW * (1 - 0.3 * pose.yaw) + 4) * (1 + 0.025 * pose.breath);
  const hwd = 40 * d.bodyW + d.belly * 0.5;
  const bel = d.belly * (1 + 0.04 * pose.breath);
  const tp = new Path2D();
  tp.moveTo(-swd, -T + 16);
  tp.quadraticCurveTo(-swd, -T - 4, -swd + 20, -T - 4);
  tp.lineTo(swd - 20, -T - 4);
  tp.quadraticCurveTo(swd, -T - 4, swd, -T + 16);
  tp.quadraticCurveTo(swd + 2 + bel * 0.6, -T * 0.35, hwd + bel * 0.6, 8);
  tp.quadraticCurveTo(0, 18 + bel * 0.3, -hwd - bel * 0.6, 8);
  tp.quadraticCurveTo(-swd - 2 - bel * 0.6, -T * 0.35, -swd, -T + 16);
  tp.closePath();
  if (d.hoodie) {
    cel(ctx, ellipseP(0, -T - 2, 50, 20), K(shade(top, 0.9)), K(shade(top, 0.7)), { depth: 6 });
  }
  cel(ctx, tp, K(top), K(shade(top, 0.76)), { depth: 16 });
  // waistband
  flat(ctx, rectP(-hwd - bel * 0.6 + 2, 2, (hwd + bel * 0.6) * 2 - 4, 12, 5), K(d.shorts || !d.hoodie ? shade(bot, 0.9) : shade(top, 0.8)), true, 3.5);
  if (!x.back) {
    if (d.hoodie) {
      flat(ctx, rectP(-34, -48, 68, 34, 10), K(shade(top, 0.88)), true, 3.5);
      ctx.strokeStyle = K("#dff5f2"); ctx.lineWidth = 4; ctx.lineCap = "round";
      for (const sx of [-14, 14]) {
        ctx.beginPath(); ctx.moveTo(sx, -T + 6);
        ctx.quadraticCurveTo(sx + lagX * 0.2, -T + 40, sx + lagX * 0.5, -T + 62 + lagY * 0.4); ctx.stroke();
      }
    }
    if (d.accessory === "chain") {
      ctx.strokeStyle = "#f2c230"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-18, -T + 4);
      ctx.quadraticCurveTo(lagX * 0.4, -T + 44, 18, -T + 4); ctx.stroke();
      flat(ctx, ellipseP(lagX * 0.3, -T + 40, 8, 8), "#f2c230", true, 3);
    }
    if (d.accessory === "print") {
      flat(ctx, ellipseP(0, -62, 21, 21), K(d.accent), true, 4);
      ctx.fillStyle = OUTLINE;
      ctx.beginPath(); ctx.arc(-7, -68, 2.6, 0, TAU); ctx.arc(7, -68, 2.6, 0, TAU); ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -60, 9, 0.15, Math.PI - 0.15); ctx.stroke();
    }
    if (d.accessory === "bowtie") {
      flat(ctx, polyP([[0, -T + 4], [-18, -T - 5], [-18, -T + 13]]), "#c0282d", true, 3);
      flat(ctx, polyP([[0, -T + 4], [18, -T - 5], [18, -T + 13]]), "#c0282d", true, 3);
    }
    if (d.accessory === "apron") flat(ctx, rectP(-34, -60, 68, 70, 8), "#f0e8d8", true, 3.5);
  } else if (d.hoodie) {
    cel(ctx, ellipseP(0, -T + 12, 34, 22), K(shade(top, 0.85)), K(shade(top, 0.65)), { depth: 6 });
  }
  ctx.restore();

  // ---------- near leg ----------
  if (!x.bust) drawLeg(rig.hipA, rig.kneeA, rig.ankA, pose.ftL);

  // ---------- head ----------
  const hs = pose.facing; void hs;
  ctx.save();
  ctx.translate(rig.C[0], rig.C[1]);
  ctx.rotate(pose.headTilt + face.tilt + pose.lean * 0.5);
  if (face.drop) ctx.translate(0, face.drop * 0.3);
  drawHead(ctx, d, pose, face, mouth, x, K, lagX, lagY);
  ctx.restore();

  // ---------- near arm ----------
  drawArm(rig.shA, rig.elA, rig.wrA, pose.handL);

  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D, d: CharDef, pose: Pose, f: Face, m: MouthShape, x: DrawX,
  K: (c: string) => string, lagX: number, lagY: number,
) {
  const t = x.t;
  let skinNow = mix(d.skin, "#e9564a", clamp(f.red, 0, 1) * 0.5);
  skinNow = mix(skinNow, "#d6d8b4", clamp(f.pale, 0, 1) * 0.75);
  skinNow = K(skinNow);
  const sk = shade(skinNow, 0.8);
  const hair = K(d.hair);
  const hairS = shade(hair, 1.7);
  const fx = pose.yaw * 24 + pose.headTurn * 16; // facial feature shift (toward facing side)
  const HW = 80, HH = 72;
  const facing = pose.facing;

  // ---- hair behind head ----
  const backHair = () => {
    const st = d.hairStyle;
    if (st === "spiky") {
      const pts: number[][] = [[-86, 10]];
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const a = Math.PI + (i / n) * Math.PI;
        pts.push([Math.cos(a) * 84, Math.sin(a) * 76 - 4]);
        if (i < n) {
          const a2 = Math.PI + ((i + 0.5) / n) * Math.PI;
          const h = 118 + (i % 2) * 14;
          pts.push([Math.cos(a2) * h + lagX * 0.6 * (h / 100), Math.sin(a2) * h + lagY * 0.3 - 6]);
        }
      }
      pts.push([86, 10]);
      cel(ctx, polyP(pts), hair, hairS, { depth: 10 });
    } else if (st === "curly") {
      const p = new Path2D();
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        const r = 26 + (i % 2) * 4;
        p.moveTo(Math.cos(a) * 74 + r, Math.sin(a) * 70 - 8);
        p.arc(Math.cos(a) * 74 + lagX * 0.25, Math.sin(a) * 70 - 8 + lagY * 0.2, r, 0, TAU);
      }
      cel(ctx, p, hair, hairS, { depth: 10 });
      cel(ctx, ellipseP(0, -16, 80, 66), hair, null, { noShade: true, noStroke: true });
    } else if (st === "short" || st === "bun") {
      cel(ctx, ellipseP(0, -10, 86, 76), hair, hairS, { depth: 9 });
      if (st === "bun") cel(ctx, ellipseP(-14 + lagX * 0.3, -88, 24, 22), hair, hairS, { depth: 6 });
    } else if (st === "bald") {
      cel(ctx, ellipseP(0, 14, 84, 58), hair, null, { noShade: true });
    } else {
      cel(ctx, ellipseP(0, 6, 84, 66), hair, hairS, { depth: 8 });
    }
  };
  backHair();

  // ---- head shape ----
  const hp = new Path2D();
  hp.ellipse(0, 0, HW, HH, 0, 0, TAU);
  // ears
  cel(ctx, ellipseP(-HW + 2, 8, 12, 16), skinNow, sk, { depth: 5, lw: 4 });
  cel(ctx, ellipseP(HW - 2, 8, 12, 16), skinNow, sk, { depth: 5, lw: 4 });
  cel(ctx, hp, x.back ? hair : skinNow, x.back ? hairS : sk, { depth: 15 });
  if (x.back) {
    return;
  }

  // ---- face ----
  ctx.save();
  ctx.clip(hp);
  // blush
  if (f.blush > 0.05) {
    ctx.fillStyle = `rgba(255,70,105,${0.55 * clamp(f.blush, 0, 1)})`;
    ctx.fill(ellipseP(fx - 46, 34, 17, 10));
    ctx.fill(ellipseP(fx + 46, 34, 17, 10));
  }
  ctx.restore();

  const eyeY = 2;
  const sep = 31 - pose.yaw * 3;
  const eyeFar = 1 - 0.32 * pose.yaw;
  const eyes: [number, number, number][] = [
    [fx - sep, -1, 1],
    [fx + sep * eyeFar + 2 * pose.yaw, 1, eyeFar],
  ];
  const lookX = f.lookX * 7 + Math.sin(t * 1.3 + (x.seed ?? 0)) * 1.2 + (f.lookX !== 0 ? 0 : 0);
  const lookY = f.lookY * 6;
  const lf = facing;
  eyes.forEach(([ex, side, sx], i) => {
    const asymEye = i === 0 ? 1 : 1;
    drawEye(ctx, ex, eyeY, 20 * sx * asymEye, 25, side, f, skinNow, sk, lookX * (lf > 0 ? 1 : 1), lookY, d, lf, t);
  });

  // nose
  const nx = fx + pose.yaw * 8;
  ctx.strokeStyle = shade(skinNow, 0.6);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  const nw = 5 + f.nose * 3;
  ctx.moveTo(nx - nw, 28 - f.nose * 3);
  ctx.quadraticCurveTo(nx + 1, 36 - f.nose * 5, nx + nw + 2, 27 - f.nose * 3);
  ctx.stroke();
  if (f.nose > 0.3) {
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(nx + i * 8 - 3, 8); ctx.lineTo(nx + i * 8, 16); ctx.stroke(); }
  }

  // mouth
  const lipCol = mix(d.skin, "#6a1f2a", 0.55);
  drawMouth(ctx, fx + pose.yaw * 4 + Math.sin(t * 55) * f.tremble * 1.5, 52 - f.nose * 3, f, m, lipCol, d.asym.mouth, t);
  if (d.stache) {
    ctx.fillStyle = hair;
    const mx = fx + pose.yaw * 4;
    const p = new Path2D();
    p.moveTo(mx - 24, 41); p.quadraticCurveTo(mx - 10, 30, mx, 38); p.quadraticCurveTo(mx + 10, 30, mx + 24, 41);
    p.quadraticCurveTo(mx + 10, 42, mx, 43); p.quadraticCurveTo(mx - 10, 42, mx - 24, 41);
    flat(ctx, p, hair, true, 3);
  }

  // sweat / tears / vein
  if (f.sweat > 0.05) {
    for (let k = 0; k < 3; k++) {
      const ph = (t * (0.9 + k * 0.17) + k * 0.37) % 1;
      const sdir = k % 2 ? 1 : -1;
      const px = sdir * (66 + ph * 34 + k * 3);
      const py = -44 + k * 14 + ph * 20 + 220 * ph * ph;
      ctx.globalAlpha = clamp(f.sweat, 0, 1) * (1 - ph * ph);
      flat(ctx, dropP(px, py, 1 + 0.15 * k), "#a9e3ff", true, 3);
      ctx.globalAlpha = 1;
    }
  }
  if (f.tear > 0.45) {
    for (const [i, ex] of [eyes[0][0], eyes[1][0]].entries()) {
      const ph = (t * 0.8 + i * 0.5) % 1;
      const s = clamp((f.tear - 0.4) * 1.7, 0, 1);
      ctx.globalAlpha = s * (1 - ph * 0.6);
      ctx.strokeStyle = "rgba(150,215,255,0.9)"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ex + (i ? 6 : -6), 27); ctx.lineTo(ex + (i ? 12 : -12), 27 + ph * 36); ctx.stroke();
      flat(ctx, dropP(ex + (i ? 12 : -12), 40 + ph * ph * 70, 1.1), "#b8e8ff", true, 3);
      ctx.globalAlpha = 1;
    }
  }
  if (f.vein > 0.3) {
    const s = 1 + 0.18 * Math.sin(t * 16);
    ctx.save();
    ctx.translate(fx + 52, -56);
    ctx.scale(s * f.vein, s * f.vein);
    ctx.strokeStyle = "#e1262d"; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (let q = 0; q < 4; q++) {
      ctx.save(); ctx.rotate((q * Math.PI) / 2 + Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(6, 6); ctx.quadraticCurveTo(16, 6, 16, 16); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ---- front hair ----
  const st = d.hairStyle;
  if (st === "spiky") {
    const pts: number[][] = [[-78, -18]];
    const n = 6;
    for (let i = 0; i <= n; i++) {
      const xx = -76 + (i / n) * 152;
      pts.push([xx, -46 - (i % 2) * 6]);
      if (i < n) pts.push([xx + 76 / n + lagX * 0.5, -78 + (i % 2) * 6 + lagY * 0.2 + Math.abs(i - 3) * 5]);
    }
    pts.push([78, -18]);
    pts.push([60, -52]);
    // fringe: points hanging into forehead
    const fr: number[][] = [[-80, -20], [-74, -78], [-48, -54 - lagY * 0.1], [-22, -74], [4, -52], [30, -74 + lagY * 0.1], [56, -54], [76, -74], [80, -20], [80, -92], [-80, -92]];
    cel(ctx, polyP(fr), hair, hairS, { depth: 8 });
  } else if (st === "curly") {
    const p = new Path2D();
    for (let i = 0; i < 6; i++) {
      const cx = -60 + i * 24 + lagX * 0.2;
      p.moveTo(cx + 17, -58);
      p.arc(cx, -58 + (i % 2) * 5 + lagY * 0.15, 17, 0, TAU);
    }
    cel(ctx, p, hair, hairS, { depth: 8 });
  } else if (st === "short" || st === "bun") {
    const p = new Path2D();
    p.moveTo(-80, -10);
    p.quadraticCurveTo(-82, -80, 0, -78);
    p.quadraticCurveTo(82, -80, 80, -10);
    p.quadraticCurveTo(66, -48, 30, -50);
    p.quadraticCurveTo(0, -40, -30, -52);
    p.quadraticCurveTo(-64, -46, -80, -10);
    cel(ctx, p, hair, hairS, { depth: 8 });
  } else if (st === "cap") {
    const capC = K("#d8483f");
    cel(ctx, new Path2D("M -82 -24 Q -82 -92 0 -92 Q 82 -92 82 -24 Q 0 -44 -82 -24 Z"), capC, shade(capC, 0.75), { depth: 12 });
    cel(ctx, new Path2D("M 70 -34 Q 120 -30 128 -16 Q 100 -14 66 -22 Z"), capC, shade(capC, 0.7), { depth: 5 });
  } else if (st === "topi") {
    cel(ctx, rectP(-58, -90, 116, 52, 14), K("#f4f1e6"), "#cfc8b4", { depth: 10 });
    ctx.strokeStyle = "#b8b098"; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-48 + i * 19, -80); ctx.lineTo(-48 + i * 19, -48); ctx.stroke(); }
  }

  // brows
  const bcol = K(shade(d.hair === "#1d1626" ? "#1d1626" : d.hair, 0.95));
  const brow = (ex: number, side: number, raise: number, sx: number) => {
    const yb = eyeY - 40 - raise * 24;
    const inner = ex - side * 22 * sx, outer = ex + side * 26 * sx;
    const iy = yb + f.browAng * 17;
    const oy = yb - f.browAng * 8;
    const my = (iy + oy) / 2 - 7 + Math.abs(f.browAng) * 2 + (f.browAng < -0.2 ? 6 : 0);
    ctx.strokeStyle = bcol;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(inner, iy);
    ctx.quadraticCurveTo((inner + outer) / 2, my, outer, oy);
    ctx.stroke();
  };
  const trem = Math.sin(t * 40) * f.tremble * 1.4;
  brow(eyes[0][0], -1, f.browR - f.browDiff * 0.4 * d.asym.brow + trem * 0.02, 1);
  brow(eyes[1][0], 1, f.browR + f.browDiff * 0.6 * d.asym.brow + trem * 0.02, eyeFar);


}

function drawEye(
  ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry0: number, side: number, f: Face,
  skinNow: string, sk: string, lookX: number, lookY: number, d: CharDef, facing: number, t: number,
) {
  const open = clamp(f.eye * (1 - f.blink), 0, 1.45);
  const ry = ry0 * (open > 1 ? 1 + (open - 1) * 0.45 : 1);
  const rxx = rx * (open > 1 ? 1 + (open - 1) * 0.12 : 1);
  ctx.save();
  ctx.translate(cx, cy);
  const ep = ellipseP(0, 0, rxx, ry);
  ctx.save();
  ctx.clip(ep);
  ctx.fillStyle = "#fffdf6";
  ctx.fillRect(-rxx - 4, -ry - 4, rxx * 2 + 8, ry * 2 + 8);
  ctx.fillStyle = "#e3dcec";
  ctx.fillRect(-rxx - 4, -ry - 4, rxx * 2 + 8, ry * 0.45); // top shadow band from lid
  // iris + pupil
  const px = clamp(lookX, -9, 9) * (rxx / 20) * 1.1;
  const py = clamp(lookY, -8, 8) + 1;
  const pr = 0.8 + 0.2 * f.pupil;
  ctx.fillStyle = d.eyeCol ?? "#3a2218";
  ctx.beginPath(); ctx.arc(px, py, 14.5 * pr, 0, TAU); ctx.fill();
  ctx.fillStyle = OUTLINE;
  ctx.beginPath(); ctx.arc(px, py, 9 * f.pupil + 1.5, 0, TAU); ctx.fill();
  if (f.shine > -0.4) {
    ctx.fillStyle = "#fff";
    const lx = LIGHT.x * facing * 5, ly = LIGHT.y * 5;
    ctx.beginPath(); ctx.arc(px + lx, py + ly, 4.2 + Math.max(0, f.shine) * 1.5, 0, TAU); ctx.fill();
    if (f.shine > 0.3) { ctx.beginPath(); ctx.arc(px - lx * 0.8, py - ly * 0.8 + 2, 2.2, 0, TAU); ctx.fill(); }
  }
  // wet shine / tears welling
  if (f.tear > 0.05) {
    const lv = clamp(f.tear * 1.2, 0, 1);
    ctx.fillStyle = "rgba(150,215,255,0.78)";
    ctx.fillRect(-rxx - 3, ry * (1 - 0.85 * lv), rxx * 2 + 6, ry);
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-rxx * 0.5, ry * (1 - 0.85 * lv) + 3 + Math.sin(t * 5) * 0.8); ctx.lineTo(rxx * 0.4, ry * (1 - 0.85 * lv) + 3); ctx.stroke();
  }
  // upper lid (slanted by brow angle)
  const lidBase = -ry + 2 * ry * (1 - Math.min(open, 1));
  const inX = -side * (rxx + 6), outX = side * (rxx + 6); // inner = toward nose
  const iy = lidBase + f.browAng * 11;
  const oy = lidBase - f.browAng * 4;
  const lid = polyP([[outX, oy], [inX, iy], [inX, -ry - 24], [outX, -ry - 24]]);
  ctx.fillStyle = skinNow;
  ctx.fill(lid);
  if (lidBase > -ry + 1 || Math.abs(f.browAng) > 0.1) {
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(outX, oy); ctx.lineTo(inX, iy); ctx.stroke();
    ctx.fillStyle = sk;
    ctx.globalAlpha = 0.5;
    ctx.fill(polyP([[outX, oy - 4], [inX, iy - 4], [inX, iy - 16], [outX, oy - 16]]));
    ctx.globalAlpha = 1;
  }
  // happy arch: lower lid pushes up
  const hp = clamp(f.happy, 0, 1);
  if (hp > 0.02) {
    const lo = ellipseP(0, ry * (1.55 - 1.15 * hp), rxx * 1.6, ry * 1.2);
    ctx.fillStyle = skinNow;
    ctx.fill(lo);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6;
    ctx.stroke(lo);
  }
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = OUTLINE; ctx.stroke(ep);
  ctx.restore();
}

function drawMouth(
  ctx: CanvasRenderingContext2D, cx: number, cy: number, f: Face, m: MouthShape, lipCol: string, asymDir: number, t: number,
) {
  const open = clamp(Math.max(f.mOpen * (m.open > 0 ? 0.35 : 1), m.open) , 0, 1.2);
  const wide = clamp(f.mWide * 0.6 + m.wide * 0.8, 0, 1.2);
  const round = clamp(Math.max(f.mRound, m.round), 0, 1);
  const smile = f.smile;
  const hw = 18 + 15 * wide - 10 * round + 7 * Math.max(0, smile);
  const as = f.mAsym * asymDir;
  const yL = -smile * 13 + as * 4;
  const yR = -smile * 13 - as * 9;
  const L: [number, number] = [cx - hw, cy + yL];
  const R: [number, number] = [cx + hw, cy + yR];
  let oh = open * 32;
  if (f.teeth > 0.4 && smile > 0.3) oh = Math.max(oh, 9);
  if (f.teeth > 0.4 && f.mOpen > 0.05) oh = Math.max(oh, 8);
  const midY = (L[1] + R[1]) / 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (oh < 3) {
    ctx.strokeStyle = lipCol;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(L[0], L[1]);
    ctx.quadraticCurveTo(cx, midY + 4 + smile * 16, R[0], R[1]);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(L[0] + 2, L[1]);
    ctx.quadraticCurveTo(cx, midY + 4 + smile * 16, R[0] - 2, R[1]);
    ctx.stroke();
    return;
  }
  const p = new Path2D();
  p.moveTo(L[0], L[1]);
  p.bezierCurveTo(L[0] + hw * 0.5, midY - 4 - round * oh * 0.35 + Math.max(0, -smile) * 0, R[0] - hw * 0.5, midY - 4 - round * oh * 0.35, R[0], R[1]);
  p.bezierCurveTo(R[0] - hw * 0.2, midY + oh * 1.25 + 4, L[0] + hw * 0.2, midY + oh * 1.25 + 4, L[0], L[1]);
  p.closePath();
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = "#4a0f1f";
  ctx.fillRect(cx - hw - 4, cy - 30, hw * 2 + 8, oh * 2 + 70);
  if (f.tongue > 0.05 || oh > 16) {
    ctx.fillStyle = "#ff7d8f";
    ctx.beginPath(); ctx.ellipse(cx, midY + oh * 1.0 + 6, hw * 0.55, Math.max(4, oh * 0.5), 0, 0, TAU); ctx.fill();
  }
  if (f.teeth > 0.05 || oh > 20) {
    const th = Math.min(oh * 0.55, 15) * Math.max(f.teeth, 0.4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - hw - 4, midY - 8, hw * 2 + 8, th + 8);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(cx - 1.5, midY - 8, 3, th + 8);
  }
  ctx.restore();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.stroke(p);
  void t;
}

export const FACE_NEUTRAL = NEUTRAL;
