// Jointed 3D skeleton (projected to flat 2D) + cel-shaded body renderer + gait generator + secondary motion.
import { C, V3, clamp, eio, sstep, vadd, vsub, vmul, vdot, vcross, vlen, vnorm, ry, TAU, lerp } from './util';
import { Ctx, Light, PAL, cel, limb } from './draw';
import { drawHead, HeadOpts } from './face';

export const D = {
  thigh: 148, shin: 140, ankleH: 22, footF: 100, footB: 30, hipW: 46, spine: 236, sw: 84,
  neck: 24, headUp: 112, upper: 118, fore: 112,
};
export const TILT = 0.3;
const LEG = (D.thigh + D.shin) * 0.985;

export interface FootT { x: number; z: number; y: number; pitch: number; yaw: number }
export interface ArmT { x: number; y: number; z: number; pole: number; fing: number[] }
export interface Pose {
  yaw: number; px: number; pz: number; crouch: number; roll: number;
  lean: number; bend: number; twist: number; breath: number; shrug: number;
  nPitch: number; nRoll: number; hYaw: number; hPitch: number;
  feet: [FootT, FootT]; arms: [ArmT, ArmT];
}
export const FIN = {
  relax: [0.35, 0.3, 0.35, 0.42, 0.5],
  open: [0.05, 0.02, 0, 0, 0.05],
  fist: [0.75, 1, 1, 1, 1],
  point: [0.3, 0, 1, 1, 1],
  grip: [0.55, 0.7, 0.78, 0.8, 0.85],
  flat: [0.0, 0, 0, 0, 0],
  pinch: [0.6, 0.6, 1, 1, 1],
  loose: [0.2, 0.15, 0.2, 0.25, 0.3],
};
export function standPose(): Pose {
  const foot = (s: number): FootT => ({ x: s * (D.hipW + 8), z: 0, y: 0, pitch: 0, yaw: s * 0.12 });
  const arm = (): ArmT => ({ x: 44, y: 205, z: 6, pole: 0.2, fing: FIN.relax.slice() });
  return {
    yaw: 0, px: 0, pz: 0, crouch: 0, roll: 0, lean: 0, bend: 0, twist: 0, breath: 0, shrug: 0,
    nPitch: 0, nRoll: 0, hYaw: 0, hPitch: 0, feet: [foot(-1), foot(1)], arms: [arm(), arm()],
  };
}

export interface Skel {
  pel: V3; chest: V3; neckTop: V3; head: V3; hdir: V3;
  hips: V3[]; knees: V3[]; ankles: V3[]; toes: V3[]; heels: V3[];
  sh: V3[]; el: V3[]; wr: V3[]; fr: { r: V3; u: V3; f: V3 };
  headRoll: number;
}
const P = (v: V3): [number, number] => [v[0], v[1] + v[2] * TILT];

function ik2(root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  const d = vsub(target, root);
  const dist = vlen(d) || 1e-3;
  const dd = clamp(dist, Math.abs(l1 - l2) + 2, l1 + l2 - 0.5);
  const dir = vmul(d, 1 / dist);
  const end = vadd(root, vmul(dir, dd));
  const a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let pv = vsub(pole, vmul(dir, vdot(pole, dir)));
  if (vlen(pv) < 1e-4) pv = [0, 0, 1];
  pv = vnorm(pv);
  return { mid: vadd(vadd(root, vmul(dir, a)), vmul(pv, h)), end };
}

