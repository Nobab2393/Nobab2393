# Chili comedy — supplied cel version

The complete four-scene story, with the newly supplied Rahim rig, kitchen and room scenes, coded Bengali subtitles, story text and overlays. The script is complete and the original exaggerated opening is unchanged. The previous narrator's generated clips are sped up 1.25×; the timeline was stretched to 41.67 seconds to accommodate them. No character lip-sync is added, as in the source.

MP4: H.264/AAC, 1080×1920, 24 fps. Browser frames were captured at 540×960 and upscaled. Web Audio oscillator effects were reconstructed offline rather than captured directly; levels and cue timing are approximations. The deterministic renderer approximates transitions and retimes choreography to narration, so motion is not identical to live browser playback. A few emoji are drawn as vector substitutes for unavailable browser glyphs. The coded warning flickers.

## Reproduction

`npm ci`, create `work/`, and run `python prep.py` (requires numpy, scipy, imageio-ffmpeg). Run `npx vite --port 5174 --host 0.0.0.0` in a separate process, set `FFMPEG` to the imageio-ffmpeg executable, configure `render.mjs` with an available Chromium executable and run `node render.mjs`, then `python mix.py`. Chromium and its system libraries must be installed separately. The supplied files are under `src/`; `OriginalApp.tsx` is retained for reference and `main.tsx` is the frame-rendering adapter.

The `chili-cel-no-top-overlays-1080x1920.mp4` revision removes the scene labels, voiceover label and top progress bar; subtitles and in-scene story text remain. The original export is also retained.

The small-subtitle revision reduces subtitle text from 21px to 16px in the 360px-wide stage; the upper labels and progress bar remain removed.
