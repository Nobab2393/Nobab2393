from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;sr=24000;dur=30;N=sr*dur;voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(314)
def add(dst,start,x):
 s=max(0,int(start*sr));e=min(N,s+len(x))
 if e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,secs,amp,end=None,tri=False):
 t=np.arange(max(1,int(sr*secs)))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*secs));w=signal.sawtooth(ph,.5) if tri else np.sin(ph);add(dst,start,w*amp*np.minimum(t/.008,1)*np.exp(-4*t/secs))
def noise(dst,start,secs,amp,f):
 t=np.arange(max(1,int(sr*secs)))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(dst,start,y*amp*np.minimum(t/.01,1)*np.exp(-3*t/secs))
for v in json.loads((P/'work/voices.json').read_text()):add(voice,v['start'],np.load(P/'work'/f"{v['id']}.npy"))
for t in json.loads((P/'work/steps.json').read_text()):tone(fx,t,110,.09,.025,55);noise(fx,t,.07,.022,500)
for t,k in [(.05,'creak'),(5.7,'sigh'),(9.9,'thunder'),(14.1,'thunder'),(15.5,'sniff'),(16,'scratch'),(16.06,'cat'),(16.95,'snap'),(17.25,'ding'),(17.9,'paper'),(20.3,'paper'),(20.8,'paper'),(21.3,'paper'),(21.8,'paper'),(22.75,'whoosh'),(23.53,'paper'),(24.55,'ding'),(25.2,'sip'),(25.65,'gulp'),(25.95,'sigh'),(27.7,'ding')]:
 if k=='thunder':tone(fx,t,110,.8,.07,40);noise(fx,t,.7,.07,400)
 elif k in ('snap',):tone(fx,t,900,.1,.05,400);noise(fx,t,.05,.04,3500)
 elif k=='ding':tone(fx,t,2600,.5,.05)
 elif k in ('cat','gulp'):tone(fx,t,450,.3,.03,230)
 else:noise(fx,t,.3,.035,3000 if k=='paper' else 1200)
rain=signal.sosfilt(signal.butter(2,1800,fs=sr,btype='lowpass',output='sos'),rng.standard_normal(N));fx+=rain.astype(np.float32)*.012
ch=[[110,164.8,220,261.6],[87.3,130.8,174.6,220],[130.8,196,261.6,329.6],[98,146.8,196,246.9]]
for i,t in enumerate(np.arange(0,16,.5)):tone(music,t,ch[(i//8)%4][i%4],.85,.028)
step=60/130/4
for i,t in enumerate(np.arange(17,30,step)):
 if i%16 in (0,6,10):tone(music,t,160,.25,.065,42)
 if i%4==2:noise(music,t,.05,.023,5500)
 if i%16 in (0,3,6,8,11,14):tone(music,t,[540,540,466,523][(i//3)%4],.18,.02,tri=True)
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.55*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t','30','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'maaf-thirty-native-2160x3840-60fps.mp4')],check=True)
