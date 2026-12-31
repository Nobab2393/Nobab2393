// Procedural audio: sad piano -> record scratch -> phonk, SFX synced to the timeline, BEEP censor, voice (Bangla TTS / synth / uploaded file).
import { AEv, CUES, DURATION, TM, VSEGS, audioEvents } from './story';
import { clamp } from './util';

export type VoiceMode = 'auto' | 'tts' | 'synth' | 'off';

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  ctx: AudioContext | null = null;
  dest: MediaStreamAudioDestinationNode | null = null;
  spk!: GainNode;
  master!: GainNode;
  sess: GainNode | null = null;
  musicBus!: GainNode; sfxBus!: GainNode; voiceBus!: GainNode;
  noise!: AudioBuffer;
  t0 = 0; ctxStart = 0; running = false; paused = false;
  voiceMode: VoiceMode = 'auto';
  voiceBuf: AudioBuffer | null = null;
  muted = false; musicOn = true; sfxOn = true;
  spoken = new Set<number>();
  hasBn = false;
  events = audioEvents();
  private speakingUntil = 0;
  private tails: AudioScheduledSourceNode[] = [];

  init() {
    if (this.ctx) return;
    const AC = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const lim = c.createDynamicsCompressor(); // master limiter keeps the phonk drop from clipping
    lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.14;
    this.spk = c.createGain();
    this.master.connect(lim); lim.connect(this.spk); this.spk.connect(c.destination);
    this.dest = c.createMediaStreamDestination();
    lim.connect(this.dest);
    this.musicBus = c.createGain(); this.sfxBus = c.createGain(); this.voiceBus = c.createGain();
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.refreshVoices();
    if ('speechSynthesis' in window) window.speechSynthesis.onvoiceschanged = () => this.refreshVoices();
  }
  refreshVoices() {
    if (!('speechSynthesis' in window)) return;
    this.hasBn = window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith('bn'));
  }
  setMuted(m: boolean) { this.muted = m; if (this.spk) this.spk.gain.value = m ? 0 : 1; }
  effectiveVoice(): 'tts' | 'synth' | 'off' | 'file' {
    if (this.voiceBuf) return 'file';
    if (this.voiceMode === 'off') return 'off';
    if (this.voiceMode === 'tts') return 'tts';
    if (this.voiceMode === 'synth') return 'synth';
    return this.hasBn ? 'tts' : 'synth';
  }
  async loadVoice(file: File | null) {
    if (!file) { this.voiceBuf = null; return; }
    this.init();
    const buf = await file.arrayBuffer();
    this.voiceBuf = await this.ctx!.decodeAudioData(buf);
  }

  time(): number {
    if (!this.ctx) return this.t0;
    return this.t0 + (this.ctx.currentTime - this.ctxStart);
  }

  // ------------- session control -------------
  play(from: number) {
    this.init();
    const c = this.ctx!;
    this.stop();
    this.running = true; this.paused = false;
    this.t0 = from;
    this.ctxStart = c.currentTime + 0.12;
    this.spoken.clear();
    this.sess = c.createGain(); this.sess.gain.value = 1;
    this.sess.connect(this.master);
    this.musicBus = c.createGain(); this.musicBus.gain.value = this.musicOn ? 0.8 : 0;
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.sfxOn ? 1 : 0;
    this.voiceBus = c.createGain(); this.voiceBus.gain.value = 1;
    [this.musicBus, this.sfxBus, this.voiceBus].forEach((b) => b.connect(this.sess!));
    c.resume();
    this.scheduleAll(from);
  }
  stop() {
    if (this.sess) {
      try { this.sess.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.01); } catch { /* */ }
      const s = this.sess; setTimeout(() => { try { s.disconnect(); } catch { /* */ } }, 200);
      this.sess = null;
    }
    this.tails.forEach((n) => { try { n.stop(); } catch { /* */ } });
    this.tails = [];
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    this.running = false;
  }
  pause() { if (!this.running) return; this.paused = true; this.ctx?.suspend(); if ('speechSynthesis' in window) window.speechSynthesis.pause(); }
  resume() { if (!this.running) return; this.paused = false; this.ctx?.resume(); if ('speechSynthesis' in window) window.speechSynthesis.resume(); }

  // ------------- voice (TTS driven by timeline) -------------
  tickVoice(t: number) {
    if (!this.running || this.paused) return;
    if (this.effectiveVoice() !== 'tts' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    if (this.speakingUntil && t > this.speakingUntil + 0.25) { synth.cancel(); this.speakingUntil = 0; }
    CUES.forEach((c, i) => {
      if (c.kind !== 'say' || this.spoken.has(i) || c.speak === '') return;
      if (t >= c.t0 && t < c.t1 - 0.2) {
        this.spoken.add(i);
        const text = (c.speak ?? c.text).replace(/[.…—]+/g, ' ').trim();
        if (!text) return;
        const u = new SpeechSynthesisUtterance(text);
        const v = synth.getVoices().find((x) => x.lang.toLowerCase().startsWith('bn'));
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'bn-BD';
        const cps = text.length / Math.max(0.6, c.t1 - c.t0);
        u.rate = clamp(cps / 12.5, 0.8, 1.8);
        u.pitch = c.style === 'gruff' ? 0.55 : 1.0;
        u.volume = 1;
        synth.cancel();
        synth.speak(u);
        this.speakingUntil = c.t1;
      }
    });
  }

  // ------------- scheduling -------------
  private at(tf: number) { return Math.max(0.001, this.ctxStart + (tf - this.t0)); }

  private env(g: GainNode, t: number, a: number, peak: number, d: number, endV = 0.0001) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(endV, t + a + d);
  }
  private osc(type: OscillatorType, f: number, t: number, dur: number, bus: AudioNode, peak: number, a = 0.005, f2?: number) {
    const c = this.ctx!;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain(); this.env(g, t, a, peak, dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + a + 0.05);
    return g;
  }
  private nz(t: number, dur: number, bus: AudioNode, peak: number, ft: BiquadFilterType, f: number, q = 1, f2?: number, a = 0.004) {
    const c = this.ctx!;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = ft; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const g = c.createGain(); this.env(g, t, a, peak, dur);
    s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + a + 0.05);
    return g;
  }
  private shaper(amount: number) {
    const c = this.ctx!; const w = c.createWaveShaper();
    const n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; curve[i] = Math.tanh(x * amount); }
    w.curve = curve; return w;
  }

  private scheduleAll(from: number) {
    const c = this.ctx!;
    const mb = this.musicBus, sb = this.sfxBus;
    const keep = (tf: number) => tf >= from - 0.01;
    // ---- rain bed (continuous, quieter once the beat drops) ----
    {
      const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
      const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6500;
      const g = c.createGain(); g.gain.setValueAtTime(0.05, c.currentTime);
      g.gain.setValueAtTime(from < TM.drop ? 0.055 : 0.02, this.ctxStart);
      g.gain.setValueAtTime(0.055, this.at(Math.max(from, 0)));
      g.gain.linearRampToValueAtTime(0.02, this.at(TM.drop + 0.2));
      s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(sb); s.start(); this.tails.push(s);
    }
    // ---- sad piano (A minor), cut dead by the record scratch ----
    const bar = 3.2;
    const chords: number[][] = [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [48, 55, 60, 64, 67], [43, 50, 55, 59, 62]];
    const mel: (number | null)[][] = [[76, 74, 72], [72, 69, 71], [76, 79, 76], [74, 71, 67]];
    const piano = (m: number, tf: number, dur: number, v: number) => {
      if (!keep(tf)) return;
      const t = this.at(tf), f = mtof(m);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400 + v * 2500; lp.connect(mb);
      this.osc('sine', f, t, dur, lp, v, 0.006);
      this.osc('triangle', f * 2, t, dur * 0.5, lp, v * 0.35, 0.004);
      this.osc('sine', f * 3.01, t, dur * 0.25, lp, v * 0.1, 0.003);
      this.osc('sine', f * 1.003, t, dur * 0.9, lp, v * 0.3, 0.006);
    };
    for (let b = 0; b * bar < TM.scratch - 0.1; b++) {
      const ch = chords[b % 4], t0 = b * bar + 0.15;
      piano(ch[0], t0, 3.2, 0.2);
      [1, 2, 3, 4, 3, 2, 3, 4].forEach((ix, k) => piano(ch[ix], t0 + 0.4 + k * 0.4, 1.6, 0.075 + (k % 2 ? 0 : 0.015)));
      mel[b % 4].forEach((m, k) => m && piano(m, t0 + 0.8 + k * 0.85, 2.2, 0.1));
    }
    // ---- record scratch ----
    if (keep(TM.scratch)) {
      mb.gain.setValueAtTime(this.musicOn ? 0.8 : 0, this.at(TM.scratch - 0.001));
      mb.gain.linearRampToValueAtTime(0, this.at(TM.scratch + 0.06));
      mb.gain.setValueAtTime(this.musicOn ? 0.8 : 0, this.at(TM.drop - 0.001));
    }
    // ---- phonk (140 BPM): 808 + kick + clap + hats + cowbell ----
    const spb = 60 / 140, sx = spb / 4;
    const bass = this.shaper(3);
    const bassBus = c.createGain(); bassBus.gain.value = 0.55; bass.connect(bassBus); bassBus.connect(mb);
    const cow = this.shaper(1.6);
    const cowBus = c.createGain(); cowBus.gain.value = 0.7; cow.connect(cowBus); cowBus.connect(mb);
    const startB = Math.max(from, TM.drop);
    const barLen = spb * 4;
    const cowPat = [0, 3, 6, 8, 11, 12, 14];
    const cowNote = [800, 800, 600, 800, 600, 800, 540];
    const kickPat = [0, 7, 10];
    const bassPat: [number, number][] = [[0, 33], [7, 33], [10, 36], [12, 31]];
    for (let b = 0; TM.drop + b * barLen < DURATION; b++) {
      const bt = TM.drop + b * barLen;
      for (let s = 0; s < 16; s++) {
        const tf = bt + s * sx;
        if (tf < startB - 0.001 || tf > DURATION) continue;
        const t = this.at(tf);
        if (kickPat.includes(s)) {
          const o = c.createOscillator(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
          const g = c.createGain(); this.env(g, t, 0.003, 0.95, 0.22); o.connect(g); g.connect(mb); o.start(t); o.stop(t + 0.3);
        }
        if (s === 4 || s === 12) {
          this.nz(t, 0.16, mb, 0.5, 'bandpass', 1700, 0.8);
          this.nz(t, 0.05, mb, 0.4, 'highpass', 3000, 0.7);
          this.osc('triangle', 190, t, 0.1, mb, 0.35, 0.002, 120);
        }
        if (s % 2 === 0 || (b % 4 === 3 && s >= 12)) this.nz(t, 0.04 + (s % 4 === 2 ? 0.05 : 0), mb, s % 4 === 2 ? 0.12 : 0.18, 'highpass', 8500, 0.7);
        const ci = cowPat.indexOf(s);
        if (ci >= 0) {
          for (const fr of [cowNote[ci], cowNote[ci] * 1.504]) {
            const o = c.createOscillator(); o.type = 'square'; o.frequency.value = fr;
            const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 2.2;
            const g = c.createGain(); this.env(g, t, 0.002, 0.16, 0.22);
            o.connect(bp); bp.connect(g); g.connect(cow); o.start(t); o.stop(t + 0.3);
          }
        }
        const bi = bassPat.findIndex((p) => p[0] === s);
        if (bi >= 0) {
          const n = bassPat[bi][1] + (b % 4 === 3 ? 2 : 0), dur = bi === 3 ? 0.25 : bi === 0 ? 0.45 : 0.3;
          const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(mtof(n + 12) * 1.0, t); o.frequency.exponentialRampToValueAtTime(mtof(n), t + 0.05);
          const g = c.createGain(); this.env(g, t, 0.004, 0.9, dur, 0.001); o.connect(g); g.connect(bass); o.start(t); o.stop(t + dur + 0.1);
        }
      }
    }
    // ---- sfx events ----
    for (const e of this.events) if (keep(e.t) && !(e.type === 'beep' && false)) this.sfx(e);
    // ---- voice ----
    const v = this.effectiveVoice();
    if (v === 'file' && this.voiceBuf) {
      const s = c.createBufferSource(); s.buffer = this.voiceBuf; s.connect(this.voiceBus);
      s.start(this.ctxStart, from); this.tails.push(s);
    } else if (v === 'synth') this.synthVoice(from);
  }

  private sfx(e: AEv) {
    const c = this.ctx!, t = this.at(e.t), b = this.sfxBus, g = e.g ?? 1;
    switch (e.type) {
      case 'creak': {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(260, t + (e.d ?? 0.8));
        const lfo = c.createOscillator(); lfo.frequency.value = 11; const lg = c.createGain(); lg.gain.value = 30; lfo.connect(lg); lg.connect(o.frequency);
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 6;
        const gn = c.createGain(); this.env(gn, t, 0.1, 0.12, e.d ?? 0.8);
        o.connect(bp); bp.connect(gn); gn.connect(b); o.start(t); lfo.start(t); o.stop(t + 1); lfo.stop(t + 1); break;
      }
      case 'thud': this.osc('sine', 120, t, 0.18, b, 0.5 * g, 0.002, 50); this.nz(t, 0.05, b, 0.2 * g, 'lowpass', 600); break;
      case 'step': this.nz(t, 0.09, b, 0.28 * g, 'lowpass', 520); this.osc('sine', 95, t, 0.08, b, 0.22 * g, 0.002, 55); break;
      case 'run': this.nz(t, 0.08, b, 0.55 * g, 'lowpass', 900); this.osc('sine', 110, t, 0.09, b, 0.4 * g, 0.002, 60); this.nz(t, 0.03, b, 0.2 * g, 'highpass', 2800); break;
      case 'breath': this.nz(t, e.d ?? 0.5, b, 0.12 * g, 'bandpass', 1400, 0.8, 2400, 0.25); break;
      case 'sigh': this.nz(t, e.d ?? 0.55, b, 0.15 * g, 'bandpass', 1800, 0.7, 700, 0.1); break;
      case 'thunder': this.nz(t, e.d ?? 1.8, b, 0.5 * g, 'lowpass', 260, 0.7, 60, 0.15); break;
      case 'crack': this.nz(t, 0.25, b, 0.7 * g, 'highpass', 1800, 0.7); this.nz(t, 0.5, b, 0.5 * g, 'lowpass', 600, 0.7, 120); break;
      case 'scratch': {
        this.osc('sawtooth', 1100, t, 0.32, b, 0.28, 0.005, 90);
        this.nz(t, 0.36, b, 0.5, 'bandpass', 2600, 1.6, 400);
        for (let i = 0; i < 5; i++) this.nz(t + 0.05 + i * 0.055, 0.05, b, 0.25, 'bandpass', 1500 + i * 400, 3);
        break;
      }
      case 'tick': this.osc('square', 1800, t, 0.02, b, 0.1 * g, 0.001); break;
      case 'snap': this.nz(t, 0.05, b, 0.8, 'highpass', 2400, 0.8); this.osc('sine', 2200, t, 0.03, b, 0.3, 0.001, 900); break;
      case 'zap': { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 118; const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, t); for (let i = 0; i < 6; i++) gn.gain.linearRampToValueAtTime(i % 2 ? 0.05 : 0.2, t + i * 0.045); gn.gain.linearRampToValueAtTime(0.0001, t + 0.35); o.connect(gn); gn.connect(b); o.start(t); o.stop(t + 0.4); break; }
      case 'ting': this.osc('sine', 1760, t, 0.5, b, 0.18, 0.002); this.osc('sine', 2637, t, 0.35, b, 0.1, 0.002); break;
      case 'glint': this.osc('sine', 3520, t, 0.25, b, 0.1, 0.002); break;
      case 'rustle': this.nz(t, 0.14, b, 0.22, 'bandpass', 4200, 0.9); break;
      case 'whoosh': this.nz(t, 0.35, b, 0.3 * g, 'bandpass', 500, 1.2, 3000, 0.12); break;
      case 'plop': this.osc('sine', 300, t, 0.1, b, 0.3, 0.002, 140); this.nz(t, 0.05, b, 0.1, 'bandpass', 2200); break;
      case 'beep': { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 1000; const gn = c.createGain(); const d = e.d ?? 0.5; gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.3, t + 0.01); gn.gain.setValueAtTime(0.3, t + d - 0.02); gn.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(gn); gn.connect(this.voiceBus); o.start(t); o.stop(t + d + 0.02); break; }
      case 'gulp': this.osc('sine', 180, t, 0.09, b, 0.25, 0.005, 110); this.osc('sine', 160, t + 0.14, 0.09, b, 0.22, 0.005, 100); break;
      case 'pop': this.osc('sine', 700, t, 0.1, b, 0.3, 0.002, 180); break;
      case 'slam': {
        this.osc('sine', 100, t, 0.4, b, 1, 0.002, 38); this.nz(t, 0.18, b, 0.9, 'lowpass', 1400, 0.8, 200);
        for (let i = 0; i < 9; i++) this.nz(t + 0.05 + i * 0.045, 0.03, b, 0.12 * (1 - i / 10), 'bandpass', 2000 + i * 300, 4);
        break;
      }
      case 'ding': this.osc('sine', 1318, t, 0.9, b, 0.2, 0.003); this.osc('sine', 1760, t + 0.11, 0.9, b, 0.2, 0.003); break;
    }
  }

  // formant-synth "voice" locked to the lip-sync visemes (fallback when no Bangla TTS voice exists)
  private synthVoice(from: number) {
    const c = this.ctx!, vb = this.voiceBus;
    const vowel = (s: { open: number; width: number; round: number }): [number, number, number] | null => {
      if (s.open < 0.06) return null;
      if (s.round > 0.7) return s.open < 0.45 ? [320, 800, 0.7] : [500, 900, 0.9];
      if (s.width > 1.4) return [300, 2300, 0.8];
      if (s.width > 1.2) return [560, 1800, 0.9];
      if (s.open > 0.85) return [800, 1200, 1];
      if (s.open < 0.25) return [450, 1500, 0.35];
      return [600, 1000, 0.8];
    };
    for (const style of ['soft', 'gruff'] as const) {
      const osc = c.createOscillator(); osc.type = 'sawtooth';
      const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter();
      f1.type = 'bandpass'; f2.type = 'bandpass'; f1.Q.value = 5; f2.Q.value = 7;
      const g = c.createGain(); g.gain.value = 0;
      const sh = this.shaper(style === 'gruff' ? 4 : 1.2);
      osc.connect(f1); osc.connect(f2); f1.connect(sh); f2.connect(sh); sh.connect(g); g.connect(vb);
      const base = style === 'soft' ? 196 : 104;
      osc.frequency.setValueAtTime(base, this.ctxStart);
      let any = false;
      for (const cue of CUES) {
        if ((cue.style ?? 'soft') !== style || cue.kind === 'beep' || cue.speak === '') continue;
        for (const s of VSEGS) {
          if (s.t0 < cue.t0 - 1e-4 || s.t1 > cue.t1 + 1e-4 || s.t1 < from) continue;
          const v = vowel(s.v);
          const t = this.at(Math.max(s.t0, from));
          const te = this.at(s.t1);
          const k = s.t0 - cue.t0;
          osc.frequency.setValueAtTime(base * (1 + 0.1 * Math.sin(k * 3.1) + (cue.t1 - s.t0 < 0.3 ? -0.08 : 0)), t);
          any = true;
          if (!v) { g.gain.setTargetAtTime(0, t, 0.01); continue; }
          f1.frequency.setTargetAtTime(v[0], t, 0.02); f2.frequency.setTargetAtTime(v[1], t, 0.02);
          g.gain.setTargetAtTime((style === 'soft' ? 0.17 : 0.26) * v[2] * (cue.amp ?? 1), t, 0.012);
          g.gain.setTargetAtTime(0.002, Math.max(t, te - 0.025), 0.015);
        }
      }
      if (any) { osc.start(this.ctxStart); this.tails.push(osc); }
    }
  }
}
export const audio = new AudioEngine();
