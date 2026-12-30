// WebAudio: procedural music + SFX + voice (Bangla TTS if available, formant synth fallback driven by the same viseme units)
import type { Line } from './lipsync';

const NOTE = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const MOODS = [
  { bpm: 108, root: 45, chords: [[0, 7, 12], [3, 10, 15]], drive: 1.0, lvl: 0.9 },   // 0 hook
  { bpm: 104, root: 45, chords: [[0, 7, 12], [5, 12, 17], [3, 10, 15], [7, 14, 19]], drive: 0.8, lvl: 0.8 }, // 1 dive
  { bpm: 112, root: 47, chords: [[0, 7, 12], [3, 10, 15]], drive: 1.0, lvl: 0.85 },  // 2 surface
  { bpm: 80, root: 42, chords: [[0, 3, 7], [-2, 1, 5]], drive: 0.4, lvl: 0.75 },    // 3 pressure (tense)
  { bpm: 120, root: 48, chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]], drive: 0.9, lvl: 0.75 }, // 4 funny balance
  { bpm: 116, root: 45, chords: [[0, 7, 12], [8, 15, 20], [5, 12, 17], [7, 14, 19]], drive: 1.0, lvl: 0.85 }, // 5 flight
  { bpm: 60, root: 38, chords: [[0, 7, 10]], drive: 0.0, lvl: 0.7 },                  // 6 dark
];

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode; musicG!: GainNode; sfxG!: GainNode; voiceG!: GainNode; dest!: MediaStreamAudioDestinationNode;
  noise!: AudioBuffer; verb!: DelayNode;
  muted = false; voiceMode: 'auto' | 'synth' | 'off' = 'auto'; musicOn = true;
  scene = -1; step = 0; nextT = 0; timer: number | null = null; playing = false; level = 1; videoT = 0;
  bnVoice: SpeechSynthesisVoice | null = null;

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    const c = (this.ctx = new AC());
    this.master = c.createGain(); this.master.gain.value = 0.9;
    this.musicG = c.createGain(); this.musicG.gain.value = 0.16;
    this.sfxG = c.createGain(); this.sfxG.gain.value = 0.55;
    this.voiceG = c.createGain(); this.voiceG.gain.value = 0.7;
    this.dest = c.createMediaStreamDestination();
    this.verb = c.createDelay(1); this.verb.delayTime.value = 0.23;
    const fb = c.createGain(); fb.gain.value = 0.32; this.verb.connect(fb); fb.connect(this.verb);
    const vg = c.createGain(); vg.gain.value = 0.35; this.verb.connect(vg); vg.connect(this.master);
    [this.musicG, this.sfxG, this.voiceG].forEach((g) => g.connect(this.master));
    this.master.connect(c.destination); this.master.connect(this.dest);
    const len = c.sampleRate * 2; this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const pick = () => { this.bnVoice = speechSynthesis.getVoices().find((v) => /^bn/i.test(v.lang)) || null; };
    if ('speechSynthesis' in window) { pick(); speechSynthesis.onvoiceschanged = pick; }
  }
  hasBn() { return !!this.bnVoice; }
  setMuted(m: boolean) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.9; if (m) this.stopVoice(); }

  // ---------- primitives
  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, t0 = 0, dst?: AudioNode, atk = 0.005) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + t0;
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dst || this.sfxG); o.start(t); o.stop(t + dur + 0.05);
  }
  private nz(dur: number, ft: BiquadFilterType, f0: number, f1: number, q: number, vol: number, t0 = 0, atk = 0.01, dst?: AudioNode) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + t0;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dst || this.sfxG); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }

  sfx(name: string, v = 1) {
    if (!this.ctx || this.muted) return;
    const k = v;
    switch (name) {
      case 'step-steel': this.tone('square', 150, 70, 0.07, 0.12 * k); this.nz(0.05, 'bandpass', 2400, 1800, 3, 0.1 * k); break;
      case 'step-wood': this.tone('triangle', 120, 60, 0.09, 0.2 * k); this.nz(0.05, 'lowpass', 900, 400, 1, 0.12 * k); break;
      case 'splash': this.nz(0.5, 'bandpass', 3200, 600, 0.8, 0.5 * k); this.tone('sine', 400, 90, 0.25, 0.25 * k); break;
      case 'plink': this.tone('sine', 1500, 1500, 0.3, 0.2 * k); this.tone('sine', 2250, 2250, 0.2, 0.1 * k); break;
      case 'drop': this.tone('sine', 140, 38, 1.6, 0.9 * k, 0, undefined, 0.01); this.nz(1.4, 'lowpass', 1200, 80, 1, 0.5 * k); this.tone('sawtooth', 70, 35, 1.2, 0.18 * k); break;
      case 'riser': this.nz(1.0, 'bandpass', 200, 5000, 2, 0.35 * k, 0, 0.9); this.tone('sawtooth', 80, 400, 1.0, 0.1 * k, 0, undefined, 0.9); break;
      case 'whoosh': this.nz(0.55, 'bandpass', 500, 3000, 1.5, 0.35 * k, 0, 0.2); break;
      case 'emerge': this.nz(2.0, 'lowpass', 2500, 300, 0.7, 0.6 * k, 0, 0.5); this.tone('sine', 60, 45, 2, 0.4 * k, 0, undefined, 0.6); break;
      case 'gull': for (let i = 0; i < 3; i++) this.tone('sawtooth', 1500 + i * 80, 900, 0.18, 0.05 * k, i * 0.2); break;
      case 'hiss': this.nz(1.4, 'highpass', 3500, 5000, 0.7, 0.4 * k, 0, 0.1); break;
      case 'flood': this.nz(2.0, 'bandpass', 400, 900, 0.9, 0.5 * k, 0, 0.4); break;
      case 'blast': this.nz(1.2, 'highpass', 1500, 6000, 0.8, 0.8 * k, 0, 0.03); this.tone('sine', 120, 50, 0.5, 0.5 * k); break;
      case 'creak': this.tone('sawtooth', 220, 140, 0.7, 0.08 * k, 0, undefined, 0.2); this.tone('square', 330, 210, 0.7, 0.04 * k, 0, undefined, 0.2); break;
      case 'thud': this.tone('sine', 110, 40, 0.3, 0.7 * k); this.nz(0.15, 'lowpass', 600, 100, 1, 0.4 * k); break;
      case 'lever': this.tone('square', 200, 90, 0.1, 0.3 * k); this.nz(0.1, 'bandpass', 3000, 1500, 4, 0.3 * k); this.tone('sine', 90, 40, 0.4, 0.5 * k, 0.12); break;
      case 'crunch': for (let i = 0; i < 7; i++) this.nz(0.08, 'bandpass', 1800 + Math.random() * 3000, 800, 3, 0.4 * k, i * 0.05); this.tone('square', 180, 50, 0.45, 0.25 * k); this.tone('sine', 70, 30, 0.7, 0.6 * k, 0.1); break;
      case 'chips': for (let i = 0; i < 6; i++) this.nz(0.05, 'highpass', 4000, 6000, 1, 0.35 * k, i * 0.035); break;
      case 'ping': this.tone('sine', 1250, 1240, 2.6, 0.5 * k, 0, undefined, 0.004); { const g = this.ctx.createGain(); g.gain.value = 0.9; this.tone('sine', 1250, 1240, 2.6, 0.5 * k, 0.0, this.verb); } break;
      case 'bubble': this.tone('sine', 300 + Math.random() * 300, 900, 0.1, 0.15 * k); break;
      case 'pop': this.tone('sine', 700, 200, 0.12, 0.4 * k); break;
      case 'bell': this.tone('sine', 880, 880, 0.9, 0.25 * k); this.tone('sine', 1320, 1320, 0.7, 0.12 * k); break;
      case 'chime': [784, 988, 1175, 1568].forEach((f, i) => this.tone('triangle', f, f, 0.5, 0.18 * k, i * 0.09)); break;
      case 'clank': this.tone('square', 420, 300, 0.14, 0.18 * k); this.nz(0.1, 'bandpass', 2600, 1500, 5, 0.2 * k); break;
      case 'click': this.nz(0.03, 'bandpass', 3000, 2000, 5, 0.3 * k); break;
      case 'scrape': this.nz(0.35, 'bandpass', 800, 500, 3, 0.2 * k, 0, 0.05); break;
      case 'yum': this.tone('sine', 320, 520, 0.12, 0.15 * k); this.tone('sine', 380, 600, 0.12, 0.15 * k, 0.14); break;
      case 'gasp': this.nz(0.3, 'bandpass', 1400, 2400, 2, 0.25 * k, 0, 0.05); break;
      case 'tick': this.tone('square', 1800, 1700, 0.02, 0.06 * k); break;
    }
  }

  // ---------- music
  setScene(i: number, playing: boolean) {
    if (i !== this.scene) { this.scene = i; this.step = 0; if (this.ctx) this.nextT = this.ctx.currentTime + 0.05; }
    if (playing && !this.timer && this.ctx) this.timer = window.setInterval(() => this.sched(), 60);
    if (!playing && this.timer) { clearInterval(this.timer); this.timer = null; }
  }
  setLevel(l: number) { this.level = l; }
  private sched() {
    if (!this.ctx || !this.playing || this.scene < 0) return;
    const m = MOODS[this.scene]; const c = this.ctx; const sp = 60 / m.bpm / 4;
    this.musicG.gain.setTargetAtTime(this.musicOn && !this.muted ? 0.15 * m.lvl * this.level : 0, c.currentTime, 0.1);
    while (this.nextT < c.currentTime + 0.25) {
      const st = this.step, tt = this.nextT - c.currentTime;
      const bar = Math.floor(st / 16), ch = m.chords[bar % m.chords.length];
      if (st % 16 === 0) ch.forEach((iv, k) => this.tone(k === 1 ? 'triangle' : 'sawtooth', NOTE(m.root + 12 + iv), NOTE(m.root + 12 + iv), sp * 16, 0.05, tt, this.musicG, 0.5));
      if (m.drive > 0.01) {
        if (st % 4 === 0) this.tone('sine', NOTE(m.root - 12 + ch[0]) * 1.2, NOTE(m.root - 12 + ch[0]) * 0.55, sp * 3, 0.55 * m.drive, tt, this.musicG);
        if (st % 2 === 0 && m.drive > 0.5) this.tone('square', NOTE(m.root + 12 + ch[(st / 2) % 3 | 0]), NOTE(m.root + 12 + ch[(st / 2) % 3 | 0]), sp * 1.5, 0.05 * m.drive, tt, this.musicG);
        if (st % 4 === 2) this.nz(0.04, 'highpass', 7000, 8000, 1, 0.12 * m.drive, tt, 0.001, this.musicG);
      } else if (st % 16 === 0) this.tone('sine', NOTE(m.root - 12), NOTE(m.root - 12) * 0.9, 3, 0.5, tt, this.musicG, 0.8);
      this.step++; this.nextT += sp;
    }
  }

  // ---------- voice
  speak(line: Line, tNow: number) {
    if (!this.ctx || this.muted || this.voiceMode === 'off') return;
    if (!this.bnVoice && 'speechSynthesis' in window) this.bnVoice = speechSynthesis.getVoices().find((v) => /^bn/i.test(v.lang)) || null;
    const useTTS = this.voiceMode === 'auto' && this.bnVoice && 'speechSynthesis' in window;
    if (useTTS) {
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(line.text.replace(/[—]/g, ', '));
        u.voice = this.bnVoice; u.lang = this.bnVoice!.lang; u.rate = line.rate; u.pitch = 1.15; u.volume = 1;
        speechSynthesis.speak(u);
      } catch { /* ignore */ }
      return;
    }
    // formant synth: follows mouth units exactly
    const F: Record<string, [number, number]> = { A: [800, 1250], O: [520, 900], U: [330, 800], E: [520, 1900], I: [300, 2300], a: [620, 1150] };
    const c = this.ctx, base = c.currentTime;
    for (const u of line.units) {
      const off = u.t0 - tNow; if (off < -0.05) continue;
      const d = Math.max(0.05, u.t1 - u.t0);
      if (u.kind === 'v' && u.vow) {
        const [f1, f2] = F[u.vow] || F.a; const pitch = 205 * (1 + 0.07 * Math.sin(u.ci * 0.55) + 0.05 * Math.sin(u.ci * 0.13));
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = pitch;
        const b1 = c.createBiquadFilter(), b2 = c.createBiquadFilter(); b1.type = b2.type = 'bandpass'; b1.frequency.value = f1; b2.frequency.value = f2; b1.Q.value = b2.Q.value = 6;
        const g = c.createGain(); const t = base + off;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + Math.min(0.03, d * 0.3)); g.gain.setValueAtTime(0.5, t + d * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + d);
        o.connect(b1); o.connect(b2); b1.connect(g); b2.connect(g); g.connect(this.voiceG); g.connect(this.verb); o.start(t); o.stop(t + d + 0.02);
      } else if (u.kind === 'c') this.nz(Math.min(0.06, d), 'bandpass', 3500, 2500, 2, 0.12, off, 0.005, this.voiceG);
    }
  }
  stopVoice() { try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch { /* ignore */ } }
}
export const audio = new AudioEngine();
