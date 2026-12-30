// ───────── JOINTED BODY: pseudo-3D skeleton → IK → cel-shaded drawing ─────────
import { R, T, cel, limb, spline, hull, fill, stroke, ell, capsuleSub } from './draw';
import { drawHead, Expr, Look, Mouth } from './face';
import { V2, V3, add3, clamp, ik2, lerp, lerpAng, mix, normAng, ry3, rx3, rz3, sub3 } from './util';

type Ctx = CanvasRenderingContext2D;

export const DIM = { L1: 135, L2: 130, ankle: 24, A1: 100, A2: 95, hipHalf: 36, shHalf: 78 };

export type PoseT = Record<string, number>;
export const REST: PoseT = {
  yaw: 0, hipH: 272, hipX: 0, hipZ: 0, lean: 0, bend: 0, twist: 0, roll: 0, free: 0,
  flx: 40, fly: -262, flz: 0, frx: 40, fry: -262, frz: 0,
  hYaw: 0, hPitch: 0, hRoll: 0,
  lx: 14, ly: -186, lz: 4, lElb: 0.15, lCurl: 0.4, lPoint: 0, lSpread: 0.2, lFree: 1,
  rx: 14, ry: -186, rz: 4, rElb: 0.15, rCurl: 0.4, rPoint: 0, rSpread: 0.2, rFree: 1,
  micMouth: 0, glasses: 0, pen: 0,
};
export const GROUPS: Record<string, string[]> = {
  body: ['yaw', 'hipH', 'hipX', 'hipZ', 'lean', 'bend', 'twist', 'roll', 'free', 'flx', 'fly', 'flz', 'frx', 'fry', 'frz'],
  head: ['hYaw', 'hPitch', 'hRoll'],
  armL: ['lx', 'ly', 'lz', 'lElb', 'lCurl', 'lPoint', 'lSpread', 'lFree'],
  armR: ['rx', 'ry', 'rz', 'rElb', 'rCurl', 'rPoint', 'rSpread', 'rFree'],
  prop: ['micMouth', 'glasses', 'pen'],
};

export interface Outfit {
  jacket: string; jacketS: string; tee: string; teeS: string; jeans: string; jeansS: string;
  shoe: string; shoeS: string; sole: string; trim: string; belt?: string;
}
export const RATUL_LOOK: Look = {
  skin: '#d39463', skinShade: '#b06f44', hair: '#1d1526', hairShade: '#0c0812', style: 'quiff', stubble: 0.24, lip: '#9a4a3a',
};
export const RATUL_FIT: Outfit = {
  jacket: '#f3b92f', jacketS: '#c98a16', tee: '#8f2347', teeS: '#6a1835', jeans: '#31509a', jeansS: '#233a74',
  shoe: '#f5f1e8', shoeS: '#cdc6b4', sole: '#d6423a', trim: '#fff2c4',
};

export interface FootS { x: number; z: number; lift: number; yaw: number; pitch: number; planted: boolean }
export interface RigIn {
  p: PoseT; rootX: number; gy: number; feet: [FootS, FootS];
  reach: [V3 | null, V3 | null]; reachW: [number, number];
  breath: number; hem: number; t: number; micHand: number;
}
export interface Lvl { c: V2; w: number; n: V2 }
export interface RigOut {
  lv: Lvl[]; pel: V2; pelW: number;
  sh: [V2, V2]; el: [V2, V2]; wr: [V2, V2]; handDir: [number, number]; handZ: [number, number]; shZ: [number, number];
  hip: [V2, V2]; kn: [V2, V2]; an: [V2, V2]; feetPts: [V2[], V2[]]; soleY: [number, number]; footZ: [number, number];
  head: { x: number; y: number; rot: number; yaw: number; pitch: number; z: number };
  neck: V2; yawB: number; frontShift: number; micAng: number; mouthPt: V2; roll: number;
  cx: number; groundPts: [V2, V2];
}

