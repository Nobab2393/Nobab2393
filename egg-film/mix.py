from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;info=json.loads((P/'work/timing.json').read_text());sr=24000;dur=np.ceil(info['duration']*60)/60;N=round(dur*sr);v=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(113)
def mapped(t):
 shift=0
 for s in info['segments']:
  if t<s['a']:return t+shift
  if t<=s['b']:return s['start']+(t-s['a'])*(s['end']-s['start'])/(s['b']-s['a'])
  shift=s['end']-s['b']
 return t+shift
def add(a,t,x):
 s=max(0,int(t*sr));e=min(N,s+len(x));a[s:e]+=x[:e-s]
def tone(a,t,f,d,amp,end=None):
 z=np.arange(int(d*sr))/sr; end=end or f;add(a,t,amp*np.sin(2*np.pi*(f*z+(end-f)*z*z/(2*d)))*np.minimum(z/.008,1)*np.exp(-4*z/d))
def noise(t,d,amp,f):
 z=np.arange(int(d*sr))/sr;x=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],btype='bandpass',fs=sr,output='sos'),rng.standard_normal(len(z)));add(fx,t,x*amp*np.minimum(z/.01,1)*np.exp(-4*z/d))
for s in info['segments']:add(v,s['start'],np.load(P/'work'/f"{s['id']}.npy"))
for t in np.arange(0,mapped(24.5),.35):
 scale=[196,246.94,293.66,329.63,293.66,246.94,220,174.61];tone(music,t,scale[int(t/.35)%8],.28,.028)
# gentle market-like background texture prior to the quiet punchline
ambient=signal.sosfilt(signal.butter(2,[180,1200],btype='bandpass',fs=sr,output='sos'),rng.standard_normal(int(mapped(24.5)*sr)));add(music,0,ambient*.008)
cues=[(3.93,'boom'),(4.,'whoosh'),(7.,'bell'),(9.55,'jump'),(9.62,'bell'),(10.03,'land'),(10.,'whoosh'),(12.1,'whoosh'),(14.,'crickets'),(15.75,'bell'),(16.25,'drum'),(18.55,'slam'),(18.6,'birds'),(18.65,'whoosh'),(20.15,'crack'),(24.38,'whoosh'),(31.15,'cluck'),(34.05,'sting'),(34.5,'boom')]
for src,k in cues:
 t=mapped(src)
 if k in ('boom','slam','land'):tone(fx,t,105,.4,.13,35);noise(t,.18,.1,500)
 elif k=='bell':tone(fx,t,1250,.35,.07,900)
 elif k=='jump':tone(fx,t,260,.25,.07,700)
 elif k in ('whoosh','crack'):noise(t,.3,.09,1800 if k=='crack' else 900)
 elif k=='crickets':
  for j in range(13):tone(fx,t+j*.15,4200,.04,.025)
 elif k=='drum':
  for j in range(20):noise(t+j*.09,.06,.055,1500)
 elif k=='birds':
  for j in range(4):tone(fx,t+j*.14,1600,.12,.035,2400)
 elif k=='cluck':
  for j in range(3):tone(fx,t+j*.14,340,.12,.05,190)
 elif k=='sting':tone(fx,t,600,.45,.08,100)
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(v));mix=np.clip(v+fx+music*(1-.6*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t',str(dur),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'egg-film-1080x1920-60fps.mp4')],check=True)
