export type StudioTab = "storyboard" | "characters" | "movement" | "script";
export type CharacterId = "goat" | "ifat" | "matiur";
export type MotionType = "Idle" | "Walk" | "Run" | "Jump" | "Act";
export type CameraType = "Slow push-in" | "Locked wide" | "Gentle tracking";

export interface SceneSettings {
  camera: CameraType;
  expression: string;
  intensity: number;
  ambient: boolean;
  blinking: boolean;
  gestures: boolean;
  lighting: "Golden sunlight" | "Cool daylight" | "Warm interior";
}

export interface Scene {
  id: string;
  title: string;
  act: string;
  start: number;
  end: number;
  location: string;
  direction: string;
  narration: string;
  caption: string;
  dialogue?: { character: string; text: string; at: number; until: number };
  settings: SceneSettings;
  color: string;
}

const baseSettings: SceneSettings = {
  camera: "Slow push-in",
  expression: "Delightfully unimpressed",
  intensity: 72,
  ambient: true,
  blinking: true,
  gestures: true,
  lighting: "Golden sunlight",
};

export const initialScenes: Scene[] = [
  {
    id: "scene-1",
    title: "The unlikely hero",
    act: "HOOK",
    start: 0,
    end: 4,
    location: "The goat market",
    direction:
      "The goat holds a knowing stare. Ifat strikes a victory pose beside him. A breeze catches the market awnings.",
    narration:
      "ইতিহাসে বড় বড় গোয়েন্দার নাম শুনেছেন। কিন্তু কখনো কি দেখেছেন... মাত্র একটা ছাগল, কোনো ইনভেস্টিগেশন ছাড়াই একটা আস্ত আমলাতান্ত্রিক সাম্রাজ্যকে কচুকাটা করে দিল?",
    caption: "দুদক যা পারল না...\nতা করল একটা ছাগল!",
    settings: { ...baseSettings },
    color: "#d39a58",
  },
  {
    id: "scene-2",
    title: "A little too much flex",
    act: "BUILDUP",
    start: 4,
    end: 22,
    location: "The goat market",
    direction:
      "Ifat raises his phone for a selfie and proudly points to the goat. The goat answers with a spectacular side-eye. Its bell follows the movement.",
    narration:
      "২০২৪-এর কোরবানি। তরুণ ইফাত ভাবল, হাটে এসে ফেসবুকের পাবলিককে একটু গরিব প্রমাণ করা যাক! পনেরো লাখের ছাগল বারো লাখে কিনে সে দিল চরম ভাব। সে ভেবেছিল সবাই বলবে—ব্রো ইজ রিচ! কিন্তু সে ভুলে গিয়েছিল, এটা বাংলাদেশ... এখানে পাবলিক নিজের ইনকাম ট্যাক্স না দিলেও, অন্যের বাপের ট্যাক্সের হিসেব ঠিকই বের করে ফেলে!",
    caption: "একটু শো-অফ...\nঅনেক বড় ঝামেলা।",
    dialogue: {
      character: "Ifat",
      text: "পনেরো লাখের ছাগল, বারো লাখে পেয়ে গেছি!",
      at: 16,
      until: 20,
    },
    settings: {
      ...baseSettings,
      camera: "Gentle tracking",
      expression: "Unreasonably confident",
    },
    color: "#b97842",
  },
  {
    id: "scene-3",
    title: "The internet does the math",
    act: "OPEN LOOP",
    start: 22,
    end: 46,
    location: "The office",
    direction:
      "A calculator, a viral video, and a very inconvenient question. Matiur checks his phone, recoils, and nearly drops his coffee.",
    narration:
      "ভিডিও নিমেষেই ভাইরাল! পাবলিক ছাগল দেখা বাদ দিয়ে বাবার পকেটের সাইজ মাপা শুরু করল। খোঁজ নিয়ে জানা গেল—ইফাতের শ্রদ্ধেয় পিতা আর কেউ নন, স্বয়ং সরকারের রাজস্ব বিভাগের বড় কর্তা মতিউর রহমান! ব্যস! মানুষ হিসেব মেলাতে বসল—সরকারি গ্রেডের বেতন দিয়ে যদি ছেলে ব্রেকফাস্টের মতো কোটি টাকার ছাগল কেনে, তবে ঘরের ড্রয়ারে কি তারা কাঁচা টাকার তোশক বানিয়ে ঘুমায়?",
    caption: "বাবার বেতন কত?\nছাগলের চেয়ে কম?!",
    settings: {
      ...baseSettings,
      expression: "A very bad realisation",
      lighting: "Cool daylight",
    },
    color: "#739599",
  },
  {
    id: "scene-4",
    title: "“Not my son.”",
    act: "THE DENIAL",
    start: 46,
    end: 72,
    location: "The press conference",
    direction:
      "A forest of microphones. One desperate denial. Matiur crosses both arms, then holds the expression while the cameras keep flashing.",
    narration:
      "আর ঠিক তখনই ঘটল ইতিহাসের সেরা ট্র্যাজেডি! প্রেস কনফারেন্সে এসে বাবা সোজা ঘোষণা দিলেন—ও তো আমার ছেলেই না! বাপরে বাপ! ছাগল বাঁচাতে গিয়ে বাপ একেবারে লাইভ টিভিতে নিজের রক্তকেই পাইরেটেড কপি বানিয়ে দিল! কিন্তু ইন্টারনেটের যুগে পাবলিকের মেমোরি তো আর ছাগলের মতো দুর্বল নয়! ফাঁস হয়ে গেল—ছেলে ওনারই, শুধু স্ত্রী ছিলেন সেকেন্ড এডিশন!",
    caption: "লাইভ টিভিতে\nসম্পর্ক আনফলো!",
    dialogue: {
      character: "Matiur",
      text: "ও আমার ছেলে না!",
      at: 51,
      until: 54,
    },
    settings: {
      ...baseSettings,
      expression: "Desperately in denial",
      lighting: "Cool daylight",
    },
    color: "#668487",
  },
  {
    id: "scene-5",
    title: "An empire unravels",
    act: "THE REVEAL",
    start: 72,
    end: 102,
    location: "The office corridor",
    direction:
      "Matiur walks out carrying a heavy cardboard box. His shoulders sink under the weight. Paperwork flutters. Then: a receipt for an advance, not a sale.",
    narration:
      "শুরু হলো তদন্তের সুনামি। একে একে বের হয়ে এলো রিসোর্ট, পার্ক আর ব্যাংক ব্যালেন্সের মহাকাব্য! পদ গেল, ইজ্জত গেল, শান্তিতে অবসরে যাওয়ার স্বপ্নটাও বুড়িগঙ্গায় ভেসে গেল। কিন্তু নাটকের আসল টুইস্টটা শুনবেন? যে ছাগলের জন্য রাজত্ব ধ্বংস হলো, বাবা ছেলেকে অস্বীকার করল—সেই ছাগলটা শেষ পর্যন্ত কেনাই হয়নি! দেওয়া হয়েছিল মাত্র এক লাখ টাকা বায়না! অর্থাৎ—এক লাখের ট্রেলার দেখতে গিয়ে পুরো বিলিয়ন ডলারের সিনেমা ফ্লপ!",
    caption: "টুইস্ট: ছাগল কিন্তু\nকেনাই হয়নি!",
    settings: {
      ...baseSettings,
      camera: "Gentle tracking",
      expression: "Quietly devastated",
      lighting: "Cool daylight",
    },
    color: "#7c9294",
  },
  {
    id: "scene-6",
    title: "The goat gets the last laugh",
    act: "THE LAST LAUGH",
    start: 102,
    end: 118,
    location: "The goat market",
    direction:
      "Back to the market. No carpet. No Ifat. Just one spectacularly unbothered goat, a pair of handcuffs, and a perfectly timed wink.",
    narration:
      "পনেরো লাখের ফুটানি দেখাতে গিয়ে—বাবা হারালেন গদি, ছেলে হারাল বংশপরিচয়, আর ছাগলটা? সে আজও হাটে দাঁড়িয়ে হাসছে। তাই জীবনে শো-অফ করার আগে ভাববেন... আপনার অহংকারের বেলুন ফুটো করতে কিন্তু বড় কোনো অস্ত্রের দরকার নেই, স্রেফ একটা সাধারণ ছাগলই যথেষ্ট! কী মনে হয়—এই নাটকের সেরা কমেডিয়ান কে? বাপ, বেটা, নাকি ছাগল? কমেন্টে জানান!",
    caption: "বাপ কা বেটা?\nছাগল কা কেরামতি!",
    settings: { ...baseSettings, expression: "The last laugh", intensity: 88 },
    color: "#d7ab62",
  },
  {
    id: "scene-7",
    title: "A very real comedy",
    act: "END CARD",
    start: 118,
    end: 120,
    location: "The goat market",
    direction:
      "The goat gives the camera one final look. The world keeps moving behind him. The story loops back to where it all began.",
    narration: "কী মনে হয়—এই নাটকের সেরা কমেডিয়ান কে? বাপ, বেটা, নাকি ছাগল?",
    caption: "বাস্তব যখন সিনেমার\nচেয়েও ড্রামাটিক!",
    settings: { ...baseSettings, expression: "The last laugh" },
    color: "#c89250",
  },
];

