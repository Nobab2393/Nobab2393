import { buildLip, LipTrack, wordFrac } from "./lipsync";
import type { ExprKey } from "./acting";
import type { Cue, GestureName } from "./gestures";
import { NEUTRAL } from "./face";

export type SceneId = "studio" | "field" | "icu" | "split" | "closeup";

export interface Line {
  id: string;
  speaker: "host" | "worker" | "apa";
  text: string;
  start: number;
  end: number;
  emotion: string;
  intensity: number;
  gesture: GestureName;
  keys: string[];
}
export interface Shot {
  start: number;
  end: number;
  scene: SceneId;
}
export interface TimeRef {
  t?: number;
  line?: string;
  word?: string;
  off?: number;
}
export interface CueDef extends TimeRef {
  dur: number;
  g: GestureName;
}
export interface FaceDef extends TimeRef {
  emo: string;
  k?: number;
  tr?: number;
  look?: [number, number];
  glY?: number;
}
export interface EventDef extends TimeRef {
  name: string;
}
export interface Episode {
  slug: string;
  title: string;
  language: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  endCard: string;
  endCardKeys: string[];
  lines: Line[];
  shots: Shot[];
  cues: CueDef[];
  faces: FaceDef[];
  events: EventDef[];
}

export interface RtLine extends Line {
  lip: LipTrack;
}
export interface Runtime {
  ep: Episode;
  lines: RtLine[];
  cues: Cue[];
  hostKeys: ExprKey[];
  beats: number[];
  blinkExtra: number[];
  events: Record<string, number[]>;
  ev: (name: string, i?: number) => number;
  lineAt: (t: number) => RtLine | null;
  shotAt: (t: number) => Shot;
  timeOf: (r: TimeRef) => number;
}

export function buildRuntime(ep: Episode): Runtime {
  const lines: RtLine[] = ep.lines.map((l) => ({ ...l, lip: buildLip(l.text) }));
  const byId = new Map(lines.map((l) => [l.id, l]));
  const timeOf = (r: TimeRef) => {
    if (r.line) {
      const l = byId.get(r.line);
      if (l) {
        const f = r.word ? wordFrac(l.lip, r.word) : 0;
        return l.start + f * (l.end - l.start) * 0.94 + (r.off ?? 0);
      }
    }
    return (r.t ?? 0) + (r.off ?? 0);
  };
  const events: Record<string, number[]> = {};
  for (const e of ep.events) (events[e.name] ||= []).push(timeOf(e));
  const cues: Cue[] = ep.cues.map((c) => ({ t: timeOf(c), dur: c.dur, g: c.g })).sort((a, b) => a.t - b.t);
  // lines without explicit cue get a generic gesture so the host never gestures at random
  for (const l of lines) {
    if (l.speaker !== "host" || l.gesture === "rest") continue;
    const covered = cues.some((c) => c.t < l.end && c.t + c.dur > l.start);
    if (!covered) cues.push({ t: l.start + 0.1, dur: Math.max(0.6, l.end - l.start - 0.3), g: l.gesture });
  }
  cues.sort((a, b) => a.t - b.t);
  const keys: ExprKey[] = [];
  for (const l of lines) {
    if (l.speaker !== "host") continue;
    keys.push({ t: l.start - 0.3, emo: l.emotion, k: l.intensity, tr: 0.3 });
    keys.push({ t: l.end + 0.15, emo: "smirk", k: 3, tr: 0.45 });
  }
  for (const f of ep.faces) {
    const k: ExprKey = { t: timeOf(f), emo: f.emo, k: f.k ?? 6, tr: f.tr ?? 0.2, look: f.look };
    if (f.glY !== undefined) k.extra = { glY: f.glY };
    keys.push(k);
  }
  keys.sort((a, b) => a.t - b.t);
  // carry glasses state forward
  let gl = NEUTRAL.glY;
  for (const k of keys) {
    if (k.extra?.glY !== undefined) gl = k.extra.glY;
    else k.extra = { ...(k.extra ?? {}), glY: gl };
  }
  const beats: number[] = [];
  for (const l of lines) for (const w of l.keys) beats.push(timeOf({ line: l.id, word: w }));
  const blinkExtra = [...lines.map((l) => l.start + 0.02), ...Object.values(events).flat()];
  const shots = [...ep.shots].sort((a, b) => a.start - b.start);
  return {
    ep, lines, cues, hostKeys: keys, beats, blinkExtra, events,
    ev: (n, i = 0) => events[n]?.[i] ?? -1,
    lineAt: (t) => lines.find((l) => t >= l.start && t <= l.end) ?? null,
    shotAt: (t) => shots.find((s) => t >= s.start && t < s.end) ?? shots[shots.length - 1],
    timeOf,
  };
}

