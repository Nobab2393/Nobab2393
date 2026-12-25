/* eslint-disable @typescript-eslint/no-explicit-any */
import { TAU, clamp, lerp, dk, lt, OUT, hash, FKey, faceAt, ease, LIGHT } from "./core";
import { Ctx } from "./rig";
import { actor, walkCycle, idlePose, villager, WalkStyle } from "./anim";
import { drawGoat } from "./rig";

export const W = 1080, H = 1920, GY = 1380;
export const FONT = '"Hind Siliguri","Noto Sans Bengali","Kalpurush","Nirmala UI","Vrinda","Segoe UI",sans-serif';
export interface Cam { x: number; y: number; z: number; shake: number; }
export const gust = (t: number) => 0.55 + 0.45 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1.2);

export function beginCam(ctx: Ctx, cam: Cam, t: number) {
  const sx = Math.sin(t * 63) * cam.shake, sy = Math.cos(t * 71) * cam.shake;
  ctx.save();
  ctx.translate(540, 1000);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x + sx, -cam.y + sy);
}
/** run `fn` inside a parallax layer: f=1 action layer, <1 far, >1 foreground */
export function layer(ctx: Ctx, cam: Cam, f: number, fn: () => void) {
  ctx.save();
  ctx.translate((cam.x - 540) * (1 - f), (cam.y - 1000) * (1 - f));
  fn();
  ctx.restore();
}
export function poly(ctx: Ctx, pts: number[][], fill: string, stroke = true, lwd = 4) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = OUT; ctx.lineWidth = lwd; ctx.lineJoin = "round"; ctx.stroke(); }
}
export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, lwd = 4, r = 0) {
  ctx.beginPath(); if (r) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
  ctx.fillStyle = fill; ctx.fill();
  if (lwd) { ctx.strokeStyle = OUT; ctx.lineWidth = lwd; ctx.lineJoin = "round"; ctx.stroke(); }
}
export function circ(ctx: Ctx, x: number, y: number, r: number, fill: string, lwd = 4) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
  if (lwd) { ctx.strokeStyle = OUT; ctx.lineWidth = lwd; ctx.stroke(); }
}
/** cel box with one hard shadow side */
export function celBox(ctx: Ctx, x: number, y: number, w: number, h: number, col: string, r = 0) {
  rect(ctx, x, y, w, h, col, 0, r);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.clip();
  ctx.fillStyle = dk(col);
  if (LIGHT.dx > 0) ctx.fillRect(x + w * 0.72, y, w, h); else ctx.fillRect(x - w, y, w * 1.28, h);
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
}

