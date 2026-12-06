"""Timing and media checks; not human listening or phoneme alignment."""
import re,subprocess
import numpy as np
import imageio_ffmpeg
import render as r
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'bondho-dorja-choice-story-hq-1080x1920.mp4';assert movie.is_file()
missing=[];active=0
for name,start in r.START.items():
 for i in range(round(len(r.V[name])/r.SR*r.FPS)):
  t=start+i/r.FPS
  if r.energy(name,t)>.03:
   active+=1
   if r.cap(t) is None:missing.append((name,round(t,3)))
print('Speech-active frames:',active,'without captions:',len(missing));assert not missing,missing[:20]
assert r.CERT_END-r.CERT==1 and r.OPEN-r.FREEZE==1 and abs((r.CLOSE-r.PREFIX_END)-2)<1e-6
assert r.WIFE_GAP_END-r.WIFE_GAP_START==1.5
for label,lo,hi in [('certificate',r.CERT,r.CERT_END),('decision',r.FREEZE,r.OPEN)]:
 ix=range(round(lo*r.FPS),round(hi*r.FPS));frames=[np.asarray(r.frame(i/r.FPS)) for i in ix]
 assert len(frames)==24 and all(np.array_equal(frames[0],a) for a in frames)
 print(label,': 24 identical composition frames')
assert np.array_equal(np.asarray(r.frame(0)),np.asarray(r.frame(r.D-1/r.FPS)))
print('Opening and last composition frames identical')
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
for name,lo,hi in [('door reveal',r.OPEN,r.WIFE),('before wife question',r.WIFE_GAP_START,r.WIFE_GAP_END),('narrator pause',r.PREFIX_END,r.CLOSE)]:
 v=a[r.S(lo+.04):r.S(hi-.04)];peak=int(np.abs(v).max());print(name,round(hi-lo,2),'s; inner decoded peak',peak);assert peak<=20
print('Decoded audio peak:',int(np.abs(a).max()));assert np.abs(a).max()<32760
original=r.ROOT/'bondho-dorja-choice-story-1080x1920.mp4'
if original.exists():
 old=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(original),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
 print('Decoded audio identical to original:',np.array_equal(a,old));assert np.array_equal(a,old)
# Count three time-separated bursts in the original countdown (excluding boundaries).
for t in [r.COUNT,r.COUNT+1,r.COUNT+2]:
 v=a[r.S(t+.02):r.S(t+.10)];assert np.sqrt(np.mean(v.astype('float64')**2))>100
print('Three countdown bursts detected')
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==round(r.D*r.FPS)
print('Full video decode:',count,'frames at 1080x1920, 24 fps.')
print('Not validated: pronunciation, exact word alignment, subjective acting, or sound by listening.')
