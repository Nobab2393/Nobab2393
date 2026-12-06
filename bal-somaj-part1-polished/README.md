# বাল সমাজ ২০০৯ — Part 1 polished revision

This revision retains the two-minute edit, story, dressed-stickman designs, uncensored Bangla and 7:45 delay explanation. The original source, other voice clips, background plates and font are in `../bal-somaj-part1-production/`; the five new WAVs here use the same selected Roni and Sakib voices, split into shorter phrases so the comic rests can be controlled.

## Corrections and polish

- Added the missing four-friend reaction, a visible red-thread drive in Nantu's hand, a phone switch to flight mode, the projected school footage in the hall, a microphone attached to Jabbar's hand, foreground wedding guests blocking Tanvir, and the groom sitting down.
- Improved expressions, sweat, small head/arm movement, running staging, school headbands and flashback legibility; fixed opaque scan lines and overly dark shadow compositing.
- Retimed intro captions and labels; other captions cover voice-active frames according to a source-level energy check. This is not a word-alignment test.
- Five half-second rests are zeroed in the pre-encode mix at 1.60–2.10, 39.12–39.62, 53.73–54.23, 73.60–74.10 and 98.77–99.27 seconds, corresponding to the hook, Tanvir's insult, Roni's two insults, and the school-video exclamation. AAC decoding may leave negligible codec residue. The pauses are based on waveform silence boundaries rather than listening or phoneme alignment.
- The 540×960 compositing canvas is upscaled to 1080×1920 at 24 fps. The backgrounds are resized AI-generated plates, not native-detail 1080p. Mouth movement is amplitude-driven, not phoneme-accurate. The audio has not been auditioned by the creator.

Run `render.py` from this directory or the repository root. Dependencies: Pillow, NumPy, freetype-py, uharfbuzz, imageio-ffmpeg. `mix.wav` is a disposable intermediate. The episode is `../bal-somaj-2009-part1-polished-1080x1920.mp4`.
