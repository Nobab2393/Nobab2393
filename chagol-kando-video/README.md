# The 15 Lakh Goat Affair — 15 লাখ টাকার ছাগল কাণ্ড

Frame-exact offline extraction of the complete **MAIN film** from the supplied Celio one-file React/canvas application. The separate movement test, character-sheet view, and studio UI are not part of the film.

## Deliverables

- **Master:** `chagol-kando-15-lakh-goat-affair-1080x1920.mp4`
- **Bangla subtitles:** `chagol-kando-15-lakh-goat-affair-bangla.srt`
- **Full script:** `SCRIPT-BN.md`
- **QC report:** `QC.md` and machine-readable files under `qc/`
- **Editable source:** `src/`, `original-source/`, render/audio/QC scripts, fonts loaded through Fontsource, and the supplied market artwork

## Final master

| Property | Value |
|---|---|
| Runtime | **180.500 seconds** |
| Frames | **4,332** |
| Picture | **1080×1920, 9:16, 24 fps** |
| Video | H.264 High, yuv420p, BT.709 |
| Audio | AAC-LC, 48 kHz, stereo |
| Voice | 7 Bangla narration clips + 2 dialogue clips, all 1.0× |
| Subtitles | 11 burned-in cues + matching Bangla SRT |
| Loudness | **−16.06 LUFS**, **−2.57 dBTP** |
| Decode | 4,332 frames, 4,332 unique frame hashes, no errors |
| Black/freeze checks | No black or frozen intervals detected |

The original authored timeline was 120 seconds. The approved **natural-audio retime** extended it to 180.5 seconds rather than accelerating or truncating the script. There is no music or SFX bed in this delivery.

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
- `render-video.mjs` — Playwright/Chromium frame renderer
- `work-prepare.ts` — silence-trimmed voice preparation and frame-quantized retiming
- `work-master-audio.mjs` — voice assembly and loudness master
- `work-join.mjs` — joins the two film halves and the separately refreshed press-conference segment
- `work-mux.mjs` — final H.264/AAC master
- `work-verify.ts` — decode, image, subtitle, timing, and loudness QC
- `public/art/market-background.jpg` — supplied market background

## Rebuild

Requires Node.js 22+ and a Chromium-compatible environment. Install dependencies, build the renderer, then use the stable preview server (port 5189) for deterministic rendering:

```bash
npm ci
npm run build
npm run render:prepare
npm run preview
```

In another shell, render the two halves and the press-conference replacement:

```bash
npm run render:video -- --start=0 --frames=2166 \
  --out=work/chagol-kando-part1.mp4 --result=work/render-part1.json
npm run render:video -- --start=2166 --frames=2166 \
  --out=work/chagol-kando-part2.mp4 --result=work/render-part2.json
npm run render:video -- --start=1791 --frames=725 \
  --out=work/chagol-kando-press.mp4 --result=work/render-press.json
npm run join:video
npm run master:audio
npm run mux
npm run qc
```

Set `FFMPEG_PATH` to a specific FFmpeg binary when needed; the scripts otherwise use the repository toolchain or the installed FFmpeg package. Set `RENDER_URL` if the stable renderer is hosted elsewhere. `npm run dev` starts the interactive studio on port 5188.
