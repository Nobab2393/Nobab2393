from pathlib import Path
import numpy as np,json,subprocess
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;sr=24000;show=json.loads((P/'show.json').read_text());N=round(np.ceil(show['dur']*60)/60*sr);voice=np.zeros(N,np.float32);music=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);rng=np.random.default_rng(54)
for v in json.loads((P/'work/voices.json').read_text()):
 a=np.load(P/f"work/{v['id']}.npy");s=round(v['start']*sr);e=min(s+len(a),N);voice[s:e]+=a[:e-s]
def add(dst,start,x):
 s=int(start*sr);e=min(N,s+len(x))
 if s>=0 and e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,dur,amp,end=None,typ='sine'):
 t=np.arange(int(sr*dur))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*dur));w=np.sin(ph) if typ=='sine' else signal.sawtooth(ph,.5);add(dst,start,w*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
def noise(start,dur,amp,f=2000):
 t=np.arange(int(sr*dur))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.65),min(sr*.48,f*1.3)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(fx,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
def applause(st,dur,vol):
 for _ in range(int(dur*25)):
  d=rng.uniform(0,dur);noise(st+d,rng.uniform(.025,.06),vol*float(np.sin(np.pi*d/dur))**.6,rng.uniform(1600,3400))
def laugh(st,dur,vol):
 for _ in range(7):
  f=rng.uniform(140,310);phase=rng.uniform(0,.3)
  for j in range(int(dur/.35)):
   t0=st+phase+j*rng.uniform(.27,.38);tone(fx,t0,f,.19,vol*rng.uniform(.15,.4),f*1.16,typ='triangle')
for e in show['ev']:
 if e['n']!='sfx':continue
 t=e['t'];k=e.get('s','')
 if k=='applause':applause(t,2.6,.055)
 elif k in ('laugh','chuckle'):laugh(t,2.3 if k=='laugh' else .8,.035)
 elif k in ('thud','slam'):noise(t,.2,.12,500);tone(fx,t,100,.3,.12,40)
 elif k=='rimshot':
  for dt in [0,.28,.56]:noise(t+dt,.1,.12,2400);tone(fx,t+dt,140,.14,.10,70)
 elif k=='cricket':
  for j in range(6):tone(fx,t+j*.09,4200,.05,.025)
 elif k=='zing':tone(fx,t,900,.18,.07,300)
 elif k in ('pop','grab'):tone(fx,t,500,.12,.06,900)
 elif k in ('whoosh','gasp','creak'):noise(t,.35,.06,1200)
levels=sorted([e for e in show['ev'] if e['n']=='music'],key=lambda a:a['t']);scale=[130.81,155.56,174.61,196,233.08,196,174.61,155.56]
for i,t in enumerate(np.arange(0,show['dur'],.45)):
 lv=0
 for e in levels:
  if e['t']<=t:lv=e.get('k',0)
  else:break
 if lv:tone(music,t,scale[i%8],.35,.055*lv,typ='triangle')
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.6*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t',str(np.ceil(show['dur']*60)/60),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'donkey-final-1080x1920-60fps.mp4')],check=True)
