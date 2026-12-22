# Attached CelStudio render

This renderer takes the uploaded `studio-seed.ts` story and `cel-engine.ts` drawing routines and exports a 45-second, 1080×1920, 24 fps MP4 without requiring the Studio PostgreSQL database.

Run from `code-video/`:

```sh
node --import tsx attached-render/render_video.mts
../ComfyUI/.venv/bin/python attached-render/render_audio.py
```

The MP4 includes the seed project's cel animation, captions, suspense bed, and synthesized sound effects. The uploaded project contains browser `speechSynthesis` playback rather than recorded narration files, so spoken VO is not included in this standalone export.
