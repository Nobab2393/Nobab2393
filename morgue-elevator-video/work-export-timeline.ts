import fs from 'node:fs';
import { PROJECT, SCENES, AUDIO_CLIPS, TOTAL_FRAMES, TOTAL_DURATION_SEC } from './src/lib/timeline';
const ts = (v: number) => {
  const ms = Math.round(v * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  const z = ms % 1000;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(z).padStart(3,'0')}`;
};
const beats = SCENES.flatMap(s => s.beats);
const srt = beats.map((b, i) => `${i + 1}\n${ts(b.startTime)} --> ${ts(b.endTime)}\n${b.subtitle}\n`).join('\n');
fs.writeFileSync('morgue-elevator-bangla.srt', srt);
fs.mkdirSync('work/qc', { recursive: true });
fs.writeFileSync('work/qc/timeline.json', JSON.stringify({ project: PROJECT, scenes: SCENES, audioClips: AUDIO_CLIPS, totalFrames: TOTAL_FRAMES, totalDuration: TOTAL_DURATION_SEC }, null, 2));
console.log({ beats: beats.length, totalFrames: TOTAL_FRAMES, totalDuration: TOTAL_DURATION_SEC });