export const DEFAULT_EPISODE: Episode = {
  slug: "border-comeback-vs-bandage-league",
  title: "বর্ডার কামব্যাক বনাম ব্যান্ডেজ লীগ! ☕🩹",
  language: "bn",
  width: 2160,
  height: 3840,
  fps: 60,
  duration: 44,
  endCard: "আপা চায়ে চুমুক দেয়, কর্মীরা ব্যথানাশক ট্যাবলেট খায়! 💀👇",
  endCardKeys: ["চায়ে", "ব্যথানাশক"],
  lines: [
    { id: "L1", speaker: "host", text: "সবাই বলল আপা নাকি বর্ডারে চলে আসছে!", start: 0.8, end: 3.4, emotion: "sly", intensity: 6, gesture: "rest", keys: ["আপা", "বর্ডারে"] },
    { id: "L2", speaker: "host", text: "খবর পাওয়া মাত্রই ফেসবুকের অনলাইন বিপ্লবীদের গায়ে হঠাৎ বিদ্যুৎ চমকালো—এবার হবে কামব্যাক!", start: 3.6, end: 8.6, emotion: "excited", intensity: 7, gesture: "explain", keys: ["অনলাইন", "বিদ্যুৎ", "কামব্যাক"] },
    { id: "L3", speaker: "host", text: "মাঠে নেমে ফুল দিয়ে স্বাগত জানাতে গিয়ে দেখে—", start: 9.0, end: 11.4, emotion: "excited", intensity: 5, gesture: "rest", keys: ["ফুল"] },
    { id: "L4", speaker: "host", text: "জনগণ ফুলের বদলে ইট আর বাঁশ হাতে আগেই দাঁড়িয়ে আছে!", start: 11.5, end: 14.0, emotion: "shock", intensity: 6, gesture: "rest", keys: ["ইট", "বাঁশ"] },
    { id: "L5", speaker: "host", text: "ব্যস, কামব্যাকের স্বপ্ন এক নিমেষেই সোজা ট্রমা সেন্টারের আইসিইউ!", start: 15.5, end: 19.7, emotion: "disappointed", intensity: 7, gesture: "rest", keys: ["স্বপ্ন", "ট্রমা", "আইসিইউ"] },
    { id: "L6", speaker: "host", text: "সবচেয়ে ট্র্যাজিক ডার্ক কমেডি কী জানেন?", start: 20.1, end: 22.4, emotion: "sarcastic", intensity: 6, gesture: "rest", keys: ["ডার্ক", "কমেডি"] },
    { id: "L7", speaker: "host", text: "আপা ওপারে নিউমার্কেটে ইলিশ মাছ কিনে শান্তিতে কড়কড়ে দুধ-চা খাচ্ছে,", start: 23.4, end: 27.6, emotion: "smug", intensity: 6, gesture: "rest", keys: ["নিউমার্কেটে", "ইলিশ", "দুধ-চা"] },
    { id: "L8", speaker: "host", text: "আর এপারে কর্মীরা ভাঙা হাড়ে প্লাস্টার বাঁধতে বাঁধতে এখনো ফেসবুকে ক্যাপশন দিচ্ছে—", start: 27.8, end: 32.0, emotion: "sarcastic", intensity: 6, gesture: "rest", keys: ["কর্মীরা", "প্লাস্টার", "ক্যাপশন"] },
    { id: "L9", speaker: "worker", text: "নেত্রী কিন্তু প্রায় চলেই এসেছে!", start: 32.2, end: 34.1, emotion: "determined", intensity: 5, gesture: "rest", keys: ["প্রায়"] },
    { id: "L10", speaker: "host", text: "রাজনীতিতে একটা জিনিসই অমর—", start: 34.6, end: 36.4, emotion: "deadpan", intensity: 6, gesture: "explain", keys: ["অমর"] },
    { id: "L11", speaker: "host", text: "নেতা থাকে নিরাপদে, কর্মীর কপালে মলম;", start: 36.5, end: 38.8, emotion: "sarcastic", intensity: 7, gesture: "rest", keys: ["নিরাপদে", "মলম"] },
    { id: "L12", speaker: "host", text: "তাও কিছু মানুষের অন্ধ গোলামির নেশা কোনোদিন কাটে না!", start: 39.0, end: 42.2, emotion: "smug", intensity: 7, gesture: "rest", keys: ["অন্ধ", "গোলামির", "কাটে না"] },
  ],
  shots: [
    { start: 0, end: 9.0, scene: "studio" },
    { start: 9.0, end: 14.1, scene: "field" },
    { start: 14.1, end: 15.4, scene: "studio" },
    { start: 15.4, end: 20.0, scene: "icu" },
    { start: 20.0, end: 23.3, scene: "studio" },
    { start: 23.3, end: 34.3, scene: "split" },
    { start: 34.3, end: 44.0, scene: "closeup" },
  ],
  cues: [
    { t: 0.45, dur: 1.9, g: "lowerGlasses" },
    { line: "L1", word: "বর্ডারে", dur: 1.1, g: "pointTV" },
    { line: "L2", word: "খবর", dur: 2.2, g: "explain" },
    { line: "L2", word: "বিদ্যুৎ", off: -0.1, dur: 1.3, g: "handsUp" },
    { line: "L2", word: "কামব্যাক", dur: 1.2, g: "point" },
    { t: 14.12, dur: 1.15, g: "hit" },
    { t: 20.3, dur: 2.9, g: "mime" },
    { t: 34.6, dur: 1.6, g: "explain" },
    { line: "L11", word: "নিরাপদে", off: -0.1, dur: 1.9, g: "shrug" },
    { line: "L12", word: "অন্ধ", off: -0.2, dur: 2.0, g: "foldArms" },
    { line: "L12", word: "কাটে না", off: 0.15, dur: 1.4, g: "glassesUp" },
  ],
  faces: [
    { t: 0, emo: "deadpan", k: 5, glY: -4, tr: 0.01 },
    { t: 0.9, emo: "sly", k: 6, glY: 34, tr: 0.3, look: [0, 0] },
    { line: "L2", word: "বিদ্যুৎ", off: -0.15, emo: "shock", k: 9, tr: 0.1 },
    { line: "L2", word: "কামব্যাক", emo: "grin", k: 8, tr: 0.2, look: [0, 0] },
    { t: 14.12, emo: "wince", k: 9, tr: 0.06 },
    { t: 14.55, emo: "disappointed", k: 8, tr: 0.4, look: [-0.4, 0.5] },
    { t: 20.2, emo: "sarcastic", k: 6, tr: 0.25, look: [0, 0] },
    { t: 21.4, emo: "smirk", k: 7, tr: 0.3 },
    { t: 34.4, emo: "deadpan", k: 7, tr: 0.3, look: [0, 0] },
    { line: "L11", word: "মলম", emo: "sneer", k: 7, tr: 0.15 },
    { line: "L12", word: "গোলামির", emo: "contempt", k: 8, tr: 0.2 },
    { line: "L12", word: "কাটে না", off: 0.45, emo: "deadpan", k: 4, glY: -4, tr: 0.25 },
    { t: 42.6, emo: "smirk", k: 5, tr: 0.5 },
  ],
  events: [
    { name: "lightning", line: "L2", word: "বিদ্যুৎ" },
    { name: "turn", line: "L3", word: "দেখে" },
    { name: "brick", line: "L4", word: "ইট" },
    { name: "thump", line: "L4", word: "বাঁশ" },
    { name: "bonk", t: 14.08 },
    { name: "sip", t: 27.2 },
    { name: "rimshot", t: 42.3 },
  ],
};
