// Procedural sound: SFX tied to the choreography (footsteps on every foot plant, impacts, door), music, and a lip-synced voice babble.
// Works on a realtime AudioContext (preview + recording) and on an OfflineAudioContext (frame-exact export).
import { HITS, VOICE, DURATION, ACTORS, CUT_ROOM, EVENTS, camAt } from './story';
import { phaseAt, posAt } from './actor';
import { buildTrack } from './lipsync';

export interface Evt { t: number; k: string; v?: number; p?: number; d?: number; who?: string; style?: string }
let cached: Evt[] | null = null;

export function buildEvents(): Evt[] {
  if (cached) return cached;
  const E: Evt[] = [];
  // footsteps: one per foot plant while moving (phase crosses k/2)
  for (const a of ACTORS) {
    let prev = -1;
    for (let t = 0; t < DURATION; t += 1 / 120) {
      const ph = phaseAt(a, t);
      const room = t >= CUT_ROOM;
      const vis = a.vis ? a.vis.some(([x, y]) => t >= x && t <= y) : !room;
      const k = Math.floor(ph.phase * 2);
      if (prev < 0) prev = k;
      if (k !== prev) {
        prev = k;
        const cam = camAt(t); const x = posAt(a, t);
        const near = Math.abs(x - cam.x) < 900 / cam.z;
        if (vis && ph.moving && ph.v > 30 && near) E.push({ t, k: ph.gait === 'run' || ph.gait === 'panic' ? 'stepRun' : 'step', v: a.d.id.startsWith('extra') ? 0.45 : 1, p: a.d.pitch });
      }
    }
  }
  for (const [t, kind] of HITS) E.push({ t, k: kind === 'p' ? 'punch' : kind === 'k' ? 'kick' : 'heavy' });
  E.push({ t: 8.3, k: 'clatter', v: 0.7 }, { t: 7.45, k: 'gasp' }, { t: EVENTS.birdsT, k: 'flutter' }, { t: EVENTS.plateT, k: 'clatter' }, { t: 17.4, k: 'thud' }, { t: CUT_ROOM, k: 'slam' }, { t: 30.2, k: 'whoosh' }, { t: 30.5, k: 'whoosh' }, { t: 4.4, k: 'plate' }, { t: 36.2, k: 'gasp' }, { t: 41.65, k: 'gasp' }, { t: 55.4, k: 'laugh' }, { t: 9.0, k: 'gasp', v: 0.5 }, { t: 33.6, k: 'bead' });
  for (let t = 9.5; t < 18.2; t += 0.9) E.push({ t, k: 'bark', v: 0.5 });
  for (let t = 30.8; t < 33.4; t += 0.55) E.push({ t, k: 'bark', v: 0.6 });
  // voice babble: syllable blips aligned with the lip-sync track
  VOICE.forEach((l) => {
    const tr = buildTrack(l.text, l.t0, l.t1);
    tr.units.forEach((u, i) => { if (u.open > 0.22) E.push({ t: tr.starts[i], k: 'voice', d: tr.ends[i] - tr.starts[i], v: u.open, p: u.round > 0.5 ? 1 : u.wide > 1.2 ? 2 : 0, who: l.who, style: l.style }); });
  });
  // music: sections follow the story (warm groove -> frantic chase -> sneaky -> comic tail)
  const bpm = 118; const beat = 60 / bpm;
  const prog = [0, -3, -7, -5]; // C Am F G (semitones from C)
  for (let n = 0; n * beat < DURATION; n++) {
    const t = n * beat, bar = Math.floor(n / 4), root = prog[bar % 4], b = n % 4;
    if (t < 30) {
      if (b === 0 || b === 2) E.push({ t, k: 'm_bass', p: root - 24 });
      for (let h = 0; h < 2; h++) E.push({ t: t + h * beat / 2, k: 'm_hat', v: h ? 0.5 : 0.8 });
      [0, 4, 7, 12].forEach((iv, i) => E.push({ t: t + (i % 2) * beat / 2 + (i > 1 ? 0 : 0), k: 'm_pluck', p: root + iv + 12 + (i > 1 ? 12 : 0), v: i === 0 ? 1 : 0.6 }));
      if (t > 8.3 && t < 18) E.push({ t, k: 'm_kick' });
    } else if (t < 36) {
      E.push({ t, k: 'm_kick' }, { t: t + beat / 2, k: 'm_snare' });
      for (let h = 0; h < 4; h++) E.push({ t: t + h * beat / 4, k: 'm_hat', v: 0.7 });
      E.push({ t, k: 'm_bass', p: [-24, -22, -21, -22][b] }, { t: t + beat / 2, k: 'm_bass', p: [-24, -22, -21, -22][b] });
      [0, 3, 7, 10].forEach((iv, i) => E.push({ t: t + (i * beat) / 4, k: 'm_pluck', p: iv + 12 + (b % 2) * 2, v: 0.7 }));
    } else if (t < 50) {
      if (b % 2 === 0) E.push({ t, k: 'm_bass', p: [-26, -26, -23, -21][bar % 4] });
      E.push({ t: t + beat / 2, k: 'm_pluck', p: [-2, 0, 3, 0][b] + 12, v: 0.7 });
    } else if (t < 55.2) {
      if (b === 0) E.push({ t, k: 'm_bass', p: -29 });
      if (b === 2) E.push({ t, k: 'm_pluck', p: -5 + 12, v: 0.6 });
    } else if (t < 56.9) {
      E.push({ t, k: 'm_kick' }, { t, k: 'm_pluck', p: [0, 4, 7, 12][b] + 24, v: 1 });
    }
  }
  E.sort((a, b) => a.t - b.t);
  cached = E;
  return E;
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuf(ctx: BaseAudioContext) {
  let b = noiseCache.get(ctx);
  if (!b) { b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = b.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; } noiseCache.set(ctx, b); }
  return b;
}
function env(ctx: BaseAudioContext, g: GainNode, when: number, a: number, peak: number, dur: number) {
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(peak, when + a);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
}
function noise(ctx: BaseAudioContext, out: AudioNode, when: number, dur: number, vol: number, type: BiquadFilterType, f0: number, f1?: number, q = 1) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx); s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, when); if (f1) f.frequency.exponentialRampToValueAtTime(f1, when + dur); f.Q.value = q;
  const g = ctx.createGain(); env(ctx, g, when, 0.004, vol, dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(when, Math.random() * 0.5); s.stop(when + dur + 0.05);
}
function tone(ctx: BaseAudioContext, out: AudioNode, when: number, dur: number, vol: number, type: OscillatorType, f0: number, f1?: number, a = 0.004) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, when); if (f1) o.frequency.exponentialRampToValueAtTime(f1, when + dur);
  const g = ctx.createGain(); env(ctx, g, when, a, vol, dur); o.connect(g); g.connect(out); o.start(when); o.stop(when + dur + 0.05);
}
const hz = (semi: number) => 261.63 * Math.pow(2, semi / 12);

