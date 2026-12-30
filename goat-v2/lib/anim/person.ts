import { clamp, lerp, sstep, fract } from "./math";
import type { Face } from "./face";

export type Ctx = CanvasRenderingContext2D;
export const OUT = "#1d1424";
export const THIGH = 118, SHIN = 116, TORSO = 148, UARM = 86, FARM = 80, HR = 68, ANK = 15;

export interface Light { dir: 1 | -1; len: number }
export const DEF_LIGHT: Light = { dir: 1, len: 0.8 };

export type HairStyle = "quiff" | "side" | "short" | "tupi" | "cap" | "bald" | "bun" | "hijab" | "long" | "curly" | "kid" | "none";
export interface PersonSpec {
  name: string;
  skin: string; skinShade: string;
  hair: string; hairShade: string; hairStyle: HairStyle; brow?: string;
  shirt: string; shirtShade: string; sleeves: "long" | "short";
  pants: string; pantsShade: string; lower?: "pants" | "lungi" | "saree";
  shoes: string;
  scale?: number; build?: number; belly?: number; headScale?: number;
  glasses?: "round" | "rect" | null; sunglasses?: boolean;
  tie?: string; beard?: string; moustache?: string; chain?: boolean; apron?: string; vest?: string;
  accent?: string; asym?: number; lip?: string; badge?: boolean;
}

/* ───────────────────────── POSE ───────────────────────── */
export const PK = [
  "hx", "hy", "lean", "neck", "yaw", "nod", "sq", "rot", "byaw",
  "aLs", "aLe", "aRs", "aRe", "hLx", "hLy", "hLw", "hRx", "hRy", "hRw",
  "fLx", "fLy", "fRx", "fRy", "fLr", "fRr",
] as const;
export type Pose = Record<(typeof PK)[number], number>;
export const STAND_HY = -(THIGH + SHIN) * 0.965 - ANK;
export const BASE: Pose = {
  hx: 0, hy: STAND_HY, lean: 0, neck: 0, yaw: 0.55, nod: 0, sq: 0, rot: 0, byaw: 0.75,
  aLs: 0.1, aLe: 0.3, aRs: -0.05, aRe: 0.25, hLx: 0, hLy: -100, hLw: 0, hRx: 0, hRy: -100, hRw: 0,
  fLx: 16, fLy: 0, fRx: -14, fRy: 0, fLr: 0, fRr: 0,
};
export const P = (o: Partial<Pose> = {}): Pose => ({ ...BASE, ...o });
export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  const r = {} as Pose;
  for (const key of PK) r[key] = lerp(a[key], b[key], k);
  return r;
}
export function track(t: number, ks: [number, Partial<Pose>][], ease: (k: number) => number = sstep): Pose {
  if (t <= ks[0][0]) return P(ks[0][1]);
  for (let i = 1; i < ks.length; i++) {
    if (t <= ks[i][0]) {
      const [t0, a] = ks[i - 1];
      const [t1, b] = ks[i];
      return lerpPose(P(a), P(b), ease((t - t0) / (t1 - t0)));
    }
  }
  return P(ks[ks.length - 1][1]);
}
/** continuous micro-motion: breathing, weight shift, small sway — never a statue */
export function withIdle(p: Pose, t: number, seed = 0, amt = 1): Pose {
  const b = Math.sin(t * 1.75 + seed);
  const r = { ...p };
  r.hy += b * 2.4 * amt;
  r.lean += (b * 0.012 + Math.sin(t * 0.6 + seed * 2) * 0.012) * amt;
  r.neck += Math.sin(t * 0.45 + seed * 3) * 0.035 * amt;
  r.hx += Math.sin(t * 0.75 + seed) * 5 * amt;
  r.aLs += (Math.sin(t * 1.3 + seed) * 0.03 + b * 0.02) * amt;
  r.aRs += Math.sin(t * 1.1 + seed + 1) * 0.03 * amt;
  r.yaw += Math.sin(t * 0.35 + seed) * 0.05 * amt;
  return r;
}

export interface GaitOpts {
  D?: number; duty?: number; bob?: number; lift?: number; lean?: number; swing?: number;
  run?: boolean; head?: number; elbow?: number; armsFree?: boolean; sad?: boolean;
}
/** foot-planted gait driven by distance travelled — feet never slide */
export function gait(dist: number, o: GaitOpts = {}): Pose {
  const run = !!o.run;
  const D = o.D ?? (run ? 480 : 290);
  const duty = o.duty ?? (run ? 0.36 : 0.6);
  const bob = o.bob ?? (run ? 18 : 8);
  const lift = o.lift ?? (run ? 74 : 34);
  const swing = o.swing ?? (run ? 1.0 : 0.55);
  const lean = o.lean ?? (run ? 0.24 : 0.05);
  const hy0 = -(THIGH + SHIN) * (run ? 0.88 : 0.93) - ANK;
  const uR = fract(dist / D);
  const uL = fract(dist / D + 0.5);
  const foot = (u: number) => {
    if (u < duty) return { x: (duty * D) / 2 - u * D, y: 0, r: lerp(-0.3, 0.5, sstep(u / duty)) };
    const v = (u - duty) / (1 - duty);
    const e = sstep(v);
    return { x: (-duty * D) / 2 + e * duty * D, y: -lift * Math.sin(Math.PI * Math.pow(v, 0.9)), r: lerp(0.5, -0.3, e) };
  };
  const fr = foot(uR), fl = foot(uL);
  const w = Math.cos(4 * Math.PI * (uR - duty / 2));
  const hy = run ? hy0 + bob * 0.5 * w : hy0 - bob * 0.5 * w;
  const sw = (u: number) => -swing * Math.cos(2 * Math.PI * u);
  const eb = o.elbow ?? (run ? 1.35 : 0.28);
  const ek = run ? 0.3 : 0.4;
  const el = (u: number) => eb + ek * (0.5 - 0.5 * Math.cos(2 * Math.PI * u));
  return P({
    hx: Math.sin(2 * Math.PI * uR) * 3, hy, lean, neck: -lean * 0.55 + (o.head ?? 0), yaw: 0.62, nod: 0.05 * w, byaw: 0.82,
    aRs: o.armsFree ? 0 : sw(uR), aRe: el(uR), aLs: o.armsFree ? 0 : sw(uL), aLe: el(uL),
    fRx: fr.x, fRy: fr.y, fRr: fr.r, fLx: fl.x, fLy: fl.y, fLr: fl.r,
  });
}
/** jump with anticipation crouch, air arc, landing squash, recovery. k=0..1, H = peak height */
export function jumpPose(k: number, H = 150): Pose {
  if (k < 0.22) {
    const a = sstep(k / 0.22);
    return P({ hy: lerp(STAND_HY, -168, a), lean: 0.3 * a, sq: 0.07 * a, aLs: -0.9 * a, aRs: -0.9 * a, aLe: 0.3, aRe: 0.3, fLx: 22, fRx: -14, neck: -0.12 * a, byaw: 0.8 });
  }
  if (k < 0.68) {
    const a = (k - 0.22) / 0.46;
    const h = 4 * H * a * (1 - a);
    const tuck = Math.sin(a * Math.PI);
    const open = sstep(a * 2);
    return P({
      hy: STAND_HY - h - 8 * tuck, lean: 0.08, sq: -0.05 * tuck, aLs: lerp(-0.6, 2.5, open), aRs: lerp(-0.6, 2.3, open), aLe: 0.2, aRe: 0.2,
      fLx: 30, fLy: -h - 44 * tuck, fRx: 6, fRy: -h - 30 * tuck, fLr: 0.5, fRr: 0.4, neck: -0.05, byaw: 0.8,
    });
  }
  if (k < 0.82) {
    const a = sstep((k - 0.68) / 0.14);
    return P({ hy: lerp(STAND_HY, -172, Math.sin(a * Math.PI * 0.5 + 0.2)), lean: 0.22 * (1 - a * 0.4), sq: 0.1 * (1 - a * 0.3), aLs: lerp(1.2, 0.2, a), aRs: lerp(1.0, 0.1, a), aLe: 0.5, aRe: 0.5, fLx: 26, fRx: -10, byaw: 0.8 });
  }
  const a = sstep((k - 0.82) / 0.18);
  return P({ hy: lerp(-180, STAND_HY, a), lean: lerp(0.15, 0, a), sq: lerp(0.07, 0, a), aLs: lerp(0.2, 0.1, a), aRs: lerp(0.1, -0.05, a), byaw: 0.8 });
}

