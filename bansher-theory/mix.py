from pathlib import Path
import json, subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;data=json.loads((P/'work/timeline.json').read_text());sr=24000;N=int(np.ceil(data['duration']*24)/24*sr);V=np.zeros(N,np.float32);M=np.zeros(N,np.float32);S=np.zeros(N,np.float32);rng=np.random.default_rng(2025);anchors=np.array(data['anchors']);at=lambda t:float(np.interp(t,anchors[:,0],anchors[:,1]));midi=lambda n:440*2**((n-69)/12)
for x in data['clips']:
 a=np.load(P/f"work/audio-{x['index']:02}.npy")*x['gain'];s=round(x['start']*sr);e=min(N,s+len(a));V[s:e]+=a[:e-s]
def add(bus,start,x):
 s=round(start*sr);e=min(N,s+len(x));
 if e>s and s>=0:bus[s:e]+=x[:e-s]
def tone(bus,start,f0,f1,duration,gain,wave='sine',attack=.015):
 if duration<=0:return
 t=np.arange(int(sr*duration))/sr
 ph=2*np.pi*f0*t if f0==f1 else 2*np.pi*f0*duration/np.log(f1/f0)*(np.exp(np.log(f1/f0)*t/duration)-1)
 w=np.sin(ph) if wave=='sine' else signal.sawtooth(ph,.5) if wave=='triangle' else signal.square(ph) if wave=='square' else signal.sawtooth(ph)
 env=np.minimum(1,t/attack)*np.exp(-4.8*t/duration);add(bus,start,w*env*gain)
def noise(bus,start,dur,gain,kind,freq,attack=.02):
 t=np.arange(int(sr*dur))/sr;x=rng.normal(0,1,len(t));cut=[freq*.65,min(freq*1.35,sr*.45)] if kind=='bandpass' else freq;sos=signal.butter(2,cut,fs=sr,btype=kind,output='sos');x=signal.sosfilt(sos,x);env=np.minimum(1,t/attack)*np.exp(-4*t/dur);add(bus,start,x*env*gain)
# Source-inspired score, with all musical sections mapped to retimed scenes.
tone(M,at(0),midi(33),midi(33),at(5)-at(0),.018,'saw',.6)
for t in np.arange(.2,5,.75):tone(M,at(t),70,38,.22,.075);tone(M,at(t+.2),70,38,.2,.045)
seq=[57,64,60,64,52,59,55,59]
for i in range(12):
 t=.4+i*.375
 if t<5:tone(M,at(t),midi(seq[i%8]),midi(seq[i%8]),.3,.03,'triangle')
t=5;i=0;arp=[45,52,57,60,64,60,57,52]
while t<14.2:
 k=(t-5)/9.2;step=.3-.17*k;n=arp[i%8]+(12 if k>.55 else 0)+(3 if k>.85 else 0);tone(M,at(t),midi(n),midi(n),max(.08,at(min(14.2,t+step))-at(t)),.018+.025*k,'saw')
 if i%2==0:tone(M,at(t),80,40,.18,.06+.05*k)
 t+=step;i+=1
noise(M,at(11.5),at(14.1)-at(11.5),.04,'bandpass',1500,2)
mel=[(74,.1,1.3),(77,1.4,.9),(76,2.3,1.1),(74,3.4,1.3),(72,4.7,1.3),(70,6,1),(69,7,1.6),(65,8.6,1.2),(67,9.8,1.6)]
for n,st,d in mel:
 t=22+st
 if t<31.6:tone(M,at(t),midi(n),midi(n),at(min(t+d,31.6))-at(t),.035,'saw',.25)
for n,st in [(50,0),(46,3.2),(43,6.4),(45,9.2)]:
 t=22+st
 if t<31.6:tone(M,at(t),midi(n),midi(n),at(min(t+3.3,31.6))-at(t),.025)
noise(M,at(22),at(31.6)-at(22),.02,'bandpass',5200,.5)
for e in data['sfx']:
 t=e['t'];k=e['kind'];v=e.get('vol',1)
 if k=='step':noise(S,t,.09,.045*v,'lowpass',700);tone(S,t,90,50,.09,.07*v)
 elif k=='whoosh':noise(S,t,.45,.09*v,'bandpass',1500,.2)
 elif k=='pop':tone(S,t,700,220,.09,.13*v)
 elif k=='thud':tone(S,t,130,38,.3,.19*v);noise(S,t,.18,.08,'lowpass',500)
 elif k=='rumble':noise(S,t,3.1,.12,'lowpass',140,.5);tone(S,t,48,40,3.1,.08)
 elif k=='gasp':noise(S,t,.4,.09,'bandpass',1500,.25)
 elif k=='click':tone(S,t,1800,900,.03,.05,'square');tone(S,t+.09,1200,600,.03,.04,'square')
 elif k=='splat':noise(S,t,.22,.12,'lowpass',1200);tone(S,t,260,70,.2,.1)
 elif k=='glitch':
  for i in range(9):tone(S,t+i*.045,float(rng.uniform(200,2400)),float(rng.uniform(100,1600)),.04,.025,'square')
 elif k=='riser':tone(S,t,60,900,3.4,.04,'saw',2);noise(S,t,3.4,.08,'bandpass',2000,3.2)
 elif k=='impact':tone(S,t,90,28,.9,.24*v);noise(S,t,.5,.18,'lowpass',2500)
 elif k=='wheels':
  for i in range(26):noise(S,t+i*.115,.1,.035*(1-i/35),'bandpass',500)
 elif k=='crack':noise(S,t,.12,.22*v,'highpass',2500);tone(S,t+.02,200,55,.4,.14)
 elif k=='ding':tone(S,t,1320,1320,.9,.075);tone(S,t+.03,1760,1760,.8,.055)
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(V));duck=1-.25*np.clip(activity/.05,0,1);mix=np.clip(V+M*duck+S*np.where(activity>.025,.75,1),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'bansher-theory-1080x1920.mp4')],check=True)