export function solveRig(I: RigIn): RigOut {
  const p = I.p;
  const yaw = p.yaw;
  const gy = I.gy;
  const Lmax = (DIM.L1 + DIM.L2) * 0.99;
  const pxz = ry3([p.hipX, 0, p.hipZ], yaw);
  const pelX = I.rootX + pxz[0], pelZ = pxz[2];
  const hipOff: V3[] = [ry3([DIM.hipHalf, 0, 0], yaw), ry3([-DIM.hipHalf, 0, 0], yaw)];

  // pelvis height: legs can only reach so far — the pelvis dips in double support, rises over the stance leg
  let H = p.hipH;
  const fr = p.free;
  for (let i = 0; i < 2; i++) {
    const f = I.feet[i];
    const ay = DIM.ankle + f.lift;
    const dh = Math.hypot(f.x - (pelX + hipOff[i][0]), f.z - (pelZ + hipOff[i][2]));
    const hm = dh >= Lmax ? ay + 10 : ay + Math.sqrt(Lmax * Lmax - dh * dh);
    H = Math.min(H, lerp(hm, H, fr));
  }
  const pel: V3 = [pelX, H, pelZ];

  // spine chain (body frame, then yaw → view space)
  const rotS = (v: V3, f: number): V3 => rz3(rx3(ry3(v, p.twist * f), p.lean * f), p.bend * f);
  const segs: [number, number][] = [[55, 0.3], [60, 0.65], [50, 1], [22, 1]];
  const lb: V3[] = [[0, -8, 0], [0, 0, 0]];
  let cur: V3 = [0, 0, 0];
  for (const [l, f] of segs) {
    cur = add3(cur, rotS([0, l + (l === 50 ? I.breath * 3 : 0), 0], f));
    lb.push(cur);
  }
  const toView = (b: V3): V3 => add3(pel, ry3(b, yaw));
  const lv3 = lb.map(toView);

  // shoulders + arms (IK)
  const shB: V3[] = [add3(lb[4], rotS([DIM.shHalf, 0, 0], 1)), add3(lb[4], rotS([-DIM.shHalf, 0, 0], 1))];
  const shV = shB.map(toView);
  const elV: V3[] = [], wrV: V3[] = [];
  for (let i = 0; i < 2; i++) {
    const sd = i === 0 ? 1 : -1;
    const ox = i === 0 ? p.lx : p.rx, oy = i === 0 ? p.ly : p.ry, oz = i === 0 ? p.lz : p.rz, elb = i === 0 ? p.lElb : p.rElb;
    let tgt = toView(add3(shB[i], rotS([sd * ox, oy, oz], 1)));
    if (I.reach[i] && I.reachW[i] > 0) {
      const r = I.reach[i] as V3;
      tgt = [lerp(tgt[0], r[0], I.reachW[i]), lerp(tgt[1], r[1], I.reachW[i]), lerp(tgt[2], r[2], I.reachW[i])];
    }
    const pole = ry3(rotS([sd * (0.4 + elb), -0.8, -0.35], 1), yaw);
    const r = ik2(shV[i], tgt, DIM.A1, DIM.A2, pole);
    elV.push(r.mid);
    wrV.push(r.end);
  }

  // legs (IK, knees bend toward the facing direction)
  const hipV: V3[] = [add3(pel, hipOff[0]), add3(pel, hipOff[1])];
  const knV: V3[] = [], anV: V3[] = [];
  for (let i = 0; i < 2; i++) {
    const f = I.feet[i];
    const sd = i === 0 ? 1 : -1;
    const planted: V3 = [f.x, DIM.ankle + f.lift, f.z];
    const fo = i === 0 ? [p.flx, p.fly, p.flz] : [p.frx, p.fry, p.frz];
    const freeP: V3 = add3(pel, ry3([sd * fo[0], fo[1], fo[2]], yaw));
    const tg: V3 = [lerp(planted[0], freeP[0], fr), lerp(planted[1], freeP[1], fr), lerp(planted[2], freeP[2], fr)];
    const pole = ry3([sd * 0.1, 0.05, 1], yaw + (1 - fr) * 0);
    const r = ik2(hipV[i], tg, DIM.L1, DIM.L2, pole);
    knV.push(r.mid);
    anV.push(r.end);
  }

  // head
  const headB = add3(lb[5], rotS(rz3(rx3([0, 112, 6], p.hPitch), p.hRoll), 1));
  const headV = toView(headB);
  const neckV = lv3[5];

  // roll the whole body in the screen plane around the pelvis (falls, rolls, lying down)
  const ρ = p.roll;
  const cr = Math.cos(ρ), sr = Math.sin(ρ);
  const RL = (v: V3): V3 => {
    if (Math.abs(ρ) < 1e-4) return v;
    const dx = v[0] - pel[0], dy = v[1] - pel[1];
    return [pel[0] + dx * cr - dy * sr, pel[1] + dx * sr + dy * cr, v[2]];
  };
  const S = (v: V3): V2 => {
    const r = RL(v);
    return [r[0], gy - r[1]];
  };

  const normOf = (a: V2, b: V2): V2 => {
    const tx = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    return [-ty / l, tx / l];
  };
  const fl = [0, 0, 0.3, 0.65, 1, 1];
  const A = [78, 76, 68, 82, 88, 36], B = [50, 52, 46, 52, 48, 30];
  const cs = lv3.map(S);
  const lv: Lvl[] = cs.map((c, i) => {
    const a = i === 0 ? c : cs[i - 1], b = i === cs.length - 1 ? c : cs[i + 1];
    const y = yaw + p.twist * fl[i];
    const w = Math.max(16, Math.hypot(A[i] * Math.cos(y), B[i] * Math.sin(y)));
    let n = normOf(i === 0 ? c : a, i === cs.length - 1 ? c : b);
    if (i === 0) n = normOf(cs[0], cs[1]);
    if (i === cs.length - 1) n = normOf(cs[i - 1], cs[i]);
    return { c, w: i === 0 ? w + I.hem * 0 : w, n };
  });
  // jacket hem swings (secondary motion)
  lv[0].c = [lv[0].c[0] + I.hem, lv[0].c[1] + 3];

  const hy = yaw + p.twist + p.hYaw;
  const pitchTot = (p.lean + p.hPitch) * Math.max(0.2, Math.cos(hy));
  const rot = p.lean * Math.sin(yaw) + p.bend * Math.cos(yaw) + p.hPitch * Math.sin(hy) + p.hRoll * Math.cos(hy) - ρ;
  const hs = S(headV);

  // feet silhouettes (convex hull of a toe-tapered shoe box)
  const feetPts: [V2[], V2[]] = [[], []];
  const soleY: [number, number] = [0, 0];
  const footLocal: V3[] = [];
  for (const sx of [-1, 1]) {
    footLocal.push([sx * 23, -24, -30], [sx * 23, -24, 32], [sx * 16, -24, 58], [sx * 15, -3, 56], [sx * 21, 10, -24], [sx * 19, 14, 6], [sx * 15, 8, 40]);
  }
  for (let i = 0; i < 2; i++) {
    const f = I.feet[i];
    const A3 = anV[i];
    const fo = fr > 0.5 ? yaw : f.yaw;
    const fy = lerpAng(f.yaw, yaw + (i === 0 ? 0.12 : -0.12), fr);
    const pitch = lerp(f.pitch, 0.5, fr * 0 + 0);
    void fo;
    const pts: V2[] = footLocal.map((q) => {
      const v = add3(A3, ry3(rx3(q, -pitch), fy));
      return S(v);
    });
    feetPts[i] = hull(pts);
    soleY[i] = S(A3)[1];
  }

  const mouthPt: V2 = [hs[0] + Math.sin(hy) * 80 * Math.cos(rot) * 0.4, hs[1] + 60];
  const sh: [V2, V2] = [S(shV[0]), S(shV[1])];
  const el: [V2, V2] = [S(elV[0]), S(elV[1])];
  const wr: [V2, V2] = [S(wrV[0]), S(wrV[1])];
  const hd: [number, number] = [0, 0];
  for (let i = 0; i < 2; i++) {
    const dx = wr[i][0] - el[i][0], dy = wr[i][1] - el[i][1];
    hd[i] = Math.atan2(dy, dx);
  }
  const hand0 = RL(wrV[0]), hand1 = RL(wrV[1]);
  return {
    lv, pel: S(pel), pelW: Math.hypot(62 * Math.cos(yaw), 46 * Math.sin(yaw)) + 6,
    sh, el, wr, handDir: hd, handZ: [hand0[2], hand1[2]], shZ: [RL(shV[0])[2], RL(shV[1])[2]],
    hip: [S(hipV[0]), S(hipV[1])], kn: [S(knV[0]), S(knV[1])], an: [S(anV[0]), S(anV[1])],
    feetPts, soleY, footZ: [RL(anV[0])[2], RL(anV[1])[2]],
    head: { x: hs[0], y: hs[1], rot, yaw: hy, pitch: pitchTot, z: RL(headV)[2] },
    neck: S(neckV), yawB: yaw, frontShift: 0, micAng: 0, mouthPt, roll: ρ, cx: pel[0], groundPts: [[anV[0][0], gy], [anV[1][0], gy]],
  };
}

