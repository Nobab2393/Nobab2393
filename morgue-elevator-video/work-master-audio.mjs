import { spawnSync } from 'node:child_process';
import path from 'node:path';
const ffmpeg = process.env.FFMPEG_PATH || path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const input = 'work/audio/mix.wav';
const output = 'work/audio/final.wav';
// The source mix already measures -16.27 LUFS. Use only a transparent peak
// limiter here rather than dynamic loudness pumping on a dialogue-heavy mix.
const r = spawnSync(ffmpeg, ['-y','-hide_banner','-loglevel','warning','-i',input,'-af','alimiter=limit=0.84:level=false,aresample=48000','-ac','2','-ar','48000','-c:a','pcm_s24le','-t','98.5',output], { stdio: 'inherit' });
if (r.status) process.exit(r.status ?? 1);
const measure = spawnSync(ffmpeg, ['-hide_banner','-i',output,'-af','ebur128=peak=true','-f','null','-'], { encoding: 'utf8' });
const summary = measure.stderr.split('\n').filter(l => /I:|LRA:|Peak:/.test(l)).slice(-8).join('\n');
console.log(summary);
