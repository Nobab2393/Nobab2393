export type Emotion = "normal" | "fear" | "shocked" | "angry" | "sad" | "happy" | "thinking";
export interface LineDef {
  id: string;
  speaker: "narrator" | "arif";
  gap: number;
  text: string;
  keys: string[];
  say?: string;
}
export interface LineAudio { duration: number; url?: string }
export interface Line extends LineDef { start: number; dur: number; say: string }
export interface SceneProps {
  scene: string; gas: number; alarm: number; monitor: string; scratch: number;
  whiteBtn: number; doorSlam: number; blackout: number; glitch: number;
  timerText: string; timerMode: string; endCard: number; coldTint: number;
  layers: { drone: number; music: number; hiss: number; alarm: boolean };
  [key: string]: unknown;
}
export type SfxType =
  | "heart" | "tick" | "thud" | "drop" | "flat" | "horrorSting" | "coldWhisper"
  | "nailScratch" | "cableSnap" | "liftCrash" | "radioStatic" | "phoneRing" | "motherWail"
  | "drip" | "metalDoor" | "keySnap" | "sheetWhoosh" | "tapeSpeed"
  | "flashCuts" | "liftBell" | "devilLaugh";
export interface SfxEvent { t: number; type: SfxType }
export interface Gesture { t: number; hold: number; pose: string; tremble?: number; fall?: number }
export interface HeadFx { t: number; hold: number; fx: string }
export interface BodyFx { t: number; hold: number; fx: string }
export interface CamKey { t: number; cx: number; cy: number; z: number; cut?: boolean }
export interface Shake { t: number; dur: number; amp: number }
export interface Acting {
  emo: Array<{ t: number; e: Emotion; d?: number }>;
  gaze: Array<{ t: number; x: number; y: number }>;
  gestures: Gesture[]; head: HeadFx[]; body: BodyFx[];
  blinks: number[]; pos: Array<{ t: number; x: number }>;
  trembleAt: (t: number) => number;
}
export interface StoryData {
  title: string; duration: number; lines: Line[]; acting: Acting;
  cam: CamKey[]; shakes: Shake[]; sfx: SfxEvent[]; blinkSeed: number;
  props: (t: number) => SceneProps;
}
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (v: number) => { const x = clamp(v); return x * x * (3 - 2 * x); };
export const layoutLines = (defs: LineDef[], offset: number, audio: Record<string, LineAudio | undefined>): Line[] => {
  let cursor = offset;
  return defs.map((d) => {
    cursor += d.gap;
    const start = cursor;
    const dur = audio[d.id]?.duration ?? Math.max(0.6, Array.from(d.say ?? d.text).length * 0.075);
    cursor += dur;
    return { ...d, say: d.say ?? d.text, start, dur };
  });
};
export const wordTime = (line: Line, sub: string): number => {
  const hay = line.say || line.text;
  let idx = hay.indexOf(sub);
  if (idx < 0) {
    const words = sub.split(/\s+/).filter(Boolean);
    idx = words.length ? hay.indexOf(words[0]) : -1;
  }
  if (idx < 0) idx = Math.floor(hay.length * 0.5);
  const before = hay.slice(0, idx).trim();
  const ratio = before ? before.length / Math.max(1, hay.length) : 0;
  return line.start + line.dur * clamp(ratio, 0, 0.96);
};
