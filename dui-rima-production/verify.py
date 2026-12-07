"""Programmatic QC, not a substitute for listening or fluent Bengali review."""
import re,subprocess
import numpy as np
import imageio_ffmpeg
import render as r
expected={
 'hook':['দরজা খুলবে, নাকি পালাবে?','বাইরে দাঁড়িয়ে আছে রিমারই আরেকটা মুখ।'],
 'mystery':['বাইরের রিমা ক্যামেরার দিকে তাকিয়ে ঠোঁটে আঙুল রাখল—','“খুলো না।”','ঠিক তখনই দরজার ওপাশ থেকে তার নিজের গলা এল—','“রিমা, দরজা খোলো। আমি বাইরে।”'],
 'tension':['ছয় মিনিট ভবিষ্যতের ফুটেজ।','ক্যামেরার রিমা এবার ভেতরের ঘরের দিকে আঙুল তুলল।','রিমা ঘুরে তাকাল—','ঘর ফাঁকা।','তারপর শোবার ঘরের দরজাটা নিজে থেকেই খুলে গেল।'],
 'twist':['ক্যামেরায় দুজনই রিমা।','কিন্তু ছিটকিনির দিকে এগোচ্ছে…','যে রিমা ফোনটা দেখছে, সে নয়।'],
 'choice':['A: দরজা খুলবে।','B: CCTV বন্ধ করবে।','রিমার জায়গায় তুমি হলে—A না B?']}
assert all([x[2] for x in r.RAW_CUES[name]]==parts for name,parts in expected.items())
active=0;missing=[]
for name,start in r.START.items():
 for i in range(round(len(r.V[name])/r.SR*r.FPS)):
  t=start+i/r.FPS;k=round((t-start)*r.SR);a=r.V[name][max(0,k-480):min(len(r.V[name]),k+480)]
  if len(a) and np.sqrt(np.mean(a*a))>.025:
   active+=1
   if not r.cap(t):missing.append((name,t))
assert not missing,missing[:20]
print('17 Bengali caption phrases checked against script; speech-active frames captioned:',active,flush=True)
assert r.D==45 and r.BLACK-r.FREEZE==1 and r.D-r.BLACK==1
first=np.asarray(r.frame(r.FREEZE))
for i in range(round(r.FREEZE*r.FPS)+1,round(r.BLACK*r.FPS)):
 assert np.array_equal(first,np.asarray(r.frame(i/r.FPS)))
assert np.asarray(r.frame(r.BLACK)).max()==0
print('One-second choice freeze and black ending verified',flush=True)
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'dui-rima-2160x3840.mp4'
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
assert np.abs(a).max()<32760
quiet=a[r.S(r.SILENCE_START+.1):r.S(r.SILENCE_END-.1)];peak=int(np.max(np.abs(quiet)));assert peak<=20
print('Decoded peak:',int(np.abs(a).max()),'; silence interior peak:',peak,flush=True)
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'2160x3840.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==1080
print('Full decode:',count,'frames, 2160x3840, 24 fps, 45 seconds',flush=True)
srt=(r.ROOT/'dui-rima-bangla.srt').read_text('utf8');assert all(text in srt for _,_,text in r.cues())
print('SRT matches displayed Bengali captions',flush=True)
print('Not verified by listening: pronunciation, exact speech timing, whisper delivery, or mix.',flush=True)
