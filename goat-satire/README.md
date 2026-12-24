# Goat affair satire — full film

2:30.83, 1080×1920, 24 fps, H.264/AAC. Adapted from the supplied seven-scene Canvas renderer and script. The source character designs and procedural gestures are used; the missing market background has been replaced with an AI-generated image. The coded caption cards and AI-assisted-satire label remain.

Scenes 1–5 and 7 use the previously selected narrator at 1.25×; the two character lines use the selected character voices. Scene 6 is not narrated: its complete written passage appears in six readable cards over music and effects, per user choice after speech generation failed for that passage. The closing question appears first as text in scene 6 and then spoken in scene 7. Timings and mouth movement are approximate. Original source included no music track, so simple synthesized music, ambience, and effects were added. The video is rasterized at 540×960 and upscaled.

The supplied script's claims and quotations about real people have not been independently verified; check them before publication. The film is a dramatized satire, not documentary footage.

## Reproduction

Install Node dependencies with `npm ci`, and Python numpy, scipy and imageio-ffmpeg. Create `work/`, run `python prep.py`, set `FFMPEG` to imageio-ffmpeg's executable, run `npx tsx render.ts`, then run `python mix.py`. Bengali font is loaded from `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.
