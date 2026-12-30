// Jointed 2D character rig: pose -> skeleton (IK legs/arms) -> cel-shaded drawing + cast/contact shadows.
import { Ctx, V2, lerp, clamp, cel, flat, capsuleShape, circleShape, ellipseShape, polyShape, ik2, mix, shade, INK, TAU } from './util';
import type { Design } from './designs';
import { FaceState, drawHead } from './face';

export interface HandT { x: number; y: number; ref?: 'sh' | 'head' | 'root' | 'local'; fist?: number; point?: number; link?: (w: Record<string, Joints>) => V2 | null; lw?: number }
export interface Pose {
  rx: number; ry: number; hip: number; lean: number; chest: number; rot: number; squash: number; head: number; turn: number; breath: number;
  footF: [number, number, number]; footB: [number, number, number]; handF: HandT; handB: HandT;
}
export const stand = (): Pose => ({
  rx: 0, ry: 0, hip: 1, lean: 0, chest: 0, rot: 0, squash: 1, head: 0, turn: 0, breath: 0,
  footF: [20, 0, 0], footB: [-16, 0, 0],
  handF: { x: 10, y: 150, ref: 'sh' }, handB: { x: -4, y: 150, ref: 'sh' },
});
export const hand = (x: number, y: number, ref: HandT['ref'] = 'sh', fist = 0, point = 0): HandT => ({ x, y, ref, fist, point });

export interface Joints {
  d: Design; p: Pose; ox: number; oy: number; facing: number; scale: number;
  P: V2; S: V2; SH: V2; N: V2; C: V2; hr: number; ac: number;
  hipF: V2; hipB: V2; kneeF: V2; ankF: V2; kneeB: V2; ankB: V2;
  shF: V2; shB: V2; elbF: V2; handF: V2; elbB: V2; handB: V2; footAngF: number; footAngB: number;
  liftF: number; liftB: number;
}
const ANK = 14;

export function toWorld(J: Joints, p: V2): V2 {
  const th = J.p.rot * J.facing;
  const sx = p[0] * J.facing * J.scale, sy = p[1] * J.scale * J.p.squash;
  const cr = Math.cos(th), sr = Math.sin(th);
  return [J.ox + sx * cr - sy * sr, J.oy + sx * sr + sy * cr];
}
export function toLocal(J: Joints, w: V2): V2 {
  const th = J.p.rot * J.facing;
  const dx = w[0] - J.ox, dy = w[1] - J.oy;
  const cr = Math.cos(th), sr = Math.sin(th);
  const ux = dx * cr + dy * sr, uy = -dx * sr + dy * cr;
  return [ux / (J.facing * J.scale || 1e-4), uy / (J.scale * J.p.squash || 1e-4)];
}

export function spineOf(d: Design, p: Pose) {
  const legLen = d.thigh + d.shin;
  const P: V2 = [p.rx, -legLen * 0.975 * p.hip - p.ry];
  const ac = p.lean + p.chest * 0.5;
  const u: V2 = [Math.sin(ac), -Math.cos(ac)];
  const br = p.breath * 2.2;
  const T = d.torsoLen;
  const S: V2 = [P[0] + u[0] * T, P[1] + u[1] * T - br];
  const SH: V2 = [P[0] + u[0] * T * 0.9, P[1] + u[1] * T * 0.9 - br];
  const hr = p.head;
  const nu: V2 = [Math.sin(ac * 0.6 + hr * 0.3), -Math.cos(ac * 0.6 + hr * 0.3)];
  const N: V2 = [S[0] + nu[0] * d.neck, S[1] + nu[1] * d.neck];
  const R = d.headR;
  const C: V2 = [N[0] + Math.sin(hr) * 0.9 * R, N[1] - Math.cos(hr) * 0.9 * R];
  return { P, S, SH, N, C, hr, ac, u };
}

