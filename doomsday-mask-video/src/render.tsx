import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Stage } from './components/Stage';
import { DOOMSDAY } from './lib/projects';
import { SfxEngine } from './lib/audio';
import type { Project } from './lib/anim';
import './font.css';
import './index.css';
import './render.css';

const project: Project = DOOMSDAY;
const root = createRoot(document.getElementById('root')!);

function renderAt(t: number) {
  flushSync(() => {
    root.render(
      <div className="render-root" style={{ width: 1080, height: 1920, overflow: 'hidden', background: '#000' }}>
        <Stage project={project} t={Math.max(0, Math.min(project.duration - 0.0001, t))} />
      </div>,
    );
  });
}

declare global {
  interface Window {
    __renderAt: (t: number) => Promise<void>;
    __project: { duration: number; title: string };
  }
}
window.__project = { duration: project.duration, title: 'DOOMSDAY: মুখোশের পেছনের ঈশ্বর' };
window.__renderAt = async (t: number) => {
  renderAt(t);
  await document.fonts.ready;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
};
void window.__renderAt(Number(new URLSearchParams(window.location.search).get('t') ?? 0));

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
  for (let i = 0; i < frames; i++) for (let c = 0; c < ch; c++) {
    const s = Math.max(-1, Math.min(1, channels[c][i]));
    v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true); off += 2;
  }
  return new Uint8Array(buffer);
}

async function renderSfx() {
  const sampleRate = 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(project.duration * sampleRate), sampleRate);
  const engine = new SfxEngine(ctx as unknown as AudioContext);
  engine.enabled = true;
  engine.start(project, 0);
  const rendered = await ctx.startRendering();
  const wav = encodeWav([rendered.getChannelData(0).slice(), rendered.getChannelData(1).slice()], sampleRate);
  let binary = '';
  for (let i = 0; i < wav.length; i += 0x8000) binary += String.fromCharCode(...wav.subarray(i, i + 0x8000));
  return { base64: btoa(binary), bytes: wav.length, duration: rendered.duration };
}
(window as unknown as { __renderSfx: typeof renderSfx }).__renderSfx = renderSfx;