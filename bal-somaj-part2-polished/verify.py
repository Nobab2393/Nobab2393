"""Check subtitle coverage, flash timing, freeze, and decoded silence.

Waveform timing is not word/phoneme alignment and does not replace listening.
"""
from pathlib import Path
import subprocess
import numpy as np
import imageio_ffmpeg
import render as r

missing=[]
active=0
for name,v in r.V.items():
    for i in range(round(len(v)/r.SR*r.FPS)):
        t=r.START[name]+i/r.FPS
        if r.energy(name,t)>.03:
            active+=1
            captions=r.NARR_SUB if name=='narrator' else r.SUB
            if not any(lo<=t<hi for lo,hi,*_ in captions):
                missing.append((name,round(t,3)))
print(f'Voice-active frames: {active}; without a subtitle: {len(missing)}')
assert not missing, missing[:20]

counts=[0,0,0]
for i in range(round((95.5+r.SHIFT)*r.FPS),round((97.0+r.SHIFT)*r.FPS)):
    old=i/r.FPS-r.SHIFT
    k=min(2,max(0,int((old-95.5)*2+1e-5)))
    counts[k]+=1
print('Flashback frame counts:',counts)
assert counts==[12,12,12]
assert np.array_equal(np.asarray(r.scene(108.5)),np.asarray(r.scene(109.1)))
print('Father/daughter smile freeze: identical frames.')

movie=Path(__file__).resolve().parent.parent/'bal-somaj-2009-part2-polished-raw-1080x1920.mp4'
if movie.exists():
    result=subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-i',str(movie),
                           '-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],
                          stdout=subprocess.PIPE,check=True)
    audio=np.frombuffer(result.stdout,dtype='<i2').astype('int32')
    rests=[(1.82,2.82),(4.72,5.22),(27.67,28.17),(32.92+r.SHIFT,33.42+r.SHIFT),
           (35.61+r.SHIFT,36.11+r.SHIFT),(37.44+r.SHIFT,37.94+r.SHIFT),
           (40.29+r.SHIFT,40.79+r.SHIFT),(41.49+r.SHIFT,41.99+r.SHIFT),
           (73.58+r.SHIFT,74.08+r.SHIFT),(98.48+r.SHIFT,98.98+r.SHIFT)]
    for lo,hi in rests:
        samples=audio[r.S(lo+.04):r.S(hi-.04)]
        peak=int(np.abs(samples).max())
        print(f'{lo:.2f}–{hi:.2f}: inner decoded peak {peak}/32768')
        assert peak<=12
print('Technical checks passed. Word-level timing and listening remain unverified.')
