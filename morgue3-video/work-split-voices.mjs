import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const bundledFfmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const ffmpeg = process.env.FFMPEG_PATH || (fs.existsSync(bundledFfmpeg) ? bundledFfmpeg : 'ffmpeg');
// [group file, speech start, speech end]. Pads preserve natural attack/release.
const cuts = {
  a1: ['g1-a1-a2.wav', 0.289625, 2.469875],
  a2: ['g1-a1-a2.wav', 3.095167, 4.588333],
  b1: ['g2-b1-b2.wav', 0.291375, 3.112833],
  b2: ['g2-b1-b2.wav', 3.381167, 5.374],
  b3: ['g3-b3-c1.wav', 0.29325, 2.275917],
  c1: ['g3-b3-c1.wav', 2.966958, 5.864708],
  c2: ['g4-c2-c3.wav', 0.291875, 1.868917],
  c3: ['g4-c2-c3.wav', 2.504417, 4.1605],
  d1: ['g5-d1-d2.wav', 0.268, 1.910583],
  d2: ['g5-d1-d2.wav', 2.574083, 4.227667],
  d3: ['g6-d3-d4.wav', 0.279292, 2.263417],
  d4: ['g6-d3-d4.wav', 2.465083, 4.834417],
  d5: ['g7-d5-e1.wav', 0.266167, 4.420375],
  e1: ['g7-d5-e1.wav', 4.756458, 6.908458],
  e2: ['g8-e2.wav', 0.284417, 1.027292],
};
fs.mkdirSync('voice', { recursive: true });
const durations = {};
for (const [id, [src, speechStart, speechEnd]] of Object.entries(cuts)) {
  const start = Math.max(0, speechStart - 0.06);
  const end = speechEnd + 0.08;
  const out = `voice/${id}.wav`;
  const r = spawnSync(ffmpeg, ['-y','-hide_banner','-loglevel','error','-ss',start.toFixed(6),'-t',(end-start).toFixed(6),'-i',`voice-raw-trim/${src}`,'-af','aresample=48000,highpass=f=55,lowpass=f=16000','-ac','1','-ar','48000','-c:a','pcm_s24le',out], { stdio: 'inherit' });
  if (r.status) process.exit(r.status ?? 1);
  const probe = spawnSync(ffmpeg, ['-hide_banner','-i',out,'-f','null','-'], { encoding: 'utf8' }).stderr;
  const m = probe.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  durations[id] = m ? (+m[1])*3600 + (+m[2])*60 + (+m[3]) : 0;
}
fs.writeFileSync('voice/natural-durations.json', JSON.stringify(durations, null, 2));
console.log(durations);
console.log('speech total', Object.values(durations).reduce((a,b)=>a+b,0));
