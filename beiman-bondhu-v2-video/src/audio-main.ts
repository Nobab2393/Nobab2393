import { buildEpisode } from "./engine/episode";
import { music, resetSoundSeed, sfx } from "./engine/sound";

declare global {
  interface Window {
    __audioReady: boolean;
    __renderSoundtrack: (duration: number) => Promise<{ base64: string; peak: number; rms: number; frames: number }>;
  }
}
const program = buildEpisode();
function encodeWav(channels: Float32Array[], sampleRate: number) {
  const ch = channels.length;
  const frames = channels[0].length;
  const bytes = 44 + frames * ch * 2;
  const buf = new ArrayBuffer(bytes);
  const v = new DataView(buf);
  const str = (o: number, s: string) => { for (let i=0;i<s.length;i++) v.setUint8(o+i,s.charCodeAt(i)); };
  str(0,"RIFF"); v.setUint32(4,bytes-8,true); str(8,"WAVE"); str(12,"fmt ");
  v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,ch,true);
  v.setUint32(24,sampleRate,true); v.setUint32(28,sampleRate*ch*2,true); v.setUint16(32,ch*2,true); v.setUint16(34,16,true);
  str(36,"data"); v.setUint32(40,frames*ch*2,true);
  let o=44;
  for (let i=0;i<frames;i++) for (let c=0;c<ch;c++) {
    const x=Math.max(-1,Math.min(1,channels[c][i]));
    v.setInt16(o, x<0 ? x*0x8000 : x*0x7fff, true); o+=2;
  }
  return new Uint8Array(buf);
}
function b64(bytes: Uint8Array) {
  let s="";
  for (let i=0;i<bytes.length;i+=0x8000) s += String.fromCharCode(...bytes.subarray(i,i+0x8000));
  return btoa(s);
}
window.__audioReady = true;
window.__renderSoundtrack = async (duration: number) => {
  const sr=48000;
  const frames=Math.ceil(duration*sr);
  const off=new OfflineAudioContext(2,frames,sr);
  const master=off.createGain(); master.gain.value=0.9;
  const comp=off.createDynamicsCompressor();
  master.connect(comp); comp.connect(off.destination);
  const bus=off.createGain(); bus.gain.value=1; bus.connect(master);
  const nz=off.createBuffer(1,sr,sr);
  const nd=nz.getChannelData(0);
  let ns=0x12345678;
  for (let i=0;i<nd.length;i++) { ns=(Math.imul(ns,1664525)+1013904223)>>>0; nd[i]=(ns/4294967296)*2-1; }
  resetSoundSeed();
  for (const ev of program.sfx) sfx(off,bus,nz,ev.n,ev.t,(ev.v??1)*0.55);
  for (const m of program.music) music(off,bus,nz,m.kind,0,m.t0,m.t1,0,0.2);
  const rendered=await off.startRendering();
  const chans=[rendered.getChannelData(0),rendered.getChannelData(1)];
  let peak=0,sum=0;
  for (let c=0;c<2;c++) for (let i=0;i<frames;i++) { const x=Math.abs(chans[c][i]); if(x>peak)peak=x; sum+=chans[c][i]*chans[c][i]; }
  return { base64: b64(encodeWav(chans,sr)), peak, rms: Math.sqrt(sum/(frames*2)), frames };
};