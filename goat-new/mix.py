from pathlib import Path
import numpy as np,json,subprocess
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;sr=24000;plan=json.loads((P/'work/timeline.json').read_text());A=np.array(plan['anchors']);N=round(plan['duration']*sr);voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(618)
for x in plan['voices']:
 a=np.load(P/f"work/{x['id']}.npy");s=round(x['start']*sr);voice[s:s+len(a)]+=a
at=lambda t:float(np.interp(t,A[:,0],A[:,1]))
def add(dst,start,x):
 s=int(start*sr);e=min(N,s+len(x))
 if s>=0 and e>s:dst[s:e]+=x[:e-s]
def tone(start,f,dur,amp,dst=fx):
 t=np.arange(int(sr*dur))/sr;add(dst,start,amp*np.sin(2*np.pi*f*t)*np.minimum(t/.01,1)*np.exp(-4*t/dur))
def noise(start,dur,amp,freq=2000):
 t=np.arange(int(sr*dur))/sr;x=rng.standard_normal(len(t));y=signal.sosfilt(signal.butter(2,[max(60,freq*.6),min(sr*.48,freq*1.4)],fs=sr,btype='bandpass',output='sos'),x);add(fx,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
for st,k,v in json.loads((P/'work/events.json').read_text()):
 st=at(st);v=v or 1
 if k in ('ding','bell','notif','counter','cuff'):tone(st,{'ding':1200,'bell':1500,'notif':900,'counter':700,'cuff':1050}[k],.2,.05*v)
 elif k in ('tick','tock','shutter','flash','clink','flip','paper','chew'):noise(st,.08,.06*v,2800)
 elif k in ('bleat',):
  t=np.arange(int(sr*.6))/sr;f=330+70*np.sin(2*np.pi*8*t);y=signal.sawtooth(2*np.pi*np.cumsum(f)/sr);add(fx,st,y*np.minimum(t/.04,1)*np.exp(-3*t/.6)*.045*v)
 elif k in ('thud','sting','jingle','screw','lift','door','bus','melt','ooh','gasp','whoosh','pop','cha'):noise(st,.3,.05*v,800);tone(st,130,.25,.05*v)
t=np.arange(N)/sr;story=np.interp(t,A[:,1],A[:,0]);amb=signal.sosfilt(signal.butter(2,[400,1300],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(N));mask=np.where((story<46.3)|((story>=56)&(story<60.3))|((story>=98.5)&(story<121)),1,.3);fx+=amb*.008*mask
scale=[130.81,146.83,164.81,196,220,196,164.81,146.83]
for j,st in enumerate(np.arange(0,plan['duration']-.2,.7)):
 g=np.interp(st,A[:,1],A[:,0]);on=not(46.3<=g<56 or 65<=g<98.5 or g>=119.8)
 if on:tone(st,scale[j%8],.54,.02,music)
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.6*np.clip(energy/.05,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'goat-new-1080x1920.mp4')],check=True)
