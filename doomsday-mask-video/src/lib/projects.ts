import type { CamKey, Cue, Line, Panel, Project, Shot } from "./anim";

const full = (z = 1, fx = 540, fy = 960): CamKey => ({ fx, fy, z });
const cam = (a: CamKey, b: CamKey) => ({ from: a, to: b });

// ───────────── ৯০ সেকেন্ডের ফিল্ম ─────────────
const peterK = (x = 290, s = 1.5) => ({ id: "peter" as const, x, y: 1560, s, kneel: true });
const doomAt = (x = 790, s = 1.7) => ({ id: "doom" as const, x, y: 1560, s });

const battle = (c?: Panel["cam"]): Panel => ({ bg: "battle", cast: [peterK(), doomAt()], cam: c });

const doomsdayShots: Shot[] = [
  // [00:00–00:06] 🔥 THE THUMB-STOPPER HOOK — জ্বলন্ত ধ্বংসস্তূপ, সবুজ ধোঁয়া,
  // ডুমের পায়ের নিচে থরের রক্তাক্ত হাতুড়ি, ধাতব হাত মুখোশের দিকে উঠছে
  { t0: 0, t1: 6, panels: [{ bg: "ruins", cast: [{ id: "doom", x: 540, y: 1560, s: 1.75 }], props: [{ k: "hammer", x: 380, y: 1590, s: 1.1 }], cam: cam(full(1, 540, 960), full(1.35, 540, 800)) }] },
  // [00:06–00:26] ⚔️ THE FALL OF EARTH-616 — ফাস্ট কাটস
  { t0: 6, t1: 10, panels: [{ bg: "compound", cast: [{ id: "strange", x: 540, y: 1560, s: 1.8 }], props: [{ k: "shield", x: 540, y: 1000, s: 1.6, t0: 6.5, t1: 9.8 }], cam: cam(full(1), full(1.15, 540, 1000)) }] },
  { t0: 10, t1: 14, panels: [{ bg: "city", cast: [], props: [{ k: "shieldHalves", x: 540, y: 1480, s: 1.6 }], cam: cam(full(1), full(1.2, 540, 1250)) }] },
  { t0: 14, t1: 20, panels: [{ bg: "timeline", cast: [{ id: "strange", x: 540, y: 1560, s: 1.8 }] }] },
  { t0: 20, t1: 26, panels: [{ bg: "incursion", cast: [{ id: "doom", x: 540, y: 1780, s: 1.7 }], cam: cam(full(1), full(1.1, 540, 1000)) }] },
  // [00:26–00:42] ⚡ THE MASK OFF — twist ২৮ সেকেন্ডে
  { t0: 26, t1: 28, panels: [battle(cam(full(1), full(1.25, 700, 900)))] },
  { t0: 28, t1: 31.4, panels: [battle(cam(full(1.9, 790, 700), full(2.8, 790, 650)))] },
  { t0: 31.4, t1: 36, panels: [battle(cam(full(2.3, 290, 990), full(2.6, 290, 985)))] },
  { t0: 36, t1: 42, panels: [battle(cam(full(1.1, 560, 960), full(1, 540, 960)))] },
  // [00:42–01:05] 📖 THE TRAGIC ORIGIN — আর্থ-৮৩৮ ফ্ল্যাশব্যাক
  { t0: 42, t1: 52, panels: [{ bg: "flash", cast: [{ id: "doom", x: 730, y: 1560, s: 1.6 }], props: [{ k: "dust", x: 270, y: 1560, t0: 44, t1: 50 }], cam: cam(full(1), full(1.1, 560, 1000)) }] },
  { t0: 52, t1: 55.5, panels: [{ bg: "darkhold", cast: [{ id: "doom", x: 540, y: 1560, s: 1.8 }] }] },
  { t0: 55.5, t1: 59, panels: [{ bg: "throne", cast: [{ id: "doom", x: 540, y: 1560, s: 1.8 }], cam: cam(full(1), full(1.25, 540, 900)) }] },
  { t0: 59, t1: 65, panels: [battle(cam(full(1), full(1.5, 720, 820)))] },
  // [01:05–01:18] 💣 THE ULTIMATE THREAT — ইনকার্শন ৬০ সেকেন্ড দূরে
  { t0: 65, t1: 71.5, panels: [{ bg: "rip", timer: true, cast: [{ id: "doom", x: 540, y: 1560, s: 1.9 }] }] },
  { t0: 71.5, t1: 76, panels: [{ bg: "rip", timer: true, cast: [peterK(430, 1.9), { id: "doom", x: 870, y: 1500, s: 1.1 }], cam: cam(full(1), full(1.3, 480, 1100)) }] },
  // [01:18–01:28] ⚖️ THE BRUTAL CHOICE — স্প্লিট স্ক্রিন
  {
    t0: 76, t1: 86.2,
    panels: [
      { bg: "warm", rect: { x: 0, y: 0, w: 1080, h: 960 }, cast: [{ id: "tony", x: 540, y: 1280, s: 2 }], cam: cam(full(1.5, 540, 480), full(1.62, 540, 480)) },
      { bg: "crimson", rect: { x: 0, y: 960, w: 1080, h: 960 }, cast: [{ id: "doom", x: 540, y: 1913, s: 2, redEyes: true }], cam: cam(full(1.5, 540, 480), full(1.62, 540, 480)) },
      { bg: "battle", circle: { cx: 540, cy: 960, r: 230 }, cast: [{ id: "strange", x: 540, y: 1560, s: 2 }], cam: cam(full(2.3, 540, 500), full(2.5, 540, 500)) },
    ],
  },
  // [01:28–01:30] 🎯 VIRAL OUTRO & SEAMLESS LOOP — কালো চোখের মণিতে জুম, কাট টু ব্ল্যাক
  { t0: 86.2, t1: 88.4, panels: [{ bg: "battle", cast: [peterK(290, 1.5), doomAt(850, 1.7)], cam: cam(full(1.05, 540, 960), full(1.35, 640, 900)) }] },
  { t0: 88.4, t1: 90, panels: [{ bg: "battle", cast: [peterK(290, 1.5), doomAt(850, 1.7)], cam: cam(full(1.35, 640, 900), { fx: 760, fy: 640, z: 15, follow: { id: "doom", lx: -27, ly: -544 } }) }] },
];

