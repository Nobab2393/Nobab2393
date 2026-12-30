import { clamp, easeInOut } from "./util";

export const DURATION = 120;
export const TEST_END = 8;

export interface VoLine { a: number; b: number; text: string }
export interface Dialogue { a: number; b: number; who: string; text: string; pitch: number }
export interface Overlay { a: number; b: number; lines: string[]; kind: "hook" | "q" | "shock" | "end" }

/** Narrator (VO) — characters keep their mouths closed during all of these. */
export const VO: VoLine[] = [
  { a: 0.1, b: 2.7, text: "একটা ছাগল... পনেরো লাখ টাকা!" },
  { a: 2.7, b: 7.4, text: "আর এই একটা ছাগলই একজন বাবাকে বাধ্য করেছিল নিজের ছেলেকেই অস্বীকার করতে!" },
  { a: 7.7, b: 14.7, text: "২০২৪ সাল, কোরবানির হাট। তরুণ ইফাত গর্ব করে ভিডিও ছাড়ল — পনেরো লাখ টাকার ছাগল সে কিনেছে মাত্র বারো লাখে!" },
  { a: 18.5, b: 25.6, text: "সে ভাবল, সবাই তাকে বড়লোক ভাববে। কিন্তু সে জানত না, এই ভিডিওটাই তার জীবনের সবচেয়ে বড় ভুল হতে যাচ্ছে।" },
  { a: 25.9, b: 32.6, text: "ভিডিওটা ভাইরাল হয়ে গেল। কিন্তু মানুষ ছাগল দেখল না — মানুষ প্রশ্ন করল, এত টাকা এলো কোথা থেকে?" },
  { a: 33.1, b: 39.7, text: "খোঁজ নিয়ে জানা গেল, ইফাতের বাবা দেশের রাজস্ব বিভাগের একজন বড় কর্মকর্তা — মতিউর রহমান।" },
  { a: 40.1, b: 44.9, text: "সরকারি বেতনে চাকরি করে ছেলে পনেরো লাখের ছাগল কেনে কীভাবে?" },
  { a: 45.1, b: 50, text: "আর তখনই এলো সবচেয়ে বড় ধাক্কা। টিভিতে এসে বাবা নিজেই বললেন —" },
  { a: 55.5, b: 61.7, text: "সারা দেশ স্তব্ধ। পরে জানা গেল, ইফাত তাঁর দ্বিতীয় স্ত্রীর সন্তান।" },
  { a: 62.1, b: 69.9, text: "ছাগল বাঁচাতে গিয়ে বাবা ছেলেকেই অস্বীকার করে বসলেন! কিন্তু তাতেও শেষ রক্ষা হলো না..." },
  { a: 70.3, b: 77.7, text: "তদন্ত শুরু হলো। অভিযোগ উঠল বিপুল সম্পদের, যা বেতনের সঙ্গে মেলে না।" },
  { a: 78.1, b: 86.9, text: "মতিউর সাহেবকে পদ থেকে সরিয়ে দেওয়া হলো, দুর্নীতি দমন কমিশনের তদন্ত, মামলা — একে একে সব হারাতে থাকলেন তিনি।" },
  { a: 87.1, b: 93.9, text: "আর সবচেয়ে মজার কথা জানো? যে ছাগল নিয়ে এত কাণ্ড, সেই ছাগলটা শেষ পর্যন্ত কেনাই হয়নি —" },
  { a: 94.1, b: 100.7, text: "দেওয়া হয়েছিল মাত্র এক লাখ টাকা বায়না! এক লাখের বায়নায় ভেঙে গেল কোটি টাকার সাম্রাজ্য।" },
  { a: 101.2, b: 109, text: "পনেরো লাখের ছাগল কিনতে গিয়ে, বাবা হারালেন চাকরি, ছেলে হারাল বাবাকে, আর ছাগলটা? সে আজও হাটে দাঁড়িয়ে হাসছে।" },
  { a: 109.4, b: 114, text: "মনে রেখো — দেখানোর গর্বই মানুষকে সবচেয়ে বেশি ডোবায়।" },
  { a: 114.4, b: 118, text: "তোমার মতে দোষটা কার বেশি — ছেলের, নাকি বাবার? কমেন্টে বলো!" },
];

