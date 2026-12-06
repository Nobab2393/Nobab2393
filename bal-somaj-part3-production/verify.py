"""Technical checks, not a listening, word-alignment or animation-quality review."""
from pathlib import Path
import subprocess
import numpy as np
import imageio_ffmpeg
import render as r

movie=r.ROOT/'bal-somaj-2009-part3-finale-raw-1080x1920.mp4'
ff=imageio_ffmpeg.get_ffmpeg_exe()
assert movie.exists(), movie
# Speech coverage checks the placement of captions, not the text or phoneme sync.
missing=[]; active=0
for e in r.EVENTS:
    if e['key'] not in r.V: continue
    for i in range(round(e['start']*r.FPS),round(e['end']*r.FPS)+1):
        t=i/r.FPS
        if e['start']<=t<e['end'] and r.energy(e,t)>.03:
            active+=1
            if not r.cap_for(e,t): missing.append((e['key'],round(t,3)))
print('Voice-active frames:',active,'without captions:',len(missing))
assert not missing,missing[:20]
# The source-composition hold should be exactly the same frame across 0.5 seconds.
frames=[np.asarray(r.frame(i/r.FPS)) for i in range(int(np.ceil((r.BITE['end']-.5)*r.FPS)),int(np.ceil(r.BITE['end']*r.FPS)))]
print('Bite-hold frames:',len(frames),'identical:',all(np.array_equal(frames[0],f) for f in frames))
assert len(frames)==12 and all(np.array_equal(frames[0],f) for f in frames)
raw=subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout
a=np.frombuffer(raw,dtype='<i2').astype('int32')
rests=[('lid',0,.8),('bite hold',r.BITE['end']-.5,r.BITE['end']),('fund',r.FUND_PAUSE['start'],r.FUND_PAUSE['end'])]
for key,(lo,hi) in r.REST_REL.items():
    rests.append((key,r.BYKEY[key]['start']+lo,r.BYKEY[key]['start']+hi))
for name,lo,hi in rests:
    s=a[r.S(lo+.04):r.S(hi-.04)]
    peak=int(np.abs(s).max())
    print(f'{name}: {lo:.3f}–{hi:.3f}, inner decoded peak {peak}/32768')
    assert peak<=12,(name,peak)
# Decode every frame rather than relying only on the container header.
result=subprocess.run([ff,'-v','error','-i',str(movie),'-map','0:v:0','-f','null','-'],check=True)
print('Complete video decode succeeded. Speech/text accuracy, profanity boundaries, and audio listening not verified.')