const doomsdayCues: Cue[] = [
  { c: "doom", t0: 0, emo: "cold", look: "cam" },
  { c: "doom", t0: 0.6, t1: 2.2, head: "down" },
  { c: "doom", t0: 3.1, blink: true },
  { c: "doom", t0: 3.2, t1: 6, g: "maskUp" },
  { c: "strange", t0: 6.2, emo: "fear" },
  { c: "strange", t0: 6.5, t1: 9.9, g: "stop" },
  { c: "strange", t0: 8.1, blink: true },
  { c: "strange", t0: 8.4, t1: 9.6, head: "back" },
  { c: "strange", t0: 14.2, emo: "thinking" },
  { c: "strange", t0: 14.5, t1: 17.4, g: "chin" },
  { c: "strange", t0: 15.5, t1: 16.8, head: "nod" },
  { c: "strange", t0: 17.6, t1: 18.9, head: "shake" },
  { c: "strange", t0: 18.2, emo: "shocked", blink: true },
  { c: "strange", t0: 18.8, t1: 20, g: "facepalm" },
  { c: "doom", t0: 20, emo: "cold" },
  { c: "doom", t0: 21, t1: 25.6, g: "raiseArms" },
  { c: "doom", t0: 22.5, t1: 24.5, head: "up" },
  { c: "peter", t0: 26, emo: "cry", look: "R" },
  { c: "peter", t0: 26, t1: 28.2, g: "aim", side: "R" },
  { c: "doom", t0: 26, emo: "cold", look: "L" },
  { c: "doom", t0: 26.9, t1: 28, g: "maskUp" },
  { c: "doom", t0: 28, t1: 29.4, g: "maskOff" },
  { c: "doom", t0: 28.9, blink: true },
  { c: "doom", t0: 29.5, t1: 31.3, mouth: "press" },
  { c: "peter", t0: 28.1, emo: "shocked" },
  { c: "peter", t0: 28.2, t1: 31, g: "freeze" },
  { c: "peter", t0: 28.2, t1: 29.4, head: "back" },
  { c: "peter", t0: 29.6, blink: true },
  { c: "peter", t0: 31.6, t1: 34.6, g: "gasp" },
  { c: "peter", t0: 33, t1: 35, head: "shake" },
  { c: "peter", t0: 34.2, emo: "cry", blink: true },
  { c: "doom", t0: 37, t1: 38.6, head: "tilt" },
  { c: "doom", t0: 38.6, t1: 41, mouth: "press" },
  { c: "doom", t0: 43.4, emo: "shocked", look: "L" },
  { c: "doom", t0: 44, t1: 47.6, g: "freeze" },
  { c: "doom", t0: 47.6, emo: "cry", blink: true },
  { c: "doom", t0: 48, t1: 51.4, g: "heart" },
  { c: "doom", t0: 48, t1: 50.6, head: "down" },
  { c: "doom", t0: 52, emo: "angry", look: "cam", blink: true },
  { c: "doom", t0: 52, t1: 55.4, g: "book" },
  { c: "doom", t0: 55.5, emo: "smirk" },
  { c: "doom", t0: 56, t1: 58.8, mouth: "grin" },
  { c: "doom", t0: 56.6, t1: 58.8, g: "raiseArms" },
  { c: "doom", t0: 59, emo: "cold", look: "L" },
  { c: "doom", t0: 59.3, emo: "sad" },
  { c: "doom", t0: 60, t1: 61.7, g: "heart" },
  { c: "doom", t0: 61.9, t1: 63, g: "point", side: "L" },
  { c: "doom", t0: 63.1, emo: "angry" },
  { c: "doom", t0: 63.2, t1: 64.3, g: "fist" },
  { c: "doom", t0: 64.4, emo: "sad" },
  { c: "doom", t0: 64.4, t1: 65, g: "heart" },
  { c: "peter", t0: 59, emo: "cry", look: "R" },
  { c: "peter", t0: 61.5, t1: 63, head: "shake" },
  { c: "peter", t0: 62.8, blink: true },
  { c: "doom", t0: 65.2, emo: "angry", look: "cam" },
  { c: "doom", t0: 65.5, t1: 71.2, g: "raiseArms" },
  { c: "doom", t0: 67, t1: 69, head: "up" },
  { c: "peter", t0: 71.5, emo: "cry", look: "down" },
  { c: "peter", t0: 71.8, t1: 86, g: "switch" },
  { c: "peter", t0: 73.5, blink: true },
  { c: "doom", t0: 71.5, emo: "cold", look: "L" },
  { c: "doom", t0: 72, t1: 73.4, head: "tilt" },
  { c: "peter", t0: 75.2, look: "R" },
  { c: "strange", t0: 76, emo: "fear", look: "cam" },
  { c: "strange", t0: 76.3, t1: 77.8, g: "stop" },
  { c: "strange", t0: 78.4, t1: 80.4, g: "raiseFinger" },
  { c: "strange", t0: 80.7, t1: 83.5, g: "openPalms" },
  { c: "tony", t0: 76, emo: "happy" },
  { c: "tony", t0: 80, blink: true },
  { c: "tony", t0: 82, t1: 84, head: "tilt" },
  { c: "doom", t0: 76, emo: "angry", look: "cam" },
  { c: "doom", t0: 82, blink: true },
  { c: "doom", t0: 79, t1: 81, head: "tilt" },
  { c: "peter", t0: 86.2, emo: "cry", look: "R" },
  { c: "peter", t0: 88.4, blink: true },
  { c: "doom", t0: 86.2, emo: "cold", look: "L", dx: 0 },
  { c: "doom", t0: 86.4, dx: -100 },
  { c: "doom", t0: 87.6, t1: 89.9, head: "tilt" },
];

