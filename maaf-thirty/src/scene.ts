import { Ctx, V2, OL, TAU, cel, col, colA, rgb, hash, vnoise, clamp, lerp, sstep, capsule } from "./util";
import { CUE, BEAT } from "./cues";

export interface SceneS {
  t: number; cx: number; zoom: number; fy: number; sx: number; sy: number;
  neon: number; flash: number; test?: boolean; charX: number;
}
export const FLOOR_Y = 1440; // wall/floor junction
export const GROUND = 1600; // character ground line
export const LAMP_X = 60;
export const LIGHT: V2 = [-0.62, -0.78];
export const MUG_POS: V2 = [1350, 1004];
const P = 2600; // test-mode wrap period

export function withCam(c: Ctx, S: SceneS, f: number, fn: () => void) {
  c.save();
  c.translate(540 + S.sx, 960 + S.sy);
  c.scale(S.zoom, S.zoom);
  c.translate(-S.cx * f, -S.fy);
  fn();
  c.restore();
}
const ra = (hex: string, a: number) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };

// ---------- world forces ----------
/** one wind direction for the whole scene: blowing toward +x. Gusts rise and fall. */
export const wind = (t: number) => clamp(0.45 + 0.35 * Math.sin(t * 0.63) + 0.2 * Math.sin(t * 1.7 + 1.3), 0, 1);
const IMPACTS: [number, number, number][] = [[CUE.scratch, 1, 3.2], [CUE.thunder1 + 0.35, 0.5, 2.5], [CUE.thunder2 + 0.35, 0.5, 2.5], [CUE.snap, 0.5, 4]];
export function impact(t: number) {
  let e = 0;
  for (const [te, a, k] of IMPACTS) if (t > te) e += a * Math.exp(-(t - te) * k);
  if (t > CUE.drop) { const b = ((t - CUE.drop) % BEAT) / BEAT; e += 0.35 * Math.exp(-b * 6); }
  return e;
}
export const swingAng = (t: number, ph = 0) => {
  let a = Math.sin(t * 1.3 + ph) * 0.006;
  for (const [te, amp, k] of IMPACTS) if (t > te) a += amp * 0.16 * Math.exp(-(t - te) * (k * 0.45)) * Math.cos((t - te) * 9 + ph);
  if (t > CUE.drop) a += 0.012 * Math.cos((t - CUE.drop) * Math.PI * 2 / BEAT) * sstep(CUE.drop, CUE.drop + 1, t);
  return a;
};
export const fanSpeed = (t: number) => lerp(0.55, 1.45, sstep(CUE.snap, CUE.snap + 1.2, t)); // rev/s, never instant
let fanTab: number[] | null = null;
export const fanAngle = (t: number) => {
  if (!fanTab) { fanTab = [0]; for (let i = 1; i < 120 * 40; i++) fanTab.push(fanTab[i - 1] + fanSpeed(i / 120) / 120 * TAU); }
  const end = (fanTab.length - 2) / 120;
  if (t > end) return fanTab[fanTab.length - 2] + (t - end) * fanSpeed(99) * TAU;
  const f = clamp(t * 120, 0, fanTab.length - 2); const i = Math.floor(f);
  return lerp(fanTab[i], fanTab[i + 1], f - i);
};
export function lampColor(S: SceneS): string {
  if (S.neon < 0.02) return "#FFC46B";
  const idx = Math.floor(Math.max(0, S.t - CUE.drop) / BEAT);
  const n = idx % 2 === 0 ? "#FF3EA5" : "#3EE8FF";
  const a = S.neon;
  const [r1, g1, b1] = rgb("#FFC46B"), [r2, g2, b2] = rgb(n);
  return `#${[lerp(r1, r2, a), lerp(g1, g2, a), lerp(b1, b2, a)].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
}
const flick = (t: number) => (hash(Math.floor(t * 9)) > 0.93 ? 0.6 : 1) * (hash(Math.floor(t * 30)) > 0.985 ? 0.5 : 1);

// ---------- WINDOW VIEW (sky/far layer inside window) ----------
const WX = 560, WY = 290, WW = 380, WH = 650;
function drawWindowView(c: Ctx, S: SceneS) {
  const t = S.t;
  c.save();
  c.beginPath(); c.rect(WX, WY, WW, WH); c.clip();
  // sky cel bands
  const bands = ["#0F1838", "#16265A", "#1F3578", "#2B4690"];
  bands.forEach((b, i) => { c.fillStyle = col(b); c.fillRect(WX, WY + (WH * i) / 4, WW, WH / 4 + 2); });
  // moon (slowest layer)
  c.save(); c.translate(S.cx * 0.8, 0);
  c.fillStyle = ra("#DDE6FF", 0.14); c.beginPath(); c.arc(WX + 270, WY + 140, 86, 0, TAU); c.fill();
  c.fillStyle = ra("#DDE6FF", 0.2); c.beginPath(); c.arc(WX + 270, WY + 140, 62, 0, TAU); c.fill();
  c.fillStyle = "#EEF2FF"; c.beginPath(); c.arc(WX + 270, WY + 140, 42, 0, TAU); c.fill();
  c.fillStyle = "#C9D2F2"; c.beginPath(); c.arc(WX + 282, WY + 132, 38, -0.9, 2.3); c.arc(WX + 262, WY + 152, 30, 2.3, -0.9, true); c.fill();
  c.restore();
  // drifting clouds
  c.save(); c.translate(S.cx * 0.7, 0);
  for (let i = 0; i < 6; i++) {
    const x = ((hash(i * 3.1) * 1400 + t * (10 + i * 3) + 400) % 1700) - 500 + WX - 300;
    const y = WY + 60 + hash(i * 7.7) * 360;
    c.fillStyle = col(i % 2 ? "#1B2A63" : "#243775");
    c.beginPath(); c.ellipse(x, y, 120, 26, 0, 0, TAU); c.ellipse(x + 50, y - 20, 70, 28, 0, 0, TAU); c.ellipse(x - 56, y - 10, 60, 22, 0, 0, TAU); c.fill();
  }
  c.restore();
  // plane with blinking light (far, very slow)
  c.save(); c.translate(S.cx * 0.7, 0);
  const px = WX - 300 + ((t * 22 + 100) % 1500), py = WY + 60;
  c.fillStyle = "#cfd8ff"; c.fillRect(px - 8, py - 1.5, 16, 3);
  c.fillStyle = Math.floor(t * 2) % 2 ? "#FF4B4B" : "#222"; c.beginPath(); c.arc(px + 9, py, 2.6, 0, TAU); c.fill();
  c.restore();
  // skyline layers
  for (let layer = 0; layer < 2; layer++) {
    c.save(); c.translate(S.cx * (layer ? 0.42 : 0.5), 0);
    const base = WY + WH + 10;
    let x = WX - 700;
    let i = 0;
    while (x < WX + WW + 900) {
      const w = 70 + hash(i * 2.3 + layer * 50) * 80;
      const h = (layer ? 150 : 230) + hash(i * 5.1 + layer * 31) * (layer ? 120 : 230);
      c.fillStyle = col(layer ? "#101B45" : "#0A1130");
      c.fillRect(x, base - h, w, h);
      // lit windows – toggling slowly
      for (let wy = base - h + 18; wy < base - 20; wy += 30) for (let wx = x + 10; wx < x + w - 14; wx += 22) {
        const k = hash(wx * 0.37 + wy * 0.11 + layer * 9);
        const on = k > 0.55 && hash(Math.floor(t * 0.12 + k * 20) + k * 99) > 0.25;
        if (on) { c.fillStyle = k > 0.8 ? "#FFE08A" : "#FFC46B"; c.globalAlpha = layer ? 0.6 : 0.95; c.fillRect(wx, wy, 11, 15); c.globalAlpha = 1; }
      }
      x += w + 6 + hash(i * 9.1) * 12; i++;
    }
    c.restore();
  }
  // rain streaks (angle set by wind -> blowing to +x)
  c.strokeStyle = "rgba(190,215,255,0.5)"; c.lineWidth = 2.5; c.lineCap = "round";
  const slant = 0.22 + wind(t) * 0.1;
  c.beginPath();
  for (let i = 0; i < 90; i++) {
    const sp = 900 + hash(i * 1.7) * 500;
    const y = ((hash(i * 4.3) * (WH + 120) + t * sp) % (WH + 120)) - 60;
    const x = ((hash(i * 9.1) * (WW + 200) + y * slant * 0 + t * sp * slant) % (WW + 200)) - 100 + WX;
    c.moveTo(x, WY + y); c.lineTo(x + 26 * slant * 2, WY + y + 26 * 2.2);
  }
  c.stroke();
  // lightning flash in the window
  if (S.flash > 0.01) { c.fillStyle = `rgba(235,240,255,${S.flash * 0.85})`; c.fillRect(WX, WY, WW, WH); }
  // droplets sliding down the glass pane
  for (let i = 0; i < 9; i++) {
    const cyc = 5 + hash(i * 3.3) * 5;
    const ph = ((t + hash(i * 6.1) * 20) % cyc) / cyc;
    const y = WY + 20 + ph * ph * (WH - 40) * (0.6 + 0.4 * Math.sin(ph * 14) * 0.2 + 0.4);
    const x = WX + 25 + hash(i * 2.9) * (WW - 50);
    c.strokeStyle = "rgba(200,225,255,0.35)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, y - 70 * ph); c.lineTo(x, y); c.stroke();
    c.fillStyle = "rgba(220,238,255,0.8)"; c.beginPath(); c.ellipse(x, y, 4.5, 7, 0, 0, TAU); c.fill();
  }
  // glass reflection streaks
  c.fillStyle = "rgba(255,255,255,0.07)";
  c.beginPath(); c.moveTo(WX + 30, WY); c.lineTo(WX + 110, WY); c.lineTo(WX + 10, WY + WH); c.lineTo(WX - 70, WY + WH); c.fill();
  c.restore();
}

function curtain(c: Ctx, S: SceneS, x0: number, side: number) {
  const t = S.t;
  const gust = wind(t), imp = impact(t);
  const amp = 9 + 20 * gust + 26 * imp;
  const topY = 250, botY = 990;
  const w = 118;
  const edge = (y: number) => {
    const u = (y - topY) / (botY - topY);
    return Math.sin(y * 0.014 + t * 1.7 + side) * amp * u + (22 + 40 * gust) * u * u + Math.sin(y * 0.03 - t * 2.9) * 5 * u * gust;
  };
  const path = (cc: Ctx) => {
    cc.moveTo(x0 - side * 30, topY);
    cc.lineTo(x0 + side * w, topY);
    for (let y = topY; y <= botY; y += 20) cc.lineTo(x0 + side * (w - 18 - (y - topY) * 0.02) + edge(y), y);
    cc.lineTo(x0 - side * 30, botY); cc.closePath();
  };
  cel(c, path, { fill: "#9C3D68", shade: "#6E2548", light: LIGHT, k: 24, ol: OL, lw: 6 });
  c.strokeStyle = col("#6E2548"); c.lineWidth = 4;
  for (let i = 1; i < 4; i++) { c.beginPath(); for (let y = topY + 20; y <= botY; y += 20) { const f = i / 4; const xx = x0 + side * (w * f) + edge(y) * f; if (y === topY + 20) c.moveTo(xx, y); else c.lineTo(xx, y); } c.stroke(); }
  // rod
  c.fillStyle = col("#E7D3A1"); c.fillRect(Math.min(x0 - side * 40, x0 + side * w) - 4, topY - 14, w + 50, 12); c.strokeStyle = col(OL); c.lineWidth = 4; c.strokeRect(Math.min(x0 - side * 40, x0 + side * w) - 4, topY - 14, w + 50, 12);
}

function drawFan(c: Ctx, S: SceneS, x: number) {
  const t = S.t, a = fanAngle(t);
  const wob = Math.sin(t * 3.1) * 0.012 * (1 + S.neon);
  c.save(); c.translate(x, 108); c.rotate(wob);
  c.fillStyle = col("#1A1A2E"); c.fillRect(-6, 0, 12, 140);
  cel(c, (cc) => cc.roundRect(-34, 130, 68, 34, 12), { fill: "#C9CEE8", shade: "#8F95BA", light: LIGHT, k: 10, ol: OL, lw: 5.5 });
  if (fanSpeed(t) > 1.0) { c.fillStyle = "rgba(190,200,240,0.22)"; c.beginPath(); c.ellipse(0, 160, 250, 17, 0, 0, TAU); c.fill(); }
  const blades = [0, 1, 2, 3].map((i) => ({ th: a + i * Math.PI / 2 }));
  blades.sort((p, q) => Math.sin(p.th) - Math.sin(q.th));
  for (const b of blades) {
    const cx = Math.cos(b.th) * 130, d = Math.sin(b.th);
    const hl = 100 * Math.abs(Math.cos(b.th)) + 26;
    cel(c, (cc) => cc.roundRect(cx - hl, 160 + d * 14 - 8, hl * 2, 17, 8), { fill: "#8B5A35", shade: "#5E3A1F", light: LIGHT, k: 6, ol: OL, lw: 5 });
  }
  cel(c, (cc) => cc.ellipse(0, 172, 30, 14, 0, 0, TAU), { fill: "#C9CEE8", shade: "#8F95BA", light: LIGHT, k: 7, ol: OL, lw: 5 });
  c.restore();
}

function drawClock(c: Ctx, S: SceneS, x: number, y: number) {
  const t = S.t;
  cel(c, (cc) => cc.arc(x, y, 72, 0, TAU), { fill: "#F5F1E6", shade: "#C9C3B0", light: LIGHT, k: 18, ol: OL, lw: 8 });
  c.strokeStyle = col(OL); c.lineWidth = 4;
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58); c.lineTo(x + Math.cos(a) * 66, y + Math.sin(a) * 66); c.stroke(); }
  const sec = Math.floor(t) + Math.min(1, (t % 1) * 7) * 0.9 * (1 - Math.exp(-(t % 1) * 12)) ;
  const hand = (ang: number, len: number, w: number, color: string) => { c.strokeStyle = col(color); c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len); c.stroke(); };
  hand((11 * 60 + 42 + sec / 60) / 720 * TAU, 36, 7, OL);
  hand((42 * 60 + sec) / 3600 * TAU, 52, 5, OL);
  hand(sec / 60 * TAU, 58, 2.5, "#E63946");
  c.fillStyle = col(OL); c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill();
}

function drawFrame(c: Ctx, S: SceneS, x: number, y: number, w: number, h: number, ph: number, kind: number) {
  const a = swingAng(S.t, ph);
  c.save(); c.translate(x, y - 40); c.rotate(a);
  c.strokeStyle = col(OL); c.lineWidth = 3.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(-w / 3, 40); c.moveTo(0, 0); c.lineTo(w / 3, 40); c.stroke();
  c.translate(0, 40);
  cel(c, (cc) => cc.roundRect(-w / 2, 0, w, h, 6), { fill: "#E8D6A8", shade: "#B79B5E", light: LIGHT, k: 9, ol: OL, lw: 6 });
  c.fillStyle = col(kind ? "#5BC0BE" : "#E07A5F"); c.fillRect(-w / 2 + 12, 12, w - 24, h - 24);
  c.fillStyle = col(kind ? "#F2CC8F" : "#F4F1DE"); c.beginPath(); c.arc(-w * 0.12, h * 0.4, w * 0.16, 0, TAU); c.fill();
  c.fillStyle = col(kind ? "#3D405B" : "#3D405B"); c.beginPath(); c.moveTo(-w / 2 + 12, h - 12); c.lineTo(-w * 0.05, h * 0.5); c.lineTo(w * 0.2, h - 12); c.lineTo(w / 2 - 12, h * 0.6 + 8); c.lineTo(w / 2 - 12, h - 12); c.fill();
  c.restore();
}

function neonSign(c: Ctx, S: SceneS, x: number, y: number) {
  const on = S.t > CUE.snap + 0.1;
  c.save(); c.translate(x, y);
  cel(c, (cc) => cc.roundRect(-150, -52, 300, 104, 14), { fill: "#1A1535", ol: OL, lw: 6 });
  const fl = on ? (S.t < CUE.snap + 0.6 ? (hash(Math.floor(S.t * 22)) > 0.4 ? 1 : 0.25) : 1) : 0.0;
  c.font = "900 66px 'Arial Black', Impact, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.strokeStyle = fl ? ra("#FF3EA5", 0.35 * fl) : "#3a3558"; c.lineWidth = 18; c.lineJoin = "round"; c.strokeText("SAVAGE", 0, 4);
  c.strokeStyle = fl ? ra("#FF3EA5", fl) : "#4a4470"; c.lineWidth = 8; c.strokeText("SAVAGE", 0, 4);
  c.fillStyle = fl ? ra("#FFE3F4", fl) : "#2d2850"; c.fillText("SAVAGE", 0, 4);
  c.restore();
}

// ---------- BACK WALL LAYER (f = 0.88) ----------
export function drawWall(c: Ctx, S: SceneS, off = 0) {
  const t = S.t;
  const x0 = S.cx * 0.88 - off - 700 / S.zoom, x1 = S.cx * 0.88 - off + 700 / S.zoom;
  const xs = Math.floor(x0 / 90) * 90;
  // wall + wallpaper stripes
  c.fillStyle = col("#4A62A6"); c.fillRect(x0 - 100, 0, x1 - x0 + 200, FLOOR_Y + 20);
  c.fillStyle = col("#4256A0");
  for (let x = xs; x < x1 + 90; x += 90) c.fillRect(x, 110, 34, FLOOR_Y - 110);
  // wainscot
  c.fillStyle = col("#35458A"); c.fillRect(x0 - 100, 1130, x1 - x0 + 200, FLOOR_Y - 1110);
  c.fillStyle = col("#E9E3D5"); c.fillRect(x0 - 100, 1118, x1 - x0 + 200, 16);
  c.fillStyle = col("#B9B3A6"); c.fillRect(x0 - 100, 1134, x1 - x0 + 200, 8);
  // ceiling band + crown moulding
  c.fillStyle = col("#222B55"); c.fillRect(x0 - 100, 0, x1 - x0 + 200, 108);
  c.fillStyle = col("#E9E3D5"); c.fillRect(x0 - 100, 100, x1 - x0 + 200, 16);
  // window
  const wp = (cc: Ctx) => cc.rect(WX - 26, WY - 26, WW + 52, WH + 52);
  cel(c, wp, { fill: "#E9E3D5", shade: "#B9B3A6", light: LIGHT, k: 14, ol: OL, lw: 8 });
  drawWindowView(c, S);
  c.strokeStyle = col("#E9E3D5"); c.lineWidth = 14; c.strokeRect(WX, WY, WW, WH);
  c.beginPath(); c.moveTo(WX + WW / 2, WY); c.lineTo(WX + WW / 2, WY + WH); c.moveTo(WX, WY + WH * 0.5); c.lineTo(WX + WW, WY + WH * 0.5); c.stroke();
  c.strokeStyle = col(OL); c.lineWidth = 5; c.strokeRect(WX - 7, WY - 7, WW + 14, WH + 14); c.strokeRect(WX + 7, WY + 7, WW - 14, WH - 14);
  // window sill
  cel(c, (cc) => cc.rect(WX - 50, WY + WH + 26, WW + 100, 24), { fill: "#E9E3D5", shade: "#B9B3A6", light: LIGHT, k: 8, ol: OL, lw: 6 });
  // moon light spill on the sill (cool secondary source)
  c.fillStyle = ra("#B9CCFF", 0.1); c.beginPath(); c.moveTo(WX, WY + WH + 50); c.lineTo(WX + WW, WY + WH + 50); c.lineTo(WX + WW + 260, FLOOR_Y); c.lineTo(WX - 180, FLOOR_Y); c.fill();
  curtain(c, S, WX - 56, -1);
  curtain(c, S, WX + WW + 56, 1);
  drawFan(c, S, WX + WW / 2 + 30);
  drawClock(c, S, 270, 470);
  drawFrame(c, S, 120, 470, 130, 160, 0.4, 0);
  drawFrame(c, S, 1360, 560, 170, 130, 1.9, 1);
  neonSign(c, S, 1140, 640);
  void t; void vnoise; void capsule; void colA;
}

// ---------- MID LAYER: set pieces behind the character ----------
function drawFloor(c: Ctx, S: SceneS) {
  const x0 = S.cx - 700 / S.zoom, x1 = S.cx + 700 / S.zoom;
  c.fillStyle = col("#A06F48"); c.fillRect(x0 - 100, FLOOR_Y, x1 - x0 + 200, 520);
  const rows = [FLOOR_Y, 1478, 1528, 1590, 1668, 1762, 1880, 2000];
  c.strokeStyle = col("#7A4C2D"); c.lineWidth = 4;
  for (let r = 0; r < rows.length - 1; r++) {
    c.beginPath(); c.moveTo(x0 - 100, rows[r]); c.lineTo(x1 + 100, rows[r]); c.stroke();
    const step = 260 + r * 50; const off = hash(r * 7) * step;
    for (let x = Math.floor((x0 - off) / step) * step + off; x < x1 + step; x += step) { c.beginPath(); c.moveTo(x, rows[r]); c.lineTo(x, rows[r + 1]); c.stroke(); }
  }
  c.fillStyle = col("#B98A5F");
  for (let r = 0; r < rows.length - 1; r += 2) c.fillRect(x0 - 100, rows[r] + 6, x1 - x0 + 200, 5);
  // baseboard
  c.fillStyle = col("#E9E3D5"); c.fillRect(x0 - 100, FLOOR_Y - 30, x1 - x0 + 200, 32);
  c.strokeStyle = col(OL); c.lineWidth = 5; c.beginPath(); c.moveTo(x0 - 100, FLOOR_Y + 2); c.lineTo(x1 + 100, FLOOR_Y + 2); c.stroke();
  // rug
  const rx = 1000;
  cel(c, (cc) => cc.ellipse(rx, 1650, 780, 120, 0, 0, TAU), { fill: "#2A9D8F", shade: "#1E7469", light: LIGHT, k: 16, ol: OL, lw: 7 });
  c.strokeStyle = col("#F4E9C8"); c.lineWidth = 8; c.beginPath(); c.ellipse(rx, 1650, 700, 98, 0, 0, TAU); c.stroke();
  c.strokeStyle = col("#E76F51"); c.lineWidth = 6; c.beginPath(); c.ellipse(rx, 1650, 620, 80, 0, 0, TAU); c.stroke();
}

function drawDoor(c: Ctx, S: SceneS) {
  const t = S.t;
  // door swings on its hinge with momentum, then STAYS open
  const open = 1.12 + (S.test ? 0 : -0.08 * Math.exp(-t * 1.2) * Math.cos(t * 6) ) + 0.0;
  const hx = 150, top = 500, bot = FLOOR_Y + 40, W = 200;
  cel(c, (cc) => cc.rect(hx - 24, top - 26, W + 48, bot - top + 26), { fill: "#E9E3D5", shade: "#B9B3A6", light: LIGHT, k: 12, ol: OL, lw: 7 });
  c.fillStyle = col("#0F1433"); c.fillRect(hx, top, W, bot - top);
  // corridor: cool light spills out and onto the floor
  c.fillStyle = ra("#6F8CFF", 0.16); c.fillRect(hx + 6, top + 40, W - 12, bot - top - 40);
  c.fillStyle = ra("#9DB4FF", 0.14); c.beginPath(); c.moveTo(hx, bot - 40); c.lineTo(hx + W, bot - 40); c.lineTo(hx + W + 360, bot + 120); c.lineTo(hx + 80, bot + 120); c.fill();
  const ang = Math.min(open, 1.35);
  const wLeaf = W * Math.cos(ang), sk = Math.sin(ang) * 0.11;
  const leaf = (cc: Ctx) => { cc.moveTo(hx, top); cc.lineTo(hx + wLeaf, top - (bot - top) * sk * 0.5); cc.lineTo(hx + wLeaf, bot + (bot - top) * sk * 0.3); cc.lineTo(hx, bot); cc.closePath(); };
  cel(c, leaf, { fill: "#C98B4B", shade: "#94602C", light: LIGHT, k: 18, ol: OL, lw: 7 });
  c.strokeStyle = col("#94602C"); c.lineWidth = 4;
  c.strokeRect(hx + wLeaf * 0.18, top + 70, wLeaf * 0.64, 250);
  c.fillStyle = col("#FFD23F"); c.beginPath(); c.arc(hx + wLeaf * 0.82, (top + bot) / 2, 11, 0, TAU); c.fill(); c.strokeStyle = col(OL); c.lineWidth = 3.5; c.stroke();
}

function drawLamp(c: Ctx, S: SceneS) {
  const t = S.t, lc = lampColor(S);
  const f = flick(t);
  const sw = swingAng(t, 0.7) * 0.5;
  c.save(); c.translate(LAMP_X, FLOOR_Y + 70);
  c.fillStyle = col("#222"); c.beginPath(); c.ellipse(0, 0, 54, 12, 0, 0, TAU); c.fill();
  c.rotate(sw);
  c.strokeStyle = col(OL); c.lineWidth = 17; c.lineCap = "round"; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -690); c.stroke();
  c.strokeStyle = col("#B8861F"); c.lineWidth = 9; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -690); c.stroke();
  c.translate(0, -690);
  const glow = 0.8 + 0.2 * f;
  c.fillStyle = ra(lc, 0.35 * glow); c.beginPath(); c.arc(0, 30, 120, 0, TAU); c.fill();
  cel(c, (cc) => { cc.moveTo(-60, 0); cc.lineTo(60, 0); cc.lineTo(92, 120); cc.lineTo(-92, 120); cc.closePath(); }, { fill: S.neon > 0.1 ? "#FFE9F6" : "#F2DDA8", shade: "#C9B070", light: LIGHT, k: 28, ol: OL, lw: 7 });
  c.fillStyle = ra(lc, 0.55 * glow * (0.6 + 0.4 * S.neon)); c.beginPath(); c.moveTo(-60, 0); c.lineTo(60, 0); c.lineTo(92, 120); c.lineTo(-92, 120); c.closePath(); c.fill();
  c.restore();
}

function drawLightPools(c: Ctx, S: SceneS) {
  const lc = lampColor(S), f = flick(S.t);
  const a = (0.1 + 0.07 * S.neon) * f + 0.02 * Math.sin(S.t * 40) * (f < 1 ? 1 : 0);
  c.fillStyle = ra(lc, a); c.beginPath(); c.arc(LAMP_X + 60, 800, 640, 0, TAU); c.fill();
  c.fillStyle = ra(lc, a * 1.1); c.beginPath(); c.arc(LAMP_X + 60, 820, 400, 0, TAU); c.fill();
  c.fillStyle = ra(lc, a * 1.2); c.beginPath(); c.ellipse(LAMP_X + 340, 1620, 760, 150, 0, 0, TAU); c.fill();
  if (S.neon > 0.05) { // party beams sweeping the wall
    const b = S.t - CUE.drop;
    for (let i = 0; i < 3; i++) {
      const ang = Math.sin(b * 1.1 + i * 2) * 0.5 - 0.1;
      c.save(); c.translate(LAMP_X + 80, 700); c.rotate(ang + 1.2 + i * 0.35);
      c.fillStyle = ra(i % 2 ? "#3EE8FF" : "#FF3EA5", 0.12 * S.neon); c.beginPath(); c.moveTo(0, 0); c.lineTo(1500, -90); c.lineTo(1500, 90); c.fill();
      c.restore();
    }
  }
}

function drawBookshelf(c: Ctx, S: SceneS) {
  const x = 520, y = 990;
  cel(c, (cc) => cc.rect(x, y, 250, 480), { fill: "#7A4A2B", shade: "#53311B", light: LIGHT, k: 20, ol: OL, lw: 7 });
  const cols = ["#E63946", "#F4A261", "#2A9D8F", "#8D99AE", "#E9C46A", "#6A4C93", "#43AA8B"];
  for (let r = 0; r < 3; r++) {
    const sy = y + 20 + r * 150;
    c.fillStyle = col("#3C2514"); c.fillRect(x + 12, sy, 226, 136);
    let bx = x + 16;
    for (let i = 0; i < 9; i++) {
      const w = 14 + hash(i + r * 11) * 12, h = 96 + hash(i * 3 + r) * 32;
      c.fillStyle = col(cols[(i + r * 3) % cols.length]); c.fillRect(bx, sy + 136 - h, w, h);
      c.strokeStyle = col(OL); c.lineWidth = 3; c.strokeRect(bx, sy + 136 - h, w, h);
      bx += w + 2; if (bx > x + 220) break;
    }
  }
  // plant on top: leaves sway with the wind
  const g = wind(S.t), im = impact(S.t);
  cel(c, (cc) => cc.moveTo(x + 90, y), { fill: "#fff" });
  cel(c, (cc) => { cc.moveTo(x + 80, y); cc.lineTo(x + 170, y); cc.lineTo(x + 156, y - 62); cc.lineTo(x + 94, y - 62); cc.closePath(); }, { fill: "#E07A5F", shade: "#B05A43", light: LIGHT, k: 14, ol: OL, lw: 6 });
  for (let i = 0; i < 7; i++) {
    const a = -1.2 + i * 0.4 + Math.sin(S.t * 1.6 + i) * (0.05 + 0.08 * g + 0.1 * im);
    const L = 110 + hash(i * 4) * 50;
    c.save(); c.translate(x + 125, y - 58); c.rotate(a);
    cel(c, (cc) => { cc.moveTo(0, 0); cc.quadraticCurveTo(L * 0.5, -34, 0, -L); cc.quadraticCurveTo(-L * 0.35, -34, 0, 0); }, { fill: "#4CAF6A", shade: "#2F7F48", light: [LIGHT[0] * Math.cos(-a) - LIGHT[1] * Math.sin(-a), LIGHT[0] * Math.sin(-a) + LIGHT[1] * Math.cos(-a)], k: 10, ol: OL, lw: 5 });
    c.restore();
  }
}

function drawTable(c: Ctx, S: SceneS, held: boolean) {
  const x = 1250, y = 1040;
  c.save();
  cel(c, (cc) => cc.rect(x + 14, y + 22, 18, 440), { fill: "#6B4226", shade: "#47291A", light: LIGHT, k: 7, ol: OL, lw: 5 });
  cel(c, (cc) => cc.rect(x + 168, y + 22, 18, 440), { fill: "#6B4226", shade: "#47291A", light: LIGHT, k: 7, ol: OL, lw: 5 });
  c.fillStyle = "rgba(8,6,24,0.4)"; c.beginPath(); c.ellipse(x + 100, y + 468, 130, 16, 0, 0, TAU); c.fill();
  const im = impact(S.t);
  const shake = Math.sin(S.t * 60) * 2.5 * im;
  cel(c, (cc) => cc.roundRect(x - 20, y - 6 + shake * 0.2, 240, 30, 8), { fill: "#A0693A", shade: "#76492A", light: LIGHT, k: 10, ol: OL, lw: 7 });
  c.restore();
  if (!held) drawMugAt(c, S, MUG_POS[0] + shake, MUG_POS[1] + 2 + shake * 0.3);
}
function drawMugAt(c: Ctx, S: SceneS, x: number, y: number) {
  // imported lazily to keep file order simple
  mugFn(c, x, y, 0, S.t, LIGHT, 1);
}
let mugFn: (c: Ctx, x: number, y: number, tilt: number, t: number, L: V2, steam: number) => void = () => {};
export function setMugFn(f: typeof mugFn) { mugFn = f; }

function drawSofa(c: Ctx, S: SceneS) {
  const x = 1500, y = 1130;
  c.fillStyle = "rgba(8,6,24,0.38)"; c.beginPath(); c.ellipse(x + 300, y + 392, 360, 26, 0, 0, TAU); c.fill();
  cel(c, (cc) => cc.roundRect(x, y, 600, 250, 34), { fill: "#7B52A8", shade: "#573883", light: LIGHT, k: 26, ol: OL, lw: 8 });
  cel(c, (cc) => cc.roundRect(x - 30, y + 110, 90, 250, 30), { fill: "#8A5FB8", shade: "#573883", light: LIGHT, k: 18, ol: OL, lw: 8 });
  cel(c, (cc) => cc.roundRect(x + 540, y + 110, 90, 250, 30), { fill: "#8A5FB8", shade: "#573883", light: LIGHT, k: 18, ol: OL, lw: 8 });
  cel(c, (cc) => cc.roundRect(x + 50, y + 170, 500, 120, 24), { fill: "#9A6FC8", shade: "#6B4699", light: LIGHT, k: 20, ol: OL, lw: 7 });
  c.strokeStyle = col(OL); c.lineWidth = 5; c.beginPath(); c.moveTo(x + 300, y + 172); c.lineTo(x + 300, y + 288); c.stroke();
  cel(c, (cc) => cc.rect(x + 20, y + 350, 24, 40), { fill: "#47291A", ol: OL, lw: 5 });
  cel(c, (cc) => cc.rect(x + 556, y + 350, 24, 40), { fill: "#47291A", ol: OL, lw: 5 });
  // cushion
  c.save(); c.translate(x + 120, y + 150); c.rotate(-0.25 + swingAng(S.t, 2) * 0.5);
  cel(c, (cc) => cc.roundRect(-52, -52, 104, 104, 22), { fill: "#F4A261", shade: "#C97A3A", light: LIGHT, k: 18, ol: OL, lw: 7 });
  c.restore();
}

// ---------- cat ----------
const CAT_REST: V2 = [1930, 1300];
function catPose(t: number) {
  const ts = CUE.scratch;
  if (t < ts) return { mode: "sleep", x: CAT_REST[0], y: CAT_REST[1], f: 0 };
  if (t < ts + 0.28) return { mode: "alert", x: CAT_REST[0], y: CAT_REST[1], f: (t - ts) / 0.28 };
  const tj = ts + 0.28, dj = 0.62;
  if (t < tj + dj) { const u = (t - tj) / dj; return { mode: "jump", x: lerp(CAT_REST[0], 1700, u), y: lerp(CAT_REST[1], 1572, u) - Math.sin(Math.PI * u) * 260, f: u }; }
  const tr = tj + dj;
  const x = 1700 - (t - tr) * 1250;
  if (x < -300) return { mode: "gone", x, y: 1572, f: 0 };
  return { mode: "run", x, y: 1572, f: t - tr };
}
function drawCat(c: Ctx, S: SceneS) {
  const t = S.t, p = catPose(t);
  if (p.mode === "gone") return;
  const L: V2 = LIGHT;
  const fur = "#F4883A", sh = "#C0561E";
  const wt = Math.sin(t * 2.3) * 0.3;
  c.save(); c.translate(p.x, p.y);
  if (p.mode !== "sleep" && p.mode !== "alert") { c.fillStyle = "rgba(8,6,24,0.3)"; }
  if (p.mode === "run") { c.fillStyle = "rgba(8,6,24,0.35)"; c.beginPath(); c.ellipse(0, 18, 80, 11, 0, 0, TAU); c.fill(); }
  const stretch = p.mode === "jump" ? 1.18 : 1;
  const arch = p.mode === "alert" ? Math.sin(p.f * Math.PI * 0.5) * 30 : 0;
  const breath = p.mode === "sleep" ? Math.sin(t * 2.6) * 2.5 : 0;
  // tail
  c.strokeStyle = col(OL); c.lineWidth = 22; c.lineCap = "round";
  const tailUp = p.mode === "alert" ? 60 : p.mode === "run" ? 30 : 0;
  const tw = Math.sin(t * (p.mode === "run" ? 12 : 2.6)) * (p.mode === "sleep" ? 16 : 22);
  const tail = () => { c.beginPath(); c.moveTo(70, -6); c.quadraticCurveTo(120, -20 - tailUp + tw, 150, -50 - tailUp * 1.4 + tw * 1.4); };
  tail(); c.stroke(); c.strokeStyle = col(fur); c.lineWidth = 12; tail(); c.stroke();
  // legs
  const legs = [[-40, 0], [-24, 1], [30, 0.5], [46, 1.5]];
  legs.forEach(([lx, ph], i) => {
    let a = 0, lift = 0;
    if (p.mode === "run") { const q = (p.f * 7 + ph * 0.5) * Math.PI * 2; a = Math.sin(q) * 36; lift = Math.max(0, Math.cos(q)) * 22; }
    if (p.mode === "jump") { a = i < 2 ? -50 : 50; lift = 22; }
    if (p.mode === "sleep") return;
    c.strokeStyle = col(OL); c.lineWidth = 20; c.beginPath(); c.moveTo(lx, -12); c.lineTo(lx + a, 20 - lift); c.stroke();
    c.strokeStyle = col(i % 2 ? sh : fur); c.lineWidth = 11; c.beginPath(); c.moveTo(lx, -12); c.lineTo(lx + a, 20 - lift); c.stroke();
  });
  // body
  const body = (cc: Ctx) => cc.ellipse(0, -24 - breath * 0.4 - arch, 74 * stretch, 36 + breath + arch * 0.4, 0, 0, TAU);
  cel(c, body, { fill: fur, shade: sh, light: L, k: 16, ol: OL, lw: 7 });
  c.strokeStyle = col(sh); c.lineWidth = 6;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i * 26, -58 - arch); c.lineTo(-8 + i * 26, -36 - arch * 0.5); c.stroke(); }
  // head (faces left)
  const hy = p.mode === "sleep" ? -14 : -40 - arch * 0.3;
  const hx = p.mode === "sleep" ? -62 : -76;
  cel(c, (cc) => cc.ellipse(hx, hy, 34, 30, 0, 0, TAU), { fill: fur, shade: sh, light: L, k: 10, ol: OL, lw: 7 });
  const ear = Math.sin(t * 5.3) > 0.97 && p.mode === "sleep" ? 6 : 0;
  for (const s of [-1, 1]) cel(c, (cc) => { cc.moveTo(hx + s * 28, hy - 14); cc.lineTo(hx + s * 22 + ear * s, hy - 50 - ear); cc.lineTo(hx + s * 6, hy - 26); cc.closePath(); }, { fill: fur, shade: sh, light: L, k: 6, ol: OL, lw: 5.5 });
  c.strokeStyle = col(OL); c.lineWidth = 4.5; c.lineCap = "round";
  const open = p.mode !== "sleep" && !(p.mode === "alert" && false);
  if (open) {
    const rr = p.mode === "alert" ? 9 : 6.5;
    c.fillStyle = "#FFF3B0"; for (const s of [-12, 14]) { c.beginPath(); c.arc(hx + s - 8, hy - 4, rr, 0, TAU); c.fill(); c.stroke(); c.fillStyle = col(OL); c.fillRect(hx + s - 9.5, hy - 4 - rr, 3, rr * 2); c.fillStyle = "#FFF3B0"; }
    c.beginPath(); c.arc(hx - 16, hy + 12, 8, 0.2, Math.PI - 0.2); c.stroke();
    if (p.mode === "alert" || p.mode === "jump") { c.fillStyle = "#5E1B28"; c.beginPath(); c.ellipse(hx - 16, hy + 14, 8, 11, 0, 0, TAU); c.fill(); c.stroke(); }
  } else {
    c.beginPath(); c.arc(hx - 20, hy - 4, 7, 0.2, Math.PI - 0.2); c.moveTo(hx + 8, hy - 4); c.arc(hx + 4, hy - 4, 7, 0.2, Math.PI - 0.2); c.stroke();
    // sleeping Zz
    c.fillStyle = col("#EEF2FF"); c.font = "700 34px sans-serif"; const zp = (t * 0.8) % 1; c.globalAlpha = 1 - zp; c.fillText("z", hx - 40 - zp * 10, hy - 50 - zp * 50); c.globalAlpha = 1;
  }
  c.fillStyle = "#F7A3B0"; c.beginPath(); c.arc(hx - 30, hy + 4, 4, 0, TAU); c.fill();
  c.restore();
  void wt;
}

export function drawMidBack(c: Ctx, S: SceneS, held: boolean) {
  const run = (off: number) => {
    c.save(); c.translate(off, 0);
    drawFloor(c, S);
    drawLightPools(c, S);
    drawBookshelf(c, S);
    drawDoor(c, S);
    drawLamp(c, S);
    drawTable(c, S, held);
    drawSofa(c, S);
    if (!S.test) drawCat(c, S);
    c.restore();
  };
  if (S.test) { const k0 = Math.floor((S.cx - 1000) / P); for (let k = k0; k <= k0 + 2; k++) run(k * P); }
  else run(0);
}
export function wallOffsets(S: SceneS): number[] {
  if (!S.test) return [0];
  const Pw = P * 0.88; const k0 = Math.floor((S.cx * 0.88 - 1000) / Pw);
  return [k0 * Pw, (k0 + 1) * Pw, (k0 + 2) * Pw];
}

// ---------- FOREGROUND (f = 1.4): leaves, dust, wire ----------
export function drawForeground(c: Ctx, S: SceneS) {
  const t = S.t, g = wind(t), im = impact(t);
  const bases = S.test ? [0, 1, 2, 3, 4, 5].map((k) => Math.floor(S.cx * 1.4 / 3000) * 3000 + k * 1500) : [1900];
  // foreground potted plant, darker (closest to the lens), sways with the wind
  for (const bx of bases) {
    c.save(); c.translate(bx, 1930);
    for (let i = 0; i < 9; i++) {
      const a = -1.35 + i * 0.34 + Math.sin(t * 1.5 + i * 1.3 + bx) * (0.05 + 0.1 * g + 0.12 * im);
      const L = 330 + hash(i * 3 + bx) * 160;
      c.save(); c.rotate(a);
      cel(c, (cc) => { cc.moveTo(0, 0); cc.quadraticCurveTo(L * 0.34, -L * 0.3, 0, -L); cc.quadraticCurveTo(-L * 0.2, -L * 0.4, 0, 0); }, { fill: "#2E8B57", shade: "#1B5A37", light: LIGHT, k: 22, ol: OL, lw: 8 });
      c.restore();
    }
    c.restore();
  }
  // hanging cable with swinging bulb (top)
  const bxw = S.test ? Math.floor(S.cx * 1.4 / 1800) * 1800 + 900 : 1300;
  c.save(); c.translate(bxw, 0); c.rotate(swingAng(t, 1.1) * 1.2 + Math.sin(t * 1.0) * 0.02 * g);
  c.strokeStyle = col("#111"); c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 150); c.stroke();
  c.fillStyle = ra(lampColor(S), 0.5); c.beginPath(); c.arc(0, 176, 34, 0, TAU); c.fill();
  c.fillStyle = col("#FFF1B8"); c.beginPath(); c.arc(0, 176, 15, 0, TAU); c.fill(); c.strokeStyle = col(OL); c.lineWidth = 4; c.stroke();
  c.restore();
  // dust motes drifting in the lamp light
  for (let i = 0; i < 34; i++) {
    const x = ((hash(i * 5.3) * 2600 + t * (6 + hash(i) * 10) * (1 + g)) % 2600) + (S.test ? Math.floor(S.cx * 1.4 / 2600) * 2600 : 0);
    const y = 300 + hash(i * 8.1) * 1400 + Math.sin(t * 0.7 + i) * 18;
    c.fillStyle = `rgba(255,236,190,${0.18 + hash(i) * 0.25})`; c.beginPath(); c.arc(x, y, 2 + hash(i * 2) * 3, 0, TAU); c.fill();
  }
  void sstep;
}
