from pathlib import Path
import numpy as np,json,subprocess
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;sr=24000;N=int(52.8*sr);voice=np.zeros(N,np.float32);music=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);rng=np.random.default_rng(9)
for v in json.loads((P/'work/voices.json').read_text()):
 a=np.load(P/f"work/{v['name']}.npy");s=round(v['start']*sr);voice[s:s+len(a)]+=a
def add(dst,start,x):
 s=int(start*sr);e=min(N,s+len(x))
 if s>=0 and e>s:dst[s:e]+=x[:e-s]
def tone(start,f,dur,amp,dst=fx,end=None):
 t=np.arange(int(sr*dur))/sr;end=end or f;phase=2*np.pi*(f*t+(end-f)*t*t/(2*dur));add(dst,start,np.sin(phase)*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
def noise(start,dur,amp,f=1300):
 t=np.arange(int(sr*dur))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(fx,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
def effect(t,name):
 if name in ('knock','heartbeat'):
  for i in range(3 if name=='knock' else 2):tone(t+i*.23,140 if name=='knock' else 65,.14,.12,end=50);noise(t+i*.23,.08,.05,550)
 elif name in ('ding','chime'):
  for i,f in enumerate([880,1108,1318] if name=='chime' else [1568,2093]):tone(t+i*.09,f,.7,.045)
 elif name in ('impact','stamp','doorSlam'):noise(t,.3,.15,500);tone(t,85,.35,.17,end=35)
 elif name in ('zip','zipStop','tug','clash','paper','splash','scratch','whoosh','sigh'):noise(t,.3,.08,2500 if name in ('zip','zipStop','clash','paper') else 900)
 elif name in ('squeak','slip','drip','gulp'):tone(t,1500 if name=='drip' else 700,.16,.04,end=500)
 else:noise(t,.15,.035,900)
events=[(8.35,'whoosh'),(8.98,'paper'),(9.88,'splash'),(10.38,'slip'),(10.62,'doorOpen'),(12.24,'impact'),(13.45,'zip'),(13.75,'zipStop'),(14.9,'heartbeat'),(15.75,'tug'),(17.1,'tug'),(18.7,'tug'),(19.3,'tug'),(20.6,'knock'),(22.1,'knock'),(26,'clash'),(26.5,'clash'),(28.8,'sigh'),(29.85,'tug'),(30.8,'squeak'),(31.3,'zip'),(31.3,'impact'),(33.3,'chime'),(34.5,'doorOpen'),(34.95,'ding'),(36.3,'whoosh'),(36.85,'impact'),(37.1,'paper'),(43.9,'gulp'),(49.55,'stamp'),(50.2,'scratch'),(50.2,'ding')]
for t,k in events:effect(t,k)
for t in np.arange(.95,31.2,1.3):
 if t<8.3 or 13.8<t<31.2:effect(t,'drip')
t=np.arange(N)/sr;amb=signal.sosfilt(signal.butter(2,[180,650],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(N));fx+=amb*.005*(t<50.2)
scale=[110,130.81,164.81,196,164.81,146.83,130.81,98]
for i,st in enumerate(np.arange(0,50.2,.52)):
 vol=0 if st<8.3 or 27.9<=st<33.2 or 43<=st<44.4 else .024 if st<13.7 or 33.2<=st<40 else .008
 if vol:tone(st,scale[i%len(scale)],.45,vol,music)
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));x=np.clip(voice+fx+music*(1-.65*np.clip(energy/.05,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(x.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t','52.8','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'chain-atke-gelo-1080x1920-60fps.mp4')],check=True)
