import { MORGUE_CHARACTERS, MORGUE_SCENES } from "./seedData";
import type { ProjectBundle, SceneRecord, StoryBeat } from "./types";
import voiceDurations from "../../voice/durations.json";

export const FPS = 24;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const COUNTDOWN_START_SEC = 99;

const voiceDuration = new Map(
  (voiceDurations as Array<{ id: string; duration: number }>).map((v) => [v.id, v.duration])
);

type PlanRow = {
  beatId: string;
  audioId?: string;
  pre?: number;
  post?: number;
  exactFrames?: number;
};

// Natural-speech extension approved by the user. Each non-silent beat receives
// its measured narration plus small head/tail handles; all cuts land on 24fps frames.
const PLAN: PlanRow[] = [
  { beatId: "beat-hook-1", audioId: "hook", pre: 0.35, post: 0.45 },
  { beatId: "beat-buildup-1", audioId: "buildup-1", pre: 0.2, post: 0.3 },
  { beatId: "beat-buildup-2", audioId: "buildup-2", pre: 0.2, post: 0.3 },
  { beatId: "beat-buildup-3", audioId: "sayan-door", pre: 0.2, post: 0.45 },
  { beatId: "beat-open-1", audioId: "open-1", pre: 0.2, post: 0.3 },
  { beatId: "beat-open-2", audioId: "open-2", pre: 0.2, post: 0.45 },
  { beatId: "beat-reveal-1", audioId: "reveal-1", pre: 0.2, post: 0.3 },
  { beatId: "beat-reveal-silence", exactFrames: 24 },
  { beatId: "beat-reveal-2", audioId: "reveal-2", pre: 0.2, post: 0.45 },
  { beatId: "beat-ending-1", exactFrames: 44 },
  { beatId: "beat-ending-whisper", audioId: "whisper", pre: 0.2, post: 0.3 },
  { beatId: "beat-ending-card", audioId: "ending", pre: 0.2, post: 1.5 },
];

const framesFor = (row: PlanRow) => {
  if (row.exactFrames) return row.exactFrames;
  const natural = voiceDuration.get(row.audioId!) ?? 0;
  return Math.ceil(((row.pre ?? 0) + natural + (row.post ?? 0)) * FPS - 1e-7);
};

const planByBeat = new Map(PLAN.map((row) => [row.beatId, row]));
const sceneForBeat = new Map<string, string>();
for (const scene of MORGUE_SCENES) {
  for (const beat of scene.beats) sceneForBeat.set(beat.id, scene.code);
}

let cursorFrame = 0;
const timedBeats = new Map<string, StoryBeat>();
const audioClips: AudioClip[] = [];
for (const row of PLAN) {
  const sceneCode = sceneForBeat.get(row.beatId)!;
  const sourceScene = MORGUE_SCENES.find((s) => s.code === sceneCode)!;
  const sourceBeat = sourceScene.beats.find((b) => b.id === row.beatId)!;
  const durationFrames = framesFor(row);
  const startTime = cursorFrame / FPS;
  cursorFrame += durationFrames;
  const endTime = cursorFrame / FPS;
  const oldOffset = (value: number | undefined) =>
    value === undefined ? undefined : startTime + Math.max(0, value - sourceBeat.startTime);
  const beat: StoryBeat = {
    ...sourceBeat,
    startTime,
    endTime,
    gesturePeakTime: startTime + Math.max(0, sourceBeat.gesturePeakTime - sourceBeat.startTime),
    extraBlinkAt: oldOffset(sourceBeat.extraBlinkAt),
  };
  timedBeats.set(beat.id, beat);
  if (row.audioId) {
    audioClips.push({
      id: row.audioId,
      beatId: beat.id,
      file: `voice/${row.audioId}.wav`,
      start: startTime + (row.pre ?? 0),
      duration: voiceDuration.get(row.audioId)!,
      speaker: beat.voSpeaker,
    });
  }
}

export const TOTAL_DURATION_SEC = cursorFrame / FPS;
export const TOTAL_FRAMES = cursorFrame;

export const SCENES: SceneRecord[] = MORGUE_SCENES.map((source) => {
  const beats = source.beats.map((beat) => timedBeats.get(beat.id)!);
  return {
    ...source,
    startTime: beats[0].startTime,
    endTime: beats[beats.length - 1].endTime,
    beats,
  };
});

export interface AudioClip {
  id: string;
  beatId: string;
  file: string;
  start: number;
  duration: number;
  speaker: StoryBeat["voSpeaker"];
}
export const AUDIO_CLIPS = audioClips;

const first = MORGUE_CHARACTERS[0];
export const PROJECT: ProjectBundle = {
  id: 1,
  slug: "morgue-elevator-passenger-3-part-1",
  title: "মর্গের লিফটে ৩ নম্বর যাত্রী (Part 1 of 3)",
  subtitle: "Natural Bangla extended cut · 98.5s · Vertical 9:16 (1080×1920, 24fps)",
  language: "Bangla",
  aspectRatio: "9:16",
  fps: FPS,
  durationSec: TOTAL_DURATION_SEC,
  rawScript: "",
  workflowStep: 3,
  actingTestApproved: true,
  actingTestApprovedAt: null,
  createdAt: new Date(0).toISOString(),
  characters: [{ ...first, id: 1 }],
  scenes: SCENES,
};

export const revealBeat = timedBeats.get("beat-reveal-2")!;
export const bloodBeat = timedBeats.get("beat-open-2")!;
export const silenceBeat = timedBeats.get("beat-reveal-silence")!;
export const endingSilentBeat = timedBeats.get("beat-ending-1")!;

export function sceneAt(time: number): SceneRecord {
  return SCENES.find((s) => time >= s.startTime && time < s.endTime) ?? SCENES[SCENES.length - 1];
}
export function beatAt(scene: SceneRecord, time: number): StoryBeat {
  return scene.beats.find((b) => time >= b.startTime && time < b.endTime) ?? scene.beats[scene.beats.length - 1];
}