// ---------------- sky ----------------
export function sky(ctx: Ctx, t: number, p: { a: string; b: string; c: string; sun?: [number, number, string] | null; clouds?: number; cloudCol?: string; birds?: boolean; moon?: boolean }) {
  ctx.fillStyle = p.a; ctx.fillRect(-1500, -2500, 4200, 3300);
  ctx.fillStyle = p.b; ctx.fillRect(-1500, 800, 4200, 420);
  ctx.fillStyle = p.c; ctx.fillRect(-1500, 1150, 4200, 400);
  if (p.sun) {
    const [sx, sy, sc] = p.sun;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.05);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(60, -16); ctx.lineTo(270, 0); ctx.lineTo(60, 16); ctx.fill(); }
    ctx.restore();
    circ(ctx, sx, sy, 82, p.moon ? "#e9eef8" : sc, 4);
  }
  const n = p.clouds ?? 4;
  for (let i = 0; i < n; i++) {
    const sp = 9 + hash(i) * 12;
    const x = ((hash(i + 3) * 1700 + t * sp) % 1900) - 400;
    const y = 280 + hash(i + 7) * 420;
    const s = 0.8 + hash(i + 11) * 0.9;
    const col = p.cloudCol ?? "#ffffff";
    ctx.fillStyle = dk(col, 0.86);
    for (const [dx, dy, r] of [[0, 14, 50], [60, 8, 62], [125, 16, 48], [60, 30, 54]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s + 12, r * s, 0, TAU); ctx.fill(); }
    ctx.fillStyle = col;
    for (const [dx, dy, r] of [[0, 14, 50], [60, 0, 62], [125, 14, 48], [60, 20, 40]]) { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); ctx.fill(); }
  }
  if (p.birds) {
    for (let i = 0; i < 4; i++) {
      const x = ((t * (60 + i * 9) + i * 330) % 1700) - 300, y = 330 + i * 60 + Math.sin(t * 1.4 + i) * 20;
      const fl = Math.sin(t * 9 + i * 2) * 11;
      ctx.strokeStyle = "#2a2230"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x - 20, y - fl); ctx.quadraticCurveTo(x - 8, y - 8, x, y); ctx.quadraticCurveTo(x + 8, y - 8, x + 20, y - fl); ctx.stroke();
    }
  }
}
export function hills(ctx: Ctx, base: number, amp: number, col: string, seed: number, x0 = -900, x1 = 2100) {
  ctx.beginPath(); ctx.moveTo(x0, base + 600);
  for (let x = x0; x <= x1; x += 40) ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.0035 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.2);
  ctx.lineTo(x1, base + 600); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = dk(col, 0.88); ctx.fillRect(x0, base + 30, x1 - x0, 600); ctx.restore();
}
export function tree(ctx: Ctx, x: number, y: number, h: number, t: number, seed: number, leaf = "#4f9a4a", wind = 1) {
  const sw = Math.sin(t * 1.3 + seed) * 0.035 * wind + 0.02 * wind;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  poly(ctx, [[-14, 0], [14, 0], [8, -h], [-8, -h]], "#7a5632");
  const blobs = [[0, -h - 30, 70], [-55, -h + 5, 52], [55, -h + 5, 52], [-20, -h - 75, 48], [30, -h - 60, 50]];
  blobs.forEach(([bx, by, r], i) => {
    const ox = Math.sin(t * 2.7 + i + seed) * 4 * wind, oy = Math.cos(t * 2.1 + i * 2) * 3;
    circ(ctx, bx + ox, by + oy, r, leaf, 0);
    ctx.save(); ctx.beginPath(); ctx.arc(bx + ox, by + oy, r, 0, TAU); ctx.clip(); ctx.fillStyle = dk(leaf); ctx.beginPath(); ctx.arc(bx + ox - LIGHT.dx * 22, by + oy - 22, r, 0, TAU); ctx.rect(bx - 200, by - 200, 400, 400); ctx.fill("evenodd"); ctx.restore();
    ctx.beginPath(); ctx.arc(bx + ox, by + oy, r, 0, TAU); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  });
  ctx.restore();
  // contact shadow
  ctx.fillStyle = "rgba(20,16,40,0.25)"; ctx.beginPath(); ctx.ellipse(x + LIGHT.dx * 30, y + 4, 60, 10, 0, 0, TAU); ctx.fill();
  // falling leaves (gravity + wind drift, leaves flutter slowly)
  for (let i = 0; i < 2; i++) {
    const q = ((t * 0.22 + hash(seed + i)) % 1);
    const lx = x + 40 + q * 220 * wind + Math.sin(q * 14 + i) * 22, ly = y - h - 20 + q * (h + 20);
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(q * 10); ctx.fillStyle = leaf; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
}
/** market tent with a flapping tarpaulin (wind blows to +x) */
export function tent(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, c1: string, c2: string, seed: number, wind: number) {
  rect(ctx, x + 6, y - h, 10, h, "#b98a4a", 3); rect(ctx, x + w - 16, y - h, 10, h, "#b98a4a", 3);
  const n = 12;
  const top: number[][] = [], bot: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const fx = i / n;
    const fl = Math.sin(fx * 7 - t * 5 + seed) * 7 * wind * (0.3 + fx);
    top.push([x - 10 + fx * (w + 20), y - h - 36 + fl * 0.6 - Math.sin(fx * Math.PI) * 14]);
    bot.push([x - 14 + fx * (w + 28) + wind * 6, y - h + 22 + fl * 1.5]);
  }
  for (let i = 0; i < n; i++) {
    poly(ctx, [top[i], top[i + 1], bot[i + 1], bot[i]], i % 2 ? c1 : c2, true, 3);
    if (LIGHT.dx < 0 ? i < 3 : i > n - 4) { ctx.fillStyle = "rgba(20,16,40,0.18)"; ctx.beginPath(); ctx.moveTo(top[i][0], top[i][1]); ctx.lineTo(top[i + 1][0], top[i + 1][1]); ctx.lineTo(bot[i + 1][0], bot[i + 1][1]); ctx.lineTo(bot[i][0], bot[i][1]); ctx.fill(); }
  }
  // valance fringe flaps
  for (let i = 0; i < n; i++) {
    const [bx, by] = bot[i];
    const fl = Math.sin(i * 1.3 - t * 6 + seed) * 5 * wind;
    poly(ctx, [[bx, by], [bot[i + 1][0], bot[i + 1][1]], [bot[i + 1][0] + fl * 0.6, bot[i + 1][1] + 20 + fl * 0.3]], i % 2 ? c2 : c1, true, 2.5);
  }
  // swinging bulb on a cord (pendulum)
  const sa = Math.sin(t * 2.2 + seed) * 0.12 * (0.4 + wind);
  ctx.save(); ctx.translate(x + w * 0.5, y - h + 24); ctx.rotate(sa);
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 46); ctx.stroke();
  circ(ctx, 0, 56, 11, "#fff3a0", 3); ctx.restore();
}
export function bunting(ctx: Ctx, x0: number, x1: number, y: number, t: number, wind: number, seed = 0) {
  const cols = ["#ff5a36", "#ffd23f", "#2fbf9b", "#ff6fa0", "#4aa6ff"];
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y);
  for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, y + Math.sin((x - x0) / (x1 - x0) * Math.PI) * 50);
  ctx.stroke();
  for (let x = x0 + 30, i = 0; x < x1; x += 56, i++) {
    const fy = y + Math.sin((x - x0) / (x1 - x0) * Math.PI) * 50;
    const fl = Math.sin(t * 5 + i + seed) * 8 * wind;
    poly(ctx, [[x - 17, fy], [x + 17, fy], [x + fl + 6, fy + 46]], cols[i % cols.length], true, 2.5);
  }
}

