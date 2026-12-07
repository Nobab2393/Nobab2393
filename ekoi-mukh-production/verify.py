"""Media, caption and timing checks; not a human listening review."""
import re,subprocess
import numpy as np
import imageio_ffmpeg
import render as r
expected={
 'inside-stop':['দরজা খুলিস না!'],
 'hook':['রাত দুটোয় সাব্বির শুনল—','তার নিজের গলাই তাকে থামাচ্ছে।'],
 'guard':['স্যার,','CCTV-তে তো আপনি পাঁচ মিনিট আগে ফ্ল্যাটে ঢুকেছেন!'],
 'key':['কিন্তু সাব্বিরের হাতে তখনও ছিল তার ফ্ল্যাটের চাবি।'],
 'recorded':['বাইরে যে দাঁড়িয়ে আছে…','তাকে ঢুকতে দিও না।'],
 'inside-who':['বাইরে কে?'],
 'reveal':['এবার সাব্বির বুঝল—','ভেতরের লোকটাও নিজেকে আসল ভাবছে।'],
 'choice':['এখন তার সামনে দুটো পথ—','A: পালিয়ে যাবে।','B: দরজা খুলে নিজেরই মুখোমুখি হবে।','সাব্বিরের জায়গায় তুমি হলে—A, নাকি B?']}
assert all([x[2] for x in r.CUES[name]]==parts for name,parts in expected.items())
active=0;missing=[]
for name,start in r.START.items():
 for i in range(round(len(r.V[name])/r.SR*r.FPS)):
  t=start+i/r.FPS;k=round((t-start)*r.SR);v=r.V[name][max(0,k-800):min(len(r.V[name]),k+800)]
  if len(v) and np.sqrt(np.mean(v*v))>.025:
   active+=1
   if not r.cap(t):missing.append((name,t))
assert not missing,missing[:20]
print('Caption text checked; speech-active frames captioned:',active,flush=True)
assert r.D==45 and r.BLACK-r.FREEZE==1
first=np.asarray(r.frame(r.FREEZE))
for i in range(round(r.FREEZE*r.FPS)+1,round(r.BLACK*r.FPS)):
 assert np.array_equal(first,np.asarray(r.frame(i/r.FPS)))
assert np.asarray(r.frame(r.BLACK)).max()==0
print('One-second decision freeze and final black verified',flush=True)
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'ekoi-mukh-1080x1920.mp4'
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
assert np.abs(a).max()<32760
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==1080
print('Full decode: 1,080 frames, 1080x1920, 24 fps, 45 seconds; audio peak',int(np.abs(a).max()),flush=True)
srt=(r.ROOT/'ekoi-mukh-bangla.srt').read_text('utf8');assert all(s in srt for _,_,s in r.cues())
print('External Bengali SRT contains all captions',flush=True)
print('Not verified by listening: pronunciation, timing, whisper delivery, and subjective mix.',flush=True)
