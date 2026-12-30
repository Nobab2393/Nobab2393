from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;sr=24000;N=128*sr;voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(991)
def add(dst,start,x):
 s=max(0,round(start*sr));e=min(N,s+len(x))
 if s<e:dst[s:e]+=x[:e-s]
def tone(dst,start,f,dur,amp,end=None,kind='sine'):
 t=np.arange(int(sr*dur))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*dur));w=np.sin(ph) if kind=='sine' else signal.sawtooth(ph,.5);add(dst,start,w*amp*np.minimum(t/.005,1)*np.exp(-4*t/dur))
def noise(start,dur,amp,f=2000):
 t=np.arange(int(sr*dur))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(fx,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
for s in json.loads((P/'work/voices-125.json').read_text()):add(voice,s['start'],np.load(P/'work'/f"{s['id']}.npy"))
for e in json.loads((P/'work/sfx.json').read_text()):
 t=e['t'];k=e['type']
 if k in ['pop','boing']:tone(fx,t,720,.16,.055,180)
 elif k in ['click','tick','on','off']:noise(t,.07,.055,3000);tone(fx,t,1400,.07,.035,900)
 elif k in ['whoosh','cloth','hiss','sizzle']:noise(t,.45,.055,1400)
 elif k in ['bulb','ding','sparkle']:
  for j,f in enumerate((988,1480,1976)):tone(fx,t+j*.07,f,.4,.035)
 elif k in ['fail','buzz']:tone(fx,t,420,.5,.05,140,kind='triangle')
 elif k in ['stamp','thud']:noise(t,.15,.09,600);tone(fx,t,130,.22,.08,50)
 elif k=='swell':tone(fx,t,220,1.2,.05,600)
chords=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]];pattern=[0,1,2,1,0,1,2,1];step=60/112/2
for i,t in enumerate(np.arange(0,128,step)):
 chord=chords[(i//8)%4];level=1.5 if 107<t<110 else 1.;tone(music,t,chord[pattern[i%8]],.28,.018*level)
 if i%4==0:tone(music,t,chord[0]/4,.32,.022*level,kind='triangle')
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.55*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t','128','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'fridge-explainer-voice-125x-2160x3840-60fps.mp4')],check=True)
