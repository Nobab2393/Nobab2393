import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { initialScenes, type Scene } from "./src/data/project";

const ROOT = process.cwd();
const FF = (await import("./scripts/ffmpeg-path.mjs")).FF;
if (!fs.existsSync(FF)) throw new Error(`ffmpeg not found: ${FF}`);
const filterList = spawnSync(FF, ["-hide_banner", "-filters"], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
const HAS_ARNNDN = `${filterList.stdout || ""}${filterList.stderr || ""}`.includes("arnndn");
const TIMING_FPS = 24;
const FPS = Number(process.env.VIDEO_FPS || 60);
if (!Number.isInteger(FPS) || FPS < 1) throw new Error(`Invalid VIDEO_FPS: ${FPS}`);
const OUT = path.join(ROOT, "work/audio/voices");
fs.mkdirSync(OUT, { recursive: true });

function wavDuration(file: string) {
  const b = fs.readFileSync(file);
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WAVE") throw new Error(`Not WAV: ${file}`);
  const sampleRate = b.readUInt32LE(24);
  const channels = b.readUInt16LE(22);
  const bits = b.readUInt16LE(34);
  let off = 12;
  while (off + 8 <= b.length) {
    const id = b.toString("ascii", off, off + 4);
    const size = b.readUInt32LE(off + 4);
    if (id === "data") return size / (sampleRate * channels * (bits / 8));
    off += 8 + size + (size % 2);
  }
  throw new Error(`No data chunk: ${file}`);
}

function trimSilence(raw: string) {
  const duration = wavDuration(raw);
  const run = spawnSync(FF, ["-hide_banner", "-i", raw, "-af", "silencedetect=noise=-45dB:d=0.1", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
  const log = `${run.stdout || ""}${run.stderr || ""}`;
  const events: { kind: string; at: number }[] = [];
  for (const line of log.split("\n")) {
    let m = line.match(/silence_start:\s*([\d.]+)/);
    if (m) events.push({ kind: "start", at: Number(m[1]) });
    m = line.match(/silence_end:\s*([\d.]+)/);
    if (m) events.push({ kind: "end", at: Number(m[1]) });
  }
  let leadEnd = 0;
  if (events[0]?.kind === "start" && events[0].at <= 0.15 && events[1]?.kind === "end") leadEnd = events[1].at;
  let trailStart = duration;
  const last = events[events.length - 1];
  const prev = events[events.length - 2];
  if (last?.kind === "end" && last.at >= duration - 0.04 && prev?.kind === "start") trailStart = prev.at;
  const sourceStart = Math.max(0, leadEnd - 0.02);
  const sourceEnd = Math.min(duration, trailStart + 0.04);
  return { rawDuration: duration, sourceStart, sourceEnd, activeDuration: sourceEnd - sourceStart, silenceLog: log };
}

const sourceAudio = [
  ...Array.from({ length: 7 }, (_, i) => ({
    id: `scene-${i + 1}-narration`,
    sceneIndex: i,
    kind: "narration",
    raw: path.join(ROOT, `voice-raw/narration-scene-${i + 1}.wav`),
    voiceId: "voice-73",
    text: initialScenes[i].narration,
  })),
  {
    id: "ifat-dialogue",
    sceneIndex: 1,
    kind: "dialogue",
    raw: path.join(ROOT, "voice-raw/ifat-16-20.wav"),
    voiceId: "voice-74",
    text: initialScenes[1].dialogue!.text,
  },
  {
    id: "matiur-dialogue",
    sceneIndex: 3,
    kind: "dialogue",
    raw: path.join(ROOT, "voice-raw/matiur-51-54.wav"),
    voiceId: "voice-75",
    text: initialScenes[3].dialogue!.text,
  },
];

const amixHelp = spawnSync(FF, ["-hide_banner", "-h", "filter=amix"], { encoding: "utf8" });
const modernAmix = `${amixHelp.stdout || ""}${amixHelp.stderr || ""}`.includes("normalize");
const pairMix = modernAmix
  ? "amix=inputs=2:duration=longest:normalize=0"
  : "amix=inputs=2:duration=longest,volume=2";
const RNNOISE_MODEL = process.env.RNNOISE_MODEL || path.join(ROOT, "models/rnnoise-sh.rnnn");
if (!fs.existsSync(RNNOISE_MODEL)) throw new Error(`Missing RNNoise model: ${RNNOISE_MODEL}`);
const extraClarity = [
  "equalizer=f=250:t=q:w=1.0:g=-1",
  "equalizer=f=3200:t=q:w=1.0:g=2",
  "volume=1.3",
];

function renderClip(clip: any, info: any, file: string, mode: "base" | "full" | "partial", boostUntil = 0) {
  const input = [
    `atrim=start=${info.sourceStart.toFixed(6)}:end=${info.sourceEnd.toFixed(6)}`,
    "asetpts=PTS-STARTPTS",
    "aresample=48000",
  ];
  const base = [
    "highpass=f=70",
    "lowpass=f=15000",
    "equalizer=f=250:t=q:w=1.0:g=-2",
    "equalizer=f=3200:t=q:w=1.0:g=3",
    "acompressor=threshold=0.125:ratio=2:attack=10:release=100:makeup=1.15",
    ...(clip.sceneIndex === 0 && clip.kind === "narration" ? ["volume=1.15"] : []),
  ];
  // RNNoise removes speech-background/noise, afftdn removes residual hiss, and
  // the gate closes the remaining noise floor in pauses. The model is applied
  // before compression so noise is not raised into the speech. Older fallback
  // FFmpeg builds without arnndn use the compatible adaptive-FFT chain.
  const opening = HAS_ARNNDN ? [
    "volume=0.7",
    `arnndn=model=${RNNOISE_MODEL}:mix=1`,
    "volume=1.43",
    "afftdn=nr=18:nf=-65:tn=1:gs=5",
    "highpass=f=90",
    "lowpass=f=14000",
    "agate=threshold=0.003:range=0.001:attack=5:release=100",
    "equalizer=f=250:t=q:w=1.0:g=-2",
    "equalizer=f=3200:t=q:w=1.0:g=3",
    "acompressor=threshold=0.125:ratio=2:attack=10:release=100:makeup=1.15",
    ...(clip.sceneIndex === 0 && clip.kind === "narration" ? ["volume=1.15"] : []),
  ] : [
    "afftdn=nr=35:nf=-60:tn=1",
    "highpass=f=90",
    "lowpass=f=14000",
    "agate=threshold=0.003:range=0.001:attack=5:release=100",
    "equalizer=f=250:t=q:w=1.0:g=-2",
    "equalizer=f=3200:t=q:w=1.0:g=3",
    "acompressor=threshold=0.125:ratio=2:attack=10:release=100:makeup=1.15",
    ...(clip.sceneIndex === 0 && clip.kind === "narration" ? ["volume=1.15"] : []),
  ];
  const targetSamples = Math.round(info.activeDuration * 48000);
  // arnndn emits a short full-scale flush at the end of its stream and delays
  // the cleaned signal by 480 samples at 48 kHz. All source clips already
  // include 20 ms of leading and 40 ms of trailing dead air, so the 10 ms
  // latency and 40 ms flush are removed without cutting speech. Padding then
  // restores the exact clip length. The fallback has no such latency/flush.
  const safeSamples = Math.max(1, targetSamples - 1920);
  const fadeOut = Math.max(0, info.activeDuration - 0.012);
  const fades = [
    "afade=t=in:st=0:d=0.005",
    `afade=t=out:st=${fadeOut.toFixed(6)}:d=0.012`,
    `atrim=end_sample=${targetSamples}`,
    `apad=whole_len=${targetSamples}`,
  ];
  const exactOpeningTail = HAS_ARNNDN ? [
    "atrim=start_sample=480",
    "asetpts=PTS-STARTPTS",
    `atrim=end_sample=${safeSamples}`,
    `apad=whole_len=${targetSamples}`,
  ] : [
    `atrim=end_sample=${targetSamples}`,
    `apad=whole_len=${targetSamples}`,
  ];
  if (mode === "base") {
    execFileSync(FF, [
      "-y", "-hide_banner", "-loglevel", "error", "-i", clip.raw,
      "-af", [...input, ...base, ...fades].join(","),
      "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", file,
    ]);
    return;
  }
  if (mode === "full") {
    execFileSync(FF, [
      "-y", "-hide_banner", "-loglevel", "error", "-i", clip.raw,
      "-af", [...input, ...opening, ...extraClarity, ...exactOpeningTail, ...fades].join(","),
      "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", file,
    ]);
    return;
  }
  const transitionEnd = boostUntil + 0.5;
  const progress = `((t-${boostUntil.toFixed(6)})/0.5)`;
  const wetGain = `if(lt(t,${boostUntil.toFixed(6)}),1,if(lt(t,${transitionEnd.toFixed(6)}),cos(${progress}*PI/2),0))`;
  const dryGain = `if(lt(t,${boostUntil.toFixed(6)}),0,if(lt(t,${transitionEnd.toFixed(6)}),sin(${progress}*PI/2),1))`;
  const graph = [
    `[0:a]${input.join(",")},asplit=2[rawDry][rawWet]`,
    `[rawDry]${base.join(",")},atrim=end_sample=${targetSamples},apad=whole_len=${targetSamples}[dryIn]`,
    `[rawWet]${opening.join(",")},${extraClarity.join(",")},${exactOpeningTail.join(",")}[wetIn]`,
    `[dryIn]volume='${dryGain}':eval=frame[dry]`,
    `[wetIn]volume='${wetGain}':eval=frame[wet]`,
    `[dry][wet]${pairMix},${fades.join(",")}[out]`,
  ].join(";");
  execFileSync(FF, [
    "-y", "-hide_banner", "-loglevel", "error", "-i", clip.raw,
    "-filter_complex", graph, "-map", "[out]",
    "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", file,
  ]);
}

const processed = new Map<string, any>();
for (const clip of sourceAudio) {
  if (!fs.existsSync(clip.raw)) throw new Error(`Missing voice recording: ${clip.raw}`);
  const info = trimSilence(clip.raw);
  const file = path.join(OUT, `${clip.id}.wav`);
  const mode = clip.sceneIndex === 0 && clip.kind === "narration" ? "full" : "base";
  renderClip(clip, info, file, mode);
  const actualDuration = wavDuration(file);
  processed.set(clip.id, { ...clip, ...info, file, actualDuration, rate: 1 });
  fs.writeFileSync(path.join(ROOT, `work/audio/${clip.id}-silence.log`), info.silenceLog);
  console.log(`${clip.id}: raw=${info.rawDuration.toFixed(3)}s active=${info.activeDuration.toFixed(3)}s final=${actualDuration.toFixed(3)}s @1.000x`);
}

const scenes: Scene[] = initialScenes.map((scene) => ({
  ...scene,
  settings: { ...scene.settings },
  dialogue: scene.dialogue ? { ...scene.dialogue } : undefined,
}));
const audioSegments: any[] = [];
let cursorFrame = 0;

for (let i = 0; i < scenes.length; i++) {
  const narration = processed.get(`scene-${i + 1}-narration`);
  const startFrame = cursorFrame;
  const narrationStartFrame = startFrame + 12;
  const narrationFrames = Math.ceil(narration.actualDuration * TIMING_FPS - 1e-7);
  const narrationEndFrame = narrationStartFrame + narrationFrames;
  let lastAudibleFrame = narrationEndFrame;

  audioSegments.push({
    id: narration.id,
    sceneId: scenes[i].id,
    sceneIndex: i,
    kind: "narration",
    voiceId: narration.voiceId,
    text: narration.text,
    file: path.relative(ROOT, narration.file),
    t0: narrationStartFrame / TIMING_FPS,
    t1: narrationEndFrame / TIMING_FPS,
    sourceDuration: narration.rawDuration,
    activeDuration: narration.activeDuration,
    actualDuration: narration.actualDuration,
    rate: 1,
  });

  if (scenes[i].dialogue) {
    const dialogue = processed.get(i === 1 ? "ifat-dialogue" : "matiur-dialogue");
    const dialogueStartFrame = narrationEndFrame + 8;
    const dialogueFrames = Math.ceil(dialogue.actualDuration * TIMING_FPS - 1e-7);
    const dialogueEndFrame = dialogueStartFrame + dialogueFrames;
    scenes[i].dialogue = {
      ...scenes[i].dialogue!,
      at: dialogueStartFrame / TIMING_FPS,
      until: dialogueEndFrame / TIMING_FPS,
    };
    audioSegments.push({
      id: dialogue.id,
      sceneId: scenes[i].id,
      sceneIndex: i,
      kind: "dialogue",
      voiceId: dialogue.voiceId,
      text: dialogue.text,
      file: path.relative(ROOT, dialogue.file),
      t0: dialogueStartFrame / TIMING_FPS,
      t1: dialogueEndFrame / TIMING_FPS,
      sourceDuration: dialogue.rawDuration,
      activeDuration: dialogue.activeDuration,
      actualDuration: dialogue.actualDuration,
      rate: 1,
    });
    lastAudibleFrame = dialogueEndFrame;
  }

  const postFrames = i === 0 ? 30 : i === 5 ? 36 : i === 6 ? 48 : 24;
  const endFrame = lastAudibleFrame + postFrames;
  scenes[i].start = startFrame / TIMING_FPS;
  scenes[i].end = endFrame / TIMING_FPS;
  cursorFrame = endFrame;
}

const sceneTwoNarration = audioSegments.find((segment) => segment.id === "scene-2-narration");
if (!sceneTwoNarration) throw new Error("Missing scene-2 narration segment");
const clarityCut = 34;
const boostUntil = clarityCut - sceneTwoNarration.t0;
if (boostUntil <= 0 || boostUntil >= sceneTwoNarration.actualDuration) {
  throw new Error(`Invalid first-34s VO transition: ${boostUntil}`);
}
const sceneTwoClip = processed.get("scene-2-narration");
renderClip(sceneTwoClip, sceneTwoClip, sceneTwoClip.file, "partial", boostUntil);
const sceneTwoDuration = wavDuration(sceneTwoClip.file);
if (Math.abs(sceneTwoDuration - sceneTwoClip.actualDuration) > 1 / 48000) {
  throw new Error(`Clarity processing changed scene-2 duration: ${sceneTwoClip.actualDuration} -> ${sceneTwoDuration}`);
}
console.log(`first-34s VO: boosted scene-1 fully and scene-2 through local ${boostUntil.toFixed(3)}s (absolute ${clarityCut.toFixed(3)}s), with a 0.500s equal-power transition; cleanup=${HAS_ARNNDN ? "RNNoise + residual FFT" : "adaptive FFT fallback"}`);

const subtitleCues: any[] = [];
for (let i = 0; i < scenes.length; i++) {
  const scene = scenes[i];
  const add = (kind: string, text: string, t0: number, t1: number) => {
    subtitleCues.push({ id: `${scene.id}-${kind}-${subtitleCues.length + 1}`, sceneId: scene.id, sceneIndex: i, kind, text, t0, t1 });
  };
  if (!scene.dialogue) {
    add("caption", scene.caption, scene.start, scene.end);
  } else {
    const dialogueText = scene.dialogue.character === "Ifat"
      ? "পনেরো লাখের ছাগল,\nবারো লাখে পেয়ে গেছি!"
      : "“ও আমার ছেলে না!”";
    add("caption", scene.caption, scene.start, scene.dialogue.at);
    add("dialogue", dialogueText, scene.dialogue.at, scene.dialogue.until);
    add("caption", scene.caption, scene.dialogue.until, scene.end);
  }
}

const timingFrameCount = cursorFrame;
const frameCount = Math.round(timingFrameCount * FPS / TIMING_FPS);
const timeline = {
  id: "chagol-kando-15-lakh-goat-affair",
  title: "The 15 Lakh Goat Affair / ১৫ লাখ টাকার ছাগল কাণ্ড",
  sourceDuration: initialScenes[initialScenes.length - 1].end,
  timingFps: TIMING_FPS,
  timingFrameCount,
  fps: FPS,
  frameCount,
  outputDuration: frameCount / FPS,
  width: 1080,
  height: 1920,
  scenes,
  audioSegments,
  subtitleCues,
  voices: { narrator: "voice-73", ifat: "voice-74", matiur: "voice-75" },
  speechRate: 1,
};
fs.mkdirSync(path.join(ROOT, "work"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "work/timeline.json"), JSON.stringify(timeline, null, 2));
fs.writeFileSync(path.join(ROOT, "work/program.json"), JSON.stringify({ scenes, duration: timeline.outputDuration }, null, 2));

const stamp = (sec: number) => {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  const z = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(z).padStart(3, "0")}`;
};
const srt = subtitleCues.map((cue, i) => `${i + 1}\n${stamp(cue.t0)} --> ${stamp(cue.t1)}\n${cue.text}\n`).join("\n");
const srtName = FPS === 60 ? "chagol-kando-15-lakh-goat-affair-60fps-bangla.srt" : "chagol-kando-15-lakh-goat-affair-bangla.srt";
fs.writeFileSync(path.join(ROOT, srtName), srt);

const overlaps = audioSegments.slice().sort((a, b) => a.t0 - b.t0).slice(1).map((seg, i, arr) => {
  const prev = audioSegments.slice().sort((a, b) => a.t0 - b.t0)[i];
  return { from: prev.id, to: seg.id, gap: seg.t0 - prev.t1 };
});
console.log(`timeline: ${frameCount} frames @${FPS}fps (timing preserved on ${TIMING_FPS}fps grid) = ${timeline.outputDuration.toFixed(6)}s; ${scenes.length} scenes; ${audioSegments.length} voice clips; ${subtitleCues.length} subtitle cues`);
console.log(`minimum voice gap: ${Math.min(...overlaps.map((x) => x.gap)).toFixed(6)}s`);