# মৃত বাবা ফোন করলে? — expanded-script revision

A fictional Bangla horror choice short, exactly 90 seconds at 1080×1920 / 24 fps. It uses the approved fresh character sheet and motion test, new cinematic rural-night backgrounds, the user's expanded script (`script-bn.txt`) and the previously selected narrator for narration and quoted dialogue. The earlier `mrito-baba-1080x1920.mp4` is preserved separately.

As the user chose, all spoken story lines are retained, with dialogue allowed to overlap visual cuts. The final question and both options are shown on screen, while only the comment prompt is spoken. The warning about truth and the apparent tension with option B are left verbatim. The first accusation caption appears around 27.97 seconds; the final frame is held for two seconds.

The selected voice clips are pitch-preservingly time-compressed with ffmpeg `atempo`: the hook, memory, call, twist and dilemma are 1.22×, mother and watch 1.16×, and the remaining clips are at native speed. A small amount of quiet edge audio is trimmed. The native-rate hook was roughly 8.72 seconds, so it continues over the river flashback rather than being fully spoken in the first three seconds. The CTA begins at about 87.2 seconds and continues into the ending hold. Subtitle segments are approximate phrase-level cues rather than forced word alignment.

The voice effect is a quiet echo applied to the father's quoted portions. Rain, low drone/heartbeat, restrained thunder, phone vibration, door noise and a stylized distant synthesized cry are original procedurally generated sounds. Backgrounds are AI-generated illustration plates enlarged for the output. Figures and motion are procedural 2D, not hand animation or phoneme-accurate lip sync; the late camera turn is an approximate 2D roll rather than a true 3D orbit. **Audio has not been reviewed by listening**, so pronunciation, intelligibility, exact alignment and subjective balance still require human review.

## Reproduction

Install Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg; from the repository root run:

```
python mrito-baba-v2/render.py
python mrito-baba-v2/verify.py
```

The renderer reads WAV and image assets here, the existing `dead-father-story/hook.wav` and `voice-cta.wav`, plus Bengali font/shaping helpers under `bal-somaj-hq-common` and `bal-somaj-part1-production`. It writes `mrito-baba-v2-1080x1920.mp4`, `mrito-baba-v2-bangla.srt`, and a temporary `mix.wav`. The earlier approved look test remains `mrito-baba-v2-motion-test-1080x1920.mp4`.

The verifier checks the spoken script against caption text (excluding the ending choices deliberately shown silently), speech-active caption coverage, the pre-30-second accusation cue, identical final source frames, full decode, frame count, resolution and audio peak. It does not check exact words by listening or assess creative quality.
