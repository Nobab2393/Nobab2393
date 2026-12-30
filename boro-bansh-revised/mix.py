from pathlib import Path
import json,subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;I=json.loads((P/'work/timeline.json').read_text());sr=24000;N=round(I['duration']*sr);voice=np.zeros(N,np.float32);bed=np.zeros(N,np.float32);fx=np.zeros(N,np.float32)
for c in I['clips']:
 a=np.load(P/f"work/audio-{c['index']:02d}.npy");s=round(c['start']*sr);e=min(N,s+len(a));voice[s:e]+=a[:e-s]
def add(dst,at,a,end=None):
 s=max(0,round(at*sr));e=min(N,s+len(a),round(end*sr) if end is not None else N)
 if e>s:dst[s:e]+=a[:e-s]
def tone(at,dur,freq,amp,wave='sine',end=None,decay=4):
 n=int(sr*dur);t=np.arange(n)/sr;p=2*np.pi*freq*t;w=np.sin(p) if wave=='sine' else signal.sawtooth(p,.5) if wave=='triangle' else signal.sawtooth(p);a=amp*w*np.minimum(1,t/.02)*np.exp(-decay*t/dur);add(bed,at,a,end)
moods=[]
for e in I['events']:
 if e['type']=='mood' and (not moods or e['name']!=moods[-1]['name']):moods.append(e)
moods.append({'t':I['duration'],'name':'none'})
for i,m in enumerate(moods[:-1]):
 start=m['t'];end=moods[i+1]['t'];length=end-start;name=m['name'];n=max(0,round(length*sr));t=np.arange(n)/sr
 if name in ('mystery','rise') and n:
  drone=signal.sawtooth(2*np.pi*55*t)+signal.sawtooth(2*np.pi*82.9*t);drone=signal.sosfilt(signal.butter(3,380,fs=sr,output='sos'),drone);env=np.minimum(1,t/.6)*np.minimum(1,(length-t)/.12);add(bed,start,drone*env*.025,end)
 if name=='mystery':
  notes=[659.3,783.99,493.88,587.33,440];t0=start+.1;j=0
  while t0<end:tone(t0,1.8,notes[j%5],.033,end=end);tone(t0,1.8,notes[j%5]*2.01,.01,end=end);t0+=1.9;j+=1
 elif name=='rise':
  arp=[110,130.8,164.8,220,164.8,130.8];t0=start+.1;j=0
  while t0<end:tone(t0,.22,arp[j%6]*(2 if j%12>=6 else 1),.04,'triangle',end);t0+=max(.14,.3-(t0-start)*.03);j+=1
 elif name=='sad':
  notes=[293.66,349.23,440,392,349.23,329.63,293.66,261.63,293.66,349.23];ds=[1.3,1,1.6,1,1,1.2,1.8,1,1.2,2];t0=start+.1;j=0
  while t0<end:tone(t0,ds[j%10]+.3,notes[j%10],.025,'saw',end,1.2);t0+=ds[j%10];j+=1
for e in I['events']:
 if e['type']!='sfx':continue
 at=e['t'];kind=e['name'];dur=.7 if kind!='sting' else .9;t=np.arange(int(dur*sr))/sr;env=np.minimum(1,t/.015)*np.exp(-5*t/dur)
 if kind=='thud':
  phase=2*np.pi*130*.4/np.log(36/130)*(np.exp(np.log(36/130)*t/.4)-1);a=.22*np.sin(phase)*env
 elif kind=='sting':a=sum(signal.sawtooth(2*np.pi*f*t) for f in (466.2,493.9,233.1))*.05*env
 else:a=(np.sin(2*np.pi*1318.5*t)+np.sin(2*np.pi*1760*t))*.08*env
 add(fx,at,a)
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(voice));duck=1-.25*np.clip(activity/.05,0,1);mix=np.clip(voice+bed*duck+fx,-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'prithibir-sobcheye-boro-bansh-hands-voice-125x-1080x1920.mp4')],check=True)
