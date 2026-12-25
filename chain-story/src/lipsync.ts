import { smooth, clamp } from "./util";

/** One spoken line of the film. */
export interface Line {
  id: string;
  t0: number;
  t1: number;
  text: string;
  keys: string[]; // key words → yellow in the subtitles
  amp: number; // mouth energy (whisper .45, normal 1, shout 1.25)
  pitch: number;
  volume: number;
  rate?: number;
  chunks: { t: number; text: string }[]; // subtitle phrases (t = start time)
}

interface Phone {
  open: number;
  wide: number;
  w: number;
  closed?: boolean;
}

const LAB = new Set("মবভপফ".split(""));
const WIDE_C = new Set("চছজঝঞযশষসয়".split(""));
const SIGN: Record<string, [number, number, number]> = {
  "া": [0.95, 0.1, 1.3],
  "ি": [0.3, 0.95, 0.9],
  "ী": [0.3, 0.95, 1.2],
  "ু": [0.32, -0.95, 0.9],
  "ূ": [0.32, -0.95, 1.2],
  "ৃ": [0.3, 0.6, 0.9],
  "ে": [0.55, 0.55, 1.0],
  "ৈ": [0.62, 0.35, 1.2],
  "ো": [0.55, -0.6, 1.1],
  "ৌ": [0.62, -0.45, 1.2],
};
const INDEP: Record<string, [number, number, number]> = {
  "অ": [0.42, 0, 0.9],
  "আ": [0.95, 0.1, 1.3],
  "ই": [0.3, 0.95, 0.9],
  "ঈ": [0.3, 0.95, 1.2],
  "উ": [0.32, -0.95, 0.9],
  "ঊ": [0.32, -0.95, 1.2],
  "ঋ": [0.3, 0.6, 0.9],
  "এ": [0.55, 0.55, 1.0],
  "ঐ": [0.62, 0.35, 1.2],
  "ও": [0.55, -0.6, 1.1],
  "ঔ": [0.62, -0.45, 1.2],
};
const isCons = (c: string) => {
  const n = c.codePointAt(0) ?? 0;
  return (n >= 0x0995 && n <= 0x09b9) || n === 0x09dc || n === 0x09dd || n === 0x09df || n === 0x09ce;
};
const isLatin = (c: string) => /[a-zA-Z0-9]/.test(c);

export function parsePhones(text: string): Phone[] {
  const ch = Array.from(text);
  const out: Phone[] = [];
  const closedPhone = (w: number): Phone => ({ open: 0.02, wide: 0, w, closed: true });
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    const nx = ch[i + 1];
    if (c === " ") out.push({ open: 0.04, wide: 0, w: 0.35 });
    else if (c === "," || c === "—" || c === "-") out.push({ open: 0.02, wide: 0, w: 1.0, closed: true });
    else if (c === "।" || c === "?" || c === "!") out.push({ open: 0.02, wide: 0, w: 1.7, closed: true });
    else if (c === "." || c === "…") out.push({ open: 0.02, wide: 0, w: 0.5, closed: true });
    else if (isCons(c)) {
      if (LAB.has(c)) out.push(closedPhone(0.55));
      else out.push({ open: 0.22, wide: WIDE_C.has(c) ? 0.55 : 0.05, w: 0.45 });
      if (nx && SIGN[nx]) continue; // vowel sign handled on the next loop turn
      if (nx === "্") continue; // conjunct: no vowel
      const atWordEnd = !nx || nx === " " || nx === "," || nx === "।" || nx === "?" || nx === "!" || nx === "." || nx === "…";
      if (!atWordEnd) out.push({ open: 0.4, wide: 0, w: 0.55 }); // inherent অ
    } else if (SIGN[c]) {
      const s = SIGN[c];
      out.push({ open: s[0], wide: s[1], w: s[2] });
    } else if (INDEP[c]) {
      const s = INDEP[c];
      out.push({ open: s[0], wide: s[1], w: s[2] });
    } else if (c === "ং" || c === "ঁ" || c === "ঃ") out.push(closedPhone(0.5));
    else if (isLatin(c)) out.push({ open: 0.4, wide: 0.2, w: 0.6 });
    // virama / others: skipped
  }
  return out;
}

interface Timed {
  phones: Phone[];
  cum: number[]; // cumulative start times (absolute)
  end: number;
}
const cache = new Map<string, Timed>();
function timed(line: Line): Timed {
  let tm = cache.get(line.id);
  if (tm) return tm;
  const phones = parsePhones(line.text);
  const a = line.t0 + 0.05;
  const b = line.t1 - 0.08;
  const total = phones.reduce((s, p) => s + p.w, 0) || 1;
  const cum: number[] = [];
  let acc = 0;
  for (const p of phones) {
    cum.push(a + (acc / total) * (b - a));
    acc += p.w;
  }
  tm = { phones, cum, end: b };
  cache.set(line.id, tm);
  return tm;
}

export interface Viseme {
  open: number;
  wide: number;
  speaking: boolean;
}

/** Mouth shape for time t – follows the actual syllables of the active line. */
export function lipAt(lines: Line[], t: number): Viseme {
  for (const line of lines) {
    if (t < line.t0 || t > line.t1) continue;
    const tm = timed(line);
    const { phones, cum, end } = tm;
    if (!phones.length) continue;
    // binary search
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cum[mid] <= t) lo = mid;
      else hi = mid - 1;
    }
    const cur = phones[lo];
    const prev = phones[Math.max(0, lo - 1)];
    const start = cum[lo];
    const stop = lo + 1 < cum.length ? cum[lo + 1] : end;
    const u = clamp((t - start) / Math.max(0.001, stop - start), 0, 1);
    const k = smooth(u / 0.55);
    let open = prev.open + (cur.open - prev.open) * k;
    let wide = prev.wide + (cur.wide - prev.wide) * k;
    // jaw wobble on big sounds
    open *= 0.92 + 0.08 * Math.sin(t * 38);
    open *= line.amp;
    wide *= Math.min(1, line.amp + 0.2);
    // fade mouth shut at line edges
    const edge = smooth((t - line.t0) / 0.08) * smooth((line.t1 - t) / 0.1);
    return { open: open * edge, wide, speaking: true };
  }
  return { open: 0, wide: 0, speaking: false };
}

/** Which subtitle chunk is showing at t */
export function subtitleAt(lines: Line[], t: number): { text: string; keys: string[]; line: Line } | null {
  for (const line of lines) {
    if (t < line.t0 - 0.05 || t > line.t1 + 0.35) continue;
    let cur: { t: number; text: string } | null = null;
    for (const c of line.chunks) if (t >= c.t) cur = c;
    if (cur) return { text: cur.text, keys: line.keys, line };
  }
  return null;
}