export function playEvt(ctx: BaseAudioContext, sfx: AudioNode, music: AudioNode, voice: AudioNode, e: Evt, w: number) {
  const v = e.v ?? 1;
  switch (e.k) {
    case 'step': noise(ctx, sfx, w, 0.07, 0.16 * v, 'lowpass', 700 * (e.p ?? 1)); tone(ctx, sfx, w, 0.08, 0.12 * v, 'sine', 120, 60); break;
    case 'stepRun': noise(ctx, sfx, w, 0.09, 0.3 * v, 'lowpass', 1000); tone(ctx, sfx, w, 0.1, 0.22 * v, 'sine', 140, 55); break;
    case 'punch': noise(ctx, sfx, w, 0.1, 0.55, 'bandpass', 1100, 400, 0.8); tone(ctx, sfx, w, 0.14, 0.6, 'sine', 190, 55); break;
    case 'kick': noise(ctx, sfx, w, 0.14, 0.6, 'bandpass', 700, 250); tone(ctx, sfx, w, 0.2, 0.65, 'sine', 150, 45); break;
    case 'heavy': noise(ctx, sfx, w, 0.22, 0.8, 'lowpass', 1800, 200); tone(ctx, sfx, w, 0.38, 0.9, 'sine', 120, 35); tone(ctx, sfx, w + 0.02, 0.12, 0.35, 'square', 300, 90); break;
    case 'thud': tone(ctx, sfx, w, 0.3, 0.8, 'sine', 90, 38); noise(ctx, sfx, w, 0.15, 0.35, 'lowpass', 500); break;
    case 'slam': noise(ctx, sfx, w, 0.3, 0.9, 'lowpass', 1400, 150); tone(ctx, sfx, w, 0.4, 0.9, 'sine', 80, 30); for (let i = 0; i < 4; i++) noise(ctx, sfx, w + 0.12 + i * 0.07, 0.04, 0.25 / (i + 1), 'highpass', 3000); break;
    case 'whoosh': noise(ctx, sfx, w, 0.45, 0.4, 'bandpass', 300, 2400, 1.2); break;
    case 'flutter': for (let i = 0; i < 14; i++) noise(ctx, sfx, w + i * 0.035 + Math.random() * 0.02, 0.03, 0.18, 'bandpass', 2800, undefined, 2); break;
    case 'bark': tone(ctx, sfx, w, 0.14, 0.3 * v, 'sawtooth', 420, 230); tone(ctx, sfx, w + 0.19, 0.12, 0.26 * v, 'sawtooth', 400, 210); break;
    case 'gasp': noise(ctx, sfx, w, 0.3, 0.3 * v, 'highpass', 4000, 900, 0.7); break;
    case 'clatter': for (let i = 0; i < 6; i++) tone(ctx, sfx, w + i * (0.12 - i * 0.012), 0.18, 0.2 * v * (1 - i * 0.14), 'triangle', 2400 + i * 300, 1900); break;
    case 'plate': tone(ctx, sfx, w, 0.2, 0.2, 'triangle', 2600, 2100); noise(ctx, sfx, w, 0.05, 0.1, 'highpass', 4000); break;
    case 'bead': for (let i = 0; i < 10; i++) tone(ctx, sfx, w + i * 0.04 + Math.random() * 0.02, 0.06, 0.1, 'triangle', 3000 + Math.random() * 1800, 2600); break;
    case 'laugh': for (let i = 0; i < 4; i++) { tone(ctx, voice, w + i * 0.2, 0.15, 0.22, 'sawtooth', 200 + (i % 2) * 40, 150); } break;
    case 'm_kick': tone(ctx, music, w, 0.2, 0.5, 'sine', 130, 42); break;
    case 'm_snare': noise(ctx, music, w, 0.12, 0.28, 'bandpass', 1800, undefined, 0.6); break;
    case 'm_hat': noise(ctx, music, w, 0.04, 0.1 * v, 'highpass', 7000); break;
    case 'm_bass': tone(ctx, music, w, 0.3, 0.38, 'triangle', hz(e.p ?? -24), hz(e.p ?? -24)); break;
    case 'm_pluck': tone(ctx, music, w, 0.28, 0.2 * v, 'triangle', hz(e.p ?? 0)); tone(ctx, music, w, 0.12, 0.08 * v, 'sine', hz((e.p ?? 0) + 12)); break;
    case 'voice': {
      const base = e.who === 'narr' ? 128 : e.who === 'cust' ? 148 : 104;
      const shout = e.style === 'shout' ? 1.3 : e.style === 'sob' ? 1.1 : 1;
      const f0 = base * shout * (0.92 + Math.random() * 0.2);
      const d = Math.max(0.05, Math.min(0.35, e.d ?? 0.12));
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, w); o.frequency.linearRampToValueAtTime(f0 * (e.style === 'shout' ? 0.9 : 1.04), w + d);
      const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5; f1.frequency.value = e.p === 1 ? 450 : e.p === 2 ? 320 : 750;
      const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 6; f2.frequency.value = e.p === 1 ? 900 : e.p === 2 ? 2300 : 1300;
      const g = ctx.createGain(); env(ctx, g, w, 0.015, 0.5 * (e.style === 'shout' ? 1.4 : e.style === 'calm' ? 0.7 : 1) * Math.min(1, (v) + 0.3), d);
      o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(voice); o.start(w); o.stop(w + d + 0.05);
      break;
    }
  }
}

