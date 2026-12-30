// Jointed 2D cel-shaded character rig: IK limbs, 5-digit hands, mic, full face acting.
import { Ctx, TAU, clamp, lerp, shade, ellipse, capsulePath, roundRect, ik2, hash } from "./util";

export interface Look {
  skin: string; skinSh: string;
  hair: string; hairSh: string; hairHi: string;
  jacket: string; jacketSh: string; rib: string;
  tee: string; teeSh: string; patch: string;
  jeans: string; jeansSh: string;
  shoe: string; shoeSh: string; sole: string;
  outline: string; iris: string; blush: string;
  belt: string; gold: string;
  hairStyle: "quiff" | "bun" | "bald" | "cap" | "curly";
  stache?: boolean; glasses?: boolean;
}
export const ROY: Look = {
  skin: "#cf9468", skinSh: "#a96f46", hair: "#23212f", hairSh: "#14131d", hairHi: "#5a5e8c",
  jacket: "#f4b630", jacketSh: "#cb8a17", rib: "#e2901c",
  tee: "#f7f3e9", teeSh: "#d6cfbd", patch: "#e5483c",
  jeans: "#4470c9", jeansSh: "#2e5099",
  shoe: "#f8f6ef", shoeSh: "#c9c2b2", sole: "#e5483c",
  outline: "#1a1220", iris: "#3a2417", blush: "#ea6f77",
  belt: "#4b2f20", gold: "#f8d44a", hairStyle: "quiff",
};
export function tintLook(l: Look, k: number): Look {
  const o = { ...l };
  const keys: (keyof Look)[] = ["skin", "skinSh", "hair", "hairSh", "hairHi", "jacket", "jacketSh", "rib", "tee", "teeSh", "patch", "jeans", "jeansSh", "shoe", "shoeSh", "sole", "blush", "belt", "gold"];
  for (const key of keys) (o as Record<string, unknown>)[key] = shade(l[key] as string, k);
  return o;
}

// ---------------- face ----------------
export interface Face {
  bL: number; bR: number; tL: number; tR: number; arch: number;
  lidL: number; lidR: number; lidTilt: number; arc: number; squint: number;
  lx: number; ly: number; pup: number; wet: number;
  mO: number; mW: number; mR: number; smL: number; smR: number; teeth: number; tongue: number;
  blush: number; sweat: number; tears: number; flare: number; wrinkle: number; tremble: number;
  blink: number; // 0 open .. 1 closed (applied on top)
  turn: number; // head turn -1..1 shifts features (3/4 look)
  pale: number; veins: number;
}
export const FACE0: Face = {
  bL: 0, bR: 0, tL: 0, tR: 0, arch: 6, lidL: 1, lidR: 1, lidTilt: 0, arc: 0, squint: 0,
  lx: 0, ly: 0, pup: 1, wet: 0, mO: 0, mW: 0.45, mR: 0, smL: 0, smR: 0, teeth: 0, tongue: 0,
  blush: 0, sweat: 0, tears: 0, flare: 0, wrinkle: 0, tremble: 0, blink: 0, turn: 0, pale: 0, veins: 0,
};

// ---- light: one key spotlight from upper-left-front. cel shadows fall to the lower right. ----
export const LIGHT: [number, number] = [-0.82, -0.57];

type PathFn = (c: Ctx) => void;
export interface CelOpts { outline: string; ow: number; mono?: string | null; k?: number }
// outline stroke + flat fill + ONE hard-edged shadow crescent (away from the light)
export function cel(ctx: Ctx, path: PathFn, base: string, shadow: string | null, o: CelOpts) {
  if (o.mono) {
    path(ctx);
    ctx.fillStyle = o.mono;
    ctx.fill();
    return;
  }
  path(ctx);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = o.outline;
  ctx.lineWidth = o.ow * 2;
  ctx.stroke();
  path(ctx);
  ctx.fillStyle = shadow || base;
  ctx.fill();
  if (shadow) {
    ctx.save();
    path(ctx);
    ctx.clip();
    ctx.translate(LIGHT[0] * (o.k ?? 14), LIGHT[1] * (o.k ?? 14));
    path(ctx);
    ctx.fillStyle = base;
    ctx.fill();
    ctx.restore();
  }
}

const headPath: PathFn = (c) => {
  c.beginPath();
  c.moveTo(-118, -6);
  c.bezierCurveTo(-120, 64, -70, 128, 0, 130);
  c.bezierCurveTo(70, 128, 120, 64, 118, -6);
  c.bezierCurveTo(118, -84, 64, -130, 0, -130);
  c.bezierCurveTo(-64, -130, -118, -84, -118, -6);
  c.closePath();
};

export interface FaceOpts {
  time: number; mono?: string | null; tuft: number; sec: number; back?: boolean;
}

