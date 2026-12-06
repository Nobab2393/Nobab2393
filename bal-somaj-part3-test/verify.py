"""Technical timing checks for the approval test; not a listening review."""
from pathlib import Path
import subprocess
import numpy as np
import imageio_ffmpeg
import render as r

frames=[np.asarray(r.frame(i/r.FPS)) for i in range(96,108)]
assert all(np.array_equal(frames[0],f) for f in frames[1:])
print('Bite hold: 12 identical frames (0.5 seconds).')
for i in range(round(len(r.VOICE)/r.SR*r.FPS)):
    t=r.SPEECH+i/r.FPS
    if r.energy(t)>.03:
        assert 4.77<=t<7.35, f'Voice-active frame without subtitle: {t}'
print('Source-level voice-energy subtitle coverage passed.')
movie=Path(__file__).resolve().parent.parent/'bal-somaj-2009-part3-motion-test-1080x1920.mp4'
if movie.exists():
    data=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout
    audio=np.frombuffer(data,dtype='<i2').astype('int32')
    for lo,hi in [(2.2,3.2),(4.0,4.5)]:
        peak=int(np.abs(audio[round((lo+.04)*r.SR):round((hi-.04)*r.SR)]).max())
        print(f'{lo:.2f}–{hi:.2f} inner decoded peak: {peak}/32768')
        assert peak<=12
print('Checks passed. Phoneme timing and listening remain unverified.')
