import { Ctx, V2, OL, cel, col, colA, clamp, lerp, mixHex, rotV, vnoise, sstep, TAU } from "./util";

export interface Face {
  browL: number; browR: number; // raise -1..1
  slantL: number; slantR: number; // + inner end down (anger) / - inner up (sad)
  open: number; // eye openness 0..1.25
  blink: number; // 0..1 blink amount
  eyeSmile: number; pupil: number; gx: number; gy: number;
  wet: number; tears: number;
  smileL: number; smileR: number; mw: number; mo: number; teeth: number; tongue: number; bite: number;
  cheek: number; blush: number; nose: number; worry: number; sweat: number; vein: number;
  glasses: number; redden: number; pale: number; trem: number;
}
export const NEUTRAL: Face = {
  browL: 0, browR: 0, slantL: 0, slantR: 0, open: 1, blink: 0, eyeSmile: 0, pupil: 1, gx: 0, gy: 0,
  wet: 0, tears: 0, smileL: 0, smileR: 0, mw: 1, mo: 0, teeth: 0, tongue: 0, bite: 0,
  cheek: 0, blush: 0, nose: 0, worry: 0, sweat: 0, vein: 0, glasses: 0, redden: 0, pale: 0, trem: 0,
};
export const FACE_KEYS = Object.keys(NEUTRAL) as (keyof Face)[];

export const SKIN = "#E7AA76";
export const SKIN_SH = "#C57F52";
export const HAIR = "#262B4D";
export const HAIR_SH = "#12142A";
export const HAIR_HI = "#58649E";

export interface HeadOpts {
  t: number; turn: number; pitch: number; light: V2; back?: boolean; tuft: V2; k?: number;
}

const headPath = (c: Ctx) => {
  c.moveTo(0, -112);
  c.bezierCurveTo(62, -112, 104, -76, 104, -12);
  c.bezierCurveTo(104, 52, 68, 114, 0, 114);
  c.bezierCurveTo(-68, 114, -104, 52, -104, -12);
  c.bezierCurveTo(-104, -76, -62, -112, 0, -112);
  c.closePath();
};