function drawEye(ctx: Ctx, s: number, f: Face, look: Look, o: FaceOpts) {
  const turn = f.turn;
  const comp = 1 - 0.2 * Math.max(0, s * turn) + 0.06 * Math.max(0, -s * turn);
  const ex = s * 52 + turn * 28 + (s * turn > 0 ? -s * 4 : 0);
  const ey = -4;
  const erx = 31 * comp;
  const ery = 35;
  const lid = (s < 0 ? f.lidL : f.lidR) * (1 - f.blink);
  const open = clamp(lid);
  const topY = ey - ery;
  const botY = ey + ery;
  const lowerY = botY - f.squint * ery * 0.95;
  let yt = lerp(ey + ery * 0.3, topY - 3, open);
  let yb = lowerY;
  if (yt > yb) {
    const m = (yt + yb) / 2;
    yt = m;
    yb = m;
  }
  const tilt = f.lidTilt;
  const sag = 7 - f.arc * 26 * (1 - open * 0.7);
  const yAt = (x: number, base: number) => base + tilt * 22 * (-s * (x - ex)) / erx;
  const xl = ex - erx - 7;
  const xr = ex + erx + 7;
  const skin = look.skin;
  const ol = look.outline;
  ctx.save();
  ellipse(ctx, ex, ey, erx, ery);
  ctx.clip();
  // sclera
  ctx.fillStyle = "#fcfbf7";
  ctx.fillRect(ex - erx - 4, ey - ery - 4, erx * 2 + 8, ery * 2 + 8);
  // iris + pupil
  const ix = ex + f.lx * 11 * (1 - Math.abs(turn) * 0.2) + turn * 5;
  const iy = ey + f.ly * 10;
  const ir = 18.5 * (1 + 0.08 * f.wet);
  ctx.beginPath();
  ctx.arc(ix, iy, ir, 0, TAU);
  ctx.fillStyle = look.iris;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix, iy, ir - 3.5, 0, TAU);
  ctx.strokeStyle = "#5a3a22";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ix, iy, 9.5 * f.pup, 0, TAU);
  ctx.fillStyle = "#0b0810";
  ctx.fill();
  // catch-lights follow the key light (upper-left); dim when hope dies
  const shine = clamp(1 - f.pale * 0.5 + f.wet * 0.3);
  ctx.fillStyle = `rgba(255,255,255,${0.95 * shine})`;
  ctx.beginPath();
  ctx.arc(ix - 6.5, iy - 7.5, 6 + f.wet * 1.8, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix + 7, iy + 6, 2.8 + f.wet, 0, TAU);
  ctx.fill();
  if (f.wet > 0.05) {
    ctx.fillStyle = "rgba(170,225,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(ex, botY - 3 - f.wet * 4, erx * 0.95, 4 + f.wet * 9, 0, 0, TAU);
    ctx.fill();
  }
  // cel shadow from upper lid (hard-edged band)
  ctx.beginPath();
  ctx.moveTo(xl, ey - ery - 30);
  ctx.lineTo(xr, ey - ery - 30);
  ctx.lineTo(xr, yAt(xr, yt) + 11);
  ctx.quadraticCurveTo(ex, 2 * (yt + sag + 11) - (yAt(xl, yt) + yAt(xr, yt)) / 2 - 22, xl, yAt(xl, yt) + 11);
  ctx.closePath();
  ctx.fillStyle = "rgba(70,30,50,0.2)";
  ctx.fill();
  // upper lid (skin)
  const yl = yAt(xl, yt);
  const yr = yAt(xr, yt);
  const cy = 2 * (yt + sag) - (yl + yr) / 2;
  ctx.beginPath();
  ctx.moveTo(xl, ey - ery - 40);
  ctx.lineTo(xr, ey - ery - 40);
  ctx.lineTo(xr, yr);
  ctx.quadraticCurveTo(ex, cy, xl, yl);
  ctx.closePath();
  ctx.fillStyle = skin;
  ctx.fill();
  // lower lid / cheek push
  if (f.squint > 0.02) {
    const ybl = yb;
    const lc = 2 * (ybl - f.squint * 9) - ybl;
    ctx.beginPath();
    ctx.moveTo(xl, botY + 40);
    ctx.lineTo(xr, botY + 40);
    ctx.lineTo(xr, ybl);
    ctx.quadraticCurveTo(ex, lc, xl, ybl);
    ctx.closePath();
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(xr, ybl);
    ctx.quadraticCurveTo(ex, lc, xl, ybl);
    ctx.strokeStyle = ol;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();
  // outlines
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (open > 0.04 || f.squint > 0.02) {
    ellipse(ctx, ex, ey, erx, ery);
    ctx.save();
    ctx.beginPath();
    ctx.rect(ex - erx - 6, yAt(ex, yt) - 2, erx * 2 + 12, ery * 2 + 20);
    ctx.clip();
    ellipse(ctx, ex, ey, erx, ery);
    ctx.strokeStyle = ol;
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.restore();
  }
  // heavy lid line + lashes
  ctx.beginPath();
  ctx.moveTo(xl + 4, yl);
  ctx.quadraticCurveTo(ex, cy, xr - 4, yr);
  ctx.strokeStyle = ol;
  ctx.lineWidth = 6.5;
  ctx.stroke();
  const ox = ex + s * (erx + 2);
  const oy = yAt(ox, yt);
  ctx.beginPath();
  ctx.moveTo(ox - s * 4, oy + 2);
  ctx.lineTo(ox + s * 9, oy - 6 - open * 3);
  ctx.lineWidth = 5;
  ctx.stroke();
}

function drawBrow(ctx: Ctx, s: number, f: Face, look: Look) {
  const b = s < 0 ? f.bL : f.bR;
  const t = s < 0 ? f.tL : f.tR;
  const ex = s * 52 + f.turn * 28;
  const y0 = -66 + b;
  const xi = ex - s * 30;
  const xo = ex + s * 38;
  const yi = y0 + t * 34;
  const yo = y0 - t * 34;
  const ym = (yi + yo) / 2 - f.arch;
  const N = 10;
  const top: [number, number][] = [];
  const bot: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const x = (1 - u) * (1 - u) * xi + 2 * (1 - u) * u * ((xi + xo) / 2) + u * u * xo;
    const y = (1 - u) * (1 - u) * yi + 2 * (1 - u) * u * (2 * ym - (yi + yo) / 2) + u * u * yo;
    const dx = xo - xi;
    const dy = yo - yi;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const w = (16 - 8 * u * u + 2 * Math.sin(u * Math.PI)) / 2;
    top.push([x + nx * w, y + ny * w]);
    bot.push([x - nx * w, y - ny * w]);
  }
  ctx.beginPath();
  ctx.moveTo(top[0][0], top[0][1]);
  for (const p of top) ctx.lineTo(p[0], p[1]);
  for (let i = N; i >= 0; i--) ctx.lineTo(bot[i][0], bot[i][1]);
  ctx.closePath();
  ctx.fillStyle = look.hair;
  ctx.fill();
  ctx.strokeStyle = look.hair;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function mouthMid(yc: number, yAvg: number) {
  return yc; // helper kept explicit for readability
}

