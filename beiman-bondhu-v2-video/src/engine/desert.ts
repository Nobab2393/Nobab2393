// SAHARA: living desert + the giant naga-paste cactus, the chilli blender, fire, ants, vultures, tumbleweed.
// Light: low orange sun camera-LEFT. Wind: left -> right (+x): smoke, sand streaks, flames lean, tumbleweed all agree.
import { Ctx, H, W, TAU, clamp, fract, lerp, mix, rnd, rgba, fillC, fillE, fillR, line, poly, sm, osc } from "./util";
import { Cam, LOOK_DESERT, bird, cloud, flame, screenSpace, setCam, wrapX } from "./common";
import { cel, capsule, lightLocal } from "./cel";

export interface DesertEnv {
  paste: number; // 0..1 how much of the cactus is coated
  fire: number; // 0..1
  blender: number; // 0..1 blender motor on
  ants: number; // 0..1 ant river visible
  wind: number;
  slam: number; // time of an impact (dust burst) or -1
  cactusX: number;
  blenderX: number;
  topY: number;
}
export const CACTUS_X = 720;
export const CACTUS_TOP = -760;
export const BLENDER_X = 40;

function sky(c: Ctx, S: number, t: number, fire: number) {
  screenSpace(c, S);
  const bands = ["#2a1a5a", "#4a2070", "#7a2f7a", "#b0407a", "#e0605a", "#ff8a4a", "#ffb347", "#ffd878", "#ffe9a8"];
  const hs = [300, 240, 220, 210, 200, 190, 180, 150, 400];
  let y = 0;
  bands.forEach((b, i) => {
    c.fillStyle = mix(b, "#ff3a1a", fire * 0.12);
    c.fillRect(0, y, W, hs[i] + 2);
    y += hs[i];
  });
  const sx = 170;
  const sy = 1120;
  for (const [r, a] of [[360, 0.1], [280, 0.14], [210, 0.2]] as [number, number][]) fillC(c, sx, sy, r, rgba("#ffd27a", a));
  fillC(c, sx, sy, 150, "#fff3c0");
  fillC(c, sx, sy, 124, "#ffe27a");
  for (let i = 0; i < 4; i++) {
    const x = ((i * 410 + t * (7 + i * 3)) % (W + 600)) - 300;
    cloud(c, x, 280 + i * 120, 1.4 + (i % 2) * 0.4, "#ff9a7a", "#b8507a");
  }
  // vultures circling the cactus (slow thermals)
  for (let i = 0; i < 3; i++) {
    const a = t * 0.35 + (i * TAU) / 3;
    const x = 700 + Math.cos(a) * (240 + i * 60);
    const yy = 560 + Math.sin(a) * 60 + i * 50;
    bird(c, x, yy, 2.2 - Math.sin(a) * 0.4, t * 2.4 + i * 2, "#2a1230");
  }
}

function dunes(c: Ctx, S: number, cam: Cam, t: number, p: number, base: number, amp: number, col: string, shadeCol: string, seed: number, fire: number) {
  setCam(c, S, cam, p);
  const x0 = cam.x * p - 900;
  const x1 = cam.x * p + 900;
  const f = (x: number) => base + Math.sin(x * 0.0021 + seed) * amp + Math.sin(x * 0.0057 + seed * 2.3) * amp * 0.35;
  c.beginPath();
  c.moveTo(x0, 1400);
  for (let x = x0; x <= x1; x += 24) c.lineTo(x, f(x));
  c.lineTo(x1, 1400);
  c.closePath();
  c.fillStyle = mix(col, "#ff4a1a", fire * 0.1);
  c.fill();
  // cel shadow side (right-facing slopes away from the left sun)
  c.beginPath();
  for (let x = x0; x <= x1; x += 24) {
    const sl = f(x + 12) - f(x);
    if (sl > 0) {
      c.moveTo(x, f(x));
      c.lineTo(x + 24, f(x + 24));
      c.lineTo(x + 24, f(x + 24) + 90);
      c.lineTo(x, f(x) + 90);
    }
  }
  c.fillStyle = shadeCol;
  c.fill();
}

function heatShimmer(c: Ctx, S: number, t: number, cam: Cam) {
  screenSpace(c, S);
  for (let i = 0; i < 9; i++) {
    const y = 1250 + i * 28;
    c.beginPath();
    for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x * 0.02 + t * 3 + i) * 6);
    c.strokeStyle = rgba("#fff0c0", 0.1);
    c.lineWidth = 5;
    c.stroke();
  }
  void cam;
}

