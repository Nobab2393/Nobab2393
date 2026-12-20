import type { Line, MouthDriver, Project } from '../engine/types';

const CHAR_SEC = 0.072; // rough seconds per Bangla character at rate 1.0 (self-calibrates while playing)

interface Info {
  status: 'pending' | 'speaking' | 'done' | 'failed';
  startT: number;
  spokenAt: number;
  estDur: number;
}

const VOICE: Record<string, { pitch: number; rate: number }> = {
  narrator: { pitch: 0.75, rate: 0 },
  tyrant: { pitch: 0.55, rate: -0.1 },
  kai: { pitch: 1.35, rate: 0 },
  orren: { pitch: 0.95, rate: 0.05 },
  mentor: { pitch: 0.85, rate: 0 },
  arin: { pitch: 0.8, rate: 0 },
  nia: { pitch: 1.6, rate: 0 },
  kaiTeen: { pitch: 1.3, rate: 0 },
};

/** Speaks the script lines with the browser's Bangla voice and tells the lip-sync when each voice really starts/ends. */
export class VoiceDirector {
  enabled = true;
  hasVoice = false;
  voiceName = '';
  unsupported = typeof window === 'undefined' || !('speechSynthesis' in window);
  private voice: SpeechSynthesisVoice | null = null;
  private info = new Map<string, Info>();
  private secPerChar = CHAR_SEC;
  private nowT = 0;
  private spoken = new Set<string>();

  constructor() {
    if (this.unsupported) return;
    const pick = () => {
      const vs = window.speechSynthesis.getVoices();
      this.voice =
        vs.find((v) => /^bn/i.test(v.lang) && /bd/i.test(v.lang)) ??
        vs.find((v) => /^bn/i.test(v.lang)) ??
        vs.find((v) => /bengali|bangla/i.test(v.name)) ??
        null;
      this.hasVoice = !!this.voice;
      this.voiceName = this.voice ? `${this.voice.name} (${this.voice.lang})` : '';
    };
    pick();
    window.speechSynthesis.addEventListener?.('voiceschanged', pick);
  }

  get live() { return this.enabled && this.hasVoice && !this.unsupported; }

  reset() {
    if (!this.unsupported) window.speechSynthesis.cancel();
    this.info.clear();
    this.spoken.clear();
  }

  /** call every frame while playing */
  tick(p: Project, t: number, prevT: number) {
    this.nowT = t;
    if (!this.live) return;
    for (const l of p.lines) {
      if (l.t0 > prevT - 0.0001 && l.t0 <= t && !this.spoken.has(l.id) && t - l.t0 < 0.6) this.speak(l, t);
    }
    // voice never started -> lips/subtitles follow the timeline window instead
    this.info.forEach((i) => {
      if (i.status === 'pending' && t - i.spokenAt > 1.2) i.status = 'failed';
    });
  }

  private speak(l: Line, t: number) {
    this.spoken.add(l.id);
    window.speechSynthesis.cancel();
    const clean = l.text.replace(/\*/g, '').replace(/[()]/g, '');
    const chars = Array.from(clean).length;
    const dur = l.t1 - l.t0;
    const natural = chars * this.secPerChar;
    const prof = VOICE[l.who] ?? VOICE.narrator;
    const u = new SpeechSynthesisUtterance(clean);
    u.voice = this.voice;
    u.lang = this.voice?.lang ?? 'bn-BD';
    u.rate = Math.min(2.4, Math.max(0.7, Math.min(2.1, Math.max(0.85, natural / dur)) + prof.rate));
    u.pitch = prof.pitch;
    u.volume = 1;
    const info: Info = { status: 'pending', startT: t, spokenAt: t, estDur: Math.max(0.6, natural / u.rate) };
    this.info.set(l.id, info);
    u.onstart = () => { info.status = 'speaking'; info.startT = this.nowT; };
    u.onend = () => {
      const real = this.nowT - info.startT;
      if (info.status === 'speaking' && real > 0.4) {
        const spc = (real * u.rate) / Math.max(1, chars);
        this.secPerChar = this.secPerChar * 0.5 + spc * 0.5;
      }
      info.status = 'done';
    };
    u.onerror = () => { if (info.status !== 'speaking') info.status = 'failed'; else info.status = 'done'; };
    window.speechSynthesis.speak(u);
  }

  /** 0..1 progress through the spoken line, or null while silent (mouth rests) */
  driver(): MouthDriver {
    return (line, t) => {
      if (this.live) {
        const i = this.info.get(line.id);
        if (i && i.status === 'speaking') {
          const u = (t - i.startT) / i.estDur;
          return u >= 1 ? 0.05 + ((u - 1) % 0.9) : Math.max(0, u);
        }
        if (!i || i.status !== 'failed') return null;
      }
      const a = line.t0 + 0.06;
      const b = line.t1 - 0.12;
      if (t < a || t > b) return null;
      return (t - a) / (b - a);
    };
  }

  stop() {
    if (!this.unsupported) window.speechSynthesis.cancel();
  }
}
