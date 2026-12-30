import { clamp, hash, lerp, mix, sstep, wob, Path } from "./util";
import { CharDef, Pose, drawCharacter, drawContactShadows, Sec, ANK } from "./rig";
import { ex, blinkAt, Face } from "./face";
import { GIRL, UNCLE, AUNTY, PULLER, RUNNER, gaitPose, WALK, RUN, SLOW, blendLoco, idleLoco, basePose, mkHand, Gait } from "./motion";
import { castShadows } from "./shadow";

type Ctx = CanvasRenderingContext2D;
export const W = 1080;
export const H = 1920;
export const G = 1350; // action-layer ground line
export const FONT = "'Noto Sans Bengali','Hind Siliguri','Kalpurush',sans-serif";

export interface Cam {
  cx: number;
  cy: number;
  zoom: number;
  sx: number;
  sy: number;
  rot: number;
}

// ───────── story-time events the world reacts to ─────────
export const EV = {
  cha: 11.5,
  slam1: 22.3,
  slam2: 26.2,
  musicOff: 27.3,
  punch: 35.1,
  gasp: 22.5,
};
export const SLAMS = [EV.slam1, EV.slam2];
/** decaying shake after impacts */
export function impact(t: number, times: number[], decay = 5, freq = 55) {
  let v = 0;
  for (const ts of times) if (t > ts) v += Math.exp(-(t - ts) * decay) * Math.sin((t - ts) * freq);
  return v;
}
/** one wind direction for the whole film: blowing toward -x, gusting */
export function wind(t: number) {
  return clamp(0.45 + 0.3 * Math.sin(t * 0.9) + 0.2 * Math.sin(t * 2.3 + 1) + 0.1 * Math.sin(t * 5.1), 0.05, 1);
}

export function withLayer(c: Ctx, cam: Cam, p: number, fn: (x0: number, x1: number) => void) {
  c.save();
  c.translate(W / 2 + cam.sx, H / 2 + cam.sy);
  c.rotate(cam.rot);
  c.scale(cam.zoom, cam.zoom);
  c.translate(-cam.cx * p, -cam.cy);
  fn(cam.cx * p - W / 2 / cam.zoom - 260, cam.cx * p + W / 2 / cam.zoom + 260);
  c.restore();
}

function text(c: Ctx, s: string, x: number, y: number, size: number, col: string, align: CanvasTextAlign = "center", weight = 800) {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillStyle = col;
  c.fillText(s, x, y);
}
function ell(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, stroke?: string, lw = 4, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = lw;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, lw = 4) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = lw;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
const OUT = "#2a1710";

// ───────────────────────── SKY (slowest layer) ─────────────────────────
export function drawSky(c: Ctx, t: number, cam: Cam) {
  const bands = ["#5fb8ee", "#86cdf4", "#aee0f8", "#d3f0fa", "#ffeec2"];
  const ys = [0, 0.22, 0.4, 0.55, 0.68, 1];
  for (let i = 0; i < bands.length; i++) {
    c.fillStyle = bands[i];
    c.fillRect(0, ys[i] * H, W, (ys[i + 1] - ys[i]) * H + 2);
  }
  // sun - the one declared light source (upper-left, warm afternoon)
  const sx = 175 - cam.cx * 0.01;
  const sy = 250;
  c.fillStyle = "rgba(255,244,170,0.35)";
  c.beginPath();
  c.arc(sx, sy, 190 + Math.sin(t * 1.3) * 4, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "rgba(255,238,140,0.55)";
  c.beginPath();
  c.arc(sx, sy, 130, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(sx, sy);
  c.rotate(t * 0.04);
  c.fillStyle = "rgba(255,246,190,0.45)";
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.beginPath();
    c.moveTo(150, -14);
    c.lineTo(290, 0);
    c.lineTo(150, 14);
    c.fill();
  }
  c.restore();
  ell(c, sx, sy, 78, 78, "#fff8c8");
  // clouds drift toward -x (wind direction), slow parallax
  for (let i = 0; i < 6; i++) {
    const sp = 9 + hash(i) * 10;
    const x = (((hash(i * 3.1) * 1700 - t * sp - cam.cx * 0.05) % 1700) + 1700) % 1700 - 300;
    const y = 120 + hash(i * 7.7) * 520;
    const s = 0.8 + hash(i * 2.2) * 0.9;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    ell(c, 0, 0, 120, 44, "#ffffff");
    ell(c, -50, -26, 62, 44, "#ffffff");
    ell(c, 30, -38, 70, 52, "#ffffff");
    c.save();
    c.beginPath();
    c.ellipse(0, 0, 120, 44, 0, 0, Math.PI * 2);
    c.clip();
    ell(c, 24, 34, 150, 40, "#d6eaf8");
    c.restore();
    c.restore();
  }
  // kite fighting the wind
  const kx = 780 - cam.cx * 0.03 + Math.sin(t * 0.7) * 40;
  const ky = 360 + Math.sin(t * 1.1) * 30;
  c.save();
  c.translate(kx, ky);
  c.rotate(-0.25 + Math.sin(t * 1.9) * 0.14);
  c.fillStyle = "#e8344e";
  c.strokeStyle = OUT;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(0, -48);
  c.lineTo(34, -4);
  c.lineTo(0, 62);
  c.lineTo(-34, -4);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#ffd23a";
  c.beginPath();
  c.moveTo(0, -48);
  c.lineTo(34, -4);
  c.lineTo(0, -4);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(0, 62);
  c.lineTo(-34, -4);
  c.lineTo(0, -4);
  c.closePath();
  c.fill();
  c.strokeStyle = "#fff";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 62);
  for (let i = 1; i <= 6; i++) c.lineTo(Math.sin(t * 4 + i * 1.2) * 9 * (i / 3) + 8 * i, 62 + i * 18);
  c.stroke();
  c.restore();
  // flock of far birds
  for (let i = 0; i < 5; i++) {
    const bx = (((1200 - t * 55 + i * 46 - cam.cx * 0.04) % 1500) + 1500) % 1500 - 200;
    const by = 480 + Math.sin(i * 1.7 + t * 0.9) * 22 + i * 12;
    const fl = Math.sin(t * 9 + i * 1.3) * 9;
    c.strokeStyle = "#3b3550";
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(bx - 16, by - fl);
    c.quadraticCurveTo(bx - 6, by - 6, bx, by);
    c.quadraticCurveTo(bx + 6, by - 6, bx + 16, by - fl);
    c.stroke();
  }
}

// ───────────────────────── FAR SKYLINE ─────────────────────────
export function drawFar(c: Ctx, t: number, cam: Cam) {
  withLayer(c, cam, 0.22, (x0, x1) => {
    const tw = 150;
    for (let k = Math.floor(x0 / tw); k <= Math.ceil(x1 / tw); k++) {
      const h = 260 + hash(k * 1.7) * 360;
      const col = mix("#a9b4e2", "#cbbfe6", hash(k * 4.1));
      const x = k * tw;
      c.fillStyle = col;
      c.fillRect(x, 1300 - h, tw - 6, h + 60);
      c.fillStyle = mix(col, "#7b82b8", 0.5);
      c.fillRect(x + tw - 30, 1300 - h, 24, h + 60);
      c.fillStyle = mix(col, "#ffffff", 0.45);
      for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) if (hash(k * 9 + r * 3 + q) > 0.4) c.fillRect(x + 20 + q * 36, 1300 - h + 30 + r * 46, 20, 24);
      if (k % 7 === 0) {
        ell(c, x + 70, 1300 - h - 8, 46, 40, mix(col, "#ffffff", 0.25));
        c.fillRect(x + 66, 1300 - h - 80, 8, 40);
      }
    }
  });
}

