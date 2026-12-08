# What If You Could Respawn?

A 55-second vertical 1080×1920 / 24 fps Bengali what-if short. All requested narration is included at its generated speed, rather than forced into 45 seconds, as the user selected. The male narrator is reused from “শেষ বিকাশ.” Red and the other figures wear outfits; all three options are presented without adding a countdown or decision freeze. Character sheet and motion test were waived specifically for this project.

The soundtrack is an original synthesized dark-synthwave pattern with custom impacts, whooshes, heartbeats and glass effects, not a sample from the referenced recordings. Red loses color, faces the last-life counter and the black-hole frame, is struck by the truck and appears in a test cage under an animator's delete control.

## Reproduce

Requires Python 3, Pillow, NumPy, freetype-py, uharfbuzz, imageio-ffmpeg:

```
python respawn-production/render.py
python respawn-production/verify.py
```

The renderer writes a temporary `mix.wav` here and a video and Bengali SRT in the repository root. Caption and SRT wording share a cue source; phrase timing is approximate. The Bengali font and helper scripts are shared from earlier productions.

## Limitations

This is 2D procedural animation, not hand-drawn, physically simulated or film-grade action. Poses, walking, collisions, the animated train, truck and cage are stylized approximations rather than fully choreographed, physically accurate movement. Background source images are upscaled. The synthetic speech and sound mix have not been reviewed by listening; pronunciation and perceived timing require human review.
