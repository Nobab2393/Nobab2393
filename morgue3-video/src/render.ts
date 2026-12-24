import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/700.css';
import { drawMorgue3Frame, MORGUE3, MORGUE3_CUES } from './lib/morgue3/Player';
import { SILENCE_WINDOW } from './lib/morgue3/story';
import type { Morgue3Images } from './lib/morgue3/Scene';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d', { alpha: false })!;
const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(`Unable to load ${src}`));
  image.src = src;
});
const images: Morgue3Images = {
  opening: await load('/part1-opening.png'),
  flashes: await Promise.all([
    load('/flash1-hatch.png'), load('/flash2-shadow.png'), load('/flash3-mirror.png'),
    load('/flash4-crash.png'), load('/flash5-morgue.png'),
  ]),
};

export function drawAt(time: number) {
  drawMorgue3Frame(ctx, time, images);
}

declare global {
  interface Window {
    __ready: boolean;
    __renderAt: (time: number) => Promise<boolean>;
    __story: typeof MORGUE3;
    __silenceWindow: typeof SILENCE_WINDOW;
  }
}
window.__story = MORGUE3;
window.__silenceWindow = SILENCE_WINDOW;
window.__renderAt = async (time: number) => { drawAt(time); return true; };
await Promise.all([
  document.fonts.load('400 36px "Noto Sans Bengali"'),
  document.fonts.load('700 44px "Noto Sans Bengali"'),
  document.fonts.load('900 72px "Noto Sans Bengali"'),
]);
drawAt(0);
window.__ready = true;
