# মৃত বাবা ফোন করলে? — fresh-design revision, awaiting approval

This folder contains a new character sheet and a 9.5-second motion test, **not** the requested completed 90-second video. The previous `mrito-baba-1080x1920.mp4` is untouched. The test uses the previously selected narrator's existing hook recording from `dead-father-story/hook.wav`, at native speed, and a newly rigged set of clothed minimalist black-ink characters over new 2D rural-night background plates. The figures and motion are procedural 2D, not hand animation or phoneme-accurate lip sync. Backgrounds are generated illustrations, enlarged for delivery. The preview audio has not been reviewed by listening.

## User decisions

- Target exactly 90 seconds and retain the expanded Bangla script (`script-bn.txt`), with tighter or moderately accelerated speech if necessary.
- Keep visual milestones on their stated schedule; dialogue may overlap cuts. The first twist should land before 30 seconds.
- Reuse the previous narrator for both narration and quotes, with a subtle ghost effect on the father.
- On the final screen show the question and both choices, but speak only “কমেন্টে শুধু A বা B লিখো।” The last two seconds should freeze on the reaching hand and choice prompt.
- Keep the father's warning and the apparent tension with option B verbatim, without resolving it.
- Use fresh designs and show the character sheet and motion test; wait for explicit approval before making the full revision.

The 8.72-second native-rate hook continues across the first visual cut in this look test; this was explicitly chosen over forcing all of it into the first three seconds. Once approved, measure the generated full narration and confirm it can fit 90 seconds and the pre-30-second twist with an acceptable rate; do not claim this has already been checked.

## Reproduction

Requires Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg. From the repository root:

```
python mrito-baba-v2/rig.py
python mrito-baba-v2/motion_test.py
```

The test renderer references the selected voice recording and Bengali shaping helpers from the previous project, writes a temporary `preview-mix.wav`, and outputs `mrito-baba-v2-motion-test-1080x1920.mp4`.
