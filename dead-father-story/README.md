# মৃত বাবা ফোন করলে? — 90-second Bangla choice story

A fictional third-person rural-night horror short, 1080×1920 at 24 fps, exactly 90 seconds. Rafi, his mother, the father in memory, and the unknown shadow use the approved dressed minimalist stickman designs. The first frame presents the title, caller, closed door and two shadows; the father's lie accusation starts at about 26.12 seconds. A/B choices lead to a two-second held final decision frame (88–90 seconds).

The selected narrator (voice-58) performs narration and quoted dialogue. The generated hook itself is about 8.72 seconds at native speed, so its first question begins immediately and the rest continues over the river flashback instead of fitting the entire quotation inside three seconds. The spoken final call to comment starts around 86.75 seconds and continues into the freeze so it remains uncompressed. An echo is added to the short ghost line. Caption splits are phrase-level estimates, not forced word alignment.

Music and sound effects are synthesized locally: a low drone, heartbeat, rainfall, restrained thunder and phone buzz, plus a quiet stylized synthesized cry. Backgrounds are AI-generated illustrated plates, enlarged for the output. The film uses procedural 2D figures and approximate motion: it is not hand-drawn character animation or phoneme-accurate lip sync. The late camera turn is a 2D roll/push, not a true 3D orbit. The audio has not been subjectively reviewed by listening, so pronunciation, clarity, expressive delivery and subjective mix still need human review.

## Reproduction

Install Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg, then from the repository root:

```
python dead-father-story/render.py
python dead-father-story/verify.py
```

The renderer uses background PNGs and narrator WAVs in this folder plus the Bengali font and typography helpers in `bal-somaj-hq-common` and `bal-somaj-part1-production`. It produces `mrito-baba-1080x1920.mp4`, `mrito-baba-bangla.srt` and a temporary `mix.wav`. `dead-father-motion-test-1080x1920.mp4` and `character-sheet.png` remain the earlier approved look test.

`verify.py` checks non-overlap and caption coverage of speech-active frames, pre-30-second twist caption, identical two-second source freeze, complete video/audio decode, frame count, resolution, and decoded audio peak. It cannot evaluate artistic quality, exact word alignment or how the mix sounds.
