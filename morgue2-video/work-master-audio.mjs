import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const ffmpeg = process.env.FFMPEG_PATH || path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const input = 'work/audio/mix.wav';
const output = 'work/audio/final.wav';
const run = (args) => spawnSync(ffmpeg, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
// Remove clipped peaks before loudness normalization. Keep a conservative
// ceiling so the one-second reveal remains exact after the loudness pass.
const pre = run(['-y','-hide_banner','-loglevel','warning','-i',input,'-af','highpass=f=35,alimiter=limit=0.7:level=false:attack=5:release=70,aresample=48000','-ac','2','-ar','48000','-c:a','pcm_s24le','-t','45','work/audio/pre-master.wav']);
if (pre.status) { console.error(pre.stderr); process.exit(pre.status ?? 1); }
const first = run(['-hide_banner','-i','work/audio/pre-master.wav','-af','loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json','-f','null','-']);
const text = first.stderr;
const m = text.match(/\{\s*"input_i"[\s\S]*?\}/);
if (!m) { console.error(text.slice(-4000)); process.exit(1); }
const measured = JSON.parse(m[0]);
const af = `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${measured.input_i}:measured_TP=${measured.input_tp}:measured_LRA=${measured.input_lra}:measured_thresh=${measured.input_thresh}:offset=${measured.target_offset}:linear=true:print_format=summary`;
const second = run(['-y','-hide_banner','-loglevel','warning','-i','work/audio/pre-master.wav','-af',af,'-ac','2','-ar','48000','-c:a','pcm_s24le','-t','45',output]);
if (second.status) { console.error(second.stderr); process.exit(second.status ?? 1); }
// Digital-zero once more so no resampler/limiter tail can touch the reveal.
const clean = run(['-y','-hide_banner','-loglevel','warning','-i',output,'-af','volume=enable=\'between(t,28.93692136084775,29.93692136084775)\':volume=0','-ac','2','-ar','48000','-c:a','pcm_s24le','-t','45','work/audio/final-clean.wav']);
if (clean.status) { console.error(clean.stderr); process.exit(clean.status ?? 1); }
fs.renameSync('work/audio/final-clean.wav', output);
const measure = run(['-hide_banner','-i',output,'-af','ebur128=peak=true','-f','null','-']);
const lines = measure.stderr.split('\n');
const summary = lines.slice(lines.findIndex(l => l.includes('Summary:'))).join('\n');
fs.writeFileSync('work/audio/loudness.json', JSON.stringify({ measured, filter: af, summary }, null, 2));
console.log(summary);
