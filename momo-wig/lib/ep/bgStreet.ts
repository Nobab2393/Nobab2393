import { OUT } from "./rig";
import { clamp, frac, hash, lerp, sstep } from "./math";
import { C2, FONT, celRect, circle, cloud, rr, shape, wind } from "./draw";

export interface Cam {
  x: number;
  y: number;
  zoom: number;
  shakeX?: number;
  shakeY?: number;
}
export const W = 1080;
export const H = 1920;
export const HY = H * 0.57;

export function layer(ctx: C2, cam: Cam, p: number, fn: (l: number, r: number, top: number, bot: number) => void, py = 1) {
  ctx.save();
  ctx.translate(W / 2 + (cam.shakeX ?? 0), HY + (cam.shakeY ?? 0));
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x * p, -cam.y * py);
  const l = cam.x * p - W / 2 / cam.zoom - 80;
  const r = cam.x * p + W / 2 / cam.zoom + 80;
  const top = cam.y * py - HY / cam.zoom;
  const bot = cam.y * py + (H - HY) / cam.zoom;
  fn(l, r, top, bot);
  ctx.restore();
}

const PAL = [
  ["#f6c9a0", "#d9a077"],
  ["#a9dcc6", "#7fb8a1"],
  ["#cdbdf0", "#a392cf"],
  ["#f8e28f", "#d9bd64"],
  ["#f3a191", "#d27a6c"],
];

// ---------------- sky ----------------
export function drawSky(ctx: C2, t: number, cam: Cam, dusk = 0) {
  const bands = ["#62b3ea", "#82c4f0", "#a6d7f6", "#c8e7f8", "#f3efcb"];
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, i * H * 0.15, W, H * 0.15 + 2);
  }
  ctx.fillStyle = "#f7e9c0";
  ctx.fillRect(0, H * 0.75, W, H * 0.3);
  // sun (upper-left = the one scene light)
  const sx = W * 0.2;
  const sy = H * 0.1;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.02);
  ctx.fillStyle = "rgba(255,235,150,0.35)";
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, -130);
    ctx.lineTo(-24, -230);
    ctx.lineTo(24, -230);
    ctx.fill();
  }
  ctx.restore();
  circle(ctx, sx, sy, 100, "rgba(255,240,170,0.5)", 0);
  circle(ctx, sx, sy, 74, "#fff2a8", 0);
  // clouds drift at their own speeds
  for (let i = 0; i < 6; i++) {
    const sp = 6 + hash(i) * 10;
    const x = ((hash(i * 3.3) * (W + 600) + t * sp * (0.6 + wind(t) * 0.5) - cam.x * 0.03 * cam.zoom) % (W + 600) + (W + 600)) % (W + 600) - 300;
    cloud(ctx, x, H * (0.06 + hash(i * 9.1) * 0.24), 0.9 + hash(i * 2.2) * 1.0);
  }
  // distant birds crossing
  for (let k = 0; k < 2; k++) {
    const period = 17 + k * 6;
    const u = frac(t / period + k * 0.37);
    const bx = -100 + u * (W + 300);
    const by = H * (0.2 + k * 0.1) + Math.sin(u * 8) * 30;
    for (let i = 0; i < 4; i++) bird(ctx, bx - i * 44, by + (i % 2) * 24 - i * 6, t * 9 + i, 0.7);
  }
}

export function bird(ctx: C2, x: number, y: number, ph: number, s: number, col = "#3a3050") {
  const f = Math.sin(ph) * 14 * s;
  ctx.strokeStyle = col;
  ctx.lineWidth = 4 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 26 * s, y - f);
  ctx.quadraticCurveTo(x - 12 * s, y - 10 * s + f * 0.3, x, y);
  ctx.quadraticCurveTo(x + 12 * s, y - 10 * s + f * 0.3, x + 26 * s, y - f);
  ctx.stroke();
}