// ---------------- extras (living crowd) ----------------
export interface WalkerO { id: string; look?: any; x0: number; dir: number; ground: number; scale: number; t: number; style?: WalkStyle; loop?: number; keys?: FKey[]; phone?: boolean; focus?: { x: number; from: number; to: number; keys: FKey[]; lookX?: number }; hold?: string; seed?: number; speedMul?: number }
/** extras walk with full cycles; their x derived from stride so feet plant */
export function walker(ctx: Ctx, o: WalkerO) {
  const seed = o.seed ?? Math.floor(hash(o.id.length * 7 + (o.id.charCodeAt(o.id.length - 1) || 1)) * 50);
  const look = o.look ?? villager(seed);
  const style = o.style ?? "normal";
  const tt = o.t * (o.speedMul ?? 1) + seed * 0.7;
  const w = walkCycle(tt, style, o.id, seed);
  const loop = o.loop ?? 2100;
  let x = (((o.x0 + o.dir * w.speed * o.scale * (o.speedMul ?? 1) * o.t) % loop) + loop) % loop - 500;
  let pose: any = { ...w.pose, x, ground: o.ground, scale: o.scale, facing: o.dir, yaw: 0.55 };
  let keys = o.keys ?? [[0, "neutral"]];
  if (o.phone) { pose = { ...pose, aR: [0.95, 1.85], handR: "fist", lean: 0.04, headNod: 0.6 }; keys = [[0, "think"]]; }
  const f = o.focus;
  if (f && o.t > f.from && o.t < f.to + 4) {
    // react: head turns toward the event
    keys = f.keys;
    pose.facing = x < f.x ? 1 : -1;
  }
  return actor(ctx, look, pose, { t: o.t, keys, seed });
}
export function standExtra(ctx: Ctx, look: any, x: number, ground: number, scale: number, t: number, keys: FKey[], seed: number, extra: any = {}, facing = 1, mood: "calm" | "tense" = "calm") {
  return actor(ctx, look, { ...idlePose(t, seed, mood), x, ground, scale, facing, yaw: 0.5, ...extra }, { t, keys, seed });
}

