# এক টানেই সব শেষ? — Bangladesh cautionary choice story

A fictional Bangla moral-thriller short, 90 seconds, 1080×1920 / 24 fps, adapted from the user-provided `source.pdf`. Rafi and Siam are dressed white-faced, black-bodied stick figures; Siam has both a red scarf and shoulder mark. The story stays unresolved: the two possible courtroom consequences are visualized as alternatives, not a verdict. No inhalation, graphic preparation, impact, blood or gore is shown.

## Choices and adaptation

The user chose a shortened script to fit 90 seconds; accurate, qualified health wording; the previous selected male narrator (voice-58); sparse dark ambience; Bangla burned-in captions plus SRT; and no preview reviews. The ending question and comment prompt are spoken, while the A/B labels are shown rather than read. The visual warning begins at 13.2 seconds and “ওটাই প্রথম মিথ্যা” begins at 15.2 seconds; the final choice frame freezes from 88–90 seconds.

The text uses **can** rather than asserting that effects are inevitable. Rafi’s decline is explicitly described after three months of regular use. The title is a dramatic fictional hook, not a claim that one use inevitably causes dependence or a fixed legal outcome. The abbreviated dialogue and exact generated scripts are in `audio.py`. The timing uses the generated recordings at native speed with quiet-edge trims; the first hook continues into the classroom scene. Caption timing is approximate phrase-level, not word-level forced alignment.

The score and sound effects are original, synthesized ambience: low tones, heartbeat, traffic-like rumble, gavel, motor, bell, horn and brake. There is a half-second silent black cut after the brake. The 2D animation is procedural and approximate, not hand-animated or phoneme-accurate lip sync. Backgrounds are AI-generated illustrative plates enlarged for delivery. **No subjective listening review** has been performed; pronunciation, prosody, sound quality and exact phrase alignment need human review.

## Reproduction

Requires Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg:

```
python ganja-choice-story/render.py
python ganja-choice-story/verify.py
```

The renderer uses the WAVs and PNGs in this folder and the Bengali font and shaping helpers in `bal-somaj-part1-production` and `bal-somaj-hq-common`. It writes `ek-tanei-sob-shesh-1080x1920.mp4`, `ek-tanei-sob-shesh-bangla.srt` and a temporary `mix.wav`. The verifier checks speech-active caption coverage, first-warning timing, the black/silent interval, two-second source freeze, full decode, resolution, frame count and audio peak. It cannot judge subjective audio or creative quality.
