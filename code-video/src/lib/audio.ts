"use client";
import type { Mood, Sfx } from "./anim";

type Wave = OscillatorType;

export class Director {
  ctx?: AudioContext;
  master?: GainNode;
  sfxBus?: GainNode;
  musicBus?: GainNode;
  noiseBuf?: AudioBuffer;
  pad: { stop: () => void; gain: GainNode } | null = null;
  muted = false;
  voice: SpeechSynthesisVoice | null = null;
  voiceStatus: "unknown" | "ok" | "none" = "unknown";
  onVoiceStatus?: (s: "ok" | "none") => void;

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(ctx.destination);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.8;
    this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.35;
    this.musicBus.connect(this.master);
    const len = ctx.sampleRate * 2;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.initVoices();
  }

  initVoices() {
    if (typeof speechSynthesis === "undefined") { this.voiceStatus = "none"; this.onVoiceStatus?.("none"); return; }
    const pick = () => {
      const vs = speechSynthesis.getVoices();
      if (!vs.length) return false;
      this.voice = vs.find((v) => v.lang.toLowerCase().startsWith("bn")) ?? null;
      this.voiceStatus = this.voice ? "ok" : "none";
      this.onVoiceStatus?.(this.voiceStatus);
      return true;
    };
    if (!pick()) speechSynthesis.addEventListener("voiceschanged", () => void pick(), { once: true });
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
    if (m && typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }

  suspend() { if (this.ctx) void this.ctx.suspend(); if (typeof speechSynthesis !== "undefined") speechSynthesis.pause(); }
  resume() { if (this.ctx) void this.ctx.resume(); if (typeof speechSynthesis !== "undefined") speechSynthesis.resume(); }

  stopAll() {
    this.setMood("none");
    this.cancelSpeech();
    if (this.ctx && this.sfxBus && this.musicBus) {
      this.sfxBus.gain.setTargetAtTime(0.8, this.ctx.currentTime, 0.02);
      this.musicBus.gain.setTargetAtTime(0.35, this.ctx.currentTime, 0.02);
    }
  }

  // ───────── speech ─────────
  speak(text: string, who: string, slot: number) {
    if (this.muted || typeof speechSynthesis === "undefined" || !this.voice) return;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = this.voice;
    u.lang = this.voice.lang;
    const cps = 13; // rough Bangla characters per second at rate 1
    const rate = Math.max(0.9, Math.min(2, text.length / (cps * slot)));
    u.rate = rate;
    u.pitch = who === "vanta" ? 0.55 : who === "kiran" ? 1.35 : who === "sorin" ? 1.05 : who === "arian" ? 0.9 : 0.85;
    u.volume = 1;
    speechSynthesis.speak(u);
  }
  cancelSpeech() { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }

  // ───────── helpers ─────────
  private tone(freq: number, type: Wave, at: number, dur: number, gain: number, opts: { to?: number; lp?: number; bus?: AudioNode } = {}) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.05, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    let node: AudioNode = o;
    if (opts.lp) {
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = opts.lp;
      o.connect(f); node = f;
    }
    node.connect(g);
    g.connect(opts.bus ?? this.sfxBus!);
    o.start(at); o.stop(at + dur + 0.05);
  }
  private noise(at: number, dur: number, gain: number, type: BiquadFilterType, freq: number, q = 1, bus?: AudioNode) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noiseBuf!;
    s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + Math.min(0.03, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(bus ?? this.sfxBus!);
    s.start(at); s.stop(at + dur + 0.05);
  }

  play(k: Sfx) {
    if (!this.ctx || !this.sfxBus || !this.musicBus || !this.master) return;
    const ctx = this.ctx; const t = ctx.currentTime + 0.01;
    switch (k) {
      case "braam":
        for (const f of [55, 82.5, 110, 55.4]) this.tone(f, "sawtooth", t, 2.4, 0.22, { lp: 900 });
        this.tone(41, "sine", t, 2.6, 0.5);
        this.noise(t, 0.6, 0.12, "lowpass", 300);
        break;
      case "crunch":
        this.noise(t, 0.28, 0.5, "bandpass", 1800, 0.8);
        this.noise(t + 0.08, 0.2, 0.4, "bandpass", 900, 1.2);
        this.tone(120, "square", t, 0.1, 0.15, { to: 50 });
        break;
      case "siren":
        for (let i = 0; i < 3; i++) { this.tone(620, "sawtooth", t + i * 1.2, 0.6, 0.05, { to: 900, lp: 1400 }); this.tone(900, "sawtooth", t + i * 1.2 + 0.6, 0.6, 0.05, { to: 620, lp: 1400 }); }
        break;
      case "boom":
        this.noise(t, 1.2, 0.8, "lowpass", 220);
        this.tone(90, "sine", t, 1.1, 0.8, { to: 28 });
        break;
      case "glass":
        for (let i = 0; i < 9; i++) this.noise(t + i * 0.035 + Math.random() * 0.03, 0.12, 0.25, "highpass", 3500 + Math.random() * 3000, 2);
        break;
      case "heartbeat": {
        const bus = this.master;
        for (let i = 0; i < 3; i++) {
          const b = t + i * 0.95;
          this.tone(58, "sine", b, 0.2, 0.9, { to: 38, bus });
          this.tone(52, "sine", b + 0.24, 0.22, 0.7, { to: 34, bus });
        }
        break;
      }
      case "tick":
        this.noise(t, 0.04, 0.35, "highpass", 2500, 3);
        this.tone(1400, "square", t, 0.03, 0.05);
        break;
      case "whoosh":
        this.noise(t, 0.5, 0.25, "bandpass", 700, 0.6);
        break;
      case "clank":
        this.tone(320, "square", t, 0.18, 0.2, { to: 150 });
        this.noise(t, 0.2, 0.3, "bandpass", 2200, 2);
        break;
      case "whisper":
        this.noise(t, 2.5, 0.12, "bandpass", 2600, 3);
        this.noise(t + 0.4, 2.2, 0.08, "bandpass", 1700, 4);
        break;
      case "zap":
        this.tone(900, "sawtooth", t, 0.25, 0.12, { to: 120, lp: 3000 });
        break;
      case "mute":
        this.sfxBus.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
        this.musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
        break;
      case "unmute":
        this.sfxBus.gain.setTargetAtTime(0.8, ctx.currentTime, 0.05);
        this.musicBus.gain.setTargetAtTime(0.35, ctx.currentTime, 0.4);
        break;
    }
  }

  setMood(m: Mood) {
    if (!this.ctx || !this.musicBus) return;
    const ctx = this.ctx;
    if (this.pad) {
      const old = this.pad;
      old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      setTimeout(() => old.stop(), 1800);
      this.pad = null;
    }
    if (m === "none") return;
    const defs: Record<Exclude<Mood, "none">, { f: number[]; type: Wave; lp: number; g: number; vib: number }> = {
      dark: { f: [55, 82.4, 110.2], type: "sawtooth", lp: 320, g: 0.09, vib: 0.2 },
      tragic: { f: [220, 261.6, 329.6, 440], type: "sawtooth", lp: 1100, g: 0.045, vib: 5.5 },
      tense: { f: [49, 73.4, 98.5, 146.8], type: "sawtooth", lp: 500, g: 0.08, vib: 0.4 },
      cyber: { f: [55, 55.5, 110, 164.8], type: "square", lp: 700, g: 0.05, vib: 0.8 },
      warm: { f: [261.6, 329.6, 392], type: "sine", lp: 1800, g: 0.07, vib: 4 },
    };
    const d = defs[m];
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.setTargetAtTime(d.g, ctx.currentTime, 0.6);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = d.lp;
    lp.connect(g); g.connect(this.musicBus);
    const lfo = ctx.createOscillator(); lfo.frequency.value = d.vib;
    const lg = ctx.createGain(); lg.gain.value = m === "tragic" ? 4 : 1.5;
    lfo.connect(lg); lfo.start();
    const oscs = d.f.map((f) => {
      const o = ctx.createOscillator(); o.type = d.type; o.frequency.value = f; lg.connect(o.frequency); o.connect(lp); o.start(); return o;
    });
    this.pad = { gain: g, stop: () => { oscs.forEach((o) => { try { o.stop(); } catch { /* noop */ } }); try { lfo.stop(); } catch { /* noop */ } } };
  }
}
