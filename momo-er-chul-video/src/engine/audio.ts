import { Story, LineSpec } from "./stage";
import { lipAt } from "./face";
import { clamp, hash, lerp } from "./math";

export type VoiceMode = "tts" | "synth" | "both" | "off";
export interface AudioOpts { voice: VoiceMode; music: boolean; sfx: boolean; bleeps?: boolean }

const TTS_PITCH: Record<string, number> = { dadu: 0.85, karim: 0.7, rafik: 1.0, woman: 1.7 };
const SYN_PITCH: Record<string, number> = { dadu: 128, karim: 98, rafik: 118, woman: 230, g1: 92, g2: 88, g3: 125, g4: 140 };

const safeGain = (g: number) => Math.max(0.0001, g);

export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode;
  dest: MediaStreamAudioDestinationNode | null = null;
  private nodes: AudioScheduledSourceNode[] = [];
  private timers: number[] = [];
  private noise!: AudioBuffer;
  private base = 0;
  private t0 = 0;
  hasBnVoice = false;
  private offline = false;

  ensure(offlineCtx?: OfflineAudioContext) {
    if (this.ctx) return this.ctx;
    this.offline = !!offlineCtx;
    const AC = typeof window !== "undefined" ? window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext : undefined;
    const ctx = (offlineCtx || (AC ? new AC() : undefined)) as AudioContext | undefined;
    if (!ctx) throw new Error("WebAudio unavailable");
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    this.master.connect(comp);
    comp.connect(ctx.destination);
    if (!offlineCtx) {
      this.dest = ctx.createMediaStreamDestination();
      comp.connect(this.dest);
    }
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (typeof speechSynthesis !== "undefined") {
      const chk = () => { this.hasBnVoice = speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith("bn")); };
      chk();
      speechSynthesis.onvoiceschanged = chk;
    }
    return this.ctx;
  }

  private at(t: number) { return Math.max(this.ctx!.currentTime + 0.005, this.base + (t - this.t0)); }
  private reg<T extends AudioScheduledSourceNode>(n: T) { this.nodes.push(n); return n; }

  private tone(t: number, f0: number, f1: number, dur: number, type: OscillatorType, g: number, dst?: AudioNode) {
    const c = this.ctx!; const w = this.at(t);
    const peak = safeGain(g);
    const o = this.reg(c.createOscillator()); const gn = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, w); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), w + dur);
    gn.gain.setValueAtTime(0.0001, w); gn.gain.exponentialRampToValueAtTime(peak, w + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, w + dur);
    o.connect(gn); gn.connect(dst ?? this.master); o.start(w); o.stop(w + dur + 0.05);
  }
  private nz(t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, g: number, q = 1) {
    const c = this.ctx!; const w = this.at(t);
    const peak = safeGain(g);
    const s = this.reg(c.createBufferSource()); s.buffer = this.noise; s.loop = true;
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, w); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), w + dur);
    const gn = c.createGain(); gn.gain.setValueAtTime(0.0001, w); gn.gain.exponentialRampToValueAtTime(peak, w + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, w + dur);
    s.connect(f); f.connect(gn); gn.connect(this.master); s.start(w, Math.random()); s.stop(w + dur + 0.05);
  }

  private sfxPlay(k: string, t: number, v = 1) {
    switch (k) {
      case "step": this.nz(t, 0.07, "lowpass", 900, 200, 0.16 * v); this.tone(t, 130, 60, 0.09, "sine", 0.12 * v); break;
      case "stepRun": this.nz(t, 0.09, "lowpass", 1300, 250, 0.26 * v); this.tone(t, 150, 55, 0.11, "sine", 0.2 * v); break;
      case "punch": this.nz(t, 0.13, "bandpass", 1800, 500, 0.5 * v, 0.8); this.tone(t, 160, 45, 0.18, "sine", 0.55 * v); this.tone(t, 900, 200, 0.06, "square", 0.08); break;
      case "thud": this.tone(t, 90, 35, 0.3, "sine", 0.7); this.nz(t, 0.2, "lowpass", 600, 100, 0.3); break;
      case "whoosh": this.nz(t, 0.38, "bandpass", 300, 2400, 0.3, 1.2); break;
      case "gasp": this.nz(t, 0.45, "bandpass", 700, 1500, 0.16, 2); break;
      case "crash": this.nz(t, 0.5, "highpass", 3000, 800, 0.4); for (let i = 0; i < 5; i++) this.tone(t + i * 0.05, 1400 + hash(i) * 1400, 600, 0.18, "triangle", 0.1); this.tone(t, 100, 40, 0.3, "sine", 0.5); break;
      case "bark": for (let i = 0; i < 2; i++) { this.tone(t + i * 0.2, 520, 300, 0.13, "sawtooth", 0.14); this.nz(t + i * 0.2, 0.1, "bandpass", 900, 600, 0.12, 3); } break;
      case "doorOpen": this.tone(t, 180, 420, 0.5, "sawtooth", 0.07); this.nz(t, 0.4, "bandpass", 500, 1100, 0.07, 6); break;
      case "doorSlam": this.tone(t, 110, 40, 0.28, "sine", 0.6); this.nz(t, 0.22, "lowpass", 1200, 150, 0.4); break;
      case "doorBang": this.tone(t, 90, 30, 0.4, "sine", 0.8); this.nz(t, 0.35, "lowpass", 2200, 120, 0.55); this.tone(t + 0.04, 700, 300, 0.12, "square", 0.08); break;
      case "flap": case "flap2": for (let i = 0; i < 6; i++) this.nz(t + i * 0.07, 0.05, "bandpass", 1200, 700, 0.12); break;
      case "giggle": for (let i = 0; i < 6; i++) this.tone(t + i * 0.1, 620 + (i % 2) * 220, 700 + (i % 2) * 200, 0.08, "triangle", 0.09); break;
      case "bleep": this.tone(t, 1000, 1000, 0.42, "sine", 0.22); break;
    }
  }

  private music(story: Story, t0: number) {
    const beat = 60 / 118;
    const roots = [130.8, 110, 87.3, 98];
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const hz = (f: number, st: number) => f * Math.pow(2, st / 12);
    const act = (t: number) => (t > 8 && t < 23.5) || (t > 29.5 && t < 36);
    for (let n = 0; n * (beat / 2) < story.duration; n++) {
      const t = n * (beat / 2);
      if (t < t0 - 0.2) continue;
      const bar = Math.floor(n / 8), step = n % 8;
      const root = roots[bar % 4];
      const room = t > 36 && t < 54;
      const vol = (t < 2 ? t / 2 : 1) * (t > story.duration - 2 ? (story.duration - t) / 2 : 1);
      const mv = 0.045 * vol;
      if (step % 4 === 0 || step === 3 || step === 6) this.tone(t, root, root, room ? 0.12 : 0.26, room ? "square" : "triangle", mv * (room ? 0.5 : 1.5));
      if (hash(n * 1.7) > (room ? 0.65 : 0.4)) {
        const d = scale[Math.floor(hash(n * 3.3 + bar) * (act(t) ? 8 : 6))];
        this.tone(t, hz(root * 2, d), hz(root * 2, d), room ? 0.1 : 0.2, room ? "square" : "triangle", mv * (room ? 0.55 : 0.9));
      }
      if (act(t)) {
        if (step % 4 === 0 || (t > 30 && step % 2 === 0)) { this.tone(t, 140, 45, 0.12, "sine", mv * 3.2); }
        if (step === 2 || step === 6) this.nz(t, 0.09, "highpass", 2500, 2000, mv * 2.6);
        this.nz(t, 0.03, "highpass", 7000, 7000, mv * 1.2);
      }
    }
  }

  private voiceSynth(story: Story, line: LineSpec, idx: number, t0: number) {
    const c = this.ctx!;
    const lip = story.lips![idx];
    if (!lip) return;
    const end = line.t1 + 0.1;
    if (end < t0) return;
    const start = Math.max(line.t0, t0);
    const o = this.reg(c.createOscillator());
    o.type = "sawtooth";
    const g = c.createGain(); g.gain.value = 0;
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter();
    f1.type = f2.type = "bandpass"; f1.Q.value = 5; f2.Q.value = 7;
    const pre = c.createGain(); pre.gain.value = 1;
    o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(this.master); void pre;
    const base = SYN_PITCH[line.speaker] ?? 120;
    const bleeps = (line.bleep ?? []).map((f) => line.t0 + f * (line.t1 - line.t0));
    let n = 0;
    for (let t = start; t <= end; t += 0.025) {
      const w = this.at(t);
      const m = lipAt(lip, t);
      let open = m ? m.o : 0;
      const loud = m ? m.loud : 1;
      const mute = bleeps.some((b) => t > b - 0.05 && t < b + 0.45) || (m && m.m > 0.5);
      const prog = (t - line.t0) / (line.t1 - line.t0);
      const wob = Math.sin(t * 7 + idx) * 0.03 + Math.sin(t * 17) * 0.015;
      const pitch = base * (1.12 - prog * 0.18 + wob + (line.sub.includes("?") && prog > 0.8 ? 0.15 : 0)) * (loud > 1.2 ? 1.12 : 1);
      o.frequency.setValueAtTime(pitch, w);
      f1.frequency.setValueAtTime(lerp(340, 850, clamp(open, 0, 1)), w);
      f2.frequency.setValueAtTime(lerp(900, 2300, clamp(((m?.w ?? 0) + 1) / 2, 0, 1)), w);
      g.gain.setValueAtTime(mute ? 0 : open * 0.4 * Math.min(1.6, loud) * (0.7 + 0.3 * Math.sin(n++)), w);
      void open; open = 0;
    }
    const w0 = this.at(start);
    o.start(w0); o.stop(this.at(end + 0.1));
  }

  private speakChunks(story: Story, line: LineSpec, t0: number, mode: VoiceMode) {
    if (typeof speechSynthesis === "undefined") return;
    const parts = line.say.split("{b}").map((p) => p.replace(/^[,\s]+/, "").trim()).filter(Boolean);
    const startsWithBleep = line.say.trim().startsWith("{b}");
    const dur = line.t1 - line.t0;
    const frac = (line.bleep ?? [0])[0];
    const voices = speechSynthesis.getVoices();
    const v = voices.find((x) => x.lang.toLowerCase().replace("_", "-").startsWith("bn-bd")) ?? voices.find((x) => x.lang.toLowerCase().startsWith("bn"));
    parts.forEach((txt, i) => {
      const chars = txt.length;
      const share = chars / Math.max(1, parts.reduce((a, b) => a + b.length, 0));
      const startT = line.t0 + (parts.length === 1 ? 0 : (startsWithBleep ? frac * dur + 0.45 : i === 0 ? 0 : frac * dur + 0.45)) + (startsWithBleep && i === 0 && parts.length > 1 ? 0 : 0);
      const winDur = Math.max(0.6, dur * (parts.length === 1 ? 1 : share) - 0.3);
      const delay = (startT - t0) * 1000;
      if (line.t1 < t0) return;
      const fire = () => {
        const u = new SpeechSynthesisUtterance(txt);
        if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "bn-BD";
        u.rate = clamp(chars / (winDur * 12.5), 0.75, 1.7);
        u.pitch = TTS_PITCH[line.speaker] ?? 1;
        u.volume = mode === "both" ? 0.7 : 1;
        speechSynthesis.speak(u);
      };
      if (delay <= 0) fire(); else this.timers.push(window.setTimeout(fire, delay));
    });
  }

  play(story: Story, t0: number, o: AudioOpts) {
    const c = this.ensure();
    if (!this.offline && c.state === "suspended") void c.resume();
    this.stop();
    this.base = c.currentTime + 0.08;
    this.t0 = t0;
    if (o.music) this.music(story, t0);
    if (o.sfx) for (const e of story.sfx) if (e.t >= t0 - 0.02 && e.t < story.duration) this.sfxPlay(e.k, e.t, e.v ?? 1);
    if (o.voice !== "off") {
      story.lines.forEach((ln, i) => {
        if (ln.speaker === "none") return;
        if (o.voice === "synth" || o.voice === "both") this.voiceSynth(story, ln, i, t0);
        if (o.voice === "tts" || o.voice === "both") this.speakChunks(story, ln, t0, o.voice);
      });
    }
    if (o.voice !== "off" || o.bleeps) {
      for (const ln of story.lines) for (const f of ln.bleep ?? []) {
        const bt = ln.t0 + f * (ln.t1 - ln.t0);
        if (bt >= t0) this.sfxPlay("bleep", bt);
      }
    }
  }

  stop() {
    for (const n of this.nodes) { try { n.stop(); } catch { /* already stopped */ } try { n.disconnect(); } catch { /* ok */ } }
    this.nodes = [];
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
}
