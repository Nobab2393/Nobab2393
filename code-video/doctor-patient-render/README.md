# Doctor and forgetful patient render

Rendered from the source files supplied in the conversation. The episode is 70.1 seconds, 1080×1920, 24 fps, matching the supplied Player's export dimensions and frame rate. Bengali dialogue/subtitles are rendered from the source episode. All 37 lines use the selected natural Bengali performances: voice-35 for the doctor and voice-36 for the patient. Every VO clip is played at exactly 1.35×. Dialogue cue, caption, and lip-sync timings are retimed to match the clip starts/ends, while the overall episode remains 70.1 seconds. The soundtrack retains the project's music motif and authored SFX cues.

## Rebuild

From `code-video/`:

```sh
python doctor-patient-render/prepare_vo.py
node_modules/.bin/tsx doctor-patient-render/dump-audio.ts
python doctor-patient-render/make_audio.py
node_modules/.bin/tsx doctor-patient-render/render-frames.mjs
```

The renderer streams frames and `soundtrack.wav` into FFmpeg, producing a muxed MP4 in `deadly-puzzle/rig-ready/doctor-and-forgetful-patient-1080x1920-24fps.tmp.mp4`. For a smaller delivery encode, re-encode with `libx264 -preset medium -crf 20` and copy the AAC audio. Font used for captions: Hind Siliguri.
