// @ts-nocheck
import "@fontsource/noto-sans-bengali/bengali-500.css";
import "@fontsource/noto-sans-bengali/bengali-700.css";
import "@fontsource/noto-sans-bengali/bengali-900.css";
import { renderStory, DURATION, LINES, SOURCE_LINES, CLOSING_LINE } from "./engine/story";

const FPS = 60;
const FRAMES = 3360;
const W = 2160;
const H = 3840;
const canvas = document.getElementById("c") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false });
if (!ctx) throw new Error("Canvas 2D unavailable");

function draw(time: number, subs = true) {
  ctx!.setTransform(2, 0, 0, 2, 0, 0);
  ctx!.globalAlpha = 1;
  renderStory(ctx!, Math.max(0, Math.min(DURATION - 0.000001, time)), { noSubs: !subs });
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
  sourceDuration: DURATION,
  sourceFrames: FRAMES,
  sourceLines: SOURCE_LINES.length,
  outputCues: LINES.length,
  closing: CLOSING_LINE,
  retimedSourceCues: [
    { cue: 8, source: { t0: 43.3, t1: 49.7 }, output: { t0: LINES[7].t0, t1: LINES[7].t1 } },
    { cue: 9, source: { t0: 50.3, t1: 55.4 }, output: { t0: LINES[8].t0, t1: LINES[8].t1 } },
  ],
  frameCount: FRAMES,
  fps: FPS,
  width: W,
  height: H,
});
window.__probeSubtitle = async (time: number) => {
  const y0 = Math.floor(H * 0.68);
  const rh = H - y0;
  draw(time, false);
  const without = ctx!.getImageData(0, y0, W, rh).data;
  draw(time, true);
  const withSubs = ctx!.getImageData(0, y0, W, rh).data;
  let changed = 0, minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < rh; y++) for (let x = 0; x < W; x++) {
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