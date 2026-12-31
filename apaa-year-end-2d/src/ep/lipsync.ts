import { CLIPS, Clip } from './plan';
import { clamp } from './math';

export type Shape = 'A' | 'O' | 'E' | 'S';
export interface Syl { shape: Shape; labial: boolean; pause?: boolean }

const IND: Record<string, Shape> = { 'অ': 'S', 'আ': 'A', 'ই': 'E', 'ঈ': 'E', 'উ': 'O', 'ঊ': 'O', 'ঋ': 'E', 'এ': 'E', 'ঐ': 'E', 'ও': 'O', 'ঔ': 'O' };
const SIGN: Record<string, Shape> = { 'া': 'A', 'ি': 'E', 'ী': 'E', 'ু': 'O', 'ূ': 'O', 'ৃ': 'E', 'ে': 'E', 'ৈ': 'E', 'ো': 'O', 'ৌ': 'O' };
const LABIAL = new Set(['প', 'ফ', 'ব', 'ভ', 'ম']);
const isCons = (c: string) => c >= 'ক' && c <= 'হ' || c === 'ড়' || c === 'ঢ়' || c === 'য়';
const VIRAMA = '্';

/** Bangla text → syllable-level mouth shapes (vowel shape + labial closure on M/B/P/Bh) */
export function textToSyllables(text: string): Syl[] {
  const out: Syl[] = [];
  const cs = [...text];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (IND[c]) { out.push({ shape: IND[c], labial: false }); continue; }
    if (isCons(c)) {
      let labial = LABIAL.has(c);
      let j = i;
      while (cs[j + 1] === VIRAMA && isCons(cs[j + 2] || '')) { j += 2; labial = labial || LABIAL.has(cs[j]); }
      const nx = cs[j + 1];
      if (nx === VIRAMA) { i = j + 1; continue; }
      if (nx && SIGN[nx]) { out.push({ shape: SIGN[nx], labial }); i = j + 1; continue; }
      // word-final consonants are lightly voiced in Bangla
      const wordEnd = !nx || nx === ' ' || nx === ',' || nx === '.' || nx === '।';
      out.push({ shape: wordEnd ? 'S' : 'S', labial });
      i = j;
      continue;
    }
  }
  return out;
}

export interface ClipLip {
  clip: Clip;
  syl: Syl[];
  env: Float32Array; // 100 Hz smoothed amplitude (0..1)
  cum: Float32Array; // cumulative active time (s) at 100 Hz
  total: number;
  fromAudio: boolean;
}
const HZ = 100;

function build(clip: Clip, env: Float32Array, fromAudio: boolean): ClipLip {
  const cum = new Float32Array(env.length + 1);
  for (let i = 0; i < env.length; i++) cum[i + 1] = cum[i] + (env[i] > 0.12 ? 1 / HZ : 0);
  return { clip, syl: textToSyllables(clip.text), env, cum, total: cum[env.length] || 1, fromAudio };
}
/** pseudo envelope used until / unless the real audio is analysed */
function fallbackEnv(clip: Clip): Float32Array {
  const n = Math.floor(clip.dur * HZ);
  const e = new Float32Array(n);
  const rate = 5.2;
  for (let i = 0; i < n; i++) {
    const t = i / HZ;
    const v = 0.5 + 0.5 * Math.sin(t * rate * Math.PI * 2);
    e[i] = 0.25 + 0.6 * v * (0.6 + 0.4 * Math.sin(t * 1.7));
  }
  return e;
}
export function analyseBuffer(buf: AudioBuffer): Float32Array {
  const ch = buf.getChannelData(0);
  const hop = Math.floor(buf.sampleRate / HZ);
  const n = Math.floor(ch.length / hop);
  const raw = new Float32Array(n);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < hop; j++) s += ch[i * hop + j] ** 2;
    raw[i] = Math.sqrt(s / hop);
    peak = Math.max(peak, raw[i]);
  }
  const out = new Float32Array(n);
  let y = 0;
  for (let i = 0; i < n; i++) {
    const x = raw[i] / (peak || 1);
    y += (x - y) * (x > y ? 0.55 : 0.22); // fast attack, softer release (jaw inertia)
    out[i] = y;
  }
  return out;
}

export class LipSync {
  clips: ClipLip[];
  constructor() {
    this.clips = CLIPS.map((c) => build(c, fallbackEnv(c), false));
  }
  setAudio(key: string, buf: AudioBuffer) {
    const i = this.clips.findIndex((c) => c.clip.key === key);
    if (i >= 0) this.clips[i] = build(this.clips[i].clip, analyseBuffer(buf), true);
  }
  /** mouth state at global time t */
  at(t: number): { speaking: boolean; open: number; wide: number; emph: number; tone: 'sad' | 'savage' | null; progress: number; clip: Clip | null } {
    for (const cl of this.clips) {
      const lt = t - cl.clip.start;
      if (lt < -0.02 || lt > cl.clip.dur + 0.15) continue;
      const idx = clamp(Math.floor(lt * HZ), 0, cl.env.length - 1);
      const e = cl.env[idx] ?? 0;
      const e2 = cl.env[clamp(idx - 8, 0, cl.env.length - 1)] ?? 0;
      const emph = clamp((e - e2) * 3);
      if (lt < 0 || lt > cl.clip.dur || e < 0.1) return { speaking: lt >= 0 && lt <= cl.clip.dur, open: 0, wide: 0, emph: 0, tone: cl.clip.tone, progress: clamp(lt / cl.clip.dur), clip: cl.clip };
      const u = clamp(cl.cum[idx] / cl.total) * cl.syl.length;
      const si = Math.min(cl.syl.length - 1, Math.floor(u));
      const fr = u - si;
      const s = cl.syl[si] || { shape: 'S', labial: false };
      let open = 0.4, wide = 0;
      if (s.shape === 'A') { open = 0.95; wide = 0.12; }
      else if (s.shape === 'O') { open = 0.55; wide = -0.9; }
      else if (s.shape === 'E') { open = 0.34; wide = 0.85; }
      else { open = 0.42; wide = -0.1; }
      const loud = 0.45 + 0.55 * clamp(e * 1.5);
      open *= loud;
      if (s.labial) open *= clamp((fr - 0.28) / 0.3); // lips close on M / B / P / Bh
      return { speaking: true, open, wide, emph, tone: cl.clip.tone, progress: clamp(lt / cl.clip.dur), clip: cl.clip };
    }
    return { speaking: false, open: 0, wide: 0, emph: 0, tone: null, progress: 0, clip: null };
  }
  /** voice envelope at global time (for beats, gestures) */
  env(t: number): number {
    for (const cl of this.clips) {
      const lt = t - cl.clip.start;
      if (lt < 0 || lt > cl.clip.dur) continue;
      return cl.env[clamp(Math.floor(lt * HZ), 0, cl.env.length - 1)] ?? 0;
    }
    return 0;
  }
}
