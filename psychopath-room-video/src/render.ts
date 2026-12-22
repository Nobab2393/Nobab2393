import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/700.css';
import '@fontsource/noto-sans-bengali/900.css';
import { PSYCHOPATH_ROOM_SCENES, RIYAN_PALETTE, RIYAN_PROPORTIONS } from './lib/studio-seed';
import {
  buildVisemeTimeline, drawBroadcastOverlays, drawCelBackground, drawCelCharacter,
  getBlinkClosure, getVisemeAtTime, Viseme, VisemeFrame,
} from './lib/cel-engine';
import type { StoryBeat } from './db/schema';

const project = {
  slug: 'psychopaths-room-part-1',
  title: "দ্য সাইকোপ্যাথ’স রুম (The Psychopath's Room) - Part 1",
  durationSec: 45,
  fps: 24,
  viralHookText: '৯৯% মানুষ প্রথমবারেই মারা যাবে!',
  endScreenText: 'WHAT IS THE REAL ANSWER? [SMILE] OR [BLOOD]? (PART 2 COMING!)',
};
const scenes = PSYCHOPATH_ROOM_SCENES;
const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const visemeMap = new Map<string, VisemeFrame[]>();
for (const sc of scenes) for (const b of sc.beatsJson) {
  visemeMap.set(b.id, buildVisemeTimeline(b.spokenText, b.startSec, b.endSec, b.speaker));
}

function drawFrame(t: number) {
  const w = canvas.width;
  const h = canvas.height;
  const scene = scenes.find((s) => t >= s.startSec && t < s.endSec) || scenes[scenes.length - 1];
  const beat: StoryBeat | null = scene.beatsJson.find((b) => t >= b.startSec && t < b.endSec) || scene.beatsJson[scene.beatsJson.length - 1] || null;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  let camScale = 1;
  let camX = 0;
  let camY = 0;
  if (scene.cameraMode === 'slow_push') {
    const progress = Math.min(1, Math.max(0, (t - scene.startSec) / Math.max(1, scene.endSec - scene.startSec)));
    camScale = 1 + progress * 0.1;
  } else if (scene.cameraMode === 'shake_impact') {
    const sinceStart = t - scene.startSec;
    if (sinceStart >= 0.15 && sinceStart <= 0.75) {
      camX = Math.sin(t * 75) * 14;
      camY = Math.cos(t * 62) * 10;
    }
  }
  if (t >= 33.6 && t <= 34.5) {
    camX += Math.sin(t * 85) * 16;
    camY += Math.cos(t * 70) * 12;
    camY += Math.cos(t * 70) * 12;
  }
  ctx.translate(w / 2 + camX, h / 2 + camY);
  ctx.scale(camScale, camScale);
  ctx.translate(-w / 2, -h / 2);
  drawCelBackground(ctx, w, h, scene.settingKey, scene.moodColor, t);
  let activeViseme: Viseme = 'CLOSED';
  let jawOpen = 0;
  const isTalking = !!beat && beat.speaker !== 'SILENCE' && beat.speaker !== 'MECHANICAL' && t <= beat.endSec - 0.15;
  if (beat && isTalking) {
    const v = getVisemeAtTime(visemeMap.get(beat.id) || [], t);
    activeViseme = v.viseme;
    jawOpen = v.jawOpen;
  }
  const blink = getBlinkClosure(t, beat?.extraBlinkAtSec);
  const charX = scene.settingKey === 'acid_pillar' || scene.settingKey === 'deduction_button' ? 355 : w / 2;
  const charY = scene.settingKey === 'spikes_cliffhanger' ? 1210 : scene.settingKey === 'deduction_button' ? 930 : 900;
  const charScale = scene.settingKey === 'deduction_button' ? 1.95 : scene.settingKey === 'spikes_cliffhanger' ? 1.65 : 1.85;
  const neuronFx = scene.settingKey === 'deduction_button' && t >= 21.0 && t <= 27.5;
  drawCelCharacter(ctx, {
    x: charX, y: charY, scale: charScale, t,
    palette: RIYAN_PALETTE, proportions: RIYAN_PROPORTIONS,
    emotion: beat?.emotion ?? 'normal', eyeState: beat?.eyeState ?? 'normal',
    browState: beat?.browState ?? 'neutral', eyeline: beat?.eyeline ?? 'camera',
    gesture: beat?.gesture ?? 'idle_breathe', bodyAction: beat?.bodyAction ?? 'idle',
    viseme: activeViseme, jawOpen, blinkClosure: blink,
    beatStartSec: beat?.startSec ?? scene.startSec, beatEndSec: beat?.endSec ?? scene.endSec,
    gesturePeakSec: beat?.gesturePeakSec, isTalking, neuronFx,
  });
  ctx.restore();
  drawBroadcastOverlays(ctx, w, h, {
    t, durationSec: project.durationSec, viralHookText: project.viralHookText,
    endScreenText: project.endScreenText, beat, sceneTitle: scene.title,
  });
}

declare global {
  interface Window { __renderAt: (t: number) => Promise<boolean>; __ready: boolean; __project: typeof project; }
}
window.__project = project;
window.__renderAt = async (t: number) => { drawFrame(t); return true; };
Promise.all([
  document.fonts.load('400 34px "Noto Sans Bengali"'),
  document.fonts.load('700 44px "Noto Sans Bengali"'),
  document.fonts.load('900 44px "Noto Sans Bengali"'),
]).then(() => { drawFrame(0); window.__ready = true; });
