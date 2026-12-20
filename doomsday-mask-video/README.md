# DOOMSDAY: মুখোশের পেছনের ঈশ্বর

**Master:** `doomsday-mukhosher-pechoner-ishshor-1080x1920.mp4`  
90.00 seconds · 1080×1920 · true 24 fps · 2,160 frames · H.264 · AAC stereo 48 kHz

## Locked production choices

- Supplied 90-second timeline, exact Bangla dialogue, chapters and seamless-loop anchors preserved.
- Original cel-shaded SVG characters and backgrounds. No actor likeness, Marvel logo or emblem.
- Narrator uses the previously selected replacement voice. Peter, Doom and Strange receive distinct pitch/formant-style treatment.
- TTS-only pronunciation normalization; burned-in subtitles and `doomsday-bangla.srt` retain the supplied text.
- Original procedural cinematic drone, impacts, heartbeat, ticks and SFX; no licensed recording.
- Rebuilt on the previous film’s proven layered acting engine after the lightweight first draft was rejected. A 6-second comparison test was approved before the full render.
- Smooth-relaxed narrator delivery keeps the selected replacement voice, using Rubber Band mixed-transient stretching, presence EQ, gentle de-essing and natural 120 ms phrase joins. Exact dialogue, subtitle cards and all 12 locked voice windows are preserved.
- A more forward voice bus and stronger continuous sidechain ducking keep consonants clear over the procedural score/SFX without hard volume jumps; narration does not use per-line dynamic loudnorm.

## Important anchors

| Time | Anchor |
|---|---|
| 0.0 s | Burning-ruins hook and original war-hammer prop |
| 6.0 s | Earth-616 defense collapse |
| 26.0 s | Peter asks “তুমি কে?” |
| 28.0 s | Mask removal, vacuum silence and monochrome shock |
| 42.0 s | Earth-838 origin flashback |
| 59.2 s | Doom dialogue |
| 65.0 s | Incursion countdown and threat |
| 76.0 s | Split-screen choice and Strange warning |
| 86.2 s | Outro dilemma and pupil-zoom loop |

## Reproduce

```bash
npm ci
npm run dev -- --host 0.0.0.0 --port 5173

# In another shell:
node work-render-sfx.mjs
node work-generate-voice.mjs       # uses the two preserved raw narration groups
node work-mix-audio.mjs
node --import tsx work-export-srt.ts
node work-render-video.mjs
```

`work-render-video.mjs` seeks the React scene deterministically to every frame and pipes PNG frames to FFmpeg. The renderer expects the bundled Chromium libraries in `/tmp/al2023/lib` and the `imageio-ffmpeg` binary in the sibling `mask-emperor-video/.venv` path used by the established export pipeline.

## Source map

- `src/lib/projects.ts` — shots, cues, exact dialogue, SFX, moods, overlays, `DOOMSDAY_CHAPTERS`
- `src/lib/anim.ts` — project types, camera interpolation, character name mapping
- `src/components/QualityCharacter.tsx` and `src/components/QualityBackgrounds.tsx` — DOOMSDAY adaptation layer for the proven rigs and scenery
- `src/components/LegacyCharacter.tsx` — layered cel-shaded faces, eyelids/pupils, articulated hands, masks, costumes and props
- `src/components/LegacyScenery.tsx` — detailed cinematic backgrounds and atmospheric effects
- `src/engine/acting.ts`, `src/engine/lipsync.ts`, `src/engine/types.ts` — recovered acting, blink, gesture and Bangla viseme engine
- `src/components/Character.tsx`, `src/components/Backgrounds.tsx` — retained DOOMSDAY cue/prop vocabulary and compatibility helpers
- `src/components/Stage.tsx` — panels, subtitles, overlays, countdown, vacuum and loop fade
- `src/lib/audio.ts` — deterministic Web Audio score/SFX
- `voice-source/manifest.json` — line-level timing and voice-processing record
- `work-mix-audio.mjs` — narration/music mix
- `work-render-video.mjs` — deterministic 1080×1920/24 fps export

## QC

`qc-report.json` records the passing mechanical checks:

- 90.00 s · H.264 1080×1920 · true 24 fps · 2,160 frames · AAC stereo 48 kHz
- Full audio/video decode clean; 2,158 non-black frames; motion audit passed
- Final frame pure black (mean 0); seamless-loop fade confirmed
- Integrated loudness −15.8 LUFS; true peak −1.4 dBFS; sample peak 27,268
- 27.96–28.44 s vacuum: −92.91 dBFS RMS; heartbeat returns at −14.24 dBFS RMS
- 12 narration clips inside their cue windows without timeline overlap; 80 SRT cards
- Natural/clear narrator: mixed-transient stretching, clearer presence band, gentle de-essing and stronger continuous-bus ducking; all nine narration clips remain inside their original cue windows
- Split-screen framing re-centered for the layered rig; unmasked scarred/black-eyed face and final pupil-zoom loop retained
- SHA-256: `c425a6832ac2e39358d19af6be67a0015322cef2a3afbf28c44102025c2436c7`

Mechanical QC does not replace a human listening/viewing review for Bangla pronunciation, acting and subjective mix balance.