/* ───────────────────────── IK + primitives ───────────────────────── */
function ik2(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, bend: number) {
  let dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy) || 0.0001;
  const maxd = l1 + l2 - 0.6;
  if (d > maxd) { dx *= maxd / d; dy *= maxd / d; d = maxd; }
  const mind = Math.abs(l1 - l2) + 2;
  if (d < mind) { dx *= mind / d; dy *= mind / d; d = mind; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = ax + (dx * a) / d, my = ay + (dy * a) / d;
  return { jx: mx + bend * (-dy / d) * h, jy: my + bend * (dx / d) * h, ex: ax + dx, ey: ay + dy };
}

function limb(c: Ctx, ax: number, ay: number, bx: number, by: number, w: number, fill: string, shade: string, sdx: number, ow = 5) {
  c.lineCap = "round"; c.lineJoin = "round";
  c.strokeStyle = OUT; c.lineWidth = w + ow * 2;
  c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
  c.strokeStyle = fill; c.lineWidth = w;
  c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const nx = -(by - ay) / len, ny = (bx - ax) / len;
  const s = nx * sdx + ny * 0.6 >= 0 ? 1 : -1;
  const off = w * 0.27 * s;
  c.strokeStyle = shade; c.lineWidth = w * 0.46; c.lineCap = "butt";
  c.beginPath(); c.moveTo(ax + nx * off, ay + ny * off); c.lineTo(bx + nx * off, by + ny * off); c.stroke();
}

function hand(c: Ctx, x: number, y: number, ang: number, skin: string, shade: string, sdx: number) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.lineWidth = 5; c.strokeStyle = OUT; c.fillStyle = skin;
  c.beginPath(); c.ellipse(0, 12, 15, 20, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(-sdx * -9, 4, 7, 11, 0.5 * (sdx >= 0 ? -1 : 1), 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = shade;
  c.beginPath(); c.ellipse(sdx * 6, 16, 6, 12, 0, 0, Math.PI * 2); c.fill();
  c.restore();
}

function shoe(c: Ctx, x: number, y: number, rot: number, col: string) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.lineWidth = 5; c.strokeStyle = OUT; c.fillStyle = col;
  c.beginPath();
  c.moveTo(-24, -ANK - 12); c.lineTo(8, -ANK - 14);
  c.quadraticCurveTo(14, -ANK + 2, 38, -ANK + 4);
  c.quadraticCurveTo(48, -ANK + 8, 46, -2);
  c.lineTo(-24, -2);
  c.quadraticCurveTo(-30, -6, -24, -ANK - 12);
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = "rgba(255,255,255,0.85)";
  c.fillRect(-23, -8, 68, 5);
  c.restore();
}

function torsoPath(c: Ctx, bw: number, L: number, belly: number) {
  c.beginPath();
  c.moveTo(-bw * 0.46, 4);
  c.bezierCurveTo(-bw * 0.62, -L * 0.35, -bw * 0.55, -L * 0.8, -bw * 0.34, -L * 1.0);
  c.quadraticCurveTo(0, -L * 1.1, bw * 0.34, -L * 1.0);
  c.bezierCurveTo(bw * 0.58 + belly * 0.3, -L * 0.78, bw * 0.52 + belly, -L * 0.3, bw * 0.46 + belly * 0.4, 4);
  c.quadraticCurveTo(0, 18, -bw * 0.46, 4);
  c.closePath();
}
export function headPath(c: Ctx, R: number) {
  c.beginPath();
  c.moveTo(0, -R * 1.04);
  c.bezierCurveTo(R * 0.95, -R * 1.04, R * 1.08, -R * 0.1, R * 0.92, R * 0.38);
  c.bezierCurveTo(R * 0.78, R * 0.82, R * 0.35, R * 1.12, 0, R * 1.12);
  c.bezierCurveTo(-R * 0.35, R * 1.12, -R * 0.78, R * 0.82, -R * 0.92, R * 0.38);
  c.bezierCurveTo(-R * 1.08, -R * 0.1, -R * 0.95, -R * 1.04, 0, -R * 1.04);
  c.closePath();
}
/** flat fill + ONE hard-edged shadow crescent on the side facing away from the light */
function celFill(c: Ctx, path: () => void, base: string, shade: string, sdx: number, amt: number, dy = -6) {
  c.save();
  path(); c.fillStyle = shade; c.fill();
  c.clip();
  c.translate(-sdx * amt, dy);
  path(); c.fillStyle = base; c.fill();
  c.restore();
  path(); c.lineWidth = 5; c.strokeStyle = OUT; c.lineJoin = "round"; c.stroke();
}

/* ───────────────────────── HAIR ───────────────────────── */
function capPath(c: Ctx, R: number, hl: number, front: number, back: number, ox = 0) {
  c.beginPath();
  c.moveTo(-R * 1.0 + ox, R * back);
  c.bezierCurveTo(-R * 1.2 + ox, -R * 0.85, -R * 0.35 + ox, -R * 1.34, R * 0.3 + ox, -R * 1.16);
  c.bezierCurveTo(R * 1.0 + ox, -R * 1.02, R * 1.1 + ox, -R * 0.55, R * front + ox, R * (hl + 0.1));
  c.quadraticCurveTo(R * 0.7 + ox, R * (hl - 0.18), R * 0.2 + ox, R * (hl - 0.12));
  c.quadraticCurveTo(-R * 0.4 + ox, R * (hl - 0.02), -R * 0.7 + ox, R * 0.12);
  c.lineTo(-R * 0.92 + ox, R * back * 0.9);
  c.closePath();
}
interface Lag { x: number; y: number }

