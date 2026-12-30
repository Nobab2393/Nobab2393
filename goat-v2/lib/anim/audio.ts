/* WebAudio SFX + ambience + music, plus Bangla TTS voice-over. Browser only. */
type Osc = OscillatorType;

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  musicBus!: GainNode;
  sfxBus!: GainNode;
  ambBus!: GainNode;
  dest: MediaStreamAudioDestinationNode | null = null;
  noise!: AudioBuffer;
  sfxOn = true;
  musicOn = true;
  voOn = true;
  voice: SpeechSynthesisVoice | null = null;
  voiceChecked = false;
  private amb: { name: string; nodes: AudioNode[]; gain: GainNode } | null = null;
  private lastStep = -1;
  private nextAmbEvt = 0;

  init() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain(); this.master.gain.value = 0.9;
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.16;
    this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.8;
    this.ambBus = ctx.createGain(); this.ambBus.gain.value = 0.5;
    this.musicBus.connect(this.master); this.sfxBus.connect(this.master); this.ambBus.connect(this.master);
    this.master.connect(ctx.destination);
    this.dest = ctx.createMediaStreamDestination();
    this.master.connect(this.dest);
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.5 + b * 3; }
    this.findVoice();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.onvoiceschanged = () => this.findVoice();
    void ctx.resume();
  }

  findVoice() {
    if (typeof speechSynthesis === "undefined") return;
    const vs = speechSynthesis.getVoices();
    this.voice = vs.find((v) => /^bn/i.test(v.lang)) ?? vs.find((v) => /bengali|bangla/i.test(v.name)) ?? null;
    this.voiceChecked = vs.length > 0;
  }
  hasVoice() { return !!this.voice; }

  speak(text: string, pitch = 0.85, rate = 1.08) {
    if (!this.voOn || typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    if (!this.voice) return;
    const u = new SpeechSynthesisUtterance(text.replace(/\*/g, ""));
    u.voice = this.voice; u.lang = this.voice.lang; u.pitch = pitch; u.rate = rate; u.volume = 1;
    speechSynthesis.speak(u);
  }
  stopSpeech() { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }

  /* ───────── helpers ───────── */
  private tone(f: number, dur: number, type: Osc, vol: number, o: { slide?: number; delay?: number; atk?: number; bus?: AudioNode; vib?: number } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t0 = ctx.currentTime + (o.delay ?? 0);
    const osc = ctx.createOscillator(); const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, t0);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + (o.atk ?? 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(o.bus ?? this.sfxBus);
    if (o.vib) { const l = ctx.createOscillator(); const lg = ctx.createGain(); l.frequency.value = 22; lg.gain.value = o.vib; l.connect(lg); lg.connect(osc.frequency); l.start(t0); l.stop(t0 + dur + 0.05); }
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  private nz(dur: number, type: BiquadFilterType, f: number, vol: number, o: { q?: number; slide?: number; delay?: number; bus?: AudioNode } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t0 = ctx.currentTime + (o.delay ?? 0);
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = o.q ?? 1;
    if (o.slide) fl.frequency.exponentialRampToValueAtTime(o.slide, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(g); g.connect(o.bus ?? this.sfxBus);
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }

  sfx(type: string, vol = 1) {
    if (!this.ctx || !this.sfxOn) return;
    const v = vol;
    switch (type) {
      case "bleat": {
        const ctx = this.ctx; const t0 = ctx.currentTime;
        const o = ctx.createOscillator(); o.type = "sawtooth";
        o.frequency.setValueAtTime(300, t0); o.frequency.linearRampToValueAtTime(390, t0 + 0.25); o.frequency.linearRampToValueAtTime(260, t0 + 1.0);
        const l = ctx.createOscillator(); const lg = ctx.createGain(); l.frequency.value = 24; lg.gain.value = 26; l.connect(lg); lg.connect(o.frequency);
        const f1 = ctx.createBiquadFilter(); f1.type = "bandpass"; f1.frequency.value = 850; f1.Q.value = 3;
        const f2 = ctx.createBiquadFilter(); f2.type = "bandpass"; f2.frequency.value = 1600; f2.Q.value = 5;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.9 * v, t0 + 0.08); g.gain.setValueAtTime(0.7 * v, t0 + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.05);
        o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(this.sfxBus);
        o.start(t0); l.start(t0); o.stop(t0 + 1.1); l.stop(t0 + 1.1); break;
      }
      case "shutter": this.nz(0.04, "highpass", 3500, 0.5 * v); this.nz(0.05, "highpass", 2500, 0.4 * v, { delay: 0.07 }); break;
      case "ding": this.tone(880, 0.35, "sine", 0.35 * v); this.tone(1320, 0.45, "sine", 0.3 * v, { delay: 0.1 }); break;
      case "notif": for (let i = 0; i < 4; i++) { this.tone(900 + (i % 2) * 400, 0.12, "sine", 0.22 * v, { delay: i * 0.07 }); } break;
      case "step": this.tone(130, 0.09, "sine", 0.45 * v, { slide: 55 }); this.nz(0.05, "lowpass", 600, 0.22 * v); break;
      case "sstep": this.tone(170, 0.06, "sine", 0.22 * v, { slide: 80 }); this.nz(0.04, "lowpass", 900, 0.12 * v); break;
      case "run": this.tone(120, 0.07, "sine", 0.5 * v, { slide: 50 }); this.nz(0.07, "bandpass", 1200, 0.25 * v); break;
      case "thud": this.tone(100, 0.28, "sine", 0.7 * v, { slide: 38 }); this.nz(0.12, "lowpass", 300, 0.35 * v); break;
      case "whoosh": this.nz(0.4, "bandpass", 500, 0.4 * v, { slide: 2500, q: 0.8 }); break;
      case "door": this.tone(90, 0.22, "square", 0.3 * v, { slide: 50 }); this.nz(0.2, "lowpass", 500, 0.4 * v); break;
      case "tick": this.tone(1900, 0.02, "square", 0.18 * v); break;
      case "tock": this.tone(1300, 0.025, "square", 0.18 * v); break;
      case "jingle": [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, "sawtooth", 0.2 * v, { delay: i * 0.11 })); this.tone(1047, 0.7, "square", 0.14 * v, { delay: 0.48 }); break;
      case "page": this.nz(0.22, "highpass", 1800, 0.3 * v, { slide: 5000 }); break;
      case "screw": for (let i = 0; i < 7; i++) { this.tone(420, 0.04, "square", 0.12 * v, { delay: i * 0.07 }); this.nz(0.03, "highpass", 4000, 0.1 * v, { delay: i * 0.07 }); } break;
      case "paper": this.nz(0.3, "bandpass", 3200, 0.3 * v, { q: 0.6 }); break;
      case "clink": this.tone(2400, 0.14, "sine", 0.2 * v); this.tone(3300, 0.1, "sine", 0.12 * v); break;
      case "pop": this.tone(700, 0.09, "sine", 0.4 * v, { slide: 180 }); break;
      case "ting": this.tone(2200, 0.5, "sine", 0.22 * v); this.tone(3300, 0.35, "sine", 0.14 * v, { delay: 0.05 }); break;
      case "bell": this.tone(1250, 0.6, "sine", 0.3 * v); this.tone(1880, 0.4, "sine", 0.18 * v); this.tone(2500, 0.25, "sine", 0.1 * v); break;
      case "fly": for (let i = 0; i < 12; i++) this.tone(180 + (i % 3) * 14, 0.1, "sawtooth", 0.05 * v, { delay: i * 0.1, vib: 10 }); break;
      case "gasp": this.nz(0.35, "bandpass", 1400, 0.4 * v, { slide: 2600, q: 1.2 }); break;
      case "boing": this.tone(200, 0.32, "sine", 0.4 * v, { slide: 600 }); break;
      case "honk": this.tone(330, 0.4, "square", 0.18 * v); this.tone(415, 0.4, "square", 0.18 * v); break;
      case "chain": for (let i = 0; i < 4; i++) { this.tone(2600 + i * 300, 0.07, "triangle", 0.14 * v, { delay: i * 0.06 }); } break;
      case "cuff": for (let i = 0; i < 3; i++) { this.tone(3100 - i * 400, 0.12, "triangle", 0.18 * v, { delay: i * 0.1 }); } this.nz(0.06, "highpass", 6000, 0.12 * v); break;
      case "sad": this.tone(260, 0.9, "sawtooth", 0.16 * v, { slide: 120, vib: 6 }); break;
      case "cash": this.tone(1568, 0.1, "square", 0.12 * v); this.tone(2093, 0.35, "square", 0.12 * v, { delay: 0.1 }); break;
      case "punch": this.tone(150, 0.14, "sine", 0.6 * v, { slide: 50 }); this.nz(0.1, "lowpass", 800, 0.4 * v); break;
      case "cheer": this.nz(0.8, "bandpass", 1200, 0.35 * v, { q: 0.5, slide: 2000 }); break;
      case "cough": this.nz(0.12, "bandpass", 700, 0.3 * v); this.nz(0.1, "bandpass", 800, 0.25 * v, { delay: 0.16 }); break;
      case "mumble": this.tone(180 + Math.random() * 80, 0.07, "sawtooth", 0.1 * v); break;
      default: break;
    }
  }
  /** synthetic "voice blip" fallback so dialogue is audible even without a Bangla TTS voice */
  blip(pitch = 1, vowel = "A") {
    if (!this.ctx || !this.voOn || this.voice) return;
    const base = 160 * pitch;
    const f = { A: 1.0, O: 0.82, E: 1.25, I: 1.1, C: 0.9, M: 0.7 }[vowel as "A"] ?? 1;
    this.tone(base * f, 0.09, "sawtooth", 0.09, { bus: this.sfxBus, vib: 3 });
  }

  /* ───────── ambience ───────── */
  setAmbience(name: string | null) {
    const ctx = this.ctx; if (!ctx) return;
    if (this.amb && this.amb.name === name) return;
    if (this.amb) {
      const a = this.amb; a.gain.gain.cancelScheduledValues(ctx.currentTime); a.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
      setTimeout(() => a.nodes.forEach((n) => { try { (n as AudioScheduledSourceNode).stop?.(); n.disconnect(); } catch { /* */ } }), 600);
      this.amb = null;
    }
    if (!name || name === "none") return;
    const gain = ctx.createGain(); gain.gain.value = 0; gain.connect(this.ambBus);
    gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6);
    const nodes: AudioNode[] = [gain];
    const mk = (type: BiquadFilterType, f: number, q: number, vol: number, lfo = 0.3) => {
      const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = vol;
      const l = ctx.createOscillator(); const lg = ctx.createGain(); l.frequency.value = lfo; lg.gain.value = vol * 0.5; l.connect(lg); lg.connect(g.gain);
      s.connect(fl); fl.connect(g); g.connect(gain); s.start(); l.start(); nodes.push(s, l);
    };
    const hum = (f: number, vol: number, type: Osc = "sine") => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = vol; o.connect(g); g.connect(gain); o.start(); nodes.push(o); };
    switch (name) {
      case "market": mk("bandpass", 900, 0.6, 0.35, 0.23); mk("lowpass", 300, 0.5, 0.25, 0.1); mk("bandpass", 2200, 1, 0.06, 0.4); break;
      case "tea": mk("bandpass", 700, 0.7, 0.2, 0.2); mk("highpass", 5000, 0.5, 0.025, 0.5); hum(110, 0.03); break;
      case "bus": mk("lowpass", 240, 0.7, 0.55, 0.5); hum(58, 0.12, "sawtooth"); mk("bandpass", 800, 0.6, 0.08, 0.15); break;
      case "office": hum(120, 0.04); mk("lowpass", 400, 0.6, 0.1, 0.15); mk("bandpass", 1500, 0.8, 0.02, 0.3); break;
      case "studio": hum(60, 0.05); mk("lowpass", 500, 0.6, 0.1, 0.2); mk("bandpass", 1000, 0.7, 0.07, 0.3); break;
      case "night": hum(50, 0.04); mk("lowpass", 200, 0.6, 0.06, 0.1); break;
      case "phone": mk("bandpass", 1400, 0.8, 0.1, 0.8); break;
      default: break;
    }
    this.amb = { name, nodes, gain };
  }
  ambTick(name: string | undefined, now: number) {
    if (!this.ctx || !this.sfxOn || !name || now < this.nextAmbEvt) return;
    if (name === "market") { this.nextAmbEvt = now + 0.9 + Math.random() * 1.6; const f = 300 + Math.random() * 120; this.tone(f, 0.7, "sawtooth", 0.035, { slide: f * (0.8 + Math.random() * 0.5), vib: 8 }); }
    else if (name === "night") { this.nextAmbEvt = now + 0.12; this.tone(4300, 0.05, "sine", 0.008); }
    else if (name === "bus") { this.nextAmbEvt = now + 3 + Math.random() * 4; if (Math.random() > 0.6) this.sfx("honk", 0.18); }
    else if (name === "tea") { this.nextAmbEvt = now + 2 + Math.random() * 3; this.sfx("clink", 0.3); }
    else this.nextAmbEvt = now + 1;
  }

  /* ───────── music: dry, deadpan documentary-comedy bed ───────── */
  musicTick(tl: number, level: number) {
    const ctx = this.ctx; if (!ctx) return;
    this.musicBus.gain.setTargetAtTime(this.musicOn ? 0.16 * level : 0, ctx.currentTime, 0.12);
    if (!this.musicOn || level < 0.02) { this.lastStep = Math.floor(tl / 0.288); return; }
    const step = 0.288;
    const upto = Math.floor((tl + 0.35) / step);
    const bass = [110, 0, 110, 0, 165, 0, 147, 0, 110, 0, 110, 0, 131, 0, 165, 0];
    const mar = [0, 440, 0, 523, 0, 659, 0, 0, 0, 440, 0, 0, 392, 0, 523, 0];
    for (let n = Math.max(this.lastStep + 1, upto - 3); n <= upto; n++) {
      const delay = Math.max(0, n * step - tl);
      const i = ((n % 16) + 16) % 16;
      if (bass[i]) this.tone(bass[i], 0.22, "triangle", 0.5, { delay, bus: this.musicBus });
      if (mar[i] && (n >> 4) % 2 === 1) this.tone(mar[i], 0.28, "sine", 0.3, { delay, bus: this.musicBus });
      if (i % 4 === 2) this.nz(0.03, "highpass", 7000, 0.1, { delay, bus: this.musicBus });
    }
    this.lastStep = upto;
  }
  resetMusic(tl: number) { this.lastStep = Math.floor(tl / 0.288); }
}