function drawMouth(ctx: Ctx, f: Face, look: Look, o: FaceOpts) {
  const cx = f.turn * 24;
  const cy = 78;
  const trem = f.tremble ? Math.sin(o.time * 46) * f.tremble * 2.6 : 0;
  const w = lerp(24, 56, clamp(f.mW)) * (1 - 0.5 * f.mR);
  const H = 64;
  const opn = Math.max(f.mO, f.teeth > 0.3 ? 0.14 : 0);
  const oh = opn * H;
  const yl = cy - f.smL * 24 + trem;
  const yr = cy - f.smR * 24 - trem;
  const yAvg = (yl + yr) / 2;
  const upMid = cy + 2 + ((f.smL + f.smR) / 2) * 7 - opn * f.mR * 12 - (opn > 0.2 ? opn * 3 : 0);
  const lowMid = upMid + oh + (opn > 0.02 ? 5 : 0);
  const ctl = (mid: number) => (mid - 0.25 * yAvg) / 0.75; // cubic control y for target mid when both ctrls equal
  const ol = look.outline;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const L = cx - w;
  const R = cx + w;
  if (opn < 0.025) {
    // closed / pressed / smiling line
    const c = 2 * upMid - yAvg;
    ctx.beginPath();
    ctx.moveTo(L, yl);
    ctx.quadraticCurveTo(cx, c, R, yr);
    ctx.strokeStyle = ol;
    ctx.lineWidth = 6.5;
    ctx.stroke();
    // corner dimples on a real smile
    const sm = Math.max(f.smL, f.smR);
    if (sm > 0.35) {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(L - 5, yl - 4, 9, -0.2, 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(R + 5, yr - 4, 9, Math.PI - 1.4, Math.PI + 0.2);
      ctx.stroke();
    }
    return;
  }
  const mouthPath = (c: Ctx) => {
    c.beginPath();
    c.moveTo(L, yl);
    c.bezierCurveTo(cx - w * 0.45, ctl(upMid - (f.mR > 0.3 ? 10 * f.mR : 0)), cx + w * 0.45, ctl(upMid - (f.mR > 0.3 ? 10 * f.mR : 0)), R, yr);
    c.bezierCurveTo(cx + w * 0.85, ctl(lowMid + 4), cx - w * 0.85, ctl(lowMid + 4), L, yl);
    c.closePath();
  };
  mouthPath(ctx);
  ctx.fillStyle = "#4a1621";
  ctx.fill();
  ctx.save();
  mouthPath(ctx);
  ctx.clip();
  // tongue
  const tg = clamp(f.tongue + opn * 0.7);
  ctx.fillStyle = "#e5667b";
  ctx.beginPath();
  ctx.ellipse(cx, lowMid + 6, w * 0.62, 8 + oh * 0.36 * tg + 6, 0, 0, TAU);
  ctx.fill();
  // upper teeth
  const th = clamp(Math.max(f.teeth, opn * 0.9), 0, 1) * Math.min(26, 8 + oh * 0.5);
  if (th > 2) {
    ctx.fillStyle = "#fffdf6";
    ctx.fillRect(L - 4, Math.min(yl, yr, upMid) - 10, w * 2 + 8, th + 10 + (upMid - Math.min(yl, yr, upMid)));
    ctx.strokeStyle = "rgba(120,90,80,0.55)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, upMid - 2);
    ctx.lineTo(cx, upMid + th);
    ctx.stroke();
  }
  ctx.restore();
  mouthPath(ctx);
  ctx.strokeStyle = ol;
  ctx.lineWidth = 6.5;
  ctx.stroke();
  void mouthMid;
}

function drawNose(ctx: Ctx, f: Face, look: Look) {
  const nx = f.turn * 30;
  const fl = 1 + f.flare * 0.28;
  // nose = one flat bulb with a hard shadow wedge on the side away from the light
  const path: PathFn = (c) => {
    c.beginPath();
    c.moveTo(nx - 15 * fl, 38);
    c.bezierCurveTo(nx - 18 * fl, 52, nx - 4, 56, nx + 3, 52);
    c.bezierCurveTo(nx + 12, 56, nx + 20 * fl, 52, nx + 16 * fl, 38);
    c.bezierCurveTo(nx + 10, 28, nx - 8, 28, nx - 15 * fl, 38);
    c.closePath();
  };
  cel(ctx, path, look.skin, look.skinSh, { outline: look.outline, ow: 3.2, k: 7 });
  ctx.strokeStyle = look.outline;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(nx - 8, 47);
  ctx.lineTo(nx - 6, 49);
  ctx.moveTo(nx + 9, 48);
  ctx.lineTo(nx + 8, 50);
  ctx.stroke();
  if (f.wrinkle > 0.05) {
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(nx - 14 + i * 3, 10 - i * 7 - 2);
      ctx.quadraticCurveTo(nx, 14 - i * 7 - f.wrinkle * 6, nx + 14 - i * 3, 10 - i * 7 - 2);
      ctx.stroke();
    }
  }
}

