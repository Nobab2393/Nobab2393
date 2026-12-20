# মুখোশের পেছনের সম্রাট — extracted video

**Deliverable:** `mukhosher-pechoner-somrat-1080x1920.mp4`

- 90.00 seconds, 1080×1920 vertical, 24 fps, 2,160 frames
- H.264 video + AAC stereo audio (48 kHz)
- Burned-in Bengali subtitles and story overlays
- Procedural SFX/music rendered offline from `src/audio/sfx.ts`
- Bangla narration using the selected replacement voice, aligned to the line timings in `src/story/script.tsx`

The supplied project is a React/SVG animation, not a container with an embedded MP4. `render.html` and `src/render.tsx` provide a deterministic frame-seek entry point. `work-render-video.mjs` captures every frame with headless Chromium and pipes lossless PNG frames directly to FFmpeg.

The app's interactive `speechSynthesis` voice is a browser/device feature rather than a recorded asset. The export therefore uses generated Bangla speech, then mixes it with the procedural soundtrack. The current master uses the replacement voice selected during review; `work-split-new-voice.mjs` and `work-mix-new-voice.mjs` document its line-alignment and mixing stage. The final fade was moved above the HTML subtitle layer so the closing pupil-zoom resolves to a clean black frame.

## Reproduce

```bash
npm ci
npm run dev -- --host 0.0.0.0 --port 5173
# Render SFX to work/sfx.wav with src/audio-render.ts in the browser.
node --import tsx work-generate-voice.ts
node work-mix-audio.mjs
node work-render-video.mjs --frames=2160 --start=0 \
  --audio=work/mix.wav --out=mukhosher-pechoner-somrat-1080x1920.mp4
```

The renderer expects the bundled Chromium libraries in `/tmp/al2023/lib` and the Python `imageio-ffmpeg` binary under `.venv`; see the paths in the scripts.