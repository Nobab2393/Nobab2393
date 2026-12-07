"""Timing and media checks; not a human listening review."""
import re,subprocess,wave
import numpy as np
import imageio_ffmpeg
import render as r
expected={
 'hook':['মৃত স্বামীর বিকাশে মেসেজ—','“দরজা খোলো।”','আর দরজার বাইরে… তারই ছায়া!'],
 'setup':['ছয় মাস আগে বুড়িগঙ্গায় নিখোঁজ হয়েছিল নাবিল।','এখন তার কণ্ঠ দরজার ওপার থেকে ডাকছে—'],
 'nabil-call':['মিতা, মেয়েকে নিয়ে বেরোও।'],
 'reveal':['মিতা বুঝল—','নাবিল নিজের নিখোঁজ হওয়ার নাটক সাজিয়ে তার নামে বীমার টাকা তুলিয়েছে।','এবার সে ভাগ চাইছে।'],
 'nabil-threat':['পুলিশ ডাকলে বলব, তুমিও সব জানতে!'],
 'daughter':['মা… আব্বুকে ঢুকতে দাও।'],
 'choice-intro':['মিতার সামনে দুই পথ।'],
 'choice-a':['A: 999-এ ফোন—','সত্য প্রকাশ পাবে,','কিন্তু মেয়ের সামনে বাবাকে ধরিয়ে দিতে হবে;','মিতাও তদন্তে জড়াতে পারে।'],
 'choice-b':['B: দরজা খোলা—','মেয়ে বাবাকে ফিরে পাবে,','কিন্তু নাবিলের অপরাধে মিতাকেও জড়াতে হবে।'],
 'question':['তুমি হলে—A, নাকি B?']}
assert all([x[2] for x in r.RAW_CUES[n]]==parts for n,parts in expected.items())
active=0;missing=[]
for n,start in r.START.items():
 for i in range(round(len(r.V[n])/r.SR*r.FPS)):
  k=round(i*r.SR/r.FPS);v=r.V[n][max(0,k-400):min(len(r.V[n]),k+400)];t=start+i/r.FPS
  if len(v) and np.sqrt(np.mean(v*v))>.025:
   active+=1
   if not r.cap(t):missing.append((n,t))
 for a,b in [r.TRIM[n]]:
  with wave.open(str(r.P/(n+'.wav')),'rb') as w:raw=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
  for removed in (raw[:r.S(a)],raw[r.S(b):]):assert np.sqrt(np.mean(removed*removed))<.003
assert not missing,missing[:20]
print('Caption wording checked, voice trim boundaries quiet, active frames captioned:',active,flush=True)
assert r.D==45 and r.LOOP-r.FREEZE==1
first=np.asarray(r.frame(r.FREEZE))
for i in range(round(r.FREEZE*r.FPS)+1,round(r.LOOP*r.FPS)):
 assert np.array_equal(first,np.asarray(r.frame(i/r.FPS)))
assert np.array_equal(np.asarray(r.frame(0)),np.asarray(r.frame(r.D-1/r.FPS)))
print('One-second decision freeze and identical first/last source frames verified',flush=True)
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'shesh-bikash-1080x1920.mp4'
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
assert np.abs(a).max()<32760
for t in (0,r.LOOP):
 v=a[r.S(t+.03):r.S(t+.15)];assert np.sqrt(np.mean(v.astype('float64')**2))>100
print('Notification bursts detected at opening and loop; decoded peak',int(np.abs(a).max()),flush=True)
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==1080
print('Full decode: 1,080 frames, 1080x1920, 24 fps, 45 seconds',flush=True)
raw=subprocess.run([ff,'-v','error','-i',str(movie),'-vf',"select='eq(n,0)+eq(n,1079)'",'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],stdout=subprocess.PIPE,check=True).stdout
frames=np.frombuffer(raw,dtype=np.uint8).reshape((2,1920,1080,3)).astype(np.int16)
mean_delta=float(np.abs(frames[0]-frames[1]).mean());assert mean_delta<2
print('Encoded opening/end mean pixel delta:',round(mean_delta,4),'out of 255 (lossy encoding)',flush=True)
srt=(r.ROOT/'shesh-bikash-bangla.srt').read_text('utf8');assert all(s in srt for _,_,s in r.cues())
print('External Bengali SRT contains all captions',flush=True)
print('Not reviewed by listening: pronunciation, intelligibility at speed, emotional delivery or sound mix.',flush=True)