// ---------------- far + mid + shop layers ----------------
export function drawStreetBack(ctx: C2, t: number, cam: Cam, scare: (t: number) => number) {
  const w = wind(t);
  // far skyline p=0.25
  layer(ctx, cam, 0.25, (l, r) => {
    const tw = 300;
    for (let b = Math.floor(l / tw) - 1; b <= Math.ceil(r / tw); b++) {
      const h = 760 + hash(b * 1.7) * 600;
      const x = b * tw;
      ctx.fillStyle = hash(b) > 0.5 ? "#b8c6ea" : "#c3b9e6";
      ctx.fillRect(x, -260 - h, tw - 8, h);
      ctx.fillStyle = "#a3b0d8";
      ctx.fillRect(x + tw - 60, -260 - h, 52, h);
      ctx.fillStyle = "#e2ecff";
      for (let j = 0; j < h / 120 - 1; j++)
        for (let i = 0; i < 3; i++) {
          const on = hash(b * 9 + j * 3 + i) > 0.35;
          if (on) ctx.fillRect(x + 28 + i * 74, -260 - h + 40 + j * 120, 40, 58);
        }
    }
  });
  // mid buildings p=0.55
  layer(ctx, cam, 0.55, (l, r) => {
    const tw = 360;
    for (let b = Math.floor(l / tw) - 1; b <= Math.ceil(r / tw); b++) {
      const h = 780 + hash(b * 2.3) * 380;
      const x = b * tw;
      const pal = PAL[Math.floor(hash(b + 0.3) * 5)];
      celRect(ctx, x, -260 - h, tw - 6, h, pal[0], pal[1], 5, 0, 0.16);
      // cornice
      ctx.fillStyle = pal[1];
      ctx.fillRect(x - 8, -260 - h - 14, tw + 10, 26);
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      ctx.strokeRect(x - 8, -260 - h - 14, tw + 10, 26);
      for (let j = 0; j < Math.floor((h - 60) / 200); j++) {
        for (let i = 0; i < 2; i++) {
          const wx = x + 48 + i * 150;
          const wy = -260 - h + 70 + j * 200;
          buildingWindow(ctx, wx, wy, t, b * 13 + j * 3 + i, w);
        }
      }
      // laundry line + clothes (sway with wind direction)
      if (hash(b * 4.1) > 0.45) {
        const ly = -260 - 330;
        ctx.strokeStyle = "#4a3b44";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - 10, ly);
        ctx.quadraticCurveTo(x + tw / 2, ly + 40, x + tw + 4, ly);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const cx = x + 50 + i * 76;
          const cy = ly + 20 + Math.sin((i + 0.5) / 4 * Math.PI) * 24;
          const sw = (Math.sin(t * 1.9 + b + i) * 0.12 + w * 0.22);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.transform(1, 0, sw, 1, 0, 0);
          ctx.fillStyle = ["#ff6f61", "#ffd23f", "#3bb2b8", "#ffffff"][(i + b) & 3];
          ctx.fillRect(-18, 0, 36, 62);
          ctx.strokeStyle = OUT;
          ctx.lineWidth = 3;
          ctx.strokeRect(-18, 0, 36, 62);
          ctx.restore();
          // drip
          const dp = frac(t * 0.8 + i * 0.3 + b);
          ctx.fillStyle = "#8fd8ff";
          ctx.beginPath();
          ctx.arc(cx + sw * 62, cy + 64 + dp * 60, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // rooftop: water tank + antenna
      if (hash(b * 6.6) > 0.5) {
        celRect(ctx, x + 40, -260 - h - 90, 80, 76, "#8aa3b8", "#6a8398", 4, 10);
      }
      // birds perched on cornice - startled by loud events
      for (let i = 0; i < 2; i++) {
        if (hash(b * 7 + i) > 0.55) {
          const sc = scare(t);
          const fx = x + 120 + i * 120;
          const tk = hash(b * 3 + i) * 0.4;
          const fly = clamp((sc - tk) * 3.2, 0, 1) * (sc > 0 ? 1 : 0);
          if (sc > 0 && fly > 0.01) {
            const dt = sc - tk;
            bird(ctx, fx + dt * 220 * (hash(b + i) > 0.5 ? 1 : -1), -260 - h - 30 - dt * 380 + dt * dt * 40, t * 22 + i, 0.9);
          } else if (sc <= 0) {
            ctx.fillStyle = "#3a3050";
            ctx.beginPath();
            ctx.ellipse(fx, -260 - h - 24, 16, 14, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(fx + 12, -260 - h - 36, 8, 0, Math.PI * 2);
            ctx.fill();
            // head turn / peck
            ctx.fillStyle = "#f2a93b";
            ctx.fillRect(fx + 18, -260 - h - 37 + Math.max(0, Math.sin(t * 2 + b)) * 5, 8, 4);
          }
        }
      }
    }
    // electric wires with bunting flags
    ctx.strokeStyle = "#2f2538";
    ctx.lineWidth = 3;
    const wl = Math.floor(l / 700) - 1;
    for (let k = wl; k <= Math.ceil(r / 700); k++) {
      const x0 = k * 700;
      ctx.beginPath();
      ctx.moveTo(x0, -820);
      ctx.quadraticCurveTo(x0 + 350, -740, x0 + 700, -820);
      ctx.stroke();
      for (let i = 1; i < 12; i++) {
        const u = i / 12;
        const px = x0 + u * 700;
        const py = -820 + 2 * 0.5 * (1 - u) * u * 160 * 1;
        const fl = Math.sin(t * 7 + i * 0.8 + k) * 8 + w * 10;
        ctx.fillStyle = ["#ff5a5f", "#ffc857", "#3ec7c2", "#ffffff", "#8d6bd6"][(i + k) % 5];
        ctx.beginPath();
        ctx.moveTo(px - 15, py);
        ctx.lineTo(px + 15, py);
        ctx.lineTo(px + fl * 0.8, py + 40);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = OUT;
        ctx.stroke();
      }
    }
  });
  // shopfront strip p=0.85 (+ trees)
  layer(ctx, cam, 0.85, (l, r) => {
    const tw = 420;
    for (let s = Math.floor(l / tw) - 1; s <= Math.ceil(r / tw); s++) {
      if (s === -8) continue; // slot taken by the wig-shop facade (drawn separately)
      shopfront(ctx, s * tw, s, t, w);
    }
  });
}

function buildingWindow(ctx: C2, x: number, y: number, t: number, id: number, w: number) {
  celRect(ctx, x - 8, y - 8, 96, 126, "#fffaf0", "#d8cdb8", 4, 4, 0.2);
  celRect(ctx, x, y, 80, 110, "#9fd4ee", "#6ea9cc", 3, 2, 0.35);
  // glass glint
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 8);
  ctx.lineTo(x + 30, y + 8);
  ctx.lineTo(x + 8, y + 40);
  ctx.fill();
  const kind = Math.floor(hash(id * 1.31) * 5);
  if (kind <= 1) {
    // curtain billows in the wind and settles
    const bil = Math.sin(t * 1.4 + id) * 6 + w * 12;
    ctx.fillStyle = ["#ff8fa3", "#ffd166", "#b794f4"][id % 3];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 34, y);
    ctx.quadraticCurveTo(x + 40 + bil, y + 55, x + 22 + bil * 1.2, y + 108);
    ctx.lineTo(x, y + 108);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUT;
    ctx.stroke();
  } else if (kind === 2) {
    // shutters swing slowly
    const a = (Math.sin(t * 0.4 + id) * 0.5 + 0.5) * 0.7;
    ctx.fillStyle = "#4e9e86";
    ctx.fillRect(x - 6, y - 6, 40 * (1 - a * 0.6), 122);
    ctx.fillRect(x + 46 + 40 * a * 0.6, y - 6, 40 * (1 - a * 0.6), 122);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 6, y - 6, 40 * (1 - a * 0.6), 122);
    ctx.strokeRect(x + 46 + 40 * a * 0.6, y - 6, 40 * (1 - a * 0.6), 122);
  } else if (kind === 3) {
    // AC unit with spinning fan
    celRect(ctx, x + 6, y + 56, 68, 46, "#e8eef2", "#b9c4cc", 3, 6);
    ctx.save();
    ctx.translate(x + 40, y + 79);
    ctx.rotate(t * 14);
    ctx.fillStyle = "#6b7a86";
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.fillRect(0, -3, 17, 6);
    }
    ctx.restore();
  } else {
    // flower pot
    celRect(ctx, x + 14, y + 90, 22, 20, "#c4623f", "#9c4a2d", 3, 3);
    for (let i = 0; i < 3; i++) circle(ctx, x + 18 + i * 8 + Math.sin(t * 2 + i + id) * 2, y + 82 - (i % 2) * 6, 8, ["#ff6f91", "#ffc75f", "#ff6f91"][i], 2.5);
  }
}

