# বেইমান বন্ধুর নরক যন্ত্রণা!

Offline extraction of the supplied **MAIN** canvas episode, with generated Bangla narration, the original synthesized music/SFX, burned-in Bangla subtitles, and a separate SRT.

## Delivered files

- `beiman-bondhu-narak-jontona-1080x1920.mp4` — 44.000 s, 1080×1920, 24 fps, H.264 High / yuv420p, AAC-LC stereo 48 kHz.
- `beiman-bondhu-narak-jontona-bangla.srt` — nine Bangla subtitle cards aligned to the narration.
- `src/` and `work-*.ts` / `*.mjs` — complete reproducible render, audio, subtitle, mux, and QC pipeline.
- `voice-raw/` — the nine selected generated takes.
- `voice/` — silence-trimmed, 1.25×, 48 kHz narration takes used in the master.

The separate movement/world test was **not** included.

## Confirmed production choices

- MAIN film only, with narration.
- Rafi: `voice-71`; Tanvir: `voice-72`.
- Voice speed: **1.25×**.
- The original 37.8-second source is retimed to **44.000 seconds**, rather than speeding voices further or allowing dialogue overlap.
- MP4, 1080×1920, 24 fps.
- Original canvas subtitles plus an external Bangla SRT.
- Full source and QC package.

## How the extraction works

The supplied React player's `MediaRecorder` cannot capture browser speech synthesis. This package therefore does not use that recorder for the deliverable:

1. `src/lib/anim/` contains the supplied canvas scene/character/animation modules.
2. `src/render/render.ts` draws the MAIN episode deterministically at 1080×1920.
3. `src/render/audio-offline.ts` recreates the supplied AudioKit graph with `OfflineAudioContext`, rendering all 140 original cues at their source timestamps.
4. `work-prepare.ts` trims the generated takes, applies `atempo=1.25`, measures their exact lengths, and builds a continuous source-to-output time map.
5. `work-master-audio.mjs` samples the SFX through that same time map and places narration at the new dialogue windows. The complete mix is loudness-mastered to −16 LUFS with a −1.5 dBTP ceiling.
6. `render-video.mjs` renders 1,056 frames by sampling the inverse time map, so animation, subtitles, mouths, and SFX stay aligned.
7. `work-mux.mjs` copies the H.264 stream and encodes the mastered stereo audio as AAC.

### Timing map

Each source phrase start/end is anchored to its narration-aligned output start/end. A 0.5-second beat is retained before the final CTA and a 0.521-second tail after it. Piecewise-linear interpolation keeps the map continuous; SFX and video use the same map. No dialogue clips overlap.

| Clip | Speaker | Output window | Duration |
|---|---|---|---:|
| p1 | Rafi | 00:00.300–00:02.461 | 2.161 s |
| p2 | Rafi | 00:02.461–00:07.199 | 4.738 s |
| p3 | Rafi | 00:07.199–00:15.547 | 8.348 s |
| p4 | Rafi | 00:15.547–00:19.638 | 4.091 s |
| p5 | Rafi | 00:19.638–00:28.069 | 8.430 s |
| p6 | Rafi | 00:28.069–00:31.477 | 3.409 s |
| p7 | Rafi | 00:31.477–00:35.476 | 3.999 s |
| p8 | Tanvir | 00:35.476–00:38.285 | 2.808 s |
| p9 | Rafi | 00:38.785–00:43.479 | 4.694 s |

## Source note

The attachment did not include `util.ts`. A deterministic implementation of the exact imported utility API (`cel`, paths, color, interpolation, lighting, and hashing) is provided at `src/lib/anim/util.ts`; the supplied film modules themselves are preserved under `src/lib/anim/`.

## Reproduce

Requirements: Node.js 22+, FFmpeg on `PATH` (or set `FFMPEG_PATH`), and the npm dependencies.

```bash
npm ci
npm run dev                 # terminal 1, renderer on port 5186
npm run render:audio        # terminal 2
npm run prepare
npm run master:audio
npm run render:video
npm run export:srt
npm run mux
npm run qc:subtitles
npm run qc
```

The generated MP4 and SRT are written to the project root. Intermediate audio, frames, and QC JSON are written under `work/` (ignored by Git).