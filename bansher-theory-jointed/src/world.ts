import type { C } from "./rig";

export interface Cam { x: number; y: number; zoom: number; shake: number }
export type BG = "market" | "paris" | "street";
export const W = 540, H = 960, GROUND_TOP = -24;
export const FONT = "'HindSiliguri', 'Noto Sans Bengali', sans-serif";
const OL = "#1a1420";
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function bands(ctx: C, cols: string[], from = 0, to = H) {
  const h = (to - from) / cols.length;
  cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, from + i * h, W, h + 1); });
}

function stalk(ctx: C, x: number, base: number, h: number, w: number, sway: number, fill: string, shade: string, node: string, outline: boolean) {
  const seg = 95; const n = Math.ceil(h / seg);
  for (let j = 0; j < n; j++) {
    const y0 = base - j * seg, y1 = base - Math.min(h, (j + 1) * seg);
    const k0 = (j * seg) / h, k1 = Math.min(1, ((j + 1) * seg) / h);
    const x0 = x + sway * k0 * k0 * 40, x1 = x + sway * k1 * k1 * 40;
    ctx.beginPath(); ctx.moveTo(x0 - w / 2, y0); ctx.lineTo(x1 - w / 2, y1); ctx.lineTo(x1 + w / 2, y1); ctx.lineTo(x0 + w / 2, y0); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(x0 - w / 2, y0); ctx.lineTo(x1 - w / 2, y1); ctx.lineTo(x1 - w * 0.12, y1); ctx.lineTo(x0 - w * 0.12, y0); ctx.fill();
    if (outline) { ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke(); }
    ctx.fillStyle = node; ctx.fillRect(x1 - w / 2 - 2, y1 - 3, w + 4, 6);
  }
}

function leaf(ctx: C, x: number, y: number, len: number, ang: number, col: string) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -len * 0.16, len, 0); ctx.quadraticCurveTo(len * 0.5, len * 0.1, 0, 0); ctx.fillStyle = col; ctx.fill();
  ctx.restore();
}

function circle(ctx: C, x: number, y: number, r: number, fill: string, ol = 0) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); if (ol) { ctx.lineWidth = ol; ctx.strokeStyle = OL; ctx.stroke(); } }

function wheel(ctx: C, x: number, y: number, r: number, rot: number) {
  circle(ctx, x, y, r, "#1d1a26"); circle(ctx, x, y, r * 0.62, "#9a97a8");
  ctx.strokeStyle = "#1d1a26"; ctx.lineWidth = 2.5;
  for (let i = 0; i < 6; i++) { const a = rot + (i * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62); ctx.stroke(); }
  circle(ctx, x, y, r * 0.16, "#1d1a26");
}

