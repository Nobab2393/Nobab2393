import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type * as hb from 'harfbuzzjs';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import sharp from 'sharp';
import { Resvg } from '@resvg/resvg-js';
import { createRequire } from 'node:module';
import { Engine, findShot, type CamKey, type Panel, type Snap, type Shot } from './src/lib/anim';
import { FILM as DEFAULT_FILM, BABAR_UPOHAR } from './src/lib/projects';
import Character from './src/components/Character';
import { Bg, Prop } from './src/components/Backgrounds';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FILM = process.env.PROJECT === 'upohar' ? BABAR_UPOHAR : DEFAULT_FILM;
const W=1080,H=1920,FPS=24,FRAME_START=Number(process.env.FRAME_START??0),FRAME_COUNT=Number(process.env.FRAME_LIMIT??FILM.duration*FPS),FRAME_END=FRAME_START+FRAME_COUNT;
const OUT=path.resolve(process.env.OUT??(process.env.PROJECT==='upohar'?'../deadly-puzzle/rig-ready/babar-er-shesh-upohar-frames.mp4':'../deadly-puzzle/rig-ready/code-film-frames.mp4'));
const FONT=path.resolve('../303-cinematic-part1/HindSiliguri-Regular.ttf');
const require=createRequire(import.meta.url);
const ffmpeg=require('@sparticuz/chromium');

