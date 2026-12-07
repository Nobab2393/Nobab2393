"""Programmatic media checks; not a listening, acting, or speech-transcription review."""
import re, subprocess
import numpy as np
import imageio_ffmpeg
import render as r
ff=imageio_ffmpeg.get_ffmpeg_exe()
movie=r.ROOT/'bondho-dorjar-opashe-choice-story-1080x1920.mp4'
assert movie.is_file()
missing=[];active=0
for name,start in r.START.items():
 for i in range(round(len(r.V[name])/r.SR*r.FPS)):
  t=start+i/r.FPS
  if r.energy(name,t)>.025:
   active+=1
   if r.cap(t) is None:missing.append((name,round(t,3)))
assert not missing,missing[:20]
print('Speech-active frames with captions:',active)
assert r.FREEZE-r.COUNT==3 and r.CARD-r.FREEZE==1
frames=[np.asarray(r.frame(i/r.FPS)) for i in range(round(r.FREEZE*r.FPS),round(r.CARD*r.FPS))]
assert len(frames)==24 and all(np.array_equal(frames[0],a) for a in frames)
print('Countdown: 3 seconds; separate decision freeze: 24 identical frames')
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
assert np.abs(a).max()<32760
for t in [r.COUNT,r.COUNT+1,r.COUNT+2]:
 v=a[r.S(t+.02):r.S(t+.1)];assert np.sqrt(np.mean(v.astype('float64')**2))>100
print('Three countdown bursts detected; decoded peak:',int(np.abs(a).max()))
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==round(r.D*r.FPS)
print('Full decode:',count,'frames at 1080x1920 / 24 fps; duration',r.D,'seconds')
print('Not validated by listening: pronunciation, exact word alignment, performances, or mix.')
