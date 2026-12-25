import { buildSyllables, mouthAt, timeSyllables, type Mouth, type TimedSyl } from "./lipsync";

export interface PhraseDef {
  text: string;
  keys?: string[];
}
export interface LineDef {
  id: string;
  start: number;
  end: number;
  energy: number; // loudness / mouth size
  phrases: PhraseDef[];
}
export interface Phrase extends PhraseDef {
  t0: number;
  t1: number;
  sy: TimedSyl[];
}
export interface Line extends Omit<LineDef, "phrases"> {
  phrases: Phrase[];
  text: string;
  syllables: number;
}

export const DURATION = 30;

const DEFS: LineDef[] = [
  {
    id: "hook",
    start: 0.45,
    end: 4.95,
    energy: 1.15,
    phrases: [
      { text: "স্টুডেন্ট লাইফের সবচেয়ে বড় ট্র্যাজেডি কী জানেন?", keys: ["ট্র্যাজেডি"] },
      { text: "পকেটে ২০ টাকার বিস্কুট খাওয়ার টাকা নাই,", keys: ["২০ টাকার"] },
      { text: "কিন্তু শখ ২ লাখ টাকার আইফোন ১৭ প্রো ম্যাক্স কেনার!", keys: ["২ লাখ টাকার", "আইফোন ১৭ প্রো ম্যাক্স"] },
    ],
  },
  {
    id: "pain",
    start: 5.2,
    end: 10.85,
    energy: 0.9,
    phrases: [
      { text: "টিউশনির টাকা তো মেস ভাড়া আর ডাল-ভাতেই শেষ!", keys: ["মেস ভাড়া", "ডাল-ভাত"] },
      { text: "তাই কোনো কিডনি বিক্রি না করে,", keys: ["কিডনি"] },
      { text: "সরাসরি এসেছি সোশ্যাল মিডিয়ার পাওয়ার দেখতে!", keys: ["সোশ্যাল মিডিয়ার পাওয়ার"] },
    ],
  },
  {
    id: "plan",
    start: 11.1,
    end: 18.9,
    energy: 1.0,
    phrases: [
      { text: "বড় ভাই-বোনদের কাছে এই ছোট ভাইয়ের একটাই আবদার—", keys: ["একটাই আবদার"] },
      { text: "জাস্ট এক কাপ চায়ের খরচে", keys: ["এক কাপ চায়ের খরচে"] },
      { text: "আমাকে ১০, ২০, ৫০ বা ১০০ টাকা দিয়ে", keys: ["১০, ২০, ৫০ বা ১০০ টাকা"] },
      { text: "একটু পুশ করেন!", keys: ["পুশ"] },
    ],
  },
  {
    id: "board",
    start: 19.1,
    end: 23.9,
    energy: 1.05,
    phrases: [
      { text: "প্রতিটি টাকার লাইভ হিসাব থাকবে ‘ডেইলি লিডারবোর্ড’-এ!", keys: ["ডেইলি লিডারবোর্ড"] },
      { text: "প্রতিদিন রাতে ভিডিওতে দেখাবো—" },
      { text: "এই গরিবের আইফোনের ১ নম্বর স্পন্সর কে হলো!", keys: ["১ নম্বর স্পন্সর"] },
    ],
  },
  {
    id: "cta",
    start: 24.1,
    end: 29.9,
    energy: 1.05,
    phrases: [
      { text: "নাম্বার তোলারও প্যারা নাই—" },
      { text: "পিন কমেন্টে বিকাশের QR কোড দেওয়া আছে,", keys: ["বিকাশ", "QR কোড"] },
      { text: "স্ক্যান করে নাম লিখে পাঠিয়ে দিন!", keys: ["স্ক্যান"] },
      { text: "দেখি ১ নম্বর দাতা কে হয়, দেখা হচ্ছে কালকের লিডারবোর্ডে!", keys: ["১ নম্বর দাতা", "লিডারবোর্ডে"] },
    ],
  },
];

function build(): Line[] {
  return DEFS.map((d) => {
    const sys = d.phrases.map((p) => buildSyllables(p.text));
    const gap = 0.5;
    const wts = sys.map((s) => s.reduce((a, x) => a + x.w, 0));
    const total = wts.reduce((a, b) => a + b, 0) + gap * (d.phrases.length - 1);
    const dur = d.end - d.start;
    let acc = 0;
    const phrases: Phrase[] = d.phrases.map((p, i) => {
      const t0 = d.start + (acc / total) * dur;
      acc += wts[i];
      const t1 = d.start + (acc / total) * dur;
      acc += gap;
      return { ...p, t0, t1, sy: timeSyllables(sys[i], t0, t1) };
    });
    return {
      id: d.id,
      start: d.start,
      end: d.end,
      energy: d.energy,
      phrases,
      text: d.phrases.map((p) => p.text).join(" "),
      syllables: sys.reduce((a, s) => a + s.filter((x) => !x.pause).length, 0),
    };
  });
}

export const LINES: Line[] = build();
const ALL_SY: TimedSyl[] = LINES.flatMap((l) => l.phrases.flatMap((p) => p.sy));

/** exact time at which `substr` is spoken inside phrase `pi` of line `li` */
export function said(li: number, pi: number, substr?: string): number {
  const ph = LINES[li].phrases[pi];
  if (!substr) return ph.t0;
  const idx = ph.text.indexOf(substr);
  if (idx < 0) return ph.t0;
  const s = ph.sy.find((x) => !x.pause && x.ci >= idx);
  return s ? s.t0 : ph.t0;
}

export function lineAt(t: number): Line | null {
  return LINES.find((l) => t >= l.start - 0.05 && t <= l.end + 0.1) ?? null;
}

export function mouthNow(t: number): Mouth & { energy: number } {
  const l = lineAt(t);
  const m = mouthAt(ALL_SY, t);
  return { ...m, energy: l ? l.energy : 1 };
}

export function subtitleAt(t: number): { text: string; keys: string[]; p: number } | null {
  const l = LINES.find((x) => t >= x.start - 0.05 && t <= x.end + 0.35);
  if (!l) return null;
  let cur = l.phrases[0];
  for (const p of l.phrases) if (t >= p.t0 - 0.05) cur = p;
  const p = Math.min(1, Math.max(0, (t - cur.t0) / Math.max(0.01, cur.t1 - cur.t0)));
  return { text: cur.text, keys: cur.keys ?? [], p };
}

export function allSyllables() {
  return ALL_SY;
}
