"""Programmatic timing, subtitle, and decode checks; no human listening review."""
import re,subprocess
import numpy as np
import imageio_ffmpeg
import render as r
expected={
 'hook':['মাঝরাতে এটিএম বুথে ঢুকে তানভীর দেখল—','মেঝেতে পড়ে আছে ৫০ লাখ টাকার ব্যাগ!','আর ওপরে চিরকুট:','“নিয়ে গেলে লাশ,','রেখে গেলে আফসোস!”'],
 'setup':['তানভীরের মায়ের কাল সকালেই হার্ট অপারেশন।','মায়ের জীবন বাঁচাতে সে ব্যাগটা ঘরে নিয়ে আসে।','কিন্তু চেইন খুলতেই—বাইরে পুলিশের সাইরেন!'],
 'twist':['দরজার ওপাশে আর কেউ না, তানভীরের নিজের পুলিশ ভাই!','ফোনে ভাই বলছে—','“দরজা খোল!','খুনিরা ডাকাতির টাকা তোর ঘরেই পাঠিয়েছে!”','অর্থাৎ পুরো ফাঁদটাই ছিল তানভীরের জন্য!'],
 'choice':['এখন সময় মাত্র ৫ সেকেন্ড।','A: ভাইকে দরজা খুলে সত্যি বলবে—যেখানে প্রমাণ নেই?','B: জানালা দিয়ে টাকা নিয়ে পালাবে—মায়ের চিকিৎসার জন্য?','তানভীরের জায়গায় তুমি হলে কী করতে?','A না B?']}
assert all([x[2] for x in r.CUES[name]]==parts for name,parts in expected.items())
missing=[];active=0
for name,start in r.START.items():
 for i in range(round(len(r.V[name])/r.SR*r.FPS)):
  k=round(i*r.SR/r.FPS);a=r.V[name][max(0,k-480):min(len(r.V[name]),k+480)];t=start+i/r.FPS
  if len(a) and np.sqrt(np.mean(a*a))>.025:
   active+=1
   if not r.cap(t):missing.append((name,t))
assert not missing,missing[:20]
print('Selected voiceover caption wording verified; active frames captioned:',active,flush=True)
assert r.VOTE>r.END['choice'] and r.BLACK-r.VOTE==5 and r.BLACK-r.FREEZE==1
first=np.asarray(r.frame(r.FREEZE))
for i in range(round(r.FREEZE*r.FPS)+1,round(r.BLACK*r.FPS)):
 assert np.array_equal(first,np.asarray(r.frame(i/r.FPS)))
print('Five-second decision timer; final one-second freeze verified',flush=True)
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'panchash-lakh-er-fad-2160x3840.mp4'
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
assert np.abs(a).max()<32760
for t in (r.VOTE+2,r.VOTE+3,r.VOTE+4):
 v=a[r.S(t+.02):r.S(t+.10)];assert np.sqrt(np.mean(v.astype('float64')**2))>100
print('Three countdown bursts detected; decoded peak',int(np.abs(a).max()),flush=True)
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'2160x3840.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==round(r.D*r.FPS)
print('Full decode:',count,'frames, 2160x3840 / 24fps,',r.D,'seconds',flush=True)
srt=(r.ROOT/'panchash-lakh-bangla.srt').read_text('utf8');assert all(s in srt for _,_,s in r.cues())
print('External Bengali SRT contains every displayed caption',flush=True)
print('Not verified by listening: Bengali pronunciation, exact phrase sync, acting or audio mix.',flush=True)