// ───────────────────────── MID BUILDINGS + TREES ─────────────────────────
const FACADES = ["#f4b98a", "#9ed6b4", "#f2d06b", "#f0a0b4", "#9cc4ee", "#e8a77a"];
const SIGNS = ["আল-আমিন স্টোর", "রহমানিয়া ফার্মেসি", "নিউ তাজ হোটেল", "সততা মুদি", "বিসমিল্লাহ টেলার্স", "মা ক্লথ স্টোর"];
export function drawMid(c: Ctx, t: number, cam: Cam) {
  const wi = wind(t);
  withLayer(c, cam, 0.5, (x0, x1) => {
    const tw = 330;
    for (let k = Math.floor(x0 / tw); k <= Math.ceil(x1 / tw); k++) {
      const x = k * tw;
      const top = 1280 - (620 + hash(k * 2.3) * 260);
      const col = FACADES[Math.floor(hash(k * 5.1) * FACADES.length)];
      c.fillStyle = col;
      c.fillRect(x, top, tw - 8, 1300 - top);
      c.fillStyle = mix(col, "#7a4a3a", 0.28); // cel shadow strip on the side facing away from the sun
      c.fillRect(x + tw - 48, top, 40, 1300 - top);
      c.fillStyle = mix(col, "#ffffff", 0.3);
      c.fillRect(x, top - 22, tw - 8, 22);
      c.fillStyle = mix(col, "#7a4a3a", 0.35);
      c.fillRect(x, top, tw - 8, 8);
      // water tank / antenna with flag
      if (hash(k * 8.3) > 0.5) {
        rrect(c, x + 40, top - 92, 70, 70, 14, "#5d6aa0", OUT, 4);
        c.fillStyle = "#3d4778";
        c.fillRect(x + 90, top - 92, 20, 70);
      } else {
        c.strokeStyle = "#444";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x + 220, top - 22);
        c.lineTo(x + 220, top - 150);
        c.stroke();
        c.fillStyle = "#e8344e";
        c.beginPath();
        c.moveTo(x + 220, top - 150);
        const f = 50 + wi * 20;
        c.lineTo(x + 220 - f, top - 138 + Math.sin(t * 8 + k) * 5);
        c.lineTo(x + 220 - f * 0.9, top - 118 + Math.sin(t * 8 + k + 1) * 4);
        c.lineTo(x + 220, top - 122);
        c.fill();
      }
      // windows 2 x n
      const rows = Math.floor((1090 - top) / 150);
      for (let r = 0; r < rows; r++) {
        for (let q = 0; q < 2; q++) {
          const wx = x + 36 + q * 140;
          const wy = top + 50 + r * 150;
          rrect(c, wx, wy, 90, 100, 6, "#fff", OUT, 4);
          const lit = hash(k * 13 + r * 5 + q) > 0.7;
          c.fillStyle = lit ? "#ffe9a0" : "#78bcdc";
          c.fillRect(wx + 8, wy + 8, 74, 84);
          c.fillStyle = "rgba(255,255,255,0.45)";
          c.beginPath();
          c.moveTo(wx + 14, wy + 86);
          c.lineTo(wx + 40, wy + 12);
          c.lineTo(wx + 56, wy + 12);
          c.lineTo(wx + 30, wy + 86);
          c.fill();
          // shutters swing slowly
          const open = hash(k * 3 + r + q * 7) > 0.35 ? 1 : 0;
          const ang = open ? 0.55 + 0.45 * Math.sin(t * (0.5 + hash(k + r) * 0.4) + k * 2 + r) : 1;
          const sw = 34 * (0.15 + 0.85 * Math.abs(ang));
          c.fillStyle = "#3f8f5a";
          c.fillRect(wx - sw, wy, sw, 100);
          c.fillRect(wx + 90, wy, sw, 100);
          c.strokeStyle = OUT;
          c.lineWidth = 3;
          c.strokeRect(wx - sw, wy, sw, 100);
          c.strokeRect(wx + 90, wy, sw, 100);
        }
        // balcony with laundry blowing downwind
        if (hash(k * 17 + r) > 0.55) {
          const by = top + 50 + r * 150 + 108;
          c.fillStyle = "#5a4a4a";
          c.fillRect(x + 24, by, 250, 8);
          c.strokeStyle = "#444";
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(x + 30, by - 40);
          c.lineTo(x + 270, by - 40);
          c.stroke();
          for (let i = 0; i < 4; i++) {
            const cx2 = x + 60 + i * 58;
            const sway = -wi * 14 + Math.sin(t * 4 + i + k) * 6 * wi;
            c.fillStyle = ["#fff", "#ff7aa8", "#ffd23a", "#69b7ff"][(i + k + 40) % 4];
            c.beginPath();
            c.moveTo(cx2, by - 40);
            c.lineTo(cx2 + 34, by - 40);
            c.lineTo(cx2 + 30 + sway, by + 6);
            c.lineTo(cx2 - 2 + sway * 0.8, by + 4);
            c.closePath();
            c.fill();
            c.strokeStyle = OUT;
            c.lineWidth = 2.5;
            c.stroke();
          }
        }
      }
      // AC fan spinning
      if (hash(k * 21.3) > 0.4) {
        const ax = x + 232;
        const ay = top + 160;
        rrect(c, ax, ay, 62, 62, 8, "#e9edf2", OUT, 3);
        ell(c, ax + 31, ay + 31, 22, 22, "#9aa4b2", OUT, 2);
        c.save();
        c.translate(ax + 31, ay + 31);
        c.rotate(t * 14 + k);
        c.fillStyle = "#5a6577";
        for (let i = 0; i < 3; i++) {
          c.rotate((Math.PI * 2) / 3);
          c.beginPath();
          c.ellipse(10, 0, 11, 4, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
      // ground floor shop sign
      const sg = SIGNS[Math.floor(hash(k * 6.1) * SIGNS.length)];
      rrect(c, x + 16, 1118, 290, 56, 8, mix(col, "#2a2a60", 0.65), OUT, 4);
      text(c, sg, x + 161, 1148, 30, "#fff4c2");
      c.fillStyle = "#8f98a6";
      c.fillRect(x + 20, 1180, 280, 120);
      c.strokeStyle = "#6c7480";
      c.lineWidth = 4;
      for (let y = 1190; y < 1300; y += 16) {
        c.beginPath();
        c.moveTo(x + 20, y);
        c.lineTo(x + 300, y);
        c.stroke();
      }
    }
  });
  // trees (slightly closer than buildings)
  withLayer(c, cam, 0.62, (x0, x1) => {
    const tw = 760;
    for (let k = Math.floor(x0 / tw); k <= Math.ceil(x1 / tw); k++) {
      const x = k * tw + 300 + hash(k * 3.3) * 200;
      const gust = wi * 28 + Math.sin(t * 1.7 + k) * 6;
      c.fillStyle = "#6b4426";
      c.beginPath();
      c.moveTo(x - 26, 1300);
      c.quadraticCurveTo(x - 20, 1010, x - 10 - gust * 0.1, 880);
      c.lineTo(x + 18 - gust * 0.1, 880);
      c.quadraticCurveTo(x + 24, 1010, x + 30, 1300);
      c.fill();
      c.fillStyle = "#4a2e18";
      c.beginPath();
      c.moveTo(x + 10, 1300);
      c.quadraticCurveTo(x + 14, 1010, x + 14 - gust * 0.1, 880);
      c.lineTo(x + 18 - gust * 0.1, 880);
      c.quadraticCurveTo(x + 24, 1010, x + 30, 1300);
      c.fill();
      const blobs = [[0, 0, 150], [-120, 40, 110], [120, 30, 120], [-60, -90, 100], [70, -100, 105], [0, 70, 120]];
      blobs.forEach((b, i) => {
        const sway = -gust * (1 - (b[1] + 100) / 260) * 0.9 + Math.sin(t * 2.4 + i + k) * 4 * wi;
        const bx = x + b[0] + sway;
        const by = 770 + b[1];
        ell(c, bx, by, b[2], b[2] * 0.82, "#3f9a4a");
        c.save();
        c.beginPath();
        c.ellipse(bx, by, b[2], b[2] * 0.82, 0, 0, Math.PI * 2);
        c.clip();
        ell(c, bx + 34, by + 40, b[2] * 1.05, b[2] * 0.8, "#2f7a3c");
        c.restore();
        // krishnachura flowers
        for (let q = 0; q < 6; q++) {
          const fa = hash(k * 31 + i * 7 + q) * Math.PI * 2;
          const fr = hash(k * 13 + i * 3 + q) * b[2] * 0.75;
          ell(c, bx + Math.cos(fa) * fr, by + Math.sin(fa) * fr * 0.8, 9, 7, "#ee4a35");
        }
      });
      // leaves tumbling down-wind
      for (let i = 0; i < 4; i++) {
        const per = 6 + hash(k + i) * 4;
        const ph = ((t + hash(k * 9 + i) * per) % per) / per;
        const lx = x + 40 - ph * 260 * (0.5 + wi) + Math.sin(ph * 14 + i) * 24;
        const ly = 860 + ph * 440;
        c.save();
        c.translate(lx, ly);
        c.rotate(ph * 12 + i);
        ell(c, 0, 0, 12, 5, "#5bbf4a", OUT, 2);
        c.restore();
      }
    }
  });
}

// ───────────────────────── WIRES + CROWS ─────────────────────────
export function drawWires(c: Ctx, t: number, cam: Cam) {
  const wi = wind(t);
  withLayer(c, cam, 0.7, (x0, x1) => {
    const span = 560;
    for (let k = Math.floor(x0 / span) - 1; k <= Math.ceil(x1 / span); k++) {
      const px = k * span;
      c.fillStyle = "#4b4658";
      c.fillRect(px - 10, 430, 20, 880);
      c.fillStyle = "#37323f";
      c.fillRect(px + 2, 430, 8, 880);
      c.fillStyle = "#4b4658";
      c.fillRect(px - 70, 470, 140, 14);
      for (let w = 0; w < 3; w++) {
        const sag = 46 + w * 8 + Math.sin(t * 1.6 + k + w) * 3 * wi;
        c.strokeStyle = "#2a2630";
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(px - 60 + w * 60, 478);
        c.quadraticCurveTo(px + span / 2 - 60 + w * 60, 478 + sag * 2, px + span - 60 + w * 60, 478);
        c.stroke();
      }
    }
    // crows sitting on the wire - startle and scatter at the first shout
    const sit = [1010, 1062, 1190, 1246];
    sit.forEach((bx, i) => {
      const y0 = 506 + Math.sin(bx * 0.011) * 4;
      if (t < EV.slam1 - 0.12 + i * 0.05) {
        crow(c, bx, y0, 0, t, i, 1, 0);
      } else {
        const u = t - (EV.slam1 - 0.12 + i * 0.05);
        const vx = -(220 + i * 55);
        const vy = -330 - i * 40;
        const x = bx + vx * u * 0.9;
        const y = y0 + vy * u * 0.9 + 110 * u * u * 0.2 - (u > 1 ? (u - 1) * 40 : 0);
        crow(c, x, y, 1, t, i, vx < 0 ? 1 : -1, u);
      }
    });
  });
}
function crow(c: Ctx, x: number, y: number, flying: number, t: number, i: number, dir: number, u: number) {
  c.save();
  c.translate(x, y);
  c.scale(-dir, 1); // beak toward travel direction (-x)
  const peck = flying ? 0 : Math.max(0, Math.sin(t * 1.2 + i * 2.2) - 0.7) * 16;
  const blink = (t + i * 1.3) % 3.1 < 0.12;
  const body = flying ? 0.2 : 0;
  c.fillStyle = "#26232e";
  c.strokeStyle = OUT;
  c.lineWidth = 3.5;
  c.save();
  c.rotate(-body);
  c.beginPath();
  c.ellipse(0, -20, 26, 16, -0.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // tail
  c.beginPath();
  c.moveTo(-18, -18);
  c.lineTo(-50, -10 + (flying ? Math.sin(t * 14) * 3 : 0));
  c.lineTo(-44, -26);
  c.closePath();
  c.fill();
  c.stroke();
  // head
  ell(c, 24, -36 + peck, 13, 12, "#26232e", OUT, 3.5);
  c.fillStyle = "#e9a92c";
  c.beginPath();
  c.moveTo(34, -39 + peck);
  c.lineTo(52, -33 + peck + (flying && u < 1.2 ? 4 : 0));
  c.lineTo(34, -31 + peck);
  c.fill();
  c.stroke();
  if (!blink) ell(c, 27, -39 + peck, 3, 3, "#fff");
  if (flying) {
    const fl = Math.sin(t * 16 + i);
    c.beginPath();
    c.moveTo(-4, -26);
    c.quadraticCurveTo(-8, -26 - 46 * fl, -40, -34 - 40 * fl);
    c.quadraticCurveTo(-16, -22, 8, -22);
    c.fill();
    c.stroke();
  } else {
    c.beginPath();
    c.ellipse(-4, -18, 16, 8, -0.15, 0, Math.PI * 2);
    c.fillStyle = "#3a3646";
    c.fill();
  }
  c.restore();
  if (!flying) {
    c.strokeStyle = "#e9a92c";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-4, -6);
    c.lineTo(-4, 0);
    c.moveTo(8, -6);
    c.lineTo(8, 0);
    c.stroke();
  }
  c.restore();
}

// ───────────────────────── RICKSHAW / TRAFFIC ─────────────────────────
function wheel(c: Ctx, x: number, y: number, r: number, ang: number) {
  ell(c, x, y, r, r, "#2b2b33", OUT, 3);
  ell(c, x, y, r - 8, r - 8, "#d8d8e0", "#555", 2);
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.strokeStyle = "#7a7a88";
  c.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(r - 10, 0);
    c.stroke();
  }
  c.restore();
  ell(c, x, y, 6, 6, "#444");
}
function rickshaw(c: Ctx, x: number, gy: number, dir: number, t: number, dist: number, pal: number, bell: number, face: Face) {
  const wr = 58;
  const ang = dist / wr;
  c.save();
  c.translate(x, gy);
  c.scale(dir, 1);
  const cols = [["#e8344e", "#ffd23a"], ["#2f9be0", "#ff9ad0"], ["#3aa860", "#ffd23a"]][pal % 3];
  // rear carriage + hood
  c.fillStyle = "#2a2a33";
  c.fillRect(-150, -58, 130, 8);
  rrect(c, -170, -150, 150, 80, 12, cols[0], OUT, 4);
  c.fillStyle = mix(cols[0], "#000", 0.22);
  c.fillRect(-80, -148, 54, 76);
  c.fillStyle = cols[1];
  c.beginPath();
  c.moveTo(-182, -150);
  c.quadraticCurveTo(-95, -265, -8, -150);
  c.closePath();
  c.fill();
  c.strokeStyle = OUT;
  c.lineWidth = 4;
  c.stroke();
  c.strokeStyle = cols[0];
  c.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(-170 + i * 40, -155);
    c.quadraticCurveTo(-150 + i * 35, -225, -95 + (i - 1.5) * 8, -222);
    c.stroke();
  }
  wheel(c, -100, -wr, wr - 4, ang);
  // frame
  c.strokeStyle = "#2a2a33";
  c.lineWidth = 8;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-20, -90);
  c.lineTo(60, -70);
  c.lineTo(120, -wr);
  c.moveTo(60, -70);
  c.lineTo(60, -wr);
  c.moveTo(60, -70);
  c.lineTo(48, -170);
  c.moveTo(110, -wr);
  c.lineTo(100, -130);
  c.lineTo(80, -140);
  c.stroke();
  wheel(c, 120, -wr, wr, ang);
  // saddle
  c.fillStyle = "#222";
  c.beginPath();
  c.ellipse(40, -168, 26, 8, 0, 0, Math.PI * 2);
  c.fill();
  // puller (real jointed rig, pedalling)
  const pedA = dist / 22;
  const crank = [58, -58];
  const s = 0.62;
  const px = (v: number) => v / s;
  const loco = idleLoco(t, 1, "side", 1);
  const ped = (a: number) => ({ x: px(crank[0] + Math.cos(a) * 24 - 40) + 14, y: -(px(-crank[1] + Math.sin(a) * 24) + 8) });
  const fa = ped(pedA);
  const fb = ped(pedA + Math.PI);
  const hasHand = mkHand({ x: 120, y: 120, curl: 0.8, eb: 1 });
  const pose: Pose = {
    ...basePose(40, 0, 1, "side", loco),
    h: 288,
    lean: 0.32,
    fL: { x: fa.x, y: fa.y, a: -0.1 },
    fR: { x: fb.x, y: fb.y, a: -0.1 },
    hL: hasHand,
    hR: hasHand,
  };
  const sec: Sec = { tuft: -0.3, bag: 0, scarf: 0, hem: 0, wind: 0 };
  drawCharacter(c, PULLER, pose, face, { pass: "body", time: t, blink: blinkAt(t, 41 + pal), sec, scale: s });
  c.strokeStyle = "#2a2a33";
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(80, -140);
  c.lineTo(112, -150);
  c.stroke();
  // pedals
  c.fillStyle = "#555";
  for (const a of [pedA, pedA + Math.PI]) {
    c.fillRect(crank[0] + Math.cos(a) * 24 - 10, crank[1] + Math.sin(a) * 24 - 3, 20, 6);
  }
  // bell spark
  if (bell > 0) {
    c.strokeStyle = "#ffd23a";
    c.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(100 + i * 12, -170 - i * 8);
      c.lineTo(118 + i * 14, -184 - i * 10);
      c.stroke();
    }
  }
  c.restore();
}
function cng(c: Ctx, x: number, gy: number, dir: number, t: number, dist: number) {
  c.save();
  c.translate(x, gy);
  c.scale(dir, 1);
  const bump = Math.sin(t * 22) * 1.2;
  c.translate(0, bump);
  c.fillStyle = "#2f9a52";
  c.strokeStyle = OUT;
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-150, -50);
  c.lineTo(-150, -190);
  c.quadraticCurveTo(-60, -260, 40, -230);
  c.lineTo(110, -140);
  c.lineTo(150, -90);
  c.lineTo(150, -50);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = mix("#2f9a52", "#000", 0.25);
  c.fillRect(-150, -90, 300, 18);
  c.fillStyle = "#7fc9e6";
  c.beginPath();
  c.moveTo(-130, -200);
  c.quadraticCurveTo(-60, -240, 10, -225);
  c.lineTo(80, -140);
  c.lineTo(-130, -140);
  c.closePath();
  c.fill();
  c.stroke();
  // driver
  ell(c, 20, -170, 18, 20, "#c98f62", OUT, 3);
  c.fillStyle = "#222";
  c.fillRect(0, -190, 38, 10);
  c.fillStyle = "#ffe58a";
  ell(c, 142, -92, 10, 12, "#fff3a0", OUT, 3);
  wheel(c, -90, -36, 38, dist / 38);
  wheel(c, 100, -36, 38, dist / 38);
  // exhaust puff (rises, drifts downwind = -x in world => +x after flip handled below)
  for (let i = 0; i < 3; i++) {
    const ph = (t * 1.4 + i / 3) % 1;
    c.globalAlpha = (1 - ph) * 0.5;
    ell(c, -160 - ph * 30, -50 - ph * 70, 8 + ph * 16, 8 + ph * 16, "#ddd");
  }
  c.globalAlpha = 1;
  c.restore();
}

