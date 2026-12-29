// Script, voice lines, lip-sync tracks and every story anchor (all derived from the text,
// so the cuts always land on the words).
import { LipTrack, buildLip, naturalDuration, tokenize } from "./face";

export type Speaker = "host" | "worker";
export interface Line {
  id: string;
  spk: Speaker;
  raw: string;
  plain: string; // spoken text
  chunks: string[]; // subtitle chunks (with *key words*)
  start: number;
  end: number;
  lip: LipTrack;
  chunkTimes: Array<[number, number]>;
}

const PACE = 1.12; // seconds per estimated-natural-second (a little brisk: hi-paced satire)

const RAW: Array<{ id: string; spk: Speaker; text: string; gap: number }> = [
  { id: "L1", spk: "host", gap: 1.55, text: "সবাই বলল *আপা* নাকি|*বর্ডারে* চলে আসছে!" },
  { id: "L2", spk: "host", gap: 0.3, text: "খবর পাওয়া মাত্রই ফেসবুকের|অনলাইন বিপ্লবীদের গায়ে হঠাৎ|*বিদ্যুৎ চমকালো*—এবার হবে *কামব্যাক!*" },
  { id: "L3", spk: "host", gap: 0.85, text: "মাঠে নেমে *ফুল* দিয়ে স্বাগত জানাতে গিয়ে দেখে—|জনগণ ফুলের বদলে *ইট আর বাঁশ* হাতে|আগেই দাঁড়িয়ে আছে!" },
  { id: "L4", spk: "host", gap: 0.75, text: "ব্যস, কামব্যাকের স্বপ্ন এক নিমেষেই|সোজা *ট্রমা সেন্টারের আইসিইউ!*" },
  { id: "L5", spk: "host", gap: 0.95, text: "সবচেয়ে ট্র্যাজিক *ডার্ক কমেডি* কী জানেন?" },
  { id: "L6", spk: "host", gap: 0.4, text: "আপা ওপারে *নিউমার্কেটে* ইলিশ মাছ কিনে|শান্তিতে কড়কড়ে *দুধ-চা* খাচ্ছে," },
  { id: "L7", spk: "host", gap: 0.3, text: "আর এপারে কর্মীরা ভাঙা হাড়ে *প্লাস্টার* বাঁধতে বাঁধতে|এখনো ফেসবুকে ক্যাপশন দিচ্ছে—" },
  { id: "L8", spk: "worker", gap: 0.15, text: "*নেত্রী কিন্তু প্রায়|চলেই এসেছে!*" },
  { id: "L9", spk: "host", gap: 0.8, text: "রাজনীতিতে একটা জিনিসই অমর—|*নেতা থাকে নিরাপদে,* কর্মীর কপালে মলম;" },
  { id: "L10", spk: "host", gap: 0.4, text: "তাও কিছু মানুষের *অন্ধ গোলামির নেশা*|কোনোদিন কাটে না!" },
];

export const LINES: Record<string, Line> = {};
export const LINE_LIST: Line[] = [];
{
  let at = 0;
  for (const r of RAW) {
    const chunks = r.text.split("|").map((c) => c.trim());
    // keep *emphasis* balanced across chunk boundaries
    let open = false;
    const fixed = chunks.map((c) => {
      let s = c;
      if (open) s = "*" + s;
      const n = (s.match(/\*/g) || []).length;
      open = n % 2 === 1;
      if (open) s = s + "*";
      return s;
    });
    const plain = r.text.replace(/\*/g, "").replace(/\|/g, " ");
    const dur = Math.max(1.2, naturalDuration(plain) * PACE);
    const start = at + r.gap;
    const end = start + dur;
    const lip = buildLip(plain, start, end);
    // chunk timing proportional to spoken weight
    const wts = fixed.map((c) => tokenize(c.replace(/\*/g, "")).reduce((a, t) => a + t.w, 0));
    const tot = wts.reduce((a, b) => a + b, 0);
    let cur = start;
    const chunkTimes: Array<[number, number]> = wts.map((w) => {
      const a = cur;
      cur += (w / tot) * dur;
      return [a, cur];
    });
    const line: Line = { id: r.id, spk: r.spk, raw: r.text, plain, chunks: fixed, start, end, lip, chunkTimes };
    LINES[r.id] = line;
    LINE_LIST.push(line);
    at = end;
  }
}

const L = LINES;
export const TL = {
  studioEnd: L.L2.end + 0.5,
  whack: L.L3.end + 0.12,
  icuCut: L.L4.start + 1.45,
  borderEnd: L.L4.end + 0.55,
  splitStart: L.L6.start - 0.25,
  splitEnd: L.L9.start - 0.25,
  closeStart: L.L9.start - 0.25,
  endCard: L.L10.end + 0.6,
  total: L.L10.end + 4.4,
  lightning: L.L2.start + (L.L2.end - L.L2.start) * 0.62,
  glassesDown: 0.35,
};

export function lineAt(t: number): Line | null {
  for (const l of LINE_LIST) if (t >= l.start - 0.02 && t <= l.end + 0.15) return l;
  return null;
}
export function speakerLip(spk: Speaker, t: number): LipTrack | null {
  for (const l of LINE_LIST) if (l.spk === spk && t >= l.start && t <= l.end) return l.lip;
  return null;
}
export function subtitleAt(t: number): { text: string; line: Line } | null {
  for (const l of LINE_LIST) {
    if (t < l.start - 0.05 || t > l.end + 0.35) continue;
    for (let i = 0; i < l.chunks.length; i++) {
      const [a, b] = l.chunkTimes[i];
      const last = i === l.chunks.length - 1;
      if (t >= a - 0.04 && (t < b || last)) return { text: l.chunks[i], line: l };
    }
  }
  return null;
}
