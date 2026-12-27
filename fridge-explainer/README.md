# ফ্রিজ আসলে কীভাবে কাজ করে?

Full 128-second Bengali explainer, with source narration and scientific claims retained as requested. Previous narrator at 1.25× except the first segment, approximately 1.41× to fit the coded window. The script's fixed temperatures and pressures are illustrative and do not apply to every refrigerator; the expansion-valve description is simplified. The word-highlighted captions and animation use the source timeline, so alignment with grouped generated speech is approximate. Music and effects are synthesized approximations of the source cues.

The output is H.264/AAC, 2160×3840 at 60 fps. All 60 timeline frames per second are rasterized at 540×960 then upscaled to the output resolution, so this is not native 4K detail.

Reproduction requires Node, tsx, @napi-rs/canvas, Python, numpy, scipy and imageio-ffmpeg and the referenced Bengali and emoji fonts. Run prep.py, render.ts with FFMPEG set to the executable, then mix.py. Intermediate files go in work/.
