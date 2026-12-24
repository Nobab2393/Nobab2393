import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const FF=process.env.FFMPEG_PATH||path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const t=JSON.parse(fs.readFileSync('work/timeline.json','utf8'));
const args=['-y','-hide_banner','-loglevel','warning','-i','work/audio/sfx-music.wav'];
for(const s of t.segments) args.push('-i',s.file);
const parts=[];
parts.push('[0:a]aformat=sample_rates=48000:channel_layouts=stereo[bed]');
const labels=['[bed]'];
t.segments.forEach((s,i)=>{
  const ms=Math.round(s.t0*1000);
  const gain=s.who==='faruk'?1.0:1.15;
  parts.push(`[${i+1}:a]aresample=48000,adelay=${ms}:all=1,volume=${gain},aformat=channel_layouts=stereo[v${i}]`);
  labels.push(`[v${i}]`);
});
parts.push(`${labels.join('')}amix=inputs=${labels.length}:duration=longest:normalize=0,atrim=0:${t.outputDuration},asetpts=PTS-STARTPTS[mix]`);
args.push('-filter_complex',parts.join(';'),'-map','[mix]','-ac','2','-ar','48000','-c:a','pcm_s24le','work/audio/mix-pre.wav');
execFileSync(FF,args,{stdio:'inherit'});
function loudness(file){
  const r=spawnSync(FF,['-hide_banner','-i',file,'-af','loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json','-f','null','-'],{encoding:'utf8',maxBuffer:20*1024*1024});
  const text=`${r.stdout||''}${r.stderr||''}`;
  fs.writeFileSync('work/audio/mix-pre-loudnorm.log',text);
  const m=text.match(/\{\s*"input_i"[\s\S]*?\}/);
  return m?JSON.parse(m[0]):null;
}
const measured=loudness('work/audio/mix-pre.wav');
console.log('premix loudness',measured);
if(!measured)process.exit(1);
fs.writeFileSync('work/audio/mix-pre-loudness.json',JSON.stringify(measured,null,2));const gain=Number((-16-Number(measured.input_i)).toFixed(3));
const limit=0.789; // sample ceiling chosen so measured true peak stays below -1.5 dBTP
execFileSync(FF,['-y','-hide_banner','-loglevel','warning','-i','work/audio/mix-pre.wav','-af',`volume=${gain}dB,alimiter=limit=${limit}:level=false:attack=5:release=60`,'-ac','2','-ar','48000','-c:a','pcm_s24le','work/audio/audio-master.wav'],{stdio:'inherit'});
const final=loudness('work/audio/audio-master.wav');
fs.writeFileSync('work/audio/audio-master-loudness.json',JSON.stringify({...final,preGainDb:gain},null,2));
console.log('master loudness',{...final,preGainDb:gain});
