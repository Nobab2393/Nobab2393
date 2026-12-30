# Chain Atke Gelo — episode

Full eight-scene extraction. Output is a 52.8-second, 1080×1920, 60 fps H.264/AAC MP4. The source animation is simulated and rendered at 24 fps, then frames are repeated to produce 60 fps; frames are rasterized at 540×960 and upscaled. Motion is not native 60 fps.

Rafi, the person at the door, and the interviewer use the user's three selected voices. Dialogue is sped up individually where needed to fit the strict timeline, up to approximately 1.67×. Dialogue subtitles and the closing card are transliterated into Bengali script; the silence cue remains caption-only. The source's text-driven mouth animation and subtitle timings are approximate relative to the generated voices, not phoneme-aligned. Sound effects, ambience and music are synthesized approximations of the coded cues; the moment of silence retains low ambient sounds and drips as in the source.

## Reproduction
Requires Node, `tsx`, `@napi-rs/canvas`, Python, numpy, scipy and imageio-ffmpeg. Provide `../deadly-puzzle-extract/public/NotoSansBengali.ttf`, create `work/`, run `python prep.py`, then `FFMPEG=$(python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())') npx tsx render.ts`, and `python mix.py`.
