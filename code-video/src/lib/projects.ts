import type { CamKey, Cue, Line, Panel, Project, Shot } from "./anim";

const full = (z = 1, fx = 540, fy = 960): CamKey => ({ fx, fy, z });
const cam = (a: CamKey, b: CamKey) => ({ from: a, to: b });

// ───────────── 90-second film ─────────────
const kiranK = (x = 290, s = 1.5) => ({ id: "kiran" as const, x, y: 1560, s, kneel: true });
const vantaAt = (x = 790, s = 1.7) => ({ id: "vanta" as const, x, y: 1560, s });

const battle = (c?: Panel["cam"]): Panel => ({ bg: "battle", cast: [kiranK(), vantaAt()], cam: c });

const filmShots: Shot[] = [
  { t0: 0, t1: 6, panels: [{ bg: "ruins", cast: [{ id: "vanta", x: 540, y: 1560, s: 1.75 }], props: [{ k: "hammer", x: 380, y: 1590, s: 1.1 }], cam: cam(full(1, 540, 960), full(1.35, 540, 800)) }] },
  { t0: 6, t1: 10, panels: [{ bg: "compound", cast: [{ id: "sorin", x: 540, y: 1560, s: 1.8 }], props: [{ k: "shield", x: 540, y: 1000, s: 1.6, t0: 6.5, t1: 9.8 }], cam: cam(full(1), full(1.15, 540, 1000)) }] },
  { t0: 10, t1: 14, panels: [{ bg: "city", cast: [], props: [{ k: "shieldHalves", x: 540, y: 1480, s: 1.6 }], cam: cam(full(1), full(1.2, 540, 1250)) }] },
  { t0: 14, t1: 20, panels: [{ bg: "timeline", cast: [{ id: "sorin", x: 540, y: 1560, s: 1.8 }] }] },
  { t0: 20, t1: 26, panels: [{ bg: "incursion", cast: [{ id: "vanta", x: 540, y: 1780, s: 1.7 }], cam: cam(full(1), full(1.1, 540, 1000)) }] },
  { t0: 26, t1: 28, panels: [battle(cam(full(1), full(1.25, 700, 900)))] },
  { t0: 28, t1: 31.4, panels: [battle(cam(full(1.9, 790, 700), full(2.8, 790, 650)))] },
  { t0: 31.4, t1: 36, panels: [battle(cam(full(2.3, 290, 990), full(2.6, 290, 985)))] },
  { t0: 36, t1: 42, panels: [battle(cam(full(1.1, 560, 960), full(1, 540, 960)))] },
  { t0: 42, t1: 52, panels: [{ bg: "flash", cast: [{ id: "vanta", x: 730, y: 1560, s: 1.6 }], props: [{ k: "dust", x: 270, y: 1560, t0: 44, t1: 50 }], cam: cam(full(1), full(1.1, 560, 1000)) }] },
  { t0: 52, t1: 55.5, panels: [{ bg: "darkhold", cast: [{ id: "vanta", x: 540, y: 1560, s: 1.8 }] }] },
  { t0: 55.5, t1: 59, panels: [{ bg: "throne", cast: [{ id: "vanta", x: 540, y: 1560, s: 1.8 }], cam: cam(full(1), full(1.25, 540, 900)) }] },
  { t0: 59, t1: 65, panels: [battle(cam(full(1), full(1.5, 720, 820)))] },
  { t0: 65, t1: 71.5, panels: [{ bg: "rip", timer: true, cast: [{ id: "vanta", x: 540, y: 1560, s: 1.9 }] }] },
  { t0: 71.5, t1: 76, panels: [{ bg: "rip", timer: true, cast: [kiranK(430, 1.9), { id: "vanta", x: 870, y: 1500, s: 1.1 }], cam: cam(full(1), full(1.3, 480, 1100)) }] },
  {
    t0: 76, t1: 86.2,
    panels: [
      { bg: "warm", rect: { x: 0, y: 0, w: 1080, h: 960 }, cast: [{ id: "arian", x: 540, y: 1560, s: 2 }], cam: cam(full(1.5, 540, 480), full(1.62, 540, 480)) },
      { bg: "crimson", rect: { x: 0, y: 960, w: 1080, h: 960 }, cast: [{ id: "vanta", x: 540, y: 1560, s: 2, redEyes: true }], cam: cam(full(1.5, 540, 480), full(1.62, 540, 480)) },
      { bg: "battle", circle: { cx: 540, cy: 960, r: 230 }, cast: [{ id: "sorin", x: 540, y: 1560, s: 2 }], cam: cam(full(2.3, 540, 500), full(2.5, 540, 500)) },
    ],
  },
  { t0: 86.2, t1: 88.4, panels: [{ bg: "battle", cast: [kiranK(290, 1.5), vantaAt(850, 1.7)], cam: cam(full(1.05, 540, 960), full(1.35, 640, 900)) }] },
  { t0: 88.4, t1: 90, panels: [{ bg: "battle", cast: [kiranK(290, 1.5), vantaAt(850, 1.7)], cam: cam(full(1.35, 640, 900), { fx: 760, fy: 640, z: 15, follow: { id: "vanta", lx: -27, ly: -544 } }) }] },
];

