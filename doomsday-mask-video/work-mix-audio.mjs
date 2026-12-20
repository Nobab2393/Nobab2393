import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const ffmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const rows = JSON.parse(fs.readFileSync('work/voice/manifest.json', 'utf8'));
const args = ['-y', '-hide_banner', '-loglevel', 'warning', '-i', 'work/sfx.wav'];
for (const r of rows) args.push('-i', r.file);
const filters = ['[0:a]volume=0.92[sfx]'];
const labels = ['[sfx]'];
rows.forEach((r, i) => {
  const delay = Math.round((r.t0 + 0.035) * 1000);
  filters.push(`[${i + 1}:a]volume=1.42,adelay=${delay}:all=1[v${i}]`);
  labels.push(`[v${i}]`);
});
filters.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=longest,atrim=0:90,alimiter=limit=0.95:level=false,loudnorm=I=-16:TP=-1.5:LRA=11[out]`);
args.push('-filter_complex', filters.join(';'), '-map', '[out]', '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s24le', 'work/mix.wav');
const result = spawnSync(ffmpeg, args, { stdio: 'inherit' });
if (result.status) process.exit(result.status);
console.log('Mixed', rows.length, 'voice clips with procedural score -> work/mix.wav');