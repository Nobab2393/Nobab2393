# ৩টা ৩ মিনিট — classic stickman approval test

This 9.5-second test is for the requested remake, not the full episode. Tamim wears the established blue scarf; the landlord is brown, the neighbor maroon, the duplicate has the same blue scarf and red eyes, and the mother is voice-only. The test reuses an excerpt of the selected narrator voice and shows a walk-in, a spoken line and a reaction to three knocks. It uses a very low, non-cheerful synthetic drone and effects.

`rig.py` creates jointed line figures and the character sheet; `render.py` produces a native 1080×1920 24 fps MP4. Feet use world-anchored heel/flat/toe contact during the walk. The mouth is driven by voice loudness, not phoneme-level lip sync. The character movement is procedural 2D animation rather than a photorealistic performance. The font is included under its OFL license. Dependencies: Python Pillow, NumPy, FreeType, uharfbuzz and imageio-ffmpeg.

Do not produce the full remake until the user approves the test, unless the user explicitly overrides that step. Keep the existing story, selected voices, blue/brown/maroon identifiers, mother voice-only, red-eyed duplicate, Bengali captions and production notes; the story-specific dark horror mood and final music-free footage override the new general bright/music defaults.