function hairBack(c: Ctx, S: PersonSpec, R: number, lag: Lag, yaw: number, sdx: number) {
  const st = S.hairStyle;
  const fill = (p: () => void, col: string, sh: string) => celFill(c, p, col, sh, sdx, R * 0.25);
  if (st === "long") {
    fill(() => {
      c.beginPath();
      c.moveTo(-R * 0.2, -R * 1.2);
      c.bezierCurveTo(-R * 1.5 + lag.x * 0.3, -R * 0.6, -R * 1.5 + lag.x * 0.6, R * 1.6, -R * 0.9 + lag.x * 0.9, R * 2.35 + lag.y * 0.2);
      c.quadraticCurveTo(-R * 0.3 + lag.x, R * 2.5, R * 0.1 + lag.x * 0.8, R * 2.0);
      c.lineTo(R * 0.3, R * 0.5);
      c.closePath();
    }, S.hair, S.hairShade);
  } else if (st === "bun") {
    fill(() => { c.beginPath(); c.arc(-R * 0.85 + lag.x * 0.5, -R * 0.95 + lag.y * 0.4, R * 0.36, 0, Math.PI * 2); }, S.hair, S.hairShade);
  } else if (st === "hijab") {
    fill(() => {
      c.beginPath();
      c.moveTo(-R * 0.1, -R * 1.3);
      c.bezierCurveTo(R * 1.3, -R * 1.25, R * 1.3, R * 0.8, R * 0.6, R * 1.5);
      c.lineTo(R * 0.3 + lag.x * 0.3, R * 2.2 + lag.y * 0.2);
      c.lineTo(-R * 1.0 + lag.x * 0.8, R * 2.1 + lag.y * 0.2);
      c.bezierCurveTo(-R * 1.5, R * 0.8, -R * 1.4, -R * 1.2, -R * 0.1, -R * 1.3);
      c.closePath();
    }, S.accent ?? S.hair, S.hairShade);
  } else if (st === "curly") {
    c.fillStyle = S.hair; c.strokeStyle = OUT; c.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.0 + i * 0.125);
      c.beginPath(); c.arc(Math.cos(a) * R * 1.05, -R * 0.1 + Math.sin(a) * R * 1.1, R * 0.34, 0, Math.PI * 2); c.fill(); c.stroke();
    }
  }
}

