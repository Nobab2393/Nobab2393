# ৫০ লাখের ফাঁদ

A 64-second, vertical 2160×3840 / 24 fps Bengali crime-suspense choice story. The user selected the shorter voiceover-only script, chose complete natural delivery over exactly 45 seconds, reused the previous male narrator, and explicitly waived the character sheet and motion test. The ৫ লাখ operation cost and DB role remain visible from the longer scene script, although they are not in the selected voiceover.

The choice is presented after the reveal. A five-second decision window runs from 57–62 seconds; the last three seconds have beeps, and the last second is a one-second decision freeze. A black card with both choices follows. The separately supplied pinned comment is a suggestion, not something posted or pinned by this production.

The burned-in Bengali captions and root-level `panchash-lakh-bangla.srt` use the same cue source. Speech clips were kept at their natural generated rate. Audio includes a synthesized low suspense bed, heartbeat, impact, ticking, breath-like noise, siren, knocks, radio noise, ringtone and countdown tones.

## Reproduction

Requires Python 3, Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg:

```
python panchash-lakh-production/render.py
python panchash-lakh-production/verify.py
```

The script writes a temporary `mix.wav` here plus the MP4 and SRT at repository root. It uses the shared Bengali font and drawing helpers from earlier productions.

The 1920×1080 landscape version is made with `python panchash-lakh-production/landscape.py` and verified with `python panchash-lakh-production/landscape.py --verify`. The complete vertical picture is centered and uncropped with a dark, blurred version filling the sides; audio is copied without re-encoding.

## Limitations

The 4K output uses vector-rendered text and 2D characters, while the source background plates are lower resolution and enlarged. This is procedural cutout animation with approximate acting and foot placement, not hand animation. Narration sources are synthesized 24 kHz mono speech. Audio, pronunciation, phrase timing and pacing have not been reviewed by listening; a fluent human review is recommended before publishing.