export function handToLocal(d: Design, p: Pose, h: HandT): V2 {
  const sp = spineOf(d, p);
  const ref = h.ref || 'sh';
  if (ref === 'sh') return [sp.SH[0] + h.x, sp.SH[1] + h.y];
  if (ref === 'head') return [sp.C[0] + h.x, sp.C[1] + h.y];
  if (ref === 'root') return [h.x, -h.y];
  return [h.x, h.y];
}
function toSh(d: Design, p: Pose, h: HandT): HandT {
  if ((h.ref || 'sh') === 'sh') return h;
  const sp = spineOf(d, p);
  const w = handToLocal(d, p, h);
  return { ...h, x: w[0] - sp.SH[0], y: w[1] - sp.SH[1], ref: 'sh' };
}
function lerpHand(d: Design, pa: Pose, a: HandT, pb: Pose, b: HandT, t: number): HandT {
  const A = toSh(d, pa, a), B = toSh(d, pb, b);
  const out: HandT = { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), ref: 'sh', fist: lerp(A.fist || 0, B.fist || 0, t), point: lerp(A.point || 0, B.point || 0, t) };
  const la = a.link ? a.lw ?? 1 : 0, lb = b.link ? b.lw ?? 1 : 0;
  if (a.link || b.link) { out.link = b.link || a.link; out.lw = lerp(la, lb, t); }
  return out;
}
export function lerpPose(d: Design, a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const l = (x: number, y: number) => lerp(x, y, t);
  const f3 = (x: [number, number, number], y: [number, number, number]): [number, number, number] => [l(x[0], y[0]), l(x[1], y[1]), l(x[2], y[2])];
  return {
    rx: l(a.rx, b.rx), ry: l(a.ry, b.ry), hip: l(a.hip, b.hip), lean: l(a.lean, b.lean), chest: l(a.chest, b.chest), rot: l(a.rot, b.rot), squash: l(a.squash, b.squash),
    head: l(a.head, b.head), turn: l(a.turn, b.turn), breath: l(a.breath, b.breath), footF: f3(a.footF, b.footF), footB: f3(a.footB, b.footB),
    handF: lerpHand(d, a, a.handF, b, b.handF, t), handB: lerpHand(d, a, a.handB, b, b.handB, t),
  };
}

export function solveBody(d: Design, p: Pose, ox: number, oy: number, facing: number): Joints {
  const sp = spineOf(d, p);
  const { P, S, SH, N, C, hr, ac } = sp;
  const hipF: V2 = [P[0] + 4, P[1] + 2], hipB: V2 = [P[0] - 5, P[1] + 2];
  const aF: V2 = [p.footF[0], -p.footF[1] - ANK], aB: V2 = [p.footB[0], -p.footB[1] - ANK];
  const lf = ik2(hipF, aF, d.thigh, d.shin, -1), lb = ik2(hipB, aB, d.thigh, d.shin, -1);
  const shF: V2 = [SH[0] + 3, SH[1] + 2], shB: V2 = [SH[0] - 6, SH[1]];
  return {
    d, p, ox, oy, facing, scale: d.scale, P, S, SH, N, C, hr, ac, hipF, hipB,
    kneeF: lf.mid, ankF: lf.end, kneeB: lb.mid, ankB: lb.end, shF, shB, elbF: shF, handF: shF, elbB: shB, handB: shB,
    footAngF: p.footF[2], footAngB: p.footB[2], liftF: Math.max(0, p.footF[1]), liftB: Math.max(0, p.footB[1]),
  };
}
export function solveArms(J: Joints, all?: Record<string, Joints>) {
  const d = J.d;
  const resolve = (h: HandT): V2 => {
    let t = handToLocal(d, J.p, h);
    if (h.link && all) {
      const w = h.link(all);
      if (w) { const lt = toLocal(J, w); const k = h.lw ?? 1; t = [lerp(t[0], lt[0], k), lerp(t[1], lt[1], k)]; }
    }
    return t;
  };
  const f = ik2(J.shF, resolve(J.p.handF), d.upArm, d.foreArm, 1);
  const b = ik2(J.shB, resolve(J.p.handB), d.upArm, d.foreArm, 1);
  J.elbF = f.mid; J.handF = f.end; J.elbB = b.mid; J.handB = b.end;
}