// ───────── drawing ─────────
export interface DrawIn {
  rig: RigOut; look: Look; fit: Outfit; ex: Expr; mouth: Mouth; blink: [number, number];
  qx: number; qy: number; t: number; p: PoseT; micHand: number; loud: number; penHand: number;
  curl: [number, number]; point: [number, number]; spread: [number, number];
}

export function drawBody(c: Ctx, D: DrawIn) {
  const { rig, fit, look } = D;
  const flat = !!R.flat;
  const lw = R.lw;
  void lw;
  const skin = look.skin, skinS = look.skinShade;
  // ── legs (far first)
  const order = rig.footZ[0] <= rig.footZ[1] ? [0, 1] : [1, 0];
  for (const i of order) {
    const rr = [27, 23, 17.5];
    limb(c, [rig.hip[i], rig.kn[i], rig.an[i]], rr, fit.jeans, fit.jeansS, 8);
    // shoe
    const pts = rig.feetPts[i];
    if (pts.length > 2) {
      const sb: (cc: Ctx) => void = (cc) => { cc.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) cc.lineTo(pts[k][0], pts[k][1]); cc.closePath(); };
      cel(c, sb, fit.shoe, fit.shoeS, 7);
      if (!flat) {
        c.save();
        c.beginPath();
        sb(c);
        c.clip();
        c.beginPath();
        const ys = Math.max(...pts.map((q) => q[1]));
        c.rect(-5000, ys - 11, 10000, 30);
        c.fillStyle = T(fit.sole);
        c.fill();
        c.restore();
        c.beginPath();
        sb(c);
        c.lineWidth = R.lw;
        c.strokeStyle = R.ink;
        c.lineJoin = 'round';
        c.stroke();
      }
    }
  }
  // ── pelvis (jeans) under the jacket
  cel(c, (cc) => ell(cc, rig.pel[0], rig.pel[1] + 4, rig.pelW, 34), fit.jeans, fit.jeansS, 8);

  // ── neck
  const hd = rig.head;
  limb(c, [rig.neck, [hd.x - Math.sin(hd.rot) * 70, hd.y + Math.cos(hd.rot) * 70]], [19, 18], skin, skinS, 6);

  // ── arms that sit behind the torso (far arm in profile)
  const armsOrder = [0, 1].sort((a, b) => rig.shZ[a] - rig.shZ[b]);
  const behind = armsOrder.filter((i) => rig.shZ[i] < -22 && rig.handZ[i] < 6);
  const frontArms = armsOrder.filter((i) => !(rig.shZ[i] < -22 && rig.handZ[i] < 6));
  for (const i of behind) drawArm(c, D, i);

  // ── torso (jacket) built from elliptical cross-sections along the spine
  drawTorso(c, D);

  // ── arms in front of the torso; hands reaching toward camera go in front of the head
  const lateArms = frontArms.filter((i) => rig.handZ[i] > hd.z + 28);
  for (const i of frontArms) if (!lateArms.includes(i)) drawArm(c, D, i);

  // ── head
  drawHead(c, {
    x: hd.x, y: hd.y, s: 1, yaw: hd.yaw, pitch: hd.pitch, rot: hd.rot, look, ex: D.ex, mouth: D.mouth,
    blinkL: D.blink[0], blinkR: D.blink[1], qx: D.qx, qy: D.qy, t: D.t, glasses: D.p.glasses, loud: D.loud,
  });
  for (const i of lateArms) drawArm(c, D, i);
}

