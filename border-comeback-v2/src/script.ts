import { buildTrack, visemeAt } from "./lipsync";
import { clamp } from "./core";

export const W = 1080, H = 1920, DUR = 43;
export interface Line { t0: number; t1: number; text: string; hl: string[]; en: string }
export const LINES: Line[] = [
  { t0: 0.4, t1: 2.7, text: "সবাই বলল আপা নাকি বর্ডারে চলে আসছে!", hl: ["আপা", "বর্ডারে"], en: "Everyone said Apa's reached the border!" },
  { t0: 2.8, t1: 7.2, text: "খবর পাওয়া মাত্রই ফেসবুকের অনলাইন বিপ্লবীদের গায়ে হঠাৎ বিদ্যুৎ চমকালো—", hl: ["অনলাইন", "বিপ্লবীদের", "বিদ্যুৎ"], en: "Online revolutionaries felt a sudden bolt of lightning—" },
  { t0: 7.3, t1: 8.7, text: "এবার হবে কামব্যাক!", hl: ["কামব্যাক!"], en: "This time: comeback!" },
  { t0: 8.9, t1: 11.7, text: "মাঠে নেমে ফুল দিয়ে স্বাগত জানাতে গিয়ে দেখে—", hl: ["ফুল", "স্বাগত"], en: "Going to greet her with flowers, they see—" },
  { t0: 11.8, t1: 15.0, text: "জনগণ ফুলের বদলে ইট আর বাঁশ হাতে আগেই দাঁড়িয়ে আছে!", hl: ["ইট", "বাঁশ", "জনগণ"], en: "The public, with bricks and bamboo instead of flowers!" },
  { t0: 15.1, t1: 19.1, text: "ব্যস, কামব্যাকের স্বপ্ন এক নিমেষেই সোজা ট্রমা সেন্টারের আইসিইউ!", hl: ["ট্রমা", "আইসিইউ!"], en: "Comeback dream — straight to the trauma-centre ICU!" },
  { t0: 19.3, t1: 21.8, text: "সবচেয়ে ট্র্যাজিক ডার্ক কমেডি কী জানেন?", hl: ["ট্র্যাজিক", "ডার্ক", "কমেডি"], en: "Know the most tragic dark comedy?" },
  { t0: 21.9, t1: 26.1, text: "আপা ওপারে নিউমার্কেটে ইলিশ মাছ কিনে শান্তিতে কড়কড়ে দুধ-চা খাচ্ছে,", hl: ["নিউমার্কেটে", "ইলিশ", "দুধ-চা"], en: "Apa, over there, buys hilsa and sips milk tea in peace," },
  { t0: 26.2, t1: 31.2, text: "আর এপারে কর্মীরা ভাঙা হাড়ে প্লাস্টার বাঁধতে বাঁধতে এখনো ফেসবুকে ক্যাপশন দিচ্ছে—", hl: ["কর্মীরা", "প্লাস্টার", "ক্যাপশন"], en: "while workers, plastering broken bones, still post captions—" },
  { t0: 31.3, t1: 33.5, text: "'নেত্রী কিন্তু প্রায় চলেই এসেছে!'", hl: ["নেত্রী", "প্রায়", "চলেই"], en: "'Leader has almost arrived!'" },
  { t0: 33.6, t1: 35.3, text: "রাজনীতিতে একটা জিনিসই অমর—", hl: ["অমর—"], en: "In politics only one thing is immortal—" },
  { t0: 35.4, t1: 37.8, text: "নেতা থাকে নিরাপদে, কর্মীর কপালে মলম;", hl: ["নিরাপদে,", "মলম;"], en: "leader stays safe, worker gets ointment;" },
  { t0: 37.9, t1: 41.2, text: "তাও কিছু মানুষের অন্ধ গোলামির নেশা কোনোদিন কাটে না!", hl: ["অন্ধ", "গোলামির", "কাটে"], en: "yet blind devotion never wears off!" },
];
export const TRACKS = LINES.map((l) => buildTrack(l.text, l.t0, l.t1));
export const SCENES = [0, 8.8, 19.2, 33.6, DUR];

export function lineAt(t: number) { return LINES.findIndex((l) => t >= l.t0 - 0.02 && t <= l.t1 + 0.12); }
/** narrator lip-sync state at time t */
export function talk(t: number) {
  const i = LINES.findIndex((l) => t >= l.t0 && t <= l.t1 + 0.1);
  if (i < 0) return { speak: 0, o: 0, w: 0 };
  const l = LINES[i];
  const v = visemeAt(TRACKS[i], t);
  const env = clamp((t - l.t0) / 0.06, 0, 1) * clamp((l.t1 + 0.1 - t) / 0.1, 0, 1);
  return { speak: env, o: v.o, w: v.w };
}
export const sceneIndex = (t: number) => (t < SCENES[1] ? 0 : t < SCENES[2] ? 1 : t < SCENES[3] ? 2 : 3);
