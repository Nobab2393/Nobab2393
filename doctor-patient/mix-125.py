from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;sr=24000;sc=json.loads((P/'work/scenario.json').read_text());tl=json.loads((P/'work/timeline-125.json').read_text());duration=tl['duration'];N=round(duration*sr);voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(515)
def add(dst,start,x):
 s=max(0,int(start*sr));e=min(N,s+len(x))
 if e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,secs,amp,end=None,tri=False):
 t=np.arange(max(1,int(sr*secs)))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*secs));w=signal.sawtooth(ph,.5) if tri else np.sin(ph);add(dst,start,w*amp*np.minimum(t/.008,1)*np.exp(-4*t/secs))
def noise(dst,start,secs,amp,f):
 t=np.arange(max(1,int(sr*secs)))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(dst,start,y*amp*np.minimum(t/.01,1)*np.exp(-3*t/secs))
for v in json.loads((P/'work/voices-125.json').read_text()):add(voice,v['start'],np.load(P/'work'/f"{v['id']}.npy"))
for e in sc['sfx']+json.loads((P/'work/steps-125.json').read_text()):
 t,k,v=np.interp(e['t'],[a[0] for a in tl['anchors']],[a[1] for a in tl['anchors']]),e['name'],e.get('vol',1)
 if k=='step':tone(fx,t,110,.09,.025*v,55);noise(fx,t,.07,.022*v,500)
 elif k in ('slam','doorSlam','thud'):tone(fx,t,120,.4,.07*v,40);noise(fx,t,.3,.06*v,600)
 elif k in ('whoosh','doorSwish','gasp'):noise(fx,t,.25,.035*v,1400)
 elif k in ('chair','stool','paper','doorOpen'):noise(fx,t,.25,.03*v,2200 if k=='paper' else 850);tone(fx,t,250,.2,.015*v,180)
scale=[0,2,4,7,9,12,14,16];bass=[0,0,7,7,9,9,5,7];mel=[0,3,2,4,1,5,3,2,6,4,2,3,1,0,2,4]
def hz(semi,octave=1):return 130.81*octave*2**(semi/12)
for s,t in enumerate(np.arange(0,duration,.27)):
 if s%2==0:tone(music,t,hz(bass[(s//2)%8]),.22,.022,tri=True)
 if s%4!=3:tone(music,t,hz(scale[mel[s%16]],2),.18,.015)
 if s%8==4:tone(music,t+.02,hz(scale[(mel[s%16]+2)%8],4),.1,.009)
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.55*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix-125.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent-125.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix-125.f32'),'-t',str(duration),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'doctor-patient-voice-125x-1080x1920-60fps.mp4')],check=True)