const filmCues: Cue[] = [
  // ── HOOK
  { c: "vanta", t0: 0, emo: "cold", look: "cam" },
  { c: "vanta", t0: 0.6, t1: 2.2, head: "down" },
  { c: "vanta", t0: 3.1, blink: true },
  { c: "vanta", t0: 3.2, t1: 6, g: "maskUp" },
  // ── SETUP
  { c: "sorin", t0: 6.2, emo: "fear" },
  { c: "sorin", t0: 6.5, t1: 9.9, g: "stop" },
  { c: "sorin", t0: 8.1, blink: true },
  { c: "sorin", t0: 8.4, t1: 9.6, head: "back" },
  { c: "sorin", t0: 14.2, emo: "thinking" },
  { c: "sorin", t0: 14.5, t1: 17.4, g: "chin" },
  { c: "sorin", t0: 15.5, t1: 16.8, head: "nod" },
  { c: "sorin", t0: 17.6, t1: 18.9, head: "shake" },
  { c: "sorin", t0: 18.2, emo: "shocked", blink: true },
  { c: "sorin", t0: 18.8, t1: 20, g: "facepalm" },
  { c: "vanta", t0: 20, emo: "cold" },
  { c: "vanta", t0: 21, t1: 25.6, g: "raiseArms" },
  { c: "vanta", t0: 22.5, t1: 24.5, head: "up" },
  // ── MASK OFF
  { c: "kiran", t0: 26, emo: "cry", look: "R" },
  { c: "kiran", t0: 26, t1: 28.2, g: "aim", side: "R" },
  { c: "vanta", t0: 26, emo: "cold", look: "L" },
  { c: "vanta", t0: 26.9, t1: 28, g: "maskUp" },
  { c: "vanta", t0: 28, t1: 29.4, g: "maskOff" },
  { c: "vanta", t0: 28.9, blink: true },
  { c: "vanta", t0: 29.5, t1: 31.3, mouth: "press" },
  { c: "kiran", t0: 28.1, emo: "shocked" },
  { c: "kiran", t0: 28.2, t1: 31, g: "freeze" },
  { c: "kiran", t0: 28.2, t1: 29.4, head: "back" },
  { c: "kiran", t0: 29.6, blink: true },
  { c: "kiran", t0: 31.6, t1: 34.6, g: "gasp" },
  { c: "kiran", t0: 33, t1: 35, head: "shake" },
  { c: "kiran", t0: 34.2, emo: "cry", blink: true },
  { c: "vanta", t0: 37, t1: 38.6, head: "tilt" },
  { c: "vanta", t0: 38.6, t1: 41, mouth: "press" },
  // ── ORIGIN
  { c: "vanta", t0: 43.4, emo: "shocked", look: "L" },
  { c: "vanta", t0: 44, t1: 47.6, g: "freeze" },
  { c: "vanta", t0: 47.6, emo: "cry", blink: true },
  { c: "vanta", t0: 48, t1: 51.4, g: "heart" },
  { c: "vanta", t0: 48, t1: 50.6, head: "down" },
  { c: "vanta", t0: 52, emo: "angry", look: "cam", blink: true },
  { c: "vanta", t0: 52, t1: 55.4, g: "book" },
  { c: "vanta", t0: 55.5, emo: "smirk" },
  { c: "vanta", t0: 56, t1: 58.8, mouth: "grin" },
  { c: "vanta", t0: 56.6, t1: 58.8, g: "raiseArms" },
  // ── VANTA'S LINE
  { c: "vanta", t0: 59, emo: "cold", look: "L" },
  { c: "vanta", t0: 59.3, emo: "sad" },
  { c: "vanta", t0: 60, t1: 61.7, g: "heart" },
  { c: "vanta", t0: 61.9, t1: 63, g: "point", side: "L" },
  { c: "vanta", t0: 63.1, emo: "angry" },
  { c: "vanta", t0: 63.2, t1: 64.3, g: "fist" },
  { c: "vanta", t0: 64.4, emo: "sad" },
  { c: "vanta", t0: 64.4, t1: 65, g: "heart" },
  { c: "kiran", t0: 59, emo: "cry", look: "R" },
  { c: "kiran", t0: 61.5, t1: 63, head: "shake" },
  { c: "kiran", t0: 62.8, blink: true },
  // ── THREAT
  { c: "vanta", t0: 65.2, emo: "angry", look: "cam" },
  { c: "vanta", t0: 65.5, t1: 71.2, g: "raiseArms" },
  { c: "vanta", t0: 67, t1: 69, head: "up" },
  { c: "kiran", t0: 71.5, emo: "cry", look: "down" },
  { c: "kiran", t0: 71.8, t1: 86, g: "switch" },
  { c: "kiran", t0: 73.5, blink: true },
  { c: "vanta", t0: 71.5, emo: "cold", look: "L" },
  { c: "vanta", t0: 72, t1: 73.4, head: "tilt" },
  { c: "kiran", t0: 75.2, look: "R" },
  // ── CHOICE
  { c: "sorin", t0: 76, emo: "fear", look: "cam" },
  { c: "sorin", t0: 76.3, t1: 77.8, g: "stop" },
  { c: "sorin", t0: 78.4, t1: 80.4, g: "raiseFinger" },
  { c: "sorin", t0: 80.7, t1: 83.5, g: "openPalms" },
  { c: "arian", t0: 76, emo: "happy" },
  { c: "arian", t0: 80, blink: true },
  { c: "arian", t0: 82, t1: 84, head: "tilt" },
  { c: "vanta", t0: 76, emo: "angry", look: "cam" },
  { c: "vanta", t0: 82, blink: true },
  { c: "vanta", t0: 79, t1: 81, head: "tilt" },
  // ── OUTRO
  { c: "kiran", t0: 86.2, emo: "cry", look: "R" },
  { c: "kiran", t0: 88.4, blink: true },
  { c: "vanta", t0: 86.2, emo: "cold", look: "L", dx: 0 },
  { c: "vanta", t0: 86.4, dx: -100 },
  { c: "vanta", t0: 87.6, t1: 89.9, head: "tilt" },
];

