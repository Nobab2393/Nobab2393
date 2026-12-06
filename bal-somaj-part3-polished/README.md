# বাল সমাজ ২০০৯ — polished Part 3 finale (raw)

A separate visual polish of the original raw finale. Dialogue, music, timing and the original file are preserved. The revised dressed-stickman rig adds independently posed arms, contextual point/present/chest/head gestures, eased gesture anticipation and recovery, listener reactions, head nods, dance arm choreography, foot roll, hand-held cane and banknote, a group embrace, and a projected school-age cast. Motion remains stylized and approximate; foot planting and realistic joint/body mechanics are not guaranteed. Mouths are amplitude-driven, not phoneme-synced.

The composition is rendered at 540 × 960 and upscaled to 1080 × 1920 at 24 fps (not native-resolution detail); runtime is 135.21 seconds. Speech slices, subtitles and profanity rests are hand-timed; no audio listening or word-level alignment was performed. The original source voice WAVs and shared assets live in the earlier production and test directories.

From the repository root with Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed:

```sh
python bal-somaj-part3-polished/render.py
python bal-somaj-part3-polished/verify.py
```

The verifier checks audio equality against the original, caption coverage over speech-active frames, source-frame freeze, quiet intervals, representative changing frames, and full decode/count. It cannot judge the aesthetic quality of the motion, actual audio, speech or exact positioning of swear rests. `mix.wav` and review images are temporary, not source files.
