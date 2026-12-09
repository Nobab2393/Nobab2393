# মৃত বাবা ফোন করলে? — classic-stickman motion test

This folder contains a character sheet and a 9.5-second **motion test**, not a finished replacement video. The user asked to change the existing figures to classic thin-limbed stick figures and improve body movement and gestures. The approved 90-second expanded-script video (`mrito-baba-v2-1080x1920.mp4`) and its subtitles are unchanged. Await explicit character/motion-test approval before rendering a full revision.

The new rig uses white faces and black bodies with visible black clothing and subtle seam outlines, as requested. Black normal eyes become pale glowing pupils only during horror beats. Figures have articulated arms, elbows, knees, feet, head/torso lean, expressive poses, a raised phone and reaching hand, a kneeling pose and tears. In this test Rafi cautiously steps, raises his phone, reaches and recoils; the father falls in a short river-memory shot. The procedural walk uses an analytically stationary stance foot during constant-speed motion (measured zero drift within the tested stance), but it is a stylized approximation and not a guarantee of hand-animated or physically perfect motion. The sequence is a motion demonstration rather than a literal replacement of the final scene order.

The test reuses the first 9.5 seconds of the existing final video's narrator and audio mix, as well as its background plates and caption cues. No new voice performance or music was created. It has been technically decoded but has not been reviewed by listening. Output is 1080×1920 / 24 fps. Background plates are enlarged, and the animation is procedural 2D rather than phoneme-accurate lip sync.

With Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed, from the repo root:

```
python mrito-baba-classic/rig.py
python mrito-baba-classic/motion_test.py
```

The test renderer references `mrito-baba-v2`, `dead-father-story`, `bal-somaj-hq-common`, and the existing final MP4. Upon approval, preserve the existing script, narrator, 90-second length, pre-30-second twist, choice screen and final freeze in a separate new output.
