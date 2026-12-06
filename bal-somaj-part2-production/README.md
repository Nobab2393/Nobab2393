# বাল সমাজ ২০০৯ — Part 2, raw edit

A 112-second uncensored Bengali wedding-comedy episode. The user chose the raw edit only, the returning dressed-stickman designs and voices from Part 1, a new Nantu voice (`voice-39`), light cuts for the two-minute target, original retro-style music, half-second comedy rests, and a flexible “coming soon” end card. The character sheet was shown; the user explicitly chose to skip the motion-test approval for this episode.

## Adaptation and limitations

- Some dialogue is shortened, including Jabbar's speech and Masud's second line. The exact requested narrator passage was declined by speech generation, so it is replaced with a short existing Part 1 recording by the same Tanvir/narrator voice; the irony is also conveyed visually. No new recording of that original passage is claimed.
- The hook has a full second of zero-level pre-encode silence after Jabbar's line. Comedy rests are inserted using measured low-energy waveform boundaries; **they are not verified by listening or phoneme alignment**, so exact placement after every individual swear cannot be guaranteed. The creator has not auditioned the audio. AAC can introduce negligible boundary residue.
- Three closing flashbacks are each exactly 12 frames (0.5 seconds at 24 fps). The bathroom dance is fully clothed. The final father-and-daughter smile holds on identical frames for a second.
- Speaking mouths follow amplitude, not phonemes. Captions are hand-timed; `verify.py` checks threshold coverage, timing and decoded silence, not individual words or performance quality.
- The soundtrack is a generated instrumental, not a recognizable existing song. The dress-room/hall art and character designs are reused from Part 1; `switch-room.png` and `dj-booth.png` are new AI-generated background plates. Visuals are composited at 540×960 and upscaled to 1080×1920.

## Rebuilding

`render.py` depends on the adjacent `bal-somaj-part1-polished` and `bal-somaj-part1-production` source, the listed WAV files and new plates. Python dependencies: Pillow, NumPy, freetype-py, uharfbuzz, imageio-ffmpeg. The MP4 is `../bal-somaj-2009-part2-raw-1080x1920.mp4`. `mix.wav` and review images are temporary.
