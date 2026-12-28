from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;sr=24000;N=56*sr;voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(781)
def add(dst,start,x):
 s=max(0,int(start*sr));e=min(N,s+len(x))
 if e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,dur,amp,end=None,typ='sine'):
 t=np.arange(int(sr*dur))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*dur));w=np.sin(ph) if typ=='sine' else signal.sawtooth(ph,.5);add(dst,start,w*amp*np.minimum(t/.008,1)*np.exp(-4*t/dur))
def noise(start,dur,amp,f):
 t=np.arange(int(sr*dur))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(fx,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
for v in json.loads((P/'work/voices.json').read_text()):add(voice,v['start'],np.load(P/'work'/f"{v['id']}.npy"))
for e in json.loads((P/'work/events.json').read_text()):
 t=e['t'];k=e['kind'];v=e.get('v',1)
 if k=='step':tone(fx,t,120,.09,.035*v,55);noise(t,.07,.025*v,500)
 elif k in ('punch','doorKick','slam','thud','stool'):tone(fx,t,160,.28,.12*v,40);noise(t,.18,.1*v,600)
 elif k in ('whoosh','pull','gasp','chew'):noise(t,.3 if k!='chew' else .1,.055*v,1300)
 elif k in ('bell','clink','clatter','tada'):
  for j,f in enumerate((1200,1600,2100)):tone(fx,t+j*.075,f,.24,.04*v)
 elif k in ('sting','bonk','pop','gulp'):tone(fx,t,520,.28,.07*v,160)
 elif k=='woof':
  for j in range(2):tone(fx,t+j*.25,250,.18,.055,130,typ='triangle')
 elif k in ('laugh','giggle'):
  for j in range(5):tone(fx,t+j*.13,240 if k=='laugh' else 700,.1,.025,180 if k=='laugh' else 900,typ='triangle')
def hz(m):return 440*2**((m-69)/12)
for a,b,bpm,root,scale in [(0,12,112,60,[0,2,4,7,9]),(12,30,122,57,[0,3,5,7,10]),(30,36,172,62,[0,3,5,7,10]),(36,50,100,55,[0,2,4,7,9]),(50,56,92,60,[0,2,4,7,9])]:
 step=60/bpm/2
 for i,t in enumerate(np.arange(a,b,step)):
  tone(music,t,hz(root+scale[i%5]),step*.85,.02,typ='triangle')
  if i%2==0:tone(music,t,hz(root-12+[0,7,5,7][(i//2)%4]),step*1.5,.028,typ='triangle')
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.6*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-t','56','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'momo-wig-native-2160x3840-60fps.mp4')],check=True)
