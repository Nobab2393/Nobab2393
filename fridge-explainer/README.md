# ফ্রিজ আসলে কীভাবে কাজ করে?

Full 128-second Bengali explainer, with source narration and scientific claims retained as requested. Previous narrator at 1.25× except the first segment, approximately 1.41× to fit the coded window. The script's fixed temperatures and pressures are illustrative and do not apply to every refrigerator; the expansion-valve description is simplified. The word-highlighted captions and animation use the source timeline, so alignment with grouped generated speech is approximate. Music and effects are synthesized approximations of the source cues.

The output is H.264/AAC, 2160×3840 at 60 fps. All 60 timeline frames per second are rasterized at 540×960 then upscaled to the output resolution, so this is not native 4K detail.

Reproduction requires Node, tsx, @napi-rs/canvas, Python, numpy, scipy and imageio-ffmpeg and the referenced Bengali and emoji fonts. Run prep.py, render.ts with FFMPEG set to the executable, then mix.py. Intermediate files go in work/.

## Uniform 1.25× revision
`fridge-explainer-voice-125x-2160x3840-60fps.mp4` uses 1.25× for every segment. The first narration begins at 0.9 seconds instead of 1.5 seconds and ends before the next segment; original 128-second visuals and their caption timing remain unchanged. Reproduce using prep-125.py, the original render.ts output, and mix-125.py.

## Native 2160×3840 revision
`fridge-explainer-native-2160x3840-60fps.mp4` renders each of the 7,680 animation frames on a 2160×3840 canvas (scale 2 from the source's logical coordinates), without upscaling. The frame pipeline uses JPEG intermediates and lossy H.264. It retains the uniform 1.25× audio from the previous revision. Run render-native.ts with FFMPEG set, then mux work/silent-native.mp4 with the audio stream from the 1.25× MP4.

## Higher-quality 4K revision
`fridge-explainer-high-quality-4k-60fps.mp4` again renders every frame at native 2160×3840, but sends raw RGBA frames directly to a more efficient H.264 encoder rather than using JPEG intermediates. Video averages approximately 4.9 Mbps. It retains the 1.25× narration, source visuals, 60 fps, and original 128-second duration. The video is still lossy and retains the supplied artwork and approximate caption timing. Render with render-quality.ts and mux the audio stream from the uniform 1.25× MP4.