const filmLines: Line[] = [
  { who: "narrator", t0: 0.3, t1: 4.0, text: "[[মহাবিশ্বের]] সবচেয়ে বড় [[দুঃস্বপ্ন]] আজ সত্যি হতে চলেছে…" },
  { who: "narrator", t0: 4.0, t1: 7.8, text: "লর্ড ভ্যান্টা যুদ্ধক্ষেত্রে দাঁড়িয়ে মুখোশ খুলতেই গোটা মাল্টিভার্স [[থমকে]] গেল!" },
  { who: "narrator", t0: 7.8, t1: 11.5, text: "বিকন কম্পাউন্ড থেকে নিউ ঢাকা—রক্ষীদের প্রতিরক্ষা-সারি চোখের পলকে [[ধ্বংস]] হয়ে গেল।" },
  { who: "narrator", t0: 11.5, t1: 14.5, text: "বীরদের ঢাল [[দুই টুকরো]], রক্ষাকবচ প্রযুক্তি অকেজো।" },
  { who: "narrator", t0: 14.5, t1: 17.8, text: "ডক্টর সোরিনের সব সময়রেখার হিসাব ব্যর্থ হলো।" },
  { who: "narrator", t0: 17.8, t1: 22.5, text: "এই ভিলেন কোনো ভিনগ্রহী প্রাণী বা দেবতা নয়—সে বিজ্ঞান আর [[কালোজাদু]] মিশিয়ে তৈরি করেছে" },
  { who: "narrator", t0: 22.5, t1: 26.1, text: "মাল্টিভার্সের সবচেয়ে বিধ্বংসী অস্ত্র। কিরণ শুধু জিজ্ঞেস করল—" },
  { who: "kiran", t0: 26.1, t1: 27.6, text: "[[তুমি]] কে?" },

  { who: "narrator", t0: 31.6, t1: 33.5, text: "ঠিক [[আটাশতম]] সেকেন্ডে ভ্যান্টা তার মুখোশ খুলে ফেলল।" },
  { who: "narrator", t0: 33.5, t1: 35.3, text: "কিরণ স্তব্ধ হয়ে গেল। সামনে দাঁড়ানো লোকটি আর কেউ নয়—" },
  { who: "narrator", t0: 35.3, t1: 37.4, text: "তার মেন্টর, [[আরিয়ান রায়]]!" },
  { who: "narrator", t0: 37.4, t1: 39.3, text: "কিন্তু এ আমাদের চেনা আরিয়ান নয়।" },
  { who: "narrator", t0: 39.3, t1: 42.0, text: "সে এসেছে অন্য এক মহাবিশ্ব থেকে—যেখানে তার পরিকল্পনা [[ব্যর্থ]] হয়েছিল।" },
  { who: "narrator", t0: 42.2, t1: 46.0, text: "সেই মহাবিশ্বে পরিবারকে হারিয়ে শোকে ভেঙে পড়ে আরিয়ান।" },
  { who: "narrator", t0: 46.0, t1: 49.7, text: "বিজ্ঞান ছেড়ে সে বেছে নেয় [[কালোজাদু]]।" },
  { who: "narrator", t0: 49.7, t1: 54.0, text: "ভার্দোনিয়ার সিংহাসন জয় করে, হয়ে ওঠে লর্ড ভ্যান্টা।" },
  { who: "narrator", t0: 54.0, t1: 58.8, text: "এবার সে পুরো মাল্টিভার্সের নিয়ম বদলে দিতে চলেছে।" },

  { who: "vanta", t0: 59.2, t1: 61.2, text: "আমি একবার সবাইকে বাঁচাতে গিয়ে আমার [[পরিবার]] হারিয়েছি, কিড।" },
  { who: "vanta", t0: 61.2, t1: 63.0, text: "এবার পুরো মাল্টিভার্স [[পুড়িয়ে]] হলেও—" },
  { who: "vanta", t0: 63.0, t1: 65.0, text: "আমি আমার [[মেয়েকে]] ফিরিয়ে আনব!" },

  { who: "narrator", t0: 65.2, t1: 68.0, text: "ইনকার্শন শুরু হতে আর মাত্র [[এক মিনিট]] বাকি।" },
  { who: "narrator", t0: 68.0, t1: 71.8, text: "কিরণের সুইচে চাপ দিলেই ভ্যান্টা ধ্বংস হবে, আর্থ-সেভেন বেঁচে যাবে।" },
  { who: "narrator", t0: 71.8, t1: 74.0, text: "কিন্তু ডক্টর সোরিন চিৎকার করে উঠলেন—" },
  { who: "sorin", t0: 74.0, t1: 77.0, text: "কিরণ, ভ্যান্টা হলেও ওর আত্মা আমাদের আরিয়ানের সঙ্গে [[কোয়ান্টাম-বন্ধনে]] বাঁধা!" },
  { who: "sorin", t0: 77.0, t1: 80.5, text: "ওকে মারলে আমাদের মহাবিশ্বের হিরো আরিয়ান রায় ইতিহাস থেকে [[চিরতরে মুছে]] যাবে—" },
  { who: "sorin", t0: 80.5, t1: 83.8, text: "কেউ কোনো দিন জানবেও না যে সে ছিল!" },

  { who: "narrator", t0: 83.95, t1: 86.0, text: "না মারলে, [[ষাট সেকেন্ডেই]] আমাদের পৃথিবী ছাই!" },
  { who: "narrator", t0: 86.0, t1: 88.0, text: "নিজের পিতৃতুল্য মেন্টরকে বাঁচাবে, নাকি পৃথিবীকে?" },
  { who: "narrator", t0: 88.0, t1: 89.95, text: "তুমি হলে—এক, না দুই? কমেন্টে বলো!" },
];

