from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;tl=json.loads((P/'work/timeline-revised.json').read_text());dur=tl['duration'];anchors=tl['anchors'];sr=24000;N=round(dur*sr);voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(214)
def wt(t):return np.interp(t,[x[0] for x in anchors],[x[1] for x in anchors])
def add(dst,start,x):
 s=max(0,int(start*sr));e=min(N,s+len(x))
 if e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,secs,amp,end=None,kind='sine'):
 t=np.arange(max(1,int(sr*secs)))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*secs));y=np.sin(ph) if kind=='sine' else signal.sawtooth(ph,.5);add(dst,start,y*amp*np.minimum(t/.008,1)*np.exp(-4*t/secs))
def noise(dst,start,secs,amp,f):
 t=np.arange(max(1,int(sr*secs)))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(dst,start,y*amp*np.minimum(t/.01,1)*np.exp(-3*t/secs))
for v in json.loads((P/'work/voices-revised.json').read_text()):add(voice,v['start'],np.load(P/'work'/f"{v['id']}.npy"))
for e in json.loads((P/'work/events-revised.json').read_text()):
 t=wt(e['t']);k=e['k'];v=e.get('a') or 1
 if k in ('step','runstep'):tone(fx,t,110,.09,.025*v,55);noise(fx,t,.07,.022*v,500)
 elif k in ('slam','crack','thunder','bang','snap'):tone(fx,t,120,.45,.07*v,40);noise(fx,t,.3,.06*v,600)
 elif k in ('scratch','hiss','whoosh','inhale','exhale','sniff','paper','pen','fold','slurp','pant'):noise(fx,t,.25,.035*v,1400 if k not in ('pen','paper','fold') else 3500)
 elif k in ('bell','click','clink'):tone(fx,t,1500,.2,.035*v)
 elif k in ('meow','buzz','zap','hup'):tone(fx,t,600,.3,.035*v,250)
# quiet continuous rainy atmosphere
rain=signal.sosfilt(signal.butter(2,1600,fs=sr,btype='lowpass',output='sos'),rng.standard_normal(N));fx+=rain.astype(np.float32)*.012
chords=[[110,164.8,220,261.6,329.6],[87.3,130.8,174.6,220,261.6],[130.8,196,261.6,329.6,392],[98,146.8,196,246.9,293.7]];pat=[0,2,3,4,3,2,3,1]
for i,t in enumerate(np.arange(0,17,.5)):tone(music,wt(t),chords[(i//8)%4][pat[i%8]],.9,.025)
step=60/140/4
for i,t in enumerate(np.arange(17.6,30.6,step)):
 if i%16 in (0,6,10):tone(music,wt(t),95,.16,.065,42)
 if i%4==2:noise(music,wt(t),.05,.025,5500)
 if i%16 in (0,3,6,8,10,12,14):tone(music,wt(t),[587.3,523.3,698.5,466.2][(i//3)%4],.15,.025,kind='tri')
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.55*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix-revised.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent-revised.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix-revised.f32'),'-t',str(dur),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'year-end-2d-revised-voice-125x-native-2160x3840-60fps.mp4')],check=True)
