// Character rig + cel-shaded renderer. Every body part is a WORLD-space shape so each cel shadow
// is recomputed from the single scene light every frame (shadows follow arms, heads, folds).
import { V, clamp, ik2, lerp, lerpV, norm, rotV, sstep, vec, fract } from "./math";
import { Ctx, PathFn, ENV, shape, circle, ellipse, capsule, blob, poly, line, mix, ink, rgba } from "./cel";
import { ANK, CharId, Design, HandP, Pal, Pose } from "./pose";
import { Face } from "./face";

export const DESIGNS: Record<CharId, Design> = {
  doctor: {
    id: "doctor", S: 1, thigh: 56, shin: 54, upperArm: 50, foreArm: 47, torso: 86, neck: 10, headR: 47, hipW: 24, shW: 36, depth: 27, belly: 20,
    pal: {
      skin: "#e0a276", skinS: "#c07a62", skinD: "#9a5560", sss: "#ff9a66", hair: "#2b2433", hairS: "#17121f",
      top: "#f7f3ea", topS: "#c9c7e8", topD: "#a3a2d2", under: "#6db3e6", underS: "#4a86c8",
      pants: "#3f4470", pantsS: "#2c2f55", shoe: "#2d2330", shoeS: "#1b1420", acc: "#cf3340", accS: "#9a2240", acc2: "#c9ccd6", glass: "#4a3020",
    },
  },
  patient: {
    id: "patient", S: 1, thigh: 62, shin: 60, upperArm: 52, foreArm: 50, torso: 90, neck: 12, headR: 43, hipW: 19, shW: 33, depth: 21, belly: 0,
    pal: {
      skin: "#cf9366", skinS: "#ac6a5e", skinD: "#85475a", sss: "#ff8f60", hair: "#1f1a2b", hairS: "#100d1a",
      top: "#43bdae", topS: "#2b8e9c", topD: "#206884", under: "#2f9a8f", underS: "#237a86",
      pants: "#f1eee4", pantsS: "#c3c0de", shoe: "#9a6540", shoeS: "#6e4466", acc: "#d6463f", accS: "#a02f4a", acc2: "#fff3e0", glass: "#000000",
    },
  },
};

// ---------- palette grading (scene light tints characters — it never recolours them) ----------
const gcache = new Map<string, Pal>();
function gradePal(p: Pal, id: string, lit: number): Pal {
  const key = id + Math.round(lit * 10);
  const hit = gcache.get(key);
  if (hit) return hit;
  const g = (h: string) => (lit >= 0 ? mix(h, "#fff0c8", lit * 0.2) : mix(h, "#3a2a6a", -lit * 0.4));
  const out = {} as Pal;
  (Object.keys(p) as (keyof Pal)[]).forEach((k) => (out[k] = k === "sss" ? p[k] : g(p[k])));
  gcache.set(key, out);
  return out;
}

// ---------- rig ----------
export interface ArmOv { w: number; rel?: V; abs?: V; world?: V; open?: number; point?: number; ang?: number; thumb?: number; elbow?: number; }
export interface Rig {
  d: Design; S: number; facing: number; rootX: number; groundY: number; pose: Pose;
  hipC: V; hipN: V; hipF: V; kneeN: V; kneeF: V; ankN: V; ankF: V;
  neckB: V; headC: V; headAng: number; torsoAng: number;
  shN: V; shF: V; elN: V; elF: V; wrN: V; wrF: V;
  hsN: { open: number; point: number; ang: number; thumb: number };
  hsF: { open: number; point: number; ang: number; thumb: number };
  up: V; fw: V; tl: number; shadowK: number;
}

/** 2-bone IK with a continuous elbow hint (angle-blended so bones never stretch or pop) */
function ik2s(a: V, t: V, l1: number, l2: number, s: number) {
  const A = ik2(a, t, l1, l2, 1);
  if (s >= 0.999) return A;
  const B = ik2(a, t, l1, l2, -1);
  if (s <= -0.999) return B;
  const w = (1 - s) / 2;
  const blend = (x: number, y: number) => {
    let dd = y - x;
    while (dd > Math.PI) dd -= Math.PI * 2;
    while (dd < -Math.PI) dd += Math.PI * 2;
    return x + dd * w;
  };
  const th = blend(Math.atan2(A.mid.y - a.y, A.mid.x - a.x), Math.atan2(B.mid.y - a.y, B.mid.x - a.x));
  const mid = { x: a.x + Math.cos(th) * l1, y: a.y + Math.sin(th) * l1 };
  const fa = blend(Math.atan2(A.end.y - A.mid.y, A.end.x - A.mid.x), Math.atan2(B.end.y - B.mid.y, B.end.x - B.mid.x));
  return { mid, end: { x: mid.x + Math.cos(fa) * l2, y: mid.y + Math.sin(fa) * l2 } };
}

