import { clamp, easeBack, easeOut, rnd, smooth } from "./math";
import { drawCharacter, drawNote, HERO, ROOMIE } from "./rig";
import {
  applyLayer, BED, drawBed, drawCeiling, drawDesk, drawEasel, drawFloor, drawForeground, drawShaft, drawWall,
  GROUND, H, W,
} from "./world";
import { evalFrame, noteDraw, NOTES, T, type Frame } from "./director";
import { DURATION, subtitleAt } from "./script";

export const FONT = "'Baloo Da 2', 'Hind Siliguri', 'Noto Sans Bengali', 'Kalpurush', 'Noto Emoji', sans-serif";

export interface RenderInfo {
  frame: Frame;
}

function lightK(x: number) {
  // window light patch on the floor: brighter inside, slightly cooler outside
  return smooth((x - 360) / 120) * (1 - smooth((x - 780) / 140));
}

export function renderFrame(ctx: CanvasRenderingContext2D, t: number, pxW: number): RenderInfo {
  const f = evalFrame(t);
  const k = pxW / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#f2d9a6";
  ctx.fillRect(0, 0, W, H);

  // ---- wall layer (slower parallax) ----
  ctx.save();
  applyLayer(ctx, f.cam, 0.94);
  drawWall(ctx, f.world, f.cam.x);
  ctx.restore();

  // ---- ceiling layer (nearer than wall) ----
  ctx.save();
  applyLayer(ctx, f.cam, 1.0);
  drawCeiling(ctx, f.world);
  ctx.restore();

  // ---- action layer ----
  ctx.save();
  applyLayer(ctx, f.cam, 1.0);
  drawFloor(ctx, f.world);
  drawShaft(ctx, f.world);
  drawDesk(ctx, f.world);
  drawBed(ctx, f.world);
  // notes that already landed lie on the floor (state persists)
  for (const n of NOTES) {
    const d = noteDraw(n, t);
    if (d && d.flat >= 1) drawFlyingNote(ctx, n.value, d.x, d.y, d.rot, 1, 0.38);
  }
  drawEasel(ctx, f.world);

  // roommate (sits on the bed) — lit from the window, slightly cooler this far from the patch
  const rm = f.roomie;
  drawCharacter(ctx, ROOMIE, rm.pose, rm.face, {
    x: rm.x, y: rm.y, facing: rm.facing, t, lagX: rm.lagX, lagY: rm.lagY, blink: rm.blink, mouth: rm.mouth,
    tint: "#6c78b8", tintAmt: 0.14, props: rm.props, seed: rm.seed, shadowAlpha: 0.0,
  });
  // sitting contact shadow on mattress
  // hero
  const hr = f.hero;
  if (hr.visible) {
    const lk = lightK(hr.x);
    drawCharacter(ctx, HERO, hr.pose, hr.face, {
      x: hr.x, y: hr.y, facing: hr.facing, t, lagX: hr.lagX, lagY: hr.lagY, blink: hr.blink, mouth: hr.mouth,
      tint: "#6c78b8", tintAmt: 0.17 * (1 - lk), props: hr.props, seed: hr.seed,
    });
  }
  // dust
  for (const d of f.dust) {
    ctx.globalAlpha = d.a;
    ctx.fillStyle = "#f6e7c6";
    ctx.strokeStyle = "#a98a5a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // airborne notes (in front of characters)
  for (const n of NOTES) {
    const d = noteDraw(n, t);
    if (d && d.flat < 1) drawFlyingNote(ctx, n.value, d.x, d.y, d.rot, 1, 1 - d.flat * 0.62);
  }
  ctx.restore();

  // ---- foreground (fastest parallax) ----
  ctx.save();
  applyLayer(ctx, f.cam, 1.32);
  drawForeground(ctx, f.world);
  ctx.restore();

  drawOverlays(ctx, f, t);
  return { frame: f };
}

function drawFlyingNote(ctx: CanvasRenderingContext2D, value: number, x: number, y: number, rot: number, s: number, flatY: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, flatY);
  drawNote(ctx, value, 116, 56, 0);
  ctx.restore();
}

// =====================================================================
// screen-space overlays
// =====================================================================
function strokedText(ctx: CanvasRenderingContext2D, txt: string, x: number, y: number, fill: string, stroke = "#1b1326", lw = 14) {
  ctx.lineJoin = "round";
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(txt, x, y);
}

