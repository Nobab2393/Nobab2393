// Story timeline: narration (VO), the two lip-sync dialogue lines, on-screen text, SFX cues, music moods
export const DURATION = 120;

export interface VO { t0: number; t1: number; text: string; who: "narrator" | "ifat" | "matiur"; }
export const VO: VO[] = [
  { t0: 0.40, t1: 7.38, who: "narrator", text: "ইতিহাসে অনেক *গোয়েন্দা* দেখেছেন। কিন্তু একটা *ছাগল*, কোনো তদন্ত ছাড়াই, গোটা সাম্রাজ্য কচুকাটা করে দিল?" },
  { t0: 7.48, t1: 20.86, who: "narrator", text: "২০২৪-এর কোরবানি। তরুণ *ইফাত* ভাবল, পনেরো লাখের ছাগল বারো লাখে কিনে ফেসবুকে ভাব নেবে। কিন্তু ভুলে গেল, এটা *বাংলাদেশ!* এখানে নিজের ট্যাক্স না দিলেও, অন্যের বাপের ট্যাক্সের হিসেব ঠিকই কষে ফেলে!" },
  { t0: 20.96, t1: 23.65, who: "ifat", text: "পনেরো লাখের *ছাগল*, বারো লাখে পেয়ে গেছি!" },
  { t0: 23.75, t1: 43.08, who: "narrator", text: "ভিডিও নিমেষেই *ভাইরাল!* পাবলিক ছাগল দেখা বাদ দিয়ে বাবার পকেটের সাইজ মাপা শুরু করল। খোঁজ নিয়ে জানা গেল, ইফাতের পিতা স্বয়ং সরকারের রাজস্ব বিভাগের বড় কর্তা, *মতিউর রহমান!* ব্যস! মানুষ হিসেব মেলাতে বসল। সরকারি বেতনে ছেলে যদি ব্রেকফাস্টের মতো কোটি টাকার ছাগল কেনে, তবে ঘরের ড্রয়ারে কি টাকার তোশক বানিয়ে ঘুমায়?" },
  { t0: 46.30, t1: 52.28, who: "narrator", text: "আর ঠিক তখনই ঘটল ইতিহাসের সেরা *ট্র্যাজেডি!* প্রেস কনফারেন্সে এসে বাবা সোজা ঘোষণা দিলেন —" },
  { t0: 52.60, t1: 54.07, who: "matiur", text: "ও আমার *ছেলে* না!" },
  { t0: 55.40, t1: 68.23, who: "narrator", text: "বাপরে বাপ! ছাগল বাঁচাতে গিয়ে বাপ লাইভ টিভিতে নিজের রক্তকেই *পাইরেটেড কপি* বানিয়ে দিল! কিন্তু ইন্টারনেটের যুগে পাবলিকের মেমোরি তো আর ছাগলের মতো দুর্বল নয়! ফাঁস হয়ে গেল, ছেলে ওনারই, শুধু স্ত্রী ছিলেন *সেকেন্ড এডিশন!*" },
  { t0: 72.30, t1: 95.88, who: "narrator", text: "শুরু হলো তদন্তের *সুনামি।* একে একে বের হলো রিসোর্ট, পার্ক আর ব্যাংক ব্যালেন্সের মহাকাব্য! পদ গেল, ইজ্জত গেল, শান্তিতে অবসরের স্বপ্নটাও বুড়িগঙ্গায় ভেসে গেল। কিন্তু আসল *টুইস্টটা* শুনবেন? যে ছাগলের জন্য রাজত্ব ধ্বংস হলো, সেই ছাগলটা *কেনাই হয়নি!* দেওয়া হয়েছিল মাত্র এক লাখ টাকা বায়না! অর্থাৎ এক লাখের ট্রেলার দেখতে গিয়ে পুরো বিলিয়ন ডলারের সিনেমা *ফ্লপ!*" },
  { t0: 100.45, t1: 119.84, who: "narrator", text: "পনেরো লাখের ফুটানি দেখাতে গিয়ে বাবা হারালেন *গদি,* ছেলে হারাল *বংশপরিচয়,* আর ছাগল? সে আজও হাটে দাঁড়িয়ে হাসছে। তাই শো-অফ করার আগে ভাববেন, অহংকারের বেলুন ফুটো করতে বড় অস্ত্র লাগে না, একটা *ছাগলই* যথেষ্ট! কী মনে হয়, এই নাটকের সেরা কমেডিয়ান কে? বাপ, বেটা, নাকি ছাগল? *কমেন্টে জানান!*" },
];
/** lip-sync is ONLY on these two lines */
export const LIP = {
  ifat: { text: "পনেরো লাখের ছাগল, বারো লাখে পেয়ে গেছি!", t0: 20.96, dur: 2.69 },
  matiur: { text: "ও আমার ছেলে না!", t0: 52.6, dur: 1.47 },
};

