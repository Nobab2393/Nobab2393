import { Ctx, H, W, TAU, clamp, lerp, rgba, sm } from "./util";
import { screenSpace } from "./common";
import { Segment } from "./program";
import { spring } from "./util";

export type { Segment };
export const plain = (s: string) => s.replace(/\*/g, "");
const FONT = '"Baloo Da 2","Noto Sans Bengali","Hind Siliguri",sans-serif';

interface Tok { text: string; hl: boolean }
function tokens(text: string): Tok[] {
  const out: Tok[] = [];
  let hl = false;
  let cur = "";
  const flush = () => {
    if (!cur) return;
    for (const w of cur.split(/(\s+)/)) if (w) out.push({ text: w, hl });
    cur = "";
  };
  for (const ch of text) {
    if (ch === "*") { flush(); hl = !hl; }
    else cur += ch;
  }
  flush();
  return out;
}
function layout(c: Ctx, text: string, size: number, maxW: number) {
  c.font = `900 ${size}px ${FONT}`;
  const lines: Tok[][] = [];
  let line: Tok[] = [];
  let width = 0;
  for (const tok of tokens(text)) {
    const w = c.measureText(tok.text).width;
    if (line.length && width + w > maxW && tok.text.trim()) { lines.push(line); line = []; width = 0; }
    line.push(tok); width += w;
  }
  if (line.length) lines.push(line);
  return lines;
}
function drawLine(c: Ctx, line: Tok[], cx: number, y: number) {
  const total = line.reduce((a,t) => a + c.measureText(t.text).width, 0);
  let x = cx - total/2;
  c.textAlign = "left";
  for (const tok of line) {
    const w = c.measureText(tok.text).width;
    if (tok.text.trim()) {
      c.lineWidth = 15; c.strokeStyle = "#140a1c"; c.strokeText(tok.text,x,y);
      c.fillStyle = tok.hl ? "#ffd60a" : "#ffffff"; c.fillText(tok.text,x,y);
    }
    x += w;
  }
}
export function drawSubtitle(c: Ctx, S: number, seg: Segment, t: number) {
  const size = 60;
  c.save();
  screenSpace(c,S);
  c.font = `900 ${size}px ${FONT}`;
  c.textBaseline = "middle"; c.lineJoin = "round";
  const lines = layout(c,seg.text,size,950);
  const lh = 76;
  const y0 = 1830 - (lines.length-1)*lh;
  const fade = sm(clamp((t-seg.t0)/0.08)) * (1-sm(clamp((t-seg.t1)/0.12)));
  c.globalAlpha = clamp(fade);
  lines.forEach((ln,i) => drawLine(c,ln,W/2,y0+i*lh));
  c.restore();
}
export function hookText(c: Ctx, S: number, t: number, t0: number, t1: number) {
  if (t < t0 || t > t1) return;
  const u = clamp((t-t0)/0.25);
  const k = spring(u*0.8,14,5);
  c.save(); screenSpace(c,S); c.translate(W/2,260); c.scale(k,k); c.rotate(-0.025);
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.font = `900 86px ${FONT}`; c.lineWidth = 20; c.strokeStyle = "#140a1c";
  c.strokeText("বেইমান বন্ধুর",0,-50); c.fillStyle = "#ffffff"; c.fillText("বেইমান বন্ধুর",0,-50);
  c.font = `900 100px ${FONT}`; c.lineWidth = 22;
  c.strokeText("নরক যন্ত্রণা!",0,62); c.fillStyle = "#ffe53b"; c.fillText("নরক যন্ত্রণা!",0,62);
  c.restore();
}
export function chiliBubble(c: Ctx, S: number, t: number, t0: number, t1: number) {
  if (t < t0 || t > t1) return;
  const k = spring(clamp((t-t0)/0.7)*0.7,13,5);
  c.save(); screenSpace(c,S); c.translate(770,400); c.scale(k,k); c.rotate(0.05);
  c.beginPath(); c.ellipse(0,0,310,145,0,0,TAU); c.fillStyle = "#fff8e8"; c.fill();
  c.lineWidth = 10; c.strokeStyle = "#1a1022"; c.stroke();
  c.beginPath(); c.moveTo(-170,110); c.lineTo(-260,210); c.lineTo(-70,132); c.closePath(); c.fill(); c.stroke();
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  c.font = `900 56px ${FONT}`; c.lineWidth = 10; c.strokeStyle = "#1a1022";
  c.strokeText("নাগা + কাঁচা লঙ্কা",0,-24); c.fillStyle = "#e0241b"; c.fillText("নাগা + কাঁচা লঙ্কা",0,-24);
  c.font = `900 64px ${FONT}`; c.strokeText("এক কোটি!",0,54); c.fillStyle = "#ffd60a"; c.fillText("এক কোটি!",0,54);
  c.restore();
}
export function sticker(
  c: Ctx, S: number, t: number, t0: number, dur: number, text: string,
  x: number, y: number, size: number, color: string, rot = 0, bg?: string,
) {
  if (t < t0 || t > t0 + dur) return;
  const age = t-t0;
  const k = spring(clamp(age/0.55)*0.65,14,5);
  const out = 1-sm(clamp((t-(t0+dur-0.18))/0.18));
  c.save(); c.translate(x,y); c.scale(k*out,k*out); c.rotate(rot);
  c.globalAlpha = clamp(out);
  c.font = `900 ${size}px ${FONT}`;
  const maxW = 930;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur+" "+w : w;
    if (cur && c.measureText(test).width > maxW) { lines.push(cur); cur = w; }
    else cur = test;
  }
  if (cur) lines.push(cur);
  const lh = size*1.08;
  const bw = Math.min(maxW,Math.max(...lines.map(l=>c.measureText(l).width)))+70;
  const bh = lines.length*lh+42;
  if (bg) {
    c.fillStyle = bg; c.strokeStyle = "#140a1c"; c.lineWidth = 12; c.lineJoin = "round";
    c.beginPath();
    const r = 26, x0=-bw/2, y0=-bh/2;
    c.moveTo(x0+r,y0); c.lineTo(x0+bw-r,y0); c.quadraticCurveTo(x0+bw,y0,x0+bw,y0+r);
    c.lineTo(x0+bw,y0+bh-r); c.quadraticCurveTo(x0+bw,y0+bh,x0+bw-r,y0+bh);
    c.lineTo(x0+r,y0+bh); c.quadraticCurveTo(x0,y0+bh,x0,y0+bh-r);
    c.lineTo(x0,y0+r); c.quadraticCurveTo(x0,y0,x0+r,y0); c.closePath(); c.fill(); c.stroke();
  }
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  lines.forEach((ln,i)=>{
    const yy=(i-(lines.length-1)/2)*lh;
    c.lineWidth = Math.max(9,size*0.16); c.strokeStyle = "#140a1c"; c.strokeText(ln,0,yy);
    c.fillStyle = color; c.fillText(ln,0,yy);
  });
  c.restore();
}
export function impactStar(c: Ctx, S: number, x: number, y: number, u: number, color = "#ffe53b") {
  if (u < 0 || u > 1) return;
  c.save(); c.translate(x,y); c.rotate(u*0.4);
  const r0 = lerp(30,170,u), r1 = lerp(90,390,u);
  c.beginPath();
  for (let k=0;k<24;k++) {
    const a=k/24*TAU; const r=k%2?r0:r1;
    c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  c.closePath(); c.fillStyle = rgba(color,0.9*(1-u)); c.fill(); c.restore();
}
export function speedLines(c: Ctx, S: number, t: number, cx: number, cy: number, alpha: number) {
  if (alpha <= 0.01) return;
  c.save(); screenSpace(c,S); c.globalAlpha = clamp(alpha)*0.65;
  c.strokeStyle = "#ffffff"; c.lineCap = "round";
  for (let k=0;k<44;k++) {
    const a = k/44*TAU + Math.floor(t*24)*0.37*(k%5);
    const r0 = 300 + ((k*137)%520);
    const r1 = 1500;
    c.lineWidth = 2+(k%4)*2;
    c.beginPath();
    c.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);
    c.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1); c.stroke();
  }
  c.restore();
}
export function heartVignette(c: Ctx, S: number, beat: number, alpha: number) {
  c.save(); screenSpace(c,S);
  const g = c.createRadialGradient(W/2,H/2,400,W/2,H/2,1200);
  g.addColorStop(0,"rgba(60,0,10,0)");
  g.addColorStop(1,rgba("#8a0718",clamp(alpha+beat*0.32)));
  c.fillStyle=g; c.fillRect(0,0,W,H); c.restore();
}
export function glitch(c: Ctx, S: number, t: number, amt: number) {
  if (amt <= 0.01) return;
  c.save(); screenSpace(c,S);
  const n = 7;
  for (let k=0;k<n;k++) {
    const seed = k*3.1+Math.floor(t*12);
    const sy = Math.floor(fract(seed)*H);
    const sh = Math.floor((0.02+fract(seed*1.7)*0.08)*H);
    const dx = (fract(seed*2.3)-0.5)*0.18*W*amt;
    c.drawImage(c.canvas,0,sy,W,sh,dx,sy,W,sh);
  }
  c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.2*amt;
  c.drawImage(c.canvas,8*amt,0); c.drawImage(c.canvas,-8*amt,0);
  c.restore();
}
function fract(n: number) { return n-Math.floor(n); }
void H; void lerp;