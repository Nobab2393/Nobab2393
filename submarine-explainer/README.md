# Submarine explainer

This 75-second main film uses the supplied Bengali script and coded visuals and captions. At the user's request, wording is preserved verbatim, including technical simplifications or inaccuracies: submarines do not universally use titanium rings; routine crew movement does not necessarily cause conspicuous tilting; ballast operations are not instantaneous; steering uses a rudder, not radar. The prior narrator performs at approximately 1.25×–2.29× to fit. Grouped narration, source captions and text-driven mouth movements have approximate timing, not phoneme-aligned lip sync. Music and effects are synthesized approximations of the source audio.

Frames are rendered natively at 2160×3840/60 fps without upscaling, piped to ffmpeg and encoded as H.264/AAC. Reproduction: run prep.py, render.ts with FFMPEG set, then mix.py. Requires Node tsx/@napi-rs/canvas, Python numpy/scipy/imageio-ffmpeg, and the fonts referenced in render.ts.

## 1.25× narration revision
Every narration clip is exactly 1.25×, with the complete dialogue retained. Scene lengths are extended proportionally for a total runtime of about 90.93 seconds; coded animations and captions follow the stretched scene timelines, so timing relative to the speech remains approximate. The original 75-second version remains available.