// ───────────────────────── SKY (screen space)
export function drawSky(ctx: C, bg: BG, cam: Cam, t: number) {
  if (bg === "market") {
    bands(ctx, ["#0d2733", "#123743", "#1a4c52", "#256a62", "#348574"]);
    const mx = 400 - cam.x * 0.03;
    circle(ctx, mx, 170, 54, "#fbf4c9"); circle(ctx, mx + 18, 160, 46, "#16414a");
    circle(ctx, mx, 170, 54, "rgba(255,255,255,0)");
    ctx.fillStyle = "rgba(251,244,201,.07)"; ctx.beginPath(); ctx.arc(mx, 170, 90, 0, 7); ctx.fill();
    for (let i = 0; i < 26; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 3); ctx.fillStyle = `rgba(255,255,230,${0.3 + tw * 0.5})`; ctx.fillRect(hash(i) * W, hash(i + 40) * 380, 2, 2); }
  } else if (bg === "paris") {
    bands(ctx, ["#5dbcf7", "#7accfa", "#9ddbfc", "#c3ebfd", "#e3f6ff"]);
    const sx = 120 - cam.x * 0.02;
    ctx.fillStyle = "rgba(255,244,176,.35)"; ctx.beginPath(); ctx.arc(sx, 190, 84 + Math.sin(t * 2) * 3, 0, 7); ctx.fill();
    circle(ctx, sx, 190, 52, "#fff3b0");
    // clouds drifting
    for (let i = 0; i < 6; i++) {
      const cx = ((hash(i) * 900 + t * (8 + i * 2) - cam.x * 0.08) % 760) - 110; const cy = 90 + hash(i + 9) * 560;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(cx, cy, 56, 22, 0, 0, 7); ctx.ellipse(cx + 34, cy + 6, 44, 18, 0, 0, 7); ctx.ellipse(cx - 34, cy + 8, 40, 16, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#d9ecf9"; ctx.beginPath(); ctx.ellipse(cx, cy + 14, 60, 8, 0, 0, 7); ctx.fill();
    }
    // birds
    ctx.strokeStyle = "#31435a"; ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i++) { const bx = ((t * 40 + i * 120) % 700) - 80, by = 140 + i * 38 + Math.sin(t * 3 + i) * 8, fl = Math.sin(t * 12 + i) * 6; ctx.beginPath(); ctx.moveTo(bx - 10, by - fl); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by); ctx.quadraticCurveTo(bx + 4, by - 4, bx + 10, by - fl); ctx.stroke(); }
  } else {
    bands(ctx, ["#2e2457", "#4a2f78", "#7c3d86", "#bf5586", "#f08a6c", "#ffb572"]);
    circle(ctx, 360 - cam.x * 0.02, 600, 84, "#ffd890"); circle(ctx, 360 - cam.x * 0.02, 600, 64, "#ffe9b8");
    ctx.fillStyle = "rgba(255,255,255,.08)";
    for (let i = 0; i < 4; i++) { const cx = ((hash(i + 3) * 800 + t * 6) % 700) - 80; ctx.beginPath(); ctx.ellipse(cx, 150 + i * 70, 90, 14, 0, 0, 7); ctx.fill(); }
  }
}

// ───────────────────────── WORLD BACK LAYERS (world space, ground at y=0)
function par(ctx: C, cam: Cam, f: number, fn: () => void) { ctx.save(); ctx.translate(cam.x * (1 - f), 0); fn(); ctx.restore(); }

export interface Opts { grow: number; tint: number }

