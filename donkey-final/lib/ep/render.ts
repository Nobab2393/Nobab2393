// Frame compositor: camera + parallax layers + subtitles. renderFrame(ctx, t) is a pure function of time.
import { Ctx, TAU, clamp, lerp, smooth, easeOut, hash, rgba, roundRect } from "./util";
import { drawActor } from "./character";
import { comedianAt, camAt, ACT_S, TIMES } from "./choreo";
import { drawFarLayer, drawBeams, drawCurtains, drawFloor, drawPatrons, drawStageProps, drawAudienceFront, crowd, GROUND } from "./world";
import { lastLine, S, E, DURATION, L } from "./voice";

export const WIDTH = 1080;
export const HEIGHT = 1920;
const FONT = '"Noto Sans Bengali", "Hind Siliguri", sans-serif';

interface Tok { w: string; hi: boolean; sp: boolean }
function tokens(sub: string): Tok[] {
  const out: Tok[] = [];
  let hi = false;
  let cur = "";
  let pend = false;
  let tokSp = false;
  const flush = () => {
    if (cur) out.push({ w: cur, hi, sp: tokSp });
    cur = "";
  };
  for (const ch of sub) {
    if (ch === "{") flush(), (hi = true);
    else if (ch === "}") flush(), (hi = false);
    else if (ch === " ") flush(), (pend = true);
    else {
      if (!cur) {
        tokSp = pend;
        pend = false;
      }
      cur += ch;
    }
  }
  flush();
  return out;
}

function subtitle(ctx: Ctx, t: number) {
  const line = lastLine(t);
  if (!line) return;
  const st = S[line.id];
  const en = E[line.id];
  if (t < st - 0.03 || t > en + 0.45) return;
  const a = clamp((t - (st - 0.03)) / 0.1) * clamp(1 - (t - (en + 0.2)) / 0.25);
  const size = 60;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "left";
  const toks = tokens(line.sub);
  const maxW = 940;
  const space = ctx.measureText(" ").width + 4;
  const lines: { toks: Tok[]; w: number }[] = [];
  let cur: Tok[] = [];
  let cw = 0;
  for (const k of toks) {
    const w = ctx.measureText(k.w).width;
    if (cur.length && k.sp && cw + space + w > maxW) {
      lines.push({ toks: cur, w: cw });
      cur = [];
      cw = 0;
    }
    cw += (cur.length && k.sp ? space : 0) + w;
    cur.push(k);
  }
  if (cur.length) lines.push({ toks: cur, w: cw });
  const lh = size * 1.32;
  const base = 1866 - (lines.length - 1) * lh;
  const pop = 1 + 0.06 * Math.max(0, 1 - (t - st) / 0.18);
  // speaker tag chip
  const tag = line.role === "doc" ? "ডাক্তার" : line.role === "friend" ? "ফ্রেন্ড" : "";
  ctx.translate(540, 0);
  ctx.scale(pop, pop);
  ctx.translate(-540, 0);
  lines.forEach((ln, li) => {
    let x = 540 - ln.w / 2;
    const y = base + li * lh;
    for (let ki = 0; ki < ln.toks.length; ki++) {
      const k = ln.toks[ki];
      const nxt = ln.toks[ki + 1];
      ctx.lineJoin = "round";
      ctx.lineWidth = 16;
      ctx.strokeStyle = "#120a1c";
      ctx.strokeText(k.w, x, y);
      ctx.fillStyle = k.hi ? "#ffd62e" : "#ffffff";
      ctx.fillText(k.w, x, y);
      x += ctx.measureText(k.w).width + (nxt && nxt.sp ? space : 0);
    }
  });
  if (tag) {
    ctx.font = `800 34px ${FONT}`;
    const tw = ctx.measureText(tag).width + 40;
    const ty = base - size - 44;
    ctx.fillStyle = line.role === "doc" ? "#e5483c" : "#4de1c1";
    roundRect(ctx, 540 - tw / 2, ty - 34, tw, 52, 26);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#120a1c";
    ctx.stroke();
    ctx.fillStyle = line.role === "doc" ? "#fff" : "#120a1c";
    ctx.textAlign = "center";
    ctx.fillText(tag, 540, ty + 4);
  }
  ctx.restore();
}

function laughPopups(ctx: Ctx, t: number) {
  const t0 = E.pl9 + 0.55;
  if (t < t0 || t > t0 + 3.9) return;
  const words = ["হা হা হা!", "হাহাহা", "ওরে বাবা!", "হো হো!", "হা হা!"];
  const cols = ["#ffd62e", "#ff5fa2", "#4de1c1", "#ffffff", "#9fb4ff"];
  for (let i = 0; i < 14; i++) {
    const st = t0 + i * 0.26;
    const u = (t - st) / 1.0;
    if (u < 0 || u > 1) continue;
    const x = 120 + hash(i * 3.1) * 840;
    const y = 1640 - u * 260 - hash(i + 2) * 120;
    const sc = (0.7 + easeOut(clamp(u * 4)) * 0.5) * (0.8 + hash(i + 9) * 0.5);
    ctx.save();
    ctx.globalAlpha = clamp(1 - Math.max(0, u - 0.6) / 0.4);
    ctx.translate(x, y);
    ctx.rotate((hash(i + 6) - 0.5) * 0.5 + Math.sin(t * 14 + i) * 0.06);
    ctx.scale(sc, sc);
    ctx.font = `800 64px ${FONT}`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#120a1c";
    const w = words[i % words.length];
    ctx.strokeText(w, 0, 0);
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillText(w, 0, 0);
    ctx.restore();
  }
}

