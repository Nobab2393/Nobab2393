# গাধাদের ফাইনাল ম্যাচ — stand-up show

The full coded show is 47.217 seconds, vertical 1080×1920 H.264/AAC at 60 fps. The animation simulation is stepped at 60 fps; frames are rasterized at 540×960 then upscaled. The complete Bengali script and its dark punchline are retained, as requested, with coded captions, stage, audience reactions and ending.

The previous narrator performs all roles. To fit the strict coded runtime, narration is sped up by segment, approximately 1.40×–2.14× rather than uniformly 1.25×. Captions and the source's text-driven mouth shapes are approximate relative to the generated speech, not phoneme-aligned. Crowd, music and effects are synthesized approximations of the coded cues.

## Reproduction
Requires Node, `tsx`, `@napi-rs/canvas`, Python, numpy, scipy and imageio-ffmpeg. Supply `../deadly-puzzle-extract/public/NotoSansBengali.ttf` and `../goat-story/src/fonts/NotoEmoji.ttf`. Create `work/`, run `python prep.py`, then `FFMPEG=$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())') npx tsx render.ts`, and `python mix.py`.
