# DOOMSDAY: মুখোশের পেছনের ঈশ্বর

**Master:** `doomsday-mukhosher-pechoner-ishshor-1080x1920.mp4`  
90.00 seconds · 1080×1920 · true 24 fps · 2,160 frames · H.264 · AAC stereo 48 kHz

## Locked production choices

- Supplied 90-second timeline, exact Bangla dialogue, chapters and seamless-loop anchors preserved.
- Original cel-shaded SVG characters and backgrounds. No actor likeness, Marvel logo or emblem.
- Narrator uses the previously selected replacement voice. Peter, Doom and Strange receive distinct pitch/formant-style treatment.
- TTS-only pronunciation normalization; burned-in subtitles and `doomsday-bangla.srt` retain the supplied text.
- Original procedural cinematic drone, impacts, heartbeat, ticks and SFX; no licensed recording.
- Full-film approval path selected: the complete film is rendered directly rather than a separate scene-one test.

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
- `src/components/Character.tsx` — original cel-shaded rigs, blink, breath, lip-sync and gestures
- `src/components/Backgrounds.tsx` — original SVG scenery and props
- `src/components/Stage.tsx` — panels, subtitles, overlays, countdown, vacuum and loop fade
- `src/lib/audio.ts` — deterministic Web Audio score/SFX
- `voice-source/manifest.json` — line-level timing and voice-processing record
- `work-mix-audio.mjs` — narration/music mix
- `work-render-video.mjs` — deterministic 1080×1920/24 fps export

## QC

`qc-report.json` records the passing mechanical checks:

- 90.00 s · H.264 1080×1920 · true 24 fps · 2,160 frames · AAC stereo 48 kHz
- Full audio/video decode clean; 2,158 non-black frames and no adjacent static frames in the 16×16 motion audit
- Final frame pure black (mean 0); seamless-loop fade confirmed
- Integrated loudness −16.1 LUFS; true peak −1.5 dBFS; sample peak 27,670
- 27.96–28.44 s vacuum: −94.69 dBFS RMS; heartbeat returns at −15.67 dBFS RMS
- 12 narration clips inside their cue windows without timeline overlap; 80 SRT cards
- SHA-256: `fd92606af210e5f14b2dd61bb117c26ff4b6ae9f244725c01033bb918a35ef1f`

Mechanical QC does not replace a human listening/viewing review for Bangla pronunciation, acting and subjective mix balance.