/** The only two on-screen spoken lines → lip-sync allowed. */
export const DIALOGUE: Dialogue[] = [
  { a: 15, b: 18.2, who: "ইফাত", text: "পনেরো লাখের ছাগল, বারো লাখে পেয়ে গেছি!", pitch: 1.35 },
  { a: 51, b: 53.2, who: "মতিউর সাহেব", text: "ও আমার ছেলে না!", pitch: 0.6 },
];

export const OVERLAYS: Overlay[] = [
  { a: 0.2, b: 4.4, lines: ["একটা ছাগলের দাম", "১৫ লাখ?! 😱"], kind: "hook" },
  { a: 33.6, b: 44.8, lines: ["এত টাকা এলো", "কোথা থেকে? 🤔"], kind: "q" },
  { a: 87.2, b: 93.9, lines: ["ছাগলটা শেষ পর্যন্ত", "কেনাই হয়নি! 😳"], kind: "shock" },
  { a: 107.5, b: 117.8, lines: ["ছাগলটা আজও", "হাসছে... 🐐"], kind: "end" },
];

export const BOUNDARIES = [20, 26, 33, 40, 45, 58, 62, 66, 70, 73, 78, 87, 91, 94, 100];

export interface Cue { t: number; s: string; v?: number }
const c: Cue[] = [];
const add = (t: number, s: string, v = 1) => c.push({ t, s, v });
// hook / buildup
add(0.4, "bleat"); add(2.0, "bleat", 0.7); [1.2, 2.3, 5.6, 8.4, 12.2].forEach((t) => add(t, "shutter"));
for (let t = 4.6; t < 14.5; t += 1.45) add(t, "bell", 0.6);
[6.3, 9.1, 11.5, 13.8].forEach((t) => add(t, "ding", 0.6));
add(9.6, "bleat", 0.6);
// viral
for (let i = 0; i < 18; i++) add(20.2 + i * (0.33 - i * 0.008), "ding", 0.7);
// montage
[26.6, 28, 29.1, 30.3, 31.6].forEach((t) => add(t, "ding", 0.45));
// Ifat phone vibrate
[33.8, 35.05, 36.3, 37.55, 38.8].forEach((t) => add(t, "buzz", 0.9));
[34.2, 35.6, 36.8].forEach((t) => add(t, "ding", 0.5));
// clock tick in office
for (let t = 40; t < 45; t += 0.5) add(t, Math.floor((t - 40) * 2) % 2 ? "tock" : "tick", 0.8);
add(41.9, "thud", 0.6);
// studio
for (let t = 45.4; t < 50; t += 1.1) add(t, "shutter", 0.35);
add(51.0, "thud", 0.25);
add(55.0, "sting", 1);
add(56.5, "thud", 0.5);
// shock montage + album
add(58.1, "whoosh", 0.5); add(59.7, "whoosh", 0.5); add(61.3, "whoosh", 0.5);
add(63.0, "paper", 0.9); add(64.5, "paper", 0.9);
// nameplate
for (let t = 70.5; t < 72; t += 0.12) add(t, "tick", 0.7);
[72.0, 72.35, 72.55].forEach((t, i) => add(t, "thud", 0.9 - i * 0.25));
// corridor
for (let t = 73.1; t < 78; t += 0.507) add(t, "step", 0.8);
// investigation
[78.4, 79.4, 80.5, 81.6, 82.8, 84].forEach((t) => add(t, "paper", 0.7));
[80.8, 84.2].forEach((t) => add(t, "stamp", 1));
// headlines
[87, 87.95, 88.9, 89.85].forEach((t) => add(t, "whoosh", 0.8));
add(92.4, "bleat", 0.35);
// dark room
add(98.2, "thud", 0.5);
// ending
add(101.0, "bleat", 0.8); add(105.5, "bleat", 0.6); add(112, "bell", 0.8);
export const CUES = c.sort((x, y) => x.t - y.t);

