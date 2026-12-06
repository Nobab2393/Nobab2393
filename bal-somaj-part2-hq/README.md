# বাল সমাজ ২০০৯ — Part 2, high-quality raw edition

A separate revision of the latest polished uncensored Part 2. Story, speech, music, effects and timings are retained; the earlier edits remain unchanged. The dressed-stickman rig and HarfBuzz-shaped Bengali captions are drawn on a 1080 × 1920 composition, with stronger white captions, eased two-arm gestures and head nods, a restrained close-up push-in and H.264 CRF 17. It runs at 24 fps for 116.5 seconds.

The AI-generated background plates are enlarged from lower-resolution source images, and close-up crops are resampled. Motion is stylized 2D and gait is approximate, not realistic or 3D; mouth animation uses volume rather than phoneme alignment. The same 24 kHz mono speech mix is re-encoded to 48 kHz / 192 kbps AAC with 1 dB gain; resampling does not add source detail. The audio was not auditioned, and exact word timing, pronunciation and swear-pause boundaries remain unverified by listening.

From the repository root, with Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed:

```sh
python bal-somaj-part2-hq/render.py
python bal-somaj-part2-hq/verify.py
```

This source references `bal-somaj-hq-common`, Part 1 and Part 2 production assets and the seven replacement speech clips in `bal-somaj-part2-polished`. The verifier checks speech-active caption coverage, representative movement frames, the flashback/freeze timings, specified decoded rests, peak level, source-mix correlation and full decode. It cannot judge audio by listening or validate exact word timing. Temporary mix and review files are not committed.
