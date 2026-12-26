// The living world. Every element moves on its own cycle, reacts to the story, or is functional.
// One sun (upper-left), one wind (towards +x). Parallax: sky < far < mid < trees < action < foreground.
import { cel, ell, capsule, line, poly, smoothPath, outlinedText, STYLE, type Ctx } from "./gfx";
import { clamp, hash, lerp, mod, noise, smooth, TAU } from "./util";
import { drawHead, emoTarget, mixFace } from "./face";
import { WIN_MAN } from "./defs";

export const GY = 1400;
export const X1 = 0;
export const X2 = 1250;

export interface Cam {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
}
export const EV = {
  slam: 18.55,
  shoutEnd: 24.2,
  punch: 25.2,
};

export const wind = (t: number) => 0.55 + 0.3 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 1.9 + 1) + 0.08 * Math.sin(t * 5.3);

export function enterLayer(ctx: Ctx, cam: Cam, p: number, zp: number) {
  const z = 1 + (cam.z - 1) * zp;
  ctx.translate(540 + cam.sx, 960 + cam.sy);
  ctx.scale(z, z);
  ctx.translate(-cam.x * p, -(1030 + (cam.y - 1030) * p));
}

const OL = "#24140f";

// ============================================================== SKY
export function drawSky(ctx: Ctx, cam: Cam, t: number) {
  const bands = ["#74c6ee", "#8fd2f2", "#acdff5", "#c9ecf8", "#e6f4f0", "#ffeacb", "#ffe0b0"];
  const h = 1920 / bands.length;
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, i * h, 1080, h + 2);
  });
  // sun: upper-left, the ONE light source
  const sx = 170 - cam.x * 0.02;
  const sy = 250;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.04);
  ctx.fillStyle = "rgba(255,236,170,0.5)";
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath();
    ctx.moveTo(0, -120);
    ctx.lineTo(18, -250 - 20 * Math.sin(t * 0.9 + i));
    ctx.lineTo(-18, -250 - 20 * Math.sin(t * 0.9 + i));
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#fff3b8";
  ctx.beginPath();
  ctx.arc(sx, sy, 108, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#ffd95e";
  ctx.beginPath();
  ctx.arc(sx, sy, 84, 0, TAU);
  ctx.fill();
  // clouds drift with the wind
  for (let i = 0; i < 6; i++) {
    const sp = 10 + hash(i * 3.3) * 18;
    const w = 1900;
    const cx = mod(hash(i * 7.7) * w + t * sp * (0.6 + wind(t) * 0.5) - cam.x * 0.04, w) - 400;
    const cy = 120 + hash(i * 1.9) * 520;
    const s = 0.8 + hash(i * 5.1) * 0.9;
    cloud(ctx, cx, cy, s);
  }
  // birds crossing (far)
  for (let i = 0; i < 2; i++) {
    const bx = mod(t * (60 + i * 25) + i * 700 - cam.x * 0.06, 1700) - 300;
    for (let k = 0; k < 4; k++) {
      const x = bx + k * 46 + (k % 2) * 14;
      const y = 330 + i * 130 + k * 14 + Math.sin(t * 1.4 + k) * 8;
      const fl = Math.sin(t * 9 + k * 1.3 + i) * 10;
      line(ctx, [[x - 15, y - fl * 0.5 - 4], [x, y], [x + 15, y - fl * 0.5 - 4]], 4, "#3b4a63");
    }
  }
  // kite with a wobbling tail
  const kx = 860 - cam.x * 0.05 + Math.sin(t * 0.8) * 28;
  const ky = 430 + Math.sin(t * 1.1) * 18;
  ctx.save();
  ctx.translate(kx, ky);
  ctx.rotate(Math.sin(t * 1.3) * 0.15 + 0.2);
  cel(ctx, () => poly(ctx, [[0, -48], [34, 0], [0, 56], [-34, 0]]), "#ff4f7b", "#d02a56", 10, 4);
  line(ctx, [[0, -48], [0, 56]], 3);
  line(ctx, [[-34, 0], [34, 0]], 3);
  ctx.beginPath();
  ctx.moveTo(0, 56);
  for (let k = 1; k <= 8; k++) ctx.lineTo(Math.sin(t * 3 + k * 0.9) * 10 * (k / 4), 56 + k * 14);
  ctx.strokeStyle = "#ffcf40";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

function cloud(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const p = () => {
    ctx.moveTo(-110, 30);
    ctx.arc(-80, 10, 40, Math.PI * 0.9, Math.PI * 1.6);
    ctx.arc(-20, -22, 56, Math.PI * 1.15, Math.PI * 1.85);
    ctx.arc(52, -4, 44, Math.PI * 1.3, Math.PI * 2.1);
    ctx.arc(92, 14, 28, Math.PI * 1.5, Math.PI * 2.4);
    ctx.lineTo(-110, 42);
    ctx.closePath();
  };
  ctx.beginPath();
  p();
  ctx.fillStyle = "#cfe3f1";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.translate(-14, -14);
  ctx.beginPath();
  p();
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// ============================================================== FAR SKYLINE (p .12)
export function drawFar(ctx: Ctx, cam: Cam, t: number) {
  ctx.save();
  enterLayer(ctx, cam, 0.12, 0.25);
  const c0 = cam.x * 0.12;
  const i0 = Math.floor((c0 - 700) / 250);
  const i1 = Math.floor((c0 + 700) / 250);
  for (let i = i0; i <= i1; i++) {
    const hh = 420 + hash(i * 3.1) * 520;
    const w = 190 + hash(i * 1.3) * 70;
    const x = i * 250;
    const cols = ["#a9c1dc", "#b5c9de", "#9fb8d6", "#bccfe2"];
    ctx.fillStyle = cols[Math.floor(hash(i * 9.1) * 4)];
    ctx.fillRect(x - w / 2, 1280 - hh, w, hh);
    ctx.fillStyle = "#8ea9ca";
    ctx.fillRect(x - w / 2, 1280 - hh, w, 12);
    ctx.fillRect(x + w / 2 - 28, 1280 - hh + 12, 28, hh);
    for (let r = 0; r < hh / 70 - 1; r++)
      for (let c = 0; c < 3; c++) {
        const lit = hash(i * 31 + r * 7 + c) > 0.55;
        ctx.fillStyle = lit ? "#fff0b8" : "#7f9cc2";
        ctx.fillRect(x - w / 2 + 20 + c * 52, 1280 - hh + 36 + r * 70, 30, 40);
      }
    if (i % 4 === 0) {
      // minaret with a crescent
      ctx.fillStyle = "#b7cde2";
      ctx.fillRect(x + w / 2 + 10, 1280 - hh - 190, 26, 190);
      ctx.beginPath();
      ctx.arc(x + w / 2 + 23, 1280 - hh - 196, 24, Math.PI, 0);
      ctx.fill();
      line(ctx, [[x + w / 2 + 23, 1280 - hh - 218], [x + w / 2 + 23, 1280 - hh - 250]], 4, "#8ea9ca");
    }
    if (i % 3 === 1) {
      // chimney smoke rises, bends downwind (+x)
      const sx = x - w / 4;
      const sy = 1280 - hh;
      ctx.fillStyle = "#8ea9ca";
      ctx.fillRect(sx - 12, sy - 60, 24, 60);
      for (let k = 0; k < 6; k++) {
        const ph = (t * 0.25 + k / 6 + i * 0.2) % 1;
        const px = sx + ph * ph * 150 * wind(t) + Math.sin(ph * 7 + i) * 8;
        const py = sy - 70 - ph * 220;
        ctx.globalAlpha = (1 - ph) * 0.7;
        ctx.fillStyle = "#e9eef5";
        ctx.beginPath();
        ctx.arc(px, py, 18 + ph * 40, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

// ============================================================== MID BUILDINGS (p .4)
const PASTEL = [
  ["#f7c9a0", "#e6a878"],
  ["#c9e4a8", "#a6c97f"],
  ["#f2b6c6", "#d994a8"],
  ["#bfe0f0", "#98c3da"],
  ["#f6e29a", "#dcc374"],
];

export function drawMid(ctx: Ctx, cam: Cam, t: number) {
  ctx.save();
  enterLayer(ctx, cam, 0.4, 0.6);
  const c0 = cam.x * 0.4;
  const W = 470;
  const i0 = Math.floor((c0 - 760) / W);
  const i1 = Math.floor((c0 + 760) / W);
  const wd = wind(t);
  for (let i = i0; i <= i1; i++) {
    const x = i * W;
    const top = 180 + hash(i * 4.4) * 150;
    const bot = 1330;
    const pal = PASTEL[Math.abs(i) % 5];
    const bw = W - 14;
    cel(ctx, () => ctx.rect(x - bw / 2, top, bw, bot - top), pal[0], pal[1], 34, 5);
    // roof parapet + water tank
    cel(ctx, () => ctx.rect(x - bw / 2 - 8, top - 22, bw + 16, 26), pal[1], null, 0, 4);
    if (i % 2 === 0) {
      cel(ctx, () => { ctx.rect(x + 70, top - 110, 90, 88); }, "#8fa4b8", "#6f869c", 14, 4);
      line(ctx, [[x + 76, top - 80], [x + 154, top - 80]], 3);
    } else {
      // satellite dish
      line(ctx, [[x - 100, top - 20], [x - 100, top - 70]], 5);
      cel(ctx, () => ctx.arc(x - 92, top - 82, 34, 0.3, Math.PI + 0.3), "#f2f2f2", "#c8c8c8", 8, 4);
    }
    const rows = Math.floor((bot - top - 60) / 190);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 3; c++) {
        const wx = x - bw / 2 + 56 + c * 128;
        const wy = top + 60 + r * 190;
        if (i === 1 && r === 0 && c === 1) continue; // special window (uncle) drawn below
        window_(ctx, wx, wy, i * 17 + r * 5 + c, t, wd, pal[1]);
      }
      // balcony railing + laundry
      const by = top + 60 + r * 190 + 118;
      if (hash(i * 7 + r) > 0.35) {
        cel(ctx, () => ctx.rect(x - bw / 2 + 20, by, bw - 40, 12), "#6b7a8c", null, 0, 4);
        for (let k = 0; k < 14; k++) line(ctx, [[x - bw / 2 + 30 + k * 28, by + 12], [x - bw / 2 + 30 + k * 28, by + 54]], 3, "#4d5b6d");
        if (hash(i * 3 + r) > 0.4) {
          const lx0 = x - bw / 2 + 40;
          const lx1 = x + bw / 2 - 40;
          line(ctx, [[lx0, by - 80], [(lx0 + lx1) / 2, by - 68], [lx1, by - 80]], 3, "#5a4a3a");
          const cols = ["#ff6b6b", "#ffd93d", "#6bcB77", "#4d96ff", "#fff"];
          for (let k = 0; k < 5; k++) {
            const cx = lx0 + 30 + k * ((lx1 - lx0 - 60) / 4);
            const sw = Math.sin(t * 2.2 + k + i) * 5 * wd + 6 * wd;
            const cy = by - 78 + Math.sin((k / 4) * Math.PI) * 10;
            ctx.beginPath();
            ctx.moveTo(cx - 14, cy);
            ctx.lineTo(cx + 14, cy);
            ctx.lineTo(cx + 16 + sw, cy + 52);
            ctx.lineTo(cx - 12 + sw, cy + 56);
            ctx.closePath();
            ctx.fillStyle = cols[k];
            ctx.fill();
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = OL;
            ctx.stroke();
            // drip: gravity
            const dph = (t * 0.7 + k * 0.31 + i) % 1;
            ctx.fillStyle = "#8fd8ff";
            ctx.beginPath();
            ctx.arc(cx + sw * 0.6, cy + 60 + dph * dph * 90, 3.2, 0, TAU);
            ctx.fill();
          }
        }
      }
    }
    // AC unit with falling drips
    if (hash(i * 5.5) > 0.3) {
      const ax = x + bw / 2 - 100;
      const ay = top + 90 + Math.floor(hash(i) * 2) * 190;
      cel(ctx, () => ctx.rect(ax, ay, 80, 50), "#f4f4f4", "#cfcfcf", 10, 4);
      for (let k = 0; k < 4; k++) line(ctx, [[ax + 10, ay + 12 + k * 9], [ax + 70, ay + 12 + k * 9]], 2.5, "#7a7a7a");
      ctx.beginPath();
      ctx.arc(ax + 26, ay + 25, 14, 0, TAU);
      ctx.stroke();
      for (let k = 0; k < 2; k++) {
        const ph = (t * 0.9 + k * 0.5 + i * 0.13) % 1;
        ctx.fillStyle = "#8fd8ff";
        ctx.beginPath();
        ctx.ellipse(ax + 58 + k * 6, ay + 56 + ph * ph * 160, 3, 5, 0, 0, TAU);
        ctx.fill();
      }
    }
  }
  // pigeons on ledge scatter at the slam
  for (let i = i0; i <= i1; i++) {
    for (let k = 0; k < 2; k++) {
      const top = 180 + hash(i * 4.4) * 150;
      const px = i * W - 120 + k * 60 + hash(i + k) * 30;
      pigeon(ctx, px, top - 22, t, i * 3 + k, hash(i * 2 + k) * 0.4);
    }
  }
  // the window uncle (building 1): reads a paper, then reacts to the shout
  const wx = 1 * W - W / 2 + 56 + 1 * 128;
  const wy = 180 + hash(1 * 4.4) * 150 + 60;
  uncleWindow(ctx, wx, wy, t);
  ctx.restore();
}

function window_(ctx: Ctx, wx: number, wy: number, seed: number, t: number, wd: number, frame: string) {
  cel(ctx, () => ctx.rect(wx - 8, wy - 8, 116, 132), frame, null, 0, 5);
  const open = hash(seed * 1.7) > 0.5;
  ctx.fillStyle = open ? "#2e3a4e" : "#9fd6ee";
  ctx.fillRect(wx, wy, 100, 116);
  if (!open) {
    // glass reflection moves with the sky
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    const sh = (t * 8 + seed * 20) % 120;
    ctx.moveTo(wx + 10 + sh * 0.2, wy);
    ctx.lineTo(wx + 40 + sh * 0.2, wy);
    ctx.lineTo(wx + 10 + sh * 0.2, wy + 116);
    ctx.lineTo(wx - 20 + sh * 0.2, wy + 116);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, 100, 116);
    ctx.clip();
    ctx.restore();
    line(ctx, [[wx + 50, wy], [wx + 50, wy + 116]], 4, frame);
  } else {
    // billowing curtain
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, 100, 116);
    ctx.clip();
    const bil = wd * 14 + Math.sin(t * 1.8 + seed) * 8;
    ctx.beginPath();
    ctx.moveTo(wx - 4, wy);
    ctx.lineTo(wx + 48, wy);
    ctx.quadraticCurveTo(wx + 34 + bil, wy + 60, wx + 54 + bil * 1.4, wy + 130);
    ctx.lineTo(wx - 4, wy + 130);
    ctx.closePath();
    ctx.fillStyle = hash(seed) > 0.5 ? "#ff9fb2" : "#ffe08a";
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = OL;
  ctx.lineWidth = 4;
  ctx.strokeRect(wx, wy, 100, 116);
}

function pigeon(ctx: Ctx, x: number, y: number, t: number, seed: number, off: number) {
  const ts = EV.slam + 0.05 + off;
  const k = Math.max(0, t - ts);
  let px = x;
  let py = y;
  let flap = 0;
  if (k > 0) {
    px = x + k * (120 + 60 * hash(seed)) * (hash(seed + 3) > 0.5 ? 1 : -1);
    py = y - k * 200 + k * k * 60;
    flap = Math.sin(t * 28 + seed) * 18;
    if (py < -400) return;
  }
  ctx.save();
  ctx.translate(px, py);
  const bob = k > 0 ? 0 : Math.sin(t * 3 + seed) * 2;
  cel(ctx, () => ell(ctx, 0, -14 + bob, 24, 15), "#9aa5b5", "#7a8599", 6, 3.5);
  cel(ctx, () => ell(ctx, 18, -26 + bob + (k > 0 ? 0 : Math.max(0, Math.sin(t * 2.2 + seed * 2)) * 4), 10, 10), "#9aa5b5", "#7a8599", 3, 3.5);
  ctx.fillStyle = "#ffb347";
  ctx.beginPath();
  ctx.moveTo(27, -27 + bob);
  ctx.lineTo(36, -24 + bob);
  ctx.lineTo(27, -22 + bob);
  ctx.fill();
  cel(ctx, () => ell(ctx, -4, -16 + bob - flap * 0.5, 17, 8 + Math.abs(flap) * 0.6, -0.2 - flap * 0.04), "#7d8799", "#5e677a", 4, 3);
  ctx.restore();
}

function uncleWindow(ctx: Ctx, wx: number, wy: number, t: number) {
  cel(ctx, () => ctx.rect(wx - 8, wy - 8, 116, 132), "#dcc374", null, 0, 5);
  ctx.fillStyle = "#3a2e3e";
  ctx.fillRect(wx, wy, 100, 116);
  ctx.save();
  ctx.beginPath();
  ctx.rect(wx, wy, 100, 116);
  ctx.clip();
  const k = t - EV.slam;
  const react = smooth(k / 0.12) * (1 - smooth((k - 3.4) / 0.6));
  const base = emoTarget("bored");
  const sh = emoTarget("take", 0.9);
  const F = mixFace(base, sh, clamp(react));
  F.gx = k > 0 && k < 3.4 ? 0.8 : -0.2 + Math.sin(t * 0.5) * 0.3;
  F.gy = k > 0 && k < 3.4 ? 0.25 : 0.55;
  const blinkP = (t % 3.3) / 3.3;
  const blink = blinkP > 0.95 ? 1 : 0;
  ctx.save();
  ctx.translate(wx + 50, wy + 118);
  ctx.scale(0.42, 0.42);
  // shoulders
  cel(ctx, () => ell(ctx, 0, 40, 150, 90), "#6aa0d8", "#4f80b6", 20, 8);
  drawHead(ctx, WIN_MAN, { x: 0, y: -72, rot: react * 0.1, turn: k > 0 && k < 3.4 ? 0.5 : 0, pitch: 0.4 * (1 - react), F, blink, t, lag: [0, 0], back: false, mouth: null, amp: 0, chew: 0, seed: 4 });
  // newspaper falls with gravity after the shout
  const fall = k > 0.05 ? 0.5 * 2600 * Math.pow(k - 0.05, 2) : 0;
  ctx.translate(0, 30 + fall);
  ctx.rotate(k > 0.05 ? Math.min(0.5, (k - 0.05) * 1.2) : Math.sin(t * 1.3) * 0.02);
  cel(ctx, () => ctx.rect(-110, -60, 220, 130), "#f3f0e6", "#d3cfc0", 16, 8);
  for (let q = 0; q < 6; q++) line(ctx, [[-90, -36 + q * 20], [90 - (q % 2) * 40, -36 + q * 20]], 5, "#8a8678");
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 4;
  ctx.strokeStyle = OL;
  ctx.strokeRect(wx, wy, 100, 116);
}

// ============================================================== TREES + POLES (p .62 / .78)
export function drawTrees(ctx: Ctx, cam: Cam, t: number) {
  ctx.save();
  enterLayer(ctx, cam, 0.62, 0.8);
  const wd = wind(t);
  const c0 = cam.x * 0.62;
  for (let i = Math.floor((c0 - 700) / 900); i <= Math.floor((c0 + 700) / 900); i++) {
    const x = i * 900 + 250 + hash(i * 2.2) * 200;
    const base = 1340;
    cel(ctx, () => poly(ctx, [[x - 34, base], [x - 20, base - 380], [x + 20, base - 380], [x + 38, base]]), "#8a5a36", "#6b4226", 16, 6);
    for (const b of [-1, 1]) line(ctx, [[x + b * 10, base - 330], [x + b * 90 + Math.sin(t * 1.1 + b) * 4 * wd, base - 470]], 14, "#6b4226");
    // canopy: clusters that sway branch by branch
    const clusters = [[0, -520, 150], [-130, -440, 115], [130, -450, 120], [-60, -620, 105], [70, -630, 100], [-210, -380, 80], [210, -380, 84]];
    clusters.forEach((cl, k) => {
      const sw = Math.sin(t * (1.1 + k * 0.13) + k + i) * 7 * wd + wd * 10 * (1 + cl[1] / -700);
      const cx = x + cl[0] + sw;
      const cy = base + cl[1] + Math.sin(t * 1.6 + k) * 3;
      cel(ctx, () => ell(ctx, cx, cy, cl[2], cl[2] * 0.82), "#4fae59", "#2f8744", cl[2] * 0.22, 6);
      cel(ctx, () => ell(ctx, cx - cl[2] * 0.35, cy - cl[2] * 0.3, cl[2] * 0.3, cl[2] * 0.22), "#7ad06e", null, 0, 0);
    });
    // falling leaves: flutter down slowly, drift downwind
    for (let k = 0; k < 4; k++) {
      const ph = (t * 0.16 + k * 0.25 + hash(i + k) ) % 1;
      const lx = x - 120 + k * 80 + ph * 260 * wd + Math.sin(ph * 14 + k) * 26;
      const ly = base - 620 + ph * 620;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ph * 9 + k);
      ctx.fillStyle = "#6fc45f";
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
  // pole + sagging wires + crows (p .78)
  ctx.save();
  enterLayer(ctx, cam, 0.78, 0.9);
  const c1 = cam.x * 0.78;
  const P = 760;
  const poles: number[] = [];
  for (let i = Math.floor((c1 - 900) / P); i <= Math.floor((c1 + 900) / P) + 1; i++) poles.push(i * P);
  for (let n = 0; n < poles.length; n++) {
    const x = poles[n];
    cel(ctx, () => ctx.rect(x - 16, 520, 32, 860), "#7a7a80", "#5d5d65", 10, 5);
    cel(ctx, () => ctx.rect(x - 110, 560, 220, 16), "#6b4a2d", null, 0, 4);
    cel(ctx, () => ctx.rect(x - 80, 640, 160, 14), "#6b4a2d", null, 0, 4);
    if (n < poles.length - 1) {
      const x2 = poles[n + 1];
      for (const [dy, off] of [[564, -90], [564, -40], [564, 40], [564, 90], [646, -60], [646, 60]] as const) {
        const sway = Math.sin(t * 0.9 + off) * 3 * wind(t);
        ctx.beginPath();
        ctx.moveTo(x + off, dy);
        ctx.quadraticCurveTo((x + x2) / 2 + off, dy + 120 + sway * 2, x2 + off, dy);
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#2b2b33";
        ctx.stroke();
      }
      // crows sitting on the wire
      for (let k = 0; k < 3; k++) {
        const u = 0.25 + k * 0.22 + hash(n * 3 + k) * 0.05;
        const cx = lerp(x, x2, u) + 90;
        const cy = 564 + 2 * 120 * u * (1 - u) * 1 - 4;
        crow(ctx, cx, cy, t, n * 7 + k);
      }
    }
  }
  ctx.restore();
}

function crow(ctx: Ctx, x: number, y: number, t: number, seed: number) {
  const k = Math.max(0, t - EV.slam - 0.02 - hash(seed) * 0.3);
  let px = x;
  let py = y;
  let flap = 0;
  const dirx = hash(seed + 9) > 0.4 ? 1 : -1;
  if (k > 0) {
    px = x + dirx * k * 260;
    py = y - k * 260 + k * k * 120;
    flap = Math.sin(t * 24 + seed) * 22;
    if (py < -600) return;
  }
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(dirx, 1);
  const tailFlick = k > 0 ? 0 : Math.max(0, Math.sin(t * 1.7 + seed)) * 0.2;
  cel(ctx, () => ell(ctx, 0, -20, 30, 18, -0.2), "#2a2a34", "#14141a", 8, 4);
  cel(ctx, () => poly(ctx, [[-26, -24], [-62, -14 - tailFlick * 60], [-58, -8], [-24, -12]]), "#2a2a34", null, 0, 4);
  const hd = k > 0 ? 0 : Math.sin(t * 1.2 + seed * 3) * 0.25;
  cel(ctx, () => ell(ctx, 28, -36 + hd * 6, 13, 12), "#2a2a34", "#14141a", 4, 4);
  ctx.fillStyle = "#e8b64a";
  ctx.beginPath();
  ctx.moveTo(38, -40 + hd * 6);
  ctx.lineTo(56, -35 + hd * 6);
  ctx.lineTo(38, -31 + hd * 6);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(32, -39 + hd * 6, 2.6, 0, TAU);
  ctx.fill();
  cel(ctx, () => ell(ctx, -4, -26 - flap, 24, 10 + Math.abs(flap) * 0.9, -0.3 - flap * 0.03), "#1a1a22", null, 0, 3.5);
  if (k === 0) {
    line(ctx, [[-4, -4], [-4, 6]], 3);
    line(ctx, [[8, -4], [8, 6]], 3);
  }
  ctx.restore();
}

// ============================================================== GROUND (action layer)
export function drawGround(ctx: Ctx, cam: Cam, t: number) {
  const x0 = cam.x - 900;
  const w = 1800;
  // pavement (sunlit) with tile joints
  ctx.fillStyle = "#e8c88f";
  ctx.fillRect(x0, GY - 30, w, 140);
  ctx.fillStyle = "#d9b77c";
  for (let x = Math.floor(x0 / 160) * 160; x < x0 + w; x += 160) {
    ctx.fillRect(x, GY - 30, 5, 140);
  }
  ctx.fillRect(x0, GY + 40, w, 4);
  // kerb
  ctx.fillStyle = "#f4efe4";
  ctx.fillRect(x0, GY + 104, w, 34);
  ctx.fillStyle = "#cfc7b4";
  ctx.fillRect(x0, GY + 128, w, 10);
  ctx.fillStyle = OL;
  ctx.fillRect(x0, GY + 138, w, 5);
  // road
  ctx.fillStyle = "#5c6370";
  ctx.fillRect(x0, GY + 143, w, 900);
  ctx.fillStyle = "#4f5561";
  ctx.fillRect(x0, GY + 143, w, 14);
  // dashed centre line (static road marking; vehicles move over it)
  ctx.fillStyle = "#f4e27a";
  for (let x = Math.floor(x0 / 220) * 220; x < x0 + w; x += 220) ctx.fillRect(x, GY + 520, 120, 12);
  // puddle with moving reflection + ripples
  const px = 640;
  const py = GY + 470;
  ctx.fillStyle = "#7da9d1";
  ctx.beginPath();
  ctx.ellipse(px, py, 190, 36, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "#b9dcf5";
  ctx.beginPath();
  ctx.ellipse(px - 30, py - 8, 120, 14, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 3;
  for (let k = 0; k < 3; k++) {
    const ph = (t * 0.5 + k / 3) % 1;
    ctx.beginPath();
    ctx.ellipse(px + 60 + Math.sin(k) * 30, py, 12 + ph * 80, 3 + ph * 14, 0, 0, TAU);
    ctx.globalAlpha = 1 - ph;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  void smooth;
}

// ============================================================== STALLS
export interface StallState {
  slamK: number; // seconds since slam (negative before)
}

export function drawStallBack(ctx: Ctx, X: number, t: number, kind: 1 | 2) {
  const wd = wind(t);
  const wall = kind === 1 ? ["#bfe3d4", "#98c9b7"] : ["#f7d9a8", "#e0bb83"];
  // wall
  cel(ctx, () => ctx.rect(X - 350, GY - 880, 800, 880), wall[0], wall[1], 40, 6);
  // plank lines
  ctx.strokeStyle = "rgba(0,0,0,0.08)";
  ctx.lineWidth = 3;
  for (let k = 0; k < 9; k++) {
    ctx.beginPath();
    ctx.moveTo(X - 350 + k * 100, GY - 880);
    ctx.lineTo(X - 350 + k * 100, GY);
    ctx.stroke();
  }
  // shelf with egg trays + props
  cel(ctx, () => ctx.rect(X - 340, GY - 790, 780, 16), "#8a5a36", "#6b4226", 6, 5);
  for (let k = 0; k < 6; k++) {
    const x = X - 320 + k * 128;
    for (let r = 0; r < 2; r++) {
      cel(ctx, () => ctx.roundRect(x, GY - 826 - r * 22, 108, 24, 5), "#c9a878", "#a38558", 6, 4);
    }
    for (let e = 0; e < 5; e++) {
      cel(ctx, () => ell(ctx, x + 14 + e * 20, GY - 870, 9, 12), hash(k * 5 + e) > 0.5 ? "#fff3df" : "#e6b98a", "#cfa070", 4, 3);
    }
  }
  // wall decoration: clock (shop1) / oscillating table fan (shop2)
  if (kind === 1) {
    const cx = X + 395;
    const cy = GY - 700;
    cel(ctx, () => ctx.arc(cx, cy, 48, 0, TAU), "#fff8e8", "#e3d6b4", 12, 6);
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * TAU;
      line(ctx, [[cx + Math.sin(a) * 38, cy - Math.cos(a) * 38], [cx + Math.sin(a) * 44, cy - Math.cos(a) * 44]], 3);
    }
    const sec = Math.floor(t) + smooth((t % 1) * 5) * 0.2 * 5 / 5;
    const hand = (len: number, ang: number, w: number) => line(ctx, [[cx, cy], [cx + Math.sin(ang) * len, cy - Math.cos(ang) * len]], w);
    hand(24, 1.2 + t * 0.002, 6);
    hand(34, 3.0 + t * 0.02, 4.5);
    hand(40, (Math.floor(t) + (t % 1 > 0.85 ? (t % 1 - 0.85) / 0.15 : 0)) * (TAU / 60) * 6, 2.5);
    void sec;
  } else {
    const fx = X + 385;
    const fy = GY - 690;
    const osc = Math.sin(t * 0.9) * 0.28;
    cel(ctx, () => ctx.rect(fx - 30, fy + 40, 60, 12), "#444", null, 0, 4);
    line(ctx, [[fx, fy + 40], [fx, fy + 4]], 8, "#555");
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(osc * 0.5);
    ctx.scale(Math.cos(osc), 1);
    cel(ctx, () => ctx.arc(0, 0, 50, 0, TAU), "rgba(200,225,240,0.5)", null, 0, 5);
    ctx.save();
    ctx.rotate(t * 28);
    for (let b = 0; b < 3; b++) {
      ctx.rotate(TAU / 3);
      cel(ctx, () => { ctx.moveTo(0, 0); ctx.quadraticCurveTo(26, -10, 34, -38); ctx.quadraticCurveTo(-6, -34, 0, 0); }, "#5aa0d4", "#3b7bb0", 5, 4);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.fillStyle = "#333";
    ctx.fill();
    ctx.restore();
    // paper strip blown by the fan
    ctx.beginPath();
    ctx.moveTo(fx + 50, fy);
    for (let k = 1; k <= 6; k++) ctx.lineTo(fx + 50 + k * 14 * (0.7 + Math.sin(osc + 1) * 0.3), fy - Math.sin(t * 12 + k) * 5 * (k / 3) + k * 2);
    ctx.strokeStyle = "#ff6b6b";
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  // awning (above heads) + wavy fringe
  const aTop = GY - 1010;
  const aBot = GY - 880;
  const aw = 860;
  const ax = X - 380;
  const stripes = kind === 1 ? ["#e8453c", "#ffd23f"] : ["#2f7fd0", "#f4f8ff"];
  const awnP = () => { ctx.moveTo(ax + 40, aTop); ctx.lineTo(ax + aw - 40, aTop); ctx.lineTo(ax + aw, aBot); ctx.lineTo(ax, aBot); ctx.closePath(); };
  ctx.beginPath();
  awnP();
  ctx.fillStyle = stripes[1];
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = stripes[0];
  for (let k = 0; k < 12; k += 2) {
    ctx.beginPath();
    ctx.moveTo(ax + (k / 12) * aw, aTop - 2);
    ctx.lineTo(ax + ((k + 1) / 12) * aw, aTop - 2);
    ctx.lineTo(ax + ((k + 1) / 12) * aw + (k < 6 ? -4 : 4), aBot + 2);
    ctx.lineTo(ax + (k / 12) * aw + (k < 6 ? -4 : 4), aBot + 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OL;
  ctx.beginPath();
  awnP();
  ctx.stroke();
  for (let k = 0; k < 12; k++) {
    const fxk = ax + (k / 12) * aw;
    const sw = Math.sin(t * 2.6 + k * 0.7) * 5 * wd + 5 * wd;
    cel(ctx, () => { ctx.moveTo(fxk, aBot); ctx.lineTo(fxk + aw / 12, aBot); ctx.lineTo(fxk + aw / 24 + sw, aBot + 38); ctx.closePath(); }, stripes[k % 2], null, 0, 4);
  }
  // signboard on chains
  const sbSway = Math.sin(t * 1.2 + kind) * 0.012 * (0.5 + wd);
  ctx.save();
  ctx.translate(X + 40, aTop);
  ctx.rotate(sbSway);
  line(ctx, [[-240, 0], [-240, -50]], 4);
  line(ctx, [[240, 0], [240, -50]], 4);
  cel(ctx, () => ctx.roundRect(-300, -170, 600, 130, 14), kind === 1 ? "#fff3c4" : "#d5ecff", kind === 1 ? "#e7d48c" : "#a9cbe8", 18, 7);
  outlinedText(ctx, kind === 1 ? "রহিম ডিম ঘর" : "করিম পোল্ট্রি", 0, -88, 76, kind === 1 ? "#d92b2b" : "#1b4f9c", "#fff", "center", 800, 0.12);
  outlinedText(ctx, kind === 1 ? "ফ্রেশ ডিম • সস্তা দাম" : "দেশি মুরগির ডিম", 0, -52, 32, "#3b2a22", "#ffffff00", "center", 700, 0);
  ctx.restore();
  // hanging bulb (swings, flickers)
  const bx = X + 70;
  const sw = Math.sin(t * 1.9 + kind * 2) * (6 + 6 * wd);
  line(ctx, [[bx, aBot], [bx + sw, aBot + 70]], 3);
  const flick = kind === 2 && Math.sin(t * 40) > 0.96 ? 0.4 : 1;
  ctx.fillStyle = `rgba(255,236,150,${0.28 * flick})`;
  ctx.beginPath();
  ctx.arc(bx + sw, aBot + 100, 46, 0, TAU);
  ctx.fill();
  cel(ctx, () => ell(ctx, bx + sw, aBot + 96, 15, 20), flick > 0.5 ? "#fff6b0" : "#bba96a", null, 0, 4);
  // ambient occlusion under the awning
  ctx.fillStyle = "rgba(60,30,10,0.16)";
  ctx.fillRect(X - 350, aBot + 38, 800, 34);
}

export function drawStallFront(ctx: Ctx, X: number, t: number, kind: 1 | 2) {
  const k = t - EV.slam;
  const slamOn = kind === 2;
  const shake = slamOn && k > 0 ? Math.exp(-k * 5) * Math.sin(k * 60) : 0;
  const hop = slamOn && k > 0 ? Math.max(0, Math.exp(-k * 7) * Math.sin(k * 34)) * 22 : 0;
  const top = GY - 330;
  // counter
  const cp = () => ctx.rect(X - 120, top, 460, GY - top);
  cel(ctx, cp, "#a8703f", "#835327", 26, 7);
  ctx.save();
  ctx.beginPath();
  cp();
  ctx.clip();
  ctx.strokeStyle = "rgba(60,30,10,0.35)";
  ctx.lineWidth = 3;
  for (let q = 1; q < 5; q++) {
    ctx.beginPath();
    ctx.moveTo(X - 120, top + q * 62);
    ctx.lineTo(X + 340, top + q * 62);
    ctx.stroke();
  }
  ctx.restore();
  cel(ctx, () => ctx.rect(X - 132 + shake * 1.5, top - 24, 484, 28), "#c88a52", "#a06a38", 10, 7);
  const surf = top - 24 + Math.abs(shake) * 0;
  // painted price board on the counter front
  ctx.save();
  ctx.translate(X + 110, GY - 170);
  cel(ctx, () => ctx.roundRect(-150, -62, 300, 124, 12), "#2e3d34", "#223028", 12, 6);
  outlinedText(ctx, "১০ টাকায়", -62, 14, 40, "#ffffff", "#00000000", "center", 800, 0);
  outlinedText(ctx, kind === 1 ? "৫টা!" : "৩টা", 82, 22, 70, "#ffe14a", "#00000000", "center", 800, 0);
  ctx.restore();
  // egg trays on the counter (jolt on the slam)
  const trayX = X - 60;
  for (let tr = 0; tr < (kind === 2 ? 3 : 2); tr++) {
    const tx = trayX + tr * 138 + (tr === 2 ? 0 : 0);
    const ty = surf - 4 - hop * (0.6 + tr * 0.2);
    cel(ctx, () => ctx.roundRect(tx, ty - 22, 128, 30, 6), "#c9a878", "#a38558", 8, 5);
    for (let e = 0; e < 5; e++) {
      const jit = shake * (e % 2 ? 2.4 : -2.4);
      cel(ctx, () => ell(ctx, tx + 14 + e * 25 + jit, ty - 40 - hop * 0.25 * (e % 2), 12, 16, jit * 0.03), (e + tr) % 3 ? "#fff3df" : "#e3b484", "#d2a574", 5, 4);
    }
  }
  // the loose egg: rolls off after the slam, falls with gravity, cracks
  if (kind === 2) {
    const e0 = k - 0.28;
    const ex0 = X - 20;
    if (e0 < 0) {
      cel(ctx, () => ell(ctx, ex0, surf - 18, 12, 16), "#fff3df", "#d2a574", 5, 4);
    } else {
      const roll = 60 * e0 + 110 * e0 * e0;
      const x = ex0 - roll;
      if (x > X - 122) {
        ctx.save();
        ctx.translate(x, surf - 16);
        ctx.rotate(-roll / 14);
        cel(ctx, () => ell(ctx, 0, 0, 12, 16), "#fff3df", "#d2a574", 5, 4);
        ctx.restore();
      } else {
        const tR = (60 * 0 + (-60 + Math.sqrt(3600 + 4 * 110 * (ex0 - (X - 122)))) / (2 * 110));
        const tau = e0 - tR;
        const fallH = GY - 14 - (surf - 16);
        const tLand = Math.sqrt((2 * fallH) / 1900);
        if (tau < tLand) {
          ctx.save();
          ctx.translate(X - 122 - 90 * tau, surf - 16 + 0.5 * 1900 * tau * tau);
          ctx.rotate(-tau * 9);
          cel(ctx, () => ell(ctx, 0, 0, 12, 16), "#fff3df", "#d2a574", 5, 4);
          ctx.restore();
        } else {
          const sx = X - 122 - 90 * tLand;
          const sp = smooth((tau - tLand) / 0.12);
          cel(ctx, () => { ctx.moveTo(sx - 36 * sp, GY + 10); ctx.quadraticCurveTo(sx - 20, GY - 16 * sp, sx + 4, GY - 4 * sp); ctx.quadraticCurveTo(sx + 34 * sp, GY - 2, sx + 40 * sp, GY + 12); ctx.quadraticCurveTo(sx, GY + 24, sx - 36 * sp, GY + 10); }, "#fffaf0", "#e8dcc4", 6, 4);
          ctx.fillStyle = "#ffbe1f";
          ctx.beginPath();
          ctx.ellipse(sx + 2, GY + 6, 12 * sp, 8 * sp, 0, 0, TAU);
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = OL;
          ctx.stroke();
          // shell shards
          for (let q = 0; q < 4; q++) {
            const ts = clamp((tau - tLand) / 0.5);
            ctx.fillStyle = "#fff3df";
            ctx.beginPath();
            ctx.moveTo(sx + q * 14 - 20 + ts * (q - 1.5) * 26, GY + 4 - Math.sin(ts * Math.PI) * 40);
            ctx.lineTo(sx + q * 14 - 12 + ts * (q - 1.5) * 26, GY + 8 - Math.sin(ts * Math.PI) * 40);
            ctx.lineTo(sx + q * 14 - 18 + ts * (q - 1.5) * 26, GY + 14 - Math.sin(ts * Math.PI) * 38 + ts * 10);
            ctx.fill();
          }
        }
      }
    }
  }
  // tea cup (shop 2): rattles, tea ripples
  if (kind === 2) {
    const cx = X + 292;
    const cy = surf - 6 - hop * 0.5;
    cel(ctx, () => { ctx.moveTo(cx - 22, cy - 34); ctx.lineTo(cx + 22, cy - 34); ctx.lineTo(cx + 16, cy); ctx.lineTo(cx - 16, cy); ctx.closePath(); }, "#f6f6f2", "#cfcfc4", 8, 5);
    ctx.fillStyle = "#b5733a";
    ctx.beginPath();
    ctx.ellipse(cx + shake * 2, cy - 33, 19, 4 + Math.abs(shake) * 3, 0, 0, TAU);
    ctx.fill();
    // steam rises, bends downwind
    for (let s = 0; s < 3; s++) {
      const ph = (t * 0.6 + s / 3) % 1;
      ctx.globalAlpha = (1 - ph) * 0.8;
      ctx.beginPath();
      ctx.arc(cx - 6 + s * 6 + ph * 40 * wind(t) + Math.sin(ph * 9 + s) * 5, cy - 46 - ph * 80, 5 + ph * 8, 0, TAU);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else {
    // cash box + brass scale
    const cx = X + 300;
    const cy = surf;
    cel(ctx, () => ctx.rect(cx - 36, cy - 44, 72, 44), "#4d6bb0", "#37508a", 10, 5);
    line(ctx, [[cx, cy - 44], [cx, cy - 12]], 4);
    const tilt = Math.sin(t * 1.4) * 0.03;
    ctx.save();
    ctx.translate(cx - 130, cy - 150);
    ctx.rotate(tilt);
    line(ctx, [[0, 0], [0, 150]], 6, "#8a6a2c");
    line(ctx, [[-60, 0], [60, 0]], 6, "#8a6a2c");
    for (const sd of [-1, 1]) {
      line(ctx, [[sd * 60, 0], [sd * 40, 50]], 3);
      line(ctx, [[sd * 60, 0], [sd * 80, 50]], 3);
      cel(ctx, () => { ctx.moveTo(sd * 60 - 36, 50); ctx.quadraticCurveTo(sd * 60, 76, sd * 60 + 36, 50); ctx.closePath(); }, "#d9a93a", "#b58525", 6, 4.5);
    }
    ctx.restore();
  }
}

// cages with hens (live): peck, bob, flap on startle
export function drawCage(ctx: Ctx, X: number, t: number, kind: 1 | 2) {
  const k = t - EV.slam;
  const startle = kind === 2 && k > 0 ? Math.exp(-k * 1.2) : 0;
  const cx = X + 420;
  // crate
  cel(ctx, () => ctx.rect(cx - 70, GY - 110, 140, 110), "#b98a52", "#94683a", 18, 6);
  for (let q = 1; q < 3; q++) line(ctx, [[cx - 70, GY - 110 + q * 37], [cx + 70, GY - 110 + q * 37]], 3, "#5c3d20");
  const cageTop = GY - 110 - 150;
  // straw floor
  cel(ctx, () => ctx.rect(cx - 74, GY - 124, 148, 14), "#e8c86a", "#cfa94a", 5, 4);
  // hens behind bars
  const hens = [[cx - 26, 0], [cx + 30, 1]];
  hens.forEach(([hx, hi], n) => {
    drawHen(ctx, hx, GY - 120, 0.82, t, n + kind * 3, { startle, dir: n === 0 ? 1 : -1, shades: kind === 1 && n === 1, lip: false });
  });
  ctx.strokeStyle = "#5a6470";
  ctx.lineWidth = 4;
  for (let q = 0; q <= 8; q++) {
    ctx.beginPath();
    ctx.moveTo(cx - 72 + q * 18, cageTop);
    ctx.lineTo(cx - 72 + q * 18, GY - 112);
    ctx.stroke();
  }
  cel(ctx, () => ctx.rect(cx - 76, cageTop - 8, 152, 12), "#6b7683", "#4d5662", 5, 4);
  void 0;
}

export function drawHen(ctx: Ctx, x: number, y: number, s: number, t: number, seed: number, o: { startle?: number; dir?: number; shades?: boolean; lip?: boolean; wink?: number }) {
  const st = o.startle ?? 0;
  const d = o.dir ?? 1;
  const hop = st > 0.2 ? Math.max(0, Math.sin(t * 22 + seed)) * 14 * st : 0;
  const peck = Math.pow(Math.max(0, Math.sin(t * 2.6 + seed * 2.1)), 6) * 26 * (1 - st);
  const bob = Math.sin(t * 6 + seed) * 2 * (1 - st);
  ctx.save();
  ctx.translate(x, y - hop);
  ctx.scale(s * d, s);
  // legs
  line(ctx, [[-12, -20], [-12, 0]], 5, "#e29a2a");
  line(ctx, [[14, -20], [14, 0]], 5, "#e29a2a");
  line(ctx, [[-22, 0], [-6, 0]], 4, "#e29a2a");
  line(ctx, [[4, 0], [22, 0]], 4, "#e29a2a");
  // tail
  for (let q = 0; q < 3; q++) cel(ctx, () => ell(ctx, -44 - q * 3, -66 + q * 10 - Math.sin(t * 3 + q) * 2, 22, 9, -0.9 + q * 0.5), "#f1e7d6", "#cdbf9f", 5, 4);
  // body
  cel(ctx, () => ell(ctx, 0, -46 + bob, 46, 36), "#fff8ee", "#d9ccb2", 14, 5);
  // wing
  const fl = st > 0.15 ? Math.sin(t * 30 + seed) * 0.6 * st : Math.sin(t * 1.2 + seed) * 0.05;
  ctx.save();
  ctx.translate(-6, -52 + bob);
  ctx.rotate(-0.15 - fl);
  cel(ctx, () => ell(ctx, 0, 0, 26, 17, 0.2), "#efe0c6", "#cdbb96", 7, 4);
  ctx.restore();
  // neck + head
  const hx = 34;
  const hy = -86 + peck + bob - st * 6;
  cel(ctx, () => capsule(ctx, 20, -64 + bob, hx, hy, 16, 12), "#fff8ee", "#d9ccb2", 6, 4.5);
  cel(ctx, () => ell(ctx, hx, hy, 17, 16), "#fff8ee", "#d9ccb2", 6, 4.5);
  // comb + wattle
  for (let q = 0; q < 3; q++) cel(ctx, () => ell(ctx, hx - 8 + q * 8, hy - 17 - (q === 1 ? 4 : 0), 7, 8), "#e63946", "#b82633", 3, 3.5);
  cel(ctx, () => ell(ctx, hx + 8, hy + 18, 5, 8), "#e63946", null, 0, 3.5);
  // beak (opens when startled)
  const bo = st > 0.2 ? 6 + Math.sin(t * 20) * 4 : 0;
  cel(ctx, () => poly(ctx, [[hx + 15, hy - 4 - bo * 0.3], [hx + 34, hy + 1], [hx + 15, hy + 6 + bo]]), "#ffb11f", "#e28a10", 3, 3.5);
  if (o.shades) {
    // cool sunglasses
    cel(ctx, () => ctx.roundRect(hx - 6, hy - 10, 30, 14, 5), "#15151c", null, 0, 3.5);
    line(ctx, [[hx - 6, hy - 6], [hx - 16, hy - 4]], 3.5);
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(hx - 2, hy - 8, 6, 3);
  } else {
    const wk = o.wink ?? 0;
    ctx.fillStyle = OL;
    ctx.beginPath();
    ctx.ellipse(hx + 6, hy - 3, 3.6, 4.2 * (1 - (Math.sin(t * 0.9 + seed) > 0.985 ? 1 : 0)) * (1 - wk) + 0.8, 0, 0, TAU);
    ctx.fill();
  }
  if (o.lip) {
    ctx.fillStyle = "#ff2d6f";
    ctx.beginPath();
    ctx.ellipse(hx + 17, hy + 4, 8, 4, 0.2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================== CAT (functional: leaps away on the slam)
export function catPos(t: number, X: number): { x: number; y: number; leap: number } {
  const k = t - EV.slam - 0.06;
  const sx = X - 400;
  const sy = GY - 96;
  if (k <= 0) return { x: sx, y: sy, leap: 0 };
  const vx = -520;
  const vy = -720;
  const g = 2200;
  let y = sy + vy * k + 0.5 * g * k * k;
  let x = sx + vx * k;
  if (y > GY) {
    // lands, then bolts off to the left along the ground
    const kl = k - (-vy + Math.sqrt(vy * vy + 2 * g * (GY - sy))) / g;
    x = sx + vx * (k - kl) + -620 * kl;
    y = GY;
    return { x, y, leap: kl < 0.3 ? 1 : 2 };
  }
  return { x, y, leap: 1 };
}

export function drawCat(ctx: Ctx, X: number, t: number) {
  const p = catPos(t, X);
  // crate
  cel(ctx, () => ctx.rect(X - 450, GY - 96, 100, 96), "#b98a52", "#94683a", 14, 6);
  if (p.x < -9000) return;
  ctx.save();
  ctx.translate(p.x - (p.leap ? 0 : 0) + (p.leap ? 0 : 0) + 0, p.y);
  const run = p.leap === 2 ? Math.sin(t * 30) : 0;
  const sit = p.leap === 0;
  const flick = Math.sin(t * 2.4) * 0.5 + (p.leap === 1 ? -0.8 : 0);
  // tail
  ctx.beginPath();
  ctx.moveTo(30, -10);
  ctx.quadraticCurveTo(70, -20 + flick * 26, 60 + flick * 14, -66 - (sit ? 0 : 20));
  ctx.lineWidth = 12;
  ctx.strokeStyle = OL;
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = "#e89a4f";
  ctx.stroke();
  if (sit) {
    cel(ctx, () => ell(ctx, 0, -34, 36, 40), "#f1a85a", "#cf8433", 12, 5.5);
    cel(ctx, () => ell(ctx, 0, -86, 28, 24), "#f1a85a", "#cf8433", 8, 5.5);
    for (const sd of [-1, 1]) cel(ctx, () => poly(ctx, [[sd * 10, -102], [sd * 26, -122], [sd * 28, -96]]), "#f1a85a", "#cf8433", 4, 4.5);
    const look = t > EV.slam - 4 && t < EV.slam ? 0.4 : Math.sin(t * 0.7) * 0.5;
    ctx.fillStyle = "#b6f05a";
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sd * 11 + look * 4, -88, 5, 7 * (Math.sin(t * 0.8 + 2) > 0.97 ? 0.1 : 1), 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#15151c";
      ctx.fillRect(sd * 11 + look * 4 - 1, -94, 2, 12);
      ctx.fillStyle = "#b6f05a";
    }
    cel(ctx, () => ell(ctx, 0, -78, 3, 2), "#ff8aa0", null, 0, 2.5);
    line(ctx, [[-30, -80], [-52, -84]], 2.4);
    line(ctx, [[30, -80], [52, -84]], 2.4);
  } else {
    const stretch = p.leap === 1 ? 1.25 : 1;
    cel(ctx, () => ell(ctx, 0, -36, 52 * stretch, 24), "#f1a85a", "#cf8433", 10, 5.5);
    cel(ctx, () => ell(ctx, -46 * stretch, -46, 24, 21), "#f1a85a", "#cf8433", 6, 5.5);
    for (const sd of [-1, 1]) cel(ctx, () => poly(ctx, [[-46 * stretch + sd * 8, -62], [-46 * stretch + sd * 20, -80], [-46 * stretch + sd * 24, -58]]), "#f1a85a", "#cf8433", 3, 4.5);
    ctx.fillStyle = "#15151c";
    ctx.beginPath();
    ctx.arc(-54 * stretch, -48, 4, 0, TAU);
    ctx.fill();
    for (const sd of [-1, 1]) line(ctx, [[sd * 24, -24], [sd * 24 + run * 20 * sd, -2]], 9, OL), line(ctx, [[sd * 24, -24], [sd * 24 + run * 20 * sd, -2]], 4.5, "#f1a85a");
  }
  ctx.restore();
}

// ============================================================== RICKSHAW
export interface Rick {
  x0: number;
  v: number;
  t0: number;
  lane: number;
  col: string;
  col2: string;
  dir: number;
  load?: boolean;
}
export const RICKS: Rick[] = [
  { x0: -1500, v: 330, t0: 3, lane: 330, col: "#e8453c", col2: "#ffd23f", dir: 1 },
  { x0: 3300, v: -300, t0: 12, lane: 360, col: "#2f9d6a", col2: "#ff9ad0", dir: -1, load: true },
  { x0: -1500, v: 280, t0: 19.5, lane: 330, col: "#7b4bc9", col2: "#ffd23f", dir: 1 },
];
export const rickX = (r: Rick, t: number) => r.x0 + r.v * (t - r.t0);

export function rickOvr(r: Rick, t: number) {
  const ang = (rickX(r, t) / 28) * (r.dir === 1 ? 1 : -1) * 0.9 * 1.0;
  void ang;
  const crank = Math.abs(rickX(r, t)) / 46;
  const d = r.dir;
  const cx = d * 104;
  const cy = 82;
  const mk = (a: number): [number, number, number] => [cx + Math.cos(a) * 30 * d, cy + Math.sin(a) * 30, d * 0.1];
  return {
    pelvis: [d * 60, 196] as [number, number],
    feet: [mk(crank), mk(crank + Math.PI)] as [[number, number, number], [number, number, number]],
    hands: [[d * 150, 232], [d * 150, 232]] as [[number, number], [number, number]],
    lean: d * 0.2,
    style: [1, 1] as [number, number],
  };
}

export function drawRickshaw(ctx: Ctx, r: Rick, t: number) {
  const x = rickX(r, t);
  if (x < -1700 || x > 3500) return;
  const gy = GY + r.lane;
  const d = r.dir;
  const R = 62;
  const roll = x / R;
  const bump = Math.abs(Math.sin(t * 9 + r.x0)) * 2.5;
  const sc = 0.8;
  ctx.save();
  ctx.translate(x, gy - bump);
  ctx.scale(sc, sc);
  // wheels
  const wheel = (wx: number, big: number) => {
    ctx.save();
    ctx.translate(wx, -R * big);
    ctx.beginPath();
    ctx.arc(0, 0, R * big, 0, TAU);
    ctx.lineWidth = 11;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#cfd6dd";
    ctx.stroke();
    ctx.rotate(roll * d);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#9aa4ae";
    for (let q = 0; q < 14; q++) {
      ctx.rotate(TAU / 14);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(R * big, 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, TAU);
    ctx.fillStyle = "#555";
    ctx.fill();
    ctx.restore();
  };
  // contact shadows (wheels sit on the road)
  ctx.fillStyle = "#3f4550";
  for (const wx of [-d * 120, d * 130]) {
    ctx.beginPath();
    ctx.ellipse(wx, 2, 60, 8, 0, 0, TAU);
    ctx.fill();
  }
  wheel(-d * 120, 1.15);
  wheel(d * 130, 1.0);
  // chassis
  const c1 = r.col;
  const c2 = r.col2;
  cel(ctx, () => poly(ctx, [[-d * 120, -R * 1.15 - 12], [-d * 120, -190], [d * 40, -190], [d * 40, -150], [d * 120, -150], [d * 130, -R], [d * 60, -120], [-d * 30, -120]]), c1, "#00000033", 0, 6);
  // passenger seat + hood
  cel(ctx, () => ctx.rect(Math.min(-d * 170, -d * 20), -240, 150, 52), c2, null, 0, 6);
  const hoodP = () => {
    ctx.moveTo(-d * 175, -230);
    ctx.quadraticCurveTo(-d * 175, -400, -d * 60, -410);
    ctx.quadraticCurveTo(d * 30, -400, d * 40, -240);
    ctx.lineTo(d * 40 - d * 20, -240);
    ctx.quadraticCurveTo(-d * 20, -340, -d * 90, -350);
    ctx.quadraticCurveTo(-d * 150, -340, -d * 150, -230);
    ctx.closePath();
  };
  cel(ctx, hoodP, c1, c1 === "#e8453c" ? "#b82a22" : "#00000033", 16, 6);
  ctx.save();
  ctx.beginPath();
  hoodP();
  ctx.clip();
  ctx.strokeStyle = c2;
  ctx.lineWidth = 12;
  for (let q = 0; q < 7; q++) {
    ctx.beginPath();
    ctx.moveTo(-d * 180 + d * q * 32, -420);
    ctx.lineTo(-d * 180 + d * q * 32 + d * 20, -220);
    ctx.stroke();
  }
  ctx.restore();
  // tassels swing
  for (let q = 0; q < 6; q++) {
    const sw = Math.sin(t * 5 + q + r.x0) * 4;
    line(ctx, [[-d * 170 + d * q * 30, -228], [-d * 170 + d * q * 30 + sw, -204]], 4, c2);
  }
  // passenger / cargo
  if (r.load) {
    for (let q = 0; q < 3; q++) cel(ctx, () => ell(ctx, -d * (110 - q * 40), -262 - q * 4, 30, 26), "#e8d9a8", "#c9b57a", 8, 5);
  } else {
    cel(ctx, () => ell(ctx, -d * 80, -260, 54, 40), "#ff9ad0", "#d86aa6", 12, 6);
  }
  // puller pedalling: handlebar + saddle + crank
  line(ctx, [[d * 112, -150], [d * 112, -232]], 6, "#444");
  line(ctx, [[d * 112, -232], [d * 152, -232]], 6, "#444");
  cel(ctx, () => ctx.rect(d * 44 - 24, -202, 48, 14), "#2b2b2b", null, 0, 4);
  const crank = Math.abs(x) / 46;
  const cx = d * 104;
  const cy = -82;
  line(ctx, [[cx, cy], [cx + Math.cos(crank) * 30 * d, cy + Math.sin(crank) * 30]], 7, "#333");
  line(ctx, [[cx, cy], [cx - Math.cos(crank) * 30 * d, cy - Math.sin(crank) * 30]], 7, "#333");
  // bell
  if (Math.sin(t * 2.2 + r.x0) > 0.96) {
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.arc(d * 152, -258, 7, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function splashes(ctx: Ctx, t: number) {
  // rickshaw 1 crosses the puddle (x=640): wheel splash arcs under gravity
  for (const r of RICKS) {
    const tx = r.t0 + (640 - r.x0) / r.v;
    const k = t - tx;
    if (k < 0 || k > 0.9) continue;
    for (let q = 0; q < 10; q++) {
      const a = -Math.PI * (0.15 + 0.7 * hash(q + r.x0));
      const sp = 260 + 160 * hash(q * 3);
      const x = 640 + Math.cos(a) * sp * k * 0.6 * -r.dir + r.dir * 40 * k;
      const y = GY + r.lane - 20 + Math.sin(a) * sp * k + 0.5 * 1500 * k * k;
      ctx.fillStyle = "#a9d6f5";
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 8, 0, 0, TAU);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = OL;
      ctx.stroke();
    }
  }
}

// ============================================================== FOREGROUND (fastest)
export function drawForeground(ctx: Ctx, cam: Cam, t: number) {
  const wd = wind(t);
  ctx.save();
  enterLayer(ctx, cam, 1.28, 1.1);
  const c0 = cam.x * 1.28;
  // bunting across the top: sagging string of flags flapping downwind
  for (let seg = Math.floor((c0 - 900) / 700); seg <= Math.floor((c0 + 900) / 700); seg++) {
    const xa = seg * 700;
    const xb = xa + 700;
    const ya = 120 + hash(seg) * 20;
    ctx.beginPath();
    ctx.moveTo(xa, ya);
    ctx.quadraticCurveTo((xa + xb) / 2, ya + 150, xb, ya + hash(seg + 1) * 20 - hash(seg) * 20);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#3b2a22";
    ctx.stroke();
    const cols = ["#ff4d6d", "#ffd23f", "#4dd0a0", "#4d96ff", "#ff9a3d"];
    for (let k = 1; k < 14; k++) {
      const u = k / 14;
      const fx = lerp(xa, xb, u);
      const fy = ya + 2 * 150 * u * (1 - u) * 1 + (hash(seg + 1) * 20 - hash(seg) * 20) * u * 0.0 + 0;
      const flap = Math.sin(t * 6 + k * 0.8 + seg) * 6 * wd + wd * 8;
      ctx.beginPath();
      ctx.moveTo(fx - 16, fy);
      ctx.lineTo(fx + 16, fy);
      ctx.lineTo(fx + flap, fy + 46);
      ctx.closePath();
      ctx.fillStyle = cols[(k + seg) % 5];
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = OL;
      ctx.stroke();
    }
  }
  ctx.restore();

  // foreground tree branch at top-left (sways)
  ctx.save();
  enterLayer(ctx, cam, 1.4, 1.1);
  const bx = cam.x * 1.4 - 560;
  const sw = Math.sin(t * 1.1) * 0.03 * (0.5 + wd);
  ctx.translate(bx, 40);
  ctx.rotate(sw);
  ctx.beginPath();
  ctx.moveTo(-40, 20);
  ctx.quadraticCurveTo(100, 70, 300, 40);
  ctx.lineWidth = 18;
  ctx.strokeStyle = "#5b3b22";
  ctx.lineCap = "round";
  ctx.stroke();
  for (let k = 0; k < 9; k++) {
    const lx = 20 + k * 36;
    const ly = 60 + Math.sin(k) * 20 + Math.sin(t * 2 + k) * 6 * wd;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(0.6 + Math.sin(t * 2.4 + k * 0.7) * 0.18 * wd);
    cel(ctx, () => ell(ctx, 0, 40, 26, 56), "#3d9a4b", "#26743a", 12, 5);
    ctx.restore();
  }
  ctx.restore();

  // foreground pole that sweeps past during the tracking pan
  ctx.save();
  enterLayer(ctx, cam, 1.7, 1.15);
  const px = 690 * (1.7 / 1.0) * 0.62 + 150;
  cel(ctx, () => ctx.rect(px - 34, 0, 68, 2400), "#5d4a3a", "#43342a", 24, 6);
  for (let k = 0; k < 5; k++) line(ctx, [[px - 34, 300 + k * 160], [px + 34, 330 + k * 160]], 4, "#2f241c");
  ctx.restore();

  // drifting pollen / dust motes / paper scraps (all drift downwind)
  ctx.save();
  enterLayer(ctx, cam, 1.15, 1.0);
  const c1 = cam.x * 1.15;
  for (let k = 0; k < 18; k++) {
    const sp = 30 + hash(k * 2.3) * 60;
    const x = mod(hash(k * 7.1) * 1500 + t * sp * wd - c1, 1500) + c1 - 750;
    const y = 300 + hash(k * 5.7) * 1000 + Math.sin(t * 0.9 + k) * 20;
    ctx.globalAlpha = 0.35 + 0.3 * hash(k);
    ctx.fillStyle = k % 5 === 0 ? "#fff5d0" : "#ffe8a8";
    ctx.beginPath();
    ctx.arc(x, y, 3 + hash(k) * 4, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  void noise;
  void STYLE;
  void smoothPath;
}
