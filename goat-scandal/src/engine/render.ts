/* eslint-disable @typescript-eslint/no-explicit-any */
import { clamp, ease, seg, hash, setLight, expr, lerp, TAU, OUT } from "./core";
import { Ctx, drawGoat } from "./rig";
import { actor, keyPose, walkCycle, idlePose, G, villager, LOOKS } from "./anim";
import { W, H, GY, FONT, Cam, beginCam, layer, haatBack, haatCrowdMid, haatFront, subtitle, banner, commentBubble, grade, sparkText, rect } from "./world";
import { sceneHook, sceneBuildup, sceneEnding, goatA, flashOverlay } from "./scenes1";
import { sceneTea, sceneBus, sceneClerk, sceneHome, sceneOffice, sceneStudio, sceneAlbum, sceneCorridor, sceneACC, sceneFarm } from "./scenes2";
import { SUBS, OST, DURATION, LIP } from "./timeline";

interface SceneDef { t0: number; t1: number; fn: (ctx: Ctx, t: number) => void; grade: [string, number]; name: string; }
const SCENES: SceneDef[] = [
  { name: "hook", t0: 0, t1: 5, fn: sceneHook, grade: ["#ffe0a8", 0.22] },
  { name: "buildup", t0: 5, t1: 22, fn: sceneBuildup, grade: ["#ffe0a8", 0.2] },
  { name: "tea1", t0: 22, t1: 26, fn: (c, t) => sceneTea(c, t, "phone"), grade: ["#ffeccc", 0.18] },
  { name: "bus1", t0: 26, t1: 30, fn: (c, t) => sceneBus(c, t, "cruise"), grade: ["#fff0d0", 0.15] },
  { name: "clerk", t0: 30, t1: 35, fn: sceneClerk, grade: ["#e3f0ff", 0.22] },
  { name: "home1", t0: 35, t1: 38, fn: (c, t) => sceneHome(c, t, "watch"), grade: ["#ffd9b0", 0.2] },
  { name: "office", t0: 38, t1: 46, fn: sceneOffice, grade: ["#ffe6bb", 0.2] },
  { name: "studio", t0: 46, t1: 55.5, fn: sceneStudio, grade: ["#9fb8ff", 0.32] },
  { name: "tea2", t0: 55.5, t1: 59, fn: (c, t) => sceneTea(c, t, "tv"), grade: ["#c9d6ff", 0.26] },
  { name: "bus2", t0: 59, t1: 63, fn: (c, t) => sceneBus(c, t, "brake"), grade: ["#d6defa", 0.22] },
  { name: "album", t0: 63, t1: 67, fn: sceneAlbum, grade: ["#ffe9c8", 0.15] },
  { name: "home2", t0: 67, t1: 72, fn: (c, t) => sceneHome(c, t, "cry"), grade: ["#8fa8f0", 0.28] },
  { name: "corridor", t0: 72, t1: 81, fn: sceneCorridor, grade: ["#9fb8ff", 0.3] },
  { name: "acc", t0: 81, t1: 92, fn: sceneACC, grade: ["#9fb8ff", 0.3] },
  { name: "farm", t0: 92, t1: 102, fn: sceneFarm, grade: ["#fff1b8", 0.24] },
  { name: "ending", t0: 102, t1: 118, fn: (c, t) => sceneEnding(c, t, false), grade: ["#ffe0a8", 0.22] },
  { name: "endcard", t0: 118, t1: 120.01, fn: (c, t) => sceneEnding(c, t, true), grade: ["#ffe0a8", 0.22] },
];
const COMMENTS = ["বাবার বেতন কত? ", "ছাগল না হাতি?!", "১৫ লাখ!! ", "আমার ১৬ বছরের বেতন", "ট্যাক্স দিই আমি ", "ব্রো ইজ রিচ ", "হিসেব মেলে না!", "বাপ কোথায় কাজ করে?", "ফ্যামিলি সিন্দুক? ", "ছাগলটাই ভিআইপি "];
export const SCENE_TIMES = SCENES.map((s) => s.t0);

