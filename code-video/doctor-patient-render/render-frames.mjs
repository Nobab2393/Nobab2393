import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createCanvas, GlobalFonts } from '../node_modules/@napi-rs/canvas/index.js';
import { renderFrame, FW, FH } from './engine/renderer.ts';
import { EPISODE } from './engine/episode.ts';

const scale=2,w=FW*scale,h=FH*scale,fps=24,total=Math.ceil(EPISODE.duration*fps);
GlobalFonts.registerFromPath(new URL('./HindSiliguri-Regular.ttf',import.meta.url).pathname,'Hind Siliguri');
const output=new URL('../../deadly-puzzle/rig-ready/doctor-and-forgetful-patient-1080x1920-24fps.tmp.mp4',import.meta.url).pathname;
const ffmpeg=new URL('../../ComfyUI/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2',import.meta.url).pathname;
const audio=new URL('./soundtrack.wav',import.meta.url).pathname;
const proc=spawn(ffmpeg,['-y','-hide_banner','-loglevel','error','-f','rawvideo','-pixel_format','rgba','-video_size',`${w}x${h}`,'-framerate',String(fps),'-i','pipe:0','-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','ultrafast','-crf','20','-pix_fmt','yuv420p','-r',String(fps),'-c:a','aac','-b:a','160k','-ar','48000','-shortest',output],{stdio:['pipe','ignore','inherit']});
proc.on('error',e=>{throw e});const canvas=createCanvas(w,h);const ctx=canvas.getContext('2d');
for(let i=0;i<total;i++){
 ctx.setTransform(scale,0,0,scale,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 renderFrame(ctx,EPISODE,Math.min(i/fps,EPISODE.duration),{frame:i});
 const d=ctx.getImageData(0,0,w,h).data;if(!proc.stdin.write(Buffer.from(d.buffer,d.byteOffset,d.byteLength)))await once(proc.stdin,'drain');
 if(i%120===0)console.error(`rendered frame ${i+1}/${total}`);
}
proc.stdin.end();const code=await new Promise((resolve,reject)=>{proc.on('close',resolve);proc.on('error',reject)});if(code!==0)throw new Error(`ffmpeg exit ${code}`);console.log(`Done ${EPISODE.duration}s ${w}x${h} at ${fps}fps`);