function cactusPath(c: Ctx) {
  const X = CACTUS_X;
  const w = 95;
  c.beginPath();
  // trunk
  c.moveTo(X - w, 20);
  c.lineTo(X - w, CACTUS_TOP + w);
  c.arc(X, CACTUS_TOP + w, w, Math.PI, 0);
  c.lineTo(X + w, 20);
  c.closePath();
  // left arm
  const lw = 42;
  c.moveTo(X - w + 6, -300);
  c.lineTo(X - 240, -300);
  c.arc(X - 240, -300 - lw, lw, Math.PI / 2, Math.PI * 1.0, false);
  c.lineTo(X - 240 - lw, -560);
  c.arc(X - 240, -560, lw, Math.PI, 0);
  c.lineTo(X - 240 + lw, -342);
  c.lineTo(X - w + 6, -342);
  c.closePath();
  // right arm
  c.moveTo(X + w - 6, -460);
  c.lineTo(X + 250, -460);
  c.arc(X + 250, -500, lw, Math.PI / 2, 0, true);
  c.lineTo(X + 250 + lw, -690);
  c.arc(X + 250, -690, lw, 0, Math.PI, true);
  c.lineTo(X + 250 - lw, -502);
  c.lineTo(X + w - 6, -502);
  c.closePath();
}

