// Synthesised sound: SFX, formant "voice" driven by the same viseme tokens as the lip-sync, ambience, music.
import { VTok } from './face';
import { hash } from './math';

export interface Ev {
  t: number; k: string; d?: number; g?: number; f?: number; f2?: number; w?: string; who?: string; up?: boolean; name?: string;
}
const FORM: Record<string, [number, number]> = { AA: [800, 1250], EH: [560, 1850], EE: [300, 2300], OO: [420, 820] };
const VOICES: Record<string, { f0: number; g: number; lp: number }> = {
  rafi: { f0: 128, g: 0.9, lp: 6000 }, sajib: { f0: 98, g: 0.95, lp: 5000 }, karim: { f0: 88, g: 0.9, lp: 4200 }, vo: { f0: 124, g: 0.55, lp: 2600 },
};

export function voiceEvents(toks: VTok[], who: string, amp: number, pitch = 1, wob = 0): Ev[] {
  const out: Ev[] = [];
  toks.forEach((tk, i) => {
    if (tk.vowel && FORM[tk.v]) {
      const f = VOICES[who] ?? VOICES.rafi;
      const contour = 1 + 0.09 * Math.sin(i * 0.9 + who.length) + (hash(i + who.length * 9) - 0.5) * 0.06 + wob * Math.sin(i * 2.7) * 0.08;
      out.push({ t: tk.t0, k: 'vowel', d: Math.max(0.05, tk.t1 - tk.t0), g: amp * f.g, f: f.f0 * pitch * contour, w: tk.v, who });
    } else if (tk.v === 'CC' || tk.v === 'FV') out.push({ t: tk.t0, k: 'cons', d: 0.04, g: amp * 0.5, who });
  });
  return out;
}

