// @ts-nocheck
/* eslint-disable */
import { clamp, lerp, sstep, rng, TAU } from "./util";

export const E0: Record<string, number> = {
  bL: 0, bR: 0, aL: 0, aR: 0, oL: 1, oR: 1, pup: 1, lx: 0, ly: 0,
  sm: 0.12, op: 0, mw: 1, teeth: 0, rnd: 0, tongue: 0, ch: 0, bl: 0, pale: 0, red: 0,
  tear: 0, sweat: 0, nose: 0, vein: 0, smk: 0, jaw: 0, stars: 0,
};
const P: Record<string, Record<string, number>> = {
  neutral: {},
  happy: { bL: 0.35, bR: 0.3, oL: 0.85, oR: 0.85, sm: 0.75, ch: 0.7, op: 0.12 },
  warm: { bL: 0.3, bR: 0.2, oL: 0.8, oR: 0.8, sm: 0.6, ch: 0.5, bl: 0.35, ly: 0.1 },
  grin: { bL: 0.5, bR: 0.45, oL: 0.75, oR: 0.75, sm: 1, op: 0.3, teeth: 1, ch: 1 },
  laugh: { bL: 0.5, bR: 0.5, oL: 0.12, oR: 0.12, sm: 1, op: 0.85, teeth: 1, tongue: 1, ch: 1, bl: 0.3 },
  sad: { bL: 0.1, bR: 0.1, aL: -0.9, aR: -0.9, oL: 0.65, oR: 0.65, sm: -0.7, ly: 0.6, tear: 0.5 },
  cry: { bL: 0.1, bR: 0.1, aL: -1.1, aR: -1.1, oL: 0.3, oR: 0.3, sm: -0.9, op: 0.5, tear: 1, ly: 0.5, mw: 1.1 },
  angry: { bL: -0.5, bR: -0.5, aL: 1, aR: 1, oL: 0.72, oR: 0.72, sm: -0.5, teeth: 1, op: 0.12, red: 0.45, nose: 0.5, pup: 0.9 },
  rage: { bL: -0.7, bR: -0.7, aL: 1.3, aR: 1.3, oL: 0.62, oR: 0.62, sm: -0.6, op: 0.9, teeth: 1, red: 0.95, vein: 1, nose: 1, pup: 0.7, mw: 1.2 },
  fear: { bL: 0.9, bR: 0.9, aL: -0.7, aR: -0.7, oL: 1.25, oR: 1.25, pup: 0.55, sm: -0.4, op: 0.3, pale: 0.8, sweat: 1, mw: 0.8 },
  shock: { bL: 1, bR: 1, oL: 1.3, oR: 1.3, pup: 0.55, op: 0.8, sm: -0.1, rnd: 0.4, pale: 0.4 },
  disgust: { bL: -0.2, bR: -0.1, aL: 0.5, aR: 0.4, oL: 0.5, oR: 0.5, sm: -0.8, nose: 1, op: 0.2, teeth: 0.4 },
  smirk: { bL: 0.5, bR: -0.1, aR: 0.3, oL: 0.75, oR: 0.7, sm: 0.5, smk: 1, lx: 0.6, ch: 0.3 },
  shame: { bL: 0.2, bR: 0.2, aL: -0.6, aR: -0.6, oL: 0.6, oR: 0.6, ly: 0.9, lx: -0.5, sm: -0.2, bl: 1 },
  think: { bL: 0.6, bR: -0.2, aR: 0.2, oL: 0.8, oR: 0.65, lx: 0.5, ly: -0.8, sm: -0.05, mw: 0.7 },
  determined: { bL: -0.3, bR: -0.3, aL: 0.8, aR: 0.8, oL: 0.8, oR: 0.8, sm: -0.15 },
  pain: { bL: -0.2, bR: -0.2, aL: -0.5, aR: -0.5, oL: 0.15, oR: 0.15, sm: -0.7, op: 0.5, teeth: 1, sweat: 0.6, mw: 1.1 },
  sleepy: { bL: -0.1, bR: -0.1, oL: 0.4, oR: 0.4, sm: 0 },
  suspicious: { bL: 0.5, bR: -0.3, aR: 0.7, oL: 0.65, oR: 0.55, lx: 0.8, sm: 0.1, smk: 0.5 },
  cunning: { bL: -0.1, bR: -0.1, aL: 0.8, aR: 0.8, oL: 0.6, oR: 0.6, sm: 0.9, teeth: 1, op: 0.2, ch: 0.5, smk: 0.6 },
  chew: { bL: 0.25, bR: 0.2, oL: 0.9, oR: 0.9, sm: 0.35, ch: 0.4 },
  dazed: { bL: 0.3, bR: -0.2, oL: 0.55, oR: 0.8, sm: -0.3, op: 0.3, rnd: 0.3, lx: 0.5, ly: 0.2, pale: 0.2, stars: 1 },
  calm: { bL: 0.05, bR: 0.1, oL: 0.55, oR: 0.55, sm: 0.04, ly: -0.1 },
  embarrassed: { bL: 0.5, bR: 0.3, aL: -0.4, aR: -0.4, oL: 0.35, oR: 0.35, sm: 0.9, teeth: 1, op: 0.4, bl: 1, ch: 1, sweat: 0.5 },
  blush: { bL: 0.4, bR: 0.35, aL: -0.3, aR: -0.3, oL: 0.9, oR: 0.9, sm: 0.1, bl: 1, ly: 0.4, lx: 0.4, op: 0.2, rnd: 0.3 },
  snarl: { bL: -0.6, bR: -0.6, aL: 1.1, aR: 1.1, oL: 0.6, oR: 0.6, sm: -0.4, teeth: 1, op: 0.25, red: 0.6, nose: 0.8, mw: 1.15 },
  pleading: { bL: 0.3, bR: 0.3, aL: -1.2, aR: -1.2, oL: 1.05, oR: 1.05, sm: -0.4, op: 0.15, tear: 0.4, pup: 1.2 },
  deadpan: { bL: -0.2, bR: -0.2, oL: 0.5, oR: 0.5, sm: -0.02, ly: 0.05 },
};
export const EXPR_NAMES = ["neutral", "happy", "grin", "laugh", "sad", "cry", "angry", "rage", "fear", "shock", "disgust", "smirk", "shame", "think", "determined", "pain", "sleepy", "suspicious", "cunning", "dazed", "calm", "embarrassed", "blush", "deadpan"];

