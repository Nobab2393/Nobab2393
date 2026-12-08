# Truth machine — polished, relaxed-delivery revision

A 129.208-second, vertical 1080×1920 / 24 fps revision of the fictional truth-machine story. The user chose to preserve all dialogue and extend the runtime rather than keep the earlier 90-second limit. The ten original generated clips are used at their native sample speed, without the earlier 1.48× time compression; only quiet boundaries are trimmed. No new narration is substituted.

The animation adds jointed speech gestures, blinks and emotional brows, a reaction insert, improved character blocking, movement in the crisis sequence, a clearer confession framing, an alarm and retimed effects. Captions are segmented into shorter readable phrases. The same original synthetic cyber/phonk-inspired score is retained in a re-timed mix. The end still shows all three choices without an added countdown or freeze. The earlier MP4 and SRT remain intact.

Because every line is now delivered at its original speed and the story order is preserved, the first relationship reveal moves to approximately 42 seconds; it no longer satisfies the initial 30-second milestone. The full story is around 2 minutes 9 seconds, as permitted for this revision.

## Reproduction

Requires Python 3, Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg:

```
python truth-machine-polished/render.py
python truth-machine-polished/verify.py
```

The renderer reads assets and WAVs from `truth-machine-production`, makes a temporary `mix.wav` here, and writes the polished MP4 and Bengali SRT at repository root. Caption times are approximate phrase-level cues.

## Limitations

This remains procedural dressed 2D animation, not a Blender render or guaranteed frame-perfect/phoneme-accurate lip sync; character action and expressions are stylized and voice-driven. Background plates are enlarged. The generated narrator and remixed audio have not been reviewed by listening, so pronunciation, subjective pace and audio balance still require human review.
