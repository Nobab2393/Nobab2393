# Locked room — style-kit sample

A 45-second original Bengali mystery, rendered at 24 fps and delivered as 1080×1920. Five Bengali narration clips, stylized English HUD and a low synthetic suspense tone accompany a procedural character. The question is deliberately unanswered.

## Render

Install Python packages `pillow numpy freetype-py uharfbuzz imageio-ffmpeg`, then run `python render.py`. The bundled Noto Sans Bengali font is under the SIL Open Font License (see fonts/OFL.txt). DejaVu Sans and DejaVu Sans Mono are expected at `/usr/share/fonts/truetype/dejavu/`. Narration clips are included. Exact encoded bytes may vary by library/encoder version.

## QA and limitations

- FFmpeg decoded all 1,080 frames, 45 seconds, 1080×1920 at 24 fps.
- Raw first and last frames are equal by renderer assertion; decoded H.264 frames are not pixel-identical (mean absolute RGB difference 0.46/255). The cut from the preceding countdown frame to the repeated opening is abrupt, and audio continuity was not verified: this is not a seamless loop.
- This is a limited procedural 2D test, not full-body performance animation or Blender-quality animation. It has periodic head/body motion, a moving arm and blinks; no phoneme lip sync or story-timed acting. Its framing is largely fixed.
- Rendered at 540×960 and upscaled; subtitles are short thematic summaries, not verbatim or word-synchronized narration. Gold is used for the full caption, not a highlighted word. The ambience is a simple tone, not a complete sound design.
- This is an independent adaptation, not the supplied multi-module kit running unmodified. Future projects should use the user's ANY-VIDEO STYLE KIT as creative direction, with technical feasibility and deviations checked and reported per project.
