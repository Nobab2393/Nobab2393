import { clamp, lerp, smooth, springStep } from "./math";
import { Ctx, outlinedText, INK, cel, rrect } from "./draw";
import { chunkLine } from "./lipsync";
import { FONT, drawStudio } from "./scenes/studio";
import { drawField } from "./scenes/field";
import { drawIcu } from "./scenes/icu";
import { drawSplit } from "./scenes/split";
import type { Runtime, Shot } from "./episode";

export const LW = 1080;
export const LH = 1920;

interface Cam {
  z: number;
  fx: number;
  fy: number;
}
function camera(rt: Runtime, shot: Shot, t: number): Cam {
  const u = clamp((t - shot.start) / (shot.end - shot.start));
  const TH = rt.ev("thump");
  switch (shot.scene) {
    case "studio":
      return { z: 1 + 0.05 * u, fx: 540, fy: 960 - 160 * (0.5 * u) };
    case "closeup": {
      const k = smooth(u * 1.15);
      return { z: lerp(1.18, 1.95, k), fx: 540, fy: lerp(960, 800, k) };
    }
    case "icu": {
      const k = smooth(u);
      return { z: 1 + 0.12 * k, fx: lerp(540, 490, k), fy: lerp(960, 1050, k) };
    }
    case "field":
      return { z: 1.0 + 0.04 * u + (TH > 0 && t > TH ? 0.06 * Math.exp(-(t - TH) * 5) : 0), fx: 540, fy: 960 };
    default:
      return { z: 1, fx: 540, fy: 960 };
  }
}

function shake(rt: Runtime, t: number) {
  let sx = 0;
  let sy = 0;
  const add = (t0: number, amp: number, decay = 9) => {
    if (t0 < 0) return;
    const q = t - t0;
    if (q < 0 || q > 0.8) return;
    const e = amp * Math.exp(-q * decay);
    sx += e * Math.sin(q * 71);
    sy += e * Math.cos(q * 83);
  };
  add(rt.ev("thump"), 16);
  add(rt.ev("bonk"), 34, 7);
  add(rt.ev("lightning") + 0.12, 9);
  return { sx, sy };
}

function drawScene(ctx: Ctx, rt: Runtime, shot: Shot, t: number) {
  const env = { ctx, t, lt: t - shot.start, W: LW, H: LH, shot: shot.scene as string };
  switch (shot.scene) {
    case "field":
      return drawField(env, rt);
    case "icu":
      return drawIcu(env, rt);
    case "split":
      return drawSplit(env, rt);
    default:
      return drawStudio(env, rt);
  }
}