function hairFrontPath(look: Look, o: FaceOpts): PathFn {
  const tf = o.tuft;
  if (look.hairStyle === "bald") return () => undefined;
  if (look.hairStyle === "cap" || look.hairStyle === "curly") {
    return (c) => {
      c.beginPath();
      c.moveTo(-124, -6);
      c.bezierCurveTo(-150, -110, -70, -176, 0, -178 + 0);
      c.bezierCurveTo(70, -176, 150, -110, 124, -6);
      c.bezierCurveTo(100, -60, 50, -82, 0, -84);
      c.bezierCurveTo(-50, -82, -100, -60, -124, -6);
      c.closePath();
    };
  }
  if (look.hairStyle === "bun") {
    return (c) => {
      c.beginPath();
      c.moveTo(-126, 10);
      c.bezierCurveTo(-150, -100, -80, -168, 0, -168);
      c.bezierCurveTo(80, -168, 150, -100, 126, 10);
      c.bezierCurveTo(118, -40, 80, -92, 0, -98);
      c.bezierCurveTo(-80, -92, -118, -40, -126, 10);
      c.closePath();
    };
  }
  return (c) => {
    c.beginPath();
    c.moveTo(-126, 4);
    c.bezierCurveTo(-150 + tf * 0.2, -98, -90 + tf * 0.5, -182, -6 + tf, -192);
    c.bezierCurveTo(64 + tf, -204, 140, -150, 128, 2);
    c.lineTo(119, 36);
    c.bezierCurveTo(114, -20, 104, -52, 84, -66);
    c.bezierCurveTo(58, -94, 4, -98, -34, -78);
    c.bezierCurveTo(-54, -68, -90, -64, -106, -36);
    c.lineTo(-119, 36);
    c.closePath();
  };
}