interface Veh {
  kind: "rick" | "cng";
  x0: number;
  v: number;
  pal: number;
}
const VEHS: Veh[] = [
  { kind: "rick", x0: 400, v: 150, pal: 0 },
  { kind: "cng", x0: 1900, v: -230, pal: 0 },
  { kind: "rick", x0: 2600, v: -120, pal: 1 },
  { kind: "rick", x0: 1300, v: 175, pal: 2 },
];
const WRAP = 3400;
function vehPos(v: Veh, t: number) {
  const raw = v.x0 + v.v * t;
  return ((raw % WRAP) + WRAP) % WRAP - 600;
}

// ───────────────────────── EXTRAS (crowd with real walk cycles) ─────────────────────────
interface Extra {
  d: CharDef;
  x0: number;
  v: number;
  gait: Gait;
  react: number;
  hold: number;
  scale: number;
  kind: string;
}
const EXTRAS: Extra[] = [
  { d: UNCLE, x0: 1500, v: -72, gait: WALK, react: 22.5, hold: 3.5, scale: 0.62, kind: "puzzled" },
  { d: GIRL, x0: 300, v: 68, gait: WALK, react: 22.5, hold: 4, scale: 0.6, kind: "gasp" },
  { d: AUNTY, x0: 2500, v: -60, gait: SLOW, react: 22.55, hold: 4.2, scale: 0.62, kind: "gasp" },
  { d: RUNNER, x0: -300, v: 560, gait: RUN, react: 999, hold: 0, scale: 0.62, kind: "fear" },
];
const extraPaths = new Map<number, Path>();
function extraX(i: number, t: number) {
  const e = EXTRAS[i];
  let p = extraPaths.get(i);
  if (!p) {
    const gate = (tt: number) => {
      if (tt < e.react - 0.2) return 1;
      if (tt < e.react + 0.35) return 1 - sstep((tt - (e.react - 0.2)) / 0.55);
      if (tt < e.react + e.hold) return 0;
      return sstep((tt - (e.react + e.hold)) / 0.6);
    };
    const t0 = i === 3 ? 12.4 : 0;
    p = new Path((tt) => (i === 3 ? (tt < t0 ? 0 : e.v) : e.v * gate(tt)), e.x0, 60);
    extraPaths.set(i, p);
  }
  return { x: p.at(t), gate: i === 3 ? 1 : Math.abs(p.vel(t) / e.v) };
}

