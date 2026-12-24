# টেবিল নম্বর ৩ — Part 3 (FINALE)

Deterministic 9:16 Bangla horror-finale renderer for the third part of the
**মর্গের লিফটে ৩ নম্বর যাত্রী** trilogy.

## Deliverables

- `morgue-table-3-part3-1080x1920.mp4` — finished H.264/AAC master.
- `morgue-table-3-part3-bangla.srt` — 15 approved Bangla subtitle cards.
- `QC.md` — final measured technical and content checks.
- `src/`, `public/`, `voice/`, and the `work-*.mjs` / `work-*.ts` scripts —
  complete reproducible source, selected natural-speed recordings, story
  timing, canvas animation, sound synthesis, renderer, muxer, and verifier.

## Master contract

| Property | Value |
|---|---|
| Duration | Exactly 45.000 seconds |
| Picture | 1080×1920, 24 fps, 1,080 frames |
| Video | H.264 High, yuv420p |
| Audio | AAC LC, 48 kHz, stereo |
| Narration | 15 clips, 33.38 seconds, natural speed (`tempo=1.0`) |
| Timeline | 4.95s source gaps + 4.67s dramatic holds + 2.00s trilogy card |
| Reveal mute | 21.970–22.970s; exact digital zero |
| Loop trap | Actual decoded Part 1 opening frame, with devil-smile alteration |

All 15 approved spoken lines are narrator-defined and use the Part 2 narrator
route (`voice-68`). `voice-69` remains the Sayan mapping, but is not used to
reroute those narrator lines. `voice-70` / the Part 1 whisper supplies only a
non-verbal reversed breath texture.

## Build and reproduce

Requirements: Node.js 22+, npm, FFmpeg, and the npm dependencies. Set
`FFMPEG_PATH` when FFmpeg is not on `PATH` or in the sandbox's bundled imageio
location.

```bash
npm install
npm run build
npm run dev                 # serves the deterministic canvas on port 5184
```

In another terminal:

```bash
npm run render:audio        # natural-speed voice + 61 synthesized SFX events
npm run master:audio       # loudness master + exact sample-level reveal mute
npm run render:video       # 1,080 browser-rendered PNG frames -> silent H.264
npm run export:srt         # timeline-generated Bangla SRT
npm run mux                # final MP4 with guarded AAC encode
npm run qc                 # full decode and automated verification
```

The dev server uses `strictPort` because the capture/render scripts connect to
port 5184. Generated `work/`, `dist/`, and `node_modules/` content is ignored;
the final MP4, SRT, voice takes, images, and source remain reproducible.

## Implementation map

- `src/lib/morgue3/story.ts` — approved trimmed script, exact timing, acting,
  camera, reveal gates, and SFX cues.
- `src/lib/morgue3/Scene.tsx` — cel-shaded morgue, three tables, articulated
  Sayan, separated MPD shadow, flashbacks, loop trap, labels, and trilogy card.
- `src/lib/morgue3/Player.tsx` — camera/compositing/subtitle path.
- `src/render.ts` — deterministic browser frame entry point.
- `work-render-audio.ts` — 48 kHz stereo sound design and natural-speed mix.
- `work-master-audio.mjs` — linear loudness pass and exact 48,000-frame mute.
- `render-video.mjs` — Playwright/Chromium frame extraction to H.264.
- `work-verify.ts` — decode, frame, motion, subtitle, timing, silence, and
  loudness verification.