function drawTorso(c: Ctx, D: DrawIn) {
  const { rig, fit } = D;
  const lv = rig.lv;
  const left: V2[] = [], right: V2[] = [];
  for (const l of lv) {
    left.push([l.c[0] - l.n[0] * l.w, l.c[1] - l.n[1] * l.w]);
    right.push([l.c[0] + l.n[0] * l.w, l.c[1] + l.n[1] * l.w]);
  }
  // hem: round the bottom edge
  const hemMid: V2 = [lv[0].c[0], lv[0].c[1] + 10];
  const pts: V2[] = [...left, ...right.slice().reverse()];
  const torsoB = (cc: Ctx) => {
    cc.moveTo(left[0][0], left[0][1]);
    spline(cc, left, false, false, 1 / 6);
    // top across the neck base
    cc.lineTo(right[right.length - 1][0], right[right.length - 1][1]);
    const rr = right.slice().reverse();
    spline(cc, rr, false, false, 1 / 6);
    cc.quadraticCurveTo(hemMid[0], hemMid[1] + 6, left[0][0], left[0][1]);
    cc.closePath();
  };
  void pts;
  cel(c, torsoB, fit.jacket, fit.jacketS, 14);
  if (R.flat) return;
  const yawB = rig.yawB;
  const cf = Math.cos(yawB);
  c.save();
  c.beginPath();
  torsoB(c);
  c.clip();
  // t-shirt V (front only) + jacket opening
  const fs = Math.sin(yawB);
  const fpt = (i: number, off: number): V2 => {
    const l = lv[i];
    const o = 48 * fs + off * cf * l.w * 0.0 + off;
    return [l.c[0] + l.n[0] * o, l.c[1] + l.n[1] * o];
  };
  if (cf > 0.08) {
    const hwid = 0.3 * 80 * cf;
    const tee: V2[] = [fpt(5, -hwid * 0.7), fpt(4, -hwid), fpt(3, -hwid * 0.8), fpt(2, -hwid * 0.7), fpt(1, -hwid * 0.7)];
    const teeR: V2[] = [fpt(1, hwid * 0.7), fpt(2, hwid * 0.7), fpt(3, hwid * 0.8), fpt(4, hwid), fpt(5, hwid * 0.7)];
    const teeB = (cc: Ctx) => {
      cc.moveTo(tee[0][0], tee[0][1]);
      for (let i = 1; i < tee.length; i++) cc.lineTo(tee[i][0], tee[i][1]);
      cc.lineTo(teeR[0][0], teeR[0][1]);
      for (let i = 1; i < teeR.length; i++) cc.lineTo(teeR[i][0], teeR[i][1]);
      cc.closePath();
    };
    // v-neck: top is lower in the middle
    const top = fpt(4, 0);
    c.beginPath();
    c.moveTo(tee[0][0] + 6, tee[0][1] - 14);
    c.lineTo(tee[1][0], tee[1][1]);
    for (let i = 2; i < tee.length; i++) c.lineTo(tee[i][0], tee[i][1]);
    c.lineTo(teeR[0][0], teeR[0][1]);
    for (let i = 1; i < teeR.length - 1; i++) c.lineTo(teeR[i][0], teeR[i][1]);
    c.lineTo(teeR[teeR.length - 1][0] - 6, teeR[teeR.length - 1][1] - 14);
    c.lineTo(top[0], top[1] - 6);
    c.closePath();
    c.fillStyle = T(fit.tee);
    c.fill();
    c.lineWidth = R.lw * 0.8;
    c.strokeStyle = R.ink;
    c.stroke();
    void teeB;
    // jacket edge lines
    stroke(c, (cc) => { cc.moveTo(tee[1][0], tee[1][1]); for (let i = 2; i < tee.length; i++) cc.lineTo(tee[i][0], tee[i][1]); }, R.lw * 0.8);
    // print on the tee: a little donkey-football badge
    const mid = fpt(2, 0);
    const bx = mid[0], by = mid[1] - 6;
    if (cf > 0.5) {
      fill(c, (cc) => ell(cc, bx, by, 16 * cf, 16), '#fff2c4');
      stroke(c, (cc) => ell(cc, bx, by, 16 * cf, 16), 2.4);
      fill(c, (cc) => ell(cc, bx + 1, by + 1, 7 * cf, 6), '#8f2347');
    }
  }
  // lapel crease & pocket
  {
    const a = fpt(4, 0), b = fpt(0, 0);
    if (cf < 0.6) stroke(c, (cc) => { cc.moveTo(a[0], a[1]); cc.lineTo(b[0], b[1]); }, R.lw * 0.7);
  }
  // cuff-line along the hem
  stroke(c, (cc) => { cc.moveTo(left[0][0], left[0][1] - 12); cc.quadraticCurveTo(hemMid[0], hemMid[1] - 6, right[0][0], right[0][1] - 12); }, 3.4, mix(fit.jacket, '#000000', 0.35));
  c.restore();
  // collar flaps
  const nb = lv[5];
  if (cf > -0.2) {
    for (const s of [-1, 1]) {
      const bx = nb.c[0] + nb.n[0] * s * nb.w * 0.9, by = nb.c[1] + nb.n[1] * s * nb.w * 0.9;
      cel(c, (cc) => { cc.moveTo(bx, by + 2); cc.lineTo(bx + s * 18 * Math.max(0.3, cf), by - 20); cc.lineTo(bx - s * 22 * Math.max(0.3, cf), by + 8); cc.closePath(); }, fit.jacket, fit.jacketS, 4, R.lw * 0.9);
    }
  }
}

