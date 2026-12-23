# Bamboo episode — corrected hand motion and 1.25× voice

Revision of `../boro-bansh/`, retaining its script, narrator, title, end card and no-dialogue-subtitles choice. Each original narration clip is processed through FFmpeg `atempo=1.25` (pitch-preserving); animation line lengths, cues and music/effect placement were rebuilt around the faster audio. Natural gaps were kept, so the overall runtime is not exactly the original runtime divided by 1.25. Output: 44.83 s, 1080×1920, 24 fps.

The procedural arm solver now chooses the outward elbow solution, normalizes too-close wrist targets, aligns pointing/open hand shapes to gesture direction instead of the forearm, and uses more damped motion for less overshoot. These are improvements to the supplied 2D rig, not a guarantee of anatomically perfect animation. Cues and lip shapes remain text-timed estimates, not phoneme-aligned motion. Music and effects remain reconstructed approximations.

## Rebuild
Node and Python with numpy, scipy and imageio-ffmpeg are required; Bengali font is `../deadly-puzzle-extract/public/NotoSansBengali.ttf`.

```sh
npm ci
mkdir -p work
python prep.py
export FFMPEG="$(python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
npx tsx render.ts
python mix.py
```
