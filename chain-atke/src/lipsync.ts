export type Vis = { open: number; wide: number; round: number; f1: number; f2: number; g: number; teeth?: number };

export const VIS: Record<string, Vis> = {
  rest: { open: 0, wide: 0, round: 0, f1: 400, f2: 1400, g: 0 },
  AA: { open: 1, wide: 0.55, round: 0, f1: 800, f2: 1250, g: 1 },
  E: { open: 0.55, wide: 0.95, round: 0, f1: 560, f2: 1800, g: 0.9 },
  I: { open: 0.28, wide: 1, round: 0, f1: 300, f2: 2300, g: 0.8, teeth: 0.6 },
  O: { open: 0.75, wide: 0, round: 0.85, f1: 500, f2: 900, g: 0.95 },
  U: { open: 0.4, wide: 0, round: 1, f1: 350, f2: 700, g: 0.8 },
  M: { open: 0, wide: 0.15, round: 0, f1: 300, f2: 900, g: 0.0 },
  F: { open: 0.1, wide: 0.6, round: 0, f1: 400, f2: 1600, g: 0.25, teeth: 0.8 },
  S: { open: 0.14, wide: 0.85, round: 0, f1: 400, f2: 2000, g: 0.35, teeth: 0.9 },
  T: { open: 0.3, wide: 0.45, round: 0, f1: 450, f2: 1500, g: 0.5 },
};

export type VisKey = { t: number; d: number; v: Vis };

const VOWELS: Record<string, string> = { a: "AA", e: "E", i: "I", o: "O", u: "U", y: "I" };

/** Convert (Banglish) text into a timed mouth-shape track that fits `dur` seconds. */
export function buildVisemes(text: string, dur: number): VisKey[] {
  const clean = text.replace(/\*/g, "").toLowerCase();
  const raw: { k: string; w: number }[] = [];
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (VOWELS[c]) {
      // merge double vowels
      if (raw.length && raw[raw.length - 1].k === VOWELS[c]) raw[raw.length - 1].w += 0.4;
      else raw.push({ k: VOWELS[c], w: 1 });
    } else if ("mbp".includes(c)) raw.push({ k: "M", w: 0.45 });
    else if ("fvw".includes(c)) raw.push({ k: c === "w" ? "U" : "F", w: 0.4 });
    else if ("szcjx".includes(c)) raw.push({ k: "S", w: 0.45 });
    else if (/[a-z]/.test(c)) raw.push({ k: "T", w: 0.4 });
    else if (c === " ") raw.push({ k: "rest", w: 0.3 });
    else if (".…!?".includes(c)) raw.push({ k: "rest", w: 1.4 });
    else if (",;:-".includes(c)) raw.push({ k: "rest", w: 0.7 });
  }
  const total = raw.reduce((s, r) => s + r.w, 0) || 1;
  const out: VisKey[] = [];
  let t = 0;
  for (const r of raw) {
    const d = (r.w / total) * dur;
    out.push({ t, d, v: VIS[r.k] });
    t += d;
  }
  return out;
}

export function visAt(track: VisKey[], u: number): Vis {
  if (u < 0) return VIS.rest;
  for (let i = 0; i < track.length; i++) {
    const k = track[i];
    if (u >= k.t && u < k.t + k.d) return k.v;
  }
  return VIS.rest;
}
