import fs from 'node:fs';
import { MORGUE3 } from './src/lib/morgue3/story';
const stamp = (value: number) => {
  const ms = Math.round(value * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
const cards = MORGUE3.lines.map((line, i) => `${i + 1}\n${stamp(line.start)} --> ${stamp(line.start + line.dur)}\n${line.text}`);
fs.writeFileSync('morgue-table-3-part3-bangla.srt', cards.join('\n\n') + '\n');
console.log({ cards: cards.length, first: MORGUE3.lines[0].start, lastEnd: MORGUE3.lines[MORGUE3.lines.length - 1].start + MORGUE3.lines[MORGUE3.lines.length - 1].dur });