export class Sound {
  ctx: AudioContext;
  master: GainNode;
  rec: MediaStreamAudioDestinationNode;
  sfx: GainNode; music: GainNode; voice: GainNode; echo: DelayNode;
  noise: AudioBuffer;
  evs: Ev[] = [];
  ptr = 0;
  base = 0;
  babble = true;
  amb: Record<string, GainNode> = {};
  ambStarted = false;
  muted = false;
  last = 0;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain();
    this.rec = c.createMediaStreamDestination();
    this.master.connect(c.destination);
    this.master.connect(this.rec);
    this.sfx = c.createGain(); this.music = c.createGain(); this.voice = c.createGain();
    this.sfx.gain.value = 0.9; this.music.gain.value = 0.42; this.voice.gain.value = 1;
    this.sfx.connect(this.master); this.music.connect(this.master); this.voice.connect(this.master);
    this.echo = c.createDelay(1);
    this.echo.delayTime.value = 0.13;
    const fb = c.createGain(); fb.gain.value = 0.32;
    this.echo.connect(fb); fb.connect(this.echo);
    const eo = c.createGain(); eo.gain.value = 0.5; this.echo.connect(eo); eo.connect(this.master);
    const len = c.sampleRate * 2;
    this.noise = c.createBuffer(1, len, c.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  setEvents(evs: Ev[]) {
    this.evs = [...evs].sort((a, b) => a.t - b.t);
  }
  setMuted(m: boolean) {
    this.muted = m;
    this.master.gain.value = m ? 0 : 1;
  }
  now() {
    return this.ctx.currentTime - this.base;
  }
  async play(from: number) {
    await this.ctx.resume();
    this.base = this.ctx.currentTime - from;
    this.ptr = this.evs.findIndex((e) => e.t >= from);
    if (this.ptr < 0) this.ptr = this.evs.length;
    this.last = from;
    this.startAmb(from);
  }
  pause() {
    void this.ctx.suspend();
  }
  async resume() {
    await this.ctx.resume();
  }
  stopAll() {
    for (const k of Object.keys(this.amb)) this.amb[k].gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
  }

  private ambLayer(name: string, mk: (c: AudioContext, out: GainNode) => void) {
    const g = this.ctx.createGain(); g.gain.value = 0; g.connect(this.sfx); this.amb[name] = g; mk(this.ctx, g);
  }
  private startAmb(from: number) {
    const c = this.ctx;
    if (!this.ambStarted) {
      this.ambStarted = true;
      const loopNoise = (out: AudioNode, f: number, q: number, type: BiquadFilterType = 'bandpass') => {
        const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
        const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
        s.connect(fl); fl.connect(out); s.start();
      };
      this.ambLayer('fan', (cx, out) => { const m = cx.createGain(); m.gain.value = 0.5; m.connect(out); loopNoise(m, 900, 0.7); const l = cx.createOscillator(); l.frequency.value = 11; const lg = cx.createGain(); lg.gain.value = 0.25; l.connect(lg); lg.connect(m.gain); l.start(); });
      this.ambLayer('hum', (cx, out) => { for (const f of [100, 200, 300]) { const o = cx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = cx.createGain(); g.gain.value = 0.05 / (f / 100); o.connect(g); g.connect(out); o.start(); } });
      this.ambLayer('crowd', (cx, out) => { const m = cx.createGain(); m.gain.value = 0.5; m.connect(out); loopNoise(m, 480, 0.5); const l = cx.createOscillator(); l.frequency.value = 0.7; const lg = cx.createGain(); lg.gain.value = 0.3; l.connect(lg); lg.connect(m.gain); l.start(); });
      this.ambLayer('street', (cx, out) => { loopNoise(out, 260, 0.4, 'lowpass'); });
    }
    for (const k of Object.keys(this.amb)) this.amb[k].gain.cancelScheduledValues(0);
    const latest: Record<string, number> = {};
    for (const e of this.evs) if (e.k === 'amb' && e.t <= from) latest[e.name!] = e.g ?? 0;
    for (const k of Object.keys(this.amb)) this.amb[k].gain.setTargetAtTime(latest[k] ?? 0, c.currentTime, 0.05);
  }

  tick() {
    const T = this.now();
    const until = T + 0.6;
    while (this.ptr < this.evs.length && this.evs[this.ptr].t < until) {
      const e = this.evs[this.ptr++];
      if (e.t < this.last - 0.02) continue;
      this.fire(e);
    }
    this.last = T;
  }

  private env(g: GainNode, at: number, a: number, d: number, peak: number, rel = 0.04) {
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + a);
    g.gain.setValueAtTime(peak, at + Math.max(a, d - rel));
    g.gain.linearRampToValueAtTime(0.0001, at + d + rel);
  }
  private nz(at: number, d: number, f: number, q: number, peak: number, bus: AudioNode, type: BiquadFilterType = 'bandpass', f2?: number) {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, at); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, at + d); fl.Q.value = q;
    const g = c.createGain(); this.env(g, at, 0.005, d, peak, 0.03);
    s.connect(fl); fl.connect(g); g.connect(bus); s.start(at, Math.random()); s.stop(at + d + 0.1);
  }
  private tone(at: number, d: number, f: number, f2: number, type: OscillatorType, peak: number, bus: AudioNode, a = 0.005) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), at + d);
    const g = c.createGain(); this.env(g, at, a, d, peak, 0.04);
    o.connect(g); g.connect(bus); o.start(at); o.stop(at + d + 0.1);
  }

  fire(e: Ev) {
    const c = this.ctx;
    const at = Math.max(c.currentTime + 0.005, this.base + e.t);
    const g = e.g ?? 1;
    switch (e.k) {
      case 'amb': { const n = this.amb[e.name!]; if (n) n.gain.setTargetAtTime(e.g ?? 0, at, 0.12); break; }
      case 'vowel': {
        if (!this.babble) break;
        const [f1, f2] = FORM[e.w!] ?? FORM.AA;
        const v = VOICES[e.who ?? 'rafi'] ?? VOICES.rafi;
        const o = c.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(e.f ?? 120, at); o.frequency.linearRampToValueAtTime((e.f ?? 120) * 0.96, at + (e.d ?? 0.1));
        const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = v.lp;
        const mix = c.createGain(); this.env(mix, at, 0.012, e.d ?? 0.1, 0.5 * g, 0.03);
        for (const [fr, q, gain] of [[f1, 7, 1], [f2, 9, 0.55]] as [number, number, number][]) {
          const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q;
          const gg = c.createGain(); gg.gain.value = gain * 2.2; o.connect(bp); bp.connect(gg); gg.connect(lp);
        }
        lp.connect(mix); mix.connect(this.voice);
        if (e.who === 'vo') mix.connect(this.echo);
        o.start(at); o.stop(at + (e.d ?? 0.1) + 0.1);
        break;
      }
      case 'cons': if (this.babble) this.nz(at, 0.04, 4200, 1.2, 0.1 * g, this.voice); break;
      case 'knock': this.tone(at, 0.09, 170, 70, 'sine', 0.9 * g, this.sfx); this.nz(at, 0.05, 1200, 1, 0.5 * g, this.sfx); break;
      case 'door': this.nz(at, 0.35, 500, 3, 0.25 * g, this.sfx, 'bandpass', 260); this.tone(at, 0.4, 210, 130, 'sawtooth', 0.07 * g, this.sfx, 0.05); break;
      case 'slam': this.tone(at, 0.25, 110, 40, 'sine', 1 * g, this.sfx); this.nz(at, 0.2, 900, 0.7, 0.9 * g, this.sfx, 'lowpass', 200); break;
      case 'foot': this.nz(at, 0.06, 420 + hash(e.t * 9) * 160, 1.2, 0.42 * g, this.sfx, 'lowpass'); this.tone(at, 0.07, 130, 60, 'sine', 0.35 * g, this.sfx); break;
      case 'thud': this.tone(at, 0.2, 90, 40, 'sine', 0.9 * g, this.sfx); this.nz(at, 0.1, 500, 1, 0.5 * g, this.sfx, 'lowpass'); break;
      case 'whoosh': this.nz(at, e.d ?? 0.3, 600, 1.2, 0.4 * g, this.sfx, 'bandpass', 3000); break;
      case 'zip': {
        const d = e.d ?? 0.5, n = Math.floor(d * 55);
        for (let i = 0; i < n; i++) { const u = i / n; this.nz(at + (u * d), 0.012, 1800 + u * 2600, 6, 0.34 * g, this.sfx, 'bandpass'); }
        break;
      }
      case 'clunk': this.tone(at, 0.07, 700, 300, 'square', 0.28 * g, this.sfx); this.nz(at, 0.05, 2500, 3, 0.4 * g, this.sfx); break;
      case 'flush': this.nz(at, e.d ?? 1.2, 700, 0.6, 0.45 * g, this.sfx, 'bandpass', 2400); break;
      case 'drip': this.tone(at, 0.07, 1500, 700, 'sine', 0.35 * g, this.sfx); this.tone(at + 0.05, 0.08, 1100, 600, 'sine', 0.15 * g, this.sfx); break;
      case 'bird': for (let i = 0; i < 3; i++) this.tone(at + i * 0.08, 0.06, 2400 + i * 300, 3400 + i * 200, 'sine', 0.12 * g, this.sfx); break;
      case 'scream': {
        const d = e.d ?? 1;
        for (const [m, gg] of [[1, 0.5], [2.01, 0.2]] as [number, number][]) {
          const o = c.createOscillator(); o.type = 'sawtooth';
          o.frequency.setValueAtTime(330 * m, at); o.frequency.exponentialRampToValueAtTime(700 * m, at + d * 0.35); o.frequency.linearRampToValueAtTime(620 * m, at + d);
          const lfo = c.createOscillator(); lfo.frequency.value = 7; const lg = c.createGain(); lg.gain.value = 22 * m; lfo.connect(lg); lg.connect(o.frequency); lfo.start(at); lfo.stop(at + d + 0.2);
          const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000;
          const out = c.createGain(); this.env(out, at, 0.04, d, gg * g, 0.12);
          for (const [fr, q, ga] of [[850, 6, 1], [1300, 8, 0.7], [2800, 10, 0.3]] as [number, number, number][]) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q; const gn = c.createGain(); gn.gain.value = ga * 2.4; o.connect(bp); bp.connect(gn); gn.connect(lp); }
          lp.connect(out); out.connect(this.voice); out.connect(this.echo); o.start(at); o.stop(at + d + 0.3);
        }
        this.nz(at, d, 2500, 0.8, 0.12 * g, this.voice, 'highpass');
        break;
      }
      case 'sting': for (const f of [220, 277, 330]) this.tone(at, 0.45, f, f * 0.99, 'sawtooth', 0.12 * g, this.sfx, 0.03); break;
      case 'ding': this.tone(at, 0.9, 1760, 1750, 'sine', 0.3 * g, this.sfx); this.tone(at, 0.6, 2637, 2630, 'sine', 0.12 * g, this.sfx); break;
      case 'rim': this.nz(at, 0.07, 200, 0.8, 0.8, this.sfx, 'lowpass'); this.nz(at + 0.18, 0.05, 6000, 1, 0.4, this.sfx, 'highpass'); this.nz(at + 0.34, 0.5, 5500, 1, 0.4, this.sfx, 'highpass'); this.tone(at, 0.12, 200, 90, 'sine', 0.7, this.sfx); break;
      case 'gasp': this.nz(at, 0.25, 1800, 1.5, 0.35 * g, this.sfx, 'bandpass', 3200); break;
      case 'tick': this.tone(at, 0.02, 1900, 1700, 'square', 0.12 * g, this.sfx); break;
      case 'clap': this.nz(at, 0.08, 1700, 0.8, 0.5 * g, this.music, 'bandpass'); break;
      case 'hat': this.nz(at, 0.03, 8000, 1, 0.18 * g, this.music, 'highpass'); break;
      case 'kick': this.tone(at, 0.16, 140, 42, 'sine', 0.9 * g, this.music); break;
      case 'snare': this.nz(at, 0.12, 1900, 0.7, 0.4 * g, this.music, 'bandpass'); this.tone(at, 0.08, 220, 150, 'triangle', 0.3 * g, this.music); break;
      case 'tom': this.tone(at, 0.3, e.f ?? 110, (e.f ?? 110) * 0.5, 'sine', 0.9 * g, this.music); break;
      case 'note': {
        const f = e.f ?? 220, d = e.d ?? 0.2;
        if (e.w === 'bass') { this.tone(at, d, f, f, 'triangle', 0.5 * g, this.music, 0.01); this.tone(at, d, f * 2, f * 2, 'sine', 0.12 * g, this.music, 0.01); }
        else if (e.w === 'pad') { for (const m of [1, 1.005, 1.5]) this.tone(at, d, f * m, f * m, 'triangle', 0.13 * g, this.music, 0.25); }
        else if (e.w === 'bell') { this.tone(at, d, f, f, 'sine', 0.22 * g, this.music, 0.004); this.tone(at, d * 0.5, f * 2.76, f * 2.76, 'sine', 0.07 * g, this.music, 0.004); }
        else if (e.w === 'brass') { this.tone(at, d, f, f, 'sawtooth', 0.12 * g, this.music, 0.02); this.tone(at, d, f * 1.5, f * 1.5, 'sawtooth', 0.07 * g, this.music, 0.02); }
        else { this.tone(at, d, f, f * 0.995, 'square', 0.09 * g, this.music, 0.004); }
        break;
      }
    }
  }
}
