import type { Cam, CamKey, Cue, Line, Panel, Project, Shot } from "./anim";

const full = (z = 1, fx = 540, fy = 960): CamKey => ({ fx, fy, z });
const cam = (a: CamKey, b: CamKey): Cam => ({ from: a, to: b });

// ───────────── ঠিক ৯০ সেকেন্ডের ফিল্ম ─────────────
const peterK = (x = 290, s = 1.5) => ({ id: "peter" as const, x, y: 1560, s, kneel: true });
const doomAt = (x = 790, s = 1.7) => ({ id: "doom" as const, x, y: 1560, s });

const battle = (c?: Cam): Panel => ({ bg: "battle", cast: [peterK(), doomAt()], cam: c });

export const ironManShots: Shot[] = [
  // [00:00–00:05] THE THUMB-STOPPER
  {
    t0: 0, t1: 5,
    panels: [{
      bg: "ruins",
      cast: [{ id: "doom", x: 620, y: 1560, s: 1.85 }],
      props: [
        { k: "brokenShield", x: 430, y: 1630, s: 1.35 },
        { k: "arcReactorProp", x: 870, y: 1160, s: 1.15 },
      ],
      cam: cam(full(1.15, 520, 1150), full(1.04, 560, 1000)),
    }],
  },
  // [00:05–00:22] THE INEVITABLE APOCALYPSE
  { t0: 5, t1: 11, panels: [{ bg: "incursion", cast: [{ id: "doom", x: 540, y: 1780, s: 1.7 }], cam: cam(full(1), full(1.14, 540, 980)) }] },
  { t0: 11, t1: 16, panels: [{ bg: "compound", cast: [{ id: "strange", x: 540, y: 1560, s: 1.8 }], props: [{ k: "shield", x: 540, y: 1000, s: 1.6, t0: 11.5, t1: 15.8 }], cam: cam(full(1), full(1.15, 540, 1000)) }] },
  { t0: 16, t1: 22, panels: [{ bg: "city", cast: [{ id: "doom", x: 760, y: 1600, s: 1.6 }], props: [{ k: "hammer", x: 360, y: 1540, s: 1.6 }], cam: cam(full(1), full(1.22, 560, 1250)) }] },
  // [00:22–00:30] THE MEGA TWIST
  { t0: 22, t1: 26, panels: [battle(cam(full(1), full(1.3, 680, 950)))] },
  { t0: 26, t1: 30, panels: [battle(cam(full(1.9, 790, 700), full(2.7, 790, 650)))] },
  // [00:30–00:55] THE DARK ORIGIN
  { t0: 30, t1: 38, panels: [{ bg: "flash", cast: [{ id: "doom", x: 700, y: 1560, s: 1.65 }], props: [{ k: "endOfTime", x: 330, y: 950, s: 1.5, t0: 31, t1: 37.8 }], cam: cam(full(1), full(1.14, 560, 1000)) }] },
  { t0: 38, t1: 47, panels: [{ bg: "timeline", cast: [{ id: "doom", x: 540, y: 1620, s: 1.55 }], props: [{ k: "timelineWeb", x: 540, y: 820, s: 1.6 }], cam: cam(full(1), full(1.18, 540, 900)) }] },
  { t0: 47, t1: 55, panels: [battle(cam(full(1), full(1.18, 640, 900)))] },
  // [00:55–01:14] THE TICKING CLOCK
  { t0: 55, t1: 63, panels: [{ bg: "rip", timer: true, cast: [peterK(320, 1.6), doomAt(800, 1.75)], props: [{ k: "powerEngine", x: 800, y: 1040, s: 0.82, front: true }], cam: cam(full(1), full(1.2, 600, 950)) }] },
  { t0: 63, t1: 74, panels: [{ bg: "rip", timer: true, cast: [peterK(360, 1.9), { id: "strange", x: 700, y: 1560, s: 1.4 }, { id: "doom", x: 920, y: 1500, s: 1.1 }], props: [{ k: "detonator", x: 250, y: 1240, s: 1.2, front: true }], cam: cam(full(1.1, 520, 1050), full(1.45, 450, 1100)) }] },
  // [01:14–01:25] THE BRUTAL DILEMMA
  {
    t0: 74, t1: 85,
    panels: [
      { bg: "warm", rect: { x: 0, y: 0, w: 1080, h: 960 }, cast: [{ id: "tony", x: 430, y: 1560, s: 1.9 }, { id: "peter", x: 690, y: 1560, s: 1.55 }], cam: cam(full(1.42, 540, 640), full(1.54, 540, 620)) },
      { bg: "crimson", rect: { x: 0, y: 960, w: 1080, h: 960 }, cast: [{ id: "doom", x: 540, y: 1560, s: 1.9 }], cam: cam(full(1.0, 540, 1040), full(1.08, 540, 1020)) },
    ],
  },
  // [01:25–01:30] VIRAL OUTRO & SEAMLESS LOOP
  { t0: 85, t1: 88, panels: [{ bg: "battle", cast: [peterK(290, 1.5), doomAt(850, 1.7)], props: [{ k: "detonator", x: 360, y: 1300, s: 1, front: true }], cam: cam(full(1.05, 540, 960), full(1.32, 600, 900)) }] },
  { t0: 88, t1: 90, panels: [{ bg: "battle", cast: [peterK(290, 1.5), doomAt(850, 1.7)], props: [{ k: "reactor", x: 850, y: 1080, s: 1 }], cam: cam(full(1.32, 620, 900), { fx: 850, fy: 1080, z: 7.5, follow: { id: "doom", lx: 0, ly: -300 } }) }] },
];

