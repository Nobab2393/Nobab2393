import { Line, LineAudio, LineDef, SfxType, Speaker } from "./engine";

// one consistent voice per character (pitch/speed colour of the same TTS voice)
export const VOICE_RATE: Record<Speaker, number> = { narrator: 1.05, arif: 1.17 };

const cache = new Map<string, LineAudio | null>();

function analyse(buffer: AudioBuffer, rate: number): LineAudio {
  const data = buffer.getChannelData(0);
  const envRate = 50;
  const win = Math.floor(buffer.sampleRate / envRate);
  const n = Math.floor(data.length / win);
  const env = new Float32Array(n);
  let max = 1e-6;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < win; j++) {
      const v = data[i * win + j];
      s += v * v;
    }
    env[i] = Math.sqrt(s / win);
    if (env[i] > max) max = env[i];
  }
  for (let i = 0; i < n; i++) env[i] = Math.min(1, env[i] / max);
  let first = 0;
  let last = n - 1;
  while (first < n && env[first] < 0.1) first++;
  while (last > first && env[last] < 0.1) last--;
  return {
    buffer,
    rate,
    env,
    envRate,
    vs: first / envRate / rate,
    ve: (last + 1) / envRate / rate,
    dur: buffer.duration / rate + 0.05,
  };
}

