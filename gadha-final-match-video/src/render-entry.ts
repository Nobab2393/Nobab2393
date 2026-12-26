import "@fontsource/noto-sans-bengali/bengali-500.css";
import "@fontsource/noto-sans-bengali/bengali-600.css";
import "@fontsource/noto-sans-bengali/bengali-700.css";
import "@fontsource/noto-sans-bengali/bengali-800.css";
import "@fontsource/noto-sans-bengali/bengali-900.css";
import { AudioEngine } from "./lib/toon/audio";
import { Director } from "./lib/toon/episode";
import { H, Stage, W } from "./lib/toon/stage";

const FPS = 60;
const SOURCE_DURATION = 50.58515;
const FRAME_COUNT = 3036;
const OUTPUT_DURATION = FRAME_COUNT / FPS;
const canvas = document.getElementById("c") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false });
if (!ctx) throw new Error("Canvas 2D unavailable");

let stage = new Stage();
let director = new Director(stage, new AudioEngine(), "episode");
let lastFrame = -1;
director.voice = "off";

function reset() {
  stage = new Stage();
  stage.fade = 1;
  stage.hero.x = -220;
  director = new Director(stage, new AudioEngine(), "episode");
  director.voice = "off";
  lastFrame = -1;
}

function advanceTo(frame: number) {
  if (frame <= lastFrame) reset();
  while (lastFrame < frame) {
    director.update(1 / FPS);
    lastFrame++;
  }
}

function drawStage() {
  ctx!.setTransform(1, 0, 0, 1, 0, 0);
  stage.draw(ctx!);
}

function draw(frame: number, subtitles = true) {
  advanceTo(frame);
  drawStage();
  if (subtitles) director.drawOverlay(ctx!);
}

function capture(quality: number) {
  return canvas.toDataURL("image/jpeg", quality);
}

declare global {
  interface Window {
    __ready: boolean;
    __renderAt: (time: number, quality?: number) => Promise<string>;
    __probeAt: (time: number) => Promise<string>;
    __renderMeta: () => unknown;
    __probeSubtitle: (time: number) => Promise<{ changed: number; minX: number; minY: number; maxX: number; maxY: number }>;
    __resetRenderer: () => void;
  }
}

window.__renderAt = async (time: number, quality = 0.98) => {
  draw(Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(time * FPS))), true);
  return capture(quality);
};
window.__probeAt = async (time: number) => {
  draw(Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(time * FPS))), true);
  return canvas.toDataURL("image/png");
};
window.__resetRenderer = () => reset();
window.__probeSubtitle = async (time: number) => {
  const frame = Math.max(0, Math.min(FRAME_COUNT - 1, Math.round(time * FPS)));
  draw(frame, false);
  const without = ctx!.getImageData(0, 0, W, H).data;
  director.drawOverlay(ctx!);
  const withSubs = ctx!.getImageData(0, 0, W, H).data;
  let changed = 0, minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const delta = Math.abs(withSubs[i] - without[i]) + Math.abs(withSubs[i + 1] - without[i + 1]) + Math.abs(withSubs[i + 2] - without[i + 2]);
      if (delta > 24) {
        changed++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { changed, minX, minY, maxX, maxY };
};
window.__renderMeta = () => ({
  duration: SOURCE_DURATION,
  outputDuration: OUTPUT_DURATION,
  frameCount: FRAME_COUNT,
  fps: FPS,
  width: W,
  height: H,
  directorTotal: director.total,
  cues: director.cues.map((c, i) => ({ index: i, who: c.who, text: c.text ?? null, t0: c.t0, t1: c.t1, words: c.line?.words ?? [] })),
});

window.__ready = false;
Promise.all([
  document.fonts.load('500 40px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('700 40px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('800 48px "Noto Sans Bengali"', "গাধা"),
  document.fonts.load('900 48px "Noto Sans Bengali"', "ফাইনাল ম্যাচ"),
]).then(async () => {
  await document.fonts.ready;
  reset();
  draw(0);
  window.__ready = true;
});