const doomsdayLines: Line[] = [
  { who: "narrator", t0: 0.3, t1: 5.9, text: "মার্ভেল সিনেম্যাটিক ইউনিভার্সের সবচেয়ে বড় [[দুঃস্বপ্ন]] আজ সত্যি হতে যাচ্ছে… কারণ ডক্টর ডুম যখন ব্যাটেলগ্রাউন্ডে দাঁড়িয়ে তার [[মুখোশটা]] খুললো, পুরো মাল্টিভার্স [[থমকে]] গেল!" },
  { who: "narrator", t0: 6.3, t1: 13.6, text: "ক্যানসাস থেকে নিউ ইয়র্ক—অ্যাভেঞ্জার্সদের ডিফেন্স লাইন চোখের পলকে [[ধ্বংস]]। ক্যাপ্টেনের শিল্ড [[দু’টুকরো]], ওয়াকান্ডার টেকনোলজি অকেজো।" },
  { who: "narrator", t0: 13.8, t1: 19.5, text: "ডাক্তার স্ট্রেঞ্জের সব [[টাইমলাইন]] ক্যালকুলেশন ফেল করেছে।" },
  { who: "narrator", t0: 19.7, t1: 25.7, text: "কারণ এই ভিলেন কোনো এলিয়েন বা গড নয়—সে বিজ্ঞান আর [[ডার্ক ম্যাজিককে]] একসাথে মিশিয়ে তৈরি করেছে মাল্টিভার্সের সবচেয়ে বিধ্বংসী অস্ত্র।" },
  { who: "peter", t0: 26.1, t1: 27.6, text: "[[তুমি]] কে?" },
  { who: "narrator", t0: 31.6, t1: 41.9, text: "ঠিক [[২৮তম]] সেকেন্ডে ডুম তার মুখের মেটাল মাস্কটা খুলে ফেলল… আর পিটারের পায়ের নিচ থেকে পৃথিবী সরে গেল! সামনে দাঁড়িয়ে থাকা লোকটা আর কেউ নয়… [[টনি স্টার্ক]]! কিন্তু এ আমাদের চেনা [[আয়রন ম্যান]] নয়!" },
  { who: "narrator", t0: 42.2, t1: 58.8, text: "এ হলো অন্য এক ইউনিভার্সের টনি স্টার্ক। যে ইউনিভার্সে থ্যানোসকে থামাতে গিয়ে টনি [[ব্যর্থ]] হয়েছিল। চোখের সামনে নিজের মেয়ে মর্গ্যান আর পিটারকে [[ছাই]] হতে দেখে পাগল হয়ে যাওয়া এই টনি বিজ্ঞান ছেড়ে বেছে নেয় [[ডার্ক ম্যাজিক]]। সে জয় করে ল্যাটভেরিয়ার সিংহাসন, হয়ে ওঠে ‘[[ভিক্টর ভন ডুম]]’!" },
  { who: "doom", t0: 59.2, t1: 65, text: "আমি একবার সবাইকে বাঁচাতে গিয়ে আমার [[পরিবার]] হারিয়েছি, কিড। এবার পুরো মাল্টিভার্স [[পুড়িয়ে]] হলেও… আমি আমার [[মেয়েকে]] ফিরিয়ে আনবো!" },
  { who: "narrator", t0: 65.2, t1: 75.8, text: "ইনকার্শন শুরু হতে আর মাত্র [[এক মিনিট]] বাকি। পিটারের হাতের ওই সুইচে একটা চাপ দিলেই এই ভ্যারিয়েন্ট টনি সেকেন্ডে ভস্ম হয়ে যাবে এবং বেঁচে যাবে আর্থ-৬১৬। কিন্তু তখনই ডাক্তার স্ট্রেঞ্জ [[চিৎকার]] করে ওঠে—" },
  { who: "strange", t0: 76.1, t1: 83.8, text: "পিটার, ও ডুম হলেও ওর সোল আমাদের টনির সাথে [[কোয়ান্টাম লকড]]! ওকে মারলে আমাদের ইউনিভার্সের সেই হিরো টনি স্টার্কের অস্তিত্ব ইতিহাস থেকে [[চিরতরে মুছে]] যাবে—কেউ কোনোদিন জানবে না যে আয়রন ম্যান বলে কেউ কখনো ছিল!" },
  { who: "narrator", t0: 83.95, t1: 86.1, text: "আর না মারলে… আগামী [[৬০ সেকেন্ডে]] আমাদের পৃথিবী ছাই হয়ে যাবে!" },
  { who: "narrator", t0: 86.3, t1: 89.95, text: "নিজের পিতৃতুল্য মেন্টরের স্মৃতি চিরতরে মুছে দেবে, নাকি নিজের পৃথিবীকে মরতে দেখবে? তুমি পিটার হলে কোন সিদ্ধান্তটা নিতে? [[১ নাকি ২?]] কমেন্টে বলো… কারণ এই চরম মুহূর্তে—" },
];

