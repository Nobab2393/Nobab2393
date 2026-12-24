import { MAIN } from "../lib/anim/episode";
import { renderSfxWav } from "./audio-offline";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const ctx = canvas.getContext("2d", { alpha: false })!;

declare global {
  interface Window {
    __ready: boolean;
    __renderAt: (time: number) => Promise<boolean>;
    __renderAudio: () => Promise<{ base64: string; sampleRate: number; duration: number }>;
    __story: typeof MAIN;
  }
}

export function drawAt(time: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, 1080, 1920);
  MAIN.render(ctx, time);
}

window.__story = MAIN;
window.__renderAt = async (time: number) => { drawAt(time); return true; };
window.__renderAudio = () => renderSfxWav(MAIN.sfx, MAIN.duration);
await Promise.all([
  document.fonts.load('400 36px "Noto Sans Bengali"'),
  document.fonts.load('700 44px "Noto Sans Bengali"'),
  document.fonts.load('800 54px "Noto Sans Bengali"'),
  document.fonts.load('900 72px "Noto Sans Bengali"'),
]);
drawAt(0);
window.__ready = true;