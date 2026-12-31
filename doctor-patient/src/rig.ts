import {
  Ctx, Pt, PI, RAD, clamp, lerp, cel, pal, smooth, smoothPath, ell, line, curve, fillPath, capsule, ik2, rrect, Pal,
} from './gfx';
import { Face, Look, drawHead } from './face';

export type HandSt = 'relax' | 'fist' | 'open' | 'point' | 'grip' | 'five' | 'flat' | 'thumb' | 'cup';

export const POSE_KEYS = [
  'hx', 'hy', 'dy', 'lean', 'bend', 'hp', 'ht', 'hyaw', 'br',
  'sN', 'eN', 'ikN', 'ikNx', 'ikNy', 'sF', 'eF', 'ikF', 'ikFx', 'ikFy',
  'fnx', 'fny', 'fnr', 'ffx', 'ffy', 'ffr', 'sq',
] as const;
export type PoseKey = (typeof POSE_KEYS)[number];
export type Pose = Record<PoseKey, number>;
export const SNAP_KEYS: PoseKey[] = ['ikNx', 'ikNy', 'ikFx', 'ikFy'];

export function defaultPose(): Pose {
  return {
    hx: 0, hy: 0, dy: 0, lean: 0, bend: 0, hp: 0, ht: 0, hyaw: 0.55, br: 0,
    sN: 7, eN: 14, ikN: 0, ikNx: 0, ikNy: 0, sF: -5, eF: 12, ikF: 0, ikFx: 0, ikFy: 0,
    fnx: 30, fny: 0, fnr: 0, ffx: -8, ffy: 0, ffr: 0, sq: 0,
  };
}

export interface Dims {
  standHip: number; torso: number; neck: number; shW: number; hipW: number; torsoD: number;
  ua: number; fa: number; th: number; sh: number; ankle: number; armR: number; legR: number; belly: number;
}
export interface CharDef {
  id: 'D' | 'P';
  name: string;
  dims: Dims;
  look: Look;
  c: Record<string, string>;
}

export const DOCTOR: CharDef = {
  id: 'D',
  name: 'ডা. রহমান (Doctor)',
  dims: { standHip: 318, torso: 218, neck: 26, shW: 78, hipW: 56, torsoD: 56, ua: 118, fa: 108, th: 150, sh: 146, ankle: 24, armR: 22, legR: 30, belly: 12 },
  look: {
    R: 104, skin: '#c58b5e', hair: '#55505c', hairStyle: 'doc', iris: '#4a2f1d', browC: '#38343c', stache: '#4a4650', beard: '#6a666f',
    glasses: true, eyeRx: 20, eyeRy: 22, lip: '#a85a4c', age: 0.28, earS: 1, sclera: '#fdfbf4',
  },
  c: { coat: '#f3f3f7', shirt: '#7fb4e6', tie: '#b2283b', pants: '#3f4560', shoe: '#2c2530', steth: '#2c2c36', metal: '#c9cfdc' },
};
export const PATIENT: CharDef = {
  id: 'P',
  name: 'কালু মিয়া (Patient)',
  dims: { standHip: 312, torso: 206, neck: 28, shW: 64, hipW: 44, torsoD: 42, ua: 114, fa: 106, th: 148, sh: 144, ankle: 22, armR: 17, legR: 24, belly: 0 },
  look: {
    R: 100, skin: '#e2ab7b', hair: '#241a28', hairStyle: 'pat', iris: '#33281c', browC: '#241a28', stache: '#241a28',
    eyeRx: 22, eyeRy: 26, lip: '#b9615a', age: 0, earS: 1.25, sclera: '#fffdf5',
  },
  c: { shirt: '#eaa43a', check: '#c06c18', lungi: '#3d74bd', lcheck: '#e8f1ff', gam: '#d9343e', sandal: '#8a5a36', strap: '#d9b24c' },
};

export interface CharState {
  x: number; y: number; dir: 1 | -1; s: number;
  bodyYaw: number; view: 'front' | '3q' | 'side' | 'back';
  pose: Pose; handN: HandSt; handF: HandSt;
  face: Face; t: number;
  hairSw: number; hairLift: number; flap: number; tieSw: number; gamSw: number;
}

