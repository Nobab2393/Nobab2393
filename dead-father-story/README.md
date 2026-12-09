# মৃত বাবা ফোন করলে? — design and motion test

This is a preliminary character sheet and 9.5-second motion/look test, **not** the requested finished 90-second film. The user-selected narrator is voice-58, speaking the specified hook at its natural generated pace. The hook recording runs about 8.72 seconds, so the test puts the first question over the opening and continues the remaining hook over the river flashback; all three sentences cannot be delivered naturally inside the first three seconds at this pace. The full film still needs to place the first twist before 30 seconds and deliver a held A/B ending.

The figures are clothed minimalist procedural 2D characters against AI-generated painted backgrounds. Their limb movement and camera treatment are stylized approximations, not hand animation or guaranteed frame-perfect lip sync. The preview includes synthesized rain, low heartbeat/drone, phone buzz, animated falling father and captioned narration. The door shadows and graphic phone call panel are preview staging, to be refined for the complete short. The audio has not been subjectively reviewed by listening.

To regenerate the test, with Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed:

```
python dead-father-story/characters.py
python dead-father-story/motion_test.py
```

The test renderer uses the Bengali font and typography helpers under `bal-somaj-hq-common` and `bal-somaj-part1-production`, and writes temporary `preview-mix.wav`. Three generated background plates and the selected hook recording are stored here as production inputs. The final 90-second short is pending explicit motion-test approval under the user's standing workflow.
