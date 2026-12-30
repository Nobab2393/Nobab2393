# Year-end comedy — 2D version

The main film follows the supplied coded scenes, animation, subtitles, tag prompt and Bengali script, with the first masked word changed to “পুটকি” and the second passage to “বালও আসে যায় না” as requested. The previous narrator runs at 1.25× throughout. The original 30.6-second timeline is extended to about 37.42 seconds to retain the complete narration; source scenes and effects are time-warped accordingly. Grouped narration, captions, and source text-driven mouth poses have approximate timing, not phoneme-aligned lip sync. Music and effects are synthesized approximations of the coded sound.

Frames are rendered natively at 2160×3840/60 fps, piped as raw video to ffmpeg and encoded as H.264/AAC. To reproduce: run prep.py, render.ts with FFMPEG set, then mix.py; requires Node tsx/@napi-rs/canvas, Python numpy/scipy/imageio-ffmpeg and fonts referenced in render.ts.

## Wording revision
The revised MP4 changes the phrase to “নিজের পুটকিতে ভরে দে” in voice and captions, retaining the 1.25× narration speed; its runtime is about 37.62 seconds. Use the `-revised` scripts and source modules to reproduce it.