const ticks = Array.from({ length: 25 }, (_, i) => ({ t: 65 + i, k: "tick" as const }));

export const FILM: Project = {
  id: "film",
  duration: 90,
  maskOffAt: 28,
  shots: filmShots,
  cues: filmCues,
  lines: filmLines,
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
    { t0: 0, t1: 6, kind: "hook", text: "ভ্যান্টার মুখোশের নিচে কে?" },
    { t0: 80.8, t1: 90, kind: "options" },
  ],
};

// ───────────── “ডুমসডে: বাবার শেষ উপহার” — alternate 90-second film ─────────────
// Reuses the original cel-shaded rigs: Doom=vanta, Tony=arian, Peter=kiran,
// Strange=sorin. Project-local theme/presentation names keep the first film intact.
const peterK = (x = 290, s = 1.5) => ({ id: "kiran" as const, x, y: 1560, s, kneel: true });
const doomAt = (x = 790, s = 1.7) => ({ id: "vanta" as const, x, y: 1560, s });
const upoharBattle = (c?: Panel["cam"]): Panel => ({ bg: "battle", cast: [peterK(), doomAt()], cam: c });

const upoharShots: Shot[] = [
  { t0: 0, t1: 5, panels: [{ bg: "ruins", cast: [doomAt(650, 1.3)], props: [{ k: "tornMask", x: 390, y: 1480, s: 1.05 }, { k: "helmet", x: 850, y: 1210, s: .9 }], cam: cam(full(1, 540, 960), full(1.2, 560, 900)) }] },
  { t0: 5, t1: 10, panels: [{ bg: "compound", cast: [{ id: "sorin", x: 540, y: 1560, s: 1.8 }], props: [{ k: "shield", x: 540, y: 1000, s: 1.6, t0: 5.5, t1: 9.8 }], cam: cam(full(1), full(1.15, 540, 1000)) }] },
  { t0: 10, t1: 15, panels: [{ bg: "city", cast: [doomAt(790, 1.45), { id: "sorin", x: 300, y: 1560, s: 1.25, kneel: true }], props: [{ k: "shield", x: 540, y: 1030, s: 1.25, t0: 10.2, t1: 14.8 }], cam: cam(full(1), full(1.18, 560, 1120)) }] },
  { t0: 15, t1: 21, panels: [{ bg: "incursion", cast: [doomAt(540, 1.7)], cam: cam(full(1), full(1.12, 540, 1000)) }] },
  { t0: 21, t1: 26, panels: [upoharBattle(cam(full(1), full(1.3, 680, 950)))] },
  { t0: 26, t1: 29, panels: [upoharBattle(cam(full(1.9, 790, 700), full(2.7, 790, 650)))] },
  { t0: 29, t1: 33, panels: [upoharBattle(cam(full(2.2, 290, 990), full(2.5, 290, 985)))] },
  { t0: 33, t1: 43, panels: [
    { bg: "warm", rect: { x: 0, y: 0, w: 1080, h: 960 }, cast: [{ id: "arian", x: 540, y: 1560, s: 2 }], cam: cam(full(1.5, 540, 480), full(1.62, 540, 480)) },
    { bg: "darkhold", rect: { x: 0, y: 960, w: 1080, h: 960 }, cast: [doomAt(540, 1.8)], props: [{ k: "dust", x: 300, y: 1560, t0: 35, t1: 42 }], cam: cam(full(1.5, 540, 480), full(1.62, 540, 480)) },
    { bg: "battle", circle: { cx: 540, cy: 960, r: 230 }, cast: [{ id: "kiran", x: 540, y: 1560, s: 2 }], cam: cam(full(2.3, 540, 500), full(2.5, 540, 500)) },
  ] }, 
  { t0: 43, t1: 47, panels: [{ bg: "darkhold", cast: [doomAt(540, 1.8)], cam: cam(full(1.05, 540, 960), full(1.4, 540, 890)) }] },
  { t0: 47, t1: 52, panels: [upoharBattle(cam(full(1), full(1.55, 720, 820)))] },
  { t0: 52, t1: 60, panels: [{ bg: "rip", timer: true, cast: [peterK(320, 1.6), doomAt(800, 1.75)], cam: cam(full(1), full(1.2, 600, 950)) }] },
  { t0: 60, t1: 63, panels: [{ bg: "rip", timer: true, cast: [peterK(320, 1.65), doomAt(820, 1.55)], props: [{ k: "dagger", x: 230, y: 1260, s: 1.05 }], cam: cam(full(1.02, 540, 980), full(1.18, 540, 940)) }] },
  { t0: 63, t1: 66.4, panels: [{ bg: "rip", timer: true, cast: [{ id: "sorin", x: 540, y: 1560, s: 2 }], props: [{ k: "dagger", x: 820, y: 1320, s: .8 }], cam: cam(full(1.55, 540, 980), full(1.85, 540, 940)) }] },
  { t0: 66.4, t1: 72, panels: [{ bg: "rip", timer: true, cast: [peterK(260, 1.4), { id: "sorin", x: 560, y: 1560, s: 1.15 }, doomAt(850, 1.45)], props: [{ k: "dagger", x: 210, y: 1280, s: 1 }], cam: cam(full(1.05, 540, 970), full(1.25, 560, 920)) }] },
  { t0: 72, t1: 83, panels: [
    { bg: "warm", rect: { x: 0, y: 0, w: 1080, h: 960 }, cast: [{ id: "arian", x: 540, y: 1560, s: 2 }], cam: cam(full(1.5, 540, 480), full(1.62, 540, 480)) },
    { bg: "city", rect: { x: 0, y: 960, w: 1080, h: 960 }, cast: [{ id: "kiran", x: 330, y: 1560, s: 1.7 }, { id: "sorin", x: 750, y: 1560, s: 1.7 }], cam: cam(full(1.3, 540, 700), full(1.42, 540, 700)) },
  ] },
  { t0: 83, t1: 87, panels: [{ bg: "battle", cast: [peterK(290, 1.5), doomAt(850, 1.7)], props: [{ k: "dagger", x: 210, y: 1280, s: 1 }], cam: cam(full(1.05, 540, 960), full(1.4, 660, 920)) }] },
  { t0: 87, t1: 90, panels: [{ bg: "battle", cast: [peterK(290, 1.5), doomAt(850, 1.7)], cam: cam(full(1.4, 660, 920), { fx: 850, fy: 1100, z: 14, follow: { id: "vanta", lx: 0, ly: -320 } }) }] },
];

