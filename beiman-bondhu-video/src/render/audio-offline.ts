import { SfxEvent } from "../lib/anim/audio";

const SR = 48000;

// Offline, absolute-time version of the supplied AudioKit's Web Audio synthesis.
// Keeping the same oscillator/filter/envelope graph makes the exported music/SFX
// match the browser film instead of substituting unrelated stock audio.
class OfflineSfx {
  ctx: OfflineAudioContext;
  master: GainNode;
  noiseBuf: AudioBuffer;
  constructor(duration: number) {
    this.ctx = new OfflineAudioContext(2, Math.ceil(duration * SR), SR);
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.7;
    this.master.connect(this.ctx.destination);
    let seed = 0x5eed1234;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const len = SR * 2;
    this.noiseBuf = this.ctx.createBuffer(1, len, SR);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
  }
  tone(at: number, freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, vib = 0, delay = 0) {
    const c = this.ctx;
    const t0 = at + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    if (vib) {
      const l = c.createOscillator();
      const lg = c.createGain();
      l.frequency.value = 6;
      lg.gain.value = vib;
      l.connect(lg);
      lg.connect(o.frequency);
      l.start(t0);
      l.stop(t0 + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  noise(at: number, dur: number, freq: number, vol: number, type: BiquadFilterType = "lowpass", slideTo?: number, delay = 0) {
    const c = this.ctx;
    const t0 = at + delay;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t0);
    s.stop(t0 + dur + 0.05);
  }
  play(e: SfxEvent, at: number, seed: number) {
    const v = e.v ?? 1;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    switch (e.name) {
      case "memeDrop":
        this.tone(at, 160, 0.9, "sine", 0.9 * v, 28);
        this.noise(at, 0.5, 3000, 0.25 * v, "lowpass", 200);
        this.tone(at, 70, 1.2, "sawtooth", 0.18 * v, 30);
        break;
      case "whoosh": this.noise(at, e.d ?? 0.35, 400, 0.35 * v, "bandpass", 3500); break;
      case "step": this.noise(at, 0.09, 700 + (e.f ?? 0) * 200, 0.28 * v); this.tone(at, 90, 0.08, "sine", 0.2 * v, 50); break;
      case "thud": this.tone(at, 110, 0.25, "sine", 0.7 * v, 40); this.noise(at, 0.18, 500, 0.3 * v); break;
      case "pop": this.tone(at, 500, 0.12, "sine", 0.4 * v, 1100); break;
      case "fire": this.noise(at, e.d ?? 2.5, 2400, 0.22 * v, "highpass", 1200); this.noise(at, e.d ?? 2.5, 300, 0.2 * v, "lowpass", 160); break;
      case "kick": this.tone(at, 140, 0.22, "sine", 0.8 * v, 38); break;
      case "snare": this.noise(at, 0.14, 2200, 0.35 * v, "highpass"); this.tone(at, 190, 0.08, "triangle", 0.25 * v); break;
      case "heart":
        this.tone(at, 62, 0.16, "sine", 0.95 * v, 40);
        this.tone(at, 55, 0.2, "sine", 0.7 * v, 36, 0, 0.2);
        break;
      case "glitch":
        for (let i = 0; i < 6; i++) this.tone(at, 200 + rnd() * 1600, 0.05, "square", 0.12 * v, undefined, 0, i * 0.045);
        this.noise(at, 0.3, 6000, 0.14 * v, "highpass");
        break;
      case "violin": {
        const base = e.f ?? 440;
        [1, 0.89, 0.79, 0.67].forEach((m, i) => this.tone(at, base * m, 0.5, "sawtooth", 0.1 * v, undefined, 4, i * 0.45));
        break;
      }
      case "flute":
        [880, 988, 1175, 988, 1319, 1175].forEach((f, i) => this.tone(at, f, 0.14, "sine", 0.22 * v, f * 1.02, 8, i * 0.12));
        break;
      case "door": this.tone(at, 220, 0.25, "triangle", 0.25 * v, 160); this.tone(at, 1800, 0.5, "sine", 0.08 * v, 1700); break;
      case "bang": this.noise(at, 0.4, 1500, 0.7 * v, "lowpass", 100); this.tone(at, 90, 0.4, "sine", 0.8 * v, 30); break;
      case "sizzle": this.noise(at, e.d ?? 1.2, 5000, 0.12 * v, "highpass"); break;
      case "ding": this.tone(at, 1400, 0.6, "sine", 0.3 * v); this.tone(at, 2100, 0.4, "sine", 0.12 * v); break;
      case "bass": this.tone(at, e.f ?? 82, e.d ?? 0.3, "sawtooth", 0.2 * v, (e.f ?? 82) * 0.97); break;
      case "chew": this.noise(at, 0.07, 900, 0.18 * v, "bandpass"); break;
      case "boing": this.tone(at, 300, 0.35, "sine", 0.35 * v, 900, 14); break;
      case "gulp": this.tone(at, 260, 0.16, "sine", 0.3 * v, 90); break;
      case "scream": this.tone(at, 900, 0.7, "sawtooth", 0.18 * v, 1500, 20); this.tone(at, 1350, 0.7, "square", 0.08 * v, 2100, 20); break;
      case "horn": this.tone(at, 330, 0.4, "square", 0.12 * v, 320); this.tone(at, 415, 0.4, "square", 0.1 * v, 410); break;
      case "ping": this.tone(at, e.f ?? 1000, 0.1, "sine", 0.15 * v); break;
    }
  }
  async render(events: SfxEvent[]) {
    const stops = events.filter(e => e.name === "stop");
    for (const e of events) {
      if (e.name === "stop") continue;
      this.play(e, e.t, 0x9e3779b9 ^ Math.round(e.t * 10000) ^ e.name.length);
    }
    for (const s of stops) {
      this.master.gain.cancelScheduledValues(s.t);
      this.master.gain.setTargetAtTime(0, s.t, 0.01);
      this.master.gain.setValueAtTime(0.7, s.t + 0.06);
    }
    return this.ctx.startRendering();
  }
}

function wavBase64(buf: AudioBuffer) {
  const channels = buf.numberOfChannels;
  const frames = buf.length;
  const data = new Uint8Array(44 + frames * channels * 2);
  const view = new DataView(data.buffer);
  const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); view.setUint32(4, 36 + frames * channels * 2, true); str(8, "WAVE");
  str(12, "fmt "); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, channels, true); view.setUint32(24, buf.sampleRate, true);
  view.setUint32(28, buf.sampleRate * channels * 2, true); view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true); str(36, "data"); view.setUint32(40, frames * channels * 2, true);
  const ch = Array.from({ length: channels }, (_, i) => buf.getChannelData(i));
  let o = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const s = Math.max(-1, Math.min(1, ch[c][i]));
      view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  let binary = "";
  for (let i = 0; i < data.length; i += 0x8000) binary += String.fromCharCode(...data.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function renderSfxWav(events: SfxEvent[], duration: number) {
  const engine = new OfflineSfx(duration);
  const rendered = await engine.render(events);
  return { base64: wavBase64(rendered), sampleRate: rendered.sampleRate, duration: rendered.duration };
}