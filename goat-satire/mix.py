from pathlib import Path
import numpy as np,json,subprocess
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;sr=24000;plan=json.loads((P/'work/timeline.json').read_text());N=round(plan['duration']*sr);v=np.zeros(N,np.float32);music=np.zeros(N,np.float32);sfx=np.zeros(N,np.float32);rng=np.random.default_rng(418)
for x in plan['voices']:
 a=np.load(P/f"work/{x['id']}.npy");s=round(x['start']*sr);e=min(N,s+len(a));v[s:e]+=a[:e-s]
def add(dst,start,x):
 s=int(start*sr);e=min(N,s+len(x));
 if s>=0 and e>s:dst[s:e]+=x[:e-s]
def note(dst,start,f,dur,amp,kind='sine'):
 t=np.arange(int(dur*sr))/sr;ph=2*np.pi*f*t;y=np.sin(ph) if kind=='sine' else signal.sawtooth(ph,.5);env=np.minimum(t/.025,1)*np.exp(-3*t/dur);add(dst,start,y*env*amp)
def noise(dst,start,dur,amp,freq,kind):
 t=np.arange(int(dur*sr))/sr;x=rng.normal(size=len(t));cut=[freq*.7,min(freq*1.3,sr*.45)] if kind=='bandpass' else freq;y=signal.sosfilt(signal.butter(2,cut,fs=sr,btype=kind,output='sos'),x);add(dst,start,y*np.minimum(t/.02,1)*np.exp(-4*t/dur)*amp)
sc=plan['scenes']; scale=[110,130.81,146.83,164.81,196,164.81,146.83,130.81]
for i,scene in enumerate(sc):
 start,end=scene['start'],scene['end']; beat=.65 if i in (0,1,5,6) else .78
 for j,t in enumerate(np.arange(start,end-.1,beat)):
  f=scale[(j+(i*2))%len(scale)];note(music,t,f,beat*.85,.025,'triangle');
  if j%4==0:note(music,t,f/2,beat*2,.03)
  if j%2==1:note(music,t+.12,f*2,.18,.012)
 # low-level ambience that fades at each scene boundary
 if i in (0,1,5,6):
  length=end-start;t=np.arange(int(length*sr))/sr;noisebuf=rng.normal(size=len(t));amb=signal.sosfilt(signal.butter(2,[400,1300],fs=sr,btype='bandpass',output='sos'),noisebuf);env=np.minimum(1,np.minimum(t/.8,(length-t)/.8));add(sfx,start,amb*env*.009)
 if i in (0,1,5,6):
  for j,t in enumerate(np.arange(start+2,end-1,8.2)):note(sfx,t,760,0.24,.025);note(sfx,t+.04,1120,.18,.015)
 if i==3:
  for t in np.arange(start+.5,end-1,3.8):noise(sfx,t,.06,.05,3100,'highpass')
 if i==4:
  for t in np.arange(start+1,end-1,5):noise(sfx,t,.18,.025,2400,'highpass')
# music ducks while anyone speaks
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(v));duck=1-.6*np.clip(energy/.055,0,1);mix=np.clip(v+music*duck+sfx,-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'goat-satire-1080x1920.mp4')],check=True)