export function drawExtras(c: Ctx, t: number, cam: Cam, wi: number) {
  withLayer(c, cam, 0.9, () => {
    const gy = 1296;
    const items = EXTRAS.map((e, i) => {
      const { x, gate } = extraX(i, t);
      const dirF = e.v < 0 ? -1 : 1;
      const dist = Math.abs(x - e.x0);
      const ph = (dist * e.gait.duty) / (2 * e.gait.S * e.d.legScale);
      const walk = gaitPose(ph, e.gait, e.d.legScale, t + i);
      const idle = idleLoco(t + i, e.d.legScale, "side", i + 2);
      const loco = blendLoco(idle, walk, clamp(gate * 1.3));
      // reaction: gawk (turn head to stall, hand to mouth / facepalm), then 'laugh' at punchline
      const inReact = t > e.react && t < e.react + e.hold + 0.5;
      const late = t > EV.punch + 0.05 && i < 3;
      let f: Face = ex("neutral", 1, { yaw: 0.5, smile: 0.2 });
      let hand = loco.hL;
      if (inReact) {
        const k = sstep((t - e.react) / 0.25);
        f = ex(e.kind, 0.9 * k, { yaw: lerp(0.5, 0.05, k), lookX: -dirF * 0.3 });
        const tgt = mkHand({ x: 52, y: -64, curl: 0.3, spread: 0.5 });
        hand = { ...loco.hL, x: lerp(loco.hL.x, tgt.x, k), y: lerp(loco.hL.y, tgt.y, k), spread: 0.4 * k };
      } else if (late) {
        const k = sstep((t - EV.punch) / 0.3);
        f = ex(i === 1 ? "laugh" : "gasp", k, { yaw: 0.1 });
        hand = { ...loco.hL, x: lerp(loco.hL.x, 50, k), y: lerp(loco.hL.y, -60, k) };
      } else if (e.gait === RUN) {
        f = ex("fear", 0.35, { yaw: 0.6, mOpen: 0.45 });
      }
      const pose = basePose(x + (idle.dx * (1 - gate)), gy, dirF, "side", { ...loco, hL: hand });
      const sec: Sec = { tuft: -0.15 * gate, bag: -dirF * gate * 0.15, scarf: 0, hem: -dirF * gate * 0.3, wind: wi };
      return { e, pose, f, sec, i };
    });
    castShadows(c, 0.26, "#2a1840", (s) => items.forEach((it) => drawCharacter(s, it.e.d, it.pose, it.f, { pass: "shadow", time: t, blink: 0, sec: it.sec, scale: it.e.scale })));
    items.forEach((it) => {
      drawContactShadows(c, it.e.d, it.pose, it.e.scale);
      drawCharacter(c, it.e.d, it.pose, it.f, { pass: "body", time: t, blink: blinkAt(t, 9.1 + it.i * 4.3), sec: it.sec, scale: it.e.scale });
    });
  });
}

