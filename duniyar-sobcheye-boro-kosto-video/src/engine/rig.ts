// Jointed 2D cel-shaded character rig: IK limbs, one hard cel shadow per surface, full face acting.
export type V = [number, number];
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const sm = (x: number) => x * x * (3 - 2 * x);
export const ease = (t: number, a: number, b: number) => sm(seg(t, a, b));
export const lv = (a: V, b: V, k: number): V => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

// ---------- colour grade (desaturation for the sad B&W-ish tone) ----------
let SAT = 1;
export const setSat = (s: number) => { SAT = s; };
const cache = new Map<string, string>();
export function c(hex: string) {
  if (SAT > 0.995) return hex;
  const key = hex + SAT.toFixed(2);
  let v = cache.get(key);
  if (v) return v;
  if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  const n = parseInt(hex.slice(1), 16);
  const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const l = r * 0.3 + g * 0.59 + b * 0.11;
  v = `rgb(${Math.round(lerp(l, r, SAT) * 0.94)},${Math.round(lerp(l, g, SAT) * 0.98)},${Math.round(lerp(l, b, SAT) * 1.06)})`;
  cache.set(key, v);
  return v;
}
// ---------- single scene light (direction TOWARD the light) ----------
export let LIGHT: V = [-0.8, -0.4];
export const setLight = (x: number, y: number) => { const m = Math.hypot(x, y); LIGHT = [x / m, y / m]; };

export const OUT = '#1a1024';
export const PAL = {
  skin: '#f2b88c', skinSh: '#d98f66', hair: '#2d2342', hairSh: '#161024', shirt: '#1fb5a8', shirtSh: '#12857e',
  jeans: '#3157a8', jeansSh: '#223d80', belt: '#7a4a22', buckle: '#f3c64a', shoe: '#f6f6f6', shoeSh: '#c4c4d4', sole: '#3a3a4a',
};

export type PathFn = (ox: number, oy: number) => void;
export function cel(ctx: CanvasRenderingContext2D, path: PathFn, fill: string, shade: string, off: number, rot = 0, lw = 3.5) {
  const lx = LIGHT[0] * Math.cos(-rot) - LIGHT[1] * Math.sin(-rot), ly = LIGHT[0] * Math.sin(-rot) + LIGHT[1] * Math.cos(-rot);
  ctx.beginPath(); path(0, 0); ctx.fillStyle = c(fill); ctx.fill();
  ctx.save(); ctx.beginPath(); path(0, 0); ctx.clip();
  ctx.beginPath(); ctx.rect(-3000, -3000, 6000, 6000); path(lx * off, ly * off); ctx.fillStyle = c(shade); ctx.fill('evenodd'); ctx.restore();
  ctx.beginPath(); path(0, 0); ctx.lineWidth = lw; ctx.strokeStyle = c(OUT); ctx.lineJoin = 'round'; ctx.stroke();
}
export const ellP = (x: number, y: number, rx: number, ry: number, rot = 0): PathFn => (ox, oy) => {
  ctx2.moveTo(x + ox + rx * Math.cos(rot), y + oy + rx * Math.sin(rot)); ctx2.ellipse(x + ox, y + oy, rx, ry, rot, 0, Math.PI * 2); ctx2.closePath();
};
let ctx2: CanvasRenderingContext2D;
export const bind = (ctx: CanvasRenderingContext2D) => { ctx2 = ctx; };
const capP = (a: V, b: V, r: number): PathFn => (ox, oy) => {
  const g = Math.atan2(b[1] - a[1], b[0] - a[0]), P = Math.PI;
  ctx2.moveTo(a[0] + ox + Math.cos(g + P / 2) * r, a[1] + oy + Math.sin(g + P / 2) * r);
  ctx2.arc(a[0] + ox, a[1] + oy, r, g + P / 2, g + P * 1.5);
  ctx2.arc(b[0] + ox, b[1] + oy, r, g - P / 2, g + P / 2); ctx2.closePath();
};
const polyP = (pts: V[], round = 0): PathFn => (ox, oy) => {
  ctx2.moveTo(pts[0][0] + ox, pts[0][1] + oy);
  for (let i = 1; i < pts.length; i++) ctx2.lineTo(pts[i][0] + ox, pts[i][1] + oy);
  ctx2.closePath(); void round;
};

