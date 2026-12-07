# বন্ধ দরজার ওপাশে — high-quality revision

A 58-second, 1080×1920 / 24 fps revision of the existing video. The original remains untouched. Changes include a closer dialogue composition, clearer seated staging and contact shadows, moving doorway shadows, shorter evidence inserts intercut with the characters, exact spoken A/B wording, Bengali countdown numerals, revised sentence-by-sentence Bengali captions, and a higher-quality CRF 14 encode. The same voice and sound mix is retained. Three countdown seconds are followed by a separate one-second decision freeze.

The burned-in Bengali captions and companion `bondho-dorjar-opashe-hq-bangla.srt` share the same cue source in `render.py`. They have been checked against the supplied script; timestamps are approximate phrase boundaries, not phoneme alignment. Generated speech was not independently transcribed or reviewed by listening, so pronunciation and the perceived sync should be reviewed by a Bengali speaker before publication.

## Reproduction

Requires Python 3, Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg. Run:

```
python bondho-dorjar-opashe-hq/render.py
python bondho-dorjar-opashe-hq/verify.py
```

Source voices, hotel plate and rig are in `bondho-dorjar-opashe-production`; hallway and bedroom plates are in `bondho-dorja-production`. Typography and font are shared from earlier production. The renderer writes a temporary `mix.wav` in this directory, plus the HQ MP4 and Bengali SRT at repository root.

## Limitations

This is a stylized 2D cutout production, not fully hand-animated or film-grade acting. The characters use approximate joint motion and amplitude-driven mouth motion, not phoneme lip sync; the evidence photo and documents are still inserts with slight movement. Some source backgrounds are lower resolution and enlarged to the 1080×1920 output. The audio sources are 24 kHz mono, not newly recorded studio masters. The full video is programmatically checked for decoding and timing, but no subjective audio review has been performed.