function drawArm(c: Ctx, D: DrawIn, i: number) {
  const { rig, fit, look } = D;
  limb(c, [rig.sh[i], rig.el[i], rig.wr[i]], [23, 20, 16.5], fit.jacket, fit.jacketS, 8);
  if (!R.flat) {
    // tee cuff peeking out
    const a = rig.el[i], b = rig.wr[i];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const cx = b[0] - (dx / l) * 6, cy = b[1] - (dy / l) * 6;
    fill(c, (cc) => capsuleSub(cc, cx - (dx / l) * 9, cy - (dy / l) * 9, cx, cy, 17.5, 16.5), fit.tee);
    stroke(c, (cc) => { const nx = -dy / l, ny = dx / l; cc.moveTo(cx - (dx / l) * 9 + nx * 17.5, cy - (dy / l) * 9 + ny * 17.5); cc.lineTo(cx - (dx / l) * 9 - nx * 17.5, cy - (dy / l) * 9 - ny * 17.5); }, 3);
  }
  const holdsMic = D.micHand === (i === 0 ? 2 : 1);
  drawHand(c, D, i, holdsMic, look.skin, look.skinShade);
}

export function micGeometry(D: DrawIn, i: number) {
  const { rig } = D;
  const w = rig.wr[i], a = rig.handDir[i];
  const dx = Math.cos(a), dy = Math.sin(a);
  const pc: V2 = [w[0] + dx * 15, w[1] + dy * 15];
  const mm = D.p.micMouth;
  const side = i === 0 ? 1 : -1;
  const toMouth = Math.atan2(rig.mouthPt[1] + 44 - pc[1], rig.mouthPt[0] + side * 40 - pc[0]);
  const up = -Math.PI / 2 + side * -0.45;
  const ang = lerpAng(up, toMouth, mm);
  return { pc, ang };
}