// ---------- 2-bone IK ----------
export function ik(a: V, t: V, l1: number, l2: number, dir: number): { j: V; e: V } {
  let dx = t[0] - a[0], dy = t[1] - a[1];
  let d = Math.hypot(dx, dy); const mx = l1 + l2 - 0.5;
  const ang = Math.atan2(dy, dx);
  if (d > mx) { d = mx; dx = Math.cos(ang) * d; dy = Math.sin(ang) * d; }
  d = Math.max(d, Math.abs(l1 - l2) + 1);
  const B = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const ea = ang + dir * B;
  const j: V = [a[0] + Math.cos(ea) * l1, a[1] + Math.sin(ea) * l1];
  return { j, e: [a[0] + dx, a[1] + dy] };
}

// ---------- face ----------
export interface Face {
  browL: number; browR: number; angL: number; angR: number; eyeL: number; eyeR: number; px: number; py: number; pupil: number;
  mOpen: number; mWide: number; mCurve: number; mSkew: number; blush: number; pale: number; sweat: number; tears: number; wet: number; vein: number; flush: number; teeth: number; nose: number;
}
const F = (o: Partial<Face>): Face => ({ browL: 0, browR: 0, angL: 0, angR: 0, eyeL: 1, eyeR: 1, px: 0, py: 0, pupil: 1, mOpen: 0, mWide: 1, mCurve: 0.15, mSkew: 0, blush: 0, pale: 0, sweat: 0, tears: 0, wet: 0, vein: 0, flush: 0, teeth: 0, nose: 0, ...o });
export const EMO: Record<string, Face> = {
  neutral: F({ browL: 0.05, browR: -0.05 }),
  sad: F({ browL: 0.1, browR: -0.1, angL: 1, angR: 0.8, eyeL: 0.62, eyeR: 0.58, py: 0.5, mCurve: -0.85, mWide: 0.8, wet: 0.5, mSkew: 0.15 }),
  grief: F({ browL: 0.25, browR: 0.1, angL: 1.3, angR: 1.2, eyeL: 0.5, eyeR: 0.45, py: 0.6, mCurve: -1, mWide: 0.9, mOpen: 0.12, wet: 1, tears: 1, blush: 0.25, nose: 0.3 }),
  tired: F({ browL: -0.2, browR: -0.3, angL: 0.4, angR: 0.3, eyeL: 0.45, eyeR: 0.42, mCurve: -0.3, mWide: 0.8, wet: 0.2 }),
  joy: F({ browL: 0.6, browR: 0.5, eyeL: 0.55, eyeR: 0.55, mCurve: 1, mOpen: 0.45, mWide: 1.3, blush: 0.5, teeth: 1 }),
  smirk: F({ browL: 0.5, browR: -0.15, angL: -0.2, eyeL: 0.8, eyeR: 0.65, mCurve: 0.6, mSkew: 0.9, mWide: 0.9 }),
  anger: F({ browL: -0.5, browR: -0.55, angL: -1.3, angR: -1.3, eyeL: 0.7, eyeR: 0.7, mCurve: -0.6, mOpen: 0.25, mWide: 1.2, teeth: 1, flush: 0.6, vein: 1, nose: 1 }),
  hurry: F({ browL: 0.2, browR: 0.1, angL: 0.4, angR: 0.3, eyeL: 0.9, eyeR: 0.9, py: 0.9, mCurve: -0.1, mOpen: 0.1, mWide: 0.8 }),
  shock: F({ browL: 1, browR: 1, angL: 0.3, angR: 0.3, eyeL: 1.25, eyeR: 1.25, pupil: 0.45, mOpen: 0.75, mWide: 0.75, mCurve: -0.2, pale: 0.4 }),
  horror: F({ browL: 1, browR: 0.9, angL: 0.9, angR: 0.8, eyeL: 1.3, eyeR: 1.3, pupil: 0.3, mOpen: 0.55, mWide: 0.7, mCurve: -0.5, pale: 0.8, sweat: 1, wet: 0.4 }),
  fear: F({ browL: 0.9, browR: 0.8, angL: 1, angR: 1, eyeL: 1.2, eyeR: 1.2, pupil: 0.5, mOpen: 0.3, mWide: 1.1, mCurve: -0.7, pale: 0.6, sweat: 1 }),
  pain: F({ browL: -0.1, browR: -0.15, angL: 1.2, angR: 1.1, eyeL: 0.18, eyeR: 0.2, mOpen: 0.3, mWide: 1.2, mCurve: -0.9, teeth: 1, pale: 0.5, sweat: 1, nose: 1, wet: 0.6 }),
  think: F({ browL: 0.6, browR: -0.2, angL: -0.2, eyeL: 0.85, eyeR: 0.7, px: -0.7, py: -0.7, mCurve: -0.1, mWide: 0.6, mSkew: -0.6 }),
};
export function mixFace(a: Face, b: Face, k: number): Face {
  const o: any = {};
  for (const key in a) o[key] = lerp((a as any)[key], (b as any)[key], k);
  return o;
}

