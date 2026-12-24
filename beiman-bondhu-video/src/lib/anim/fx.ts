import { Phrase } from "./face";
import { txt } from "./props";
import { BN_FONT, OUTLINE, TAU, clamp, hash, smooth } from "./util";

const chunkCache = new Map<string, string[]>();
function chunks(text: string, max = 30): string[] {
  const k = text + max;
  const c = chunkCache.get(k);
  if (c) return c;
  const words = text.split(/\s+/);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max && cur) {
      out.push(cur);
      cur = w;
    } else cur = (cur + " " + w).trim();
  }
  if (cur) out.push(cur);
  chunkCache.set(k, out);
  return out;
}

/** Bold subtitles: thick white letters, dark outline, key words yellow. Shown in the bottom band. */
export function drawSubtitle(ctx: CanvasRenderingContext2D, phrases: Phrase[], t: number, y = 1730) {
  const ph = phrases.find((p) => t >= p.t0 - 0.05 && t <= p.t1 + 0.35);
  if (!ch(ph)) return;
  const p = ph as Phrase;
  const parts = chunks(p.text, 30);
  const totalChars = parts.reduce((s, x) => s + x.length, 0);
  const u = clamp((t - p.t0) / (p.t1 - p.t0), 0, 0.9999);
  let acc = 0;
  let idx = 0;
  for (let i = 0; i < parts.length; i++) {
    if (u * totalChars < acc + parts[i].length) { idx = i; break; }
    acc += parts[i].length;
    idx = i;
  }
  // show two lines at a time (current + the next) to keep reading comfortable
  const pair = [parts[idx], parts[idx + 1]].filter(Boolean) as string[];
  const hl = new Set((p.hl ?? []).map((w) => w.replace(/[!?,।.…'"]/g, "")));
  const size = 60;
  ctx.font = `900 ${size}px ${BN_FONT}`;
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  pair.forEach((line, li) => {
    const words = line.split(" ");
    const widths = words.map((w) => ctx.measureText(w + " ").width);
    const total = widths.reduce((a, b) => a + b, 0);
    let x = 540 - total / 2;
    const yy = y + li * 78;
    words.forEach((w, i) => {
      const yellow = hl.has(w.replace(/[!?,।.…'"]/g, ""));
      ctx.textAlign = "left";
      ctx.lineWidth = 15;
      ctx.strokeStyle = "#140a1c";
      ctx.strokeText(w, x, yy);
      ctx.fillStyle = yellow ? "#ffd60a" : (li === 0 ? "#ffffff" : "rgba(255,255,255,0.78)");
      ctx.fillText(w, x, yy);
      x += widths[i];
    });
  });
}
function ch(p: Phrase | undefined) { return !!p; }

export function fitText(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, maxW: number, fill: string, stroke = OUTLINE) {
  ctx.font = `900 ${size}px ${BN_FONT}`;
  const w = ctx.measureText(s).width;
  const k = Math.min(1, maxW / w);
  txt(ctx, s, x, y, size * k, fill, stroke);
}

export function speedLines(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, alpha: number, col = "#ffffff") {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = col;
  const n = 44;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.floor(t * 24) * 0.37 * hash(i);
    const r0 = 380 + hash(i * 3 + Math.floor(t * 24)) * 260;
    const r1 = 1500;
    const w = 0.018 + hash(i * 7) * 0.02;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
    ctx.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
    ctx.fill();
  }
  ctx.restore();
}

export function vignette(ctx: CanvasRenderingContext2D, a: number, col = "0,0,0") {
  const g = ctx.createRadialGradient(540, 960, 600, 540, 960, 1300);
  g.addColorStop(0, `rgba(${col},0)`);
  g.addColorStop(1, `rgba(${col},${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1080, 1920);
}

/** RGB-split + sliced displacement, done on raw pixels (call with identity transform). */
export function glitch(ctx: CanvasRenderingContext2D, t: number, amt: number) {
  if (amt <= 0.01) return;
  const c = ctx.canvas;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const W = c.width, H = c.height;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const sy = Math.floor(hash(i * 3.1 + Math.floor(t * 12)) * H);
    const sh = Math.floor((0.02 + hash(i * 5.7 + Math.floor(t * 12)) * 0.08) * H);
    const dx = (hash(i * 9.3 + Math.floor(t * 12)) - 0.5) * 0.18 * W * amt;
    ctx.drawImage(c, 0, sy, W, sh, dx, sy, W, sh);
  }
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.25 * amt;
  ctx.drawImage(c, 8 * amt, 0);
  ctx.drawImage(c, -8 * amt, 0);
  ctx.restore();
}

/** simple cartoon troll face for the meme cards */
export function trollFace(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#fff6e6";
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(0, 0, 120, 112, 0, 0, TAU); ctx.fill(); ctx.stroke();
  // brows
  ctx.lineWidth = 10; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-90, -52); ctx.quadraticCurveTo(-52, -94, -14, -50); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, -44); ctx.quadraticCurveTo(54, -84, 92, -54); ctx.stroke();
  // eyes
  ctx.lineWidth = 6;
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.ellipse(-50, -24, 24, 30, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(52, -24, 24, 30, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = OUTLINE;
  ctx.beginPath(); ctx.arc(-44, -20, 9, 0, TAU); ctx.arc(58, -20, 9, 0, TAU); ctx.fill();
  // grin
  ctx.fillStyle = "#fff"; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-98, 20); ctx.quadraticCurveTo(0, 150, 98, 14); ctx.quadraticCurveTo(0, 60, -98, 20); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function memeCard(ctx: CanvasRenderingContext2D, x: number, y: number, rot: number, pop: number, draw: () => void, w = 420, h = 360) {
  if (pop <= 0) return;
  const k = 1 + 0.18 * Math.sin(clamp(pop, 0, 1) * Math.PI) ; // bounce-in
  const s = smooth(pop) * k;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot + Math.sin(pop * 9) * 0.04 * (1 - pop));
  ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(-w / 2 + 12, -h / 2 + 14, w, h);
  ctx.fillStyle = "#fffdf5";
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.lineWidth = 8; ctx.strokeStyle = OUTLINE;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.save();
  ctx.beginPath(); ctx.rect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16); ctx.clip();
  draw();
  ctx.restore();
  ctx.restore();
}