function hairFront(c: Ctx, S: PersonSpec, R: number, lag: Lag, yaw: number, sdx: number, t: number) {
  const st = S.hairStyle;
  const ox = yaw * R * 0.1;
  const fill = (p: () => void, col: string, sh: string) => celFill(c, p, col, sh, sdx, R * 0.28);
  if (st === "none") return;
  if (st === "quiff") {
    fill(() => capPath(c, R, -0.42, 0.95, 0.1, ox), S.hair, S.hairShade);
    fill(() => {
      c.beginPath();
      c.moveTo(-R * 0.35 + ox, -R * 1.05);
      c.bezierCurveTo(R * 0.1 + lag.x * 0.2, -R * 1.65 + lag.y * 0.3, R * 0.85 + lag.x * 0.5, -R * 1.7 + lag.y * 0.4, R * 1.2 + lag.x * 0.7, -R * 1.15 + lag.y * 0.5);
      c.bezierCurveTo(R * 0.95 + lag.x * 0.3, -R * 1.1, R * 0.5, -R * 0.95, R * 0.35 + ox, -R * 0.95);
      c.closePath();
    }, S.hair, S.hairShade);
  } else if (st === "side") {
    fill(() => capPath(c, R, -0.5, 0.9, 0.1, ox), S.hair, S.hairShade);
    c.strokeStyle = OUT; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(R * 0.05 + ox, -R * 1.18); c.quadraticCurveTo(R * 0.25 + ox, -R * 0.85, R * 0.15 + ox, -R * 0.62); c.stroke();
  } else if (st === "short" || st === "kid" || st === "long" || st === "curly") {
    fill(() => capPath(c, R, st === "long" ? -0.5 : -0.4, 0.95, 0.08, ox), S.hair, S.hairShade);
    if (st === "kid") {
      fill(() => { c.beginPath(); c.moveTo(R * 0.2, -R * 1.1); c.quadraticCurveTo(R * 0.4 + lag.x * 0.4, -R * 1.6 + lag.y * 0.3, R * 0.55 + lag.x * 0.6, -R * 1.25); c.quadraticCurveTo(R * 0.4, -R * 1.1, R * 0.2, -R * 1.1); c.closePath(); }, S.hair, S.hairShade);
    }
  } else if (st === "tupi") {
    const col = S.accent ?? "#f3f1ea";
    fill(() => {
      c.beginPath();
      c.moveTo(-R * 0.98 + ox, -R * 0.3);
      c.bezierCurveTo(-R * 1.0 + ox, -R * 1.35, R * 1.0 + ox, -R * 1.35, R * 0.98 + ox, -R * 0.3);
      c.quadraticCurveTo(0 + ox, -R * 0.45, -R * 0.98 + ox, -R * 0.3);
      c.closePath();
    }, col, "#c9c5b7");
    c.strokeStyle = "#8a8472"; c.lineWidth = 3;
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * R * 0.28 + ox, -R * 0.45); c.lineTo(i * R * 0.22 + ox, -R * 1.05); c.stroke(); }
    // side hair
    c.fillStyle = S.hair; c.beginPath(); c.ellipse(-R * 0.82 + ox, -R * 0.1, R * 0.12, R * 0.2, 0, 0, Math.PI * 2); c.fill();
  } else if (st === "cap") {
    const col = S.accent ?? S.hair;
    fill(() => {
      c.beginPath();
      c.moveTo(-R * 1.0 + ox, -R * 0.2);
      c.bezierCurveTo(-R * 1.1 + ox, -R * 1.4, R * 1.0 + ox, -R * 1.4, R * 1.0 + ox, -R * 0.3);
      c.lineTo(-R * 1.0 + ox, -R * 0.2);
      c.closePath();
    }, col, S.hairShade);
    fill(() => { c.beginPath(); c.ellipse(R * 0.95 + ox, -R * 0.28, R * 0.55, R * 0.13, -0.08, 0, Math.PI * 2); }, col, S.hairShade);
  } else if (st === "bald") {
    c.fillStyle = S.hair;
    for (const sgn of [-1, 1]) { c.beginPath(); c.ellipse(sgn * R * 0.88 + ox * (sgn < 0 ? 1 : 0.3), -R * 0.05, R * 0.14, R * 0.3, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 4;
    c.beginPath(); c.arc(-R * 0.15 + ox, -R * 0.55, R * 0.45, Math.PI * 1.15, Math.PI * 1.5); c.stroke();
  } else if (st === "bun") {
    fill(() => capPath(c, R, -0.42, 0.92, 0.12, ox), S.hair, S.hairShade);
  } else if (st === "hijab") {
    const col = S.accent ?? S.hair;
    // face opening frame: scarf edge around the face
    c.save();
    c.beginPath();
    c.rect(-R * 1.6, -R * 1.6, R * 3.2, R * 4);
    c.moveTo(R * 0.05 + ox, -R * 0.62);
    c.bezierCurveTo(R * 0.78 + ox, -R * 0.6, R * 0.85 + ox, R * 0.7, R * 0.05 + ox, R * 1.02);
    c.bezierCurveTo(-R * 0.78 + ox, R * 0.7, -R * 0.8 + ox, -R * 0.6, R * 0.05 + ox, -R * 0.62);
    c.closePath();
    c.clip("evenodd");
    headPath(c, R * 1.12); c.fillStyle = col; c.fill(); c.lineWidth = 5; c.strokeStyle = OUT; c.stroke();
    c.restore();
  }
  void t;
}

/* ───────────────────────── DRAW PERSON ───────────────────────── */
export interface DrawOpts {
  x: number; ground: number; facing: 1 | -1;
  pose: Pose; face: Face; t: number;
  scale?: number; prev?: Pose; vel?: number; light?: Light; view?: "anim" | "front" | "back" | "side";
  seed?: number; alpha?: number; shadow?: boolean; wind?: number; tint?: string;
  handL?: (c: Ctx, x: number, y: number, a: number) => void;
  handR?: (c: Ctx, x: number, y: number, a: number) => void;
  behind?: (c: Ctx) => void;
  lensFx?: (c: Ctx, r: number) => void;
}
export interface Pt { x: number; y: number }
export interface Joints { head: Pt; chest: Pt; hip: Pt; handL: Pt; handR: Pt; footL: Pt; footR: Pt; scale: number; headR: number; lens: Pt[] }

function headPos(p: Pose, hs: number) {
  const tx = p.hx + Math.sin(p.lean) * TORSO, ty = p.hy - Math.cos(p.lean) * TORSO;
  const a = p.lean + p.neck;
  const d = 14 + HR * hs * 0.98;
  return { x: tx + Math.sin(a) * d, y: ty - Math.cos(a) * d };
}

export function drawPerson(c: Ctx, S: PersonSpec, o: DrawOpts): Joints {
  const view = o.view ?? "anim";
  let p = o.pose;
  if (view === "front" || view === "back") p = { ...p, byaw: 0, yaw: 0 };
  if (view === "side") p = { ...p, byaw: 1, yaw: 0.95 };
  const prev = o.prev ?? p;
  const back = view === "back";
  const sc = (S.scale ?? 1) * (o.scale ?? 1);
  const f = o.facing;
  const light = o.light ?? DEF_LIGHT;
  const sdx = light.dir * f; // local direction shadows fall
  const build = S.build ?? 1;
  const hs = S.headScale ?? 1;
  const R = HR * hs;
  const byaw = p.byaw;
  const bw = lerp(118, 74, byaw) * build;
  const lat = (1 - byaw);
  const latSh = lat * 44 * build, latHip = lat * 22;
  const belly = (S.belly ?? 0) * 40;

  // secondary-motion lag (hair, tie, chain, hems) from velocity + pose change
  const hp = headPos(p, hs), hpp = headPos(prev, hs);
  const lag: Lag = {
    x: clamp(-(o.vel ?? 0) * f * 0.028 - (hp.x - hpp.x) * 1.4 + (o.wind ?? 0), -34, 34),
    y: clamp(-(hp.y - hpp.y) * 1.5 + Math.abs((o.vel ?? 0)) * 0.004, -26, 26),
  };

  const J: Joints = { head: { x: 0, y: 0 }, chest: { x: 0, y: 0 }, hip: { x: 0, y: 0 }, handL: { x: 0, y: 0 }, handR: { x: 0, y: 0 }, footL: { x: 0, y: 0 }, footR: { x: 0, y: 0 }, scale: sc, headR: R * sc, lens: [] };
  const W = (lx: number, ly: number): Pt => ({ x: o.x + f * sc * lx, y: o.ground + sc * (ly * (1 - p.sq)) });

  /* ground shadows (world space) */
  if (o.shadow !== false) {
    const air = clamp((-Math.min(p.fLy, p.fRy, 0) + Math.max(0, STAND_HY - p.hy)) / 260);
    const H = 520 * sc;
    c.save();
    c.fillStyle = "rgba(30,14,50,0.26)";
    const len = light.len;
    const cx = o.x + light.dir * len * H * 0.28 * (1 + air * 0.2);
    c.beginPath(); c.ellipse(cx + p.hx * f * sc * 0.4, o.ground + 4, (46 + len * H * 0.26) * (1 - air * 0.45), 17 * (1 - air * 0.4), 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(20,8,40,0.38)";
    for (const [fx, fy] of [[p.fLx, p.fLy], [p.fRx, p.fRy]] as [number, number][]) {
      const a = clamp(1 + fy / 46) * (1 - air * 0.6);
      if (a > 0.03) { c.globalAlpha = a; c.beginPath(); c.ellipse(o.x + f * sc * (fx + 6), o.ground + 3, 34 * sc, 9 * sc, 0, 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
  }

  c.save();
  if (o.alpha !== undefined) c.globalAlpha *= o.alpha;
  c.translate(o.x, o.ground);
  c.scale(f * sc * (1 + p.sq * 0.55), sc * (1 - p.sq));
  if (o.behind) o.behind(c);

  if (p.rot) { c.translate(p.hx, p.hy); c.rotate(p.rot); c.translate(-p.hx, -p.hy); }

  const hip = { x: p.hx, y: p.hy };
  const hipN = { x: hip.x - latHip, y: hip.y };
  const hipF = { x: hip.x + latHip, y: hip.y };
  const lean = p.lean;
  const neckTop = { x: hip.x + Math.sin(lean) * TORSO, y: hip.y - Math.cos(lean) * TORSO };
  const shC = { x: hip.x + Math.sin(lean) * TORSO * 0.9, y: hip.y - Math.cos(lean) * TORSO * 0.9 };
  const shN = { x: shC.x - latSh, y: shC.y };
  const shF = { x: shC.x + latSh, y: shC.y };

  // arms
  const arm = (sh: Pt, s: number, e: number, hx: number, hy: number, hw: number) => {
    let hxp = sh.x + Math.sin(s) * UARM + Math.sin(s + e) * FARM;
    let hyp = sh.y + Math.cos(s) * UARM + Math.cos(s + e) * FARM;
    if (hw > 0.001) { hxp = lerp(hxp, hx, hw); hyp = lerp(hyp, hy, hw); }
    const r = ik2(sh.x, sh.y, hxp, hyp, UARM, FARM, 1);
    return { elbow: { x: r.jx, y: r.jy }, hand: { x: r.ex, y: r.ey }, ang: Math.atan2(-(r.ex - r.jx), r.ey - r.jy) };
  };
  const armL = arm(shF, p.aLs, p.aLe, p.hLx, p.hLy, p.hLw);
  const armR = arm(shN, p.aRs, p.aRe, p.hRx, p.hRy, p.hRw);
  // legs
  const leg = (h: Pt, fx: number, fy: number) => {
    const r = ik2(h.x, h.y, fx, fy - ANK, THIGH, SHIN, -1);
    return { knee: { x: r.jx, y: r.jy }, ankle: { x: r.ex, y: r.ey } };
  };
  const legL = leg(hipF, p.fLx, p.fLy);
  const legR = leg(hipN, p.fRx, p.fRy);

  const sleeveCol = S.shirt, sleeveSh = S.shirtShade;
  const foreCol = S.sleeves === "long" ? S.shirt : S.skin, foreSh = S.sleeves === "long" ? S.shirtShade : S.skinShade;
  const drawArm = (a: ReturnType<typeof arm>, sh: Pt, far: boolean, prop?: DrawOpts["handL"]) => {
    const sc1 = far ? sleeveSh : sleeveCol;
    limb(c, sh.x, sh.y, a.elbow.x, a.elbow.y, 33 * build, sc1, far ? sleeveSh : sleeveSh, sdx);
    const longS = S.sleeves === "long";
    limb(c, a.elbow.x, a.elbow.y, a.hand.x, a.hand.y, 28 * build, far ? (longS ? S.shirtShade : S.skinShade) : foreCol, far ? (longS ? S.shirtShade : S.skinShade) : foreSh, sdx);
    if (prop) prop(c, a.hand.x, a.hand.y, a.ang);
    hand(c, a.hand.x, a.hand.y, a.ang, far ? S.skinShade : S.skin, S.skinShade, sdx);
  };
  const drawLeg = (l: ReturnType<typeof leg>, h: Pt, rot: number, far: boolean) => {
    const col = far ? S.pantsShade : S.pants;
    limb(c, h.x, h.y, l.knee.x, l.knee.y, 46 * build, col, S.pantsShade, sdx);
    limb(c, l.knee.x, l.knee.y, l.ankle.x, l.ankle.y, 37 * build, col, S.pantsShade, sdx);
    const showSkin = S.lower === "lungi" || S.lower === "saree";
    if (showSkin) {
      const mx = lerp(l.knee.x, l.ankle.x, 0.45), my = lerp(l.knee.y, l.ankle.y, 0.45);
      limb(c, mx, my, l.ankle.x, l.ankle.y, 30, far ? S.skinShade : S.skin, S.skinShade, sdx, 4);
    }
    shoe(c, l.ankle.x, l.ankle.y + ANK, rot, S.shoes);
  };

  // far arm (behind everything)
  drawArm(armL, shF, true, o.handL);
  drawLeg(legL, hipF, p.fLr, true);
  drawLeg(legR, hipN, p.fRr, false);

  // lungi / saree skirt
  if (S.lower === "lungi" || S.lower === "saree") {
    const fr = S.lower === "saree" ? 0.88 : 0.62;
    const pt = (l: typeof legL, h: Pt) => {
      const k = fr * 2;
      return k < 1 ? { x: lerp(h.x, l.knee.x, k), y: lerp(h.y, l.knee.y, k) } : { x: lerp(l.knee.x, l.ankle.x, k - 1), y: lerp(l.knee.y, l.ankle.y, k - 1) };
    };
    const a = pt(legR, hipN), b = pt(legL, hipF);
    const fl = Math.sin(o.t * 5 + (o.seed ?? 0)) * 3 + lag.x * 0.5;
    celFill(c, () => {
      c.beginPath();
      c.moveTo(hipN.x - 36 * build, hipN.y - 12);
      c.lineTo(hipF.x + 36 * build, hipF.y - 12);
      c.lineTo(b.x + 30 + fl, b.y);
      c.quadraticCurveTo((a.x + b.x) / 2 + fl, Math.max(a.y, b.y) + 16, a.x - 30 + fl, a.y);
      c.closePath();
    }, S.pants, S.pantsShade, sdx, 24);
    c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 3;
    for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(hipN.x - 30 + i * 18, hipN.y); c.lineTo(lerp(a.x - 24, b.x + 24, i / 4) + fl, lerp(a.y, b.y, 0.5) + 4); c.stroke(); }
  }

  // neck
  const nA = lean + p.neck;
  limb(c, neckTop.x - Math.sin(lean) * 14, neckTop.y + Math.cos(lean) * 14, neckTop.x + Math.sin(nA) * 22, neckTop.y - Math.cos(nA) * 22, 30, S.skin, S.skinShade, sdx);

  // torso
  c.save();
  c.translate(hip.x, hip.y); c.rotate(lean);
  const bodyCol = S.vest ? S.shirt : S.shirt;
  celFill(c, () => torsoPath(c, bw, TORSO, belly), bodyCol, S.shirtShade, sdx, bw * 0.3, 0);
  // clothing detail inside clip
  c.save(); torsoPath(c, bw, TORSO, belly); c.clip();
  if (S.vest) { c.fillStyle = S.vest; c.beginPath(); c.moveTo(-bw * 0.3, -TORSO); c.lineTo(bw * 0.05, -TORSO * 0.15); c.lineTo(bw * 0.6, -TORSO * 0.15); c.lineTo(bw * 0.4, -TORSO); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 4; c.stroke(); }
  if (S.apron) { c.fillStyle = S.apron; c.fillRect(-bw, -TORSO * 0.55, bw * 2, TORSO); c.strokeStyle = OUT; c.lineWidth = 4; c.strokeRect(-bw, -TORSO * 0.55, bw * 2, TORSO); c.fillStyle = "rgba(0,0,0,0.18)"; c.fillRect(-sdx * 0 - bw * 0.1, -TORSO * 0.55, sdx * bw * 0.6, TORSO); }
  // fold shadow (hard-edged) near waist
  c.fillStyle = S.shirtShade; c.beginPath();
  c.moveTo(-sdx * bw * 0.1, -TORSO * 0.1); c.lineTo(sdx * bw * 0.45, -TORSO * 0.32); c.lineTo(sdx * bw * 0.45, -TORSO * 0.05); c.closePath(); c.fill();
  c.restore();
  // belt / hem line
  c.strokeStyle = OUT; c.lineWidth = 4;
  if (S.lower !== "saree") { c.beginPath(); c.moveTo(-bw * 0.46, -6); c.quadraticCurveTo(0, 8, bw * 0.46 + belly * 0.3, -6); c.stroke(); }
  // collar
  c.fillStyle = "#ffffff"; c.lineWidth = 4;
  if (!back && S.tie !== undefined) {
    c.beginPath(); c.moveTo(-bw * 0.14, -TORSO * 1.02); c.lineTo(bw * 0.05, -TORSO * 0.86); c.lineTo(bw * 0.22, -TORSO * 1.0); c.lineTo(bw * 0.05, -TORSO * 1.08); c.closePath(); c.fill(); c.stroke();
  }
  // tie
  if (S.tie && !back) {
    c.save(); c.translate(bw * (0.08 + lat * 0.0), -TORSO * 0.92); c.rotate(-lean + clamp(lag.x * 0.012, -0.4, 0.4));
    c.fillStyle = S.tie; c.strokeStyle = OUT; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.lineTo(15, 78); c.lineTo(0, 98); c.lineTo(-15, 78); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "rgba(0,0,0,0.2)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, 0); c.lineTo(15, 78); c.lineTo(0, 98); c.closePath(); c.fill();
    c.restore();
  }
  // chain
  if (S.chain && !back) {
    c.save(); c.translate(bw * 0.04, -TORSO * 0.98); c.rotate(-lean);
    c.strokeStyle = "#f2c230"; c.lineWidth = 5; c.beginPath(); c.moveTo(-bw * 0.2, 0); c.quadraticCurveTo(0, 62 + lag.y * 0.4, bw * 0.2, 0); c.stroke();
    const sw = clamp(lag.x * 0.015, -0.5, 0.5);
    c.rotate(sw); c.fillStyle = "#ffd84a"; c.strokeStyle = OUT; c.lineWidth = 3;
    c.beginPath(); c.arc(0, 54, 9, 0, Math.PI * 2); c.fill(); c.stroke();
    c.restore();
  }
  if (S.badge && !back) { c.fillStyle = "#e9edf2"; c.strokeStyle = OUT; c.lineWidth = 3; c.fillRect(bw * 0.15, -TORSO * 0.6, 26, 18); c.strokeRect(bw * 0.15, -TORSO * 0.6, 26, 18); }
  c.restore();

  // head
  c.save();
  c.translate(hp.x, hp.y); c.rotate(lean * 0.4 + p.neck + (p.rot ? 0 : 0));
  drawHead(c, S, o.face, R, p.yaw, p.nod, o.t, lag, sdx, back, o);
  c.restore();

  // near arm in front
  drawArm(armR, shN, false, o.handR);
  c.restore();

  // joints in world coords
  J.head = W(hp.x, hp.y);
  J.chest = W(shC.x, shC.y);
  J.hip = W(hip.x, hip.y);
  J.handL = W(armL.hand.x, armL.hand.y);
  J.handR = W(armR.hand.x, armR.hand.y);
  J.footL = W(legL.ankle.x, legL.ankle.y + ANK);
  J.footR = W(legR.ankle.x, legR.ankle.y + ANK);
  return J;
}

/* ───────────────────────── HEAD + FACE ───────────────────────── */
function drawHead(c: Ctx, S: PersonSpec, F: Face, R: number, yaw: number, nod: number, t: number, lag: Lag, sdx: number, back: boolean, o: DrawOpts) {
  const melt = F.melt;
  if (melt > 0.01) c.scale(1 - melt * 0.04, 1 + melt * 0.16);
  hairBack(c, S, R, lag, yaw, sdx);
  if (back) {
    celFill(c, () => headPath(c, R), S.hairStyle === "hijab" ? (S.accent ?? S.hair) : S.hair, S.hairShade, sdx, R * 0.25);
    c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -R * 1.0); c.quadraticCurveTo(R * 0.1, -R * 0.2, 0, R * 0.2); c.stroke();
    for (const sg of [-1, 1]) { c.fillStyle = S.skin; c.beginPath(); c.ellipse(sg * R * 1.0, R * 0.1, R * 0.14, R * 0.22, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 4; c.stroke(); }
    return;
  }
  // ears
  const earX = -R * (0.92 - 0.55 * yaw);
  c.lineWidth = 4; c.strokeStyle = OUT; c.fillStyle = S.skin;
  if (S.hairStyle !== "hijab") {
    c.beginPath(); c.ellipse(earX, R * 0.12, R * 0.16, R * 0.23, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    if (yaw < 0.4) { c.beginPath(); c.ellipse(R * (0.92 - 0.55 * yaw), R * 0.12, R * 0.16, R * 0.23, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
  }
  // head
  celFill(c, () => headPath(c, R), S.skin, S.skinShade, sdx, R * 0.2, -R * 0.03);
  c.save();
  headPath(c, R); c.clip();
  if (F.red > 0.01) { c.fillStyle = `rgba(230,40,30,${0.4 * F.red})`; c.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.5); }
  if (F.pale > 0.01) { c.fillStyle = `rgba(200,225,190,${0.5 * F.pale})`; c.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.5); }
  c.restore();

  const fx = yaw * R * 0.4;
  const sx = 1 - 0.4 * yaw;
  const ey = -R * 0.02;
  const exo = R * 0.4 * sx;
  const eyeFar = { x: fx - exo * 0.95, k: 0.88 };
  const eyeNear = { x: fx + exo * 1.05 + yaw * R * 0.05, k: 1 };

  // blush
  if (F.blush > 0.02) {
    c.fillStyle = `rgba(255,80,110,${0.5 * F.blush})`;
    c.beginPath(); c.ellipse(eyeNear.x + R * 0.04, R * 0.3, R * 0.17, R * 0.09, 0, 0, Math.PI * 2); c.fill();
    if (yaw < 0.8) { c.beginPath(); c.ellipse(eyeFar.x - R * 0.04, R * 0.3, R * 0.14, R * 0.08, 0, 0, Math.PI * 2); c.fill(); }
  }
  // beard
  if (S.beard) {
    celFill(c, () => {
      c.beginPath();
      c.moveTo(-R * 0.93, R * 0.0);
      c.bezierCurveTo(-R * 1.0, R * 0.95, -R * 0.4, R * 1.5, R * 0.05, R * 1.5);
      c.bezierCurveTo(R * 0.6, R * 1.5, R * 1.02, R * 0.9, R * 0.93, R * 0.0);
      c.quadraticCurveTo(R * 0.7, R * 0.3, R * 0.3 + fx * 0.3, R * 0.36);
      c.quadraticCurveTo(0, R * 0.24, -R * 0.3 + fx * 0.3, R * 0.36);
      c.quadraticCurveTo(-R * 0.7, R * 0.3, -R * 0.93, R * 0.0);
      c.closePath();
    }, S.beard, "#cfcab8", sdx, R * 0.2);
  }
  // nose
  c.strokeStyle = OUT; c.lineWidth = 4; c.lineCap = "round";
  c.beginPath(); c.moveTo(fx + R * 0.1, R * 0.02); c.quadraticCurveTo(fx + R * (0.26 + yaw * 0.22), R * 0.24, fx + R * 0.08, R * 0.3); c.stroke();
  if (F.nose > 0.1) { c.lineWidth = 3; for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(fx + R * 0.0 + i * R * 0.1, -R * 0.12 - i * R * 0.05); c.lineTo(fx + R * 0.16 + i * R * 0.1, -R * 0.14 - i * R * 0.05); c.stroke(); } }

  // mouth
  drawMouth(c, S, F, R, fx, yaw);
  if (S.moustache) {
    c.fillStyle = S.moustache; c.strokeStyle = OUT; c.lineWidth = 4;
    const my = R * 0.4;
    c.beginPath(); c.moveTo(fx - R * 0.02, my);
    c.bezierCurveTo(fx + R * 0.2, my - R * 0.1, fx + R * 0.5, my - R * 0.02, fx + R * 0.55, my + R * 0.1);
    c.bezierCurveTo(fx + R * 0.3, my + R * 0.04, fx + R * 0.1, my + R * 0.08, fx - R * 0.02, my + R * 0.05); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(fx - R * 0.02, my);
    c.bezierCurveTo(fx - R * 0.25, my - R * 0.1, fx - R * 0.5, my - R * 0.02, fx - R * 0.52, my + R * 0.1);
    c.bezierCurveTo(fx - R * 0.3, my + R * 0.04, fx - R * 0.1, my + R * 0.08, fx - R * 0.02, my + R * 0.05); c.closePath(); c.fill(); c.stroke();
  }

  // eyes
  const lookX = F.lx, lookY = F.ly;
  const eyeFns: [typeof eyeFar, number][] = [[eyeFar, 1], [eyeNear, -1]];
  for (const [e, inner] of eyeFns) {
    if (e === eyeFar && yaw > 0.88) continue;
    drawEye(c, S, F, R, e.x, ey + nod * R * 0.1, e.k, inner, yaw, lookX, lookY, sdx, t);
  }

  // hair front
  hairFront(c, S, R, lag, yaw, sdx, t);

  // brows
  const brow = S.brow ?? S.hair;
  const drawBrow = (e: typeof eyeFar, inner: number, b: number) => {
    const ew = R * 0.25 * e.k * (1 - 0.25 * yaw);
    const by = ey - R * 0.36 - b * R * 0.13 + nod * R * 0.1;
    const ix = e.x + inner * ew * 0.95, ox = e.x - inner * ew * 1.15;
    const iy = by - F.bA * R * 0.13 + (b < -0.3 ? R * 0.03 : 0), oy = by + F.bA * R * 0.07;
    c.strokeStyle = OUT; c.lineWidth = R * 0.15; c.lineCap = "round";
    c.beginPath(); c.moveTo(ix, iy); c.quadraticCurveTo((ix + ox) / 2, Math.min(iy, oy) - R * 0.05 * (1 - Math.abs(F.bA) * 0.7), ox, oy); c.stroke();
    c.strokeStyle = brow; c.lineWidth = R * 0.09;
    c.beginPath(); c.moveTo(ix, iy); c.quadraticCurveTo((ix + ox) / 2, Math.min(iy, oy) - R * 0.05 * (1 - Math.abs(F.bA) * 0.7), ox, oy); c.stroke();
  };
  if (S.hairStyle !== "hijab" || true) {
    if (yaw <= 0.88) drawBrow(eyeFar, 1, F.bL);
    drawBrow(eyeNear, -1, F.bR);
  }

  // glasses
  if (S.glasses) {
    const r = R * 0.3;
    c.strokeStyle = "#23202c"; c.lineWidth = 5.5;
    const lens: number[] = yaw > 0.88 ? [eyeNear.x] : [eyeFar.x, eyeNear.x];
    for (const lx of lens) {
      c.beginPath();
      if (S.glasses === "round") c.arc(lx, ey, r * (lx === eyeFar.x ? 0.92 : 1), 0, Math.PI * 2);
      else c.roundRect(lx - r * 1.05, ey - r * 0.8, r * 2.1, r * 1.55, 6);
      c.fillStyle = "rgba(210,235,255,0.22)"; c.fill(); c.stroke();
      if (o.lensFx && lx === eyeNear.x) { c.save(); c.translate(lx, ey); c.beginPath(); c.arc(0, 0, r - 2, 0, Math.PI * 2); c.clip(); o.lensFx(c, r); c.restore(); }
    }
    if (lens.length === 2) { c.beginPath(); c.moveTo(eyeFar.x + r, ey - 2); c.lineTo(eyeNear.x - r, ey - 2); c.stroke(); }
    c.beginPath(); c.moveTo(eyeNear.x + r, ey - 2); c.lineTo(R * 0.95, ey - 4); c.stroke();
    c.beginPath(); c.moveTo(eyeNear.x - r * 0.4, ey - r * 0.55); c.lineTo(eyeNear.x + r * 0.1, ey - r * 0.9); c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 3; c.stroke();
  }
  if (S.sunglasses && F.sun > 0.5) {
    const dy = F.sunDrop * R * 0.42;
    c.save(); c.translate(0, dy); c.rotate(F.sunDrop * 0.05);
    const lw = R * 0.34, lh = R * 0.27;
    const lens: number[] = yaw > 0.88 ? [eyeNear.x] : [eyeFar.x, eyeNear.x];
    c.fillStyle = "#15121c"; c.strokeStyle = OUT; c.lineWidth = 5;
    for (const lx of lens) {
      c.beginPath(); c.roundRect(lx - lw, ey - lh, lw * 2, lh * 2.1, [R * 0.06, R * 0.06, R * 0.22, R * 0.22]); c.fill(); c.stroke();
      c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 4;
      c.beginPath(); c.moveTo(lx - lw * 0.5, ey - lh * 0.1); c.lineTo(lx - lw * 0.05, ey - lh * 0.75); c.stroke();
      c.strokeStyle = OUT; c.lineWidth = 5;
    }
    if (lens.length === 2) { c.beginPath(); c.moveTo(eyeFar.x + lw, ey - lh * 0.4); c.lineTo(eyeNear.x - lw, ey - lh * 0.4); c.stroke(); }
    c.beginPath(); c.moveTo(eyeNear.x + lw, ey - lh * 0.3); c.lineTo(R * 0.95, ey - lh * 0.5); c.stroke();
    c.restore();
  }

  // effects: sweat, tears, vein, melt drips
  if (F.vein > 0.2) {
    c.strokeStyle = "#d42a2a"; c.lineWidth = 4.5; const vx = fx + R * 0.62, vy = -R * 0.62; const pul = 1 + Math.sin(t * 14) * 0.08;
    c.beginPath(); c.moveTo(vx - 9 * pul, vy - 3); c.quadraticCurveTo(vx, vy - 12, vx + 9, vy - 3); c.moveTo(vx - 9, vy + 8); c.quadraticCurveTo(vx, vy, vx + 9 * pul, vy + 9); c.stroke();
  }
  if (F.sweat > 0.1) {
    const n = F.sweat > 0.6 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const ph = (t * 1.1 + i / n) % 1;
      const x = R * (0.75 + ph * 0.7) * (i % 2 ? 1 : -1.15), y = -R * (0.85 - ph * 0.5);
      c.globalAlpha = (1 - ph) * Math.min(1, F.sweat * 1.4);
      c.fillStyle = "#8fd9ff"; c.strokeStyle = OUT; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, y - 14); c.quadraticCurveTo(x + 11, y + 4, x, y + 11); c.quadraticCurveTo(x - 11, y + 4, x, y - 14); c.fill(); c.stroke();
      c.globalAlpha = 1;
    }
  }
  if (F.tear > 0.55) {
    const ex = eyeNear.x;
    for (let i = 0; i < 2; i++) {
      const age = ((t * 0.9 + i * 0.5) % 1) * 1.0;
      let x = ex + R * 0.1, y = ey + R * 0.2;
      const cheekEnd = R * 1.0;
      let yy = y + age * (cheekEnd - y) * 1.0;
      if (yy >= cheekEnd) { const a2 = (age - 0.0); yy = cheekEnd + 0.5 * 900 * Math.pow(Math.max(0, age - 0.9) * 0.9, 2) * R * 0.02; }
      c.fillStyle = "#9fe0ff"; c.strokeStyle = OUT; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, yy - 13); c.quadraticCurveTo(x + 9, yy + 2, x, yy + 9); c.quadraticCurveTo(x - 9, yy + 2, x, yy - 13); c.fill(); c.stroke();
    }
    c.strokeStyle = "rgba(150,220,255,0.7)"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(ex + R * 0.1, ey + R * 0.2); c.lineTo(ex + R * 0.1, R * 0.8); c.stroke();
  }
  if (melt > 0.05) {
    c.fillStyle = S.skin; c.strokeStyle = OUT; c.lineWidth = 5;
    for (const [dx, ph] of [[-0.5, 0], [0.05, 1.3], [0.55, 2.4]] as [number, number][]) {
      const len = melt * R * (0.35 + 0.3 * Math.sin(t * 1.5 + ph) * 0.5 + 0.25);
      c.beginPath(); c.moveTo(dx * R - R * 0.17, R * 1.0); c.lineTo(dx * R - R * 0.1, R * 1.1 + len); c.arc(dx * R, R * 1.1 + len, R * 0.1, Math.PI, 0, true); c.lineTo(dx * R + R * 0.17, R * 1.0); c.closePath(); c.fill(); c.stroke();
    }
  }
}

function drawEye(c: Ctx, S: PersonSpec, F: Face, R: number, ex: number, ey: number, k: number, inner: number, yaw: number, lookX: number, lookY: number, sdx: number, t: number) {
  const ew = R * 0.25 * k * (1 - 0.22 * yaw);
  const eh = R * 0.34 * k;
  const open = Math.max(0, F.eye);
  c.save(); c.translate(ex, ey);
  if (open < 0.12) {
    const happy = F.squint > 0.5 && F.mS > 0.3;
    c.strokeStyle = OUT; c.lineWidth = R * 0.1; c.lineCap = "round";
    c.beginPath(); c.moveTo(-ew, 0); c.quadraticCurveTo(0, happy ? -eh * 1.5 : eh * 0.55, ew, 0); c.stroke();
    c.restore(); return;
  }
  const h = eh * Math.min(open, 1.45);
  const eyePath = () => { c.beginPath(); c.ellipse(0, 0, ew, h, 0, 0, Math.PI * 2); };
  eyePath(); c.fillStyle = "#ffffff"; c.fill();
  c.save(); eyePath(); c.clip();
  const pr = R * 0.118 * F.pup * (open > 1.1 ? 0.95 : 1);
  const px = lookX * ew * 0.5 + yaw * ew * 0.12, py = lookY * h * 0.45;
  c.fillStyle = "#1b1220"; c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(px - sdx * pr * 0.35, py - pr * 0.4, pr * (0.34 + F.tear * 0.22), 0, Math.PI * 2); c.fill();
  if (F.tear > 0.1) { c.fillStyle = `rgba(150,215,255,${0.35 + F.tear * 0.4})`; c.beginPath(); c.ellipse(0, h * (1.05 - F.tear * 0.5), ew * 1.1, h * 0.5, 0, 0, Math.PI * 2); c.fill(); }
  // slanted lids from brow angle (angry: inner low / sad: inner high-outer low)
  const slope = F.bA * h * 0.7;
  const ly = (x: number) => -h - slope * ((x * inner) / ew);
  if (Math.abs(slope) > 0.5) {
    c.fillStyle = S.skin;
    c.beginPath();
    c.moveTo(-ew * 1.3, -h * 2.2); c.lineTo(ew * 1.3, -h * 2.2); c.lineTo(ew * 1.3, ly(ew * 1.3)); c.lineTo(-ew * 1.3, ly(-ew * 1.3));
    c.closePath(); c.fill();
    c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(-ew * 1.3, ly(-ew * 1.3)); c.lineTo(ew * 1.3, ly(ew * 1.3)); c.stroke();
  }
  c.fillStyle = S.skin;
  // lower lid squint
  if (F.squint > 0.05) {
    c.beginPath(); c.moveTo(-ew * 1.3, h * 1.5); c.lineTo(-ew * 1.3, h * (1 - F.squint * 0.65)); c.quadraticCurveTo(0, h * (1 - F.squint * 1.1), ew * 1.3, h * (1 - F.squint * 0.65)); c.lineTo(ew * 1.3, h * 1.5); c.closePath(); c.fill();
  }
  c.restore();
  eyePath(); c.strokeStyle = OUT; c.lineWidth = 4; c.stroke();
  // heavy upper lid line
  c.lineWidth = R * 0.085; c.lineCap = "round";
  c.beginPath(); c.ellipse(0, 0, ew, h, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  c.restore();
}

function drawMouth(c: Ctx, S: PersonSpec, F: Face, R: number, fx: number, yaw: number) {
  const mx = fx * 1.08 + R * 0.04, my = R * 0.56;
  const mw = Math.max(R * 0.07, R * (0.21 + 0.11 * F.mW)) * (1 - 0.22 * yaw);
  const sm = F.mS;
  const yl = my - sm * R * 0.1 + F.smirk * R * 0.045;
  const yr = my - sm * R * 0.1 - F.smirk * R * 0.075;
  const oh = F.mO * R * 0.6;
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = S.lip ?? OUT;
  if (oh < R * 0.04) {
    c.lineWidth = R * 0.075;
    c.beginPath(); c.moveTo(mx - mw, yl); c.quadraticCurveTo(mx, my + sm * R * 0.15 + R * 0.01, mx + mw, yr); c.stroke();
    if (sm > 0.5) { c.lineWidth = 3; c.beginPath(); c.moveTo(mx + mw + 3, yr - 5); c.lineTo(mx + mw + 7, yr + 3); c.stroke(); }
    return;
  }
  const cm = (yl + yr) / 2;
  const topC = cm + sm * R * 0.1 - (F.mW < -0.4 ? R * 0.12 : 0);
  const botC = cm + 2 * oh + sm * R * 0.05;
  const path = () => {
    c.beginPath(); c.moveTo(mx - mw, yl); c.quadraticCurveTo(mx, topC, mx + mw, yr); c.quadraticCurveTo(mx, botC, mx - mw, yl); c.closePath();
  };
  path(); c.fillStyle = "#4d1424"; c.fill();
  c.save(); path(); c.clip();
  if (F.teeth > 0.05) { c.fillStyle = "#fffdf6"; c.fillRect(mx - mw, Math.min(yl, yr) - R * 0.1, mw * 2, (oh * 0.62 + R * 0.12) * Math.min(1, F.teeth + 0.2)); }
  if (F.tongue > 0.05 || oh > R * 0.25) { c.fillStyle = "#ee6f7e"; c.beginPath(); c.ellipse(mx, cm + oh * 1.3, mw * 0.65, oh * 0.55 * Math.max(0.5, F.tongue + 0.3), 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
  path(); c.lineWidth = R * 0.07; c.stroke();
}

/** head-only render for sheets (no body) */
export function drawHeadOnly(c: Ctx, S: PersonSpec, F: Face, x: number, y: number, scale: number, t: number, yaw = 0.5, light: Light = DEF_LIGHT) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  drawHead(c, S, F, HR * (S.headScale ?? 1), yaw, 0, t, { x: 0, y: 0 }, light.dir, false, { x: 0, ground: 0, facing: 1, pose: BASE, face: F, t });
  c.restore();
}
