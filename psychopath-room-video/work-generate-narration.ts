import ESpeakNg from 'espeak-ng';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { PSYCHOPATH_ROOM_SCENES } from './src/lib/studio-seed';

const ffmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const rawDir = 'work/narration/raw';
const outDir = 'work/narration/lines';
fs.mkdirSync(rawDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });
const run = (args: string[]) => {
  const r = spawnSync(ffmpeg, args, { stdio: 'inherit' });
  if (r.status) process.exit(r.status ?? 1);
};
const duration = (file: string) => {
  const p = spawnSync(ffmpeg, ['-hide_banner','-i',file,'-f','null','-'], { encoding: 'utf8' }).stderr;
  const m = p.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  return m ? (+m[1])*3600+(+m[2])*60+(+m[3]) : 0;
};
const atempo = (value: number) => {
  const parts: number[] = []; let left=value;
  while (left>2) { parts.push(2); left/=2; }
  while (left<0.5) { parts.push(0.5); left/=0.5; }
  parts.push(left);
  return parts.map(v=>`atempo=${v.toFixed(7)}`);
};
const beats = PSYCHOPATH_ROOM_SCENES.flatMap(s=>s.beatsJson);
const manifest: any[] = [];
for (const b of beats) {
  const speed = b.speaker === 'MECHANICAL' ? 155 : b.speaker === 'CHARACTER' ? 188 : 184;
  const pitch = b.speaker === 'MECHANICAL' ? 24 : b.speaker === 'CHARACTER' ? 49 : 36;
  const raw = path.join(rawDir, `${b.id}.wav`);
  const m = await ESpeakNg({ arguments: ['-v','bn','-s',String(speed),'-p',String(pitch),'-a','170','-w',`/tmp/${b.id}.wav`, b.spokenText] });
  fs.writeFileSync(raw, Buffer.from(m.FS.readFile(`/tmp/${b.id}.wav`)));
  const trimmed = path.join(rawDir, `${b.id}-trim.wav`);
  run(['-y','-hide_banner','-loglevel','error','-i',raw,'-af','silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,aresample=48000','-ac','1','-ar','48000','-c:a','pcm_s24le',trimmed]);
  const natural = duration(trimmed);
  const window = b.endSec - b.startSec;
  const target = b.speaker === 'MECHANICAL' ? Math.min(1.6, window - 0.15) : Math.max(0.35, window - 0.12);
  let tempo = natural > target ? natural/target : natural < target*0.62 ? natural/(target*0.78) : 1;
  tempo = Math.max(0.5, Math.min(3.2, tempo));
  const filters = [...atempo(tempo), 'aresample=48000', 'highpass=f=60', 'lowpass=f=12000'];
  if (b.speaker === 'MECHANICAL') {
    filters.push('equalizer=f=1200:t=q:w=1.0:g=2', 'aecho=0.8:0.65:28:0.18');
  }
  filters.push('loudnorm=I=-20:TP=-2:LRA=7');
  const file = path.join(outDir, `${b.id}.wav`);
  run(['-y','-hide_banner','-loglevel','error','-i',trimmed,'-af',filters.join(','),'-ac','1','-ar','48000','-c:a','pcm_s24le',file]);
  const actual = duration(file);
  manifest.push({ id:b.id, who:b.speaker, t0:b.startSec+0.04, t1:b.endSec, file, text:b.spokenText, natural:+natural.toFixed(3), target:+target.toFixed(3), tempo:+tempo.toFixed(3), actual:+actual.toFixed(3) });
  console.log(b.id, b.speaker, `natural=${natural.toFixed(2)} target=${target.toFixed(2)} tempo=${tempo.toFixed(2)} actual=${actual.toFixed(2)}`);
}
fs.writeFileSync('work/narration/manifest.json', JSON.stringify(manifest,null,2));
