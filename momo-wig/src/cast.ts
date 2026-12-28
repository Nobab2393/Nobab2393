import { CharSpec } from "./rig";

const base = {
  shoe: "#f5f0e6",
  accent: "#ffd23f",
  accentSh: "#d9a91a",
  eyeCol: "#5a3a2a",
  belly: 0,
  torsoW: 84,
  acc: [] as string[],
  sleeves: "short" as const,
};

export const CAST: Record<string, CharSpec> = {
  raju: {
    ...base, id: "raju", scale: 1.4,
    skin: "#eaa876", skinSh: "#c98056", hair: "#2a2035", hairSh: "#14101c",
    shirt: "#2fb4b8", shirtSh: "#1f8a90", pants: "#3f4f86", pantsSh: "#2b3862",
    hairStyle: "messy", acc: ["scarf"], eyeCol: "#4a2c1e",
  },
  mamu: {
    ...base, id: "mamu", scale: 1.28,
    skin: "#d99a6a", skinSh: "#b3774a", hair: "#1c1620", hairSh: "#0e0b12",
    shirt: "#e86a4a", shirtSh: "#bd4a30", pants: "#6b6f8a", pantsSh: "#4f5370", shoe: "#7a4b2d",
    accent: "#e5484d", accentSh: "#b3262f",
    belly: 1, torsoW: 98, hairStyle: "chef", acc: ["apron", "mustache"], browThick: 11,
  },
  g1: {
    ...base, id: "g1", scale: 1.52,
    skin: "#bd7b50", skinSh: "#965b38", hair: "#1a1418", hairSh: "#0b080c",
    shirt: "#3d414d", shirtSh: "#282b34", pants: "#2e2e3a", pantsSh: "#1f1f28", shoe: "#222",
    accent: "#c42b36", accentSh: "#8f1d27", belly: 0.4, torsoW: 108, hairStyle: "bald", acc: ["beard", "vest"], browThick: 11,
  },
  g2: {
    ...base, id: "g2", scale: 1.58,
    skin: "#f1b68c", skinSh: "#cf9068", hair: "#3a2a20", hairSh: "#22170f",
    shirt: "#f2c230", shirtSh: "#c99a14", pants: "#3a6fb0", pantsSh: "#27508a", shoe: "#e8e8ee",
    accent: "#e5484d", accentSh: "#b3262f", torsoW: 68, hairStyle: "cap", acc: [], browThick: 7,
  },
  g3: {
    ...base, id: "g3", scale: 1.42,
    skin: "#c98a5e", skinSh: "#a56a42", hair: "#201820", hairSh: "#0f0b11",
    shirt: "#f4f4ee", shirtSh: "#cfcfc4", pants: "#d9d9d0", pantsSh: "#b3b3a8", shoe: "#7a4b2d",
    accent: "#2f7d5b", accentSh: "#1f5a40", torsoW: 90, belly: 0.3, hairStyle: "topi", acc: ["lungi", "mustache"], sleeves: "long",
  },
  barber: {
    ...base, id: "barber", scale: 1.36,
    skin: "#e2a97c", skinSh: "#bd855a", hair: "#9a9aa6", hairSh: "#6d6d7a",
    shirt: "#8fb3ff", shirtSh: "#6a8ed6", pants: "#44445a", pantsSh: "#2f2f42", shoe: "#2a2a2a",
    accent: "#ffffff", accentSh: "#d0d0d8", hairStyle: "curly", acc: ["glasses"],
  },
  e1: {
    ...base, id: "e1", scale: 1.3,
    skin: "#eab48a", skinSh: "#c88f66", hair: "#3b2418", hairSh: "#22130b",
    shirt: "#ff7aa8", shirtSh: "#d9507f", pants: "#8b3a62", pantsSh: "#6a2548", shoe: "#a04050",
    torsoW: 76, hairStyle: "bun", acc: ["skirt"],
  },
  e2: {
    ...base, id: "e2", scale: 1.34,
    skin: "#c3865a", skinSh: "#9f6641", hair: "#201820", hairSh: "#0f0b11",
    shirt: "#6aa6ff", shirtSh: "#4b80d4", pants: "#e6e0c8", pantsSh: "#c2bba0", shoe: "#5a3a22",
    accent: "#c24a2e", accentSh: "#8f3420", hairStyle: "topi", acc: ["lungi"], belly: 0.5, torsoW: 92,
  },
  e3: {
    ...base, id: "e3", scale: 1.38,
    skin: "#f0c09a", skinSh: "#d19b73", hair: "#4a3020", hairSh: "#2c1c12",
    shirt: "#9bd36a", shirtSh: "#74a845", pants: "#555a6e", pantsSh: "#3e4254", shoe: "#fff",
    accent: "#e5484d", accentSh: "#b3262f", hairStyle: "band", acc: ["glasses"], torsoW: 80,
  },
  e4: {
    ...base, id: "e4", scale: 1.28,
    skin: "#d99d72", skinSh: "#b67a52", hair: "#2a1d18", hairSh: "#150e0b",
    shirt: "#b784f0", shirtSh: "#8c5bc9", pants: "#2f3a5c", pantsSh: "#1f2842", shoe: "#fff",
    accent: "#3ec7c2", accentSh: "#2a9a96", hairStyle: "cap", torsoW: 78, acc: [],
  },
  rider: {
    ...base, id: "rider", scale: 1.0,
    skin: "#bd7f55", skinSh: "#966040", hair: "#1c1620", hairSh: "#0e0b12",
    shirt: "#ffd166", shirtSh: "#d9a93a", pants: "#d9d9d0", pantsSh: "#b3b3a8", shoe: "#5a3a22",
    accent: "#2f7d5b", accentSh: "#1f5a40", hairStyle: "topi", acc: ["lungi"], torsoW: 80,
  },
};

