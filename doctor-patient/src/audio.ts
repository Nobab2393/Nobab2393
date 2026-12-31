import { Line, Spans } from './director';
import { estSpeech } from './lipsync';
import { clamp } from './gfx';

// ───────────── SFX + music + ambience (all synthesized, no assets) ─────────────
export class AudioKit {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  voiceBus!: GainNode;
  dest: MediaStreamAudioDestinationNode | null = null;
  noise!: AudioBuffer;
  muted = false;
  private amb: AudioNode[] = [];
  private musicTimer: number | null = null;
  private nextNote = 0;
  private step = 0;

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(c.destination);
    try {
      this.dest = c.createMediaStreamDestination();
      this.master.connect(this.dest);
    } catch { /* ignore */ }
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = 0.8; this.sfxBus.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.gain.value = 0.5; this.musicBus.connect(this.master);
    this.voiceBus = c.createGain(); this.voiceBus.gain.value = 1.0; this.voiceBus.connect(this.master);
    const len = c.sampleRate;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  async resume() {
    this.init();
    if (this.ctx && this.ctx.state !== 'running') await this.ctx.resume();
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.9;
  }
  duck(on: boolean) {
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(on ? 0.22 : 0.5, this.ctx.currentTime, 0.15);
  }

  private nz(dur: number, filt: BiquadFilterType, f0: number, f1: number, vol: number, when = 0, q = 1) {
    const c = this.ctx!;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = filt; f.Q.value = q;
    const t = c.currentTime + when;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxBus);
    src.start(t); src.stop(t + dur + 0.05);
  }
  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, when = 0, dest?: AudioNode) {
    const c = this.ctx!;
    const o = c.createOscillator();
    o.type = type;
    const t = c.currentTime + when;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest ?? this.sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  play(name: string, vol = 1) {
    if (!this.ctx || this.muted) return;
    const v = vol;
    switch (name) {
      case 'step':
        this.nz(0.07, 'lowpass', 520, 160, 0.34 * v);
        this.tone('sine', 120, 55, 0.09, 0.3 * v);
        break;
      case 'thud':
        this.tone('sine', 95, 38, 0.3, 0.7 * v);
        this.nz(0.14, 'lowpass', 420, 110, 0.35 * v);
        break;
      case 'slam':
        this.tone('sine', 110, 40, 0.38, 0.95 * v);
        this.nz(0.25, 'lowpass', 1200, 200, 0.6 * v);
        for (let i = 0; i < 5; i++) this.nz(0.05, 'highpass', 3000, 2500, 0.16 * v, 0.05 + i * 0.06 + Math.random() * 0.02);
        this.tone('triangle', 1800, 900, 0.18, 0.12 * v, 0.06);
        break;
      case 'doorOpen':
        this.tone('sawtooth', 150, 300, 0.85, 0.07 * v);
        this.tone('sawtooth', 152, 240, 0.85, 0.05 * v, 0.05);
        this.nz(0.6, 'bandpass', 700, 1500, 0.1 * v, 0.1, 6);
        this.tone('sine', 80, 45, 0.25, 0.4 * v, 0.8);
        break;
      case 'doorSlam':
        this.tone('sine', 90, 32, 0.6, 1.0 * v);
        this.nz(0.5, 'lowpass', 1600, 120, 0.9 * v);
        this.tone('square', 220, 80, 0.12, 0.2 * v);
        for (let i = 0; i < 6; i++) this.nz(0.06, 'highpass', 2600, 2000, 0.14 * v, 0.08 + i * 0.07);
        break;
      case 'doorSwish':
        this.nz(0.45, 'bandpass', 300, 1600, 0.3 * v, 0, 1.2);
        this.tone('sawtooth', 130, 220, 0.4, 0.04 * v);
        break;
      case 'chair':
        this.nz(0.55, 'bandpass', 500, 900, 0.24 * v, 0, 3);
        for (let i = 0; i < 6; i++) this.tone('triangle', 260 + Math.random() * 90, 180, 0.05, 0.12 * v, i * 0.08);
        break;
      case 'stool':
        for (let i = 0; i < 3; i++) this.tone('triangle', 520 - i * 70, 300, 0.07, 0.25 * v, i * 0.11);
        break;
      case 'paper':
        this.nz(0.18, 'highpass', 2800, 5000, 0.25 * v);
        break;
      case 'whoosh':
        this.nz(0.34, 'bandpass', 280, 1900, 0.34 * v, 0, 1.4);
        break;
      case 'gasp':
        this.nz(0.28, 'bandpass', 900, 2200, 0.28 * v, 0, 2);
        break;
      default:
        break;
    }
  }

  startAmbience() {
    if (!this.ctx || this.amb.length) return;
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noise; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = c.createGain(); g.gain.value = 0.045;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start();
    // ceiling fan whirr (tremolo hum)
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 62;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220;
    const og = c.createGain(); og.gain.value = 0.012;
    const lfo = c.createOscillator(); lfo.frequency.value = 11;
    const lg = c.createGain(); lg.gain.value = 0.006;
    lfo.connect(lg); lg.connect(og.gain);
    o.connect(lp); lp.connect(og); og.connect(this.master);
    o.start(); lfo.start();
    this.amb = [src, o, lfo];
  }
  stopAmbience() {
    this.amb.forEach((n) => { try { (n as AudioScheduledSourceNode).stop(); } catch { /* */ } });
    this.amb = [];
  }

  // light playful marimba/pizzicato bed — low under voices
  startMusic(offsetSec = 0) {
    if (!this.ctx || this.musicTimer !== null) return;
    this.nextNote = this.ctx.currentTime + 0.1;
    this.step = Math.floor(offsetSec / 0.27);
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const bass = [0, 0, 7, 7, 9, 9, 5, 7];
    const tick = () => {
      const c = this.ctx!;
      while (this.nextNote < c.currentTime + 0.6) {
        const s = this.step++;
        const t = this.nextNote - c.currentTime;
        const root = 130.81;
        const hz = (semi: number, oct = 1) => root * oct * Math.pow(2, semi / 12);
        if (s % 2 === 0) this.musicTone('triangle', hz(bass[(s / 2) % 8], 1), 0.22, 0.2, t);
        const mel = [0, 3, 2, 4, 1, 5, 3, 2, 6, 4, 2, 3, 1, 0, 2, 4][s % 16];
        if (s % 4 !== 3) this.musicTone('sine', hz(scale[mel], 2), 0.18, 0.13, t);
        if (s % 8 === 4) this.musicTone('sine', hz(scale[(mel + 2) % 8], 4), 0.1, 0.08, t + 0.02);
        this.nextNote += 0.27;
      }
    };
    tick();
    this.musicTimer = window.setInterval(tick, 200);
  }
  private musicTone(type: OscillatorType, f: number, dur: number, vol: number, when: number) {
    const c = this.ctx!;
    const o = c.createOscillator(); o.type = type; o.frequency.value = f;
    const g = c.createGain(); const t = c.currentTime + when;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.musicBus); o.start(t); o.stop(t + dur + 0.05);
  }
  stopMusic() {
    if (this.musicTimer !== null) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
  stopAll() { this.stopMusic(); this.stopAmbience(); }
}

