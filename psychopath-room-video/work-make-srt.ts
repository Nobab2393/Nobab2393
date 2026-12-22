import fs from 'node:fs';
import { PSYCHOPATH_ROOM_SCENES } from './src/lib/studio-seed';
const esc=(t:string)=>t.replace(/\s*\[([^\]]+)\]\s*/g,'$1 ').trim();
const ts=(v:number)=>{const ms=Math.round(v*1000);const h=Math.floor(ms/3600000);const m=Math.floor(ms/60000)%60;const s=Math.floor(ms/1000)%60;const z=ms%1000;return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(z).padStart(3,'0')}`};
const beats=PSYCHOPATH_ROOM_SCENES.flatMap(s=>s.beatsJson);
fs.writeFileSync('psychopath-bangla.srt',beats.map((b,i)=>`${i+1}\n${ts(b.startSec)} --> ${ts(b.endSec)}\n${esc(b.subtitleText)}\n`).join('\n'));
