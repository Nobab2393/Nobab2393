import {
  Acting, BodyFx, CamKey, Emotion, Gesture, HeadFx, Line, LineDef,
  SceneProps, SfxEvent, Shake, StoryData, clamp, smooth, wordTime,
} from "./engine";
import naturalDurations from "../../../voice/natural-durations.json";

export interface Morgue3Props extends SceneProps {
  morgueRoom: number; countdown: number; hookText: number;
  kashemDead: number; footsteps: number; keyBreak: number;
  sheetReveal: number; openLoopText: number; recorder: number;
  table3Empty: number; bloodyHands: number; flashback: number;
  killerReveal: number; loopTrap: number; devilSmile: number;
  trilogyCard: number; tableText: string;
  impactFlash: number; cameraPunch: number;
  flashbackIndex: number; liftReturn: number; revealSilence: number;
}
export type Morgue3Sfx = SfxEvent["type"] | "drip" | "metalDoor" | "keySnap" |
  "sheetWhoosh" | "tapeSpeed" | "flashCuts" | "liftBell" | "devilLaugh";
export interface Morgue3SfxEvent { t: number; type: Morgue3Sfx }

// Approved trimmed narration. On-screen hook/open-loop/end-card copy remains
// verbatim from the supplied screenplay; only spoken/subtitle lines were cut.
export const MORGUE3_DEFS: LineDef[] = [
  { id: "a1", speaker: "narrator", gap: 0.2, text: "সায়ান ঢুকল মর্গের হিমঘরে…", keys: ["মর্গের হিমঘরে"] },
  { id: "a2", speaker: "narrator", gap: 0.1, text: "এখানেই রহস্যের চাবি!", keys: ["রহস্যের চাবি"] },
  { id: "b1", speaker: "narrator", gap: 0.7, text: "কাশেম মৃত, পেছনে পায়ের শব্দ!", keys: ["কাশেম মৃত", "পায়ের শব্দ"] },
  { id: "b2", speaker: "narrator", gap: 0.15, text: "এক্সিটে চাবিটা ভেঙে গেল!", keys: ["এক্সিটে", "চাবিটা ভেঙে"] },
  { id: "b3", speaker: "narrator", gap: 0.15, text: "পালানোর সব পথ বন্ধ!", keys: ["সব পথ বন্ধ"] },
  { id: "c1", speaker: "narrator", gap: 0.9, text: "টেবিলে প্রফেসর আর লিফটম্যানের লাশ!", keys: ["প্রফেসর", "লিফটম্যানের"] },
  { id: "c2", speaker: "narrator", gap: 0.15, text: "ইন্টারকমে কাশেমের গলা!", keys: ["ইন্টারকমে কাশেমের গলা"] },
  { id: "c3", speaker: "narrator", gap: 0.1, text: "রেকর্ডারটা সায়ানের পকেটে!", keys: ["রেকর্ডারটা", "পকেটে"] },
  { id: "d1", speaker: "narrator", gap: 1.1, text: "লিফটে কোনো ভূত ছিল না!", keys: ["কোনো ভূত ছিল না"] },
  { id: "d2", speaker: "narrator", gap: 0.15, text: "তিন নম্বর টেবিলটা খালি!", keys: ["তিন নম্বর", "টেবিলটা খালি"] },
  { id: "d3", speaker: "narrator", gap: 0.15, text: "আসল খুনি কোনো প্রফেসর নয়…", keys: ["আসল খুনি", "প্রফেসর নয়"] },
  { id: "d4", speaker: "narrator", gap: 0.1, text: "স্বয়ং ডক্টর সায়ান নিজে!", keys: ["ডক্টর সায়ান নিজে"] },
  { id: "d5", speaker: "narrator", gap: 0.15, text: "মাল্টিপল পারসোনালিটিতে নিজের খুনগুলোকেই সে ভূত ভাবছিল!", keys: ["মাল্টিপল পারসোনালিটিতে", "ভূত ভাবছিল"] },
  { id: "e1", speaker: "narrator", gap: 0.7, text: "প্রথম ফ্রেমের অমিলটা খুঁজে নাও!", keys: ["প্রথম ফ্রেমের", "অমিলটা"] },
  { id: "e2", speaker: "narrator", gap: 0.15, text: "কমেন্টে বলো!", keys: ["কমেন্টে বলো"] },
];