export function drawFace(ctx: Ctx, f: Face, look: Look, o: FaceOpts) {
  const mono = o.mono;
  const oo: CelOpts = { outline: look.outline, ow: 4.6, mono };
  const sw = Math.sin(o.time * 2.1) * 0 + o.sec;
  // hair behind head
  if (look.hairStyle === "bun") {
    cel(ctx, (c) => { c.beginPath(); c.arc(sw * 0.4, -168, 44, 0, TAU); }, look.hair, look.hairSh, { ...oo, k: 12 });
  }
  // ears
  for (const s of [-1, 1]) {
    cel(ctx, (c) => { ellipse(c, s * 120 + f.turn * 6, 8, 17, 26); }, look.skin, look.skinSh, { ...oo, ow: 4, k: 6 });
    if (!mono) {
      ctx.strokeStyle = look.skinSh;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s * 120 + f.turn * 6, 8, 8, 0.3 * Math.PI, 1.3 * Math.PI * (s < 0 ? 1 : 1));
      ctx.stroke();
    }
  }
  // head: skin with one hard shadow crescent
  const skinBase = f.pale > 0 ? shade(look.skin, 1 + f.pale * 0.12) : look.skin;
  cel(ctx, headPath, skinBase, look.skinSh, { ...oo, ow: 5.2, k: 17 });
  if (o.back) {
    ctx.save();
    ctx.translate(0, -4);
    ctx.scale(1.06, 1.04);
    cel(ctx, headPath, look.hair, look.hairSh, { ...oo, ow: 5, k: 15 });
    ctx.restore();
    ctx.strokeStyle = look.hairHi;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-100, -30);
    ctx.bezierCurveTo(-112, -90, -70, -130, -20, -138);
    ctx.stroke();
    return;
  }
  if (mono) {
    cel(ctx, hairFrontPath(look, o), look.hair, null, oo);
    return;
  }
  // hair casts a hard shadow band onto the forehead
  if (look.hairStyle !== "bald") {
    ctx.save();
    headPath(ctx);
    ctx.clip();
    ctx.translate(sw * 0.3, 24);
    hairFrontPath(look, o)(ctx);
    ctx.fillStyle = look.skinSh;
    ctx.fill();
    ctx.restore();
  }
  // blush (flat cel patches)
  if (f.blush > 0.03) {
    ctx.fillStyle = `rgba(${233},${96},${110},${0.62 * clamp(f.blush)})`;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 80 + f.turn * 14, 44, 29, 17, 0, 0, TAU);
      ctx.fill();
    }
  }
  if (f.pale > 0.05) {
    ctx.fillStyle = `rgba(190,215,200,${0.3 * f.pale})`;
    headPath(ctx);
    ctx.fill();
  }
  drawNose(ctx, f, look);
  drawEye(ctx, -1, f, look, o);
  drawEye(ctx, 1, f, look, o);
  drawBrow(ctx, -1, f, look);
  drawBrow(ctx, 1, f, look);
  // cheek crease on a real smile (cheeks lift!)
  const sm = Math.max(f.smL, f.smR);
  if (sm > 0.3 || f.squint > 0.3) {
    ctx.strokeStyle = look.skinSh;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * (66 + f.turn * 8) + f.turn * 18, 62, 22, s < 0 ? 0.15 * Math.PI : 0.45 * Math.PI, s < 0 ? 0.55 * Math.PI : 0.85 * Math.PI);
      ctx.stroke();
    }
  }
  if (look.stache) {
    ctx.fillStyle = look.hair;
    ctx.beginPath();
    ctx.moveTo(f.turn * 24 - 52, 62);
    ctx.quadraticCurveTo(f.turn * 24, 48, f.turn * 24 + 52, 62);
    ctx.quadraticCurveTo(f.turn * 24 + 30, 74, f.turn * 24, 64);
    ctx.quadraticCurveTo(f.turn * 24 - 30, 74, f.turn * 24 - 52, 62);
    ctx.fill();
  }
  drawMouth(ctx, f, look, o);
  // hair front (outline + flat fill + shadow + rim highlight)
  if (look.hairStyle !== "bald") {
    cel(ctx, hairFrontPath(look, o), look.hair, look.hairSh, { ...oo, ow: 5, k: 15 });
    ctx.save();
    hairFrontPath(look, o)(ctx);
    ctx.clip();
    ctx.strokeStyle = look.hairHi;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-112 + o.tuft * 0.2, -40);
    ctx.bezierCurveTo(-128 + o.tuft * 0.3, -112, -66 + o.tuft * 0.5, -166, -10 + o.tuft, -176);
    ctx.stroke();
    ctx.restore();
  }
  if (look.glasses) {
    ctx.strokeStyle = "#2a2230";
    ctx.lineWidth = 6;
    for (const s of [-1, 1]) {
      roundRect(ctx, s * 52 + f.turn * 28 - 40, -42, 80, 70, 24);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-12 + f.turn * 28, -12);
    ctx.lineTo(12 + f.turn * 28, -12);
    ctx.stroke();
  }
  // temple vein (cartoon rage)
  if (f.veins > 0.1) {
    ctx.strokeStyle = "#d2322e";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(84, -78); ctx.lineTo(96, -66); ctx.lineTo(84, -58); ctx.lineTo(96, -46);
    ctx.stroke();
  }
  // tears obey gravity: wet strip from the eye, drop falls off chin
  if (f.tears > 0.04) {
    for (const s of [-1, 1]) {
      const ex = s * 52 + f.turn * 28;
      const len = 20 + f.tears * 80;
      ctx.fillStyle = "rgba(160,222,255,0.92)";
      ctx.beginPath();
      ctx.moveTo(ex + s * 8 - 5, 28);
      ctx.lineTo(ex + s * 8 + 5, 28);
      ctx.lineTo(ex + s * 11 + 3, 28 + len);
      ctx.lineTo(ex + s * 11 - 3, 28 + len);
      ctx.closePath();
      ctx.fill();
      const ph = (o.time * 1.1 + (s > 0 ? 0.4 : 0)) % 1;
      const dy = 28 + len + ph * 90;
      ctx.beginPath();
      ctx.arc(ex + s * 11, dy, 7, 0, TAU);
      ctx.moveTo(ex + s * 11, dy - 22);
      ctx.lineTo(ex + s * 11 - 6, dy - 3);
      ctx.lineTo(ex + s * 11 + 6, dy - 3);
      ctx.fill();
    }
  }
  if (f.sweat > 0.05) {
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? -1 : 1;
      const ph = (o.time * 0.9 + i * 0.5 + hash(i + 3)) % 1;
      const x = s * (104 + ph * 22);
      const y = -70 + ph * 150;
      ctx.globalAlpha = clamp(f.sweat * (1 - ph * 0.6));
      ctx.fillStyle = "#bfe8ff";
      ctx.strokeStyle = "#5a9fd0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y - 20);
      ctx.quadraticCurveTo(x + 12, y, x, y + 10);
      ctx.quadraticCurveTo(x - 12, y, x, y - 20);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

// ---------------- body ----------------
export interface HandSpec { f: number[]; spread: number }
export const HANDS: Record<string, number[]> = {
  relax: [0.35, 0.3, 0.28, 0.26, 0.25],
  open: [1, 1, 1, 1, 1],
  flat: [0.7, 1, 1, 1, 1],
  fist: [0.1, 0, 0, 0, 0],
  grip: [0.2, 0, 0, 0, 0],
  point: [0.35, 1, 0, 0, 0],
  one: [0.1, 1, 0, 0, 0],
  two: [0.1, 1, 1, 0, 0],
  three: [0.1, 1, 1, 1, 0],
  thumb: [1, 0, 0, 0, 0],
  pinch: [0.7, 0.6, 0.15, 0.1, 0.1],
  claw: [0.7, 0.75, 0.75, 0.75, 0.7],
};

export interface Pose {
  hip: number; lean: number; twist: number; shr: number; tilt: number; nod: number; turn: number;
  ax: number; ay: number; bx: number; by: number; aF: number[]; bF: number[]; aR: number; bR: number; spread: number;
  legMode: number; fax: number; fay: number; fbx: number; fby: number; side: number;
  rot: number; rx: number; ry: number; sq: number;
}
export const POSE0: Pose = {
  hip: 0, lean: 0, twist: 0, shr: 0, tilt: 0, nod: 0, turn: 0,
  ax: 16, ay: 262, bx: 16, by: 262, aF: HANDS.relax, bF: HANDS.relax, aR: 0, bR: 0, spread: 0.5,
  legMode: 0, fax: -62, fay: 0, fbx: 62, fby: 0, side: 0,
  rot: 0, rx: 0, ry: 0, sq: 0,
};

export interface Feet { ax: number; ay: number; bx: number; by: number; ap: number; bp: number; ac: number; bc: number }
export interface Actor {
  x: number; y: number; scale: number;
  pose: Pose; face: Face; look: Look;
  feet: Feet; pelvisDX: number; dirX: number;
  breath: number; time: number;
  sec: { hair: number; chain: number; hem: number; tuft: number };
  mic: "A" | "B" | null;
  mono?: string | null;
  hideFace?: boolean;
  back?: boolean;
  onHand?: (ctx: Ctx, which: "A" | "B", x: number, y: number, ang: number) => void;
  out?: { head: { x: number; y: number }; micHead: { x: number; y: number } };
}

const SH_Y = -228;
const SH_X = 98;
const L_UP = 150;
const L_FORE = 142;
const THIGH = 212;
const SHIN = 206;
const ANKLE = 30;

function limb(ctx: Ctx, x0: number, y0: number, r0: number, x1: number, y1: number, r1: number, base: string, sh: string, o: CelOpts) {
  cel(ctx, (c) => capsulePath(c, x0, y0, r0, x1, y1, r1), base, sh, { ...o, k: Math.max(6, r0 * 0.42) });
}

function drawMic(ctx: Ctx, look: Look, mono: string | null | undefined) {
  // local: origin = grip, mic axis points to -y (up). body below, head above
  const o: CelOpts = { outline: look.outline, ow: 3.6, mono };
  cel(ctx, (c) => roundRect(c, -12, -22, 24, 120, 11), "#2d2b38", "#1b1a23", { ...o, k: 6 });
  cel(ctx, (c) => roundRect(c, -14, -34, 28, 18, 5), "#e5483c", "#b73027", { ...o, k: 6 });
  cel(ctx, (c) => { c.beginPath(); c.arc(0, -64, 29, 0, TAU); }, "#cfd5e2", "#9aa3b8", { ...o, k: 9 });
  if (!mono) {
    ctx.strokeStyle = "rgba(60,66,90,0.7)";
    ctx.lineWidth = 2.5;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, -64, 27, 0, TAU);
    ctx.clip();
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 9, -96);
      ctx.lineTo(i * 9, -32);
      ctx.moveTo(-30, -64 + i * 9);
      ctx.lineTo(30, -64 + i * 9);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// 5 digits, always. fingers: thumb, index, middle, ring, pinky extension 0..1
function drawHand(ctx: Ctx, wx: number, wy: number, dx: number, dy: number, side: number, fingers: number[], spread: number, extraRot: number, look: Look, mono: string | null | undefined, mic: boolean) {
  const th = Math.atan2(dx, -dy) + extraRot;
  const o: CelOpts = { outline: look.outline, ow: 4, mono };
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(th);
  const innerSign = side < 0 ? 1 : -1; // arm A inner = screen +x
  const cosT = Math.cos(th);
  const thumbX = innerSign * clamp(cosT * 3, -1, 1);
  const allCurled = fingers.slice(1).every((v) => v < 0.25);
  // palm
  cel(ctx, (c) => ellipse(c, 0, -27, 25, 30), look.skin, look.skinSh, { ...o, k: 8 });
  if (mic) {
    ctx.save();
    ctx.translate(0, -34);
    drawMic(ctx, look, mono);
    ctx.restore();
  }
  // fingers: index..pinky (index sits next to the thumb)
  const sg = thumbX >= 0 ? 1 : -1;
  const lens = [36, 40, 36, 29];
  for (let i = 0; i < 4; i++) {
    const ext = clamp(fingers[i + 1]);
    const baseX = sg * (17 - i * 11.3);
    const ang = -sg * (i - 1.5) * 0.16 * spread * ext;
    const bY = -50;
    if (ext < 0.28) {
      cel(ctx, (c) => { c.beginPath(); c.arc(baseX, bY + 2, 9.5, 0, TAU); }, look.skin, look.skinSh, { ...o, ow: 3.4, k: 4 });
    } else {
      const L = lens[i] * (0.4 + ext * 0.6);
      const tx = baseX + Math.sin(ang) * L;
      const ty = bY - Math.cos(ang) * L;
      cel(ctx, (c) => capsulePath(c, baseX, bY, 9, tx, ty, 8), look.skin, look.skinSh, { ...o, ow: 3.4, k: 4 });
    }
  }
  // thumb
  const te = clamp(fingers[0]);
  const tbx = thumbX * 22;
  const tAng = thumbX * (0.55 + te * 0.5) - (allCurled && te < 0.4 ? thumbX * 0.5 : 0);
  const tl = 18 + te * 18;
  const ttx = tbx + Math.sin(tAng) * tl * (Math.abs(thumbX) > 0.2 ? 1 : 0.3);
  const tty = -20 - Math.cos(tAng) * tl;
  cel(ctx, (c) => capsulePath(c, tbx, -18, 10.5, ttx, tty, 9), look.skin, look.skinSh, { ...o, ow: 3.6, k: 4 });
  ctx.restore();
}

function shoe(ctx: Ctx, ax: number, ay: number, dir: number, side: number, pitch: number, look: Look, o: CelOpts, lift: number) {
  const len = lerp(44, 84, side);
  const heel = lerp(-30, -38, side);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(pitch * dir + (1 - side) * dir * 0.18);
  ctx.scale(dir, 1);
  const path: PathFn = (c) => {
    c.beginPath();
    c.moveTo(heel, -16);
    c.lineTo(-8, -18);
    c.bezierCurveTo(len * 0.4, -16, len * 0.78, -4, len, 10);
    c.bezierCurveTo(len + 10, 18, len + 8, 30, len - 2, 32);
    c.lineTo(heel + 2, 32);
    c.bezierCurveTo(heel - 6, 24, heel - 4, 0, heel, -16);
    c.closePath();
  };
  cel(ctx, path, look.shoe, look.shoeSh, { ...o, ow: 4.4, k: 9 });
  if (!o.mono) {
    ctx.save();
    path(ctx);
    ctx.clip();
    ctx.fillStyle = look.sole;
    ctx.fillRect(heel - 10, 22, len + 40, 14);
    ctx.fillStyle = look.shoeSh;
    ctx.fillRect(len * 0.5, -8, 3, 12);
    ctx.restore();
    ctx.strokeStyle = look.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -14);
    ctx.lineTo(len * 0.3, 8);
    ctx.stroke();
  }
  ctx.restore();
  void lift;
}

