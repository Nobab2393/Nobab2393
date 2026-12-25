# Zipper mishap — full film

The 30-second source film is extended to 37.55 seconds, including a four-second hold of its existing Bengali comment prompt. Output is vertical 1080×1920, 60 fps H.264/AAC. The supplied animation is authored at 24 fps; repeated frames make the 60 fps file, and rendering is at 540×960 before upscaling. The previously selected narrator is sped up 1.25×. The full script, coded highlighted subtitles and on-screen prompt are retained; the prompt is not spoken.

The dialogue is timed in four groups, so subtitles and text-driven mouth animation are approximate rather than phoneme-aligned. Music, ambience and sound effects are synthesized approximations. As coded, background audio is ducked during the near-silence while lizard ticks remain. Emoji are monochrome.

## Reproduce
Requires Node, `tsx`, `@napi-rs/canvas`, Python, numpy, scipy and imageio-ffmpeg. Provide `../deadly-puzzle-extract/public/NotoSansBengali.ttf` and `../goat-story/src/fonts/NotoEmoji.ttf`; create `work/`, run `python prep.py`, then `FFMPEG=$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())') npx tsx render.ts`, and `python mix.py`.
