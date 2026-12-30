# Part 3 — full-length limited cel-shaded cut

The user chose the full script over a strict 45-second duration, the redesigned characters, one narrator and explicitly asked to proceed with limited cutout animation. The output is 1:44.29 (2,503 frames, 24 fps), encoded at 1080×1920 from 540×960 source frames. It reuses the narration and approximate SRT of `../../stickman-finale/`, including a short additional line from the creator notes about the guard's flight and the watch.

## Important limitations

- This is a limited cutout edit, not the fully animated acting requested in the original master prompt. Characters have subtle whole-cutout bob/sway and approximate overlaid blinks, but no jointed body/hand acting, story-timed gestures, meaningful expression changes, or phoneme-synced lip movements. Static illustrated close-up inserts are also used. Some major actions (attack, locking the chain, taking the photo, and police taking characters away) are narrated rather than actually animated.
- The generated phone insert depicts Farhan and Rafi separately but is still art apart from simple vibration marks. The watch insert is a symbolic prop shot, not a verified match to the Part 1 picture. The independently generated artwork can drift from the reference designs.
- The Bengali captions use the recorded text, with approximate character-count timing, not independently verified word/phoneme alignment; key words are not yellow. Sound is a low synthetic drone and vibration, not a complete effects mix.
- This cut is longer than 45 seconds and the twist is not at 28 seconds. Its final phone image is not the original Part 1 first frame. An exact audiovisual loop is not achieved or claimed.
- Some residual cutout edges and ground shadows can remain. The flat-shaded generated images are a close stylistic approximation, not guaranteed consistent layer-by-layer cel shading.

## Reproduce

From any directory, run `python metro-finale-cel/full/render.py`; dependencies: pillow, numpy, freetype-py, uharfbuzz, imageio-ffmpeg. It reads the character artwork from `../characters/`, narration clips and SRT from `../../stickman-finale/`, and Bengali shaping/font from `../../cel-style-sample/` (font license there). Rendered result may vary with library versions. All required source illustrations and audio are tracked elsewhere in this repository.

## QA

FFmpeg decoded all 2,503 frames and the audio stream without error. The opening and a mid-film frame were visually inspected. Automated decoding does not verify lip sync, story-beat animation, expression quality, caption timing or seamless looping.