function ease(u:number){const x=Math.max(0,Math.min(1,u));return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;}
function resolveKey(panel:Panel,k:CamKey,snap:Snap){
 if(k.follow){const m=panel.cast.find(c=>c.id===k.follow!.id);const cs=snap.chars[k.follow.id];if(m&&cs)return{fx:m.x+cs.dx+(k.follow.lx+cs.pose.headX)*m.s,fy:m.y+(m.kneel?150*m.s:0)+(k.follow.ly+cs.pose.headY)*m.s,z:k.z};}
 return{fx:k.fx,fy:k.fy,z:k.z};
}
function camera(panel:Panel,u:number,snap:Snap){if(!panel.cam)return{fx:540,fy:960,z:1};const a=resolveKey(panel,panel.cam.from,snap),b=resolveKey(panel,panel.cam.to,snap),e=ease(u);return{fx:a.fx+(b.fx-a.fx)*e,fy:a.fy+(b.fy-a.fy)*e,z:a.z*Math.pow(b.z/a.z,e)};}
function PanelLayer({panel,shot,snap,index}:{panel:Panel;shot:Shot;snap:Snap;index:number}){
 const t=snap.t,u=(t-shot.t0)/Math.max(.001,shot.t1-shot.t0),circ=panel.circle,rect=panel.rect??{x:0,y:0,w:W,h:H};
 const w=circ?circ.r*2:rect.w,h=circ?circ.r*2:rect.h,cx=circ?circ.cx:rect.x+rect.w/2,cy=circ?circ.cy:rect.y+rect.h/2,c=camera(panel,u,snap);
 const fx=Math.min(Math.max(c.fx,w/(2*c.z)),W-w/(2*c.z)),fy=Math.min(Math.max(c.fy,h/(2*c.z)),H-h/(2*c.z));
 const clip=`pclip${index}`;
 return <g>
  <defs><clipPath id={clip}>{circ?<circle cx={circ.cx} cy={circ.cy} r={circ.r}/>:<rect x={rect.x} y={rect.y} width={rect.w} height={rect.h}/>}</clipPath></defs>
  <g clipPath={`url(#${clip})`}><g transform={`translate(${cx} ${cy}) scale(${c.z}) translate(${-fx} ${-fy})`}>
   <Bg id={panel.bg} t={t} u={u} timerT0={FILM.theme === 'doomsday' ? 52 : 65}/>
   {panel.cast.map((m,i)=>{const cs=snap.chars[m.id];if(!cs)return null;return <g key={m.id}>
    <ellipse cx={m.x+cs.dx} cy={m.y+4} rx={(m.kneel?150:100)*m.s} ry={16*m.s} fill="#000" opacity={.28}/>
    <g transform={`translate(${m.x+cs.dx} ${m.y}) scale(${m.s})`}><Character snap={cs} kneel={m.kneel} red={m.redEyes} theme={FILM.theme}/></g>
   </g>;})}
   {(panel.props??[]).map((p,i)=><Prop key={i} def={p} t={t} u={u}/>)}
  </g></g>
  {circ&&<circle cx={circ.cx} cy={circ.cy} r={circ.r} fill="none" stroke="#fff" strokeWidth={10}/>}
  {circ&&<circle cx={circ.cx} cy={circ.cy} r={circ.r+6} fill="none" stroke="#17101f" strokeWidth={6}/>}
 </g>;
}
function wrapSegments(marked:string,maxChars=27){
 const tokens=marked.split(/(\[\[.*?\]\])/g).filter(Boolean),lines:{text:string;yellow:boolean}[][]=[[]];let count=0;
 for(const tok of tokens){const yellow=tok.startsWith('[['),clean=yellow?tok.slice(2,-2):tok;const words=clean.match(/\S+\s*/g)??[];
  for(const word of words){const visible=word.trimEnd(),space=word.slice(visible.length);if(count+visible.length>maxChars&&count>0){lines.push([]);count=0;}
   lines[lines.length-1].push({text:visible,yellow});count+=visible.length;
   if(space){lines[lines.length-1].push({text:space,yellow});count+=space.length;}
  }
 }
 return lines.filter(x=>x.some(y=>y.text.trim()));
}
let hbRuntime: typeof import('harfbuzzjs');
let hbFont: hb.Font;
let hbFace: hb.Face;
function shapedRuns(runs:{text:string;fill:string}[],x:number,y:number,size:number,stroke:string,strokeWidth:number,anchor:'middle'|'start'|'end'='middle'){
 const scale=size/hbFace.upem;
 const shaped=runs.map(run=>{
  const buffer=new hbRuntime.Buffer();buffer.addText(run.text.replace(/\u00a0/g,' '));buffer.guessSegmentProperties();hbRuntime.shape(hbFont,buffer);
  const infos=buffer.getGlyphInfos(),positions=buffer.getGlyphPositions();
  const width=positions.reduce((sum,p)=>sum+p.xAdvance,0);
  return {run,infos,positions,width};
 });
 const total=shaped.reduce((sum,s)=>sum+s.width,0)*scale;
 let cursor=x-(anchor==='middle'?total/2:anchor==='end'?total:0);
 const ext=hbFont.hExtents(),baseline=y+(ext.ascender+ext.descender)*scale/2;
 return <g stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" paintOrder="stroke fill">
  {shaped.map((s,ri)=>{const start=cursor;cursor+=s.width*scale;let pen=start;return <g key={ri} fill={s.run.fill}>{s.infos.map((info,i)=>{const pos=s.positions[i]!,gx=pen+pos.xOffset*scale,gy=baseline-pos.yOffset*scale;pen+=pos.xAdvance*scale;const d=hbFont.glyphToPath(info.codepoint);return d?<path key={i} d={d} transform={`translate(${gx} ${gy}) scale(${scale} ${-scale})`}/>:null;})}</g>;})}
 </g>;
}
function Text({x,y,text,size=68,weight=900,anchor='middle',stroke='#0a0710',strokeWidth=8,fill='#fff'}:{x:number;y:number;text:string;size?:number;fill?:string;weight?:number;anchor?:'middle'|'start'|'end';stroke?:string;strokeWidth?:number}){
 return shapedRuns([{text,fill}],x,y,size,stroke,strokeWidth,anchor);
}
function Caption({snap}:{snap:Snap}){
 if(!snap.sub)return null;const sub=snap.sub,lines=wrapSegments(sub.text,27),font=lines.length>3?58:66;const top=1680-(lines.length-1)*font*1.12/2;
 return <g>
   <rect x={26} y={1580} width={1028} height={300} rx={35} fill="#080611" fillOpacity={.54}/>
   {lines.map((line,i)=>{
    const runs:{text:string;fill:string}[]=[];
    for(const seg of line){const fill=seg.yellow?'#ffd400':'#fff',prev=runs[runs.length-1];if(prev&&prev.fill===fill)prev.text+=seg.text;else runs.push({text:seg.text,fill});}
    return <g key={i}>{shapedRuns(runs,540,top+i*font*1.12,font,'#0a0710',9)}</g>;
   })}
 </g>;
}
function Overlay({t,snap}:{t:number;snap:Snap}){
 const items=FILM.overlays.filter(o=>t>=o.t0&&t<o.t1);
 return <g>
  {items.map((o,i)=>o.kind==='hook'?<g key={i}>
    <rect x={0} y={90} width={W} height={205} fill="#080611" fillOpacity={.55}/>
    {FILM.theme==='doomsday'?<><Text x={540} y={145} text="ডুম আসলে কে?" size={68} fill="#ffd400" stroke="#2a0008" strokeWidth={9}/><Text x={540} y={235} text="মার্ভেলের সবচেয়ে বড় ট্র্যাজেডি" size={48} fill="#ffd400" stroke="#2a0008" strokeWidth={8}/></>:<Text x={540} y={180} text={(o.text??'').replace(/\p{Extended_Pictographic}/gu,'').trim()} size={82} fill="#ffd400" stroke="#2a0008" strokeWidth={10}/>}
   </g>:o.kind==='options'?<g key={i}>
    <rect x={68} y={1080} width={944} height={450} rx={34} fill="#160b06" fillOpacity={.96} stroke="#ffd400" strokeWidth={8}/>
    <circle cx={270} cy={1170} r={42} fill="#3a1119" stroke="#ff5a6e" strokeWidth={5}/>
    <Text x={270} y={1170} text={o.optionOne?.split(' ')[0]??'১'} size={52} fill="#ff5a6e" strokeWidth={5}/>
    <Text x={650} y={1170} text={o.optionOne?.split(' ').slice(2).join(' ')??'ভ্যান্টাকে মেরে ফেলো'} size={54} fill="#ff5a6e" strokeWidth={7}/>
    <Text x={540} y={1235} text={o.detailOne??'আরিয়ান ইতিহাস থেকে চিরতরে মুছে যাবে'} size={36} strokeWidth={5}/>
    <circle cx={270} cy={1365} r={42} fill="#332a0a" stroke="#ffd400" strokeWidth={5}/>
    <Text x={270} y={1365} text={o.optionTwo?.split(' ')[0]??'২'} size={52} fill="#ffd400" strokeWidth={5}/>
    <Text x={650} y={1365} text={o.optionTwo?.split(' ').slice(2).join(' ')??'সুযোগ দাও'} size={58} fill="#ffd400" strokeWidth={7}/>
    <Text x={540} y={1430} text={o.detailTwo??'আমাদের পৃথিবী ধ্বংস হয়ে যাবে'} size={38} strokeWidth={5}/>
   </g>:null)}
  <Caption snap={snap}/>
  {t>FILM.duration-.14&&<rect width={W} height={H} fill="#000" opacity={Math.min(1,(t-(FILM.duration-.14))/.14)}/>}
 </g>;
}
function Frame({t,snap,withOverlay=true}:{t:number;snap:Snap;withOverlay?:boolean}){
 const shot=findShot(FILM,t)!;return <svg xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
  <rect width={W} height={H} fill="#000"/>
  {shot.panels.map((panel,i)=><PanelLayer key={i} panel={panel} shot={shot} snap={snap} index={i}/>)}
  {shot.panels.length>1&&<line x1={0} y1={960} x2={W} y2={960} stroke="#fff" strokeWidth={10}/>}
  {withOverlay&&<Overlay t={t} snap={snap}/>}
 </svg>;
}