export function solve(p: Pose): Skel {
  const ank: V3[] = p.feet.map((ft) => [ft.x, -(D.ankleH + ft.y), ft.z] as V3);
  const hipOff = (s: number): V3 => {
    const x = s * D.hipW;
    return ry([x * Math.cos(p.roll), x * Math.sin(p.roll), 0], p.yaw);
  };
  let pyv = -Infinity;
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const ho = hipOff(s);
    const dx = p.px + ho[0] - ank[i][0], dz = p.pz + ho[2] - ank[i][2];
    const dv = Math.max(60, Math.sqrt(Math.max(1, LEG * LEG - dx * dx - dz * dz)));
    pyv = Math.max(pyv, ank[i][1] - dv - ho[1]);
  }
  pyv += p.crouch;
  const pel: V3 = [p.px, pyv, p.pz];
  let u: V3 = vnorm([Math.sin(p.bend) * Math.cos(p.lean), -Math.cos(p.bend) * Math.cos(p.lean), Math.sin(p.lean)]);
  u = ry(u, p.yaw);
  const r0 = ry([1, 0, 0], p.yaw + p.twist);
  const f = vnorm(vcross(u, r0));
  const r = vnorm(vcross(f, u));
  const chest = vadd(pel, vmul(u, D.spine + p.breath * 4));
  const hips: V3[] = [], knees: V3[] = [], ankles: V3[] = [], toes: V3[] = [], heels: V3[] = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const hip = vadd(pel, hipOff(s));
    const ft = p.feet[i];
    const pole = vnorm([Math.sin(ft.yaw) + s * 0.12, 0, Math.cos(ft.yaw)]);
    const res = ik2(hip, ank[i], D.thigh, D.shin, pole);
    hips.push(hip); knees.push(res.mid); ankles.push(res.end);
    const fd: V3 = [Math.sin(ft.yaw) * Math.cos(ft.pitch), -Math.sin(ft.pitch), Math.cos(ft.yaw) * Math.cos(ft.pitch)];
    toes.push(vadd(res.end, vmul(fd, D.footF)));
    heels.push(vsub(res.end, vmul(fd, D.footB)));
  }
  const sh: V3[] = [], el: V3[] = [], wr: V3[] = [];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const S = vadd(vadd(chest, vmul(r, s * D.sw)), vmul(u, -10 + p.shrug + p.breath * 3));
    const a = p.arms[i];
    const T = vadd(vadd(vadd(S, vmul(r, s * a.x)), vmul(u, -a.y)), vmul(f, a.z));
    const pole = vnorm(vadd(vadd(vmul(r, s * (0.25 + a.pole)), vmul(u, -1)), vmul(f, -0.55)));
    const res = ik2(S, T, D.upper, D.fore, pole);
    sh.push(S); el.push(res.mid); wr.push(res.end);
  }
  const neckTop = vadd(chest, vmul(u, D.neck));
  const hdir = vnorm(vadd(vadd(u, vmul(f, p.nPitch)), vmul(r, p.nRoll)));
  const head = vadd(neckTop, vmul(hdir, D.headUp));
  const hp = P(hdir);
  const headRoll = Math.atan2(hp[0], -hp[1]);
  return { pel, chest, neckTop, head, hdir, hips, knees, ankles, toes, heels, sh, el, wr, fr: { r, u, f }, headRoll };
}

// ---------- secondary motion (springs, precomputed => seek-safe) ----------
export interface Sec { tuftX: number; tuftY: number; strA: [number, number]; strB: [number, number]; chain: [number, number]; hood: number }
export const SEC0: Sec = { tuftX: 0, tuftY: 0, strA: [0, 0], strB: [0, 0], chain: [0, 0], hood: 0 };
export interface SecTrack { dt: number; data: Sec[] }
export function buildSecondary(
  dur: number,
  anchor: (t: number) => { hx: number; hy: number; cx: number; cy: number },
  wind: (t: number) => number,
): SecTrack {
  const dt = 1 / 240, n = Math.ceil(dur / dt) + 2;
  const data: Sec[] = [];
  const dtA = 1 / 80, AN: ReturnType<typeof anchor>[] = [];
  for (let i = 0; i <= Math.ceil(dur / dtA) + 2; i++) AN.push(anchor(i * dtA));
  const anchorC = (t: number) => {
    const x = t / dtA, i = Math.floor(x), f = x - i, a = AN[i], b = AN[Math.min(i + 1, AN.length - 1)];
    return { hx: lerp(a.hx, b.hx, f), hy: lerp(a.hy, b.hy, f), cx: lerp(a.cx, b.cx, f), cy: lerp(a.cy, b.cy, f) };
  };
  // springs: [pos, vel] each axis
  const st: Record<string, [number, number]> = {};
  const get = (k: string) => (st[k] ??= [0, 0]);
  let prev = anchorC(0), pv = { hx: 0, hy: 0, cx: 0, cy: 0 };
  const step = (k: string, kk: number, c: number, force: number) => {
    const s = get(k);
    const acc = -kk * s[0] - c * s[1] + force;
    s[1] += acc * dt; s[0] += s[1] * dt;
    s[0] = clamp(s[0], -90, 90);
    return s[0];
  };
  for (let i = 0; i < n; i++) {
    const t = i * dt;
    const a = anchorC(t);
    const v = { hx: (a.hx - prev.hx) / dt, hy: (a.hy - prev.hy) / dt, cx: (a.cx - prev.cx) / dt, cy: (a.cy - prev.cy) / dt };
    const acc = i === 0 ? pv : { hx: (v.hx - pv.hx) / dt, hy: (v.hy - pv.hy) / dt, cx: (v.cx - pv.cx) / dt, cy: (v.cy - pv.cy) / dt };
    const w = wind(t);
    const g = 0.0042;
    const tx = step('tx', 420, 15, -acc.hx * g * 1.6 + w * 520);
    const ty = step('ty', 420, 15, -acc.hy * g * 1.6 - 600 * 0.0);
    const ax = step('ax', 260, 9, -acc.cx * 0.0016 + w * 160);
    const az = step('az', 260, 9, -acc.cy * 0.0016);
    const bx = step('bx', 220, 8, -acc.cx * 0.0016 + w * 190);
    const bz = step('bz', 220, 8, -acc.cy * 0.0016);
    const cx = step('cx', 300, 8, -acc.cx * 0.0014);
    const cz = step('cz', 300, 8, -acc.cy * 0.0014);
    const hd = step('hd', 380, 14, -acc.cy * 0.003);
    data.push({ tuftX: tx, tuftY: ty, strA: [ax, az], strB: [bx, bz], chain: [cx, cz], hood: hd });
    prev = a; pv = v;
  }
  return { dt, data };
}
export function secAt(tr: SecTrack, t: number): Sec {
  const x = clamp(t / tr.dt, 0, tr.data.length - 2);
  const i = Math.floor(x), f = x - i;
  const a = tr.data[i], b = tr.data[i + 1];
  return {
    tuftX: lerp(a.tuftX, b.tuftX, f), tuftY: lerp(a.tuftY, b.tuftY, f),
    strA: [lerp(a.strA[0], b.strA[0], f), lerp(a.strA[1], b.strA[1], f)],
    strB: [lerp(a.strB[0], b.strB[0], f), lerp(a.strB[1], b.strB[1], f)],
    chain: [lerp(a.chain[0], b.chain[0], f), lerp(a.chain[1], b.chain[1], f)],
    hood: lerp(a.hood, b.hood, f),
  };
}

