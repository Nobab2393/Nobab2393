"""Check source voice/subtitle coverage and the finished file's specified pauses."""
from pathlib import Path
import subprocess
import numpy as np
import render

video = render.OUT
if not video.exists():
    raise SystemExit('Render the polished MP4 before running verification.')
subprocess.run([render.FF, '-v', 'error', '-i', str(video), '-f', 'null', '-'], check=True)

uncovered = []
for frame in range(render.D * render.FPS):
    t = (frame + .5) / render.FPS
    for _, _, _, _, role in render.CLIPS:
        if render.voice_energy(t, role) > .03:
            if not any(a <= t < b and cue_role == role for a, b, _, cue_role in render.CUES):
                uncovered.append((t, role))
            break
if uncovered:
    raise AssertionError(f'Voiced frames without an active subtitle: {uncovered[:10]}')

for start, max_peak in ((80, 0), (122.7, 1)):
    data = subprocess.run([render.FF, '-v', 'error', '-ss', str(start), '-i', str(video),
                           '-t', '2', '-vn', '-f', 's16le', '-ac', '1', '-ar', str(render.SR), '-'],
                          check=True, capture_output=True).stdout
    pcm = np.frombuffer(data, dtype='<i2').astype('int32')
    assert len(pcm) == 2 * render.SR
    peak = int(np.max(np.abs(pcm)))
    assert peak <= max_peak, (start, peak)
    print(f'{start:.1f}–{start + 2:.1f}s decoded PCM peak: {peak}')
print('Decode and energy-threshold subtitle coverage checks passed.')
print('This does not verify phoneme-level lip sync or replace listening.')