export function drawActor(ctx: Ctx, a: Actor) {
  const { pose: p, look, mono } = a;
  const o: CelOpts = { outline: look.outline, ow: 4.6, mono };
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(a.scale * (1 - p.sq * 0.05), a.scale * (1 + p.sq * 0.07));
  const P = { x: a.pelvisDX + p.rx, y: -456 + p.hip + p.ry };
  if (p.rot) {
    ctx.translate(P.x, P.y + 100);
    ctx.rotate(p.rot);
    ctx.translate(-P.x, -(P.y + 100));
  }
  // ---- legs ----
  const hw = lerp(52, 17, p.side);
  const hipA = { x: P.x - hw, y: P.y + 14 };
  const hipB = { x: P.x + hw, y: P.y + 14 };
  const fa = a.feet;
  const legs: { hip: { x: number; y: number }; fx: number; fy: number; pitch: number; dir: number; s: number }[] = [
    { hip: hipA, fx: fa.ax, fy: fa.ay, pitch: fa.ap, dir: a.dirX || -1, s: -1 },
    { hip: hipB, fx: fa.bx, fy: fa.by, pitch: fa.bp, dir: a.dirX || 1, s: 1 },
  ];
  // far leg first: the one lifted less is in front
  const order = fa.ay < fa.by ? [1, 0] : [0, 1];
  for (const idx of order) {
    const L = legs[idx];
    const dirTravel = a.dirX || L.s;
    const kneeX = lerp(L.s, dirTravel, p.side);
    const ankleX = L.fx;
    const ankleY = L.fy - ANKLE;
    const ik = ik2(L.hip.x, L.hip.y, ankleX, ankleY, THIGH, SHIN, kneeX, 0.2);
    // jeans: thigh then shin; shoe over cuff
    limb(ctx, L.hip.x, L.hip.y, 38, ik.jx, ik.jy, 31, look.jeans, look.jeansSh, o);
    limb(ctx, ik.jx, ik.jy, 30, ik.ex, ik.ey, 25, look.jeans, look.jeansSh, o);
    if (!mono) {
      // knee seam / cuff
      ctx.strokeStyle = look.jeansSh;
      ctx.lineWidth = 5;
      ctx.beginPath();
      const ang = Math.atan2(ik.ey - ik.jy, ik.ex - ik.jx);
      const cx = ik.ex - Math.cos(ang) * 16;
      const cy = ik.ey - Math.sin(ang) * 16;
      ctx.moveTo(cx - Math.sin(ang) * 25, cy + Math.cos(ang) * 25);
      ctx.lineTo(cx + Math.sin(ang) * 25, cy - Math.cos(ang) * 25);
      ctx.stroke();
    }
    const dirShoe = lerp(L.s, dirTravel, p.side);
    shoe(ctx, ik.ex, ik.ey + 2, dirShoe, p.side, L.pitch, look, o, 0);
  }
  // pelvis / belt
  cel(ctx, (c) => roundRect(c, P.x - 84, P.y - 12, 168, 66, 26), look.jeans, look.jeansSh, { ...o, k: 12 });
  if (!mono) {
    ctx.fillStyle = look.belt;
    ctx.fillRect(P.x - 83, P.y - 6, 166, 16);
    ctx.fillStyle = look.gold;
    roundRect(ctx, P.x - 14, P.y - 8, 28, 20, 4);
    ctx.fill();
    ctx.strokeStyle = look.outline;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // ---- torso (rotated by lean around pelvis) ----
  ctx.save();
  ctx.translate(P.x, P.y);
  ctx.rotate(p.lean);
  const br = a.breath * 3.2;
  const tw = p.twist;
  const shY = SH_Y - p.shr + br;
  const neckTop = shY - 24;
  // neck
  cel(ctx, (c) => roundRect(c, tw * 0.6 - 25, neckTop - 10, 50, 56, 14), look.skin, look.skinSh, { ...o, k: 10 });
  // tee
  const teePath: PathFn = (c) => {
    c.beginPath();
    c.moveTo(-74 + tw, shY + 8);
    c.lineTo(74 + tw, shY + 8);
    c.lineTo(88 + tw * 0.2, 14);
    c.lineTo(-88 + tw * 0.2, 14);
    c.closePath();
  };
  cel(ctx, teePath, look.tee, look.teeSh, { ...o, k: 16 });
  if (!mono && !a.back) {
    // tee neckline + patch
    ctx.fillStyle = look.skin;
    ctx.beginPath();
    ctx.moveTo(-30 + tw * 0.6, shY + 6);
    ctx.quadraticCurveTo(tw * 0.6, shY + 62, 30 + tw * 0.6, shY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = look.outline;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = look.patch;
    ctx.beginPath();
    ctx.arc(2 + tw * 0.4, -92, 24, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "800 22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("HA", 2 + tw * 0.4, -84);
    // chain with pendant (follow-through swing)
    const sw = a.sec.chain;
    ctx.strokeStyle = look.gold;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-30 + tw * 0.6, shY + 8);
    ctx.quadraticCurveTo(sw * 0.6 + tw * 0.4, shY + 150, 30 + tw * 0.6, shY + 8);
    ctx.stroke();
    ctx.fillStyle = look.gold;
    ctx.beginPath();
    ctx.arc(sw * 0.6 + tw * 0.4, shY + 84, 10, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = look.outline;
    ctx.stroke();
  }
  // jacket (open front, two panels, hem swings with the body)
  const hem = a.sec.hem;
  for (const s of [-1, 1]) {
    const hx = hem * 0.8 * (s < 0 ? 1.0 : 0.9);
    const hy = 24 - Math.abs(hem) * 0.08;
    const path: PathFn = (c) => {
      c.beginPath();
      c.moveTo(s * 36 + tw * 0.6, shY + 2);
      c.bezierCurveTo(s * 70 + tw, shY - 6, s * 118 + tw, shY - 4, s * 128 + tw, shY + 28);
      c.bezierCurveTo(s * 130 + tw, shY + 90, s * 112 + tw * 0.3, -60, s * 110 + hx * 0.5, hy - 24);
      c.quadraticCurveTo(s * 112 + hx, hy + 8, s * 90 + hx, hy + 8);
      c.lineTo(s * 46 + hx * 0.6, hy + 8);
      c.bezierCurveTo(s * 54 + hx * 0.3, -40, s * 40 + tw * 0.3, shY + 120, s * 36 + tw * 0.6, shY + 2);
      c.closePath();
    };
    cel(ctx, path, look.jacket, look.jacketSh, { ...o, k: 18 });
    if (!mono) {
      // ribbed hem band
      ctx.save();
      path(ctx);
      ctx.clip();
      ctx.fillStyle = look.rib;
      ctx.fillRect(-200, hy - 14, 400, 40);
      ctx.strokeStyle = look.outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-200, hy - 14);
      ctx.lineTo(200, hy - 14);
      ctx.stroke();
      // one cel fold wedge
      ctx.fillStyle = look.jacketSh;
      ctx.beginPath();
      ctx.moveTo(s * 84 + hx * 0.5, -70);
      ctx.lineTo(s * 70 + hx * 0.5, -10);
      ctx.lineTo(s * 96 + hx * 0.5, -22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // collar flap
      cel(ctx, (c) => {
        c.beginPath();
        c.moveTo(s * 34 + tw * 0.6, shY - 4);
        c.lineTo(s * 76 + tw * 0.8, shY - 2);
        c.lineTo(s * 52 + tw * 0.6, shY + 52);
        c.closePath();
      }, look.jacket, look.jacketSh, { ...o, ow: 3.8, k: 8 });
    }
  }
  if (a.back) {
    cel(ctx, (c) => { c.beginPath(); c.moveTo(-118 + tw, shY + 6); c.bezierCurveTo(-60 + tw, shY - 6, 60 + tw, shY - 6, 118 + tw, shY + 6); c.lineTo(112 + hem * 0.6, 22); c.lineTo(-112 + hem * 0.6, 22); c.closePath(); }, look.jacket, look.jacketSh, { ...o, k: 20 });
    if (!mono) {
      ctx.fillStyle = look.rib;
      ctx.fillRect(-112 + hem * 0.6, 8, 224, 14);
      ctx.fillStyle = look.patch;
      ctx.beginPath();
      ctx.arc(tw * 0.5, -120, 46, 0, TAU);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = look.outline;
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "800 40px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HA", tw * 0.5, -106);
    }
  }
  // ---- head ----
  const hc = { x: tw * 0.6, y: neckTop - 112 + p.nod * 0.55 };
  if (a.out) a.out.head = { x: hc.x, y: hc.y };
  ctx.save();
  ctx.translate(hc.x, hc.y);
  ctx.rotate(p.tilt);
  ctx.translate(0, 8);
  if (!a.hideFace) {
    const face: Face = { ...a.face, turn: a.face.turn + p.turn };
    drawFace(ctx, face, look, { time: a.time, mono, tuft: a.sec.tuft, sec: a.sec.hair, back: a.back });
  }
  ctx.restore();
  // ---- arms (drawn in front of torso + head) ----
  const shoulders = [
    { s: -1, x: -SH_X + tw, y: shY + 22, tx: p.ax, ty: p.ay, f: p.aF, r: p.aR, name: "A" as const },
    { s: 1, x: SH_X + tw, y: shY + 22, tx: p.bx, ty: p.by, f: p.bF, r: p.bR, name: "B" as const },
  ];
  for (const S of shoulders) {
    const hx = S.x + S.s * S.tx;
    const hy = S.y + S.ty;
    const ik = ik2(S.x, S.y, hx, hy, L_UP, L_FORE, S.s * 0.6, 1);
    // forearm (skin)
    const fx = ik.ex - ik.jx;
    const fy = ik.ey - ik.jy;
    const fl = Math.hypot(fx, fy) || 1;
    limb(ctx, ik.jx, ik.jy, 22, ik.ex, ik.ey, 17.5, look.skin, look.skinSh, o);
    if (!mono) {
      // wristband on arm A (his left-hand watch side)
      const wx = ik.ex - (fx / fl) * 20;
      const wy = ik.ey - (fy / fl) * 20;
      ctx.strokeStyle = S.name === "A" ? "#2a2a3a" : look.rib;
      ctx.lineWidth = 11;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.moveTo(wx - (fy / fl) * 17.5, wy + (fx / fl) * 17.5);
      ctx.lineTo(wx + (fy / fl) * 17.5, wy - (fx / fl) * 17.5);
      ctx.stroke();
      ctx.lineCap = "round";
    }
    // hand
    const isMic = a.mic === S.name;
    drawHand(ctx, ik.ex, ik.ey, fx / fl, fy / fl, S.s, S.f, p.spread, S.r, look, mono, isMic);
    if (a.out && isMic) {
      const th = Math.atan2(fx / fl, -fy / fl) + S.r;
      a.out.micHead = { x: ik.ex + Math.sin(th) * 98, y: ik.ey - Math.cos(th) * 98 };
    }
    if (a.onHand) a.onHand(ctx, S.name, ik.ex + (fx / fl) * 34, ik.ey + (fy / fl) * 34, Math.atan2(fy, fx));
    // upper arm sleeve over the forearm top
    limb(ctx, S.x, S.y, 31, ik.jx, ik.jy, 25, look.jacket, look.jacketSh, o);
    if (!mono) {
      const ux = ik.jx - S.x;
      const uy = ik.jy - S.y;
      const ul = Math.hypot(ux, uy) || 1;
      const cx = ik.jx - (ux / ul) * 12;
      const cy = ik.jy - (uy / ul) * 12;
      ctx.strokeStyle = look.rib;
      ctx.lineWidth = 17;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.moveTo(cx - (uy / ul) * 25, cy + (ux / ul) * 25);
      ctx.lineTo(cx + (uy / ul) * 25, cy - (ux / ul) * 25);
      ctx.stroke();
      ctx.strokeStyle = look.outline;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ik.jx - (uy / ul) * 25 - (ux / ul) * 20, ik.jy + (ux / ul) * 25 - (uy / ul) * 20);
      ctx.lineTo(ik.jx + (uy / ul) * 25 - (ux / ul) * 20, ik.jy - (ux / ul) * 25 - (uy / ul) * 20);
      ctx.stroke();
      ctx.lineCap = "round";
    }
  }
  ctx.restore(); // torso
  ctx.restore(); // actor
}

// helper for external code: where hand targets land for a given pose (not used in drawing)
export const ARM = { L_UP, L_FORE, SH_X, SH_Y };
export const LEG = { THIGH, SHIN, ANKLE };
