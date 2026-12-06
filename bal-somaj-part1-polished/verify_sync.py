"""Check speech-energy subtitle coverage and encoded audio's comic rests.

These are technical checks, not phoneme alignment or a substitute for listening.
"""
import subprocess
from pathlib import Path
import numpy as np
import imageio_ffmpeg
import render

missing = []
active = 0
for name, start in render.START.items():
    frames = round(len(render.VO[name]) / render.SR * render.FPS)
    for i in range(frames):
        t = start + i / render.FPS
        if render.energ(name, t) > .03:
            active += 1
            if not any(a <= t < b for a, b, _, _ in render.SUB):
                missing.append((name, round(t, 3)))
print(f"Voice-active frames: {active}; without subtitle: {len(missing)}")
if missing:
    print(missing[:30])
    raise SystemExit(1)

movie = Path(__file__).resolve().parent.parent / 'bal-somaj-2009-part1-polished-1080x1920.mp4'
if not movie.exists():
    print('Movie not found; skipping encoded-audio checks.')
else:
    result = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-i', str(movie),
                             '-vn', '-ac', '1', '-ar', str(render.SR), '-f', 's16le', 'pipe:1'],
                            stdout=subprocess.PIPE, check=True)
    audio = np.frombuffer(result.stdout, dtype='<i2').astype('int32')
    for start, end in [(1.60, 2.10), (39.12, 39.62), (53.73, 54.23),
                       (73.60, 74.10), (98.77, 99.27)]:
        # Avoid boundary ringing from the lossy AAC codec.
        chunk = audio[round((start + .04) * render.SR):round((end - .04) * render.SR)]
        peak = int(np.abs(chunk).max())
        print(f'{start:.2f}–{end:.2f}s inner decoded peak: {peak}/32768')
        assert peak <= 8, 'Unexpected sound in comic rest'
print('Checks passed. They do not verify word/phoneme sync or replace listening.')