// ───────────────────────── ROAD LAYER ─────────────────────────
export function drawRoad(c: Ctx, t: number, cam: Cam) {
  withLayer(c, cam, 0.8, (x0, x1) => {
    // road
    c.fillStyle = "#6a6c80";
    c.fillRect(x0, 1196, x1 - x0, 112);
    c.fillStyle = "#585a6c";
    c.fillRect(x0, 1270, x1 - x0, 38);
    c.fillStyle = "#e9e3c6";
    c.fillRect(x0, 1188, x1 - x0, 10);
    c.fillStyle = "#f5e9a6";
    for (let x = Math.floor(x0 / 120) * 120; x < x1; x += 120) c.fillRect(x, 1246, 64, 8);
    // far pavement strip
    c.fillStyle = "#cdbb94";
    c.fillRect(x0, 1306, x1 - x0, 16);
    // heat shimmer on asphalt
    c.strokeStyle = "rgba(255,255,255,0.18)";
    c.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const sx = Math.floor(x0 / 300) * 300 + i * 300 + 90;
      c.beginPath();
      for (let k = 0; k <= 8; k++) c.lineTo(sx + k * 26, 1214 + Math.sin(t * 3 + k * 0.8 + i) * 3);
      c.stroke();
    }
    VEHS.forEach((v, i) => {
      const x = vehPos(v, t);
      if (x < x0 - 400 || x > x1 + 400) return;
      const dir = v.v > 0 ? 1 : -1;
      const dist = Math.abs(v.v) * t;
      const gy = v.kind === "rick" ? 1292 : 1296;
      const bell = v.kind === "rick" && Math.sin(t * 0.9 + i * 2) > 0.93 ? 1 : 0;
      if (v.kind === "rick") {
        const face = ex(t > EV.slam1 && t < EV.slam1 + 3 ? "gasp" : "neutral", 0.8, { yaw: 0.6 });
        rickshaw(c, x, gy, dir, t, dist, v.pal, bell, face);
      } else cng(c, x, gy, dir, t, dist);
    });
  });
}
export function rickshawBellAt(t: number) {
  const out: number[] = [];
  for (let i = 0; i < VEHS.length; i++) if (VEHS[i].kind === "rick" && Math.sin(t * 0.9 + i * 2) > 0.93) out.push(i);
  return out;
}

// ───────────────────────── GROUND ─────────────────────────
export function drawGround(c: Ctx, t: number, cam: Cam) {
  withLayer(c, cam, 1, (x0, x1) => {
    c.fillStyle = "#e0cfa8";
    c.fillRect(x0, 1322, x1 - x0, 700);
    c.fillStyle = "#c9b48a"; // curb
    c.fillRect(x0, 1322, x1 - x0, 24);
    c.fillStyle = "#b29c72";
    c.fillRect(x0, 1346, x1 - x0, 6);
    // pavers
    c.strokeStyle = "#c2ad82";
    c.lineWidth = 4;
    for (let r = 0; r < 6; r++) {
      const y = 1352 + r * r * 8 + r * 34;
      c.beginPath();
      c.moveTo(x0, y);
      c.lineTo(x1, y);
      c.stroke();
      const step = 130 + r * 26;
      for (let x = Math.floor(x0 / step) * step + (r % 2) * step * 0.5; x < x1; x += step) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - r * 6, y + 34 + r * 12);
        c.stroke();
      }
    }
    // sunlit patch + awning shadows (shadows fall away from the sun = +x)
    for (const sx of [STALL1.x0, STALL2.x0]) {
      c.fillStyle = "rgba(90,60,110,0.2)";
      c.beginPath();
      c.moveTo(sx - 20, 1356);
      c.lineTo(sx + 560, 1356);
      c.lineTo(sx + 760, 1520);
      c.lineTo(sx + 160, 1520);
      c.closePath();
      c.fill();
    }
  });
}

// ───────────────────────── STALLS ─────────────────────────
export interface Stall {
  x0: number;
  x1: number;
  c1: string;
  c2: string;
  wood: string;
  kind: 1 | 2;
  sign: string;
}
export const STALL1: Stall = { x0: 820, x1: 1320, c1: "#2f9a52", c2: "#ffffff", wood: "#b9763e", kind: 1, sign: "তাজা ডিম" };
export const STALL2: Stall = { x0: 1790, x1: 2310, c1: "#d9433a", c2: "#fff4d8", wood: "#4a74b8", kind: 2, sign: "খাঁটি ডিম" };

export function wobbleAfter(t: number, extraTimes: number[] = []) {
  return impact(t, [...SLAMS, ...extraTimes], 4.5, 48);
}

