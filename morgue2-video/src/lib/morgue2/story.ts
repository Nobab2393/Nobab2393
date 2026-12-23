import {
  Acting, CamKey, Emotion, Gesture, HeadFx, BodyFx, Line, LineDef,
  SceneProps, SfxEvent, Shake, StoryData, clamp, smooth, wordTime,
} from "./engine";
import naturalDurations from "../../../voice/natural-durations.json";

export interface MorgueProps extends SceneProps {
  threeShadows: number; countdown: number; hookText: number;
  kickCrack: number; bloodFlow: number; kickAnim: number;
  liftFall: number; weight240: number;
  intercom: number; openLoopText: number; noPulse: number;
  phoneAmmu: number; professorHand: number; professorReveal: number;
  blackEyes: number; mirrorEnding: number; finaleCard: number;
  impactFlash: number; fallImpact: number; cameraPunch: number;
  shadowReach: number; floorText: string; weightText: string;
}
export type MorgueSfx = SfxEvent["type"] | "nailScratch" | "cableSnap" | "liftCrash" | "radioStatic" | "phoneRing" | "motherWail" | "horrorSting" | "coldWhisper";
export interface MorgueSfxEvent { t: number; type: MorgueSfx }

export const MORGUE2_DEFS: LineDef[] = [
  { id: "a1", speaker: "narrator", gap: 0.2, text: "পেছনে ঘুরতেই সায়ানের কলিজা শুকিয়ে গেল—", keys: ["কলিজা শুকিয়ে"] },
  { id: "a2", speaker: "narrator", gap: 0.1, text: "আয়নায় পেছনে তিনটা রক্তাক্ত ছায়া দাঁড়িয়ে,", keys: ["তিনটা রক্তাক্ত ছায়া"] },
  { id: "a3", speaker: "narrator", gap: 0.1, text: "অথচ পুরো লিফটে ও ছাড়া দ্বিতীয় কোনো মানুষ নেই!", keys: ["দ্বিতীয় কোনো মানুষ নেই"] },
  { id: "b1", speaker: "narrator", gap: 0.7, text: "আয়নায় লাথি মারতেই কাঁচের ফাটল দিয়ে ছিটকে এলো গরম রক্ত!", keys: ["লাথি", "গরম রক্ত"] },
  { id: "b2", speaker: "narrator", gap: 0.15, text: "এক ঝটকায় লিফট আছড়ে পড়ল বেসমেন্টের মর্গে...", keys: ["আছড়ে পড়ল", "মর্গে"] },
  { id: "b3", speaker: "narrator", gap: 0.15, text: "আর ডিসপ্লেতে ওজন বেড়ে হলো ২৪০ কেজি!", say: "আর ডিসপ্লেতে ওজন বেড়ে হলো দুইশো চল্লিশ কেজি!", keys: ["ওজন", "২৪০ কেজি"] },
  { id: "c1", speaker: "narrator", gap: 0.9, text: "স্পিকারে ডোম কাশেম চিৎকার করে বলে—", keys: ["ডোম কাশেম"] },
  { id: "c2", speaker: "narrator", gap: 0.1, text: "\"ডাক্তার সাব, আপনি লিফটে কারে খুঁজতেছেন?", keys: ["ডাক্তার সাব", "কারে খুঁজতেছেন"] },
  { id: "c3", speaker: "narrator", gap: 0.1, text: "আপনার লাশ তো আধা ঘণ্টা আগে মর্গের তিন নম্বর টেবিলে আনা হইছে!\"", keys: ["আপনার লাশ", "তিন নম্বর টেবিলে"] },
  { id: "c4", speaker: "narrator", gap: 0.2, text: "সায়ান নিজের কব্জি চেপে দেখে—তার নাড়ির স্পন্দন পুরো বন্ধ!", keys: ["কব্জি", "স্পন্দন পুরো বন্ধ"] },
  { id: "d1", speaker: "narrator", gap: 1.1, text: "এক সেকেন্ডের নিস্তব্ধতা...", keys: ["নিস্তব্ধতা"] },
  { id: "d2", speaker: "narrator", gap: 0.15, text: "আর আয়না ফুঁড়ে বেরিয়ে এলো খোদ সেই হেড প্রফেসরের হাত—", keys: ["আয়না ফুঁড়ে", "হেড প্রফেসরের হাত"] },
  { id: "d3", speaker: "narrator", gap: 0.1, text: "যাকে সায়ান আজ রাতে পুলিশে দিতে চেয়েছিল!", keys: ["পুলিশে দিতে"] },
  { id: "e1", speaker: "narrator", gap: 0.7, text: "\"এবার... তোমার পালা!\"", keys: ["তোমার পালা"] },
  { id: "e2", speaker: "narrator", gap: 0.15, text: "আজ রাত ২টায় লিফটে একা উঠলে কী করবে?", say: "আজ রাত দুইটায় লিফটে একা উঠলে কী করবে?", keys: ["রাত ২টায়", "একা উঠলে"] },
  { id: "e3", speaker: "narrator", gap: 0.1, text: "বাঁচার উপায় কমেন্টে লেখো!", keys: ["বাঁচার উপায়", "কমেন্টে লেখো"] },
];

