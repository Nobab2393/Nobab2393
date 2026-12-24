# বাঁশের থিওরি — jointed-rig version

Full 41.83-second episode, rendered from the supplied jointed Canvas rig, animated scenes, title, subtitles and story choreography. Exported at 1080×1920, 24 fps. The character sheet and separate movement test were not requested. The full supplied script and final mention prompt are retained.

The earlier Bengali narrator is used at FFmpeg `atempo=1.25`. The story builder uses the actual generated voice durations rather than enforcing 30 seconds. Its original amplitude-based lip analysis and text-derived mouth shapes were used; these are estimates, not verified phoneme-level lip sync. Subtitle chunks are timed by text length and are approximate. The browser score and effects were reconstructed offline based on the supplied cues and timing, not captured directly; they may sound different. Subtitle spacing around highlighted words was corrected. Contains rapid glitch effects.

## Rebuild
Requires Node, Python with numpy, scipy and imageio-ffmpeg; Bengali font is `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

```sh
npm ci
mkdir -p work
python prep.py
export FFMPEG="$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render.ts
python mix.py
```