export function drawStallBack(c: Ctx, t: number, cam: Cam, st: Stall) {
  const wi = wind(t);
  withLayer(c, cam, 1, () => {
    const w = st.x1 - st.x0;
    // back wall
    c.fillStyle = "#f3e5c3";
    c.fillRect(st.x0 + 10, G - 760, w - 20, 760);
    c.fillStyle = "#d9c79c"; // wall shade away from sun
    c.fillRect(st.x1 - 60, G - 760, 50, 760);
    // roll-up shutter (half open, frames the room)
    c.fillStyle = "#9aa3b4";
    c.fillRect(st.x0 + 10, G - 760, w - 20, 62);
    c.strokeStyle = "#7c8598";
    c.lineWidth = 3;
    for (let y = G - 756; y < G - 698; y += 12) {
      c.beginPath();
      c.moveTo(st.x0 + 10, y);
      c.lineTo(st.x1 - 10, y);
      c.stroke();
    }
    // shelves with egg trays
    for (const sy of [G - 600, G - 470]) {
      c.fillStyle = "#8a5a32";
      c.fillRect(st.x0 + 30, sy, w - 60, 14);
      c.fillStyle = "#5e3c20";
      c.fillRect(st.x0 + 30, sy + 10, w - 60, 4);
      for (let i = 0; i < 6; i++) {
        const tx = st.x0 + 44 + i * ((w - 100) / 6);
        c.fillStyle = "#b9b6ae";
        c.fillRect(tx, sy - 34, 62, 34);
        c.strokeStyle = OUT;
        c.lineWidth = 2.5;
        c.strokeRect(tx, sy - 34, 62, 34);
        for (let q = 0; q < 3; q++) ell(c, tx + 12 + q * 19, sy - 40, 9, 11, i % 2 ? "#fff6e6" : "#e9c79a", OUT, 2);
      }
    }
    // clock (ticking)
    const clx = st.kind === 1 ? st.x1 - 100 : st.x0 + 100;
    const cly = G - 690;
    ell(c, clx, cly, 34, 34, "#fffdf3", OUT, 4);
    c.strokeStyle = OUT;
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(clx, cly);
    c.lineTo(clx + Math.cos(t * 0.01) * 18, cly + Math.sin(t * 0.01) * 18 - 8);
    c.stroke();
    c.beginPath();
    c.moveTo(clx, cly);
    const sa = Math.floor(t) * (Math.PI / 30) + Math.pow(t % 1, 6) * (Math.PI / 30);
    c.lineTo(clx + Math.sin(sa) * 26, cly - Math.cos(sa) * 26);
    c.stroke();
    // calendar swings
    const ca = st.kind === 1 ? st.x0 + 80 : st.x1 - 90;
    c.save();
    c.translate(ca, G - 720);
    c.rotate(Math.sin(t * 1.5) * 0.03 * (0.3 + wi) + wobbleAfter(t) * 0.04);
    rrect(c, -26, 0, 52, 72, 4, "#fff", OUT, 3);
    c.fillStyle = "#e8344e";
    c.fillRect(-26, 0, 52, 20);
    text(c, "৩০", 0, 46, 28, "#2a1710");
    c.restore();
    // oscillating table fan on a shelf box
    const fx = st.kind === 1 ? st.x1 - 120 : st.x0 + 140;
    const fy = G - 614;
    rrect(c, fx - 24, fy - 6, 48, 10, 3, "#444");
    const osc = Math.sin(t * 0.8) * 0.5;
    c.save();
    c.translate(fx, fy - 40);
    c.fillStyle = "#cfd5e0";
    c.strokeStyle = OUT;
    c.lineWidth = 3;
    c.fillRect(-5, 10, 10, 36);
    c.scale(0.7 + 0.3 * Math.cos(osc), 1);
    ell(c, 0, 0, 34, 34, "rgba(200,230,255,0.4)", "#555", 3);
    c.rotate(t * 18);
    c.fillStyle = "#3a6ea8";
    for (let i = 0; i < 3; i++) {
      c.rotate((Math.PI * 2) / 3);
      c.beginPath();
      c.ellipse(15, 0, 17, 7, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    // hanging bulb swings from its cord
    const bx = (st.x0 + st.x1) / 2;
    const swing = Math.sin(t * 1.7 + st.kind) * 0.05 * (0.4 + wi) + wobbleAfter(t) * 0.06;
    c.save();
    c.translate(bx, G - 880);
    c.rotate(swing);
    c.strokeStyle = "#222";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 92);
    c.stroke();
    const flick = hash(Math.floor(t * 12) + st.kind) > 0.93 ? 0.45 : 1;
    c.fillStyle = `rgba(255,236,150,${0.28 * flick})`;
    c.beginPath();
    c.moveTo(-18, 100);
    c.lineTo(18, 100);
    c.lineTo(100, 560);
    c.lineTo(-100, 560);
    c.closePath();
    c.fill();
    ell(c, 0, 108, 16, 20, `rgba(255,${Math.round(220 * flick + 20)},120,1)`, OUT, 3);
    c.restore();
    // poles
    c.fillStyle = "#6b4426";
    c.fillRect(st.x0 - 8, G - 900, 18, 900);
    c.fillRect(st.x1 - 10, G - 900, 18, 900);
    c.fillStyle = "#4a2e18";
    c.fillRect(st.x0 + 2, G - 900, 8, 900);
    c.fillRect(st.x1 + 0, G - 900, 8, 900);
    // awning, scalloped edge flaps in the wind
    const ay = G - 880;
    c.fillStyle = st.c1;
    c.beginPath();
    c.moveTo(st.x0 - 40, ay);
    c.lineTo(st.x1 + 40, ay);
    c.lineTo(st.x1 + 70, ay - 110);
    c.lineTo(st.x0 + 10, ay - 110);
    c.closePath();
    c.fill();
    c.strokeStyle = OUT;
    c.lineWidth = 5;
    c.stroke();
    const n = 9;
    const sw = (st.x1 - st.x0 + 80) / n;
    for (let i = 0; i < n; i++) {
      const ox = st.x0 - 40 + i * sw;
      const col = i % 2 ? st.c2 : st.c1;
      const flap = Math.sin(t * 5 + i * 0.9) * 5 * wi - wi * 6;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(ox, ay);
      c.lineTo(ox + sw, ay);
      c.quadraticCurveTo(ox + sw + flap * 0.6, ay + 44, ox + sw / 2 + flap, ay + 46);
      c.quadraticCurveTo(ox + flap * 0.4, ay + 44, ox, ay);
      c.fill();
      c.stroke();
      c.fillStyle = col;
      c.fillRect(ox + 0, ay - 108 + (ox < 0 ? 0 : 0), 0, 0);
    }
    // top stripes
    for (let i = 0; i < n; i += 2) {
      c.fillStyle = st.c2;
      c.beginPath();
      c.moveTo(st.x0 - 40 + i * sw, ay);
      c.lineTo(st.x0 - 40 + (i + 1) * sw, ay);
      c.lineTo(st.x0 + 10 + (i + 1) * sw * 0.93, ay - 108);
      c.lineTo(st.x0 + 10 + i * sw * 0.93, ay - 108);
      c.closePath();
      c.fill();
    }
    c.fillStyle = "rgba(60,30,60,0.22)";
    c.fillRect(st.x1 + 20, ay - 108, 50, 108);
    // sign board
    rrect(c, bx - 120, ay - 100, 240, 60, 10, "#fff7dc", OUT, 4);
    text(c, st.sign, bx, ay - 69, 40, st.kind === 1 ? "#1f6a3a" : "#a8261f");
    if (st.kind === 2) {
      // radio with sound notes
      rrect(c, st.x0 + 40, G - 640, 70, 44, 8, "#2d2d38", OUT, 3);
      ell(c, st.x0 + 62, G - 618, 13, 13, "#8a8a9a", OUT, 2);
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.8 + i / 3) % 1;
        c.globalAlpha = 1 - ph;
        text(c, "♪", st.x0 + 90 + Math.sin(ph * 8 + i) * 12 - wi * 20 * ph, G - 650 - ph * 90, 28, "#e8344e");
        c.globalAlpha = 1;
      }
    }
  });
}

function egg(c: Ctx, x: number, y: number, s = 1, col = "#fff6e6") {
  ell(c, x, y, 13 * s, 16 * s, col, OUT, 3);
  c.fillStyle = "rgba(160,110,70,0.28)";
  c.beginPath();
  c.ellipse(x + 3 * s, y + 5 * s, 9 * s, 10 * s, 0, 0, Math.PI);
  c.fill();
}

