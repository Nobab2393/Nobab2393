# একই মুখ

A 45-second Bengali suspense choice story, vertical 1080×1920 at 24 fps. Three separately selected male voices play the narrator, Sabbir (the same voice for both his outside and recorded/inside identity) and the security guard. All supplied lines are included at their generated pace. As the user chose, the outside Sabbir looks down the corridor rather than using a peephole to view the corridor from outside.

The choices appear after the reveal, with a one-second decision freeze at 41.5–42.5 seconds and a final cut to black. There is no countdown. The character sheet and motion-test previews were explicitly waived for this project. The Bengali SRT at repository root uses the same text and approximate phrase timings as the burned-in captions.

## Reproduction

With Python 3, Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed:

```
python ekoi-mukh-production/render.py
python ekoi-mukh-production/verify.py
```

The renderer makes a temporary `mix.wav` in this directory plus the MP4 and SRT in the repository root. Shared typography and the Bengali font are under `bal-somaj-hq-common` and `bal-somaj-part1-production`.

## Limitations

This is stylized 2D procedural cutout animation, not hand animation; movement, expressions, walking and amplitude-driven mouth animation are approximate. Background images are upscaled to the output size. The voice inside the door is filtered to sound muffled and the recorded Sabbir line is mixed softly, not generated as a guaranteed true whisper. The voices and mix have not been reviewed by listening; pronunciation and subjective quality require human review.
