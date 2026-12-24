import { initialScenes, type Scene } from "./data/project";
import { renderScene } from "./studio/renderer";
import "./index.css";

declare global {
  interface Window {
    __ready: boolean;
    __duration: number;
    __renderAt: (time: number) => Promise<string>;
    __renderAtJpeg: (time: number, quality?: number) => Promise<string>;
    __applyScenes: (scenes: Scene[]) => void;
    __probeFrame: (time: number, subtitles: boolean) => Promise<string>;
    __probeSubtitle: (time: number) => Promise<{ changed: number; minX: number; minY: number; maxX: number; maxY: number }>;
  }
}

const canvas = document.getElementById("c") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false });
if (!ctx) throw new Error("Canvas 2D context is unavailable");
const context: CanvasRenderingContext2D = ctx;

let scenes: Scene[] = structuredClone(initialScenes);
let duration = scenes[scenes.length - 1].end;
let background: HTMLImageElement | null = null;

function sceneIndexAt(time: number) {
  const index = scenes.findIndex((scene) => time >= scene.start && time < scene.end);
  return index < 0 ? scenes.length - 1 : index;
}

async function draw(time: number, subtitles = true) {
  const safe = Math.max(0, Math.min(duration - 0.000001, time));
  const index = sceneIndexAt(safe);
  context.setTransform(1, 0, 0, 1, 0, 0);
  renderScene(context, scenes[index], index, safe, { background, subtitles });
}

window.__duration = duration;
window.__applyScenes = (nextScenes) => {
  scenes = nextScenes.map((scene) => ({
    ...scene,
    settings: { ...scene.settings },
    dialogue: scene.dialogue ? { ...scene.dialogue } : undefined,
  }));
  duration = scenes[scenes.length - 1].end;
  window.__duration = duration;
};
window.__renderAt = async (time) => {
  await draw(time, true);
  return canvas.toDataURL("image/png");
};
window.__renderAtJpeg = async (time, quality = 0.98) => {
  await draw(time, true);
  return canvas.toDataURL("image/jpeg", quality);
};
window.__probeFrame = async (time, subtitles) => {
  await draw(time, subtitles);
  return canvas.toDataURL("image/png");
};
window.__probeSubtitle = async (time) => {
  await draw(time, true);
  const withSubtitles = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const savedScenes = scenes;
  scenes = scenes.map((scene) => ({ ...scene, dialogue: undefined }));
  await draw(time, false);
  scenes = savedScenes;
  const withoutSubtitles = context.getImageData(0, 0, canvas.width, canvas.height).data;
  await draw(time, true);
  let changed = 0;
  let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const delta = Math.abs(withSubtitles[i] - withoutSubtitles[i])
        + Math.abs(withSubtitles[i + 1] - withoutSubtitles[i + 1])
        + Math.abs(withSubtitles[i + 2] - withoutSubtitles[i + 2]);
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
window.__ready = false;

const image = new Image();
image.decoding = "async";
image.onload = () => {
  background = image;
};
image.onerror = () => {
  console.warn("Market background could not be loaded; using the renderer fallback.");
};
image.src = "/art/market-background.jpg";

Promise.all([
  document.fonts.load('400 32px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('700 32px "Noto Sans Bengali"', "বাংলা"),
  document.fonts.load('900 34px "দুদক যা পারল না... তা করল একটা ছাগল!"'),
  document.fonts.load('400 32px "Inter"', "AI-ASSISTED SATIRE"),
  image.decode().catch(() => undefined),
]).then(async () => {
  await document.fonts.ready;
  await draw(0, true);
  window.__ready = true;
});