export interface Sub { t0: number; t1: number; text: string; who: VO["who"]; }
function chunk(v: VO): Sub[] {
  const raw = v.text.split(/(?<=[।!?—])\s+/).flatMap((s) => {
    if (s.length <= 58) return [s];
    const parts = s.split(/(?<=[,])\s+/); const out: string[] = []; let cur = "";
    for (const p of parts) { if ((cur + " " + p).length > 58 && cur) { out.push(cur); cur = p; } else cur = cur ? cur + " " + p : p; }
    if (cur) out.push(cur); return out;
  });
  const tot = raw.reduce((a, s) => a + s.length + 6, 0);
  let t = v.t0; const subs: Sub[] = [];
  for (const s of raw) { const d = ((s.length + 6) / tot) * (v.t1 - v.t0); subs.push({ t0: t, t1: t + d, text: s, who: v.who }); t += d; }
  return subs;
}
export const SUBS: Sub[] = VO.flatMap(chunk);

export interface OST { t0: number; t1: number; text: string; y: number; }
export const OST: OST[] = [
  { t0: 0.7, t1: 4.9, text: "দুদক যা পারল না... তা করল একটা ছাগল! ", y: 330 },
  { t0: 23.6, t1: 29.8, text: "বাবার বেতন কত? ছাগলের চেয়ে কম?! ", y: 330 },
  { t0: 93.2, t1: 99.0, text: "টুইস্ট: ছাগল কিন্তু কেনাই হয়নি! ", y: 330 },
  { t0: 111.5, t1: 117.9, text: "বাপ কা বেটা নয় — ছাগল কা কেরামতি!", y: 330 },
];

export type Cue = [number, string];
export const CUES: Cue[] = [
  [0.05, "violin"], [1.85, "cup"], [3.0, "flash"], [3.05, "bleat"],
  [7.1, "camera"], [8.0, "pat"], [13.0, "cashreg"], [14.6, "murmur"], [17.0, "ping"], [20.8, "glass"],
  [22.0, "typing"], [26.0, "bus"], [32.6, "boing"], [33.4, "boing"], [34.1, "boing"],
  [40.3, "buzz"], [41.0, "buzz"], [41.7, "buzz"], [42.3, "spit"], [42.7, "cup"], [44.6, "flatline"],
  [46.0, "alarm"], [47.2, "camera"], [48.6, "camera"], [49.4, "camera"], [50.2, "camera"],
  [54.7, "thunder"], [54.7, "camera"], [55.7, "static"], [56.2, "pop"], [59.9, "brake"],
  [63.0, "page"], [64.2, "page"], [65.4, "page"], [66.6, "page"], [70.6, "goatLaugh"],
  [72.3, "wind"], [74.2, "clang"], [75.9, "door"], [76.9, "thud"], [85.0, "whistle"],
  [82.0, "tick"], [82.45, "tick"], [82.9, "tick"], [83.35, "tick"], [83.8, "tick"], [84.25, "tick"],
  [93.6, "balloon"], [94.0, "trombone"], [102.2, "clock"], [102.7, "clock"], [103.2, "clock"], [103.7, "clock"],
  [107.9, "cuff"], [109.0, "bleat"], [118.0, "ping"],
];
export interface Mood { t0: number; t1: number; mood: string; }
export const MOODS: Mood[] = [
  { t0: 0, t1: 4, mood: "suspense" }, { t0: 4, t1: 22, mood: "funk" }, { t0: 22, t1: 46, mood: "tense" },
  { t0: 46, t1: 50.8, mood: "dread" }, { t0: 52.5, t1: 72, mood: "drama" }, { t0: 72, t1: 81, mood: "sad" },
  { t0: 81, t1: 92, mood: "sneaky" }, { t0: 92, t1: 102, mood: "comic" }, { t0: 102, t1: 120, mood: "funk" },
];
export function moodAt(t: number): string | null {
  for (const m of MOODS) if (t >= m.t0 && t < m.t1) return m.mood;
  return null;
}