const upoharCues: Cue[] = [
  { c: "vanta", t0: 0, emo: "cold", look: "down" }, { c: "vanta", t0: 1.2, t1: 4.8, g: "raiseArms" }, { c: "vanta", t0: 3, look: "cam" },
  { c: "sorin", t0: 5.2, emo: "fear" }, { c: "sorin", t0: 5.5, t1: 9.8, g: "stop" }, { c: "vanta", t0: 15, emo: "cold" },
  { c: "kiran", t0: 21, emo: "cry", look: "R" }, { c: "kiran", t0: 21, t1: 25.8, g: "plead", side: "R" },
  { c: "vanta", t0: 21, emo: "cold", look: "L" }, { c: "vanta", t0: 24.8, t1: 25.9, g: "maskUp" }, { c: "vanta", t0: 26, t1: 27.4, g: "maskOff" },
  { c: "kiran", t0: 26.1, emo: "shocked" }, { c: "kiran", t0: 26.2, t1: 29, g: "freeze" }, { c: "kiran", t0: 29.5, emo: "cry", blink: true },
  { c: "vanta", t0: 35.4, emo: "shocked", look: "L" }, { c: "vanta", t0: 36, t1: 40.6, g: "freeze" }, { c: "vanta", t0: 40.6, emo: "cry", blink: true },
  { c: "vanta", t0: 43, emo: "angry", look: "cam" }, { c: "vanta", t0: 43, t1: 46.8, g: "book" },
  { c: "vanta", t0: 47, emo: "sad", look: "L" }, { c: "vanta", t0: 49.2, emo: "cold" }, { c: "vanta", t0: 50, t1: 51, g: "fist" },
  { c: "vanta", t0: 52.2, emo: "sad", look: "L" }, { c: "vanta", t0: 53, t1: 71.8, g: "openPalms", side: "L" },
  { c: "kiran", t0: 52.2, emo: "cry", look: "R" }, { c: "kiran", t0: 60, look: "down" }, { c: "kiran", t0: 60.2, t1: 86.8, g: "switch", side: "L" },
  { c: "arian", t0: 72, emo: "cry", look: "cam" }, { c: "arian", t0: 72.4, t1: 82.8, g: "openPalms" },
  { c: "kiran", t0: 72, emo: "fear", look: "cam" }, { c: "sorin", t0: 72, emo: "fear", look: "cam" },
  { c: "kiran", t0: 83, emo: "cry", look: "R" }, { c: "vanta", t0: 83, emo: "sad", look: "L" }, { c: "vanta", t0: 85, t1: 89.9, head: "tilt" },
  // Added acting beats: distinct holds, reactions, and gesture changes throughout the new cut.
  { c: "vanta", t0: .5, t1: 2.1, head: "down" }, { c: "vanta", t0: 2.2, t1: 4.6, head: "up" }, { c: "vanta", t0: 4.7, blink: true },
  { c: "sorin", t0: 6.1, emo: "shocked", blink: true }, { c: "sorin", t0: 7.4, t1: 9.8, head: "back" },
  { c: "sorin", t0: 10.1, emo: "fear", look: "R" }, { c: "sorin", t0: 10.2, t1: 14.8, g: "defend" }, { c: "vanta", t0: 11.8, t1: 14.7, g: "point", side: "L" },
  { c: "vanta", t0: 15.5, t1: 18.7, g: "raiseArms" }, { c: "vanta", t0: 18, t1: 20.8, head: "up" },
  { c: "kiran", t0: 22.8, emo: "fear", look: "L", blink: true }, { c: "kiran", t0: 23, t1: 25.8, head: "back" },
  { c: "vanta", t0: 24, t1: 25.7, g: "point", side: "L" },
  { c: "kiran", t0: 30.2, t1: 32.8, g: "aim", side: "R" }, { c: "kiran", t0: 32.1, emo: "shocked", blink: true },
  { c: "arian", t0: 33, emo: "sad", look: "R" }, { c: "arian", t0: 34, t1: 38, g: "plead" }, { c: "arian", t0: 38.5, t1: 42.6, head: "down" },
  { c: "kiran", t0: 33, emo: "fear", look: "L" }, { c: "kiran", t0: 35.2, t1: 40, g: "freeze" }, { c: "kiran", t0: 40.2, emo: "cry", blink: true },
  { c: "vanta", t0: 33, emo: "sad", look: "R" }, { c: "vanta", t0: 37, t1: 41.6, g: "heart" }, { c: "vanta", t0: 42, t1: 46.7, head: "down" },
  { c: "vanta", t0: 44.2, emo: "angry", look: "cam" }, { c: "vanta", t0: 45, t1: 46.7, g: "book" },
  { c: "kiran", t0: 47.2, t1: 50.4, g: "plead", side: "R" }, { c: "kiran", t0: 50.6, emo: "shocked", blink: true },
  { c: "vanta", t0: 48.5, t1: 51.5, g: "heart" }, { c: "vanta", t0: 51.6, head: "down" },
  { c: "vanta", t0: 56.2, t1: 59.7, g: "openPalms", side: "L" }, { c: "vanta", t0: 58.4, head: "tilt" },
  { c: "kiran", t0: 56.2, emo: "sad", look: "R" }, { c: "kiran", t0: 58, t1: 59.8, g: "plead", side: "L" },
  { c: "vanta", t0: 60.2, t1: 62.3, g: "point", side: "L" }, { c: "vanta", t0: 62.2, emo: "sad" },
  { c: "sorin", t0: 63, emo: "fear", look: "L", blink: true }, { c: "sorin", t0: 63.1, t1: 66.2, g: "stop" }, { c: "sorin", t0: 65.1, t1: 66.3, head: "shake" },
  { c: "sorin", t0: 66.4, t1: 71.8, g: "raiseFinger" }, { c: "sorin", t0: 69.2, t1: 71.8, g: "openPalms" },
  { c: "kiran", t0: 66.4, emo: "fear", look: "L" }, { c: "kiran", t0: 68.8, t1: 71.8, g: "defend", side: "L" },
  { c: "vanta", t0: 66.4, emo: "angry", look: "L" }, { c: "vanta", t0: 69.3, t1: 71.8, g: "fist" },
  { c: "arian", t0: 72.1, emo: "cry", look: "cam", blink: true }, { c: "arian", t0: 75, t1: 82.7, g: "openPalms" },
  { c: "kiran", t0: 74, emo: "fear", look: "R", blink: true }, { c: "kiran", t0: 76.8, t1: 82.7, g: "plead", side: "R" },
  { c: "sorin", t0: 74, emo: "fear", look: "L" }, { c: "sorin", t0: 77, t1: 82.7, g: "stop" },
  { c: "vanta", t0: 80, emo: "sad", look: "L" }, { c: "vanta", t0: 81.4, blink: true },
  { c: "kiran", t0: 84.8, t1: 86.8, g: "switch", side: "L" }, { c: "kiran", t0: 87, head: "down" },
  { c: "vanta", t0: 87.2, t1: 89.8, g: "openPalms", side: "L" },
];