export const ironManCues: Cue[] = [
  // HOOK: বুটের নিচে ভাঙা শিল্ড, হাতে reactor
  { c: "doom", t0: 0, emo: "cold", look: "down" },
  { c: "doom", t0: 1.2, blink: true },
  { c: "doom", t0: 2, t1: 4.8, head: "up" },
  { c: "doom", t0: 3, look: "cam" },
  // APOCALYPSE
  { c: "doom", t0: 5.2, emo: "cold" },
  { c: "doom", t0: 6, t1: 10.6, g: "raiseArms" },
  { c: "doom", t0: 7.5, t1: 9.5, head: "up" },
  { c: "strange", t0: 11.2, emo: "fear" },
  { c: "strange", t0: 11.5, t1: 15.9, g: "stop" },
  { c: "strange", t0: 13.4, blink: true },
  { c: "strange", t0: 13.8, t1: 15.4, head: "back" },
  { c: "doom", t0: 16, emo: "cold", look: "cam" },
  { c: "doom", t0: 18, t1: 21.6, g: "point", side: "L" },
  // MEGA TWIST: mask off
  { c: "peter", t0: 22, emo: "cry", look: "R" },
  { c: "peter", t0: 22, t1: 25.8, g: "plead", side: "R" },
  { c: "doom", t0: 22, emo: "cold", look: "L" },
  { c: "doom", t0: 24.8, t1: 25.9, g: "maskUp" },
  { c: "doom", t0: 26, t1: 27.4, g: "maskOff" },
  { c: "doom", t0: 26.9, blink: true },
  { c: "doom", t0: 27.5, t1: 30, mouth: "press" },
  { c: "peter", t0: 26.1, emo: "shocked" },
  { c: "peter", t0: 26.2, t1: 30, g: "freeze" },
  { c: "peter", t0: 26.2, t1: 27.4, head: "back" },
  { c: "peter", t0: 30.5, emo: "cry", blink: true },
  { c: "peter", t0: 31, t1: 33, g: "gasp" },
  { c: "peter", t0: 32, t1: 33.8, head: "shake" },
  // DARK ORIGIN
  { c: "doom", t0: 31, emo: "shocked", look: "L" },
  { c: "doom", t0: 31.5, t1: 36.8, g: "freeze" },
  { c: "doom", t0: 36.8, emo: "cry", blink: true },
  { c: "doom", t0: 37, t1: 38, head: "down" },
  { c: "doom", t0: 38.5, emo: "sad", look: "up" },
  { c: "doom", t0: 39, t1: 46.8, g: "raiseArms" },
  { c: "doom", t0: 42, blink: true },
  { c: "doom", t0: 44.5, emo: "cold", look: "cam" },
  // ডুমের সংলাপ
  { c: "doom", t0: 47, emo: "sad", look: "L" },
  { c: "doom", t0: 47.4, t1: 49, g: "point", side: "L" },
  { c: "doom", t0: 49.2, emo: "cold" },
  { c: "doom", t0: 51, t1: 52.4, g: "fist" },
  { c: "doom", t0: 53, emo: "sad" },
  { c: "doom", t0: 53, t1: 54.8, g: "heart" },
  { c: "peter", t0: 47, emo: "cry", look: "R" },
  { c: "peter", t0: 50, t1: 51.5, head: "shake" },
  { c: "peter", t0: 52.5, blink: true },
  // TICKING CLOCK
  { c: "doom", t0: 55.2, emo: "cold", look: "L" },
  { c: "doom", t0: 56, t1: 62.8, g: "heart" },
  { c: "doom", t0: 58, t1: 60, head: "up" },
  { c: "peter", t0: 55.2, emo: "cry", look: "R" },
  { c: "strange", t0: 63, emo: "sad", look: "L" },
  { c: "strange", t0: 63.4, t1: 66, g: "point", side: "L" },
  { c: "strange", t0: 66.5, blink: true },
  { c: "strange", t0: 67, t1: 73.8, head: "down" },
  { c: "peter", t0: 63, look: "down" },
  { c: "peter", t0: 63.4, t1: 87.8, g: "switch", side: "L" },
  { c: "peter", t0: 67, blink: true },
  { c: "peter", t0: 70, look: "R" },
  { c: "doom", t0: 68, t1: 70, head: "tilt" },
  // DILEMMA স্প্লিট স্ক্রিন
  { c: "tony", t0: 74, emo: "happy", look: "R" },
  { c: "tony", t0: 74.4, t1: 84.8, g: "openPalms" },
  { c: "tony", t0: 78, blink: true },
  { c: "tony", t0: 81, t1: 83, head: "tilt" },
  { c: "peter", t0: 74, emo: "happy", look: "L" },
  { c: "doom", t0: 74, emo: "cold", look: "cam" },
  { c: "doom", t0: 76, t1: 78, head: "tilt" },
  { c: "doom", t0: 82, blink: true },
  // OUTRO / LOOP
  { c: "peter", t0: 85, emo: "cry", look: "R" },
  { c: "peter", t0: 87.5, blink: true },
  { c: "doom", t0: 85, emo: "sad", look: "L", dx: 0 },
  { c: "doom", t0: 85.4, dx: -80 },
  { c: "doom", t0: 86.5, t1: 89.9, head: "tilt" },
];