export function drawCactus(c: Ctx, t: number, env: DesertEnv) {
  const L = LOOK_DESERT;
  fillE(c, CACTUS_X + 120, 14, 300, 18, rgba("#3a1030", 0.4)); // long sunset shadow falls right
  cel(c, L, cactusPath, "#3fa35a", 190, { ink: 6, k: 0.2 });
  // ribs
  c.save();
  cactusPath(c);
  c.clip();
  c.strokeStyle = rgba("#1a5a34", 0.55);
  c.lineWidth = 4;
  for (const dx of [-55, -18, 20, 58]) {
    c.beginPath();
    c.moveTo(CACTUS_X + dx, 10);
    c.lineTo(CACTUS_X + dx * 0.8, CACTUS_TOP + 80);
    c.stroke();
  }
  // paste coat: flat red + ONE hard shadow shape (same light), rising up the cactus
  if (env.paste > 0.001) {
    const top = lerp(10, CACTUS_TOP - 760, 1) * 0 + (10 - (10 - (CACTUS_TOP - 700)) * env.paste);
    const edge = (x: number) => top + Math.sin(x * 0.05 + t * 2) * 8 + Math.sin(x * 0.13) * 6;
    const region = () => {
      c.beginPath();
      c.moveTo(0, 40);
      for (let x = 0; x <= 1500; x += 20) c.lineTo(x, edge(x));
      c.lineTo(1500, 40);
      c.closePath();
    };
    c.save();
    region();
    c.clip();
    cactusPath(c);
    c.fillStyle = mix("#d92b1f", "#2a0a2e", 0.45);
    c.fill();
    const v = lightLocal(c, L);
    c.translate(v.x * 44, v.y * 44);
    cactusPath(c);
    c.fillStyle = "#e8372a";
    c.fill();
    c.restore();
    // glossy paste highlights + chunks of chilli seeds
    c.save();
    region();
    c.clip();
    for (let k = 0; k < 40; k++) {
      const x = CACTUS_X - 150 + rnd(k) * 300;
      const y = 10 - rnd(k + 9) * 900;
      fillE(c, x, y, 5 + rnd(k + 3) * 5, 3, rgba("#ffd0a0", 0.6), rnd(k) * 3);
    }
    c.restore();
    // drips falling under gravity
    for (let k = 0; k < 9; k++) {
      const x = CACTUS_X - 80 + k * 20 + (k % 2) * 6;
      const y0 = edge(x);
      if (y0 > 0) continue;
      const u = fract(t * 0.35 + k * 0.23);
      const len = 30 + u * 90;
      c.fillStyle = "#d92b1f";
      c.fillRect(x - 3, y0, 6, len);
      fillC(c, x, y0 + len, 5, "#d92b1f");
      const fy = y0 + 40 + u * u * 520;
      if (fy < 0) fillE(c, x, fy, 3.5, 6, "#e8372a");
    }
  }
  c.restore();
  // spines: sharp little triangles with cel highlight
  const sc = 1 + env.paste * 0.2;
  for (let k = 0; k < 120; k++) {
    const side = k % 3;
    let x = CACTUS_X - 95 + rnd(k * 1.3) * 190;
    let y = 0 - rnd(k * 2.1) * (CACTUS_TOP * -1 - 40) - 20;
    if (side === 1) {
      x = CACTUS_X - 240 + (rnd(k) - 0.5) * 84;
      y = -330 - rnd(k + 8) * 230;
    }
    if (side === 2) {
      x = CACTUS_X + 250 + (rnd(k) - 0.5) * 84;
      y = -480 - rnd(k + 8) * 200;
    }
    const a = -Math.PI / 2 + (rnd(k * 5) - 0.5) * 2.4;
    const len = 18 * sc;
    c.beginPath();
    c.moveTo(x - 2.5 * Math.cos(a + 1.57), y - 2.5 * Math.sin(a + 1.57));
    c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    c.lineTo(x + 2.5 * Math.cos(a + 1.57), y + 2.5 * Math.sin(a + 1.57));
    c.closePath();
    c.fillStyle = env.paste > 0.5 ? "#fff2c0" : "#f4ecd0";
    c.fill();
    c.strokeStyle = "#1d0f1c";
    c.lineWidth = 1.2;
    c.stroke();
  }
  // FIRE: flames lean downwind, ember + smoke rise and drift downwind
  if (env.fire > 0.02) {
    const f = env.fire;
    fillE(c, CACTUS_X, -380, 360 * f, 540 * f, rgba("#ff7a1a", 0.12));
    const spots: [number, number, number][] = [
      [CACTUS_X, CACTUS_TOP - 6, 1.7], [CACTUS_X - 240, -602, 1.2], [CACTUS_X + 250, -732, 1.3], [CACTUS_X - 60, -560, 1.2],
      [CACTUS_X + 60, -380, 1.3], [CACTUS_X, -200, 1.4], [CACTUS_X - 240, -330, 0.9], [CACTUS_X + 250, -490, 0.9], [CACTUS_X - 80, -120, 1.1], [CACTUS_X + 90, -90, 1.0],
    ];
    spots.forEach(([x, y, s], i) => flame(c, x, y, s * f * 0.95, t, i * 1.7));
    for (let k = 0; k < 26; k++) {
      const u = fract(t * 0.45 + k * 0.137);
      const x = CACTUS_X - 120 + rnd(k * 3) * 240 + u * 190 * env.wind + Math.sin(t * 3 + k) * 14;
      const y = -100 - rnd(k + 1) * 640 - u * 520;
      fillC(c, x, y, 3.2 * (1 - u * 0.6), rgba("#ffd27a", f * (1 - u)));
    }
    for (let k = 0; k < 9; k++) {
      const u = fract(t * 0.2 + k / 9);
      fillC(c, CACTUS_X - 20 + u * 340 * env.wind + Math.sin(t + k) * 20, CACTUS_TOP - 90 - u * 520, 30 + u * 70, rgba("#3a2038", 0.4 * f * (1 - u)));
    }
  }
  // ant river: crawling red ants march from the dunes up the trunk
  if (env.ants > 0.02) {
    const n = Math.floor(70 * env.ants);
    for (let k = 0; k < n; k++) {
      const u = fract(t * (0.08 + (k % 5) * 0.012) + k * 0.0713);
      let x: number;
      let y: number;
      if (u < 0.4) {
        x = CACTUS_X - 700 + (u / 0.4) * 560 + Math.sin(k + t * 6) * 6;
        y = 8 + Math.sin(k * 3 + u * 20) * 5;
      } else {
        const v = (u - 0.4) / 0.6;
        x = CACTUS_X - 150 + (rnd(k) - 0.5) * 220 + Math.sin(k + t * 4) * 6;
        y = 8 - v * 700;
      }
      ant(c, x, y, u < 0.4 ? 0 : -Math.PI / 2, t, k, 1);
    }
  }
}

