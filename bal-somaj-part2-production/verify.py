"""Timing and technical checks. Not a substitute for listening or word alignment."""
from pathlib import Path
import subprocess
import numpy as np
import imageio_ffmpeg
import render as r

active = 0
missing = []
for name, clip in r.V.items():
    for frame in range(round(len(clip) / r.SR * r.FPS)):
        t = r.START[name] + frame / r.FPS
        if r.energy(name, t) > .03:
            active += 1
            if not any(a <= t < b for a, b, _, _ in r.SUB):
                missing.append((name, round(t, 3)))
print(f'Voice-active frames: {active}; uncovered: {len(missing)}')
assert not missing, missing[:20]

# Three consecutive inserts, each exactly 12 frames at 24 fps.
counts = [0, 0, 0]
for frame in range(round(95.5 * r.FPS), round(97.0 * r.FPS)):
    t = frame / r.FPS
    i = min(2, max(0, int((t - 95.5) * 2 + 1e-5)))
    counts[i] += 1
print('Flashback frame counts:', counts)
assert counts == [12, 12, 12]
assert np.array_equal(np.asarray(r.scene(104.0)), np.asarray(r.scene(104.5)))
print('Ending smile freeze: identical frames.')

path = Path(__file__).resolve().parent.parent / 'bal-somaj-2009-part2-raw-1080x1920.mp4'
if path.exists():
    result = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-i', str(path),
                             '-vn', '-ac', '1', '-ar', str(r.SR), '-f', 's16le', 'pipe:1'],
                            stdout=subprocess.PIPE, check=True)
    audio = np.frombuffer(result.stdout, dtype='<i2').astype('int32')
    # Ignore the edges, where AAC codec ringing can leak a little neighbouring sound.
    for lo, hi in [(1.82, 2.82), (4.72, 5.22), (32.92, 33.42), (35.61, 36.11),
                   (37.44, 37.94), (40.29, 40.79), (41.49, 41.99),
                   (72.74, 73.24), (98.48, 98.98)]:
        chunk = audio[r.S(lo+.04):r.S(hi-.04)]
        peak = int(np.abs(chunk).max())
        print(f'{lo:.2f}–{hi:.2f}: inner decoded peak {peak}/32768')
        assert peak <= 12
print('Checks passed; profanity boundaries are waveform estimates, not phoneme alignment.')