// ---------- pose ----------
export interface Pose {
  hip: V; lean: number; tilt: number; yaw: number; hL: V; hR: V; fL: V; fR: V; eL: number; eR: number; kL: number; kR: number;
  fistL: number; fistR: number; sq: number; breath: number; zip: number; zipGlow: number; splay: number; back?: boolean; fd: number;
}
export const stand = (t = 0): Pose => ({
  hip: [Math.sin(t * 0.7) * 1.5, -134 + Math.sin(t * 1.9) * 1.1], lean: Math.sin(t * 0.7) * 0.012, tilt: Math.sin(t * 0.5) * 0.02, yaw: 0,
  hL: [-44 + Math.sin(t * 1.9) * 1, -122], hR: [44 + Math.sin(t * 1.9 + 1) * 1, -122], fL: [-22, 0], fR: [22, 0], eL: 1, eR: -1, kL: 1, kR: -1,
  fistL: 0, fistR: 0, sq: 0, breath: Math.sin(t * 2.2), zip: 1, zipGlow: 0, splay: 6, fd: 0,
});
export function mixPose(a: Pose, b: Pose, k: number): Pose {
  const o: any = {};
  for (const key in a) { const x = (a as any)[key], y = (b as any)[key]; o[key] = Array.isArray(x) ? lv(x as V, y as V, k) : typeof x === 'number' ? lerp(x, y, k) : y; }
  return o;
}

// ---------- gait (distance driven => planted feet, no skating) ----------
export function gait(dist: number, o: { D: number; ts: number; lift: number; bob: number; swing: number; lean?: number; dirn?: number }): Partial<Pose> {
  const feet: V[] = [];
  for (let i = 0; i < 2; i++) {
    const p = (((dist / o.D + i * 0.5) % 1) + 1) % 1;
    let x: number, y = 0;
    if (p < o.ts) x = o.D * o.ts * (0.5 - p / o.ts);
    else { const q = (p - o.ts) / (1 - o.ts); x = o.D * o.ts * (-0.5 + sm(q)); y = -Math.sin(q * Math.PI) * o.lift; }
    feet.push([x * (o.dirn ?? 1), y]);
  }
  const ph = dist / o.D * Math.PI * 2;
  const air = o.ts < 0.5 ? Math.max(0, Math.sin(ph * 2 + 0.6)) * 10 : 0;
  const sw = Math.sin(ph);
  return {
    fL: [-14 + feet[0][0], feet[0][1]], fR: [14 + feet[1][0], feet[1][1]],
    hip: [Math.sin(ph) * 3, -134 + Math.abs(Math.cos(ph)) * -o.bob + o.bob * 0.5 - air + (o.ts < 0.5 ? 6 : 0)],
    hL: [-34 + sw * o.swing * (o.dirn ?? 1), -118 - Math.abs(sw) * 4 - (o.ts < 0.5 ? 18 : 0)], hR: [34 - sw * o.swing * (o.dirn ?? 1), -118 - Math.abs(sw) * 4 - (o.ts < 0.5 ? 18 : 0)],
    lean: (o.lean ?? 0) * (o.dirn ?? 1) + Math.sin(ph * 2) * 0.01, tilt: -Math.cos(ph) * 0.02,
  };
}

