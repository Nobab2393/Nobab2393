from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;sr=24000;N=43*sr;voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(782)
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
 if k in ('step','run'):tone(fx,t,110,.09,.025*v,55);noise(fx,t,.07,.025*v,500)
 elif k in ('slap','thud','thunder'):tone(fx,t,120,.35,.09*v,40);noise(fx,t,.2,.085*v,600)
 elif k in ('whoosh','swish','gasp','sip','roar','cheer'):noise(fx,t,.25,.04*v,1200)
 elif k in ('ding','notify','bell','beep','click','tink'):
  tone(fx,t,1000 if k=='click' else 1400,.12 if k=='click' else .3,.018*v if k=='click' else .05*v)
 elif k in ('sting','wah'):tone(fx,t,180,.4,.035*v,100,typ='triangle')
 elif k in ('zap','boing','bonk','pop'):tone(fx,t,900,.25,.055*v,180)
 elif k=='ahh':tone(fx,t,300,.4,.04*v,200,typ='triangle')
def hz(n):return 440*2**((n-69)/12)
# Reconstruct the source's four mood sections and bass patterns.
for a,b,bpm,bass,lead in [(0,8.8,132,[33,33,36,33,40,33,36,31],[69,72,76,72]),(8.8,19.2,144,[36,43,36,43,38,45,38,45],[72,76,79,76]),(19.2,33.6,112,[36,36,41,41,43,43,41,36],[76,74,72,71]),(33.6,43,100,[31,0,31,34,0,36,34,0],[67,70,67,65])]:
 step=60/bpm/4
 for i,t in enumerate(np.arange(a,b,step)):
  if i%2==0:
   n=bass[(i//2)%8]
   if n:tone(music,t,hz(n),step*1.7,.027,typ='triangle')
   if i%4==0:tone(music,t,120,.12,.028,45)
  if i%4==0:tone(music,t,hz(lead[(i//4)%4]),step*1.3,.012,typ='triangle')
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.55*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t','43','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'border-comeback-v2-native-2160x3840-60fps.mp4')],check=True)
