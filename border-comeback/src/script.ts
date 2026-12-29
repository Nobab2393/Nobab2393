import { visemeAt, Viseme } from "./face";

export interface Cue { t0: number; t1: number; text: string; who: string[]; sub?: boolean; tts?: boolean }
export const DUR = 45;
export const SCENE_T = [0, 10.2, 22, 37.6, 45];

// Voice-over (Bangla). *word* = key word shown in yellow.
export const CUES: Cue[] = [
  { t0: 2.1, t1: 4.9, text: "সবাই বলল *আপা* নাকি *বর্ডারে* চলে আসছে!", who: ["host", "pip"], sub: true, tts: true },
  { t0: 5.0, t1: 7.4, text: "খবর পাওয়া মাত্রই ফেসবুকের *অনলাইন বিপ্লবীদের*", who: ["host"], sub: true, tts: true },
  { t0: 7.5, t1: 10.0, text: "গায়ে হঠাৎ *বিদ্যুৎ* চমকালো—এবার হবে *কামব্যাক!*", who: ["host"], sub: true, tts: true },
  { t0: 10.5, t1: 13.2, text: "মাঠে নেমে *ফুল* দিয়ে স্বাগত জানাতে গিয়ে দেখে—", who: [], sub: true, tts: true },
  { t0: 13.3, t1: 16.3, text: "জনগণ ফুলের বদলে *ইট* আর *বাঁশ* হাতে আগেই দাঁড়িয়ে আছে!", who: [], sub: true, tts: true },
  { t0: 16.8, t1: 19.2, text: "ব্যস, *কামব্যাকের স্বপ্ন* এক নিমেষেই", who: [], sub: true, tts: true },
  { t0: 19.3, t1: 21.8, text: "সোজা ট্রমা সেন্টারের *আইসিইউ!*", who: [], sub: true, tts: true },
  { t0: 22.2, t1: 25.2, text: "সবচেয়ে ট্র্যাজিক *ডার্ক কমেডি* কী জানেন?", who: ["pip"], sub: true, tts: true },
  { t0: 25.4, t1: 28.2, text: "আপা ওপারে *নিউমার্কেটে* ইলিশ মাছ কিনে", who: ["pip"], sub: true, tts: true },
  { t0: 28.3, t1: 31.0, text: "শান্তিতে কড়কড়ে *দুধ-চা* খাচ্ছে,", who: ["pip"], sub: true, tts: true },
  { t0: 31.3, t1: 34.0, text: "আর এপারে কর্মীরা ভাঙা হাড়ে *প্লাস্টার* বাঁধতে বাঁধতে", who: ["pip"], sub: true, tts: true },
  { t0: 34.0, t1: 37.3, text: "এখনো ফেসবুকে ক্যাপশন দিচ্ছে— *'নেত্রী কিন্তু প্রায় চলেই এসেছে!'*", who: ["pip"], sub: true, tts: true },
  { t0: 37.8, t1: 41.2, text: "রাজনীতিতে একটা জিনিসই *অমর*— নেতা থাকে *নিরাপদে*, কর্মীর কপালে *মলম;*", who: ["host"], sub: true, tts: true },
  { t0: 41.2, t1: 44.8, text: "তাও কিছু মানুষের *অন্ধ গোলামির* নেশা কোনোদিন কাটে না!", who: ["host"], sub: true, tts: true },
  // on-screen character bubbles (blips instead of TTS)
  { t0: 11.1, t1: 12.5, text: "নেত্রী স্বাগতম!", who: ["karmi"], sub: false },
  { t0: 18.45, t1: 19.0, text: "আ-আ-আহ্!", who: ["karmi"], sub: false },
  { t0: 28.6, t1: 29.8, text: "আহ্, কী শান্তি!", who: ["apa"], sub: false },
  { t0: 31.0, t1: 31.8, text: "উফ্!", who: ["karmi"], sub: false },
];
export const BUBBLES: { who: string; t0: number; t1: number; text: string; x: number; y: number }[] = [];

export function cueAt(t: number, who: string): Cue | null {
  for (const c of CUES) if (t >= c.t0 && t <= c.t1 && c.who.includes(who)) return c;
  return null;
}
export function mouthOf(t: number, who: string): Viseme | null {
  const c = cueAt(t, who);
  if (!c) return null;
  return visemeAt(c.text, (t - c.t0) / (c.t1 - c.t0));
}
export function isSpeaking(t: number, who: string) { return !!cueAt(t, who); }
