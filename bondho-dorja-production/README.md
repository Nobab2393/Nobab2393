# বন্ধ দরজা — choice-story production

A fully clothed, non-intimate Bengali suspense story in a first-person husband POV. The user waived the character-sheet/motion-test approval for this project and chose to retain all dialogue at a flexible runtime. The 76-second story includes the blue-black closed door and yellow light, shoes and wheel-track clue, repeated muffled laugh clip, A/B split screen and three beeps, 24-frame choice freeze, seated wife and suited man, one-second certificate, the literal phone contact reveal, two-second narrator pause, final first view of the wife's face and loop back to the opening.

The selected narration, wife and lawyer voices are generated Bengali speech. The laugh is a short **spoken “হা হা হা” approximation**, replayed identically and filtered to sound behind a door, not a recorded natural laugh. The whisper is the lawyer's filtered voice. There is a 1.5-second zeroed silence before the wife begins speaking, another exactly 1.5 seconds before “আজ কেন এলে?”, and a two-second zeroed silence between the narrator's closing phrases. Music and heartbeat are original synthesized sounds and stop at the door reveal.

Frames are composed at 1080 × 1920 / 24 fps. The background plates were AI generated at 768 × 1376 and resized, and close-up character art is enlarged; they do not contain native full-HD detail. Stickman acting is stylized 2D; the POV removes the need for a full-body walk, the visible lawyer's mouth is amplitude-driven rather than phoneme-synced, and the wife's face is deliberately concealed until the ending. Captions and dialogue cuts are hand-timed. The audio and speech pronunciation were not auditioned, so subjective delivery and exact word timing remain unverified.

From the repository root with Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed:

```sh
python bondho-dorja-production/render.py
python bondho-dorja-production/verify.py
```

The verifier checks speech-energy caption coverage, 24-frame freezes, equal opening/last source frames, decoded inner silence, countdown beeps, audio peak and full decode. These are technical checks, not an artistic review or a substitute for listening. `mix.wav` and review images are transient; code reuses the committed `bal-somaj-hq-common` helpers and font.