export const NAMES: Record<string, { bn: string; en: string; role: string }> = {
  raju: { bn: "রাজু", en: "Raju", role: "ক্রেতা / The Customer" },
  mamu: { bn: "মামু", en: "Mamu", role: "মোমোওয়ালা / The Momo Seller" },
  g1: { bn: "বাবুল", en: "Babul", role: "মাস্তান ১ / Goon 1" },
  g2: { bn: "টোকাই", en: "Tokai", role: "মাস্তান ২ / Goon 2" },
  g3: { bn: "লুঙ্গি-কালু", en: "Kalu", role: "মাস্তান ৩ / Goon 3" },
  barber: { bn: "নাপিত চাচা", en: "Barber Chacha", role: "দোকানি / Wig-shop owner" },
};

export type Who = "N" | "C" | "S";
export interface Line {
  id: string;
  who: Who;
  t0: number;
  t1: number;
  text: string; // {word} = yellow key word
  beat: number;
}

export const DURATION = 56;
export const SCENE2 = 36.0;

export const BEATS = [
  { t: 0, name: "গল্প শুরু", note: "Smiling storyteller · establishing walk-in" },
  { t: 5, name: "খাওয়া ও চমক", note: "Eating act → shock → the beating begins" },
  { t: 12, name: "রাগী চিৎকার", note: "Angry shouting, collar-grab, finger-jab" },
  { t: 18, name: "ধোলাই", note: "Emphatic gestures, comic beating" },
  { t: 23, name: "অপমানিত দোকানদার", note: "Insulted shopkeeper gathers his men" },
  { t: 30, name: "ধাওয়া", note: "Full-speed chase through the street" },
  { t: 36, name: "চুলের দোকান", note: "Shy, giggling discovery" },
  { t: 43, name: "আঙুল তুলে", note: "Shopkeeper points at the wig wall" },
  { t: 50, name: "শেষ কথা", note: "Calm punchline → hand on head, laughter" },
];

export const LINES: Line[] = [
  { id: "n1", who: "N", t0: 0.6, t1: 3.7, text: "একবার এক লোক {মোমো} খেতে গেল।", beat: 0 },
  { id: "n2a", who: "N", t0: 6.4, t1: 8.3, text: "তার মোমোতে একটা {চুল} বের হলো।", beat: 1 },
  { id: "n2b", who: "N", t0: 8.7, t1: 11.9, text: "সে মোমোওয়ালাকে {মারতে} লাগল, {প্রচণ্ড} মারল।", beat: 1 },
  { id: "c1", who: "C", t0: 12.5, t1: 17.7, text: "ওরে বাইনচোদ! আমার মোমোতে {চুল} এলো কীভাবে? মোমো বানাতে জানিস না?", beat: 2 },
  { id: "n3", who: "N", t0: 18.3, t1: 22.0, text: "এত মারল যে তাকে একদম {কুকুরের মতো} বানিয়ে দিল।", beat: 3 },
  { id: "s1", who: "S", t0: 23.6, t1: 29.6, text: "ঠিক আছে বাইনচোদ! একটা {চুল} বেরিয়েছে বলে আমার গাঁড় এত মারল? এবার আমি ওর গাঁড়ে {মজা} দেখাচ্ছি!", beat: 4 },
  { id: "n4", who: "N", t0: 30.1, t1: 35.6, text: "সে তিন-চারজন লোক নিয়ে {ধাওয়া} করল। লোকটা পালিয়ে একটা {চুলের দোকানে} ঢুকে গেল, এরাও ঢুকে গেল।", beat: 5 },
  { id: "n5", who: "N", t0: 37.3, t1: 42.7, text: "সেখানে গিয়ে দেখে, লোকটা একগাদা {চুলের} ওপর ঝুঁকে লুকিয়ে আছে।", beat: 6 },
  { id: "s2", who: "S", t0: 43.4, t1: 49.7, text: "ওরে বাইনচোদ! আমার মোমোতে একটা {চুল} বেরিয়েছে বলে তুই আমার গাঁড় এত মারলি? ওখানে দেখ কত {চুল}! ও চুল চাটতাছে!", beat: 7 },
  { id: "c2", who: "C", t0: 50.5, t1: 55.0, text: "দেখ ভাই, আমি {নীতির} পাকা মানুষ। এই চুলের ভেতর থেকে যদি {মোমো} বের হয়, তাহলে তোর মা চুদে দিবো, কুত্তা!", beat: 8 },
];