const byId = (lines: Line[]) => Object.fromEntries(lines.map(l => [l.id, l]));
const end = (l: Line) => l.start + l.dur;
const sortT = <T extends { t: number }>(a: T[]) => a.sort((x, y) => x.t - y.t);

// Natural-speed trimmed narration is 33.38s. Four dramatic holds bring the
// last subtitle to exactly 43s; no time compression is applied.
export const DRAMATIC_HOLDS: Record<string, number> = { a2: 0.8, b3: 0.9, d5: 1.2, e2: 1.77 };
export interface Morgue3AudioMap { [id: string]: { duration: number } | undefined }
export function layoutMorgue3Lines(
  defs: LineDef[],
  audio: Morgue3AudioMap = {},
): Line[] {
  const natural = naturalDurations as Record<string, number>;
  let cursor = 0;
  return defs.map(d => {
    cursor += d.gap + (DRAMATIC_HOLDS[d.id] ?? 0);
    const start = cursor;
    const dur = audio[d.id]?.duration ?? natural[d.id];
    cursor += dur;
    return { ...d, say: d.say ?? d.text, start, dur };
  });
}

export function buildMorgue3(audio: Morgue3AudioMap = {}): StoryData {
  const lines = layoutMorgue3Lines(MORGUE3_DEFS, audio);
  const L = byId(lines);
  const W = (id: string, sub: string) => wordTime(L[id], sub);
  const roomAt = 0;
  const countdownAt = 0.3;
  const kashemAt = W("b1", "কাশেম");
  const stepsAt = W("b1", "পায়ের শব্দ");
  const keyAt = W("b2", "চাবিটা");
  const sheetAt = L.c1.start - 0.3;
  const loopTextAt = end(L.c1) + 0.2;
  const recorderAt = W("c3", "রেকর্ডারটা");
  const table3At = L.d1.start - 1.6;
  const handsAt = table3At + 0.7;
  const silenceAt = L.d1.start - 1.0;
  const flashAt = W("d4", "ডক্টর সায়ান");
  const revealAt = W("d3", "আসল খুনি");
  const bellAt = end(L.d5) + 0.25;
  const loopAt = L.e1.start;
  const cardAt = 43;
  const duration = 45;

  const emo: { t: number; e: Emotion; d?: number }[] = [
    { t: 0, e: "fear" }, { t: roomAt, e: "shocked", d: 0.08 },
    { t: kashemAt, e: "shocked", d: 0.06 }, { t: stepsAt, e: "fear", d: 0.2 },
    { t: keyAt, e: "shocked", d: 0.06 }, { t: W("b3", "সব পথ"), e: "fear", d: 0.3 },
    { t: sheetAt, e: "shocked", d: 0.06 }, { t: recorderAt, e: "shocked", d: 0.06 },
    { t: table3At, e: "fear", d: 0.35 }, { t: handsAt, e: "shocked", d: 0.06 },
    { t: flashAt, e: "shocked", d: 0.05 }, { t: W("d5", "ভূত ভাবছিল"), e: "sad", d: 0.5 },
    { t: bellAt, e: "happy", d: 0.6 }, { t: loopAt, e: "happy", d: 0.8 },
  ];
  const gaze = [
    { t: 0, x: 0, y: 0.2 }, { t: kashemAt, x: -0.6, y: 0.8 },
    { t: stepsAt, x: 0.9, y: 0 }, { t: keyAt, x: 0.7, y: 0.4 },
    { t: sheetAt, x: -0.4, y: 0.5 }, { t: recorderAt, x: 0.4, y: 0.8 },
    { t: table3At, x: 0, y: 0.6 }, { t: handsAt, x: 0, y: 0.9 },
    { t: flashAt, x: 0, y: -0.3 }, { t: bellAt, x: 0.8, y: -0.4 },
    { t: loopAt, x: 0, y: 0 },
  ];
  const gestures: Gesture[] = [
    { t: 0, hold: 1.4, pose: "fearUp", tremble: 1, fall: 0.3 },
    { t: kashemAt, hold: 1.2, pose: "gasp", tremble: 1 },
    { t: stepsAt, hold: 1.0, pose: "freezeAir", tremble: 1 },
    { t: keyAt, hold: 1.2, pose: "clench", tremble: 0.9 },
    { t: W("b3", "সব পথ"), hold: 1.0, pose: "gasp", tremble: 1 },
    { t: sheetAt, hold: 1.4, pose: "freezeAir", tremble: 1 },
    { t: recorderAt, hold: 1.4, pose: "chest", tremble: 0.9 },
    { t: table3At, hold: 1.2, pose: "reachWhite", tremble: 0.9 },
    { t: handsAt, hold: 1.4, pose: "chest", tremble: 0.8 },
    { t: flashAt, hold: 1.2, pose: "freezeAir", tremble: 0.4 },
    { t: bellAt, hold: 1.4, pose: "clench", tremble: 0.05 },
    { t: loopAt, hold: 1.8, pose: "reachWhite", tremble: 0.03 },
  ];
  const head: HeadFx[] = [
    { t: roomAt, hold: 0.8, fx: "pullBack" }, { t: kashemAt, hold: 0.9, fx: "down" },
    { t: stepsAt, hold: 0.8, fx: "shake" }, { t: keyAt, hold: 0.9, fx: "shake" },
    { t: sheetAt, hold: 1.0, fx: "pullBack" }, { t: recorderAt, hold: 1.0, fx: "down" },
    { t: table3At, hold: 1.1, fx: "down" }, { t: handsAt, hold: 1.2, fx: "down" },
    { t: flashAt, hold: 1.2, fx: "pullBack" }, { t: loopAt + 0.2, hold: 1.4, fx: "tilt" },
  ];
  const body: BodyFx[] = [
    { t: roomAt, hold: 1.0, fx: "shrink" }, { t: kashemAt, hold: 1.0, fx: "back" },
    { t: stepsAt, hold: 0.9, fx: "shrink" }, { t: keyAt, hold: 1.0, fx: "lean" },
    { t: sheetAt, hold: 1.2, fx: "back" }, { t: recorderAt, hold: 1.2, fx: "shrink" },
    { t: table3At, hold: 1.2, fx: "lean" }, { t: flashAt, hold: 1.2, fx: "shrink" },
    { t: bellAt, hold: 1.6, fx: "lean" },
  ];
  const blinkExtra = [0.5, kashemAt + 0.4, keyAt + 0.4, sheetAt + 0.5, recorderAt + 0.5, table3At + 0.5, handsAt + 0.4];
  const acting: Acting = {
    emo: sortT(emo), gaze: sortT(gaze), gestures: sortT(gestures),
    head: sortT(head), body: sortT(body), blinks: blinkExtra,
    pos: [
      { t: 0, x: 540 }, { t: kashemAt, x: 460 }, { t: keyAt, x: 640 },
      // Wide corpse tableau: Sayan steps left so tables 2 and 3 stay readable.
      { t: sheetAt, x: 300 }, { t: recorderAt, x: 580 },
      // Empty-table insert: the lens and body clear the center of table 3.
      { t: table3At, x: 300 }, { t: handsAt, x: 300 }, { t: silenceAt, x: 320 },
      { t: L.d1.start, x: 340 }, { t: L.d2.start, x: 350 },
      { t: revealAt, x: 420 }, { t: flashAt, x: 420 },
      { t: L.d5.start, x: 380 }, { t: bellAt, x: 540 },
    ],
    trembleAt: t => (t < bellAt ? 0.9 : 0.03),
  };
  const cam: CamKey[] = [
    { t: 0, cx: 540, cy: 1000, z: 1.5 },
    { t: kashemAt, cx: 470, cy: 1150, z: 1.7, cut: true },
    { t: stepsAt, cx: 640, cy: 960, z: 1.4 },
    { t: keyAt, cx: 660, cy: 1040, z: 1.9 },
    { t: sheetAt, cx: 540, cy: 1050, z: 1.15, cut: true },
    { t: recorderAt, cx: 580, cy: 1100, z: 1.9 },
    { t: table3At, cx: 540, cy: 1100, z: 1.85 },
    { t: handsAt, cx: 540, cy: 1080, z: 2.1 },
    { t: silenceAt, cx: 540, cy: 1000, z: 2.25 },
    { t: L.d1.start, cx: 540, cy: 1080, z: 1.8 },
    { t: L.d2.start, cx: 540, cy: 1120, z: 2.0 },
    { t: revealAt, cx: 540, cy: 980, z: 1.75 },
    { t: flashAt, cx: 540, cy: 1000, z: 2.0, cut: true },
    { t: L.d5.start, cx: 540, cy: 1020, z: 1.65, cut: true },
    { t: bellAt, cx: 540, cy: 960, z: 1.25 },
    { t: loopAt, cx: 540, cy: 980, z: 2.35, cut: true },
    { t: cardAt, cx: 540, cy: 960, z: 1.0, cut: true },
  ];
  const shakes: Shake[] = [
    { t: roomAt, dur: 0.5, amp: 16 }, { t: kashemAt, dur: 0.6, amp: 20 },
    { t: stepsAt, dur: 0.7, amp: 12 }, { t: keyAt, dur: 0.45, amp: 18 },
    { t: sheetAt, dur: 0.6, amp: 20 }, { t: recorderAt, dur: 0.6, amp: 18 },
    { t: table3At, dur: 0.5, amp: 14 }, { t: handsAt, dur: 0.5, amp: 16 },
    { t: flashAt, dur: 0.8, amp: 28 }, { t: loopAt, dur: 0.35, amp: 14 },
  ];
  const sfx: Morgue3SfxEvent[] = [
    { t: roomAt, type: "metalDoor" }, { t: roomAt + 0.4, type: "drip" },
    { t: countdownAt, type: "tick" }, { t: kashemAt, type: "drop" },
    { t: stepsAt, type: "thud" }, { t: stepsAt + 0.55, type: "thud" },
    { t: stepsAt + 1.1, type: "thud" }, { t: keyAt, type: "keySnap" },
    { t: sheetAt, type: "sheetWhoosh" }, { t: W("c1", "লাশ"), type: "drop" },
    { t: recorderAt, type: "tapeSpeed" }, { t: table3At, type: "sheetWhoosh" },
    { t: handsAt, type: "drip" }, { t: flashAt, type: "flashCuts" },
    { t: flashAt + 0.1, type: "horrorSting" }, { t: W("d5", "ভূত ভাবছিল"), type: "flat" },
    { t: bellAt, type: "liftBell" }, { t: loopAt, type: "devilLaugh" },
    { t: loopAt + 0.2, type: "coldWhisper" }, { t: cardAt, type: "flat" },
  ];
  for (let t = 0.5; t < kashemAt; t += 0.5) sfx.push({ t, type: "heart" });
  for (let t = countdownAt + 1; t < silenceAt; t += 1) sfx.push({ t, type: "tick" });
  for (let t = roomAt + 1.6; t < sheetAt; t += 1.6) sfx.push({ t, type: "drip" });
  sortT(sfx);

  const props = (t: number): Morgue3Props => {
    const silent = t >= silenceAt && t < L.d1.start;
    const card = t >= cardAt;
    const left = clamp(45 - t, 0, 45);
    const whole = Math.ceil(left - 1e-6);
    return {
      scene: "room", gas: 0, alarm: card ? 0 : 1, monitor: "off", scratch: 0,
      whiteBtn: 0, doorSlam: t < roomAt + 0.6 ? 1 : 0, blackout: card ? 1 : 0,
      glitch: (t > flashAt && t < flashAt + 0.9) || (t > loopAt && t < loopAt + 0.3) ? 1 : 0,
      timerText: `${String(Math.floor(whole / 60)).padStart(2, "0")}:${String(whole % 60).padStart(2, "0")}`,
      timerMode: card ? "hidden" : "big", endCard: smooth((t - cardAt) / 0.5), coldTint: 1,
      layers: {
        drone: card ? 0.15 : silent ? 0 : 0.7,
        music: silent || card ? 0 : t < sheetAt ? 0.8 : t < flashAt ? 0.55 : 0.95,
        hiss: t >= recorderAt && t < table3At ? 0.5 : 0, alarm: false,
      },
      morgueRoom: 1,
      countdown: card ? 0 : smooth((t - countdownAt) / 0.4),
      hookText: clamp(1 - Math.max(0, t - end(L.a2)) / 0.5),
      kashemDead: smooth((t - kashemAt) / 0.4),
      footsteps: t >= stepsAt && t < sheetAt ? smooth((t - stepsAt) / 0.5) : 0,
      keyBreak: smooth((t - keyAt) / 0.35),
      sheetReveal: smooth((t - sheetAt) / 0.5),
      openLoopText: t >= loopTextAt && t < recorderAt ? smooth((t - loopTextAt) / 0.4) : 0,
      recorder: t >= recorderAt && t < flashAt ? smooth((t - recorderAt) / 0.35) : 0,
      table3Empty: smooth((t - table3At) / 0.5),
      bloodyHands: smooth((t - handsAt) / 0.5),
      flashback: t >= flashAt && t < flashAt + 1.1 ? smooth((t - flashAt) / 0.2) : 0,
      killerReveal: smooth((t - revealAt) / 0.6),
      loopTrap: smooth((t - loopAt) / 0.4),
      devilSmile: smooth((t - loopAt) / 0.45),
      trilogyCard: smooth((t - cardAt) / 0.5),
      tableText: t < table3At ? "টেবিল ১ · ২ · ৩" : "টেবিল ৩ — খালি!",
      impactFlash: Math.max(
        clamp(1 - Math.abs(t - flashAt) / 0.09),
        clamp(1 - Math.abs(t - (table3At + 0.2)) / 0.12),
      ),
      cameraPunch: Math.max(
        clamp(1 - Math.abs(t - keyAt) / 0.15),
        clamp(1 - Math.abs(t - sheetAt) / 0.18),
        clamp(1 - Math.abs(t - flashAt) / 0.22),
        clamp(1 - Math.abs(t - loopAt) / 0.2),
      ),
      flashbackIndex: t >= flashAt && t < flashAt + 1.1
        ? Math.min(4, Math.floor((t - flashAt) / 0.22)) : -1,
      liftReturn: t >= bellAt && t < loopAt ? smooth((t - bellAt) / 0.35) : 0,
      revealSilence: silent ? 1 : 0,
    };
  };
  return {
    title: "টেবিল নম্বর ৩ — Part 3 (FINALE)", duration, lines, acting, cam,
    shakes, sfx: sfx as SfxEvent[], blinkSeed: 48, props: props as StoryData["props"],
  };
}
export const MORGUE3 = buildMorgue3();
export const SILENCE_WINDOW = {
  start: MORGUE3.lines.find(l => l.id === "d1")!.start - 1,
  end: MORGUE3.lines.find(l => l.id === "d1")!.start,
};

const lineById = (id: string) => MORGUE3.lines.find(l => l.id === id)!;
export const MORGUE3_CUES = {
  silenceAt: lineById("d1").start - 1,
  silenceEnd: lineById("d1").start,
  flashAt: wordTime(lineById("d4"), "ডক্টর সায়ান"),
  bellAt: lineById("d5").start + lineById("d5").dur + 0.25,
  loopAt: lineById("e1").start,
  cardAt: 43,
};