export function buildRig(d: Design, pose: Pose, facing: number, rootX: number, groundY: number, ovN?: ArmOv, ovF?: ArmOv): Rig {
  const S = d.S;
  const toW = (p: V): V => ({ x: rootX + facing * p.x * S, y: groundY + p.y * S });
  const toL = (p: V): V => ({ x: (p.x - rootX) / (facing * S), y: (p.y - groundY) / S });
  const vs = pose.view;
  const hs = (1 - vs) * d.hipW * 0.5;
  const hipC = pose.hip;
  const hipN = vec(hipC.x + hs, hipC.y);
  const hipF = vec(hipC.x - hs, hipC.y);
  const a = pose.lean + pose.curl * 0.4;
  const up = vec(Math.sin(a), -Math.cos(a));
  const fw = vec(Math.cos(a), Math.sin(a));
  const tl = d.torso * (1 + pose.breath * 0.01) * pose.squash;
  const neckB = vec(hipC.x + up.x * tl, hipC.y + up.y * tl);
  const ss = (1 - vs) * d.shW * 0.9 + vs * 3;
  const dn = 10 - pose.shrug * 6;
  const shB = vec(neckB.x - up.x * dn, neckB.y - up.y * dn);
  const shN = vec(shB.x + fw.x * ss, shB.y + fw.y * ss);
  const shF = vec(shB.x - fw.x * ss, shB.y - fw.y * ss);
  const fs = (1 - vs) * d.hipW * 0.5;
  const lN = ik2(hipN, vec(pose.footN.x + fs, pose.footN.y), d.thigh, d.shin, -1);
  const lF = ik2(hipF, vec(pose.footF.x - fs, pose.footF.y), d.thigh, d.shin, -1);
  const arm = (sh: V, h: HandP, ov?: ArmOv) => {
    let tgt = vec(sh.x + h.x, sh.y + h.y);
    let hsx = { open: h.open, point: h.point, ang: h.ang, thumb: h.thumb };
    let elbow = 1;
    if (ov && ov.w > 0.001) {
      const o = ov.rel ? vec(sh.x + ov.rel.x, sh.y + ov.rel.y) : ov.abs ? ov.abs : ov.world ? toL(ov.world) : undefined;
      if (o) tgt = lerpV(tgt, o, ov.w);
      hsx = {
        open: lerp(hsx.open, ov.open ?? hsx.open, ov.w), point: lerp(hsx.point, ov.point ?? hsx.point, ov.w),
        ang: lerp(hsx.ang, ov.ang ?? hsx.ang, ov.w), thumb: lerp(hsx.thumb, ov.thumb ?? hsx.thumb, ov.w),
      };
      elbow = lerp(1, ov.elbow ?? 1, ov.w);
    }
    const r = ik2s(sh, tgt, d.upperArm, d.foreArm, elbow);
    return { mid: r.mid, end: r.end, hsx };
  };
  const aN = arm(shN, pose.handN, ovN);
  const aF = arm(shF, pose.handF, ovF);
  const headAng = a + pose.tilt;
  const hd = d.neck + d.headR * 0.84;
  const headL = vec(neckB.x + Math.sin(headAng) * hd + pose.headOff.x, neckB.y - Math.cos(headAng) * hd + pose.headOff.y);
  const ankN = toW(lN.end);
  const lift = Math.max(0, (groundY - ankN.y) / S - ANK);
  return {
    d, S, facing, rootX, groundY, pose,
    hipC: toW(hipC), hipN: toW(hipN), hipF: toW(hipF), kneeN: toW(lN.mid), kneeF: toW(lF.mid), ankN, ankF: toW(lF.end),
    neckB: toW(neckB), headC: toW(headL), headAng: facing * headAng, torsoAng: facing * a,
    shN: toW(shN), shF: toW(shF), elN: toW(aN.mid), elF: toW(aF.mid), wrN: toW(aN.end), wrF: toW(aF.end),
    hsN: aN.hsx, hsF: aF.hsx, up, fw, tl, shadowK: clamp(1 - lift / 90, 0.2, 1),
  };
}

// ---------- drawing ----------
export interface FaceState {
  face: Face; look: [number, number]; blink: number; t: number;
  mouth: { o: number; w: number; teeth: number; env: number }; energy: number;
}
export type HeldFn = (c: Ctx, wrist: V, handC: V, ang: number, S: number) => void;
export interface DrawOpts { t: number; drag: V; lit: number; face: FaceState; heldN?: HeldFn; heldF?: HeldFn; back?: boolean; alpha?: number; }

