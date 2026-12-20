import { SfxEngine } from './audio/sfx';
import { story } from './story/script';

function encodeWav(channels: Float32Array[], sampleRate: number) {
  const frames = channels[0].length;
  const ch = channels.length;
  const buffer = new ArrayBuffer(44 + frames * ch * 2);
  const v = new DataView(buffer);
  const text = (off: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + frames * ch * 2, true); text(8, 'WAVE'); text(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * ch * 2, true);
  v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, frames * ch * 2, true);
  let off = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
  }
  return new Uint8Array(buffer);
}

async function render() {
  let seed = 0x12345678;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const sampleRate = 48000;
  const duration = story.duration;
  const Offline = window.OfflineAudioContext;
  const ctx = new Offline(2, Math.ceil(duration * sampleRate), sampleRate);
  const engine = new SfxEngine(ctx as unknown as AudioContext);
  engine.enabled = true;
  engine.start(story, 0);
  const rendered = await ctx.startRendering();
  const channels = [rendered.getChannelData(0).slice(), rendered.getChannelData(1).slice()];
  const wav = encodeWav(channels, sampleRate);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < wav.length; i += chunk) binary += String.fromCharCode(...wav.subarray(i, i + chunk));
  return { base64: btoa(binary), bytes: wav.length, sampleRate, duration: rendered.duration };
}

(window as unknown as { __renderSfx: typeof render }).__renderSfx = render;