export const characters = [
  {
    id: "goat" as const,
    name: "The G.O.A.T.",
    role: "The accidental investigator",
    color: "#e9c58b",
    description: "Royal ears. A philosopher’s stare. Absolutely no regrets.",
    colors: ["#f1e5c9", "#c6ad7c", "#db5037", "#d9a743", "#342c27"],
  },
  {
    id: "ifat" as const,
    name: "Ifat",
    role: "The clout chaser",
    color: "#e8a17c",
    description:
      "An expensive shirt, a camera-ready smile, and too much confidence.",
    colors: ["#bc7e4e", "#272724", "#e88854", "#284d4d", "#f5e8c9"],
  },
  {
    id: "matiur" as const,
    name: "Matiur",
    role: "The bureaucrat",
    color: "#8bafb0",
    description:
      "An immaculate suit. A practiced smile. A very inconvenient notification.",
    colors: ["#bc8c68", "#ddd6bd", "#344d58", "#b66c51", "#293338"],
  },
];

export const timecode = (seconds: number, frames = false) => {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const secs = Math.floor(safe % 60)
    .toString()
    .padStart(2, "0");
  return `${mins}:${secs}${
    frames
      ? `:${Math.floor((safe % 1) * 60)
          .toString()
          .padStart(2, "0")}`
      : ""
  }`;
};

export const sceneAtTime = (scenes: Scene[], time: number) =>
  scenes.findIndex((s) => time >= s.start && time < s.end);