export function ambientAt(t: number): { market: number; hum: number } {
  if (t < 20) return { market: 0.55, hum: 0 };
  if (t < 26) return { market: 0.08, hum: 0.1 };
  if (t < 33) return { market: 0.3, hum: 0.04 };
  if (t < 45) return { market: 0, hum: 0.12 };
  if (t < 50) return { market: 0, hum: 0.2 };
  if (t < 51) return { market: 0, hum: 0 };
  if (t < 55) return { market: 0, hum: 0.2 };
  if (t < 58) return { market: 0, hum: 0.32 };
  if (t < 70) return { market: 0, hum: 0.12 };
  if (t < 91) return { market: 0, hum: 0.14 };
  if (t < 94) return { market: 0.18, hum: 0.05 };
  if (t < 100) return { market: 0, hum: 0.06 };
  if (t < 118) return { market: 0.55, hum: 0 };
  return { market: 0.55 * clamp((120 - t) / 1.5), hum: 0 };
}

export type CamKey = [number, number, number, number];
const CAMS: { a: number; b: number; keys: CamKey[] }[] = [
  { a: 0, b: 20, keys: [[0, 1, 540, 1100], [4, 1.08, 470, 1250], [14.5, 1.12, 430, 1260], [15.8, 1.5, 300, 1260], [18.3, 1.5, 300, 1260], [19.95, 1.12, 430, 1260]] },
  { a: 20, b: 26, keys: [[20, 1, 540, 960], [26, 1.08, 540, 960]] },
  { a: 33, b: 40, keys: [[33, 1, 540, 1000], [40, 1.14, 540, 1100]] },
  { a: 40, b: 45, keys: [[40, 1, 540, 960], [42, 1.04, 540, 1000], [45, 1.3, 540, 820]] },
  { a: 45, b: 58, keys: [[45, 1, 540, 1100], [50, 1.1, 540, 1050], [51, 1.18, 540, 1030], [55, 1.3, 540, 1050], [58, 1.3, 540, 1050]] },
  { a: 78, b: 87, keys: [[78, 1, 540, 1000], [87, 1.12, 540, 1150]] },
  { a: 91, b: 94, keys: [[91, 1, 540, 1200], [94, 1.12, 480, 1250]] },
  { a: 94, b: 100, keys: [[94, 1, 540, 1100], [100, 1.1, 540, 1250]] },
  { a: 100, b: 120.01, keys: [[100, 1, 540, 1100], [107, 1.05, 540, 1100], [114, 1.9, 482, 1170], [117, 1.9, 482, 1170], [120, 1, 540, 1100]] },
];

export function camAt(t: number): { z: number; cx: number; cy: number } {
  let z = 1, cx = 540, cy = 960;
  for (const cam of CAMS) {
    if (t >= cam.a && t < cam.b) {
      const k = cam.keys;
      if (t <= k[0][0]) [, z, cx, cy] = k[0];
      else if (t >= k[k.length - 1][0]) [, z, cx, cy] = k[k.length - 1];
      else {
        for (let i = 0; i < k.length - 1; i++) {
          if (t >= k[i][0] && t < k[i + 1][0]) {
            const u = easeInOut((t - k[i][0]) / (k[i + 1][0] - k[i][0]));
            z = k[i][1] + (k[i + 1][1] - k[i][1]) * u;
            cx = k[i][2] + (k[i + 1][2] - k[i][2]) * u;
            cy = k[i][3] + (k[i + 1][3] - k[i][3]) * u;
            break;
          }
        }
      }
    }
  }
  cx = clamp(cx, 540 / z, 1080 - 540 / z);
  cy = clamp(cy, 960 / z, 1920 - 960 / z);
  return { z, cx, cy };
}

export const SCENE_LABELS: { a: number; b: number; label: string; emoji: string }[] = [
  { a: 0, b: 3, label: "HOOK", emoji: "🔥" },
  { a: 3, b: 20, label: "B · বিল্ডআপ", emoji: "⏳" },
  { a: 20, b: 45, label: "O · ওপেন লুপ", emoji: "🌀" },
  { a: 45, b: 70, label: "R · অস্বীকার", emoji: "🧩" },
  { a: 70, b: 100, label: "R · পতন", emoji: "🧩" },
  { a: 100, b: 118, label: "E · লুপ ট্র্যাপ", emoji: "🔄" },
  { a: 118, b: 120, label: "END CARD", emoji: "🛑" },
];