const upoharLines: Line[] = [
  { who: "narrator", t0: 0.3, t1: 4.4, text: "অ্যাভেঞ্জার্সদের [[পতন]] শুরু।" },
  { who: "narrator", t0: 4.4, t1: 8, text: "কোনো ভিনগ্রহী বাহিনী নয়—" },
  { who: "narrator", t0: 8, t1: 12, text: "ডক্টর ডুম একাই পুরো দলকে হারিয়েছে।" },
  { who: "narrator", t0: 12, t1: 16.4, text: "প্রতিটি গোপন সংকেত, প্রতিটি অস্ত্রের [[দুর্বলতা]] সে জানে।" },
  { who: "narrator", t0: 16.4, t1: 20.8, text: "যেন যুদ্ধের নিয়মও তার হাতে লেখা। এবার তার লক্ষ্য পৃথিবী!" },
  { who: "kiran", t0: 21.4, t1: 24.6, text: "[[কে তুমি?]] কেন করছ এসব?" },
  { who: "narrator", t0: 27.6, t1: 30, text: "মুখোশ খুলতেই সময় যেন থেমে গেল।" },
  { who: "narrator", t0: 30, t1: 32.8, text: "পিটারের সামনে দাঁড়িয়ে আছে—[[টনি স্টার্ক]]!" },
  { who: "narrator", t0: 33.1, t1: 36.2, text: "কিন্তু এ আমাদের পরিচিত টনি নয়।" },
  { who: "narrator", t0: 36.2, t1: 39, text: "এই টনি আর্থ-এইট থ্রির মানুষ।" },
  { who: "narrator", t0: 39, t1: 42.5, text: "ইনফিনিটি যুদ্ধের সময় সে পিটারকে [[বাঁচাতে পারেনি]]।" },
  { who: "narrator", t0: 42.5, t1: 46.8, text: "শোকে বিজ্ঞান ছেড়ে বেছে নেয় [[কালোজাদু]], হয়ে ওঠে ভিক্টর ভন ডুম।" },
  { who: "arian", t0: 47.2, t1: 51.9, text: "আমি একবার তোমাকে [[হারিয়েছি]], কিড। এবার মহাবিশ্ব ধ্বংস হলেও তোমাকে ফিরিয়ে নেব।" },
  { who: "narrator", t0: 52.3, t1: 56, text: "দুটি পৃথিবীর সংঘর্ষে আর মাত্র কয়েক সেকেন্ড বাকি।" },
  { who: "narrator", t0: 56, t1: 59.8, text: "ডুম হাত বাড়িয়ে বলে—" },
  { who: "vanta", t0: 60.1, t1: 62.4, text: "আমার [[হাত ধরো]], পিটার। বাড়ি চলো।" },
  { who: "sorin", t0: 62.7, t1: 66.4, text: "পিটার, ওর হাত ধরো না!" },
  { who: "sorin", t0: 66.4, t1: 71.8, text: "ড্যাগার দিয়ে ডুমের বর্ম না ভাঙলে তোমাদের পৃথিবী ধ্বংস হবে।" },
  { who: "narrator", t0: 72.3, t1: 74.6, text: "দুই পথেই [[মৃত্যু]] অবধারিত।" },
  { who: "narrator", t0: 74.6, t1: 78.8, text: "এক—ডুমকে আঘাত করলে পিটার নিজের পৃথিবী বাঁচাবে," },
  { who: "narrator", t0: 78.8, t1: 82.8, text: "কিন্তু তাতে পিতৃতুল্য মেন্টরকেই হত্যা করবে। দুই—ডুমের হাত ধরলে সবাই হারিয়ে যাবে।" },
  { who: "narrator", t0: 83.3, t1: 85.5, text: "তুমি পিটার হলে কী করতে?" },
  { who: "narrator", t0: 85.5, t1: 87.7, text: "[[বাবাকে]] বাঁচাবে, নাকি পৃথিবীকে?" },
  { who: "narrator", t0: 87.7, t1: 89.95, text: "এক, না দুই? কমেন্টে বলো—কার হাত ছেড়ে দেবে?" },
];