// ---------------- props ----------------
export function cup(ctx: Ctx, x: number, y: number, rot: number, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  poly(ctx, [[-16, -22], [16, -22], [12, 12], [-12, 12]], "#fbfbf4", true, 3);
  ctx.fillStyle = "#a6612b"; ctx.fillRect(-14, -22, 28, 7);
  ctx.beginPath(); ctx.arc(19, -6, 9, -1.4, 1.4); ctx.strokeStyle = OUT; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.restore();
}
export function steam(ctx: Ctx, x: number, y: number, t: number, wind: number, n = 3, col = "rgba(255,255,255,0.75)") {
  for (let i = 0; i < n; i++) {
    const q = (t * 0.55 + i / n) % 1;
    const px = x + Math.sin(q * 9 + i * 2) * 8 + q * q * 60 * wind, py = y - q * 90;
    ctx.fillStyle = col.replace(/[\d.]+\)$/, `${0.7 * (1 - q)})`);
    ctx.beginPath(); ctx.arc(px, py, 7 + q * 14, 0, TAU); ctx.fill();
  }
}
export function phone(ctx: Ctx, x: number, y: number, rot: number, t: number, screen: "cam" | "feed" | "calc" | "news" | "off", s = 1, glow = true) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  if (glow && screen !== "off") { ctx.fillStyle = "rgba(160,220,255,0.22)"; ctx.beginPath(); ctx.arc(0, 0, 62 + Math.sin(t * 8) * 3, 0, TAU); ctx.fill(); }
  rect(ctx, -22, -40, 44, 80, "#17151e", 3.5, 8);
  const sc = screen === "calc" ? "#e9f6ee" : screen === "news" ? "#2a4fa8" : screen === "cam" ? "#35323f" : screen === "off" ? "#222" : "#fdfdff";
  rect(ctx, -18, -34, 36, 68, sc, 0, 4);
  if (screen === "feed") { for (let i = 0; i < 4; i++) { const yy = -30 + ((i * 17 + t * 22) % 68); ctx.fillStyle = i % 2 ? "#ff6f91" : "#5ab0ff"; ctx.fillRect(-14, yy, 28, 9); } }
  if (screen === "calc") { ctx.fillStyle = "#333"; ctx.fillRect(-14, -30, 28, 12); for (let i = 0; i < 12; i++) { ctx.fillStyle = "#777"; ctx.fillRect(-14 + (i % 3) * 10, -12 + Math.floor(i / 3) * 11, 8, 8); } }
  if (screen === "news") { ctx.fillStyle = "#ff3b3b"; ctx.fillRect(-18, 10, 36, 10); }
  if (screen === "cam") { circ(ctx, 0, 0, 12, "#7a748c", 2); circ(ctx, 0, 0, 5, "#17151e", 0); }
  ctx.restore();
}
export function fan(ctx: Ctx, x: number, y: number, r: number, ang: number, blur = 0) {
  ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y - 200); ctx.lineTo(x, y); ctx.stroke();
  ctx.save(); ctx.translate(x, y);
  const wob = Math.sin(ang * 0.5) * 0.02;
  ctx.scale(1, 0.22 + wob);
  const nb = 4;
  for (let b = 0; b < nb; b++) {
    for (let g = blur > 0.3 ? 3 : 0; g >= 0; g--) {
      ctx.save(); ctx.rotate(ang + b * TAU / nb - g * 0.16 * blur);
      ctx.globalAlpha = g === 0 ? 1 : 0.18;
      ctx.beginPath(); ctx.ellipse(r * 0.55, 0, r * 0.5, r * 0.14, 0, 0, TAU); ctx.fillStyle = "#a9895a"; ctx.fill(); if (g === 0) { ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke(); }
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1; circ(ctx, 0, 0, r * 0.14, "#4a3a2a", 5);
  ctx.restore();
}
export function spinFan(t: number, t0: number, t1: number, base = 0) { // fan accelerates & decelerates (never instantly frozen)
  const spd = t < t1 ? 9 : 9 * Math.exp(-(t - t1) * 0.9);
  return { ang: base + t * spd, blur: clamp(spd / 9, 0, 1) };
}
export function clock(ctx: Ctx, x: number, y: number, r: number, t: number) {
  circ(ctx, x, y, r, "#fffdf3", 5);
  ctx.strokeStyle = OUT; ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82); ctx.lineTo(x + Math.sin(a) * r * 0.94, y - Math.cos(a) * r * 0.94); ctx.stroke(); }
  const sa = Math.floor(t) * TAU / 60 + ease((t % 1) * 4) * TAU / 60, ma = t * TAU / 600 + 1, ha = t * TAU / 7200 + 2;
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5); ctx.stroke();
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ma) * r * 0.75, y - Math.cos(ma) * r * 0.75); ctx.stroke();
  ctx.strokeStyle = "#d62f3f"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(sa) * r * 0.85, y - Math.cos(sa) * r * 0.85); ctx.stroke();
}
export function chair(ctx: Ctx, x: number, y: number, col: string, tilt = 0, s = 1, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(flip * s, s);
  rect(ctx, -4, -250, 18, 250, dk(col, 0.7), 3.5, 5); // legs
  poly(ctx, [[-70, -150], [-20, -330], [26, -320], [-24, -150]], col, true, 4);
  rect(ctx, -84, -170, 150, 32, col, 4, 10);
  rect(ctx, -70, -140, 12, 140, dk(col, 0.75), 3.5, 4); rect(ctx, 44, -140, 12, 140, dk(col, 0.75), 3.5, 4);
  ctx.restore();
}

