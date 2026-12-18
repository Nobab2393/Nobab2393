# Approximate mouth-animation revision

The full 1:44.29 cut retains the illustrated scene backgrounds. Three quoted-dialogue passages have larger character shots and simple voice-energy-gated mouth shapes: Niloy around 10.7–15.4 seconds, Farhan around 21.8–26.9 seconds, and Tania around 74.7–76.3 seconds. The other narration remains voiceover, using the user's chosen single narrator voice. The existing approximate Bengali SRT remains applicable.

These time ranges were estimated from the existing proportional captions, not verified by forced alignment or a listening pass. They may include narrator words or miss parts of the quotes. Mouth shapes are two generic open shapes gated by audio amplitude, **not phoneme-matched or proper word-level lip sync**, and there is no new jointed or expressive performance. Other limitations in README.md remain; no seamless loop is claimed.

FFmpeg decoded all 2,503 frames successfully. Decoded audio SHA-256 is identical to the prior cut. Run `python render-mouth-revision.py` with the dependencies and shared assets described in README.md to regenerate; output can differ across encoder versions.
