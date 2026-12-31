import { EPISODE,LIPS } from './engine/episode';
import { writeFileSync } from 'node:fs';
writeFileSync(new URL('./audio-data.json',import.meta.url),JSON.stringify({duration:EPISODE.duration,lines:EPISODE.lines.map(l=>({...l,keys:LIPS[l.id]?.keys??[]})),sfx:EPISODE.sfx}));
