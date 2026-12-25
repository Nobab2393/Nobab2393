import { startAudio } from './engine/audio';

function wavEncode(buffer: AudioBuffer): Uint8Array {
  const channels = buffer.numberOfChannels;
  const frames = buffer.length;
  const sampleRate = buffer.sampleRate;
  const bytes = 44 + frames * channels * 2;
  const out = new Uint8Array(bytes);
  const view = new DataView(out.buffer);
  const text = (offset: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
  text(0, 'RIFF'); view.setUint32(4, bytes - 8, true); text(8, 'WAVE'); text(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, frames * channels * 2, true);
  const data: Float32Array[] = [];
  for (let c = 0; c < channels; c++) data.push(buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const sample = Math.max(-1, Math.min(1, data[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return out;
}

async function renderSourceAudio() {
  const sampleRate = 48000;
  const offline = new OfflineAudioContext(2, sampleRate * 31, sampleRate);
  // startAudio only needs this for the browser recorder route. Offline mastering uses ctx.destination.
  (offline as unknown as { createMediaStreamDestination: () => GainNode }).createMediaStreamDestination = () => offline.createGain();
  const NativeAudioContext = window.AudioContext;
  (window as unknown as { AudioContext: unknown }).AudioContext = function () { return offline; };
  try {
    startAudio();
  } finally {
    (window as unknown as { AudioContext: unknown }).AudioContext = NativeAudioContext;
  }
  const rendered = await offline.startRendering();
  return { wav: wavEncode(rendered), sampleRate, channels: rendered.numberOfChannels, frames: rendered.length, scheduledLeadIn: 0.12 };
}

(window as unknown as Record<string, unknown>).__renderSourceAudio = renderSourceAudio;
(window as unknown as Record<string, unknown>).__ready = true;