const SHOP_NAMES = ["চা-নাস্তা", "মুদি দোকান", "ফার্মেসি", "দর্জি ঘর", "মোবাইল সেন্টার", "ফল ভাণ্ডার"];
function shopfront(ctx: C2, x: number, s: number, t: number, w: number) {
  const type = ((Math.floor(hash(s * 3.7) * 6) % 6) + 6) % 6;
  const pal = PAL[(s % 5 + 5) % 5];
  const top = -560;
  const bot = -260;
  celRect(ctx, x, top, 410, bot - top, pal[0], pal[1], 5, 0, 0.14);
  // interior (dark opening)
  ctx.fillStyle = "#5a3f4e";
  ctx.fillRect(x + 30, top + 100, 350, bot - top - 100);
  // shutter rolls up and down
  const sh = (Math.sin(t * 0.25 + s * 2) * 0.5 + 0.5) * 0.5 + 0.05;
  ctx.fillStyle = "#9aa6ad";
  ctx.fillRect(x + 30, top + 100, 350, (bot - top - 100) * sh);
  ctx.strokeStyle = "#7a868d";
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const yy = top + 100 + i * 14;
    if (yy < top + 100 + (bot - top - 100) * sh) {
      ctx.beginPath();
      ctx.moveTo(x + 30, yy);
      ctx.lineTo(x + 380, yy);
      ctx.stroke();
    }
  }
  // goods
  const gy = top + 100 + (bot - top - 100) * sh + 20;
  if (type === 5) {
    for (let i = 0; i < 6; i++) circle(ctx, x + 70 + i * 52, bot - 34, 20, ["#ff8a3d", "#e63946", "#ffd23f"][i % 3], 3);
  } else if (type === 4) {
    ctx.fillStyle = `rgba(160,220,255,${0.65 + Math.sin(t * 17 + s) * 0.08})`;
    ctx.fillRect(x + 220, gy, 130, 90);
    ctx.fillStyle = `rgba(255,255,255,${0.4 + Math.sin(t * 5 + s) * 0.3})`;
    ctx.fillRect(x + 232 + ((t * 30) % 90), gy + 14, 20, 58);
  } else if (type === 0) {
    // tea kettle with steam
    celRect(ctx, x + 70, bot - 90, 60, 54, "#b9c3c9", "#8f9ba3", 3, 10);
    for (let i = 0; i < 5; i++) {
      const u = frac(t * 0.6 + i / 5);
      ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - u)})`;
      ctx.beginPath();
      ctx.arc(x + 138 + u * 30 * (0.4 + w) + Math.sin(u * 9 + i) * 5, bot - 92 - u * 90, 8 + u * 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // awning (flutters)
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    const sx = x + i * (410 / stripes);
    const fl = Math.sin(t * 2.2 + i * 0.7 + s) * 3 * (0.5 + w);
    ctx.beginPath();
    ctx.moveTo(sx, top + 60);
    ctx.lineTo(sx + 410 / stripes, top + 60);
    ctx.lineTo(sx + 410 / stripes - 6, top + 112 + fl);
    ctx.lineTo(sx - 6, top + 112 + fl);
    ctx.closePath();
    shape(ctx, i % 2 ? "#fff3d6" : ["#e5484d", "#3a86ff", "#2a9d8f"][((s % 3) + 3) % 3], 3);
  }
  // swinging signboard
  const sw = Math.sin(t * 1.7 + s) * 0.06 * (0.5 + w);
  ctx.save();
  ctx.translate(x + 205, top + 6);
  ctx.rotate(sw);
  celRect(ctx, -110, 0, 220, 54, "#fffaf0", "#e0d4bc", 4, 8);
  ctx.fillStyle = "#2b2233";
  ctx.font = `800 34px ${FONT}`;
  ctx.textAlign = "center";
  ctx.fillText(SHOP_NAMES[type], 0, 40);
  ctx.restore();
  // tree sometimes between shops
  if (hash(s * 5.5) > 0.5) tree(ctx, x + 430, -250, t, s, w);
}

export function tree(ctx: C2, x: number, y: number, t: number, id: number, w: number) {
  ctx.fillStyle = "#6b4a3a";
  rr(ctx, x - 16, y - 260, 32, 270, 6);
  shape(ctx, "#8a5e46", 4);
  const sway = Math.sin(t * 1.1 + id) * 8 + w * 14;
  const blobs = [[-70, -300, 90], [60, -320, 100], [0, -400, 110], [-20, -260, 80], [90, -250, 70]];
  ctx.beginPath();
  for (let i = 0; i < blobs.length; i++) {
    const [bx, by, br] = blobs[i];
    const o = sway * (1 + (by + 400) / -300) * 0.5 + Math.sin(t * 2.3 + i + id) * 4;
    ctx.moveTo(x + bx + o + br, y + by);
    ctx.arc(x + bx + o, y + by, br, 0, Math.PI * 2);
  }
  shape(ctx, "#3d9a55", 5);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#2b7a47";
  ctx.beginPath();
  ctx.arc(x + 70 + sway * 0.5, y - 250, 190, 0, Math.PI * 2);
  ctx.rect(x - 200, y - 330, 400, 40);
  ctx.fill();
  ctx.fillStyle = "#6bc17a";
  ctx.beginPath();
  ctx.arc(x - 60 + sway * 0.5, y - 380, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // falling leaves – flutter slowly, wind-blown
  for (let i = 0; i < 3; i++) {
    const u = frac(t * 0.16 + i / 3 + hash(id + i));
    ctx.save();
    ctx.translate(x + sway + (hash(i + id) - 0.5) * 160 + u * 160 * w + Math.sin(u * 14 + i) * 24, y - 360 + u * 360);
    ctx.rotate(u * 9 + i);
    ctx.fillStyle = "#6bc17a";
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ---------------- ground (p = 1) ----------------
export function drawGround(ctx: C2, t: number, cam: Cam) {
  layer(ctx, cam, 1, (l, r, top, bot) => {
    // far pavement
    ctx.fillStyle = "#d8c3a5";
    ctx.fillRect(l, -262, r - l, 56);
    ctx.fillStyle = "#bba486";
    ctx.fillRect(l, -208, r - l, 6);
    // road
    ctx.fillStyle = "#5c5a6e";
    ctx.fillRect(l, -202, r - l, 112);
    ctx.fillStyle = "#4b4960";
    ctx.fillRect(l, -202, r - l, 22);
    ctx.fillStyle = "#f3d77a";
    for (let x = Math.floor(l / 160) * 160; x < r; x += 160) ctx.fillRect(x, -150, 84, 7);
    // kerb
    ctx.fillStyle = "#e8e0d4";
    ctx.fillRect(l, -92, r - l, 22);
    ctx.fillStyle = "#b5ab9d";
    ctx.fillRect(l, -72, r - l, 8);
    // near pavement
    ctx.fillStyle = "#d9c7a8";
    ctx.fillRect(l, -64, r - l, bot + 80);
    ctx.strokeStyle = "#b8a384";
    ctx.lineWidth = 4;
    for (let x = Math.floor(l / 130) * 130; x < r; x += 130) {
      ctx.beginPath();
      ctx.moveTo(x, -64);
      ctx.lineTo(x - 50, bot + 20);
      ctx.stroke();
    }
    for (let y = 20; y < bot; y += 130) {
      ctx.beginPath();
      ctx.moveTo(l, y);
      ctx.lineTo(r, y);
      ctx.stroke();
    }
    // drain grates
    for (let x = Math.floor(l / 900) * 900 + 300; x < r; x += 900) {
      ctx.fillStyle = "#6e6360";
      ctx.fillRect(x, 140, 110, 30);
      ctx.strokeStyle = "#3f3735";
      ctx.lineWidth = 3;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 18, 140);
        ctx.lineTo(x + i * 18, 170);
        ctx.stroke();
      }
    }
    void t;
  });
}

// ---------------- traffic ----------------
export function rickshaw(ctx: C2, x: number, y: number, dir: number, t: number, colIdx: number, drawRider: (ctx: C2, pedal: number) => void) {
  const pal = [["#ff5a5f", "#c93c42"], ["#ffc857", "#d29d2a"], ["#3ec7c2", "#2a9a96"]][colIdx % 3];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-dir * 0.92, 0.92);
  const wheelA = -(x * dir) / 52;
  const bump = Math.abs(Math.sin(wheelA * 2)) * 2;
  ctx.translate(0, -bump);
  // contact shadow
  ctx.fillStyle = "rgba(40,20,60,0.3)";
  ctx.beginPath();
  ctx.ellipse(10 + 40, bump + 4, 190, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // rider (pedalling)
  ctx.save();
  ctx.translate(-120, 0);
  drawRider(ctx, wheelA * 1.2);
  ctx.restore();
  // back wheels (passenger compartment)
  const wheel = (wx: number, wy: number, r: number) => {
    ctx.save();
    ctx.translate(wx, wy);
    circle(ctx, 0, 0, r, "#2c2634", 5);
    ctx.rotate(wheelA);
    ctx.strokeStyle = "#d8d8e0";
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r - 5, 0);
      ctx.stroke();
    }
    circle(ctx, 0, 0, 6, "#d8d8e0", 3);
    ctx.restore();
  };
  wheel(110, -52, 52);
  wheel(-170, -52, 52);
  // compartment
  celRect(ctx, 20, -170, 190, 72, pal[0], pal[1], 5, 12, 0.18);
  ctx.beginPath();
  ctx.moveTo(10, -170);
  ctx.quadraticCurveTo(90, -290, 215, -170);
  ctx.closePath();
  shape(ctx, "#fff0c9", 5);
  // painted flowers
  circle(ctx, 70, -134, 12, "#fff", 3);
  circle(ctx, 120, -134, 12, "#fff", 3);
  circle(ctx, 170, -134, 12, "#fff", 3);
  // frame + seat of rider
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-170, -52);
  ctx.lineTo(-120, -130);
  ctx.lineTo(20, -110);
  ctx.moveTo(-120, -130);
  ctx.lineTo(-200, -190);
  ctx.stroke();
  ctx.strokeStyle = "#d8d8e0";
  ctx.lineWidth = 4;
  ctx.stroke();
  void t;
  ctx.restore();
}