export interface DrawOpts { light: V2; lagHead: V2; lagHead2: V2; lagHem: V2; wind: number; t: number; dim?: number }
const rot2 = (v: V2, a: number): V2 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

export function drawHandShape(c: Ctx, p: V2, ang: number, h: HandT, d: Design, L: V2, skinCol: string) {
  const r = d.armW + 3;
  const fist = h.fist || 0, point = h.point || 0;
  c.save(); c.translate(p[0], p[1]); c.rotate(ang);
  const Ll = rot2(L, -ang);
  if (point > 0.5) {
    cel(c, capsuleShape([r * 0.6, -r * 0.35], [r * 2.4, -r * 0.35], r * 0.38, r * 0.32), skinCol, Ll, r * 0.5, 3.2, 0.25);
    cel(c, circleShape(0, 0, r * 1.02), skinCol, Ll, r * 0.5, 3.6, 0.25);
    c.beginPath(); c.moveTo(-r * 0.1, r * 0.1); c.lineTo(r * 0.5, r * 0.2); c.moveTo(-r * 0.2, r * 0.45); c.lineTo(r * 0.4, r * 0.55); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
  } else if (fist > 0.4) {
    cel(c, circleShape(r * 0.15, 0, r * 1.12), skinCol, Ll, r * 0.5, 4, 0.25);
    c.beginPath(); c.moveTo(r * 0.55, -r * 0.55); c.lineTo(r * 0.7, r * 0.55); c.moveTo(r * 0.2, -r * 0.7); c.lineTo(r * 0.3, r * 0.7); c.lineWidth = 2.6; c.strokeStyle = INK; c.stroke();
    cel(c, capsuleShape([-r * 0.3, r * 0.5], [r * 0.75, r * 0.9], r * 0.3, r * 0.3), skinCol, Ll, r * 0.3, 2.8, 0.25);
  } else {
    // open mitten hand: palm + thumb + 4 finger lines
    cel(c, capsuleShape([-r * 0.2, 0], [r * 1.0, 0.1 * r], r * 0.82, r * 0.7), skinCol, Ll, r * 0.5, 3.8, 0.25);
    cel(c, capsuleShape([r * 0.1, r * 0.55], [r * 0.9, r * 1.15], r * 0.3, r * 0.25), skinCol, Ll, r * 0.3, 3, 0.25);
    c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(r * 0.55, i * r * 0.32); c.lineTo(r * 1.55, i * r * 0.32 + 1); } c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
  }
  c.restore();
}

