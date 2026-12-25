# Student iPhone fundraising film

Full five-beat extraction: 30.00 seconds, vertical 1080×1920, H.264/AAC, 60 fps. The source animation is sampled at 24 fps and repeated to 60 fps; background art is drawn at 540×960 and upscaled. The supplied bKash QR is composited at full resolution, and a final encoded frame was decoded and matched against the uploaded QR payload. This does not independently verify the recipient or whether a payment will succeed. Test the final video on a phone before posting.

The script, captions and narration refer to bKash only, per the user's instruction. The user confirmed they will supply the pinned comment and operate the promised leaderboard; this film does not create either. Full narration is retained at the strict 30-second duration, with segment-dependent speed-ups, approximately 1.49×–2.57×. This makes the opening particularly fast. Subtitles and text-derived character mouth shapes are approximate relative to recorded voice, not phoneme-aligned. Coded music and sound effects are synthesized approximations. The QR intentionally covers part of the character to make it large enough to scan.

## Reproduction
Requires Node, `tsx`, `@napi-rs/canvas`, Python, numpy, scipy and imageio-ffmpeg. Provide `../deadly-puzzle-extract/public/NotoSansBengali.ttf` and `../goat-story/src/fonts/NotoEmoji.ttf`; create `work/`, run `python prep.py`, then `FFMPEG=$(python -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())') npx tsx render.ts`, and `python mix.py`.

## 1.25× voice revision
`student-iphone-voice-125x-1080x1920-60fps.mp4` retains the full script and uses 1.25× for every narration segment. Runtime is 44.10 seconds; scene timings and effects are extended accordingly. A frame from the revised export was decoded and its QR payload matched the uploaded image. Subtitle and mouth timing remain approximate. To reproduce, run `python prep-125.py`, set `FFMPEG` as above and run `npx tsx render-125.ts`, then run `python mix-125.py`.
