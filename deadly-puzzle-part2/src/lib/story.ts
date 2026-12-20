import {
  Acting, BodyFx, CamKey, Emotion, Gesture, HeadFx, Line, LineAudio, LineDef,
  SceneProps, SfxEvent, Shake, StoryData, clamp, layoutLines, makeBlinks, smooth, wordTime,
} from "./engine";

// ───────────────────────────────────────────────────────────────
// Line scripts. "text" = subtitle, "say" = spoken form.
// ───────────────────────────────────────────────────────────────
export const EPISODE_DEFS: LineDef[] = [
  // 1 · HOOK
  { id: "a1", speaker: "narrator", gap: 1.3, text: "এই বন্ধ ঘরে ঢোকার পর গত ১০০ বছরে", say: "এই বন্ধ ঘরে ঢোকার পর গত একশো বছরে", keys: ["১০০ বছরে"] },
  { id: "a2", speaker: "narrator", gap: 0.15, text: "একজন মানুষও জীবিত বের হতে পারেনি!", keys: ["জীবিত"] },
  { id: "a3", speaker: "narrator", gap: 0.3, text: "আরিফের হাতে সময় মাত্র ৬০ সেকেন্ড!", say: "আরিফের হাতে সময় মাত্র ষাট সেকেন্ড!", keys: ["৬০ সেকেন্ড"] },
  // 2 · SETUP
  { id: "b1", speaker: "narrator", gap: 1.0, text: "সামনে রাখা একটা চিরকূট, যাতে লেখা—", keys: ["চিরকূট"] },
  { id: "b2", speaker: "narrator", gap: 0.15, text: "'একটি ভুল বোতাম তোমাকে সাথে সাথে ছাই করে দেবে,", keys: ["ভুল বোতাম", "ছাই"] },
  { id: "b3", speaker: "narrator", gap: 0.1, text: "আর সঠিক বোতামটি খুলবে মুক্তির দরজা!'", keys: ["সঠিক বোতামটি", "মুক্তির দরজা"] },
  { id: "b4", speaker: "arif", gap: 0.5, text: "ছাই করে দেবে...? এ কী হচ্ছে!", keys: ["ছাই"] },
  // 3 · PUZZLE
  { id: "c1", speaker: "arif", gap: 2.7, text: "যার কোনো মুখ নেই কিন্তু সে সত্য বলে,", keys: ["মুখ নেই", "সত্য"] },
  { id: "c2", speaker: "arif", gap: 0.2, text: "যাকে ভাঙলে সে দ্বিগুণ হয়— সে কে?", keys: ["দ্বিগুণ", "সে কে?"] },
  { id: "c3", speaker: "narrator", gap: 0.6, text: "ঘরটিতে ধীরে ধীরে বিষাক্ত গ্যাস ছড়াতে শুরু করেছে।", keys: ["বিষাক্ত গ্যাস"] },
  { id: "c4", speaker: "narrator", gap: 0.2, text: "লাল বোতামে আঁকা 'আগুন', নীলে 'পানি',", keys: ["আগুন", "পানি"] },
  { id: "c5", speaker: "narrator", gap: 0.1, text: "আর কালোতে আঁকা 'একটি ভাঙা আয়না'!", keys: ["ভাঙা আয়না"] },
  // 4 · TWIST
  { id: "d1", speaker: "narrator", gap: 1.0, text: "আরিফ নীল বোতাম চাপতে যাবে,", keys: ["নীল বোতাম"] },
  { id: "d2", speaker: "narrator", gap: 0.2, text: "ঠিক তখনই সে মেঝের রক্তের দাগে", keys: ["রক্তের দাগে"] },
  { id: "d3", speaker: "narrator", gap: 0.1, text: "দেখতে পেল এক সাংঘাতিক সত্য—", keys: ["সাংঘাতিক সত্য"] },
  { id: "d4", speaker: "narrator", gap: 0.55, text: "'ধাঁধার উত্তরটা একটা মিথ্যা!'", keys: ["মিথ্যা!'"] },
  { id: "d5", speaker: "arif", gap: 0.7, text: "মিথ্যা...? তাহলে... উত্তরটা কী?", keys: ["মিথ্যা"] },
  // 5 · CLIFFHANGER
  { id: "e1", speaker: "narrator", gap: 1.0, text: "আরিফ কি বোতামটি চাপতে পারল? নাকি সে-ও মারা গেল?", keys: ["চাপতে পারল?", "মারা গেল?"] },
  { id: "e2", speaker: "narrator", gap: 1.6, text: "উত্তর জানতে এখনই 'Part 2' লিখে কমেন্ট করুন", say: "উত্তর জানতে এখনই পার্ট টু লিখে কমেন্ট করুন", keys: ["'Part 2'"] },
  { id: "e3", speaker: "narrator", gap: 0.1, text: "এবং চ্যানেলটি সাবস্ক্রাইব করুন!", keys: ["সাবস্ক্রাইব"] },
];

