import { AudioEngine } from "./engine/audio";
import { buildMomoStory } from "./engine/story";

const SR = 48000;
const DURATION = 57.6;
let rendering: Promise<string> | null = null;

function encodeWav(buffer: AudioBuffer) {
  const channels = buffer.numberOfChannels;
  const frames = buffer.length;
  const bytes = 44 + frames * channels * 2;
  const out = new Uint8Array(bytes);
  const view = new DataView(out.buffer);
  const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)); };
  text(0, "RIFF"); view.setUint32(4, bytes - 8, true); text(8, "WAVE"); text(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, SR, true); view.setUint32(28, SR * channels * 2, true); view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, frames * channels * 2, true);
  const data = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c));
  let p = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const v = Math.max(-1, Math.min(1, data[c][i]));
      view.setInt16(p, v < 0 ? v * 0x8000 : v * 0x7fff, true);
      p += 2;
    }
  }
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < out.length; i += chunk) binary += String.fromCharCode(...out.subarray(i, i + chunk));
  return btoa(binary);
}

async function render() {
  const ctx = new OfflineAudioContext(2, Math.round(DURATION * SR), SR);
  const audio = new AudioEngine();
  audio.ensure(ctx);
  const story = buildMomoStory();
  audio.play(story, 0, { voice: "off", music: true, sfx: true, bleeps: true });
  const rendered = await ctx.startRendering();
  return encodeWav(rendered);
}

declare global {
  interface Window {
    __audioReady: boolean;
    __renderAudio: () => Promise<string>;
  }
}
window.__audioReady = true;
window.__renderAudio = () => {
  if (!rendering) rendering = render();
  return rendering;
};