const ticks = Array.from({ length: 25 }, (_, i) => ({ t: 65 + i, k: "tick" as const }));

export const DOOMSDAY: Project = {
  id: "doomsday",
  duration: 90,
  maskOffAt: 28,
  shots: doomsdayShots,
  cues: doomsdayCues,
  lines: doomsdayLines,
  sfx: [
    { t: 0.2, k: "crunch" }, { t: 0.35, k: "braam" },
    { t: 6.0, k: "siren" }, { t: 8.15, k: "glass" }, { t: 10, k: "boom" }, { t: 13.6, k: "whoosh" },
    { t: 20.6, k: "boom" }, { t: 24, k: "zap" }, { t: 25.6, k: "whoosh" },
    { t: 27.95, k: "mute" },
    { t: 28.5, k: "heartbeat" },
    { t: 31.4, k: "unmute" },
    { t: 44.2, k: "whisper" }, { t: 52, k: "boom" }, { t: 55.6, k: "braam" },
    { t: 65.3, k: "boom" }, { t: 66.5, k: "zap" }, { t: 68.5, k: "zap" }, { t: 70.5, k: "zap" },
    { t: 76, k: "braam" },
    { t: 88.2, k: "heartbeat" }, { t: 88.9, k: "whoosh" },
    ...ticks,
  ],
  moods: [
    { t: 0, m: "dark" }, { t: 6, m: "tense" }, { t: 14, m: "tragic" }, { t: 20, m: "dark" },
    { t: 26, m: "none" }, { t: 31.4, m: "dark" }, { t: 42, m: "tragic" }, { t: 52, m: "dark" },
    { t: 59, m: "tragic" }, { t: 65, m: "cyber" }, { t: 76, m: "tense" }, { t: 86.2, m: "cyber" },
  ],
  overlays: [
    { t0: 0, t1: 6, kind: "hook", text: "ডুমের মুখোশের নিচে এ কে?! 😱" },
    { t0: 80.8, t1: 86.2, kind: "options" },
  ],
};

export const DOOMSDAY_CHAPTERS = [
  { name: "হুক", t: 0 },
  { name: "পতন", t: 6 },
  { name: "মুখোশ", t: 26 },
  { name: "উৎস", t: 42 },
  { name: "হুমকি", t: 65 },
  { name: "পছন্দ", t: 76 },
  { name: "লুপ-শেষ", t: 86.2 },
];