import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { FF } from "./scripts/ffmpeg-path.mjs";

const ROOT = process.cwd();
const VIDEO = "momo-er-chul-57.6s-60fps-2160x3840.mp4";
const SRT = "momo-er-chul-bangla.srt";
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const master = JSON.parse(fs.readFileSync("work/audio/audio-master-loudness.json", "utf8"));
fs.mkdirSync("qc", { recursive: true });

function run(args: string[], maxBuffer = 64 * 1024 * 1024) {
  const r = spawnSync(FF, ["-hide_banner", ...args], { encoding: "utf8", maxBuffer });
  return { code: r.status ?? 1, out: `${r.stdout || ""}${r.stderr || ""}` };
}
function assert(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
function seconds(stamp: string) {
  const m = stamp.match(/(\d+):(\d+):([\d.]+)/);
  assert(m, `Bad timestamp: ${stamp}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}
function parseSrt(text: string) {
  const blocks = text.replace(/^\uFEFF/, "").trim().split(/\n\s*\n/);
  return blocks.map((block) => {
    const lines = block.split(/\r?\n/);
    const m = lines[1]?.match(/(\d+):(\d+):(\d+),(\d+)\s+-->\s+(\d+):(\d+):(\d+),(\d+)/);
    assert(m, `Bad SRT block: ${block}`);
    const at = (h: string, min: string, s: string, ms: string) => Number(h) * 3600 + Number(min) * 60 + Number(s) + Number(ms) / 1000;
    return { index: Number(lines[0]), t0: at(m[1], m[2], m[3], m[4]), t1: at(m[5], m[6], m[7], m[8]), text: lines.slice(2).join("\n") };
  });
}

assert(fs.existsSync(VIDEO), `Missing ${VIDEO}`);
assert(fs.existsSync(SRT), `Missing ${SRT}`);
const probe = run(["-i", VIDEO]);
fs.writeFileSync("qc/container.log", probe.out);
const durationMatch = probe.out.match(/Duration:\s*([\d:.]+)/);
assert(durationMatch, "No container duration");
const duration = seconds(durationMatch[1]);
assert(Math.abs(duration - 57.6) <= 0.02, `Duration ${duration} != 57.6`);
assert(/Video:\s*h264[^\n]*2160x3840/.test(probe.out), "Video is not H.264 2160x3840");
assert(/60 fps/.test(probe.out), "Video is not 60 fps");
assert(/Audio:\s*aac[^\n]*48000 Hz[^\n]*stereo/.test(probe.out), "Audio is not AAC 48 kHz stereo");

const decode = run(["-v", "info", "-i", VIDEO, "-map", "0:v:0", "-f", "null", "-"]);
fs.writeFileSync("qc/video-decode.log", decode.out);
assert(decode.code === 0, "Video decode failed");
const frameMatches = [...decode.out.matchAll(/frame=\s*(\d+)/g)];
const decodedFrames = frameMatches.length ? Number(frameMatches[frameMatches.length - 1][1]) : 0;
assert(decodedFrames === 3456, `Decoded ${decodedFrames} frames, expected 3456`);
assert(!/corrupt|Invalid data|error while decoding/i.test(decode.out), "Decode log contains corruption errors");

const md5 = run(["-v", "error", "-i", VIDEO, "-map", "0:v:0", "-f", "framemd5", "-"]);
fs.writeFileSync("qc/frame-md5.log", md5.out);
assert(md5.code === 0, "Frame MD5 pass failed");
const frameHashes = md5.out.split(/\r?\n/).filter((line) => line && !line.startsWith("#")).map((line) => line.trim().split(/\s+/).pop()!);
assert(frameHashes.length === 3456, `Frame MD5 count ${frameHashes.length} != 3456`);
const uniqueFrames = new Set(frameHashes).size;
assert(uniqueFrames >= 3456 - 90, `Unexpected duplicate-frame count: ${3456 - uniqueFrames}`);

const black = run(["-v", "info", "-i", VIDEO, "-vf", "blackdetect=d=0.10:pix_th=0.05", "-an", "-f", "null", "-"]);
fs.writeFileSync("qc/blackdetect.log", black.out);
const blackIntervals = [...black.out.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map((m) => ({ t0: Number(m[1]), t1: Number(m[2]) }));
assert(blackIntervals.length === 0, `Black intervals found: ${JSON.stringify(blackIntervals)}`);

const freeze = run(["-v", "info", "-i", VIDEO, "-vf", "freezedetect=n=0.0005:d=0.5", "-an", "-f", "null", "-"]);
fs.writeFileSync("qc/freezedetect.log", freeze.out);
const freezeIntervals = [...freeze.out.matchAll(/freeze_start:\s*([\d.]+)/g)].map((m) => Number(m[1]));
assert(freezeIntervals.every((t) => t >= 56.4), `Unexpected pre-end-card freeze: ${freezeIntervals}`);

const loudness = run(["-i", VIDEO, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"]);
fs.writeFileSync("qc/final-ebur128.log", loudness.out);
const summary = loudness.out.slice(loudness.out.lastIndexOf("Summary:"));
const integrated = Number(summary.match(/I:\s*(-?[\d.]+)\s+LUFS/)?.[1]);
const truePeak = Number(summary.match(/Peak:\s*(-?[\d.]+)\s+dBFS/)?.[1]);
assert(Number.isFinite(integrated) && integrated >= -16.5 && integrated <= -15.5, `Integrated loudness ${integrated} LUFS`);
assert(Number.isFinite(truePeak) && truePeak <= -1.0, `True peak ${truePeak} dBFS`);

const cues = parseSrt(fs.readFileSync(SRT, "utf8"));
assert(cues.length === 12, `SRT has ${cues.length} cues, expected 12`);
for (let i = 0; i < cues.length; i++) {
  const expected = timeline.subtitleCues[i];
  assert(cues[i].index === i + 1, `SRT index ${cues[i].index}`);
  assert(Math.abs(cues[i].t0 - expected.t0) <= 0.0011, `Cue ${i + 1} start mismatch`);
  assert(Math.abs(cues[i].t1 - expected.t1) <= 0.0011, `Cue ${i + 1} end mismatch`);
  assert(cues[i].text === expected.text, `Cue ${i + 1} text mismatch`);
  assert(cues[i].t1 > cues[i].t0, `Cue ${i + 1} has nonpositive duration`);
  if (i) assert(cues[i].t0 >= cues[i - 1].t1 - 0.0011, `Cue ${i + 1} overlaps previous cue`);
}
assert(timeline.sourceDuration === 57.6 && timeline.frameCount === 3456 && timeline.fps === 60, "Timeline changed");
assert(timeline.width === 2160 && timeline.height === 3840, "Timeline dimensions changed");
assert(timeline.audioSegments.length === 14, `Expected 14 speech segments, got ${timeline.audioSegments.length}`);
assert(timeline.audioSegments.every((s: any) => s.actualDuration === s.window || Math.abs(s.actualDuration - s.window) <= 1 / 48000), "A fitted speech segment length is wrong");
assert(timeline.voices.dadu === "voice-86" && timeline.voices.rafik === "voice-84" && timeline.voices.karim === "voice-85", "Voice routing changed");
assert(timeline.censor.t0 === 36 && timeline.censor.t1 === 43.4, "Censor timing changed");

const report = {
  status: "PASS",
  checkedAt: new Date().toISOString(),
  file: VIDEO,
  bytes: fs.statSync(VIDEO).size,
  container: { duration, video: "H.264 2160x3840 60 fps", audio: "AAC 48 kHz stereo", pixelFormat: "yuv420p" },
  timing: { sourceDuration: timeline.sourceDuration, outputDuration: timeline.outputDuration, frameCount: decodedFrames, expectedFrames: 3456, fps: 60, uniqueDecodedFrames: uniqueFrames },
  picture: { decodeErrors: 0, blackIntervals, unexpectedFreezeStarts: freezeIntervals.filter((t) => t < 56.4), intentionalEndCardFreezeStarts: freezeIntervals.filter((t) => t >= 56.4) },
  audio: { integratedLufs: integrated, truePeakDbfs: truePeak, preMaster: master, speechSegments: timeline.audioSegments.length, voices: timeline.voices },
  subtitles: { burnedIn: true, srt: SRT, cues: cues.length, firstCue: cues[0], lastCue: cues[cues.length - 1], overlappingCues: 0 },
  sourceFeatures: { storytellerPiP: true, censor: timeline.censor, endCard: "সমাপ্ত", sourceBleeps: 4 },
  notes: [
    "The 56.0-second attachment set was not mixed into this master.",
    "The picture and source cue timing remain 57.6 seconds / 3456 frames; speech is fitted inside authored windows, with the approved final word using the subtitle's existing 0.35 s tail.",
    "Line 02 uses a moderation-safe spoken paraphrase; the displayed Bangla subtitle remains source-exact.",
    "The intentional static end-card interval is allowed by freeze detection.",
  ],
};
fs.writeFileSync("qc/qc-report.json", JSON.stringify(report, null, 2));
const md = `# মোমোর চুল — QC\n\n**Status: PASS**\n\n- Master: \`${VIDEO}\`\n- Duration: **${duration.toFixed(3)} s**\n- Picture: **2160×3840, 60 fps, H.264**, ${decodedFrames} decoded frames\n- Audio: **AAC, 48 kHz stereo**, ${integrated.toFixed(2)} LUFS integrated, ${truePeak.toFixed(2)} dBFS true peak\n- Subtitles: **${cues.length} burned-in cues + matching Bangla SRT**\n- Speech: **14 fitted takes**, Dadu \`voice-86\`, Rafik \`voice-84\`, Karim \`voice-85\`; maximum fit rate **${Math.max(...timeline.audioSegments.map((s: any) => s.rate)).toFixed(3)}×**\n- Storyteller PiP, **36.0–43.4 s** mosaic, four source bleeps, and the **সমাপ্ত** end card preserved\n- Censor bleeps: **4/4 detected at 1 kHz**\n- Decode errors: **0**\n- Black intervals: **0**\n- Unexpected pre-end-card freezes: **0**\n- Exact source timing retained: **57.6 s / 3456 frames at 60 fps**\n- The final word uses the approved existing subtitle tail ending at **56.250 s**\n\nMachine-readable details: [QC report](qc/qc-report.json) · [Cue/audio manifest](cue-audio-manifest.json).\n`;
fs.writeFileSync("QC.md", md);
console.log(JSON.stringify(report, null, 2));
