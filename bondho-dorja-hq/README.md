# বন্ধ দরজা — high-quality revision

A separate visual polish of the fully clothed, non-intimate Bengali POV choice story. It preserves the earlier 76-second edit, voice performances, music/effects and timing; the original video remains unchanged. Improvements include softer moving shadows, a live door image inside the A/B recording preview, visible seated-wife reactions with amplitude-driven speech mouth, a phone that rises from her sleeved arm, a more detailed and readable certificate, subtle camera movement, a contact shadow, and a higher-internal-resolution final face close-up. The wife is visible in a wide shot before the ending; the first close-up of her face remains at the end.

The 1080 × 1920 / 24 fps composition uses H.264 CRF 16. Background plates originate at 768 × 1376 and are enlarged, so they are not native 1080p detail; selected camera crops are resampled. It remains stylized 2D stickman animation, and mouths are amplitude-driven rather than phoneme-synced. The existing selected voices, recorded speech, original synthesized music and effects are preserved, including the repeated spoken “হা হা হা” approximation of a laugh. No audio or performance was auditioned by a human, so pronunciation, exact word timing and subjective mix remain unverified.

From the repository root with Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed:

```sh
python bondho-dorja-hq/render.py
python bondho-dorja-hq/verify.py
```

This revision references the WAVs and background images in `bondho-dorja-production`, plus `bal-somaj-hq-common` helpers and font. The verifier checks subtitle coverage for speech-active frames, 24-frame certificate and choice holds, identical first/last source frames, the silence cues, three countdown bursts, the decoded audio against the original and full decode. These are technical checks, not a substitute for listening or artistic review. `mix.wav` and review files are temporary.
