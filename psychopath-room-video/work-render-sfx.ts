import fs from 'node:fs';
import { PSYCHOPATH_ROOM_SCENES } from './src/lib/studio-seed';

const sr = 48000;
const duration = 45;
const n = sr * duration;
const left = new Float32Array(n);
const right = new Float32Array(n);
let seed = 0x12345678;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const oscSample = (type: string, phase: number) => {
  const s = Math.sin(phase);
  if (type === 'sine') return s;
  if (type === 'square') return s >= 0 ? 1 : -1;
  if (type === 'triangle') return 2 / Math.PI * Math.asin(s);
  return 2 * (phase / (2 * Math.PI) - Math.floor(phase / (2 * Math.PI) + 0.5)); // saw
};
function tone(type: string, f0: number, f1: number, start: number, dur: number, g0: number, g1: number, destL = left, destR = right) {
  const begin = Math.max(0, Math.floor(start * sr));
  const end = Math.min(n, Math.floor((start + dur) * sr));
  let phase = 0;
  for (let i = begin; i < end; i++) {
    const p = (i - begin) / Math.max(1, end - begin);
    const f = f0 * Math.pow(Math.max(1, f1) / Math.max(1, f0), p);
    phase += 2 * Math.PI * f / sr;
    const env = g0 * Math.pow(Math.max(0.0001, g1) / Math.max(0.0001, g0), p);
    const v = oscSample(type, phase) * env;
    destL[i] += v;
    destR[i] += v;
  }
}
function noise(start: number, dur: number, filterFreq: number, volume: number) {
  const begin = Math.max(0, Math.floor(start * sr));
  const count = Math.floor(dur * sr);
  const end = Math.min(n, begin + count);
  const alpha = 1 - Math.exp(-2 * Math.PI * filterFreq / sr);
  let y = 0;
  for (let i = begin; i < end; i++) {
    const p = (i - begin) / Math.max(1, count);
    const white = (rnd() * 2 - 1) * (1 - p);
    y += alpha * (white - y);
    const v = y * volume;
    left[i] += v; right[i] += v;
  }
}
const sfx: { type: string; time: number; mute?: number }[] = [];
for (const sc of PSYCHOPATH_ROOM_SCENES) for (const ev of sc.sfxEventsJson) sfx.push({ type: ev.type, time: ev.timeSec, mute: ev.muteBgmDurationSec });
let bgmMuteUntil = 0;
for (const ev of sfx.sort((a,b)=>a.time-b.time)) {
  if (ev.mute) bgmMuteUntil = Math.max(bgmMuteUntil, ev.time + ev.mute);
  const t = ev.time;
  switch (ev.type) {
    case 'door_slam':
      tone('sine', 140, 32, t, 0.55, 0.9, 0.001); noise(t, 0.22, 900, 0.5); break;
    case 'alarm': {
      const begin = Math.floor(t * sr), mid = Math.floor((t + 0.14) * sr), end = Math.floor((t + 0.32) * sr);
      let ph = 0;
      for (let i = Math.max(0,begin); i < Math.min(n,end); i++) {
        const f = i < mid ? 760 : 540; ph += 2*Math.PI*f/sr;
        const p = (i-begin)/Math.max(1,end-begin); const env = 0.14*Math.pow(0.001/0.14,p);
        const v = oscSample('square',ph)*env; left[i]+=v; right[i]+=v;
      }
      break;
    }
    case 'acid_bubble':
      for (let i=0;i<3;i++) tone('sine', 300+i*110, 780, t+i*0.14, 0.11, 0.18, 0.001);
      break;
    case 'clock_tick': tone('triangle',1500,1500,t,0.04,0.22,0.001); break;
    case 'beep': tone('sine',1040,1040,t,0.18,0.25,0.001); break;
    case 'gear_grind': tone('sawtooth',95,62,t,0.65,0.25,0.001); break;
    case 'mechanical_voice': tone('sawtooth',160,125,t,0.5,0.22,0.001); break;
    case 'floor_crack': noise(t,0.45,1800,0.7); tone('sine',120,28,t,0.65,0.75,0.001); break;
    case 'heartbeat': [0,0.22].forEach(o=>tone('sine',75,34,t+o,0.16,0.65,0.001)); break;
    case 'violin_screech':
      [587,622].forEach(f=>{
        const begin=Math.floor(t*sr), end=Math.floor((t+1.1)*sr); let ph=0;
        for(let i=Math.max(0,begin);i<Math.min(n,end);i++){
          const p=(i-begin)/Math.max(1,end-begin); const freq=f*(1+0.12*Math.min(1,p/0.727)); ph+=2*Math.PI*freq/sr;
          const time=(i-begin)/sr; let env=0.0001;
          if(time<0.2) env=0.01+(0.18-0.01)*(time/0.2); else env=0.18*Math.pow(0.001/0.18,(time-0.2)/0.9);
          const v=oscSample('sawtooth',ph)*env; left[i]+=v; right[i]+=v;
        }
      });
      break;
  }
}
// BGM: triangle 55 Hz + sine 82.4 Hz, one-pole low-pass at 240 Hz.
const dryL = new Float32Array(n), dryR = new Float32Array(n);
tone('triangle',55,55,0,45,1,1,dryL,dryR);
tone('sine',82.4,82.4,0,45,1,1,dryL,dryR);
const alpha = 1-Math.exp(-2*Math.PI*240/sr);
let yl=0, yr=0, gain=0.11;
for (let i=0;i<n;i++) {
  yl += alpha*(dryL[i]-yl); yr += alpha*(dryR[i]-yr);
  const sec=i/sr; const target=sec>=32 && sec<bgmMuteUntil ? 0 : 0.11;
  gain += (target-gain)*(1-Math.exp(-1/(sr*0.02)));
  left[i] += yl*gain; right[i] += yr*gain;
}
for (let i=0;i<n;i++) { left[i]*=0.8; right[i]*=0.8; }
const pcm = Buffer.alloc(n*4);
let peak=0;
for (let i=0;i<n;i++) {
  const l=Math.max(-0.98,Math.min(0.98,left[i])); const r=Math.max(-0.98,Math.min(0.98,right[i]));
  peak=Math.max(peak,Math.abs(l),Math.abs(r));
  pcm.writeInt16LE(Math.round(l*32767),i*4); pcm.writeInt16LE(Math.round(r*32767),i*4+2);
}
const header=Buffer.alloc(44);
header.write('RIFF',0); header.writeUInt32LE(36+pcm.length,4); header.write('WAVE',8); header.write('fmt ',12);
header.writeUInt32LE(16,16); header.writeUInt16LE(1,20); header.writeUInt16LE(2,22); header.writeUInt32LE(sr,24);
header.writeUInt32LE(sr*4,28); header.writeUInt16LE(4,32); header.writeUInt16LE(16,34); header.write('data',36); header.writeUInt32LE(pcm.length,40);
fs.mkdirSync('work/audio',{recursive:true});
fs.writeFileSync('work/audio/sfx.wav',Buffer.concat([header,pcm]));
console.log({sfxEvents:sfx.length,bgmMuteUntil,peak});