function drawScene(ctx: Ctx, t: number) {
  const sc = SCENES.find((s) => t >= s.t0 && t < s.t1) ?? SCENES[SCENES.length - 1];
  ctx.save();
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  sc.fn(ctx, t);
  grade(ctx, sc.grade[0], sc.grade[1]);
  // clean cut: short fade-in from black on every new scene
  const k = t - sc.t0;
  if (sc.t0 > 0 && k < 0.16 && sc.name !== "endcard") { ctx.fillStyle = `rgba(0,0,0,${1 - k / 0.16})`; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
  return sc;
}

export function renderFrame(ctx: Ctx, t: number, scratch?: HTMLCanvasElement | null) {
  ctx.save();
  ctx.setTransform(ctx.canvas.width / W, 0, 0, ctx.canvas.height / H, 0, 0);
  ctx.globalAlpha = 1;
  drawScene(ctx, t);
  // ----- viral comments flooding the screen (22–38) -----
  if (t > 22 && t < 38.5) {
    for (let i = 0; i < 10; i++) {
      const st = 22.2 + i * 1.5; if (t < st) continue;
      const q = (t - st) / 6; if (q > 1) continue;
      const side = i % 2 ? 380 : 40; const x = side + Math.sin(i * 7 + t) * 20 + (i % 3) * 60;
      const y = 1180 - q * 900 + Math.sin(t * 2 + i) * 8;
      commentBubble(ctx, COMMENTS[i % COMMENTS.length], x, y, Math.sin(Math.min(1, q) * Math.PI) * 0.95, ["#ff6f91", "#5ab0ff", "#ffb02e", "#6fcf97"][i % 4], 0.95);
    }
  }
  // ----- on-screen text -----
  for (const o of OST) if (t >= o.t0 && t < o.t1) banner(ctx, o.text, o.y, t, o.t0, 56);
  // ----- AI label -----
  ctx.save(); ctx.globalAlpha = 0.75; ctx.font = `700 26px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(10,6,20,0.6)"; ctx.beginPath(); ctx.roundRect(24, 24, 238, 46, 23); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillText(" AI-generated", 44, 48); ctx.restore();
  // ----- subtitles (never over faces: bottom strip) -----
  const sub = SUBS.find((s) => t >= s.t0 && t < s.t1);
  if (sub && t < 118) {
    ctx.save(); ctx.fillStyle = "rgba(0,0,0,0.0)"; ctx.restore();
    subtitle(ctx, sub.text, 1735, 54, sub.who === "ifat" ? "#ffd1e0" : sub.who === "matiur" ? "#cfe3ff" : undefined);
  }
  // ----- end card -----
  if (t >= 118) {
    const k = ease((t - 118) / 0.4);
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = "rgba(15,8,25,0.78)"; ctx.fillRect(0, 1380, W, 540);
    ctx.fillStyle = "#ffe14a"; ctx.font = `800 52px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.strokeStyle = OUT; ctx.lineWidth = 11; ctx.strokeText("বাস্তব যখন সিনেমার চেয়েও ড্রামাটিক!", 540, 1500); ctx.fillText("বাস্তব যখন সিনেমার চেয়েও ড্রামাটিক!", 540, 1500);
    ctx.fillStyle = "#fff"; ctx.font = `800 46px ${FONT}`; ctx.strokeText("Follow for more Dark Satire!", 540, 1580); ctx.fillText("Follow for more Dark Satire!", 540, 1580);
    ctx.font = `800 40px ${FONT}`; ctx.strokeText("পরের স্ক্যাম মিস করতে না চাইলে  চেপে রাখুন!", 540, 1690); ctx.fillText("পরের স্ক্যাম মিস করতে না চাইলে  চেপে রাখুন!", 540, 1690);
    ctx.restore();
  }
  // ----- loop trap: last half-second dissolves into frame 1 -----
  if (t > DURATION - 0.5 && scratch) {
    const sctx = scratch.getContext("2d")!;
    sctx.setTransform(scratch.width / W, 0, 0, scratch.height / H, 0, 0);
    drawScene(sctx as any, t - (DURATION - 0.5) + 0.0);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = (t - (DURATION - 0.5)) / 0.5; ctx.drawImage(scratch, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
  }
  ctx.restore();
  void clamp; void seg; void hash; void setLight; void expr; void lerp; void TAU; void keyPose; void walkCycle; void idlePose; void G; void villager; void LOOKS; void drawGoat; void GY; void beginCam; void layer; void haatBack; void haatCrowdMid; void haatFront; void sparkText; void rect; void sceneHook; void sceneBuildup; void goatA; void flashOverlay; void actor; void LIP;
}
