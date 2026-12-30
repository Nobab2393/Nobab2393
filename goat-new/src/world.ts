import { Ctx, V2, INK, clamp, lerp, smooth, hash, frac, mix, shade, tint, cel, ell, rr, flat, damped } from "./util";
import { Look, LOOKS, extraLook, drawPerson, faceAt, idlePose, walkPose, withG, ExprKey, Gesture, Pose, Speak, DrawResult } from "./character";
import { drawQuad } from "./goat";
import { audio } from "./audio";

export const W = 1080;
export const H = 1920;
export const FONT = "'Hind Siliguri','Noto Sans Bengali','Nirmala UI','Bangla Sangam MN','Kalpurush','Vrinda','Noto Emoji',sans-serif";

export interface Env {
  c: Ctx;
  g: number; // global time
  t: number; // time in shot
  light: V2; // toward light
  wind: number; // direction -1/1
  castLen: number;
  dim?: number;
}
export const gust = (g: number) => 0.55 + 0.3 * Math.sin(g * 0.7) + 0.15 * Math.sin(g * 2.3 + 1.3);

/* ───────── text ───────── */
export function txt(c: Ctx, s: string, x: number, y: number, size: number, fill: string, o: { w?: number; align?: CanvasTextAlign; stroke?: string; sw?: number; weight?: number } = {}) {
  c.font = `${o.weight ?? 700} ${size}px ${FONT}`;
  c.textAlign = o.align ?? "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  if (o.sw !== 0) {
    c.lineWidth = o.sw ?? size * 0.16;
    c.strokeStyle = o.stroke ?? INK;
    c.strokeText(s, x, y);
  }
  c.fillStyle = fill;
  c.fillText(s, x, y);
}

