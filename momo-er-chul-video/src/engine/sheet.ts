import { DESIGNS, basePose, idlePose, blendPose, buildSkeleton, drawCharacter, View, Design } from "./character";
import { emoFace } from "./face";
import { blinkTimes, blinkAmount } from "./face";
import { Ctx, INK } from "./draw";

export const SHEET_IDS = ["rafik", "karim", "g1", "g2", "g3", "g4", "shefali", "dadu"];
export const SHEET_PAGES = 4;
const BN = "'Noto Sans Bengali','Hind Siliguri','Nirmala UI','Vrinda','Shonar Bangla','Kalpurush','Bangla MN',sans-serif";
const FACES: [string, string][] = [["neutral", "স্বাভাবিক"], ["joy", "আনন্দ"], ["anger", "রাগ"], ["sad", "দুঃখ"], ["shock", "চমক"], ["smirk", "ব্যঙ্গ"]];
const LIGHT = { x: -0.6, y: -0.8 };
const blinks: Record<string, number[]> = {};

function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) { c.beginPath(); c.roundRect(x, y, w, h, r); }

function card(c: Ctx, d: Design, y0: number, t: number, seed: number) {
  rr(c, 30, y0, 1020, 880, 36); c.fillStyle = "#fff8e8"; c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
  c.fillStyle = "#e0457b"; rr(c, 30, y0, 1020, 84, 36); c.fill(); c.fillRect(30, y0 + 40, 1020, 44); c.lineWidth = 8; c.strokeStyle = INK; rr(c, 30, y0, 1020, 880, 36); c.stroke();
  c.fillStyle = "#fff"; c.font = `900 46px ${BN}`; c.textAlign = "left"; c.fillText(d.bn, 64, y0 + 60);
  c.textAlign = "right"; c.font = `700 30px ${BN}`; c.fillText("সামনে • পাশ • পেছন", 1016, y0 + 58);
  const views: [View, string][] = [["front", "সামনে"], ["side", "পাশ"], ["back", "পেছন"]];
  views.forEach(([v, lbl], i) => {
    const cx = 200 + i * 340, gy = y0 + 560;
    let p = blendPose(basePose(), idlePose(t + seed, seed), 1);
    if (v === "front") { p.turn = 0; p.fAx = 0; p.fBx = 0; p.aA = 0.12 + Math.sin(t * 2) * 0.01; p.aB = -0.12; }
    if (v === "back") { p.fAx = 0; p.fBx = 0; p.aA = 0.1; p.aB = -0.1; }
    const sk = buildSkeleton(d, p, v);
    c.fillStyle = "rgba(40,20,60,.25)"; c.beginPath(); c.ellipse(cx, gy + 4, 90, 14, 0, 0, Math.PI * 2); c.fill();
    const key = d.id + v;
    blinks[key] ??= blinkTimes(seed + i * 3, 400);
    drawCharacter(c, d, p, sk, emoFace(v === "side" ? "smile" : "neutral", 5), { gx: cx, gy, facing: 1, scale: 0.66 }, {
      light: LIGHT, wind: 0, t, seed, mouth: null, sec: { hx: Math.sin(t * 2) * 2, hy: 0, cx: Math.sin(t * 1.7) * 3, cy: 0 }, blink: blinkAmount(blinks[key], t),
    });
    c.fillStyle = INK; c.font = `800 32px ${BN}`; c.textAlign = "center"; c.fillText(lbl, cx, gy + 54);
  });
  // face states
  FACES.forEach(([emo, lbl], i) => {
    const bx = 48 + i * 166, by = y0 + 650, bw = 150, bh = 170;
    c.save(); rr(c, bx, by, bw, bh, 22); c.fillStyle = "#ffe9c8"; c.fill(); c.clip();
    const p = blendPose(basePose(), idlePose(t, seed), 1); p.turn = 0;
    const sk = buildSkeleton(d, p, "front");
    const s = d.scale;
    const key = d.id + "f" + i;
    blinks[key] ??= blinkTimes(seed + i * 5, 400);
    const ph = p.ph;
    drawCharacter(c, d, p, sk, emoFace(emo, 8), { gx: bx + bw / 2, gy: by + 84 + (ph + 237) * 0.95 * s, facing: 1, scale: 0.95 }, {
      light: LIGHT, wind: 0, t: t + i, seed: seed + i, mouth: null, sec: { hx: 0, hy: 0, cx: 0, cy: 0 }, blink: blinkAmount(blinks[key], t),
    });
    c.restore();
    rr(c, bx, by, bw, bh, 22); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
    c.fillStyle = INK; c.font = `800 28px ${BN}`; c.textAlign = "center"; c.fillText(lbl, bx + bw / 2, by + bh + 36);
  });
  c.textAlign = "left";
}

export function renderSheet(c: Ctx, S: number, t: number, page: number) {
  c.setTransform(S, 0, 0, S, 0, 0);
  c.fillStyle = "#f7ecd6"; c.fillRect(0, 0, 1080, 1920);
  c.fillStyle = "rgba(180,120,90,.14)";
  for (let y = 0; y < 1920; y += 60) for (let x = (y / 60) % 2 ? 30 : 0; x < 1080; x += 60) { c.beginPath(); c.arc(x, y, 3, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = INK; c.font = `900 62px ${BN}`; c.textAlign = "center";
  c.fillText(`ক্যারেক্টার শিট • ${page + 1}/${SHEET_PAGES}`, 540, 86);
  const ids = [SHEET_IDS[page * 2], SHEET_IDS[page * 2 + 1]];
  ids.forEach((id, i) => card(c, DESIGNS[id], 112 + i * 900, t, 3 + page * 2 + i));
}
