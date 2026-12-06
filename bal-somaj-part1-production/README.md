# বাল সমাজ ২০০৯ — Part 1

A two-minute adult-comedy episode in Bengali using the approved dressed-stickman designs. The script was lightly compressed to meet the requested runtime. It preserves the three reveals, strong language and cliffhanger. The planned 7:30 projection is explained as delayed to 7:45; the end card says Part 2 is coming soon, without scheduling publication.

## Production notes

- MP4: `../bal-somaj-2009-part1-1080x1920.mp4`, 120 seconds, 24 fps, H.264/AAC. The 540×960 compositing canvas is upscaled to 1080×1920. The two AI-generated illustrated backgrounds are also resized; these are not native-detail 1080p frames.
- Rigged dressed figures with jointed limbs, blinking, speaking mouths, gestures and simple animated walk cycles. Tanvir is also the narrator, using the same voice. Separate voices were selected for Masud, Roni, Jabbar and Sakib. Riya and Nantu do not have spoken dialogue in this episode.
- Mouth states use short-window amplitude, not phoneme alignment. Subtitles are hand-timed against speech clips; the verification script checks energy-threshold coverage, not word-level synchronization. The audio has not been auditioned by the creator. Suggested half-second comedic pauses were not individually verified after every swear word.
- `dressing-room.png` and `wedding-hall.png` are AI-generated backgrounds. The camcorder look, animated characters, subtitles, effects and synthetic underscore are composited in `render.py`. The music drops out at the projection; the glass-break effect and Jabbar's voice remain.
- The character sheet is the approved motion-test sheet; Masud's waistcoat is adjusted to show his belly more clearly in the final animation.
- Dependencies: Python 3, Pillow, NumPy, freetype-py, uharfbuzz, imageio-ffmpeg; the font is Hind Siliguri, license in `FONT-LICENSE.txt`. The `mix.wav` file is a disposable render intermediate.