export interface Skel {
  pel: Pt; chest: Pt; sho: Pt; head: Pt; th1: number; th2: number; headAng: number;
  arm: { N: { s: Pt; e: Pt; w: Pt; a2: number }; F: { s: Pt; e: Pt; w: Pt; a2: number } };
  leg: { N: { h: Pt; k: Pt; a: Pt }; F: { h: Pt; k: Pt; a: Pt } };
  sep: number; hsep: number; planted: { N: boolean; F: boolean };
  toWorld: (p: Pt) => Pt;
  shadow: { a: Pt; b: Pt; r: number }[];
}

export function solve(def: CharDef, st: CharState): Skel {
  const D = def.dims, P = st.pose;
  const yaw = st.view === 'front' || st.view === 'back' ? 0 : st.view === 'side' ? 1 : st.bodyYaw;
  const cf = Math.cos((yaw * PI) / 2);
  const hipH = D.standHip + P.hy + P.dy;
  const pel: Pt = [P.hx, -hipH];
  const th1 = (P.lean * 0.5) * RAD;
  const th2 = (P.lean + P.bend) * RAD;
  const chest: Pt = [pel[0] + Math.sin(th1) * D.torso * 0.5, pel[1] - Math.cos(th1) * D.torso * 0.5 - P.br * 0.8];
  const sho: Pt = [chest[0] + Math.sin(th2) * D.torso * 0.5, chest[1] - Math.cos(th2) * D.torso * 0.5 - P.br * 1.6];
  const headAng = th2 * 0.55 + (P.ht + P.hp * 0.35) * RAD;
  const hd = D.neck + def.look.R * 0.74;
  const head: Pt = [sho[0] + Math.sin(th2 * 0.7 + (P.ht * RAD) * 0.6) * hd, sho[1] - Math.cos(th2 * 0.7 + (P.ht * RAD) * 0.6) * hd + P.hp * 0.25];
  const up2: Pt = [Math.sin(th2), -Math.cos(th2)];
  const lat2: Pt = [Math.cos(th2), Math.sin(th2)];
  const sep = Math.max(16, D.shW * 2 * cf);
  const hsep = Math.max(12, D.hipW * 2 * cf * 0.46);
  const ssc: Pt = [sho[0] - up2[0] * 20, sho[1] - up2[1] * 20];
  const toLocal = (wx: number, wy: number): Pt => [((wx - st.x) * st.dir) / st.s, (wy - st.y) / st.s];
  const mkArm = (side: 'N' | 'F') => {
    const o = side === 'N' ? -1 : 1;
    const s: Pt = [ssc[0] + lat2[0] * o * sep * 0.5, ssc[1] + lat2[1] * o * sep * 0.5];
    const a1 = (side === 'N' ? P.sN : P.sF) * RAD;
    const a2 = a1 + (side === 'N' ? P.eN : P.eF) * RAD;
    let e: Pt = [s[0] + Math.sin(a1) * D.ua, s[1] + Math.cos(a1) * D.ua];
    let w: Pt = [e[0] + Math.sin(a2) * D.fa, e[1] + Math.cos(a2) * D.fa];
    const ikw = side === 'N' ? P.ikN : P.ikF;
    if (ikw > 0.001) {
      const T = side === 'N' ? toLocal(P.ikNx, P.ikNy) : toLocal(P.ikFx, P.ikFy);
      const r = ik2(s[0], s[1], T[0], T[1], D.ua, D.fa, 1);
      e = [lerp(e[0], r.kx, ikw), lerp(e[1], r.ky, ikw)];
      w = [lerp(w[0], r.ex, ikw), lerp(w[1], r.ey, ikw)];
    }
    const fa2 = Math.atan2(w[0] - e[0], w[1] - e[1]);
    return { s, e, w, a2: fa2 };
  };
  const mkLeg = (side: 'N' | 'F') => {
    const o = side === 'N' ? -1 : 1;
    const h: Pt = [pel[0] + o * hsep * 0.5, pel[1] + 8];
    const fx = side === 'N' ? P.fnx : P.ffx;
    const fy = side === 'N' ? P.fny : P.ffy;
    const a: Pt = [fx, -(fy + P.dy + D.ankle)];
    const r = ik2(h[0], h[1], a[0], a[1], D.th, D.sh, -1);
    return { h, k: [r.kx, r.ky] as Pt, a: [r.ex, r.ey] as Pt, lift: fy + P.dy };
  };
  const aN = mkArm('N'), aF = mkArm('F');
  const lN = mkLeg('N'), lF = mkLeg('F');
  const cosS = Math.cos(0), _ = cosS;
  void _;
  const sk: Skel = {
    pel, chest, sho, head, th1, th2, headAng,
    arm: { N: aN, F: aF },
    leg: { N: { h: lN.h, k: lN.k, a: lN.a }, F: { h: lF.h, k: lF.k, a: lF.a } },
    sep, hsep, planted: { N: lN.lift < 2, F: lF.lift < 2 },
    toWorld: (p) => [st.x + p[0] * st.dir * st.s, st.y + p[1] * st.s],
    shadow: [],
  };
  const w = D.shW * 0.8 * (0.6 + 0.4 * cf);
  sk.shadow = [
    { a: pel, b: sho, r: w },
    { a: head, b: head, r: def.look.R },
    { a: aN.s, b: aN.e, r: D.armR }, { a: aN.e, b: aN.w, r: D.armR * 0.8 },
    { a: aF.s, b: aF.e, r: D.armR }, { a: aF.e, b: aF.w, r: D.armR * 0.8 },
    { a: lN.h, b: lN.k, r: D.legR }, { a: lN.k, b: lN.a, r: D.legR * 0.7 },
    { a: lF.h, b: lF.k, r: D.legR }, { a: lF.k, b: lF.a, r: D.legR * 0.7 },
  ];
  return sk;
}

