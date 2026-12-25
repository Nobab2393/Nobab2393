from pathlib import Path
import numpy as np,json,subprocess
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;sr=24000;plan=json.loads((P/'work/timeline.json').read_text());A=np.array(plan['anchors']);N=round(plan['duration']*sr);voice=np.zeros(N,np.float32);bed=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);rng=np.random.default_rng(32);at=lambda t:float(np.interp(t,A[:,0],A[:,1]))
for v in plan['voices']:
 a=np.load(P/f"work/{v['id']}.npy");s=round(v['start']*sr);voice[s:s+len(a)]+=a*({'l1':1,'l2':1,'l3':.64,'l4':.86}[v['id']])
def add(dst,start,x):
 s=int(start*sr);e=min(N,s+len(x))
 if s>=0 and e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,dur,amp,end=None):
 t=np.arange(int(sr*dur))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*dur));add(dst,start,np.sin(ph)*amp*np.minimum(t/.012,1)*np.exp(-3*t/dur))
def noise(start,dur,amp,f=1500):
 t=np.arange(int(sr*dur))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(fx,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
def effect(t,k,v):
 if k=='step':noise(t,.08,.07,650);tone(fx,t,130,.12,.09,60)
 elif k in ('door','doorHit','clack'):noise(t,.2,.16,1000);tone(fx,t,120,.25,.12,40)
 elif k in ('belt','tik','pop'):
  tone(fx,t,2100 if k=='tik' else 1300,.12,.045,1500 if k=='tik' else 700)
  if k=='tik':tone(fx,t+.045,2500,.05,.035,1800)
 elif k=='zip':
  for j in range(14):noise(t+j*.022,.015,.05,4000)
  tone(fx,t,600,.32,.025,2600)
 elif k in ('wail','moan'):tone(fx,t,260,1.0,.025,150)
 elif k=='gulp':tone(fx,t,220,.16,.08,80)
 else:noise(t,.25,.04,1600)
cues=json.loads((P/'cues.json').read_text())
for c in cues['CUES']:effect(at(c['t']),c['type'],c.get('v',1))
for h in cues['HEART_T']:
 tone(fx,at(h),62,.16,.1,38);tone(fx,at(h)+.2,70,.14,.07,42)
t=np.arange(N)/sr;story=np.interp(t,A[:,1],A[:,0]);amb=signal.sosfilt(signal.butter(2,[350,1100],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(N));bed+=amb*.009
melody=[220,246.94,261.63,293.66,261.63,246.94,220,196]
for j,st in enumerate(np.arange(0,plan['duration']-.3,.75)):
 g=np.interp(st,A[:,1],A[:,0]);f=melody[j%len(melody)];tone(bed,st,f,.9,.018);tone(bed,st+.05,f*1.5,.65,.006)
# Silence is a bed-only cut, with the lizard's ticks retained.
f0=at(15.34);f1=at(16.5);f2=at(17.3);gate=np.ones(N);gate[(t>=f0)&(t<f1)]=0;m=(t>=f1)&(t<f2);gate[m]=(t[m]-f1)/(f2-f1);bed*=gate
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+bed*(1-.65*np.clip(energy/.05,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t',str(plan['duration']),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'chain-story-1080x1920-60fps.mp4')],check=True)
