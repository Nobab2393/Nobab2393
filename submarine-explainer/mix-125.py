from pathlib import Path
import numpy as np,json,subprocess,imageio_ffmpeg
from scipy import signal
P=Path(__file__).resolve().parent;segments=json.loads((P/'work/segments-125.json').read_text());duration=segments[-1]['newEnd'];sr=24000;N=round(duration*sr);voice=np.zeros(N,np.float32);fx=np.zeros(N,np.float32);music=np.zeros(N,np.float32);rng=np.random.default_rng(742)
def map_time(t):
 seg=next((s for s in segments if t<s['oldEnd']),segments[-1]);return seg['newStart']+(t-seg['oldStart'])*(seg['newEnd']-seg['newStart'])/(seg['oldEnd']-seg['oldStart'])
def add(dst,start,x):
 if dst is not voice:start=map_time(start)
 s=max(0,int(start*sr));e=min(N,s+len(x))
 if e>s:dst[s:e]+=x[:e-s]
def tone(dst,start,f,dur,amp,end=None,typ='sine'):
 t=np.arange(max(1,int(sr*dur)))/sr;end=end or f;ph=2*np.pi*(f*t+(end-f)*t*t/(2*dur));w=np.sin(ph) if typ=='sine' else signal.sawtooth(ph,.5 if typ=='triangle' else 1.);add(dst,start,w*amp*np.minimum(t/.008,1)*np.exp(-4*t/dur))
def noise(dst,start,dur,amp,f):
 t=np.arange(max(1,int(sr*dur)))/sr;y=signal.sosfilt(signal.butter(2,[max(40,f*.6),min(sr*.48,f*1.4)],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(len(t)));add(dst,start,y*amp*np.minimum(t/.01,1)*np.exp(-4*t/dur))
for v in json.loads((P/'work/voices-125.json').read_text()):add(voice,v['start'],np.load(P/'work'/f"{v['id']}.npy"))
for e in json.loads((P/'work/events.json').read_text()):
 t,k,v=e['t'],e['name'],e.get('vol',1)
 if k in ('splash','flood','emerge','blast','hiss','whoosh','riser'):noise(fx,t,.6,.06*v,1400);tone(fx,t,190,.35,.02*v,65)
 elif k in ('bubble','pop'):tone(fx,t,360,.15,.035*v,700)
 elif k in ('bell','ping','chime'):tone(fx,t,1250,.6,.055*v,1200)
 elif k in ('gull','gasp','yum'):tone(fx,t,520,.3,.025*v,760,typ='triangle')
 elif k in ('click','lever','clank','thud','drop','crunch','chips','scrape','creak'):
  noise(fx,t,.13,.055*v,1500);tone(fx,t,180,.14,.025*v,80)
def hz(n):return 440*2**((n-69)/12)
for a,b,bpm,root,chords in [(0,7,108,45,[[0,7,12],[3,10,15]]),(7,19,104,45,[[0,7,12],[5,12,17],[3,10,15],[7,14,19]]),(19,31,112,47,[[0,7,12],[3,10,15]]),(31,43,80,42,[[0,3,7],[-2,1,5]]),(43,55,120,48,[[0,4,7],[5,9,12],[7,11,14],[5,9,12]]),(55,66,116,45,[[0,7,12],[8,15,20],[5,12,17],[7,14,19]]),(66,75,60,38,[[0,7,10]])]:
 step=60/bpm/4
 for i,t in enumerate(np.arange(a,b,step)):
  chord=chords[(i//16)%len(chords)]
  if i%4==0:tone(music,t,hz(root+chord[(i//4)%len(chord)]),step*3,.025,typ='triangle')
  if i%8==0:tone(music,t,hz(root-12),step*5,.027)
  if i%8==4 and a<66:noise(music,t,.04,.012,5500)
energy=signal.sosfilt(signal.butter(2,5,fs=sr,output='sos'),np.abs(voice));mix=np.clip(voice+fx+music*(1-.55*np.clip(energy/.055,0,1)),-.98,.98).astype('<f4');(P/'work/mix-125.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent-125.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix-125.f32'),'-t',str(duration),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(P/'submarine-explainer-voice-125x-native-2160x3840-60fps.mp4')],check=True)
