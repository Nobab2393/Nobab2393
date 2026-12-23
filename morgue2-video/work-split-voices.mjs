import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const ffmpeg=path.resolve('../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
const cuts={
 a1:['a1.wav',0.289,3.671], a2:['a2-a3.wav',0.314,3.627], a3:['a2-a3.wav',4.324,7.698],
 b1:['b1.wav',0.276,4.944], b2:['b2-b3.wav',0.284,3.825], b3:['b2-b3.wav',4.155,7.794],
 c1:['c1-c2.wav',0.296,1.204], c2:['c1-c2.wav',1.658,3.445], c3:['c3.wav',0.263,4.406],
 c4:['c4.wav',0.244,5.809], d1:['d1-d2-d3.wav',0.264,1.941], d2:['d1-d2-d3.wav',2.627,7.0915],
 d3:['d1-d2-d3.wav',7.487,10.428], e1:['e1.wav',0.293,1.871], e2:['e2-e3.wav',0.287,3.511], e3:['e2-e3.wav',3.860,5.551],
};
fs.mkdirSync('voice',{recursive:true});
const durations={};
for(const [id,[src,start,end]] of Object.entries(cuts)){
 const out=`voice/${id}.wav`;
 const r=spawnSync(ffmpeg,['-y','-hide_banner','-loglevel','error','-ss',String(start),'-to',String(end),'-i',`work/voice-raw/${src}`,'-af','aresample=48000,highpass=f=55,lowpass=f=16000','-ac','1','-ar','48000','-c:a','pcm_s24le',out],{stdio:'inherit'});
 if(r.status)process.exit(r.status??1);
 const probe=spawnSync(ffmpeg,['-hide_banner','-i',out,'-f','null','-'],{encoding:'utf8'}).stderr;
 const m=probe.match(/Duration: (\d+):(\d+):(\d+\.\d+)/); durations[id]=m?(+m[1])*3600+(+m[2])*60+(+m[3]):0;
}
fs.writeFileSync('voice/natural-durations.json',JSON.stringify(durations,null,2));
console.log(durations);
