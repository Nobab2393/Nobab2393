# বন্ধ দরজার ওপাশে

A 58-second Bengali choice story, rendered at 1080×1920 and 24 fps. The full spoken dialogue is kept rather than forced into 45 seconds. The reveal precedes the A/B choice; the three-second countdown (50–53 seconds) is followed by a separate one-second freeze (53–54 seconds), then a black end card.

The narration, wife and female lawyer use separately selected synthesized voices. Speech, an original synthetic low suspense bed, footsteps, paper, door, pen and countdown sounds are mixed by `render.py`. The hallway and bedroom plates are reused from `bondho-dorja-production`; the hotel plate is in this directory. The hotel photograph depicts two fully clothed people apart from each other.

## Reproduction

Requires Python 3, Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg. Install them into a virtual environment, then run:

```
python bondho-dorjar-opashe-production/render.py
python bondho-dorjar-opashe-production/verify.py
```

The renderer writes `mix.wav` here and the MP4 at the repository root. The script uses the shared font and typography/raster helpers under `bal-somaj-part1-production` and `bal-somaj-hq-common`.

## Limitations

This is a 2D procedural, cutout-style animation, not fully hand-animated or film-grade character acting. Mouth motion is audio-amplitude driven, not phoneme lip sync; foot placement and expressions are approximate. The photo and document are still evidence inserts with a moving highlight. Backgrounds originate from lower-resolution images and are upscaled. Timing and decoding are checked in code, but pronunciation, perceived sync and the sound mix have not been reviewed by listening.
