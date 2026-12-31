import { BEAT, BEEPS, CLIPS, T } from './plan';
import { hash } from './math';

export interface StepEvt { t: number; kind: 'soft' | 'hard' | 'run' }
export interface AudioPlan { steps: StepEvt[]; cues: Record<string, number> }

const SR = 44100;

export async function loadVoices(): Promise<Record<string, AudioBuffer>> {
  const AC = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  const tmp = new AC(1, 4410, SR);
  const out: Record<string, AudioBuffer> = {};
  await Promise.all(
    CLIPS.map(async (c) => {
      try {
        const r = await fetch(`/voice/${c.key}.wav`);
        const ab = await r.arrayBuffer();
        out[c.key] = await tmp.decodeAudioData(ab);
      } catch {
        /* falls back to pseudo-envelope; the mix then simply has no voice for this clip */
      }
    }),
  );
  return out;
}

export async function renderMix(voices: Record<string, AudioBuffer>, plan: AudioPlan): Promise<AudioBuffer> {
  const len = Math.ceil((T.END + 0.5) * SR);
  const ctx = new OfflineAudioContext(2, len, SR);
  const master = ctx.createGain(); master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.18;
  master.connect(comp); comp.connect(ctx.destination);
  const musicBus = ctx.createGain(); musicBus.connect(master);
  const sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
  const voiceBus = ctx.createGain(); voiceBus.gain.value = 1.2; voiceBus.connect(master);

  // shared noise buffer
  const nb = ctx.createBuffer(1, SR * 3, SR);
  { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = hash(i * 0.731) * 2 - 1; }
  // impulse for light reverb
  const ir = ctx.createBuffer(2, SR * 1.3, SR);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (hash(i * 0.37 + c * 91) * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  const reverb = ctx.createConvolver(); reverb.buffer = ir;
  const revGain = ctx.createGain(); revGain.gain.value = 0.22; reverb.connect(revGain); revGain.connect(master);

  const noise = (t0: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, g: number, dest: AudioNode, offset = 0) => {
    const s = ctx.createBufferSource(); s.buffer = nb;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const a = ctx.createGain();
    a.gain.setValueAtTime(0.0001, t0);
    a.gain.exponentialRampToValueAtTime(g, t0 + Math.min(0.01, dur * 0.2));
    a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(a); a.connect(dest);
    s.start(t0, offset % 2, dur + 0.05);
  };
  const tone = (t0: number, dur: number, type: OscillatorType, f0: number, f1: number, g: number, dest: AudioNode, atk = 0.005, filt?: number) => {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const a = ctx.createGain();
    a.gain.setValueAtTime(0.0001, t0);
    a.gain.linearRampToValueAtTime(g, t0 + atk);
    a.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let last: AudioNode = o;
    if (filt) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); last = f; }
    last.connect(a); a.connect(dest);
    o.start(t0); o.stop(t0 + dur + 0.05);
  };

  // ------------------------------------------------ rain bed (whole video, quieter after the twist)
  {
    const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.1, 0); g.gain.setValueAtTime(0.1, T.TWIST); g.gain.linearRampToValueAtTime(0.035, T.TWIST + 0.6);
    s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(sfxBus); s.start(0);
  }
  // ------------------------------------------------ sad piano + pad (hard cut at the twist)
  const chords = [
    { n: [110, 164.81, 220, 261.63, 329.63], mel: 659.25 },
    { n: [87.31, 130.81, 174.61, 220, 261.63], mel: 698.46 },
    { n: [130.81, 196, 261.63, 329.63, 392], mel: 783.99 },
    { n: [98, 146.83, 196, 246.94, 293.66], mel: 587.33 },
  ];
  const piano = (t0: number, f: number, g: number, dur = 2.2) => {
    for (const [mul, gg] of [[1, 1], [2, 0.32], [3, 0.1], [4.01, 0.05]] as [number, number][]) tone(t0, dur / mul ** 0.35, 'sine', f * mul, f * mul, g * gg, musicBus, 0.004, 5200);
    noise(t0, 0.05, 'bandpass', 1800, 1800, 1, g * 0.08, musicBus);
  };
  const eighth = 0.49;
  const barLen = eighth * 8;
  for (let bar = 0; bar * barLen < T.TWIST; bar++) {
    const ch = chords[bar % 4];
    const t0 = bar * barLen + 0.15;
    const pat = [0, 2, 3, 4, 3, 2, 3, 4];
    const vm = bar >= 5 ? 1.15 : 1;
    pat.forEach((idx, k) => { const tt = t0 + k * eighth; if (tt < T.TWIST) piano(tt, ch.n[idx], 0.11 * vm * (k === 0 ? 1.2 : 0.8)); });
    if (t0 < T.TWIST) piano(t0, ch.n[0] / 2, 0.14, 3.4);
    if (bar >= 1 && t0 + eighth * 3 < T.TWIST) piano(t0 + eighth * 3, ch.mel, 0.1, 2.6);
    // soft pad
    for (const idx of [0, 2, 4]) tone(t0, barLen * 0.95, 'triangle', ch.n[idx] * (idx === 0 ? 1 : 1), ch.n[idx], 0.028, musicBus, 0.9, 700);
  }
  // hard cut: everything on the music bus until now is silenced on the twist
  musicBus.gain.setValueAtTime(1, 0);
  musicBus.gain.setValueAtTime(1, T.TWIST - 0.004);
  musicBus.gain.linearRampToValueAtTime(0.0001, T.TWIST + 0.003);
  musicBus.gain.setValueAtTime(0.0001, T.PHONK - 0.02);
  musicBus.gain.setValueAtTime(1, T.PHONK - 0.01);
  // ducking under every voice line
  for (const c of CLIPS) {
    const duck = c.tone === 'sad' ? 0.55 : 0.5;
    musicBus.gain.setTargetAtTime(duck, Math.max(0.0, c.start - 0.05), 0.04);
    musicBus.gain.setTargetAtTime(1, c.start + c.dur + 0.05, 0.12);
  }
  // re-assert the cut after ducking automation (later events win)
  musicBus.gain.cancelScheduledValues(T.TWIST - 0.004);
  musicBus.gain.setValueAtTime(1, T.TWIST - 0.004);
  musicBus.gain.linearRampToValueAtTime(0.0001, T.TWIST + 0.003);
  musicBus.gain.setValueAtTime(1, T.PHONK - 0.01);
  for (const c of CLIPS) {
    if (c.start < T.PHONK - 0.5) continue;
    musicBus.gain.setTargetAtTime(0.5, c.start - 0.05, 0.04);
    musicBus.gain.setTargetAtTime(1, c.start + c.dur + 0.05, 0.12);
  }

  // ------------------------------------------------ thunder & atmosphere
  noise(T.LIGHTNING, 0.12, 'highpass', 1200, 1200, 0.7, 0.5, sfxBus);
  noise(T.LIGHTNING + 0.05, 2.6, 'lowpass', 220, 50, 0.8, 1.1, sfxBus, 0.3);
  tone(T.LIGHTNING + 0.05, 2.4, 'sine', 60, 34, 0.55, sfxBus, 0.05);
  noise(13.4, 1.6, 'lowpass', 160, 60, 0.8, 0.22, sfxBus, 1.1);
  // door creak when the gust pushes it ajar
  { const t0 = T.LIGHTNING + 0.25;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t0); o.frequency.linearRampToValueAtTime(260, t0 + 1.2); o.frequency.linearRampToValueAtTime(210, t0 + 1.5);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 6;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 17; const lg = ctx.createGain(); lg.gain.value = 0.03;
    const a = ctx.createGain(); a.gain.setValueAtTime(0.0001, t0); a.gain.linearRampToValueAtTime(0.07, t0 + 0.3); a.gain.linearRampToValueAtTime(0.0001, t0 + 1.5);
    lfo.connect(lg); lg.connect(a.gain); o.connect(bp); bp.connect(a); a.connect(sfxBus); o.start(t0); o.stop(t0 + 1.6); lfo.start(t0); lfo.stop(t0 + 1.6);
  }
  // clock ticks
  for (let s = 1; s < T.END; s++) noise(s, 0.025, 'highpass', s % 2 ? 2600 : 3400, 2600, 2, 0.06, sfxBus, s * 0.37);

  // ------------------------------------------------ the twist: record scratch
  {
    const t0 = T.TWIST;
    noise(t0, 0.3, 'bandpass', 3200, 350, 5, 0.9, sfxBus, 0.2);
    noise(t0 + 0.28, 0.24, 'bandpass', 380, 3000, 5, 0.9, sfxBus, 0.9);
    tone(t0, 0.28, 'sawtooth', 700, 120, 0.22, sfxBus, 0.004, 2400);
    tone(t0 + 0.28, 0.2, 'sawtooth', 130, 900, 0.18, sfxBus, 0.004, 2400);
    // startled cat yowl
    tone(t0 + 0.05, 0.5, 'sawtooth', 620, 980, 0.07, sfxBus, 0.04, 1800);
    noise(T.TWIST + 0.2, 0.35, 'bandpass', 300, 3200, 1.5, 0.35, sfxBus, 1.4); // whoosh punch-in
  }
  // shades drop: whoosh down + "ting" on landing
  noise(T.SHADES - 0.05, 0.28, 'bandpass', 2600, 500, 2, 0.12, sfxBus, 0.4);
  { const tl = T.SHADES + 0.2; tone(tl, 0.5, 'sine', 2600, 2600, 0.2, sfxBus); tone(tl, 0.35, 'sine', 3900, 3900, 0.09, sfxBus); noise(tl, 0.05, 'highpass', 4000, 4000, 1, 0.2, sfxBus, 0.3); tone(tl + 0.1, 0.2, 'sine', 2400, 2400, 0.06, sfxBus); }
  // cat landing thump
  tone(T.TWIST + 0.75, 0.16, 'sine', 120, 50, 0.3, sfxBus);

  // ------------------------------------------------ phonk (drift) from the drop
  {
    const p0 = T.PHONK;
    const sx = BEAT / 4;
    tone(p0, 1.2, 'sine', 90, 38, 0.95, musicBus, 0.003); // drop impact
    noise(p0, 0.4, 'lowpass', 1800, 200, 0.7, 0.5, musicBus, 0.5);
    const ws = ctx.createWaveShaper();
    const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(x * 3.2); }
    ws.curve = curve; ws.connect(musicBus);
    const bars = Math.ceil((T.END - p0) / (BEAT * 4));
    const bassF = [43.65, 43.65, 51.91, 38.89];
    const bassStep = [0, 6, 10, 13];
    const bassLen = [5, 3, 3, 3];
    const cb = [587.33, 587.33, 698.46, 659.25, 587.33];
    const cbStep = [0, 3, 6, 10, 12];
    for (let b = 0; b < bars; b++) {
      const bt = p0 + b * BEAT * 4;
      const alt = b % 2 === 1;
      const kicks = alt ? [0, 6, 10, 14] : [0, 6, 10];
      for (const k of kicks) { const t = bt + k * sx; if (t < T.END) { tone(t, 0.22, 'sine', 170, 42, 0.95, musicBus, 0.002); noise(t, 0.015, 'highpass', 3000, 3000, 1, 0.12, musicBus); } }
      for (const s of [4, 12]) { const t = bt + s * sx; if (t < T.END) { noise(t, 0.2, 'bandpass', 1900, 1500, 0.9, 0.55, musicBus); tone(t, 0.12, 'triangle', 220, 160, 0.25, musicBus); } }
      for (let s = 0; s < 16; s++) {
        const t = bt + s * sx; if (t >= T.END) break;
        noise(t, 0.04, 'highpass', 8500, 8500, 1, s % 4 === 2 ? 0.16 : 0.08, musicBus, s * 0.21);
        if (s >= 14 && alt) noise(t + sx / 2, 0.03, 'highpass', 9000, 9000, 1, 0.1, musicBus, s);
      }
      bassStep.forEach((st, i) => {
        const t = bt + st * sx; if (t >= T.END) return;
        const o = ctx.createOscillator(); o.type = 'sine';
        const f = bassF[(i + (alt && i === 3 ? -1 : 0) + 4) % 4];
        o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
        const a = ctx.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(0.7, t + 0.01); a.gain.setValueAtTime(0.7, t + bassLen[i] * sx - 0.04); a.gain.exponentialRampToValueAtTime(0.0001, t + bassLen[i] * sx);
        o.connect(a); a.connect(ws); o.start(t); o.stop(t + bassLen[i] * sx + 0.05);
      });
      cbStep.forEach((st, i) => {
        const t = bt + st * sx; if (t >= T.END) return;
        const f = cb[i] * (alt && i === 4 ? 1.19 : 1);
        for (const m of [1, 1.5]) {
          const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f * m;
          const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 1.4; bp.Q.value = 2.6;
          const a = ctx.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(0.1, t + 0.003); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
          o.connect(bp); bp.connect(a); a.connect(musicBus); o.start(t); o.stop(t + 0.2);
        }
      });
      // eerie detuned lead pad
      if (!alt) for (const f of [349.23, 415.3, 523.25]) {
        for (const dt of [-6, 6]) {
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt;
          const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
          const a = ctx.createGain(); const t = bt; a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(0.018, t + 0.3); a.gain.linearRampToValueAtTime(0.0001, t + BEAT * 8);
          o.connect(lp); lp.connect(a); a.connect(musicBus); o.start(t); o.stop(t + BEAT * 8 + 0.1);
        }
      }
    }
  }

  // ------------------------------------------------ voices
  for (const c of CLIPS) {
    const buf = voices[c.key];
    if (!buf) continue;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = c.tone === 'sad' ? 90 : 70;
    const g = ctx.createGain();
    if (c.tone === 'sad') {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6800;
      g.gain.value = 0.95;
      s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(voiceBus);
      const w = ctx.createGain(); w.gain.value = 0.55; g.connect(w); w.connect(reverb);
    } else {
      const ls = ctx.createBiquadFilter(); ls.type = 'lowshelf'; ls.frequency.value = 190; ls.gain.value = 5;
      const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 3200; pk.gain.value = 3.5; pk.Q.value = 1;
      const ws = ctx.createWaveShaper(); const cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = (i / 511) * 2 - 1; cv[i] = Math.tanh(x * 1.8) / Math.tanh(1.8); } ws.curve = cv;
      g.gain.value = 1.0;
      s.connect(hp); hp.connect(ls); ls.connect(pk); pk.connect(ws); ws.connect(g); g.connect(voiceBus);
      const d = ctx.createDelay(0.3); d.delayTime.value = 0.085; const dg = ctx.createGain(); dg.gain.value = 0.14; g.connect(d); d.connect(dg); dg.connect(voiceBus);
    }
    s.start(c.start);
  }
  // censor beeps
  for (const b of BEEPS) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 1000;
    const a = ctx.createGain(); a.gain.setValueAtTime(0.0001, b.t); a.gain.linearRampToValueAtTime(0.12, b.t + 0.01); a.gain.linearRampToValueAtTime(0.12, b.t + b.dur - 0.02); a.gain.linearRampToValueAtTime(0.0001, b.t + b.dur);
    o.connect(a); a.connect(voiceBus); o.start(b.t); o.stop(b.t + b.dur + 0.02);
  }

  // ------------------------------------------------ story SFX from the animation bake
  for (const s of plan.steps) {
    const g = s.kind === 'run' ? 0.5 : s.kind === 'hard' ? 0.34 : 0.2;
    noise(s.t, 0.07, 'lowpass', s.kind === 'run' ? 900 : 650, 220, 0.8, g, sfxBus, s.t * 3.1);
    tone(s.t, 0.09, 'sine', s.kind === 'run' ? 110 : 85, 48, g * 0.9, sfxBus, 0.002);
  }
  const C = plan.cues;
  for (let i = 0; i < 70; i++) { // pen scribble
    const t = C.WRITE0 + (i / 70) * (C.WRITE1 - C.WRITE0) + hash(i) * 0.03;
    noise(t, 0.05 + hash(i + 9) * 0.04, 'bandpass', 3800 + hash(i + 3) * 1500, 3200, 2, 0.05, sfxBus, i * 0.4);
  }
  for (const f of [C.FOLD1, C.FOLD2, C.FOLD3, C.FOLD4]) noise(f, 0.2, 'bandpass', 2800, 1400, 1.2, 0.2, sfxBus, f * 7);
  noise(C.PICK_PAPER, 0.18, 'bandpass', 3200, 1800, 1.2, 0.18, sfxBus, 2);
  tone(C.CUP_PICK, 0.08, 'sine', 700, 600, 0.12, sfxBus); noise(C.CUP_PICK, 0.05, 'highpass', 4000, 4000, 1, 0.1, sfxBus, 5);
  { const t0 = C.SIP; noise(t0, 0.55, 'bandpass', 600, 1300, 3, 0.16, sfxBus, 3); noise(t0 + 0.3, 0.3, 'bandpass', 1300, 700, 3, 0.1, sfxBus, 4); tone(t0 + 0.7, 0.18, 'sine', 180, 120, 0.1, sfxBus); }
  tone(C.CUP_DOWN, 0.09, 'sine', 520, 380, 0.16, sfxBus); noise(C.CUP_DOWN, 0.04, 'highpass', 3500, 3500, 1, 0.12, sfxBus, 6);
  noise(C.SHRUG, 0.3, 'bandpass', 500, 900, 1, 0.1, sfxBus, 8);
  noise(C.POINT, 0.22, 'bandpass', 500, 2400, 1.5, 0.16, sfxBus, 9);
  noise(C.TEXT, 0.1, 'bandpass', 2400, 2400, 2, 0.1, sfxBus, 1); tone(C.TEXT, 0.3, 'sine', 1320, 1760, 0.12, sfxBus, 0.005);
  // door slam + frame rattle
  { const t0 = T.SLAM; noise(t0, 0.35, 'lowpass', 900, 90, 0.8, 1.0, sfxBus, 0.7); tone(t0, 0.5, 'sine', 90, 36, 0.9, sfxBus, 0.002); noise(t0 + 0.05, 0.25, 'bandpass', 1800, 900, 3, 0.35, sfxBus, 4);
    for (let i = 0; i < 6; i++) tone(t0 + 0.12 + i * 0.07, 0.08, 'triangle', 900 + hash(i) * 600, 700, 0.07, sfxBus); }
  // wipe of tears with the sleeve
  noise(T.TWIST + 0.45, 0.18, 'bandpass', 900, 1700, 1, 0.12, sfxBus, 6);

  return ctx.startRendering();
}