// ---------- gait ----------
export interface GaitStyle {
  S: number; d: number; lift: number; bob: number; lean: number; armAmp: number; reach: number; reachF: number;
  sway: number; pRot: number; toeOut: number; shrug: number; armX: number; fist: number; hip: number; headDip: number;
}
export const GAITS: Record<string, GaitStyle> = {
  sad:   { S: 112, d: 0.56, lift: 40, bob: 9,  lean: 0.14, armAmp: 0.2,  reach: 0.97, reachF: 0.04, sway: 8,  pRot: 0.05, toeOut: 0.1,  shrug: -6, armX: 40, fist: 0, hip: 1, headDip: 0.18 },
  walk:  { S: 150, d: 0.54, lift: 52, bob: 13, lean: 0.06, armAmp: 0.5,  reach: 0.96, reachF: 0.1,  sway: 12, pRot: 0.11, toeOut: 0.1,  shrug: 0,  armX: 40, fist: 0, hip: 1, headDip: 0 },
  strut: { S: 170, d: 0.55, lift: 58, bob: 16, lean: -0.04, armAmp: 0.55, reach: 0.94, reachF: 0.14, sway: 16, pRot: 0.16, toeOut: 0.14, shrug: 8,  armX: 50, fist: 0.3, hip: 1.05, headDip: -0.08 },
  angry: { S: 190, d: 0.52, lift: 64, bob: 15, lean: 0.14, armAmp: 0.65, reach: 0.82, reachF: 0.2,  sway: 12, pRot: 0.14, toeOut: 0.06, shrug: 10, armX: 48, fist: 1, hip: 1, headDip: 0.1 },
  run:   { S: 250, d: 0.36, lift: 118, bob: 34, lean: 0.3, armAmp: 0.95, reach: 0.55, reachF: 0.12, sway: 8,  pRot: 0.2,  toeOut: 0.05, shrug: 0,  armX: 46, fist: 1, hip: 0.95, headDip: 0 },
};
const fr = (x: number) => x - Math.floor(x);

function footTraj(q: number, st: GaitStyle, liftK: number) {
  const { S, d } = st;
  if (q < d) {
    const u = q / d;
    const toe = sstep(0.66, 1, u);
    return { z: S / 2 - S * u, y: 24 * toe, pitch: 0.34 * (1 - sstep(0, 0.22, u)) - 0.62 * toe };
  }
  const u = (q - d) / (1 - d);
  const z = -S / 2 + S * (0.5 - 0.5 * Math.cos(Math.PI * Math.pow(u, 0.92)));
  const y = (24 * (1 - sstep(0, 0.28, u)) + st.lift * liftK * Math.sin(Math.PI * Math.pow(u, 0.78)));
  const pitch = -0.62 * Math.pow(1 - u, 2) + 0.34 * sstep(0.72, 1, u) - 0.1 * Math.sin(Math.PI * u);
  return { z, y, pitch };
}

