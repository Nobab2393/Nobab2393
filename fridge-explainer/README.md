# ফ্রিজ আসলে কীভাবে কাজ করে?

Full 128-second Bengali explainer, with source narration and scientific claims retained as requested. Previous narrator at 1.25× except the first segment, approximately 1.41× to fit the coded window. The script's fixed temperatures and pressures are illustrative and do not apply to every refrigerator; the expansion-valve description is simplified. The word-highlighted captions and animation use the source timeline, so alignment with grouped generated speech is approximate. Music and effects are synthesized approximations of the source cues.

The output is H.264/AAC, 2160×3840 at 60 fps. All 60 timeline frames per second are rasterized at 540×960 then upscaled to the output resolution, so this is not native 4K detail.

Reproduction requires Node, tsx, @napi-rs/canvas, Python, numpy, scipy and imageio-ffmpeg and the referenced Bengali and emoji fonts. Run prep.py, render.ts with FFMPEG set to the executable, then mix.py. Intermediate files go in work/.

## Uniform 1.25× revision
`fridge-explainer-voice-125x-2160x3840-60fps.mp4` uses 1.25× for every segment. The first narration begins at 0.9 seconds instead of 1.5 seconds and ends before the next segment; original 128-second visuals and their caption timing remain unchanged. Reproduce using prep-125.py, the original render.ts output, and mix-125.py.
