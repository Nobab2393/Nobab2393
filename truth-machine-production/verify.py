"""Programmatic source, timing and decoding checks; not a subjective review."""
import re,subprocess,wave
import numpy as np
import imageio_ffmpeg
import render as r
expected={
'hook':['কী হতো...','যদি দুনিয়ার সব মানুষ হঠাৎ মিথ্যা বলার ক্ষমতা চিরতরে হারিয়ে ফেলত?!'],
'gift':['ডে-ওয়ান!','লিও মানবজাতিকে দিল পরম সত্যের উপহার!','কোনো ভণ্ডামি নেই, অপরাধীরা নিজ মুখে ধরা পড়ছে, অসৎ রাজনীতি শেষ!','দুনিয়া এক রাতেই যেন স্বর্গে পরিণত হলো!','খুনি: “হ্যাঁ, আমিই ওকে মেরেছি!”','বন্ধু: “লিও, আমি তোর সাফল্য সহ্য করতে পারি না।”'],
'doctor':['ডে-থ্রি।','ডাক্তার: “তোমার কোনো চান্স নেই, তুমি কাল সকালেই মারা যাচ্ছ!”'],
'wife':['লিও বলতে চাইল, “সব ঠিক হয়ে যাবে।”','কিন্তু তার মুখ দিয়ে বের হলো—','“আমি তোমাকে কোনোদিনই ভালোবাসিনি, শুধু একাকীত্ব কাটাতে বিয়ে করেছিলাম!”','টুইস্ট! লিও বুঝতে পারল না...','মানুষ সত্য দিয়ে নয়, ছোট ছোট মিথ্যা আর সান্ত্বনা দিয়ে সম্পর্ক টিকিয়ে রাখে!'],
'bank-war':['ডে-ফাইভ।','ব্যাংক ম্যানেজার: “আমাদের ভল্টে কোনো টাকা নেই!”','ডে-সেভেন।','“আমরা তোমাদের ঘৃণা করি এবং ধ্বংস করব!”'],
'collapse':['ডে-সেভেন!','সমাজ পুরোপুরি চূর্ণবিচূর্ণ!','কূটনীতি শেষ, রাস্তায় রক্তগঙ্গা...','এক টুকরো মিথ্যার অভাবে পুরো পৃথিবী এখন ছাই হওয়ার মুখে!'],
'break':['লিও আর পারছে না!','সে মিথ্যা ফিরিয়ে আনতে চায়!','কিন্তু সার্ভার বলল—সিস্টেম অফ করতে হলে লিওকে তার জীবনের সবচেয়ে নোংরা সত্যটা সবার সামনে বলতে হবে!'],
'confession':['“আমি পৃথিবী বাঁচানোর জন্য এই সত্যের মেশিন বানাইনি...','আমি শুধু জানতে চেয়েছিলাম আমার ক্রাশ আমাকে ভালোবাসে কি না!”'],
'alien':['চূড়ান্ত সত্য!','এই টেকনোলজি কোনো আবিষ্কার ছিল না...','এটা ছিল এক ভিনগ্রহের ফাঁদ!','কোনো সভ্যতাকে ধ্বংস করতে কোনো যুদ্ধের প্রয়োজন হয় না—','শুধু তাদের মুখ থেকে মিথ্যা কেড়ে নিলেই তারা নিজেরাই নিজেদের ধ্বংস করে দেয়!'],
'end':['সত্যিই যদি দুনিয়া এমন হয়ে যায়, তুমি কোন পৃথিবীতে বাঁচতে চাইতে?','কমেন্টে ১, ২ নাকি ৩ লিখে ডিবেট শুরু করো এখনই!']}
assert all([x[2] for x in r.CUES[n]]==parts for n,parts in expected.items())
missing=[];active=0
for n,start in r.START.items():
 for i in range(round(len(r.V[n])/r.SR*r.FPS)):
  k=round(i*r.SR/r.FPS);v=r.V[n][max(0,k-400):min(len(r.V[n]),k+400)];t=start+i/r.FPS
  if len(v) and np.sqrt(np.mean(v*v))>.025:
   active+=1
   if not r.cap(t):missing.append((n,t))
 with wave.open(str(r.P/(n+'.wav')),'rb') as f:raw=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
 a,b=r.TRIM[n]
 for removed in (raw[:r.S(a)],raw[r.S(b):]):
  if len(removed):assert np.sqrt(np.mean(removed*removed))<.003
assert not missing,missing[:20]
twist=r.START['wife']+(5.62-r.TRIM['wife'][0])/r.RATE
assert twist<30 and r.END['end']<=90
print('Caption wording checked; quiet trim boundaries; active frames captioned:',active,flush=True)
print('First relationship reveal begins approximately',round(twist,2),'seconds, before 30',flush=True)
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'truth-machine-1080x1920.mp4'
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32');assert np.abs(a).max()<32760
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==2160
print('Full decode: 2,160 frames, 1080x1920, 24 fps, 90 seconds; decoded peak',int(np.abs(a).max()),flush=True)
srt=(r.ROOT/'truth-machine-bangla.srt').read_text('utf8');assert all(s in srt for _,_,s in r.cues())
print('External Bengali SRT contains all captions; 1.48x time compression applied.',flush=True)
print('Not reviewed by listening: pronunciation, intelligibility, delivery, or sound mix.',flush=True)
