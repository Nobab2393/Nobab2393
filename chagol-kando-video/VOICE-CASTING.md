# CHAGOL KANDO — production record

## Approved choices

- Extract the complete seven-scene MAIN film, not the separate movement test.
- Use natural Bangla narration/dialogue and retime/remap the scenes to measured audio.
- Deliver a 1080×1920, 60 fps H.264/AAC MP4, matching Bangla SRT, complete offline source, and QC report.
- Character mouth animation is limited to Ifat’s dialogue window and Matiur’s dialogue window. Narration does not drive character lip sync.

## Voice casting

Selected by the user from fresh auditions on 2026-12-24:

- Narrator: `voice-73`
- Ifat: `voice-74`
- Matiur: `voice-75`

On 2026-12-25 the user requested a complete VO remake. All seven narration clips and both dialogue clips were regenerated with the same selected voices and saved under `voice-remade/`; the earlier recordings remain under `voice-raw/`. The new natural-speed takes were silence-trimmed and the film was retimed to them.

All nine voice clips are used at 1.0× natural speed. Leading/trailing dead air was trimmed without time-compressing the speech. The minimum gap between voice clips is 0.333333 seconds; there are no overlaps.

For the revised 60 fps master, every voice clip receives 24 dB adaptive FFT denoising and a gentle clarity chain: 70 Hz high-pass, 15 kHz low-pass, −2 dB at 250 Hz to reduce mud, +3 dB at 3.2 kHz for consonant presence, and light 2:1 compression. The opening narration also retains its +1.2 dB base lift.

For the **first 34 seconds of VO**, scene 1 and the first 19 seconds of scene 2 receive an additional −1 dB at 250 Hz, +2 dB at 3.2 kHz, and +2.3 dB gain. Scene 2 then crossfades back to the standard chain over 0.5 seconds, ending at 34.5 seconds. Voices, wording, natural speech speed, and timing are unchanged.

## Source and visual assets

The original one-file application is preserved under `original-source/` and organized into `src/` without replacing the earlier Beiman Bondhu or Morgue productions. The user-supplied `market-background.jpg` is used by the renderer. The source’s drawn fallback remains available if the image cannot load.

## Retimed dialogue windows

- Ifat, scene 2: **40.291667–43.375 seconds**
- Matiur, scene 4: **98.125–99.875 seconds**

The original authored 16–20 second and 51–54 second windows were remapped along with their scenes. Only these two windows enable character mouth animation.

## Press-conference motion adaptation

The natural-speed retime holds the press-conference scene longer than the original 120-second timeline. A subtle media-camera drift and gentle lighting shimmer keep the held denial pose visibly alive. The original slow push-in, character poses, script, and caption styling remain intact.
