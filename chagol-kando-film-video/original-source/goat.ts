// The silent comedian: a big deadpan cel-shaded goat with jointed legs, bell, price tag / handcuffs.
import { Ctx, Env, OUT, blob, clamp, fract, groundShadow, lerp, limb, mix, noise, poly, shade, sstep, text, rrect, lite } from "./core";
import { GFace } from "./face";

export interface GFoot { x: number; lift: number; ang?: number }
export interface GoatPose {
  x: number;
  y: number;
  s?: number;
  flip?: number;
  drop?: number;
  legs?: { fn?: GFoot; ff?: GFoot; hn?: GFoot; hf?: GFoot };
  nod?: number; // head up/down
  turn?: number; // head turn (-1..1) – 0 = stares at camera
  stretch?: number; // neck stretch
  tilt?: number;
  tail?: number;
  swing?: number; // bell / tag swing angle (rad)
  shades?: number; // 0 = none .. 1 = on
  cuffs?: boolean;
  tag?: boolean;
  body?: number; // body bob
  lift?: number;
  noShadow?: boolean;
  bleat?: number;
}

const FUR = "#f3ecde";
const PATCH = "#b9763f";
const HORN = "#5b4636";
const HOOF = "#2f2430";

function gik(sx: number, sy: number, tx: number, ty: number, l1: number, l2: number, sign: number): [number, number] {
  const dx = tx - sx,
    dy = ty - sy;
  let d = Math.hypot(dx, dy) || 0.001;
  const mx = (l1 + l2) * 0.998;
  if (d > mx) {
    tx = sx + (dx / d) * mx;
    ty = sy + (dy / d) * mx;
    d = mx;
  }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const ux = (tx - sx) / d,
    uy = (ty - sy) / d;
  return [sx + ux * a - uy * sign * h, sy + uy * a + ux * sign * h];
}

/** trot: diagonal pairs, driven by distance so hooves are planted */
export function goatGait(dist: number): Partial<GoatPose> {
  const stride = 150,
    duty = 0.55,
    lift = 28;
  const a = (stride * duty) / 2;
  const f = (u: number): GFoot => {
    if (u < duty) {
      const s = u / duty;
      return { x: a * (1 - 2 * s), lift: 0 };
    }
    const s = (u - duty) / (1 - duty);
    return { x: -a + 2 * a * sstep(s), lift: lift * Math.sin(Math.PI * s) };
  };
  const u = dist / stride;
  return { legs: { fn: f(fract(u)), hf: f(fract(u)), ff: f(fract(u + 0.5)), hn: f(fract(u + 0.5)) }, body: Math.abs(Math.sin(2 * Math.PI * u)) * 6, nod: Math.sin(4 * Math.PI * u) * 0.2 };
}
export function goatSwing(fn: (t: number) => number, t: number): number {
  // handled by caller via spring(); helper kept here for symmetry
  return fn(t);
}

function legDraw(ctx: Ctx, hx: number, hy: number, f: GFoot | undefined, ld: number, hind: boolean, far: boolean) {
  const ff = f ?? { x: 0, lift: 0 };
  const tx = hx + ff.x,
    ty = -ff.lift - 14;
  const k = gik(hx, hy, tx, ty, 78, 82, hind ? 1 : -1);
  const col = far ? shade(FUR, 0.22) : FUR;
  limb(ctx, hx, hy, k[0], k[1], 34, col, ld, 4);
  limb(ctx, k[0], k[1], tx, ty, 24, far ? shade("#8a6a52", 0.2) : "#8a6a52", ld, 4);
  // hoof
  ctx.beginPath();
  ctx.moveTo(tx - 14, ty + 4);
  ctx.lineTo(tx + 14, ty + 4);
  ctx.lineTo(tx + 17, ty + 16);
  ctx.lineTo(tx - 17, ty + 16);
  ctx.closePath();
  ctx.fillStyle = HOOF;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUT;
  ctx.stroke();
}