// ---------------- particles & FX ----------------
export function sparkText(ctx: Ctx, txt: string, x: number, y: number, size: number, col: string, rot = 0, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha; ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineJoin = "round"; ctx.strokeStyle = OUT; ctx.lineWidth = size * 0.2; ctx.strokeText(txt, 0, 0); ctx.fillStyle = col; ctx.fillText(txt, 0, 0); ctx.restore();
}
export function impactStar(ctx: Ctx, x: number, y: number, r: number, col = "#ffe14a") {
  ctx.save(); ctx.translate(x, y); ctx.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16, rr = i % 2 ? r * 0.55 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
}
export function speedLines(ctx: Ctx, cx: number, cy: number, t: number, a = 0.5) {
  ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 5;
  for (let i = 0; i < 26; i++) { const an = i * TAU / 26 + hash(i + Math.floor(t * 20)) * 0.1; const r0 = 520 + hash(i) * 120, r1 = r0 + 300; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); ctx.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.stroke(); }
  ctx.restore();
}
export function floatEmoji(ctx: Ctx, em: string[], x: number, y: number, t: number, n = 6, size = 56, rise = 380) {
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  for (let i = 0; i < n; i++) {
    const q = (t * 0.45 + i / n) % 1;
    ctx.globalAlpha = Math.sin(q * Math.PI);
    ctx.font = `${size * (0.7 + q * 0.7)}px sans-serif`;
    ctx.fillText(em[i % em.length], x + Math.sin(q * 6 + i * 2) * 60 + (i - n / 2) * 18, y - q * rise);
  }
  ctx.globalAlpha = 1;
}
export function dust(ctx: Ctx, x: number, y: number, q: number, n = 7, col = "rgba(214,184,128,0.8)") {
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI * 1 * (i % 2 ? 1 : 0.9);
    const r = 20 + q * 60;
    ctx.fillStyle = col.replace(/[\d.]+\)$/, `${0.8 * (1 - q)})`);
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * q * 90 * (0.6 + hash(i) * 0.6), y + Math.sin(a) * q * 40 - q * 20, r * (0.4 + hash(i + 4) * 0.5), 0, TAU); ctx.fill();
  }
}
/** analytic bouncing drop: returns y given drop start time & height */
export function fall(t: number, t0: number, y0: number, floor: number, bounce = 0.4, g = 2600) {
  if (t < t0) return { y: y0, v: 0, hit: false };
  let tt = t - t0, y = y0, v = 0, cur = 0;
  const first = Math.sqrt(2 * Math.max(1, floor - y0) / g);
  if (tt < first) return { y: y0 + 0.5 * g * tt * tt, v: g * tt, hit: false };
  tt -= first; v = g * first * bounce;
  for (let i = 0; i < 4; i++) {
    const air = 2 * v / g;
    if (tt < air) return { y: floor - (v * tt - 0.5 * g * tt * tt), v: 0, hit: true };
    tt -= air; v *= bounce;
  }
  void cur; void y;
  return { y: floor, v: 0, hit: true };
}