// VO — Nagib-এর script হুবহু। [[শব্দ]] = হলুদ keyword highlight।
export const ironManLines: Line[] = [
  { who: "narrator", t0: 0.3, t1: 4.9, text: "এন্ডগেমে যে টনি স্টার্ক পুরো ইউনিভার্স বাঁচাতে নিজের [[জীবন]] দিয়েছিল… সে যদি আসলে কোনোদিনই [[মারা না গিয়ে]] থাকে?!" },
  { who: "narrator", t0: 5.3, t1: 21.8, text: "পৃথিবী ধ্বংস হতে আর মাত্র [[৩ মিনিট]] বাকি। মাল্টিভার্সের ইনকার্শনে আকাশ [[রক্তবর্ণ]]। থর, স্ট্রেঞ্জ, ক্যাপ্টেন মার্ভেল—সবাই মাটিতে লুটিয়ে পড়েছে। কোনো এলিয়েন আর্মি নয়, [[একা এক দানব]] পুরো অ্যাভেঞ্জার্স ডিফেন্সকে গুঁড়িয়ে দিয়েছে—'[[ডক্টর ডুম]]'!" },
  { who: "peter", t0: 22.4, t1: 24.8, text: "[[প্লিজ…]] থামো!" },
  { who: "narrator", t0: 27.5, t1: 33.6, text: "ঠিক [[২৬তম]] সেকেন্ডে ডুম যখন তার লোহার মুখোশটা খুললো… পুরো মাল্টিভার্স থমকে গেল! সামনে দাঁড়িয়ে স্বয়ং [[টনি স্টার্ক]]! কিন্তু এ কোনো অন্য ইউনিভার্সের ভ্যারিয়েন্ট নয়—এ আমাদেরই চেনা আর্থ-৬১৬-এর [[আসল টনি]]!" },
  { who: "narrator", t0: 33.9, t1: 46.8, text: "স্ন্যাপের পর টনি [[মারা যায়নি]]; ইনফিনিটি স্টোনসের শক্তি তাকে ছুড়ে ফেলেছিল [[সময়ের শেষ সীমানায়]]! সেখানে [[হাজার বছর]] ধরে একা বেঁচে থেকে টনি কোটি কোটি টাইমলাইন স্টাডি করেছে। সে দেখেছে—যতক্ষণ আমাদের এই প্রধান ইউনিভার্স বেঁচে থাকবে, মাল্টিভার্সের [[বিলিয়ন বিলিয়ন]] পৃথিবী ধ্বংস হতেই থাকবে!" },
  { who: "doom", t0: 47.2, t1: 54.8, text: "[[আই অ্যাম সরি]] কিড… বাকি সবাইকে বাঁচাতে হলে, আমাদের এই পৃথিবীকে আজ [[মরতেই হবে]]!" },
  { who: "narrator", t0: 55.3, t1: 73.8, text: "পৃথিবী বিলীন হতে আর মাত্র [[৬০ সেকেন্ড]] বাকি। পিটারের হাতের এই ডিটোনেটরের সুইচটা টিপলেই [[কোয়ান্টাম ভাইরাস]] টনির বুকের আর্ক রিঅ্যাক্টরে ঢুকে তাকে সেকেন্ডে পুড়িয়ে [[ছাই]] করে দেবে—আর বেঁচে যাবে আমাদের পৃথিবী!" },
  { who: "narrator", t0: 74.3, t1: 84.8, text: "এখন পিটার দাঁড়িয়ে ইতিহাসের সবচেয়ে [[নিষ্ঠুর ট্র্যাজেডির]] সামনে— এক— সুইচ চেপে নিজের বাবাতুল্য মেন্টরকে [[নিজ হাতে হত্যা]] করে নিজের ৮০০ কোটি মানুষকে বাঁচানো! দুই— অথবা, মেন্টরের কথায় বিশ্বাস রেখে নিজের পুরো পৃথিবীকে চোখের সামনে [[ছাই হতে]] দেওয়া—যাতে মাল্টিভার্সের কোটি কোটি অন্য পৃথিবী বেঁচে যায়!" },
  { who: "narrator", t0: 85.3, t1: 89.95, text: "নিজের [[পিতৃতুল্য মেন্টর]], নাকি নিজের [[পুরো পৃথিবী]]? তুমি পিটার হলে কাকে মরতে দিতে? [[১ নাকি ২?]] কমেন্টে বলো… কারণ—" },
];

