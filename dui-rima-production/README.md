# দুই রিমা

A 45-second Bengali horror choice story at 2160×3840 / 24 fps. The complete supplied script is retained, with a single selected male narrator. Speech is trimmed only at clip boundaries and sped up 1.16× to fit. The phone shows ২:১৩ and the outside CCTV shows ২:১৯; the twist shows the phone-holder separately from the two camera figures. The choice is held for one second at 43–44 seconds, followed by one second of black. There is no countdown.

Original synthetic ambience and effects include three knocks and a door creak. There is a short silent interval before the twist. The twist narration is mixed more quietly to suggest a hushed delivery; it is not a separately recorded true whisper.

`dui-rima-bangla.srt` at repository root shares the burned-in caption text. Clip boundaries and phrase timing are approximate. Character-sheet and motion-test previews were explicitly waived for this production.

## Reproduce

Use Python 3 with Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg:

```
python dui-rima-production/render.py
python dui-rima-production/verify.py
```

The renderer writes `mix.wav` in this directory, plus the MP4 and SRT in the repository root. The shared HarfBuzz typography, drawing adapters and Bengali font are under `bal-somaj-hq-common` and `bal-somaj-part1-production`.

## Limitations

The 4K output includes vector-drawn characters and lettering, but the generated background images originate at lower resolution and are enlarged. The animation is a 2D procedural cutout rather than hand animation; motion and foot placement are approximate. Original synthesized speech is 24 kHz mono, time-compressed to fit, and has not been reviewed by listening. Pronunciation, subjective pacing, perceived synchronization and sound quality need human review.
