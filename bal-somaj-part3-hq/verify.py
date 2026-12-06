"""Objective checks; not a human audition, word-alignment, or artistic review."""
import re,subprocess,wave
import numpy as np
import imageio_ffmpeg
import render as r

ff=imageio_ffmpeg.get_ffmpeg_exe()
movie=r.ROOT/'bal-somaj-2009-part3-finale-hq-raw-1080x1920.mp4'
assert movie.is_file()
missing=[];active=0
for e in r.EVENTS:
 if e['key'] not in r.V:continue
 for i in range(round(e['start']*r.FPS),round(e['end']*r.FPS)+1):
  t=i/r.FPS
  if e['start']<=t<e['end'] and r.energy(e,t)>.03:
   active+=1
   if not r.cap_for(e,t):missing.append((e['key'],round(t,3)))
print('Speech-active frames:',active,'without a caption:',len(missing));assert not missing
idx=range(int(np.ceil((r.BITE['end']-.5)*r.FPS)),int(np.ceil(r.BITE['end']*r.FPS)))
hold=[np.asarray(r.frame(i/r.FPS)) for i in idx]
assert len(hold)==12 and all(np.array_equal(hold[0],v) for v in hold)
print('Bite-hold: 12 identical native composition frames')
assert r.frame(18).size==(1080,1920)
for lo,hi in [(1.5,2.1),(18,19),(42.1,42.45),(54,55),(80,81),(113,114)]:
 assert not np.array_equal(np.asarray(r.frame(lo)),np.asarray(r.frame(hi)))
print('Movement spot checks: six source-frame pairs differ')
a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout,dtype='<i2').astype('int32')
rests=[('lid',0,.8),('bite',r.BITE['end']-.5,r.BITE['end']),('fund',r.FUND_PAUSE['start'],r.FUND_PAUSE['end'])]
for key,(lo,hi) in r.REST_REL.items():rests.append((key,r.BYKEY[key]['start']+lo,r.BYKEY[key]['start']+hi))
for name,lo,hi in rests:
 seg=a[r.S(lo+.04):r.S(hi-.04)];peak=int(np.abs(seg).max())
 print(f'{name}: {hi-lo:.2f} seconds; inner decoded peak {peak}/32768');assert peak<=20
print('Decoded sample peak:',int(np.abs(a).max()),'/32768');assert int(np.abs(a).max())<32760
# Audio is a +1dB gain and lossy re-encode of the same regenerated mix.
r.audio()
with wave.open(str(r.P/'mix.wav'),'rb') as f:ref=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float64')
n=min(len(a),len(ref));corr=float(np.corrcoef(a[:n].astype('float64'),ref[:n])[0,1]);print('Decoded audio vs source-mix waveform correlation:',round(corr,5));assert corr>.97
p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
assert re.search(r'1080x1920.*24 fps',p.stderr),p.stderr[:1200]
counts=re.findall(r'frame=\s*(\d+)',p.stderr);count=int(counts[-1]);expected=round(r.D*r.FPS)
print('Full decode:',count,'frames; expected',expected,'at 1080x1920, 24fps');assert count==expected
print('Unverified: pronunciation, exact word/phoneme timing, swear boundaries, sound quality by listening, and subjective animation quality.')
