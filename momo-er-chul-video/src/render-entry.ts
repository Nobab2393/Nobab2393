import "@fontsource/noto-sans-bengali/bengali-500.css";
import "@fontsource/noto-sans-bengali/bengali-700.css";
import "@fontsource/noto-sans-bengali/bengali-900.css";
import { buildMomoStory } from "./engine/story";
import { renderFrame } from "./engine/stage";

const FPS = 60;
const DURATION = 57.6;
const FRAMES = 3456;
const W = 2160;
const H = 3840;
const canvas = document.getElementById("c") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false });
if (!ctx) throw new Error("Canvas 2D unavailable");
const story = buildMomoStory();

function draw(time: number, subs = true) {
  const safe = Math.max(0, Math.min(DURATION - 0.000001, time));
  renderFrame(ctx!, story, { W, H, t: safe, showSubs: subs });
}

declare global {
  interface Window {
    __ready: boolean;
    __renderAt: (time: number, quality?: number) => Promise<string>;
    __probeAt: (time: number) => Promise<string>;
    __renderMeta: () => unknown;
    __probeSubtitle: (time: number) => Promise<{ changed: number; minX: number; minY: number; maxX: number; maxY: number }>;
  }
}

window.__renderAt = async (time: number, quality = 0.96) => {
  draw(time, true);
  return canvas.toDataURL("image/jpeg", quality);
};
window.__probeAt = async (time: number) => {
  draw(time, true);
  return canvas.toDataURL("image/png");
};
window.__renderMeta = () => ({
  duration: DURATION,
  outputDuration: FRAMES / FPS,
  frameCount: FRAMES,
  fps: FPS,
  width: W,
  height: H,
  sourceDuration: story.duration,
  lines: story.lines.length,
  actors: story.actors.length,
  cues: story.lines.map((l, i) => ({ index: i, t0: l.t0, t1: l.t1, speaker: l.speaker, text: l.sub.replace(/[«»]/g, ""), say: l.say, bleep: l.bleep ?? [], narr: !!l.narr })),
  censor: story.censor,
  scenes: story.scenes,
});
window.__probeSubtitle = async (time: number) => {
  const y0 = Math.floor(H * 0.72);
  const rh = H - y0;
  draw(time, false);
  const without = ctx!.getImageData(0, y0, W, rh).data;
  draw(time, true);
  const withSubs = ctx!.getImageData(0, y0, W, rh).data;
  let changed = 0, minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < rh; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const delta = Math.abs(withSubs[i] - without[i]) + Math.abs(withSubs[i + 1] - without[i + 1]) + Math.abs(withSubs[i + 2] - without[i + 2]);
      if (delta > 24) {
        changed++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        const gy = y + y0;
        if (gy < minY) minY = gy;
        if (gy > maxY) maxY = gy;
      }
    }
  }
  return { changed, minX, minY, maxX, maxY };
};

window.__ready = false;
Promise.all([
  document.fonts.load('500 64px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('700 64px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('900 92px "Noto Sans Bengali"', "মোমো"),
]).then(async () => {
  await document.fonts.ready;
  draw(0);
  window.__ready = true;
});
