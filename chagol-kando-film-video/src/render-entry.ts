import "@fontsource/noto-sans-bengali/bengali-500.css";
import "@fontsource/noto-sans-bengali/bengali-600.css";
import "@fontsource/noto-sans-bengali/bengali-700.css";
import "@fontsource/noto-sans-bengali/bengali-800.css";
import "@fontsource/noto-sans-bengali/bengali-900.css";
import { renderFilm, renderOverlay, SHOTS } from "./engine/film";
import { DIALOGUE, TOTAL, VO } from "./engine/script";

declare global {
  interface Window {
    __ready: boolean;
    __duration: number;
    __renderAt: (time: number, quality?: number) => Promise<string>;
    __probeAt: (time: number) => Promise<string>;
    __renderMeta: () => unknown;
    __probeSubtitle: (time: number) => Promise<{ changed: number; minX: number; minY: number; maxX: number; maxY: number }>;
  }
}

const canvas = document.getElementById("c") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false });
if (!ctx) throw new Error("Canvas 2D unavailable");

function draw(time: number, subs = true) {
  const safe = Math.max(0, Math.min(TOTAL - 0.000001, time));
  ctx!.setTransform(1, 0, 0, 1, 0, 0);
  renderFilm(ctx!, safe);
  renderOverlay(ctx!, safe, { subs });
}

window.__duration = TOTAL;
window.__renderAt = async (time: number, quality = 0.98) => {
  draw(time);
  return canvas.toDataURL("image/jpeg", quality);
};
window.__probeAt = async (time: number) => {
  draw(time);
  return canvas.toDataURL("image/png");
};
window.__probeSubtitle = async (time: number) => {
  draw(time, true);
  const withSubtitles = ctx!.getImageData(0, 0, canvas.width, canvas.height).data;
  draw(time, false);
  const withoutSubtitles = ctx!.getImageData(0, 0, canvas.width, canvas.height).data;
  draw(time, true);
  let changed = 0, minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const delta = Math.abs(withSubtitles[i] - withoutSubtitles[i]) + Math.abs(withSubtitles[i + 1] - withoutSubtitles[i + 1]) + Math.abs(withSubtitles[i + 2] - withoutSubtitles[i + 2]);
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
  duration: TOTAL,
  width: canvas.width,
  height: canvas.height,
  shots: SHOTS.map(({ id, t0, t1, label }) => ({ id, t0, t1, label })),
  narration: VO.length,
  dialogue: DIALOGUE.length,
});

window.__ready = false;
Promise.all([
  document.fonts.load('500 32px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('600 32px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('700 32px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('800 58px "Noto Sans Bengali"', "পনেরো লাখ"),
  document.fonts.load('900 78px "Noto Sans Bengali"', "১৫ লাখ?!"),
]).then(async () => {
  await document.fonts.ready;
  draw(0);
  window.__ready = true;
});