export const TEST_DEFS: LineDef[] = [
  { id: "t1", speaker: "narrator", gap: 2.6, text: "'ধাঁধার উত্তরটা একটা মিথ্যা!'", keys: ["মিথ্যা!'"] },
  { id: "t2", speaker: "arif", gap: 1.5, text: "মিথ্যা...? তাহলে উত্তরটা কী?", keys: ["মিথ্যা", "উত্তরটা কী?"] },
];

// ───────────────────────────────────────────────────────────────
function byId(lines: Line[]) {
  const m: Record<string, Line> = {};
  for (const l of lines) m[l.id] = l;
  return m;
}
const end = (l: Line) => l.start + l.dur;
const sortT = <T extends { t: number }>(a: T[]) => a.sort((x, y) => x.t - y.t);
const pad = (n: number) => String(n).padStart(2, "0");

const baseProps: SceneProps = {
  scene: "room", gas: 0, alarm: 0, monitor: "off", scratch: 0, whiteBtn: 0, doorSlam: 1,
  blackout: 0, glitch: 0, timerText: "00:60", timerMode: "small", endCard: 0, coldTint: 1,
  layers: { drone: 0.5, music: 0.5, hiss: 0, alarm: false },
};

// ═══════════════════ FULL EPISODE ═══════════════════
export function buildEpisode(audio: Record<string, LineAudio | undefined>): StoryData {
  const lines = layoutLines(EPISODE_DEFS, 0, audio);
  const L = byId(lines);
  const W = (id: string, sub: string) => wordTime(L[id], sub);

  const cut2 = end(L.a3) + 0.3;
  const cut3 = end(L.b4) + 0.4;
  const walkStart = cut3 + 0.3;
  const walkEnd = walkStart + 1.7;
  const cut4 = end(L.c5) + 0.4;
  const cut5 = end(L.d5) + 0.4;
  const tBlack = end(L.e1) + 0.45;
  const duration = end(L.e3) + 1.6;
  const reveal = W("d2", "রক্তের");
  const whiteAt = L.e1.start + 0.6;

  // ── acting
  const emo: { t: number; e: Emotion; d?: number }[] = [
    { t: 0, e: "normal" },
    { t: 0.42, e: "shocked", d: 0.1 },
    { t: 1.1, e: "fear", d: 0.25 },
    { t: W("a2", "জীবিত"), e: "shocked", d: 0.15 },
    { t: L.a3.start, e: "fear", d: 0.3 },
    { t: cut2, e: "normal", d: 0.01 },
    { t: W("b2", "ছাই"), e: "shocked", d: 0.15 },
    { t: L.b3.start + 0.3, e: "fear", d: 0.3 },
    { t: W("b3", "মুক্তির"), e: "thinking", d: 0.35 },
    { t: L.b4.start, e: "fear", d: 0.2 },
    { t: cut3, e: "fear", d: 0.01 },
    { t: L.c1.start, e: "fear", d: 0.2 },
    { t: W("c2", "সে কে?"), e: "thinking", d: 0.35 },
    { t: L.c3.start + 0.2, e: "fear", d: 0.3 },
    { t: W("c4", "পানি"), e: "thinking", d: 0.3 },
    { t: cut4, e: "normal", d: 0.01 },
    { t: W("d1", "নীল"), e: "happy", d: 0.25 },
    { t: W("d2", "মেঝের"), e: "shocked", d: 0.12 },
    { t: W("d4", "মিথ্যা"), e: "shocked", d: 0.08 },
    { t: L.d5.start, e: "fear", d: 0.3 },
    { t: W("d5", "তাহলে"), e: "thinking", d: 0.35 },
    { t: cut5, e: "fear", d: 0.01 },
    { t: whiteAt + 0.1, e: "shocked", d: 0.15 },
    { t: W("e1", "নাকি"), e: "fear", d: 0.3 },
  ];

  const gaze = [
    { t: 0, x: -0.7, y: 0.1 },
    { t: 0.42, x: -0.9, y: -0.1 },
    { t: 1.0, x: 0, y: 0 }, // stare at camera
    { t: W("a2", "জীবিত") + 0.4, x: 0.1, y: 0.2 },
    { t: L.a3.start, x: 0, y: 0 },
    { t: cut2, x: 0.8, y: 0.1 },
    { t: W("b1", "চিরকূট"), x: 0.9, y: 0.25 },
    { t: W("b2", "ছাই"), x: 0.5, y: 0.5 },
    { t: W("b3", "মুক্তির"), x: -0.8, y: -0.5 },
    { t: L.b4.start, x: 0.8, y: 0.2 },
    { t: cut3, x: 0.7, y: 0.1 },
    { t: walkEnd, x: 0.8, y: -0.25 },
    { t: W("c2", "সে কে?"), x: -0.3, y: -0.7 },
    { t: L.c3.start, x: 0, y: 0.7 },
    { t: W("c3", "বিষাক্ত"), x: -0.6, y: 0.8 },
    { t: W("c4", "আগুন") - 0.15, x: 0.5, y: 0.75 },
    { t: W("c4", "পানি") - 0.15, x: 0.75, y: 0.75 },
    { t: W("c5", "ভাঙা") - 0.1, x: 1.0, y: 0.75 },
    { t: cut4, x: 0.75, y: 0.75 },
    { t: W("d2", "মেঝের"), x: 0.1, y: 1.1 },
    { t: W("d4", "মিথ্যা") + 0.5, x: 0, y: 0 },
    { t: L.d5.start + 0.5, x: -0.5, y: -0.6 },
    { t: cut5, x: 0.3, y: 0.2 },
    { t: whiteAt, x: 0.55, y: -0.5 },
    { t: W("e1", "নাকি"), x: 0.55, y: -0.5 },
  ];

  const gestures: Gesture[] = [
    { t: W("a2", "জীবিত"), hold: 1.0, pose: "fearUp", tremble: 1 },
    { t: W("a3", "৬০"), hold: 0.9, pose: "clench", tremble: 1 },
    { t: W("b1", "চিরকূট"), hold: 0.7, pose: "pointBox" },
    { t: W("b2", "ছাই"), hold: 0.8, pose: "fearUp", tremble: 1 },
    { t: W("b4", "এ কী"), hold: 0.7, pose: "freezeAir", tremble: 0.8 },
    { t: W("c2", "সে কে?"), hold: 1.2, pose: "chin" },
    { t: W("c3", "বিষাক্ত"), hold: 1.1, pose: "gasp", tremble: 0.6 },
    { t: W("c4", "আগুন"), hold: 0.25, pose: "pointRed", fall: 0.3 },
    { t: W("c4", "পানি"), hold: 0.25, pose: "pointBlue", fall: 0.3 },
    { t: W("c5", "ভাঙা"), hold: 0.4, pose: "pointBlack", fall: 0.35 },
    { t: W("d1", "নীল"), hold: Math.max(0.5, W("d4", "মিথ্যা") - W("d1", "নীল") - 0.3), pose: "reachBlue", tremble: 0.5, fall: 0.3 },
    { t: L.d5.start + 0.6, hold: 1.3, pose: "chin" },
    { t: whiteAt + 0.4, hold: tBlack - whiteAt - 0.9, pose: "reachWhite", tremble: 1, fall: 0.2 },
  ];

  const head: HeadFx[] = [
    { t: W("a2", "জীবিত"), hold: 0.8, fx: "pullBack" },
    { t: W("a3", "সময়"), hold: 0.4, fx: "down" },
    { t: W("b2", "ছাই"), hold: 0.9, fx: "pullBack" },
    { t: W("b3", "আর"), hold: 0.1, fx: "nod" },
    { t: W("b4", "এ কী"), hold: 0.3, fx: "shake" },
    { t: W("c2", "সে কে?"), hold: 1.0, fx: "tilt" },
    { t: L.c3.start + 0.4, hold: 0.6, fx: "down" },
    { t: W("c4", "পানি") + 0.2, hold: 0.1, fx: "nod" },
    { t: W("d2", "মেঝের"), hold: 1.8, fx: "down" },
    { t: W("d4", "মিথ্যা"), hold: 0.7, fx: "pullBack" },
    { t: W("d5", "মিথ্যা") + 0.1, hold: 0.2, fx: "shake" },
    { t: W("d5", "উত্তরটা"), hold: 0.8, fx: "tilt" },
    { t: whiteAt + 0.2, hold: 1.4, fx: "pullBack" },
    { t: W("e1", "নাকি"), hold: 0.4, fx: "down" },
  ];

  const body: BodyFx[] = [
    { t: W("a2", "জীবিত"), hold: 1.2, fx: "shrink" },
    { t: W("b2", "ছাই"), hold: 1.0, fx: "shrink" },
    { t: W("c3", "বিষাক্ত"), hold: 0.8, fx: "shrink" },
    { t: W("d4", "মিথ্যা"), hold: 0.7, fx: "back" },
    { t: whiteAt + 0.4, hold: 1.4, fx: "lean" },
  ];

  const blinkExtra = [
    0.95, W("a2", "জীবিত") + 0.9, L.a3.start + 1.5, W("b3", "আর") - 0.1, L.b4.start + 1.2,
    W("c2", "দ্বিগুণ"), W("c3", "গ্যাস") + 0.5, W("c5", "আর") - 0.1,
    W("d1", "চাপতে") + 0.2, W("d4", "মিথ্যা") + 0.55, L.d5.start + 1.1, whiteAt + 0.3, W("e1", "সে-ও") - 0.35,
  ];

  const acting: Acting = {
    emo: sortT(emo),
    gaze: sortT(gaze),
    gestures: sortT(gestures),
    head: sortT(head),
    body: sortT(body),
    blinks: blinkExtra,
    pos: [
      { t: 0, x: 540 },
      { t: cut2, x: 440 },
      { t: cut3, x: 440 },
      { t: walkStart, x: 440, walk: { t1: walkEnd, x1: 560 } },
      { t: cut4, x: 560 },
    ],
    trembleAt: (t) => (t < cut2 ? 0.8 : t < cut4 ? 0.35 + 0.25 * clamp((t - L.c3.start) / 10) : t > cut5 ? 0.8 : 0.3),
  };

  // ── camera
  const eyeZoom = { cx: 540, cy: 800, z: 4.3 };
  const cam: CamKey[] = [
    { t: 0, cx: 540, cy: 980, z: 1.05 },
    { t: 1.0, cx: 540, cy: 980, z: 1.05 },
    { t: 1.75, ...eyeZoom }, // fast zoom-in to the frozen eyes
    { t: W("a2", "জীবিত") + 0.7, ...eyeZoom },
    { t: L.a3.start - 0.1, cx: 540, cy: 860, z: 2.3 },
    { t: cut2, cx: 540, cy: 960, z: 1, cut: true },
    { t: cut3, cx: 580, cy: 1030, z: 1.15, cut: true },
    { t: walkEnd, cx: 650, cy: 1050, z: 1.25 },
    { t: cut4, cx: 650, cy: 1050, z: 1.25, cut: true },
    { t: L.d2.start, cx: 650, cy: 1050, z: 1.25 },
    { t: L.d2.start + 1.0, cx: 620, cy: 1190, z: 1.3 },
    { t: cut5, cx: 640, cy: 1000, z: 1.45, cut: true },
    { t: tBlack - 3.0, cx: 640, cy: 1000, z: 1.45 },
    { t: tBlack - 0.1, cx: 640, cy: 1005, z: 1.95 }, // slow push-in on the biggest beat
  ];

  const shakes: Shake[] = [
    { t: 0.45, dur: 0.8, amp: 26 },
    { t: reveal, dur: 0.5, amp: 12 },
    { t: W("d4", "মিথ্যা"), dur: 0.4, amp: 10 },
    { t: tBlack - 0.55, dur: 0.55, amp: 14 },
    { t: cut2, dur: 0.25, amp: 8 },
  ];

  // ── sfx
  const sfx: SfxEvent[] = [{ t: 0.45, type: "thud" }];
  for (let t = 0.9; t < cut2; t += 0.62) sfx.push({ t, type: "heart" });
  for (let t = cut2, i = 0; t < tBlack; t += 1, i++) {
    sfx.push({ t, type: i % 2 ? "tock" : "tick" });
    if (t < L.d1.start + 1) sfx.push({ t: t + 0.5, type: "alarm" });
  }
  for (let t = cut5, g = 0.55; t < tBlack; t += g, g = Math.max(0.3, g - 0.03)) sfx.push({ t, type: "heart" });
  sfx.push({ t: reveal, type: "drop" });
  sfx.push({ t: whiteAt, type: "slide" });
  sfx.push({ t: tBlack - 0.5, type: "glitch" });
  sfx.push({ t: tBlack, type: "flat" });
  sortT(sfx);

  const props = (t: number): SceneProps => {
    const inS1 = t < cut2;
    const timerV = 60 - 57 * clamp(t / tBlack);
    const afterBlack = t >= tBlack;
    const musicLvl = t < cut2 ? 0.45 : t < reveal ? 0.75 : t < cut5 ? 0 : afterBlack ? 0.3 : 0.9;
    const gas = clamp((t - L.c3.start) / (tBlack - L.c3.start));
    let monitor: SceneProps["monitor"] = "off";
    if (t >= cut2) monitor = "note";
    if (t >= walkEnd - 0.3) monitor = "riddle";
    if (t >= reveal) monitor = "error";
    return {
      scene: inS1 ? "door" : "room",
      gas: t >= L.c3.start ? gas : 0,
      alarm: t >= cut2 && !afterBlack ? 1 : 0,
      monitor,
      scratch: smooth((t - reveal - 0.3) / 1.4),
      whiteBtn: smooth((t - whiteAt) / 0.7),
      doorSlam: smooth(clamp((t - 0.12) / 0.33)) ** 2,
      blackout: afterBlack ? 1 : 0,
      glitch: t > tBlack - 0.6 && t < tBlack ? 1 : afterBlack ? (Math.sin(t * 7) > 0.92 ? 0.7 : 0) : 0,
      timerText: `00:${pad(Math.max(3, Math.ceil(timerV)))}`,
      timerMode: afterBlack ? "hidden" : t < 2.2 ? "big" : "small",
      endCard: afterBlack ? smooth((t - tBlack - 0.4) / 0.6) : 0,
      coldTint: 1,
      layers: {
        drone: afterBlack ? 0.2 : 0.55,
        music: musicLvl,
        hiss: t >= L.c3.start && !afterBlack ? 0.25 + 0.6 * gas : 0,
        alarm: false,
      },
    };
  };

  return {
    title: "দ্য ডেডলি পাজল: পার্ট ১",
    duration,
    lines,
    acting,
    cam,
    shakes,
    sfx,
    blinkSeed: 7,
    props,
  };
}