/* ───────── gestures (coords: forward = +x, y up = negative, origin at ground) ───────── */
const osc = (t: number, f: number, a: number) => Math.sin(t * f) * a;
export const GEST = {
  none: (): Gesture => ({}),
  selfie: (t: number): Gesture => ({ hR: [30 + osc(t, 1.7, 0.6), -94 + osc(t, 2.2, 0.7)], gR: "grip", hL: [-15, -38], tilt: -0.04, lean: -1.2 }),
  phone: (t: number): Gesture => ({ hR: [15, -64 + osc(t, 2, 0.4)], gR: "grip" }),
  phoneUp: (t: number): Gesture => ({ hR: [17, -76 + osc(t, 2, 0.4)], gR: "grip", hL: [-8, -58], headFwd: 1.5 }),
  stop: (t: number): Gesture => ({ hR: [27, -86 + osc(t, 6, 0.3)], gR: "flat", lean: -0.8 }),
  point: (t: number): Gesture => ({ hR: [31, -80 + osc(t, 3, 0.4)], gR: "point" }),
  wave: (t: number): Gesture => ({ hR: [18 + osc(t, 11, 4), -94], gR: "open" }),
  chin: (t: number): Gesture => ({ hR: [6, -75 + osc(t, 2, 0.3)], gR: "point", tilt: 0.05, hL: [-5, -54] }),
  hips: (): Gesture => ({ hL: [-13, -45], hR: [13, -45], gL: "fist", gR: "fist", lean: -0.6 }),
  heart: (t: number): Gesture => ({ hR: [3, -63 + osc(t, 2, 0.3)], gR: "flat" }),
  fear: (t: number): Gesture => ({ hL: [-17 + osc(t, 40, 0.3), -90], hR: [17 + osc(t, 43, 0.3), -90], gL: "flat", gR: "flat", lean: -2 }),
  facepalm: (): Gesture => ({ hR: [3, -92], gR: "open", tilt: 0.06 }),
  rub: (t: number): Gesture => ({ hL: [3 + osc(t, 9, 1.5), -56], hR: [7 - osc(t, 9, 1.5), -56], gL: "open", gR: "open", lean: 1.5 }),
  mouth: (): Gesture => ({ hR: [5, -79], gR: "open" }),
  gasp: (): Gesture => ({ hR: [7, -79], gR: "flat", hL: [-7, -60], lean: -1.5 }),
  carry: (t: number): Gesture => ({ hL: [-7, -47], hR: [12, -46 + osc(t, 3, 0.2)], gL: "grip", gR: "grip", lean: -2.2, crouch: 1.2 }),
  fingerGuns: (t: number): Gesture => ({ hL: [27, -73 + osc(t, 5, 0.6)], hR: [30, -68 + osc(t, 5, 0.6)], gL: "point", gR: "point", lean: -1.5 }),
  sunglassTouch: (): Gesture => ({ hR: [11, -92], gR: "point", lean: 1.5, headFwd: 1 }),
  wipe: (t: number): Gesture => ({ hR: [9 + osc(t, 7, 3), -103], gR: "open" }),
  cup: (t: number): Gesture => ({ hR: [17, -64 + osc(t, 10, 0.25)], gR: "grip" }),
  cross: (): Gesture => ({ hL: [10, -55], hR: [-10, -52], gL: "fist", gR: "fist" }),
  clap: (t: number): Gesture => ({ hL: [6 + osc(t, 14, 3), -64], hR: [12 - osc(t, 14, 3), -64], gL: "flat", gR: "flat" }),
  shrug: (t: number): Gesture => ({ hL: [-20, -56 + osc(t, 3, 1)], hR: [20, -56 + osc(t, 3, 1)], gL: "open", gR: "open", tilt: 0.06 }),
  hold: (t: number): Gesture => ({ hR: [20, -60 + osc(t, 2, 0.3)], gR: "grip" }),
  explain: (t: number): Gesture => ({ hL: [-14, -62 + osc(t, 3.3, 3)], hR: [19, -64 + osc(t, 3.3 + 0.4, 3)], gL: "open", gR: "open" }),
  headHold: (): Gesture => ({ hL: [-4, -93], hR: [4, -93], gL: "open", gR: "open", lean: -1 }),
  type: (t: number): Gesture => ({ hL: [3, -47 + osc(t, 14, 1.2)], hR: [12, -47 + osc(t, 17, 1.2)], gL: "open", gR: "open", lean: 2, headFwd: 1.5 }),
  cover: (): Gesture => ({ hL: [-5, -88], hR: [5, -88], gL: "open", gR: "open", lean: 1.5, tilt: 0.1 }),
};

/* ───────── generic actor helper ───────── */
export interface ActorSpec {
  look: Look | string;
  x: number; y: number; dir?: 1 | -1; s?: number;
  motion?: (t: number) => Pose;
  gesture?: ((t: number) => Gesture) | Gesture;
  face?: ExprKey[];
  speak?: Speak;
  sg?: number;
  extraBlink?: number[];
  lens?: (c: Ctx, ex: number, ey: number) => void;
  seat?: number;
  view?: "front" | "side" | "back";
  alpha?: number;
  noShadow?: boolean;
  lookX?: number;
  steps?: boolean;
}
export function actor(env: Env, a: ActorSpec): DrawResult {
  const look = typeof a.look === "string" ? LOOKS[a.look] : a.look;
  const t = env.g;
  const base = (tt: number) => {
    const p = a.motion ? a.motion(tt) : idlePose(tt, { x: a.x, y: a.y, dir: a.dir ?? 1, s: a.s ?? 5, seed: look.seed, seat: a.seat });
    const gs = typeof a.gesture === "function" ? a.gesture(tt) : a.gesture;
    return withG(p, gs);
  };
  const face = faceAt(a.face ?? [[0, "neutral"]], t);
  if (a.steps !== false && a.motion) {
    const sp = a.motion(t);
    if (sp.step) audio.step(look.id, sp.step);
  }
  if (a.lookX !== undefined) face.lookX = a.lookX;
  // footsteps
  const r = drawPerson(env.c, look, base, {
    g: t, face, speak: a.speak, light: env.light, castLen: env.castLen, sg: a.sg, blinkExtra: a.extraBlink, lens: a.lens, view: a.view, alpha: a.alpha, noShadow: a.noShadow,
  }, t);
  return r;
}

