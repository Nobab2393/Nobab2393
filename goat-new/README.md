# Goat affair — 20-shot film

Full-film extraction from the supplied canvas project. Output: 1080×1920, 24 fps, H.264/AAC, 124.29 seconds. Rendered at 540×960 and upscaled. Narrator and two character voices use the previously selected voices at 1.25×. The video extends beyond the original 122-second timeline to preserve pacing.

The overlapping ending passage at original 99–107.2 seconds is shown through its coded captions with music/effects, not narrated, as selected. Later distinct closing lines are narrated. Timing and lip movements are approximate, not phoneme-aligned. Music, ambience and effects are synthesized approximations of the procedural cues; emoji use a monochrome font. Character animation and satire badge are from the supplied code. Claims about identifiable people should be independently verified before publication.

## Reproduction
Use Node with `@napi-rs/canvas` and `tsx`, plus Python with numpy, scipy and imageio-ffmpeg. Place the Noto Sans Bengali font at `../deadly-puzzle-extract/public/NotoSansBengali.ttf` and Noto Emoji at `../goat-story/src/fonts/NotoEmoji.ttf`. Create `work/`, run `python prep.py`, then `FFMPEG=$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())') npx tsx render.ts`, and `python mix.py`.