export function drawGoat(ctx: Ctx, p: GoatPose, f: GFace, env: Env, t: number) {
  const flip = p.flip ?? 1;
  const sc = p.s ?? 1;
  const ld = env.ld * flip;
  const drop = p.drop ?? 0;
  const body = p.body ?? 0;
  const breath = Math.sin(t * 2.1) * 0.5 + 0.5;
  const by = -218 + drop - body + breath * -2;
  if (!p.noShadow) groundShadow(ctx, p.x, p.y, 190 * sc, 260 * sc, env, p.lift ?? 0, 0.32);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(flip * sc, sc);
  const hipY = by + 62;
  // far legs
  legDraw(ctx, -62, hipY, p.legs?.hf, ld, true, true);
  legDraw(ctx, 62, hipY, p.legs?.ff, ld, false, true);
  // tail
  const tw = (p.tail ?? 0) + Math.sin(t * 6) * 0.12 * (noise(t * 0.4) > 0.3 ? 1 : 0.2);
  ctx.save();
  ctx.translate(-146, by - 28);
  ctx.rotate(-0.7 + tw);
  poly(ctx, [[0, 0], [-8, -34], [6, -58], [18, -30], [12, 0]], FUR, OUT, 4);
  ctx.restore();
  // body
  const bodyPath = () => {
    ctx.beginPath();
    ctx.ellipse(0, by, 156, 86 + breath * 2, 0, 0, Math.PI * 2);
  };
  bodyPath();
  ctx.fillStyle = FUR;
  ctx.fill();
  ctx.save();
  bodyPath();
  ctx.clip();
  ctx.fillStyle = PATCH;
  ctx.beginPath();
  ctx.ellipse(-70, by - 20, 56, 44, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(30, by + 40, 34, 24, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(FUR, 0.28);
  ctx.beginPath();
  ctx.ellipse(ld * 40 + (ld > 0 ? 60 : -60), by + 60, 200, 70, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  bodyPath();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  // near legs
  legDraw(ctx, -98, hipY, p.legs?.hn, ld, true, false);
  legDraw(ctx, 98, hipY, p.legs?.fn, ld, false, false);

  // neck
  const nod = p.nod ?? 0;
  const st = p.stretch ?? 0;
  const hc: [number, number] = [176 + st * 30 + (p.turn ?? 0) * 6, by - 96 - st * 20 + nod * 30 + drop * 0];
  const nk = () => {
    ctx.beginPath();
    ctx.moveTo(86, by - 40);
    ctx.quadraticCurveTo(110, by - 100, hc[0] - 40, hc[1] + 20);
    ctx.lineTo(hc[0] + 30, hc[1] + 50);
    ctx.quadraticCurveTo(140, by - 20, 130, by + 20);
    ctx.closePath();
  };
  nk();
  ctx.fillStyle = FUR;
  ctx.fill();
  ctx.save();
  nk();
  ctx.clip();
  ctx.fillStyle = shade(FUR, 0.28);
  ctx.fillRect(ld > 0 ? 130 : 0, by - 200, 100, 260);
  ctx.restore();
  nk();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUT;
  ctx.stroke();

  // ribbon + bell / tag / cuffs
  const nx = hc[0] - 6,
    ny = hc[1] + 62;
  const sw = p.swing ?? Math.sin(t * 1.5) * 0.05;
  ctx.strokeStyle = "#c92b36";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(nx - 44, ny - 14);
  ctx.quadraticCurveTo(nx, ny + 22, nx + 46, ny - 14);
  ctx.stroke();
  // bell
  ctx.save();
  ctx.translate(nx, ny + 12);
  ctx.rotate(sw * 1.4);
  blob(ctx, 0, 24, 19, 19, "#f6c342", OUT, 4);
  ctx.fillStyle = "#c58f12";
  ctx.beginPath();
  ctx.arc(0, 24, 19, -0.4, 1.2);
  ctx.lineTo(0, 24);
  ctx.fill();
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, 28);
  ctx.lineTo(14, 28);
  ctx.stroke();
  blob(ctx, 0, 36, 4, 4, OUT, null);
  ctx.restore();
  if (p.tag) {
    ctx.save();
    ctx.translate(nx + 6, ny + 2);
    ctx.rotate(sw * 0.8);
    ctx.strokeStyle = "#e9e0cc";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 52);
    ctx.stroke();
    ctx.translate(0, 52);
    ctx.scale(flip, 1);
    rrect(ctx, -92, 0, 184, 116, 12);
    ctx.fillStyle = "#d9232e";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.fillStyle = "#b01824";
    ctx.fillRect(-92 + (ld > 0 ? 130 : 0), 6, 50, 104);
    rrect(ctx, -92, 0, 184, 116, 12);
    ctx.stroke();
    blob(ctx, 0, 12, 6, 6, "#fff", OUT, 3);
    text(ctx, "১৫,০০,০০০ টাকা", 0, 52, 27, "#ffe14a", { lw: 5 });
    text(ctx, "EMI সুবিধা নেই", 0, 92, 18, "#ffffff", { lw: 3, weight: 600 });
    ctx.restore();
  }
  if (p.cuffs) {
    ctx.save();
    ctx.translate(nx + 4, ny + 4);
    ctx.rotate(sw * 1.1);
    ctx.strokeStyle = "#a9b3c4";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 40);
    ctx.stroke();
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 22, 70);
      ctx.rotate(s * -0.15 + sw * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.lineWidth = 12;
      ctx.strokeStyle = OUT;
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#cfd8e6";
      ctx.stroke();
      ctx.fillStyle = "#8c97aa";
      rrect(ctx, -9, -34, 18, 14, 4);
      ctx.fill();
      ctx.restore();
    }
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-10, 66);
    ctx.lineTo(10, 66);
    ctx.stroke();
    ctx.restore();
  }

  // head
  ctx.save();
  ctx.translate(hc[0], hc[1]);
  ctx.rotate((p.tilt ?? 0) + nod * 0.15);
  drawGoatHead(ctx, p, f, ld, t, flip);
  ctx.restore();
  ctx.restore();
}