/* ───────── sky / far layers ───────── */
export function skyBands(c: Ctx, top: number, bottom: number, cols: string[]) {
  const n = cols.length;
  const h = (bottom - top) / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = cols[i];
    c.fillRect(0, top + i * h - 1, W, h + 2);
  }
}
export function cloud(c: Ctx, x: number, y: number, s: number, col = "#fff", sh = "#dbe8f5") {
  cel(c, (cc) => {
    ell(cc, x, y, 90 * s, 34 * s);
    ell(cc, x - 55 * s, y + 6 * s, 55 * s, 26 * s);
    ell(cc, x + 60 * s, y + 8 * s, 62 * s, 26 * s);
    ell(cc, x + 10 * s, y - 24 * s, 48 * s, 28 * s);
  }, col, sh, [-0.5, -0.8], 14 * s, 4 * s, false);
}
export function clouds(env: Env, y0: number, n: number, speed: number, col = "#fff", sh = "#dbe8f5") {
  for (let i = 0; i < n; i++) {
    const sp = speed * (0.7 + hash(i) * 0.6);
    const x = ((hash(i * 3.3) * (W + 500) + env.g * sp * env.wind) % (W + 500) + (W + 500)) % (W + 500) - 250;
    cloud(env.c, x, y0 + hash(i * 5.1) * 140, 0.8 + hash(i * 2.2) * 0.7, col, sh);
  }
}
export function sun(c: Ctx, x: number, y: number, r: number, col = "#fff3a8", g = 0) {
  c.fillStyle = "rgba(255,243,168,0.35)";
  c.beginPath();
  c.arc(x, y, r * 1.55 + Math.sin(g * 1.2) * 4, 0, 7);
  c.fill();
  flat(c, (cc) => cc.arc(x, y, r, 0, 7), col, 5);
}
export function birds(env: Env, n: number, y0: number, startle = -1) {
  const c = env.c;
  for (let i = 0; i < n; i++) {
    const sp = 60 + hash(i) * 40;
    let x = ((hash(i * 9.1) * 1400 + env.g * sp * env.wind) % 1400 + 1400) % 1400 - 160;
    let y = y0 + hash(i * 4.7) * 160 + Math.sin(env.g * 0.8 + i) * 14;
    if (startle >= 0 && env.g > startle) {
      const k = env.g - startle;
      y -= k * 160;
      x += k * 80;
    }
    const fl = Math.sin(env.g * (11 + i) + i * 2);
    c.beginPath();
    c.moveTo(x - 22, y + fl * 12);
    c.quadraticCurveTo(x - 10, y - 8 + fl * 8, x, y);
    c.quadraticCurveTo(x + 10, y - 8 + fl * 8, x + 22, y + fl * 12);
    c.lineWidth = 4;
    c.strokeStyle = "#2b2438";
    c.lineCap = "round";
    c.stroke();
  }
}
export function tree(env: Env, x: number, gy: number, s: number, canopy = "#4fb06a", trunk = "#7a5033") {
  const c = env.c;
  const sway = (Math.sin(env.g * 1.3 + x * 0.01) * 5 + 8 * gust(env.g) * env.wind) * s;
  cel(c, (cc) => {
    cc.moveTo(x - 16 * s, gy);
    cc.quadraticCurveTo(x - 8 * s + sway * 0.2, gy - 120 * s, x - 6 * s + sway * 0.4, gy - 220 * s);
    cc.lineTo(x + 8 * s + sway * 0.4, gy - 220 * s);
    cc.quadraticCurveTo(x + 10 * s + sway * 0.2, gy - 120 * s, x + 16 * s, gy);
    cc.closePath();
  }, trunk, shade(trunk, 0.7), [-0.7, -0.7], 8 * s, 4);
  const cx = x + sway;
  const cy = gy - 250 * s;
  for (let i = 0; i < 5; i++) {
    const ox = (hash(x + i) - 0.5) * 120 * s + Math.sin(env.g * 1.7 + i + x) * 4 * s;
    const oy = (hash(x + i * 3) - 0.5) * 60 * s;
    cel(c, (cc) => ell(cc, cx + ox, cy + oy, (62 - i * 3) * s, (50 - i * 2) * s), canopy, shade(canopy, 0.76), [-0.7, -0.7], 14 * s, 4);
  }
  // falling leaves (gravity + wind)
  for (let i = 0; i < 3; i++) {
    const ph = frac(env.g * 0.17 + hash(x + i * 7));
    const lx = cx + (hash(i + x) - 0.5) * 120 * s + env.wind * ph * 160 + Math.sin(ph * 14 + i) * 20;
    const ly = cy + ph * ph * 380 * s + ph * 100;
    c.save();
    c.translate(lx, ly);
    c.rotate(ph * 9 + i);
    flat(c, (cc) => ell(cc, 0, 0, 9, 4), canopy, 2);
    c.restore();
  }
}
/** wind-driven cloth between two points */
export function cloth(env: Env, x1: number, y1: number, x2: number, h: number, col: string, label: string, size = 56, sagY = 0) {
  const c = env.c;
  const n = 14;
  const amp = (6 + 12 * gust(env.g)) * 1;
  const top: V2[] = [];
  const bot: V2[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const wv = Math.sin(env.g * 3 - u * 6 + x1 * 0.01) * amp * Math.sin(u * Math.PI * 0.9 + 0.2);
    const x = lerp(x1, x2, u);
    const y = y1 + u * sagY + Math.sin(u * Math.PI) * 14;
    top.push([x, y + wv * 0.5]);
    bot.push([x + wv * 0.3, y + h + wv]);
  }
  cel(c, (cc) => {
    cc.moveTo(top[0][0], top[0][1]);
    for (const p of top) cc.lineTo(p[0], p[1]);
    for (let i = n; i >= 0; i--) cc.lineTo(bot[i][0], bot[i][1]);
    cc.closePath();
  }, col, shade(col, 0.78), [-0.6, -0.8], 14, 5);
  // label follows the wave centre line
  const mid = Math.floor(n / 2);
  c.save();
  c.translate((top[mid][0] + bot[mid][0]) / 2, (top[mid][1] + bot[mid][1]) / 2 + size * 0.3);
  c.rotate(Math.atan2(top[mid + 1][1] - top[mid - 1][1], top[mid + 1][0] - top[mid - 1][0]));
  txt(c, label, 0, 0, size, "#fff", { sw: 7 });
  c.restore();
}

