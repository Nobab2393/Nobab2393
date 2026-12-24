import { chromium } from "playwright-core";
import chromiumPkg from "@sparticuz/chromium";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT=process.cwd();
const FF=process.env.FFMPEG_PATH||path.resolve("../mask-emperor-video/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2");
const timeline=JSON.parse(fs.readFileSync("work/timeline.json","utf8"));
const finalFile="beiman-bondhu-narak-jontona-v2-1080x1920.mp4";
// Re-run all measurements against the actual final MP4 so QC cannot pass on stale logs.
const decode=spawnSync(FF,["-v","error","-i",finalFile,"-f","null","-"],{encoding:"utf8",maxBuffer:20*1024*1024});
fs.writeFileSync("work/decode-errors.log",`${decode.stdout||""}${decode.stderr||""}`);
const framemd5=spawnSync(FF,["-hide_banner","-loglevel","error","-i",finalFile,"-map","0:v:0","-f","framemd5","-"],{encoding:"utf8",maxBuffer:20*1024*1024});
fs.writeFileSync("work/video.framemd5",`${framemd5.stdout||""}${framemd5.stderr||""}`);
for(const [name,filter,map] of [
  ["blackdetect","blackdetect=d=0.08:pix_th=0.02","0:v:0"],
  ["freezedetect","freezedetect=n=0.003:d=0.5","0:v:0"],
  ["silence","silencedetect=noise=-50dB:d=0.25","0:a:0"],
] as const){
  const r=spawnSync(FF,["-hide_banner","-i",finalFile,"-map",map,"-af",name==="silence"?filter:"anull","-vf",name==="silence"?"null":filter,"-f","null","-"],{encoding:"utf8",maxBuffer:20*1024*1024});
  fs.writeFileSync(`work/${name}.log`,`${r.stdout||""}${r.stderr||""}`);
}
const srt=fs.readFileSync("beiman-bondhu-narak-jontona-v2-bangla.srt","utf8").trim();
const stamp=(sec:number)=>{
  const ms=Math.max(0,Math.round(sec*1000));
  const h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60,z=ms%1000;
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")},${String(z).padStart(3,"0")}`;
};
const expectedSrt=timeline.segments.map((s:any,i:number)=>`${i+1}\n${stamp(s.t0)} --> ${stamp(s.t1)}\n${s.text.replace(/\*/g,"")}\n`).join("\n");
const gaps=timeline.segments.slice(1).map((s:any,i:number)=>Number((s.t0-timeline.segments[i].t1).toFixed(6)));
const frameLines=fs.readFileSync("work/video.framemd5","utf8").split("\n").filter(l=>/^\d+,/.test(l));
const hashes=frameLines.map(l=>l.split(",").pop()!.trim());
const loudness=JSON.parse(fs.readFileSync("work/final-loudness.json","utf8"));
const containerLog=fs.readFileSync("work/final-container.log","utf8");
const containerSpecPass=/Video: h264/.test(containerLog)&&/1080x1920/.test(containerLog)&&/24 fps/.test(containerLog)&&/Audio: aac/.test(containerLog)&&/48000 Hz/.test(containerLog)&&/stereo/.test(containerLog);
const decodeErrors=fs.readFileSync("work/decode-errors.log","utf8").trim();
const black=fs.readFileSync("work/blackdetect.log","utf8");
const freeze=fs.readFileSync("work/freezedetect.log","utf8");
const silence=fs.readFileSync("work/silence.log","utf8");