// ---------- actor state (blink, hair spring, lip sync smoothing) ----------
export class Actor {
  mo = 0; mw = 1; hx = 0; hy = 0; hvx = 0; hvy = 0; px = NaN; py = NaN; cl = 0;
  blinks: number[] = [];
  constructor(seed = 1, extra: number[] = []) {
    let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    let t = 1.2; while (t < 40) { this.blinks.push(t); t += 2 + rnd() * 2; }
    this.blinks.push(...extra);
  }
  blink(t: number) {
    let b = 0;
    for (const e of this.blinks) { const d = t - e; if (d > 0 && d < 0.16) b = Math.max(b, 1 - Math.abs(d - 0.06) / (d < 0.06 ? 0.06 : 0.1)); }
    return clamp(b);
  }
  hair(dt: number, wx: number, wy: number, wind: number) {
    if (isNaN(this.px)) { this.px = wx; this.py = wy; }
    const vx = (wx - this.px) / Math.max(dt, 1 / 120), vy = (wy - this.py) / Math.max(dt, 1 / 120); this.px = wx; this.py = wy;
    const tx = clamp(-vx * 0.07 + wind, -22, 22), ty = clamp(-vy * 0.05, -14, 14);
    for (let i = 0; i < 4; i++) {
      const h = Math.min(dt, 0.05) / 4;
      this.hvx += (-120 * (this.hx - tx) - 9 * this.hvx) * h; this.hx += this.hvx * h;
      this.hvy += (-120 * (this.hy - ty) - 9 * this.hvy) * h; this.hy += this.hvy * h;
    }
  }
}

export interface Info { head: V; eyeL: V; eyeR: V; zip: V; hL: V; hR: V }
export interface Opt { x: number; y: number; s: number; blink: number; look?: number; shadow?: boolean }

