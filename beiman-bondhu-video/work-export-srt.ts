import fs from 'node:fs';
const timeline = JSON.parse(fs.readFileSync('work/timeline.json', 'utf8'));
const stamp = (seconds: number) => {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
};
const body = timeline.clips.map((c: { start: number; end: number; text: string }, i: number) =>
  `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text}\n`).join('\n');
fs.writeFileSync('beiman-bondhu-narak-jontona-bangla.srt', body);
console.log(body);
