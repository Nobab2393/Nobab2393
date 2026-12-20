import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ffmpeg = path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const sourceDir = 'voice-source';
const outDir = 'work/voice/lines';
const trimDir = 'work/voice/relaxed-trim';
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(trimDir, { recursive: true });

// Boundaries are the natural paragraph pauses in the two generated narration groups.
// The selected replacement narrator is retained. Narrator lines receive a calmer
// delivery: short internal pauses are tightened so the words themselves can be
// slowed down without changing any of the locked 90-second story windows.
const rows = [
  { id: 'l01', who: 'narrator', group: 'a', start: 0, end: 10.453243, t0: 0.3, t1: 5.9, pitch: 0 },
  { id: 'l02', who: 'narrator', group: 'a', start: 10.988549, end: 19.163605, t0: 6.3, t1: 13.6, pitch: 0 },
  { id: 'l03', who: 'narrator', group: 'a', start: 19.629274, end: 22.658549, t0: 13.8, t1: 19.5, pitch: 0 },
  { id: 'l04', who: 'narrator', group: 'a', start: 23.092585, end: 31.251542, t0: 19.7, t1: 25.7, pitch: 0 },
  { id: 'l05', who: 'peter', group: 'a', start: 31.732948, end: 32.248912, t0: 26.1, t1: 27.6, pitch: 2.5 },
  { id: 'l06', who: 'narrator', group: 'a', start: 32.675986, end: 44.932018, t0: 31.6, t1: 41.9, pitch: 0 },
  { id: 'l07', who: 'narrator', group: 'a', start: 45.302902, end: 62.71, t0: 42.2, t1: 58.8, pitch: 0 },
  { id: 'l08', who: 'doom', group: 'b', start: 0, end: 8.517982, t0: 59.2, t1: 65, pitch: -3.5 },
  { id: 'l09', who: 'narrator', group: 'b', start: 9.027347, end: 22.919841, t0: 65.2, t1: 75.8, pitch: 0 },
  { id: 'l10', who: 'strange', group: 'b', start: 23.395918, end: 36.907052, t0: 76.1, t1: 83.8, pitch: -1.5 },
  { id: 'l11', who: 'narrator', group: 'b', start: 37.360272, end: 41.269819, t0: 83.95, t1: 86.1, pitch: 0 },
  { id: 'l12', who: 'narrator', group: 'b', start: 41.707143, end: 53.516757, t0: 86.3, t1: 89.95, pitch: 0 },
];

const run = (args) => {
  const result = spawnSync(ffmpeg, args, { stdio: 'inherit' });
  if (result.status) process.exit(result.status ?? 1);
};
const duration = (file) => {
  const probe = spawnSync(ffmpeg, ['-hide_banner', '-i', file, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const m = probe.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : 0;
};
const atempo = (value) => {
  const parts = [];
  let left = value;
  while (left > 2) { parts.push(2); left /= 2; }
  while (left < 0.5) { parts.push(0.5); left /= 0.5; }
  parts.push(left);
  return parts.map((v) => `atempo=${v.toFixed(7)}`);
};

const manifest = [];
for (const r of rows) {
  const original = r.end - r.start;
  const target = Math.max(0.35, r.t1 - r.t0 - 0.12);
  let source = path.join(sourceDir, `narration-${r.group}.mp3`);
  let sourceStart = r.start;
  let natural = original;

  if (r.who === 'narrator') {
    // Tighten only pauses that are long enough to be heard as hesitation.
    // Leaving 80 ms keeps consonants and sentence joins intact.
    const trimmed = path.join(trimDir, `${r.id}.wav`);
    run([
      '-y', '-hide_banner', '-loglevel', 'error',
      '-ss', r.start.toFixed(6), '-t', original.toFixed(6), '-i', source,
      '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02:stop_periods=-1:stop_threshold=-45dB:stop_silence=0.08,aresample=48000',
      '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s24le', trimmed,
    ]);
    const trimmedNatural = duration(trimmed);
    // Very short lines are already deliberately slow; further stretching would
    // make their vowels unnatural. Keep their original untrimmed recording.
    if (trimmedNatural >= target * 0.88) {
      source = trimmed;
      sourceStart = 0;
      natural = trimmedNatural;
    }
  }

  const tempo = Math.max(0.5, natural / (natural < target ? target * 0.94 : target));
  const filters = [];
  if (sourceStart !== 0 || source.endsWith('.mp3')) {
    filters.push(`atrim=start=${sourceStart.toFixed(6)}:end=${(sourceStart + natural).toFixed(6)}`, 'asetpts=PTS-STARTPTS');
  }
  filters.push(...atempo(tempo));
  if (r.pitch !== 0) {
    const factor = 2 ** (r.pitch / 12);
    filters.push(`asetrate=${Math.round(48000 * factor)}`, 'aresample=48000', `atempo=${(1 / factor).toFixed(7)}`);
  }
  filters.push('aresample=48000', 'highpass=f=60', 'lowpass=f=11500');
  if (r.who === 'narrator') {
    filters.push('equalizer=f=2800:t=q:w=1.1:g=-1.5', 'acompressor=threshold=-21dB:ratio=1.7:attack=12:release=140:makeup=1.2', 'loudnorm=I=-20:TP=-2:LRA=7');
  } else {
    filters.push('loudnorm=I=-19:TP=-2:LRA=7');
  }
  const file = path.join(outDir, `${r.id}.wav`);
  run([
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', source,
    '-af', filters.join(','), '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s24le', file,
  ]);
  manifest.push({
    id: r.id, who: r.who, t0: r.t0, t1: r.t1, file,
    natural: +natural.toFixed(3), originalNatural: +original.toFixed(3), target: +target.toFixed(3),
    tempo: +tempo.toFixed(3), pitchSemitones: r.pitch,
    delivery: r.who === 'narrator' ? 'relaxed-calmer' : 'character-dramatic',
  });
  console.log(r.id, r.who, `natural=${natural.toFixed(2)} original=${original.toFixed(2)} target=${target.toFixed(2)} tempo=${tempo.toFixed(2)} pitch=${r.pitch}`);
}
const manifestJson = JSON.stringify(manifest, null, 2);
fs.writeFileSync('work/voice/manifest.json', manifestJson);
fs.writeFileSync(path.join(sourceDir, 'manifest.json'), manifestJson);
