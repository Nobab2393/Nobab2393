import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
const ffmpeg=path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const m=JSON.parse(fs.readFileSync('work/narration/manifest.json','utf8'));
const args=['-y','-hide_banner','-loglevel','error','-i','work/audio/sfx.wav'];
for(const l of m) args.push('-i',l.file);
const filters=[]; const labels=[]; let n=0;
for(const l of m){
  const index=++n; const start=Math.round(l.t0*1000); const windows=[`between(t,${l.t0.toFixed(3)},${l.t1.toFixed(3)})`]; const gainExpr=windows.join('+');
  filters.push(`[${index}:a]aformat=sample_rates=48000:channel_layouts=mono,adelay=${start},acopy[v${index}]`);
  labels.push(`[v${index}]`);
}
// Music/SFX ducking is applied only to source 0, driven by each narration interval.
let duck='[0:a]';
for(let i=0;i<m.length;i++){
  const l=m[i]; const out=i===m.length-1?'sducked':`d${i}`;
  duck=`[${i===0?'0:a':`d${i-1}`}]volume='if(between(t,${l.t0.toFixed(3)},${l.t1.toFixed(3)}),0.35,1)':eval=frame[${out}]`;
}
filters.push(duck);
filters.push(`[sducked]${labels.join('')}amix=inputs=${m.length+1}:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.97:level=false,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`);
args.push('-filter_complex',filters.join(';'),'-map','[aout]','-ac','2','-ar','48000','-c:a','pcm_s24le','-t','45','work/audio/final.wav');
const r=spawnSync(ffmpeg,args,{stdio:'inherit'});if(r.status)process.exit(r.status??1);