// ───────────────────────── drawing helpers ─────────────────────────
function across(ctx: Ctx, a: Pt, b: Pt, t: number, r: number, color: string, lw = 2, bulge = 4) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d, ny = dx / d;
  const cx = a[0] + dx * t, cy = a[1] + dy * t;
  curve(ctx, [cx + nx * r, cy + ny * r], [cx + dx / d * bulge, cy + dy / d * bulge], [cx - nx * r, cy - ny * r], color, lw);
}
function along(ctx: Ctx, a: Pt, b: Pt, off: number, color: string, lw: number, t0 = 0.08, t1 = 0.92) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1;
  const nx = (-dy / d) * off, ny = (dx / d) * off;
  line(ctx, [[a[0] + dx * t0 + nx, a[1] + dy * t0 + ny], [a[0] + dx * t1 + nx, a[1] + dy * t1 + ny]], color, lw);
}

function drawHand(ctx: Ctx, skin: Pal, w: Pt, a2: number, state: HandSt, thumbUp = 1) {
  ctx.save();
  ctx.translate(w[0], w[1]);
  ctx.rotate(PI / 2 - a2);
  const ts = -thumbUp; // thumb side in local y
  const o = { s2: 6, s1: 2, line: 2.4 };
  const finger = (ang: number, len: number, r: number, off: number) => {
    const ex = 16 + Math.cos(ang) * len, ey = off + Math.sin(ang) * len;
    cel(ctx, capsule(14, off, r, ex, ey, r * 0.88), skin, o);
  };
  switch (state) {
    case 'fist':
    case 'grip': {
      cel(ctx, ell(18, 0, 20, 17), skin, o);
      for (let i = 0; i < 3; i++) curve(ctx, [26, -9 + i * 8], [32, -9 + i * 8 + 1], [34, -8 + i * 8], skin.o, 1.8);
      cel(ctx, capsule(10, ts * 12, 7, 28, ts * 8, 6), skin, { ...o, line: 2.2 });
      break;
    }
    case 'point': {
      cel(ctx, ell(16, 0, 17, 15), skin, o);
      cel(ctx, capsule(18, -3, 6, 50, -4, 5), skin, o);
      cel(ctx, capsule(10, ts * 11, 6.5, 24, ts * 8, 5.5), skin, { ...o, line: 2.2 });
      break;
    }
    case 'thumb': {
      cel(ctx, ell(16, 0, 18, 16), skin, o);
      cel(ctx, capsule(12, ts * 12, 7, 20, ts * 34, 6), skin, o);
      break;
    }
    case 'open':
    case 'five': {
      const spread = state === 'five' ? 0.5 : 0.3;
      cel(ctx, ell(14, 0, 17, 16), skin, o);
      for (let i = 0; i < 4; i++) finger((i - 1.5) * spread * 0.55, 30 - Math.abs(i - 1.5) * 3.5, 5.2, (i - 1.5) * 7);
      cel(ctx, capsule(8, ts * 11, 6.8, 18 + 8, ts * (22 + spread * 8), 5.6), skin, o);
      break;
    }
    case 'flat': {
      cel(ctx, capsule(10, 0, 14, 40, 0, 11), skin, o);
      cel(ctx, capsule(8, ts * 10, 6, 26, ts * 12, 5.5), skin, { ...o, line: 2.2 });
      line(ctx, [[30, -4], [40, -4]], skin.o, 1.6);
      line(ctx, [[30, 3], [40, 3]], skin.o, 1.6);
      break;
    }
    case 'cup': {
      cel(ctx, ell(16, 2, 18, 15), skin, o);
      for (let i = 0; i < 3; i++) finger(0.25 + (i - 1) * 0.15, 20, 5, -8 + i * 8);
      break;
    }
    default: {
      // relaxed mitten with thumb
      cel(ctx, ell(18, 0, 20, 14, 0.1), skin, o);
      cel(ctx, capsule(8, ts * 10, 6.4, 24, ts * 12, 5.4), skin, { ...o, line: 2.2 });
      curve(ctx, [26, -5], [32, 0], [26, 6], skin.o, 1.6);
    }
  }
  ctx.restore();
}