function subtitles(ctx: Ctx, rt: Runtime, t: number, shot: Shot) {
  const l = rt.lineAt(t - 0.0) ?? null;
  if (!l) return;
  const chunks = chunkLine(l.text, 27);
  const dur = (l.end - l.start) * 0.98;
  let cur = chunks[chunks.length - 1];
  for (const c of chunks) if (t - l.start <= c.b * dur + 0.04) { cur = c; break; }
  const startT = l.start + cur.a * dur;
  const pop = springStep((t - startT) / 0.22, 14, 8);
  ctx.save();
  ctx.font = `900 60px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const maxW = 940;
  const words = cur.text.split(/\s+/);
  const lines: string[][] = [[]];
  for (const w of words) {
    const test = [...lines[lines.length - 1], w].join(" ");
    if (ctx.measureText(test).width > maxW && lines[lines.length - 1].length) lines.push([w]);
    else lines[lines.length - 1].push(w);
  }
  // highlight mask for key words
  const mask = new Array(cur.text.length).fill(false);
  for (const k of l.keys) {
    let i = cur.text.indexOf(k);
    while (i >= 0) {
      for (let j = i; j < i + k.length; j++) mask[j] = true;
      i = cur.text.indexOf(k, i + 1);
    }
  }
  const baseY = shot.scene === "split" ? 1850 - (lines.length - 1) * 76 : 1640;
  const cx = 540;
  let consumed = 0;
  ctx.translate(cx, baseY);
  ctx.scale(0.9 + 0.1 * Math.min(1.1, pop), 0.9 + 0.1 * Math.min(1.1, pop));
  lines.forEach((ln, li) => {
    const text = ln.join(" ");
    const w = ctx.measureText(text).width;
    let x = -w / 2;
    ctx.textAlign = "left";
    ln.forEach((word, wi) => {
      const idx = cur.text.indexOf(word, consumed);
      const hl = idx >= 0 && mask.slice(idx, idx + word.length).some(Boolean);
      const piece = wi < ln.length - 1 ? word + " " : word;
      ctx.lineWidth = 13;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#120b22";
      ctx.strokeText(piece, x, li * 76);
      ctx.fillStyle = hl ? "#ffd23f" : "#ffffff";
      ctx.fillText(piece, x, li * 76);
      x += ctx.measureText(piece).width;
      if (idx >= 0) consumed = idx + word.length;
    });
  });
  ctx.restore();
}

function wrapWords(ctx: Ctx, text: string, maxW: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [""];
  for (const w of words) {
    const test = (lines[lines.length - 1] + " " + w).trim();
    if (ctx.measureText(test).width > maxW && lines[lines.length - 1]) lines.push(w);
    else lines[lines.length - 1] = test;
  }
  return lines;
}

function endCard(ctx: Ctx, rt: Runtime, t: number) {
  const t0 = rt.ep.duration - 3.2;
  if (t < t0) return;
  const q = (t - t0) / 0.45;
  const pop = springStep(q, 12, 7);
  ctx.save();
  ctx.translate(540, 330);
  ctx.scale(pop, pop);
  ctx.font = `900 58px ${FONT}`;
  const lines = wrapWords(ctx, rt.ep.endCard, 820);
  const h = lines.length * 84 + 60;
  cel(ctx, (c) => rrect(c, -480, -h / 2, 960, h, 36), "rgba(20,12,40,0.88)", null, 8, 0, "#ffd23f");
  ctx.textAlign = "left";
  lines.forEach((ln, i) => {
    const words = ln.split(" ");
    const w = ctx.measureText(ln).width;
    let x = -w / 2;
    words.forEach((word, wi) => {
      const hl = rt.ep.endCardKeys.some((k) => word.includes(k));
      const piece = wi < words.length - 1 ? word + " " : word;
      ctx.fillStyle = hl ? "#ffd23f" : "#ffffff";
      ctx.fillText(piece, x, -h / 2 + 76 + i * 84);
      x += ctx.measureText(piece).width;
    });
  });
  ctx.restore();
}

function titleChip(ctx: Ctx, rt: Runtime, t: number) {
  const a = t < 0.3 ? t / 0.3 : t > 2.6 ? 1 - (t - 2.6) / 0.4 : 1;
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `900 38px ${FONT}`;
  const w = ctx.measureText(rt.ep.title).width + 60;
  cel(ctx, (c) => rrect(c, 540 - w / 2, 18, w, 62, 18), "#ffd23f", "#d9a91f", 6, 8);
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.fillText(rt.ep.title, 540, 62);
  ctx.restore();
}

/** Renders one frame at global time t into a canvas of size pw x ph (logical 1080x1920, 9:16) */
export function renderFrame(ctx: Ctx, rt: Runtime, t: number, pw: number, ph: number) {
  ctx.save();
  ctx.scale(pw / LW, ph / LH);
  ctx.beginPath();
  ctx.rect(0, 0, LW, LH);
  ctx.clip();
  const shot = rt.shotAt(t);
  const cam = camera(rt, shot, t);
  const sk = shake(rt, t);
  ctx.save();
  ctx.translate(LW / 2 + sk.sx, LH / 2 + sk.sy);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.fx, -cam.fy);
  drawScene(ctx, rt, shot, t);
  ctx.restore();
  // impact flash on the bonk cut
  const b = rt.ev("bonk");
  if (b > 0 && t >= b - 0.02 && t < b + 0.1) {
    ctx.fillStyle = `rgba(255,255,255,${1 - (t - b + 0.02) / 0.12})`;
    ctx.fillRect(0, 0, LW, LH);
  }
  // quick whip flash on every other cut
  for (const s of rt.ep.shots) {
    const d = t - s.start;
    if (s.start > 0.1 && d >= 0 && d < 0.1 && Math.abs(s.start - b) > 0.3) {
      ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - d / 0.1)})`;
      ctx.fillRect(0, 0, LW, LH);
    }
  }
  subtitles(ctx, rt, t, shot);
  endCard(ctx, rt, t);
  titleChip(ctx, rt, t);
  ctx.restore();
}

void outlinedText;