function drawArm(c: Ctx, J: Joints, near: boolean, o: DrawOpts, L: V2) {
  const d = J.d;
  const sh = near ? J.shF : J.shB, el = near ? J.elbF : J.elbB, hd = near ? J.handF : J.handB;
  const h = near ? J.p.handF : J.p.handB;
  const dim = near ? 0 : 0.16;
  const sleeveCol = d.sleeve === 'none' ? d.skin : (d.vest && d.sleeve !== 'long' ? d.shirt : d.shirt);
  const upCol = mix(d.sleeve === 'none' ? d.skin : sleeveCol, '#1d1626', dim);
  const foCol = mix(d.sleeve === 'long' ? d.shirt : d.skin, '#1d1626', dim);
  const skin = mix(d.skin, '#1d1626', dim);
  cel(c, capsuleShape(sh, el, d.armW * 1.05, d.armW * 0.92), upCol, L, d.armW, 5, 0.3);
  cel(c, capsuleShape(el, hd, d.armW * 0.9, d.armW * 0.72), foCol, L, d.armW * 0.9, 5, 0.3);
  if (d.sleeve === 'short') { // sleeve cuff
    const dx = el[0] - sh[0], dy = el[1] - sh[1], k = 0.86; const m: V2 = [sh[0] + dx * k, sh[1] + dy * k];
    c.beginPath(); const nx = -dy / Math.hypot(dx, dy) * d.armW * 0.98, ny = dx / Math.hypot(dx, dy) * d.armW * 0.98; c.moveTo(m[0] + nx, m[1] + ny); c.lineTo(m[0] - nx, m[1] - ny); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  }
  const ang = Math.atan2(hd[1] - el[1], hd[0] - el[0]);
  drawHandShape(c, hd, ang, h, d, L, skin);
}
function drawLeg(c: Ctx, J: Joints, near: boolean, L: V2) {
  const d = J.d;
  const hp = near ? J.hipF : J.hipB, kn = near ? J.kneeF : J.kneeB, an = near ? J.ankF : J.ankB;
  const dim = near ? 0 : 0.18;
  const pants = mix(d.pants, '#1d1626', dim), shoe = mix(d.shoe, '#1d1626', dim), skin = mix(d.skin, '#1d1626', dim);
  const lungi = d.lungi;
  cel(c, capsuleShape(hp, kn, d.legW * 1.15, d.legW * 0.95), pants, L, d.legW, 5, 0.3);
  cel(c, capsuleShape(kn, an, d.legW * 0.95, d.legW * 0.74), lungi ? skin : pants, L, d.legW * 0.9, 5, 0.3);
  // knee pad crease
  c.beginPath(); c.arc(kn[0] + 2, kn[1], d.legW * 0.55, -2.4, -0.7); c.lineWidth = 2.6; c.strokeStyle = INK; c.globalAlpha = 0.45; c.stroke(); c.globalAlpha = 1;
  const ang = near ? J.footAngF : J.footAngB;
  c.save(); c.translate(an[0], an[1]); c.rotate(ang);
  const pts: V2[] = [[-17, -9], [2, -13], [19, -3], [38, 5], [47, 12], [45, 19], [-17, 17]];
  const Ll = rot2(L, -ang);
  cel(c, polyShape(pts, true), shoe, Ll, 14, 5, 0.3);
  c.beginPath(); c.moveTo(-17, 15); c.lineTo(46, 17); c.lineWidth = 5; c.strokeStyle = '#f1ece0'; c.globalAlpha = 0.9; c.stroke(); c.globalAlpha = 1;
  c.beginPath(); c.moveTo(-17, 17); c.lineTo(46, 19); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
  c.restore();
}

function torsoPoly(J: Joints, o: DrawOpts, widen = 1): V2[] {
  const d = J.d;
  const { P, S, ac } = J;
  const u: V2 = [Math.sin(ac), -Math.cos(ac)], n: V2 = [Math.cos(ac), Math.sin(ac)];
  const tw = d.torsoW * widen, T = d.torsoLen;
  const at = (k: number, f: number): V2 => [P[0] + u[0] * T * k + n[0] * f, P[1] + u[1] * T * k + n[1] * f - (J.p.breath * 2.2 * k)];
  const bel = d.belly * 24;
  const hemLag: V2 = [clamp(o.lagHem[0], -26, 26) * 0.7, clamp(o.lagHem[1], -14, 14) * 0.3];
  return [
    at(-0.1, -tw * 0.95), at(-0.12, tw * 0.55 + hemLag[0] * 0.5), at(0.0, tw * 0.9 + hemLag[0] * 0.2), at(0.25, tw * 0.82 + bel * 0.5), at(0.5, tw * 0.86 + bel), at(0.72, tw * 0.96 + bel * 0.35),
    at(0.94, tw * 0.9), at(1.03, tw * 0.5), at(1.04, -tw * 0.4), at(0.92, -tw * 1.08), at(0.6, -tw * 1.0), at(0.25, -tw * 0.92),
  ].map((q, i) => (i < 3 ? [q[0] + hemLag[0] * (i === 1 ? 0.2 : 0.5), q[1] + hemLag[1]] : q) as V2);
}