export function drawHead(c: Ctx, hx: number, hy: number, rot: number, F: Face, o: HeadOpts) {
  c.save();
  c.translate(hx, hy);
  c.rotate(rot);
  const Lh = rotV(o.light, -rot);
  const skin = mixHex(mixHex(SKIN, "#F6E8D8", F.pale * 0.75), "#EB6A52", F.redden * 0.6);
  const skinSh = mixHex(mixHex(SKIN_SH, "#D9C3AE", F.pale * 0.75), "#C24A3A", F.redden * 0.6);
  const tuft = o.tuft;

  // ears
  for (const s of [-1, 1]) {
    if (!o.back && ((s > 0 && o.turn > 0.55) || (s < 0 && o.turn < -0.55))) continue;
    cel(c, (cc) => cc.ellipse(s * 101, 8, 15, 25, 0, 0, TAU), { fill: skin, shade: skinSh, light: Lh, k: 7, ol: OL, lw: 6 });
  }

  if (o.back) {
    // back of head: full hair
    cel(c, headPath, { fill: HAIR, shade: HAIR_SH, light: Lh, k: 30, ol: OL, lw: 7 });
    c.strokeStyle = col(HAIR_HI); c.lineWidth = 6; c.lineCap = "round";
    c.beginPath(); c.moveTo(-50, -80); c.quadraticCurveTo(-10, -96, 38, -78); c.stroke();
    c.strokeStyle = col(OL); c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, -100); c.quadraticCurveTo(10, -40, -6, 20); c.stroke();
    c.beginPath(); c.moveTo(-60, -20); c.quadraticCurveTo(-56, 30, -36, 62); c.stroke();
    c.beginPath(); c.moveTo(60, -20); c.quadraticCurveTo(56, 30, 40, 62); c.stroke();
    // quiff tip silhouette
    cel(c, (cc) => { cc.moveTo(-40, -106); cc.quadraticCurveTo(0 + tuft[0], -176 + tuft[1], 70, -96); cc.quadraticCurveTo(20, -112, -40, -106); }, { fill: HAIR, shade: HAIR_SH, light: Lh, k: 10, ol: OL, lw: 6 });
    c.restore();
    return;
  }

  // head
  cel(c, headPath, { fill: skin, shade: skinSh, light: Lh, k: 30, ol: OL, lw: 7 });

  const fx = o.turn * 32;
  const fy = o.pitch * 16;
  const eyeY = fy - 6;
  const sxL = 1 + 0.06 * Math.max(0, o.turn) - 0.3 * Math.max(0, -o.turn);
  const sxR = 1 + 0.06 * Math.max(0, -o.turn) - 0.3 * Math.max(0, o.turn);
  const exL = fx - 40 + 9 * Math.max(0, -o.turn), exR = fx + 40 - 9 * Math.max(0, o.turn);

  // blush
  if (F.blush > 0.02) {
    c.fillStyle = colA("#FF6F7D", 0.62 * clamp(F.blush, 0, 1));
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(fx + s * 60, fy + 34, 22, 13, 0, 0, TAU); c.fill(); }
  }

  const eyeSkin = skin;
  drawEye(c, exL, eyeY, -1, F, o, Lh, sxL, eyeSkin, skinSh);
  drawEye(c, exR, eyeY, 1, F, o, Lh, sxR, eyeSkin, skinSh);

  // hair (fringe + quiff) – drawn before brows so brows can ride up over it in cartoon style
  drawHair(c, Lh, tuft);

  // brows
  const tr = F.trem * 2.5;
  drawBrow(c, exL, eyeY, -1, F.browL, F.slantL, vnoise(o.t * 26) * tr);
  drawBrow(c, exR, eyeY, 1, F.browR, F.slantR, vnoise(o.t * 26 + 9) * tr);

  // forehead worry lines
  if (F.worry > 0.05) {
    c.strokeStyle = col(SKIN_SH); c.lineWidth = 4; c.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      const y = eyeY - 70 + i * 11 - F.browL * 8;
      c.moveTo(fx - 34 + i * 3, y); c.quadraticCurveTo(fx, y - 6 * F.worry, fx + 34 - i * 3, y);
      c.globalAlpha = clamp(F.worry * 1.2 - i * 0.12, 0, 1); c.stroke(); c.globalAlpha = 1;
    }
  }

  // nose
  const nx = fx + o.turn * 14, ny = fy + 28 - F.nose * 6;
  c.strokeStyle = col("#A9602F"); c.lineWidth = 5; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); c.moveTo(nx - 4, ny - 18); c.quadraticCurveTo(nx - 13, ny + 4, nx + 8, ny + 6); c.stroke();
  if (F.nose > 0.05) {
    c.lineWidth = 4; c.globalAlpha = clamp(F.nose, 0, 1);
    for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(nx - 18, ny - 26 + i * 8); c.lineTo(nx - 4, ny - 22 + i * 8); c.moveTo(nx + 18, ny - 26 + i * 8); c.lineTo(nx + 4, ny - 22 + i * 8); c.stroke(); }
    c.globalAlpha = 1;
  }

  drawMouth(c, fx + o.turn * 6, fy + 68, F, o, skinSh);

  // sweat drops (cartoon)
  if (F.sweat > 0.03) {
    for (let i = 0; i < 3; i++) {
      const ph = (o.t * 0.8 + i * 0.37) % 1;
      const x = fx + 84 - i * 6 + ph * 8, y = -86 + i * 22 + ph * ph * 70;
      c.globalAlpha = clamp(F.sweat * 1.5, 0, 1) * (1 - ph * ph);
      cel(c, (cc) => { cc.moveTo(x, y - 14); cc.quadraticCurveTo(x + 11, y + 4, x, y + 10); cc.quadraticCurveTo(x - 11, y + 4, x, y - 14); }, { fill: "#8FD7FF", ol: OL, lw: 3.5 });
      c.globalAlpha = 1;
    }
  }
  // rage vein
  if (F.vein > 0.05) {
    const p = 1 + Math.sin(o.t * 22) * 0.12;
    c.save(); c.translate(fx + 66, -84); c.scale(p * F.vein, p * F.vein);
    c.strokeStyle = col("#E0302F"); c.lineWidth = 6; c.lineCap = "round";
    c.beginPath(); c.moveTo(-14, -2); c.quadraticCurveTo(-4, -12, -4, -22); c.moveTo(14, -2); c.quadraticCurveTo(4, -12, 4, -22);
    c.moveTo(-14, 6); c.quadraticCurveTo(-4, 14, -4, 24); c.moveTo(14, 6); c.quadraticCurveTo(4, 14, 4, 24); c.stroke();
    c.restore();
  }

  // sunglasses (drop in from above)
  if (F.glasses > 0.01) drawGlasses(c, exL, exR, eyeY, F.glasses, o.t, sxL, sxR);

  // tears (obey gravity)
  if (F.tears > 0.02) {
    for (const [ex, s, sx] of [[exL, -1, sxL], [exR, 1, sxR]] as [number, number, number][]) {
      const baseX = ex + s * 4 * sx, baseY = eyeY + 26;
      c.fillStyle = colA("#BFE8FF", 0.9 * clamp(F.tears * 1.4, 0, 1));
      c.beginPath(); c.moveTo(baseX - 5, baseY); c.lineTo(baseX + 5, baseY);
      const len = 30 + F.tears * 60; c.lineTo(baseX + s * 6 + 3, baseY + len); c.lineTo(baseX + s * 6 - 3, baseY + len); c.closePath(); c.fill();
      for (let i = 0; i < 2; i++) {
        const ph = ((o.t * (0.65 + 0.3 * F.tears) + i * 0.5 + (s > 0 ? 0.23 : 0)) % 1);
        const y = baseY + ph * ph * (90 + 90 * F.tears), x = baseX + s * (6 + ph * 7);
        c.globalAlpha = clamp(F.tears * 1.6, 0, 1) * (1 - sstep(0.85, 1, ph));
        cel(c, (cc) => { cc.moveTo(x, y - 14); cc.quadraticCurveTo(x + 10, y + 3, x, y + 9); cc.quadraticCurveTo(x - 10, y + 3, x, y - 14); }, { fill: "#A8E0FF", ol: OL, lw: 3.5 });
        c.fillStyle = "#fff"; c.beginPath(); c.arc(x - 3, y, 2.4, 0, TAU); c.fill();
        c.globalAlpha = 1;
      }
    }
  }
  c.restore();
}

