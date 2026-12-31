# Doctor and forgetful patient render

Rendered from the source files supplied in the conversation. The episode is 70.1 seconds, 1080×1920, 24 fps, matching the supplied Player's export dimensions and frame rate. Bengali dialogue/subtitles are rendered from the source episode. Audio uses a local formant-synth approximation driven by the source lip-viseme tracks, plus the project's authored SFX cue timings and music motif; it is synthetic rather than natural TTS.

## Rebuild

From `code-video/`:

```sh
node_modules/.bin/tsx doctor-patient-render/dump-audio.ts
python doctor-patient-render/make_audio.py
node_modules/.bin/tsx doctor-patient-render/render-frames.mjs
```

The renderer streams frames and `soundtrack.wav` into FFmpeg, producing a muxed MP4 in `deadly-puzzle/rig-ready/doctor-and-forgetful-patient-1080x1920-24fps.tmp.mp4`. For a smaller delivery encode, re-encode with `libx264 -preset medium -crf 20` and copy the AAC audio. Font used for captions: Hind Siliguri.
