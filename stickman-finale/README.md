# ফোনটা বাজলো… ওরই পকেটে! — finale

Full-length narrated limited-animation adaptation. User chose to retain the script over a strict 45 seconds and approved proceeding after the revised test. Duration 1:44.29, vertical 1080×1920, 24 fps, 2,503 frames. The narration adds a short line from the creator notes explaining the guard's flight and the watch/hand clue.

## What this is — and is not

- Simple black procedural stick figures with different hair, blinking, slight body/arm motion and slow push-ins against AI-generated background plates. This is not production-quality character acting, a planted walk cycle, full-body action, detailed hand animation or lip sync. Some specific script actions (including the attack, chain locking, photo taking and police removal) are narrated rather than literally animated. The figures do not convincingly sit, and the compositing is not a consistently unified hand-painted style.
- Narration is one speaker as requested. Captions follow the narration text, but cue times are estimated from character counts, not word-aligned or independently checked by listening. Sound is a synthetic drone and vibration, not a complete effects mix.
- Rendered at 540×960 and upscaled to delivery resolution. The uncompressed render and encoded output are not verified to have identical first/last frames or seamless audio. The ending briefly returns to the call setup; it does not reproduce the Part 1 opening frame or form a seamless series loop.
- Keeping the full narration makes the twist later than the requested 28 seconds. The guard's flight and the identity of the hand are spoken from the creator notes; they are not visually reconstructed in detail. These are fiction reveals, not real-world accusations.

## Reproduce

Run `python render.py` with Python packages pillow, numpy, freetype-py, uharfbuzz and imageio-ffmpeg. Bengali shaping and the Noto Sans Bengali font are in `../cel-style-sample/` (license there); the script also needs system DejaVu Sans Bold. The source narration clips and AI-generated plates are included. Encoder or library differences can change output. The script regenerates the SRT and thumbnail.

## QA

FFmpeg successfully decoded the complete 2,503-frame output. Automated decode does not verify visual acting, caption alignment, narrative continuity, or loop quality.
