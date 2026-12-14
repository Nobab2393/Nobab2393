# Avengers: Doomsday — Dhaka

Regenerated Bangla cinematic stickman trailer.

- Full: `dhaka-doomsday-1080x1920.mp4` — 49 seconds, 1080×1920, 24 fps.
- Five-second scene-one test: `dhaka-doomsday-5s-test.mp4`.
- Exact Bangla captions: `dhaka-doomsday-bangla.srt`.
- Character colours/outfits and background list: `dhaka-doomsday-45/production-list.md`.

The current cut uses the user-selected Bangla narrator `voice-62` and separate Doom voice `voice-63`. It is an original dark-heroic score, not a licensed Avengers-theme recording. The 49-second runtime is an extended cut; it is not an exact 45-second render.

## Regenerate locally

```bash
python -m venv .venv
.venv/bin/pip install Pillow numpy imageio-ffmpeg freetype-py uharfbuzz
.venv/bin/python dhaka-doomsday-45/audio.py
.venv/bin/python dhaka-doomsday-45/make_sheet.py
.venv/bin/python dhaka-doomsday-45/render.py
.venv/bin/python dhaka-doomsday-45/verify.py
```

Mechanical QC verifies full decode, 1,176 video frames, dialogue-caption coverage, exact silence and audio peak. Bangla pronunciation, acting and subjective mix balance require a listening review.