const ticks = Array.from({ length: 35 }, (_, i) => ({ t: 55 + i, k: "tick" as const }));

export const ONDHOKARER_IRON_MAN: Project = {
  id: "doomsday-ondhokarer-iron-man",
  duration: 90,
  maskOffAt: 26,
  shots: ironManShots,
  cues: ironManCues,
  lines: ironManLines,
  sfx: [
    { t: 0.15, k: "clank" }, { t: 0.6, k: "crunch" }, { t: 0.9, k: "braam" },
    { t: 5.0, k: "siren" }, { t: 8, k: "boom" }, { t: 13.45, k: "glass" }, { t: 16.4, k: "boom" },
    { t: 21.6, k: "whoosh" },
    { t: 25.95, k: "mute" },
    { t: 26.5, k: "heartbeat" },
    { t: 27.5, k: "unmute" },
    { t: 31.2, k: "zap" }, { t: 36.2, k: "whisper" }, { t: 43, k: "boom" }, { t: 46.9, k: "braam" },
    { t: 55.4, k: "boom" }, { t: 57, k: "zap" }, { t: 60, k: "zap" }, { t: 66, k: "zap" },
    { t: 74, k: "braam" },
    { t: 86.4, k: "heartbeat" }, { t: 88.2, k: "whoosh" },
    ...ticks,
  ],
  moods: [
    { t: 0, m: "dark" }, { t: 5, m: "tragic" }, { t: 16, m: "dark" },
    { t: 22, m: "none" }, { t: 27.5, m: "dark" }, { t: 30, m: "tragic" },
    { t: 38, m: "dark" }, { t: 47, m: "tragic" }, { t: 55, m: "cyber" },
    { t: 74, m: "tense" }, { t: 85, m: "cyber" },
  ],
  overlays: [
    { t0: 0, t1: 5, kind: "hook", text: "টনি স্টার্ক মরেনি?! ডুমের আসল পরিচয় ফাঁস 😱" },
    { t0: 78.5, t1: 85, kind: "options" },
  ],
};

export const ONDHOKARER_IRON_MAN_CHAPTERS = [
  { name: "হুক", t: 0 },
  { name: "ধ্বংস", t: 5 },
  { name: "মুখোশ", t: 22 },
  { name: "অন্ধকার-উৎপত্তি", t: 30 },
  { name: "ঘড়ি", t: 55 },
  { name: "দ্বন্দ্ব", t: 74 },
  { name: "লুপ-শেষ", t: 85 },
];