export function ant(c: Ctx, x: number, y: number, ang: number, t: number, k: number, s: number) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.scale(s, s);
  const l = Math.sin(t * 28 + k) * 2.5;
  c.strokeStyle = "#3a0a0a";
  c.lineWidth = 1.6;
  for (let i = -1; i <= 1; i++) {
    c.beginPath();
    c.moveTo(i * 4, 0);
    c.lineTo(i * 4 + l, 7);
    c.moveTo(i * 4, 0);
    c.lineTo(i * 4 - l, -7);
    c.stroke();
  }
  fillE(c, -7, 0, 6, 4.2, "#c4160f");
  fillE(c, 0, 0, 3.6, 3, "#c4160f");
  fillE(c, 6, 0, 4, 3.4, "#e0241b");
  c.restore();
}

export function drawBlender(c: Ctx, t: number, env: DesertEnv) {
  const L = LOOK_DESERT;
  const on = env.blender;
  const jx = on > 0.05 ? Math.sin(t * 90) * 2.2 * on : 0;
  const X = BLENDER_X;
  fillE(c, X + 60, 12, 160, 14, rgba("#3a1030", 0.4));
  // chilli mountain beside it
  for (let k = 0; k < 46; k++) {
    const a = rnd(k * 1.9);
    const x = X - 330 + a * 170 + (rnd(k * 3) - 0.5) * 20;
    const peak = 1 - Math.abs(a - 0.5) * 2;
    const y = -14 - rnd(k * 7) * 110 * peak;
    c.save();
    c.translate(x, y);
    c.rotate(rnd(k * 5) * 3);
    cel(c, L, (p) => {
      p.beginPath();
      p.moveTo(-12, -5);
      p.quadraticCurveTo(10, -12, 22, 8);
      p.quadraticCurveTo(8, 4, -12, 6);
      p.closePath();
    }, k % 5 === 0 ? "#3aa04a" : "#e0241b", 14, { ink: 2.4 });
    c.restore();
  }
  c.save();
  c.translate(jx, 0);
  cel(c, L, (p) => { p.beginPath(); p.moveTo(X - 80, 0); p.lineTo(X - 70, -90); p.lineTo(X + 70, -90); p.lineTo(X + 80, 0); p.closePath(); }, "#2b2f3a", 90, { ink: 5 });
  fillC(c, X, -52, 14, on > 0.1 ? "#ff3a1a" : "#6a6a7a");
  // jar
  c.beginPath();
  c.moveTo(X - 64, -92);
  c.lineTo(X - 90, -330);
  c.lineTo(X + 90, -330);
  c.lineTo(X + 64, -92);
  c.closePath();
  c.fillStyle = rgba("#c8f0ff", 0.4);
  c.fill();
  c.save();
  c.clip();
  // red paste inside swirling
  const lvl = -92 - 170 * (0.25 + 0.55 * clamp(env.blender * 1.2) + env.paste * 0);
  c.fillStyle = "#c4160f";
  c.fillRect(X - 100, lvl + Math.sin(t * 30) * 3 * on, 200, 250);
  for (let k = 0; k < 16; k++) {
    const a = t * (on > 0.1 ? 22 : 0.4) + k * 0.9;
    const r = 18 + (k % 5) * 12;
    c.save();
    c.translate(X + Math.cos(a) * r * 1.2, -150 - (k % 6) * 26 + Math.sin(a) * 6);
    c.rotate(a);
    cel(c, L, (p) => { p.beginPath(); p.ellipse(0, 0, 14, 5, 0, 0, TAU); }, k % 4 === 0 ? "#3aa04a" : "#ff3a24", 8, { ink: 2 });
    c.restore();
  }
  c.restore();
  c.beginPath();
  c.moveTo(X - 64, -92);
  c.lineTo(X - 90, -330);
  c.lineTo(X + 90, -330);
  c.lineTo(X + 64, -92);
  c.closePath();
  c.strokeStyle = "#1d0f1c";
  c.lineWidth = 5;
  c.stroke();
  poly(c, [[X - 74, -120], [X - 68, -300], [X - 50, -300], [X - 54, -120]], rgba("#ffffff", 0.35));
  cel(c, L, (p) => { p.beginPath(); p.moveTo(X - 100, -330); p.lineTo(X - 90, -352); p.lineTo(X + 90, -352); p.lineTo(X + 100, -330); p.closePath(); }, "#2b2f3a", 40, { ink: 4 });
  c.restore();
  // spout steam / chilli fumes rising downwind
  if (on > 0.1) {
    for (let k = 0; k < 8; k++) {
      const u = fract(t * 0.9 + k / 8);
      fillC(c, X + 30 + u * 120 * env.wind, -360 - u * 200, 10 + u * 26, rgba("#ff8a3a", 0.35 * (1 - u) * on));
    }
  }
}

