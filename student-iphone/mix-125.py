from pathlib import Path
import numpy as np,json,subprocess
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;sr=24000;plan=json.loads((P/'work/plan-125.json').read_text());A=np.array(plan['anchors']);N=round(plan['duration']*sr);at=lambda t:float(np.interp(t,A[:,0],A[:,1]));voice=np.zeros(N,np.float32);music=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);rng=np.random.default_rng(33)
for v in plan['voices']:
 a=np.load(P/f"work/{v['id']}-125.npy");s=round(v['start']*sr);voice[s:min(s+len(a),N)]+=a[:max(0,min(len(a),N-s))]
def add(dst,start,x):
 s=int(start*sr);e=min(N,s+len(x))
 if s>=0 and e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,dur,amp,end=None,typ='sine'):
 t=np.arange(int(sr*dur))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*dur));w=np.sin(ph) if typ=='sine' else signal.sawtooth(ph,.5);add(dst,start,w*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
def noise(start,dur,amp,f=2000):
 t=np.arange(int(sr*dur))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.65),min(sr*.48,f*1.3)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(fx,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
for source_t,k in json.loads((P/'cues.json').read_text()):
 t=at(source_t)
 if k in ('bell','sparkle','ding','beep','clink'):
  tone(fx,t,1568 if k=='beep' else 1100,.24,.055);tone(fx,t+.08,1650,.25,.035)
 elif k in ('pop','boom','thud','step'):
  tone(fx,t,180,.25,.11,55);noise(t,.1,.04,800)
 elif k in ('cash','scribble','click','flap','skid','whoosh','gasp','sip'):noise(t,.28,.07,3300 if k in ('cash','scribble') else 1100)
 else:tone(fx,t,700,.15,.04)
bass=[130.8,130.8,196,196,174.6,174.6,196,220];arp=[523,659,784,659,587,784,880,784]
for j,source_t in enumerate(np.arange(0,30,.25)):
 st=at(source_t);i=j%8;v=1.3 if 16<source_t<20 else 1
 if i%2==0:tone(music,st,bass[i],.22,.025*v,typ='triangle')
 tone(music,st,arp[(i+(j//8%2)*2)%8],.13,.012*v,typ='triangle')
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.7*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix-125.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent-125.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix-125.f32'),'-t',str(plan['duration']),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'student-iphone-voice-125x-1080x1920-60fps.mp4')],check=True)