function dust(ctx: Ctx, t: number, t0: number, x: number, n: number, dir: number) {
  const u = (t - t0) / 0.7;
  if (u < 0 || u > 1) return;
  for (let i = 0; i < n; i++) {
    const a = hash(i + x) ;
    const px = x + dir * (a * 150 + u * (80 + hash(i + 3) * 140));
    const py = GROUND + 14 - u * (30 + hash(i + 5) * 60) + 40 * u * u;
    const r = (14 + hash(i + 7) * 20) * (0.5 + u * 1.2);
    ctx.fillStyle = `rgba(230,210,190,${0.55 * (1 - u)})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = `rgba(60,40,50,${0.5 * (1 - u)})`;
    ctx.stroke();
  }
}

export function renderFrame(ctx: Ctx, t: number, W = WIDTH, H = HEIGHT) {
  ctx.save();
  ctx.scale(W / WIDTH, H / HEIGHT);
  ctx.fillStyle = "#0b0818";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const fr = comedianAt(t);
  const cam = camAt(t, fr.px);
  const c = crowd(t);
  const A = fr.actor;
  const layer = (p: number, fn: () => void) => {
    ctx.save();
    ctx.translate(540, 960);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-(540 + (cam.x - 540) * p), -(960 + (cam.y - 960) * p));
    fn();
    ctx.restore();
  };
  layer(0.7, () => drawFarLayer(ctx, t));
  layer(0.9, () => drawCurtains(ctx, t, c.laugh));
  layer(1, () => {
    drawBeams(ctx, t, fr.px);
    drawFloor(ctx, t, fr.px, c.laugh);
    drawPatrons(ctx, t);
    drawStageProps(ctx, t, c.laugh, fr.px);
    // contact shadows under feet (follow the exact contact points; fade when the foot lifts)
    if (A.pose.legMode < 0.5 && fr.lie < 0.3) {
      for (const f of fr.feetWorld) {
        const k = clamp(1 - f.lift / 60);
        ctx.fillStyle = `rgba(8,4,18,${0.2 + 0.4 * k})`;
        ctx.beginPath();
        ctx.ellipse(f.x + 8, GROUND + 4, 44 * (0.6 + 0.4 * k), 11 * (0.6 + 0.4 * k), 0, 0, TAU);
        ctx.fill();
      }
    }
    // cast shadow from the key light (upper-left): stretches right/back, shrinks as he jumps, flat ellipse when lying
    ctx.save();
    const heightK = clamp(1 - fr.air / 260);
    ctx.globalAlpha = 1;
    if (fr.lie > 0.5) {
      ctx.fillStyle = "#2a1520";
      ctx.beginPath();
      ctx.ellipse(A.x + 40, GROUND + 14, 380, 26, 0, 0, TAU);
      ctx.fill();
    } else {
      ctx.translate(A.x, GROUND + 6);
      ctx.transform(1, 0, -0.34, 0.13, 0, 0);
      drawActor(ctx, { ...A, x: 0, y: 0, mono: heightK > 0.7 ? "#2a1520" : "#3a2028", feet: A.feet });
    }
    ctx.restore();
    // glossy floor reflection (mirrors the pose, faint)
    ctx.save();
    ctx.beginPath();
    ctx.rect(-400, GROUND + 6, 1900, 150);
    ctx.clip();
    ctx.globalAlpha = 0.14;
    ctx.translate(0, GROUND * 2 + 12);
    ctx.scale(1, -1);
    drawActor(ctx, A);
    ctx.restore();
    // the comedian
    drawActor(ctx, A);
    dust(ctx, t, TIMES.tD + 0.43, A.x, 8, -1);
    dust(ctx, t, TIMES.tD + 0.43, A.x + 80, 8, 1);
    dust(ctx, t, TIMES.tGet + 0.28, A.x, 6, 1);
  });
  layer(1.18, () => drawAudienceFront(ctx, t));
  ctx.restore();

  // ---------- screen-space overlay ----------
  ctx.save();
  ctx.scale(W / WIDTH, H / HEIGHT);
  // vignette (flat-ish edge darkening)
  const vg = ctx.createRadialGradient(540, 960, 600, 540, 960, 1250);
  vg.addColorStop(0, "rgba(8,4,20,0)");
  vg.addColorStop(1, "rgba(8,4,20,0.5)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // title + live bug
  const tt = smooth((t - 0.15) / 0.4) * (1 - smooth((t - 3.6) / 0.5));
  if (tt > 0.01) {
    ctx.save();
    ctx.globalAlpha = tt;
    ctx.translate(540, 118 + (1 - tt) * -20);
    ctx.font = `800 66px ${FONT}`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = 16;
    ctx.strokeStyle = "#120a1c";
    ctx.strokeText("গাধাদের ফাইনাল ম্যাচ!", 0, 0);
    ctx.fillStyle = "#ffd62e";
    ctx.fillText("গাধাদের ফাইনাল ম্যাচ!", 0, 0);
    ctx.restore();
  }
  ctx.save();
  ctx.font = `800 30px ${FONT}`;
  ctx.textAlign = "left";
  if (Math.sin(t * 4.2) > -0.35) {
    ctx.fillStyle = "#e5483c";
    ctx.beginPath();
    ctx.arc(52, 1020 - 1020 + 56, 12, 0, TAU);
    ctx.fill();
  }
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#120a1c";
  ctx.strokeText("LIVE", 74, 67);
  ctx.fillStyle = "#fff";
  ctx.fillText("LIVE", 74, 67);
  ctx.restore();
  laughPopups(ctx, t);
  subtitle(ctx, t);
  // fades
  const fade = Math.max(1 - smooth(t / 0.3), smooth((t - (DURATION - 0.7)) / 0.7));
  if (fade > 0.001) {
    ctx.fillStyle = `rgba(8,4,18,${fade})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
  ctx.restore();
  void lerp; void rgba; void L;
}
