# Cel-shaded boy motion sample

A 10-second, 24 fps 9:16 animation test. The boy uses separately drawn upper and lower limbs, hands and shoes, with a head/face/cap layer, a torso layer, three eye states and three mouth states. The procedural walk keeps feet planted between lifted steps; the ball and character are independently animated. A two-dimensional head-turn approximation uses gaze, head shifting, narrowing and rotation. Mouth states follow 100 ms voice-loudness windows, not phoneme-level lip sync.

`rig.py` is the character rig; `rig_sheet.py` generates the rig sheet; `render.py` generates the MP4 from the selected `voice.wav` and Hind Siliguri font. The font is distributed with its OFL license. The render uses Python packages Pillow, numpy, aggdraw, imageio-ffmpeg, freetype-py and uharfbuzz, plus DejaVu Sans system fonts for the sheet. The speech and voice selection are not recreated by the scripts.

The 1080×1920 output includes fixed-camera crops enlarged from the original 1080×1920 drawn canvas; this is not additional native image detail. The room is a backdrop, not a zoom substitute for character animation. Ball impacts are synthesized; there is no music.
