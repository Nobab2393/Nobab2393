// Living cel-shaded backgrounds. All flat colour + bold outlines, everything moves (sway, flicker, traffic, rain).

import { TAU, clamp, easeOut, lerp, rand } from "./util";

export interface Cam {
  x: number;
  y: number;
  zoom: number;
}

const OUT = "#1c1424";
export const FONT = "'Noto Sans Bengali','Hind Siliguri','Kalpurush','Siyam Rupali',system-ui,sans-serif";

type Pt = [number, number];

function band(c: CanvasRenderingContext2D, W: number, H: number, cols: string[], from = 0, to = 1) {
  const n = cols.length;
  for (let i = 0; i < n; i++) {
    c.fillStyle = cols[i];
    c.fillRect(0, H * (from + ((to - from) * i) / n) - 1, W, (H * (to - from)) / n + 2);
  }
}

export function layer(c: CanvasRenderingContext2D, cam: Cam, px: number, py: number, fn: () => void) {
  c.save();
  void py;
  c.translate(cam.x * (1 - px), 0);
  fn();
  c.restore();
}

function polyStroke(c: CanvasRenderingContext2D, pts: Pt[], w: number, col: string) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
}

function leaf(c: CanvasRenderingContext2D, x: number, y: number, len: number, ang: number, fill: string) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * 0.18, len, 0);
  c.quadraticCurveTo(len * 0.5, len * 0.12, 0, 0);
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = OUT;
  c.stroke();
  c.restore();
}

export function bambooStalk(
  c: CanvasRenderingContext2D,
  x: number,
  h: number,
  w: number,
  sway: number,
  fill: string,
  shade: string,
  leafCol: string | null,
  nodeEvery = 130,
) {
  const n = 8;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    pts.push([x + sway * k * k, -h * k]);
  }
  polyStroke(c, pts, w + 6, OUT);
  polyStroke(c, pts, w, fill);
  polyStroke(c, pts.map((p) => [p[0] + w * 0.24, p[1]] as Pt), w * 0.42, shade);
  let ni = 0;
  for (let y = nodeEvery; y < h; y += nodeEvery) {
    const k = y / h;
    const px = x + sway * k * k;
    polyStroke(c, [[px - w / 2 - 1, -y], [px + w / 2 + 1, -y]], 4.5, OUT);
    if (leafCol && y > h * 0.45 && ni % 2 === 0) {
      leaf(c, px, -y, w * 2.6, -0.5 - (ni % 4) * 0.12, leafCol);
      leaf(c, px, -y, w * 2.4, Math.PI + 0.5, leafCol);
    }
    ni++;
  }
}

// ------------------------------------------------------------------ Eiffel + bamboo tower
export function eiffel(c: CanvasRenderingContext2D, x: number, H: number, fill: string, shade: string, hole: string) {
  const hw = (y: number) => 10 + 200 * Math.pow(1 - y / H, 3.1);
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let y = 0; y <= H; y += H / 28) {
    left.push([x - hw(y), -y]);
    right.push([x + hw(y), -y]);
  }
  const all = left.concat(right.reverse());
  c.beginPath();
  all.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  // hard shade on right half
  c.beginPath();
  c.moveTo(x, 0);
  for (let y = 0; y <= H; y += H / 28) c.lineTo(x + hw(y), -y);
  c.lineTo(x, -H);
  c.closePath();
  c.fillStyle = shade;
  c.fill();
  // arch
  c.beginPath();
  c.moveTo(x - hw(0) * 0.55, 0);
  c.quadraticCurveTo(x, -H * 0.36, x + hw(0) * 0.55, 0);
  c.closePath();
  c.fillStyle = hole;
  c.fill();
  c.lineWidth = 5;
  c.strokeStyle = OUT;
  c.stroke();
  // braces
  for (let k = 0; k < 5; k++) {
    const y0 = H * (0.12 + k * 0.16);
    const y1 = y0 + H * 0.16;
    polyStroke(c, [[x - hw(y0) * 0.9, -y0], [x + hw(y1) * 0.9, -y1]], 3, OUT);
    polyStroke(c, [[x + hw(y0) * 0.9, -y0], [x - hw(y1) * 0.9, -y1]], 3, OUT);
  }
  for (const f of [0.28, 0.58, 0.84]) {
    const y = H * f;
    c.fillStyle = fill;
    c.fillRect(x - hw(y) - 10, -y - 12, hw(y) * 2 + 20, 24);
    c.lineWidth = 4;
    c.strokeStyle = OUT;
    c.strokeRect(x - hw(y) - 10, -y - 12, hw(y) * 2 + 20, 24);
  }
  c.beginPath();
  c.moveTo(x, -H - 80);
  c.lineTo(x, -H);
  c.lineWidth = 6;
  c.strokeStyle = OUT;
  c.stroke();
}