const upoharTicks = Array.from({ length: 38 }, (_, i) => ({ t: 52 + i, k: "tick" as const }));
export const BABAR_UPOHAR: Project = {
  id: "doomsday-babar-upohar", duration: 90, maskOffAt: 26, theme: "doomsday",
  characterNames: { vanta: "ডক্টর ডুম", arian: "টনি স্টার্ক", kiran: "পিটার পার্কার", sorin: "ডক্টর স্ট্রেঞ্জ" },
  shots: upoharShots, cues: upoharCues, lines: upoharLines,
  sfx: [
    { t: .15, k: "clank" }, { t: .6, k: "crunch" }, { t: .9, k: "braam" }, { t: 5, k: "siren" }, { t: 7.45, k: "glass" },
    { t: 10, k: "boom" }, { t: 15.4, k: "boom" }, { t: 20.6, k: "whoosh" }, { t: 25.95, k: "mute" },
    { t: 26.5, k: "heartbeat" }, { t: 27.5, k: "unmute" }, { t: 36.2, k: "whisper" }, { t: 43, k: "boom" },
    { t: 46.9, k: "braam" }, { t: 52.4, k: "boom" }, { t: 56, k: "zap" }, { t: 59, k: "zap" }, { t: 65, k: "zap" },
    { t: 72, k: "braam" }, { t: 86.4, k: "heartbeat" }, { t: 87.6, k: "whoosh" }, ...upoharTicks,
  ],
  moods: [{ t: 0, m: "dark" }, { t: 5, m: "tragic" }, { t: 15, m: "dark" }, { t: 21, m: "none" }, { t: 27.5, m: "dark" }, { t: 33, m: "tragic" }, { t: 43, m: "dark" }, { t: 47, m: "tragic" }, { t: 52, m: "cyber" }, { t: 72, m: "tense" }, { t: 83, m: "cyber" }],
  overlays: [
    { t0: 0, t1: 5, kind: "hook", text: "ডুম আসলে কে?\nমার্ভেলের সবচেয়ে বড় ট্র্যাজেডি" },
    { t0: 76.5, t1: 90, kind: "options", optionOne: "১ = ডুমকে হত্যা করো", detailOne: "নিজের হাতে মেন্টরকে আবার হত্যা করো", optionTwo: "২ = ডুমের হাত ধরো", detailTwo: "নিজের পুরো পৃথিবী ধ্বংস হতে দাও" },
  ],
};