export function drawBack(ctx: C, bg: BG, cam: Cam, t: number, o: Opts) {
  const L = cam.x - 700 / cam.zoom - 200, R = cam.x + 700 / cam.zoom + 200;
  if (bg === "market") {
    par(ctx, cam, 0.35, () => {
      ctx.fillStyle = "#10333a"; ctx.beginPath(); ctx.moveTo(-2400, 0);
      for (let x = -2400; x <= 2400; x += 80) ctx.lineTo(x, -150 - 70 * Math.sin(x * 0.006) - 40 * Math.sin(x * 0.017));
      ctx.lineTo(2400, 0); ctx.fill();
    });
    par(ctx, cam, 0.5, () => { for (let x = -1400; x < 1400; x += 44) { const i = Math.round(x / 44); stalk(ctx, x, 0, 330 + hash(i) * 200, 13, Math.sin(t * 1.3 + i), "#175544", "#124638", "#0f3a2f", false); } });
    par(ctx, cam, 0.75, () => { for (let x = -1500; x < 1500; x += 78) { const i = Math.round(x / 78); stalk(ctx, x, 0, 420 + hash(i + 5) * 260, 22, Math.sin(t * 1.1 + i * 1.7), "#2c8a50", "#216d3e", "#18532e", false); } });
    // far rickshaw crossing
    par(ctx, cam, 0.9, () => {
      const rx = ((t * 52) % 1500) - 700 + cam.x * 0.1; const y = GROUND_TOP + 6;
      wheel(ctx, rx - 30, y - 24, 24, -t * 4.6); wheel(ctx, rx + 46, y - 20, 20, -t * 5.4);
      ctx.fillStyle = "#e85d75"; ctx.beginPath(); ctx.roundRect(rx - 40, y - 78, 70, 36, 6); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.moveTo(rx - 44, y - 78); ctx.quadraticCurveTo(rx - 4, y - 120, rx + 34, y - 78); ctx.closePath(); ctx.fill(); ctx.stroke();
      circle(ctx, rx + 48, y - 74, 9, "#1d1a26"); ctx.fillStyle = "#1d1a26"; ctx.fillRect(rx + 40, y - 66, 16, 26);
    });
    // stall
    const sx = 250;
    ctx.save();
    ctx.fillStyle = "#6e4a31"; ctx.fillRect(sx - 120, -210, 12, 210); ctx.fillRect(sx + 108, -210, 12, 210);
    ctx.fillStyle = "#a56b45"; ctx.fillRect(sx - 120, -70, 240, 70); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.strokeRect(sx - 120, -70, 240, 70);
    ctx.fillStyle = "#8a5736"; for (let i = 1; i < 6; i++) ctx.fillRect(sx - 120 + i * 40, -70, 3, 70);
    ctx.beginPath(); ctx.moveTo(sx - 150, -200); ctx.lineTo(sx + 150, -200); ctx.lineTo(sx + 125, -250); ctx.lineTo(sx - 125, -250); ctx.closePath(); ctx.fillStyle = "#d9534f"; ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#f4e7d3"; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(sx - 150 + i * 50, -200); ctx.lineTo(sx - 125 + i * 50, -200); ctx.lineTo(sx - 125 + i * 50 - 25 * (i % 2 ? 0 : 0), -250); ctx.lineTo(sx - 125 + (i - 1) * 50 + 25, -250); ctx.fill(); }
    ctx.restore();
    // sign
    ctx.save(); ctx.translate(sx, -150); ctx.rotate(Math.sin(t * 1.6) * 0.015);
    ctx.fillStyle = "#3a2417"; ctx.beginPath(); ctx.roundRect(-82, -26, 164, 52, 8); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = `700 30px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("বাঁশ বাজার", 0, 3);
    ctx.restore();
    // lantern
    const lx = sx - 100, sw = Math.sin(t * 1.9) * 0.12;
    ctx.save(); ctx.translate(lx, -200); ctx.rotate(sw); ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
    const fl = 0.8 + 0.2 * Math.sin(t * 23) * Math.sin(t * 7.3);
    ctx.fillStyle = `rgba(255,190,80,${0.2 * fl})`; ctx.beginPath(); ctx.arc(0, 40, 70, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-12, 22, 24, 34, 8); fillO(ctx, `rgba(255,${170 + 40 * fl | 0},60,1)`); ctx.restore();
    // bamboo bundles
    for (let b = 0; b < 3; b++) {
      const bx = 410 + b * 70;
      for (let i = 0; i < 6; i++) { const lean = -0.1 - b * 0.03 + i * 0.012; ctx.save(); ctx.translate(bx + i * 9, 0); ctx.rotate(lean); stalk(ctx, 0, 0, 250 - i * 6, 15, 0, "#8fd16a", "#6db44c", "#3f8f2c", true); ctx.restore(); }
    }
    // ground
    ctx.fillStyle = "#7a5336"; ctx.fillRect(L, GROUND_TOP, R - L, 1500);
    ctx.fillStyle = "#946843"; ctx.fillRect(L, GROUND_TOP, R - L, 18);
    ctx.fillStyle = "#6a462c"; for (let x = Math.floor(L / 140) * 140; x < R; x += 140) { const i = x / 140; ctx.beginPath(); ctx.ellipse(x + hash(i) * 60, 40 + hash(i + 3) * 60, 18, 5, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(L, GROUND_TOP + 18, R - L, 3);
  } else if (bg === "paris") {
    // far skyline
    par(ctx, cam, 0.55, () => {
      for (let x = -1800; x < 1800; x += 95) {
        const i = Math.round(x / 95); const h = 120 + hash(i) * 70;
        ctx.fillStyle = "#ece0c4"; ctx.fillRect(x, GROUND_TOP - h, 90, h);
        ctx.fillStyle = "#c9d3e6"; ctx.beginPath(); ctx.moveTo(x - 4, GROUND_TOP - h); ctx.lineTo(x + 12, GROUND_TOP - h - 28); ctx.lineTo(x + 78, GROUND_TOP - h - 28); ctx.lineTo(x + 94, GROUND_TOP - h); ctx.fill();
        ctx.fillStyle = "#b8a98a"; ctx.fillRect(x, GROUND_TOP - h, 90, 6);
        ctx.fillStyle = "#7f9bc4"; for (let wy = 0; wy < h - 20; wy += 34) for (let wx = 10; wx < 80; wx += 26) ctx.fillRect(x + wx, GROUND_TOP - h + 18 + wy, 12, 20);
      }
    });
    par(ctx, cam, 0.8, () => { for (let x = -1500; x < 1500; x += 190) { const i = x / 190; ctx.fillStyle = "#6b4a32"; ctx.fillRect(x + 80, GROUND_TOP - 40, 10, 40); circle(ctx, x + 85, GROUND_TOP - 80, 42 + hash(i) * 10, "#4aa85a"); circle(ctx, x + 98, GROUND_TOP - 70, 28, "#3c8f4a"); } });
    // Eiffel
    par(ctx, cam, 0.95, () => eiffel(ctx, -260, GROUND_TOP, 440, t));
    // car crossing
    par(ctx, cam, 0.95, () => {
      const cx = ((t * 70) % 1700) - 800; const y = GROUND_TOP + 2;
      ctx.fillStyle = "#3d7be0"; ctx.beginPath(); ctx.roundRect(cx - 60, y - 44, 120, 30, 8); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke();
      ctx.fillStyle = "#3d7be0"; ctx.beginPath(); ctx.moveTo(cx - 34, y - 44); ctx.lineTo(cx - 20, y - 68); ctx.lineTo(cx + 24, y - 68); ctx.lineTo(cx + 40, y - 44); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#bfe6ff"; ctx.fillRect(cx - 18, y - 63, 16, 16); ctx.fillRect(cx + 2, y - 63, 20, 16);
      wheel(ctx, cx - 36, y - 14, 15, t * 9); wheel(ctx, cx + 38, y - 14, 15, t * 9);
    });
    // giant bamboo tower
    giantBamboo(ctx, 200, GROUND_TOP, o.grow, t);
    // plaza
    ctx.fillStyle = "#d4c8ae"; ctx.fillRect(L, GROUND_TOP, R - L, 1500);
    ctx.fillStyle = "#ece2cb"; ctx.fillRect(L, GROUND_TOP, R - L, 18);
    ctx.fillStyle = "#c2b597"; for (let x = Math.floor(L / 120) * 120; x < R; x += 120) ctx.fillRect(x, 60, 70, 4);
    ctx.fillStyle = "rgba(0,0,0,.12)"; ctx.fillRect(L, GROUND_TOP + 18, R - L, 3);
    // dust at tower base while growing
    if (o.grow > 0 && o.grow < 1) for (let i = 0; i < 9; i++) { const k = (t * 1.5 + i / 9) % 1; ctx.fillStyle = `rgba(230,220,200,${0.6 * (1 - k)})`; circle(ctx, 200 + (hash(i) - 0.5) * 220, GROUND_TOP - k * 60, 16 + k * 30, `rgba(230,220,200,${0.6 * (1 - k)})`); }
  } else {
    // dusk city
    par(ctx, cam, 0.4, () => {
      for (let x = -1800; x < 1800; x += 110) {
        const i = Math.round(x / 110); const h = 220 + hash(i) * 260;
        ctx.fillStyle = "#2a1d4a"; ctx.fillRect(x, GROUND_TOP - h, 104, h);
        for (let wy = 0; wy < h - 30; wy += 36) for (let wx = 12; wx < 90; wx += 26) { const lit = hash(i * 31 + wy + wx) > 0.55; ctx.fillStyle = lit ? (Math.sin(t * 0.7 + wx + wy) > 0.97 ? "#8a6a3a" : "#ffcf7a") : "#3a2c63"; ctx.fillRect(x + wx, GROUND_TOP - h + 20 + wy, 12, 20); }
      }
    });
    par(ctx, cam, 0.8, () => {
      for (let x = -1700; x < 1700; x += 230) {
        const i = Math.round(x / 230); const h = 150 + hash(i + 8) * 90;
        ctx.fillStyle = "#3b2a63"; ctx.fillRect(x, GROUND_TOP - h, 220, h);
        ctx.fillStyle = "#e0566d"; ctx.beginPath(); ctx.moveTo(x - 6, GROUND_TOP - 96); ctx.lineTo(x + 226, GROUND_TOP - 96); ctx.lineTo(x + 210, GROUND_TOP - 70); ctx.lineTo(x + 10, GROUND_TOP - 70); ctx.fill();
        ctx.fillStyle = "#ffe0a0"; ctx.fillRect(x + 20, GROUND_TOP - 66, 80, 66); ctx.fillStyle = "#5a3f8a"; ctx.fillRect(x + 120, GROUND_TOP - 66, 70, 66);
      }
    });
    // ground (sidewalk) + road
    ctx.fillStyle = "#6c6a85"; ctx.fillRect(L, GROUND_TOP, R - L, 1500);
    ctx.fillStyle = "#8a88a6"; ctx.fillRect(L, GROUND_TOP, R - L, 18);
    ctx.fillStyle = "#4a4960"; ctx.fillRect(L, 78, R - L, 1500);
    ctx.fillStyle = "#34334a"; ctx.fillRect(L, 78, R - L, 6);
    ctx.fillStyle = "#6c6a85"; for (let x = Math.floor(L / 100) * 100; x < R; x += 100) ctx.fillRect(x, 140, 56, 5);
    // puddles with ripples & warm reflection
    for (let x = Math.floor(L / 260) * 260; x < R; x += 260) {
      const i = x / 260; const px = x + hash(i) * 120;
      ctx.fillStyle = "#ff9d72"; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.ellipse(px, 36, 54, 9, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      const k = (t * 1.4 + hash(i)) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px + 10, 36, 8 + k * 30, 2 + k * 6, 0, 0, 7); ctx.stroke();
    }
    // lamps
    for (let x = Math.floor(L / 330) * 330; x < R; x += 330) {
      const i = x / 330; const fl = i % 3 === 0 ? (Math.sin(t * 31) > 0.6 || Math.sin(t * 13 + i) > 0.9 ? 0.25 : 1) : 1;
      ctx.fillStyle = "#232034"; ctx.fillRect(x - 5, -330, 10, 306); ctx.beginPath(); ctx.moveTo(x - 5, -330); ctx.quadraticCurveTo(x - 5, -356, x + 30, -356); ctx.lineTo(x + 30, -348); ctx.quadraticCurveTo(x + 6, -346, x + 5, -330); ctx.fill();
      ctx.fillStyle = `rgba(255,214,130,${0.2 * fl})`; ctx.beginPath(); ctx.moveTo(x + 26, -346); ctx.lineTo(x + 100, -24); ctx.lineTo(x - 50, -24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = fl > 0.5 ? "#fff0b8" : "#7a6a50"; ctx.beginPath(); ctx.ellipse(x + 28, -345, 12, 5, 0, 0, 7); ctx.fill();
    }
  }
}

function fillO(ctx: C, fill: string) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.stroke(); }

function eiffel(ctx: C, cx: number, base: number, h: number, t: number) {
  const w = (y: number) => 104 * Math.pow(1 - y / h, 1.9) + 4;
  const poly = () => { ctx.beginPath(); for (let y = 0; y <= h; y += 10) ctx.lineTo(cx - w(y), base - y); for (let y = h; y >= 0; y -= 10) ctx.lineTo(cx + w(y), base - y); ctx.closePath(); };
  ctx.save();
  poly(); ctx.fillStyle = "#7d6656"; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = "#5e4a3d"; ctx.fillRect(cx + 4, base - h - 10, 130, h + 20);
  ctx.strokeStyle = "#35271f"; ctx.lineWidth = 2.2;
  for (let y = 0; y < h; y += 34) { const a = w(y), b = w(y + 34); ctx.beginPath(); ctx.moveTo(cx - a, base - y); ctx.lineTo(cx + b, base - y - 34); ctx.moveTo(cx + a, base - y); ctx.lineTo(cx - b, base - y - 34); ctx.stroke(); }
  // legs arch
  ctx.fillStyle = "#cfe9f7"; ctx.beginPath(); ctx.moveTo(cx - 42, base); ctx.quadraticCurveTo(cx - 42, base - 84, cx, base - 84); ctx.quadraticCurveTo(cx + 42, base - 84, cx + 42, base); ctx.fill();
  ctx.restore();
  poly(); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
  for (const [y, ww] of [[130, 1.18], [262, 1.3]] as [number, number][]) { ctx.beginPath(); ctx.roundRect(cx - w(y) * ww - 4, base - y - 7, w(y) * ww * 2 + 8, 14, 3); fillO(ctx, "#8e7664"); }
  ctx.beginPath(); ctx.moveTo(cx, base - h - 40); ctx.lineTo(cx, base - h); ctx.lineWidth = 4; ctx.strokeStyle = OL; ctx.stroke();
  // flag
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.moveTo(cx, base - h - 40); ctx.lineTo(cx + 26 + Math.sin(t * 6) * 4, base - h - 34 + Math.sin(t * 5) * 2); ctx.lineTo(cx, base - h - 26); ctx.fill();
  ctx.restore();
}

export function giantBamboo(ctx: C, cx: number, base: number, grow: number, t: number) {
  if (grow <= 0.001) return;
  const Ht = 1320 * grow, w0 = 86, w1 = 68;
  const wAt = (y: number) => w0 + (w1 - w0) * (y / 1320);
  const seg = 150;
  ctx.save();
  const sway = Math.sin(t * 0.9) * 3;
  for (let y = 0; y < Ht; y += seg) {
    const y1 = Math.min(Ht, y + seg);
    const xa = cx + sway * (y / 1320) * (y / 1320) * 8, xb = cx + sway * (y1 / 1320) * (y1 / 1320) * 8;
    ctx.beginPath(); ctx.moveTo(xa - wAt(y), base - y); ctx.lineTo(xb - wAt(y1), base - y1); ctx.lineTo(xb + wAt(y1), base - y1); ctx.lineTo(xa + wAt(y), base - y); ctx.closePath();
    ctx.fillStyle = "#7ed957"; ctx.fill();
    ctx.fillStyle = "#58b13d"; ctx.beginPath(); ctx.moveTo(xa - wAt(y), base - y); ctx.lineTo(xb - wAt(y1), base - y1); ctx.lineTo(xb - wAt(y1) * 0.25, base - y1); ctx.lineTo(xa - wAt(y) * 0.25, base - y); ctx.fill();
    ctx.fillStyle = "#b9f592"; ctx.fillRect(xa + wAt(y) * 0.5, base - y1, 8, y1 - y);
    ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke();
    if (y1 - y >= seg - 1) { ctx.beginPath(); ctx.roundRect(xb - wAt(y1) - 5, base - y1 - 8, wAt(y1) * 2 + 10, 16, 5); fillO(ctx, "#4ea233"); }
    if (y > 0 && y1 - y >= seg - 1) for (const d of [-1, 1]) { const lx = xb + d * wAt(y1) * 0.9; for (let k = 0; k < 3; k++) leaf(ctx, lx, base - y1 - 6, 70 - k * 8, (d < 0 ? Math.PI : 0) - d * (0.5 + k * 0.4) + Math.sin(t * 2 + y + k) * 0.08, k % 2 ? "#4aa832" : "#6cc447"); }
  }
  // sharp tip
  const ty = base - Ht, xt = cx + sway * grow * grow * 8, wt = wAt(Ht);
  ctx.beginPath(); ctx.moveTo(xt - wt, ty); ctx.lineTo(xt + wt * 0.15, ty - 190); ctx.lineTo(xt + wt, ty); ctx.closePath();
  ctx.fillStyle = "#7ed957"; ctx.fill(); ctx.fillStyle = "#58b13d"; ctx.beginPath(); ctx.moveTo(xt - wt, ty); ctx.lineTo(xt + wt * 0.15, ty - 190); ctx.lineTo(xt - wt * 0.2, ty); ctx.fill();
  ctx.beginPath(); ctx.moveTo(xt - wt, ty); ctx.lineTo(xt + wt * 0.15, ty - 190); ctx.lineTo(xt + wt, ty); ctx.closePath(); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke();
  if (grow >= 0.98) { const s = 0.5 + 0.5 * Math.sin(t * 6); ctx.fillStyle = `rgba(255,255,255,${0.6 + 0.4 * s})`; ctx.save(); ctx.translate(xt + wt * 0.15, ty - 190); ctx.rotate(t); ctx.fillRect(-2, -18 * s - 4, 4, 36 * s + 8); ctx.fillRect(-18 * s - 4, -2, 36 * s + 8, 4); ctx.restore(); }
  ctx.restore();
}

// ───────────────────────── WORLD FRONT (in front of actors) + screen-space weather
export function drawFront(ctx: C, bg: BG, cam: Cam, t: number) {
  const z = cam.zoom;
  const vx0 = cam.x - 300 / z, vw = 600 / z, vy0 = cam.y - 520 / z, vh = 1040 / z;
  if (bg === "market") {
    for (let i = 0; i < 16; i++) {
      const sp = 22 + hash(i) * 26;
      const x = vx0 + ((hash(i + 1) * vw + t * sp * 0.6) % vw), y = vy0 + ((hash(i + 2) * vh + t * sp) % vh);
      leaf(ctx, x, y, 16, t * 2 + i + Math.sin(t * 2 + i) * 1.2, i % 2 ? "#4cb35a" : "#8fd16a");
    }
    for (let i = 0; i < 14; i++) {
      const fx = vx0 + hash(i + 50) * vw + Math.sin(t * 0.8 + i) * 20, fy = vy0 + vh * (0.35 + hash(i + 60) * 0.5) + Math.cos(t * 0.9 + i) * 14;
      const a = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2 + i * 2)); ctx.fillStyle = `rgba(255,240,120,${a * 0.9})`; ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, 7); ctx.fill(); ctx.fillStyle = `rgba(255,240,120,${a * 0.2})`; ctx.beginPath(); ctx.arc(fx, fy, 9, 0, 7); ctx.fill();
    }
  } else if (bg === "paris") {
    for (let i = 0; i < 10; i++) { const x = vx0 + ((hash(i) * vw + t * 18) % vw), y = vy0 + ((hash(i + 4) * vh + t * 30) % vh); ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath(); ctx.ellipse(x, y, 3, 1.5, t + i, 0, 7); ctx.fill(); }
  } else {
    ctx.strokeStyle = "rgba(210,225,255,.55)"; ctx.lineWidth = 1.6 / Math.min(1, z + 0.3);
    ctx.beginPath();
    for (let i = 0; i < 140; i++) {
      const sp = 700 + hash(i) * 300;
      const x = vx0 + ((hash(i + 1) * vw * 1.3 - t * 90 + vw * 2) % (vw * 1.3)), y = vy0 + ((hash(i + 2) * vh + t * sp) % vh);
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 20);
    }
    ctx.stroke();
    // splashes on the pavement
    ctx.strokeStyle = "rgba(220,235,255,.7)"; ctx.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) { const k = (t * 3 + hash(i)) % 1; const x = vx0 + hash(i + 9) * vw, y = 10 + hash(i + 3) * 50; ctx.beginPath(); ctx.ellipse(x, y, 3 + k * 9, 1 + k * 3, 0, 0, 7); ctx.globalAlpha = 1 - k; ctx.stroke(); ctx.globalAlpha = 1; }
    // petals
    for (let i = 0; i < 8; i++) { const x = vx0 + ((hash(i + 70) * vw - t * 20 + vw * 2) % vw), y = vy0 + ((hash(i + 80) * vh + t * 40) % vh); ctx.fillStyle = "#ffb3c7"; ctx.beginPath(); ctx.ellipse(x, y, 4, 2, t + i, 0, 7); ctx.fill(); }
  }
}