export function bambooTower(
  c: CanvasRenderingContext2D,
  x: number,
  H: number,
  hw: number,
  t: number,
  fill: string,
  shade: string,
  light: string,
  leafCol: string,
) {
  if (H < 10) return;
  const hwTop = hw * 0.82;
  const half = (y: number) => lerp(hw, hwTop, y / H);
  const body = (dx: number, kind: "all" | "shade") => {
    c.beginPath();
    if (kind === "all") {
      c.moveTo(x - hw, 0);
      c.lineTo(x - hwTop, -H);
      c.lineTo(x + hwTop, -H);
      c.lineTo(x + hw, 0);
    } else {
      c.moveTo(x + hw * 0.18, 0);
      c.lineTo(x + hwTop * 0.18, -H);
      c.lineTo(x + hwTop, -H);
      c.lineTo(x + hw, 0);
    }
    c.closePath();
    void dx;
  };
  body(0, "all");
  c.fillStyle = fill;
  c.fill();
  body(0, "shade");
  c.fillStyle = shade;
  c.fill();
  // highlight stripe
  c.beginPath();
  c.moveTo(x - hw * 0.62, 0);
  c.lineTo(x - hwTop * 0.62, -H);
  c.lineTo(x - hwTop * 0.5, -H);
  c.lineTo(x - hw * 0.5, 0);
  c.closePath();
  c.fillStyle = light;
  c.fill();
  // nodes
  const step = 330;
  let i = 0;
  for (let y = step; y < H - 40; y += step) {
    const h2 = half(y) + 10;
    c.fillStyle = shade;
    c.fillRect(x - h2, -y - 15, h2 * 2, 30);
    c.lineWidth = 5;
    c.strokeStyle = OUT;
    c.strokeRect(x - h2, -y - 15, h2 * 2, 30);
    const sw = Math.sin(t * 1.4 + i) * 0.08;
    leaf(c, x + h2 - 6, -y, 170, -0.45 + sw, leafCol);
    leaf(c, x - h2 + 6, -y, 160, Math.PI + 0.45 - sw, leafCol);
    i++;
  }
  // sharp tip
  c.beginPath();
  c.moveTo(x - hwTop, -H);
  c.lineTo(x + hw * 0.05, -H - 520);
  c.lineTo(x + hwTop, -H);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.beginPath();
  c.moveTo(x + hw * 0.05, -H - 520);
  c.lineTo(x + hwTop, -H);
  c.lineTo(x + hwTop * 0.1, -H);
  c.closePath();
  c.fillStyle = shade;
  c.fill();
  c.beginPath();
  c.moveTo(x - hwTop, -H);
  c.lineTo(x + hw * 0.05, -H - 520);
  c.lineTo(x + hwTop, -H);
  c.closePath();
  c.lineWidth = 5;
  c.strokeStyle = OUT;
  c.stroke();
  // outline body
  body(0, "all");
  c.lineWidth = 6;
  c.stroke();
}

