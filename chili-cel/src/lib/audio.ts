// Small WebAudio sound-effect engine + speech-synthesis narrator helper.

import type { SfxKind } from '../timeline';

let ctx: AudioContext | null = null;

export function unlockAudio() {
  if (typeof window === 'undefined') return;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

function tone(f0: number, f1: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
  if (!ctx) return;
  const c = ctx;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export function playSfx(kind: SfxKind, freq?: number) {
  if (!ctx) return;
  switch (kind) {
    case 'drone':
      tone(55, 52, 3.8, 'sine', 0.16);
      break;
    case 'kick':
      tone(120, 40, 0.22, 'sine', 0.9);
      break;
    case 'heart':
      tone(85, 45, 0.16, 'sine', 0.9);
      tone(85, 45, 0.14, 'sine', 0.6, 0.2);
      break;
    case 'note':
      tone(freq ?? 440, freq ?? 440, 0.7, 'triangle', 0.22);
      break;
    case 'whoosh':
      tone(900, 200, 0.4, 'triangle', 0.12);
      break;
    case 'boing':
      tone(180, 900, 0.22, 'square', 0.1);
      tone(900, 140, 0.45, 'square', 0.1, 0.22);
      break;
    case 'thud':
      tone(110, 30, 0.45, 'sine', 0.9);
      break;
  }
}

export function speak(text: string, rate = 1) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const clean = text.replace(/\p{Extended_Pictographic}/gu, '').trim();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'bn-BD';
  u.rate = rate;
  u.pitch = 0.95;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith('bn'));
  if (voice) u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function stopSpeech() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
}
