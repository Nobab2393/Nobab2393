import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const ffmpeg = '.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2';
const outDir = 'work/new-voice/lines';
fs.mkdirSync(outDir, { recursive: true });

// TTS pauses identify the source-script line boundaries inside each narration group.
const segments = [
  ['l1', 'group-01.mp3', 0.38525, 4.302292, 0.2, 3.2],
  ['l2', 'group-01.mp3', 4.578458, 11.39225, 3.2, 6.4],
  ['l3', 'group-01.mp3', 11.744458, 16.759375, 6.4, 11.2],
  ['l4', 'group-01.mp3', 17.310625, 21.157917, 11.2, 14.8],
  ['l5', 'group-01.mp3', 21.462417, 24.996333, 14.8, 18.4],
  ['l6', 'group-02.mp3', 0.262542, 11.314458, 18.4, 25.6],
  ['l7', 'group-02.mp3', 12.590333, 14.027042, 26.0, 27.5],
  ['l8', 'group-02.mp3', 15.340042, 19.8095, 28.3, 33.0],
  ['l9', 'group-02.mp3', 20.728, 27.019875, 33.0, 37.0],
  ['l10', 'group-02.mp3', 27.8085, 32.757792, 37.0, 41.5],
  ['l11', 'group-03.mp3', 0.294375, 3.447583, 41.8, 44.4],
  ['l12', 'group-03.mp3', 3.898875, 9.040583, 44.4, 47.2],
  ['l13', 'group-03.mp3', 9.680708, 18.233333, 47.2, 53.2],
  ['l14', 'group-03.mp3', 18.80175, 23.343542, 53.2, 56.6],
  ['l15', 'group-03.mp3', 23.908375, 27.606, 56.6, 58.8],
  ['l16', 'l16.mp3', 0.265375, 10.067833, 58.8, 64.6],
  ['l17', 'group-04.mp3', 9.862875, 12.908625, 64.8, 67.4],
  ['l18', 'l18.mp3', 0.286333, 7.715833, 67.4, 72.8],
  ['l19', 'group-04.mp3', 21.014458, 24.2155, 72.8, 74.6],
  ['l20', 'l20.mp3', 0.301292, 13.60875, 74.6, 83.0],
  ['l21', 'l21.mp3', 0.237125, 5.111333, 83.0, 86.0],
  ['l22', 'l22.mp3', 0.26675, 14.756792, 86.0, 90.0],
];

const manifest = [];
for (const [id, source, start, end, t0, t1] of segments) {
  const natural = end - start;
  const window = t1 - t0;
  const target = Math.max(0.45, window - 0.10);
  let tempo = natural > target ? natural / target : natural < target * 0.72 ? natural / (target * 0.92) : 1;
  tempo = Math.max(0.5, Math.min(4.2, tempo));
  const filters = [
    `atrim=start=${start.toFixed(6)}:end=${end.toFixed(6)}`,
    'asetpts=PTS-STARTPTS',
  ];
  if (tempo > 2) filters.push('atempo=2', `atempo=${(tempo / 2).toFixed(7)}`);
  else filters.push(`atempo=${tempo.toFixed(7)}`);
  filters.push('aresample=48000', 'highpass=f=65', 'lowpass=f=12000');
  const file = `${outDir}/${id}.wav`;
  const r = spawnSync(ffmpeg, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', `work/new-voice/${source}`,
    '-af', filters.join(','), '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s24le', file,
  ], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
  manifest.push({ id, t0, t1, file, natural: +natural.toFixed(3), target: +target.toFixed(3), tempo: +tempo.toFixed(3) });
  console.log(id, `natural=${natural.toFixed(2)} target=${target.toFixed(2)} tempo=${tempo.toFixed(2)}`);
}
fs.writeFileSync('work/new-voice/manifest.json', JSON.stringify(manifest, null, 2));