export type VoiceMode = 'tts' | 'babble' | 'both' | 'mute';
export class AudioEngine {
  ctx: AudioContext | null = null;
  master!: GainNode; sfx!: GainNode; music!: GainNode; voice!: GainNode;
  dest: MediaStreamAudioDestinationNode | null = null;
  events: Evt[] = [];
  idx = 0; base = 0; timer: ReturnType<typeof setInterval> | null = null;
  mode: VoiceMode = 'both'; musicOn = true; spoken = new Set<number>();
  voices: SpeechSynthesisVoice[] = [];
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'interactive' });
    this.master = this.ctx.createGain(); this.master.gain.value = 0.9;
    this.sfx = this.ctx.createGain(); this.sfx.gain.value = 0.9;
    this.music = this.ctx.createGain(); this.music.gain.value = 0.35;
    this.voice = this.ctx.createGain(); this.voice.gain.value = 0.8;
    const comp = this.ctx.createDynamicsCompressor();
    this.sfx.connect(this.master); this.music.connect(this.master); this.voice.connect(this.master); this.master.connect(comp); comp.connect(this.ctx.destination);
    this.dest = this.ctx.createMediaStreamDestination(); comp.connect(this.dest);
    this.events = buildEvents();
    if ('speechSynthesis' in window) { const load = () => { this.voices = window.speechSynthesis.getVoices(); }; load(); window.speechSynthesis.onvoiceschanged = load; }
  }
  hasBangla() { return this.voices.some((v) => v.lang.toLowerCase().startsWith('bn')); }
  setMix(musicOn: boolean) { this.musicOn = musicOn; if (this.music) this.music.gain.value = musicOn ? 0.35 : 0; }
  play(t: number) {
    this.init(); const ctx = this.ctx!; if (ctx.state === 'suspended') ctx.resume();
    this.stop(); this.base = ctx.currentTime - t + 0.05;
    this.idx = this.events.findIndex((e) => e.t >= t - 0.001); if (this.idx < 0) this.idx = this.events.length;
    this.spoken.clear();
    this.timer = setInterval(() => this.pump(), 80); this.pump();
  }
  private pump() {
    const ctx = this.ctx!; const now = ctx.currentTime - this.base;
    while (this.idx < this.events.length && this.events[this.idx].t < now + 0.5) {
      const e = this.events[this.idx++];
      if (e.k === 'voice' && (this.mode === 'tts' || this.mode === 'mute')) continue;
      if (e.k.startsWith('m_') && !this.musicOn) continue;
      playEvt(ctx, this.sfx, this.music, this.voice, e, Math.max(ctx.currentTime, this.base + e.t));
    }
  }
  stop() {
    if (this.timer) clearInterval(this.timer); this.timer = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    if (this.ctx) { // cut every already-scheduled node by swapping the buses
      this.sfx.disconnect(); this.music.disconnect(); this.voice.disconnect();
      this.sfx = this.ctx.createGain(); this.sfx.gain.value = 0.9; this.music = this.ctx.createGain(); this.music.gain.value = this.musicOn ? 0.35 : 0; this.voice = this.ctx.createGain(); this.voice.gain.value = 0.8;
      this.sfx.connect(this.master); this.music.connect(this.master); this.voice.connect(this.master);
    }
  }
  /** browser TTS (Bangla if the OS has a voice); lines start on the timeline */
  ttsTick(t: number, censored: boolean) {
    if (!(this.mode === 'tts' || this.mode === 'both') || !('speechSynthesis' in window)) return;
    VOICE.forEach((l, i) => {
      if (this.spoken.has(i) || t < l.t0 || t > l.t0 + 0.5) return;
      this.spoken.add(i);
      const text = censored ? l.text.replace(/বাইনচোদ|গাঁড়|চুদে|চাটতেছে/g, ' বিপ ') : l.text;
      const u = new SpeechSynthesisUtterance(text);
      const bn = this.voices.filter((v) => v.lang.toLowerCase().startsWith('bn'));
      if (bn.length) u.voice = bn[(l.who === 'shop' && bn.length > 1) ? 1 : 0];
      u.lang = bn.length ? bn[0].lang : 'bn-BD';
      const syl = (text.match(/[\u0995-\u09B9\u0985-\u0994]/g) || []).length * 0.55;
      u.rate = Math.max(0.7, Math.min(1.7, (syl * 0.16) / (l.t1 - l.t0)));
      u.pitch = l.who === 'shop' ? 0.7 : l.who === 'cust' ? 1.1 : 0.95;
      if (l.style === 'shout') { u.pitch += 0.2; u.volume = 1; }
      window.speechSynthesis.speak(u);
    });
  }
}

/** frame-exact audio for offline export (voice = lip-synced babble, since browser TTS cannot be captured) */
export async function renderOfflineAudio(withMusic: boolean, withVoice: boolean): Promise<AudioBuffer> {
  const sr = 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(sr * (DURATION + 0.5)), sr);
  const master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
  const sfx = ctx.createGain(); sfx.gain.value = 0.9; const music = ctx.createGain(); music.gain.value = withMusic ? 0.35 : 0; const voice = ctx.createGain(); voice.gain.value = 0.8;
  sfx.connect(master); music.connect(master); voice.connect(master);
  for (const e of buildEvents()) { if (e.k === 'voice' && !withVoice) continue; if (e.k.startsWith('m_') && !withMusic) continue; playEvt(ctx, sfx, music, voice, e, e.t); }
  return ctx.startRendering();
}
