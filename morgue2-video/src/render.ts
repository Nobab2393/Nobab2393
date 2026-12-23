import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/700.css';
import { drawMorgue2Frame, MORGUE2 } from './lib/morgue2/render';
import { SILENCE_WINDOW } from './lib/morgue2/story';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d', { alpha: false })!;

export function drawAt(time: number) {
  drawMorgue2Frame(ctx, time);
}

declare global {
  interface Window {
    __ready: boolean;
    __renderAt: (time: number) => Promise<boolean>;
    __story: typeof MORGUE2;
    __silenceWindow: typeof SILENCE_WINDOW;
  }
}
window.__story = MORGUE2;
window.__silenceWindow = SILENCE_WINDOW;
window.__renderAt = async (time: number) => { drawAt(time); return true; };
Promise.all([
  document.fonts.load('400 36px "Noto Sans Bengali"'),
  document.fonts.load('700 44px "Noto Sans Bengali"'),
  document.fonts.load('900 72px "Noto Sans Bengali"'),
]).then(() => { drawAt(0); window.__ready = true; });