// ---------------- text ----------------
type Tok = { w: string; key: boolean };
function tokens(text: string): Tok[] {
  const out: Tok[] = []; let key = false;
  for (const part of text.split("*")) { for (const w of part.split(/\s+/).filter(Boolean)) out.push({ w, key }); key = !key; }
  return out;
}
export function subtitle(ctx: Ctx, text: string, y = 1700, size = 56, who?: string) {
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.lineJoin = "round";
  const toks = tokens(text), maxW = 940, sp = ctx.measureText(" ").width;
  const lines: Tok[][] = [[]]; let cw = 0;
  for (const tk of toks) { const mw = ctx.measureText(tk.w).width; if (cw + mw > maxW && lines[lines.length - 1].length) { lines.push([]); cw = 0; } lines[lines.length - 1].push(tk); cw += mw + sp; }
  const lh = size * 1.3, y0 = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, li) => {
    const widths = ln.map((tk) => ctx.measureText(tk.w).width);
    const tw = widths.reduce((a, b) => a + b, 0) + sp * (ln.length - 1);
    let x = 540 - tw / 2;
    ln.forEach((tk, i) => {
      ctx.strokeStyle = "#0e0a14"; ctx.lineWidth = size * 0.22; ctx.strokeText(tk.w, x, y0 + li * lh);
      ctx.fillStyle = tk.key ? "#ffe14a" : who ?? "#ffffff"; ctx.fillText(tk.w, x, y0 + li * lh);
      x += widths[i] + sp;
    });
  });
  ctx.restore();
}
export function banner(ctx: Ctx, text: string, y: number, t: number, t0: number, size = 62, col1 = "#ffe14a", col2 = "#ff2f4f") {
  const k = ease((t - t0) / 0.35);
  if (k <= 0) return;
  ctx.save(); ctx.translate(540, y); const pop = 1 + (1 - k) * 0.4 + Math.sin(Math.min(1, (t - t0) / 0.5) * Math.PI) * 0.04;
  ctx.scale(pop, pop); ctx.globalAlpha = k; ctx.rotate(-0.03);
  ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const w = Math.min(1000, ctx.measureText(text).width + 70);
  ctx.beginPath(); ctx.roundRect(-w / 2, -size * 0.85, w, size * 1.7, 22); ctx.fillStyle = "rgba(20,10,30,0.82)"; ctx.fill(); ctx.strokeStyle = col2; ctx.lineWidth = 7; ctx.stroke();
  ctx.lineJoin = "round"; ctx.strokeStyle = OUT; ctx.lineWidth = size * 0.18; ctx.strokeText(text, 0, 4);
  ctx.fillStyle = col1; ctx.fillText(text, 0, 4); ctx.restore();
}
export function commentBubble(ctx: Ctx, text: string, x: number, y: number, a: number, col: string, s = 1) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = `700 36px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  const w = ctx.measureText(text).width + 90;
  ctx.beginPath(); ctx.roundRect(0, -34, w, 68, 34); ctx.fillStyle = "#fff"; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.stroke();
  circ(ctx, 36, 0, 22, col, 3);
  ctx.fillStyle = OUT; ctx.fillText(text, 70, 2);
  ctx.restore();
}
export function grade(ctx: Ctx, col: string, a: number, vig = 0.28) {
  ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore();
  const g = ctx.createRadialGradient(540, 960, 600, 540, 960, 1250); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(10,5,20,${vig})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

export function tiled(ctx: Ctx, cam: Cam, f: number, P: number, lo: number, hi: number, fn: () => void) {
  layer(ctx, cam, f, () => {
    const c = cam.x * f + 540 * (1 - f);
    const k0 = Math.floor((c - 800 - hi) / P), k1 = Math.ceil((c + 800 - lo) / P);
    for (let k = k0; k <= k1; k++) { ctx.save(); ctx.translate(k * P, 0); fn(); ctx.restore(); }
  });
}
// ---------------- HAAT (cattle market) ----------------
export function haatBack(ctx: Ctx, cam: Cam, t: number, o: { carpet?: boolean; noCarpet?: boolean } = {}) {
  const wind = gust(t);
  layer(ctx, cam, 0, () => sky(ctx, t, { a: "#7fc8ef", b: "#a9dcf3", c: "#d8efe8", sun: [250, 300, "#fff1a0"], clouds: 5, birds: true }));
  tiled(ctx, cam, 0.15, 3000, -900, 2100, () => { hills(ctx, 1080, 120, "#8fbf8a", 1); hills(ctx, 1150, 90, "#6fae6f", 4); });
  tiled(ctx, cam, 0.35, 2520, -300, 2220, () => {
    for (let i = 0; i < 6; i++) tree(ctx, -300 + i * 420, 1230, 150 + hash(i) * 60, t, i, i % 2 ? "#4f9a4a" : "#5fa850", wind);
    ctx.fillStyle = "#d9c38a"; ctx.fillRect(-310, 1225, 2540, 400);
    for (let i = 0; i < 5; i++) { const w = walker(ctx, { id: "far" + i, x0: i * 480, dir: i % 2 ? -1 : 1, ground: 1235, scale: 0.5, t, loop: 2400, seed: 20 + i }); void w; }
  });
  tiled(ctx, cam, 0.6, 2800, -400, 2400, () => {
    for (let i = 0; i < 5; i++) tent(ctx, -380 + i * 560, 1290, 340, 220, t, ["#e8493a", "#2fa88f", "#f0b429", "#4a78d6", "#d95fa0"][i], "#fff6df", i * 2, wind);
    ctx.fillStyle = "#cfa968"; ctx.fillRect(-400, 1285, 2800, 400);
    for (let i = 0; i < 6; i++) {
      const gx = -250 + i * 430;
      drawGoat(ctx, { x: gx, ground: 1320, scale: 0.34, facing: i % 2 ? -1 : 1, t: t + i, walk: 0, moving: 0, chew: 1, ear: Math.sin(t * 2 + i) * 0.2, nod: Math.sin(t * 1.5 + i) * 0.3, tilt: 0, tag: "none", swing: 0, bounce: 0, face: { brow: 0, tilt: 0, eye: 0.8, smile: 0.1, open: 0, wide: 0, blush: 0, sweat: 0, tear: 0, lx: 0, ly: 0, asym: 0, teeth: 0, nose: 0, rage: 0 }, blink: Math.max(0, Math.sin(t * 1.2 + i * 3) - 0.97) * 30 }, FONT);
      rect(ctx, gx - 120, 1290, 12, 60, "#8a6a3a", 3);
    }
  });
  // ground (action layer)
  tiled(ctx, cam, 1, 3000, -1000, 2000, () => {
    ctx.fillStyle = "#d4b06a"; ctx.fillRect(-1000, 1330, 3000, 900);
    ctx.fillStyle = "#c29a55"; ctx.fillRect(-1000, 1330, 3000, 18);
    ctx.fillStyle = "#b98f4c";
    for (let i = 0; i < 25; i++) { const hx = -1000 + i * 120 + hash(i) * 60, hy = 1400 + hash(i + 5) * 380; ctx.beginPath(); ctx.ellipse(hx, hy, 40, 9, 0, 0, TAU); ctx.fill(); }
    // hay bales
    for (const hx of [-120, 1250]) { rect(ctx, hx, 1310, 150, 70, "#e3c35a", 4, 8); ctx.strokeStyle = "#a88a2a"; ctx.lineWidth = 3; for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(hx + k * 30, 1312); ctx.lineTo(hx + k * 30, 1378); ctx.stroke(); } }
    if (o.carpet) { poly(ctx, [[160, 1340], [940, 1340], [1050, 1480], [50, 1480]], "#c4172b", true, 5); poly(ctx, [[220, 1355], [880, 1355], [960, 1440], [140, 1440]], "#e8334a", false); ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 6; ctx.strokeRect(0, 0, 0, 0); }
  });
}
export function haatCrowdMid(ctx: Ctx, cam: Cam, t: number, focus?: { x: number; from: number; to: number; keys: FKey[] }) {
  tiled(ctx, cam, 0.85, 2300, -500, 1800, () => {
    for (let i = 0; i < 7; i++) {
      walker(ctx, { id: "mid" + i, x0: i * 320, dir: i % 3 === 0 ? -1 : 1, ground: 1318 + (i % 2) * 14, scale: 0.78 + (i % 3) * 0.04, t, loop: 2300, seed: 40 + i, phone: i === 3, style: i === 5 ? "strut" : "normal", speedMul: 0.8 + hash(i) * 0.5, focus });
    }
  });
}
export function haatFront(ctx: Ctx, cam: Cam, t: number) {
  const wind = gust(t);
  tiled(ctx, cam, 1.45, 2500, -700, 1800, () => {
    bunting(ctx, -700, 1800, 360, t, wind, 3);
    // passing blurred leaves in foreground
    for (let i = 0; i < 3; i++) { const q = (t * 0.07 + i * 0.33) % 1; ctx.fillStyle = "rgba(60,120,50,0.55)"; ctx.beginPath(); ctx.ellipse(-200 + q * 1700, 300 + hash(i) * 400 + Math.sin(t + i) * 40, 60, 22, t + i, 0, TAU); ctx.fill(); }
  });
}
