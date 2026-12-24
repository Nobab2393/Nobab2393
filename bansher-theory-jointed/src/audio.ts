// WebAudio engine: Bangla voice buffers, synthesized music + SFX. Everything routes through `master`,
// which also feeds a MediaStream destination so exported videos contain the full soundtrack.
export class StudioAudio {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  dest: MediaStreamAudioDestinationNode;
  buffers: Record<string, AudioBuffer> = {};
  noise: AudioBuffer;
  stoppers: (() => void)[] = [];

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.9;
    this.music = this.ctx.createGain(); this.music.gain.value = 0.5;
    this.dest = this.ctx.createMediaStreamDestination();
    const comp = this.ctx.createDynamicsCompressor();
    this.music.connect(this.master); this.master.connect(comp); comp.connect(this.ctx.destination); comp.connect(this.dest);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }

  async loadVoices(ids: string[]) {
    await Promise.all(ids.filter((i) => !this.buffers[i]).map(async (id) => {
      const r = await fetch(`/voice/${id}.mp3`);
      this.buffers[id] = await this.ctx.decodeAudioData(await r.arrayBuffer());
    }));
  }

  now() { return this.ctx.currentTime; }

  stopAll() { for (const s of this.stoppers) { try { s(); } catch { /* already stopped */ } } this.stoppers = []; }

  voice(id: string, when: number, gain = 1, lowpass = 0) {
    const b = this.buffers[id]; if (!b) return;
    const src = this.ctx.createBufferSource(); src.buffer = b;
    const g = this.ctx.createGain(); g.gain.value = gain;
    let node: AudioNode = src;
    if (lowpass) { const f = this.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lowpass; src.connect(f); node = f; }
    node.connect(g); g.connect(this.master);
    src.start(Math.max(when, this.ctx.currentTime));
    this.stoppers.push(() => src.stop());
  }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, when: number, dest: AudioNode = this.master) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, when); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), when + dur);
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(vol, when + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    o.connect(g); g.connect(dest); o.start(when); o.stop(when + dur + 0.05);
    this.stoppers.push(() => o.stop());
  }
  private burst(f: number, q: number, type: BiquadFilterType, dur: number, vol: number, when: number, f1?: number, dest: AudioNode = this.master) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = this.ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, when);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, when + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(vol, when + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(when, Math.random()); s.stop(when + dur + 0.05);
    this.stoppers.push(() => s.stop());
  }

  sfx(name: string, vol = 1, when = this.ctx.currentTime) {
    const w = Math.max(when, this.ctx.currentTime);
    switch (name) {
      case "step": this.burst(500, 0.8, "lowpass", 0.07, 0.35 * vol, w); this.tone("sine", 110, 55, 0.09, 0.4 * vol, w); break;
      case "run": this.burst(700, 0.8, "lowpass", 0.08, 0.5 * vol, w); this.tone("sine", 130, 60, 0.1, 0.5 * vol, w); break;
      case "thud": this.tone("sine", 90, 38, 0.3, 0.9 * vol, w); this.burst(300, 0.7, "lowpass", 0.18, 0.5 * vol, w); break;
      case "whoosh": this.burst(300, 1.2, "bandpass", 0.45, 0.45 * vol, w, 2400); break;
      case "ring": for (let i = 0; i < 4; i++) { this.tone("square", 1320, 1320, 0.07, 0.12 * vol, w + i * 0.12); this.tone("square", 1760, 1760, 0.07, 0.12 * vol, w + i * 0.12 + 0.06); } break;
      case "glitch": for (let i = 0; i < 7; i++) this.tone("square", 120 + Math.random() * 1800, 80 + Math.random() * 900, 0.05, 0.16 * vol, w + i * 0.035); this.burst(3000, 0.5, "highpass", 0.3, 0.3 * vol, w); break;
      case "rumble": this.burst(70, 0.9, "lowpass", 1.4, 0.9 * vol, w); this.tone("sine", 48, 32, 1.4, 0.55 * vol, w); break;
      case "gasp": this.burst(900, 1.5, "bandpass", 0.35, 0.5 * vol, w, 2200); break;
      case "crack": this.burst(2500, 0.6, "highpass", 0.12, 0.8 * vol, w); this.tone("triangle", 900, 120, 0.25, 0.4 * vol, w); break;
      case "cash": for (let i = 0; i < 5; i++) this.burst(4000, 0.6, "highpass", 0.09, 0.3 * vol, w + i * 0.05); break;
      case "ding": this.tone("sine", 988, 988, 0.9, 0.35 * vol, w); this.tone("sine", 1480, 1480, 0.7, 0.18 * vol, w); break;
      case "boom": this.tone("sine", 120, 30, 0.9, 1 * vol, w); this.burst(200, 0.6, "lowpass", 0.7, 0.7 * vol, w); break;
      case "heart": this.tone("sine", 70, 40, 0.18, 0.9 * vol, w); this.tone("sine", 66, 38, 0.2, 0.7 * vol, w + 0.22); break;
      case "boing": this.tone("triangle", 220, 660, 0.18, 0.4 * vol, w); break;
      case "swipe": this.burst(2000, 1.5, "bandpass", 0.2, 0.3 * vol, w, 800); break;
      case "pop": this.tone("sine", 500, 900, 0.1, 0.4 * vol, w); break;
    }
  }

  // light score: dark pulse build → silence → sad violin
  scheduleStoryMusic(t0: number, p: { riseStart: number; twist: number; sad: number; end: number }) {
    const c = this.ctx, a = t0;
    const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 380; lp.connect(this.music);
    const bus = c.createGain(); bus.gain.setValueAtTime(0.0001, a); bus.gain.linearRampToValueAtTime(0.5, a + 0.6);
    bus.gain.setValueAtTime(0.5, a + p.twist - 0.04); bus.gain.linearRampToValueAtTime(0, a + p.twist); bus.connect(lp);
    for (const f of [55, 55.6, 82.4]) {
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(bus); o.start(a); o.stop(a + p.twist + 0.1);
      this.stoppers.push(() => o.stop());
    }
    // ticking pulse accelerating
    let t = 0.4;
    while (t < p.twist - 0.2) {
      const k = Math.min(1, t / p.twist);
      this.tone("sine", 150, 70, 0.1, 0.22 + k * 0.2, a + t, this.music);
      if (t > p.riseStart) this.tone("square", 880 + k * 800, 880 + k * 800, 0.03, 0.04, a + t + 0.02, this.music);
      t += 0.85 - 0.58 * k;
    }
    // riser
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 3; bp.frequency.setValueAtTime(300, a + p.riseStart); bp.frequency.exponentialRampToValueAtTime(3500, a + p.twist - 0.05);
    const rg = c.createGain(); rg.gain.setValueAtTime(0.0001, a + p.riseStart); rg.gain.exponentialRampToValueAtTime(0.22, a + p.twist - 0.06); rg.gain.linearRampToValueAtTime(0, a + p.twist);
    s.connect(bp); bp.connect(rg); rg.connect(this.music); s.start(a + p.riseStart); s.stop(a + p.twist + 0.1);
    this.stoppers.push(() => s.stop());
    // sad violin (A minor)
    const mel: [number, number][] = [[440, 1.1], [523.25, 0.6], [493.88, 0.6], [440, 1.3], [329.63, 0.9], [349.23, 0.6], [329.63, 0.6], [293.66, 1.6], [261.63, 0.8], [293.66, 0.8], [329.63, 1.2], [220, 2.6]];
    let mt = p.sad;
    const vg = c.createGain(); vg.gain.value = 0.0001; vg.connect(this.music);
    vg.gain.setValueAtTime(0.0001, a + p.sad); vg.gain.linearRampToValueAtTime(1, a + p.sad + 0.4);
    const vf = c.createBiquadFilter(); vf.type = "lowpass"; vf.frequency.value = 2400; vf.connect(vg);
    const lfo = c.createOscillator(); lfo.frequency.value = 5.4; const lg = c.createGain(); lg.gain.value = 9; lfo.connect(lg); lfo.start(a + p.sad); lfo.stop(a + p.end + 2);
    let i = 0;
    while (mt < p.end + 0.5) {
      const [f, d] = mel[i % mel.length]; i++;
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; lg.connect(o.detune);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, a + mt); g.gain.linearRampToValueAtTime(0.11, a + mt + 0.18); g.gain.setValueAtTime(0.11, a + mt + d * 0.75); g.gain.linearRampToValueAtTime(0.0001, a + mt + d + 0.15);
      o.connect(g); g.connect(vf); o.start(a + mt); o.stop(a + mt + d + 0.2);
      this.stoppers.push(() => o.stop());
      mt += d;
    }
    const pad = c.createOscillator(); pad.type = "sine"; pad.frequency.value = 110; const pg = c.createGain(); pg.gain.setValueAtTime(0.0001, a + p.sad); pg.gain.linearRampToValueAtTime(0.16, a + p.sad + 1); pad.connect(pg); pg.connect(this.music); pad.start(a + p.sad); pad.stop(a + p.end + 2);
    this.stoppers.push(() => pad.stop());
  }

  scheduleTestMusic(t0: number, dur: number) {
    const c = this.ctx;
    const bass = [110, 110, 130.8, 98];
    for (let i = 0; i * 0.5 < dur; i++) this.tone("triangle", bass[i % 4], bass[i % 4], 0.3, 0.12, t0 + i * 0.5, this.music);
    void c;
  }
}
