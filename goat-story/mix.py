from pathlib import Path
import numpy as np,json,subprocess
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;sr=24000;N=120*sr;timeline=json.loads((P/'work/timeline.json').read_text());A=np.array(timeline['anchors']);at=lambda t:float(np.interp(t,A[:,0],A[:,1]));voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);rng=np.random.default_rng(615)
for name,start in timeline['starts'].items():
 a=np.load(P/f'work/{name}.npy');s=round(start*sr);e=min(N,s+len(a));voice[s:e]+=a[:e-s]
def add(start,x):
 s=int(start*sr);e=min(N,s+len(x));
 if s>=0 and e>s:fx[s:e]+=x[:e-s]
def osc(start,f0,f1,dur,kind,gain,delay=0):
 t=np.arange(int(sr*dur))/sr;ph=2*np.pi*f0*t if f0==f1 else 2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*t/dur)-1);w=np.sin(ph) if kind=='sine' else signal.sawtooth(ph,.5) if kind=='triangle' else signal.square(ph) if kind=='square' else signal.sawtooth(ph);env=np.minimum(t/.008,1)*np.exp(-5*t/dur);add(start+delay,w*env*gain)
def burst(start,freq,dur,gain,kind='bandpass',delay=0):
 t=np.arange(int(sr*dur))/sr;x=rng.standard_normal(len(t));f=min(freq,sr*.4);co=[max(40,f*.65),min(f*1.35,sr*.48)] if kind=='bandpass' else f;y=signal.sosfilt(signal.butter(2,co,fs=sr,btype=kind,output='sos'),x);add(start+delay,y*np.minimum(t/.006,1)*np.exp(-5*t/dur)*gain)
def effect(st,k,v):
 o=lambda f,g,d,w,a,delay=0:osc(st,f,g,d,w,a*v,delay);b=lambda f,d,a,kind='bandpass',delay=0:burst(st,f,d,a*v,kind,delay)
 if k=='bleat':
  t=np.arange(int(sr*.95))/sr;freq=np.interp(t,[0,.12,.95],[330,420,300])+55*np.sin(2*np.pi*30*t);ph=2*np.pi*np.cumsum(freq)/sr;y=signal.sosfilt(signal.butter(2,[850,1350],fs=sr,btype='bandpass',output='sos'),signal.sawtooth(ph));add(st,y*np.minimum(t/.05,1)*np.minimum((.95-t)/.35,1)*.16*v)
 elif k=='shutter':b(3200,.03,.12,'highpass');b(2400,.04,.1,'highpass',.07)
 elif k=='ding':o(1320,1300,.35,'sine',.07);o(1760,1740,.4,'sine',.05,.11)
 elif k=='bell':o(2350,2300,.55,'triangle',.055);o(3500,3450,.4,'sine',.03)
 elif k in ('tick','tock'):b(2000 if k=='tick' else 1100,.04,.13)
 elif k=='buzz':o(95,90,.22,'square',.035);o(95,90,.22,'square',.035,.3)
 elif k=='sting':o(260,90,.9,'saw',.06);o(392,130,.9,'saw',.04);b(2000,.7,.1)
 elif k=='paper':b(3800,.22,.11,'highpass');b(2600,.18,.08,'bandpass',.12)
 elif k in ('thud','step','stamp'):
  f0,f1,d,v0,ff=(140,45,.3,.2,300) if k=='thud' else (110,50,.16,.13,500) if k=='step' else (170,40,.35,.22,1200);o(f0,f1,d,'sine',v0);b(ff,.08,.09,'lowpass')
 elif k=='whoosh':b(1000,.4,.1)
for e in json.loads((P/'work/events.json').read_text()):effect(at(e['t']),e['s'],e.get('v',1))
# Continuous market and room ambience modeled on the code, gated around the freeze.
noise=rng.standard_normal(N);market=signal.sosfilt(signal.butter(2,[500,1400],fs=sr,btype='bandpass',output='sos'),noise);hum=signal.sosfilt(signal.butter(2,240,fs=sr,btype='lowpass',output='sos'),noise);t=np.arange(N)/sr;story=np.interp(t,A[:,1],A[:,0]);m=np.select([story<20,story<26,story<33,story<45,story<50,story<51,story<55,story<58,story<70,story<91,story<94,story<100,story<118],[.55,.08,.3,0,0,0,0,0,0,0,.18,0,.55],default=.2);h=np.select([story<20,story<26,story<33,story<45,story<50,story<51,story<55,story<58,story<70,story<91,story<94,story<100,story<118],[0,.1,.04,.12,.2,0,.2,.32,.12,.14,.05,.06,0],default=0);fx+=market*m*.035*(.7+.15*np.sin(2*np.pi*.31*t))+hum*h*.035;fx[int(50*sr):int(51*sr)]=0;voice[int(50*sr):int(51*sr)]=0
mix=np.clip(voice+fx,-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'goat-story-small-subtitles-1080x1920.mp4')],check=True)
