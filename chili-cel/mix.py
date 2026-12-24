from pathlib import Path
import json, subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;D=json.loads((P/'work/timeline.json').read_text());sr=24000;N=round(np.ceil(D['duration']*24)/24*sr);voice=np.zeros(N,np.float32);effects=np.zeros(N,np.float32);A=np.array(D['anchors']);at=lambda t:float(np.interp(t,A[:,0],A[:,1]))
for c in D['clips']:
 a=np.load(P/f"work/audio-{c['index']:02}.npy");s=round(c['start']*sr);e=min(N,s+len(a));voice[s:e]+=a[:e-s]
def tone(t,f0,f1,dur,wave,vol,delay=0):
 t=at(t)+delay;s=round(t*sr);n=min(int(dur*sr),N-s)
 if n<=0:return
 x=np.arange(n)/sr;phase=2*np.pi*f0*x if f0==f1 else 2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*x/dur)-1);y=np.sin(phase) if wave=='sine' else signal.sawtooth(phase,.5) if wave=='triangle' else signal.square(phase);env=np.interp(x,[0,.012,dur],[.0001,1,.0001]);effects[s:s+n]+=y*env*vol
# Web Audio coded oscillators and event times; scales are reduced for a balanced offline mix.
tone(0,55,52,3.8,'sine',.07)
t=4
while t<12:
 tone(t,120,40,.22,'sine',.18);t+=round(60000/(80+70*((t-4)/8)))/1000
for h in np.arange(12,19.8,.85):tone(h,85,45,.16,'sine',.17);tone(h,85,45,.14,'sine',.11,.2)
for t,f in [(20,440),(20.9,392),(21.8,349),(22.7,330)]:tone(t,f,f,.7,'triangle',.07)
tone(21.1,900,200,.4,'triangle',.04);tone(23.3,180,900,.22,'square',.035);tone(23.3,900,140,.45,'square',.035,.22);tone(28.2,110,30,.45,'sine',.18)
mix=np.clip(voice+effects,-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'chili-cel-small-subtitles-1080x1920.mp4')],check=True)
