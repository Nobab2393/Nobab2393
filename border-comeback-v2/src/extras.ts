// Character sheet (front / side / back + face states) and movement test.
import { Pose, blankPose, faceAt, FaceKey, ks, mkFace, norm2, clamp } from "./core";
import { WALK, RUN, applyGait, fallClip, idleLayer, jumpClip, mkTrack } from "./motion";
import { Env, actorDraw } from "./stage";
import { APA, KORMI, NARRATOR } from "./characters";
import { rect } from "./bg";
import { FONT } from "./studioScene";
import { INK } from "./core";

type C = CanvasRenderingContext2D;
const LIGHT = norm2(-0.6, -0.8);
const env = (t: number): Env => ({ t, light: LIGHT, wind: 0, shadowCol: "#8fb87e" });

export function renderSheet(c: C, t: number) {
  rect(c, 0, 0, 1080, 1920, "#f4ead2");
  for (let i = 0; i < 30; i++) rect(c, 0, i * 70, 1080, 2, "rgba(120,90,50,0.08)");
  c.fillStyle = INK; c.font = `900 64px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ক্যারেক্টার শিট", 540, 80);
  c.font = `700 28px ${FONT}`; c.fillStyle = "#6a5a40"; c.fillText("সামনে • পাশে • পেছনে + মুখের অভিব্যক্তি (সব কাল্পনিক চরিত্র)", 540, 134);
  const chars = [NARRATOR, APA, KORMI];
  const faces: [string, string][] = [["joy", "আনন্দ"], ["anger", "রাগ"], ["sad", "কান্না"], ["shock", "বিস্ময়"]];
  chars.forEach((d, row) => {
    const y0 = 190 + row * 560;
    c.fillStyle = "rgba(255,255,255,0.55)"; c.beginPath(); c.roundRect(24, y0, 1032, 540, 24); c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke();
    c.fillStyle = INK; c.textAlign = "left"; c.font = `900 36px ${FONT}`; c.fillText(d.name, 48, y0 + 34);
    const views: [string, number, number, "front" | "back" | undefined][] = [["সামনে", 0, 0, undefined], ["পাশে", 1, 0.1, undefined], ["পেছনে", 0, 0, "back"]];
    views.forEach(([lab, turn, lean, view], k) => {
      const fn = (tt: number): Pose => {
        const p = blankPose(); p.x = 120 + k * 170; p.y = y0 + 500; p.scale = 0.68; p.headTurn = turn; p.lean = lean;
        idleLayer(p, tt, d.seed, 0.8); p.expr = faceAt(tt, [[0, "smile"]]);
        if (d.id === "apa") { p.held = ["cup", null]; p.arms[0] = { a: 1.1, b: 1.9 }; p.headTurn = turn * 0.9; }
        if (d.id === "rafi") p.mods.shades = 0.0;
        return p;
      };
      actorDraw(c, d, fn, t, env(t), { view, shadow: false });
      c.fillStyle = "#5b4a30"; c.font = `800 26px ${FONT}`; c.textAlign = "center"; c.fillText(lab, 120 + k * 170, y0 + 528);
    });
    faces.forEach(([ex, lab], k) => {
      const cx = 640 + (k % 2) * 210, cy = y0 + 70 + Math.floor(k / 2) * 235;
      c.save(); c.beginPath(); c.roundRect(cx - 100, cy, 200, 215, 18); c.clip();
      c.fillStyle = "#fffaf0"; c.fillRect(cx - 100, cy, 200, 215);
      const fn = (tt: number): Pose => {
        const p = blankPose(); p.x = cx; p.y = cy + 130 + 505 * 0.78; p.scale = 0.78; p.headTurn = 0.2;
        const keys: FaceKey[] = [[0, "neutral"], [0.4 + k * 0.2, ex, 0.4], [3, ex], [4.2, "neutral", 0.5], [5, "neutral"]];
        p.expr = faceAt(tt % 5, keys); idleLayer(p, tt, d.seed, 0.5);
        return p;
      };
      actorDraw(c, d, fn, t, env(t), { shadow: false });
      c.restore();
      c.fillStyle = INK; c.font = `800 24px ${FONT}`; c.textAlign = "center"; c.fillText(lab, cx, cy + 205 - 2);
    });
  });
}

const WTRACK = mkTrack(0.2, 3.8, 0.42, 0.7);
const RTRACK = mkTrack(4.2, 7.8, 0.24, 1.3, true);
const wRoot = (s: number) => ks(s, [[0.2, 100], [3.8, 1100]]);
const rRoot = (s: number) => ks(s, [[4.2, 1100], [7.8, 3700, "s"]]);
export const MOVE_DUR = 17;
export function moveTestPose(t: number): { p: Pose; label: string } {
  const p = blankPose(); p.y = 1500; p.scale = 1.0;
  p.expr = faceAt(t, [[0, "smile"], [4, "fear", 0.4], [8, "joy", 0.3], [10.4, "shock", 0.2], [11.4, "pain", 0.2], [13, "dizzy", 0.4], [14, "smug", 0.5], [15.2, "anger", 0.5], [16.2, "sad", 0.5], [17, "sad"]]);
  let label = "";
  if (t < 4) { applyGait(p, t, WTRACK, wRoot, WALK); idleLayer(p, t, 3, 0.1); label = "হাঁটা — বিপরীত হাত-পা, পা মাটিতে বসে • WALK"; if (t < 0.2) label = "দাঁড়ানো — শ্বাস, ওজন বদল, পলক • IDLE"; }
  else if (t < 8) { applyGait(p, t, RTRACK, rRoot, RUN); label = "দৌড় — দুই পা শূন্যে, শরীর সামনে ঝুঁকে • RUN"; }
  else if (t < 10.4) { p.x = 3700; const tl = (t - 8) % 1.25; jumpClip(p, tl); label = "লাফ — ক্রাউচ → শূন্যে → ল্যান্ডিং স্কোয়াশ • JUMP"; }
  else if (t < 14) { p.x = 3700; fallClip(p, t - 10.4); label = "পড়া ও ওঠা — ভারসাম্য হারানো • FALL & RECOVER"; }
  else { p.x = 3700; idleLayer(p, t, 3, 1); label = "অভিব্যক্তি ধীরে বদলায়, ঝটকায় নয় • EXPRESSION"; }
  p.mods = { bandage: t > 10.4 };
  return { p, label };
}
export function renderMoveTest(c: C, t: number) {
  const tt = t % MOVE_DUR;
  const { p, label } = moveTestPose(tt);
  const camx = p.x;
  rect(c, 0, 0, 1080, 1920, "#9fdcff"); rect(c, 0, 1100, 1080, 600, "#bfe8b0");
  c.fillStyle = "#fff"; for (let i = 0; i < 5; i++) { const x = ((i * 400 - camx * 0.1) % 1800 + 1800) % 1800 - 300; c.beginPath(); c.arc(x, 300 + i * 60, 70, 0, 7); c.arc(x + 70, 280 + i * 60, 90, 0, 7); c.fill(); }
  c.beginPath(); c.moveTo(0, 1100); for (let x = 0; x <= 1080; x += 40) c.lineTo(x, 1040 - 60 * Math.sin((x + camx * 0.25) * 0.004)); c.lineTo(1080, 1100); c.fillStyle = "#8ecf8a"; c.fill();
  rect(c, 0, 1440, 1080, 300, "#d9b57e");
  for (let i = -1; i < 12; i++) { const x = i * 100 - (camx % 100); rect(c, x, 1440, 8, 300, "rgba(120,90,50,0.35)"); }
  for (let i = -1; i < 7; i++) { const x = i * 200 - ((camx * 1.0) % 200); rect(c, x, 1700, 80, 8, "rgba(120,90,50,0.45)"); }
  c.save(); c.translate(540 - camx, 0);
  actorDraw(c, KORMI, (x) => { const r = moveTestPose(x % MOVE_DUR).p; return r; }, tt, { ...env(t), shadowCol: "#b08a55" }, { blinks: [] });
  c.restore();
  c.fillStyle = "rgba(20,14,40,0.8)"; c.beginPath(); c.roundRect(40, 190, 1000, 110, 24); c.fill();
  c.fillStyle = "#fff"; c.font = `900 38px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
  const lw = c.measureText(label).width; const fs = lw > 960 ? Math.floor(38 * 960 / lw) : 38; c.font = `900 ${fs}px ${FONT}`; c.fillText(label, 540, 245);
  void clamp; void mkFace;
}
