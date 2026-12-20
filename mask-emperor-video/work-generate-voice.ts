import ESpeakNg from 'espeak-ng';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { storyLines } from './src/story/script';

const ffmpeg = '.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2';
const outDir = 'work/voice';
fs.mkdirSync(outDir, { recursive: true });

const pitch: Record<string, number> = { narrator: 32, tyrant: 24, kai: 64, orren: 43, mentor: 38, arin: 36, nia: 72, kaiTeen: 62 };
const clean = (s: string) => s.replace(/\*/g, '').replace(/[()]/g, '').replace(/[‘’]/g, '').trim();
const rows: any[] = [];

for (const line of storyLines) {
  const text = clean(line.text);
  const raw = path.join(outDir, `${line.id}-raw.wav`);
  const m = await ESpeakNg({ arguments: ['-v', 'bn', '-s', '205', '-p', String(pitch[line.who] ?? 35), '-a', '160', '-w', `/tmp/${line.id}.wav`, text] });
  fs.writeFileSync(raw, Buffer.from(m.FS.readFile(`/tmp/${line.id}.wav`)));
  const probe = spawnSync(ffmpeg, ['-hide_banner', '-i', raw, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const dm = probe.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  const natural = dm ? (+dm[1]) * 3600 + (+dm[2]) * 60 + (+dm[3]) : 0;
  const window = line.t1 - line.t0;
  const target = Math.max(0.45, window - 0.10);
  let tempo = natural > target ? natural / target : natural < target * 0.72 ? natural / (target * 0.92) : 1;
  tempo = Math.max(0.5, Math.min(3.2, tempo));
  const fitted = path.join(outDir, `${line.id}.wav`);
  const tempoFilters = tempo > 2 ? [`atempo=2`, `atempo=${(tempo / 2).toFixed(6)}`] : [`atempo=${tempo.toFixed(6)}`];
  const filters = [...tempoFilters, 'aresample=48000', 'highpass=f=70', 'lowpass=f=11000'];
  execFileSync(ffmpeg, ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af', filters.join(','), '-ac', '1', '-ar', '48000', fitted]);
  rows.push({ id: line.id, who: line.who, t0: line.t0, t1: line.t1, text, natural: +natural.toFixed(3), target: +target.toFixed(3), tempo: +tempo.toFixed(3), file: fitted });
  console.log(line.id, line.who, `natural=${natural.toFixed(2)} window=${window.toFixed(2)} tempo=${tempo.toFixed(2)}`);
}
fs.writeFileSync('work/voice/manifest.json', JSON.stringify(rows, null, 2));
