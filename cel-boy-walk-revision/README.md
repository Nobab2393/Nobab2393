# Revised cel-boy walking test

Ten seconds at 24 fps, 1080×1920, with a fixed camera and the same cel-shaded room, character colors and Bengali voice line as the previous sample. The ball has been removed to focus on the revised walking, stop and wave.

The procedural walk uses a constant-speed body path until its final stop and a 1.6-second cycle with alternating contacts at 0.8-second intervals. Each foot follows heel-contact, flat-support, toe-pivot and airborne-swing phases. The contact point is held fixed in world coordinates during support. The rig approximates opposite hip and shoulder rotations with 2D pivot shifts; the head turn is a blend between a newly drawn side profile and the established front face, rather than a true 3D rotation. This is stylized 2D motion, not a claim of anatomically exact biomechanics. Mouth shape is driven by amplitude, not phoneme-level synchronization.

`walk.py` and `rig_sheet.py` depend on the `cel-boy-motion-sample` directory in this repository, including its rig, room, voice and Hind Siliguri font. Python dependencies are Pillow, aggdraw, numpy, imageio-ffmpeg, freetype-py and uharfbuzz; the rig sheet uses DejaVu Sans system fonts. `walk.py` outputs the MP4 at the repository root.