const cacheV: Record<string, Record<string, number>> = {};
export function vec(name: string, k = 1) {
  const key = name + "|" + k;
  if (cacheV[key]) return cacheV[key];
  const p = P[name] || {};
  const o: Record<string, number> = {};
  for (const n in E0) {
    const b = E0[n];
    const v = p[n] !== undefined ? p[n] : b;
    o[n] = b + (v - b) * k;
  }
  o.oL = Math.max(0, o.oL); o.oR = Math.max(0, o.oR);
  return (cacheV[key] = o);
}
export function mixVec(a, b, w) {
  const o: any = {};
  for (const n in a) o[n] = a[n] + (b[n] - a[n]) * w;
  return o;
}
/** track: [[t, name, k?, transition?], ...] sorted */
export function exprAt(track: any[], t: number) {
  if (!track || !track.length) return vec("neutral");
  let i = 0;
  for (let j = 0; j < track.length; j++) if (track[j][0] <= t) i = j;
  const key = track[i];
  const cur = vec(key[1], key[2] ?? 1);
  if (i === 0) return cur;
  const prev = vec(track[i - 1][1], track[i - 1][2] ?? 1);
  const tr = key[3] ?? 0.3;
  return mixVec(prev, cur, sstep((t - key[0]) / tr));
}

