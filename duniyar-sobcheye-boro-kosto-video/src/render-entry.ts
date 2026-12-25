import { Film } from './engine/film';
import { DURATION, LINES, SFX_CAPTIONS, CTA } from './engine/story';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d', { alpha: false })!;
const film = new Film();
let randomState = 0x51f15e;
const seededRandom = () => {
  randomState |= 0;
  randomState = (randomState + 0x6d2b79f5) | 0;
  let t = Math.imul(randomState ^ (randomState >>> 15), 1 | randomState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
Math.random = seededRandom;

function draw(t: number) {
  Object.defineProperty(performance, 'now', { configurable: true, value: () => t * 1000 });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  film.render(ctx, t, 540, 960, true, true, false);
}

(window as unknown as Record<string, unknown>).__ready = false;
(window as unknown as Record<string, unknown>).__renderMeta = () => ({
  width: 1080,
  height: 1920,
  fps: 60,
  frameCount: 1800,
  duration: DURATION,
  subtitles: true,
  graphics: false,
  lines: LINES,
  sfxCues: SFX_CAPTIONS,
  cta: CTA,
});
(window as unknown as Record<string, unknown>).__renderAt = (t: number, quality = 0.98) => {
  draw(t);
  return canvas.toDataURL('image/jpeg', quality);
};
(window as unknown as Record<string, unknown>).__reset = () => {
  film.reset();
  randomState = 0x51f15e;
  draw(0);
};

Promise.all([
  document.fonts.load('700 31px "Hind Siliguri"'),
  document.fonts.load('700 25px "Hind Siliguri"'),
  document.fonts.load('700 21px "Hind Siliguri"'),
]).finally(() => {
  (window as unknown as { __reset: () => void }).__reset();
  (window as unknown as Record<string, unknown>).__ready = true;
});