const FAR = "#3a2060";
export function drawCharacter(c: Ctx, rig: Rig, o: DrawOpts) {
  const d = rig.d;
  const P = gradePal(d.pal, d.id, o.lit);
  const S = rig.S;
  const fc = rig.facing;
  const L = ENV.light;
  const doc = d.id === "doctor";
  const toWorldV = (p: V, off: V): V => ({ x: p.x + off.x, y: p.y + off.y });
  const dragW: V = { x: o.drag.x, y: o.drag.y };
  if (o.alpha !== undefined && o.alpha < 1) { c.save(); c.globalAlpha = o.alpha; }

  const limb = (a: V, b: V, ra: number, rb: number, fill: string, shade: string, far = false, extra: Partial<Parameters<typeof shape>[2]> = {}) => {
    const f = far ? mix(fill, FAR, 0.16) : fill;
    const s2 = far ? mix(shade, FAR, 0.14) : shade;
    shape(c, capsule(a, b, ra * S, rb * S), { fill: f, shade: s2, shift: Math.max(3, ra * S * 0.55), sss: undefined, outline: ink(f), lw: 2.2, ...extra });
  };

  // ---- hand ----
  const drawHand = (wr: V, el: V, hsx: Rig["hsN"], far: boolean, held?: HeldFn) => {
    const a0 = Math.atan2(wr.y - el.y, wr.x - el.x);
    const ang = a0 + hsx.ang * fc;
    const r = 9.3 * S;
    const dir = vec(Math.cos(ang), Math.sin(ang));
    let tn = vec(-dir.y, dir.x);
    const sc = (n: V) => -n.y + n.x * fc * 0.6;
    if (sc(vec(-tn.x, -tn.y)) > sc(tn)) tn = vec(-tn.x, -tn.y);
    const ctr = vec(wr.x + dir.x * r * 0.85, wr.y + dir.y * r * 0.85);
    if (held) held(c, wr, ctr, ang, S);
    const sk = far ? mix(P.skin, FAR, 0.16) : P.skin;
    const skS = far ? mix(P.skinS, FAR, 0.12) : P.skinS;
    const st = { fill: sk, shade: skS, shift: 3, outline: ink(sk), lw: 1.7 };
    const open = hsx.open;
    const pt = hsx.point;
    for (let j = 0; j < 4; j++) {
      const ext = j === 0 ? Math.max(open, pt) : open * (1 - pt * 0.9);
      const lf = r * (0.5 + 1.0 * ext) * (j === 0 ? 1 + pt * 0.45 : j === 3 ? 0.85 : 1);
      const fan = (1.5 - j) * 0.17 * open * (1 - pt);
      const base = vec(ctr.x + dir.x * r * 0.45 + tn.x * (1.5 - j) * r * 0.46, ctr.y + dir.y * r * 0.45 + tn.y * (1.5 - j) * r * 0.46);
      const fd = rotV(dir, fan * (fc > 0 ? 1 : -1) * (tn.x * dir.y - tn.y * dir.x > 0 ? 1 : -1));
      shape(c, capsule(base, vec(base.x + fd.x * lf, base.y + fd.y * lf), r * 0.29, r * 0.25), st);
    }
    shape(c, circle(ctr.x, ctr.y, r), st);
    const th = hsx.thumb;
    const tb = vec(ctr.x + tn.x * r * 0.72 - dir.x * r * 0.15, ctr.y + tn.y * r * 0.72 - dir.y * r * 0.15);
    const td = norm(vec(dir.x * lerp(0.95, 0.4, th) + tn.x * lerp(0.1, 0.9, th), dir.y * lerp(0.95, 0.4, th) + tn.y * lerp(0.1, 0.9, th)));
    shape(c, capsule(tb, vec(tb.x + td.x * r * 1.0, tb.y + td.y * r * 1.0), r * 0.3, r * 0.24), st);
  };

  // ---- arm ----
  const drawArm = (sh: V, el: V, wr: V, hsx: Rig["hsN"], far: boolean, held?: HeldFn) => {
    if (!doc) {
      limb(el, wr, 6.8, 5.6, P.skin, P.skinS, far);
      const m = lerpV(el, wr, 0.5);
      limb(sh, el, 9.8, 8.4, P.top, P.topS, far);
      limb(el, m, 8.6, 7.4, P.top, P.topS, far);
    } else {
      limb(sh, el, 9.8, 8.6, P.top, P.topS, far);
      limb(el, wr, 8.6, 7.6, P.top, P.topS, far);
      const dv = norm(vec(wr.x - el.x, wr.y - el.y));
      limb(vec(wr.x - dv.x * 9 * S, wr.y - dv.y * 9 * S), wr, 7.4, 7.0, P.under, P.underS, far, { lw: 1.6 });
    }
    drawHand(wr, el, hsx, far, held);
  };

  // ---- leg ----
  const drawFoot = (ank: V, kn: V, ang: number, far: boolean) => {
    const u = vec(fc * Math.cos(ang), Math.sin(ang));
    const toeLen = lerp(8, 23, rig.pose.view);
    const heel = vec(ank.x - u.x * 6 * S, ank.y + 1.5 * S - u.y * 6 * S);
    const toe = vec(ank.x + u.x * toeLen * S, ank.y + 2.6 * S + u.y * toeLen * S);
    if (doc) {
      limb(heel, toe, 7.6, 6.6, P.shoe, P.shoeS, far, { lw: 2 });
    } else {
      limb(heel, toe, 7.2, 6.2, P.shoe, P.shoeS, far, { lw: 2 });
      const h2 = vec(heel.x + u.x * 4 * S, heel.y - 4.2 * S);
      const t2 = vec(toe.x - u.x * 2 * S, toe.y - 4.4 * S);
      limb(h2, t2, 4.6, 4.2, P.skin, P.skinS, far, { lw: 1.4 });
      line(c, [vec(ank.x - u.x * 2 * S, ank.y - 2 * S), vec(ank.x + u.x * 9 * S, ank.y + 3 * S)], ink(P.shoe), 2);
    }
  };
  const drawLeg = (hip: V, kn: V, ank: V, ang: number, far: boolean) => {
    const bg = !doc;
    limb(hip, kn, bg ? 14.2 : 13.2, bg ? 12.2 : 11, P.pants, P.pantsS, far);
    limb(kn, ank, bg ? 11.6 : 10.2, bg ? 10.2 : 7.8, P.pants, P.pantsS, far);
    drawFoot(ank, kn, ang, far);
  };

  // far side first
  drawArm(rig.shF, rig.elF, rig.wrF, rig.hsF, true, o.heldF);
  drawLeg(rig.hipF, rig.kneeF, rig.ankF, rig.pose.angF, true);
  drawLeg(rig.hipN, rig.kneeN, rig.ankN, rig.pose.angN, false);

  // ---- garment (torso + hem as one shape so cloth drapes over the thighs, sit or stand) ----
  const pose = rig.pose;
  const vs = pose.view;
  const tw = (p: V): V => ({ x: rig.rootX + fc * p.x * S, y: rig.groundY + p.y * S });
  const hipL = vec((rig.hipC.x - rig.rootX) / (fc * S), (rig.hipC.y - rig.groundY) / S);
  const hw = lerp(d.hipW, d.depth * 0.95, vs);
  const cw = lerp(d.shW * 0.88, d.depth, vs);
  const sw = lerp(d.shW, d.depth * 0.82, vs);
  const bel = d.belly * (0.35 + 0.65 * vs);
  const tl = rig.tl;
  const upL = rig.up;
  const fwL = rig.fw;
  const Pt = (h: number, off: number): V => tw(vec(hipL.x + upL.x * h * tl + fwL.x * off, hipL.y + upL.y * h * tl + fwL.y * off));
  const dirOf = (a: V, b: V) => norm(vec(b.x - a.x, b.y - a.y));
  const dN = dirOf(rig.hipN, rig.kneeN);
  const dF = dirOf(rig.hipF, rig.kneeF);
  const hemK = doc ? 0.95 : 0.8;
  const rr = doc ? 18 : 20;
  const nN = vec(dN.y * fc, -dN.x);
  const nB = vec(-dF.y * fc, dF.x);
  const dg = vec(dragW.x * 0.5, 0);
  const hemF = vec(rig.hipN.x + dN.x * d.thigh * hemK * S + nN.x * rr * S + dg.x, rig.hipN.y + dN.y * d.thigh * hemK * S + nN.y * rr * S);
  const hemB = vec(rig.hipF.x + dF.x * d.thigh * hemK * 0.88 * S + nB.x * rr * S + dg.x * 1.2, rig.hipF.y + dF.y * d.thigh * hemK * 0.88 * S + nB.y * rr * S);
  const hemM = vec((hemF.x + hemB.x) / 2 + dg.x * 0.4, (hemF.y + hemB.y) / 2 + 5 * S);
  const gp: V[] = [
    Pt(1.0, -sw * 0.96), Pt(0.7, -cw), Pt(0.32, -hw * 0.98), Pt(0.02, -hw * 1.08),
    hemB, hemM, hemF,
    Pt(0.02, hw * 1.08), Pt(0.32, hw * 0.92 + bel), Pt(0.7, cw + bel * 0.35), Pt(1.0, sw * 0.96), Pt(1.07, 10 * S), Pt(1.07, -10 * S),
  ];
  const cx = lerp(0, (hw + cw) * 0.36, vs);
  const wTop = lerp(15, 9, vs);
  const wBot = lerp(8, 5.5, vs);
  const garmentDetails = (cc: Ctx) => {
    if (doc) {
      cc.beginPath();
      poly([Pt(1.06, cx - wTop), Pt(1.06, cx + wTop), Pt(0.1, cx + wBot * 1.6), Pt(0.1, cx - wBot * 1.6)])(cc);
      cc.fillStyle = P.under;
      cc.fill();
      cc.beginPath();
      poly([Pt(1.06, cx - wTop * 0.2), Pt(1.06, cx + wTop * 0.9), Pt(0.1, cx + wBot * 1.6), Pt(0.1, cx + wBot * 0.5)])(cc);
      cc.fillStyle = P.underS;
      cc.fill();
      // tie
      cc.beginPath();
      poly([Pt(0.98, cx - 3.5), Pt(0.98, cx + 3.5), Pt(0.55, cx + 8), Pt(0.4, cx), Pt(0.55, cx - 8)])(cc);
      cc.fillStyle = P.acc;
      cc.fill();
      cc.beginPath();
      poly([Pt(0.98, cx + 0.5), Pt(0.98, cx + 3.5), Pt(0.55, cx + 8), Pt(0.4, cx)])(cc);
      cc.fillStyle = P.accS;
      cc.fill();
      cc.strokeStyle = ink(P.top);
      cc.lineWidth = 1.6;
      line(cc, [Pt(1.04, cx - wTop - 1), Pt(0.56, cx - wBot * 1.8), Pt(0.1, cx - wBot * 1.7)], ink(P.top, 0.5), 1.6);
      line(cc, [Pt(1.04, cx + wTop + 1), Pt(0.56, cx + wBot * 1.8), Pt(0.1, cx + wBot * 1.7)], ink(P.top, 0.5), 1.6);
      // pocket
      line(cc, [Pt(0.34, -cw * 0.2), Pt(0.34, -cw * 0.62), Pt(0.2, -cw * 0.62)], ink(P.top, 0.45), 1.4);
    } else {
      cc.beginPath();
      poly([Pt(1.06, cx - 4.5), Pt(1.06, cx + 4.5), Pt(0.2, cx + 4.5), Pt(0.2, cx - 4.5)])(cc);
      cc.fillStyle = P.under;
      cc.fill();
      for (let i = 0; i < 5; i++) {
        const b = Pt(0.9 - i * 0.14, cx);
        cc.beginPath();
        circle(b.x, b.y, 2.3 * S)(cc);
        cc.fillStyle = P.acc2;
        cc.fill();
      }
      line(cc, [Pt(0.2, -hw), Pt(0.2, hw + 10)], ink(P.top, 0.4), 1.2);
    }
  };
  shape(c, blob(gp), { fill: P.top, shade: P.topS, shift: 11, outline: ink(P.top), lw: 2.6, details: garmentDetails });

  // neck, collar
  const nb = rig.neckB;
  const hc = rig.headC;
  const nk = vec(nb.x + (hc.x - nb.x) * 0.55, nb.y + (hc.y - nb.y) * 0.55);
  shape(c, capsule(vec(nb.x - rig.up.x * 6 * S * fc * 0 - 0, nb.y + 4 * S), nk, 8.6 * S, 8 * S), {
    fill: P.skin, shade: P.skinS, shift: 5, outline: ink(P.skin), lw: 2,
    deepPath: ellipse(hc.x + 3, hc.y + d.headR * S * 0.98 + 2, d.headR * S * 0.82, d.headR * S * 0.5), deep: P.skinD,
  });
  if (doc) {
    shape(c, poly([Pt(1.1, -11 * S), Pt(1.1, 11 * S), Pt(0.9, cx + 14), Pt(0.9, cx - 14)]), { fill: P.under, shade: P.underS, shift: 3, outline: ink(P.under), lw: 1.6 });
  } else {
    shape(c, capsule(Pt(1.06, -9 * S), Pt(1.06, 9 * S), 4 * S, 4 * S), { fill: P.under, shade: P.underS, shift: 2, outline: ink(P.under), lw: 1.6 });
  }

  // head (behind accessories that hang on the chest)
  drawHead(c, d, P, rig, o, mixFar);

  // accessories on the chest
  if (doc) {
    // stethoscope: swings with body motion
    const sx = dragW.x * 0.7;
    const a = Pt(1.04, -9 * S);
    const b = Pt(1.04, 9 * S);
    const cp = Pt(0.45, cw * 0.6 + bel * 0.5);
    const tip = vec(cp.x + sx, cp.y + 4);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.quadraticCurveTo(Pt(0.7, -cw * 0.4).x + sx * 0.4, Pt(0.7, -cw * 0.4).y + 18, tip.x, tip.y);
    c.moveTo(b.x, b.y);
    c.quadraticCurveTo(Pt(0.7, cw * 0.55).x + sx * 0.4, Pt(0.7, cw * 0.55).y + 10, tip.x, tip.y);
    c.strokeStyle = "#454a63";
    c.lineWidth = 4.2 * S;
    c.lineCap = "round";
    c.stroke();
    c.strokeStyle = "#8b93b4";
    c.lineWidth = 1.5;
    c.stroke();
    shape(c, circle(tip.x, tip.y + 5, 7 * S), { fill: P.acc2, shade: "#8d92b0", shift: 3, outline: "#3a3a55", lw: 2 });
  } else {
    // gamcha (checked towel) over the shoulder — swings with follow-through
    const g0 = Pt(1.04, 7 * S);
    const g1 = Pt(1.0, 22 * S);
    const sw2 = dragW.x * 1.1;
    const e0 = Pt(0.28, 11 * S + 6);
    const e1 = vec(e0.x + 18 * S * fc + sw2, e0.y + 6);
    const gam: V[] = [g0, g1, vec(g1.x + (e1.x - g1.x) * 0.5, g1.y + 40 * S), vec(e1.x + 6, e1.y), vec(e0.x - 2 * fc * S + sw2 * 0.8, e0.y + 4), vec(g0.x - 3, g0.y + 40 * S)];
    shape(c, blob(gam), {
      fill: P.acc, shade: P.accS, shift: 5, outline: ink(P.acc), lw: 2,
      details: (cc) => {
        for (let i = 0; i < 8; i++) {
          const yy = g0.y + i * 9;
          line(cc, [vec(g0.x - 30, yy), vec(g0.x + 50, yy)], rgba(P.acc2, 0.85), 1.6, "butt");
          const xx = g0.x - 6 + i * 6 * fc;
          line(cc, [vec(xx, g0.y - 6), vec(xx + sw2 * 0.4, g0.y + 90)], rgba(P.acc2, 0.55), 1.2, "butt");
        }
      },
    });
  }

  // near arm + near hand in front
  drawArm(rig.shN, rig.elN, rig.wrN, rig.hsN, false, o.heldN);
  if (o.alpha !== undefined && o.alpha < 1) c.restore();
  void toWorldV; void L; void sstep; void fract;
}
const mixFar = 0;

