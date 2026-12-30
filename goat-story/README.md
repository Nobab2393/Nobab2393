# ১৫ লাখ টাকার ছাগল কাণ্ড

Full episode adapted from the supplied React/SVG source, strictly 120 seconds, 1080×1920, 24 fps H.264/AAC. It preserves the supplied story and on-screen text, including the AI label; the animation is a dramatization, not documentary footage. The script's factual claims and quotations have not been independently verified and should be checked before publication.

The narrator uses the previously selected voice at 1.25×; two separately selected synthetic voices speak the character lines. Narration is grouped into longer clips and the story timeline is retimed around their durations. Subtitles and the two source-coded mouth animations are approximate rather than word- or phoneme-synchronized. The coded market/room ambience and effects are offline synth reconstructions; the supplied sound engine does not contain a separate composed music track. The mix is silent from 50–51 seconds and the coded freeze is retained. The source's loop-trap ending changes the goat's tag and is not a pixel-identical first/last frame.

SVG was rasterized at 540×960 and upscaled to 1080×1920. Emoji use a monochrome Noto Emoji font, so they differ from browser colour emoji. The supplied util's clamp was fixed to default to 0–1 as its callers assume.

## Reproduction

Install the Node dependencies with `npm ci`, provide Python numpy, scipy and imageio-ffmpeg, create `work/`, run `python prep.py`. Configure fontconfig to include `src/fonts` and `../deadly-puzzle-extract/public` for emoji and Bengali fonts. Set `FFMPEG` to the imageio-ffmpeg executable and run `npx tsx render.tsx`. Write source CUES to `work/events.json` using `npx tsx -e "import {CUES} from './src/timeline';import fs from 'node:fs';fs.writeFileSync('work/events.json',JSON.stringify(CUES));"`; then run `python mix.py`. Narration clips are in `audio/`.

The small-subtitle revision reduces dialogue and narration subtitle text from 52 to 40 logical pixels; other overlays remain unchanged.