// ---------- draw the whole character ----------
export function drawCharacter(ctx: CanvasRenderingContext2D, A: Actor, P: Pose, Fc: Face, o: Opt): Info {
  bind(ctx);
  ctx.save(); ctx.translate(o.x, o.y); ctx.scale(o.s * (1 + P.sq * 0.6), o.s * (1 - P.sq));
  const yaw = P.yaw, w = 1 - 0.5 * Math.abs(yaw);
  const lift = -Math.min(P.fL[1], P.fR[1]);
  // cast shadow (stretches away from the light) + contact shadows
  const sh = clamp(1 - lift / 220);
  ctx.fillStyle = `rgba(20,10,40,${0.22 * sh})`; ctx.beginPath();
  ctx.ellipse(P.hip[0] - LIGHT[0] * 58 * sh, 2, 62 * sh + Math.abs(LIGHT[0]) * 30, 9 * sh, 0, 0, 7); ctx.fill();
  for (const f of [P.fL, P.fR]) { ctx.fillStyle = `rgba(20,10,40,${clamp(0.5 - -f[1] / 60, 0, 0.5)})`; ctx.beginPath(); ctx.ellipse(f[0] + P.fd * 0.4, 2, 24, 5.5, 0, 0, 7); ctx.fill(); }
  const lean = P.lean, rx = Math.cos(lean), ry = Math.sin(lean), ux = Math.sin(lean), uy = -Math.cos(lean);
  const H = P.hip;
  const T = (a: number, b: number): V => [H[0] + rx * a * w + ux * b, H[1] + ry * a * w + uy * b];
  const br = P.breath * 1.6;
  // legs
  const hl = T(-18, 0), hr = T(18, 0);
  const legL = ik(hl, P.fL.map((v, i) => v - (i ? 10 : 0)) as V, 66, 66, P.kL), legR = ik(hr, P.fR.map((v, i) => v - (i ? 10 : 0)) as V, 66, 66, P.kR);
  const shoe = (f: V, sp: number) => {
    const a: V = [f[0] - 2, f[1] - 11], b: V = [f[0] + P.fd + sp, f[1] - 9];
    cel(ctx, capP(a, b, 11), PAL.shoe, PAL.shoeSh, 8);
    ctx.fillStyle = c(PAL.sole); ctx.fillRect(Math.min(a[0], b[0]) - 11, f[1] - 3, Math.abs(b[0] - a[0]) + 22, 3);
  };
  const leg = (l: { j: V; e: V }, h: V, f: V, sp: number) => {
    cel(ctx, capP(h, l.j, 16), PAL.jeans, PAL.jeansSh, 9, 0);
    cel(ctx, capP(l.j, [f[0], f[1] - 12], 13.5), PAL.jeans, PAL.jeansSh, 8, 0);
    shoe(f, sp);
  };
  leg(legL, hl, P.fL, -P.splay * (1 - Math.abs(yaw))); leg(legR, hr, P.fR, P.splay * (1 - Math.abs(yaw)));
  // pelvis + belt + zip
  cel(ctx, polyP([T(-36, 22), T(36, 22), T(34, -16), T(0, -32), T(-34, -16)]), PAL.jeans, PAL.jeansSh, 9);
  if (!P.back) {
    const zt = lerp(-22, 3, P.zip);
    ctx.strokeStyle = c('#1a1024'); ctx.lineWidth = 2; ctx.beginPath(); const z0 = T(0, 4), z1 = T(0, -24); ctx.moveTo(z0[0], z0[1]); ctx.lineTo(z1[0], z1[1]); ctx.stroke();
    ctx.fillStyle = c('#cfd3dc'); ctx.beginPath(); const zp = T(0, zt); ctx.ellipse(zp[0], zp[1], 4, 6.5, lean, 0, 7); ctx.fill(); ctx.stroke();
    if (P.zipGlow > 0.01) { ctx.strokeStyle = `rgba(255,60,60,${P.zipGlow * (0.55 + 0.35 * Math.sin(performance.now() / 120))})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(zp[0], zp[1] + 6, 22 + Math.sin(performance.now() / 150) * 3, 0, 7); ctx.stroke(); }
  }
  cel(ctx, polyP([T(-37, 21), T(37, 21), T(37, 6), T(-37, 6)]), PAL.belt, '#4f2f14', 5);
  if (!P.back) cel(ctx, polyP([T(-8, 20), T(8, 20), T(8, 7), T(-8, 7)]), PAL.buckle, '#c79a1e', 3, 0, 2.5);
  // torso (shirt)
  const torso: PathFn = (ox, oy) => {
    const q = (a: number, b: number) => { const p = T(a, b); return [p[0] + ox, p[1] + oy]; };
    const p = [q(-33, 22), q(-38 - br, 68), q(-38 - br, 90), q(-20, 92), q(20, 92), q(38 + br, 90), q(38 + br, 68), q(33, 20)];
    ctx2.moveTo(p[0][0], p[0][1]); ctx2.lineTo(p[1][0], p[1][1]); ctx2.quadraticCurveTo(p[2][0], p[2][1], p[3][0], p[3][1]);
    ctx2.lineTo(p[4][0], p[4][1]); ctx2.quadraticCurveTo(p[5][0], p[5][1], p[6][0], p[6][1]); ctx2.lineTo(p[7][0], p[7][1]); ctx2.closePath();
  };
  cel(ctx, torso, PAL.shirt, PAL.shirtSh, 14, lean);
  const nb = T(0, 90);
  // arms (shoulder joints on torso, hands via IK)
  const arm = (side: number, tgt: V, dir: number, fist: number) => {
    const s = T(side * 33, 82 + P.breath * 0.8), r = ik(s, tgt, 50, 46, dir);
    cel(ctx, capP(s, r.j, 11.5), PAL.skin, PAL.skinSh, 7);
    cel(ctx, capP(r.j, r.e, 10), PAL.skin, PAL.skinSh, 7);
    const mid: V = lv(s, r.j, 0.62);
    cel(ctx, capP(s, mid, 14.5), PAL.shirt, PAL.shirtSh, 9);
    const hr2 = 11.5 + fist * 1.5; const ang = Math.atan2(r.e[1] - r.j[1], r.e[0] - r.j[0]);
    cel(ctx, ellP(r.e[0] + Math.cos(ang) * 6, r.e[1] + Math.sin(ang) * 6, hr2, hr2 * (1 - fist * 0.1)), PAL.skin, PAL.skinSh, 6);
    cel(ctx, ellP(r.e[0] + Math.cos(ang + 1.3 * side * -1) * 12, r.e[1] + Math.sin(ang + 1.3 * side * -1) * 12 + 2, 4.5, 4.5), PAL.skin, PAL.skinSh, 3, 0, 2.5);
    return r.e;
  };
  const eL = arm(-1, P.hL, P.eL, P.fistL), eR = arm(1, P.hR, P.eR, P.fistR);
  // neck + head
  const hang = lean + P.tilt, hc: V = [nb[0] + Math.sin(hang) * 52, nb[1] - Math.cos(hang) * 52 + 4];
  cel(ctx, capP(nb, [nb[0] + Math.sin(hang) * 22, nb[1] - Math.cos(hang) * 22], 11), PAL.skin, PAL.skinSh, 8);
  A.hair(1 / 60, hc[0] * o.s + o.x, hc[1] * o.s + o.y, 0);
  const info: Info = { head: hc, eyeL: [0, 0], eyeR: [0, 0], zip: T(0, lerp(-22, 3, P.zip)), hL: eL, hR: eR };
  ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(hang);
  drawHead(ctx, A, Fc, yaw, !!P.back, o.blink, info, hc);
  ctx.restore(); ctx.restore();
  return info;
}

function drawHead(ctx: CanvasRenderingContext2D, A: Actor, f: Face, yaw: number, back: boolean, blink: number, info: Info, hc: V) {
  const ay = Math.abs(yaw), fx = yaw * 17, hx = clamp(A.hx, -22, 22), hy = clamp(A.hy, -14, 14);
  // ears
  cel(ctx, ellP(-40, 2, 7, 10), PAL.skin, PAL.skinSh, 3, 0, 3); cel(ctx, ellP(40, 2, 7, 10), PAL.skin, PAL.skinSh, 3, 0, 3);
  cel(ctx, ellP(0, 0, 41, 45), PAL.skin, PAL.skinSh, 14);
  const hairBack = !back ? null : true;
  if (hairBack) {
    cel(ctx, ellP(0, -2, 44, 47), PAL.hair, PAL.hairSh, 16);
  } else {
    // side-sweep fringe with secondary motion
    const fr: PathFn = (ox, oy) => {
      ctx2.moveTo(-44 + ox, -6 + oy); ctx2.bezierCurveTo(-52 + ox, -56 + oy, 52 + ox, -60 + oy, 44 + ox, -8 + oy);
      ctx2.lineTo(34 + ox, -26 + oy); ctx2.lineTo(18 + ox + hx * 0.2, -22 + oy + hy * 0.2); ctx2.lineTo(2 + ox + fx * 0.4, -33 + oy); ctx2.lineTo(-14 + ox + hx * 0.3, -25 + oy);
      ctx2.lineTo(-30 + ox, -35 + oy); ctx2.lineTo(-38 + ox, -16 + oy); ctx2.closePath();
    };
    cel(ctx, fr, PAL.hair, PAL.hairSh, 14);
    const tuft: PathFn = (ox, oy) => { ctx2.moveTo(-9 + ox, -42 + oy); ctx2.quadraticCurveTo(-8 + hx * 0.6 + ox, -62 + oy, 4 + hx + ox, -70 + hy * 0.5 + oy); ctx2.quadraticCurveTo(10 + hx * 0.5 + ox, -56 + oy, 10 + ox, -42 + oy); ctx2.closePath(); };
    cel(ctx, tuft, PAL.hair, PAL.hairSh, 6, 0, 3);
  }
  if (back) return;
  // cheeks / face states
  if (f.blush > 0.02) { ctx.fillStyle = `rgba(255,90,110,${0.5 * f.blush})`; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + s * 25 * (1 - ay * 0.3), 16, 10, 6, 0, 0, 7); ctx.fill(); } }
  if (f.flush > 0.02) { ctx.fillStyle = `rgba(240,40,40,${0.28 * f.flush})`; ctx.beginPath(); ctx.ellipse(0, 6, 40, 42, 0, 0, 7); ctx.fill(); }
  if (f.pale > 0.02) { ctx.fillStyle = `rgba(200,225,205,${0.5 * f.pale})`; ctx.beginPath(); ctx.ellipse(0, 6, 40, 42, 0, 0, 7); ctx.fill(); }
  const es = 16 * (1 - 0.35 * ay), ew = 11 * (1 - 0.3 * ay);
  const eyes: [number, number, number, number, number][] = [[-1, f.eyeL, f.browL, f.angL, 1], [1, f.eyeR, f.browR, f.angR, 1]];
  for (const [s, eo, bro, ang] of eyes.map(e => e)) {
    const cx = fx + s * es, cy = 0, open = clamp(eo * (1 - blink), 0, 1.35), ry = 13.5 * open;
    if (s < 0) info.eyeL = [hc[0] + cx, hc[1] + cy]; else info.eyeR = [hc[0] + cx, hc[1] + cy];
    if (open < 0.14) { ctx.strokeStyle = c(OUT); ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(cx - ew, cy); ctx.quadraticCurveTo(cx, cy + 5 + (f.tears > 0.5 ? 2 : 0), cx + ew, cy); ctx.stroke(); }
    else {
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, ew, ry, 0, 0, 7); ctx.fillStyle = c('#ffffff'); ctx.fill(); ctx.clip();
      const pr = 6.2 * f.pupil, pxo = clamp(f.px, -1, 1) * 4.5 * (1 - ay * 0.4) + yaw * 3, pyo = f.py * 4;
      ctx.fillStyle = c('#2a1a14'); ctx.beginPath(); ctx.arc(cx + pxo, cy + pyo, pr + 2.5, 0, 7); ctx.fill();
      ctx.fillStyle = c('#0b0710'); ctx.beginPath(); ctx.arc(cx + pxo, cy + pyo, pr, 0, 7); ctx.fill();
      const sp = 1 - f.wet * 0.2;
      ctx.fillStyle = c('#ffffff'); ctx.beginPath(); ctx.arc(cx + pxo + LIGHT[0] * 2.5, cy + pyo + LIGHT[1] * 2.5 - 1, 2.2 * sp + f.wet, 0, 7); ctx.fill();
      if (f.wet > 0.05) { ctx.fillStyle = `rgba(150,210,255,${0.55 * f.wet})`; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.75, ew, ry * 0.28 * (0.4 + f.wet), 0, 0, 7); ctx.fill(); }
      if (open < 0.9) { ctx.fillStyle = c(PAL.skin); ctx.beginPath(); ctx.rect(cx - ew - 2, cy - ry - 1, ew * 2 + 4, (1 - open) * 7 + 0.5); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = c(OUT); ctx.lineWidth = 3.2; ctx.beginPath(); ctx.ellipse(cx, cy, ew, ry, 0, 0, 7); ctx.stroke();
      ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy, ew, ry, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
    // brows act with the eyes
    const bx = cx, by = -21 - bro * 10 - (open - 1) * 4, inn = -s; // inner side direction
    const iy = by - ang * 6.5, oy = by + ang * 3.5;
    ctx.strokeStyle = c(PAL.hairSh); ctx.lineWidth = 5.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - inn * 12, oy); ctx.quadraticCurveTo(bx, Math.min(iy, oy) - 2 + (ang < -0.3 ? 2 : 0), bx + inn * 12, iy); ctx.stroke(); ctx.lineCap = 'butt';
    if (f.tears > 0.5 && open > 0.14) { ctx.strokeStyle = c('#9fd8ff'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - s * 3, cy + ry + 2); ctx.lineTo(cx - s * 4, cy + ry + 22); ctx.stroke(); }
  }
  if (f.nose > 0.3) { ctx.strokeStyle = c(OUT); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx - 6, 8); ctx.lineTo(fx - 3, 5); ctx.lineTo(fx, 8); ctx.moveTo(fx + 6, 8); ctx.lineTo(fx + 3, 5); ctx.stroke(); }
  // nose
  const nx = fx * 1.05 + yaw * 6; cel(ctx, ellP(nx, 8, 3.2 + ay * 3, 3.6), PAL.skin, PAL.skinSh, 2, 0, 2.2);
  if (f.vein > 0.3) { ctx.strokeStyle = c('#e23a3a'); ctx.lineWidth = 2.4; ctx.beginPath(); const vx = 28 + yaw * 8; ctx.moveTo(vx, -30); ctx.lineTo(vx + 5, -26); ctx.lineTo(vx + 1, -22); ctx.moveTo(vx + 7, -33); ctx.lineTo(vx + 3, -29); ctx.stroke(); }
  // mouth
  const mx = fx * 1.1, my = 26, mw = 13 * f.mWide * (1 - ay * 0.25), cv = f.mCurve * 7, sk = f.mSkew * 4;
  const l: V = [mx - mw, my - cv + sk], r: V = [mx + mw, my - cv - sk];
  ctx.lineWidth = 3.2; ctx.strokeStyle = c(OUT); ctx.lineJoin = 'round';
  if (f.mOpen > 0.06) {
    const oh = f.mOpen * 22, rnd = f.mWide < 0.62 ? 1 : 0;
    ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.quadraticCurveTo(mx, my + cv * 0.5 - 3, r[0], r[1]);
    ctx.quadraticCurveTo(mx + 2, my + oh * 1.7 + (f.mCurve < 0 ? -2 : 3), l[0], l[1]); ctx.closePath();
    ctx.fillStyle = c('#5b1a26'); ctx.fill();
    ctx.save(); ctx.clip();
    if (f.teeth > 0.4 || oh > 4) { ctx.fillStyle = c('#fff'); ctx.fillRect(mx - mw, my - 6 - cv, mw * 2, f.teeth > 0.4 ? 7 : 4.5); }
    if (oh > 9) { ctx.fillStyle = c('#e8627a'); ctx.beginPath(); ctx.ellipse(mx, my + oh * 1.25, mw * 0.55, oh * 0.4, 0, 0, 7); ctx.fill(); }
    ctx.restore(); ctx.stroke(); void rnd;
  } else { ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.quadraticCurveTo(mx, my + cv * 1.1 + 1, r[0], r[1]); ctx.stroke();
    if (f.mCurve > 0.5) { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(l[0] - 2, l[1] - 3); ctx.lineTo(l[0], l[1] - 1); ctx.stroke(); } }
  if (f.mCurve < -0.8 && f.mOpen < 0.2) { ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(mx, my + 14, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
}

// ---------- lip sync (Bangla text -> visemes) ----------
export interface Viseme { o: number; w: number }
const V_AA = { o: 0.95, w: 1.0 }, V_OO = { o: 0.6, w: 0.45 }, V_EE = { o: 0.28, w: 1.45 }, V_SM = { o: 0.3, w: 0.85 }, V_CL = { o: 0, w: 0.9 };
const AA = 'াআঅএেঐ', OO = 'োওুূউৌ', EE = 'িীইঈ', LAB = 'মবপভ', PAUSE = ',।?!.…—-:';
export function visemes(text: string): { v: Viseme; w: number }[] {
  const out: { v: Viseme; w: number }[] = [];
  for (const ch of text.replace(/\*/g, '')) {
    if (AA.includes(ch)) out.push({ v: ch === 'এ' || ch === 'ে' ? V_SM : V_AA, w: 1 });
    else if (OO.includes(ch)) out.push({ v: V_OO, w: 1 });
    else if (EE.includes(ch)) out.push({ v: V_EE, w: 0.9 });
    else if (LAB.includes(ch)) out.push({ v: V_CL, w: 0.55 });
    else if (PAUSE.includes(ch)) out.push({ v: V_CL, w: 2.4 });
    else if (ch === ' ') out.push({ v: V_CL, w: 0.35 });
    else if ('কখগঘচছজঝটঠডঢতথদধনরলশষসহয়ড়ঢ়ৎং'.includes(ch)) out.push({ v: V_SM, w: 0.35 });
  }
  return out;
}
export function visemeAt(vs: { v: Viseme; w: number }[], k: number): Viseme {
  const tot = vs.reduce((a, b) => a + b.w, 0); let acc = 0; const x = k * tot;
  for (const s of vs) { acc += s.w; if (x <= acc) return s.v; }
  return V_CL;
}
