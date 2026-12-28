import { CAST } from "./cast";
import { basePose, baseFace, drawCharacter, CharSpec, Face, Pose, OUT } from "./rig";
import { idlePose } from "./motion";
import { EMO, EmoKey, blinkAmount, blinkTimes, faceAt } from "./face";
import { FONT } from "./draw";

type C2 = CanvasRenderingContext2D;
export const SHEET_W = 1920;
export const SHEET_H = 1080;
const FACES: [string, string][] = [
  ["neutral", "Neutral"], ["grin", "Joy"], ["shock", "Shock"], ["anger", "Anger"], ["sad", "Sadness"], ["shame", "Shame"], ["smug", "Smug"], ["laugh", "Laugh"],
];
const MOUTHS: [string, number, number][] = [["AA", 0.95, 0.15], ["OO", 0.42, -1], ["EE", 0.3, 1], ["M/B/P", 0, -0.2]];

export function renderSheet(ctx: C2, id: string, t: number, label: { bn: string; en: string; role: string }) {
  const spec0 = CAST[id];
  ctx.fillStyle = "#f6ecd6";
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);
  ctx.strokeStyle = "rgba(120,90,60,0.12)";
  ctx.lineWidth = 2;
  for (let x = 0; x < SHEET_W; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, SHEET_H);
    ctx.stroke();
  }
  for (let y = 0; y < SHEET_H; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SHEET_W, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#2b1d3b";
  ctx.font = `800 64px ${FONT}`;
  ctx.textAlign = "left";
  ctx.fillText(`${label.bn} — ${label.en}`, 60, 96);
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = "#6a5a7a";
  ctx.fillText(`${label.role} · CHARACTER SHEET · 2D cel-shaded · light from upper-left`, 62, 142);

  const blinks = blinkTimes(5, [], 200);
  const spec: CharSpec = { ...spec0, scale: 1.5 };
  const views: [string, number][] = [["FRONT", 0], ["SIDE", 1], ["BACK", 2]];
  views.forEach(([name, v], i) => {
    const cx = 300 + i * 400;
    const gy = 700;
    const pose: Pose = { ...idlePose(t, 3) };
    pose.hy = -138;
    const face = faceAt([{ t: 0, e: "relax", k: 1 }], t);
    const b = blinkAmount(blinks, t);
    face.lidN *= 1 - b * 0.97;
    face.lidF *= 1 - b * 0.97;
    if (v === 0) { pose.turn = 0; pose.anS = 0.2; pose.afS = -0.2; pose.fnx = 20; pose.ffx = -20; pose.hx = 0; }
    if (v === 1) { pose.turn = 1; }
    if (v === 2) { pose.turn = 0; pose.anS = 0.2; pose.afS = -0.2; pose.fnx = 20; pose.ffx = -20; pose.hx = 0; }
    ctx.save();
    ctx.translate(cx, gy);
    drawCharacter(ctx, spec, pose, face, { dir: 1, time: t, lag: { x: 0, y: 0 }, speed: 0, seed: 3, back: v === 2, shadowK: 0.3 });
    ctx.restore();
    ctx.fillStyle = "#2b1d3b";
    ctx.font = `800 34px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(name, cx, 752);
  });
  // palette
  const pal: [string, string][] = [["skin", spec0.skin], ["hair", spec0.hair], ["shirt", spec0.shirt], ["pants", spec0.pants], ["accent", spec0.accent]];
  pal.forEach(([n, c], i) => {
    ctx.beginPath();
    ctx.arc(1490, 360 + i * 66, 26, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.fillStyle = "#2b1d3b";
    ctx.textAlign = "left";
    ctx.font = `800 28px ${FONT}`;
    ctx.fillText(`${n}  ${c}`, 1530, 370 + i * 66);
  });
  ctx.textAlign = "left";
  ctx.fillStyle = "#6a5a7a";
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText("Locked proportions · same face, hair & clothes always", 1440, 730);

  // face states
  const cw = 218;
  const fs: CharSpec = { ...spec0, scale: 1.55 };
  FACES.forEach(([e, name], i) => {
    const x0 = 50 + i * (cw + 8);
    const y0 = 790;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x0, y0, cw, 250, 18);
    ctx.fillStyle = "#fffaf0";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.clip();
    const keys: EmoKey[] = [{ t: 0, e: "neutral" }, { t: 0.0, e, k: 1, d: 0.01 }];
    const face: Face = faceAt(keys, t);
    face.bruise = 0;
    face.plaster = 0;
    const b = blinkAmount(blinks, t + i * 0.7);
    face.lidN *= 1 - b * 0.97;
    face.lidF *= 1 - b * 0.97;
    if (e === "laugh") face.open = 0.6 + 0.3 * Math.sin(t * 14);
    const pose = idlePose(t, i);
    pose.turn = 0.35;
    ctx.translate(x0 + cw / 2 - 6, y0 + 250 * 0.6 + 300 * fs.scale * 0.95);
    drawCharacter(ctx, fs, pose, face, { dir: 1, time: t + i, lag: { x: 0, y: 0 }, speed: 0, noShadow: true, seed: i });
    ctx.restore();
    ctx.fillStyle = "#2b1d3b";
    ctx.fillStyle = "rgba(255,250,240,0.92)";
    ctx.fillRect(x0 + 6, y0 + 214, cw - 12, 30);
    ctx.fillStyle = "#2b1d3b";
    ctx.font = `800 24px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(name, x0 + cw / 2, y0 + 238);
  });
  void EMO; void basePose; void baseFace;
  // mouth shapes
  ctx.textAlign = "left";
  ctx.fillStyle = "#2b1d3b";
  ctx.font = `800 28px ${FONT}`;
  ctx.fillText("Lip-sync mouth shapes:", 1440, 130);
  MOUTHS.forEach(([n, op, wd], i) => {
    const f = baseFace();
    f.open = op;
    f.wide = wd;
    f.smile = 0.1;
    const x0 = 1440 + i * 118;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x0, 150, 108, 108, 16);
    ctx.fillStyle = "#fffaf0";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    ctx.clip();
    ctx.translate(x0 + 54, 150 + 56 + 300 * 0.98 * 1.0);
    const sp: CharSpec = { ...spec0, scale: 1.0 };
    const p = basePose();
    p.turn = 0;
    ctx.translate(0, 0);
    drawCharacter(ctx, { ...sp, scale: 1.05 }, { ...p, hy: -132 }, f, { dir: 1, time: 0, lag: { x: 0, y: 0 }, speed: 0, noShadow: true });
    ctx.restore();
    ctx.fillStyle = "#2b1d3b";
    ctx.font = `800 22px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(n, x0 + 54, 285);
  });
}