export const BABAR_UPOHAR_CHAPTERS = [
  { name: "হুক", t: 0 }, { name: "হত্যাকাণ্ড", t: 5 }, { name: "মুখোশ", t: 21 },
  { name: "ট্র্যাজেডি", t: 29 }, { name: "ধস", t: 52 }, { name: "দ্বন্দ্ব", t: 72 }, { name: "লুপ-শেষ", t: 83 },
];

export const CHAPTERS = [
  { name: "হুক", t: 0 },
  { name: "পতন", t: 6 },
  { name: "মুখোশ", t: 26 },
  { name: "উৎস", t: 42 },
  { name: "হুমকি", t: 65 },
  { name: "পছন্দ", t: 76 },
  { name: "লুপ-শেষ", t: 86.2 },
];

// ───────────── 8-second acting test (Kiran only) ─────────────
export const TEST: Project = {
  id: "test",
  duration: 8.6,
  shots: [{ t0: 0, t1: 8.6, panels: [{ bg: "studio", cast: [{ id: "kiran", x: 540, y: 1580, s: 1.9 }], cam: cam(full(1, 540, 960), full(1.12, 540, 900)) }] }],
  cues: [
    { c: "kiran", t0: 0, emo: "normal", look: "cam" },
    { c: "kiran", t0: 2.35, emo: "shocked", blink: true },
    { c: "kiran", t0: 2.4, t1: 4.3, g: "freeze" },
    { c: "kiran", t0: 2.4, t1: 3.6, head: "back" },
    { c: "kiran", t0: 3.7, blink: true },
    { c: "kiran", t0: 4.4, emo: "sad" },
    { c: "kiran", t0: 4.5, t1: 5.5, head: "down" },
    { c: "kiran", t0: 5.1, emo: "fear" },
    { c: "kiran", t0: 5.4, t1: 6.9, g: "openPalms" },
    { c: "kiran", t0: 7.0, t1: 8.5, g: "plead" },
  ],
  lines: [
    { who: "narrator", t0: 2, t1: 3.7, text: "কিরণ… [[আরিয়ান]] ফিরে এসেছে!" },
    { who: "kiran", t0: 5.3, t1: 8.3, text: "এটা… [[অসম্ভব]]! সে তো আমার চোখের সামনে হারিয়ে গিয়েছিল!" },
  ],
  sfx: [{ t: 2.0, k: "whoosh" }, { t: 2.4, k: "heartbeat" }],
  moods: [{ t: 0, m: "warm" }, { t: 2.3, m: "tense" }],
  overlays: [{ t0: 0, t1: 2, kind: "test", text: "ধাপ ২ · শ্বাস + পলক (idle)" }, { t0: 2, t1: 4.4, kind: "test", text: "শক-লাইন শুনে প্রতিক্রিয়া" }, { t0: 4.4, t1: 8.6, kind: "test", text: "লিপ-সিংক সহ সংলাপ" }],
};

export const IDLE: Project = { id: "idle", duration: 1e9, shots: [], cues: [], lines: [], sfx: [], moods: [], overlays: [] };