function chip(ctx: CanvasRenderingContext2D, txt: string, cx: number, cy: number, p: number, rot: number, bg = "#fff", fg = "#1b1326", size = 44) {
  if (p <= 0) return;
  const s = easeBack(p);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot + Math.sin(p * 40) * 0.02 * (1 - p));
  ctx.scale(s, s);
  ctx.font = `800 ${size}px ${FONT}`;
  const w = ctx.measureText(txt).width + 44;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -size * 0.85, w, size * 1.5, 22);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = "#1b1326";
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(txt, 0, size * 0.28);
  ctx.restore();
}

function stick(t: number, t0: number, t1: number) {
  if (t < t0 || t > t1) return 0;
  const inn = clamp((t - t0) / 0.28);
  const out = clamp((t1 - t) / 0.2);
  return Math.min(inn, out);
}

function drawOverlays(ctx: CanvasRenderingContext2D, f: Frame, t: number) {
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // boom flash
  if (t > 0.06 && t < 0.2) {
    ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - (t - 0.06) / 0.14)})`;
    ctx.fillRect(0, 0, W, H);
  }
  // speed lines on the sprint
  if (f.speedLines) {
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    for (let i = 0; i < 16; i++) {
      const y = 380 + rnd(i * 3.3) * 1100;
      const sp = 3000 + rnd(i) * 2500;
      const x = W - ((t * sp + rnd(i * 7) * 3000) % 2600) + 400;
      const len = 140 + rnd(i * 9) * 220;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
  }

  // ---- hook banner (red, huge) ----
  if (t > 0.12 && t < 5.3) {
    const u = clamp((t - 0.12) / 0.3);
    const sc = 1 + (1 - easeOut(u)) * 1.6 + Math.sin(t * 5) * 0.012;
    const fade = 1 - clamp((t - 4.95) / 0.35);
    ctx.save();
    ctx.globalAlpha = fade * clamp(u * 2);
    ctx.translate(W / 2 + Math.sin(t * 60) * (t < 0.7 ? 6 : 0), 330);
    ctx.scale(sc, sc);
    // comic starburst
    if (t < 0.9) {
      ctx.fillStyle = "#ffe14a";
      ctx.strokeStyle = "#1b1326";
      ctx.lineWidth = 8;
      ctx.beginPath();
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const r = i % 2 ? 330 : 470;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.42);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.font = `800 64px ${FONT}`;
    strokedText(ctx, "পকেটে ২০৳", -250, -6, "#ff2335", "#ffffff", 16);
    ctx.font = `800 50px ${FONT}`;
    strokedText(ctx, "|", -60, -4, "#ffffff", "#1b1326", 12);
    ctx.font = `800 64px ${FONT}`;
    strokedText(ctx, "টার্গেট ২,০০,০০০৳", 235, -6, "#ff2335", "#ffffff", 16);
    ctx.restore();
  }

  // ---- story stickers (emoji + text pops) ----
  chip(ctx, "🏠 মেস ভাড়া", 300, 470, stick(t, T.mess, T.mess + 1.5), -0.08, "#ffe9a8");
  chip(ctx, "🍛 ডাল-ভাত", 790, 440, stick(t, T.mess + 0.7, T.mess + 2.0), 0.07, "#c8f3d0");
  chip(ctx, "🫘 কিডনি? না!", 540, 400, stick(t, T.kidney, T.kidney + 1.3), -0.04, "#ffc6cf");
  chip(ctx, "📱🔥 সোশ্যাল মিডিয়া পাওয়ার", 540, 400, stick(t, T.social, T.social + 1.6), 0.03, "#ffe14a");
  chip(ctx, "🙏 একটাই আবদার", 540, 430, stick(t, T.abdar, T.abdar + 1.6), -0.04, "#ffd6e8");
  chip(ctx, "☕ এক কাপ চা", 760, 520, stick(t, T.cup, T.cup + 1.2), 0.06, "#fff0cc");
  const amt: [string, number, string][] = [["১০৳", T.n10, "#f6a091"], ["২০৳", T.n20, "#e3c98c"], ["৫০৳", T.n50, "#a5e0b1"], ["১০০৳", T.n100, "#cdb6f2"]];
  amt.forEach(([s, t0, bg], i) => chip(ctx, s, 150 + i * 255, 440, stick(t, t0, 18.6), (i % 2 ? 1 : -1) * 0.07, bg, "#1b1326", 58));
  chip(ctx, "🏆 DAILY LEADERBOARD", 540, 430, stick(t, T.lb, T.lb + 3.8), -0.03, "#ffe14a", "#1b1326", 46);

  // ---- Day-1 CTA header + pinned QR card ----
  if (t > 24.0) {
    const u = clamp((t - 24.0) / 0.4);
    ctx.save();
    ctx.globalAlpha = clamp(u * 2);
    ctx.translate(W / 2, 270 - (1 - easeBack(u)) * -60);
    const pulse = 1 + Math.sin(t * 6) * 0.015;
    ctx.scale(pulse, pulse);
    ctx.font = `800 54px ${FONT}`;
    strokedText(ctx, "Day 1:", -300, 0, "#ffe14a", "#1b1326", 14);
    strokedText(ctx, "পিন কমেন্টে QR কোড", 60, 0, "#ffffff", "#1b1326", 14);
    strokedText(ctx, "স্ক্যান করুন! 👇", 0, 66, "#ffe14a", "#1b1326", 14);
    ctx.restore();
    const cu = clamp((t - 24.9) / 0.5);
    void cu; // Real QR is composited at full resolution by the exporter.
  }

  // ---- subtitles ----
  drawSubtitle(ctx, t);

  // ---- end of loop fade ----
  if (t > DURATION - 0.15) {
    ctx.fillStyle = `rgba(27,19,38,${(t - (DURATION - 0.15)) / 0.15})`;
    ctx.fillRect(0, 0, W, H);
  }
  void BED;
  void GROUND;
}

function drawSubtitle(ctx: CanvasRenderingContext2D, t: number) {
  const sub = subtitleAt(t);
  if (!sub) return;
  const size = 62;
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const text = sub.text;
  // highlight mask for key words
  const mask = new Array(text.length).fill(false);
  for (const k of sub.keys) {
    const i = text.indexOf(k);
    if (i >= 0) for (let j = i; j < i + k.length; j++) mask[j] = true;
  }
  // Keep combining marks with their Bengali grapheme when highlighting.
  for (const g of new Intl.Segmenter("bn", {granularity:"grapheme"}).segment(text)) {
    const end = g.index + g.segment.length;
    if (mask.slice(g.index,end).some(Boolean)) for (let j=g.index;j<end;j++) mask[j]=true;
  }
  // split into words with their offsets
  const words: { s: string; i: number }[] = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) words.push({ s: m[0], i: m.index });
  const maxW = 960;
  const space = ctx.measureText(" ").width;
  const runsOf = (w: { s: string; i: number }) => {
    const runs: { s: string; hi: boolean }[] = [];
    for (let j = 0; j < w.s.length; ) {
      const hi = mask[w.i + j];
      let e = j;
      while (e < w.s.length && mask[w.i + e] === hi) e++;
      runs.push({ s: w.s.slice(j, e), hi });
      j = e;
    }
    return runs;
  };
  const lines: { w: { s: string; i: number }[]; width: number }[] = [];
  let cur: { s: string; i: number }[] = [];
  let curW = 0;
  for (const w of words) {
    const ww = ctx.measureText(w.s).width;
    if (cur.length && curW + space + ww > maxW) {
      lines.push({ w: cur, width: curW });
      cur = [];
      curW = 0;
    }
    curW += (cur.length ? space : 0) + ww;
    cur.push(w);
  }
  if (cur.length) lines.push({ w: cur, width: curW });
  const lh = size * 1.28;
  const baseY = 1585 - ((lines.length - 1) * lh) / 2;
  const pop = 1 + (1 - easeOut(clamp(sub.p * 10))) * 0.08;
  ctx.save();
  ctx.translate(W / 2, 1585);
  ctx.scale(pop, pop);
  ctx.translate(-W / 2, -1585);
  lines.forEach((ln, li) => {
    let x = (W - ln.width) / 2;
    const y = baseY + li * lh;
    ln.w.forEach((w, wi) => {
      if (wi) x += space;
      for (const r of runsOf(w)) {
        const rw = ctx.measureText(r.s).width;
        strokedText(ctx, r.s, x, y, r.hi ? "#ffe14a" : "#ffffff", "#1b1326", 15);
        x += rw;
      }
    });
  });
  ctx.restore();
}