function drawShoe(ctx: Ctx, def: CharDef, a: Pt, rot: number, grounded: boolean) {
  ctx.save();
  ctx.translate(a[0], a[1]);
  ctx.rotate(-rot * RAD);
  if (def.id === 'D') {
    const p = pal(def.c.shoe);
    cel(ctx, smooth([[-21, 20], [-19, -6], [8, -10], [32, 6], [56, 16], [54, 27], [-6, 28]]), p, { s2: 8, s1: 3, line: 2.8 });
    fillPath(ctx, (c) => c.rect(-18, 26, 74, 5), '#e9e4f0', p.o, 1.6);
    curve(ctx, [10, -6], [22, 4], [34, 8], p.h, 2);
  } else {
    // bare foot in sandal
    const sp = pal(def.look.skin), sd = pal(def.c.sandal);
    cel(ctx, smooth([[-18, 18], [-15, -6], [8, -9], [30, 8], [52, 17], [50, 24], [-4, 25]]), sp, { s2: 8, s1: 3, line: 2.6 });
    cel(ctx, rrect(-20, 23, 74, 8, 4), sd, { s2: 3, s1: 1, line: 2.2 });
    line(ctx, [[0, 0], [24, 20]], def.c.strap, 5);
    line(ctx, [[-10, 6], [10, 22]], def.c.strap, 3);
    for (let i = 0; i < 4; i++) curve(ctx, [46 + i * 1.5, 14 + i * 2.4], [52, 15 + i * 2.4], [55, 18 + i * 2.2], sp.o, 1.4);
  }
  void grounded;
  ctx.restore();
}

