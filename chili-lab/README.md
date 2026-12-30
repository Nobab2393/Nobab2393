# Chili lab film

Full supplied Bengali film, extended to 39.58 seconds to accommodate the complete generated narration at 1.25×. MP4 is 1080×1920, 24 fps, H.264/AAC. The supplied React/SVG scenes, rig and choreography are retimed to narration. Subtitles and nonessential text are removed; the wedding-card heading is retained as a story cue. The original fiction's opening claim is unchanged.

The previous narrator was used. Music and sound effects are synthesized reconstructions of the supplied Web Audio cues, not a recording of the browser audio. Timing and synchronization are approximate; SVG frames were rasterized at 540×960 and upscaled to 1080×1920. Rapid flash/shatter and explosion effects are present.

## Reproduction

Install Node dependencies with `npm ci` (or supply compatible React, tsx and sharp). Python requires numpy, scipy and imageio-ffmpeg. Create `work/`, run `python prep.py`, set `FFMPEG` to the imageio-ffmpeg executable and run `npx tsx render.tsx`, then run `python mix.py`. Configure fontconfig to include a Bengali font for the card heading.