export function dustMotes(env: Env, n: number, y0: number, y1: number, col = "rgba(240,220,180,0.55)") {
  const c = env.c;
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const sp = 40 + hash(i * 1.7) * 90;
    const x = ((hash(i * 7.7) * (W + 200) + env.g * sp * env.wind * gust(env.g)) % (W + 200) + (W + 200)) % (W + 200) - 100;
    const y = lerp(y0, y1, hash(i * 3.1)) - frac(env.g * 0.2 + hash(i)) * 30;
    c.globalAlpha = 0.25 + 0.4 * hash(i * 9);
    c.beginPath();
    c.arc(x, y, 3 + hash(i * 5) * 6, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}
export function steam(env: Env, x: number, y: number, s = 1, n = 4) {
  const c = env.c;
  for (let i = 0; i < n; i++) {
    const ph = frac(env.g * 0.6 + i / n + hash(x));
    c.globalAlpha = (1 - ph) * 0.6;
    c.fillStyle = "#fff";
    c.beginPath();
    c.arc(x + Math.sin(ph * 9 + i) * 8 * s + env.wind * ph * 14 * s, y - ph * 70 * s, (5 + ph * 12) * s, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
}

/* ───────── props ───────── */
export function phoneProp(c: Ctx, x: number, y: number, rot: number, sc: number, glow: string, screen?: (c: Ctx) => void) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sc, sc);
  flat(c, (cc) => rr(cc, -26, -48, 52, 96, 9), "#1d1a26", 4);
  flat(c, (cc) => rr(cc, -22, -43, 44, 86, 5), glow, 0);
  if (screen) {
    c.save();
    c.beginPath();
    rr(c, -22, -43, 44, 86, 5);
    c.clip();
    screen(c);
    c.restore();
  }
  c.restore();
}
export function cupProp(c: Ctx, x: number, y: number, s: number, col = "#f4f1ea", tea = true) {
  flat(c, (cc) => {
    cc.moveTo(x - 22 * s, y - 28 * s);
    cc.lineTo(x + 22 * s, y - 28 * s);
    cc.lineTo(x + 16 * s, y);
    cc.lineTo(x - 16 * s, y);
    cc.closePath();
  }, col, 4);
  c.beginPath();
  c.arc(x + 24 * s, y - 16 * s, 9 * s, -1.3, 1.3);
  c.lineWidth = 5;
  c.strokeStyle = INK;
  c.stroke();
  if (tea) flat(c, (cc) => ell(cc, x, y - 27 * s, 20 * s, 4 * s), "#b86b2e", 2);
}
export function ceilingFan(env: Env, x: number, y: number, s: number, speed = 1) {
  const c = env.c;
  const ang = env.g * 22 * speed;
  c.fillStyle = INK;
  c.fillRect(x - 3 * s, y - 80 * s, 6 * s, 80 * s);
  const wob = Math.sin(ang * 0.5) * 1.5 * s;
  for (let i = 0; i < 3; i++) {
    const a = ang + (i * Math.PI * 2) / 3;
    const bx = Math.cos(a) * 150 * s;
    const depth = Math.sin(a);
    c.globalAlpha = speed > 0.6 ? 0.55 : 1;
    flat(c, (cc) => {
      cc.moveTo(x, y + wob);
      cc.lineTo(x + bx * 0.5, y + depth * 6 * s - 6 * s);
      cc.lineTo(x + bx, y + depth * 10 * s - 3 * s);
      cc.lineTo(x + bx, y + depth * 10 * s + 6 * s);
      cc.lineTo(x + bx * 0.5, y + depth * 6 * s + 8 * s);
      cc.closePath();
    }, "#e8e2d6", 3);
  }
  c.globalAlpha = 1;
  flat(c, (cc) => ell(cc, x, y + 4 * s, 28 * s, 14 * s), "#6d5a4a", 4);
}
export function wallClock(env: Env, x: number, y: number, r: number) {
  const c = env.c;
  flat(c, (cc) => cc.arc(x, y, r, 0, 7), "#fffdf5", 6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.beginPath();
    c.moveTo(x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82);
    c.lineTo(x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92);
    c.lineWidth = 3;
    c.strokeStyle = INK;
    c.stroke();
  }
  const sec = Math.floor(env.g) + smooth(frac(env.g) * 8) * 0 + Math.min(1, frac(env.g) * 9) * 0.9; // ticking jump
  const hand = (a: number, l: number, w: number, col: string) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l);
    c.lineWidth = w;
    c.strokeStyle = col;
    c.lineCap = "round";
    c.stroke();
  };
  hand((env.g / 3600) * Math.PI * 2 + 2, r * 0.5, 7, INK);
  hand((env.g / 60) * Math.PI * 2 + 4, r * 0.75, 5, INK);
  hand((sec / 60) * Math.PI * 2, r * 0.82, 2.5, "#d63a3a");
}
export function bulb(env: Env, x: number, y: number, len: number, swing = 0, flicker = 0) {
  const c = env.c;
  const a = swing + Math.sin(env.g * 1.4 + x) * 0.03;
  const bx = x + Math.sin(a) * len;
  const by = y + Math.cos(a) * len;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(bx, by);
  c.lineWidth = 3;
  c.strokeStyle = INK;
  c.stroke();
  const on = flicker > 0 && Math.sin(env.g * 47) + Math.sin(env.g * 29) > 1.2 ? 0.4 : 1;
  c.fillStyle = `rgba(255,236,150,${0.3 * on})`;
  c.beginPath();
  c.arc(bx, by + 14, 60, 0, 7);
  c.fill();
  flat(c, (cc) => ell(cc, bx, by + 16, 11, 15), on > 0.5 ? "#fff1a8" : "#bda960", 3);
}
export function ladder(c: Ctx, x: number, y0: number, y1: number, w: number) {
  for (const sx of [-1, 1]) {
    c.fillStyle = "#b77b3f";
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.fillRect(x + sx * w / 2 - 6, y1, 12, y0 - y1);
    c.strokeRect(x + sx * w / 2 - 6, y1, 12, y0 - y1);
  }
  for (let y = y0 - 40; y > y1; y -= 56) {
    c.fillStyle = "#d29a58";
    c.fillRect(x - w / 2, y - 6, w, 12);
    c.strokeRect(x - w / 2, y - 6, w, 12);
  }
}
export function grade(c: Ctx, col: string, a: number) {
  c.save();
  c.globalCompositeOperation = "multiply";
  c.globalAlpha = a;
  c.fillStyle = col;
  c.fillRect(0, 0, W, H);
  c.restore();
}
export function vignette(c: Ctx, a = 0.35) {
  const g = c.createRadialGradient(W / 2, H / 2, 600, W / 2, H / 2, 1300);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(10,5,25,${a})`);
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

/* ───────── crowd extras with reactions ───────── */
export type ExtraMode = "idle" | "awe" | "laugh" | "calc" | "whisper" | "photo" | "gasp" | "bored" | "walk" | "suspect" | "phone" | "shock";
export function extra(env: Env, n: number, x: number, gy: number, s: number, mode: ExtraMode, o: { dir?: 1 | -1; v?: number; at?: number; lookX?: number; lookAt?: number; wrap?: number } = {}) {
  const look = extraLook(n);
  const at = o.at ?? 0;
  const off = hash(n) * 2;
  let face: ExprKey[] = [[0, "neutral"]];
  let gest: ((t: number) => Gesture) | undefined;
  let motion: ((t: number) => Pose) | undefined;
  const dir = o.dir ?? (hash(n * 2.1) > 0.5 ? 1 : -1);
  switch (mode) {
    case "awe": face = [[0, "neutral"], [at + off * 0.3, "awe", 0.8, 0.3]]; gest = GEST.gasp; break;
    case "laugh": face = [[0, "neutral"], [at + off * 0.3, "laugh", 0.8, 0.25]]; gest = (t) => ({ hR: [3, -50 + Math.sin(t * 13 + n) * 2], gR: "open", lean: Math.sin(t * 13 + n) * 0.8 }); break;
    case "calc": face = [[0, "neutral"], [at, "calc", 0.8, 0.5], [at + 3, "suspicious", 0.8, 0.5]]; gest = GEST.chin; break;
    case "whisper": face = [[0, "neutral"], [at, "smirk", 0.7, 0.3]]; gest = GEST.mouth; break;
    case "photo": face = [[0, "neutral"], [at, "awe", 0.5, 0.3]]; gest = (t) => GEST.phoneUp(t + n); break;
    case "gasp": face = [[0, "neutral"], [at, "shock", 0.9, 0.12]]; gest = GEST.gasp; break;
    case "shock": face = [[0, "neutral"], [at, "shock", 1, 0.15]]; gest = GEST.fear; break;
    case "bored": face = [[0, "bored", 0.8, 0.1]]; gest = GEST.cross; break;
    case "suspect": face = [[0, "neutral"], [at, "suspicious", 0.9, 0.5]]; gest = GEST.cross; break;
    case "phone": face = [[0, "neutral"], [at, "calc", 0.5, 0.4], [at + 2, "shock", 0.6, 0.2]]; gest = (t) => GEST.phoneUp(t + n); break;
    case "walk": face = [[0, hash(n) > 0.5 ? "neutral" : "bored", 0.6]]; motion = (tt) => { const wr = o.wrap ?? W + 500; const xx = ((((x + dir * (o.v ?? 120) * tt) + 250) % wr) + wr) % wr - 250; return walkPose(tt, { x: xx, y: gy, dir, s, v: o.v ?? 120 }); }; break;
    default: face = [[0, "neutral"]];
  }
  const dd = dir;
  let lx = o.lookX;
  if (lx === undefined && o.lookAt !== undefined) lx = clamp((o.lookAt - x) / 300, -1, 1) * dd;
  return actor(env, { look, x, y: gy, dir: dd, s, face, gesture: gest, motion, lookX: lx, steps: false });
}

/* ───────── HAAT (cattle market) ───────── */
export function haatBack(env: Env, camX = 0, o: { goats?: boolean; banner?: boolean; startleBirds?: number } = {}) {
  const c = env.c;
  const gy = 1290;
  skyBands(c, -50, 820, ["#79c8ff", "#8fd3ff", "#a7ddff", "#c0e7ff", "#d9f1ff"]);
  sun(c, 190 - camX * 0.02, 230, 70, "#fff3a8", env.g);
  clouds(env, 120, 5, 14);
  birds(env, 5, 330, o.startleBirds ?? -1);
  // far hills + trees
  c.fillStyle = "#8fcf9a";
  c.beginPath();
  c.moveTo(-50, 850);
  c.quadraticCurveTo(250 - camX * 0.05, 700, 540 - camX * 0.05, 820);
  c.quadraticCurveTo(850 - camX * 0.05, 690, 1130, 830);
  c.lineTo(1130, 960);
  c.lineTo(-50, 960);
  c.closePath();
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.stroke();
  for (let i = 0; i < 4; i++) tree(env, 80 + i * 330 - camX * 0.1, 940, 0.42, "#58b873", "#7a5033");
  // ground far
  c.fillStyle = "#d7b27a";
  c.fillRect(0, 940, W, 1000);
  c.fillStyle = "#cba26a";
  c.fillRect(0, 1180, W, 760);
  // stall row (midground-far, 0.3)
  const sx = -camX * 0.3;
  const tarps = ["#e0533c", "#2f7fd0", "#f2b33d", "#3d9a74"];
  for (let i = -1; i < 4; i++) {
    const x = i * 320 + sx + 60;
    const col = tarps[(i + 4) % 4];
    // posts
    c.fillStyle = "#8a5a33";
    c.strokeStyle = INK;
    c.lineWidth = 4;
    c.fillRect(x + 8, 880, 12, 330);
    c.strokeRect(x + 8, 880, 12, 330);
    c.fillRect(x + 250, 880, 12, 330);
    c.strokeRect(x + 250, 880, 12, 330);
    // tarp roof
    const flap = Math.sin(env.g * 2.2 + i) * 4 * gust(env.g);
    cel(c, (cc) => {
      cc.moveTo(x - 20, 920);
      cc.lineTo(x + 40, 840);
      cc.lineTo(x + 240, 840);
      cc.lineTo(x + 300, 920 + flap);
      cc.lineTo(x - 20, 920 + flap * 0.5);
      cc.closePath();
    }, col, shade(col, 0.76), [-0.6, -0.8], 18, 5);
    for (let k = 0; k < 4; k++) {
      c.beginPath();
      c.moveTo(x + 40 + k * 50, 842);
      c.lineTo(x + 20 + k * 80, 920 + flap * 0.8);
      c.lineWidth = 6;
      c.strokeStyle = "rgba(255,255,255,0.55)";
      c.stroke();
    }
    // scalloped valance sways
    for (let k = 0; k < 5; k++) {
      flat(c, (cc) => ell(cc, x - 5 + k * 60, 930 + flap * 0.6 + Math.sin(env.g * 3 + k + i) * 2, 30, 15), "#fff6dc", 3);
    }
    // hay + stall goods
    flat(c, (cc) => rr(cc, x + 30, 1130, 200, 80, 10), "#e2c46f", 4);
    for (let k = 0; k < 8; k++) {
      c.beginPath();
      c.moveTo(x + 46 + k * 24, 1140);
      c.lineTo(x + 60 + k * 24, 1195);
      c.lineWidth = 2;
      c.strokeStyle = "#b5973f";
      c.stroke();
    }
    // tied animals behind the stall
    if (o.goats) {
      const kind = i % 2 === 0 ? "goat" : "cow";
      drawQuad(c, { x: x + 130, y: 1215, s: kind === "cow" ? 3.3 : 3.8, g: env.g, dir: i % 2 ? 1 : -1, kind, mode: "graze", seed: i + 4, light: env.light, body: kind === "cow" ? "#a9733f" : "#e9dfca", startle: 0, castLen: env.castLen });
    }
  }
  // bunting strung across with flags (wind)
  c.beginPath();
  const sag = (u: number) => 80 + Math.sin(u * Math.PI) * 60;
  c.moveTo(0, sag(0) + 340);
  for (let u = 0; u <= 1.001; u += 0.05) c.lineTo(u * W, 340 + sag(u) - 80);
  c.lineWidth = 3;
  c.strokeStyle = INK;
  c.stroke();
  const fcols = ["#e0533c", "#f2b33d", "#2f9a6a", "#2f7fd0", "#d9486b"];
  for (let k = 0; k < 14; k++) {
    const u = (k + 0.5) / 14;
    const px = u * W;
    const py = 340 + sag(u) - 80;
    const fl = Math.sin(env.g * 5 + k * 0.7) * 6 * gust(env.g);
    flat(c, (cc) => {
      cc.moveTo(px - 18, py);
      cc.lineTo(px + 18, py);
      cc.lineTo(px + fl * env.wind + 4, py + 46);
      cc.closePath();
    }, fcols[k % 5], 3);
  }
  if (o.banner !== false) cloth(env, 160 - camX * 0.3, 640, 920 - camX * 0.3, 130, "#d9382c", "কোরবানির পশুর হাট", 60, 0);
}
export function haatFront(env: Env, camX = 0) {
  const c = env.c;
  // rope fence in foreground, 1.0 parallax
  const fx = -camX * 1.0;
  c.strokeStyle = INK;
  for (let i = -1; i < 6; i++) {
    const x = i * 280 + fx;
    c.fillStyle = "#8a5a33";
    c.lineWidth = 4;
    c.fillRect(x - 9, 1720, 18, 200);
    c.strokeRect(x - 9, 1720, 18, 200);
    c.beginPath();
    c.moveTo(x, 1745);
    c.quadraticCurveTo(x + 140, 1790 + Math.sin(env.g * 2 + i) * 4, x + 280, 1745);
    c.lineWidth = 5;
    c.strokeStyle = "#d9c9a0";
    c.stroke();
    c.strokeStyle = INK;
  }
  // flying leaves/paper (wind)
  for (let i = 0; i < 6; i++) {
    const ph = frac(env.g * 0.12 + hash(i * 3.3));
    const x = (ph * (W + 300) - 150) * (env.wind > 0 ? 1 : -1) + (env.wind > 0 ? 0 : W);
    const y = 1450 + Math.sin(ph * 12 + i) * 120 + hash(i) * 200;
    c.save();
    c.translate(x, y);
    c.rotate(ph * 20 + i);
    flat(c, (cc) => ell(cc, 0, 0, 14, 6), i % 2 ? "#5fb86a" : "#e8d49a", 2);
    c.restore();
  }
}
