"""Checks text, timing, and video decoding; not a human listening review."""
import re,subprocess
import numpy as np
import imageio_ffmpeg
import render as r

expected={
 'hook':['রাত একটা।','আরমান শুনল, তার স্ত্রী বলছে—','“ও যেন কিছু না জানে!”'],
 'wife-whisper':['ও যেন কিছু না জানে।'],
 'lawyer-whisper':['সব প্রমাণ এনেছি।'],
 'setup':['সাত বছরের সংসার।','আরমানের মাথায় একটাই সন্দেহ—','স্ত্রী কি অন্য কাউকে লুকিয়ে রেখেছে?','ফোনে রেকর্ড চালু করে সে দরজা খুলল।'],
 'wife':['তুমি আমাকে ধরতে এসেছ?','ছবির লোকটা তুমি।'],
 'reveal':['আরমান যাকে প্রেমিক ভেবেছিল, সে ছিল স্ত্রীর আইনজীবী।','প্রমাণগুলো ছিল আরমানেরই গোপন সম্পর্কের।'],
 'vote':['এখন আরমানের সামনে দুটো পথ।','A: সব স্বীকার করে সই করবে।','B: অস্বীকার করে লড়বে।','তুমি হলে কী করতে?','কমেন্টে শুধু A বা B লেখো।']}
for name,parts in expected.items():
 assert [item[2] for item in r.CUES[name]]==parts
 assert r.CUES[name][0][0]==0 and r.CUES[name][-1][1] is None
 for x,y in zip(r.CUES[name],r.CUES[name][1:]):assert x[1]==y[0]
print('Bengali caption wording checked against supplied script; all 18 segments present')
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
print('Three-second countdown and separate one-second, 24-frame freeze verified')
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'bondho-dorjar-opashe-choice-story-hq-1080x1920.mp4'
def decode_audio(p):
 return np.frombuffer(subprocess.run([ff,'-v','error','-i',str(p),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
a=decode_audio(movie);assert np.abs(a).max()<32760
for t in [r.COUNT,r.COUNT+1,r.COUNT+2]:
 v=a[r.S(t+.02):r.S(t+.1)];assert np.sqrt(np.mean(v.astype('float64')**2))>100
old=decode_audio(r.ROOT/'bondho-dorjar-opashe-choice-story-1080x1920.mp4')
assert np.array_equal(a,old)
print('Three countdown beeps detected; decoded audio identical to original; peak:',int(np.abs(a).max()))
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==round(r.D*r.FPS)
print('Full decode:',count,'frames, 1080x1920, 24fps,',r.D,'seconds')
srt=(r.ROOT/'bondho-dorjar-opashe-hq-bangla.srt').read_text('utf-8')
assert all(x in srt for a,b,x in r.cues())
print('External Bengali SRT present and contains every caption')
print('Not validated: pronunciation, exact word alignment, performances, or mix by listening.')
