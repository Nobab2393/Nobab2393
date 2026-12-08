# What if people lost the ability to lie?

A fictional, exactly 90-second Bengali what-if story, vertical 1080×1920 / 24 fps. All narrator lines and the explicitly written character quotations are spoken by the user's selected previous narrator (with short connecting attributions). The characters wear outfits, including a blue outfit for Leo. The relationship reveal begins approximately 28 seconds into the video. The three-option ending is presented without a countdown or freeze.

All spoken clips use 1.48× pitch-preserving time compression after quiet boundary trimming to fit the user's requested 90 seconds. The original synthetic 152 BPM cyber/phonk-inspired soundtrack includes ticks, whooshes, alarm, impacts, shatter and blast effects; it does not use existing recordings. The character sheet and motion test were waived for this project. The Bengali SRT and burned-in text use the same caption source and approximate phrase timings.

## Reproduction

Requires Python 3, Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg:

```
python truth-machine-production/render.py
python truth-machine-production/verify.py
```

The renderer writes a temporary `mix.wav` here and the MP4 and SRT at repository root. Bengali typography, font and drawing helpers are shared from earlier productions.

## Limitations

This is a procedural 2D approximation. It is not a Blender render, not hand-animated, and does not have guaranteed frame-perfect or phoneme-accurate lip sync; face motion is amplitude-driven. Action, movement, expressions and the skeleton are stylized. Background source images are enlarged. The one narrator reads character quotations; there are no separate character voices. Speech is accelerated considerably, and no subjective listening review has validated pronunciation, intelligibility, emotional delivery or the mix. Exact script beat times have shifted to accommodate all selected spoken lines within 90 seconds.