/** phase: unwrapped gait phase (1.0 = one full cycle = two steps). heading in radians (0 = toward camera, +pi/2 = screen right) */
export function gaitPose(base: Pose, phase: number, heading: number, st: GaitStyle, liftA = 1, liftB = 1): Pose {
  const p: Pose = JSON.parse(JSON.stringify(base));
  const fwd: [number, number] = [Math.sin(heading), Math.cos(heading)];
  const lat: [number, number] = [Math.cos(heading), -Math.sin(heading)];
  for (let i = 0; i < 2; i++) {
    const s = i === 0 ? -1 : 1;
    const ph = phase + (i ? 0.5 : 0);
    const tr = footTraj(fr(ph), st, i ? liftB : liftA);
    const lz = s * (D.hipW + 6) * st.hip;
    p.feet[i] = {
      x: fwd[0] * tr.z + lat[0] * lz, z: fwd[1] * tr.z + lat[1] * lz, y: tr.y, pitch: tr.pitch,
      yaw: heading + s * st.toeOut,
    };
    // arms swing opposite to their own-side leg
    const f = -st.armAmp * Math.cos(TAU * ph);
    const L = D.upper + D.fore;
    const fwdK = Math.max(0, Math.sin(f));
    const reach = st.reach - st.reachF * fwdK * 2;
    const ah = st.fist > 0.5 ? 0.5 + 0.5 * Math.max(0, Math.sin(f)) : 0;
    p.arms[i] = {
      x: st.armX, y: L * reach * Math.cos(f) * (1 - ah * 0.35), z: L * reach * Math.sin(f) * (1 + ah * 0.25) + (st.fist > 0.5 ? 30 : 0),
      pole: 0.15 + ah * 0.3, fing: st.fist > 0.5 ? FIN.fist.slice() : FIN.relax.slice(),
    };
  }
  const w = 4 * Math.PI * (phase - (st.d / 2));
  p.crouch = st.bob * 0.5 * (1 + Math.cos(w)) * 0.9 + (st.d < 0.45 ? 0 : 3);
  p.px = lat[0] * st.sway * -Math.sin(TAU * phase) + 0;
  p.pz = lat[1] * st.sway * -Math.sin(TAU * phase);
  p.yaw = heading + st.pRot * Math.cos(TAU * phase);
  p.twist = -st.pRot * 1.7 * Math.cos(TAU * phase);
  p.lean = st.lean;
  p.roll = 0.035 * Math.sin(TAU * phase);
  p.shrug = st.shrug;
  p.nPitch = st.headDip;
  return p;
}

// ---------- body renderer ----------
const sp = (v: V3) => P(v);

function drawHand(ctx: Ctx, w: V3, dirV: V3, curls: number[], thumbSide: number, L: Light, big = 1) {
  const [wx, wy] = sp(w);
  const e = sp(vadd(w, dirV));
  let ang = Math.atan2(e[1] - wy, e[0] - wx);
  const skin = C(PAL.skin), sh = C(PAL.skinSh);
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(ang);
  ctx.scale(big, big);
  // local light
  const cl = Math.cos(-ang), sl = Math.sin(-ang);
  const LL: Light = { x: L.x * cl - L.y * sl, y: L.x * sl + L.y * cl };
  const fl = [22, 27, 25, 19];
  const ys = [-21, -7, 7, 21];
  // fingers behind the palm
  for (let i = 0; i < 4; i++) {
    const c = curls[i + 1];
    const len = fl[i] * (1 - 0.62 * c);
    const bx = 34, by = ys[i] * thumbSide * 0.9;
    const bend = c * 0.5 * thumbSide;
    limb(ctx, [{ x0: bx, y0: by, x1: bx + len * Math.cos(bend), y1: by + len * Math.sin(bend) + c * 4 * thumbSide, w: 13.5 }], skin, sh, LL, 4);
  }
  // palm
  cel(ctx, (dx, dy) => { ctx.moveTo(26 + dx + 26, dy); ctx.ellipse(26 + dx, dy, 26, 24, 0, 0, TAU); }, skin, sh, LL, 9, 5);
  // thumb (in front of palm)
  const tc = curls[0];
  const tl = 26 * (1 - 0.35 * tc);
  const ta = thumbSide * (0.85 - tc * 0.65);
  limb(ctx, [{ x0: 20, y0: thumbSide * 17, x1: 20 + tl * Math.cos(ta), y1: thumbSide * 17 + tl * Math.sin(ta), w: 15 }], skin, sh, LL, 4.5);
  // knuckle lines when curled
  const avg = (curls[1] + curls[2] + curls[3] + curls[4]) / 4;
  if (avg > 0.55) {
    ctx.strokeStyle = sh; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 3; i++) { const y = (-14 + i * 14) * thumbSide; ctx.moveTo(30, y); ctx.lineTo(44, y + 1); }
    ctx.stroke();
  }
  ctx.restore();
}

