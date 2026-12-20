import fs from 'node:fs';
import { DOOMSDAY, DOOMSDAY_CHAPTERS } from './src/lib/projects';
import { NAMES } from './src/lib/anim';

const clean = (s: string) => s.replace(/\[\[|\]\]/g, '');
const words = (s: string) => clean(s).split(/\s+/).filter(Boolean);
const stamp = (t: number) => {
  const ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};

function chunk(text: string) {
  const out: string[] = [];
  let cur: string[] = [];
  let chars = 0;
  for (const w of words(text)) {
    cur.push(w);
    chars += w.length;
    if (cur.length >= 4 || chars > 22 || /[।?!…—:]$/.test(w)) { out.push(cur.join(' ')); cur = []; chars = 0; }
  }
  if (cur.length) out.push(cur.join(' '));
  return out;
}

let n = 1;
const srt: string[] = [];
const transcript: string[] = [];
for (const line of DOOMSDAY.lines) {
  const parts = chunk(line.text);
  const weights = parts.map((p) => Array.from(p).length + 1);
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < parts.length; i++) {
    const a = line.t0 + (line.t1 - line.t0) * acc / total;
    acc += weights[i];
    const b = i === parts.length - 1 ? line.t1 : line.t0 + (line.t1 - line.t0) * acc / total;
    srt.push(`${n++}\n${stamp(a)} --> ${stamp(b)}\n${parts[i]}\n`);
  }
  const who = line.who === 'narrator' ? 'ন্যারেটর' : NAMES[line.who];
  transcript.push(`[${stamp(line.t0).slice(3, 8)}–${stamp(line.t1).slice(3, 8)}] ${who}: ${clean(line.text)}`);
}
fs.writeFileSync('doomsday-bangla.srt', srt.join('\n'));
fs.writeFileSync('transcript-bn.txt', [
  'DOOMSDAY: মুখোশের পেছনের ঈশ্বর',
  '৯০ সেকেন্ডের বাংলা সংলাপ (সাবটাইটেল-উৎস)',
  '',
  ...transcript,
  '',
  'অধ্যায়:',
  ...DOOMSDAY_CHAPTERS.map((c) => `${c.t.toFixed(1)}s — ${c.name}`),
].join('\n'));
console.log(`Wrote ${n - 1} subtitle cards and ${DOOMSDAY.lines.length} dialogue lines.`);