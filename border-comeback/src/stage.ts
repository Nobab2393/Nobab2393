import { Ctx, clamp, lerp, hash, kf, frac, sstep } from "./util";
import { CS, Design, Env, Arm, drawChar, makeCS } from "./rig";
import { Emo, EmoKey, emoAt, applyMouth } from "./face";
import { mouthOf } from "./script";
import { blinkAmt } from "./util";

export type P2 = [number, number];
export interface Actor { key: string; d: Design; cs: CS; z: number }
export interface SS {
  actors: Actor[]; env: Env; camX: number; zoom: number; focus: P2; shake: number;
  // scene specific payload
  data: Record<string, number>;
}
export const W = 540, H = 960;
export let FONT = '"Hind Siliguri","Noto Sans Bengali","Kalpurush","Nirmala UI","Bangla MN",sans-serif';
export function setFont(f: string) { FONT = f; }

export const mod = (a: number, n: number) => ((a % n) + n) % n;

/** face acting + blink + lip-sync for one character on one frame */
export function act(track: EmoKey[], t: number, seed: number, who?: string, extraBlinks: number[] = [], gaze?: [number, number], gain = 1) {
  let emo: Emo = emoAt(track, t);
  if (gaze) emo = { ...emo, gx: gaze[0], gy: gaze[1] };
  const v = who ? mouthOf(t, who) : null;
  emo = applyMouth(emo, v, gain);
  return { emo, blink: blinkAmt(t, seed, extraBlinks) };
}

/** keyframed 2D point */
export function kp(t: number, keys: [number, number, number][], ease?: (k: number) => number): P2 {
  return [kf(t, keys.map((k) => [k[0], k[1]] as [number, number]), ease), kf(t, keys.map((k) => [k[0], k[2]] as [number, number]), ease)];
}

/** blend an FK arm toward an IK hand target (torso frame). w=0 -> FK, w=1 -> target */
export function armTo(fk: Arm, side: "N" | "F", tgt: P2, w: number): Arm {
  if (w <= 0.001) return fk;
  let hx: number, hy: number;
  const sx = side === "N" ? 15.2 : -16.8, sy = -53;
  if ("a" in fk) {
    const ex = sx + Math.sin(fk.a) * 34, ey = sy + Math.cos(fk.a) * 34, b = fk.a + fk.b;
    hx = ex + Math.sin(b) * 32; hy = ey + Math.cos(b) * 32;
  } else { hx = fk.x; hy = fk.y; }
  return { x: lerp(hx, tgt[0], w), y: lerp(hy, tgt[1], w) };
}

export function mixPose(a: Partial<CS>, b: Partial<CS>, k: number): Partial<CS> {
  const o: Record<string, unknown> = {};
  const A = a as Record<string, unknown>, B = b as Record<string, unknown>;
  for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const va = A[key], vb = B[key];
    if (va === undefined) { o[key] = vb; continue; }
    if (vb === undefined) { o[key] = va; continue; }
    if (typeof va === "number" && typeof vb === "number") o[key] = lerp(va, vb, k);
    else if (Array.isArray(va) && Array.isArray(vb)) o[key] = (va as number[]).map((x, i) => lerp(x, (vb as number[])[i], k));
    else if (typeof va === "object" && typeof vb === "object" && va && vb) {
      const oa = va as Record<string, number>, ob = vb as Record<string, number>;
      if (("a" in oa) === ("a" in ob) && ("x" in oa) === ("x" in ob)) { const r: Record<string, number> = {}; for (const kk of Object.keys(oa)) r[kk] = lerp(oa[kk], ob[kk], k); o[key] = r; }
      else o[key] = k < 0.5 ? va : vb;
    } else o[key] = k < 0.5 ? va : vb;
  }
  return o as Partial<CS>;
}

export function drawActors(ctx: Ctx, ss: SS, prev: SS, filter?: (a: Actor) => boolean) {
  const list = [...ss.actors].sort((a, b) => a.z - b.z);
  for (const a of list) {
    if (filter && !filter(a)) continue;
    const p = prev.actors.find((q) => q.key === a.key);
    drawChar(ctx, a.d, a.cs, ss.env, p?.cs);
  }
}
export { makeCS };

