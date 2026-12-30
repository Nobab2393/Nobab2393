// Voice timeline + Bangla lip sync (text phonemes -> visemes, aligned to real TTS word timings + loudness envelope).
import raw from "./voice-data.json";
import { clamp, lerp, smooth } from "./util";

export interface VoiceLine {
  id: string;
  role: "me" | "doc" | "friend";
  sub: string;
  dur: number;
  words: { t: number; d: number; w: string }[];
  env: number[];
}
export interface Mouth {
  open: number;
  wide: number;
  round: number;
  close: number;
}

const DATA = raw as unknown as VoiceLine[];

type V = "A" | "E" | "I" | "O" | "U";
const VOW_IND: Record<string, V> = { "অ": "O", "আ": "A", "ই": "I", "ঈ": "I", "উ": "U", "ঊ": "U", "ঋ": "I", "এ": "E", "ঐ": "E", "ও": "O", "ঔ": "O" };
const VOW_SIGN: Record<string, V> = { "া": "A", "ি": "I", "ী": "I", "ু": "U", "ূ": "U", "ৃ": "I", "ে": "E", "ৈ": "E", "ো": "O", "ৌ": "O" };
const LABIAL = new Set(["প", "ফ", "ব", "ভ", "ম"]);
const VF: Record<V, [number, number, number]> = {
  A: [1.0, 0.25, 0],
  E: [0.62, 0.85, 0],
  I: [0.36, 1.0, 0],
  O: [0.78, 0, 0.6],
  U: [0.46, 0, 1.0],
};
const isCons = (ch: string) => {
  const c = ch.codePointAt(0) || 0;
  return (c >= 0x0995 && c <= 0x09b9) || (c >= 0x09dc && c <= 0x09df);
};

interface Syl {
  v: V;
  lab: boolean;
}
function syllables(word: string): Syl[] {
  const chars = [...word];
  const out: Syl[] = [];
  let cluster: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (VOW_IND[ch]) {
      out.push({ v: VOW_IND[ch], lab: false });
      cluster = [];
      continue;
    }
    if (!isCons(ch)) continue;
    if (chars[i + 1] === "্") {
      cluster.push(ch);
      i++;
      continue;
    }
    cluster.push(ch);
    const lab = LABIAL.has(cluster[0]);
    const sign = VOW_SIGN[chars[i + 1]];
    if (sign) {
      out.push({ v: sign, lab });
      i++;
    } else {
      const rest = chars.slice(i + 1).filter((c) => isCons(c) || VOW_IND[c] || VOW_SIGN[c]);
      const final = rest.length === 0;
      if (!final || out.length === 0) out.push({ v: "O", lab });
    }
    cluster = [];
  }
  return out;
}

const SR = 100;
interface Track {
  n: number;
  open: Float32Array;
  wide: Float32Array;
  round: Float32Array;
  close: Float32Array;
  speech: Float32Array;
}
const tracks: Record<string, Track> = {};