export function drawCharacter(c: Ctx, J: Joints, face: FaceState, o: DrawOpts, propsBehind?: (c: Ctx) => void, propsFront?: (c: Ctx) => void) {
  const d = J.d, p = J.p;
  c.save();
  c.translate(J.ox, J.oy);
  c.rotate(p.rot * J.facing);
  const sgn = J.facing < 0 ? -1 : 1;
  c.scale(J.facing * J.scale, J.scale * p.squash);
  const Lr = rot2(o.light, -p.rot * J.facing);
  const L: V2 = [Lr[0] * sgn, Lr[1]];
  if (propsBehind) propsBehind(c);
  // far arm + leg
  drawArm(c, J, false, o, L);
  drawLeg(c, J, false, L);
  // pelvis
  cel(c, ellipseShape(J.P[0], J.P[1] + 6, d.torsoW * 0.95, 30), d.pants, L, 18, 5, 0.3);
  // torso
  const bodyCol = d.vest ? d.vest : d.shirt;
  const tp = torsoPoly(J, o);
  cel(c, polyShape(tp, true), bodyCol, L, 28, 5, 0.3);
  if (d.vest) { // shirt under vest shows at the collar
    c.save(); c.beginPath(); polyShape(tp, true)(c); c.clip();
    const n: V2 = [Math.cos(J.ac), Math.sin(J.ac)], u: V2 = [Math.sin(J.ac), -Math.cos(J.ac)];
    flat(c, polyShape([[J.S[0] + n[0] * 36, J.S[1] + n[1] * 36], [J.S[0] - u[0] * 40 + n[0] * 12, J.S[1] - u[1] * 40 + n[1] * 12], [J.S[0] + n[0] * 6, J.S[1] + n[1] * 6]]), d.shirt, 3);
    c.restore();
  }
  // apron
  if (d.apron) {
    const { P, ac } = J; const u: V2 = [Math.sin(ac), -Math.cos(ac)], n: V2 = [Math.cos(ac), Math.sin(ac)];
    const tw = d.torsoW, bel = d.belly * 24, T = d.torsoLen;
    const sw = clamp(o.lagHem[0], -22, 22) * 0.9;
    const at = (k: number, f: number, dy = 0): V2 => [P[0] + u[0] * T * k + n[0] * f, P[1] + u[1] * T * k + n[1] * f + dy];
    const ap = polyShape([at(0.9, tw * 0.7), at(0.82, tw * 1.05 + 4), at(0.5, tw * 0.95 + bel + 6), at(0.1, tw * 0.9 + bel * 0.4 + 6), [at(-0.2, tw * 0.75)[0] + sw, at(-0.2, 0, 50)[1] + 24], [at(-0.2, -tw * 0.1)[0] + sw * 1.4, at(-0.2, 0, 50)[1] + 34], at(0.12, -tw * 0.35), at(0.55, tw * 0.1), at(0.9, tw * 0.1)], true);
    cel(c, ap, d.apron, L, 26, 4.5, 0.18, '#d9d2c2');
    c.save(); c.beginPath(); ap(c); c.clip(); c.beginPath(); c.moveTo(at(0.4, -tw)[0], at(0.4, 0)[1]); c.lineTo(at(0.3, tw * 2.2)[0], at(0.3, 0)[1] - 4); c.lineWidth = 8; c.strokeStyle = d.accent; c.stroke(); c.restore();
  }
  // collar / neck
  const nk = capsuleShape(J.S, J.N, d.neck + 12, d.neck + 10);
  cel(c, nk, d.skin, L, 10, 5, 0.3);
  if (d.collar && !d.vest) { flat(c, polyShape([[J.S[0] - 22, J.S[1] + 2], [J.S[0] + 4, J.S[1] - 16], [J.S[0] + 26, J.S[1] + 6], [J.S[0] + 4, J.S[1] + 18]], true), d.collar, 4); }
  // gamchha scarf
  if (d.scarf) {
    const lg = o.lagHem;
    cel(c, capsuleShape([J.S[0] - 24, J.S[1] + 6], [J.S[0] + 24, J.S[1] + 6], 14, 14), d.scarf, L, 10, 4.5, 0.3);
    const sx = J.S[0] - 20, sy = J.S[1] + 12;
    cel(c, polyShape([[sx, sy], [sx - 18 + lg[0], sy + 70 + lg[1]], [sx - 42 + lg[0] * 1.4, sy + 76 + lg[1]], [sx - 28, sy - 2]], false), d.scarf, L, 10, 4, 0.3);
  }
  // near leg
  drawLeg(c, J, true, L);
  // head (rotates around the neck)
  c.save();
  c.translate(J.C[0], J.C[1]);
  c.rotate(J.hr);
  const Lh = rot2(L, -J.hr);
  const f2 = { ...face, turn: face.turn + p.turn };
  drawHead(c, d, f2, { light: Lh, lag: rot2(o.lagHead, -J.hr), lag2: rot2(o.lagHead2, -J.hr), wind: o.wind, t: o.t });
  c.restore();
  // near arm
  drawArm(c, J, true, o, L);
  if (propsFront) propsFront(c);
  c.restore();
}