export function hen(c: Ctx, x: number, y: number, t: number, seed: number, scandal: number, s = 1, dir = -1) {
  c.save();
  c.translate(x, y);
  c.scale(dir * -1 * s, s);
  const peckT = (t * 1.3 + seed * 3.7) % 1.6;
  const peck = scandal > 0.1 ? 0 : peckT < 0.35 ? Math.sin((peckT / 0.35) * Math.PI) : 0;
  const flap = scandal > 0.1 ? Math.sin(t * 26 + seed) * scandal : 0;
  const body = scandal > 0.1 ? -8 * scandal : 0;
  const bob = Math.sin(t * 2.2 + seed) * 1.2;
  const col = seed % 2 ? "#d98a3a" : "#c24a2e";
  const colS = mix(col, "#000", 0.28);
  // legs
  c.strokeStyle = "#e9a92c";
  c.lineWidth = 5;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-8, -22);
  c.lineTo(-8, 0);
  c.lineTo(-18, 0);
  c.moveTo(10, -22);
  c.lineTo(10, 0);
  c.lineTo(0, 0);
  c.stroke();
  // tail feathers
  c.fillStyle = mix(col, "#2a1710", 0.5);
  c.strokeStyle = OUT;
  c.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(24, -44 + bob);
    c.quadraticCurveTo(52 + i * 6, -76 + i * 12 - body + flap * 10, 46 + i * 8, -34 + i * 10);
    c.quadraticCurveTo(36, -38, 24, -36);
    c.fill();
    c.stroke();
  }
  ell(c, 0, -40 + bob + body * 0.3, 34, 26, col, OUT, 4, 0.1);
  c.save();
  c.beginPath();
  c.ellipse(0, -40 + bob + body * 0.3, 34, 26, 0.1, 0, Math.PI * 2);
  c.clip();
  ell(c, 12, -22 + bob, 40, 22, colS);
  c.restore();
  // wing
  c.save();
  c.translate(2, -44 + bob);
  c.rotate(-0.1 - flap * 0.9);
  ell(c, 4, 4, 20, 12, mix(col, "#ffd9a0", 0.25), OUT, 3.5, 0.2);
  c.restore();
  // neck + head
  const hx = -30 - (scandal > 0.1 ? 0 : peck * 8);
  const hy = -62 - body * 0.4 + peck * 40 + (scandal > 0.1 ? -10 * scandal : 0);
  c.strokeStyle = OUT;
  c.lineWidth = 17;
  c.beginPath();
  c.moveTo(-18, -54 + bob);
  c.lineTo(hx, hy);
  c.stroke();
  c.strokeStyle = col;
  c.lineWidth = 11;
  c.stroke();
  ell(c, hx, hy, 14, 13, col, OUT, 3.5);
  // comb + wattle + beak
  c.fillStyle = "#e8344e";
  for (let i = 0; i < 3; i++) ell(c, hx + 2 + i * 7 - 7, hy - 14 - (i === 1 ? 3 : 0), 6, 7, "#e8344e", OUT, 2.5);
  ell(c, hx - 10, hy + 15, 5, 8, "#e8344e", OUT, 2.5);
  c.fillStyle = "#f3b21c";
  const bo = scandal > 0.1 ? 6 * scandal : 0;
  c.beginPath();
  c.moveTo(hx - 12, hy - 3);
  c.lineTo(hx - 30, hy + 1 - bo * 0.5);
  c.lineTo(hx - 12, hy + 3);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(hx - 12, hy + 3);
  c.lineTo(hx - 26, hy + 5 + bo);
  c.lineTo(hx - 12, hy + 7);
  c.closePath();
  c.fill();
  c.stroke();
  const blink = (t * 0.9 + seed) % 2.7 < 0.12;
  if (blink) {
    c.strokeStyle = OUT;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(hx - 8, hy - 5);
    c.lineTo(hx - 2, hy - 5);
    c.stroke();
  } else {
    ell(c, hx - 4, hy - 5, 5 + scandal * 2, 5 + scandal * 2, "#fff", OUT, 2.5);
    ell(c, hx - 5, hy - 5, 2.2, 2.2, "#111");
  }
  c.restore();
}

