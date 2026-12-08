"""Check timing, captions and media; not a human listening or animation review."""
import re,subprocess
import numpy as np
import imageio_ffmpeg
import render as r
expected={
 'hook':['কী হতো...','যদি মৃত্যুর পরেও তোমার গেম “Restart” করার পাওয়ার থাকত?'],
 'gift':['মিট স্টিকম্যান রেড।','সে আবিষ্কার করল সে অমর!','যতবারই মরে, ততবারই ফুল হেলথ নিয়ে রেসপন হয়।','ডে-টেন-এর মধ্যে সে দুনিয়ার সবচেয়ে ধনী ডেয়ারডেভিল!'],
 'cost':['কিন্তু ফ্রিতে কিছুই মেলে না!','প্রতিবার রেসপন হতে তার শরীরের রঙ আর স্মৃতি মুছে যাচ্ছিল।','এমনকি তার নিজের মা-ও তাকে চিনতে পারল না!'],
 'break':['সে আর মরতে চায় না!','সে সাধারণ হতে চায়।','কিন্তু একটা ট্রাক এসে তাকে আবার উড়িয়ে দিল...'],
 'twist':['রেড কখনো অমর ছিলই না...','প্রথম দিনেই সে মারা গিয়েছিল।','এতক্ষণ সে ছিল অন্যের বানানো একটা ভিডিও গেমের টেস্ট সাবজেক্ট!'],
 'end':['তুমি রেডের জায়গায় থাকলে কোনটা বেছে নিতে?','কমেন্টে ১, ২ নাকি ৩ লিখে জানাও!']}
assert all([x[2] for x in r.CUES[n]]==parts for n,parts in expected.items())
active=0;missing=[]
for n,start in r.START.items():
 for i in range(round(len(r.V[n])/r.SR*r.FPS)):
  k=round(i*r.SR/r.FPS);v=r.V[n][max(0,k-400):min(len(r.V[n]),k+400)];t=start+i/r.FPS
  if len(v) and np.sqrt(np.mean(v*v))>.025:
   active+=1
   if not r.cap(t):missing.append((n,t))
assert not missing,missing[:20]
print('Caption wording checked; speech-active frames captioned:',active,flush=True)
assert all(r.END[a]<r.START[b] for a,b in zip(list(r.START),list(r.START)[1:]))
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'what-if-respawn-1080x1920.mp4'
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32');assert np.abs(a).max()<32760
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==round(r.D*r.FPS)
print('Full decode:',count,'frames, 1080x1920, 24 fps,',r.D,'seconds; decoded audio peak',int(np.abs(a).max()),flush=True)
srt=(r.ROOT/'what-if-respawn-bangla.srt').read_text('utf8');assert all(s in srt for _,_,s in r.cues())
print('Bengali SRT contains every caption; no narration speed-up applied.',flush=True)
print('Not reviewed by listening: pronunciation, delivery, timing or subjective mix.',flush=True)
