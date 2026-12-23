import fs from 'node:fs';
import { MORGUE2 } from './src/lib/morgue2/story';
const stamp = (seconds: number) => {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  const z = ms % 1000;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(z).padStart(3,'0')}`;
};
const srt = MORGUE2.lines.map((line, i) => `${i + 1}\n${stamp(line.start)} --> ${stamp(line.start + line.dur)}\n${line.text}`).join('\n\n') + '\n';
fs.writeFileSync('morgue-mirror-killer-part2-bangla.srt', srt);
console.log({ cards: MORGUE2.lines.length, first: MORGUE2.lines[0].start, lastEnd: MORGUE2.lines.at(-1)!.start + MORGUE2.lines.at(-1)!.dur });
