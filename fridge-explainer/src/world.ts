// Background (kitchen) + HUD layers: gauge, labels, subtitles, banners, stamps, CTA.
import {
  Ctx, W, H, INK, FONT, circle, clamp, easeOut, easeOutBack, easeOutElastic, fillStroke, glow, kf, lerp, mixColor, prog,
  pulse, rgba, rnd, rr, smooth, sparkle, star, text,
} from "./util";
import {
  ANALOGIES, BANNERS, CHOICE_A, CHOICE_B, GSCALE, LABELS, LINES, LINE_WORDS, NUMS, PROBLEMS, SOLVED, STEPS, T, gaugeAt,
  lineById, wt,
} from "./script";

const BN = "০১২৩৪৫৬৭৮৯";
export const bn = (n: number) => String(n).replace(/\d/g, (d) => BN[Number(d)]);

// ------------------------------------------------------------------ kitchen background
export function drawBackground(ctx: Ctx, t: number) {
  const X0 = -900;
  const X1 = 2000;
  // wall
  const g = ctx.createLinearGradient(0, -700, 0, 1470);
  g.addColorStop(0, "#ffeccb");
  g.addColorStop(1, "#ffd9a8");
  ctx.fillStyle = g;
  ctx.fillRect(X0, -900, X1 - X0, 1470 + 900);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  for (let x = X0; x < X1; x += 150) ctx.fillRect(x, -900, 70, 2400);

  // tile backsplash
  ctx.fillStyle = "#bfeadf";
  ctx.fillRect(X0, 1100, X1 - X0, 372);
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let y = 1100; y <= 1480; y += 62) {
    ctx.moveTo(X0, y);
    ctx.lineTo(X1, y);
  }
  for (let x = X0; x < X1; x += 62) {
    ctx.moveTo(x, 1100);
    ctx.lineTo(x, 1472);
  }
  ctx.stroke();
  ctx.fillStyle = "#6bcab6";
  ctx.fillRect(X0, 1092, X1 - X0, 16);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(X0, 1092, X1 - X0, 16);

  // window with drifting clouds + sun
  ctx.save();
  rr(ctx, 40, 60, 250, 230, 18);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 60, 0, 290);
  sky.addColorStop(0, "#7cd4ff");
  sky.addColorStop(1, "#cdf1ff");
  ctx.fillStyle = sky;
  ctx.fillRect(40, 60, 250, 230);
  glow(ctx, 235, 120, 70, "#fff1a0", 0.9);
  circle(ctx, 235, 120, 26, "#ffe44d", 0);
  for (let i = 0; i < 3; i++) {
    const cx = 40 + (((t * (9 + i * 4) + i * 120) % 400) - 60);
    const cy = 110 + i * 55;
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.arc(cx + 26, cy - 10, 30, 0, Math.PI * 2);
    ctx.arc(cx + 56, cy, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, 40, 60, 250, 230, 18);
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#fff";
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(165, 60);
  ctx.lineTo(165, 290);
  ctx.moveTo(40, 175);
  ctx.lineTo(290, 175);
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#fff";
  ctx.stroke();

  // wall clock
  circle(ctx, 450, 160, 62, "#fff", 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(450 + Math.cos(a) * 48, 160 + Math.sin(a) * 48);
    ctx.lineTo(450 + Math.cos(a) * 55, 160 + Math.sin(a) * 55);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  const sec = Math.floor(t) + smooth(prog(t % 1, 0, 0.12));
  const hand = (a: number, l: number, w: number, c: string) => {
    ctx.beginPath();
    ctx.moveTo(450, 160);
    ctx.lineTo(450 + Math.cos(a - Math.PI / 2) * l, 160 + Math.sin(a - Math.PI / 2) * l);
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.strokeStyle = c;
    ctx.stroke();
  };
  hand((t / 3600) * Math.PI * 2 + 0.7, 28, 7, INK);
  hand((t / 60) * Math.PI * 2 + 2.1, 40, 5, INK);
  hand((sec / 60) * Math.PI * 2, 46, 3, "#ff4d4d");

  // swinging lamp
  const sw = Math.sin(t * 1.3) * 0.06;
  ctx.save();
  ctx.translate(620, -40);
  ctx.rotate(sw);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 150);
  ctx.lineWidth = 6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  glow(ctx, 0, 230, 230, "#fff3a0", 0.4);
  ctx.beginPath();
  ctx.moveTo(-18, 150);
  ctx.lineTo(18, 150);
  ctx.lineTo(62, 215);
  ctx.lineTo(-62, 215);
  ctx.closePath();
  fillStroke(ctx, "#ff8a65", 7);
  circle(ctx, 0, 222, 16, "#fff7a8", 4);
  ctx.restore();

  // floor
  const fl = ctx.createLinearGradient(0, 1470, 0, 2300);
  fl.addColorStop(0, "#d79c68");
  fl.addColorStop(1, "#a86e45");
  ctx.fillStyle = fl;
  ctx.fillRect(X0, 1470, X1 - X0, 900);
  ctx.strokeStyle = "rgba(90,50,25,0.35)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const y = 1470 + i * i * 7 + i * 44;
    ctx.moveTo(X0, y);
    ctx.lineTo(X1, y);
  }
  for (let i = 0; i < 9; i++) {
    const y0 = 1470 + i * i * 7 + i * 44;
    const y1 = 1470 + (i + 1) * (i + 1) * 7 + (i + 1) * 44;
    for (let x = X0 + ((i % 2) * 130); x < X1; x += 260) {
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1);
    }
  }
  ctx.stroke();
  // skirting
  ctx.fillStyle = "#fff3e0";
  ctx.fillRect(X0, 1440, X1 - X0, 34);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.strokeRect(X0, 1440, X1 - X0, 34);

  // potted plant (sways) at the far right
  ctx.save();
  ctx.translate(1030, 1440);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate(-0.8 + i * 0.4 + Math.sin(t * 1.2 + i) * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, -80, 20, 66, 0, 0, Math.PI * 2);
    fillStroke(ctx, "#3fbf62", 5);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-40, -44);
  ctx.lineTo(40, -44);
  ctx.lineTo(30, 0);
  ctx.lineTo(-30, 0);
  ctx.closePath();
  fillStroke(ctx, "#e2704a", 6);
  ctx.restore();

  // wall socket with a blinking LED
  rr(ctx, 1018, 1250, 70, 90, 12);
  fillStroke(ctx, "#fdfdfd", 5);
  circle(ctx, 1052, 1275, 6, Math.sin(t * 4) > 0 ? "#3ddc84" : "#1b6d44", 2);
}