// ───────────────────────── character drawing ─────────────────────────
export function drawChar(ctx: Ctx, def: CharDef, st: CharState, sk: Skel) {
  const D = def.dims, P = st.pose, C = def.c;
  const yaw = st.view === 'front' || st.view === 'back' ? 0 : st.view === 'side' ? 1 : st.bodyYaw;
  const cf = Math.cos((yaw * PI) / 2);
  const back = st.view === 'back';
  const skin = pal(def.look.skin);
  ctx.save();
  ctx.translate(st.x, st.y);
  ctx.scale(st.dir * st.s * (1 + P.sq * 0.55), st.s * (1 - P.sq));
  const up1: Pt = [Math.sin(sk.th1), -Math.cos(sk.th1)];
  const lat1: Pt = [Math.cos(sk.th1), Math.sin(sk.th1)];
  const up2: Pt = [Math.sin(sk.th2), -Math.cos(sk.th2)];
  const lat2: Pt = [Math.cos(sk.th2), Math.sin(sk.th2)];
  const add = (p: Pt, v: Pt, k: number): Pt => [p[0] + v[0] * k, p[1] + v[1] * k];

  // ── ARMS
  const drawArm = (side: 'N' | 'F') => {
    const A = sk.arm[side];
    const hand = side === 'N' ? st.handN : st.handF;
    const far = side === 'F';
    const sleeveC = def.id === 'D' ? pal(C.coat) : pal(C.shirt);
    const fade = far ? 0.0 : 0;
    void fade;
    const r0 = D.armR, r1 = D.armR * 0.82, r2 = D.armR * 0.64;
    // upper arm
    if (def.id === 'D') {
      cel(ctx, capsule(A.s[0], A.s[1], r0 + 3, A.e[0], A.e[1], r1 + 3), sleeveC, { s2: 10 });
      cel(ctx, capsule(A.e[0], A.e[1], r1 + 3, A.w[0], A.w[1], r2 + 4), sleeveC, { s2: 9 });
      // shirt cuff
      const dx = A.w[0] - A.e[0], dy = A.w[1] - A.e[1], d = Math.hypot(dx, dy) || 1;
      const cx = A.w[0] - (dx / d) * 6, cy = A.w[1] - (dy / d) * 6;
      cel(ctx, capsule(cx - (dx / d) * 8, cy - (dy / d) * 8, r2 + 4, cx, cy, r2 + 3), pal(C.shirt), { s2: 4, s1: 1, line: 2.2 });
      across(ctx, A.s, A.e, 0.55, r0 + 1, sleeveC.o, 1.6, 3);
    } else {
      // short sleeve covers upper half of upper arm
      cel(ctx, capsule(A.s[0], A.s[1], r0, A.e[0], A.e[1], r1), skin, { s2: 8, s1: 3, sss: true });
      cel(ctx, capsule(A.e[0], A.e[1], r1, A.w[0], A.w[1], r2), skin, { s2: 8, s1: 3, sss: true });
      const tx = lerp(A.s[0], A.e[0], 0.58), ty = lerp(A.s[1], A.e[1], 0.58);
      cel(ctx, capsule(A.s[0], A.s[1], r0 + 6, tx, ty, r0 + 3), pal(C.shirt), { s2: 9 });
    }
    // elbow wrinkle
    if (!(def.id === 'D')) curve(ctx, [A.e[0] - 5, A.e[1] - 3], [A.e[0] - 8, A.e[1] + 2], [A.e[0] - 4, A.e[1] + 7], skin.o, 1.4);
    drawHand(ctx, skin, A.w, A.a2, hand, side === 'N' ? 1 : -1);
  };

  // ── LEGS
  const drawLeg = (side: 'N' | 'F') => {
    const L = sk.leg[side];
    const far = side === 'F';
    if (def.id === 'D') {
      const pp = pal(C.pants);
      cel(ctx, capsule(L.h[0], L.h[1], D.legR, L.k[0], L.k[1], D.legR * 0.8), pp, { s2: 11 });
      cel(ctx, capsule(L.k[0], L.k[1], D.legR * 0.8, L.a[0], L.a[1] + 6, D.legR * 0.66), pp, { s2: 10 });
      across(ctx, L.k, L.a, 0.08, D.legR * 0.78, pp.o, 1.8, 3);
      across(ctx, L.k, L.a, 0.92, D.legR * 0.65, pp.o, 2, 2);
      along(ctx, L.k, L.a, 0, pp.h, 1.6, 0.18, 0.86);
      drawShoe(ctx, def, L.a, side === 'N' ? P.fnr : P.ffr, true);
    } else {
      const lp = pal(C.lungi);
      const rr = D.legR * 1.22;
      drawShoe(ctx, def, L.a, side === 'N' ? P.fnr : P.ffr, true);
      // lungi tube (outline-first so inner joints don't show seams)
      ctx.save();
      for (const pass of [0, 1]) {
        const paint = (p: Pal) => {
          if (pass === 0) {
            for (const [a, b, r0, r1] of [[L.h, L.k, rr, rr * 0.94], [L.k, [L.a[0], L.a[1] - 10] as Pt, rr * 0.94, rr * 0.9]] as [Pt, Pt, number, number][]) {
              ctx.beginPath();
              capsule(a[0], a[1], r0, b[0], b[1], r1)(ctx);
              ctx.lineWidth = 5.2;
              ctx.strokeStyle = p.o;
              ctx.lineJoin = 'round';
              ctx.stroke();
            }
          } else {
            const a2: Pt = [L.a[0], L.a[1] - 10];
            const path = (c: Ctx) => {
              capsule(L.h[0], L.h[1], rr, L.k[0], L.k[1], rr * 0.94)(c);
              capsule(L.k[0], L.k[1], rr * 0.94, a2[0], a2[1], rr * 0.9)(c);
            };
            cel(ctx, path, p, { s2: 14, s1: 5, line: 0 });
          }
        };
        paint(lp);
      }
      ctx.restore();
      const w1 = def.c.lcheck;
      ctx.save();
      ctx.beginPath();
      capsule(L.h[0], L.h[1], rr, L.k[0], L.k[1], rr * 0.94)(ctx);
      capsule(L.k[0], L.k[1], rr * 0.94, L.a[0], L.a[1] - 10, rr * 0.9)(ctx);
      ctx.clip();
      ctx.globalAlpha = far ? 0.45 : 0.6;
      for (const off of [-rr * 0.55, -rr * 0.1, rr * 0.35, rr * 0.8]) {
        along(ctx, L.h, L.k, off, w1, 2.2, 0, 1);
        along(ctx, L.k, [L.a[0], L.a[1] - 10], off, w1, 2.2, 0, 1);
      }
      for (let i = 1; i < 6; i++) {
        across(ctx, L.h, L.k, i / 6, rr, w1, 2.2, 0);
        across(ctx, L.k, [L.a[0], L.a[1] - 10], i / 6, rr, w1, 2.2, 0);
      }
      ctx.restore();
      curve(ctx, [L.k[0] - rr * 0.6, L.k[1] - 14], [L.k[0], L.k[1] + 4], [L.k[0] + rr * 0.6, L.k[1] - 12], lp.o, 1.8);
      // lungi hem
      across(ctx, L.k, [L.a[0], L.a[1] - 10], 0.97, rr * 0.9, lp.o, 3.2, 3);
    }
  };

  // ── TORSO (+ clothing)
  const wSh = lerp(D.torsoD * 0.88, D.shW * 1.0, cf);
  const wCh = lerp(D.torsoD * 1.0 + D.belly * 0.2, D.shW * 0.92, cf) + P.br * 1.6;
  const wWa = lerp(D.torsoD * 0.9 + D.belly, D.hipW * 1.0 + D.belly * 0.8, cf);
  const wHi = lerp(D.torsoD * 0.95, D.hipW * 1.12, cf);
  const waist = add(sk.pel, up1, D.torso * 0.22);
  const torsoPts = (e: number, hem?: boolean): Pt[] => {
    const pts: Pt[] = [
      add(add(sk.sho, lat2, -wSh * 0.5), up2, 4),
      add(add(sk.sho, lat2, -wSh - e), up2, -12),
      add(sk.chest, lat2, -wCh - e),
      add(waist, lat1, -wWa - e),
    ];
    if (hem) {
      const kN = sk.leg.N.k, hN = sk.leg.N.h, kF = sk.leg.F.k, hF = sk.leg.F.h;
      const hemB: Pt = [hF[0] + (kF[0] - hF[0]) * 0.52 - 12 - Math.max(0, -st.flap) * 22 - Math.max(0, st.flap) * -6, hF[1] + (kF[1] - hF[1]) * 0.52 + 6];
      const hemF: Pt = [hN[0] + (kN[0] - hN[0]) * 0.62 + 16 + Math.max(0, st.flap) * 18, hN[1] + (kN[1] - hN[1]) * 0.62 + 4];
      pts.push(hemB, [(hemB[0] + hemF[0]) / 2, Math.max(hemB[1], hemF[1]) + 6], hemF);
    } else {
      pts.push(add(add(sk.pel, lat1, -wHi - e), up1, -10), add(add(sk.pel, lat1, wHi + e), up1, -10));
    }
    pts.push(add(waist, lat1, wWa + e), add(sk.chest, lat2, wCh + e), add(add(sk.sho, lat2, wSh + e), up2, -12), add(add(sk.sho, lat2, wSh * 0.5), up2, 4));
    return pts;
  };
  const drawTorso = () => {
    // neck first
    const nk = add(sk.sho, up2, D.neck * 0.5);
    cel(ctx, capsule(sk.sho[0], sk.sho[1] + 4, 21, nk[0], nk[1] - 8, 19), skin, { s2: 9, s1: 4, sss: true });
    if (def.id === 'D') {
      const cp = pal(C.coat);
      const bodyPath = smooth(torsoPts(5, true));
      // shirt + tie sit under the open coat
      cel(ctx, bodyPath, cp, { s2: 15, s1: 6, line: 3 });
      if (!back) {
        const open = lerp(0.35, 1, cf);
        const colA = add(sk.sho, lat2, -14 * open - 3), colB = add(sk.sho, lat2, 14 * open + 3);
        const fr = add(add(sk.pel, up1, D.torso * 0.12), lat1, wWa * 0.12 * (yaw > 0.5 ? 1 : 0));
        const front: Pt[] = [add(colA, up2, 2), add(colB, up2, 2), add(fr, lat1, 16 * open), add(fr, lat1, -16 * open)];
        const sp = pal(C.shirt);
        cel(ctx, smooth([front[0], front[1], add(front[2], up1, 10), add(front[3], up1, 10)]), sp, { s2: 5, s1: 2, line: 2.2 });
        // tie (swings)
        const tp = pal(C.tie);
        const tx = fr[0] + Math.sin(st.tieSw) * 18, ty = fr[1];
        cel(ctx, poly3([add(colA, lat2, 14 * open), add(colB, lat2, -14 * open), [tx + 11, ty - 22], [tx, ty + 24], [tx - 11, ty - 22]]), tp, { s2: 6, s1: 2, line: 2.2 });
        // lapels
        const lap = add(sk.sho, up2, -26);
        fillPath(ctx, smooth([colA, add(lap, lat2, -34 * open), add(fr, lat1, -22 * open), add(colA, up2, -50)]), cp.b, cp.o, 2);
        // coat opening line
        const op = add(add(sk.pel, lat1, wWa * 0.35 * (1 - cf * 0.4) + 6), up1, 4);
        line(ctx, [add(sk.chest, lat2, 20 * open), op, [op[0] + 4, op[1] + 54]], cp.o, 2.4);
        // pocket + pen
        const pk = add(add(sk.pel, up1, D.torso * 0.2), lat1, -wWa * 0.65 * (0.6 + 0.4 * cf));
        fillPath(ctx, (c) => { c.rect(pk[0] - 15, pk[1] - 10, 32, 28); }, cp.b, cp.o, 2);
        line(ctx, [[pk[0] - 4, pk[1] - 18], [pk[0] - 4, pk[1] - 2]], '#2252a8', 4);
        // stethoscope around neck, chest piece swinging
        stethoscope(ctx, def, sk, st, lat2, up2, open);
      } else {
        curve(ctx, add(sk.sho, up2, -20), add(sk.chest, up2, 0), add(waist, up1, -30), cp.o, 2);
      }
      // belly cross-contour
      across(ctx, sk.chest, sk.pel, 0.6, wWa + 3, cp.o, 1.6, 4);
    } else {
      const sp = pal(C.shirt);
      const bodyPath = smooth(torsoPts(4));
      // lungi skirt bridge between legs (behind shirt)
      const lp = pal(C.lungi);
      const rr = D.legR * 1.22;
      const kN = sk.leg.N.k, kF = sk.leg.F.k;
      const skirt = smooth([
        add(add(sk.pel, lat1, -wHi - 6), up1, 6), add(add(sk.pel, lat1, wHi + 6), up1, 6),
        [kN[0] + rr * 0.9, kN[1] - 10], [kN[0], kN[1] + 4], [kF[0], kF[1] + 4], [kF[0] - rr * 0.9, kF[1] - 10],
      ]);
      cel(ctx, skirt, lp, { s2: 14, line: 3 });
      // shirt
      cel(ctx, bodyPath, sp, { s2: 13, s1: 5, line: 3 });
      ctx.save();
      ctx.beginPath();
      bodyPath(ctx);
      ctx.clip();
      ctx.globalAlpha = 0.55;
      for (let i = -4; i <= 4; i++) {
        const a = add(sk.pel, lat1, i * 15), b = add(sk.sho, lat2, i * 15);
        line(ctx, [a, b], C.check, 3.4);
      }
      for (let i = 1; i < 8; i++) {
        const a = add(add(sk.pel, up1, 0), up1, i * 28);
        line(ctx, [add(a, lat1, -90), add(a, lat1, 90)], C.check, 3.4);
      }
      ctx.restore();
      if (!back) {
        // collar + button placket
        const cl = add(sk.sho, up2, 2);
        const open = lerp(0.4, 1, cf);
        fillPath(ctx, smooth([add(cl, lat2, -22 * open), add(cl, lat2, 0 + 6), add(add(cl, up2, -30), lat2, -4), add(add(cl, up2, -22), lat2, -30 * open)]), sp.h, sp.o, 2);
        fillPath(ctx, smooth([add(cl, lat2, 22 * open), add(cl, lat2, 0), add(add(cl, up2, -34), lat2, 6), add(add(cl, up2, -22), lat2, 30 * open)]), sp.b, sp.o, 2);
        const pl = add(sk.chest, lat2, yaw > 0.5 ? 18 : 0);
        line(ctx, [add(cl, up2, -24), pl, add(waist, lat1, yaw > 0.5 ? 18 : 0)], sp.o, 2.2);
        for (let i = 0; i < 3; i++) fillPath(ctx, ell(lerp(cl[0], waist[0], 0.3 + i * 0.25) + (yaw > 0.5 ? 18 * (0.3 + i * 0.25) : 0), lerp(cl[1], waist[1], 0.3 + i * 0.25), 3.6, 3.6), '#fff4d8', sp.o, 1.4);
        // chest pocket
        const pk = add(add(sk.chest, lat2, -wCh * 0.5 * (0.5 + 0.5 * cf)), up2, 2);
        fillPath(ctx, (c) => c.rect(pk[0] - 14, pk[1] - 4, 28, 26), sp.b, sp.o, 2);
      }
      // lungi knot/waistband
      const wb = add(sk.pel, up1, 10);
      cel(ctx, smooth([add(wb, lat1, -wHi - 6), add(wb, lat1, wHi + 6), add(add(wb, lat1, wHi + 4), up1, -22), add(add(wb, lat1, -wHi - 4), up1, -22)]), lp, { s2: 6, s1: 2, line: 2.6 });
      const kt = add(add(sk.pel, up1, 24), lat1, yaw > 0.5 ? 20 : 0);
      cel(ctx, ell(kt[0], kt[1], 17, 12, 0.5), lp, { s2: 5, s1: 2, line: 2.4 });
      line(ctx, [add(kt, lat1, 5), [kt[0] + 12 + st.flap * 6, kt[1] + 28]], lp.o, 5);
      // gamchha (red towel) on the near shoulder — swings with the body
      const gp = pal(C.gam);
      const g0 = add(add(sk.sho, lat2, -wSh * 0.5), up2, 0);
      const sway = st.gamSw * 36;
      const tail = smooth([
        add(g0, lat2, -18), add(g0, lat2, 20), [g0[0] + 24 + sway * 0.6, g0[1] + 76], [g0[0] + 28 + sway, g0[1] + 152],
        [g0[0] - 8 + sway, g0[1] + 158], [g0[0] - 20 + sway * 0.4, g0[1] + 80],
      ]);
      if (!back) {
        cel(ctx, tail, gp, { s2: 9, s1: 3, line: 2.6 });
        ctx.save();
        ctx.beginPath();
        tail(ctx);
        ctx.clip();
        for (let i = 0; i < 5; i++) line(ctx, [[g0[0] - 40 + sway * i * 0.2, g0[1] + 30 + i * 28], [g0[0] + 50 + sway * i * 0.2, g0[1] + 30 + i * 28 - 4]], '#ffe9d9', 3.4);
        ctx.restore();
      }
    }
  };

  const drawNeckHead = () => {
    ctx.save();
    ctx.translate(sk.head[0], sk.head[1]);
    ctx.rotate(sk.headAng);
    drawHead(ctx, def.look, {
      face: st.face, yaw: back ? 0 : P.hyaw, pitch: P.hp / 20, t: st.t, back, hairSw: st.hairSw, hairLift: st.hairLift,
    });
    ctx.restore();
  };

  if (back) {
    drawLeg('F'); drawLeg('N'); drawArm('F'); drawTorso(); drawNeckHead(); drawArm('N');
  } else {
    drawArm('F');
    drawLeg('F');
    drawLeg('N');
    drawTorso();
    drawNeckHead();
    drawArm('N');
  }
  ctx.restore();
}