// ═══════════════════ 8-SECOND ACTING TEST ═══════════════════
export function buildTest(audio: Record<string, LineAudio | undefined>): StoryData {
  const lines = layoutLines(TEST_DEFS, 0, audio);
  const L = byId(lines);
  const W = (id: string, sub: string) => wordTime(L[id], sub);
  const shock = W("t1", "মিথ্যা");
  const duration = end(L.t2) + 1.2;

  const acting: Acting = {
    emo: [
      { t: 0, e: "normal" },
      { t: L.t1.start + 0.1, e: "thinking", d: 0.3 }, // listening, tense
      { t: shock, e: "shocked", d: 0.08 },
      { t: shock + 1.1, e: "fear", d: 0.3 },
      { t: L.t2.start + 0.2, e: "fear", d: 0.2 },
      { t: W("t2", "তাহলে"), e: "thinking", d: 0.3 },
    ],
    gaze: [
      { t: 0, x: 0, y: 0 },
      { t: 1.4, x: -0.6, y: -0.2 },
      { t: L.t1.start - 0.2, x: 0.5, y: 0.1 },
      { t: shock + 0.5, x: 0, y: 0 },
      { t: L.t2.start + 0.4, x: 0, y: 0 },
      { t: W("t2", "উত্তরটা"), x: -0.6, y: -0.6 },
    ],
    gestures: [
      { t: shock, hold: 1.1, pose: "freezeAir", tremble: 0.8, fall: 0.3 },
      { t: W("t2", "উত্তরটা"), hold: 1.0, pose: "chin" },
    ],
    head: [
      { t: 0.8, hold: 0.1, fx: "tilt" },
      { t: shock, hold: 0.9, fx: "pullBack" },
      { t: W("t2", "উত্তরটা"), hold: 0.8, fx: "tilt" },
    ],
    body: [{ t: shock, hold: 0.9, fx: "shrink" }],
    blinks: [shock + 0.55, L.t2.start - 0.2],
    pos: [{ t: 0, x: 560 }],
    trembleAt: (t) => (t > shock ? 0.6 : 0),
  };

  const sfx: SfxEvent[] = [{ t: shock, type: "drop" }];
  const props = (t: number): SceneProps => ({
    ...baseProps,
    monitor: "riddle",
    timerMode: "hidden",
    timerText: "00:60",
    layers: { drone: 0.5, music: t < shock ? 0.5 : 0, hiss: 0, alarm: false },
  });

  return {
    title: "অ্যাক্টিং টেস্ট (৮ সেকেন্ড)",
    duration,
    lines,
    acting,
    cam: [
      { t: 0, cx: 590, cy: 960, z: 1.75 },
      { t: shock + 0.2, cx: 590, cy: 960, z: 1.75 },
      { t: shock + 1.4, cx: 575, cy: 880, z: 2.0 },
    ],
    shakes: [{ t: shock, dur: 0.4, amp: 9 }],
    sfx,
    blinkSeed: 21,
    props,
  };
}

export { makeBlinks };
export type { StoryData };
