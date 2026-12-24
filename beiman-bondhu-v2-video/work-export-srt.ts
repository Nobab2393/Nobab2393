import fs from "node:fs";
const t=JSON.parse(fs.readFileSync("work/timeline.json","utf8"));
const stamp=(sec:number)=>{
  const ms=Math.max(0,Math.round(sec*1000));
  const h=Math.floor(ms/3600000), m=Math.floor(ms/60000)%60, s=Math.floor(ms/1000)%60, z=ms%1000;
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")},${String(z).padStart(3,"0")}`;
};
const clean=(s:string)=>s.replace(/\*/g,"");
const srt=t.segments.map((s:any,i:number)=>`${i+1}\n${stamp(s.t0)} --> ${stamp(s.t1)}\n${clean(s.text)}\n`).join("\n");
const out="beiman-bondhu-narak-jontona-v2-bangla.srt";
fs.writeFileSync(out,srt,"utf8");
console.log(out);
console.log(srt);