export async function loadLineAudio(def: LineDef): Promise<LineAudio | undefined> {
  const say = (def.say ?? def.text).replace(/['"‘’“”]/g, "").replace(/—/g, ",");
  const key = `${def.speaker}:${say}`;
  if (cache.has(key)) return cache.get(key) ?? undefined;
  try {
    const r = await fetch("/api/tts?q=" + encodeURIComponent(say));
    if (!r.ok) throw new Error("tts");
    const ab = await r.arrayBuffer();
    const off = new OfflineAudioContext(1, 1, 44100);
    const buffer = await off.decodeAudioData(ab);
    const a = analyse(buffer, VOICE_RATE[def.speaker]);
    cache.set(key, a);
    return a;
  } catch {
    cache.set(key, null);
    return undefined;
  }
}

export async function loadAll(defs: LineDef[], onProgress?: (done: number, total: number) => void) {
  const out: Record<string, LineAudio | undefined> = {};
  let done = 0;
  let i = 0;
  const worker = async () => {
    while (i < defs.length) {
      const d = defs[i++];
      out[d.id] = await loadLineAudio(d);
      done++;
      onProgress?.(done, defs.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return out;
}

// ───────────────────────────────────────────────────────────────
export interface Layers {
  drone: number;
  music: number;
  hiss: number;
}

export class Sound {
  ctx: AudioContext;
  private master: GainNode;
  private busNarrator: GainNode;
  private busArif: GainNode;
  private noise: AudioBuffer;
  private droneG: GainNode;
  private musicG: GainNode;
  private hissG: GainNode;
  private active: AudioBufferSourceNode[] = [];
  private stoppers: (() => void)[] = [];

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(ctx.destination);

    // narrator: deep, ominous, a little echo
    this.busNarrator = ctx.createGain();
    this.busNarrator.gain.value = 1.5;
    const low = ctx.createBiquadFilter();
    low.type = "lowshelf";
    low.frequency.value = 240;
    low.gain.value = 9;
    const hi = ctx.createBiquadFilter();
    hi.type = "highshelf";
    hi.frequency.value = 5500;
    hi.gain.value = -4;
    const dl = ctx.createDelay(1);
    dl.delayTime.value = 0.13;
    const fb = ctx.createGain();
    fb.gain.value = 0.22;
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    this.busNarrator.connect(low);
    low.connect(hi);
    hi.connect(this.master);
    hi.connect(dl);
    dl.connect(fb);
    fb.connect(dl);
    dl.connect(wet);
    wet.connect(this.master);

    // arif: closer, brighter
    this.busArif = ctx.createGain();
    this.busArif.gain.value = 1.4;
    const arifHi = ctx.createBiquadFilter();
    arifHi.type = "highshelf";
    arifHi.frequency.value = 3000;
    arifHi.gain.value = 3;
    this.busArif.connect(arifHi);
    arifHi.connect(this.master);

    // noise buffer
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = nb;

    // layers
    this.droneG = ctx.createGain();
    this.droneG.gain.value = 0;
    this.droneG.connect(this.master);
    const dlp = ctx.createBiquadFilter();
    dlp.type = "lowpass";
    dlp.frequency.value = 170;
    dlp.connect(this.droneG);
    [49, 49.6, 98.3].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? "sine" : "sawtooth";
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = i === 2 ? 0.25 : 0.4;
      o.connect(g);
      g.connect(dlp);
      o.start();
    });

    this.musicG = ctx.createGain();
    this.musicG.gain.value = 0;
    this.musicG.connect(this.master);
    const mlp = ctx.createBiquadFilter();
    mlp.type = "lowpass";
    mlp.frequency.value = 520;
    const trem = ctx.createGain();
    trem.gain.value = 0.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4.2;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.3;
    lfo.connect(lfoG);
    lfoG.connect(trem.gain);
    lfo.start();
    mlp.connect(trem);
    trem.connect(this.musicG);
    [110, 116.54, 164.81, 233.08].forEach((f) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = (Math.random() - 0.5) * 14;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      o.connect(g);
      g.connect(mlp);
      o.start();
    });

    this.hissG = ctx.createGain();
    this.hissG.gain.value = 0;
    this.hissG.connect(this.master);
    const hs = ctx.createBufferSource();
    hs.buffer = this.noise;
    hs.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 3200;
    hs.connect(hp);
    hp.connect(this.hissG);
    hs.start();
  }

  resume() {
    return this.ctx.resume();
  }

  setLayers(l: Layers) {
    const now = this.ctx.currentTime;
    this.droneG.gain.setTargetAtTime(l.drone * 0.22, now, 0.15);
    this.musicG.gain.setTargetAtTime(l.music * 0.2, now, l.music < 0.05 ? 0.03 : 0.3);
    this.hissG.gain.setTargetAtTime(l.hiss * 0.12, now, 0.2);
  }

  stopVoices() {
    this.active.forEach((s) => {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    });
    this.active = [];
    this.stoppers.forEach((f) => f());
    this.stoppers = [];
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  playLine(line: Line, offset = 0) {
    if (line.audio) {
      const a = line.audio;
      const s = this.ctx.createBufferSource();
      s.buffer = a.buffer;
      s.playbackRate.value = a.rate;
      s.connect(line.speaker === "arif" ? this.busArif : this.busNarrator);
      s.start(this.ctx.currentTime, Math.max(0, offset) * a.rate);
      this.active.push(s);
      return;
    }
    // fallback: browser voice if a Bangla one exists
    if (typeof speechSynthesis === "undefined" || offset > 0.3) return;
    const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith("bn"));
    if (!v) return;
    const u = new SpeechSynthesisUtterance(line.say);
    u.voice = v;
    u.lang = v.lang;
    u.pitch = line.speaker === "arif" ? 1.3 : 0.7;
    u.rate = Math.min(2, Math.max(0.7, (line.say.length / 13) / line.dur));
    speechSynthesis.speak(u);
  }

  // ── one-shot sfx ─────────────────────────────────────────────
  private tone(type: OscillatorType, f0: number, f1: number, dur: number, gain: number, when = 0) {
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private burst(dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = "lowpass", when = 0) {
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  sfx(type: SfxType) {
    switch (type) {
      case "thud":
        this.tone("sine", 95, 28, 0.55, 1.0);
        this.burst(0.35, 500, 1, 0.7);
        this.tone("square", 180, 60, 0.12, 0.25);
        break;
      case "heart":
        this.tone("sine", 62, 38, 0.14, 0.7);
        this.tone("sine", 56, 34, 0.16, 0.55, 0.19);
        break;
      case "tick":
        this.tone("square", 2300, 1900, 0.025, 0.1);
        break;
      case "tock":
        this.tone("square", 1500, 1200, 0.03, 0.12);
        break;
      case "alarm":
        this.tone("sine", 1900, 1900, 0.08, 0.07);
        break;
      case "drop":
        this.tone("sine", 240, 26, 1.6, 0.9);
        this.tone("triangle", 700, 300, 1.4, 0.12);
        this.burst(1.2, 700, 2, 0.35, "bandpass");
        break;
      case "slide":
        this.burst(0.6, 1200, 3, 0.3, "bandpass");
        this.tone("sine", 330, 660, 0.5, 0.12);
        break;
      case "glitch":
        for (let i = 0; i < 9; i++) {
          this.tone("square", 200 + Math.random() * 2800, 100 + Math.random() * 2000, 0.045, 0.13, i * 0.05);
          this.burst(0.04, 2000 + Math.random() * 4000, 1, 0.2, "highpass", i * 0.05 + 0.02);
        }
        break;
      case "flat":
        this.tone("sine", 1000, 1000, 1.5, 0.28);
        break;
    }
  }

  close() {
    this.stopVoices();
    this.ctx.close().catch(() => undefined);
  }
}