function city(c: CanvasRenderingContext2D, x0: number, x1: number, wall: string, wallShade: string, roof: string, win: string, seed = 0, t = 0) {
  for (let x = x0, i = 0; x < x1; x += 150, i++) {
    const r = rand(i + seed);
    const h = 190 + r * 150;
    const w = 136;
    c.fillStyle = wall;
    c.fillRect(x, -h, w, h);
    c.fillStyle = wallShade;
    c.fillRect(x + w * 0.68, -h, w * 0.32, h);
    c.beginPath();
    c.moveTo(x - 8, -h);
    c.lineTo(x + 18, -h - 48);
    c.lineTo(x + w - 18, -h - 48);
    c.lineTo(x + w + 8, -h);
    c.closePath();
    c.fillStyle = roof;
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = OUT;
    c.stroke();
    c.strokeRect(x, -h, w, h);
    for (let ry = 0; ry < Math.floor((h - 30) / 62); ry++) {
      for (let cx2 = 0; cx2 < 3; cx2++) {
        const on = rand(i * 7 + ry * 3 + cx2 + seed) > 0.35 || (t > 0 && Math.sin(t * 3 + i + ry) > 0.97);
        c.fillStyle = on ? win : "#8aa0b8";
        c.fillRect(x + 16 + cx2 * 40, -h + 22 + ry * 62, 24, 36);
        c.lineWidth = 3;
        c.strokeRect(x + 16 + cx2 * 40, -h + 22 + ry * 62, 24, 36);
      }
    }
  }
}

function ground(c: CanvasRenderingContext2D, cam: Cam, col: string, edge: string, band2?: string) {
  const x0 = cam.x - 4000;
  c.fillStyle = col;
  c.fillRect(x0, 0, 8000, 6000);
  if (band2) {
    c.fillStyle = band2;
    c.fillRect(x0, 40, 8000, 190);
  }
  c.fillStyle = edge;
  c.fillRect(x0, -4, 8000, 8);
}

export interface Bg {
  sky(c: CanvasRenderingContext2D, W: number, H: number, s: number, t: number): void;
  world(c: CanvasRenderingContext2D, cam: Cam, s: number, t: number): void;
  fore(c: CanvasRenderingContext2D, cam: Cam, s: number, t: number): void;
}

