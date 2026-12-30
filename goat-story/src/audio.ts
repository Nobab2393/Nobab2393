/* Tiny WebAudio sound-designer: ambience + synthesized SFX (no audio files needed). */

export class Sfx {
  ctx: AudioContext;
  master: GainNode;
  noise: AudioBuffer;
  market: GainNode;
  hum: GainNode;

  constructor() {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // market babble: band-passed noise with slow amplitude wobble
    this.market = this.ctx.createGain();
    this.market.gain.value = 0;
    const mSrc = this.ctx.createBufferSource();
    mSrc.buffer = this.noise;
    mSrc.loop = true;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 900;
    bp.Q.value = 0.7;
    const wob = this.ctx.createGain();
    wob.gain.value = 0.6;
    [0.31, 0.77, 1.9].forEach((f) => {
      const o = this.ctx.createOscillator();
      o.frequency.value = f;
      const g = this.ctx.createGain();
      g.gain.value = 0.16;
      o.connect(g);
      g.connect(wob.gain);
      o.start();
    });
    mSrc.connect(bp);
    bp.connect(wob);
    wob.connect(this.market);
    this.market.connect(this.master);
    mSrc.start();

    // room / studio hum
    this.hum = this.ctx.createGain();
    this.hum.gain.value = 0;
    const hSrc = this.ctx.createBufferSource();
    hSrc.buffer = this.noise;
    hSrc.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 240;
    const o2 = this.ctx.createOscillator();
    o2.frequency.value = 98;
    o2.type = "sine";
    const og = this.ctx.createGain();
    og.gain.value = 0.3;
    o2.connect(og);
    og.connect(this.hum);
    hSrc.connect(lp);
    lp.connect(this.hum);
    this.hum.connect(this.master);
    hSrc.start();
    o2.start();
  }

  resume() {
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
  }

  ambient(market: number, hum: number) {
    const n = this.ctx.currentTime;
    this.market.gain.setTargetAtTime(market * 0.5, n, 0.15);
    this.hum.gain.setTargetAtTime(hum, n, 0.15);
  }

  private env(g: GainNode, t0: number, a: number, d: number, peak: number) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }

  private osc(type: OscillatorType, f0: number, f1: number, dur: number, peak: number, delay = 0) {
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = this.ctx.createGain();
    this.env(g, t0, 0.008, dur, peak);
    o.connect(g);
    g.connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  private burst(freq: number, q: number, dur: number, peak: number, type: BiquadFilterType = "bandpass", delay = 0, sweepTo?: number) {
    const t0 = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    this.env(g, t0, 0.006, dur, peak);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t0, Math.random());
    s.stop(t0 + dur + 0.05);
  }

  play(name: string, vol = 1) {
    this.resume();
    const v = vol;
    switch (name) {
      case "bleat": {
        const t0 = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(330, t0);
        o.frequency.linearRampToValueAtTime(420, t0 + 0.12);
        o.frequency.linearRampToValueAtTime(300, t0 + 0.9);
        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 30;
        const lg = this.ctx.createGain();
        lg.gain.value = 55;
        lfo.connect(lg);
        lg.connect(o.frequency);
        const f1 = this.ctx.createBiquadFilter();
        f1.type = "bandpass";
        f1.frequency.value = 1100;
        f1.Q.value = 3;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.5 * v, t0 + 0.05);
        g.gain.setValueAtTime(0.5 * v, t0 + 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);
        o.connect(f1);
        f1.connect(g);
        g.connect(this.master);
        o.start(t0);
        lfo.start(t0);
        o.stop(t0 + 1);
        lfo.stop(t0 + 1);
        break;
      }
      case "shutter":
        this.burst(3200, 1, 0.03, 0.5 * v, "highpass");
        this.burst(2400, 1, 0.04, 0.4 * v, "highpass", 0.07);
        break;
      case "ding":
        this.osc("sine", 1320, 1300, 0.35, 0.22 * v);
        this.osc("sine", 1760, 1740, 0.4, 0.18 * v, 0.11);
        break;
      case "bell":
        this.osc("triangle", 2350, 2300, 0.55, 0.14 * v);
        this.osc("sine", 3500, 3450, 0.4, 0.07 * v);
        break;
      case "tick":
        this.burst(2000, 3, 0.035, 0.5 * v);
        break;
      case "tock":
        this.burst(1100, 3, 0.04, 0.5 * v);
        break;
      case "buzz":
        this.osc("square", 95, 90, 0.22, 0.12 * v);
        this.osc("square", 95, 90, 0.22, 0.12 * v, 0.3);
        break;
      case "sting":
        this.osc("sawtooth", 260, 90, 0.9, 0.22 * v);
        this.osc("sawtooth", 392, 130, 0.9, 0.16 * v);
        this.burst(2000, 0.6, 0.7, 0.5 * v, "bandpass", 0, 300);
        break;
      case "paper":
        this.burst(3800, 0.8, 0.22, 0.4 * v, "highpass");
        this.burst(2600, 0.8, 0.18, 0.3 * v, "bandpass", 0.12);
        break;
      case "thud":
        this.osc("sine", 140, 45, 0.3, 0.7 * v);
        this.burst(300, 1, 0.08, 0.3 * v, "lowpass");
        break;
      case "step":
        this.osc("sine", 110, 50, 0.16, 0.45 * v);
        this.burst(500, 1, 0.05, 0.2 * v, "lowpass");
        break;
      case "whoosh":
        this.burst(500, 0.8, 0.4, 0.5 * v, "bandpass", 0, 3500);
        break;
      case "stamp":
        this.osc("sine", 170, 40, 0.35, 0.9 * v);
        this.burst(1200, 0.7, 0.12, 0.5 * v, "lowpass");
        break;
      default:
        break;
    }
  }
}

/** Browser text-to-speech narrator (uses a Bengali voice when the device has one). */
export function pickBengaliVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const vs = window.speechSynthesis.getVoices();
  return vs.find((v) => v.lang.toLowerCase().startsWith("bn")) ?? null;
}

export function speak(text: string, pitch: number, rate = 1) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const v = pickBengaliVoice();
  if (!v) return;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v;
  u.lang = v.lang;
  u.pitch = pitch;
  u.rate = rate;
  window.speechSynthesis.speak(u);
}
