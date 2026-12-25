# The 15 Lakh Goat Affair — 15 লাখ টাকার ছাগল কাণ্ড

Frame-exact offline extraction of the complete **MAIN film** from the supplied Celio one-file React/canvas application. The separate movement test, character-sheet view, and studio UI are not part of the film.

## Current 60 fps deliverables

- **Master:** `chagol-kando-15-lakh-goat-affair-60fps-1080x1920.mp4`
- **Bangla subtitles:** `chagol-kando-15-lakh-goat-affair-60fps-bangla.srt`
- **Full script:** `SCRIPT-BN.md`
- **QC report:** `QC.md` and machine-readable files under `qc/`
- **Editable source:** `src/`, `original-source/`, render/audio/QC scripts, fonts loaded through Fontsource, and the supplied market artwork

## Final master

| Property | Value |
|---|---|
| Runtime | **172.967 seconds** |
| Frames | **10,378** |
| Picture | **1080×1920, 9:16, 60 fps** |
| Video | H.264 High, yuv420p, BT.709 |
| Audio | AAC-LC, 48 kHz, stereo |
| Voice | 7 Bangla narration clips + 2 dialogue clips, all 1.0× |
| Subtitles | 11 burned-in cues + matching Bangla SRT |
| Loudness | **−16.05 LUFS**, **−1.94 dBTP** |
| Decode | 10,378 frames, 10,378 unique frame hashes, no errors |
| Black/freeze checks | No black or frozen intervals detected |

The original authored timeline was 120 seconds. The first natural-audio retime produced 180.5 seconds. On 2026-12-25 all nine VO clips were remade with the same voices and the film was retimed again to **172.967 seconds**, preserving natural speech rather than accelerating or truncating it. There is no music or SFX bed.

All nine remade VO clips receive 24 dB adaptive FFT denoising, gentle mud reduction, presence EQ, and light compression. The **first 0–34 seconds** receive an additional −1 dB mud cut, +2 dB presence lift, and +2.3 dB VO gain. Scene 2 returns smoothly to the standard chain over 0.5 seconds after the 34-second mark. Voices, wording, natural speech speed, and timing are unchanged.

## Retimed scene map

| # | Scene | Original | Final |
|---|---|---:|---:|
| 1 | The unlikely hero | 0–4s | 0–14.917s |
| 2 | A little too much flex | 4–22s | 14.917–44.375s |
| 3 | The internet does the math | 22–46s | 44.375–71.167s |
| 4 | “Not my son.” | 46–72s | 71.167–100.875s |
| 5 | An empire unravels | 72–102s | 100.875–133.667s |
| 6 | The goat gets the last laugh | 102–118s | 133.667–164.917s |
| 7 | A very real comedy | 118–120s | 164.917–172.967s |

Ifat’s dialogue is remapped to 40.292–43.375 seconds and Matiur’s to 98.125–99.875 seconds. Narration never drives character mouth animation.

## Source layout

- `original-source/` — the uploaded application files, preserved as supplied
- `src/data/project.ts` — seven-scene script and visual direction
- `src/studio/renderer.ts` — original canvas renderer plus the press-conference living-camera adaptation
- `src/render-entry.ts` — deterministic browser frame entry point
- `render-video.mjs` — Playwright/Chromium native 60 fps renderer; JPEG transport keeps long renders practical without changing frame timing
- `voice-remade/` — the complete 2026-12-25 VO remake; earlier takes remain in `voice-raw/`
- `work-prepare.ts` — silence-trimmed voice preparation, full-clip denoising, clarity EQ/compression, first-34-second lift, and retiming preserved on the authored 24 fps timing grid
- `work-master-audio.mjs` — voice assembly, opening lift, and loudness master
- `work-join.mjs` — losslessly concatenates the two native-60 fps render segments
- `work-mux.mjs` — final H.264/AAC master
- `work-verify.ts` — decode, image, subtitle, timing, and loudness QC
- `public/art/market-background.jpg` — supplied market background
- `qc-24fps/` and `QC-24fps.md` — archived measurements for the previous 24 fps master

## Rebuild

Requires Node.js 22+ and a Chromium-compatible environment. Install dependencies, build the renderer, prepare audio/timing, then start the stable preview server (port 5189):

```bash
npm ci
npm run build
npm run render:prepare
npm run preview
```

In another shell, render the two native-60 fps segments, join them without re-encoding, build audio, mux, and run QC:

```bash
npm run render:video -- --start=0 --frames=4000 --format=jpeg \
  --out=work/chagol-60-a.mp4 --result=work/render-60-a.json
npm run render:video -- --start=4000 --frames=6378 --format=jpeg \
  --out=work/chagol-60-b.mp4 --result=work/render-60-b.json
npm run join:video
npm run master:audio
npm run mux
npm run qc
```

The two render commands may run concurrently. `--format=png` is available for a slower lossless transport. Set `VIDEO_FPS=24` when preparing the archived 24 fps timing variant. Set `FFMPEG_PATH` to a specific FFmpeg binary when needed; the scripts otherwise use the repository toolchain or the installed FFmpeg package. Set `RENDER_URL` if the stable renderer is hosted elsewhere. `npm run dev` starts the interactive studio on port 5188.

## Previous 24 fps master

The earlier 4,332-frame master remains preserved as `chagol-kando-15-lakh-goat-affair-1080x1920.mp4`, with its SRT and archived QC. The current 60 fps file is a separate deliverable and does not overwrite it.