// ======================= HEAD & FACE =======================
function drawHead(c: Ctx, d: Design, P: Pal, rig: Rig, o: DrawOpts, _far: number) {
  void _far;
  const S = rig.S;
  const R = d.headR * S;
  const C = rig.headC;
  const ang = rig.headAng;
  const fs = o.face;
  const f = fs.face;
  const t = fs.t;
  const doc = d.id === "doctor";
  const back = !!o.back;
  const ftRaw = rig.pose.turn * rig.facing;
  const ft = back ? 0 : clamp(ftRaw, -0.95, 0.95);
  const aft = Math.abs(ft);
  const s = ft >= 0 ? 1 : -1;
  const loc = (fn: PathFn): PathFn => (cc) => { cc.save(); cc.translate(C.x, C.y); cc.rotate(ang); fn(cc); cc.restore(); };
  const F = (fn: () => void) => { c.save(); c.translate(C.x, C.y); c.rotate(ang); fn(); c.restore(); };
  const skin = mix(mix(P.skin, "#e2473f", f.flush * 0.42), "#e6dcc4", f.pale * 0.5);
  const skinS = mix(mix(P.skinS, "#c23a40", f.flush * 0.4), "#b9b0b0", f.pale * 0.45);
  const lw = 2.6;
  const fx = ft * 0.42 * R;
  const fy = clamp(f.nod, -8, 12) * 0.35 * S;

  // back hair mass (doctor has a little hair at the back only; patient's cap is drawn later)
  shape(c, loc(ellipse(0, 0, R * (doc ? 1.0 : 0.97), R)), {
    fill: skin, shade: skinS, shift: R * 0.2, sss: mix(skin, P.sss, 0.7), outline: ink(skin), lw,
    deepPath: loc(ellipse(-s * R * 0.2, R * 1.05, R * 0.9, R * 0.35)), deep: P.skinD,
  });
  if (back) {
    if (doc) {
      // balding: hair only low around the back/sides
      shape(c, loc((cc) => {
        cc.ellipse(0, 0, R * 1.03, R * 1.03, 0, 0.1, Math.PI - 0.1);
        cc.quadraticCurveTo(0, -0.22 * R, R * 1.03 * Math.cos(0.1), R * 1.03 * Math.sin(0.1));
        cc.closePath();
      }), { fill: P.hair, shade: P.hairS, shift: 5, outline: ink(P.hair, 0.55), lw: 2.2 });
      F(() => {
        c.globalAlpha = 0.55;
        c.beginPath();
        c.ellipse(-0.28 * R, -0.62 * R, 0.22 * R, 0.07 * R, -0.45, 0, Math.PI * 2);
        c.fillStyle = "#fff4e0";
        c.fill();
        c.globalAlpha = 1;
      });
    } else {
      shape(c, loc(ellipse(0, 0, R * 1.02, R * 1.03)), { fill: P.hair, shade: P.hairS, shift: R * 0.22, outline: ink(P.hair, 0.6), lw });
      shape(c, loc((cc) => {
        cc.moveTo(-R * 0.95, -R * 0.35);
        for (let i = 0; i <= 8; i++) {
          const a = Math.PI + 0.2 + (i / 8) * (Math.PI - 0.4);
          const rr = R * (i % 2 ? 1.22 : 1.04);
          cc.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        cc.lineTo(R * 0.95, -R * 0.35);
        cc.closePath();
      }), { fill: P.hair, shade: P.hairS, shift: R * 0.2, outline: ink(P.hair, 0.6), lw: 2.2 });
    }
    return;
  }

  // ---- cheeks / blush ----
  if (f.blush > 0.03) {
    c.save();
    c.globalAlpha = clamp(f.blush, 0, 1) * 0.6;
    F(() => {
      for (const sd of [-1, 1]) {
        c.beginPath();
        c.ellipse(fx + sd * 0.5 * R * (1 - 0.1 * aft), 0.32 * R + fy, 0.2 * R, 0.12 * R, 0, 0, Math.PI * 2);
        c.fillStyle = "#ff6f83";
        c.fill();
      }
    });
    c.restore();
  }

  const eyeY = -0.03 * R + fy;
  const e = 0.37 * R * (1 - 0.15 * aft);
  const ink0 = "#2a1424";
  const eyes: { ex: number; rx: number; ry: number; open: number; ang: number; side: number }[] = [];

  // ---- EYES ----
  F(() => {
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const facingSide = side === s && aft > 0.05;
      const wf = facingSide ? 1 - 0.36 * aft : 1 + 0.05 * aft;
      const ex = fx + side * e;
      const rx0 = 0.215 * R * wf;
      const wide = Math.max(0, (i ? f.openR : f.open) - 1);
      const rx = rx0 * (1 + wide * 0.18);
      const ry = 0.275 * R * (1 + wide * 0.4);
      const openRaw = (i ? f.openR : f.open) * fs.blink;
      const open = clamp(openRaw, 0, 1.0);
      const bA = i ? f.browAR : f.browAL;
      eyes.push({ ex, rx, ry, open, ang: bA, side });
      const arcA = sstep((f.arc - 0.5) / 0.3);
      const lx = clamp(fs.look[0] + ft * 0.3, -1.2, 1.2);
      const ly = clamp(fs.look[1], -1, 1);
      const px = ex + lx * 0.4 * rx;
      const py = eyeY + ly * 0.36 * ry;
      // lid line geometry (inner end = toward face centre)
      const innerX = ex - side * rx;
      const outerX = ex + side * rx;
      const baseLid = eyeY - ry + (1 - open) * 2 * ry * 0.98;
      const yIn = baseLid - bA * 0.3 * ry;
      const yOut = baseLid + bA * 0.2 * ry;
      const bulge = lerp(0.18, -0.3, open) * ry;
      const lowY = eyeY + ry * (1.02 - 1.15 * f.squint) - arcA * ry * 0.4;
      if (arcA < 0.98 && open > 0.05) {
        c.save();
        c.globalAlpha = 1 - arcA;
        // visible region = ellipse ∩ below upper lid ∩ above lower lid
        c.beginPath();
        c.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
        c.clip();
        c.beginPath();
        c.moveTo(outerX + side * 3, yOut);
        c.quadraticCurveTo(ex, (yIn + yOut) / 2 + bulge * 2, innerX - side * 3, yIn);
        c.lineTo(innerX - side * 3, eyeY + ry + 5);
        c.lineTo(outerX + side * 3, eyeY + ry + 5);
        c.closePath();
        c.clip();
        c.beginPath();
        c.moveTo(ex - rx - 3, eyeY - ry - 6);
        c.lineTo(ex + rx + 3, eyeY - ry - 6);
        c.lineTo(ex + rx + 3, lowY);
        c.quadraticCurveTo(ex, lowY - arcA * ry * 0.5 - f.squint * ry * 0.35, ex - rx - 3, lowY);
        c.closePath();
        c.clip();
        c.fillStyle = "#fffbf0";
        c.fillRect(ex - rx - 4, eyeY - ry - 8, rx * 2 + 8, ry * 2 + 20);
        const ir = rx * 0.78 * clamp(f.pupil, 0.45, 1.25);
        c.beginPath();
        c.arc(px, py, ir, 0, Math.PI * 2);
        c.fillStyle = doc ? "#3d2a1c" : "#2f1d15";
        c.fill();
        c.beginPath();
        c.arc(px, py, ir * 0.58 * clamp(f.pupil, 0.5, 1.2), 0, Math.PI * 2);
        c.fillStyle = "#0f0710";
        c.fill();
        // catchlight in the direction of the scene light (upper-left)
        const sh = clamp(f.shine, 0, 1);
        c.beginPath();
        c.arc(px + ENV.light.x * ir * 0.42, py + ENV.light.y * ir * 0.42, ir * (0.1 + 0.26 * sh), 0, Math.PI * 2);
        c.fillStyle = "#ffffff";
        c.fill();
        if (sh > 0.45) {
          c.beginPath();
          c.arc(px - ENV.light.x * ir * 0.4, py - ENV.light.y * ir * 0.45, ir * 0.12, 0, Math.PI * 2);
          c.fill();
        }
        // wet eyes build before tears fall
        if (f.tears > 0.12) {
          const wy = eyeY + ry * (0.55 - f.tears * 0.55);
          c.fillStyle = "rgba(140,210,255,0.62)";
          c.fillRect(ex - rx - 2, wy, rx * 2 + 4, ry * 2);
          c.beginPath();
          c.moveTo(ex - rx, wy + 1);
          c.quadraticCurveTo(ex, wy - 3 - f.tears * 3, ex + rx, wy + 1);
          c.strokeStyle = "rgba(255,255,255,0.9)";
          c.lineWidth = 1.6;
          c.stroke();
        }
        c.restore();
        // eye outline (thin) + upper lid line (thick)
        c.beginPath();
        c.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
        c.strokeStyle = rgba(ink0, 0.55);
        c.lineWidth = 1.2;
        c.stroke();
      }
      // lid line (also the closed-eye line when blinking)
      if (arcA < 0.98) {
        c.save();
        c.globalAlpha = 1 - arcA;
        c.beginPath();
        c.moveTo(outerX + side * 2, yOut + (open < 0.05 ? ry * 0.35 : 0));
        c.quadraticCurveTo(ex, (yIn + yOut) / 2 + bulge * 2 + (open < 0.05 ? ry * 0.35 : 0), innerX - side * 1, yIn + (open < 0.05 ? ry * 0.35 : 0));
        c.strokeStyle = ink0;
        c.lineWidth = 0.075 * R + (open < 0.05 ? 0.4 : 0);
        c.lineCap = "round";
        c.stroke();
        if (!doc) {
          // tiny lash flick at the outer corner
          line(c, [vec(outerX + side * 1, yOut + 1), vec(outerX + side * 5, yOut - 3)], ink0, 2);
        }
        c.restore();
      }
      if (arcA > 0.02) {
        c.save();
        c.globalAlpha = arcA;
        c.beginPath();
        c.moveTo(ex - rx * 1.05, eyeY + ry * 0.35);
        c.quadraticCurveTo(ex, eyeY - ry * 1.15, ex + rx * 1.05, eyeY + ry * 0.35);
        c.strokeStyle = ink0;
        c.lineWidth = 0.085 * R;
        c.lineCap = "round";
        c.stroke();
        c.restore();
      }
      // tired eyebags (patient) / wrinkle (doctor)
      c.beginPath();
      c.moveTo(ex - rx * 0.8, eyeY + ry * 1.25);
      c.quadraticCurveTo(ex, eyeY + ry * 1.5, ex + rx * 0.8, eyeY + ry * 1.25);
      c.strokeStyle = rgba(P.skinD, 0.45);
      c.lineWidth = 1.3;
      c.stroke();
    }
  });

  // ---- EYEBROWS ----
  F(() => {
    for (let i = 0; i < 2; i++) {
      const eye = eyes[i];
      const raise = i ? f.browRR : f.browRL;
      const bA = i ? f.browAR : f.browAL;
      const side = eye.side;
      const by = eyeY - eye.ry - 0.2 * R - raise * 0.17 * R + (doc ? 0.02 * R : 0);
      const half = (doc ? 0.23 : 0.2) * R * (side === s && aft > 0.05 ? 1 - 0.3 * aft : 1);
      const inner = vec(eye.ex - side * half, by - bA * 0.14 * R);
      const outer = vec(eye.ex + side * half * 1.1, by + bA * 0.06 * R + 0.02 * R);
      const mid = vec(eye.ex, by - 0.06 * R - Math.abs(bA) * 0.01 * R - raise * 0.03 * R);
      c.beginPath();
      c.moveTo(inner.x, inner.y);
      c.quadraticCurveTo(mid.x, mid.y, outer.x, outer.y);
      c.strokeStyle = doc ? "#3a3440" : "#1d1624";
      c.lineWidth = (doc ? 0.15 : 0.105) * R;
      c.lineCap = "round";
      c.stroke();
    }
    if (f.lines > 0.12) {
      c.globalAlpha = clamp(f.lines, 0, 1) * 0.7;
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.moveTo(fx - 0.38 * R, -0.66 * R + k * 0.075 * R + fy);
        c.quadraticCurveTo(fx, -0.72 * R + k * 0.075 * R + fy, fx + 0.38 * R, -0.66 * R + k * 0.075 * R + fy);
        c.strokeStyle = P.skinD;
        c.lineWidth = 1.5;
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  });

  // ---- NOSE ----
  const nx = fx + ft * 0.3 * R;
  const ny = 0.2 * R + fy;
  const nr = 0.15 * R * (1 + 0.25 * aft) * (doc ? 1.12 : 1);
  shape(c, loc(ellipse(nx, ny, nr, nr * 0.88)), { fill: skin, shade: skinS, shift: nr * 0.55, sss: mix(skin, P.sss, 0.6), outline: ink(skin, 0.6), lw: 1.7 });
  if (f.nose > 0.1) {
    F(() => {
      c.globalAlpha = clamp(f.nose, 0, 1);
      line(c, [vec(nx - nr * 0.9, ny - nr * 1.2), vec(nx - nr * 0.3, ny - nr * 1.5), vec(nx + nr * 0.3, ny - nr * 1.2)], P.skinD, 1.6);
      line(c, [vec(nx - nr * 0.9, ny - nr * 0.7), vec(nx - nr * 0.3, ny - nr * 1.0), vec(nx + nr * 0.3, ny - nr * 0.7)], P.skinD, 1.6);
      c.globalAlpha = 1;
    });
  }

  // ---- MOUTH (expression + lip-sync only when this character itself speaks) ----
  const mo = fs.mouth;
  const env = mo.env;
  F(() => {
    const mw = f.mw * lerp(1, mo.w, env);
    const od0 = lerp(f.mo, Math.max(f.mo * 0.55, mo.o * fs.energy), env);
    const smile = f.smile * (1 - 0.35 * env);
    const press = f.press * (1 - env);
    const teethV = Math.max(f.teeth * (1 - 0.3 * env), mo.teeth * env * 0.9);
    const mxc = fx + ft * 0.12 * R;
    const my = 0.55 * R + fy - f.nose * 0.03 * R;
    const w = 0.36 * R * mw;
    const qv = f.quiver * Math.sin(t * 46) * 0.012 * R;
    const lift = smile * 0.14 * R;
    const lxp = mxc - w / 2 + qv;
    const rxp = mxc + w / 2 - qv;
    const ly = my - lift + f.skew * 0.03 * R;
    const ryy = my - lift - f.skew * 0.1 * R;
    const curv = smile * 0.2 * R * (1 - press * 0.9);
    let od = od0 * 0.46 * R;
    if (teethV > 0.3 && od < 0.11 * R * teethV) od = 0.11 * R * teethV;
    const midY = (ly + ryy) / 2;
    const upC = midY + curv * 0.55 - od * 0.05;
    const loC = midY + curv * 0.55 + od * 2 + f.quiver * Math.sin(t * 38) * 0.01 * R;
    const lipCol = "#4a1a2a";
    if (od < 0.9) {
      c.beginPath();
      c.moveTo(lxp, ly);
      c.quadraticCurveTo(mxc, midY + curv, rxp, ryy);
      c.strokeStyle = lipCol;
      c.lineWidth = 0.05 * R + press * 0.015 * R;
      c.lineCap = "round";
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(lxp, ly);
      c.quadraticCurveTo(mxc, upC, rxp, ryy);
      c.quadraticCurveTo(mxc, loC, lxp, ly);
      c.closePath();
      c.fillStyle = "#5b1523";
      c.fill();
      c.save();
      c.clip();
      const th = Math.min(od * 0.62, 0.13 * R) * clamp(teethV * 1.4 + 0.25, 0, 1);
      c.fillStyle = "#fffaf0";
      c.fillRect(lxp - 4, Math.min(ly, ryy) - 3, w + 8, th + 3 + (midY - Math.min(ly, ryy)) * 0.5 + Math.abs(curv) * 0.2);
      if (od > 0.18 * R) {
        c.beginPath();
        c.ellipse(mxc + w * 0.04, midY + od * 1.25, w * 0.28, od * 0.34, 0, 0, Math.PI * 2);
        c.fillStyle = "#e5707e";
        c.fill();
      }
      c.restore();
      c.beginPath();
      c.moveTo(lxp, ly);
      c.quadraticCurveTo(mxc, upC, rxp, ryy);
      c.quadraticCurveTo(mxc, loC, lxp, ly);
      c.strokeStyle = lipCol;
      c.lineWidth = 0.045 * R + 0.8;
      c.lineJoin = "round";
      c.stroke();
    }
    if (f.bite > 0.1) {
      c.fillStyle = "#fffaf0";
      c.strokeStyle = lipCol;
      c.lineWidth = 1.2;
      c.beginPath();
      c.roundRect(mxc - w * 0.16, midY + curv * 0.5 - 0.015 * R, w * 0.32, 0.08 * R * f.bite, 2);
      c.fill();
      c.stroke();
    }
    if (smile > 0.45) {
      c.globalAlpha = (smile - 0.4) * 1.3;
      line(c, [vec(lxp - 0.05 * R, ly - 0.07 * R), vec(lxp - 0.075 * R, ly), vec(lxp - 0.04 * R, ly + 0.07 * R)], P.skinD, 1.5);
      line(c, [vec(rxp + 0.05 * R, ryy - 0.07 * R), vec(rxp + 0.075 * R, ryy), vec(rxp + 0.04 * R, ryy + 0.07 * R)], P.skinD, 1.5);
      c.globalAlpha = 1;
    }
    // mustache rides the upper lip
    if (doc) {
      const my2 = Math.min(ly, ryy) - 0.1 * R - od * 0.0;
      const bob = od * 0.06;
      c.beginPath();
      c.moveTo(mxc, my2 - 0.02 * R + bob);
      c.bezierCurveTo(mxc - w * 0.35, my2 - 0.1 * R + bob, mxc - w * 0.85, my2 - 0.02 * R + bob, mxc - w * 0.95, my2 + 0.11 * R + bob + curv * -0.2);
      c.bezierCurveTo(mxc - w * 0.5, my2 + 0.05 * R + bob, mxc - w * 0.2, my2 + 0.05 * R + bob, mxc, my2 + 0.06 * R + bob);
      c.bezierCurveTo(mxc + w * 0.2, my2 + 0.05 * R + bob, mxc + w * 0.5, my2 + 0.05 * R + bob, mxc + w * 0.95, my2 + 0.11 * R + bob + curv * -0.2);
      c.bezierCurveTo(mxc + w * 0.85, my2 - 0.02 * R + bob, mxc + w * 0.35, my2 - 0.1 * R + bob, mxc, my2 - 0.02 * R + bob);
      c.closePath();
      c.fillStyle = "#3a3440";
      c.fill();
      c.strokeStyle = "#1c1722";
      c.lineWidth = 1.8;
      c.stroke();
      line(c, [vec(mxc - w * 0.7, my2 + 0.02 * R + bob), vec(mxc - w * 0.3, my2 - 0.03 * R + bob)], "#7d7686", 1.5);
    } else {
      // stubble
      c.fillStyle = rgba(P.skinD, 0.55);
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI;
        c.beginPath();
        c.arc(fx + Math.cos(a) * R * 0.5 * (0.7 + (k % 3) * 0.15), my + 0.2 * R + Math.sin(a) * R * 0.18 + (k % 2) * 3, 1.15, 0, Math.PI * 2);
        c.fill();
      }
    }
  });

  // ---- EARS ----
  const earX = -s * lerp(0.97, 0.54, aft) * R;
  const drawEar = (x: number) => {
    shape(c, loc(ellipse(x, 0.1 * R + fy, 0.16 * R, 0.23 * R)), { fill: skin, shade: skinS, shift: 3, sss: mix(skin, P.sss, 0.6), outline: ink(skin), lw: 2 });
    F(() => line(c, [vec(x - 0.02 * R, 0.0 + fy), vec(x + 0.04 * R, 0.1 * R + fy), vec(x - 0.01 * R, 0.2 * R + fy)], P.skinD, 1.3));
  };

  // ---- HAIR ----
  const dl = rotV(vec(o.drag.x * rig.facing * 0 + o.drag.x, o.drag.y), -ang);
  if (!doc) {
    const pts: V[] = [];
    const spikes = [0.0, 0.5, 0.9, 1.0, 0.4, 0.8, 0.3, 0.7, 0.2];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const ph = 0.12 + (i / n) * (Math.PI + 0.45);
      const base = vec(s * Math.cos(ph) * R * 1.04, -Math.sin(ph) * R * 1.04);
      const out = norm(vec(base.x, base.y));
      const sp = i > 0 && i < n ? spikes[i % spikes.length] * 0.2 * R + 0.02 * R : 0;
      const sway = (Math.sin(t * 1.7 + i) * 0.8 + dl.x * 0.9) * (sp / R) * 4;
      pts.push(vec(base.x + out.x * sp + sway, base.y + out.y * sp + dl.y * (sp / R) * 3));
      if (i > 0 && i < n && i % 2 === 1) {
        const ph2 = 0.12 + ((i + 0.5) / n) * (Math.PI + 0.45);
        pts.push(vec(s * Math.cos(ph2) * R * 0.98, -Math.sin(ph2) * R * 0.98));
      }
    }
    const hairPath: PathFn = loc((cc) => {
      cc.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) cc.lineTo(pts[i].x, pts[i].y);
      cc.lineTo(-s * 0.9 * R, 0.52 * R);
      cc.lineTo(-s * 0.55 * R, 0.24 * R);
      cc.quadraticCurveTo(-s * 0.32 * R, -0.12 * R, -s * 0.12 * R + fx * 0.3, -0.46 * R);
      cc.quadraticCurveTo(s * 0.3 * R + fx * 0.4, -0.66 * R + fy * 0.5, s * 0.62 * R + fx * 0.2, -0.46 * R);
      cc.quadraticCurveTo(s * 0.9 * R, -0.34 * R, pts[0].x, pts[0].y);
      cc.closePath();
    });
    shape(c, hairPath, { fill: P.hair, shade: P.hairS, shift: R * 0.2, outline: ink(P.hair, 0.55), lw: 2.4 });
    drawEar(earX);
    // hair highlight (cel) on the lit side
    F(() => {
      c.globalAlpha = 0.45;
      c.beginPath();
      c.ellipse(s * 0.1 * R - 0.28 * R, -0.78 * R, 0.2 * R, 0.05 * R, -0.5, 0, Math.PI * 2);
      c.fillStyle = mix(P.hair, "#8a7fc0", 0.55);
      c.fill();
      c.globalAlpha = 1;
    });
  } else {
    // balding: hair only around the back & over the ear, cel highlight on the dome
    const arcPts: V[] = [];
    const inner: V[] = [];
    for (let i = 0; i <= 6; i++) {
      const ph = Math.PI - 0.5 + (i / 6) * 1.35;
      arcPts.push(vec(s * Math.cos(ph) * R * 1.03, -Math.sin(ph) * R * 1.03));
      inner.push(vec(s * Math.cos(ph) * R * 0.78 + (-s) * R * 0.03, -Math.sin(ph) * R * 0.8 - 0.02 * R));
    }
    const hp: PathFn = loc((cc) => {
      cc.moveTo(arcPts[0].x, arcPts[0].y);
      for (let i = 1; i < arcPts.length; i++) cc.lineTo(arcPts[i].x, arcPts[i].y);
      for (let i = inner.length - 1; i >= 0; i--) cc.lineTo(inner[i].x, inner[i].y);
      cc.closePath();
    });
    shape(c, hp, { fill: P.hair, shade: P.hairS, shift: 4, outline: ink(P.hair, 0.55), lw: 2.2 });
    drawEar(earX);
    F(() => {
      c.globalAlpha = 0.55;
      c.beginPath();
      c.ellipse(-0.3 * R + s * 0.05 * R, -0.72 * R, 0.2 * R, 0.07 * R, -0.45, 0, Math.PI * 2);
      c.fillStyle = "#fff4e0";
      c.fill();
      c.globalAlpha = 1;
    });
  }

  // ---- GLASSES (doctor) ----
  if (doc) {
    F(() => {
      for (let i = 0; i < 2; i++) {
        const eye = eyes[i];
        c.beginPath();
        c.ellipse(eye.ex, eyeY, eye.rx * 1.55, eye.ry * 1.22, 0, 0, Math.PI * 2);
        c.fillStyle = "rgba(210,235,255,0.18)";
        c.fill();
        c.strokeStyle = P.glass;
        c.lineWidth = 0.05 * R + 0.6;
        c.stroke();
        c.beginPath();
        c.arc(eye.ex - eye.rx * 0.5, eyeY - eye.ry * 0.6, eye.rx * 0.65, Math.PI * 1.05, Math.PI * 1.55);
        c.strokeStyle = "rgba(255,255,255,0.75)";
        c.lineWidth = 2;
        c.stroke();
      }
      line(c, [vec(eyes[0].ex + eyes[0].rx * 1.5, eyeY - 0.02 * R), vec(fx, eyeY - 0.06 * R), vec(eyes[1].ex - eyes[1].rx * 1.5, eyeY - 0.02 * R)], P.glass, 0.04 * R + 0.5);
      if (aft > 0.15) line(c, [vec(-s * (e + eyes[0].rx * 1.5) * 0.98 + fx * 0 + (-s) * 0, eyeY), vec(-s * 0.9 * R, eyeY + 0.02 * R)], P.glass, 0.04 * R + 0.5);
    });
  }

  // ---- face FX: sweat, tears with gravity, anger mark ----
  F(() => {
    if (f.sweat > 0.08) {
      for (let k = 0; k < 3; k++) {
        const ph = fract(t * 0.8 + k * 0.34);
        const x = fx + (k - 1) * 0.62 * R + s * 0.2 * R;
        const y = -0.78 * R + ph * ph * 0.9 * R;
        c.globalAlpha = clamp(f.sweat, 0, 1) * (1 - ph * 0.6);
        c.beginPath();
        c.moveTo(x, y - 0.1 * R);
        c.quadraticCurveTo(x + 0.07 * R, y + 0.02 * R, x, y + 0.07 * R);
        c.quadraticCurveTo(x - 0.07 * R, y + 0.02 * R, x, y - 0.1 * R);
        c.fillStyle = "#a8e2ff";
        c.fill();
        c.strokeStyle = "#4a90c8";
        c.lineWidth = 1.2;
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (f.tears > 0.55) {
      for (const eye of eyes) {
        const ph = fract(t * 0.9 + eye.side * 0.3);
        const x = eye.ex + eye.side * eye.rx * 0.3;
        c.beginPath();
        c.moveTo(x, eyeY + eye.ry);
        c.lineTo(x + eye.side * 2, eyeY + eye.ry + (0.3 + ph * 0.25) * R);
        c.strokeStyle = "rgba(150,215,255,0.85)";
        c.lineWidth = 3;
        c.lineCap = "round";
        c.stroke();
        const tau = fract(t * 1.2 + eye.side * 0.5);
        c.beginPath();
        c.arc(x + eye.side * 2, 0.78 * R + tau * tau * 0.8 * R, 2.4, 0, Math.PI * 2);
        c.fillStyle = "rgba(150,215,255,0.9)";
        c.fill();
      }
    }
    if (f.vein > 0.3) {
      const pr = 1 + Math.sin(t * 14) * 0.12;
      const vx = fx - s * 0.5 * R * -1 + s * 0.12 * R;
      const vy = -0.8 * R;
      c.save();
      c.translate(vx + s * 0.1 * R, vy);
      c.scale(pr * f.vein, pr * f.vein);
      c.strokeStyle = "#e23a3a";
      c.lineWidth = 3.2;
      c.lineCap = "round";
      for (let q = 0; q < 4; q++) {
        const a = q * (Math.PI / 2) + Math.PI / 4;
        c.beginPath();
        c.arc(Math.cos(a) * 0.1 * R, Math.sin(a) * 0.1 * R, 0.1 * R, a + Math.PI * 0.62, a + Math.PI * 1.38);
        c.stroke();
      }
      c.restore();
    }
  });
}