function drawEye(c: Ctx, cx: number, cy: number, side: number, F: Face, o: HeadOpts, L: V2, sx: number, skin: string, skinSh: string) {
  const rx = 24 * sx;
  const op = clamp(F.open * (1 - F.blink), 0, 1.3);
  const ry = 29 * (op > 1 ? 1 + (op - 1) * 0.55 : 1);
  const slant = side < 0 ? F.slantL : F.slantR;
  const ell = (cc: Ctx) => cc.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  c.save();
  c.beginPath(); ell(c); c.clip();
  // sclera with its one hard shadow
  cel(c, ell, { fill: "#FFFFFF", shade: "#D6DAEE", light: L, k: 7 });
  // iris
  const gx = clamp(F.gx, -1, 1), gy = clamp(F.gy, -1, 1);
  const ix = cx + gx * 10 * sx + side * -1.5, iy = cy + gy * 11 + 2;
  const ir = 16.5 * (0.82 + 0.18 * F.pupil);
  c.fillStyle = col("#5A3322"); c.beginPath(); c.ellipse(ix, iy, ir * sx * 0.95, ir, 0, 0, TAU); c.fill();
  c.fillStyle = col("#1A0E10"); c.beginPath(); c.ellipse(ix, iy, 8.5 * F.pupil * sx, 8.5 * F.pupil, 0, 0, TAU); c.fill();
  // catchlight (consistent with light direction)
  c.fillStyle = "#fff"; c.beginPath(); c.arc(ix + L[0] * 6.5, iy + L[1] * 6.5, 5.4, 0, TAU); c.fill();
  c.beginPath(); c.arc(ix - L[0] * 6, iy - L[1] * 6, 2.4, 0, TAU); c.fill();
  // wet waterline
  if (F.wet > 0.03) {
    c.fillStyle = colA("#BEE7FF", 0.85);
    c.beginPath(); c.ellipse(cx, cy + ry * 0.92 - F.wet * 9, rx * 1.05, 6 + F.wet * 11, 0, 0, TAU); c.fill();
    c.fillStyle = "#fff"; c.globalAlpha = clamp(F.wet * 1.3, 0, 1);
    c.beginPath(); c.arc(ix - 7, iy + 12, 3.2 + F.wet * 1.6, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
  // upper lid
  const lidBase = cy - ry + (1 - Math.min(op, 1)) * ry * 1.45;
  const xi = cx - side * rx, xo = cx + side * rx;
  const yi = lidBase + slant * 20, yo = lidBase - slant * 9;
  const m = (yo - yi) / (xo - xi || 1e-6);
  const yAt = (x: number) => yi + m * (x - xi);
  const xa = xi - side * 14, xb = xo + side * 14;
  c.fillStyle = col(skin);
  c.beginPath(); c.moveTo(xa, yAt(xa)); c.lineTo(xb, yAt(xb)); c.lineTo(xb, cy - ry - 40); c.lineTo(xa, cy - ry - 40); c.closePath(); c.fill();
  // lid shadow (one hard band)
  c.fillStyle = col(skinSh);
  c.beginPath(); c.moveTo(xa, yAt(xa)); c.lineTo(xb, yAt(xb)); c.lineTo(xb, yAt(xb) - 7); c.lineTo(xa, yAt(xa) - 7); c.closePath(); c.fill();
  // lower lid push (smile eyes)
  if (F.eyeSmile > 0.02) {
    c.fillStyle = col(skin);
    c.beginPath(); c.ellipse(cx, cy + ry * (1.55 - F.eyeSmile * 1.0), rx * 1.4, ry * 1.05, 0, 0, TAU); c.fill();
    c.strokeStyle = col(OL); c.lineWidth = 5; c.beginPath(); c.ellipse(cx, cy + ry * (1.55 - F.eyeSmile * 1.0), rx * 1.4, ry * 1.05, 0, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  }
  // lid line
  c.strokeStyle = col(OL); c.lineWidth = 8; c.lineCap = "round";
  c.beginPath(); c.moveTo(xo, yo); c.quadraticCurveTo((xi + xo) / 2, (yi + yo) / 2 + (1 - Math.min(op, 1)) * 14, xi, yi); c.stroke();
  c.restore();
  // outline
  c.strokeStyle = col(OL); c.lineWidth = 4.5;
  c.beginPath(); ell(c); c.stroke();
  // lash flick on outer corner
  c.lineWidth = 6; c.lineCap = "round";
  c.beginPath(); c.moveTo(xo, yo + 1); c.lineTo(xo + side * 9, yo - 6); c.stroke();
}

function drawBrow(c: Ctx, ex: number, ey: number, side: number, raise: number, slant: number, tr: number) {
  const by = ey - 29 - 21 - raise * 28 + tr;
  const xo = ex + side * 34, xi = ex - side * 30;
  const yi = by + slant * 21, yo = by - slant * 8 + (slant < 0 ? 3 : 0);
  c.strokeStyle = col(HAIR_SH); c.lineCap = "round"; c.lineJoin = "round";
  const cy = (yi + yo) / 2 - 9 + slant * 3;
  c.lineWidth = 15; c.beginPath(); c.moveTo(xi, yi); c.quadraticCurveTo((xi + xo) / 2 - side * 2, cy, (xi * 0.25 + xo * 0.75), yo * 0.8 + cy * 0.2 + 1); c.stroke();
  c.lineWidth = 10; c.beginPath(); c.moveTo((xi * 0.3 + xo * 0.7), yo * 0.85 + cy * 0.15 + 1); c.lineTo(xo, yo + 1); c.stroke();
}

function drawMouth(c: Ctx, mx: number, my: number, F: Face, o: HeadOpts, skinSh: string) {
  const hw = 31 * F.mw;
  const j = F.trem * 2.4;
  const jx = vnoise(o.t * 28 + 3) * j, jy = vnoise(o.t * 31 + 7) * j;
  const yL = my - F.smileL * 15 + jy, yR = my - F.smileR * 15 - jy * 0.6;
  const xL = mx - hw + jx, xR = mx + hw + jx;
  const open = F.mo * 46;
  const sm = (F.smileL + F.smileR) / 2;
  c.lineCap = "round"; c.lineJoin = "round";
  if (open < 2.5) {
    const mid = my + sm * 9 + jy;
    const ctrl = 2 * mid - (yL + yR) / 2;
    c.strokeStyle = col(OL); c.lineWidth = 7;
    c.beginPath(); c.moveTo(xL, yL); c.quadraticCurveTo(mx + jx, ctrl, xR, yR); c.stroke();
    if (F.bite > 0.05) {
      c.fillStyle = "#fff"; c.strokeStyle = col(OL); c.lineWidth = 3.5;
      c.beginPath(); c.roundRect(mx - 14, mid - 2, 28, 13 * F.bite, 4); c.fill(); c.stroke();
    }
    if (F.teeth > 0.1 && sm > 0.3) { // closed-teeth grin
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(xL + 4, yL + 2); c.quadraticCurveTo(mx, ctrl + 14, xR - 4, yR + 2); c.quadraticCurveTo(mx, ctrl - 3, xL + 4, yL + 2); c.fill();
      c.beginPath(); c.moveTo(xL, yL); c.quadraticCurveTo(mx + jx, ctrl, xR, yR); c.stroke();
    }
  } else {
    const midU = my - 2 + sm * 5 + jy;
    const midL = my + open + sm * 6;
    const cu = 2 * midU - (yL + yR) / 2, cl = 2 * midL - (yL + yR) / 2;
    const path = (cc: Ctx) => { cc.moveTo(xL, yL); cc.quadraticCurveTo(mx + jx, cu, xR, yR); cc.quadraticCurveTo(mx + jx, cl, xL, yL); cc.closePath(); };
    c.save();
    c.beginPath(); path(c); c.clip();
    c.fillStyle = col("#5E1B28"); c.fillRect(xL - 10, my - 60, hw * 2 + 20, 200);
    if (F.tongue > 0.02 || open > 14) {
      c.fillStyle = col("#E36F7C"); c.beginPath(); c.ellipse(mx + jx, midL + 4 - Math.min(open * 0.22, 9), hw * 0.62, Math.max(6, open * 0.38), 0, 0, TAU); c.fill();
    }
    if (F.teeth > 0.02 || open > 9) {
      const th = Math.min(open * 0.46, 16) + F.teeth * 8;
      c.fillStyle = "#FFFFFF"; c.fillRect(xL - 6, my - 40, hw * 2 + 12, 40 + th + sm * 3 - 2 + (midU - my));
      c.fillStyle = col("#D6DAEE"); c.fillRect(xL - 6, my + th + sm * 3 - 4 + (midU - my) - 3, hw * 2 + 12, 3);
    }
    c.restore();
    c.strokeStyle = col(OL); c.lineWidth = 7; c.beginPath(); path(c); c.stroke();
  }
  if (sm > 0.45) { // cheek crease beside smile
    c.strokeStyle = col(skinSh); c.lineWidth = 4.5;
    for (const [x, y, s] of [[xL, yL, -1], [xR, yR, 1]] as [number, number, number][]) {
      c.beginPath(); c.arc(x + s * 3, y - 2, 10 + sm * 4, s > 0 ? -0.9 : Math.PI - 0.1 - 0.9 + 0.2, s > 0 ? 0.9 : Math.PI + 0.9, false); c.stroke();
    }
  }
}

function drawGlasses(c: Ctx, exL: number, exR: number, ey: number, g: number, t: number, sxL: number, sxR: number) {
  const drop = (1 - sstep(0, 1, g)) * -330;
  const y = ey + 3 + drop;
  c.save();
  c.lineJoin = "round"; c.lineCap = "round";
  // arms
  c.strokeStyle = col("#0C0C14"); c.lineWidth = 9;
  c.beginPath(); c.moveTo(exL - 40 * sxL, y - 2); c.lineTo(-104, y - 4); c.moveTo(exR + 40 * sxR, y - 2); c.lineTo(104, y - 4); c.stroke();
  const lens = (cx: number, sx: number) => (cc: Ctx) => { cc.moveTo(cx - 40 * sx, y - 22); cc.lineTo(cx + 40 * sx, y - 22); cc.quadraticCurveTo(cx + 44 * sx, y + 8, cx + 24 * sx, y + 28); cc.quadraticCurveTo(cx, y + 34, cx - 24 * sx, y + 28); cc.quadraticCurveTo(cx - 44 * sx, y + 8, cx - 40 * sx, y - 22); cc.closePath(); };
  for (const [cx, sx] of [[exL, sxL], [exR, sxR]] as [number, number][]) {
    cel(c, lens(cx, sx), { fill: "#101018", ol: "#05050A", lw: 8 });
    c.save(); c.beginPath(); lens(cx, sx)(c); c.clip();
    const sw = ((t * 0.5) % 2) * 120 - 60;
    c.fillStyle = "rgba(255,255,255,0.78)";
    c.beginPath(); c.moveTo(cx - 30 * sx + sw * 0.2, y - 24); c.lineTo(cx - 16 * sx + sw * 0.2, y - 24); c.lineTo(cx - 34 * sx + sw * 0.2, y + 30); c.lineTo(cx - 48 * sx + sw * 0.2, y + 30); c.fill();
    c.fillStyle = "rgba(255,255,255,0.35)";
    c.beginPath(); c.moveTo(cx - 8 * sx, y - 24); c.lineTo(cx + 0 * sx, y - 24); c.lineTo(cx - 18 * sx, y + 30); c.lineTo(cx - 26 * sx, y + 30); c.fill();
    c.restore();
  }
  c.strokeStyle = col("#05050A"); c.lineWidth = 8;
  c.beginPath(); c.moveTo(exL + 36 * sxL, y - 14); c.quadraticCurveTo((exL + exR) / 2, y - 24, exR - 36 * sxR, y - 14); c.stroke();
  // ting sparkle when it lands
  if (g > 0.98) {
    const sp = sstep(0.98, 1, g);
    c.fillStyle = "#fff"; c.translate(exL - 22, y - 16);
    c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 4 : 16 * sp; const a = i * Math.PI / 4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.globalAlpha = 0.9 * (1 - sp * 0.2); c.fill();
  }
  c.restore();
}

function drawHair(c: Ctx, L: V2, tuft: V2) {
  const path = (cc: Ctx) => {
    cc.moveTo(-106, -8);
    cc.bezierCurveTo(-116, -80, -76, -130, -10, -128);
    cc.bezierCurveTo(10 + tuft[0] * 0.3, -150 + tuft[1] * 0.4, 54 + tuft[0] * 0.8, -178 + tuft[1], 82 + tuft[0], -150 + tuft[1]);
    cc.bezierCurveTo(76 + tuft[0] * 0.6, -128 + tuft[1] * 0.5, 100, -112, 106, -56);
    cc.lineTo(108, -8);
    cc.lineTo(94, -50); cc.lineTo(86, -88);
    cc.lineTo(64, -72); cc.lineTo(46, -98);
    cc.lineTo(24, -78); cc.lineTo(-2, -102);
    cc.lineTo(-24, -80); cc.lineTo(-48, -100);
    cc.lineTo(-68, -72); cc.lineTo(-90, -82);
    cc.lineTo(-95, -46);
    cc.closePath();
  };
  cel(c, path, { fill: HAIR, shade: HAIR_SH, light: L, k: 26, ol: OL, lw: 7 });
  c.strokeStyle = col(HAIR_HI); c.lineWidth = 7; c.lineCap = "round";
  c.beginPath(); c.moveTo(-70, -98); c.quadraticCurveTo(-30, -122, 18, -116); c.stroke();
  c.beginPath(); c.moveTo(24 + tuft[0] * 0.5, -132 + tuft[1] * 0.5); c.quadraticCurveTo(48 + tuft[0] * 0.7, -148 + tuft[1] * 0.8, 62 + tuft[0] * 0.8, -140 + tuft[1] * 0.8); c.stroke();
}

export { lerp };