// ------------------------------------------------------------------ gauge HUD
const ZONES: Record<string, [number, number, string][]> = {
  temp: [[-40, 0, "#3aa0ff"], [0, 10, "#35d07f"], [10, 40, "#ffd23f"], [40, 70, "#ff9f1a"], [70, 120, "#ff3b30"]],
  press: [[0, 2, "#3aa0ff"], [2, 5, "#35d07f"], [5, 8, "#ffd23f"], [8, 10, "#ff9f1a"], [10, 12, "#ff3b30"]],
};

export function drawGauge(ctx: Ctx, t: number) {
  const g = gaugeAt(t);
  const sc = GSCALE[g.mode];
  const zones = ZONES[g.mode === "press" ? "press" : "temp"];
  const cx = 905;
  const cy = 420;
  const R = 122;
  const a0 = (3 * Math.PI) / 4;
  const sweep = (3 * Math.PI) / 2;
  const pop = 1 + 0.05 * Math.max(0, 1 - g.since * 2.5) * Math.sin(g.since * 22);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pop, pop);
  if (g.hot) glow(ctx, 0, 0, 200, "#ff3b30", 0.55 + 0.2 * Math.sin(t * 12));
  else if (g.value < 0 && g.mode !== "press") glow(ctx, 0, 0, 190, "#40b8ff", 0.5);
  // bezel
  const bz = ctx.createLinearGradient(-R, -R, R, R);
  bz.addColorStop(0, "#f2f4f8");
  bz.addColorStop(0.5, "#9aa4b8");
  bz.addColorStop(1, "#dfe5ee");
  circle(ctx, 0, 0, R + 10, bz, 9);
  circle(ctx, 0, 0, R - 8, "#fffaf0", 6);
  // zones
  ctx.lineCap = "butt";
  const mn = sc.min;
  const mx = sc.max;
  for (const [z0, z1, c] of zones) {
    ctx.beginPath();
    ctx.arc(0, 0, 86, a0 + sweep * ((z0 - mn) / (mx - mn)), a0 + sweep * ((z1 - mn) / (mx - mn)));
    ctx.lineWidth = 16;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  // ticks + numbers
  for (let i = 0; i <= 20; i++) {
    const f = i / 20;
    const a = a0 + sweep * f;
    const major = i % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (major ? 70 : 74), Math.sin(a) * (major ? 70 : 74));
    ctx.lineTo(Math.cos(a) * 80, Math.sin(a) * 80);
    ctx.lineWidth = major ? 5 : 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
    if (major) {
      const v = Math.round(lerp(mn, mx, f));
      text(ctx, String(v), Math.cos(a) * 52, Math.sin(a) * 52, { size: 21, fill: INK, weight: 800 });
    }
  }
  // label (flips when the meaning changes)
  const flip = easeOutBack(prog(g.since, 0, 0.35));
  ctx.save();
  ctx.translate(0, -26);
  ctx.scale(1, Math.max(0.05, flip));
  text(ctx, sc.label, 0, 0, { size: 22, fill: "#2b2b52", weight: 800 });
  ctx.restore();
  // digital readout
  rr(ctx, -50, 22, 100, 40, 9);
  fillStroke(ctx, "#12162b", 5);
  const val = g.mode === "press" ? g.value.toFixed(1) : String(Math.round(g.value));
  text(ctx, val + sc.unit.trim(), 0, 43, { size: 28, fill: g.hot ? "#ff6a5a" : g.value < 0 && g.mode !== "press" ? "#7fd4ff" : "#6dffb0", weight: 800 });
  // needle
  const na = a0 + sweep * g.frac;
  ctx.save();
  ctx.rotate(na);
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(84, -2);
  ctx.lineTo(84, 2);
  ctx.lineTo(-14, 6);
  ctx.closePath();
  ctx.lineJoin = "round";
  ctx.fillStyle = "#ff3b30";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
  circle(ctx, 0, 0, 14, "#3a3f5c", 5);
  circle(ctx, -3, -3, 4, "#fff", 0);
  // glass glare
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.ellipse(-36, -64, 40, 18, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawNumberPops(ctx: Ctx, t: number) {
  for (const n of NUMS) {
    const d = t - n.t;
    if (d < 0 || d > 2.6) continue;
    const k = easeOutElastic(prog(d, 0, 0.55));
    const fade = 1 - smooth(prog(d, 2.1, 2.6));
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(868, 470);
    ctx.rotate(-0.07);
    ctx.scale(k * 0.9, k * 0.9);
    star(ctx, 0, 0, 215, 160, 14, d * 0.6);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    text(ctx, n.text, 0, -10, { size: 112, fill: n.color, stroke: INK, lw: 16 });
    text(ctx, n.sub, 0, 76, { size: 44, fill: "#2b2b52", weight: 800 });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ labels
export function drawLabels(ctx: Ctx, t: number, cam: { cx: number; cy: number; z: number }) {
  for (const L of LABELS) {
    const d = t - L.t;
    if (d < 0 || d > 2.45) continue;
    const k = easeOutBack(prog(d, 0, 0.28));
    const fade = 1 - smooth(prog(d, 2.05, 2.45));
    const ax = (L.ax - cam.cx) * cam.z + W / 2;
    const ay = (L.ay - cam.cy) * cam.z + H / 2;
    ctx.font = `800 50px ${FONT}`;
    const tw = ctx.measureText(L.text).width;
    const pw = tw + 90;
    let px = ax + L.dx;
    let py = ay + L.dy;
    px = clamp(px, pw / 2 + 24, W - pw / 2 - 24);
    py = clamp(py, 330, 1590);
    ctx.save();
    ctx.globalAlpha = fade;
    // pointer
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(ax, ay);
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = L.color;
    ctx.stroke();
    circle(ctx, ax, ay, 14 * k, L.color, 5);
    ctx.translate(px, py);
    ctx.scale(k, k);
    rr(ctx, -pw / 2 + 5, -39 + 7, pw, 78, 39);
    ctx.fillStyle = "rgba(29,27,58,0.35)";
    ctx.fill();
    rr(ctx, -pw / 2, -39, pw, 78, 39);
    fillStroke(ctx, "#fff", 8);
    circle(ctx, -pw / 2 + 36, 0, 14, L.color, 5);
    text(ctx, L.text, 22, 3, { size: 50, fill: INK, weight: 800 });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ banners / stamps / chips
export function drawBanners(ctx: Ctx, t: number) {
  for (const b of BANNERS) {
    if (t < b.t0 || t > b.t1) continue;
    const d = t - b.t0;
    const k = (b.t0 === 0 ? 1 : easeOutBack(prog(d, 0, 0.4))) * (1 - smooth(prog(t, b.t1 - 0.3, b.t1)));
    ctx.save();
    ctx.translate(W / 2, 190);
    ctx.scale(k, k);
    ctx.rotate(Math.sin(t * 3) * 0.008);
    rr(ctx, -470, -108, 940, 216, 44);
    ctx.fillStyle = "rgba(24,18,70,0.84)";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = b.color;
    ctx.stroke();
    b.lines.forEach((l, i) => {
      const y = -46 + i * 98;
      text(ctx, l, 0, y, { size: 92, fill: i === 1 ? b.color : "#fff", stroke: INK, lw: 16 });
    });
    ctx.restore();
  }
}

export function drawStamps(ctx: Ctx, t: number) {
  const draw = (t0: number, label: string, col: string, dur: number) => {
    const d = t - t0;
    if (d < 0 || d > dur) return;
    const k = easeOutBack(prog(d, 0, 0.25));
    const fade = 1 - smooth(prog(d, dur - 0.35, dur));
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(540, 1568);
    ctx.rotate(-0.07);
    ctx.scale(k * (1 + 0.5 * Math.max(0, 0.18 - d)), k * (1 + 0.5 * Math.max(0, 0.18 - d)));
    ctx.font = `800 96px ${FONT}`;
    const w = ctx.measureText(label).width + 100;
    rr(ctx, -w / 2, -66, w, 132, 26);
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = col;
    ctx.stroke();
    rr(ctx, -w / 2 + 12, -54, w - 24, 108, 18);
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, label, 0, 6, { size: 96, fill: col, weight: 800 });
    ctx.restore();
  };
  for (const p of PROBLEMS) draw(p, "সমস্যা!", "#e5322b", 1.9);
  for (const s of SOLVED) draw(s, "সমাধান!", "#1fa85a", 1.7);
}

export function drawChips(ctx: Ctx, t: number) {
  // AI-generated label (ON, always)
  rr(ctx, 26, 26, 238, 56, 28);
  ctx.fillStyle = "rgba(24,18,70,0.8)";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.stroke();
  sparkle(ctx, 56, 54, 13, "#ffe44d", t * 0.5);
  text(ctx, "AI Generated", 160, 56, { size: 28, fill: "#fff", weight: 700 });
  // step chip
  const s = STEPS.find((x) => t >= x.t0 && t < x.t1);
  if (s) {
    const k = easeOutBack(prog(t - s.t0, 0, 0.4));
    ctx.save();
    ctx.translate(912, 54);
    ctx.scale(k, k);
    rr(ctx, -140, -30, 280, 60, 30);
    ctx.fillStyle = "rgba(24,18,70,0.85)";
    ctx.fill();
    text(ctx, `ধাপ ${bn(s.n)}/৫`, -62, 2, { size: 32, fill: "#fff" });
    for (let i = 1; i <= 5; i++) circle(ctx, 22 + i * 20 - 20, 0, 7, i <= s.n ? "#ffe44d" : "rgba(255,255,255,0.3)", 0);
    ctx.restore();
  }
}

// ------------------------------------------------------------------ analogy cards
function iconSweat(ctx: Ctx, t: number) {
  ctx.save();
  // skin arm patch + sweat drop evaporating
  rr(ctx, -62, 10, 124, 52, 22);
  fillStroke(ctx, "#c98a5a", 6);
  const k = (t * 0.6) % 1;
  ctx.save();
  ctx.translate(-10, -6 - k * 8);
  ctx.scale(1 - k * 0.6, 1 - k * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.bezierCurveTo(28, 0, 22, 26, 0, 26);
  ctx.bezierCurveTo(-22, 26, -28, 0, 0, -34);
  fillStroke(ctx, "#8fe3ff", 6);
  ctx.restore();
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.7 + i / 3) % 1;
    ctx.strokeStyle = rgba("#6bb8ff", 1 - u);
    ctx.beginPath();
    for (let j = 0; j <= 8; j++) {
      const y = -30 - u * 34 - j * 5;
      const x = 34 + i * 20 + Math.sin(j * 1 + t * 5 + i) * 6;
      if (j === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  text(ctx, "ফুস!", 44, -76, { size: 30, fill: "#3aa0ff", stroke: INK, lw: 7 });
  ctx.restore();
}
function iconPump(ctx: Ctx, t: number) {
  const p = Math.abs(Math.sin(t * 5));
  glow(ctx, 0, 30, 80, "#ff4d2e", 0.55 * p);
  rr(ctx, -16, -30, 32, 100, 8);
  fillStroke(ctx, mixColor("#9fb1d4", "#ff8a5c", p), 6);
  ctx.save();
  ctx.translate(0, -20 + p * 36 - 36);
  rr(ctx, -6, -10, 12, 70, 5);
  fillStroke(ctx, "#6b7390", 4);
  rr(ctx, -48, -24, 96, 18, 9);
  fillStroke(ctx, "#ff4d4d", 5);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(16, 62);
  ctx.bezierCurveTo(70, 70, 60, 20, 62, 0);
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.stroke();
  circle(ctx, 62, -8, 18, "#444a60", 5);
}
function iconSpray(ctx: Ctx, t: number) {
  rr(ctx, -30, -26, 60, 100, 14);
  fillStroke(ctx, "#ff7a45", 6);
  rr(ctx, -22, -52, 44, 30, 8);
  fillStroke(ctx, "#cfd6e4", 5);
  rr(ctx, -8, -66, 28, 16, 5);
  fillStroke(ctx, "#2b2b52", 4);
  for (let i = 0; i < 10; i++) {
    const u = (t * 1.6 + i / 10) % 1;
    ctx.fillStyle = `rgba(190,245,255,${1 - u})`;
    ctx.beginPath();
    ctx.arc(-24 - u * 66, -60 + (rnd(i * 3) - 0.5) * 50 * u + u * 14, 5 + u * 11, 0, Math.PI * 2);
    ctx.fill();
  }
  sparkle(ctx, 0, 20, 14 + Math.sin(t * 8) * 3, "#fff", t);
  ctx.fillStyle = "rgba(160,225,255,0.85)";
  ctx.fillRect(-30, 40, 60, 34);
}
function iconIron(ctx: Ctx, t: number) {
  const on = Math.sin(t * 2.2) > 0;
  ctx.beginPath();
  ctx.moveTo(-70, 40);
  ctx.quadraticCurveTo(-60, -20, 20, -22);
  ctx.lineTo(70, 40);
  ctx.closePath();
  fillStroke(ctx, "#cfd6e4", 6);
  rr(ctx, -50, 38, 130, 18, 8);
  fillStroke(ctx, "#8e98b0", 5);
  ctx.beginPath();
  ctx.moveTo(-34, -6);
  ctx.quadraticCurveTo(0, -70, 50, -10);
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#ff5a4a";
  ctx.stroke();
  circle(ctx, 20, 12, 14, "#fff", 4);
  ctx.save();
  ctx.translate(20, 12);
  ctx.rotate(on ? 0.8 : -0.8);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -11);
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.restore();
  circle(ctx, -40, 18, 7, on ? "#3ddc84" : "#ff4d4d", 3);
  if (on) text(ctx, "ON", -44, -34, { size: 28, fill: "#3ddc84", stroke: INK, lw: 7 });
  else text(ctx, "OFF", -44, -34, { size: 28, fill: "#ff4d4d", stroke: INK, lw: 7 });
}

export function drawAnalogy(ctx: Ctx, t: number) {
  for (const a of ANALOGIES) {
    if (t < a.t0 || t > a.t1) continue;
    const d = t - a.t0;
    const k = easeOutBack(prog(d, 0, 0.35)) * (1 - smooth(prog(t, a.t1 - 0.35, a.t1)));
    ctx.save();
    ctx.translate(50, 110);
    ctx.translate(240, 110);
    ctx.scale(k, k);
    ctx.translate(-240, -110);
    rr(ctx, 0, 0, 480, 220, 34);
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    text(ctx, "যেমন —", 240, 34, { size: 30, fill: "#e5322b", weight: 800 });
    ctx.save();
    ctx.translate(112, 126);
    ctx.save();
    ctx.beginPath();
    rr(ctx, -90, -80, 180, 170, 20);
    ctx.clip();
    if (a.kind === "sweat") iconSweat(ctx, t);
    if (a.kind === "pump") iconPump(ctx, t);
    if (a.kind === "spray") iconSpray(ctx, t);
    if (a.kind === "iron") iconIron(ctx, t);
    ctx.restore();
    ctx.restore();
    const parts = a.title.split(" ");
    const half = Math.ceil(parts.length / 2);
    text(ctx, parts.slice(0, half).join(" "), 332, 112, { size: 42, fill: INK, weight: 800 });
    text(ctx, parts.slice(half).join(" "), 332, 160, { size: 42, fill: "#2f7de1", weight: 800 });
    ctx.restore();
  }
}

// ------------------------------------------------------------------ subtitles (word-by-word)
export function drawSubtitles(ctx: Ctx, t: number) {
  const line = LINES.find((l) => t >= l.start - 0.12 && t <= l.end + 0.7);
  if (!line) return;
  const words = LINE_WORDS[line.id];
  let active = -1;
  for (let i = 0; i < words.length; i++) if (t >= words[i].t0 - 0.02) active = i;
  if (active < 0) return;
  const chunk = words[active].chunk;
  const cw = words.filter((w) => w.chunk === chunk);
  const size = 70;
  ctx.font = `800 ${size}px ${FONT}`;
  const space = ctx.measureText(" ").width + 6;
  const widths = cw.map((w) => ctx.measureText(w.text).width);
  // wrap into <=2 lines
  const maxW = 930;
  const rows: number[][] = [[]];
  let cur = 0;
  cw.forEach((_, i) => {
    const add = widths[i] + (rows[rows.length - 1].length ? space : 0);
    if (cur + add > maxW && rows[rows.length - 1].length) {
      rows.push([i]);
      cur = widths[i];
    } else {
      rows[rows.length - 1].push(i);
      cur += add;
    }
  });
  const lh = 92;
  const y0 = 1745 - ((rows.length - 1) * lh) / 2;
  rows.forEach((row, ri) => {
    const rw = row.reduce((a, i) => a + widths[i], 0) + space * (row.length - 1);
    let x = W / 2 - rw / 2;
    const y = y0 + ri * lh;
    for (const i of row) {
      const w = cw[i];
      if (w.i <= active) {
        const isActive = w.i === active;
        const k = isActive ? 1 + 0.16 * Math.max(0, 1 - (t - w.t0) * 7) : 1;
        ctx.save();
        ctx.translate(x + widths[i] / 2, y);
        ctx.scale(k, k);
        text(ctx, w.text, 0, 0, { size, fill: isActive ? "#ffe44d" : "#ffffff", stroke: "#000", lw: 16 });
        ctx.restore();
      }
      x += widths[i] + space;
    }
  });
}

// ------------------------------------------------------------------ CTA + end card
function iconShare(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(-26, 12);
  ctx.quadraticCurveTo(-18, -22, 22, -22);
  ctx.lineTo(22, -38);
  ctx.lineTo(48, -10);
  ctx.lineTo(22, 18);
  ctx.lineTo(22, 0);
  ctx.quadraticCurveTo(-8, 0, -26, 12);
  ctx.closePath();
  fillStroke(ctx, "#fff", 5);
}
function iconSave(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(-24, -36);
  ctx.lineTo(24, -36);
  ctx.lineTo(24, 38);
  ctx.lineTo(0, 18);
  ctx.lineTo(-24, 38);
  ctx.closePath();
  fillStroke(ctx, "#fff", 5);
}
function iconFollow(ctx: Ctx) {
  circle(ctx, -8, -16, 18, "#fff", 5);
  ctx.beginPath();
  ctx.ellipse(-8, 30, 30, 22, 0, Math.PI, 0);
  fillStroke(ctx, "#fff", 5);
  ctx.beginPath();
  ctx.moveTo(30, -6);
  ctx.lineTo(30, 22);
  ctx.moveTo(16, 8);
  ctx.lineTo(44, 8);
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#fff";
  ctx.stroke();
}

export function drawCTA(ctx: Ctx, t: number) {
  if (t < T.cta) return;
  const endK = smooth(prog(t, T.endCard - 0.2, T.endCard + 0.3));
  // three action icons following the narration
  const items: { t0: number; label: string; col: string; draw: (c: Ctx) => void }[] = [
    { t0: wt("c2", 0), label: "Share", col: "#2f9bff", draw: iconShare },
    { t0: wt("c2", 3), label: "Save", col: "#ffb400", draw: iconSave },
    { t0: wt("c2", 6), label: "Follow", col: "#ff3b6b", draw: iconFollow },
  ];
  items.forEach((it, i) => {
    if (t < it.t0) return;
    const k = easeOutBack(prog(t - it.t0, 0, 0.4)) * (1 - endK);
    if (k <= 0.01) return;
    ctx.save();
    ctx.translate(270 + i * 270, 1568);
    ctx.scale(k, k);
    circle(ctx, 0, 0, 62, it.col, 8);
    ctx.save();
    ctx.scale(0.9 + 0.08 * Math.sin(t * 6 + i), 0.9 + 0.08 * Math.sin(t * 6 + i));
    it.draw(ctx);
    ctx.restore();
    text(ctx, it.label, 0, 96, { size: 38, fill: "#fff", stroke: INK, lw: 9 });
    ctx.restore();
  });
  // comment prompt
  if (t > wt("c1", 9) && t < T.endCard) {
    const d = t - wt("c1", 9);
    const k = easeOutBack(prog(d, 0, 0.4));
    ctx.save();
    ctx.translate(540, 1420);
    ctx.scale(k, k);
    rr(ctx, -330, -50, 660, 100, 50);
    fillStroke(ctx, "#fff", 8);
    text(ctx, "এক শব্দে comment করো", 0, 4, { size: 54, fill: INK });
    ctx.restore();
  }
  // end card
  if (endK > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(20,10,60,${0.38 * endK})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const d = t - T.endCard;
    ctx.save();
    ctx.globalAlpha = endK;
    ctx.translate(540, 1490);
    const press = d > 0.9 && d < 1.1 ? 0.92 : 1;
    const pulseK = 1 + 0.04 * Math.sin(d * 7);
    ctx.scale(press * pulseK, press * pulseK);
    const followed = d > 1.0;
    rr(ctx, -250, -62, 500, 124, 62);
    fillStroke(ctx, followed ? "#fff" : "#ff2d55", 9);
    text(ctx, followed ? "Following ✓" : "+ Follow", 0, 6, { size: 66, fill: followed ? "#1fa85a" : "#fff", stroke: followed ? undefined : INK, lw: followed ? 0 : 10 });
    ctx.restore();
    if (d > 0.2 && d < 1.2) {
      // tapping finger
      const fx = 250 - (1 - easeOut(prog(d, 0.2, 0.9))) * 120;
      const fy = 1530 + (1 - easeOut(prog(d, 0.2, 0.9))) * 80;
      ctx.save();
      ctx.translate(fx, fy);
      circle(ctx, 0, 0, 26, "#c98a5a", 6);
      rr(ctx, -12, -64, 24, 52, 12);
      fillStroke(ctx, "#c98a5a", 6);
      ctx.restore();
    }
    if (followed) for (let i = 0; i < 6; i++) sparkle(ctx, 540 + Math.cos(i * 1.05 + d * 2) * (190 + (d - 1) * 40), 1490 + Math.sin(i * 1.05 + d * 2) * 70, 16, "#ffe44d", d * 3);
  }
}

export { CHOICE_A, CHOICE_B, lineById, easeOut, pulse, kf };
