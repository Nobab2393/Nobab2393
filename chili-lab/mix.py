from pathlib import Path
import json, subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;D=json.loads((P/'work/timeline.json').read_text());sr=24000;N=round(np.ceil(D['duration']*24)/24*sr);V=np.zeros(N,np.float32);M=np.zeros(N,np.float32);S=np.zeros(N,np.float32);rng=np.random.default_rng(219);A=np.array(D['anchors']);at=lambda t:float(np.interp(t,A[:,0],A[:,1]));
for c in D['clips']:
 a=np.load(P/f"work/audio-{c['index']:02}.npy");s=round(c['start']*sr);e=min(N,s+len(a));V[s:e]+=a[:e-s]
def add(bus,start,x):
 s=round(start*sr);e=min(N,s+len(x));
 if e>s and s>=0:bus[s:e]+=x[:e-s]
def tone(bus,start,f0,f1,dur,gain,wave='sine',attack=.012):
 if dur<=0:return
 t=np.arange(int(sr*dur))/sr;ph=2*np.pi*f0*t if f0==f1 else 2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*t/dur)-1);w=np.sin(ph) if wave=='sine' else signal.sawtooth(ph,.5) if wave=='triangle' else signal.square(ph) if wave=='square' else signal.sawtooth(ph);env=np.minimum(1,t/attack)*np.exp(-4.5*t/dur);add(bus,start,w*env*gain)
def noise(bus,start,dur,gain,kind,freq,attack=.01):
 t=np.arange(int(sr*dur))/sr;x=rng.normal(0,1,len(t));cut=[freq*.65,min(freq*1.35,sr*.45)] if kind=='bandpass' else min(freq,sr*.45);x=signal.sosfilt(signal.butter(2,cut,fs=sr,btype=kind,output='sos'),x);add(bus,start,x*np.minimum(1,t/attack)*np.exp(-4*t/dur)*gain)
def heart(t,gain):tone(S,at(t),70,40,.18,gain);tone(S,at(t+.2),66,38,.18,gain*.7)
def thud(t,gain):tone(S,at(t),95,35,.4,gain);noise(S,at(t),.22,gain*.5,'lowpass',350)
for f in (55,55.8,82.4):tone(M,0,f,f,at(4.1),.025,'saw',1.8)
tone(M,at(.4),330,349,at(3.9)-at(.4),.01,'sine',1)
for t in np.arange(.3,3.7,.55):noise(S,at(t),.03,.04,'highpass',5000)
for t in (1.1,2.2,3.3):heart(t,.09)
noise(S,at(3.6),.5,.07,'bandpass',1600,.2);noise(S,at(4),at(6.4)-at(4),.025,'highpass',4500,.5)
for i in range(18):noise(S,at(4.1+float(rng.random())*2.2),.03,.04,'bandpass',2500+float(rng.random())*3000)
tone(M,at(4),49,49,at(12)-at(4),.023,'saw',.5);t=4.1;iv=.78;n=0
while t<11.9:
 tone(M,at(t),140,38,.23,.08+min(.06,n*.004))
 if n%2 and iv<.5:noise(M,at(t+iv/2),.07,.035,'highpass',2500)
 t+=iv;iv=max(.16,iv*.92);n+=1
tone(S,at(6.6),180,320,.7,.03,'saw',.1);thud(7.3,.09)
for s in D['footsteps']:noise(S,s,.07,.035,'lowpass',700);tone(S,s,110,55,.09,.04)
tone(S,at(10),420,160,.14,.07);noise(S,at(11),.03,.04,'bandpass',3000);noise(S,at(11.9),.12,.16,'bandpass',1800);thud(11.9,.18)
for s in (12.2,12.65,13.1):noise(S,at(s),.2,.08,'bandpass',700)
tone(M,at(12),70,30,at(14.6)-at(12),.045,'saw');tone(M,at(12.3),90,620,at(14.6)-at(12.3),.025,'saw',1);noise(S,at(12.8),1.8,.04,'highpass',3000,.9);tone(S,at(13.2),300,760,1.4,.025,'sine',.5)
tone(S,at(14.6),3100,3100,.8,.015)
for i,s in enumerate(np.arange(14.75,19.9,.86)):heart(float(s),.09+i*.012)
noise(S,at(19.88),.7,.16,'highpass',2500)
for i in range(14):tone(S,at(19.9)+i*.025,2400+float(rng.random())*3600,2400+float(rng.random())*3600,.16,.015)
for s in (20.1,20.4,20.7):tone(S,at(s),150,150,.2,.02,'square')
for f,s,d in [(440,20.2,1.35),(349.2,21.5,1.3),(392,22.75,1.1),(329.6,23.8,1.45),(293.7,25.2,1.2)]:tone(M,at(s),f,f,at(s+d)-at(s),.025,'saw',.25);tone(M,at(s),f/2,f/2,at(s+d)-at(s),.015,'saw',.25)
tone(S,at(22.3),880,440,.35,.03);thud(26.45,.24);tone(S,at(26.45),160,34,.9,.15);noise(S,at(26.45),.5,.12,'lowpass',2200);tone(S,at(26.5),620,560,.7,.02,'triangle')
for s in (26.95,27.25,27.5):tone(S,at(s),330,120,.13,.06)
for f,s,d in [(233,29.1,.32),(220,29.45,.32),(208,29.8,.2)]:tone(S,at(s),f,f*.93,d+.15,.035,'saw',.04)
tone(S,at(29.12),1568,1568,.5,.015)
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(V));duck=1-.3*np.clip(activity/.05,0,1);mix=np.clip(V+M*duck+S*np.where(activity>.025,.75,1),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'chili-lab-1080x1920.mp4')],check=True)