export function drawStallFront(c: Ctx, t: number, cam: Cam, st: Stall) {
  const wob2 = wobbleAfter(t);
  const sc = st.kind === 2 ? 1 : 0;
  withLayer(c, cam, 1, () => {
    const w = st.x1 - st.x0;
    const top = G - 360;
    const jump = st.kind === 2 ? Math.max(0, wob2) * 7 : 0;
    // egg trays + basket on counter top
    const eggs = (bx: number, rows: number) => {
      c.fillStyle = "#b9b6ae";
      c.fillRect(bx, top - 14 - rows * 26, 150, 14 + rows * 26);
      c.strokeStyle = OUT;
      c.lineWidth = 3;
      c.strokeRect(bx, top - 14 - rows * 26, 150, 14 + rows * 26);
      for (let r = 0; r < rows; r++) for (let q = 0; q < 5; q++) egg(c, bx + 20 + q * 28, top - 28 - r * 26 - jump * (q % 2 ? 1 : 0.6), 0.9, (r + q) % 3 ? "#fff6e6" : "#e9c79a");
    };
    eggs(st.x0 + 40, 4);
    eggs(st.x0 + 210, 3);
    // loose egg heap
    for (let i = 0; i < 9; i++) egg(c, st.x0 + 400 + (i % 5) * 22 + (i > 4 ? 11 : 0), top - 12 - (i > 4 ? 22 : 0) - jump * 0.8 * (i % 2), 0.95, i % 3 ? "#fff6e6" : "#e9c79a");
    // counter body
    c.fillStyle = st.wood;
    c.fillRect(st.x0, top, w, 360);
    c.fillStyle = mix(st.wood, "#fff", 0.3);
    c.fillRect(st.x0, top - 4, w, 22);
    c.fillStyle = mix(st.wood, "#000", 0.3); // shade side away from sun
    c.fillRect(st.x1 - 44, top + 18, 44, 342);
    c.strokeStyle = OUT;
    c.lineWidth = 5;
    c.strokeRect(st.x0, top - 4, w, 364);
    c.strokeStyle = mix(st.wood, "#000", 0.35);
    c.lineWidth = 4;
    for (let x = st.x0 + 80; x < st.x1 - 44; x += 110) {
      c.beginPath();
      c.moveTo(x, top + 22);
      c.lineTo(x, G);
      c.stroke();
    }
    rrect(c, st.x0 + 130, top + 70, 240, 76, 10, "#fff7dc", OUT, 4);
    text(c, "ডিম • ডিম • ডিম", st.x0 + 250, top + 108, 34, st.kind === 1 ? "#1f6a3a" : "#a8261f");
    // contact shadow of counter
    c.fillStyle = "rgba(40,20,60,0.28)";
    c.beginPath();
    c.ellipse((st.x0 + st.x1) / 2 + 20, G + 6, w / 2 + 20, 14, 0, 0, Math.PI * 2);
    c.fill();
    // coop with hens beside counter
    const cx0 = st.x1 + 30;
    const scand = st.kind === 2 && t > EV.punch - 0.1 ? 1 : st.kind === 2 && t > EV.slam1 && t < EV.slam1 + 1.2 ? 0.7 : st.kind === 1 && t > EV.punch + 0.2 ? 0.6 : 0;
    hen(c, cx0 + 50, G - 10, t, 1 + sc, scand, 1.2, 1);
    hen(c, cx0 + 120, G - 10, t, 2 + sc * 3, scand, 1.1, -1);
    c.strokeStyle = "#555a66";
    c.lineWidth = 3;
    c.fillStyle = "rgba(255,255,255,0.12)";
    c.fillRect(cx0, G - 150, 170, 150);
    c.fillStyle = "#6b4426";
    c.fillRect(cx0 - 6, G - 156, 182, 10);
    for (let x = cx0 + 14; x < cx0 + 170; x += 28) {
      c.beginPath();
      c.moveTo(x, G - 146);
      c.lineTo(x, G);
      c.stroke();
    }
    c.strokeRect(cx0, G - 150, 170, 150);
    c.fillStyle = "rgba(40,20,60,0.28)";
    c.beginPath();
    c.ellipse(cx0 + 90, G + 4, 100, 10, 0, 0, Math.PI * 2);
    c.fill();
    if (st.kind === 2) {
      // paan box + kettle steam on a little stove (steam drifts downwind)
      rrect(c, st.x1 - 140, top - 44 + jump * 0.3, 70, 44, 8, "#c9a24a", OUT, 3);
      text(c, "পান", st.x1 - 105, top - 22, 22, "#2a1710");
      const kx = st.x1 + 220;
      rrect(c, kx - 40, G - 130, 80, 130, 8, "#444a58", OUT, 4);
      const fl = Math.sin(t * 30) * 4;
      c.fillStyle = "#ff8a1f";
      c.beginPath();
      c.moveTo(kx - 20, G - 128);
      c.quadraticCurveTo(kx - 8, G - 160 + fl, kx, G - 150);
      c.quadraticCurveTo(kx + 10, G - 170 - fl, kx + 20, G - 128);
      c.fill();
      c.fillStyle = "#b9c0cc";
      c.strokeStyle = OUT;
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(kx, G - 188, 42, 38, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillRect(kx - 10, G - 234, 20, 10);
      for (let i = 0; i < 5; i++) {
        const ph = (t * 0.7 + i / 5) % 1;
        c.globalAlpha = (1 - ph) * 0.8;
        ell(c, kx - ph * 80 * (0.5 + wind(t)) - 4, G - 240 - ph * 130, 8 + ph * 20, 8 + ph * 20, "#fff");
        c.globalAlpha = 1;
      }
    }
  });
}

// ───────────────────────── CAT ON A CRATE ─────────────────────────
export function drawCat(c: Ctx, t: number, cam: Cam, listen: number) {
  withLayer(c, cam, 1, () => {
    const gy = G - 14;
    const cx = 1560;
    const crate = (x: number) => {
      rrect(c, x - 55, gy - 92, 110, 92, 6, "#c9954f", OUT, 4);
      c.strokeStyle = "#8a5f2c";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x - 55, gy - 46);
      c.lineTo(x + 55, gy - 46);
      c.moveTo(x, gy - 92);
      c.lineTo(x, gy);
      c.stroke();
    };
    crate(cx);
    const t0 = EV.slam1;
    const u = t - t0;
    let x = cx;
    let y = gy - 92;
    let arch = 0;
    let gone = false;
    if (u > 0) {
      // startled: arch, then leap by gravity and run off along the pavement (away = -x)
      if (u < 0.35) arch = u / 0.35;
      else {
        arch = 1;
        const v = u - 0.35;
        const vx = -420;
        const vy0 = -620;
        const g = 2200;
        const yy = vy0 * v + 0.5 * g * v * v;
        x = cx + vx * v * (v < 0.7 ? 1 : 1);
        y = gy - 92 + Math.min(yy, 92);
        if (yy >= 92) {
          y = gy;
          x = cx - 420 * 0.45 - (v - 0.45) * 520;
        }
        if (x < cx - 900) gone = true;
      }
    }
    if (gone) return;
    c.save();
    c.translate(x, y);
    const run = u > 0.8;
    c.scale(-1, 1);
    const col = "#e89a3c";
    const colS = "#b8701c";
    const tail = Math.sin(t * (u > 0 ? 10 : 2.2)) * (u > 0 ? 0.6 : 0.35);
    c.strokeStyle = OUT;
    c.lineWidth = 15;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-30, -14);
    c.quadraticCurveTo(-70, -10 + tail * 40, -60, -60 - arch * 40 + tail * 30);
    c.stroke();
    c.strokeStyle = col;
    c.lineWidth = 8;
    c.stroke();
    const by = -34 - arch * 10;
    ell(c, 0, by, 42, 30 + arch * 8, col, OUT, 4);
    c.save();
    c.beginPath();
    c.ellipse(0, by, 42, 30 + arch * 8, 0, 0, Math.PI * 2);
    c.clip();
    ell(c, 14, by + 22, 50, 22, colS);
    c.restore();
    c.strokeStyle = colS;
    c.lineWidth = 5;
    for (let i = -1; i <= 1; i++) {
      c.beginPath();
      c.moveTo(i * 14 - 4, by - 26);
      c.lineTo(i * 14 + 2, by - 10);
      c.stroke();
    }
    const hy = -66 - arch * 4 + (run ? 6 : 0);
    const hx = 34 + (run ? 10 : 0);
    // head follows the argument
    const look = listen * 0.5;
    ell(c, hx + look * 4, hy, 26, 22, col, OUT, 4);
    const ear = Math.sin(t * 3.1) > 0.92 ? 4 : 0;
    for (const s of [-1, 1]) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(hx + s * 22 + look * 4, hy - 12);
      c.lineTo(hx + s * 14 + look * 4, hy - 38 - ear * (s > 0 ? 1 : 0));
      c.lineTo(hx + s * 2 + look * 4, hy - 20);
      c.closePath();
      c.fill();
      c.stroke();
    }
    const bl = (t * 0.8) % 3.3 < 0.14 && u < 0;
    for (const s of [-1, 1]) {
      const ex2 = hx + s * 11 + look * 6;
      if (bl) {
        c.strokeStyle = OUT;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(ex2 - 6, hy - 3);
        c.lineTo(ex2 + 6, hy - 3);
        c.stroke();
      } else {
        ell(c, ex2, hy - 3, 6, u > 0 ? 9 : 7, "#c9f06a", OUT, 2.5);
        ell(c, ex2 + look * 2, hy - 3, 2.4, u > 0 ? 7 : 5.5, "#111");
      }
    }
    ell(c, hx + look * 6, hy + 6, 3.5, 2.6, "#e8647a");
    // legs
    c.strokeStyle = OUT;
    c.lineWidth = 11;
    for (const lx of [-22, 22]) {
      c.beginPath();
      c.moveTo(lx, by + 14);
      c.lineTo(lx + (run ? Math.sin(t * 20 + lx) * 14 : 0), -2);
      c.stroke();
    }
    c.restore();
  });
}

// ───────────────────────── FOREGROUND (fastest layer) ─────────────────────────
export function drawForeground(c: Ctx, t: number, cam: Cam) {
  const wi = wind(t);
  withLayer(c, cam, 1.45, (x0, x1) => {
    // electric pole crossing in front when the camera tracks (wide shots only, so faces stay readable)
    const span = 1500;
    for (let k = Math.floor(x0 / span); k <= Math.ceil(x1 / span) && cam.zoom < 1.3; k++) {
      const px = k * span + 700;
      c.fillStyle = "#3d3744";
      c.fillRect(px - 24, -200, 48, 2400);
      c.fillStyle = "#2c2733";
      c.fillRect(px + 6, -200, 18, 2400);
      c.fillStyle = "#3d3744";
      c.fillRect(px - 150, 240, 300, 26);
    }
    // loose hanging cables with sway
    for (let k = Math.floor(x0 / 900); k <= Math.ceil(x1 / 900); k++) {
      const bx = k * 900;
      c.strokeStyle = "#1e1a22";
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(bx, 90);
      c.quadraticCurveTo(bx + 450, 250 + Math.sin(t * 1.4 + k) * 12 * wi, bx + 900, 90);
      c.stroke();
    }
  });
  // leaf branch at top-right swaying in wind (screen-space-ish, fastest)
  withLayer(c, cam, 1.7, (x0) => {
    const bx = Math.floor(x0 / 1300) * 1300 + 1200;
    c.save();
    c.translate(bx, 40);
    c.rotate(0.05 - wi * 0.06 + Math.sin(t * 2.2) * 0.02);
    c.strokeStyle = "#4a2e18";
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(260, -40);
    c.quadraticCurveTo(100, 20, -120, 70);
    c.stroke();
    for (let i = 0; i < 9; i++) {
      const lx = 220 - i * 40;
      const ly = -20 + i * 10;
      c.save();
      c.translate(lx, ly);
      c.rotate(Math.sin(t * 3.2 + i) * 0.18 * wi + (i % 2 ? 1.4 : 1.9));
      ell(c, 0, 40, 26, 56, i % 2 ? "#3f9a4a" : "#2f7a3c", OUT, 3);
      c.restore();
    }
    c.restore();
  });
}
void ANK;
void lerp;
void wob;