// ---------- blink ----------
const blinkCache: Record<number, number[]> = {};
function blinkTimes(seed: number) {
  if (blinkCache[seed]) return blinkCache[seed];
  const r = rng(seed * 977 + 13);
  const a: number[] = [];
  let t = 0.4 + r() * 1.5;
  while (t < 90) {
    a.push(t);
    t += 2 + r() * 2; // blink every 2-4 s
  }
  return (blinkCache[seed] = a);
}
export function blinkAt(t: number, seed: number, extra: number[] = []) {
  const all = blinkTimes(seed);
  let c = 0;
  const f = (b: number) => {
    const p = (t - b) / 0.14;
    if (p < 0 || p > 1) return 0;
    return p < 0.35 ? p / 0.35 : p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45;
  };
  for (const b of all) {
    if (b > t + 0.2) break;
    c = Math.max(c, f(b));
  }
  for (const b of extra) c = Math.max(c, f(b));
  return c;
}

// ---------- visemes (Bangla text -> mouth shapes) ----------
const AA = { o: 0.95, w: 1.08, r: 0 };
const OO = { o: 0.55, w: 0.6, r: 1 };
const EE = { o: 0.32, w: 1.35, r: 0 };
const MM = { o: 0, w: 0.9, r: 0 };
const CC = { o: 0.26, w: 0.95, r: 0 };
const SP = { o: 0.04, w: 0.95, r: 0 };
const PA = { o: 0, w: 0.95, r: 0 };
function vis(ch: string) {
  if ("আাঅঅ্যা".includes(ch) && ch !== "্") return AA;
  if ("ওোউুঊূঔৌ".includes(ch)) return OO;
  if ("ইিঈীএেঐৈ".includes(ch)) return EE;
  if ("মবপভ".includes(ch)) return MM;
  if (ch === " ") return SP;
  if ("।,?!…—\"“”".includes(ch)) return PA;
  if ("্ংঃঁ়".includes(ch)) return null;
  return CC;
}
const lineCache = new Map<string, any[]>();
function tokens(text: string) {
  let a = lineCache.get(text);
  if (a) return a;
  a = [];
  for (const ch of Array.from(text)) {
    const v = vis(ch);
    if (!v) continue;
    if (v === PA) {
      a.push({ v: PA, w: 2.2 });
      continue;
    }
    a.push({ v, w: v === SP ? 0.7 : v === CC ? 0.8 : 1.15 });
  }
  lineCache.set(text, a);
  return a;
}
export function visemeAt(line: any, t: number) {
  if (t < line.t0 || t > line.t1) return null;
  const tk = tokens(line.text);
  if (!tk.length) return null;
  let total = 0;
  for (const k of tk) total += k.w;
  let p = ((t - line.t0) / (line.t1 - line.t0)) * total;
  let i = 0;
  while (i < tk.length - 1 && p > tk[i].w) {
    p -= tk[i].w;
    i++;
  }
  const f = sstep(p / tk[i].w);
  const a = tk[i].v, b = (tk[i + 1] || tk[i]).v;
  // approach next shape late in token
  const g = Math.max(0, (f - 0.45) / 0.55);
  const amp = line.amp ?? 1;
  return { o: lerp(a.o, b.o, g) * amp, w: lerp(a.w, b.w, g), r: lerp(a.r, b.r, g) };
}