function shoe(ctx: Ctx, ankle: V3, toe: V3, L: Light) {
  const [ax, ay] = sp(ankle);
  const fd = vsub(toe, ankle);
  const hx = fd[0];
  const dir = Math.abs(hx) < 6 ? (ankle[0] < 0 ? -1 : 1) : hx < 0 ? -1 : 1;
  const kx = clamp(Math.abs(hx) / D.footF, 0.5, 1.02);
  const pitch = Math.atan2(-fd[1], Math.hypot(fd[0], fd[2]));
  const rot = -pitch * clamp(Math.abs(hx) / 70, 0.35, 1);
  ctx.save();
  ctx.translate(ax, ay + fd[2] * TILT * 0.4);
  ctx.scale(dir, 1);
  ctx.rotate(rot);
  ctx.scale(kx, 1);
  ctx.translate((-36 * (1 - kx)) / 0.5, 0);
  const cl = Math.cos(-rot), sl = Math.sin(-rot);
  const lx = L.x * dir;
  const LL: Light = { x: lx * cl - L.y * sl, y: lx * sl + L.y * cl };
  const path = (dx: number, dy: number) => {
    ctx.moveTo(-28 + dx, -16 + dy);
    ctx.lineTo(-34 + dx, 8 + dy);
    ctx.quadraticCurveTo(-34 + dx, 26 + dy, -18 + dx, 26 + dy);
    ctx.lineTo(78 + dx, 26 + dy);
    ctx.quadraticCurveTo(108 + dx, 26 + dy, 106 + dx, 8 + dy);
    ctx.quadraticCurveTo(100 + dx, -4 + dy, 72 + dx, -6 + dy);
    ctx.quadraticCurveTo(30 + dx, -8 + dy, 16 + dx, -18 + dy);
    ctx.closePath();
  };
  cel(ctx, path, C(PAL.shoe), C(PAL.shoeSh), LL, 11, 6.5);
  ctx.save();
  ctx.beginPath(); path(0, 0); ctx.clip();
  ctx.fillStyle = C(PAL.sole); ctx.fillRect(-40, 14, 160, 16);
  ctx.fillStyle = C(PAL.sole); ctx.beginPath(); ctx.moveTo(-34, -2); ctx.lineTo(-16, -2); ctx.lineTo(-20, 12); ctx.lineTo(-34, 12); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = C(PAL.ink); ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(14, 14); ctx.lineTo(60, 16); ctx.stroke();
  ctx.strokeStyle = C('#ffffff'); ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(24 + i * 15, -8 + i * 0.5); ctx.lineTo(30 + i * 15, 2); ctx.stroke(); }
  ctx.restore();
}

export interface DrawOpts {
  head: Omit<HeadOpts, 'psi' | 'pitch' | 'L' | 'tuftX' | 'tuftY'>;
  sec: Sec; L: Light; groundAlpha?: number;
  props?: { hand0?: (c: Ctx, w: V3, d: V3) => void; hand1?: (c: Ctx, w: V3, d: V3) => void };
}

