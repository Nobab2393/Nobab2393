# Momo Cel Studio render

Offline renderer assembled from the user-provided cel-studio engine source files. It renders the 57.6-second momo episode with the source's Bengali captions at 2160×3840, 60 fps, then muxes the currently selected voice/music/SFX soundtrack from `../goat-episode-v9/soundtrack.wav`.

Run from `code-video/` with the workspace dependencies installed:

```sh
node_modules/.bin/tsx momo-cel-render/render_video.mjs
```

The script writes the render to `deadly-puzzle/rig-ready/momo-story-cel-studio-2160x3840-60fps.tmp.mp4`; rename it to the final filename after a successful run.