function build(line: VoiceLine): Track {
  const n = line.env.length + 2;
  const env = new Float32Array(n);
  for (let i = 0; i < line.env.length; i++) env[i + 1] = line.env[i];
  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) sm[i] = (env[Math.max(0, i - 1)] + env[i] * 2 + env[Math.min(n - 1, i + 1)]) / 4;

  // events (syllable nuclei)
  interface Ev {
    t: number;
    v: V;
    lab: boolean;
  }
  const events: Ev[] = [];
  for (const w of line.words) {
    const syl = syllables(w.w);
    if (!syl.length) continue;
    const a = Math.max(0, Math.floor((w.t - 0.03) * SR));
    const b = Math.min(n - 2, Math.ceil((w.t + w.d + 0.03) * SR));
    const peaks: number[] = [];
    for (let i = a + 1; i < b; i++) {
      if (sm[i] > 0.1 && sm[i] >= sm[i - 1] && sm[i] > sm[i + 1]) {
        const last = peaks[peaks.length - 1];
        if (last !== undefined && i - last < 7) {
          if (sm[i] > sm[last]) peaks[peaks.length - 1] = i;
        } else peaks.push(i);
      }
    }
    let sel = peaks;
    if (peaks.length > syl.length) sel = [...peaks].sort((p, q) => sm[q] - sm[p]).slice(0, syl.length).sort((p, q) => p - q);
    if (sel.length === 0) {
      for (let k = 0; k < syl.length; k++) {
        const tt = w.t + ((k + 0.5) / syl.length) * w.d;
        events.push({ t: tt, v: syl[k].v, lab: syl[k].lab });
      }
    } else {
      for (let k = 0; k < sel.length; k++) {
        const s = syl[Math.min(syl.length - 1, Math.floor((k * syl.length) / sel.length))];
        events.push({ t: sel[k] / SR, v: s.v, lab: s.lab });
      }
    }
  }
  events.sort((p, q) => p.t - q.t);

  const tr: Track = {
    n,
    open: new Float32Array(n),
    wide: new Float32Array(n),
    round: new Float32Array(n),
    close: new Float32Array(n),
    speech: new Float32Array(n),
  };
  let ei = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    while (ei + 1 < events.length && events[ei + 1].t <= t) ei++;
    let f0: [number, number, number] = [0.6, 0.3, 0.2];
    if (events.length) {
      const e0 = events[Math.min(ei, events.length - 1)];
      const e1 = events[Math.min(ei + 1, events.length - 1)];
      f0 = VF[e0.v];
      if (e1 !== e0 && t >= e0.t) {
        const u = smooth((t - e0.t) / Math.max(0.05, e1.t - e0.t));
        const f1 = VF[e1.v];
        f0 = [lerp(f0[0], f1[0], u), lerp(f0[1], f1[1], u), lerp(f0[2], f1[2], u)];
      }
    }
    const g = Math.pow(clamp((sm[i] - 0.035) / 0.42), 0.7);
    tr.speech[i] = clamp(sm[i] * 6);
    tr.open[i] = g * f0[0];
    tr.wide[i] = g * f0[1];
    tr.round[i] = g * f0[2];
  }
  // labial closures (M B P): lips press shut at the consonant before the vowel
  for (const e of events) {
    if (!e.lab) continue;
    const c = Math.round((e.t - 0.045) * SR);
    for (let k = -4; k <= 4; k++) {
      const i = c + k;
      if (i < 0 || i >= n) continue;
      const w = 1 - Math.abs(k) / 5;
      tr.close[i] = Math.max(tr.close[i], w);
    }
  }
  return tr;
}

export function lipAt(id: string, t: number): Mouth & { speech: number } {
  const line = DATA.find((d) => d.id === id);
  if (!line) return { open: 0, wide: 0, round: 0, close: 0, speech: 0 };
  let tr = tracks[id];
  if (!tr) tr = tracks[id] = build(line);
  const x = t * SR + 1;
  if (x < 0 || x >= tr.n - 1) return { open: 0, wide: 0, round: 0, close: 0, speech: 0 };
  const i = Math.floor(x);
  const f = x - i;
  const g = (a: Float32Array) => a[i] * (1 - f) + a[i + 1] * f;
  const close = g(tr.close);
  return { open: g(tr.open) * (1 - close * 0.95), wide: g(tr.wide), round: g(tr.round) * (1 - close * 0.6), close, speech: g(tr.speech) };
}

// ---------------- schedule ----------------
export const ORDER: [string, number][] = [
  ["hook1", 2.45],
  ["hook2", 0.3],
  ["hook3", 1.0],
  ["hook4", 0.1],
  ["esc1", 0.5],
  ["esc2", 0.1],
  ["esc3", 0.55],
  ["esc4", 0.1],
  ["esc5", 0.08],
  ["tw1", 0.55],
  ["tw2", 0.1],
  ["tw3", 0.12],
  ["pl1", 0.5],
  ["pl2", 0.08],
  ["pl3", 0.28],
  ["pl4", 0.06],
  ["pl5", 0.22],
  ["pl6", 0.06],
  ["pl7", 1.35],
  ["pl8", 0.45],
  ["pl9", 0.08],
];
export const S: Record<string, number> = {};
export const E: Record<string, number> = {};
export const L: Record<string, VoiceLine> = {};
let cursor = 0;
for (const [id, gap] of ORDER) {
  const line = DATA.find((d) => d.id === id)!;
  L[id] = line;
  S[id] = cursor + gap;
  E[id] = S[id] + line.dur;
  cursor = E[id];
}
export const SPEECH_END = cursor;
export const DURATION = cursor + 4.0;
export const FPS = 60;

export function activeLine(t: number): VoiceLine | null {
  for (const [id] of ORDER) if (t >= S[id] - 0.02 && t <= E[id] + 0.04) return L[id];
  return null;
}
export function lastLine(t: number): VoiceLine | null {
  let r: VoiceLine | null = null;
  for (const [id] of ORDER) if (t >= S[id] - 0.02) r = L[id];
  return r;
}
// mouth of whoever is speaking at t (voice track timing)
export function mouthNow(t: number): (Mouth & { speech: number; role: string; id: string }) | null {
  const l = activeLine(t);
  if (!l) return null;
  const m = lipAt(l.id, t - S[l.id]);
  return { ...m, role: l.role, id: l.id };
}
