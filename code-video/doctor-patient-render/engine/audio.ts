"use client";
// WebAudio engine: light music bed, SFX, footsteps matched to foot plants, and two voice modes:
//  • "synth": a formant voice driven by the SAME viseme track as the mouths (exportable, perfectly in sync)
//  • "tts": the browser's own Bangla (bn) speech voice, if installed
// Narrator VO lines use the same voices but NEVER drive any mouth.
import { Episode, Line, LIPS } from "./episode";
import { hash } from "./math";

export type VoiceMode = "auto" | "tts" | "synth" | "mute";

export class AudioEngine {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  sfxG: GainNode;
  voice: GainNode;
  dest: MediaStreamAudioDestinationNode;
  noiseBuf: AudioBuffer;
  voiceNodes: { stop: () => void }[] = [];
  mode: VoiceMode = "auto";
  musicOn = true;
  forceSynth = false;
  nextBeat = 0;
  beatIdx = 0;
  onSpeechEnd?: (lineId: number, at: number) => void;
  speaking = new Map<number, SpeechSynthesisUtterance>();
  ttsVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.ctx.destination);
    this.master.connect(this.dest);
    this.music = this.ctx.createGain();
    this.music.gain.value = 0.5;
    this.sfxG = this.ctx.createGain();
    this.sfxG.gain.value = 0.9;
    this.voice = this.ctx.createGain();
    this.voice.gain.value = 1.0;
    this.music.connect(this.master);
    this.sfxG.connect(this.master);
    this.voice.connect(this.master);
    const len = this.ctx.sampleRate * 1.5;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.pickVoice();
    if ("speechSynthesis" in window) window.speechSynthesis.onvoiceschanged = () => this.pickVoice();
    this.startAmbience();
  }
  pickVoice() {
    if (!("speechSynthesis" in window)) return;
    const vs = window.speechSynthesis.getVoices();
    this.ttsVoice = vs.find((v) => /^bn[-_]BD/i.test(v.lang)) ?? vs.find((v) => /^bn/i.test(v.lang)) ?? null;
  }
  get ttsAvailable() {
    return !!this.ttsVoice;
  }
  resolvedMode(): "tts" | "synth" | "mute" {
    if (this.mode === "mute") return "mute";
    if (this.forceSynth) return "synth";
    if (this.mode === "tts") return this.ttsVoice ? "tts" : "synth";
    if (this.mode === "synth") return "synth";
    return this.ttsVoice ? "tts" : "synth";
  }
  async resume() {
    if (this.ctx.state !== "running") await this.ctx.resume();
  }
  pause() {
    void this.ctx.suspend();
    if ("speechSynthesis" in window) window.speechSynthesis.pause();
  }
  async play() {
    await this.ctx.resume();
    if ("speechSynthesis" in window) window.speechSynthesis.resume();
  }
  /** after a seek / restart: silence everything in flight */
  flush() {
    this.voiceNodes.forEach((n) => n.stop());
    this.voiceNodes = [];
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    this.speaking.clear();
    this.nextBeat = this.ctx.currentTime + 0.05;
  }

  // ---------- helpers ----------
  private env(g: GainNode, t0: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  private noise(t0: number, dur: number, type: BiquadFilterType, f0: number, f1: number, peak: number, q = 1, a = 0.005) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = this.ctx.createGain();
    this.env(g, t0, a, peak, dur);
    src.connect(f).connect(g).connect(this.sfxG);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.05);
  }
  private tone(t0: number, f0: number, f1: number, dur: number, peak: number, type: OscillatorType = "sine", dest?: AudioNode, a = 0.004) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = this.ctx.createGain();
    this.env(g, t0, a, peak, dur);
    o.connect(g).connect(dest ?? this.sfxG);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  private startAmbience() {
    // ceiling-fan hum + room tone (very low, constant — the world never goes silent)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 260;
    const g = this.ctx.createGain();
    g.gain.value = 0.035;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 2.6;
    const lg = this.ctx.createGain();
    lg.gain.value = 0.012;
    lfo.connect(lg).connect(g.gain);
    lfo.start();
    src.connect(f).connect(g).connect(this.master);
    src.start();
  }

  // ---------- SFX ----------
  sfx(name: string, v = 1) {
    const t = this.ctx.currentTime + 0.01;
    switch (name) {
      case "step":
        this.noise(t, 0.07, "lowpass", 900, 300, 0.2 * v);
        this.tone(t, 110, 60, 0.09, 0.22 * v);
        break;
      case "thud":
        this.tone(t, 90, 45, 0.18, 0.5 * v);
        this.noise(t, 0.12, "lowpass", 500, 150, 0.2 * v);
        break;
      case "creak": {
        const o = this.ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(150, t);
        o.frequency.linearRampToValueAtTime(260, t + 0.85);
        const vib = this.ctx.createOscillator();
        vib.frequency.value = 17;
        const vg = this.ctx.createGain();
        vg.gain.value = 22;
        vib.connect(vg).connect(o.frequency);
        const f = this.ctx.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = 700;
        f.Q.value = 5;
        const g = this.ctx.createGain();
        this.env(g, t, 0.15, 0.12, 0.8);
        o.connect(f).connect(g).connect(this.sfxG);
        o.start(t);
        vib.start(t);
        o.stop(t + 1);
        vib.stop(t + 1);
        break;
      }
      case "scrape":
        this.noise(t, 0.4, "bandpass", 700, 1500, 0.28, 3, 0.04);
        break;
      case "slam":
        this.noise(t, 0.28, "lowpass", 1800, 200, 0.7);
        this.tone(t, 120, 40, 0.35, 0.8);
        break;
      case "doorslam":
        this.noise(t, 0.4, "lowpass", 2200, 150, 0.8);
        this.tone(t, 90, 32, 0.5, 0.9);
        this.noise(t + 0.2, 0.3, "bandpass", 1200, 800, 0.2, 6);
        break;
      case "ding":
        this.tone(t, 1320, 1300, 0.9, 0.18, "sine");
        this.tone(t, 1980, 1960, 0.6, 0.1, "sine");
        break;
      case "bell":
        for (let i = 0; i < 2; i++) {
          this.tone(t + i * 0.16, 2600, 2580, 0.35, 0.09);
          this.tone(t + i * 0.16, 3500, 3480, 0.25, 0.05);
        }
        break;
      case "caw":
        for (let i = 0; i < 2; i++) this.tone(t + i * 0.28, 520, 300, 0.2, 0.08, "sawtooth");
        break;
      case "pen":
        for (let i = 0; i < 5; i++) this.noise(t + i * 0.11, 0.07, "highpass", 3500, 6000, 0.06);
        break;
      case "paper":
        this.noise(t, 0.28, "bandpass", 3000, 5000, 0.14, 1.2, 0.03);
        break;
      case "tick":
        this.tone(t, 1900, 1500, 0.02, 0.04);
        break;
    }
  }

  // ---------- music: light playful bed, ducked under voices ----------
  scheduleMusic(playing: boolean) {
    if (!playing || !this.musicOn) return;
    const bpm = 108;
    const eighth = 60 / bpm / 2;
    if (this.nextBeat < this.ctx.currentTime) this.nextBeat = this.ctx.currentTime + 0.03;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const root = 196; // G3
    while (this.nextBeat < this.ctx.currentTime + 0.35) {
      const i = this.beatIdx++;
      const t = this.nextBeat;
      this.nextBeat += eighth;
      const step = i % 16;
      const bar = Math.floor(i / 16) % 4;
      if (step % 8 === 0) {
        this.tone(t, root * 0.5, root * 0.49, 0.45, 0.16, "triangle", this.music);
        this.tone(t, 150, 70, 0.12, 0.14, "sine", this.music);
      }
      if (step % 8 === 4) this.tone(t, root * 0.75, root * 0.74, 0.3, 0.1, "triangle", this.music);
      if (step % 2 === 1) {
        const n = this.ctx.createBufferSource();
        n.buffer = this.noiseBuf;
        const f = this.ctx.createBiquadFilter();
        f.type = "highpass";
        f.frequency.value = 6000;
        const g = this.ctx.createGain();
        this.env(g, t, 0.002, 0.05, 0.05);
        n.connect(f).connect(g).connect(this.music);
        n.start(t, hash(i) * 1.2);
        n.stop(t + 0.08);
      }
      const pat = [0, -1, 2, -1, 4, 3, -1, 2, 1, -1, 3, -1, 5, 4, 2, -1];
      const idx = pat[(step + bar * 3) % 16];
      if (idx >= 0 && hash(i * 1.7 + bar) > 0.18) {
        const fq = root * Math.pow(2, scale[idx % scale.length] / 12) * 2;
        this.tone(t, fq, fq * 0.995, 0.22, 0.12, "triangle", this.music);
        this.tone(t, fq * 2.01, fq * 2, 0.08, 0.04, "sine", this.music);
      }
    }
  }
  duck(on: boolean) {
    this.music.gain.setTargetAtTime(on ? 0.22 : 0.5, this.ctx.currentTime, 0.1);
  }

  // ---------- voices ----------
  private f0For(who: Line["who"]) {
    return who === "doctor" ? 108 : who === "patient" ? 152 : 128;
  }
  speak(line: Line, tNow: number) {
    const mode = this.resolvedMode();
    if (mode === "mute") return;
    if (mode === "tts" && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(line.tts ?? line.text);
      if (this.ttsVoice) {
        u.voice = this.ttsVoice;
        u.lang = this.ttsVoice.lang;
      } else u.lang = "bn-BD";
      const slot = Math.max(0.6, line.t1 - line.t0);
      const est = (line.tts ?? line.text).length * 0.085;
      u.rate = Math.min(2, Math.max(0.8, est / slot));
      u.pitch = line.who === "doctor" ? 0.7 : line.who === "patient" ? 1.25 : 1.0;
      u.volume = 1;
      u.onend = () => {
        this.speaking.delete(line.id);
        this.onSpeechEnd?.(line.id, performance.now());
      };
      this.speaking.set(line.id, u);
      window.speechSynthesis.speak(u);
      return;
    }
    // formant synth driven by the viseme keys (the same keys that drive the mouth)
    const trk = LIPS[line.id];
    const f0 = this.f0For(line.who) * (1 + (line.energy - 1) * 0.12);
    const t0 = this.ctx.currentTime + (line.t0 - tNow);
    const end = t0 + (line.t1 - line.t0);
    const osc = this.ctx.createOscillator();
    osc.type = "sawtooth";
    const f1 = this.ctx.createBiquadFilter();
    const f2 = this.ctx.createBiquadFilter();
    f1.type = "bandpass";
    f2.type = "bandpass";
    f1.Q.value = 7;
    f2.Q.value = 9;
    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.55;
    const out = this.ctx.createGain();
    out.gain.value = 0.0001;
    osc.connect(f1).connect(g1).connect(out);
    osc.connect(f2).connect(g2).connect(out);
    out.connect(this.voice);
    const q = line.text.trim().endsWith("?");
    const keys = trk ? trk.keys : [];
    osc.frequency.setValueAtTime(f0, Math.max(t0, this.ctx.currentTime));
    keys.forEach((k, i) => {
      const at = this.ctx.currentTime + Math.max(0, k.t - tNow);
      const prog = (k.t - line.t0) / Math.max(0.1, line.t1 - line.t0);
      const contour = 1 + (q ? 0.16 * prog : -0.1 * prog) + (hash(line.id * 7 + i) - 0.5) * 0.06;
      osc.frequency.setTargetAtTime(f0 * contour * (0.97 + 0.06 * Math.sin(i)), at, 0.03);
      f1.frequency.setTargetAtTime(300 + 600 * k.v.o, at, 0.025);
      f2.frequency.setTargetAtTime(Math.max(700, 900 + 1300 * ((k.v.w - 0.5) / 0.9)), at, 0.025);
      g1.gain.setTargetAtTime(0.5, at, 0.02);
      out.gain.setTargetAtTime((0.04 + 0.34 * k.v.o ** 0.7) * line.energy ** 0.5 * (line.kind === "vo" ? 0.9 : 1), at, 0.02);
    });
    out.gain.setTargetAtTime(0.0001, end - 0.05, 0.04);
    osc.start(Math.max(t0 - 0.02, this.ctx.currentTime));
    osc.stop(end + 0.3);
    this.voiceNodes.push({ stop: () => { try { osc.stop(); } catch { /* noop */ } out.disconnect(); } });
  }
  cancelSpeech(lineId: number) {
    const u = this.speaking.get(lineId);
    if (u && "speechSynthesis" in window) {
      u.onend = null;
      window.speechSynthesis.cancel();
      this.speaking.delete(lineId);
    }
  }
}

/** Fire everything scheduled between two playhead positions (continuous play only). */
export function triggerCues(a: AudioEngine, ep: Episode, t0: number, t1: number, footfalls: boolean[]) {
  for (const l of ep.lines) if (l.t0 > t0 && l.t0 <= t1) a.speak(l, t1);
  for (const s of ep.sfx) if (s.t > t0 && s.t <= t1) a.sfx(s.name, s.v ?? 1);
  if (Math.floor(t1) !== Math.floor(t0)) a.sfx("tick");
  footfalls.forEach((f) => f && a.sfx("step", 0.9));
  const speaking = ep.lines.some((l) => t1 >= l.t0 && t1 <= l.t1);
  a.duck(speaking);
}
