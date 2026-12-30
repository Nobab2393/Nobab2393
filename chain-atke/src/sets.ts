import { TAU, clamp, lerp } from "./util";

type Ctx = CanvasRenderingContext2D;

export interface Bird { x: number; y: number; vx: number; vy: number; fly: boolean; ph: number; home: number }
export interface SetState {
  t: number; camX: number; camY: number; zoom: number;
  door: { th: number; w: number; shake: number };
  fan: number; fanSpeed: number; flicker: number; tubeSwing: number; towel: number; poster: number;
  birds: Bird[]; glow: number; scream: number; wind: number; blinds: number; wetSign: number;
  stampShake: number; cupShake: number; hired: number; tubeOn: number; dustPulse: number;
}

const INK = "#17141f";
const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function rect(c: Ctx, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill; c.fillRect(x, y, w, h);
}
function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, lw = 0) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
function ellp(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, lw = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
}
function quad(c: Ctx, p: [number, number][], fill: string, lw = 0) {
  c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath();
  c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); }
}
function cloud(c: Ctx, x: number, y: number, s: number, col = "#ffffff") {
  c.fillStyle = col; c.beginPath();
  c.ellipse(x, y, 60 * s, 24 * s, 0, 0, TAU); c.ellipse(x - 34 * s, y + 6 * s, 36 * s, 18 * s, 0, 0, TAU); c.ellipse(x + 38 * s, y + 6 * s, 40 * s, 19 * s, 0, 0, TAU); c.ellipse(x + 6 * s, y - 16 * s, 34 * s, 22 * s, 0, 0, TAU);
  c.fill();
}
function bird(c: Ctx, b: Bird, t: number, s = 1) {
  c.save(); c.translate(b.x, b.y); c.scale(s * (b.vx < 0 ? -1 : 1), s);
  c.fillStyle = "#59606e"; c.strokeStyle = INK; c.lineWidth = 3;
  if (!b.fly) {
    c.beginPath(); c.ellipse(0, 0, 16, 11, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(14, -9, 7, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = "#f2b134"; c.beginPath(); c.moveTo(20, -10); c.lineTo(28, -8); c.lineTo(20, -6); c.fill();
    c.fillStyle = "#59606e"; c.beginPath(); c.moveTo(-14, -2); c.lineTo(-28, 4); c.lineTo(-14, 6); c.fill(); c.stroke();
    // head bob
    c.fillStyle = "#fff"; c.beginPath(); c.arc(16, -10, 1.6, 0, TAU); c.fill();
  } else {
    const fl = Math.sin(t * 28 + b.ph);
    c.beginPath(); c.ellipse(0, 0, 15, 9, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(14, -4, 6, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-4, -4); c.quadraticCurveTo(-6, -30 * fl, -22, -26 * fl - 4); c.quadraticCurveTo(-10, -8, 6, -2); c.closePath(); c.fill(); c.stroke();
  }
  c.restore();
}

/* ═══════════════════════ WASHROOM ═══════════════════════ */
export const DOOR = { x: 70, w: 270, top: 440, bot: 1300 };

function doorPerspective(S: SetState, side: "in" | "out", hx: number) {
  const th = S.door.th;
  const cw = Math.cos(th), sn = Math.sin(th);
  const k = (side === "in" ? 0.11 : -0.07) * sn;
  const H = DOOR.bot - DOOR.top;
  const sh = Math.sin(S.t * 90) * S.door.shake * 3;
  const xr = hx + DOOR.w * cw + sh;
  const topL = DOOR.top, botL = DOOR.bot;
  const topR = DOOR.top - H * k * 0.5, botR = DOOR.bot + H * k * 0.5;
  return { xr, topR, botR, topL, botL, P: (u: number, v: number) => ({ x: lerp(hx, xr, u), y: lerp(lerp(topL, topR, u), lerp(botL, botR, u), v) }) };
}

function drawDoorPanel(c: Ctx, S: SetState, side: "in" | "out", hx: number) {
  const g = doorPerspective(S, side, hx);
  const col = "#a8744b";
  quad(c, [[hx, g.topL], [g.xr, g.topR], [g.xr, g.botR], [hx, g.botL]], col, 7);
  // shade band near free edge
  const a = g.P(0.78, 0), b = g.P(1, 0), d = g.P(1, 1), e = g.P(0.78, 1);
  quad(c, [[a.x, a.y], [b.x, b.y], [d.x, d.y], [e.x, e.y]], "#8a5a38");
  for (const [v0, v1] of [[0.07, 0.45], [0.53, 0.94]]) {
    const p = [g.P(0.14, v0), g.P(0.86, v0), g.P(0.86, v1), g.P(0.14, v1)].map((q) => [q.x, q.y] as [number, number]);
    quad(c, p, "#b98557", 4);
  }
  const h = g.P(0.85, 0.52);
  ellp(c, h.x, h.y, 14, 14, "#e6e0cf", 4);
  if (side === "in") {
    const bolt = g.P(0.84, 0.44);
    rr(c, bolt.x - 22, bolt.y - 6, 30, 12, 4, "#c9ccd2", 3);
  } else {
    const p = [g.P(0.3, 0.1), g.P(0.7, 0.1), g.P(0.7, 0.2), g.P(0.3, 0.2)].map((q) => [q.x, q.y] as [number, number]);
    quad(c, p, "#2b6cb0", 3);
  }
}

export function drawWashroom(c: Ctx, S: SetState) {
  const t = S.t;
  const flick = S.flicker;
  // wall + tiles
  rect(c, -500, -600, 2100, 1900, "#bfe5e0");
  rect(c, -500, 820, 2100, 480, "#7fbdb8");
  rect(c, -500, 800, 2100, 24, "#e9f7f4");
  c.strokeStyle = "rgba(40,110,110,0.28)"; c.lineWidth = 3;
  c.beginPath();
  for (let x = -500; x <= 1600; x += 100) { c.moveTo(x, -600); c.lineTo(x, 1300); }
  for (let y = -600; y <= 1300; y += 100) { c.moveTo(-500, y + 20); c.lineTo(1600, y + 20); }
  c.stroke();
  rect(c, -500, -600, 2100, 650, "#dcd6c8");
  rect(c, -500, 48, 2100, 14, "#a59f90");
  // floor
  rect(c, -500, 1300, 2100, 800, "#d2cab6");
  rect(c, -500, 1282, 2100, 18, "#4d8a87");
  c.strokeStyle = "rgba(90,80,60,0.3)"; c.lineWidth = 3; c.beginPath();
  for (let i = -14; i <= 14; i++) { const xi = 540 + i * 150; c.moveTo(xi, 1300); c.lineTo(540 + (xi - 540) * 2.5, 2000); }
  for (const y of [1345, 1420, 1530, 1680, 1880]) { c.moveTo(-500, y); c.lineTo(1600, y); }
  c.stroke();

  // window + outside
  const wx = 760, wy = 360, ww = 240, wh = 340;
  c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
  rect(c, wx, wy, ww, wh, "#79cdfb"); rect(c, wx, wy + wh * 0.55, ww, wh * 0.45, "#a9e3ff");
  ellp(c, wx + 190, wy + 70, 38, 38, "#fff6c2");
  cloud(c, wx + ((t * 9) % 420) - 100, wy + 60, 0.8); cloud(c, wx + ((t * 6 + 200) % 420) - 100, wy + 150, 0.6, "#f2fbff");
  // tree branch swaying
  c.strokeStyle = "#5b3f2b"; c.lineWidth = 9; c.lineCap = "round";
  const sway = Math.sin(t * 1.7) * 6 + Math.sin(t * 4.1) * 2 + S.scream * Math.sin(t * 40) * 6;
  c.beginPath(); c.moveTo(wx - 10, wy + 250); c.quadraticCurveTo(wx + 70, wy + 230 + sway, wx + 150 + sway, wy + 280); c.stroke();
  for (let i = 0; i < 7; i++) {
    const lx = wx + 30 + i * 22 + Math.sin(t * 2 + i) * 4 + sway * (i / 7), ly = wy + 238 + (i % 2) * 18 + Math.sin(t * 3 + i * 2) * 3;
    ellp(c, lx, ly, 18, 9, i % 2 ? "#4aa04a" : "#3a8a3e");
  }
  // wire
  c.strokeStyle = "#2c2c33"; c.lineWidth = 3; c.beginPath(); c.moveTo(wx, wy + 175); c.quadraticCurveTo(wx + 120, wy + 192, wx + ww, wy + 172); c.stroke();
  for (const b of S.birds) bird(c, { ...b, x: b.x, y: b.y }, t, 0.9);
  c.restore();
  // sun light shaft
  const glow = S.glow;
  c.save();
  c.fillStyle = `rgba(255,236,160,${0.17 + glow * 0.3})`;
  quad(c, [[wx, wy + wh], [wx + ww, wy + wh], [wx - 340, 1300], [wx - 620, 1300]], c.fillStyle as string);
  c.fillStyle = `rgba(255,255,255,${0.1 + glow * 0.2})`;
  quad(c, [[wx + 100, wy + wh], [wx + 140, wy + wh], [wx - 410, 1300], [wx - 460, 1300]], c.fillStyle as string);
  c.restore();
  // window frame
  c.strokeStyle = "#f4f4f4"; c.lineWidth = 18; c.strokeRect(wx, wy, ww, wh);
  c.lineWidth = 10; c.beginPath(); c.moveTo(wx + ww / 2, wy); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh * 0.5); c.lineTo(wx + ww, wy + wh * 0.5); c.stroke();
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(wx - 9, wy - 9, ww + 18, wh + 18);
  c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 12; c.beginPath(); c.moveTo(wx + 30, wy + 90); c.lineTo(wx + 70, wy + 20); c.stroke();

  // exhaust fan
  const fx = 880, fy = 230;
  rr(c, fx - 78, fy - 78, 156, 156, 14, "#d8d8dd", 5);
  ellp(c, fx, fy, 62, 62, "#2d2f38", 4);
  c.save(); c.translate(fx, fy);
  for (let g = 3; g >= 0; g--) {
    const ghost = S.fanSpeed > 6 ? g : 0;
    c.globalAlpha = g === 0 ? 1 : 0.18;
    c.rotate(g === 0 ? 0 : -0.25);
    for (let k = 0; k < 4; k++) {
      c.save(); c.rotate(S.fan + (k * Math.PI) / 2 + (ghost ? 0 : 0));
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(30, -20, 54, -8); c.quadraticCurveTo(40, 14, 0, 6); c.closePath();
      c.fillStyle = "#c6ccd6"; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); c.restore();
    }
    if (S.fanSpeed < 6) break;
  }
  c.restore(); c.globalAlpha = 1;
  ellp(c, fx, fy, 11, 11, "#8d94a3", 3);
  // dust streaming from fan when fast
  // sink
  const sx = 880;
  rr(c, sx - 40, 1040, 80, 260, 10, "#f1f3f5", 5);
  c.beginPath(); c.moveTo(sx - 125, 920); c.lineTo(sx + 125, 920); c.quadraticCurveTo(sx + 125, 1060, sx, 1066); c.quadraticCurveTo(sx - 125, 1060, sx - 125, 920); c.closePath();
  c.fillStyle = "#f6f8fa"; c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
  ellp(c, sx, 928, 108, 18, "#aee2f7", 4);
  // tap
  c.strokeStyle = INK; c.lineWidth = 22; c.lineCap = "round"; c.beginPath(); c.moveTo(sx, 920); c.lineTo(sx, 860); c.quadraticCurveTo(sx, 836, sx - 30, 836); c.lineTo(sx - 54, 836); c.stroke();
  c.strokeStyle = "#cfd6df"; c.lineWidth = 12; c.beginPath(); c.moveTo(sx, 920); c.lineTo(sx, 860); c.quadraticCurveTo(sx, 836, sx - 30, 836); c.lineTo(sx - 54, 836); c.stroke();
  // drip
  const ph = (t % 1.3) / 1.3;
  if (ph < 0.3) { const q = ph / 0.3; const dy = 846 + q * q * 74; c.fillStyle = "#8fd6ff"; c.beginPath(); c.moveTo(sx - 54, dy - 12); c.quadraticCurveTo(sx - 44, dy + 6, sx - 54, dy + 8); c.quadraticCurveTo(sx - 64, dy + 6, sx - 54, dy - 12); c.fill(); }
  else if (ph < 0.62) { const q = (ph - 0.3) / 0.32; c.strokeStyle = `rgba(255,255,255,${1 - q})`; c.lineWidth = 3; c.beginPath(); c.ellipse(sx - 54, 928, 6 + q * 34, 2 + q * 8, 0, 0, TAU); c.stroke(); }
  else { c.fillStyle = "#8fd6ff"; }

  // door
  const hx = DOOR.x;
  rect(c, hx - 12, DOOR.top - 12, DOOR.w + 24, DOOR.bot - DOOR.top + 12, "#5b4535");
  // corridor seen through the opening
  c.save(); c.beginPath(); c.rect(hx, DOOR.top, DOOR.w, DOOR.bot - DOOR.top); c.clip();
  rect(c, hx, DOOR.top, DOOR.w, 860, "#fff0c2"); rect(c, hx, 1120, DOOR.w, 180, "#e4c98b");
  for (let i = 0; i < 2; i++) {
    const px = hx + 40 + ((t * (60 + i * 40) + i * 150) % 320) - 40;
    c.fillStyle = i ? "#6a5a8a" : "#4a6a8a";
    c.beginPath(); c.ellipse(px, 1010, 22, 28, 0, 0, TAU); c.fill(); c.fillRect(px - 22, 1030, 44, 90);
    const sw = Math.sin(t * 6 + i * 2) * 14;
    c.fillRect(px - 16 + sw, 1120, 12, 70); c.fillRect(px + 4 - sw, 1120, 12, 70);
  }
  c.restore();
  if (S.door.th > 0.02) drawDoorPanel(c, S, "in", hx); else drawDoorPanel(c, S, "in", hx);
  // light spill on floor
  if (S.door.th > 0.15) {
    c.fillStyle = `rgba(255,232,150,${0.28 * Math.min(1, S.door.th)})`;
    quad(c, [[hx, 1300], [hx + 270, 1300], [hx + 520, 1500], [hx + 150, 1620]], c.fillStyle as string);
  }
  // door shadow lines gap
  // poster
  c.save(); c.translate(560, 330); c.rotate(S.poster);
  rr(c, -62, -4, 124, 168, 6, "#fff9e4", 5);
  c.fillStyle = "#2b6cb0"; c.fillRect(-48, 12, 96, 26);
  c.fillStyle = "#fff"; c.font = "800 18px sans-serif"; c.textAlign = "center"; c.fillText("WASH", 0, 31);
  ellp(c, 0, 92, 30, 36, "#f2c9a0", 4); c.fillStyle = "#2b6cb0"; c.fillRect(-26, 118, 52, 30);
  ellp(c, 14 + Math.sin(t * 3) * 3, 70, 5, 5, "#aee2f7");
  c.restore();
  // towel on hook (pendulum)
  c.save(); c.translate(440, 560); ellp(c, 0, 0, 9, 9, "#999", 3); c.rotate(S.towel + Math.sin(t * 1.3) * 0.015 + S.wind * 0.02);
  rr(c, -40, 4, 80, 200, 8, "#f08a3c", 5); c.fillStyle = "#f6b27a"; c.fillRect(-40, 60, 80, 18); c.fillRect(-40, 120, 80, 18);
  c.restore();
  // tube light (hung by chains, swings)
  c.save(); c.translate(540, 60); c.rotate(S.tubeSwing);
  c.strokeStyle = "#555"; c.lineWidth = 5; c.beginPath(); c.moveTo(-250, 0); c.lineTo(-250, 90); c.moveTo(250, 0); c.lineTo(250, 90); c.stroke();
  const lit = flick * S.tubeOn;
  rr(c, -300, 90, 600, 40, 10, "#9aa0ab", 4);
  rr(c, -280, 124, 560, 22, 11, lit > 0.5 ? "#fffdf0" : lit > 0.2 ? "#d8d8c0" : "#7e7e74", 3);
  if (lit > 0.3) {
    c.fillStyle = `rgba(255,252,225,${0.12 * lit})`;
    quad(c, [[-280, 146], [280, 146], [620, 1250], [-620, 1250]], c.fillStyle as string);
  }
  c.restore();
}

export function drawWashroomFG(c: Ctx, S: SetState) {
  const t = S.t;
  // dangling wire (foreground, faster parallax feel)
  c.save(); c.translate(S.camX * -0.22 + 70, 40); c.rotate(S.tubeSwing * 1.3 + Math.sin(t * 1.1) * 0.03);
  c.strokeStyle = "#1c1c22"; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(14, 90, 0, 200); c.stroke();
  rr(c, -12, 196, 24, 34, 6, "#e0a030", 4);
  c.restore();
  // dust motes in the sun shaft
  for (let i = 0; i < 26; i++) {
    const k = i / 26;
    const x = 480 + hash(i) * 460 - ((t * (8 + hash(i + 9) * 12)) % 80) + Math.sin(t * 0.8 + i) * 12;
    const y = 700 + ((hash(i + 3) * 600 + t * (10 + hash(i + 5) * 14) + S.dustPulse * 80) % 600);
    if (x < 940 - (y - 700) * 0.55 && x > 760 - (y - 700) * 0.9 - 120) {
      c.fillStyle = `rgba(255,255,230,${0.4 + 0.3 * Math.sin(t * 2 + i)})`;
      c.beginPath(); c.arc(x, y, 2 + k * 2, 0, TAU); c.fill();
    }
  }
  // low-light vignette to push focus
  const g = c.createRadialGradient(540, 900, 500, 540, 900, 1200);
  g.addColorStop(0, "rgba(10,30,40,0)"); g.addColorStop(1, "rgba(10,30,40,0.22)");
  c.fillStyle = g; c.fillRect(-400, -400, 1900, 2400);
}

/* ═══════════════════════ CORRIDOR ═══════════════════════ */
export const CORR_DOOR_X = 2400;

export function drawCorridor(c: Ctx, S: SetState) {
  const t = S.t;
  const cx = S.camX;
  const L = cx - 1000, R = cx + 1000;
  const par = (f: number) => cx * (1 - f);
  rect(c, L - 100, -600, R - L + 200, 860, "#ece6da");
  rect(c, L - 100, 260, R - L + 200, 1040, "#f2e4c6");
  rect(c, L - 100, 930, R - L + 200, 370, "#c9a77a");
  rect(c, L - 100, 918, R - L + 200, 16, "#8a6a45");
  rect(c, L - 100, 1280, R - L + 200, 20, "#5a4632");
  rect(c, L - 100, 1300, R - L + 200, 800, "#7e8497");
  // carpet runner stripes
  rect(c, L - 100, 1330, R - L + 200, 40, "#697089");
  const t0 = Math.floor(L / 180) * 180;
  c.strokeStyle = "rgba(30,30,60,0.22)"; c.lineWidth = 3; c.beginPath();
  for (let x = t0; x < R + 200; x += 180) { c.moveTo(x, 1300); c.lineTo(x + (x - cx) * 0.9, 2000); }
  for (const y of [1380, 1480, 1620, 1820]) { c.moveTo(L - 100, y); c.lineTo(R + 100, y); }
  c.stroke();

  const doors = [{ x: 1000 }, { x: CORR_DOOR_X }, { x: 3300 }];
  const blocked = (x: number) => doors.some((d) => x + 380 > d.x - 80 && x < d.x + 340) || (x + 380 > 1260 && x < 1660) || (x + 380 > 1760 && x < 1900);

  // glass panes with far parallax inside
  for (let i = Math.floor((L - 640) / 640); i <= Math.ceil(R / 640); i++) {
    const x0 = i * 640 + 120;
    if (blocked(x0)) continue;
    const y0 = 420, w = 380, h = 520;
    c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
    rect(c, x0, y0, w, h, "#86d1ff"); rect(c, x0, y0 + 240, w, 280, "#b4e6ff");
    // far clouds f=.1
    for (let k = 0; k < 5; k++) cloud(c, ((k * 360 + t * 11) % 1800) - 300 + par(0.1) * 1, y0 + 70 + (k % 3) * 60, 0.9 + (k % 2) * 0.3);
    // distant plane
    const px = ((t * 34) % 2600) - 500 + par(0.12);
    c.fillStyle = "#fff"; c.fillRect(px, y0 + 36, 34, 6); c.fillRect(px + 6, y0 + 28, 8, 22);
    // skyline f=.3
    const bi0 = Math.floor((L - par(0.3) - 400) / 150);
    for (let b = bi0; b < bi0 + 18; b++) {
      const bw = 90 + hash(b) * 70, bh = 120 + hash(b + 40) * 230;
      const bx = b * 150 + par(0.3);
      rect(c, bx, y0 + h - bh, bw, bh + 4, b % 2 ? "#7aa6cf" : "#8db6dc");
      for (let wy = 0; wy < bh - 24; wy += 34) for (let wx = 10; wx < bw - 16; wx += 26) if (hash(b * 31 + wy + wx) > 0.55) rect(c, bx + wx, y0 + h - bh + 14 + wy, 12, 16, "#e8f4ff");
    }
    // near row f=.6 with birds
    const bb = Math.floor((L - par(0.6)) / 260) - 1;
    for (let b = bb; b < bb + 9; b++) {
      const bw = 140 + hash(b + 77) * 80, bh = 70 + hash(b + 12) * 110;
      rect(c, b * 260 + par(0.6), y0 + h - bh, bw, bh + 4, "#5d8ab5");
    }
    for (let k = 0; k < 2; k++) {
      const bx = ((t * (60 + k * 25) + k * 500) % 1400) - 200 + par(0.2);
      bird(c, { x: bx, y: y0 + 130 + k * 50 + Math.sin(t * 2 + k) * 10, vx: 1, vy: 0, fly: true, ph: k * 2, home: 0 }, t, 0.7);
    }
    c.restore();
    c.lineWidth = 16; c.strokeStyle = "#f7f7f7"; c.strokeRect(x0, y0, w, h);
    c.lineWidth = 8; c.beginPath(); c.moveTo(x0 + w / 2, y0); c.lineTo(x0 + w / 2, y0 + h); c.moveTo(x0, y0 + h * 0.45); c.lineTo(x0 + w, y0 + h * 0.45); c.stroke();
    c.lineWidth = 4; c.strokeStyle = INK; c.strokeRect(x0 - 8, y0 - 8, w + 16, h + 16);
    c.strokeStyle = "rgba(255,255,255,0.4)"; c.lineWidth = 14; c.beginPath(); c.moveTo(x0 + 40, y0 + 120); c.lineTo(x0 + 110, y0 + 20); c.stroke();
    // sill + sun patch on floor
    rect(c, x0 - 14, y0 + h + 8, w + 28, 16, "#d8cdb4");
  }
  // sun light bands on floor (light from the left window side)
  c.fillStyle = "rgba(255,240,180,0.16)";
  for (let i = Math.floor((L - 640) / 640); i <= Math.ceil(R / 640); i++) {
    const x0 = i * 640 + 120;
    if (blocked(x0)) continue;
    quad(c, [[x0 + 60, 1300], [x0 + 400, 1300], [x0 + 760, 1700], [x0 + 330, 1700]], c.fillStyle as string);
  }
  // ceiling light panels
  for (let i = Math.floor(L / 500) - 1; i <= Math.ceil(R / 500); i++) {
    const x = i * 500 + 250;
    const fl = i === 2 ? (Math.sin(t * 23) > 0.6 ? 0.4 : 1) : 1;
    rr(c, x - 90, 200, 180, 36, 6, fl > 0.5 ? "#fffef0" : "#cfcfc0", 3);
    c.fillStyle = `rgba(255,250,215,${0.1 * fl})`; quad(c, [[x - 90, 236], [x + 90, 236], [x + 220, 620], [x - 220, 620]], c.fillStyle as string);
  }
  // ceiling fan (side view)
  const fx = 1250 + 0;
  c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(fx, 130); c.lineTo(fx, 175); c.stroke();
  rr(c, fx - 20, 170, 40, 22, 8, "#8a6a45", 4);
  for (let k = 0; k < 2; k++) {
    const a = S.fan + k * Math.PI;
    const bx = Math.cos(a) * 170, by = Math.sin(a) * 18;
    c.strokeStyle = INK; c.lineWidth = 24; c.lineCap = "round"; c.beginPath(); c.moveTo(fx, 190); c.lineTo(fx + bx, 192 + by); c.stroke();
    c.strokeStyle = "#a9794a"; c.lineWidth = 15; c.beginPath(); c.moveTo(fx, 190); c.lineTo(fx + bx, 192 + by); c.stroke();
  }

  // wall clock
  c.save(); c.translate(1560, 440);
  ellp(c, 0, 0, 70, 70, "#fff", 6);
  for (let k = 0; k < 12; k++) { c.save(); c.rotate((k * Math.PI) / 6); c.fillStyle = INK; c.fillRect(-3, -62, 6, k % 3 ? 8 : 14); c.restore(); }
  const sec = Math.floor(t) % 60;
  c.lineCap = "round";
  c.save(); c.rotate(((9 + 55 / 60) * Math.PI) / 6); c.lineWidth = 8; c.strokeStyle = INK; c.beginPath(); c.moveTo(0, 6); c.lineTo(0, -34); c.stroke(); c.restore();
  c.save(); c.rotate((55 * Math.PI) / 30); c.lineWidth = 6; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -52); c.stroke(); c.restore();
  c.save(); c.rotate((sec * Math.PI) / 30 + Math.sin((t % 1) * 30) * 0.02 * (1 - (t % 1))); c.lineWidth = 3; c.strokeStyle = "#d33"; c.beginPath(); c.moveTo(0, 12); c.lineTo(0, -58); c.stroke(); c.restore();
  c.restore();

  // notice board
  c.save(); c.translate(1300, 470);
  rr(c, 0, 0, 230, 250, 8, "#b98a5a", 6);
  for (let k = 0; k < 4; k++) {
    c.save(); c.translate(26 + (k % 2) * 110, 24 + Math.floor(k / 2) * 110); c.rotate(Math.sin(t * 2.2 + k) * 0.03 * (1 + S.wind * 3) + (k - 1.5) * 0.02);
    rr(c, 0, 0, 90, 96, 3, k % 2 ? "#fff6a8" : "#ffffff", 3);
    c.fillStyle = "rgba(0,0,0,0.25)"; for (let l = 0; l < 5; l++) c.fillRect(8, 14 + l * 15, 60 + (l % 2) * 14, 4);
    c.restore();
  }
  c.restore();

  // fire exit sign
  rr(c, 650, 330, 120, 50, 6, "#1a9a55", 4);
  c.fillStyle = "#fff"; c.font = "800 22px sans-serif"; c.textAlign = "center"; c.fillText("EXIT", 710, 364);

  // plants
  for (const px of [650, 2050, 2900]) {
    rr(c, px - 40, 1190, 80, 110, 8, "#b7573a", 5);
    for (let k = 0; k < 7; k++) {
      const a = -1.2 + k * 0.4 + Math.sin(t * 1.6 + k + px) * 0.05 + S.wind * Math.sin(t * 5 + k) * 0.08;
      c.save(); c.translate(px, 1195); c.rotate(a);
      c.fillStyle = k % 2 ? "#3c9a46" : "#2d8a3a"; c.strokeStyle = INK; c.lineWidth = 4;
      c.beginPath(); c.ellipse(0, -70, 20, 76, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
    }
  }
  // water cooler
  const wc = 1800;
  rr(c, wc - 46, 1000, 92, 300, 10, "#d6dce4", 5);
  rr(c, wc - 38, 810, 76, 190, 24, "#8fd6ff", 5);
  for (let k = 0; k < 4; k++) { const by = 980 - ((t * 60 + k * 45) % 170); ellp(c, wc + Math.sin(t * 2 + k) * 14, by, 6, 6, "rgba(255,255,255,0.8)"); }
  rr(c, wc - 12, 1060, 24, 18, 4, "#2b6cb0", 3);

  // wet floor sign
  const wob = S.wetSign;
  c.save(); c.translate(1500, 1300); c.rotate(wob);
  quad(c, [[-52, 0], [52, 0], [30, -150], [-30, -150]], "#f6c90e", 5);
  c.fillStyle = INK; c.font = "800 18px sans-serif"; c.textAlign = "center"; c.fillText("WET", 0, -88); c.fillText("FLOOR", 0, -64);
  ellp(c, 0, -122, 12, 12, "#fff", 3);
  c.restore();
  c.fillStyle = "rgba(160,215,255,0.4)"; c.beginPath(); c.ellipse(1520, 1330, 150, 18, 0, 0, TAU); c.fill();
  c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.ellipse(1480, 1326, 60, 6, 0, 0, TAU); c.fill();

  // office door A
  drawStaticDoor(c, 1000, "HR", "#7b5a8a");
  // interview door
  drawStaticDoor(c, 3300, "INTERVIEW ROOM", "#2f6f4a");
  c.fillStyle = Math.sin(t * 4) > 0 ? "#ff3b30" : "#7a1a16"; c.beginPath(); c.arc(3430, 400, 14, 0, TAU); c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
  c.fillStyle = INK; c.font = "800 18px sans-serif"; c.fillText("IN SESSION", 3430, 440);
  // washroom door (outside view)
  const hx = CORR_DOOR_X;
  rect(c, hx - 14, DOOR.top - 14, DOOR.w + 28, DOOR.bot - DOOR.top + 14, "#5b4535");
  c.save(); c.beginPath(); c.rect(hx, DOOR.top, DOOR.w, DOOR.bot - DOOR.top); c.clip();
  rect(c, hx, DOOR.top, DOOR.w, 860, "#a6d7d2"); rect(c, hx, 1150, DOOR.w, 150, "#9d9684");
  rect(c, hx + 40, DOOR.top + 70, 190, 28, S.tubeOn * S.flicker > 0.4 ? "#fffbe6" : "#a8a898");
  c.restore();
  drawDoorPanel(c, S, "out", hx);
  rr(c, hx + 85, 320, 100, 80, 10, "#2b6cb0", 5);
  c.fillStyle = "#fff"; c.font = "800 44px sans-serif"; c.textAlign = "center"; c.fillText("WC", hx + 135, 378);
  if (S.door.th > 0.15) {
    c.fillStyle = `rgba(255,248,200,${0.25 * Math.min(1, S.door.th)})`;
    quad(c, [[hx, 1300], [hx + 260, 1300], [hx + 420, 1520], [hx - 120, 1520]], c.fillStyle as string);
  }
}

function drawStaticDoor(c: Ctx, x: number, label: string, col: string) {
  rect(c, x - 14, DOOR.top - 14, DOOR.w + 28, DOOR.bot - DOOR.top + 14, "#5b4535");
  rr(c, x, DOOR.top, DOOR.w, DOOR.bot - DOOR.top, 0, "#b98557", 6);
  rr(c, x + 34, DOOR.top + 60, DOOR.w - 68, 300, 6, "#c99668", 4);
  rr(c, x + 34, DOOR.top + 400, DOOR.w - 68, 380, 6, "#c99668", 4);
  ellp(c, x + DOOR.w - 36, 900, 14, 14, "#e6e0cf", 4);
  rr(c, x + 20, 340, DOOR.w - 40, 62, 8, col, 5);
  c.fillStyle = "#fff"; c.font = `800 ${label.length > 5 ? 20 : 34}px sans-serif`; c.textAlign = "center"; c.fillText(label, x + DOOR.w / 2, 380);
}

export function drawCorridorFG(c: Ctx, S: SetState) {
  const cx = S.camX;
  // foreground pillars pass faster than everything (f = 1.5)
  const off = cx * (1 - 1.5);
  for (const base of [700, 1900, 3050]) {
    const x = base + off;
    if (Math.abs(x - cx) > 1100) continue;
    rect(c, x - 52, -400, 104, 1900, "#9a8a76"); rect(c, x - 52, -400, 30, 1900, "#b3a38d"); rect(c, x + 28, -400, 24, 1900, "#74664f");
    c.strokeStyle = INK; c.lineWidth = 5; c.strokeRect(x - 52, -400, 104, 1900);
    rect(c, x - 52, 1000, 104, 12, "#5b4a38");
  }
  // glare + vignette
  const g = c.createRadialGradient(cx, 960, 600, cx, 960, 1400);
  g.addColorStop(0, "rgba(40,30,20,0)"); g.addColorStop(1, "rgba(40,30,20,0.16)");
  c.fillStyle = g; c.fillRect(cx - 1200, -400, 2400, 2400);
}

/* ═══════════════════════ INTERVIEW ROOM ═══════════════════════ */
export function drawOffice(c: Ctx, S: SetState) {
  const t = S.t;
  rect(c, -500, -500, 2100, 1800, "#ead7b2");
  rect(c, -500, 880, 2100, 420, "#a47a4f");
  c.strokeStyle = "rgba(60,30,10,0.35)"; c.lineWidth = 4; c.beginPath();
  for (let x = -480; x < 1600; x += 90) { c.moveTo(x, 900); c.lineTo(x, 1300); }
  c.stroke();
  rect(c, -500, 868, 2100, 20, "#74512f");
  rect(c, -500, -500, 2100, 590, "#f5f0e4"); rect(c, -500, 80, 2100, 14, "#cbbf9f");
  rect(c, -500, 1300, 2100, 800, "#6b4a37");
  c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = 3; c.beginPath();
  for (let y = 1360; y < 2000; y += 70) { c.moveTo(-500, y); c.lineTo(1600, y); }
  c.stroke();
  // rug
  rr(c, 130, 1340, 800, 240, 20, "#8e3b3b", 0); rr(c, 150, 1355, 760, 210, 16, "#a64848", 0);

  // window (left) with parallax city + blinds
  const wx = 60, wy = 190, ww = 340, wh = 560;
  c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
  rect(c, wx, wy, ww, wh, "#82cffb"); rect(c, wx, wy + 300, ww, 260, "#b6e7ff");
  cloud(c, wx + ((t * 8) % 520) - 100, wy + 90, 1); cloud(c, wx + ((t * 5 + 260) % 520) - 100, wy + 200, 0.7);
  for (let b = 0; b < 6; b++) {
    const bw = 70 + hash(b + 90) * 50, bh = 150 + hash(b + 4) * 200;
    rect(c, wx + b * 64 - 10 - (t * 1.5) % 10, wy + wh - bh, bw, bh, b % 2 ? "#7aa6cf" : "#6c97c2");
  }
  const bx = wx + ((t * 70) % 600) - 100;
  bird(c, { x: bx, y: wy + 150 + Math.sin(t * 2) * 10, vx: 1, vy: 0, fly: true, ph: 1, home: 0 }, t, 0.8);
  c.restore();
  // blinds
  c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
  const drop = 190 + Math.sin(t * 0.9) * 4 + S.blinds * 10;
  for (let y = 0; y < drop; y += 26) {
    rect(c, wx, wy + y + Math.sin(t * 1.2 + y * 0.05) * 1.5, ww, 18, "#efe7d2");
    rect(c, wx, wy + y + 14 + Math.sin(t * 1.2 + y * 0.05) * 1.5, ww, 4, "#b9ae92");
  }
  c.restore();
  c.lineWidth = 16; c.strokeStyle = "#f9f9f9"; c.strokeRect(wx, wy, ww, wh); c.lineWidth = 4; c.strokeStyle = INK; c.strokeRect(wx - 8, wy - 8, ww + 16, wh + 16);
  // sun bands thrown on wall & desk
  c.fillStyle = "rgba(255,238,170,0.20)";
  for (let k = 0; k < 4; k++) {
    const yy = wy + 270 + k * 120 + Math.sin(t * 0.3) * 6;
    quad(c, [[wx + ww, yy], [wx + ww, yy + 50], [wx + ww + 520, yy + 330], [wx + ww + 520, yy + 280]], c.fillStyle as string);
  }

  // glass partition w/ passer silhouettes
  c.save(); c.beginPath(); c.rect(700, 200, 330, 500); c.clip();
  rect(c, 700, 200, 330, 500, "#cfe6e8");
  for (let i = 0; i < 2; i++) {
    const px = 640 + ((t * (50 + i * 30) + i * 200) % 560);
    c.fillStyle = i ? "rgba(80,70,110,0.7)" : "rgba(60,90,120,0.7)";
    c.beginPath(); c.arc(px, 420, 30, 0, TAU); c.fill(); c.fillRect(px - 32, 450, 64, 150); c.fillRect(px - 26 + Math.sin(t * 6) * 10, 600, 20, 100);
  }
  c.restore();
  c.lineWidth = 12; c.strokeStyle = "#7d8a8c"; c.strokeRect(700, 200, 330, 500); c.beginPath(); c.moveTo(865, 200); c.lineTo(865, 700); c.stroke();
  c.lineWidth = 4; c.strokeStyle = INK; c.strokeRect(694, 194, 342, 512);

  // clock
  c.save(); c.translate(560, 260);
  ellp(c, 0, 0, 56, 56, "#fff", 6);
  c.lineCap = "round"; c.strokeStyle = INK;
  c.save(); c.rotate(0.3); c.lineWidth = 7; c.beginPath(); c.moveTo(0, 5); c.lineTo(0, -26); c.stroke(); c.restore();
  c.save(); c.rotate(Math.PI * 1.1); c.lineWidth = 5; c.beginPath(); c.moveTo(0, 5); c.lineTo(0, -40); c.stroke(); c.restore();
  c.save(); c.rotate((Math.floor(t) % 60) * 0.1047); c.lineWidth = 2.5; c.strokeStyle = "#d33"; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -46); c.stroke(); c.restore();
  c.restore();
  // certificate (swings when desk is slammed)
  c.save(); c.translate(470, 150); c.rotate(S.poster);
  rr(c, -50, 0, 100, 72, 4, "#6b4a2f", 4); rr(c, -42, 8, 84, 56, 2, "#fffaf0"); c.fillStyle = "#b8860b"; c.fillRect(-30, 20, 60, 6); c.fillRect(-24, 34, 48, 4); c.fillRect(-24, 44, 48, 4);
  c.restore();

  // ceiling fan side view
  const fx = 540 + Math.sin(t * 2.6) * 3;
  c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(540, -20); c.lineTo(fx, 62); c.stroke();
  rr(c, fx - 24, 56, 48, 24, 10, "#6b4a2f", 4);
  for (let k = 0; k < 2; k++) {
    const a = S.fan + k * Math.PI;
    const bx = Math.cos(a) * 200, by = Math.sin(a) * 20;
    c.lineCap = "round"; c.strokeStyle = INK; c.lineWidth = 26; c.beginPath(); c.moveTo(fx, 70); c.lineTo(fx + bx, 72 + by); c.stroke();
    c.strokeStyle = "#b5824f"; c.lineWidth = 17; c.beginPath(); c.moveTo(fx, 70); c.lineTo(fx + bx, 72 + by); c.stroke();
  }
  // plant
  const px = 1010;
  rr(c, px - 44, 1180, 88, 120, 8, "#4d6aa0", 5);
  for (let k = 0; k < 8; k++) {
    const a = -1.3 + k * 0.37 + Math.sin(t * 1.4 + k) * 0.05;
    c.save(); c.translate(px, 1185); c.rotate(a); c.fillStyle = k % 2 ? "#3c9a46" : "#2d8a3a"; c.strokeStyle = INK; c.lineWidth = 4;
    c.beginPath(); c.ellipse(0, -76, 20, 80, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
  }
}

/** desk + props drawn between characters; chairs drawn before characters */
export function drawOfficeChairs(c: Ctx) {
  for (const [x, dir] of [[230, 1], [850, -1]] as [number, number][]) {
    // backrest behind sitter
    rr(c, x - dir * 100 - 22, 960, 44, 290, 14, "#3a3f55", 6);
    rr(c, x - 78, 1240, 156, 26, 10, "#2f3347", 6);
    c.strokeStyle = INK; c.lineWidth = 12; c.beginPath(); c.moveTo(x, 1266); c.lineTo(x, 1300); c.stroke();
    c.lineWidth = 8; c.beginPath(); c.moveTo(x - 60, 1306); c.lineTo(x + 60, 1306); c.stroke();
  }
}
export function drawOfficeDesk(c: Ctx, S: SetState) {
  const t = S.t;
  const dx = 470, dw = 160, top = 1075;
  rr(c, dx + 8, top + 28, dw - 16, 1300 - top - 28, 4, "#7c552f", 6);
  rr(c, dx - 20, top, dw + 40, 30, 8, "#b98557", 6);
  c.fillStyle = "rgba(255,238,170,0.22)"; quad(c, [[dx - 20, top], [dx + dw + 20, top], [dx + dw - 40, top + 30], [dx - 20, top + 30]], c.fillStyle as string);
  // laptop
  c.save(); c.translate(dx + 18, top);
  rr(c, 0, -10, 70, 10, 3, "#aab", 3);
  quad(c, [[6, -10], [26, -92], [66, -92], [58, -10]], "#333845", 4);
  quad(c, [[14, -14], [30, -84], [60, -84], [52, -14]], "#4aa3ff");
  c.fillStyle = "rgba(255,255,255,0.8)"; for (let l = 0; l < 4; l++) c.fillRect(24 + l * 3 - 4, -76 + l * 14, 18 + ((t * 20 + l * 7) % 9), 4);
  c.restore();
  // cup with steam + rattle
  const sh = Math.sin(t * 80) * S.cupShake * 2;
  c.save(); c.translate(dx + dw - 28 + sh, top);
  rr(c, -16, -34, 32, 34, 6, "#f4f4f4", 4); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(18, -18, 9, -1.4, 1.4); c.stroke();
  ellp(c, 0, -32, 14, 4, "#b86a3a");
  c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 4;
  for (let k = 0; k < 3; k++) { c.beginPath(); const ph = (t * 0.9 + k * 0.33) % 1; c.moveTo(-8 + k * 8 + Math.sin(ph * 6 + k) * 4, -40 - ph * 50); c.quadraticCurveTo(-4 + k * 8 + Math.sin(ph * 6 + k) * 8, -60 - ph * 50, -8 + k * 8, -70 - ph * 50); c.globalAlpha = 1 - ph; c.stroke(); c.globalAlpha = 1; }
  c.restore();
  // papers
  c.save(); c.translate(dx + 98, top - 3); rr(c, -8, -8, 52, 8, 2, "#fff", 3); c.restore();
  // stamp pad
  rr(c, dx + 110, top - 22, 28, 22, 4, "#c0392b", 4);
  // HIRED stamp mark
  if (S.hired > 0) {
    c.save(); c.translate(dx + 80, top - 28); c.rotate(-0.12); c.globalAlpha = Math.min(1, S.hired * 3);
    const sc = 1 + Math.max(0, 1 - S.hired * 4) * 0.8;
    c.scale(sc, sc);
    c.strokeStyle = "#d62828"; c.lineWidth = 6; c.strokeRect(-70, -26, 140, 52);
    c.fillStyle = "#d62828"; c.font = "900 38px sans-serif"; c.textAlign = "center"; c.fillText("HIRED", 0, 12);
    c.restore();
  }
}
