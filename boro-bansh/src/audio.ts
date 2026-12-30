import type { MusicMood } from "./script";

export type SfxName = "thud" | "sting" | "ping";

// Tiny WebAudio score: mysterious drone → accelerating pluck arpeggio → silence → sad violin.
export class Sound {
  ctx: AudioContext;
  master: GainNode;
  dest: MediaStreamAudioDestinationNode;
  mood: MusicMood = "none";
  private nextNote = 0;
  private step = 0;
  private moodStart = 0;
  private sustained: { gain: GainNode; stops: OscillatorNode[]; filter?: BiquadFilterNode } | null = null;
  enabled = true;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(this.dest);
  }

  private fadeOutSustained() {
    const s = this.sustained;
    if (!s) return;
    const t = this.ctx.currentTime;
    s.gain.gain.cancelScheduledValues(t);
    s.gain.gain.setValueAtTime(s.gain.gain.value, t);
    s.gain.gain.linearRampToValueAtTime(0, t + 0.12);
    s.stops.forEach((o) => {
      try {
        o.stop(t + 0.2);
      } catch {
        /* already stopped */
      }
    });
    this.sustained = null;
  }

  setMood(m: MusicMood) {
    if (m === this.mood) return;
    this.mood = m;
    this.fadeOutSustained();
    const t = this.ctx.currentTime;
    this.moodStart = t;
    this.nextNote = t + 0.1;
    this.step = 0;
    if (!this.enabled) return;
    if (m === "mystery" || m === "rise") {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(m === "mystery" ? 0.1 : 0.09, t + 0.6);
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 380;
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      o1.type = "sawtooth";
      o2.type = "sawtooth";
      o1.frequency.value = 55;
      o2.frequency.value = 82.9;
      o1.connect(f);
      o2.connect(f);
      f.connect(g);
      g.connect(this.master);
      o1.start();
      o2.start();
      this.sustained = { gain: g, stops: [o1, o2], filter: f };
    }
  }

  update() {
    if (!this.enabled) return;
    const now = this.ctx.currentTime;
    if (this.mood === "rise" && this.sustained?.filter) {
      this.sustained.filter.frequency.setTargetAtTime(380 + (now - this.moodStart) * 140, now, 0.3);
    }
    while (this.nextNote < now + 0.15) {
      const t = this.nextNote;
      if (this.mood === "mystery") {
        const notes = [659.3, 783.99, 493.88, 587.33, 440];
        this.bell(notes[this.step % notes.length], t);
        this.nextNote += 1.9;
      } else if (this.mood === "rise") {
        const arp = [110, 130.8, 164.8, 220, 164.8, 130.8];
        const mult = this.step % 12 >= 6 ? 2 : 1;
        this.pluck(arp[this.step % arp.length] * mult, t);
        const interval = Math.max(0.14, 0.3 - (t - this.moodStart) * 0.03);
        this.nextNote += interval;
      } else if (this.mood === "sad") {
        const mel = [293.66, 349.23, 440, 392, 349.23, 329.63, 293.66, 261.63, 293.66, 349.23];
        const dur = [1.3, 1.0, 1.6, 1.0, 1.0, 1.2, 1.8, 1.0, 1.2, 2.0];
        const i = this.step % mel.length;
        this.violin(mel[i], t, dur[i]);
        this.nextNote += dur[i];
      } else {
        this.nextNote = now + 1;
      }
      this.step++;
    }
  }

  private bell(freq: number, t: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    const o = this.ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = freq;
    const o2 = this.ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = freq * 2.01;
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.3;
    o.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(this.master);
    o.start(t);
    o2.start(t);
    o.stop(t + 1.9);
    o2.stop(t + 1.9);
  }

  private pluck(freq: number, t: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 1800;
    const o = this.ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = freq;
    o.connect(f);
    f.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.25);
  }

  private violin(freq: number, t: number, dur: number) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.25);
    g.gain.setValueAtTime(0.06, t + dur - 0.1);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.35);
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 2200;
    f.Q.value = 1;
    const o = this.ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = freq;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 5.5;
    const lg = this.ctx.createGain();
    lg.gain.value = 14;
    lfo.connect(lg);
    lg.connect(o.detune);
    o.connect(f);
    f.connect(g);
    g.connect(this.master);
    o.start(t);
    lfo.start(t);
    o.stop(t + dur + 0.4);
    lfo.stop(t + dur + 0.4);
  }

  sfx(name: SfxName) {
    const t = this.ctx.currentTime;
    if (name === "thud") {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.7, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      const o = this.ctx.createOscillator();
      o.type = "sine";
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(36, t + 0.4);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.65);
    } else if (name === "sting") {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      const f = this.ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 3200;
      f.connect(g);
      g.connect(this.master);
      for (const fr of [466.2, 493.9, 233.1]) {
        const o = this.ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = fr;
        o.connect(f);
        o.start(t);
        o.stop(t + 0.95);
      }
    } else {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      g.connect(this.master);
      for (const fr of [1318.5, 1760]) {
        const o = this.ctx.createOscillator();
        o.type = "sine";
        o.frequency.value = fr;
        o.connect(g);
        o.start(t);
        o.stop(t + 0.75);
      }
    }
  }

  close() {
    this.fadeOutSustained();
    this.ctx.close().catch(() => undefined);
  }
}