/** draws contact + cast shadows on the ground plane (y=0, z mapped by TILT). Cast shadow = ONE flat hard-edged union shape from the pose. */
export function drawShadows(ctx: Ctx, sk: Skel, pose: Pose, L: Light, alpha = 0.34, col = '#0b0a1e') {
  const D3: V3 = vnorm([L.x, 0.95, 0.4]);
  const proj = (v: V3): [number, number] => {
    const h = Math.max(0, -v[1]);
    return [v[0] + D3[0] * (h / D3[1]), v[2] + D3[2] * (h / D3[1])];
  };
  ctx.save();
  ctx.scale(1, TILT);
  const layer: [V3, V3, number][] = [
    [sk.hips[0], sk.knees[0], 62], [sk.knees[0], sk.ankles[0], 54], [sk.ankles[0], sk.toes[0], 32],
    [sk.hips[1], sk.knees[1], 62], [sk.knees[1], sk.ankles[1], 54], [sk.ankles[1], sk.toes[1], 32],
    [sk.pel, sk.chest, 120], [sk.sh[0], sk.el[0], 44], [sk.el[0], sk.wr[0], 38], [sk.sh[1], sk.el[1], 44], [sk.el[1], sk.wr[1], 38],
    [sk.neckTop, sk.head, 180],
  ];
  ctx.beginPath();
  for (const [a, b, w] of layer) {
    const A = proj(a), B = proj(b);
    const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * (w / 2), ny = (dx / l) * (w / 2);
    ctx.moveTo(A[0] + nx, A[1] + ny); ctx.lineTo(B[0] + nx, B[1] + ny); ctx.lineTo(B[0] - nx, B[1] - ny); ctx.lineTo(A[0] - nx, A[1] - ny); ctx.closePath();
    ctx.moveTo(A[0] + w / 2, A[1]); ctx.arc(A[0], A[1], w / 2, 0, TAU, true);
    ctx.moveTo(B[0] + w / 2, B[1]); ctx.arc(B[0], B[1], w / 2, 0, TAU, true);
  }
  ctx.fillStyle = col;
  ctx.globalAlpha = alpha * 0.7;
  ctx.fill('nonzero');
  // contact shadows: darker cel ellipse exactly where each foot touches; lighter when the foot lifts
  for (let i = 0; i < 2; i++) {
    const k = 1 - clamp(pose.feet[i].y / 90, 0, 1);
    const t = sk.toes[i], he = sk.heels[i];
    const cx = (t[0] + he[0]) / 2, cz = (t[2] + he[2]) / 2;
    ctx.globalAlpha = (0.12 + 0.42 * k) * Math.min(1, alpha * 3);
    ctx.beginPath();
    ctx.ellipse(cx, cz, 58 * (0.7 + 0.3 * k), 34 * (0.7 + 0.3 * k), 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBody(ctx: Ctx, pose: Pose, sk: Skel, o: DrawOpts) {
  const L = o.L;
  const { r, u, f } = sk.fr;
  const ink = C(PAL.ink);
  const facing = f[2]; // >0 : front toward camera
  const jeans = C(PAL.jeans), jeansSh = C(PAL.jeansSh);
  const hood = C(PAL.hoodie), hoodSh = C(PAL.hoodieSh);

  // ---- legs (far first) ----
  const order = sk.ankles[0][2] < sk.ankles[1][2] ? [0, 1] : [1, 0];
  order.forEach((i, k) => {
    const hip = sp(sk.hips[i]), kn = sp(sk.knees[i]), an = sp(sk.ankles[i]);
    const segs = [
      { x0: hip[0], y0: hip[1], x1: kn[0], y1: kn[1], w: 76 },
      { x0: kn[0], y0: kn[1], x1: an[0], y1: an[1], w: 64 },
    ];
    if (k === 0) {
      const o2 = order[1];
      const h2 = sp(sk.hips[o2]);
      segs.unshift({ x0: hip[0], y0: hip[1], x1: h2[0], y1: h2[1], w: 70 });
    }
    limb(ctx, segs, jeans, jeansSh, L, 7);
    // folded cuff
    const dx = an[0] - kn[0], dy = an[1] - kn[1], l = Math.hypot(dx, dy) || 1;
    limb(ctx, [{ x0: an[0] - (dx / l) * 24, y0: an[1] - (dy / l) * 24, x1: an[0] - (dx / l) * 6, y1: an[1] - (dy / l) * 6, w: 68 }], C(PAL.jeansHi), jeansSh, L, 6);
    // knee crease
    ctx.strokeStyle = jeansSh; ctx.lineWidth = 4;
    shoe(ctx, sk.ankles[i], sk.toes[i], L);
  });

  const drawArm = (i: number) => {
    const s = i === 0 ? -1 : 1;
    const S = sp(sk.sh[i]), E = sp(sk.el[i]), W = sp(sk.wr[i]);
    const dxn = W[0] - E[0], dyn = W[1] - E[1], ln = Math.hypot(dxn, dyn) || 1;
    limb(ctx, [
      { x0: S[0], y0: S[1], x1: S[0] + 0.1, y1: S[1] + 0.1, w: 66 },
      { x0: S[0], y0: S[1], x1: E[0], y1: E[1], w: 56 },
      { x0: E[0], y0: E[1], x1: W[0], y1: W[1], w: 50 },
    ], hood, hoodSh, L, 7);
    // ribbed cuff
    limb(ctx, [{ x0: W[0] - (dxn / ln) * 20, y0: W[1] - (dyn / ln) * 20, x1: W[0] - (dxn / ln) * 4, y1: W[1] - (dyn / ln) * 4, w: 54 }], C(PAL.cuff), C(PAL.hoodieDk), L, 6);
    // hand
    const dirV = vnorm(vsub(sk.wr[i], sk.el[i]));
    // thumb on the front/inner side
    const side = vnorm(vadd(vmul(r, -s * 0.8), vmul(f, 0.6)));
    const ts = clamp(P(side)[0] / 0.7, -1, 1);
    const handDir = vmul(dirV, 1);
    const sx = sp(handDir)[0];
    const sgn = (Math.abs(ts) < 0.25 ? (s < 0 ? 1 : -1) : Math.sign(ts)) * (sx < 0 ? 1 : 1);
    const sideSign = sgn * (sx < 0 ? -1 : 1) * -1;
    drawHand(ctx, sk.wr[i], dirV, pose.arms[i].fing, sideSign || 1, L);
    const cb = i === 0 ? o.props?.hand0 : o.props?.hand1;
    if (cb) cb(ctx, sk.wr[i], dirV);
  };
  const farArm = (i: number) => sk.sh[i][2] < sk.pel[2] - 6 && Math.abs(r[2]) > 0.2 && sk.wr[i][2] < sk.pel[2] + 20;
  // far arms first
  [0, 1].forEach((i) => { if (farArm(i)) drawArm(i); });

  // ---- hood collar (behind neck) ----
  {
    const c = sp(vadd(vadd(sk.chest, vmul(u, 4)), vmul(f, -26)));
    const rot = Math.atan2(sp(r)[1], sp(r)[0]);
    const wide = 64 + Math.abs(Math.cos(Math.atan2(r[2], r[0]))) * 0 + 18 * Math.abs(r[0]);
    cel(ctx, (dx, dy) => { ctx.moveTo(c[0] + dx + wide, c[1] + dy); ctx.ellipse(c[0] + dx, c[1] + dy + o.sec.hood * 0.1, wide, 42, rot, 0, TAU); }, hood, hoodSh, L, 14, 7);
  }

  // ---- torso ----
  {
    const prof: [number, number, number][] = [
      [-0.12, 76, 62], [0.3, 72, 60], [0.72, 88, 60], [1.0, 92, 52],
    ];
    const axis = vsub(sk.chest, sk.pel);
    const base = vadd(sk.pel, vmul(vnorm(axis), -26));
    const total = vlen(axis) + 26;
    const aP = P(vnorm(axis));
    const aL = Math.hypot(aP[0], aP[1]) || 1;
    const perp: [number, number] = [-aP[1] / aL, aP[0] / aL];
    const rp = P(r), fp = P(f);
    const left: number[] = [], right: number[] = [];
    for (const [s, rx0, rz] of prof) {
      const rx = rx0 * (1 + (s > 0.6 ? 0.03 * pose.breath : 0));
      const c = sp(vadd(base, vmul(vnorm(axis), total * (s + 0.12) / 1.12)));
      const dr = rp[0] * perp[0] + rp[1] * perp[1], df = fp[0] * perp[0] + fp[1] * perp[1];
      const w = Math.hypot(rx * dr, rz * df);
      left.push(c[0] - perp[0] * w, c[1] - perp[1] * w);
      right.push(c[0] + perp[0] * w, c[1] + perp[1] * w);
    }
    const pts: number[] = [...left];
    for (let i = right.length - 2; i >= 0; i -= 2) pts.push(right[i], right[i + 1]);
    const path = (dx: number, dy: number) => {
      ctx.moveTo(pts[0] + dx, pts[1] + dy);
      for (let i = 2; i < pts.length; i += 2) {
        const mx = (pts[i - 2] + pts[i]) / 2, my = (pts[i - 1] + pts[i + 1]) / 2;
        ctx.quadraticCurveTo(pts[i - 2] + dx, pts[i - 1] + dy, mx + dx, my + dy);
      }
      ctx.lineTo(pts[pts.length - 2] + dx, pts[pts.length - 1] + dy);
      ctx.closePath();
    };
    cel(ctx, path, hood, hoodSh, L, 34, 7.5);
    // hem band
    const h0 = sp(base);
    const hemL = [left[0], left[1]], hemR = [right[0], right[1]];
    ctx.strokeStyle = C(PAL.hoodieDk); ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hemL[0] + perp[0] * 6, hemL[1] + perp[1] * 6 - aP[1] * -6 / aL); ctx.lineTo(hemR[0] - perp[0] * 6, hemR[1] - perp[1] * 6); ctx.stroke();
    void h0;
    // kangaroo pocket
    if (facing > 0.18) {
      const q = (a: number, b: number): [number, number] => sp(vadd(vadd(vadd(sk.pel, vmul(r, a)), vmul(u, b)), vmul(f, 58)));
      const p1 = q(-56, 40), p2 = q(56, 40), p3 = q(70, 120), p4 = q(-70, 120);
      ctx.fillStyle = C(PAL.hoodieSh, 0.55);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = C(PAL.hoodieDk); ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    } else if (facing < -0.25) {
      // hood bunch on the back
      const c = sp(vadd(vadd(sk.chest, vmul(u, -70)), vmul(f, -50)));
      ctx.strokeStyle = C(PAL.hoodieDk); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(c[0], c[1], 54, 0.1, Math.PI - 0.1); ctx.stroke();
    }
    // chain (swings)
    {
      const [cx, cz] = o.sec.chain;
      const nL = vadd(vadd(vadd(sk.chest, vmul(r, -30)), vmul(f, 40)), vmul(u, -8));
      const nR = vadd(vadd(vadd(sk.chest, vmul(r, 30)), vmul(f, 40)), vmul(u, -8));
      const bot = vadd(vadd(vadd(vadd(sk.chest, vmul(f, 62 + cz * 0.5)), vmul(u, -108)), vmul(r, cx * 0.5)), [0, 0, 0]);
      if (facing > -0.1) {
        const a = sp(nL), b = sp(nR), c = sp(bot);
        ctx.strokeStyle = ink; ctx.lineWidth = 6.5;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0] - (c[0] - a[0]) * 0.0, c[1] + 22, c[0], c[1]); ctx.quadraticCurveTo(c[0], c[1] + 22, b[0], b[1]); ctx.stroke();
        ctx.strokeStyle = C(PAL.chain); ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(c[0], c[1] + 22, c[0], c[1]); ctx.quadraticCurveTo(c[0], c[1] + 22, b[0], b[1]); ctx.stroke();
        cel(ctx, (dx, dy) => { ctx.moveTo(c[0] + dx + 13, c[1] + 13 + dy); ctx.arc(c[0] + dx, c[1] + 13 + dy, 13, 0, TAU); }, C(PAL.pendant), C('#D9A21E'), L, 5, 4);
      }
    }
    // drawstrings
    if (facing > 0.05) {
      for (let k = 0; k < 2; k++) {
        const s = k === 0 ? -1 : 1;
        const sw = k === 0 ? o.sec.strA : o.sec.strB;
        const top = vadd(vadd(vadd(sk.chest, vmul(r, s * 24)), vmul(f, 54)), vmul(u, -14));
        const bot = vadd(vadd(vadd(vadd(top, vmul(u, -(86 + k * 18))), vmul(r, sw[0] * 0.5 + s * 4)), vmul(f, sw[1] * 0.4 + 4)), [0, 0, 0]);
        const a = sp(top), b = sp(bot);
        ctx.strokeStyle = ink; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2 + sw[0] * 0.3, (a[1] + b[1]) / 2, b[0], b[1]); ctx.stroke();
        ctx.strokeStyle = '#F7EBD2'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2 + sw[0] * 0.3, (a[1] + b[1]) / 2, b[0], b[1]); ctx.stroke();
        ctx.fillStyle = '#E3D3AE'; ctx.beginPath(); ctx.arc(b[0], b[1] + 4, 6, 0, TAU); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = ink; ctx.stroke();
      }
    }
  }

  // near arms
  const late = (i: number) => sp(sk.wr[i])[1] < sp(sk.head)[1] + 95;
  [0, 1].forEach((i) => { if (!farArm(i) && !late(i)) drawArm(i); });

  // ---- neck + head ----
  {
    const n0 = sp(vadd(sk.chest, vmul(u, -6))), n1 = sp(vadd(sk.neckTop, vmul(sk.hdir, 18)));
    limb(ctx, [{ x0: n0[0], y0: n0[1], x1: n1[0], y1: n1[1], w: 50 }], C(PAL.skin), C(PAL.skinSh), L, 7);
    // collar front (V) to sit over neck
    if (facing > 0) {
      ctx.strokeStyle = ink; ctx.lineWidth = 7; ctx.lineCap = 'round';
      const c = sp(vadd(vadd(sk.chest, vmul(f, 40)), vmul(u, -4)));
      ctx.fillStyle = C(PAL.hoodieSh);
      ctx.beginPath(); ctx.ellipse(c[0], c[1] - 4, 42 * Math.min(1, Math.abs(f[2]) + 0.3), 16, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    }
  }
  const hs = sp(sk.head);
  ctx.save();
  ctx.translate(hs[0], hs[1]);
  ctx.rotate(sk.headRoll);
  const cr = Math.cos(-sk.headRoll), sr = Math.sin(-sk.headRoll);
  const LL: Light = { x: L.x * cr - L.y * sr, y: L.x * sr + L.y * cr };
  drawHead(ctx, {
    ...o.head, psi: pose.hYaw, pitch: pose.hPitch, L: LL, tuftX: o.sec.tuftX * Math.cos(-sk.headRoll) - o.sec.tuftY * Math.sin(-sk.headRoll) * 0, tuftY: o.sec.tuftY,
  });
  ctx.restore();
  [0, 1].forEach((i) => { if (!farArm(i) && late(i)) drawArm(i); });
  void eio; void vcross;
}
