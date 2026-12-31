import { CUE, LINES, TOTAL, BEAT, Line } from "./cues";
import { footstepTimes, voiceDur } from "./story";

type Src = AudioScheduledSourceNode;

export class Engine {
  ctx!: AudioContext;
  master!: GainNode;
  dest!: MediaStreamAudioDestinationNode;
  reverb!: ConvolverNode;
  noiseBuf!: AudioBuffer;
  buffers: Record<string, AudioBuffer> = {};
  voiceMode: "none" | "neural" | "browser" = "none";
  loaded = false;
  muted = false;
  private nodes: Src[] = [];
  private timers: number[] = [];
  private startCtx = 0;
  private from = 0;
  running = false;

  init() {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    this.master = this.ctx.createGain(); this.master.gain.value = 0.9;
    this.dest = this.ctx.createMediaStreamDestination();
    this.master.connect(comp); comp.connect(this.ctx.destination); comp.connect(this.dest);
    const sr = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, sr * 2, sr);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = this.ctx.createBuffer(2, sr * 2.2, sr);
    for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3); }
    this.reverb = this.ctx.createConvolver(); this.reverb.buffer = ir;
    const wet = this.ctx.createGain(); wet.gain.value = 0.35; this.reverb.connect(wet); wet.connect(this.master);
  }

  /** fetch Bangla voice-over for each line (Google TTS proxied by our API). Falls back to browser voices. */
  async loadVoices(progress?: (n: number, total: number) => void) {
    this.init();
    const voiced = LINES.filter((l) => l.speech);
    let ok = 0, n = 0;
    await Promise.all(voiced.map(async (l) => {
      try {
        const r = await fetch("/api/tts?q=" + encodeURIComponent(l.speech));
        if (!r.ok) throw new Error("tts");
        const ab = await r.arrayBuffer();
        const buf = await this.ctx.decodeAudioData(ab);
        this.buffers[l.id] = buf; ok++;
      } catch { /* fallback below */ }
      progress?.(++n, voiced.length);
    }));
    this.voiceMode = ok === voiced.length ? "neural" : typeof speechSynthesis !== "undefined" ? "browser" : "none";
    for (const l of voiced) {
      const slot = l.t1 - l.t0;
      const b = this.buffers[l.id];
      if (b) voiceDur[l.id] = Math.min(slot, b.duration / this.rate(l, b));
      else delete voiceDur[l.id];
    }
    this.loaded = true;
  }
  private rate(l: Line, b: AudioBuffer) { return Math.min(1.5, Math.max(1, (b.duration - 0.08) / (l.t1 - l.t0))); }

  time() { return this.running ? this.from + (this.ctx.currentTime - this.startCtx) : this.from; }
  setMuted(m: boolean) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.9; }

  stop() {
    this.running = false;
    for (const n of this.nodes) { try { n.stop(); } catch { /* */ } }
    this.nodes = [];
    this.timers.forEach((t) => clearTimeout(t)); this.timers = [];
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
  pauseAt(t: number) { this.stop(); this.from = t; }

  play(fromT = 0) {
    this.init();
    this.stop();
    const ctx = this.ctx;
    this.from = fromT; this.startCtx = ctx.currentTime + 0.12; this.running = true;
    const at = (t: number) => this.startCtx + (t - fromT);
    const ok = (t: number) => t >= fromT - 0.001;
    const T0 = fromT;
    void T0;

    // ---- bus gains
    const sad = ctx.createGain(); sad.gain.value = 0.5; sad.connect(this.master); sad.connect(this.reverb);
    const phonk = ctx.createGain(); phonk.gain.value = 0.62; phonk.connect(this.master);
    const sfx = ctx.createGain(); sfx.gain.value = 0.9; sfx.connect(this.master);
    const voice = ctx.createGain(); voice.gain.value = 1.0; voice.connect(this.master);
    // music is cut dead on the record scratch
    sad.gain.setValueAtTime(0.5, at(Math.max(fromT, 0)));
    sad.gain.setValueAtTime(0, at(CUE.scratch));
    // duck music under voice-over
    for (const l of LINES) if (l.speech && ok(l.t0) ) { phonk.gain.setValueAtTime(0.62, at(l.t0 - 0.05)); phonk.gain.linearRampToValueAtTime(0.4, at(l.t0)); phonk.gain.setValueAtTime(0.4, at(l.t1)); phonk.gain.linearRampToValueAtTime(0.62, at(l.t1 + 0.25)); }

    const track = <T extends Src>(n: T) => { this.nodes.push(n); return n; };
    const env = (g: GainNode, t: number, a: number, peak: number, d: number) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    const tone = (out: AudioNode, type: OscillatorType, f0: number, f1: number, t: number, dur: number, peak: number, a = 0.004) => {
      const o = track(ctx.createOscillator()); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = ctx.createGain(); env(g, t, a, peak, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + a + 0.05);
    };
    const noise = (out: AudioNode, t: number, dur: number, peak: number, ftype: BiquadFilterType, f0: number, f1: number, q = 1, a = 0.003) => {
      const s = track(ctx.createBufferSource()); s.buffer = this.noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = ftype; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q;
      const g = ctx.createGain(); env(g, t, a, peak, dur); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + a + 0.05);
    };
    const when = (t: number, fn: (tt: number) => void) => { if (ok(t)) fn(at(t)); };

    // ---- sad piano (Am - F - C - G), arpeggiated, until the scratch
    const chords = [[110, 220, 261.6, 329.6, 440], [87.3, 174.6, 220, 261.6, 349.2], [130.8, 196, 261.6, 329.6, 392], [98, 196, 246.9, 293.7, 392]];
    const pat = [1, 2, 3, 4, 3, 2, 3, 4];
    for (let bar = 0; bar * 2 < CUE.scratch; bar++) {
      const ch = chords[bar % 4]; const t0 = bar * 2;
      when(t0, (tt) => { tone(sad, "sine", ch[0], ch[0], tt, 2.2, 0.5, 0.008); tone(sad, "triangle", ch[0] * 2, ch[0] * 2, tt, 1.4, 0.15, 0.008); });
      pat.forEach((k, i) => { const tn = t0 + i * 0.25; if (tn < CUE.scratch) when(tn, (tt) => { const f = ch[k]; tone(sad, "sine", f, f, tt, 1.6, 0.28); tone(sad, "triangle", f * 2, f * 2, tt, 0.7, 0.06); }); });
      if (bar % 2 === 1) when(t0 + 1, (tt) => { const f = ch[4] * 2; tone(sad, "sine", f, f, tt, 1.8, 0.12, 0.02); });
    }

    // ---- record scratch: music dies, silence
    when(CUE.scratch, (tt) => {
      noise(sfx, tt, 0.55, 0.9, "bandpass", 2600, 260, 5, 0.01);
      tone(sfx, "sawtooth", 1000, 90, tt, 0.5, 0.28, 0.01);
      tone(sfx, "sine", 120, 40, tt, 0.4, 0.5, 0.01);
    });
    when(CUE.scratch + 0.06, (tt) => { tone(sfx, "sawtooth", 600, 1300, tt, 0.18, 0.1); tone(sfx, "sawtooth", 1300, 480, tt + 0.18, 0.3, 0.1); noise(sfx, tt, 0.4, 0.15, "highpass", 5200, 5200); }); // startled cat

    // ---- phonk beat
    const step = BEAT / 4;
    const bass = [43.65, 43.65, 51.9, 38.9];
    for (let b = 0; CUE.drop + b * 4 * BEAT < TOTAL; b++) {
      const bt = CUE.drop + b * 4 * BEAT;
      for (let s = 0; s < 16; s++) {
        const t = bt + s * step;
        if (t >= TOTAL) break;
        if ([0, 6, 10].includes(s) || (b % 2 && s === 13)) when(t, (tt) => { tone(phonk, "sine", 160, 42, tt, 0.28, 0.95, 0.002); noise(phonk, tt, 0.02, 0.2, "highpass", 3000, 3000); });
        if (s === 4 || s === 12) when(t, (tt) => { noise(phonk, tt, 0.17, 0.42, "bandpass", 1900, 1500, 0.8); tone(phonk, "triangle", 220, 160, tt, 0.1, 0.25); });
        if (s % 2 === 0) when(t, (tt) => noise(phonk, tt, s % 4 === 2 ? 0.07 : 0.035, s % 4 === 2 ? 0.14 : 0.09, "highpass", 7500, 7500));
        if (s === 14) when(t, (tt) => noise(phonk, tt, 0.2, 0.13, "highpass", 6500, 6500));
        if ([0, 3, 6, 8, 11, 14].includes(s)) when(t, (tt) => { tone(phonk, "square", 540, 540, tt, 0.17, 0.09); tone(phonk, "square", 800, 800, tt, 0.17, 0.09); });
        if (s === 0 || s === 10) when(t, (tt) => { const f = bass[b % 4]; tone(phonk, "sine", f * 1.6, f, tt, s === 0 ? 0.62 : 0.4, 0.8, 0.004); tone(phonk, "triangle", f * 2, f * 2, tt, s === 0 ? 0.5 : 0.3, 0.12); });
      }
    }
    // dark phonk stab melody
    for (let b = 0; CUE.drop + b * 4 * BEAT < TOTAL; b++) {
      const bt = CUE.drop + b * 4 * BEAT;
      [[2, 349.2], [5, 311.1], [8, 261.6], [11, 311.1]].forEach(([s, f]) => { const t = bt + s * step; when(t, (tt) => { tone(phonk, "sawtooth", f, f * 0.99, tt, 0.22, 0.06); }); });
    }

    // ---- ambience: rain + fan + clock
    when(Math.max(fromT, 0), (tt) => {
      const s = track(ctx.createBufferSource()); s.buffer = this.noiseBuf; s.loop = true;
      const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
      const g = ctx.createGain(); g.gain.value = 0.06; s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(this.master); s.start(tt); s.stop(at(TOTAL + 1));
      const o = track(ctx.createOscillator()); o.type = "sine"; o.frequency.setValueAtTime(90, tt); o.frequency.setValueAtTime(90, at(CUE.snap)); o.frequency.linearRampToValueAtTime(150, at(CUE.snap + 1.2));
      const og = ctx.createGain(); og.gain.value = 0.02; o.connect(og); og.connect(this.master); o.start(tt); o.stop(at(TOTAL + 1));
    });
    for (let s = Math.ceil(fromT); s < CUE.scratch; s++) when(s, (tt) => tone(sfx, "sine", 1700, 1400, tt, 0.02, 0.05, 0.001));
    when(0.05, (tt) => { // door creak
      const o = track(ctx.createOscillator()); o.type = "sawtooth"; o.frequency.setValueAtTime(170, tt); o.frequency.linearRampToValueAtTime(260, tt + 0.5); o.frequency.linearRampToValueAtTime(190, tt + 0.9);
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 6; const g = ctx.createGain(); env(g, tt, 0.1, 0.06, 0.8); o.connect(f); f.connect(g); g.connect(sfx); o.start(tt); o.stop(tt + 1);
    });
    for (const tth of [CUE.thunder1, CUE.thunder2]) when(tth + 0.3, (tt) => { noise(sfx, tt, 2.6, 0.9, "lowpass", 260, 70, 0.7, 0.12); noise(sfx, tt - 0.02, 0.12, 0.35, "bandpass", 1800, 600); });

    // ---- body / prop SFX
    for (const ft of footstepTimes()) when(ft, (tt) => { noise(sfx, tt, 0.09, 0.4, "lowpass", 520, 200, 0.8); tone(sfx, "sine", 110, 60, tt, 0.07, 0.18); });
    when(CUE.sigh, (tt) => noise(sfx, tt, 1.1, 0.22, "bandpass", 1500, 600, 0.7, 0.45));
    when(CUE.wipe + 0.55, (tt) => noise(sfx, tt, 0.25, 0.12, "bandpass", 900, 2400, 3, 0.05));
    when(CUE.scratch - 0.5, (tt) => noise(sfx, tt, 0.22, 0.15, "bandpass", 1200, 3200, 2, 0.03)); // sniff
    when(CUE.snap, (tt) => { noise(sfx, tt, 0.03, 0.7, "highpass", 2800, 2800); tone(sfx, "triangle", 900, 400, tt, 0.04, 0.4); });
    when(CUE.snap + 0.3, (tt) => { tone(sfx, "sine", 2600, 2600, tt, 0.9, 0.2); tone(sfx, "sine", 3900, 3900, tt, 0.6, 0.1); });
    for (const f of [CUE.fold1, CUE.fold2, CUE.fold3, CUE.fold4]) when(f, (tt) => { noise(sfx, tt, 0.14, 0.3, "bandpass", 2400, 1200, 1.5, 0.02); tone(sfx, "sine", 180, 120, tt + 0.08, 0.05, 0.2); });
    when(CUE.paperOut, (tt) => noise(sfx, tt, 0.18, 0.28, "bandpass", 3000, 1800, 1.2, 0.03));
    when(CUE.toss, (tt) => { noise(sfx, tt, 0.35, 0.35, "bandpass", 800, 3500, 1.5, 0.05); });
    when(CUE.toss + 0.78, (tt) => { noise(sfx, tt, 0.05, 0.3, "bandpass", 1500, 900); noise(sfx, tt + 0.2, 0.04, 0.12, "bandpass", 1500, 900); });
    when(CUE.grab + 0.1, (tt) => { tone(sfx, "sine", 3300, 3300, tt, 0.3, 0.14); tone(sfx, "sine", 5100, 5100, tt, 0.2, 0.07); });
    when(CUE.sip + 0.2, (tt) => noise(sfx, tt, 0.4, 0.14, "bandpass", 1000, 600, 2, 0.1));
    when(CUE.sip + 0.65, (tt) => tone(sfx, "sine", 150, 80, tt, 0.18, 0.45));
    when(CUE.sip + 0.95, (tt) => noise(sfx, tt, 0.35, 0.18, "bandpass", 900, 500, 0.7, 0.1)); // "ahh"
    when(CUE.sip + 2.7, (tt) => { tone(sfx, "sine", 3300, 3300, tt, 0.3, 0.1); });

    // ---- voice-over + censor beeps
    for (const l of LINES) {
      if (l.kind === "beep") {
        if (l.t1 > fromT) when(Math.max(l.t0, fromT), (tt) => { const o = track(ctx.createOscillator()); o.type = "sine"; o.frequency.value = 1000; const g = ctx.createGain(); const dur = l.t1 - Math.max(l.t0, fromT); g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.3, tt + 0.01); g.gain.setValueAtTime(0.3, tt + dur - 0.02); g.gain.linearRampToValueAtTime(0.0001, tt + dur); o.connect(g); g.connect(voice); o.start(tt); o.stop(tt + dur + 0.02); });
        continue;
      }
      if (!l.speech || l.t0 < fromT - 0.05) continue;
      const b = this.buffers[l.id];
      if (b) {
        const s = track(ctx.createBufferSource()); s.buffer = b; s.playbackRate.value = this.rate(l, b);
        const g = ctx.createGain(); g.gain.value = l.energy > 0.9 ? 1.1 : 0.9;
        s.connect(g); g.connect(voice); s.start(Math.max(at(l.t0), ctx.currentTime)); s.stop(at(l.t1 + 0.1));
      } else if (typeof speechSynthesis !== "undefined") {
        const id = window.setTimeout(() => {
          const u = new SpeechSynthesisUtterance(l.speech); u.lang = "bn-BD";
          const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith("bn")); if (v) u.voice = v;
          u.rate = Math.min(1.6, Math.max(0.7, l.speech.length / ((l.t1 - l.t0) * 13))); u.pitch = l.energy > 0.9 ? 0.85 : 1;
          speechSynthesis.speak(u);
        }, Math.max(0, (l.t0 - fromT) * 1000 + 120));
        this.timers.push(id);
      }
    }
  }
}
