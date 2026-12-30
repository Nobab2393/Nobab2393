from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;sr=24000;N=45*sr;voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(361)
def add(dst,start,x):
 s=max(0,int(start*sr));e=min(N,s+len(x))
 if e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,dur,amp,end=None,typ='sine'):
 t=np.arange(max(1,int(sr*dur)))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*dur));w=np.sin(ph) if typ=='sine' else signal.sawtooth(ph,.5 if typ=='triangle' else 1.);add(dst,start,w*amp*np.minimum(t/.008,1)*np.exp(-4*t/dur))
def noise(dst,start,dur,amp,f):
 t=np.arange(max(1,int(sr*dur)))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(dst,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
for v in json.loads((P/'work/voices.json').read_text()):add(voice,v['start'],np.load(P/'work'/f"{v['id']}.npy"))
for e in json.loads((P/'work/events.json').read_text()):
 t,k=e[:2];v=e[2] if len(e)>2 else 1
 if k=='step':tone(fx,t,110,.09,.025*v,55);noise(fx,t,.07,.025*v,500)
 elif k in ('slap','thud','door','thunder'):tone(fx,t,120,.35,.09*v,40);noise(fx,t,.2,.085*v,600)
 elif k in ('whoosh','skid','gasp','crowdgasp','murmur','poof','sip'):noise(fx,t,.25,.04*v,1200)
 elif k in ('ding','ping','bell','beep','key'):
  tone(fx,t,1000 if k=='key' else 1400,.12 if k=='key' else .3,.018*v if k=='key' else .05*v)
 elif k in ('buzz','sting','trombone'):tone(fx,t,180,.4,.035*v,100,typ='triangle')
 elif k in ('zap','boing'):tone(fx,t,900,.25,.055*v,180)
 elif k=='siren':
  for i in range(7):tone(fx,t+i*.25,720 if i%2 else 960,.2,.025,typ='triangle')
# The coded character reactions are nonverbal blips, not spoken words.
for start,end,pitch in [(11.1,12.5,280),(18.45,19,210),(28.6,29.8,420),(31,31.8,220)]:
 for t in np.arange(start,end,.1):tone(fx,t,pitch*(.9+rng.random()*.2),.07,.02,pitch,typ='triangle')
# Recreate the four score moods from the source's 116 BPM sequencer.
step=60/116/4
for n,t in enumerate(np.arange(0,45,step)):
 s=n%16;bar=(n//16)%4
 def hz(semi):return 55*2**(semi/12)
 if t<10.2:
  if s%2==0:tone(music,t,hz(7+(3 if bar==3 else 0)),.12,.03,typ='saw')
  if s in (0,8):tone(music,t,hz(19),.25,.02,typ='saw')
 elif t<22:
  sc=[0,3,7,10,12,10,7,3]
  if 16.8<t<18.35:tone(music,t,hz(24+n%16),.1,.02,typ='triangle')
  elif t<18.4 or t>19.3:
   if s%2==0:tone(music,t,hz(24+sc[(s//2)%8]),.18,.03,typ='triangle')
   if s%8==0:tone(music,t,hz(0),.3,.025)
 elif t<37.6:
  bass=[0,0,7,5][bar]
  if s%4==0 or s==10:tone(music,t,hz(bass),.2,.03,typ='triangle')
  if s%8==4:
   for iv in (24,28,31):tone(music,t,hz(bass+iv),.14,.009,typ='triangle')
 else:
  if s%8==0:tone(music,t,hz(-2),.9,.035)
  if s in (4,12):tone(music,t,hz(22+(bar%2)*3),.2,.02,typ='triangle')
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.55*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t','45','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'border-comeback-native-2160x3840-60fps.mp4')],check=True)
