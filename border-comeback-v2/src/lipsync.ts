// Bangla text -> viseme timeline. Mouth shapes follow the actual syllables of the line.
export interface Viseme { o: number; w: number } // open 0..1, width -1(round)..1(stretched)
const AA: Viseme = { o: 0.95, w: 0.15 };
const OO: Viseme = { o: 0.5, w: -1 };
const EE: Viseme = { o: 0.3, w: 1 };
const OH: Viseme = { o: 0.65, w: -0.45 };
const E: Viseme = { o: 0.5, w: 0.55 };
const SM: Viseme = { o: 0.22, w: 0 };
const CL: Viseme = { o: 0, w: 0 };

const vowelSign: Record<string, Viseme> = {
  "া": AA, "ি": EE, "ী": EE, "ু": OO, "ূ": OO, "ৃ": SM, "ে": E, "ৈ": E, "ো": OH, "ৌ": OH,
};
const indep: Record<string, Viseme> = {
  "অ": OH, "আ": AA, "ই": EE, "ঈ": EE, "উ": OO, "ঊ": OO, "ঋ": SM, "এ": E, "ঐ": E, "ও": OH, "ঔ": OH,
};
const labial = new Set(["প", "ফ", "ব", "ভ", "ম"]);
const isCons = (c: string) => {
  const n = c.codePointAt(0) ?? 0;
  return (n >= 0x0995 && n <= 0x09b9) || n === 0x09dc || n === 0x09dd || n === 0x09df || n === 0x09ce;
};

export interface Unit { v: Viseme; w: number }
export function textToUnits(text: string): Unit[] {
  const ch = [...text];
  const out: Unit[] = [];
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (indep[c]) { out.push({ v: indep[c], w: 1 }); continue; }
    if (isCons(c)) {
      const nx = ch[i + 1];
      if (labial.has(c)) out.push({ v: CL, w: 0.45 }); // lips close on M/B/P
      if (nx === "্") { i++; continue; } // conjunct: next consonant carries the vowel
      if (nx && vowelSign[nx]) { out.push({ v: vowelSign[nx], w: 1 }); i++; }
      else out.push({ v: SM, w: 0.55 });
      continue;
    }
    if (c === " ") out.push({ v: CL, w: 0.35 });
    else if ("।,;—-!?".includes(c)) out.push({ v: CL, w: 0.9 });
  }
  if (out.length === 0) out.push({ v: CL, w: 1 });
  return out;
}
export interface Track { centers: number[]; vis: Viseme[] }
export function buildTrack(text: string, t0: number, t1: number): Track {
  const units = textToUnits(text);
  const total = units.reduce((a, u) => a + u.w, 0);
  const centers: number[] = [], vis: Viseme[] = [];
  let acc = 0;
  const dur = t1 - t0;
  for (const u of units) { centers.push(t0 + ((acc + u.w / 2) / total) * dur); vis.push(u.v); acc += u.w; }
  return { centers, vis };
}
export function visemeAt(tr: Track, t: number): Viseme {
  const c = tr.centers;
  if (t <= c[0]) return tr.vis[0];
  if (t >= c[c.length - 1]) return tr.vis[tr.vis.length - 1];
  let lo = 0, hi = c.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= t) lo = m; else hi = m; }
  const u = (t - c[lo]) / (c[hi] - c[lo] || 1);
  const k = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));
  return { o: tr.vis[lo].o + (tr.vis[hi].o - tr.vis[lo].o) * k, w: tr.vis[lo].w + (tr.vis[hi].w - tr.vis[lo].w) * k };
}
