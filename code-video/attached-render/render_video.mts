import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildVisemeTimeline, drawBroadcastOverlays, drawCelBackground,
  drawCelCharacter, getBlinkClosure, getVisemeAtTime,
} from './cel-engine';
import { PSYCHOPATH_ROOM_SCENES, RIYAN_PALETTE, RIYAN_PROPORTIONS } from './studio-seed';

const here = path.dirname(fileURLToPath(import.meta.url));
const W = 1080, H = 1920, FPS = 24, DURATION = 45;
const OUTPUT = path.resolve(here, '../../deadly-puzzle/rig-ready/psychopaths-room-part-1-9x16-24fps.mp4');
GlobalFonts.registerFromPath(path.resolve(here, '../../303-cinematic-part1/HindSiliguri-Regular.ttf'), 'Hind Siliguri');
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
const allBeats = PSYCHOPATH_ROOM_SCENES.flatMap((scene) => scene.beatsJson);
const visemeMap = new Map(allBeats.map((beat) => [beat.id,
  buildVisemeTimeline(beat.spokenText, beat.startSec, beat.endSec, beat.speaker),
]));
const ffmpeg = path.resolve(here, '../../ComfyUI/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const proc = spawn(ffmpeg, ['-y','-loglevel','error','-f','image2pipe','-vcodec','png','-framerate',String(FPS),'-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',OUTPUT], { stdio: ['pipe','ignore','inherit'] });

for (let i=0; i<DURATION*FPS; i++) {
  const t=i/FPS;
  const scene=PSYCHOPATH_ROOM_SCENES.find((s)=>t>=s.startSec&&t<s.endSec)??PSYCHOPATH_ROOM_SCENES.at(-1)!;
  const beat=scene.beatsJson.find((b)=>t>=b.startSec&&t<b.endSec)??scene.beatsJson.at(-1)??null;
  ctx.save(); ctx.clearRect(0,0,W,H);
  let camScale=1,camX=0,camY=0;
  if(scene.cameraMode==='slow_push') camScale=1+Math.min(1,Math.max(0,(t-scene.startSec)/Math.max(1,scene.endSec-scene.startSec)))*.1;
  else if(scene.cameraMode==='shake_impact') { const since=t-scene.startSec; if(since>=.15&&since<=.75){camX=Math.sin(t*75)*14;camY=Math.cos(t*62)*10;} }
  if(t>=33.6&&t<=34.5){camX+=Math.sin(t*85)*16;camY+=Math.cos(t*70)*12;}
  ctx.translate(W/2+camX,H/2+camY);ctx.scale(camScale,camScale);ctx.translate(-W/2,-H/2);
  drawCelBackground(ctx,W,H,scene.settingKey,scene.moodColor,t);
  const isTalking=!!beat&&beat.speaker!=='SILENCE'&&beat.speaker!=='MECHANICAL'&&t<=beat.endSec-.15;
  const active=beat&&isTalking?getVisemeAtTime(visemeMap.get(beat.id)??[],t):{viseme:'CLOSED' as const,jawOpen:0};
  const blink=getBlinkClosure(t,beat?.extraBlinkAtSec);
  const charX=scene.settingKey==='acid_pillar'||scene.settingKey==='deduction_button'?355:W/2;
  const charY=scene.settingKey==='spikes_cliffhanger'?1210:scene.settingKey==='deduction_button'?930:900;
  const scale=scene.settingKey==='deduction_button'?1.95:scene.settingKey==='spikes_cliffhanger'?1.65:1.85;
  drawCelCharacter(ctx,{x:charX,y:charY,scale,t,palette:RIYAN_PALETTE,proportions:RIYAN_PROPORTIONS,
    emotion:beat?.emotion??'normal',eyeState:beat?.eyeState??'normal',browState:beat?.browState??'neutral',eyeline:beat?.eyeline??'camera',
    gesture:beat?.gesture??'idle_breathe',bodyAction:beat?.bodyAction??'idle',viseme:active.viseme,jawOpen:active.jawOpen,
    blinkClosure:blink,beatStartSec:beat?.startSec??scene.startSec,beatEndSec:beat?.endSec??scene.endSec,
    gesturePeakSec:beat?.gesturePeakSec,isTalking,neuronFx:scene.settingKey==='deduction_button'&&t>=21&&t<=27.5});
  ctx.restore();
  drawBroadcastOverlays(ctx,W,H,{t,durationSec:DURATION,viralHookText:'৯৯% মানুষ প্রথমবারেই মারা যাবে!',endScreenText:'WHAT IS THE REAL ANSWER? [SMILE] OR [BLOOD]? (PART 2 COMING!)',beat,sceneTitle:scene.title});
  const png=canvas.toBuffer('image/png'); if(!proc.stdin.write(png)) await once(proc.stdin,'drain');
  if(i%120===0) console.error(`Rendered ${i}/${DURATION*FPS} (${t.toFixed(1)}s)`);
}
proc.stdin.end(); const [code]=await once(proc,'close'); if(code!==0) throw new Error(`ffmpeg exited ${code}`);
console.log(`Rendered ${DURATION}s to ${OUTPUT}`);
