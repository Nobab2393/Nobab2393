"""Objective media checks; not an audio audition or artistic review."""
import re,subprocess,wave
import numpy as np
import imageio_ffmpeg

def verify(n,r):
 ff=imageio_ffmpeg.get_ffmpeg_exe();movie=r.ROOT/f'bal-somaj-2009-part{n}-hq-raw-1080x1920.mp4';assert movie.is_file()
 missing=[];active=0
 if n==1:
  sources=r.VO;en=r.energ
 else:sources=r.V;en=r.energy
 for name,start in r.START.items():
  v=sources[name]
  for i in range(round(len(v)/r.SR*r.FPS)):
   t=start+i/r.FPS
   if en(name,t)>.03:
    active+=1;captions=r.NARR_SUB if n==2 and name=='narrator' else r.SUB
    if not any(a<=t<b for a,b,*_ in captions):missing.append((name,round(t,3)))
 print(f'Speech-active frames: {active}; uncaptioned: {len(missing)}');assert not missing,missing[:20]
 frame=r.frame if n==1 else r.scene
 assert frame(18).size==(1080,1920)
 for a,b in ([(12,12.5),(33,34),(55,56),(87,88),(108,109)] if n==1 else [(4,5),(18,19),(44,45),(50,51),(86,87)]):
  assert not np.array_equal(np.asarray(frame(a)),np.asarray(frame(b)))
 print('Representative native composition frame pairs differ')
 if n==2:
  counts=[0,0,0]
  for i in range(round((95.5+r.SHIFT)*r.FPS),round((97.0+r.SHIFT)*r.FPS)):
   old=i/r.FPS-r.SHIFT;k=min(2,max(0,int((old-95.5)*2+1e-5)));counts[k]+=1
  print('Flashback frames:',counts);assert counts==[12,12,12]
  assert np.array_equal(np.asarray(frame(108.5)),np.asarray(frame(109.1)))
  print('Reaction freeze composition frames identical')
 data=subprocess.run([ff,'-v','error','-i',str(movie),'-vn','-ac','1','-ar',str(r.SR),'-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout
 audio=np.frombuffer(data,dtype='<i2').astype('int32')
 rests=([(1.60,2.10),(39.12,39.62),(53.73,54.23),(73.60,74.10),(98.77,99.27)] if n==1 else [(1.82,2.82),(4.72,5.22),(27.67,28.17),(32.92+r.SHIFT,33.42+r.SHIFT),(35.61+r.SHIFT,36.11+r.SHIFT),(37.44+r.SHIFT,37.94+r.SHIFT),(40.29+r.SHIFT,40.79+r.SHIFT),(41.49+r.SHIFT,41.99+r.SHIFT),(73.58+r.SHIFT,74.08+r.SHIFT),(98.48+r.SHIFT,98.98+r.SHIFT)])
 for lo,hi in rests:
  seg=audio[round((lo+.04)*r.SR):round((hi-.04)*r.SR)];peak=int(np.abs(seg).max())
  print(f'Rest {lo:.2f}–{hi:.2f}s: inner peak {peak}/32768');assert peak<=20
 peak=int(np.abs(audio).max());print('Decoded sample peak:',peak,'/32768');assert peak<32760
 (r.sound if n==1 else r.make_audio)()
 with wave.open(str(r.P/'mix.wav'),'rb') as f:ref=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float64')
 length=min(len(audio),len(ref));corr=float(np.corrcoef(audio[:length].astype('float64'),ref[:length])[0,1]);print('Decoded/source waveform correlation:',round(corr,5));assert corr>.97
 p=subprocess.run([ff,'-hide_banner','-i',str(movie),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
 assert re.search(r'1080x1920.*24 fps',p.stderr),p.stderr[:1200]
 assert re.search(r'Audio: aac.*48000 Hz',p.stderr),p.stderr[:1200]
 count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);expected=round(r.D*r.FPS)
 print('Full decode:',count,'frames, expected',expected,'at 1080x1920, 24fps');assert count==expected
 print('Not verified: pronunciation, word/phoneme timing, swear boundaries, audio by listening, or subjective motion quality.')
