from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;sr=24000;N=round(57.6*sr);voice=np.zeros(N,np.float32);babble=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(781)
def add(dst,start,x):
 s=max(0,int(start*sr));e=min(N,s+len(x))
 if e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,dur,amp,end=None,typ='sine'):
 t=np.arange(max(1,int(sr*dur)))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*dur));w=np.sin(ph) if typ=='sine' else signal.sawtooth(ph,.5 if typ=='triangle' else 1.);add(dst,start,w*amp*np.minimum(t/.008,1)*np.exp(-4*t/dur))
def noise(dst,start,dur,amp,f):
 t=np.arange(max(1,int(sr*dur)))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(dst,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
for v in json.loads((P/'work/voices.json').read_text()):add(voice,v['start'],np.load(P/'work'/f"{v['id']}.npy"))
for e in json.loads((P/'work/events.json').read_text()):
 t=e['t'];k=e['k'];v=e.get('v',1)
 if k=='voice':
  # Nonverbal formant-filtered cartoon babble; not spoken words.
  d=max(.05,min(.35,e.get('d',.12)));x=np.arange(int(sr*d))/sr;base=128 if e.get('who')=='narr' else 104;pitch=base*(.92+rng.random()*.2);s=signal.sawtooth(2*np.pi*pitch*x);fs=(450,900) if e.get('p')==1 else (320,2300) if e.get('p')==2 else (750,1300);y=np.zeros_like(x)
  for f in fs:y+=signal.sosfilt(signal.butter(2,[f*.9,f*1.1],fs=sr,btype='bandpass',output='sos'),s)
  env=np.minimum(x/.015,1)*np.minimum((d-x)/.04,1);add(babble,t,y*env*.11*min(1,v+.3))
 elif k in ('step','stepRun'):tone(fx,t,120,.09,.035*v,55);noise(fx,t,.07,.025*v,500)
 elif k in ('punch','kick','heavy','thud','slam'):tone(fx,t,160,.28,.12*v,40);noise(fx,t,.18,.1*v,600)
 elif k in ('whoosh','flutter','gasp'):noise(fx,t,.3,.055*v,1300)
 elif k in ('plate','clatter','bead'):
  for j,f in enumerate((1200,1600,2100)):tone(fx,t+j*.075,f,.24,.035*v)
 elif k=='bark':
  for j in range(2):tone(fx,t+j*.19,250,.15,.04*v,130,typ='saw')
 elif k=='laugh':
  for j in range(5):tone(fx,t+j*.13,240,.1,.03,180,typ='triangle')
 elif k=='m_kick':tone(music,t,130,.2,.045,42)
 elif k=='m_snare':noise(music,t,.1,.022,1800)
 elif k=='m_hat':noise(music,t,.04,.012*v,7000)
 elif k=='m_bass':tone(music,t,261.63*2**(e.get('p',-24)/12),.3,.028,typ='triangle')
 elif k=='m_pluck':tone(music,t,261.63*2**(e.get('p',0)/12),.25,.014*v,typ='triangle')
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice)+np.abs(babble));mix=np.clip(voice+babble+fx+music*(1-.55*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t','57.6','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'momo-original-native-2160x3840-60fps.mp4')],check=True)