export function drawDesertBack(c: Ctx, S: number, cam: Cam, t: number, env: DesertEnv) {
  sky(c, S, t, env.fire);
  dunes(c, S, cam, t, 0.12, 900, 80, "#c8554a", "#9a3a5a", 1, env.fire);
  dunes(c, S, cam, t, 0.3, 800, 70, "#e07a4f", "#b2506a", 2, env.fire);
  dunes(c, S, cam, t, 0.62, 700, 50, "#eea05f", "#c86a5a", 3.4, env.fire);
  heatShimmer(c, S, t, cam);
  setCam(c, S, cam, 1);
  const x0 = cam.x - 900;
  const x1 = cam.x + 900;
  // sand ground with ripples (cel bands) — firm ground plane at y=0
  fillR(c, x0, 0, x1 - x0, 1200, "#f0b472");
  fillR(c, x0, 0, x1 - x0, 14, "#fbd49a");
  for (let k = 0; k < 14; k++) fillR(c, x0, 60 + k * 46, x1 - x0, 6, rgba("#c8764a", 0.28));
  for (let x = Math.floor(x0 / 160) * 160; x < x1; x += 160) {
    const y = 80 + rnd(x * 0.3) * 300;
    c.beginPath();
    c.ellipse(x, y, 54, 7, 0, 0, TAU);
    c.strokeStyle = rgba("#b0603c", 0.4);
    c.lineWidth = 4;
    c.stroke();
  }
  // rocks + skull
  for (let x = Math.floor(x0 / 700) * 700; x < x1; x += 700) {
    const rx = x + 300 + rnd(x) * 200;
    cel(c, LOOK_DESERT, (p) => { p.beginPath(); p.moveTo(rx - 50, 6); p.quadraticCurveTo(rx - 40, -60, rx + 10, -52); p.quadraticCurveTo(rx + 60, -36, rx + 56, 6); p.closePath(); }, "#b87a5a", 60, { ink: 4 });
  }
  // tumbleweed: rolls with the wind, bounces under gravity
  const tx = wrapX(t * 190, cam.x, 2400);
  const ty = -34 - Math.abs(Math.sin(t * 3.2)) * 70;
  c.save();
  c.translate(tx, ty);
  c.rotate(tx / 34);
  c.strokeStyle = "#8a5a2a";
  c.lineWidth = 3;
  for (let k = 0; k < 9; k++) {
    c.beginPath();
    c.arc(0, 0, 18 + k * 2.4, k, k + 3.2);
    c.stroke();
  }
  c.restore();
  fillE(c, tx + 10, 8, 40 - ty * -0.1, 8, rgba("#3a1030", 0.3 - Math.abs(ty) * 0.002));
  drawCactus(c, t, env);
  drawBlender(c, t, env);
}

export function drawDesertFront(c: Ctx, S: number, cam: Cam, t: number, env: DesertEnv) {
  setCam(c, S, cam, 1.5);
  // blowing sand streaks in the foreground (move faster than the action layer, wind +x)
  for (let k = 0; k < 14; k++) {
    const x = wrapX(k * 233 + t * (520 + (k % 4) * 90) * env.wind, cam.x * 1.5, 2600);
    const y = -40 - ((k * 137) % 900);
    c.strokeStyle = rgba("#ffe2b0", 0.22);
    c.lineWidth = 3 + (k % 3);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - 90 - (k % 4) * 30, y + 6);
    c.stroke();
  }
  // impact dust burst on the ground
  if (env.slam > 0 && t > env.slam && t < env.slam + 0.9) {
    setCam(c, S, cam, 1);
    const u = (t - env.slam) / 0.9;
    for (let k = 0; k < 14; k++) {
      const a = Math.PI * (1 + (k / 13));
      const r = 40 + u * (160 + rnd(k) * 100);
      fillC(c, CACTUS_X + Math.cos(a) * r * 1.4, -10 + Math.sin(a) * r * 0.45, 22 + u * 26, rgba("#f3c88a", 0.6 * (1 - u)));
    }
  }
  void H;
  void sm;
  void osc;
  void line;
  void capsule;
}
