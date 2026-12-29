import { W, H, DUR, LINES, SCENES, sceneIndex } from "./script";
import { renderStudio, renderEndCard, narrator, NARR_BLINKS, FONT, STUDIO_LIGHT, pillTimes } from "./studioScene";
import { drawFieldWorld, T0 as T2, fieldSfx } from "./fieldScene";
import { drawSplit, T0 as T3, splitSfx } from "./splitScene";
import { actorDraw } from "./stage";
import { NARRATOR } from "./characters";
import { INK, TAU, backOut } from "./core";

export { W, H, DUR, LINES };

function drawPip(c: CanvasRenderingContext2D, t: number, cx: number, cy: number, r: number, born: number) {
  const k = backOut(Math.min(1, Math.max(0, (t - born) / 0.45)));
  if (k <= 0) return;
  c.save(); c.translate(cx, cy); c.scale(k, k); c.translate(-cx, -cy);
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.save(); c.clip();
  c.fillStyle = "#3a4f8a"; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  c.fillStyle = "rgba(255,224,150,0.18)"; c.beginPath(); c.ellipse(cx - 20, cy, r * 0.8, r, 0, 0, TAU); c.fill();
  const env = { t, light: STUDIO_LIGHT, wind: 0, shadowCol: "#1a2142" };
  actorDraw(c, NARRATOR, (tt) => narrator(tt, cx, cy + 505 * (r * 0.0043) - r * 0.1, r * 0.0043), t, env, { blinks: NARR_BLINKS, shadow: false });
  c.restore();
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.lineWidth = 16; c.strokeStyle = INK; c.stroke(); c.lineWidth = 8; c.strokeStyle = "#ffe14a"; c.stroke();
  c.restore();
}

const strip = (w: string) => w.replace(/[!?,;—'’‘।:]/g, "");
export function drawSubs(c: CanvasRenderingContext2D, t: number) {
  const i = LINES.findIndex((l) => t >= l.t0 - 0.05 && t <= l.t1 + 0.35);
  if (i < 0) return;
  const l = LINES[i];
  const pop = Math.min(1, (t - l.t0 + 0.05) / 0.12);
  const words = l.text.split(" ");
  c.save(); c.font = `900 60px ${FONT}`; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  const space = c.measureText(" ").width;
  const rows: { w: string; x: number; width: number; hl: boolean }[][] = [[]];
  let x = 0;
  for (const w of words) {
    const width = c.measureText(w).width;
    if (x + width > 940 && rows[rows.length - 1].length) { rows.push([]); x = 0; }
    rows[rows.length - 1].push({ w, x, width, hl: l.hl.some((h) => strip(h) === strip(w)) });
    x += width + space;
  }
  const lh = 82, baseY = 1838 - (rows.length - 1) * lh;
  c.translate(540, baseY); c.scale(0.92 + 0.08 * pop, 0.92 + 0.08 * pop); c.globalAlpha = Math.min(1, pop + 0.2);
  rows.forEach((row, ri) => {
    const rw = row[row.length - 1].x + row[row.length - 1].width;
    row.forEach((wd) => {
      const px = wd.x - rw / 2, py = ri * lh;
      c.textAlign = "left"; c.lineWidth = 18; c.strokeStyle = "#140c20"; c.strokeText(wd.w, px, py);
      c.fillStyle = wd.hl ? "#ffe14a" : "#ffffff"; c.fillText(wd.w, px, py);
    });
  });
  c.restore();
}

export function renderEpisode(c: CanvasRenderingContext2D, t: number, subs = true) {
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
  const si = sceneIndex(t);
  if (si === 0) renderStudio(c, t, 1);
  else if (si === 1) { drawFieldWorld(c, t - T2); drawPip(c, t, 880, 300, 185, SCENES[1]); }
  else if (si === 2) { drawSplit(c, t - T3); drawPip(c, t, 540, 960, 150, SCENES[2] + 0.2); }
  else { renderStudio(c, t, 4); renderEndCard(c, t); }
  for (const tc of SCENES.slice(1, 4)) { const d = t - tc; if (d >= 0 && d < 0.22) { c.fillStyle = `rgba(255,255,255,${0.85 * (1 - d / 0.22)})`; c.fillRect(0, 0, W, H); } }
  if (subs) drawSubs(c, t);
  c.restore();
}

export type Sfx = [number, string, number?];
export const SFX: Sfx[] = (() => {
  const o: Sfx[] = [
    [0.05, "sting"], [0.5, "click", 0.7], [0.95, "swish", 0.6], [6.2, "zap"], [6.25, "thunder"], [6.9, "cheer"], [7.35, "pop"],
    [33.7, "swish", 0.6], [37.0, "slap", 0.3], [37.25, "slap", 0.3], [39.05, "swish", 0.6], [40.9, "swish", 0.6], [41.4, "ding"], [41.8, "wah", 0.8],
    ...fieldSfx, ...splitSfx,
  ];
  pillTimes().forEach((tt) => o.push([tt, "tink", 0.7]));
  return o.filter((e) => e[0] < DUR).sort((a, b) => a[0] - b[0]);
})();
export const MOOD_AT = (t: number) => sceneIndex(t);