// ───────────── VOICE: Bangla speech. Online TTS (decoded buffers → exact durations for lip-sync) or browser voice ─────────────
export type VoiceMode = 'loading' | 'online' | 'browser' | 'silent';
const PITCH: Record<string, number> = { D: 0.9, P: 1.08, vo: 0.8, off: 1.14 };

export class Voice {
  mode: VoiceMode = 'loading';
  buffers = new Map<string, AudioBuffer>();
  spans: Spans = {};
  private cur: AudioBufferSourceNode[] = [];
  progress = 0;
  total = 0;
  constructor(private kit: AudioKit, private lines: Line[]) {}

  private key(l: Line) { return l.kind === 'vo' ? 'vo' : l.kind === 'off' ? 'off' : l.who; }

  async preload(onProgress?: (n: number, total: number) => void) {
    this.total = this.lines.length;
    this.progress = 0;
    this.kit.init();
    const c = this.kit.ctx!;
    let ok = 0;
    // probe the proxy with the first line
    try {
      const first = await this.fetchBuf(this.lines[0]);
      if (first) { this.buffers.set(this.lines[0].id, first); ok++; }
    } catch { /* fallthrough */ }
    this.progress = 1;
    onProgress?.(1, this.total);
    if (ok) {
      const rest = this.lines.slice(1);
      let i = 0;
      const worker = async () => {
        while (i < rest.length) {
          const l = rest[i++];
          try {
            const b = await this.fetchBuf(l);
            if (b) this.buffers.set(l.id, b);
          } catch { /* line stays silent */ }
          this.progress++;
          onProgress?.(this.progress, this.total);
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      this.mode = 'online';
      for (const l of this.lines) this.fit(l);
    } else {
      this.mode = typeof speechSynthesis !== 'undefined' && this.pickVoice() ? 'browser' : 'silent';
    }
    void c;
    return this.mode;
  }
  private async fetchBuf(l: Line) {
    const r = await fetch(`/api/tts?tl=bn&q=${encodeURIComponent(l.text.replace(/—/g, ',').replace(/\.\.\./g, ','))}`);
    if (!r.ok) return null;
    const ab = await r.arrayBuffer();
    if (ab.byteLength < 800) return null;
    return await this.kit.ctx!.decodeAudioData(ab.slice(0));
  }
  private rateFor(l: Line, b: AudioBuffer) {
    const pf = PITCH[this.key(l)] ?? 1;
    const target = Math.max(0.5, l.s1 - l.s0 + 0.12);
    const need = b.duration / target;
    return clamp(Math.max(pf, need), 0.8, 1.9);
  }
  private fit(l: Line) {
    const b = this.buffers.get(l.id);
    if (!b) return;
    const r = this.rateFor(l, b);
    const dur = b.duration / r;
    // lip-sync window = the real audio window, trimmed of leading/trailing silence
    this.spans[l.id] = { s0: l.s0 + 0.02, s1: l.s0 + 0.02 + Math.max(0.3, dur * 0.94) };
  }
  pickVoice() {
    const vs = speechSynthesis.getVoices();
    return vs.find((v) => v.lang.toLowerCase().startsWith('bn')) || vs.find((v) => /bangla|bengali/i.test(v.name)) || null;
  }
  speak(l: Line) {
    if (this.kit.muted || !this.kit.ctx) return;
    if (this.mode === 'online') {
      const b = this.buffers.get(l.id);
      if (!b) return;
      const src = this.kit.ctx.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = this.rateFor(l, b);
      const g = this.kit.ctx.createGain();
      g.gain.value = 1.05 * (l.vol ?? 1) * (l.kind === 'off' ? 0.6 : 1);
      src.connect(g); g.connect(this.kit.voiceBus);
      src.start();
      this.cur.push(src);
      src.onended = () => { this.cur = this.cur.filter((s) => s !== src); };
    } else if (this.mode === 'browser') {
      const u = new SpeechSynthesisUtterance(l.text);
      const v = this.pickVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'bn-BD';
      u.pitch = clamp((PITCH[this.key(l)] ?? 1) * 1.1, 0.4, 1.8);
      u.rate = clamp(estSpeech(l.text) / Math.max(0.6, l.s1 - l.s0) * 1.0, 0.8, 1.8);
      u.volume = clamp(0.9 * (l.vol ?? 1), 0, 1);
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }
  }
  stop() {
    this.cur.forEach((s) => { try { s.stop(); } catch { /* */ } });
    this.cur = [];
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  }
}