/** run drawing code in the actor's local (rig) space, e.g. for held props */
export function withLocal(c: Ctx, J: Joints, fn: (c: Ctx) => void) {
  c.save();
  c.translate(J.ox, J.oy);
  c.rotate(J.p.rot * J.facing);
  c.scale(J.facing * J.scale, J.scale * J.p.squash);
  fn(c);
  c.restore();
}

export interface ShadowEnv { sk: number; sq: number; alpha: number; color: string }
/** cast shadow = every body segment projected on the ground from the single light, one union fill; contact shadows under feet */
export function drawShadow(c: Ctx, J: Joints, env: ShadowEnv, groundY = J.oy) {
  const d = J.d;
  const W = (p: V2) => toWorld(J, p);
  const proj = (w: V2): V2 => { const h = Math.max(0, groundY - w[1]); return [w[0] + h * env.sk, groundY + h * env.sq]; };
  const segs: [V2, V2, number][] = [
    [J.hipF, J.kneeF, d.legW * 1.1], [J.kneeF, J.ankF, d.legW * 0.9], [J.hipB, J.kneeB, d.legW * 1.1], [J.kneeB, J.ankB, d.legW * 0.9],
    [J.P, J.S, d.torsoW * 0.95], [J.S, J.N, 14],
    [J.shF, J.elbF, d.armW], [J.elbF, J.handF, d.armW * 0.85], [J.shB, J.elbB, d.armW], [J.elbB, J.handB, d.armW * 0.85],
  ];
  c.save();
  c.fillStyle = env.color; c.globalAlpha = env.alpha;
  c.beginPath();
  const sc = J.scale;
  for (const [a, b, r] of segs) { const pa = proj(W(a)), pb = proj(W(b)); capsuleShape(pa, pb, r * sc * 0.9, r * sc * 0.9)(c); }
  const hc = proj(W(J.C)); const hr = d.headR * sc;
  ellipseShape(hc[0], hc[1], hr * 1.0, hr * 0.9)(c);
  // feet
  for (const [a, lift] of [[J.ankF, J.liftF], [J.ankB, J.liftB]] as [V2, number][]) { const pa = proj(W(a)); ellipseShape(pa[0] + 14 * sc, pa[1] + 4, 36 * sc, 7 * sc)(c); void lift; }
  c.fill('nonzero');
  // contact shadows - darker, follow the planted foot, lighten when the foot lifts
  for (const [a, lift] of [[J.ankF, J.liftF], [J.ankB, J.liftB]] as [V2, number][]) {
    const w = W(a); const k = clamp(1 - lift / 46, 0, 1);
    c.globalAlpha = 0.5 * k * (env.alpha / 0.3);
    c.beginPath(); ellipseShape(w[0] + 14 * sc, groundY + 4, (34 - lift * 0.3) * sc, 8.5 * sc)(c); c.fillStyle = '#120a22'; c.fill();
  }
  c.restore();
  void TAU; void shade;
}
