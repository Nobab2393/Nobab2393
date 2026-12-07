# শেষ বিকাশ

A 45-second, vertical 1080×1920 / 24 fps Bengali suspense choice story. A separately selected male narrator, male Nabil and feminine daughter voice are used. All lines supplied for the video are kept; the clips are time-compressed 1.32× after trimming low-level leading and trailing audio to fit the user's requested duration. In narration the emergency number is spoken digit by digit as “নয় নয় নয়,” while the captions and screen display `999`.

The blackout setup leaves a short score-free interval with three knocks. The opening and ending use the same phone notification and CCTV image; the notification effect is repeated at 43 seconds. The choice has a one-second freeze at 42–43 seconds before the looping image. The user waived character-sheet and motion-test previews.

## Reproduction

With Python 3, Pillow, NumPy, freetype-py, uharfbuzz and imageio-ffmpeg installed:

```
python shesh-bikash-production/render.py
python shesh-bikash-production/verify.py
```

The renderer makes a temporary `mix.wav` in this directory and writes the MP4 and Bengali SRT at repository root. Captions and the SRT share source text and approximate phrase timings.

## Limitations

The backgrounds are lower-resolution generated images enlarged to the 1080×1920 frame. Characters are stylized 2D procedural cutouts; movements, stepping and amplitude-driven mouth motion are approximate. Nabil's offscreen voice is filtered for the door, while the daughter line uses the selected feminine voice and is not guaranteed to sound like a child whisper. The generated 24 kHz speech is sped up for the requested 45-second duration. Pronunciation, intelligibility at speed, subjective loop smoothness and the audio mix have not been reviewed by listening.