function poly3(pts: Pt[]) {
  return (c: Ctx) => smoothPath(c, pts);
}

function stethoscope(ctx: Ctx, def: CharDef, sk: Skel, st: CharState, lat2: Pt, up2: Pt, open: number) {
  const C = def.c;
  const base: Pt = [sk.sho[0] + up2[0] * -4, sk.sho[1] + up2[1] * -4];
  const L: Pt = [base[0] + lat2[0] * -28 * open, base[1] + lat2[1] * -28 * open];
  const Rr: Pt = [base[0] + lat2[0] * 28 * open, base[1] + lat2[1] * 28 * open];
  const sw = Math.sin(st.tieSw) * 14;
  const bot: Pt = [base[0] + 4 + sw, base[1] + 108];
  ctx.beginPath();
  ctx.moveTo(L[0], L[1] - 6);
  ctx.quadraticCurveTo(L[0] - 6, bot[1] - 30, bot[0] - 4, bot[1] - 6);
  ctx.moveTo(Rr[0], Rr[1] - 6);
  ctx.quadraticCurveTo(Rr[0] + 6, bot[1] - 30, bot[0] + 4, bot[1] - 6);
  ctx.strokeStyle = C.steth;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();
  const mp = pal(C.metal);
  cel(ctx, ell(bot[0], bot[1] + 6, 15, 15), mp, { s2: 6, s1: 2, line: 2.6 });
  fillPath(ctx, ell(bot[0], bot[1] + 6, 8, 8), '#5a5f72');
}
