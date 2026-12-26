// WebAudio engine: SFX, laugh track, music bed, viseme-driven cartoon voice, optional Bangla TTS.
export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  voiceBus!: GainNode;
  dest!: MediaStreamAudioDestinationNode;
  noise!: AudioBuffer;
  muted = false;
  musicOn = false;
  nextNote = 0;
  beat = 0;
  timer: ReturnType<typeof setInterval> | null = null;
  ambient: AudioNode[] = [];
  bnVoice: SpeechSynthesisVoice | null = null;
  musicLevel = 0.06;
  offline = false;
  clockOffset = 0;

  now() {
    return (this.ctx?.currentTime ?? 0) + this.clockOffset;
  }

  init(offlineCtx?: OfflineAudioContext) {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = typeof window !== 'undefined' ? window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext : undefined;
    const ctx = (offlineCtx || (AC ? new AC() : undefined)) as AudioContext | undefined;
    if (!ctx) throw new Error('WebAudio unavailable');
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(ctx.destination);
    if (!offlineCtx) {
      this.dest = ctx.createMediaStreamDestination();
      this.master.connect(this.dest);
    }
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.8;
    this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = this.musicLevel;
    this.musicBus.connect(this.master);
    this.voiceBus = ctx.createGain();
    this.voiceBus.gain.value = 0.55;
    this.voiceBus.connect(this.master);
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (typeof speechSynthesis !== 'undefined') {
      const pick = () => {
        const vs = speechSynthesis.getVoices();
        this.bnVoice = vs.find((v) => /^bn/i.test(v.lang)) || vs.find((v) => /bengali|bangla/i.test(v.name)) || null;
      };
      pick();
      speechSynthesis.onvoiceschanged = pick;
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
    if (m && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }

  private env(g: GainNode, t0: number, a: number, d: number, peak: number) {
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }

  private noiseSrc(t0: number, dur: number, type: BiquadFilterType, freq: number, q: number, peak: number, a = 0.005, bus?: AudioNode) {
    const c = this.ctx!;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = c.createGain();
    this.env(g, t0, a, dur, peak);
    src.connect(f);
    f.connect(g);
    g.connect(bus || this.sfxBus);
    src.start(t0, Math.random());
    src.stop(t0 + a + dur + 0.05);
  }

  private tone(t0: number, f0: number, f1: number, dur: number, type: OscillatorType, peak: number, bus?: AudioNode) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = c.createGain();
    this.env(g, t0, 0.005, dur, peak);
    o.connect(g);
    g.connect(bus || this.sfxBus);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  sfx(name: string, k = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.now() + 0.005;
    switch (name) {
      case 'step':
        this.noiseSrc(t, 0.07, 'lowpass', 520 + Math.random() * 120, 0.8, 0.28 * Math.min(1.4, k));
        this.tone(t, 110, 60, 0.07, 'sine', 0.2 * Math.min(1.4, k));
        break;
      case 'thud':
        this.tone(t, 130, 40, 0.28, 'sine', 0.7 * k);
        this.noiseSrc(t, 0.16, 'lowpass', 400, 0.7, 0.45 * k);
        break;
      case 'whoosh':
        this.noiseSrc(t, 0.4, 'bandpass', 900, 0.9, 0.3 * k, 0.15);
        break;
      case 'creak':
        this.tone(t, 180, 320, 0.7, 'sawtooth', 0.05);
        this.tone(t + 0.05, 190, 150, 0.6, 'square', 0.025);
        break;
      case 'slam':
        this.tone(t, 90, 35, 0.3, 'sine', 0.8);
        this.noiseSrc(t, 0.12, 'bandpass', 1400, 1, 0.5);
        break;
      case 'clink':
        this.tone(t, 3200, 3000, 0.25, 'sine', 0.08);
        break;
      case 'rimshot':
        this.noiseSrc(t, 0.06, 'highpass', 4000, 0.7, 0.35);
        this.tone(t, 200, 90, 0.1, 'triangle', 0.5);
        this.noiseSrc(t + 0.18, 0.08, 'highpass', 5000, 0.7, 0.3);
        this.tone(t + 0.3, 160, 80, 0.2, 'triangle', 0.55);
        break;
      case 'ding':
        this.tone(t, 1320, 1320, 0.5, 'sine', 0.12);
        break;
      case 'gasp':
        this.noiseSrc(t, 0.35, 'bandpass', 1500, 1.2, 0.16, 0.18);
        break;
      case 'ooh':
        this.crowdVoices(0.9, 0.5 * k, 'ooh');
        break;
      case 'laugh':
        this.crowdVoices(2.6 * k, 0.9, 'laugh');
        break;
      case 'bigLaugh':
        this.crowdVoices(5.2, 1.3, 'laugh');
        this.clap(18, 4.5);
        break;
      case 'chuckle':
        this.crowdVoices(1.2, 0.45, 'laugh');
        break;
      case 'applause':
        this.clap(40, 2.4);
        break;
      case 'stomp':
        this.tone(t, 100, 45, 0.2, 'sine', 0.5);
        break;
    }
  }

  clap(n: number, dur: number) {
    if (!this.ctx || this.muted) return;
    const t0 = this.now() + 0.02;
    for (let i = 0; i < n; i++) {
      const t = t0 + Math.random() * dur;
      this.noiseSrc(t, 0.05 + Math.random() * 0.03, 'bandpass', 1800 + Math.random() * 1800, 0.8, 0.07, 0.002);
    }
  }

  // a crowd of "ha-ha" voices: sawtooth through two vowel formants, gated in pulses
  crowdVoices(dur: number, level: number, kind: 'laugh' | 'ooh') {
    if (!this.ctx || this.muted) return;
    const c = this.ctx;
    const t0 = this.now() + 0.02;
    const n = kind === 'laugh' ? 9 : 6;
    for (let v = 0; v < n; v++) {
      const start = t0 + Math.random() * 0.35;
      const end = start + dur * (0.7 + Math.random() * 0.35);
      const f0 = 120 + Math.random() * 200;
      const o = c.createOscillator();
      o.type = 'sawtooth';
      const fm = c.createGain();
      fm.gain.value = 0;
      o.frequency.setValueAtTime(f0 * 1.15, start);
      o.frequency.exponentialRampToValueAtTime(f0, end);
      const f1 = c.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.value = kind === 'laugh' ? 700 + Math.random() * 150 : 380;
      f1.Q.value = 3;
      const f2 = c.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.value = kind === 'laugh' ? 1250 + Math.random() * 200 : 800;
      f2.Q.value = 4;
      const g = c.createGain();
      g.gain.value = 0;
      o.connect(f1);
      o.connect(f2);
      f1.connect(g);
      f2.connect(g);
      g.connect(this.sfxBus);
      if (kind === 'laugh') {
        const rate = 4.4 + Math.random() * 1.8;
        let tt = start;
        let amp = 0.05 * level;
        while (tt < end) {
          g.gain.setValueAtTime(0.0001, tt);
          g.gain.linearRampToValueAtTime(amp, tt + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.7 / rate);
          tt += 1 / rate;
          amp *= 0.97;
        }
      } else {
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.05 * level, start + dur * 0.3);
        g.gain.linearRampToValueAtTime(0.0001, end);
      }
      o.start(start);
      o.stop(end + 0.1);
    }
    // breathy crowd bed
    this.noiseSrc(t0, dur, 'bandpass', 900, 0.6, 0.03 * level, 0.2);
    void 0;
  }

  // cartoon voice unit driven by the lip-sync visemes
  voiceUnit(vis: string, pitch: number, dur: number, vol = 1) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx;
    const t = this.now() + 0.005;
    if (vis === 'M' || vis === 'rest') return;
    const F: Record<string, [number, number]> = { AA: [800, 1250], EE: [330, 2300], OO: [380, 850], E: [560, 1900], O: [520, 1000], cons: [500, 1500], small: [500, 1400] };
    const [a, b] = F[vis] || F.small;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(pitch * (1 + (Math.random() - 0.5) * 0.04), t);
    o.frequency.linearRampToValueAtTime(pitch * 0.96, t + dur);
    const f1 = c.createBiquadFilter();
    f1.type = 'bandpass'; f1.frequency.value = a; f1.Q.value = 5;
    const f2 = c.createBiquadFilter();
    f2.type = 'bandpass'; f2.frequency.value = b; f2.Q.value = 6;
    const g = c.createGain();
    const peak = (vis === 'cons' ? 0.08 : 0.2) * vol;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + Math.min(0.02, dur * 0.3));
    g.gain.linearRampToValueAtTime(0.0001, t + Math.max(0.04, dur));
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(this.voiceBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  hasBangla() {
    return !!this.bnVoice;
  }

  speak(text: string, rate: number, pitch: number) {
    if (this.muted || typeof speechSynthesis === 'undefined' || !this.bnVoice) return;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = this.bnVoice;
    u.lang = this.bnVoice.lang;
    u.rate = Math.max(0.6, Math.min(2, rate));
    u.pitch = pitch;
    u.volume = 1;
    speechSynthesis.speak(u);
  }

  cancelSpeech() {
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }

  // ---------------- ambience + music
  startAmbient() {
    if (!this.ctx || this.ambient.length) return;
    const c = this.ctx;
    const mk = (type: BiquadFilterType, f: number, q: number, gain: number) => {
      const s = c.createBufferSource();
      s.buffer = this.noise;
      s.loop = true;
      const fl = c.createBiquadFilter();
      fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = c.createGain();
      g.gain.value = gain;
      s.connect(fl); fl.connect(g); g.connect(this.sfxBus);
      s.start(this.now());
      this.ambient.push(s, g);
      return g;
    };
    mk('bandpass', 650, 0.5, 0.022); // crowd murmur
    mk('highpass', 5200, 0.7, 0.008); // rain on the window
    mk('lowpass', 160, 0.7, 0.03); // fan / room hum
  }

  stopAmbient() {
    this.ambient.forEach((n) => {
      try { (n as AudioBufferSourceNode).stop?.(); } catch { /* ignore */ }
      n.disconnect();
    });
    this.ambient = [];
  }

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.nextNote = this.now() + 0.1;
    this.beat = 0;
    const chords = [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 61, 64, 67]];
    const sec = 60 / 98;
    if (this.offline) {
      while (this.nextNote < 51) {
        const b = this.beat;
        const ch = chords[Math.floor(b / 4) % 4];
        const t = this.nextNote;
        const m = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
        this.tone(t, m(ch[b % 4] - 12), m(ch[b % 4] - 12), sec * 0.9, 'triangle', 0.5, this.musicBus);
        if (b % 2 === 1) ch.forEach((n) => this.tone(t + sec * 0.1, m(n + 12), m(n + 12), sec * 0.6, 'sine', 0.12, this.musicBus));
        this.noiseSrc(t, 0.06, 'highpass', 6500, 0.7, b % 2 ? 0.12 : 0.07, 0.002, this.musicBus);
        this.beat++;
        this.nextNote += sec;
      }
      return;
    }
    this.timer = setInterval(() => {
      const c = this.ctx!;
      while (this.nextNote < this.now() + 0.3) {
        const b = this.beat;
        const ch = chords[Math.floor(b / 4) % 4];
        const t = this.nextNote;
        const m = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
        // walking bass
        this.tone(t, m(ch[b % 4] - 12), m(ch[b % 4] - 12), sec * 0.9, 'triangle', 0.5, this.musicBus);
        // comping on the off-beats
        if (b % 2 === 1) ch.forEach((n) => this.tone(t + sec * 0.1, m(n + 12), m(n + 12), sec * 0.6, 'sine', 0.12, this.musicBus));
        // brushes
        this.noiseSrc(t, 0.06, 'highpass', 6500, 0.7, b % 2 ? 0.12 : 0.07, 0.002, this.musicBus);
        this.beat++;
        this.nextNote += sec;
      }
    }, 80);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  setMusicLevel(v: number) {
    if (this.musicBus && this.ctx) this.musicBus.gain.linearRampToValueAtTime(v, this.now() + 0.4);
  }

  stopAll() {
    this.stopMusic();
    this.stopAmbient();
    this.cancelSpeech();
  }
}