function drawHand(c: Ctx, D: DrawIn, i: number, mic: boolean, skin: string, skinS: string) {
  const { rig } = D;
  const w = rig.wr[i];
  const a = rig.handDir[i];
  const dx = Math.cos(a), dy = Math.sin(a);
  const px = -dy, py = dx; // perpendicular
  const side = i === 0 ? 1 : -1;
  const curl = mic ? 1 : D.curl[i], pointing = mic ? 0 : D.point[i], spread = D.spread[i];
  const thumbS = side * (Math.cos(rig.yawB) >= 0 ? -1 : 1) * (px >= 0 ? 1 : 1);
  const pc: V2 = [w[0] + dx * 14, w[1] + dy * 14];

  if (mic) {
    const g = micGeometry(D, i);
    drawMic(c, g.pc, g.ang);
  }
  const fingers: { b: V2; ang: number; len: number; r: number }[] = [];
  for (let k = 0; k < 4; k++) {
    const off = (k - 1.5) * 8.6;
    const isIndex = k === 0;
    const base: V2 = [pc[0] + dx * 11 + px * off * thumbS * -1 * -1, pc[1] + dy * 11 + py * off * thumbS * -1 * -1];
    const ext = pointing > 0.5 ? (isIndex ? 1 : 0.15) : 1 - curl;
    const fa = a + (k - 1.5) * spread * 0.38 * (1 - curl) * -thumbS * -1 + (curl > 0.6 ? thumbS * 0.2 : 0);
    fingers.push({ b: base, ang: fa, len: 8 + 24 * ext * (isIndex && pointing > 0.5 ? 1.5 : 1), r: 5.6 });
  }
  const palm = (cc: Ctx) => ell(cc, pc[0] + dx * 2, pc[1] + dy * 2, 18, 17, a);
  // thumb
  const tb: V2 = [pc[0] + px * 13 * thumbS - dx * 1, pc[1] + py * 13 * thumbS - dy * 1];
  const ta = a + thumbS * (pointing > 0.5 ? 0.35 : 0.8 - curl * 0.45);
  const tl = 12 + 8 * (1 - curl) + (pointing > 0.5 ? 6 : 0);
  const tipT: V2 = [tb[0] + Math.cos(ta) * tl, tb[1] + Math.sin(ta) * tl];
  // draw order: thumb behind palm when fist wraps, fingers in front of palm for fist
  limb(c, [tb, tipT], [6.4, 5.6], skin, skinS, 4);
  cel(c, palm, skin, skinS, 6);
  for (const f of fingers) {
    const tip: V2 = [f.b[0] + Math.cos(f.ang) * f.len, f.b[1] + Math.sin(f.ang) * f.len];
    if (curl > 0.6 && !pointing) {
      cel(c, (cc) => ell(cc, f.b[0] + dx * 2, f.b[1] + dy * 2, 7.5, 7.5), skin, skinS, 3, R.lw * 0.8);
    } else {
      limb(c, [f.b, tip], [f.r, f.r * 0.9], skin, skinS, 3);
    }
  }
  if (curl > 0.6 && !R.flat) {
    // thumb across the fist
    limb(c, [tb, [tb[0] + dx * 12 - px * thumbS * 6, tb[1] + dy * 12 - py * thumbS * 6]], [6.4, 6], skin, skinS, 3);
  }
  if (mic) {
    const g = micGeometry(D, i);
    // fingers wrap over the handle
    cel(c, (cc) => ell(cc, g.pc[0], g.pc[1], 17, 15, g.ang + Math.PI / 2), skin, skinS, 5);
    for (let k = 0; k < 4; k++) {
      const o = (k - 1.5) * 7.5;
      const fx = g.pc[0] + Math.cos(g.ang + Math.PI / 2) * -o * 0 + Math.cos(g.ang) * o, fy = g.pc[1] + Math.sin(g.ang) * o;
      cel(c, (cc) => ell(cc, fx + Math.cos(g.ang + Math.PI / 2) * 10 * thumbS, fy + Math.sin(g.ang + Math.PI / 2) * 10 * thumbS, 8, 6, g.ang), skin, skinS, 3, R.lw * 0.7);
    }
  }
  // pen
  if (D.penHand === i + 1 && D.p.pen > 0.05 && !mic) {
    const pa = a + side * -0.3 - 0.2;
    const pa0: V2 = [pc[0] - Math.cos(pa) * 18, pc[1] - Math.sin(pa) * 18], pa1: V2 = [pc[0] + Math.cos(pa) * 42, pc[1] + Math.sin(pa) * 42];
    limb(c, [pa0, pa1], [4.2, 3], '#2563eb', '#1a3d9c', 3);
  }
}