const byId = (lines: Line[]) => Object.fromEntries(lines.map((l) => [l.id, l]));
const end = (l: Line) => l.start + l.dur;
const sortT = <T extends { t: number }>(a: T[]) => a.sort((x, y) => x.t - y.t);

// 45-second layout: 43 seconds of dialogue/action plus a 2-second finale
// card. Every voice receives the same mild tempo factor instead of extreme
// per-line compression; the d1 gap remains exactly 1.1s.
export function morgue2Timing(defs: LineDef[]) {
  const natural = naturalDurations as Record<string, number>;
  const fixedGap = 1.1;
  const scalableGaps = defs.reduce((sum, d) => sum + (d.id === "d1" ? 0 : d.gap), 0);
  const naturalSpeech = defs.reduce((sum, d) => sum + natural[d.id], 0);
  const scale = (43 - fixedGap) / (scalableGaps + naturalSpeech);
  return {
    naturalSpeech,
    naturalGaps: scalableGaps + fixedGap,
    naturalDuration: naturalSpeech + scalableGaps + fixedGap + 2,
    scale,
    tempo: 1 / scale,
    fixedGap,
  };
}

export function layoutMorgue2Lines(defs: LineDef[]): Line[] {
  const natural = naturalDurations as Record<string, number>;
  const { scale } = morgue2Timing(defs);
  let cursor = 0;
  return defs.map((d) => {
    cursor += d.id === "d1" ? 1.1 : d.gap * scale;
    const start = cursor;
    const dur = natural[d.id] * scale;
    cursor += dur;
    return { ...d, say: d.say ?? d.text, start, dur };
  });
}