// ------------------------------------------------------------------ scene 1: bamboo market
export const bgMarket: Bg = {
  sky(c, W, H, _s, t) {
    band(c, W, H, ["#ffe7b3", "#ffd9a0", "#ffc98a", "#ffb87c", "#ffa872"]);
    c.beginPath();
    c.arc(780, 640, 170, 0, TAU);
    c.fillStyle = "#fff6cf";
    c.fill();
    c.beginPath();
    c.arc(780, 640, 120, 0, TAU);
    c.fillStyle = "#fffbe8";
    c.fill();
    for (let i = 0; i < 3; i++) {
      const cx = ((t * (14 + i * 6) + i * 420) % 1500) - 200;
      c.fillStyle = "#fff0d4";
      c.beginPath();
      c.ellipse(cx, 300 + i * 120, 130, 30, 0, 0, TAU);
      c.ellipse(cx + 70, 280 + i * 120, 80, 36, 0, 0, TAU);
      c.fill();
    }
  },
  world(c, cam, _s, t) {
    layer(c, cam, 0.25, 0.4, () => {
      c.fillStyle = "#a6cf7c";
      c.beginPath();
      c.moveTo(cam.x - 2500, 0);
      for (let x = cam.x - 2500; x <= cam.x + 2500; x += 80) c.lineTo(x, -230 - Math.sin(x * 0.004) * 90 - Math.sin(x * 0.013) * 30);
      c.lineTo(cam.x + 2500, 0);
      c.fill();
    });
    layer(c, cam, 0.42, 0.55, () => {
      for (let i = -18; i < 18; i++) {
        const x = Math.round(cam.x / 70) * 70 + i * 70;
        const k = Math.floor(x / 70);
        bambooStalk(c, x, 360 + rand(k) * 380, 20, Math.sin(t * 1.1 + k) * 18, "#7fb86a", "#5f9a52", null, 110);
      }
    });
    layer(c, cam, 0.72, 0.8, () => {
      for (let i = -10; i < 10; i++) {
        const x = Math.round(cam.x / 150) * 150 + i * 150 + 40;
        const k = Math.floor(x / 150);
        bambooStalk(c, x, 900 + rand(k + 9) * 700, 34, Math.sin(t * 0.9 + k * 1.3) * 34, "#58a55a", "#3f8446", "#6dc069", 150);
      }
    });
    // a rickshaw passes on the far lane
    layer(c, cam, 0.85, 0.9, () => {
      const rx = ((t * 150) % 3000) - 1500 + cam.x * 0.3;
      c.save();
      c.translate(rx, 0);
      c.scale(0.75, 0.75);
      for (const wx of [-50, 50]) {
        c.beginPath();
        c.arc(wx, -36, 36, 0, TAU);
        c.lineWidth = 7;
        c.strokeStyle = OUT;
        c.stroke();
        for (let k = 0; k < 4; k++) {
          const a = t * 6 + (k * Math.PI) / 4;
          polyStroke(c, [[wx - Math.cos(a) * 34, -36 - Math.sin(a) * 34], [wx + Math.cos(a) * 34, -36 + Math.sin(a) * 34]], 2.5, OUT);
        }
      }
      c.fillStyle = "#f2c233";
      c.fillRect(-60, -120, 110, 62);
      c.lineWidth = 5;
      c.strokeStyle = OUT;
      c.strokeRect(-60, -120, 110, 62);
      c.beginPath();
      c.moveTo(-70, -120);
      c.lineTo(-20, -168);
      c.lineTo(60, -120);
      c.closePath();
      c.fillStyle = "#e5483f";
      c.fill();
      c.stroke();
      c.restore();
    });
    ground(c, cam, "#9fd075", "#6aa14f", "#e8cf98");
    // path stones
    c.fillStyle = "#d4b97c";
    for (let i = -20; i < 20; i++) {
      const x = Math.round(cam.x / 120) * 120 + i * 120;
      c.beginPath();
      c.ellipse(x, 150, 38, 8, 0, 0, TAU);
      c.fill();
    }
    // market stall
    c.save();
    const sx = 0;
    for (const px of [-250, 250]) {
      c.fillStyle = "#8a5a35";
      c.fillRect(sx + px - 11, -330, 22, 330);
      c.lineWidth = 5;
      c.strokeStyle = OUT;
      c.strokeRect(sx + px - 11, -330, 22, 330);
    }
    c.fillStyle = "#f4d9a6";
    c.fillRect(sx - 240, -250, 480, 250);
    c.fillStyle = "#e4bf86";
    c.fillRect(sx + 100, -250, 140, 250);
    c.strokeRect(sx - 240, -250, 480, 250);
    // counter
    c.fillStyle = "#a8683a";
    c.fillRect(sx - 270, -110, 540, 26);
    c.strokeRect(sx - 270, -110, 540, 26);
    // striped awning (wavy in the breeze)
    for (let i = 0; i < 8; i++) {
      const w = 70;
      const x0 = sx - 280 + i * w;
      const wob = Math.sin(t * 2 + i) * 4;
      c.beginPath();
      c.moveTo(x0, -330);
      c.lineTo(x0 + w, -330);
      c.lineTo(x0 + w + 6, -272 + wob);
      c.quadraticCurveTo(x0 + w / 2 + 3, -250 + wob, x0 - 4, -272 + wob);
      c.closePath();
      c.fillStyle = i % 2 ? "#ffffff" : "#e5483f";
      c.fill();
      c.lineWidth = 4;
      c.stroke();
    }
    // sign
    c.fillStyle = "#2c6e49";
    c.fillRect(sx - 150, -420, 300, 76);
    c.lineWidth = 6;
    c.strokeRect(sx - 150, -420, 300, 76);
    c.fillStyle = "#fff4cf";
    c.font = `800 52px ${FONT}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("বাঁশের হাট", sx, -380);
    // hanging lamp flicker
    const fl = 0.55 + 0.45 * (Math.sin(t * 17) * Math.sin(t * 5.3) > -0.25 ? 1 : 0.2);
    polyStroke(c, [[sx - 190, -330], [sx - 190, -296]], 4, OUT);
    c.beginPath();
    c.arc(sx - 190, -282, 40 + fl * 10, 0, TAU);
    c.fillStyle = `rgba(255,224,130,${0.25 * fl})`;
    c.fill();
    c.beginPath();
    c.arc(sx - 190, -282, 15, 0, TAU);
    c.fillStyle = fl > 0.5 ? "#ffe27a" : "#e0b84a";
    c.fill();
    c.lineWidth = 4;
    c.stroke();
    // bamboo stacks leaning on the right
    for (let i = 0; i < 7; i++) {
      bambooStalk(c, 262 + i * 15, 330 + (i % 3) * 40, 17, 28, "#7bc043", "#559a2b", null, 90);
    }
    for (let i = 0; i < 5; i++) {
      bambooStalk(c, -310 - i * 15, 300 + (i % 3) * 30, 17, -22, "#7bc043", "#559a2b", null, 90);
    }
    c.restore();
  },
  fore(c, cam, _s, t) {
    layer(c, cam, 1.55, 1.2, () => {
      bambooStalk(c, cam.x - 470, 2400, 54, Math.sin(t * 0.8) * 30, "#3f8446", "#2d6334", "#4f9c58", 220);
      bambooStalk(c, cam.x + 500, 2400, 62, Math.sin(t * 0.7 + 2) * 30, "#3f8446", "#2d6334", "#4f9c58", 220);
    });
  },
};

// ------------------------------------------------------------------ scene 2: Paris + giant bamboo
export const TOWER_X = 420;
export const EIFFEL_X = -560;
export const EIFFEL_H = 1500;
export const TOWER_H = 4500;
export const bgParis = (growStart: number, growEnd: number): Bg => ({
  sky(c, W, H, s, t) {
    band(c, W, H, ["#6fc3ff", "#8dd0ff", "#a9dcff", "#c5e8ff", "#dff3ff"]);
    for (let i = 0; i < 5; i++) {
      const cx = ((t * (20 + i * 7) + i * 330) % 1600) - 250;
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.ellipse(cx, 260 + i * 210, 150, 36, 0, 0, TAU);
      c.ellipse(cx + 80, 236 + i * 210, 90, 42, 0, 0, TAU);
      c.fill();
      c.fillStyle = "#e3f2ff";
      c.beginPath();
      c.ellipse(cx, 280 + i * 210, 140, 14, 0, 0, TAU);
      c.fill();
    }
    void s;
  },
  world(c, cam, s, t) {
    layer(c, cam, 0.7, 0.7, () => {
      city(c, Math.round(cam.x / 150) * 150 - 2400, Math.round(cam.x / 150) * 150 + 2400, "#efe3c8", "#d4c4a2", "#6f7fa0", "#ffe9a8", 3, t);
    });
    // Eiffel tower
    layer(c, cam, 0.9, 0.9, () => {
      eiffel(c, EIFFEL_X, EIFFEL_H, "#8b6a4e", "#654a35", "#cfe9ff");
    });
    ground(c, cam, "#bfe0a0", "#7fb25f", "#e6dccb");
    // flower beds & plaza tiles
    c.fillStyle = "#d4c8b4";
    for (let i = -20; i < 20; i++) {
      const x = Math.round(cam.x / 140) * 140 + i * 140;
      c.fillRect(x, 120, 6, 110);
    }
    // giant bamboo tower (grows!)
    const g = easeOut(clamp((s - growStart) / (growEnd - growStart)));
    const H = growStart < 0 ? TOWER_H : TOWER_H * g;
    bambooTower(c, TOWER_X, H, 190, t, "#7bc043", "#4f9a2f", "#a4e063", "#5fae3a");
    if (g > 0 && g < 1) {
      // dust bursts at the base while it rises
      for (let i = 0; i < 10; i++) {
        const k = (t * 1.6 + i / 10) % 1;
        const dx = (i % 2 ? 1 : -1) * (200 + k * 230);
        c.beginPath();
        c.arc(TOWER_X + dx + rand(i) * 30, -22 - k * 70, 26 + k * 38, 0, TAU);
        c.fillStyle = `rgba(236,220,190,${0.7 * (1 - k)})`;
        c.fill();
      }
    }
  },
  fore(c, cam, s, t) {
    void c;
    void cam;
    void s;
    void t;
  },
});

// ------------------------------------------------------------------ scene 3: the twist (red)
export const bgTwist: Bg = {
  sky(c, W, H) {
    band(c, W, H, ["#2a0a17", "#3d0d1d", "#531223", "#6c172b", "#7f1c30"]);
  },
  world(c, cam, s, t) {
    layer(c, cam, 0.75, 0.75, () => {
      city(c, Math.round(cam.x / 150) * 150 - 2400, Math.round(cam.x / 150) * 150 + 2400, "#4a1a2e", "#34111f", "#2b0f1c", "#a8445a", 9, t);
    });
    layer(c, cam, 0.9, 0.9, () => {
      eiffel(c, EIFFEL_X, EIFFEL_H, "#4e2a3a", "#341b27", "#5a1a2c");
    });
    ground(c, cam, "#3a1424", "#1f0a14", "#4a1b2d");
    bambooTower(c, TOWER_X, TOWER_H, 190, t, "#5e8f3a", "#3b6527", "#7bb04e", "#4a7a2d");
    // creeping red fog bars
    for (let i = 0; i < 6; i++) {
      const fx = ((t * (30 + i * 10) + i * 500) % 3600) - 1800 + cam.x;
      c.fillStyle = "rgba(255,40,60,0.08)";
      c.beginPath();
      c.ellipse(fx, -40 - i * 60, 420, 36, 0, 0, TAU);
      c.fill();
    }
    void s;
  },
  fore() {},
};

// ------------------------------------------------------------------ scene 4/5: rainy night street
export function bgNight(rain: boolean): Bg {
  return {
    sky(c, W, H) {
      band(c, W, H, ["#10142e", "#171d42", "#1f2757", "#283068", "#313a78"]);
      c.beginPath();
      c.arc(250, 330, 90, 0, TAU);
      c.fillStyle = "#e9ecff";
      c.fill();
      c.beginPath();
      c.arc(282, 308, 80, 0, TAU);
      c.fillStyle = "#171d42";
      c.fill();
    },
    world(c, cam, s, t) {
      layer(c, cam, 0.7, 0.7, () => {
        city(c, Math.round(cam.x / 150) * 150 - 2400, Math.round(cam.x / 150) * 150 + 2400, "#2b3361", "#1e2549", "#161b3a", "#ffd86b", 5, t);
      });
      ground(c, cam, "#2a2f55", "#161a38", "#353b69");
      // puddles with ripples
      for (let i = 0; i < 6; i++) {
        const px = -500 + i * 260;
        c.fillStyle = "#3f4f9a";
        c.beginPath();
        c.ellipse(px, 110 + (i % 2) * 40, 90, 14, 0, 0, TAU);
        c.fill();
        if (rain) {
          const k = (t * 1.3 + i * 0.37) % 1;
          c.strokeStyle = `rgba(200,220,255,${1 - k})`;
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(px + 20, 110 + (i % 2) * 40, 10 + k * 40, 2 + k * 8, 0, 0, TAU);
          c.stroke();
        }
      }
      // street lamp (flickers)
      const fl = Math.sin(t * 19) * Math.sin(t * 7.1) > 0.65 ? 0.35 : 1;
      const lx = -330;
      c.fillStyle = "#222845";
      c.fillRect(lx - 8, -520, 16, 520);
      c.lineWidth = 5;
      c.strokeStyle = OUT;
      c.strokeRect(lx - 8, -520, 16, 520);
      polyStroke(c, [[lx, -520], [lx + 50, -540], [lx + 90, -520]], 10, OUT);
      polyStroke(c, [[lx, -520], [lx + 50, -540], [lx + 90, -520]], 5, "#222845");
      c.beginPath();
      c.moveTo(lx + 80, -516);
      c.lineTo(lx + 330, 0);
      c.lineTo(lx - 150, 0);
      c.closePath();
      c.fillStyle = `rgba(255,220,130,${0.12 * fl})`;
      c.fill();
      c.beginPath();
      c.ellipse(lx + 90, -512, 18, 12, 0, 0, TAU);
      c.fillStyle = fl > 0.5 ? "#fff0b0" : "#b89d55";
      c.fill();
      c.lineWidth = 4;
      c.stroke();
      void s;
    },
    fore() {},
  };
}

/** screen-space rain overlay */
export function drawRain(c: CanvasRenderingContext2D, W: number, H: number, t: number, amount: number) {
  c.strokeStyle = "rgba(190,215,255,0.55)";
  c.lineWidth = 3;
  const n = Math.floor(110 * amount);
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const r = rand(i * 1.7);
    const sp = 1400 + r * 700;
    const x = ((rand(i * 3.1) * (W + 400) - t * 160 * (0.8 + r)) % (W + 400) + (W + 400)) % (W + 400);
    const y = ((t * sp + rand(i * 5.3) * 2400) % (H + 300)) - 150;
    c.moveTo(x - 20, y);
    c.lineTo(x - 32, y + 56);
  }
  c.stroke();
}