function drawGoatHead(ctx: Ctx, p: GoatPose, f: GFace, ld: number, t: number, flip: number) {
  const tn = clamp(p.turn ?? 0, -1, 1);
  const ox = tn * 20; // feature offset when the head turns away from camera
  const ear = f.ear;
  // horns
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 30 + ox * 0.5, -56);
    ctx.beginPath();
    ctx.moveTo(-10 * s, 4);
    ctx.bezierCurveTo(s * 10, -50, s * 46 + 20, -64, s * 78 + 20, -34);
    ctx.bezierCurveTo(s * 56 + 20, -52, s * 30 + 20, -30, s * 14, 8);
    ctx.closePath();
    ctx.fillStyle = HORN;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.strokeStyle = lite(HORN, 0.35);
    ctx.lineWidth = 3;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(s * (6 + i * 14), -14 - i * 8 + i * i);
      ctx.lineTo(s * (12 + i * 14), -6 - i * 8 + i * i);
      ctx.stroke();
    }
    ctx.restore();
  }
  // ears (flick, up on shock, back when annoyed)
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 50 + ox * 0.4, -18);
    ctx.rotate(s * (0.35 - ear * 0.55) + (s > 0 ? Math.sin(t * 0.7) * 0.02 : 0));
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(s * 56, -26, s * 84, 6);
    ctx.quadraticCurveTo(s * 50, 26, 0, 14);
    ctx.closePath();
    ctx.fillStyle = PATCH;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.fillStyle = "#e7b59a";
    ctx.beginPath();
    ctx.moveTo(s * 8, -2);
    ctx.quadraticCurveTo(s * 46, -12, s * 66, 6);
    ctx.quadraticCurveTo(s * 40, 14, s * 8, 8);
    ctx.fill();
    ctx.restore();
  }
  // face shape
  const jaw = Math.sin(t * 7.5) * f.chew;
  const face = () => {
    ctx.beginPath();
    ctx.moveTo(-54, -34);
    ctx.bezierCurveTo(-60, -76, 60, -76, 54, -34);
    ctx.bezierCurveTo(54, 6, 38, 40, 26, 66 + Math.abs(jaw) * 3);
    ctx.quadraticCurveTo(0, 82 + Math.abs(jaw) * 4 + f.open * 22, -26, 66 + Math.abs(jaw) * 3);
    ctx.bezierCurveTo(-38, 40, -54, 6, -54, -34);
    ctx.closePath();
  };
  face();
  ctx.fillStyle = FUR;
  ctx.fill();
  ctx.save();
  face();
  ctx.clip();
  ctx.fillStyle = PATCH;
  ctx.beginPath();
  ctx.ellipse(ox * 0.3, -62, 22, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade(FUR, 0.27);
  ctx.beginPath();
  ctx.ellipse(ld > 0 ? 74 : -74, 10, 40, 100, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  face();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUT;
  ctx.stroke();
  // eyes
  const eyes = [-1, 1];
  for (const s of eyes) {
    const ex = s * 30 + ox,
      ey = -12;
    const lid = f.lid;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 19, 15 + (lid < 0 ? 4 : 0), 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f4d86a";
    ctx.fill();
    ctx.save();
    ctx.clip();
    const lx = clamp(f.lookX + tn * 0.5, -1, 1) * 6,
      ly = f.lookY * 4;
    ctx.fillStyle = "#15101a";
    const pw = 15 * f.pupil + 3,
      ph = 6 + 5 * (f.pupil - 0.4);
    rrect(ctx, ex + lx - pw, ey + ly - ph / 2, pw * 2, ph, ph / 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(ex + lx - ld * 6, ey - 6, 3, 0, Math.PI * 2);
    ctx.fill();
    // lid: skin colour cover, slanted by tilt (annoyed / smug)
    const ly0 = ey - 17 + clamp(lid, -0.2, 1.1) * 34;
    const sl = f.tilt * 9;
    ctx.fillStyle = FUR;
    ctx.beginPath();
    ctx.moveTo(ex - 24, ey - 30);
    ctx.lineTo(ex + 24, ey - 30);
    ctx.lineTo(ex + 24, ly0 + sl * s * -1 * -1);
    ctx.lineTo(ex - 24, ly0 - sl * s * -1 * -1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUT;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 19, 15 + (lid < 0 ? 4 : 0), 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(ex - 21, ly0 - sl * s * -1 * -1);
    ctx.lineTo(ex + 21, ly0 + sl * s * -1 * -1);
    ctx.stroke();
  }
  // muzzle
  const mx = ox * 0.9;
  blob(ctx, mx, 46, 28, 22, "#e3c4b0", OUT, 5);
  ctx.fillStyle = "#4a2f3a";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(mx + s * 10, 38, 4, 6, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // mouth
  const my = 58 + Math.abs(jaw) * 3;
  const sm = f.smirk;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  if (f.open > 0.08) {
    const oh = f.open * 24;
    ctx.beginPath();
    ctx.moveTo(mx - 20, my);
    ctx.quadraticCurveTo(mx, my - 4, mx + 20, my);
    ctx.quadraticCurveTo(mx, my + oh * 1.8, mx - 20, my);
    ctx.fillStyle = "#4a1522";
    ctx.fill();
    ctx.stroke();
    if (f.tongue > 0.1) {
      ctx.fillStyle = "#f0707f";
      ctx.beginPath();
      ctx.ellipse(mx, my + oh * 0.9, 10, oh * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(mx - 20, my - sm * 3);
    ctx.quadraticCurveTo(mx, my + 5 + jaw * 2, mx + 20, my - sm * 11);
    ctx.stroke();
    if (sm > 0.3) {
      ctx.beginPath();
      ctx.moveTo(mx + 22, my - sm * 11);
      ctx.lineTo(mx + 28, my - sm * 16);
      ctx.stroke();
    }
  }
  // beard (swings)
  const bs = Math.sin(t * 2.4) * 3 + jaw * 3;
  poly(ctx, [[mx - 12, 76], [mx + 12, 76], [mx + 8 + bs, 118], [mx + bs, 128], [mx - 8 + bs, 118]], "#e8dfd0", OUT, 4);
  // sunglasses (the goat has no idea where they came from)
  const sg = p.shades ?? 0;
  if (sg > 0.01) {
    ctx.save();
    const dy = (1 - sstep(sg)) * -120;
    ctx.translate(ox, dy - 12);
    ctx.fillStyle = "#14121c";
    ctx.strokeStyle = "#f2b632";
    ctx.lineWidth = 6;
    for (const s of eyes) {
      ctx.beginPath();
      ctx.moveTo(s * 30 - 28, -14);
      ctx.lineTo(s * 30 + 28, -14);
      ctx.quadraticCurveTo(s * 30 + 28, 22, s * 30, 22);
      ctx.quadraticCurveTo(s * 30 - 28, 22, s * 30 - 28, -14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "rgba(130,180,255,0.6)";
      ctx.beginPath();
      ctx.moveTo(s * 30 - 18, -8);
      ctx.lineTo(s * 30 - 6, -8);
      ctx.lineTo(s * 30 - 16, 10);
      ctx.lineTo(s * 30 - 22, 10);
      ctx.fill();
      ctx.fillStyle = "#14121c";
    }
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(4, -8);
    ctx.stroke();
    ctx.restore();
  }
  // tuft
  poly(ctx, [[-14 + ox * 0.3, -70], [0 + ox * 0.3, -96], [14 + ox * 0.3, -70]], "#e8dfd0", OUT, 4);
  void flip;
  void mix;
  void lerp;
}
