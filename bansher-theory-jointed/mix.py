from pathlib import Path
import json, subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;D=json.loads((P/'work/timeline.json').read_text());sr=24000;N=round(D['duration']*sr);V=np.zeros(N,np.float32);M=np.zeros(N,np.float32);S=np.zeros(N,np.float32);rng=np.random.default_rng(1203)
for i,v in enumerate(D['voices'],1):
 a=np.fromfile(P/f'work/audio-{i:02}.f32','<f4')*v['gain'];start=round((v['t']-v['offset'])*sr);skip=max(0,-start);s=max(0,start);e=min(N,s+len(a)-skip)
 if e>s:V[s:e]+=a[skip:skip+e-s]
def add(bus,start,x):
 s=max(0,round(start*sr));e=min(N,s+len(x));
 if e>s:bus[s:e]+=x[:e-s]
def tone(bus,start,f0,f1,dur,gain,wave='sine',attack=.012):
 if dur<=0:return
 t=np.arange(int(sr*dur))/sr;ph=2*np.pi*f0*t if f0==f1 else 2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*t/dur)-1);w=np.sin(ph) if wave=='sine' else signal.sawtooth(ph,.5) if wave=='triangle' else signal.square(ph) if wave=='square' else signal.sawtooth(ph);env=np.minimum(1,t/attack)*np.exp(-4.8*t/dur);add(bus,start,w*env*gain)
def noise(bus,start,dur,gain,kind,freq,attack=.02):
 t=np.arange(int(sr*dur))/sr;x=rng.normal(0,1,len(t));cut=[freq*.65,min(freq*1.35,sr*.45)] if kind=='bandpass' else freq;x=signal.sosfilt(signal.butter(2,cut,fs=sr,btype=kind,output='sos'),x);add(bus,start,x*np.minimum(1,t/attack)*np.exp(-4*t/dur)*gain)
p=D['music'];tw=p['twist'];rise=p['riseStart'];sad=p['sad'];end=p['end'];t=np.arange(round(tw*sr))/sr
if len(t):
 drone=sum(signal.sawtooth(2*np.pi*f*t) for f in (55,55.6,82.4));drone=signal.sosfilt(signal.butter(3,380,fs=sr,output='sos'),drone);add(M,0,drone*np.minimum(1,t/.6)*np.minimum(1,(tw-t)/.1)*.025)
t=.4
while t<tw-.2:
 k=min(1,t/tw);tone(M,t,150,70,.1,.055+k*.05)
 if t>rise:tone(M,t+.02,880+k*800,880+k*800,.03,.009,'square')
 t+=.85-.58*k
noise(M,rise,tw-rise,.06,'bandpass',1500,max(.01,(tw-rise)*.85))
mel=[(440,1.1),(523.25,.6),(493.88,.6),(440,1.3),(329.63,.9),(349.23,.6),(329.63,.6),(293.66,1.6),(261.63,.8),(293.66,.8),(329.63,1.2),(220,2.6)];t=sad;i=0
while t<end:
 f,d=mel[i%len(mel)];tone(M,t,f,f,min(d,end-t),.035,'saw',.18);t+=d;i+=1
tone(M,sad,110,110,end-sad,.028,'sine',1)
for e in D['events']:
 t=e['t'];k=e['kind'];v=e.get('vol',1)
 if k in ('step','run'):noise(S,t,.08,.08*v,'lowpass',700);tone(S,t,110,55,.09,.1*v)
 elif k=='thud':tone(S,t,90,38,.3,.23*v);noise(S,t,.18,.10*v,'lowpass',300)
 elif k=='whoosh':noise(S,t,.45,.12*v,'bandpass',1500,.12)
 elif k=='ring':
  for i in range(4):tone(S,t+i*.12,1320,1320,.07,.025*v,'square');tone(S,t+i*.12+.06,1760,1760,.07,.025*v,'square')
 elif k=='glitch':
  for i in range(7):tone(S,t+i*.035,float(rng.uniform(120,1920)),float(rng.uniform(80,980)),.05,.035*v,'square')
  noise(S,t,.3,.07*v,'highpass',3000)
 elif k=='rumble':noise(S,t,1.4,.18*v,'lowpass',70);tone(S,t,48,32,1.4,.13*v)
 elif k=='gasp':noise(S,t,.35,.12*v,'bandpass',1400,.12)
 elif k=='crack':noise(S,t,.12,.2*v,'highpass',2500);tone(S,t,900,120,.25,.1*v,'triangle')
 elif k=='cash':
  for i in range(5):noise(S,t+i*.05,.09,.06*v,'highpass',4000)
 elif k=='ding':tone(S,t,988,988,.9,.09*v);tone(S,t,1480,1480,.7,.045*v)
 elif k=='boom':tone(S,t,120,30,.9,.25*v);noise(S,t,.7,.16*v,'lowpass',200)
 elif k=='heart':tone(S,t,70,40,.18,.20*v);tone(S,t+.22,66,38,.2,.16*v)
 elif k=='boing':tone(S,t,220,660,.18,.1*v,'triangle')
 elif k=='swipe':noise(S,t,.2,.08*v,'bandpass',1400)
 elif k=='pop':tone(S,t,500,900,.1,.1*v)
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(V));duck=1-.25*np.clip(activity/.05,0,1);mix=np.clip(V+M*duck+S*np.where(activity>.025,.75,1),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'bansher-theory-jointed-1080x1920.mp4')],check=True)
