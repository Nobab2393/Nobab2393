"""Programmatic verification, not a subjective Bengali listening review."""
import re,subprocess,wave
import numpy as np
import imageio_ffmpeg
import render as r
# Each spoken source clip must be byte-for-byte the native-rate selection of the original.
for name in r.NAMES:
 with wave.open(str(r.SOURCE/(name+'.wav')),'rb') as f:
  raw=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
 a,b=r.TRIM[name];assert np.array_equal(raw[r.S(a):r.S(b)],r.V[name])
 for removed in (raw[:r.S(a)],raw[r.S(b):]):
  if len(removed):assert np.sqrt(np.mean(removed*removed))<.003
assert r.RATE==1.0
assert all(r.END[a]<=r.START[b] for a,b in zip(r.NAMES,r.NAMES[1:]))
active=0;missing=[]
for n,start in r.START.items():
 for i in range(round(len(r.V[n])/r.SR*r.FPS)):
  k=round(i*r.SR/r.FPS);v=r.V[n][max(0,k-400):min(len(r.V[n]),k+400)];t=start+i/r.FPS
  if len(v) and np.sqrt(np.mean(v*v))>.025:
   active+=1
   if not r.cap(t):missing.append((n,t))
assert not missing,missing[:20]
print('All ten original clips preserved at native rate; removed boundaries quiet',flush=True)
print('Speech-active frames captioned:',active,flush=True)
print('Relationship reveal begins approximately',round(r.START['wife']+5.62-r.TRIM['wife'][0],2),'seconds',flush=True)
ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/'truth-machine-polished-1080x1920.mp4'
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32');assert np.abs(a).max()<32760
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr)
count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==round(r.D*r.FPS)
print('Full decode:',count,'frames, 1080x1920 / 24 fps,',round(r.D,3),'seconds; decoded audio peak',int(np.abs(a).max()),flush=True)
srt=(r.ROOT/'truth-machine-polished-bangla.srt').read_text('utf8');assert all(s in srt for _,_,s in r.cues())
print('External Bengali SRT matches displayed captions',flush=True)
print('Not checked by listening: pronunciation, subjective pacing, expression, exact word alignment or mix.',flush=True)
