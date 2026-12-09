# মৃত বাবা ফোন করলে? — classic-stickman revision

A separate 90-second, 1080×1920 / 24 fps revision of the expanded-script horror choice story. It uses the approved white-face, black-body classic figures with visible black clothing and subtle identifying seams. Ordinary eyes are dark; pale glowing pupils are reserved for horror beats. The earlier `mrito-baba-v2-1080x1920.mp4` and its subtitles remain unchanged.

The character rig has independently posed limbs and head/torso lean. Rafi steps, lifts his phone, recoils, kneels and reaches toward the handle; the mother reaches and drops into a kneel, the shadow raises an arm, and the father flails in the river flashback. For the constant-speed walk, the stance foot is mathematically stationary during the tested contact interval. This is still stylized procedural 2D rather than hand animation, physically perfect movement or phoneme-accurate lip sync.

The earlier selected narrator, effects, score and timings are preserved: the AAC audio stream was copied from the previous edit, and decoded audio verified bit-identical. The Bengali SRT is also unchanged. The original expanded edit accelerated some narration to 1.16× or 1.22× to fit 90 seconds; the first accusation cue begins around 27.97 seconds, and the final choice frame is held from 88–90 seconds. The final question and A/B choices are shown, not read aloud, per the prior user choice. The audio has not been evaluated by listening, so pronunciation, intelligibility and subjective mix remain unreviewed. Background plates are AI-generated illustrations enlarged for output; the late camera turn is a 2D roll rather than a true 3D orbit.

## Reproduction

With Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed, from the repository root:

```
python mrito-baba-classic/render.py
python mrito-baba-classic/verify.py
```

The renderer references `mrito-baba-v2` images, WAVs, audio timing and the previous final MP4, plus `dead-father-story`, `bal-somaj-hq-common` and the Bengali font in `bal-somaj-part1-production`. Copy `mrito-baba-v2-bangla.srt` to `mrito-baba-classic-bangla.srt` when reproducing. The approved character sheet and motion test remain in this folder and the repository root, respectively.

The verifier checks the unchanged subtitles, pre-30-second twist cue, source-frame final freeze, stance-foot stability, full decode and frame count, and bit-identical decoded audio against the previous edit. It does not check exact spoken words by listening, emotional acting or creative quality.
