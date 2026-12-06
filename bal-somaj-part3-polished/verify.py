"""Objective technical checks, not a substitute for watching and listening."""
from pathlib import Path
import re,subprocess
import numpy as np
import imageio_ffmpeg
import render as r

ff=imageio_ffmpeg.get_ffmpeg_exe()
movie=r.ROOT/'bal-somaj-2009-part3-finale-polished-raw-1080x1920.mp4'
original=r.ROOT/'bal-somaj-2009-part3-finale-raw-1080x1920.mp4'
assert movie.is_file() and original.is_file()
missing=[];active=0
for e in r.EVENTS:
 if e['key'] not in r.V: continue
 for i in range(round(e['start']*r.FPS),round(e['end']*r.FPS)+1):
  t=i/r.FPS
  if e['start']<=t<e['end'] and r.energy(e,t)>.03:
   active+=1
   if not r.cap_for(e,t):missing.append((e['key'],round(t,3)))
print(f'Speech-active frames: {active}; uncaptioned: {len(missing)}');assert not missing
idx=range(int(np.ceil((r.BITE['end']-.5)*r.FPS)),int(np.ceil(r.BITE['end']*r.FPS)))
holds=[np.asarray(r.frame(i/r.FPS)) for i in idx]
assert len(holds)==12 and all(np.array_equal(holds[0],v) for v in holds)
print('Bite-hold source frames: 12 identical')
# Compare source character renders at different performance times; these do not measure quality.
for lo,hi in [(1.5,2.1),(18,19),(42.1,42.45),(54,55),(80,81),(113,114)]:
 assert not np.array_equal(np.asarray(r.frame(lo)),np.asarray(r.frame(hi)))
print('Movement checks: six representative pairs differ')
def pcm(path):
 data=subprocess.run([ff,'-v','error','-i',str(path),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout
 return np.frombuffer(data,dtype='<i2')
a=pcm(movie);old=pcm(original)
print('Decoded audio identical to raw original:',np.array_equal(a,old));assert np.array_equal(a,old)
rests=[('lid',0,.8),('bite',r.BITE['end']-.5,r.BITE['end']),('fund',r.FUND_PAUSE['start'],r.FUND_PAUSE['end'])]
for key,(lo,hi) in r.REST_REL.items():rests.append((key,r.BYKEY[key]['start']+lo,r.BYKEY[key]['start']+hi))
for name,lo,hi in rests:
 seg=a[r.S(lo+.04):r.S(hi-.04)].astype('int32');peak=int(np.abs(seg).max())
 print(f'{name}: {hi-lo:.2f} seconds; inner decoded peak {peak}/32768');assert peak<=12
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr),p.stderr[:1200]
counts=re.findall(r'frame=\s*(\d+)',p.stderr);count=int(counts[-1]);expected=round(r.D*r.FPS)
print(f'Full decode: {count} frames, expected {expected}; 1080x1920, 24 fps');assert count==expected
print('Not verified: word or phoneme alignment, swear boundaries, subjective motion quality, or audio by listening.')
