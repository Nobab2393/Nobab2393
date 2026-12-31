// Bangla text -> timed mouth shapes (visemes). Mouth follows the words, closes on M/B/P, rests on pauses.
export type Shape = "rest" | "M" | "AA" | "O" | "OO" | "EE" | "mid" | "small";
export interface Tok { s: Shape; w: number }
export interface Mouth { mo: number; mw: number; teeth: number; tongue: number }

const SH: Record<Shape, Mouth> = {
  rest: { mo: 0, mw: 1, teeth: 0, tongue: 0 },
  M: { mo: 0, mw: 0.92, teeth: 0, tongue: 0 },
  AA: { mo: 0.95, mw: 1.08, teeth: 0.5, tongue: 0.3 },
  O: { mo: 0.62, mw: 0.56, teeth: 0, tongue: 0 },
  OO: { mo: 0.34, mw: 0.42, teeth: 0, tongue: 0 },
  EE: { mo: 0.26, mw: 1.34, teeth: 1, tongue: 0 },
  mid: { mo: 0.46, mw: 0.9, teeth: 0.2, tongue: 0.2 },
  small: { mo: 0.2, mw: 0.82, teeth: 0.15, tongue: 0 },
};

const matra: Record<string, Shape> = {
  "া": "AA", "ি": "EE", "ী": "EE", "ু": "OO", "ূ": "OO", "ে": "EE", "ো": "O", "ৈ": "O", "ৌ": "O", "ৃ": "small",
};
const indep: Record<string, Shape> = {
  "অ": "O", "আ": "AA", "ই": "EE", "ঈ": "EE", "উ": "OO", "ঊ": "OO", "এ": "EE", "ঐ": "EE", "ও": "O", "ঔ": "O",
};
const labial = new Set(["ম", "ব", "প", "ভ", "ফ"]);
const isCons = (ch: string) => ch >= "ক" && ch <= "হ" || ch === "ড়" || ch === "ঢ়" || ch === "য়";

export function toVisemes(text: string): Tok[] {
  const out: Tok[] = [];
  const ch = Array.from(text.normalize("NFC"));
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (c === " ") { out.push({ s: "rest", w: 0.22 }); continue; }
    if (c === "…" || c === ".") { if (ch[i + 1] === "." || ch[i + 1] === "…") continue; out.push({ s: "rest", w: 3.2 }); continue; }
    if (c === "," || c === "।" || c === "!" || c === "?" || c === "—" || c === "-") { out.push({ s: "rest", w: 1.4 }); continue; }
    if (indep[c]) { out.push({ s: indep[c], w: 1 }); continue; }
    if (isCons(c)) {
      if (labial.has(c)) out.push({ s: "M", w: 0.45 });
      let j = i + 1;
      while (ch[j] === "্" && ch[j + 1] && isCons(ch[j + 1])) j += 2; // conjunct
      const n = ch[j];
      if (n && matra[n]) { out.push({ s: matra[n], w: 1 }); i = j; }
      else if (n === "ং" || n === "ঁ" || n === "ঙ") { out.push({ s: "O", w: 0.8 }); i = j; }
      else { out.push({ s: "small", w: 0.5 }); i = j - 1; if (j > i + 1) i = j - 1; }
      continue;
    }
  }
  return out;
}

export function mouthAt(toks: Tok[], u: number): Mouth {
  if (!toks.length || u < 0 || u > 1) return SH.rest;
  let tot = 0; for (const t of toks) tot += t.w;
  let x = u * tot, acc = 0;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (x <= acc + t.w || i === toks.length - 1) {
      const f = (x - acc) / t.w;
      const a = SH[t.s];
      const nx = toks[i + 1] ? SH[toks[i + 1].s] : SH.rest;
      const px = toks[i - 1] ? SH[toks[i - 1].s] : SH.rest;
      // quick ease in from previous shape, hold, ease to next (jaw never snaps)
      const fi = Math.min(1, f / 0.3), fo = Math.max(0, (f - 0.7) / 0.3);
      const m = (k: keyof Mouth) => {
        let v = px[k] + (a[k] - px[k]) * (fi * fi * (3 - 2 * fi));
        v = v + (nx[k] - v) * 0.5 * (fo * fo * (3 - 2 * fo));
        return v;
      };
      return { mo: m("mo"), mw: m("mw"), teeth: m("teeth"), tongue: m("tongue") };
    }
    acc += t.w;
  }
  return SH.rest;
}
