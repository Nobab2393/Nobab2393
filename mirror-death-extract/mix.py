#!/usr/bin/env python3
"""Fit substitute Bengali narration to the original timeline and synthesize its sound cues."""
from pathlib import Path
import json,subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;info=json.loads((P/'work/timeline.json').read_text());sr=24000;N=round(np.ceil(info['duration']*24)/24*sr);t=np.arange(N)/sr;rng=np.random.default_rng(442);ff=imageio_ffmpeg.get_ffmpeg_exe();voice=np.zeros(N,np.float32)
groups=[(0,2),(3,4),(5,7),(8,11),(12,12),(13,13),(14,15),(16,18),(19,21)];rates=[]
for i,(first,last) in enumerate(groups,1):
 p=P/f'audio/{i:02}.mp3'; lines=info['lines'];start=lines[first]['start'];end=lines[last]['end'];raw=subprocess.run([ff,'-v','error','-i',str(p),'-ar',str(sr),'-ac','1','-f','f32le','-'],check=True,capture_output=True).stdout;dur=len(raw)/4/sr;rate=max(1.,dur/max(.2,end-start-.10));rates.append(round(rate,3));raw=subprocess.run([ff,'-v','error','-i',str(p),'-af',f'atempo={rate:.6f}','-ac','1','-ar',str(sr),'-f','f32le','-'],check=True,capture_output=True).stdout;a=np.frombuffer(raw,'<f4');a=a[:round((end-start)*sr)];s=round(start*sr);e=min(N,s+len(a));voice[s:e]+=a[:e-s]
print('Narration tempo factors',rates);(P/'work/audio-rates.json').write_text(json.dumps(rates))
saw=lambda f:signal.sawtooth(2*np.pi*f*t).astype(np.float32);lp=lambda x,f:signal.sosfilt(signal.butter(3,f,fs=sr,output='sos'),x).astype(np.float32)
drone=lp(saw(55)+saw(58.3),220)*.045;pad=(np.sin(2*np.pi*233.1*t)+np.sin(2*np.pi*220*t))*(.015+.010*np.sin(2*np.pi*.22*t));bed=drone+pad;fx=np.zeros(N,np.float32)
def add(at,a):
 s=max(0,round(at*sr));e=min(N,s+len(a));
 if e>s:fx[s:e]+=a[:e-s]
def tone(at,f0,f1,dur,gain,kind='sine'):
 n=int(sr*dur);u=np.arange(n)/sr;phase=2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*u/dur)-1) if f0!=f1 else 2*np.pi*f0*u;w=np.sin(phase) if kind=='sine' else signal.sawtooth(phase) if kind=='saw' else signal.sawtooth(phase,.5);add(at,w*np.minimum(1,u/.008)*np.exp(-5*u/dur)*gain)
def burst(at,dur,freq,kind,gain):
 n=int(dur*sr);u=np.arange(n)/sr;x=rng.standard_normal(n);f=[freq*.7,min(freq*1.3,sr*.45)] if kind=='bandpass' else freq;sig=signal.sosfilt(signal.butter(2,f,fs=sr,btype=kind,output='sos'),x);add(at,sig*np.minimum(1,u/.01)*np.exp(-4*u/dur)*gain)
for s in info['sfx']:
 at=s['t'];k=s['kind'];dur=s.get('dur',1)
 if k=='crack':
  for j in range(4):burst(at+j*.07,.05,1200+j*300,'highpass',.13)
  tone(at,110,38,.4,.20)
 elif k=='stab':tone(at,98,49,.9,.09,'saw');tone(at,103,52,.9,.06,'saw')
 elif k=='gulp':tone(at,240,110,.16,.05);burst(at,.05,900,'bandpass',.04)
 elif k=='rope':
  for j in range(6):burst(at+j*dur/6,dur/6,1500+j%3*500,'bandpass',.04)
 elif k=='burn':
  burst(at,dur,2600,'highpass',.025)
  for j in range(16):burst(at+float(rng.random())*dur,.035,1800,'highpass',.035)
 elif k=='whoosh':burst(at,.7,1200,'bandpass',.085)
 elif k=='whisper':burst(at,dur,3600,'bandpass',.025)
 elif k=='screech':
  for f in [1568,1661,784]:tone(at,f,f*1.5,dur,.025,'saw')
 elif k=='thud':tone(at,90,30,.35,.18);burst(at,.12,400,'lowpass',.10)
if info['ticks']:
 a,b=info['ticks'];
 for i,v in enumerate(np.arange(a,b,.5)):tone(v,1250 if i%2 else 1700,1250 if i%2 else 1700,.05,.017,'triangle')
if info['breath']:
 a,b=info['breath'];
 for v in np.arange(a,b,2.4):burst(v,.95,700,'bandpass',.02);burst(v+1.15,.95,800,'bandpass',.02)
for a,b in info['mute']:
 s=max(0,int(a*sr));e=min(N,int(b*sr));bed[s:e]=0;fx[s:e]=0
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(voice));duck=1-.35*np.clip(activity/.055,0,1);mix=np.clip(voice+bed*duck+fx*np.where(activity>.025,.72,1),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'mirror-of-death-part1-1080x1920.mp4')],check=True)
