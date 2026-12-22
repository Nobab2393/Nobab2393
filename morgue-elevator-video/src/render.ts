import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/700.css';
import { renderFullCelFrame } from './lib/celRenderer';
import {
  PROJECT, SCENES, TOTAL_DURATION_SEC, TOTAL_FRAMES, FPS,
  sceneAt, beatAt, bloodBeat, revealBeat,
} from './lib/timeline';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d', { alpha: false })!;

export function drawAt(time: number) {
  const scene = sceneAt(time);
  const beat = beatAt(scene, time);
  renderFullCelFrame({
    ctx,
    width: canvas.width,
    height: canvas.height,
    scene,
    beat,
    design: PROJECT.characters[0].designSpec,
    faceStates: PROJECT.characters[0].faceStates,
    globalTime: time,
    isPlaying: true,
    countdownStartSec: Math.ceil(TOTAL_DURATION_SEC),
    bloodRevealAtSec: bloodBeat.startTime + 2.1,
    corpseRevealAtSec: revealBeat.startTime,
  });
}

declare global {
  interface Window {
    __ready: boolean;
    __renderAt: (time: number) => Promise<boolean>;
    __project: typeof PROJECT;
    __scenes: typeof SCENES;
  }
}
window.__project = PROJECT;
window.__scenes = SCENES;
window.__renderAt = async (time: number) => { drawAt(time); return true; };
Promise.all([
  document.fonts.load('400 36px "Noto Sans Bengali"'),
  document.fonts.load('700 44px "Noto Sans Bengali"'),
]).then(() => { drawAt(0); window.__ready = true; });