/* ---------------- shared world drawing helpers ---------------- */
export function cloud(ctx: Ctx, x: number, y: number, s: number, col: string, sh: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.arc(34, -8, 32, 0, 7); ctx.arc(70, 2, 24, 0, 7); ctx.rect(0, 0, 70, 26); ctx.fill();
  ctx.fillStyle = sh; ctx.beginPath(); ctx.rect(-26, 12, 120, 14); ctx.fill();
  ctx.restore();
}
export function bird(ctx: Ctx, x: number, y: number, t: number, s = 1, col = "#2a2236") {
  const f = Math.sin(t * 14 + x * 0.1);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(-12, -5 * f); ctx.quadraticCurveTo(-6, -9 * f - 2, 0, 0); ctx.quadraticCurveTo(6, -9 * f - 2, 12, -5 * f); ctx.stroke();
  ctx.restore();
}
export function tree(ctx: Ctx, x: number, y: number, s: number, t: number, wind: number, seed: number, trunk: string, leaf: string, leafSh: string) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sway = Math.sin(t * 1.4 + seed) * 3 + wind * (4 + Math.sin(t * 0.7 + seed * 2) * 2);
  ctx.fillStyle = trunk; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-5, -90); ctx.lineTo(5 + sway * 0.3, -90); ctx.lineTo(9, 0); ctx.fill();
  const blobs: [number, number, number][] = [[-30, -110, 34], [26, -118, 36], [0, -146, 40], [-6, -100, 38]];
  blobs.forEach(([bx, by, r], i) => {
    const o = sway * (0.6 + i * 0.25) + Math.sin(t * 2.2 + i + seed) * 1.5;
    ctx.fillStyle = leafSh; ctx.beginPath(); ctx.arc(bx + o + 6, by + 6, r, 0, 7); ctx.fill();
  });
  blobs.forEach(([bx, by, r], i) => {
    const o = sway * (0.6 + i * 0.25) + Math.sin(t * 2.2 + i + seed) * 1.5;
    ctx.fillStyle = leaf; ctx.beginPath(); ctx.arc(bx + o, by, r, 0, 7); ctx.fill();
  });
  ctx.restore();
}
export function wheel(ctx: Ctx, x: number, y: number, r: number, ang: number, tire = "#2a2430", rim = "#cfd6e0") {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = tire; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, 7); ctx.fill();
  ctx.rotate(ang); ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(r * 0.6, 0); ctx.stroke(); }
  ctx.restore();
}
export function ceilingFan(ctx: Ctx, x: number, y: number, t: number, speed = 9) {
  const wob = Math.sin(t * 3) * 0.02;
  ctx.save(); ctx.translate(x, y); ctx.rotate(wob);
  ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, 0); ctx.stroke();
  const a = t * speed;
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    ctx.save(); ctx.scale(1, 0.18); ctx.rotate(ang);
    ctx.fillStyle = i === 0 ? "#e8e2d2" : "#f3eee0"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.roundRect(8, -9, 84, 18, 9); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.fillStyle = "#b8b0a0"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 12, 6, 0, 0, 7); ctx.fill(); ctx.stroke();
  // blur ring
  ctx.strokeStyle = "rgba(255,255,255,.15)"; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(0, 0, 70, 12, 0, 0, 7); ctx.stroke();
  ctx.restore();
}

export function dust(ctx: Ctx, x: number, y: number, age: number, seed: number, n = 7, col = "rgba(235,225,200,", size = 1) {
  if (age < 0 || age > 0.8) return;
  const k = age / 0.8;
  for (let i = 0; i < n; i++) {
    const a = hash(seed + i) * Math.PI + Math.PI; // upward fan
    const sp = (30 + hash(seed + i * 3) * 50) * size;
    const px = x + Math.cos(a) * sp * k * 1.5, py = y + Math.sin(a) * sp * k * 0.7 - k * 10;
    ctx.fillStyle = col + (0.75 * (1 - k)) + ")"; ctx.strokeStyle = "rgba(60,40,30," + 0.35 * (1 - k) + ")"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, (8 + hash(seed + i * 7) * 8) * (0.5 + k) * size, 0, 7); ctx.fill(); ctx.stroke();
  }
}
export function impact(ctx: Ctx, x: number, y: number, age: number, size = 1) {
  if (age < 0 || age > 0.35) return;
  const k = age / 0.35, r = (30 + 70 * Math.sqrt(k)) * size;
  ctx.save(); ctx.translate(x, y); ctx.rotate(age * 2);
  ctx.globalAlpha = 1 - k * k;
  ctx.fillStyle = "#fff6a8"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath();
  for (let i = 0; i < 16; i++) { const rr = i % 2 ? r * 0.5 : r; const a = (i / 16) * Math.PI * 2; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ff5a3c"; ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, 7); ctx.fill();
  ctx.restore();
}
export function speedLines(ctx: Ctx, t: number, dir: number, a = 0.5) {
  ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const y = 120 + hash(i) * 700, ph = frac(t * (3 + hash(i + 9) * 2) + hash(i + 3));
    const x = dir > 0 ? W + 50 - ph * (W + 300) : -50 + ph * (W + 300), l = 60 + hash(i + 5) * 90;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * l, y); ctx.stroke();
  }
  ctx.restore();
}
export function popText(ctx: Ctx, text: string, x: number, y: number, size: number, fill: string, stroke = "#1d1530", sw = 8) {
  ctx.save(); ctx.font = `800 ${size}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineJoin = "round"; ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y); ctx.restore();
}
export function bubble(ctx: Ctx, text: string, x: number, y: number, tailX: number, tailY: number, k = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sstep(k) * 1.0 + 0.001, sstep(k) + 0.001);
  ctx.font = `800 26px ${FONT}`; const w = ctx.measureText(text).width + 34;
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1d1530"; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-w / 2, -26, w, 52, 22); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10 + (tailX - x) * 0.1, 24); ctx.lineTo(tailX - x, tailY - y); ctx.lineTo(12 + (tailX - x) * 0.1, 24); ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.fillRect(-10 + (tailX - x) * 0.1, 21, 22, 6);
  ctx.fillStyle = "#1d1530"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, 0, 2);
  ctx.restore();
}
export const clampv = clamp;
