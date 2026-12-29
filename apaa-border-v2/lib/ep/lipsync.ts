import { clamp, lerp, smooth } from "./math";

interface Ev {
  o: number; // mouth openness
  w: number; // width (0 round .. 1 stretched)
  wt: number; // time weight
  ci: number; // char index
  closed?: boolean;
  rest?: boolean;
}
export interface LipTrack {
  ev: Ev[];
  cum: number[]; // cumulative weight before event i
  total: number;
  text: string;
}

const LAB = new Set("পফবভম".split(""));
const V_IND: Record<string, [number, number]> = {
  অ: [0.4, 0.45], আ: [0.95, 0.7], ই: [0.3, 1], ঈ: [0.3, 1], উ: [0.45, 0.05], ঊ: [0.45, 0.05],
  ঋ: [0.35, 0.4], এ: [0.6, 0.85], ঐ: [0.65, 0.75], ও: [0.7, 0.15], ঔ: [0.7, 0.2],
};
const V_SIGN: Record<string, [number, number]> = {
  "া": [0.95, 0.7], "ি": [0.3, 1], "ী": [0.3, 1], "ু": [0.45, 0.05], "ূ": [0.45, 0.05],
  "ৃ": [0.35, 0.4], "ে": [0.6, 0.85], "ৈ": [0.65, 0.75], "ো": [0.7, 0.15], "ৌ": [0.7, 0.2],
};
const isCons = (c: string) => /[\u0995-\u09B9\u09DC-\u09DF\u09CE]/.test(c);
const PAUSE = new Set(["।", ",", "—", "!", "?", ":", ";", "…", "-", "."]);

export function buildLip(text: string): LipTrack {
  const ev: Ev[] = [];
  const chars = Array.from(text);
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    const n = chars[i + 1] ?? " ";
    if (PAUSE.has(c)) {
      ev.push({ o: 0, w: 0.5, wt: c === "—" || c === "!" || c === "?" || c === "।" ? 2.4 : 1.6, ci: i, closed: true, rest: true });
    } else if (c === " ") {
      ev.push({ o: 0.1, w: 0.5, wt: 0.45, ci: i, rest: true });
    } else if (V_IND[c]) {
      const v = V_IND[c];
      ev.push({ o: v[0], w: v[1], wt: 1.05, ci: i });
    } else if (V_SIGN[c]) {
      const v = V_SIGN[c];
      ev.push({ o: v[0], w: v[1], wt: 1.1, ci: i });
    } else if (isCons(c)) {
      if (n === "্") {
        ev.push({ o: 0.18, w: 0.4, wt: 0.3, ci: i });
        continue;
      }
      const lab = LAB.has(c);
      const hasSign = !!V_SIGN[n];
      ev.push({ o: lab ? 0 : 0.22, w: 0.45, wt: lab ? 0.55 : 0.45, ci: i, closed: lab });
      const after = chars[i + 1];
      const wordFinal = !after || after === " " || PAUSE.has(after);
      if (!hasSign && !wordFinal && n !== "ঁ" && n !== "ং" && n !== "ঃ") ev.push({ o: 0.42, w: 0.45, wt: 0.7, ci: i });
    } else if (c === "ং" || c === "ঁ" || c === "ঃ") {
      ev.push({ o: 0.12, w: 0.35, wt: 0.4, ci: i });
    } else if (c === "্" || c === "\u200c" || c === "\u200d") {
      continue;
    } else if (/[a-zA-Z0-9]/.test(c)) {
      ev.push({ o: 0.5, w: 0.5 + 0.3 * Math.sin(i), wt: 0.7, ci: i });
    }
  }
  const cum: number[] = [];
  let acc = 0;
  for (const e of ev) {
    cum.push(acc);
    acc += e.wt;
  }
  return { ev, cum, total: Math.max(acc, 0.001), text };
}

export interface Viseme {
  open: number;
  wide: number;
  closed: boolean;
}

/** u: 0..1 position through the spoken line */
export function lipAt(tr: LipTrack, u: number): Viseme {
  if (!tr.ev.length) return { open: 0, wide: 0.5, closed: true };
  const x = clamp(u) * tr.total;
  let lo = 0;
  let hi = tr.ev.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (tr.cum[m] <= x) lo = m;
    else hi = m - 1;
  }
  const e = tr.ev[lo];
  const prev = tr.ev[Math.max(0, lo - 1)];
  const f = (x - tr.cum[lo]) / e.wt;
  const k = smooth(f / 0.5);
  // each event: ramps in, then eases back so the mouth visibly moves on EVERY syllable
  const env = e.rest ? 1 : 0.78 + 0.22 * Math.sin(Math.PI * clamp(f));
  const open = lerp(prev.o, e.o, k) * env;
  const wide = lerp(prev.w, e.w, k);
  return { open, wide, closed: !!e.closed && f > 0.2 && f < 0.85 };
}

/** fraction (0..1) of the line at which the first occurrence of `word` starts */
export function wordFrac(tr: LipTrack, word: string): number {
  const idx = tr.text.indexOf(word);
  if (idx < 0) return 0.5;
  const ci = Array.from(tr.text.slice(0, idx)).length;
  for (let i = 0; i < tr.ev.length; i++) if (tr.ev[i].ci >= ci) return tr.cum[i] / tr.total;
  return 1;
}

/** subtitle chunking: split a line at punctuation / max length, with proportional timing */
export function chunkLine(text: string, maxChars = 30): { text: string; a: number; b: number }[] {
  const parts: string[] = [];
  let cur = "";
  for (const w of text.split(/(\s+)/)) {
    if (!w) continue;
    cur += w;
    const trimmed = cur.trim();
    const end = /[,!?।—:;]$/.test(trimmed) || /[—]$/.test(trimmed);
    if ((end && trimmed.length > 9) || trimmed.length >= maxChars) {
      parts.push(trimmed);
      cur = "";
    }
  }
  if (cur.trim()) {
    if (parts.length && cur.trim().length < 8) parts[parts.length - 1] += " " + cur.trim();
    else parts.push(cur.trim());
  }
  const total = parts.reduce((s, p) => s + p.length, 0) || 1;
  let acc = 0;
  return parts.map((p) => {
    const a = acc / total;
    acc += p.length;
    return { text: p, a, b: acc / total };
  });
}
