import type { Shape } from "./rig";

export interface LipTrack { fps: number; open: Float32Array; shape: Shape[]; start: number; end: number }

const IND: Record<string, Shape> = { "অ": "sm", "আ": "aa", "ই": "ee", "ঈ": "ee", "উ": "oo", "ঊ": "oo", "ঋ": "ee", "এ": "ee", "ঐ": "ee", "ও": "oo", "ঔ": "oo" };
const SIGN: Record<string, Shape> = { "া": "aa", "ি": "ee", "ী": "ee", "ু": "oo", "ূ": "oo", "ৃ": "ee", "ে": "ee", "ৈ": "ee", "ো": "oo", "ৌ": "oo" };
const isCons = (c: string) => { const n = c.charCodeAt(0); return (n >= 0x0995 && n <= 0x09b9) || n === 0x09ce || (n >= 0x09dc && n <= 0x09df); };

// Bangla text → ordered vowel mouth shapes (one per syllable)
export function visemesFromText(text: string): Shape[] {
  const out: Shape[] = [];
  const ch = Array.from(text);
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i], n = ch[i + 1] ?? " ";
    if (IND[c]) out.push(IND[c]);
    else if (isCons(c)) {
      if (n === "্") continue;
      if (SIGN[n]) { out.push(SIGN[n]); i++; }
      else {
        const last = !isCons(n) && !SIGN[n] && n !== "ঁ" ? (/[\s\u0964,.!?—…-]/.test(n)) : false;
        if (!last) out.push("sm");
      }
    }
  }
  return out.length ? out : ["aa"];
}

export function analyze(buf: AudioBuffer, text: string, fps = 24): LipTrack {
  const data = buf.getChannelData(0);
  const sr = buf.sampleRate;
  const hop = Math.floor(sr / fps);
  const n = Math.ceil(data.length / hop);
  const env = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0; const a = i * hop, b = Math.min(data.length, a + hop * 1.3);
    for (let j = a; j < b; j++) s += data[j] * data[j];
    env[i] = Math.sqrt(s / Math.max(1, b - a));
  }
  const sorted = Array.from(env).sort((a, b) => a - b);
  const ref = sorted[Math.floor(sorted.length * 0.93)] || 0.1;
  for (let i = 0; i < n; i++) env[i] = Math.min(1, env[i] / ref);
  const sm = new Float32Array(n);
  for (let i = 0; i < n; i++) sm[i] = (env[Math.max(0, i - 1)] + env[i] * 2 + env[Math.min(n - 1, i + 1)]) / 4;
  let first = 0, last = n - 1;
  while (first < n && sm[first] < 0.12) first++;
  while (last > 0 && sm[last] < 0.12) last--;
  // syllable peaks
  const peaks: number[] = [];
  for (let i = first + 1; i < last; i++) if (sm[i] >= sm[i - 1] && sm[i] > sm[i + 1] && sm[i] > 0.25 && (!peaks.length || i - peaks[peaks.length - 1] >= 2)) peaks.push(i);
  const bounds: number[] = [];
  for (let k = 0; k < peaks.length - 1; k++) {
    let m = peaks[k], mv = 9;
    for (let i = peaks[k]; i <= peaks[k + 1]; i++) if (sm[i] < mv) { mv = sm[i]; m = i; }
    bounds.push(m);
  }
  const vis = visemesFromText(text);
  const open = new Float32Array(n);
  const shape: Shape[] = new Array(n).fill("closed");
  for (let i = 0; i < n; i++) {
    if (i < first || i > last) continue;
    let s = 0; while (s < bounds.length && bounds[s] <= i) s++;
    const vi = Math.min(vis.length - 1, Math.floor((s * vis.length) / Math.max(1, peaks.length)));
    open[i] = sm[i] < 0.1 ? 0 : Math.min(1, 0.25 + sm[i] * 0.95);
    shape[i] = vis[vi];
  }
  return { fps, open, shape, start: first / fps, end: (last + 1) / fps };
}

export function lipAt(track: LipTrack, t: number): { open: number; shape: Shape } {
  const i = Math.floor(t * track.fps);
  if (i < 0 || i >= track.open.length) return { open: 0, shape: "closed" };
  return { open: track.open[i], shape: track.shape[i] };
}
