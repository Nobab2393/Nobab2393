import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createCanvas, GlobalFonts } from '../node_modules/@napi-rs/canvas/index.js';
import { renderFrame } from './engine/render.ts';
import { DURATION } from './engine/story.ts';

const width = 2160, height = 3840, fps = 60;
const total = Math.round(DURATION * fps);
const scale = width / 1080;
const root = new URL('../../', import.meta.url);
const audio = new URL('../goat-episode-v9/soundtrack.wav', import.meta.url).pathname;
const output = new URL('../../deadly-puzzle/rig-ready/momo-story-cel-studio-2160x3840-60fps.tmp.mp4', import.meta.url).pathname;
GlobalFonts.registerFromPath(new URL('./HindSiliguri-Regular.ttf', import.meta.url).pathname, 'Hind Siliguri');
const ffmpeg = new URL('../../ComfyUI/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2', import.meta.url).pathname;
const args = [
  '-y','-hide_banner','-loglevel','error',
  '-f','rawvideo','-pixel_format','rgba','-video_size',`${width}x${height}`,'-framerate',String(fps),'-i','pipe:0',
  '-i',audio,'-filter_complex','[1:a]apad=pad_dur=1.6[a]','-map','0:v:0','-map','[a]',
  '-t',String(DURATION),'-c:v','libx264','-preset','ultrafast','-b:v','10M','-maxrate','14M','-bufsize','20M','-pix_fmt','yuv420p','-r',String(fps),
  '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',output
];
const enc = spawn(ffmpeg,args,{stdio:['pipe','ignore','inherit']});
enc.on('error',e=>{throw e});
const canvas = createCanvas(width,height), ctx=canvas.getContext('2d',{alpha:false});
for (let i=0;i<total;i++) {
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over';
  renderFrame(ctx,i/fps,{censor:false,subs:true});
  const px=ctx.getImageData(0,0,width,height).data;
  if (!enc.stdin.write(Buffer.from(px.buffer,px.byteOffset,px.byteLength))) await once(enc.stdin,'drain');
  if (i%120===0) console.error(`Rendered frame ${i+1}/${total}`);
}
enc.stdin.end();
const code=await new Promise((resolve,reject)=>{enc.on('close',resolve);enc.on('error',reject)});
if(code!==0) throw new Error(`ffmpeg exited with ${code}`);
console.log(`Rendered ${DURATION}s, ${width}x${height}, ${fps}fps to ${output}`);
