# আয়নার পেছনের খুনি — Part 2

A source-faithful 45-second vertical cel-shaded horror film, rendered from the supplied TypeScript scene specification.

## Delivered master

- `mirror-killer-part2-1080x1920.mp4`
- `morgue-mirror-killer-part2-bangla.srt`
- 1080×1920 · 24 fps · H.264/AAC stereo · 48 kHz · 45.000 seconds
- 16 narration clips · 16 Bangla subtitle cards · 73 timed SFX events
- Exactly one second of scripted reveal silence
- Two-second Part 3 finale end card

## Source layout

- `src/lib/morgue2/story.ts` — B.O.R.E. timeline, dialogue, props, SFX, camera and animation cues
- `src/lib/morgue2/render.ts` — lift, morgue, mirror, character, professor, subtitle and finale renderer
- `src/lib/morgue2/engine.ts` — animation, timing and camera helpers
- `src/lib/celRenderer.ts` — original cel-shaded character renderer
- `src/lib/design-seed.ts` — Dr. Sayan design and facial states
- `voice/` — selected line recordings and measured natural durations
- `work-render-audio.ts` — dialogue tempo, SFX synthesis and reveal mute
- `work-master-audio.mjs` — conservative loudness/peak mastering
- `render-video.mjs` — Chromium/Playwright frame extractor
- `work-verify.ts` — structural, subtitle, stream and media checks

## Rebuild

```bash
npm install
npm run build
# In one terminal (required for video extraction):
npm run dev

# In another terminal:
npm run render:audio
npm run master:audio
npm run export:srt
npm run render:video
npm run mux
npm run qc
```

The renderer expects an FFmpeg binary. Set `FFMPEG_PATH` if it is not in the environment. The checked-in `render-video.mjs` expects the Vite renderer at `http://127.0.0.1:5182/`.

## Timing note

Natural selected recordings + natural gaps + the two-second card total 56.890 seconds. The 45-second master applies one uniform **1.283770883×** tempo factor to every voice clip and scalable gap; no dialogue was removed or rewritten. The reveal silence is fixed at exactly one second.

See `QC.md` for final measurements and deliverable hashes.
