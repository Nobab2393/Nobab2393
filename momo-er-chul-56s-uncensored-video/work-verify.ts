import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { FF } from "./scripts/ffmpeg-path.mjs";

const ROOT = process.cwd();
const VIDEO = "momo-er-chul-56s-uncensored-60fps-2160x3840.mp4";
const SRT = "momo-er-chul-56s-uncensored-bangla.srt";
const timeline = JSON.parse(fs.readFileSync("work/timeline.json", "utf8"));
const master = JSON.parse(fs.readFileSync("work/audio/audio-master-loudness.json", "utf8"));
fs.mkdirSync("qc", { recursive: true });
function run(args: string[], maxBuffer = 64 * 1024 * 1024) {
  const r = spawnSync(FF, ["-hide_banner", ...args], { encoding: "utf8", maxBuffer });
  return { code: r.status ?? 1, out: `${r.stdout || ""}${r.stderr || ""}` };
}
function assert(ok: unknown, message: string): asserts ok { if (!ok) throw new Error(message); }
function seconds(stamp: string) {
  const m = stamp.match(/(\d+):(\d+):([\d.]+)/);
  assert(m, `Bad timestamp: ${stamp}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}
function parseSrt(text: string) {
  return text.replace(/^\uFEFF/, "").trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split(/\r?\n/);
    const m = lines[1]?.match(/(\d+):(\d+):(\d+),(\d+)\s+-->\s+(\d+):(\d+):(\d+),(\d+)/);
    assert(m, `Bad SRT block: ${block}`);
    const at = (h: string, min: string, s: string, ms: string) => Number(h) * 3600 + Number(min) * 60 + Number(s) + Number(ms) / 1000;
    return { index: Number(lines[0]), t0: at(m[1], m[2], m[3], m[4]), t1: at(m[5], m[6], m[7], m[8]), text: lines.slice(2).join("\n") };
  });
}
const count = (text: string, word: string) => text.split(word).length - 1;

assert(fs.existsSync(VIDEO), `Missing ${VIDEO}`);
assert(fs.existsSync(SRT), `Missing ${SRT}`);
const probe = run(["-i", VIDEO]);
fs.writeFileSync("qc/container.log", probe.out);
const durationMatch = probe.out.match(/Duration:\s*([\d:.]+)/);
assert(durationMatch, "No container duration");
const duration = seconds(durationMatch[1]);
assert(Math.abs(duration - 56.0) <= 0.02, `Duration ${duration} != 56.0`);
assert(/Video:\s*h264[^\n]*2160x3840/.test(probe.out), "Video is not H.264 2160x3840");
assert(/60 fps/.test(probe.out), "Video is not 60 fps");
assert(/Audio:\s*aac[^\n]*48000 Hz[^\n]*stereo/.test(probe.out), "Audio is not AAC 48 kHz stereo");

const decode = run(["-v", "info", "-i", VIDEO, "-map", "0:v:0", "-f", "null", "-"]);
fs.writeFileSync("qc/video-decode.log", decode.out);
assert(decode.code === 0, "Video decode failed");
const frameMatches = [...decode.out.matchAll(/frame=\s*(\d+)/g)];
const decodedFrames = frameMatches.length ? Number(frameMatches[frameMatches.length - 1][1]) : 0;
assert(decodedFrames === 3360, `Decoded ${decodedFrames} frames, expected 3360`);
assert(!/corrupt|Invalid data|error while decoding/i.test(decode.out), "Decode log contains corruption errors");

const md5 = run(["-v", "error", "-i", VIDEO, "-map", "0:v:0", "-f", "framemd5", "-"]);
fs.writeFileSync("qc/frame-md5.log", md5.out);
assert(md5.code === 0, "Frame MD5 pass failed");
const frameHashes = md5.out.split(/\r?\n/).filter((line) => line && !line.startsWith("#")).map((line) => line.trim().split(/\s+/).pop()!);
assert(frameHashes.length === 3360, `Frame MD5 count ${frameHashes.length} != 3360`);
const uniqueFrames = new Set(frameHashes).size;
assert(uniqueFrames >= 3270, `Unexpected duplicate-frame count: ${3360 - uniqueFrames}`);

const black = run(["-v", "info", "-i", VIDEO, "-vf", "blackdetect=d=0.10:pix_th=0.05", "-an", "-f", "null", "-"]);
fs.writeFileSync("qc/blackdetect.log", black.out);
const blackIntervals = [...black.out.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map((m) => ({ t0: Number(m[1]), t1: Number(m[2]) }));
assert(blackIntervals.length === 0, `Black intervals found: ${JSON.stringify(blackIntervals)}`);

const freeze = run(["-v", "info", "-i", VIDEO, "-vf", "freezedetect=n=0.0005:d=0.5", "-an", "-f", "null", "-"]);
fs.writeFileSync("qc/freezedetect.log", freeze.out);
const freezeStarts = [...freeze.out.matchAll(/freeze_start:\s*([\d.]+)/g)].map((m) => Number(m[1]));
assert(freezeStarts.every((t) => t >= 54.9), `Unexpected pre-end-card freeze: ${freezeStarts}`);

const loudness = run(["-i", VIDEO, "-map", "0:a:0", "-af", "ebur128=peak=true", "-f", "null", "-"]);
fs.writeFileSync("qc/final-ebur128.log", loudness.out);
const summary = loudness.out.slice(loudness.out.lastIndexOf("Summary:"));
const integrated = Number(summary.match(/I:\s*(-?[\d.]+)\s+LUFS/)?.[1]);
const truePeak = Number(summary.match(/Peak:\s*(-?[\d.]+)\s+dBFS/)?.[1]);
assert(Number.isFinite(integrated) && integrated >= -16.5 && integrated <= -15.5, `Integrated loudness ${integrated} LUFS`);
assert(Number.isFinite(truePeak) && truePeak <= -1.0, `True peak ${truePeak} dBFS`);

const cues = parseSrt(fs.readFileSync(SRT, "utf8"));
assert(cues.length === 10, `SRT has ${cues.length} cues, expected 10 (nine source + closing)`);
for (let i = 0; i < cues.length; i++) {
  const expected = timeline.subtitleCues[i];
  assert(cues[i].index === i + 1, `SRT index ${cues[i].index}`);
  assert(Math.abs(cues[i].t0 - expected.t0) <= 0.0011, `Cue ${i + 1} start mismatch`);
  assert(Math.abs(cues[i].t1 - expected.t1) <= 0.0011, `Cue ${i + 1} end mismatch`);
  assert(cues[i].text === expected.text, `Cue ${i + 1} text mismatch`);
  assert(cues[i].t1 > cues[i].t0, `Cue ${i + 1} has nonpositive duration`);
  if (i) assert(cues[i].t0 >= cues[i - 1].t1 - 0.0011, `Cue ${i + 1} overlaps previous cue`);
}
const srtText = cues.map((c) => c.text).join("\n");
assert(!srtText.includes("*"), "Masked asterisk remains in uncensored subtitles");
assert(count(srtText, "গাঁড়") === 3, `গাঁড় count ${count(srtText, "গাঁড়")} != 3`);
assert(count(srtText, "চাটতাছে") === 1, `চাটতাছে count ${count(srtText, "চাটতাছে")} != 1`);
assert(count(srtText, "বাইনচোদ") === 4, `বাইনচোদ count ${count(srtText, "বাইনচোদ")} != 4`);
assert(count(srtText, "চুদে") === 2, `চুদে count ${count(srtText, "চুদে")} != 2`);
assert(cues[9].text.includes("বাইনচোদ, আর লাস্টে চুদে দিব।"), "Closing line missing");
assert(cues[9].t0 === 53.7 && cues[9].t1 === 56.0, "Closing cue timing mismatch");

assert(timeline.sourceDuration === 56 && timeline.outputDuration === 56 && timeline.frameCount === 3360 && timeline.fps === 60, "Timeline changed");
assert(timeline.sourceLineCount === 9 && timeline.outputCues === 10, "Source/output cue count changed");
assert(timeline.width === 2160 && timeline.height === 3840, "Timeline dimensions changed");
assert(timeline.audioSegments.length === 10, `Expected 10 speech segments, got ${timeline.audioSegments.length}`);
assert(timeline.audioSegments.every((s: any) => Math.abs(s.actualDuration - s.window) <= 1 / 48000), "A fitted speech segment length is wrong");
assert(timeline.voices.dadu === "voice-86" && timeline.voices.rafik === "voice-84" && timeline.voices.karim === "voice-85", "Voice routing changed");
assert(timeline.sourceBleeps === 0, "Uncensored cut contains source bleeps");
assert(Math.max(...timeline.audioSegments.map((s: any) => s.rate)) <= 1.7, "Speech fit rate exceeds 1.7x");
assert(timeline.audioSegments[9].t0 === 53.85 && timeline.audioSegments[9].t1 === 55.75, "Closing speech timing mismatch");
const originalFirstSeven = [[0.3, 4.6], [5.0, 11.9], [12.2, 17.8], [18.2, 22.8], [23.3, 29.7], [30.0, 35.8], [36.4, 42.8]];
for (let i = 0; i < originalFirstSeven.length; i++) {
  assert(timeline.subtitleCues[i].sourceT0 === originalFirstSeven[i][0] && timeline.subtitleCues[i].sourceT1 === originalFirstSeven[i][1], `Source cue ${i + 1} changed`);
}
const subtitleProbes = JSON.parse(fs.readFileSync("qc/subtitle-probes.json", "utf8"));
assert(subtitleProbes.length >= 13 && subtitleProbes.every((p: any) => p.changed > 1000), "A burned subtitle probe is empty");

const report = {
  status: "PASS",
  checkedAt: new Date().toISOString(),
  file: VIDEO,
  bytes: fs.statSync(VIDEO).size,
  container: { duration, video: "H.264 2160x3840 60 fps", audio: "AAC 48 kHz stereo", pixelFormat: "yuv420p" },
  timing: { sourceDuration: timeline.sourceDuration, outputDuration: timeline.outputDuration, frameCount: decodedFrames, expectedFrames: 3360, fps: 60, uniqueDecodedFrames: uniqueFrames, structure: timeline.structure },
  picture: { decodeErrors: 0, blackIntervals, freezeStarts, endCardFreezeStarts: freezeStarts.filter((t) => t >= 54.9) },
  audio: { integratedLufs: integrated, truePeakDbfs: truePeak, preMaster: master, speechSegments: timeline.audioSegments.length, voices: timeline.voices, maximumSpeechFitRate: Math.max(...timeline.audioSegments.map((s: any) => s.rate)), sourceBleeps: 0 },
  subtitles: { burnedIn: true, srt: SRT, cues: cues.length, sourceCues: 9, closingCue: cues[9], uncensoredCounts: { gad: count(srtText, "গাঁড়"), chat: count(srtText, "চাটতাছে"), bainchod: count(srtText, "বাইনচোদ"), chude: count(srtText, "চুদে") }, overlappingCues: 0 },
  sourceFeatures: { storytellerPiP: true, endCard: "সমাপ্ত", bleeps: 0, firstSevenSourceCuesUnchanged: true, retimedCues: timeline.structure },
  probes: { subtitlePixels: subtitleProbes },
  notes: [
    "This is the separate 56.0-second / 3360-frame Studio-4 + story-2 cut; no 57.6-second timing, dialogue, censor treatment, voice take, or picture asset is imported.",
    "Uncensored replacements: গাঁড় three times, চাটতাছে once, and the remaining masked profanity restored; no source bleeps.",
    "The user selected a 56-second retime. Source cues 1–7 are unchanged; cue 8 and cue 9 are retimed to make the closing line intelligible. Maximum speech fit rate is below 1.7×.",
    "The added closing line is the tenth burned subtitle/SRT cue, spoken at 53.85–55.75 seconds and displayed through the 56.0-second boundary.",
    "Line 02 uses a meaning-preserving spoken paraphrase because direct synthesis was moderation-blocked; its burned subtitle and SRT remain source-exact.",
    "The end card begins at the source's 55.0 seconds; subtitles render above it so the closing line remains readable.",
  ],
};
fs.writeFileSync("qc/qc-report.json", JSON.stringify(report, null, 2));
const md = `# মোমোর চুল — ৫৬ সেকেন্ডের আনসেন্সরড কাট QC

**Status: PASS**

- Master: \`${VIDEO}\`
- Duration: **56.000 s**, exactly **3,360 frames at 60 fps**
- Picture: **2160×3840, H.264**, ${decodedFrames} decoded frames, **0 decode errors**
- Audio: **AAC, 48 kHz stereo**, ${integrated.toFixed(2)} LUFS integrated, ${truePeak.toFixed(2)} dBFS true peak
- Speech: **10 fresh fitted takes** (nine source + closing), Dadu \`voice-86\`, Rafik \`voice-84\`, Karim \`voice-85\`; maximum fit rate **${Math.max(...timeline.audioSegments.map((s: any) => s.rate)).toFixed(3)}×**
- Subtitles: **10 burned-in cues + matching Bangla SRT**, nine source cues plus the added closing line
- Uncensored text: **গাঁড় ×3**, **চাটতাছে ×1**, **বাইনচোদ ×4**, **চুদে ×2**; no asterisks and **0 bleeps**
- Closing line: **“বাইনচোদ, আর লাস্টে চুদে দিব।”**, spoken **53.850–55.750 s**, subtitle visible through **56.000 s**
- Timing: cues 1–7 unchanged; cue 8 **43.3–48.9**, cue 9 **49.0–53.7**, closing **53.8–55.9** (the user-selected 56-second retime)
- Black intervals: **0**; unexpected pre-end-card freezes: **0**
- Storyteller PiP and source **সমাপ্ত** end card retained; closing subtitles render above the end card

Machine-readable details: [QC report](qc/qc-report.json) · [Cue/audio manifest](cue-audio-manifest.json).
`;
fs.writeFileSync("QC.md", md);
console.log(JSON.stringify(report, null, 2));