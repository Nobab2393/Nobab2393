// Master compositor: the whole 9:16 video is a pure function of time t.
import { LINES, LINE_LIST, TL, subtitleAt } from "./timeline";
import { drawStudio, studioCam, closeCam, memeCam, lightningFlash } from "./studio";
import { drawBorder, drawICU, T0 as BORDER_T0, workerX, B_S } from "./border";
import { BOT, TOP, drawMarket, drawWard } from "./split";
import { FULL, H, W, skull, subtitle, txt } from "./world";
import { Ctx, OL, TAU, clamp, frac, lerp, rrPath, seg, smooth } from "./util";
import { WORKER } from "./chars";
import { cycleLen, GAITS } from "./actions";

export const DURATION = TL.total;
export const FPS = 60;

export interface Sfx {
  t: number;
  k: string;
  v?: number;
}

function wipeX(ctx: Ctx, u: number, drawNext: () => void) {
  ctx.save();
  ctx.beginPath();
  const x = W * (1 - smooth(u));
  ctx.rect(x, 0, W - x, H);
  ctx.clip();
  drawNext();
  ctx.restore();
  // bright leading edge
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x - 10, 0, 10, H);
}

function diagWipe(ctx: Ctx, u: number, drawNext: () => void) {
  const k = smooth(u);
  ctx.save();
  ctx.beginPath();
  const off = lerp(-H, W + H, k);
  ctx.moveTo(off, 0);
  ctx.lineTo(W + 800, 0);
  ctx.lineTo(W + 800, H);
  ctx.lineTo(off - H * 0.6, H);
  ctx.closePath();
  ctx.clip();
  drawNext();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "#e5262e";
  ctx.beginPath();
  ctx.moveTo(off - 30, 0);
  ctx.lineTo(off + 20, 0);
  ctx.lineTo(off - H * 0.6 + 20, H);
  ctx.lineTo(off - H * 0.6 - 30, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function pip(ctx: Ctx, t: number) {
  const cx = 190;
  const cy = 300;
  const r = 168;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  drawStudio(ctx, { x: cx - r, y: cy - r, w: r * 2, h: r * 2 }, { x: 10, y: -475, z: 1.55 }, t);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.lineWidth = 12;
  ctx.strokeStyle = OL;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.fillStyle = "#e5262e";
  ctx.beginPath();
  rrPath(ctx, cx - 62, cy + r - 22, 124, 40, 12);
  ctx.fill();
  ctx.strokeStyle = OL;
  ctx.lineWidth = 4;
  ctx.stroke();
  txt(ctx, "● লাইভ", cx, cy + r - 2, 24, "#fff", 900);
}

function cupIcon(ctx: Ctx, x: number, y: number, s: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = OL;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-70, -50);
  ctx.lineTo(70, -50);
  ctx.lineTo(55, 60);
  ctx.lineTo(-55, 60);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(72, -4, 32, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = "#b8662a";
  ctx.beginPath();
  ctx.ellipse(0, -50, 70, 14, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const ph = frac(t * 0.8 + i * 0.33);
    ctx.beginPath();
    ctx.moveTo(-30 + i * 30, -70);
    ctx.bezierCurveTo(-40 + i * 30, -100 - ph * 30, -20 + i * 30, -120 - ph * 30, -30 + i * 30, -150 - ph * 30);
    ctx.strokeStyle = `rgba(255,255,255,${1 - ph})`;
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  ctx.restore();
}

function bandageIcon(ctx: Ctx, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5);
  ctx.scale(s, s);
  ctx.fillStyle = "#f2d2a8";
  ctx.strokeStyle = OL;
  ctx.lineWidth = 8;
  ctx.beginPath();
  rrPath(ctx, -110, -40, 220, 80, 38);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f9e6c8";
  ctx.fillRect(-50, -40, 100, 80);
  ctx.strokeRect(-50, -40, 100, 80);
  ctx.fillStyle = "#d9a878";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-85 + i * 10, -10 + (i % 2) * 20, 3, 0, TAU);
    ctx.arc(85 - i * 10, -10 + (i % 2) * 20, 3, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function stickers(ctx: Ctx, t: number) {
  const L5 = LINES.L5;
  const a = smooth(seg(t, L5.start + 0.2, L5.start + 0.45));
  const b = smooth(seg(t, L5.start + 0.55, L5.start + 0.8));
  const out = 1 - smooth(seg(t, L5.end + 0.1, L5.end + 0.35));
  const pop = (u: number) => (u <= 0 ? 0 : 1 + Math.sin(Math.min(1, u) * Math.PI) * 0.25 - (1 - Math.min(1, u)) * 0.4);
  if (a > 0 && out > 0) {
    ctx.save();
    ctx.globalAlpha = out;
    ctx.translate(250, 420 + Math.sin(t * 5) * 8);
    ctx.rotate(-0.15 + Math.sin(t * 7) * 0.04);
    ctx.fillStyle = "#ffe14a";
    ctx.strokeStyle = OL;
    ctx.lineWidth = 10;
    ctx.beginPath();
    rrPath(ctx, -190, -170, 380, 340, 40);
    ctx.fill();
    ctx.stroke();
    cupIcon(ctx, 0, 20, 1.05 * pop(a), t);
    txt(ctx, "নেতা: চা ☕".replace(" ☕", ""), 0, -120, 54, "#1a1024", 900);
    ctx.restore();
  }
  if (b > 0 && out > 0) {
    ctx.save();
    ctx.globalAlpha = out;
    ctx.translate(830, 420 + Math.sin(t * 5 + 2) * 8);
    ctx.rotate(0.15 + Math.sin(t * 7) * 0.04);
    ctx.fillStyle = "#ff7a7a";
    ctx.strokeStyle = OL;
    ctx.lineWidth = 10;
    ctx.beginPath();
    rrPath(ctx, -190, -170, 380, 340, 40);
    ctx.fill();
    ctx.stroke();
    bandageIcon(ctx, 0, 30, 1.1 * pop(b));
    txt(ctx, "কর্মী: ব্যান্ডেজ", 0, -120, 48, "#1a1024", 900);
    ctx.restore();
  }
}

function title(ctx: Ctx, t: number) {
  const a = smooth(seg(t, 0.15, 0.55)) * (1 - smooth(seg(t, 3.2, 3.7)));
  if (a < 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(W / 2, 250 - (1 - a) * 40);
  ctx.fillStyle = "#e5262e";
  ctx.strokeStyle = OL;
  ctx.lineWidth = 8;
  ctx.beginPath();
  rrPath(ctx, -480, -85, 960, 170, 30);
  ctx.fill();
  ctx.stroke();
  txt(ctx, "বর্ডার কামব্যাক বনাম", 0, -30, 58, "#ffffff", 900);
  txt(ctx, "ব্যান্ডেজ লীগ!", 0, 34, 66, "#ffe14a", 900);
  ctx.restore();
}

function splitFrame(ctx: Ctx, t: number, open: number) {
  const hTop = 950;
  const slide = 1 - smooth(open);
  ctx.save();
  ctx.translate(0, -slide * 1000);
  drawMarket(ctx, TOP, t);
  ctx.restore();
  ctx.save();
  ctx.translate(0, slide * 1000);
  drawWard(ctx, BOT, t);
  ctx.restore();
  // seam
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, hTop - 10 + 0, W, 30);
  ctx.fillStyle = OL;
  ctx.fillRect(0, hTop - 14, W, 4);
  ctx.fillRect(0, hTop + 20, W, 4);
  const pulse = 1 + Math.sin(t * 6) * 0.06;
  ctx.save();
  ctx.translate(W - 80, hTop + 5);
  ctx.scale(pulse * open, pulse * open);
  ctx.fillStyle = "#e5262e";
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = OL;
  ctx.stroke();
  txt(ctx, "VS", 0, 2, 40, "#fff", 900);
  ctx.restore();
  // tags
  const tag = (x: number, y: number, s: string, col: string) => {
    ctx.fillStyle = col;
    ctx.strokeStyle = OL;
    ctx.lineWidth = 6;
    ctx.beginPath();
    rrPath(ctx, x, y, 420, 70, 20);
    ctx.fill();
    ctx.stroke();
    txt(ctx, s, x + 210, y + 36, 38, "#fff", 900);
  };
  ctx.save();
  ctx.translate(0, -slide * 1000);
  tag(24, 24, "ওপারে · নিউমার্কেট", "#1f9a5a");
  ctx.restore();
  ctx.save();
  ctx.translate(0, slide * 1000);
  tag(24, 1070, "এপারে · কর্মীর ওয়ার্ড", "#d8262f");
  ctx.restore();
}

function endCard(ctx: Ctx, t: number) {
  const u = (t - TL.endCard) / 0.6;
  if (u <= 0) return;
  const s = 1 + (u < 1 ? Math.sin(Math.min(1, u) * Math.PI) * 0.12 - (1 - Math.min(1, u)) * 0.5 : 0);
  ctx.save();
  ctx.translate(W / 2, 1420);
  ctx.scale(s, s);
  ctx.globalAlpha = clamp(u * 1.5);
  ctx.fillStyle = "rgba(20,12,28,0.88)";
  ctx.strokeStyle = "#ffd92e";
  ctx.lineWidth = 8;
  ctx.beginPath();
  rrPath(ctx, -480, -190, 960, 380, 40);
  ctx.fill();
  ctx.stroke();
  txt(ctx, "আপা চায়ে চুমুক দেয়,", 0, -100, 62, "#ffffff", 900);
  txt(ctx, "কর্মীরা ব্যথানাশক ট্যাবলেট খায়!", 0, -20, 56, "#ffd92e", 900);
  skull(ctx, -60, 92, 1.1);
  // pointing-down arrows bounce
  for (let i = 0; i < 2; i++) {
    const by = 80 + Math.abs(Math.sin(t * 5 + i * 0.8)) * 16 + i * 30;
    ctx.beginPath();
    ctx.moveTo(40, by - 14);
    ctx.lineTo(70, by + 12);
    ctx.lineTo(100, by - 14);
    ctx.strokeStyle = "#ffd92e";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

export function renderVideo(ctx: Ctx, t: number) {
  ctx.fillStyle = "#101018";
  ctx.fillRect(0, 0, W, H);
  const A = LINES;
  const studio = () => drawStudio(ctx, FULL, studioCam(t), t);
  const border = () => drawBorder(ctx, FULL, t);
  const icu = () => drawICU(ctx, FULL, t);
  const meme = () => drawStudio(ctx, FULL, memeCam(t), t);
  const close = () => drawStudio(ctx, FULL, closeCam(t), t);
  let showSub = true;
  let subY = 1590;
  if (t < TL.studioEnd) {
    studio();
    if (t > TL.studioEnd - 0.22) wipeX(ctx, (t - (TL.studioEnd - 0.22)) / 0.22, border);
    title(ctx, t);
  } else if (t < TL.icuCut) {
    if (t < TL.studioEnd + 0.22) {
      studio();
      wipeX(ctx, (t - TL.studioEnd + 0.22) / 0.22, border);
    } else border();
    if (t > TL.icuCut - 0.3) diagWipe(ctx, (t - (TL.icuCut - 0.3)) / 0.3, icu);
    pip(ctx, t);
  } else if (t < TL.borderEnd) {
    icu();
    pip(ctx, t);
  } else if (t < TL.splitStart) {
    meme();
    stickers(ctx, t);
    if (t < TL.borderEnd + 0.12) {
      ctx.fillStyle = `rgba(255,255,255,${1 - (t - TL.borderEnd) / 0.12})`;
      ctx.fillRect(0, 0, W, H);
    }
  } else if (t < TL.splitEnd) {
    splitFrame(ctx, t, clamp((t - TL.splitStart) / 0.3));
    subY = 985;
  } else {
    close();
  }
  // lightning-style frame flash on punchlines
  if (t >= TL.splitEnd && t < TL.splitEnd + 0.12) {
    ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - (t - TL.splitEnd) / 0.12)})`;
    ctx.fillRect(0, 0, W, H);
  }
  // subtitles
  if (t < TL.endCard - 0.2) {
    const sub = showSub ? subtitleAt(t) : null;
    if (sub) {
      const pop = smooth((t - (sub.line.start - 0.05)) / 0.12);
      void pop;
      subtitle(ctx, sub.text, W / 2, subY, 960, 60);
    }
  }
  endCard(ctx, t);
  // fade out
  const f = smooth(seg(t, DURATION - 0.5, DURATION));
  if (f > 0) {
    ctx.fillStyle = `rgba(16,16,24,${f})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// ------------------------------------------------------------------ sound events
export function buildSfx(): Sfx[] {
  const ev: Sfx[] = [];
  const A = LINES;
  ev.push({ t: 0.05, k: "news" }, { t: TL.glassesDown + 0.25, k: "ding" });
  ev.push({ t: TL.studioEnd - 0.2, k: "whoosh" });
  ev.push({ t: A.L2.start + 1.0, k: "buzz" }, { t: A.L2.start + 1.1, k: "buzz" }, { t: A.L2.start + 1.6, k: "buzz" });
  for (let i = 0; i < 5; i++) ev.push({ t: A.L2.start + 1.2 + i * 0.28, k: "pop", v: 0.5 });
  ev.push({ t: TL.lightning, k: "thunder" });
  ev.push({ t: TL.lightning - 0.02, k: "zap" });
  ev.push({ t: A.L2.end + 0.1, k: "stab" });
  // worker footsteps: one thump per planted foot, derived from the gait phase
  {
    const S = B_S * WORKER.scale;
    const g = GAITS.strut;
    const stepLen = cycleLen(g, S) / 2;
    let prev = Math.floor((workerX(BORDER_T0 - 1) + 1640) / stepLen);
    for (let tt = BORDER_T0 - 1; tt < LINES.L3.chunkTimes[1][0] + 0.5; tt += 1 / 240) {
      const cur = Math.floor((workerX(tt) + 1640) / stepLen);
      if (cur !== prev) ev.push({ t: tt, k: "step", v: 0.7 });
      prev = cur;
    }
  }
  ev.push({ t: TL.whack - 0.28, k: "whoosh", v: 0.8 });
  ev.push({ t: TL.whack, k: "whack" }, { t: TL.whack + 0.02, k: "zap" });
  ev.push({ t: TL.whack + 0.55, k: "clatter", v: 0.6 }, { t: TL.whack + 0.82, k: "thud" });
  ev.push({ t: TL.whack + 1.0 + 1.5 * 0.92, k: "pop", v: 1 });
  ev.push({ t: TL.icuCut - 0.3, k: "siren" });
  for (let n = 0; n < 40; n++) {
    const bt = (n + 0.4) / 0.55;
    if (bt >= TL.icuCut && bt < TL.borderEnd) ev.push({ t: bt, k: "beep" });
  }
  ev.push({ t: TL.borderEnd - 0.1, k: "scratch" });
  ev.push({ t: A.L5.start + 0.25, k: "pop", v: 1 }, { t: A.L5.start + 0.6, k: "pop", v: 1 });
  ev.push({ t: TL.splitStart - 0.05, k: "whoosh" });
  ev.push({ t: TL.splitStart + 1.4, k: "bell" }, { t: TL.splitStart + 5.8, k: "bell" });
  for (let k = 0; k < 3; k++) ev.push({ t: A.L6.start - 0.5 + k * 3.6 + 1.0, k: "sip" });
  ev.push({ t: A.L7.start + 2.1 + 0.52, k: "clatter", v: 1 });
  ev.push({ t: A.L8.start - 0.1, k: "notif" });
  for (let i = 0; i < 4; i++) ev.push({ t: A.L8.start + 0.3 + i * 0.35, k: "pop", v: 0.6 });
  ev.push({ t: TL.splitEnd - 0.02, k: "whoosh" });
  ev.push({ t: A.L10.end - 0.1, k: "rim" });
  ev.push({ t: TL.endCard, k: "trombone" });
  return ev.sort((a, b) => a.t - b.t);
}
export { lightningFlash };
