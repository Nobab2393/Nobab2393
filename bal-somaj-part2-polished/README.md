# বাল সমাজ ২০০৯ — Part 2 polished raw edit

A 116.5-second raw Bengali comedy episode. It retains the previous character designs, selected voices and lightly shortened dialogue. The 112-second Part 2 raw cut remains unchanged.

## Corrections and polish

- Restores the full requested narrator passage. It was previously omitted after a TTS decline; the same Tanvir/narrator voice was successfully recorded in shorter phrases. The extra time allows the line to play without cutting other scenes.
- Re-records Tanvir's final insult and surrounding phrases separately, allowing a definite 0.5-second zero-level rest after the isolated word. A similar rest is built into the restored narration after its insult. Other swear-rest locations remain waveform-based estimates; they have not been checked by ear or phoneme alignment.
- Retimes narration captions and supporting projection visuals; improves the switch-room running travel to match the stance speed, and keeps the characters moving through the extended reaction shot.
- Retains the 1-second hook silence, three 12-frame flashbacks, the smile freeze, original synthesized retro instrumental, raw swearing and flexible Part 3 teaser.
- Mouths are amplitude-driven, not phoneme-accurate; the subtitle check verifies voice-energy coverage, not individual words. The creator has not auditioned the audio.
- The composition is rendered at 540×960 then upscaled to 1080×1920 at 24 fps. Background plates are AI-generated and resized; output is not native-detail 1080p.

## Rebuilding

This revision references the previous `bal-somaj-part2-production`, `bal-somaj-part1-production`, and `bal-somaj-part1-polished` sources and assets plus the seven new WAV files here. Dependencies: Pillow, NumPy, freetype-py, uharfbuzz, imageio-ffmpeg. `mix.wav` and review images are disposable. The MP4 is `../bal-somaj-2009-part2-polished-raw-1080x1920.mp4`.