// ---------- face drawing ----------
const OL = "#1d1a24";
function eye(ctx, look, e, ex, ey, cs, open, ang, ch, inner, lx, ly, pup, blink, tear, t, wideRy) {
  const rx = 19 * (look.eyeS || 1.1), ry = 23 * (look.eyeS || 1.1) * Math.max(1, wideRy);
  open = Math.max(0, open * (1 - blink));
  if (open < 0.12) { // closed eye: clean curved line (blink / squeezed shut / happy arc)
    ctx.save(); ctx.translate(ex, ey); ctx.scale(cs, 1);
    ctx.strokeStyle = OL; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath();
    if (ch > 0.6) { ctx.moveTo(-rx, 7); ctx.quadraticCurveTo(0, -14, rx, 7); }
    else { ctx.moveTo(-rx, -1 - ang * 4 * inner * -1); ctx.quadraticCurveTo(0, 12, rx, -1 + ang * 4 * inner * -1); }
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(ex, ey);
  ctx.scale(cs, 1);
  // eye white
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  ctx.clip();
  ctx.fillStyle = "#fff";
  ctx.fillRect(-rx - 2, -ry - 2, rx * 2 + 4, ry * 2 + 4);
  // pupil
  const px = lx * 6, py = ly * 8;
  ctx.fillStyle = look.iris || "#2a1a14";
  ctx.beginPath();
  ctx.arc(px, py, 12 * pup * (look.eyeS || 1.1), 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(px - 3.5, py - 4, 3.6 * (0.5 + 0.5 * Math.min(1, open + 0.3)), 0, TAU);
  ctx.fill();
  if (tear > 0.05) {
    ctx.fillStyle = "rgba(120,200,255,0.75)";
    ctx.beginPath();
    ctx.ellipse(0, ry - 3, rx, 5 + tear * 9, 0, 0, TAU);
    ctx.fill();
  }
  // upper lid
  const yl = -ry + Math.min(1, 1 - Math.min(open, 1)) * (2 * ry + 2) + 0;
  if (open < 0.98) {
    const slant = ang * 7 * (inner > 0 ? 1 : 1);
    const yo = yl - slant, yi = yl + slant;
    const xo = -inner * (rx + 3), xi = inner * (rx + 3);
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.moveTo(xo, -ry - 6);
    ctx.lineTo(xo, yo);
    ctx.quadraticCurveTo(0, (yo + yi) / 2 + 6 * (1 - open), xi, yi);
    ctx.lineTo(xi, -ry - 6);
    ctx.closePath();
    ctx.fill();
  } else if (ang !== 0) {
    const slant = ang * 7;
    const yo = -ry + 2 - slant * 0.6, yi = -ry + 2 + slant * 1.4;
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.moveTo(-inner * (rx + 3), -ry - 6);
    ctx.lineTo(-inner * (rx + 3), yo);
    ctx.lineTo(inner * (rx + 3), Math.max(yi, -ry));
    ctx.lineTo(inner * (rx + 3), -ry - 6);
    ctx.closePath();
    ctx.fill();
  }
  // lower lid (cheek lift)
  if (ch > 0.05) {
    const yb = ry - ch * ry * 0.7;
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.moveTo(-rx - 3, ry + 4);
    ctx.lineTo(-rx - 3, yb + 4);
    ctx.quadraticCurveTo(0, yb - 7 * ch, rx + 3, yb + 4);
    ctx.lineTo(rx + 3, ry + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OL;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-rx - 3, yb + 4);
    ctx.quadraticCurveTo(0, yb - 7 * ch, rx + 3, yb + 4);
    ctx.stroke();
  }
  ctx.restore();
  // outline of eye
  ctx.strokeStyle = OL;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  if (open >= 0.1) ctx.stroke();
  // lid line
  if (open < 0.98 || ang !== 0) {
    const slant = ang * 7;
    const yo = (open < 0.98 ? yl : -ry + 2) - slant, yi = (open < 0.98 ? yl : -ry + 2) + slant * (open < 0.98 ? 1 : 1.4);
    ctx.lineWidth = open < 0.1 ? 6 : 5.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-inner * (rx + 1), clamp(yo, -ry, ry));
    ctx.quadraticCurveTo(0, clamp((yo + yi) / 2 + 6 * (1 - open), -ry, ry + 7), inner * (rx + 1), clamp(yi, -ry, ry));
    ctx.stroke();
  }
  // lashes ("^" happy eyes)
  if (open < 0.2 && ch > 0.6) {
    ctx.strokeStyle = OL;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(-rx, 6);
    ctx.quadraticCurveTo(0, -12, rx, 6);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFace(ctx, look, E, m, blink, turn, t, view, extra = {}) {
  const R = 72;
  const th = turn * 1.45;
  const visible = (a) => Math.cos(a);
  const sx = 0.42;
  // eyes
  const ey = -1 + (E.ly || 0) * 0;
  const eyeA = [th - sx, th + sx];
  const open = [E.oL, E.oR];
  const ang = [E.aL, E.aR];
  const bro = [E.bL, E.bR];
  const wide = [E.oL, E.oR];
  for (let i = 0; i < 2; i++) {
    const a = eyeA[i];
    const c = visible(a);
    if (c < 0.12) continue;
    const ex = R * 0.97 * Math.sin(a);
    const inner = i === 0 ? 1 : -1; // direction toward nose bridge (in unscaled eye space)
    eye(ctx, look, E, ex, ey, Math.max(0.28, c), open[i], ang[i], E.ch, inner, E.lx, E.ly, E.pup, blink, E.tear, t, wide[i] > 1 ? wide[i] : 1);
    // brow
    const bw = 21 * Math.max(0.3, c);
    const by = ey - 42 * (look.eyeS || 1.1) - bro[i] * 15 - (open[i] > 1 ? (open[i] - 1) * 14 : 0) + (blink > 0.5 ? 2 : 0);
    const inY = by + ang[i] * 11, outY = by - ang[i] * 8;
    ctx.strokeStyle = look.hair === "none" ? look.brow || "#2a1a14" : look.brow || look.hair;
    ctx.lineWidth = look.browW || 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ex - inner * bw, outY);
    ctx.quadraticCurveTo(ex, Math.min(inY, outY) - 5 + (ang[i] < -0.2 ? 5 : 0), ex + inner * bw, inY);
    ctx.stroke();
    // forehead worry lines
    if (E.aL + E.aR < -1 && i === 0 && c > 0.5) {
      ctx.strokeStyle = look.skinSh;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, by - 20); ctx.quadraticCurveTo(0, by - 25, 14, by - 20);
      ctx.stroke();
    }
  }
  // glasses
  if (look.glasses) {
    ctx.strokeStyle = OL; ctx.lineWidth = 5;
    for (let i = 0; i < 2; i++) {
      const a = eyeA[i]; const c = visible(a); if (c < 0.12) continue;
      ctx.beginPath(); ctx.ellipse(R * 0.97 * Math.sin(a), ey, 25 * Math.max(0.3, c), 25, 0, 0, TAU); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(R * 0.97 * Math.sin(eyeA[0]) + 22 * Math.max(0.3, visible(eyeA[0])), ey - 2); ctx.lineTo(R * 0.97 * Math.sin(eyeA[1]) - 22 * Math.max(0.3, visible(eyeA[1])), ey - 2); ctx.stroke();
  }
  if (look.shades) {
    ctx.fillStyle = "#15141b"; ctx.strokeStyle = OL; ctx.lineWidth = 5;
    const x0 = R * 0.97 * Math.sin(eyeA[0]), x1 = R * 0.97 * Math.sin(eyeA[1]);
    ctx.beginPath(); ctx.roundRect(Math.min(x0, x1) - 28, ey - 20, Math.abs(x1 - x0) + 56, 36, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(Math.min(x0, x1) - 18, ey - 14, 16, 5);
  }
  // blush
  if (E.bl > 0.02) {
    ctx.fillStyle = `rgba(255,80,110,${0.5 * clamp(E.bl, 0, 1)})`;
    for (let i = 0; i < 2; i++) {
      const a = th + (i ? 1 : -1) * 0.72; const c = visible(a); if (c < 0.2) continue;
      ctx.beginPath(); ctx.ellipse(R * 0.95 * Math.sin(a), 24, 15 * c, 9, 0, 0, TAU); ctx.fill();
    }
  }
  // nose
  const nx = R * 0.98 * Math.sin(th);
  ctx.strokeStyle = OL; ctx.lineWidth = 4.5; ctx.lineCap = "round"; ctx.lineJoin = "round";
  if (view === "side") {
    ctx.fillStyle = look.skin;
    ctx.beginPath(); ctx.moveTo(R - 4, -8); ctx.quadraticCurveTo(R + 26, 14, R + 2, 26); ctx.lineTo(R - 10, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(nx - 3, 10); ctx.quadraticCurveTo(nx + 8 * Math.sin(th) + 5, 22, nx - 5 + 8 * Math.sin(th), 24);
    ctx.stroke();
  }
  if (E.nose > 0.3) {
    ctx.lineWidth = 3;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(nx - 11, 0 + k * 5); ctx.lineTo(nx + 6, -3 + k * 5); ctx.stroke(); }
  }
  // mustache (under nose, over mouth)
  const mc = Math.max(0.4, Math.cos(th));
  const mx = R * 0.9 * Math.sin(th) + (view === "side" ? 6 : 0);
  const my = 40 + (E.jaw || 0) * 0;
  // mouth
  mouth(ctx, look, E, m, mx, my, mc, t);
  if (look.mustache) {
    ctx.fillStyle = look.hair; ctx.strokeStyle = OL; ctx.lineWidth = 4;
    const w = look.mustache * 26 * mc;
    ctx.beginPath();
    ctx.moveTo(mx, 26);
    ctx.quadraticCurveTo(mx - w, 20, mx - w - 8, 34 + (E.sm < 0 ? 4 : -2));
    ctx.quadraticCurveTo(mx - w * 0.4, 36, mx, 31);
    ctx.quadraticCurveTo(mx + w * 0.4, 36, mx + w + 8, 34 + (E.sm < 0 ? 4 : -2));
    ctx.quadraticCurveTo(mx + w, 20, mx, 26);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (look.stubble) {
    ctx.fillStyle = "rgba(30,20,20,0.35)";
    ctx.beginPath(); ctx.ellipse(mx, 52, 42 * mc, 22, 0, 0, Math.PI); ctx.fill();
  }
  // bruise / plaster
  if (extra.bruise) {
    const b = extra.bruise;
    const bx = R * 0.9 * Math.sin(th + 0.5) , c = Math.cos(th + 0.5);
    ctx.fillStyle = `rgba(110,60,150,${0.6 * b})`;
    ctx.beginPath(); ctx.ellipse(bx, 4, 24 * Math.max(.3, c), 20, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "#f4d9a0"; ctx.strokeStyle = OL; ctx.lineWidth = 3;
    ctx.save(); ctx.translate(R * 0.5 * Math.sin(th - 0.9) - 4, 38); ctx.rotate(-0.5);
    ctx.fillRect(-18, -8, 36, 16); ctx.strokeRect(-18, -8, 36, 16);
    ctx.restore();
    // lump
    ctx.fillStyle = look.skinSh; ctx.beginPath(); ctx.arc(-30 * (1 - turn * 0.3), -62, 15 * b, 0, TAU); ctx.fill(); ctx.stroke();
  }
  // vein
  if (E.vein > 0.2) {
    ctx.strokeStyle = "#e2202c"; ctx.lineWidth = 4.5 * E.vein;
    const vx = -42 + th * 22, vy = -48;
    ctx.beginPath(); ctx.moveTo(vx - 8, vy - 6); ctx.lineTo(vx + 2, vy); ctx.lineTo(vx - 6, vy + 6); ctx.moveTo(vx + 8, vy - 8); ctx.lineTo(vx + 2, vy); ctx.stroke();
  }
  // sweat
  if (E.sweat > 0.15) {
    for (let i = 0; i < 3; i++) {
      const ph = (t * 1.3 + i * 0.37) % 1;
      const x = (i - 1) * 40 + (i === 1 ? -20 : 20) + 55 * Math.sign(i - 1 || 1) * 0.2;
      const y = -52 + ph * ph * 90 + i * 4;
      ctx.fillStyle = `rgba(150,215,255,${(1 - ph) * E.sweat})`;
      ctx.strokeStyle = `rgba(30,60,110,${(1 - ph) * E.sweat * 0.8})`; ctx.lineWidth = 2.5;
      drop(ctx, x * 1.4 + (i === 0 ? -20 : 0), y, 9);
    }
  }
  // tears: streams down cheeks + dripping off chin
  if (E.tear > 0.55) {
    const k = (E.tear - 0.55) / 0.45;
    for (let i = 0; i < 2; i++) {
      const a = eyeA[i]; const c = visible(a); if (c < 0.2) continue;
      const ex = R * 0.97 * Math.sin(a);
      const len = 18 + k * 40;
      ctx.fillStyle = "rgba(140,210,255,0.9)";
      ctx.beginPath(); ctx.roundRect(ex - 4, 18, 8, len, 4); ctx.fill();
      const ph = (t * 1.1 + i * 0.5) % 1;
      drop(ctx, ex + (i ? 6 : -6) * ph * 0.2, 18 + len + ph * ph * 70, 8 * (1 - ph * 0.3));
    }
  }
}
function drop(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.6);
  ctx.quadraticCurveTo(x + r * 1.1, y + r * 0.2, x, y + r);
  ctx.quadraticCurveTo(x - r * 1.1, y + r * 0.2, x, y - r * 1.6);
  ctx.fill(); ctx.stroke();
}

function mouth(ctx, look, E, m, mx, my, sc, t) {
  let open = E.op, rnd = E.rnd, w = E.mw;
  if (m) {
    open = clamp(m.o * (0.85 + E.mw * 0.15) + E.op * 0.3, 0, 1.15);
    rnd = Math.max(m.r * 0.9, E.rnd * 0.3);
    w = E.mw * m.w;
  }
  const sm = E.sm, smk = E.smk;
  ctx.save();
  ctx.translate(mx, my);
  ctx.scale(sc, 1);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.strokeStyle = OL; ctx.lineWidth = 4.5;
  const wd = 22 * w * (1 - rnd * 0.45);
  const cyl = -sm * 12 - smk * 6, cyr = -sm * 12 + smk * 6; // corner y (left/right)
  if (rnd > 0.5 && open > 0.1) {
    ctx.fillStyle = "#6b1620";
    ctx.beginPath(); ctx.ellipse(0, 4, 10 + open * 7, 8 + open * 22, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore(); return;
  }
  const oh = open * 46;
  const cu = sm * 18;
  if (oh < 2) {
    ctx.beginPath();
    ctx.moveTo(-wd, cyl);
    ctx.quadraticCurveTo(0, cu, wd, cyr);
    ctx.stroke();
    if (E.teeth > 0.6 && sm < 0.3) { // clenched teeth line
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.moveTo(-wd, cyl); ctx.quadraticCurveTo(0, cu - 6, wd, cyr); ctx.quadraticCurveTo(0, cu + 14, -wd, cyl); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, cu - 2); ctx.lineTo(0, cu + 6); ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(-wd, cyl);
    ctx.quadraticCurveTo(0, cu, wd, cyr);
    ctx.quadraticCurveTo(wd * 0.6, cu * 0.5 + oh * 1.9 + 4, 0, cu * 0.5 + oh * 1.6 + 4);
    ctx.quadraticCurveTo(-wd * 0.6, cu * 0.5 + oh * 1.9 + 4, -wd, cyl);
    ctx.closePath();
  };
  path();
  ctx.fillStyle = "#6b1620"; ctx.fill();
  ctx.save(); path(); ctx.clip();
  if (E.tongue > 0.2 || open > 0.5) {
    ctx.fillStyle = "#e5607a";
    ctx.beginPath(); ctx.ellipse(0, oh * 1.5 + 6, wd * 0.6, oh * 0.55, 0, 0, TAU); ctx.fill();
  }
  if (E.teeth > 0.2 || (m && open > 0.2 && open < 0.75)) {
    ctx.fillStyle = "#fff";
    const th = Math.min(oh * 0.9, 15) * Math.max(E.teeth, 0.5);
    ctx.fillRect(-wd, cu - 4 - 3, wd * 2, th + 8);
  }
  ctx.restore();
  path(); ctx.stroke();
  ctx.restore();
}