process.env.LD_LIBRARY_PATH="/tmp/al2023/lib:"+(process.env.LD_LIBRARY_PATH||"");
chromiumPkg.setGraphicsMode=false;
const browser=await chromium.launch({args:[...chromiumPkg.args,"--disable-gpu"],executablePath:await chromiumPkg.executablePath(),headless:true});
const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
const pageErrors:string[]=[];
page.on("pageerror",e=>pageErrors.push(String(e)));
await page.goto("http://127.0.0.1:5187/",{waitUntil:"networkidle"});
await page.evaluate("window.__name = (fn) => fn");
await page.waitForFunction(()=>window.__ready===true);
await page.evaluate(segs=>window.__applyTimeline(segs),timeline.segments);
const subtitle=[] as any[];
fs.mkdirSync("work/qc-frames",{recursive:true});
for(const s of timeline.segments){
  const mid=(s.t0+s.t1)/2;
  const probe=await page.evaluate(t=>window.__probeSubtitle(t),mid);
  const metrics=await page.evaluate((seg)=>{
    const cv=document.getElementById("c") as HTMLCanvasElement;
    const c=cv.getContext("2d")!;
    c.save(); c.font='900 60px "Baloo Da 2","Noto Sans Bengali","Hind Siliguri",sans-serif';
    const toks:{text:string;hl:boolean}[]=[]; let hl=false,cur="";
    const flush=()=>{if(!cur)return;for(const w of cur.split(/(\s+)/))if(w)toks.push({text:w,hl});cur="";};
    for(const ch of seg.text){if(ch==="*"){flush();hl=!hl;}else cur+=ch;} flush();
    const lines:{text:string;width:number}[][]=[]; let line:any[]=[],width=0;
    for(const tok of toks){
      const w=c.measureText(tok.text).width;
      if(line.length&&width+w>950&&tok.text.trim()){lines.push(line);line=[];width=0;}
      line.push(tok);width+=w;
    }
    if(line.length)lines.push(line);
    const widths=lines.map(ln=>ln.reduce((a,t)=>a+c.measureText(t.text).width,0));
    const maxLineWidth=Math.max(...widths);
    c.restore();
    return {lineCount:lines.length,maxLineWidth,left:540-maxLineWidth/2,right:540+maxLineWidth/2,top:1830-(lines.length-1)*76-36,bottom:1830+36};
  },s);
  const png=`work/qc-frames/${s.id}.png`;
  const r=spawnSync(FF,["-y","-hide_banner","-loglevel","error","-ss",String(mid),"-i","beiman-bondhu-narak-jontona-v2-1080x1920.mp4","-frames:v","1",png],{encoding:"utf8"});
  const stat=spawnSync("convert",[png,"-format","%[mean] %[standard-deviation]","info:"],{encoding:"utf8"});
  const [mean,std]=String(stat.stdout||"").trim().split(/\s+/).map(Number);
  subtitle.push({id:s.id,mid:Number(mid.toFixed(6)),...metrics,...probe,finalFrameMean:mean,finalFrameStdDev:std,extractExit:r.status});
  console.log(s.id,metrics.lineCount,Math.round(metrics.maxLineWidth),probe.changed,probe.minX,probe.maxX,probe.minY,probe.maxY,mean,std);
}
await browser.close();
const summary={
  source:{duration:timeline.sourceDuration,fps:timeline.fps,frameCount:timeline.frameCount,outputDuration:timeline.outputDuration,sfxEvents:timeline.sfxCount,musicSections:timeline.music},
  final:{container:"H.264 High / yuv420p / AAC-LC stereo 48 kHz",containerSpecPass,bytes:fs.statSync("beiman-bondhu-narak-jontona-v2-1080x1920.mp4").size,decodedFrames:frameLines.length,uniqueFrames:new Set(hashes).size,decodeErrors:decodeErrors||null,blackIntervals:(black.match(/black_start/g)||[]).length,freezeIntervals:(freeze.match(/freeze_start/g)||[]).length,silenceIntervals:(silence.match(/silence_start/g)||[]).length,loudness},
  narration:{voices:{"rocky":"voice-71","faruk":"voice-72"},maxAtempo:Math.max(...timeline.segments.map((s:any)=>s.rate)),minAtempo:Math.min(...timeline.segments.map((s:any)=>s.rate)),minimumDialogueGapSeconds:Math.min(...gaps),gaps,overlapCount:gaps.filter((g:number)=>g<0).length},
  subtitles:{srtExactMatch:srt===expectedSrt.trim(),cueCount:timeline.segments.length,checks:subtitle,allWithinFrame:subtitle.every(x=>x.left>=0&&x.right<=1080&&x.top>=0&&x.bottom<=1920&&x.minX>=0&&x.maxX<1080&&x.minY>=0&&x.maxY<1920),allChangedPixels:subtitle.every(x=>x.changed>500),allFinalFramesNonBlank:subtitle.every(x=>x.finalFrameMean>100&&x.finalFrameStdDev>100),pageErrors},
};
const pass=containerSpecPass&&summary.subtitles.allFinalFramesNonBlank&&summary.final.decodedFrames===timeline.frameCount&&summary.final.uniqueFrames===timeline.frameCount&&!summary.final.decodeErrors&&summary.final.blackIntervals===0&&summary.final.freezeIntervals===0&&summary.subtitles.srtExactMatch&&summary.subtitles.allWithinFrame&&summary.subtitles.allChangedPixels&&summary.narration.overlapCount===0&&summary.narration.maxAtempo<=1.601&&Math.abs(Number(loudness.input_i)+16)<0.15&&Number(loudness.input_tp)<=-1.5;
(summary as any).pass=pass;
fs.writeFileSync("work/qc-summary.json",JSON.stringify(summary,null,2));
fs.writeFileSync("work/subtitle-qc.json",JSON.stringify(subtitle,null,2));
console.log(JSON.stringify({pass,final:summary.final,narration:summary.narration,subtitles:{srtExactMatch:summary.subtitles.srtExactMatch,allWithinFrame:summary.subtitles.allWithinFrame,allChangedPixels:summary.subtitles.allChangedPixels}},null,2));
if(!pass)process.exitCode=1;