function drawMic(c: Ctx, pc: V2, ang: number) {
  const dx = Math.cos(ang), dy = Math.sin(ang);
  const a: V2 = [pc[0] - dx * 28, pc[1] - dy * 28];
  const b: V2 = [pc[0] + dx * 52, pc[1] + dy * 52];
  limb(c, [a, b], [10.5, 12], '#34343f', '#1d1d26', 4);
  const hc: V2 = [pc[0] + dx * 74, pc[1] + dy * 74];
  cel(c, (cc) => ell(cc, hc[0], hc[1], 25, 25), '#cfd5df', '#8e97a8', 8);
  if (!R.flat) {
    c.save();
    c.beginPath();
    ell(c, hc[0], hc[1], 25, 25);
    c.clip();
    c.strokeStyle = 'rgba(40,46,60,0.55)';
    c.lineWidth = 2.2;
    for (let k = -2; k <= 2; k++) {
      c.beginPath();
      c.moveTo(hc[0] - dy * k * 9 - dx * 30, hc[1] + dx * k * 9 - dy * 30);
      c.lineTo(hc[0] - dy * k * 9 + dx * 30, hc[1] + dx * k * 9 + dy * 30);
      c.stroke();
      c.beginPath();
      c.moveTo(hc[0] + dx * k * 9 - dy * 30, hc[1] + dy * k * 9 + dx * 30);
      c.lineTo(hc[0] + dx * k * 9 + dy * 30, hc[1] + dy * k * 9 - dx * 30);
      c.stroke();
    }
    c.restore();
    c.beginPath();
    ell(c, hc[0], hc[1], 25, 25);
    c.lineWidth = R.lw;
    c.strokeStyle = R.ink;
    c.stroke();
    fill(c, (cc) => ell(cc, hc[0] - 8, hc[1] - 9, 5, 3.2, -0.6), '#ffffff');
    // red status ring
    stroke(c, (cc) => { cc.moveTo(pc[0] + dx * 36 - dy * 11, pc[1] + dy * 36 + dx * 11); cc.lineTo(pc[0] + dx * 36 + dy * 11, pc[1] + dy * 36 - dx * 11); }, 5, '#e0383f');
  }
}

/** world position of the mic head (so world props / stand know where it is) */
export function micHeadPos(D: DrawIn, i: number): V2 {
  const g = micGeometry(D, i);
  return [g.pc[0] + Math.cos(g.ang) * 74, g.pc[1] + Math.sin(g.ang) * 74];
}

export { clamp, normAng, sub3 };
