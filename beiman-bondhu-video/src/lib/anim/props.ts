import { BN_FONT, OUTLINE, TAU, capsuleP, cel, clamp, ellipseP, fract, hash, lerp, polyP, rectP, shade, smooth } from "./util";

export interface Cam { x: number; y: number; zoom: number; shake: number }

/** run fn in a parallax layer that scrolls at factor f of the camera */
export function par(ctx: CanvasRenderingContext2D, cam: Cam, f: number, fn: () => void) {
  ctx.save();
  ctx.translate(cam.x * (1 - f), cam.y * (1 - f));
  fn();
  ctx.restore();
}

export function bands(ctx: CanvasRenderingContext2D, cols: string[], y0: number, y1: number, x0 = -900, x1 = 2000) {
  const h = (y1 - y0) / cols.length;
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(x0, y0 + i * h, x1 - x0, h + 1);
  });
}

export function txt(
  ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, stroke = OUTLINE,
  align: CanvasTextAlign = "center", lw = size * 0.16,
) {
  ctx.font = `800 ${size}px ${BN_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  if (stroke) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = stroke;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

export function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, col: string, sh: string) {
  const p = new Path2D();
  const parts: [number, number, number][] = [[0, 0, 46], [52, -14, 56], [108, 0, 44], [50, 14, 50], [-30, 14, 34], [130, 16, 30]];
  for (const [a, b, r] of parts) {
    p.moveTo(x + (a + r) * s, y + b * s);
    p.arc(x + a * s, y + b * s, r * s, 0, TAU);
  }
  cel(ctx, p, col, sh, { noStroke: true, depth: 14 * s });
}

export function sun(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, ray: string, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.05);
  ctx.fillStyle = ray;
  for (let i = 0; i < 14; i++) {
    ctx.rotate(TAU / 14);
    ctx.beginPath();
    ctx.moveTo(r * 1.15, -14);
    ctx.lineTo(r * (1.55 + 0.1 * Math.sin(t * 2 + i)), 0);
    ctx.lineTo(r * 1.15, 14);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.72, 0, TAU);
  ctx.fill();
}

export function bird(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, ph: number, col = "#2a2236") {
  const f = Math.sin(t * 14 + ph);
  ctx.strokeStyle = col;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, y - f * 14 * s);
  ctx.quadraticCurveTo(x - 10 * s, y - 10 * s - f * 8 * s, x, y);
  ctx.quadraticCurveTo(x + 10 * s, y - 10 * s - f * 8 * s, x + 22 * s, y - f * 14 * s);
  ctx.stroke();
}

/** swaying tree. wind pushes +x with gusts. */
export function tree(ctx: CanvasRenderingContext2D, x: number, gy: number, s: number, t: number, seed: number, col = "#3f9a4c", light = "#5bbd5d") {
  const gust = 0.5 + 0.5 * Math.sin(t * 0.7 + seed) + 0.25 * Math.sin(t * 2.3 + seed * 2);
  const sway = (6 + gust * 14) * s;
  cel(ctx, capsuleP(x, gy, x + sway * 0.4, gy - 220 * s, 24 * s, 15 * s), "#7a4e2c", "#5c3820", { depth: 8 * s });
  const cx = x + sway, cy = gy - 300 * s;
  const p = new Path2D();
  const blobs: [number, number, number][] = [[0, 0, 100], [-90, 30, 72], [90, 24, 76], [-40, -60, 70], [50, -64, 66]];
  blobs.forEach(([a, b, r], i) => {
    const k = Math.sin(t * 1.9 + seed + i) * 5 * s;
    p.moveTo(cx + a * s + k + r * s, cy + b * s);
    p.arc(cx + a * s + k, cy + b * s, r * s, 0, TAU);
  });
  cel(ctx, p, col, shade(col, 0.74), { depth: 26 * s, lw: 6 });
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(cx - 30 * s, cy - 40 * s, 26 * s, 0, TAU); ctx.fill();
}

export function leafFall(ctx: CanvasRenderingContext2D, t: number, x0: number, y0: number, gy: number, n: number, col = "#6fbf5a") {
  for (let i = 0; i < n; i++) {
    const ph = fract(t * 0.11 + hash(i * 3.1));
    const y = y0 + ph * (gy - y0);
    const x = x0 + hash(i) * 300 + ph * 120 + Math.sin(t * 2 + i * 2) * 22; // drifts with wind (+x)
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 3 + i) * 1.2);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 5, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

export function wheel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number) {
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 7;
  ctx.fillStyle = "#2a2236";
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.lineWidth = 2.5; ctx.strokeStyle = "#cfd3e0";
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * TAU) / 10;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); ctx.stroke();
  }
  ctx.fillStyle = "#cfd3e0"; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
}

export function ceilingFan(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, speed = 1, phase = 0) {
  const wob = Math.sin(t * 3) * 3 * speed;
  ctx.save();
  ctx.translate(x + wob, y);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, -300); ctx.lineTo(0, -12); ctx.stroke();
  const ang = phase + t * 11 * speed;
  ctx.fillStyle = `rgba(255,255,255,${0.12 * speed})`;
  ctx.beginPath(); ctx.ellipse(0, 0, 260, 54, 0, 0, TAU); ctx.fill();
  for (let k = 0; k < 3; k++) {
    const a = ang + (k * TAU) / 3;
    const px = Math.cos(a), py = Math.sin(a);
    const bx = px * 235, by = py * 48;
    const depth = py > 0 ? 1 : 0.85;
    ctx.fillStyle = k === 0 ? "#d9d2c3" : "#c8c0b0";
    ctx.beginPath();
    ctx.moveTo(px * 24 - py * 10, py * 6 - px * 4 * 0);
    ctx.lineTo(bx - 6 * depth, by - 10);
    ctx.lineTo(bx + 6 * depth, by + 12);
    ctx.lineTo(px * 24 + py * 10, py * 6 + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.stroke();
  }
  cel(ctx, ellipseP(0, 0, 34, 16), "#8e867a", "#6a6358", { depth: 5, lw: 5 });
  ctx.restore();
}

export function tableFan(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, s = 1) {
  const head = Math.sin(t * 0.9) * 0.5; // oscillates side to side
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  cel(ctx, rectP(-8, -70, 16, 70, 4), "#9aa0b4", "#737a8e", { depth: 4, lw: 4 });
  cel(ctx, ellipseP(0, 0, 44, 10), "#7c8296", "#5d6378", { depth: 4, lw: 4 });
  ctx.save();
  ctx.translate(0, -90);
  ctx.scale(Math.cos(head), 1);
  ctx.fillStyle = "#e9edf8";
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, TAU); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  ctx.fillStyle = "rgba(80,90,120,0.5)";
  for (let k = 0; k < 4; k++) {
    const a = t * 22 + (k * TAU) / 4;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.ellipse(Math.cos(a) * 20, Math.sin(a) * 20, 26, 9, a, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

export function chilli(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number, col = "#e1262d") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  const p = new Path2D();
  p.moveTo(-34, -4);
  p.quadraticCurveTo(0, -24, 44, 12);
  p.quadraticCurveTo(8, 4, -34, 16);
  p.closePath();
  cel(ctx, p, col, shade(col, 0.7), { depth: 5, lw: 4 });
  cel(ctx, rectP(-46, -6, 14, 22, 5), "#2f9e44", "#237a34", { depth: 3, lw: 3.5 });
  ctx.restore();
}

export function flame(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, seed: number, lean = 0.25) {
  const f = 1 + 0.18 * Math.sin(t * 13 + seed * 5) + 0.1 * Math.sin(t * 29 + seed);
  const tipX = lean * 70 * s + Math.sin(t * 9 + seed) * 8 * s;
  const layer = (w: number, h: number, col: string) => {
    const p = new Path2D();
    p.moveTo(x - w * s, y);
    p.bezierCurveTo(x - w * s * 1.1, y - h * s * 0.45 * f, x + tipX * 0.4 - w * s * 0.2, y - h * s * 0.7 * f, x + tipX * (h / 110), y - h * s * f);
    p.bezierCurveTo(x + tipX * 0.7 + w * s * 0.5, y - h * s * 0.6 * f, x + w * s * 1.1, y - h * s * 0.35, x + w * s, y);
    p.closePath();
    ctx.fillStyle = col;
    ctx.fill(p);
  };
  layer(34, 110, "#e8381b");
  layer(25, 84, "#ff8a1f");
  layer(14, 56, "#ffe14d");
  ctx.lineWidth = 4; ctx.strokeStyle = OUTLINE;
}

export function embers(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, spread: number, n: number, lift = 600) {
  for (let i = 0; i < n; i++) {
    const ph = fract(t * (0.22 + hash(i) * 0.15) + hash(i * 5.3));
    const ex = x + (hash(i * 3.7) - 0.5) * spread + ph * 180 + Math.sin(t * 3 + i) * 14; // rises, blown by wind +x
    const ey = y - ph * lift;
    ctx.globalAlpha = (1 - ph) * 0.95;
    ctx.fillStyle = i % 3 ? "#ffb02e" : "#ff5a1f";
    ctx.beginPath(); ctx.arc(ex, ey, 3 + hash(i * 9) * 4 * (1 - ph), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function steam(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, s = 1, col = "rgba(255,255,255,0.7)") {
  for (let i = 0; i < 5; i++) {
    const ph = fract(t * 0.6 + i * 0.2);
    ctx.fillStyle = col;
    ctx.globalAlpha = (1 - ph) * 0.8;
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 2 + i * 2) * 8 * s + ph * 24 * s, y - ph * 110 * s, (9 + ph * 22) * s, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function ant(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, ang: number, t: number, ph: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    const w = Math.sin(t * 24 + ph + k * 2.1) * 7;
    for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(k * 11 - 8, 0); ctx.lineTo(k * 11 - 8 + w * sd * 0.5, sd * 20 + w * 0.4); ctx.stroke();
    }
  }
  const col = "#c4231b";
  ctx.fillStyle = col;
  for (const [ex, r] of [[-22, 10], [-4, 8], [14, 11]] as [number, number][]) {
    ctx.beginPath(); ctx.arc(ex, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(22, -4); ctx.lineTo(34, -14); ctx.moveTo(22, 4); ctx.lineTo(34, 14); ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(18, -4, 2.4, 0, TAU); ctx.arc(18, 4, 2.4, 0, TAU); ctx.fill();
  ctx.restore();
}

/** several shapes unioned visually: outlines first, then fills. */
export function celUnion(ctx: CanvasRenderingContext2D, parts: Path2D[], fill: string, sh: string, depth = 20, lw = 12) {
  ctx.lineJoin = "round"; ctx.strokeStyle = OUTLINE; ctx.lineWidth = lw;
  for (const p of parts) ctx.stroke(p);
  for (const p of parts) cel(ctx, p, fill, sh, { noStroke: true, depth });
}

export interface CactusState { paste: number; fire: number; spike: number }

export function cactusParts(x: number, base: number, h: number): Path2D[] {
  const w = h * 0.2;
  return [
    capsuleP(x, base - w * 0.5, x, base - h + w * 0.5, w * 0.5, w * 0.5),
    capsuleP(x - w * 0.4, base - h * 0.42, x - w * 1.5, base - h * 0.42, w * 0.3, w * 0.3),
    capsuleP(x - w * 1.5, base - h * 0.42, x - w * 1.5, base - h * 0.66, w * 0.3, w * 0.3),
    capsuleP(x + w * 0.4, base - h * 0.55, x + w * 1.35, base - h * 0.55, w * 0.3, w * 0.3),
    capsuleP(x + w * 1.35, base - h * 0.55, x + w * 1.35, base - h * 0.8, w * 0.3, w * 0.3),
  ];
}

export function cactus(ctx: CanvasRenderingContext2D, x: number, base: number, h: number, t: number, st: CactusState) {
  const parts = cactusParts(x, base, h);
  const w = h * 0.2;
  celUnion(ctx, parts, "#3f9a54", "#2c7440", 40, 14);
  // ribs
  ctx.strokeStyle = "rgba(20,70,40,0.55)"; ctx.lineWidth = 5;
  for (const k of [-0.22, 0.2]) { ctx.beginPath(); ctx.moveTo(x + k * w, base - w); ctx.lineTo(x + k * w, base - h + w * 0.6); ctx.stroke(); }
  // chilli paste coat (rises from the bottom)
  if (st.paste > 0) {
    ctx.save();
    const clipP = new Path2D();
    for (const p of parts) clipP.addPath(p);
    ctx.clip(clipP);
    const edge = base - st.paste * (h + 40);
    const pp = new Path2D();
    pp.moveTo(x - 600, base + 40);
    pp.lineTo(x - 600, edge);
    for (let i = 0; i <= 40; i++) pp.lineTo(x - 600 + i * 30, edge + Math.sin(i * 0.9 + t * 3) * 10);
    pp.lineTo(x + 600, base + 40);
    pp.closePath();
    ctx.fillStyle = "#d6180f";
    ctx.fill(pp);
    ctx.fillStyle = "#9e0d12"; // hard shadow side (away from light)
    ctx.beginPath();
    ctx.rect(x + w * 0.1, edge - 20, w * 4, h + 100);
    ctx.fill();
    ctx.restore();
    // drips
    ctx.fillStyle = "#d6180f";
    for (let i = 0; i < 8; i++) {
      const dx = x - w * 0.4 + hash(i) * w * 0.8;
      const dy = edge + 20 + ((t * 40 + hash(i * 4) * 200) % 160);
      if (dy < base - 10) { ctx.beginPath(); ctx.ellipse(dx, dy, 6, 12, 0, 0, TAU); ctx.fill(); }
    }
  }
  // spikes (grow as paste + fire build)
  const sl = 10 + st.spike * 22;
  ctx.strokeStyle = st.paste > 0.6 ? "#ffe9a8" : "#f4f1d8";
  ctx.lineWidth = 4;
  for (let i = 0; i < 46; i++) {
    const yy = base - 40 - hash(i * 2.2) * (h - 80);
    const side = i % 2 ? 1 : -1;
    const ex = x + side * w * 0.5;
    ctx.beginPath(); ctx.moveTo(ex, yy); ctx.lineTo(ex + side * sl, yy - sl * 0.5); ctx.stroke();
  }
  // fire
  if (st.fire > 0.02) {
    const n = Math.floor(5 + st.fire * 14);
    for (let i = 0; i < n; i++) {
      const hh = hash(i * 1.7);
      const fx = x - w * 1.4 + hh * w * 2.8;
      const part = parts[i % parts.length];
      void part;
      const fy = base - h * (0.2 + hash(i * 6.1) * 0.7) * st.fire - 20;
      flame(ctx, fx, fy + 80, (0.55 + hash(i * 3) * 0.7) * st.fire, t, i, 0.3);
    }
    flame(ctx, x, base - h + 20, 1.6 * st.fire, t, 77, 0.3);
    flame(ctx, x + w * 1.35, base - h * 0.8 + 10, 1.1 * st.fire, t, 33, 0.3);
    flame(ctx, x - w * 1.5, base - h * 0.66 + 10, 1.1 * st.fire, t, 55, 0.3);
  }
}

export function blender(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, on: number, fill: number) {
  const sh = on * Math.sin(t * 60) * 3;
  ctx.save();
  ctx.translate(x + sh, y);
  cel(ctx, rectP(-60, -50, 120, 50, 12), "#3b3f5c", "#2a2d44", { depth: 8 });
  const jar = new Path2D();
  jar.moveTo(-58, -50); jar.lineTo(-74, -250); jar.lineTo(74, -250); jar.lineTo(58, -50); jar.closePath();
  ctx.fillStyle = "rgba(210,235,255,0.55)";
  ctx.fill(jar);
  ctx.save();
  ctx.clip(jar);
  ctx.fillStyle = "#d6180f";
  const lvl = -50 - fill * 170;
  ctx.fillRect(-90, lvl + Math.sin(t * 20) * 6 * on, 180, 220);
  if (on > 0) {
    ctx.strokeStyle = "#ff8a6a"; ctx.lineWidth = 6;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(0, lvl + 60, 20 + i * 18, t * 20 + i, t * 20 + i + 2.2); ctx.stroke(); }
  }
  ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = OUTLINE; ctx.stroke(jar);
  ctx.translate(0, -258 - Math.max(0, Math.sin(t * 40)) * on * 5);
  cel(ctx, rectP(-80, -12, 160, 22, 8), "#3b3f5c", "#2a2d44", { depth: 5 });
  ctx.restore();
}

export function bucket(ctx: CanvasRenderingContext2D, x: number, y: number, fill: number, t: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const p = new Path2D();
  p.moveTo(-42, -70); p.lineTo(42, -70); p.lineTo(34, 0); p.lineTo(-34, 0); p.closePath();
  cel(ctx, p, "#9aa3b8", "#727a92", { depth: 9 });
  if (fill > 0) {
    ctx.save(); ctx.clip(p);
    ctx.fillStyle = "#d6180f";
    ctx.fillRect(-50, -70 + (1 - fill) * 60 + Math.sin(t * 6) * 2, 100, 80);
    ctx.restore();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 5; ctx.stroke(p);
  }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -70, 40, Math.PI, TAU); ctx.stroke();
  ctx.restore();
}

export function clockFace(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  cel(ctx, ellipseP(x, y, r, r), "#fffaf0", "#d8cfbf", { depth: 8, lw: 7 });
  ctx.strokeStyle = OUTLINE; ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + Math.sin(a) * r * 0.82, y - Math.cos(a) * r * 0.82); ctx.lineTo(x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92); ctx.stroke();
  }
  const hand = (ang: number, len: number, w: number, col = OUTLINE) => {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ang) * len, y - Math.cos(ang) * len); ctx.stroke();
  };
  hand(t * 0.0005 + 1.2, r * 0.5, 6);
  hand(t * 0.006 + 4, r * 0.75, 4);
  const sec = Math.floor(t) + smooth((t % 1) * 6) * 0.9; // ticking second hand
  hand((sec * TAU) / 60 * 6, r * 0.85, 2.5, "#d6180f");
}

export function crossfadeRect(ctx: CanvasRenderingContext2D, a: number, col: string) {
  ctx.fillStyle = col;
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillRect(-100, -100, 1300, 2200);
  ctx.globalAlpha = 1;
}

export function stripedAwning(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c1: string, c2: string, t: number, seed: number) {
  const n = 10;
  const sw = w / n;
  for (let i = 0; i < n; i++) {
    const flap = Math.sin(t * 2.4 + i * 0.6 + seed) * 6 * (0.4 + 0.6 * (i / n));
    const p = polyP([[x + i * sw, y], [x + (i + 1) * sw, y], [x + (i + 1) * sw + 2, y + h + flap], [x + i * sw - 2, y + h + flap * 0.8]]);
    cel(ctx, p, i % 2 ? c1 : c2, shade(i % 2 ? c1 : c2, 0.78), { depth: 10, lw: 3.5 });
    ctx.fillStyle = i % 2 ? c1 : c2;
    ctx.beginPath(); ctx.arc(x + (i + 0.5) * sw, y + h + flap * 0.9, sw / 2, 0, Math.PI); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = OUTLINE; ctx.stroke();
  }
}

export { lerp };
