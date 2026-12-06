# বাল সমাজ ২০০৯ — Part 1 beep edit

A separate 120-second vertical, censored edit of the polished episode for Facebook and YouTube. The polished original is unchanged. Swear words in the dialogue and the potentially profane first word of the group name are censored; corresponding burned-in subtitles say “বিপ”. The other story elements and the 7:45 delay remain unchanged.

`render_beep.py` imports the existing polished animation and replaces the complete audio mix over six timed intervals with a 1 kHz tone; it does not merely overlay a beep on the original voice. To avoid guessing cuts within words, it reconstructs the group-name line, Roni's second insult and Sakib's middle phrase using the same selected voices and the clean clips in this directory. Group-name fragments are slightly time-compressed to fit the original scene. Source waveforms were used to select the censor boundaries; the result has not been auditioned by the creator and a human playback review is recommended before posting.

The video is 1080×1920 H.264/AAC at 24 fps, upscaled from the 540×960 composite. It uses the same AI-generated background plates and amplitude-based mouth animation as the polished version. Censoring does not guarantee that a platform will accept or monetize the video.

Run `render_beep.py` from the repo root; it requires the source assets and renderer in the adjacent `bal-somaj-part1-polished` and `bal-somaj-part1-production` folders, along with Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg. `mix-beep.wav` is a disposable render intermediate.