export function buildMorgue2(): StoryData {
  const lines = layoutMorgue2Lines(MORGUE2_DEFS);
  const L = byId(lines);
  const W = (id: string, sub: string) => wordTime(L[id], sub);
  const shadowsAt = 0.1;
  const countdownAt = 0.3;
  const kickAt = W("b1", "লাথি");
  const crackAt = kickAt + 0.3;
  const fallAt = W("b2", "আছড়ে");
  const weightAt = W("b3", "ওজন");
  const intercomAt = L.c1.start - 0.3;
  const loopTextAt = end(L.c2) + 0.2;
  const pulseAt = W("c4", "কব্জি");
  const silenceAt = L.d1.start - 1.0;
  // The Ammu call must finish before the scripted pin-drop mute begins.
  const phoneAt = silenceAt - 0.85;
  const handAt = W("d2", "আয়না ফুঁড়ে");
  const revealAt = W("d2", "প্রফেসরের");
  const smileAt = end(L.d3) + 0.25;
  const blackEyesAt = smileAt + 0.5;
  const endingAt = L.e1.start;
  const cardAt = 43;
  const duration = 45;

  const emo: { t: number; e: Emotion; d?: number }[] = [
    { t: 0, e: "fear" }, { t: shadowsAt, e: "shocked", d: 0.08 },
    { t: W("a3", "মানুষ নেই"), e: "fear", d: 0.25 },
    { t: kickAt, e: "angry", d: 0.12 }, { t: crackAt, e: "shocked", d: 0.08 },
    { t: fallAt, e: "shocked", d: 0.06 }, { t: weightAt, e: "fear", d: 0.25 },
    { t: intercomAt, e: "shocked", d: 0.2 },
    { t: W("c3", "আপনার লাশ"), e: "shocked", d: 0.06 },
    { t: pulseAt, e: "fear", d: 0.35 }, { t: phoneAt, e: "sad", d: 0.4 },
    { t: handAt, e: "shocked", d: 0.06 }, { t: revealAt, e: "fear", d: 0.4 },
    { t: smileAt, e: "happy", d: 0.6 },
  ];
  const gaze = [
    { t: 0, x: 0, y: -0.2 }, { t: W("a3", "মানুষ নেই"), x: -0.8, y: 0.1 },
    { t: kickAt, x: 0, y: 0.5 }, { t: crackAt, x: 0.4, y: 0.2 },
    { t: fallAt, x: 0.7, y: -0.7 }, { t: weightAt, x: 0.7, y: -0.5 },
    { t: intercomAt, x: -0.7, y: -0.7 }, { t: pulseAt, x: -0.4, y: 0.8 },
    { t: phoneAt, x: 0.5, y: 0.7 }, { t: handAt, x: 0.8, y: 0.1 },
    { t: revealAt, x: 0.3, y: -0.3 }, { t: smileAt, x: 0, y: 0 },
    { t: endingAt, x: 0, y: 0 },
  ];
  const gestures: Gesture[] = [
    { t: 0, hold: 1.4, pose: "fearUp", tremble: 1, fall: 0.3 },
    { t: W("a3", "মানুষ নেই"), hold: 1.0, pose: "freezeAir", tremble: 1 },
    { t: kickAt, hold: 0.6, pose: "pointFloor", tremble: 0.6, fall: 0.2 },
    { t: crackAt, hold: 1.0, pose: "gasp", tremble: 1 },
    { t: fallAt, hold: 1.2, pose: "freezeAir", tremble: 1, fall: 0.5 },
    { t: weightAt, hold: 1.0, pose: "pointBox", tremble: 0.9 },
    { t: intercomAt, hold: 1.4, pose: "chest", tremble: 0.9 },
    { t: W("c3", "আপনার লাশ"), hold: 1.2, pose: "gasp", tremble: 1 },
    { t: pulseAt, hold: 1.4, pose: "chest", tremble: 0.8 },
    { t: phoneAt, hold: 1.0, pose: "chin", tremble: 0.7 },
    { t: handAt, hold: 1.4, pose: "freezeAir", tremble: 1 },
    { t: revealAt, hold: 1.4, pose: "gasp", tremble: 0.9 },
    { t: smileAt, hold: 1.6, pose: "clench", tremble: 0.05 },
    { t: endingAt, hold: 1.8, pose: "reachWhite", tremble: 0.05 },
  ];
  const head: HeadFx[] = [
    { t: shadowsAt, hold: 0.8, fx: "pullBack" },
    { t: W("a3", "মানুষ নেই"), hold: 0.7, fx: "shake" },
    { t: crackAt, hold: 0.8, fx: "shake" }, { t: fallAt, hold: 0.9, fx: "down" },
    { t: intercomAt, hold: 0.9, fx: "tilt" }, { t: pulseAt, hold: 1.1, fx: "down" },
    { t: phoneAt, hold: 0.9, fx: "tilt" }, { t: handAt, hold: 1.2, fx: "pullBack" },
    { t: revealAt, hold: 1.4, fx: "pullBack" }, { t: smileAt + 0.2, hold: 1.4, fx: "tilt" },
  ];
  const body: BodyFx[] = [
    { t: shadowsAt, hold: 1.0, fx: "shrink" }, { t: kickAt, hold: 0.5, fx: "lean" },
    { t: crackAt, hold: 0.9, fx: "back" }, { t: fallAt, hold: 1.2, fx: "shrink" },
    { t: W("c3", "আপনার লাশ"), hold: 1.2, fx: "back" },
    { t: pulseAt, hold: 1.2, fx: "shrink" }, { t: handAt, hold: 1.4, fx: "shrink" },
    { t: smileAt, hold: 1.8, fx: "lean" },
  ];
  const blinkExtra = [shadowsAt + 0.5, crackAt + 0.4, fallAt + 0.5, weightAt + 0.4, intercomAt + 0.5, pulseAt + 0.5, phoneAt + 0.4, revealAt + 0.4];
  const acting: Acting = {
    emo: sortT(emo), gaze: sortT(gaze), gestures: sortT(gestures), head: sortT(head), body: sortT(body),
    blinks: blinkExtra,
    pos: [{ t: 0, x: 540 }, { t: kickAt, x: 500 }, { t: fallAt, x: 540 }, { t: pulseAt, x: 520 }, { t: smileAt, x: 540 }],
    trembleAt: (t) => (t < smileAt ? 0.9 : 0.03),
  };
  const cam: CamKey[] = [
    { t: 0, cx: 540, cy: 980, z: 1.65 },
    { t: W("a3", "মানুষ নেই"), cx: 470, cy: 960, z: 1.25 },
    { t: kickAt, cx: 560, cy: 1120, z: 1.55, cut: true },
    { t: fallAt, cx: 620, cy: 900, z: 1.4 },
    { t: weightAt, cx: 660, cy: 880, z: 1.9 },
    { t: intercomAt, cx: 460, cy: 900, z: 1.35, cut: true },
    { t: W("c3", "তিন নম্বর"), cx: 540, cy: 1000, z: 2.0 },
    { t: pulseAt, cx: 500, cy: 1100, z: 1.8 },
    { t: phoneAt, cx: 600, cy: 1040, z: 1.7 },
    { t: silenceAt, cx: 540, cy: 1000, z: 2.2 },
    { t: handAt, cx: 620, cy: 980, z: 1.9, cut: true },
    { t: revealAt, cx: 640, cy: 940, z: 2.0 },
    { t: smileAt, cx: 540, cy: 1000, z: 2.15 },
    { t: endingAt, cx: 540, cy: 980, z: 2.4 },
    { t: cardAt, cx: 540, cy: 960, z: 1.0, cut: true },
  ];
  const shakes: Shake[] = [
    { t: shadowsAt, dur: 0.45, amp: 15 }, { t: kickAt, dur: 0.35, amp: 18 },
    { t: crackAt, dur: 0.5, amp: 14 }, { t: fallAt, dur: 0.9, amp: 34 },
    { t: weightAt, dur: 0.4, amp: 12 }, { t: W("c3", "আপনার লাশ"), dur: 0.6, amp: 18 },
    { t: handAt, dur: 0.6, amp: 22 }, { t: revealAt, dur: 0.7, amp: 26 },
    { t: endingAt, dur: 0.35, amp: 16 },
  ];
  const sfx: MorgueSfxEvent[] = [
    { t: shadowsAt, type: "nailScratch" }, { t: countdownAt, type: "tick" },
    { t: kickAt, type: "thud" }, { t: crackAt, type: "drop" },
    { t: fallAt - 0.25, type: "cableSnap" }, { t: fallAt, type: "liftCrash" },
    { t: weightAt, type: "tick" }, { t: intercomAt, type: "radioStatic" },
    { t: W("c3", "আপনার লাশ"), type: "drop" }, { t: pulseAt, type: "flat" },
    { t: phoneAt, type: "phoneRing" }, { t: phoneAt + 0.7, type: "motherWail" },
    { t: handAt, type: "horrorSting" }, { t: revealAt, type: "horrorSting" },
    { t: revealAt + 0.1, type: "drop" }, { t: blackEyesAt, type: "coldWhisper" },
    { t: endingAt, type: "coldWhisper" }, { t: cardAt, type: "drop" },
  ];
  for (let t = 0.5; t < kickAt; t += 0.5) sfx.push({ t, type: "heart" });
  for (let t = crackAt + 0.4; t < fallAt; t += 0.4) sfx.push({ t, type: "heart" });
  for (let t = countdownAt + 1; t < silenceAt; t += 1) sfx.push({ t, type: "tick" });
  sortT(sfx);

  const props = (t: number): MorgueProps => {
    const silent = t >= silenceAt && t < L.d1.start;
    const card = t >= cardAt;
    const left = clamp(45 - t, 0, 45);
    const whole = Math.ceil(left - 1e-6);
    const mm = String(Math.floor(whole / 60)).padStart(2, "0");
    const ss = String(whole % 60).padStart(2, "0");
    return {
      scene: "room", gas: 0, alarm: card ? 0 : 1, monitor: "off", scratch: 0,
      whiteBtn: 0, doorSlam: 0, blackout: card ? 1 : 0,
      glitch: (t > fallAt && t < fallAt + 0.4) || (t > revealAt && t < revealAt + 0.35) ? 1 : 0,
      timerText: `${mm}:${ss}`, timerMode: card ? "hidden" : "big",
      endCard: smooth((t - cardAt) / 0.5), coldTint: 1,
      layers: {
        drone: card ? 0.15 : silent ? 0 : 0.7,
        music: silent || card ? 0 : t < intercomAt ? 0.8 : t < revealAt ? 0.55 : 0.95,
        hiss: t >= intercomAt && t < pulseAt ? 0.5 : 0, alarm: false,
      },
      threeShadows: smooth((t - shadowsAt) / 0.4),
      countdown: card ? 0 : smooth((t - countdownAt) / 0.4),
      hookText: clamp(1 - Math.max(0, t - end(L.a3)) / 0.5),
      kickCrack: smooth((t - crackAt) / 0.35),
      bloodFlow: clamp((t - crackAt) / 4),
      kickAnim: t >= kickAt - 0.16 && t <= kickAt + 0.64
        ? Math.sin(clamp((t - kickAt + 0.16) / 0.8) * Math.PI)
        : 0,
      liftFall: smooth((t - fallAt) / 0.5),
      weight240: smooth((t - weightAt) / 0.4),
      intercom: t >= intercomAt && t < pulseAt ? smooth((t - intercomAt) / 0.3) : 0,
      openLoopText: t >= loopTextAt && t < pulseAt ? smooth((t - loopTextAt) / 0.4) : 0,
      noPulse: smooth((t - pulseAt) / 0.6),
      phoneAmmu: t >= phoneAt && t < handAt ? smooth((t - phoneAt) / 0.35) : 0,
      professorHand: smooth((t - handAt) / 0.6),
      professorReveal: smooth((t - revealAt) / 0.6),
      blackEyes: smooth((t - blackEyesAt) / 0.35),
      mirrorEnding: smooth((t - endingAt) / 0.5),
      finaleCard: smooth((t - cardAt) / 0.5),
      impactFlash: clamp(1 - Math.abs(t - crackAt) / 0.085),
      fallImpact: clamp(1 - Math.abs(t - (fallAt + 0.5)) / 0.11),
      cameraPunch: Math.max(
        clamp(1 - Math.abs(t - kickAt) / 0.12),
        clamp(1 - Math.abs(t - crackAt) / 0.18),
        clamp(1 - Math.abs(t - (fallAt + 0.5)) / 0.22),
        clamp(1 - Math.abs(t - handAt) / 0.2),
        clamp(1 - Math.abs(t - revealAt) / 0.24),
      ),
      shadowReach: smooth((t - (shadowsAt + 0.35)) / 1.1),
      floorText: t < fallAt ? "লিফট" : "মাইনাস ১ — মর্গ",
      weightText: t < weightAt ? "ওজন: ৩ জন" : "২৪০ কেজি — ৪ জন!",
    };
  };
  return {
    title: "আয়নার পেছনের খুনি — Part 2", duration, lines, acting, cam,
    shakes, sfx: sfx as SfxEvent[], blinkSeed: 47,
    props: props as StoryData["props"],
  };
}

export const MORGUE2 = buildMorgue2();
export const SILENCE_WINDOW = { start: MORGUE2.lines.find((l) => l.id === "d1")!.start - 1, end: MORGUE2.lines.find((l) => l.id === "d1")!.start };
