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
| Runtime | **180.500 seconds** |
| Frames | **10,830** |
| Picture | **1080×1920, 9:16, 60 fps** |
| Video | H.264 High, yuv420p, BT.709 |
| Audio | AAC-LC, 48 kHz, stereo |
| Voice | 7 Bangla narration clips + 2 dialogue clips, all 1.0× |
| Subtitles | 11 burned-in cues + matching Bangla SRT |
| Loudness | **−16.03 LUFS**, **−3.22 dBTP** |
| Decode | 10,830 frames, 10,830 unique frame hashes, no errors |
| Black/freeze checks | No black or frozen intervals detected |

The original authored timeline was 120 seconds. The approved **natural-audio retime** extended it to 180.5 seconds rather than accelerating or truncating the script. The 60 fps version preserves the same scene, dialogue, and subtitle timing. There is no music or SFX bed.

The revised VO uses gentle mud reduction and presence EQ on all nine clips with light compression. The **first 0–34 seconds** receive RNNoise speech cleanup, residual adaptive FFT denoising, a pause gate, an additional −1 dB mud cut, +2 dB presence lift, and +2.3 dB VO gain. Scene 2 returns smoothly to the standard chain over 0.5 seconds after the 34-second mark. Voices, wording, natural speech speed, and timing are unchanged. Older FFmpeg builds without `arnndn` use a compatible adaptive-FFT cleanup path.

The opening cleanup also fixes the underlying stereo-routing fault: voice delays now apply to every channel and the mix is assembled in mono before dual-mono delivery. The previous left/right decorrelation—which could sound like extra background voices—is removed. There is no separate BGM/music stem.

## Retimed scene map

| # | Scene | Original | Final |
|---|---|---:|---:|
| 1 | The unlikely hero | 0–4s | 0–14.500s |
| 2 | A little too much flex | 4–22s | 14.500–44.958s |
| 3 | The internet does the math | 22–46s | 44.958–74.625s |
| 4 | “Not my son.” | 46–72s | 74.625–104.833s |
| 5 | An empire unravels | 72–102s | 104.833–141.208s |
| 6 | The goat gets the last laugh | 102–118s | 141.208–171.708s |
| 7 | A very real comedy | 118–120s | 171.708–180.500s |

Ifat’s dialogue is remapped to 40.833–43.958 seconds and Matiur’s to 101.625–103.833 seconds. Narration never drives character mouth animation.

## Source layout

- `original-source/` — the uploaded application files, preserved as supplied
- `src/data/project.ts` — seven-scene script and visual direction
- `src/studio/renderer.ts` — original canvas renderer plus the press-conference living-camera adaptation
- `src/render-entry.ts` — deterministic browser frame entry point
- `render-video.mjs` — Playwright/Chromium native 60 fps renderer; JPEG transport keeps long renders practical without changing frame timing
- `work-prepare.ts` — silence-trimmed voice preparation, opening RNNoise/FFT cleanup, clarity EQ/compression, and retiming preserved on the authored 24 fps timing grid
- `models/rnnoise-sh.rnnn` — bundled RNNoise speech model used by the opening cleanup
- `work-master-audio.mjs` — all-channel-delayed mono voice assembly, dual-mono output, opening lift, and loudness master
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
npm run render:video -- --start=4000 --frames=6830 --format=jpeg \
  --out=work/chagol-60-b.mp4 --result=work/render-60-b.json
npm run join:video
npm run master:audio
npm run mux
npm run qc
```

The two render commands may run concurrently. `--format=png` is available for a slower lossless transport. Set `VIDEO_FPS=24` when preparing the archived 24 fps timing variant. Set `FFMPEG_PATH` to a specific FFmpeg binary when needed; the scripts otherwise use the repository toolchain or the installed FFmpeg package. Set `RENDER_URL` if the stable renderer is hosted elsewhere. `npm run dev` starts the interactive studio on port 5188.

## Previous 24 fps master

The earlier 4,332-frame master remains preserved as `chagol-kando-15-lakh-goat-affair-1080x1920.mp4`, with its SRT and archived QC. The current 60 fps file is a separate deliverable and does not overwrite it.