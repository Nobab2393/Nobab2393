import { Ctx, Ease, Key } from "./types";
export type { Ctx, Ease, Key } from "./types";

export const W = 1080;
export const H = 1920;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const fract = (v: number) => v - Math.floor(v);
export const sm = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
export function rnd(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
type RGBA = [number, number, number, number];
function color(c: string): RGBA {
  const s = c.trim();
  if (s[0] === "#") {
    const h = s.slice(1);
    const n = (x: string) => parseInt(x, 16);
    if (h.length === 3 || h.length === 4) return [n(h[0]+h[0]),n(h[1]+h[1]),n(h[2]+h[2]),h.length===4?n(h[3]+h[3])/255:1];
    if (h.length === 6 || h.length === 8) return [n(h.slice(0,2)),n(h.slice(2,4)),n(h.slice(4,6)),h.length===8?n(h.slice(6,8))/255:1];
  }
  const m = s.match(/rgba?\(([^)]+)\)/i);
  if (m) {
    const q = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return [q[0]||0,q[1]||0,q[2]||0,q.length>3?q[3]:1];
  }
  return [0,0,0,1];
}
export function mix(a: string, b: string, t: number) {
  const x = color(a), y = color(b), k = clamp(t);
  const q = [lerp(x[0],y[0],k),lerp(x[1],y[1],k),lerp(x[2],y[2],k),lerp(x[3],y[3],k)];
  return `rgba(${q[0]|0},${q[1]|0},${q[2]|0},${q[3]})`;
}
export function rgba(c: string, a: number) {
  const q = color(c);
  return `rgba(${q[0]|0},${q[1]|0},${q[2]|0},${clamp(a)})`;
}
export function ease(e: Ease, t: number) {
  const x = clamp(t);
  if (e === "lin") return x;
  if (e === "in") return x * x * x;
  if (e === "out") return 1 - Math.pow(1 - x, 3);
  if (e === "snap") return x < 0.5 ? 0 : 1;
  return x * x * (3 - 2 * x);
}
export function track(keys: Key[]): (t: number) => number {
  const ks = [...keys].sort((a,b) => a[0]-b[0]);
  return (t: number) => {
    if (!ks.length) return 0;
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 0; i < ks.length - 1; i++) {
      const a = ks[i], b = ks[i+1];
      if (t <= b[0]) {
        const u = (t-a[0])/Math.max(1e-6,b[0]-a[0]);
        return lerp(a[1],b[1],ease(b[2] ?? "io",u));
      }
    }
    return ks[ks.length-1][1];
  };
}
export const q24 = (t: number) => Math.floor(t * 24 + 1e-6) / 24;
export function spring(t: number, freq = 12, decay = 5) {
  if (t <= 0) return 0;
  return 1 - Math.exp(-decay*t) * Math.cos(freq*t);
}
export function osc(t: number, freq = 20, decay = 6) {
  if (t <= 0) return 0;
  return Math.sin(t*freq) * Math.exp(-decay*t);
}
export function parab(t: number, a = 0, b = 1, height = 1) {
  const u = clamp((t-a)/Math.max(1e-6,b-a));
  return 4*height*u*(1-u);
}
export function wob(t: number, seed = 0) {
  return Math.sin(t + seed*1.7)*0.65 + Math.sin(t*2.31+seed*0.73)*0.35;
}
export function fillC(c: Ctx, x: number, y: number, r: number, col: string) {
  c.beginPath(); c.arc(x,y,Math.max(0,r),0,TAU); c.fillStyle = col; c.fill();
}
export function fillE(c: Ctx, x: number, y: number, rx: number, ry: number, col: string, rot = 0) {
  c.beginPath(); c.ellipse(x,y,Math.max(0.001,rx),Math.max(0.001,ry),rot,0,TAU); c.fillStyle = col; c.fill();
}
export function fillR(c: Ctx, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col; c.fillRect(x,y,w,h);
}
export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0,Math.min(Math.abs(r),Math.abs(w)/2,Math.abs(h)/2));
  c.moveTo(x+rr,y); c.lineTo(x+w-rr,y); c.quadraticCurveTo(x+w,y,x+w,y+rr);
  c.lineTo(x+w,y+h-rr); c.quadraticCurveTo(x+w,y+h,x+w-rr,y+h);
  c.lineTo(x+rr,y+h); c.quadraticCurveTo(x,y+h,x,y+h-rr);
  c.lineTo(x,y+rr); c.quadraticCurveTo(x,y,x+rr,y); c.closePath();
}
export function poly(c: Ctx, pts: number[][], col: string) {
  if (!pts.length) return;
  c.beginPath(); c.moveTo(pts[0][0],pts[0][1]);
  for (let i=1;i<pts.length;i++) c.lineTo(pts[i][0],pts[i][1]);
  c.closePath(); c.fillStyle = col; c.fill();
}
export function line(c: Ctx, x1: number, y1: number, x2: number, y2: number, col: string, w = 2) {
  c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.strokeStyle = col; c.lineWidth = w; c.stroke();
}