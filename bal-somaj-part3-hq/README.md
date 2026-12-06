# বাল সমাজ ২০০৯ — Part 3 finale, high-quality raw edition

This is a separate 1080 × 1920 / 24 fps revision of the polished Part 3 finale. The 2D dressed character rigs and HarfBuzz-shaped Bengali captions are drawn directly on the 1080 × 1920 composition, rather than enlarging the whole 540 × 960 frame. Captions have a thicker white face, dark outline, high-contrast backing, and a speaker-colour accent. Dialogue close-ups have restrained eased push-ins; the existing articulated gestures and dance are retained. H.264 uses CRF 17 rather than 19.

Not every element is native-resolution detail: the wedding background is enlarged from its original 768 × 1376 source, the intentionally retro projected footage uses the archived lower-resolution renderer, and close-up crops are resampled. Motion is stylized 2D, not a realistic/3D production; gait remains approximate and the mouth is amplitude-driven, not phoneme-synced.

The same source speech and original synthesized music/effects are used, with 1 dB of gain and 192 kbps AAC at 48 kHz; the speech recordings themselves are 24 kHz mono, so resampling does not create new detail. There was no human audio audition. Swear rests, delivery, pronunciation, and caption word boundaries remain hand-timed and unverified by listening.

Re-render and test from the repository root, with Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed:

```sh
python bal-somaj-part3-hq/render.py
python bal-somaj-part3-hq/verify.py
```

The verifier checks caption coverage for voice-active frames, identical hold frames in the composition, representative changing frames, decoded silence, decoded sample peak, source-mix waveform correlation, resolution/fps and full decode. It does not assess subjective quality, exact swear boundaries, word/phoneme alignment, or the audio by listening. All assets are referenced from earlier committed project directories; `mix.wav` and review imagery are generated temporary files.
