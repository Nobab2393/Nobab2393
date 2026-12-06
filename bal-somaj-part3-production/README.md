# বাল সমাজ ২০০৯ — Part 3 finale (raw)

Production renderer and voice sources for the approved Part 3 finale. Run from the repository root with the dependencies in the local Python environment:

```sh
python bal-somaj-part3-production/render.py
python bal-somaj-part3-production/verify.py
```

The render is 24 fps, with a 540 × 960 procedural composition upscaled to 1080 × 1920; the output is **not native 1080p detail**. It uses the approved Part 3 test assets, earlier episode background and flashback assets, returning voice clips and the selected Riya and auntie voices. Music and effects are synthesized original sounds; no commercial dance recording is used. The runtime is approximately 135 seconds to preserve the story beats.

This is a stylized 2D dressed-stickman production, not Blender or 3D. Walking is approximate and does not implement the full planted-foot gait specification. Mouth movement is speech-amplitude driven, not phoneme lip sync. Subtitles and speech slices are hand-timed; generated speech and the finished mix were not auditioned, so pronunciation, cut boundaries, emotional delivery, and placement of rests immediately after each swear cannot be guaranteed. Synthetic laugh/breath sounds are not recorded human reactions.

`verify.py` checks caption coverage over voice-active frames, a 12-frame identical source-composition bite hold, inner decoded silence at specified rests, and a full decode. It does not validate word-level timing, swear boundaries, subjective animation quality, or the audio by listening. The `mix.wav` file is a regenerated temporary mix and is not part of the committed source.
