import { Ctx, cel, rrect, setLight, INK, outlinedText } from "./draw";
import { Design, HOST, APA, WORKER, Mods } from "./designs";
import { drawCharacter, solve, Pose } from "./rig";
import { idlePose } from "./locomotion";
import { emotion } from "./face";
import { faceLife } from "./acting";

export const SHEET_W = 1680;
export const SHEET_H = 1380;
const FACES = ["joy", "sly", "angry", "shock", "sad", "disappointed", "pain", "bliss"];

export function drawSheet(ctx: Ctx, t: number) {
  setLight(-0.55, -0.83);
  ctx.fillStyle = "#1c1833";
  ctx.fillRect(0, 0, SHEET_W, SHEET_H);
  const rows: { d: Design; mods?: Mods }[] = [
    { d: HOST },
    { d: APA },
    { d: WORKER, mods: { headBandage: true, cast: true, bandAid: true } },
  ];
  rows.forEach(({ d, mods }, ri) => {
    const y0 = 20 + ri * 452;
    cel(ctx, (c) => rrect(c, 20, y0, SHEET_W - 40, 430, 24), "#ffffff0d", null, 3, 0, "#ffffff33");
    ctx.fillStyle = "#ffd23f";
    ctx.font = '900 34px "Noto Sans Bengali", sans-serif';
    ctx.fillText(d.name, 44, y0 + 50);
    const dd: Design = { ...d, sc: 0.66 };
    (["front", "side", "back"] as const).forEach((view, vi) => {
      const x = 150 + vi * 230;
      const ground = y0 + 410;
      ctx.fillStyle = "#ffffff18";
      ctx.fillRect(x - 100, ground, 200, 3);
      const p = idlePose(dd, { x, ground, facing: 1, view, t, seed: ri * 3 + vi, stance: view === "front" ? 30 : 15 });
      if (view === "side") p.turn = 0.5;
      const f = faceLife(emotion(view === "back" ? "neutral" : "smirk", 4), t, ri * 3 + vi, {});
      drawCharacter(ctx, dd, p, f, { t, lag: { x: 0, y: 0 }, mods, seed: vi });
      ctx.fillStyle = "#ffffffaa";
      ctx.font = '700 22px "Noto Sans Bengali", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(view.toUpperCase(), x, ground + 18);
      ctx.textAlign = "left";
    });
    // face states: head crops, alive (blink, brow micro-motion)
    FACES.forEach((emo, i) => {
      const cx = 940 + (i % 4) * 180;
      const cy = y0 + 118 + Math.floor(i / 4) * 190;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - 85, cy - 85, 170, 170);
      ctx.clip();
      ctx.fillStyle = "#2e2850";
      ctx.fillRect(cx - 85, cy - 85, 170, 170);
      const fd: Design = { ...d, sc: 0.95 };
      const p: Pose = idlePose(fd, { x: 0, ground: 0, facing: 1, view: "front", t, seed: 1 });
      p.hx = 0;
      p.hy = 0;
      const J = solve(fd, p);
      p.hx = cx - J.head.x * fd.sc;
      p.hy = cy - J.head.y * fd.sc + 4;
      p.turn = 0;
      const gd: Design = { ...fd, glasses: d.glasses === "aviator" ? null : d.glasses };
      const f = faceLife(emotion(emo, 7), t, i + ri * 5, {});
      drawCharacter(ctx, gd, p, f, { t, lag: { x: 0, y: 0 }, mods, seed: i });
      ctx.restore();
      ctx.fillStyle = "#ffffffcc";
      ctx.font = '700 20px "Noto Sans Bengali", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(emo, cx, cy + 104);
      ctx.textAlign = "left";
    });
  });
  void [INK, outlinedText];
}
