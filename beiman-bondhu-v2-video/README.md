# বেইমান বন্ধুর নরক যন্ত্রণা! — latest MAIN extraction

This is the frame-exact offline extraction of the **latest 38.4-second MAIN episode** in the supplied canvas-film application. The separate 11-second movement/world test and the earlier published 37.8-second master were not substituted for this film.

## Delivered files

- `beiman-bondhu-narak-jontona-v2-1080x1920.mp4` — H.264/AAC, 1080×1920, 24 fps, Bangla narration, music, SFX and burned-in subtitles.
- `beiman-bondhu-narak-jontona-v2-bangla.srt` — UTF-8 Bangla subtitle sidecar using the measured voice timings.
- `QC.md` — measurements from the final muxed MP4, not from an intermediate.
- `src/`, `*.html`, `*.mjs`, `work-*.ts`, `package.json` — complete offline renderer, audio synthesizer, fit/mix/mux scripts and verification tools.
- `voice-raw/rocky/*.wav`, `voice-raw/faruk/*.wav` — the ten generated source recordings so the soundtrack can be rebuilt without calling a TTS service.

## Approved production choices

The user explicitly selected:

1. **Latest 38.4-second MAIN**, not the older 37.8-second film.
2. **Fit without overlap/clipping**: preserve the source picture, adjust only the dialogue, never exceed 1.6× speech rate, preserve pitch, and retime lip-sync/subtitles to the actual encoded clips.
3. **Rocky = `voice-71`; Faruk = `voice-72`**.
4. **Narration + all supplied SFX/music**, burned-in Bangla subtitles plus external SRT, and an MP4/SRT/source/QC package.

The source script, including its profanity and violent comic imagery, was retained verbatim. Only the Markdown emphasis markers (`*`) and leading/trailing recording silence were removed for narration/subtitles.

## Timeline and speech fit

The authored film is 38.4 seconds. At 24 fps that is 921.6 frames, so the export uses **922 frames** and a container duration of **38.416667 seconds**. No scene retiming was applied; the final frame simply covers the sub-frame remainder.

Each voice recording was measured with `silencedetect`, trimmed with 20 ms pre-padding and 40 ms post-padding, and fitted with pitch-preserving `atempo`. s1, s2 and s4 extend slightly into the following authored gap because their natural recordings need more than the 1.6× safety ceiling inside the original window. No line overlaps the next one.

| ID | Speaker | Voice | Start | Measured end | Atempo | Encoded duration |
|---|---|---|---:|---:|---:|---:|
| s1 | Rocky | voice-71 | 0.300000 | 2.025083 | 1.600000× | 1.725083 s |
| s2 | Rocky | voice-71 | 2.100000 | 5.945000 | 1.600000× | 3.845000 s |
| s3 | Rocky | voice-71 | 6.050000 | 8.951417 | 1.410101× | 2.901417 s |
| s4 | Rocky | voice-71 | 9.050000 | 13.140167 | 1.600000× | 4.090167 s |
| s5 | Rocky | voice-71 | 13.250000 | 15.958375 | 1.537747× | 2.708375 s |
| s6 | Rocky | voice-71 | 16.400000 | 22.594958 | 1.278972× | 6.194958 s |
| s7 | Rocky | voice-71 | 22.750000 | 25.055792 | 1.067898× | 2.305792 s |
| s8 | Rocky | voice-71 | 25.450000 | 30.949583 | 1.567243× | 5.499583 s |
| s9 | Faruk | voice-72 | 31.150000 | 34.004583 | 1.443304× | 2.854583 s |
| s10 | Rocky | voice-71 | 34.200000 | 37.189708 | 1.577792× | 2.989708 s |

`retimeSegment()` is applied at render time so every mouth track follows these real clip boundaries. The minimum inter-line gap is **74.917 ms** and there are **zero dialogue overlaps**.

## Soundtrack

The uploaded `av.ts` was retained as the synthesis specification. `src/engine/sound.ts` is an offline, seeded rendering of its oscillator/filter routines:

- **114 SFX events** from the episode, including footsteps, body hits, fire, ants, heartbeat, blender, record stop, door slam and chase accents.
- **Five music sections**: drama, drone, groove, sad, groove.
- Voice gain staging follows the app: Rocky 1.15 and Faruk 1.0.
- A deterministic stereo `OfflineAudioContext` renders the score/SFX at 48 kHz.
- The voice and sound bed are mixed, peak-limited and gain-staged to the measured final target. The muxed AAC measures **−16.06 LUFS integrated, −1.50 dBTP, LRA 2.0**.

## Provenance and reconstruction

Supplied modules used directly (renamed to the episode's import paths):

- `episode-2.ts` → `src/engine/episode.ts`
- `character-2.ts` → `src/engine/character.ts`
- `face-2.ts` → `src/engine/face.ts`
- `lipsync-2.ts` → `src/engine/lipsync.ts`
- `motion-2.ts` → `src/engine/motion.ts`
- `cel.ts`, `common.ts`, `desert.ts` → same names under `src/engine/`
- `av.ts` → synthesis behavior ported to `src/engine/sound.ts`

The attachment set did **not** include these imported files: `types.ts`, `util.ts`, `program.ts`, `overlay.ts`, `street.ts`, and `restaurant.ts`. They were reconstructed against the supplied call sites so the latest MAIN episode could be rendered. In particular, the shared types/math/program/overlay layer and the street/restaurant environments are documented support code, not files claimed to have been supplied verbatim. The previous 37.8-second published source was not overwritten or used as the MAIN target.

## Rebuild

Requirements: Node.js 22+, an `ffmpeg` binary on `PATH` (or set `FFMPEG_PATH`), and the npm dependencies.

```bash
npm ci
npm run dev                 # http://127.0.0.1:5187, keep running
# in another shell:
npm run prepare-project     # measure raw voices, fit dialogue, build work/timeline.json
npm run render:soundtrack   # deterministic offline WebAudio SFX/music
npm run render:video        # 922 frame-exact canvas frames -> silent H.264
npm run master:audio        # dialogue + SFX/music premaster
npm run export:srt
npm run mux                 # final H.264/AAC MP4
npm run qc                  # full final-MP4 validation and subtitle probes
```

`work/` and `node_modules/` are generated and ignored. The final MP4, SRT and voice recordings are kept at the project root/under `voice-raw`.