async function svgToPng(svg:string):Promise<Buffer>{ return sharp(Buffer.from(svg),{density:96}).png().toBuffer(); }
async function svgToOverlay(svg:string):Promise<Buffer>{
 const rendered=new Resvg(svg,{font:{loadSystemFonts:true,fontFiles:[FONT],defaultFontFamily:'Hind Siliguri',sansSerifFamily:'Hind Siliguri'},languages:['bn','en'],textRendering:2,shapeRendering:2}).render().asPng();
 return rendered;
}

async function main(){
 hbRuntime=await import('harfbuzzjs');
 const fontBytes=await fs.readFile(FONT);const fontBuffer=fontBytes.buffer.slice(fontBytes.byteOffset,fontBytes.byteOffset+fontBytes.byteLength);
 const fontBlob=new hbRuntime.Blob(fontBuffer);hbFace=new hbRuntime.Face(fontBlob);hbFont=new hbRuntime.Font(hbFace);hbFont.setScale(hbFace.upem,hbFace.upem);
 // FFmpeg is supplied by the imageio wheel in the sibling Comfy environment.
 const ff=path.resolve('../ComfyUI/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2');
 const proc=spawn(ff,['-y','-loglevel','error','-f','image2pipe','-vcodec','png','-framerate',String(FPS),'-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p',OUT],{stdio:['pipe','ignore','inherit']});
 const engine=new Engine(FILM);
 for(let i=0;i<FRAME_END;i++){
  const t=i/FPS,snap=engine.step(t,1/FPS);
  if(i<FRAME_START)continue;
  const sceneSvg=renderToStaticMarkup(<Frame t={t} snap={snap} withOverlay={false}/>);
  const overlaySvg=renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`}><Overlay t={t} snap={snap}/></svg>);
  const scene=await svgToPng(sceneSvg),overlay=await svgToOverlay(overlaySvg);
  const png=await sharp(scene).composite([{input:overlay}]).png().toBuffer();
  if(!proc.stdin.write(png))await once(proc.stdin,'drain');
  if(i%12===0)console.error(`Rendered frame ${i}/${FILM.duration*FPS} (${t.toFixed(2)}s)`);
 }
 proc.stdin.end();const [code]=await once(proc,'close');if(code!==0)throw new Error(`ffmpeg exit ${code}`);
 console.log(`Rendered ${FRAME_COUNT} frames at ${FPS} fps to ${OUT}`);
}
main().catch(e=>{console.error(e);process.exit(1)});
