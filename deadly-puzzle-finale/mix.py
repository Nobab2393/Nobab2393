#!/usr/bin/env python3
"""Mix the full dialogue with source-inspired procedural score and effects."""
from pathlib import Path
import json,subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;info=json.loads((P/'work/timeline.json').read_text());sr=24000;N=int(np.ceil(info['duration']*sr));t=np.arange(N)/sr;rng=np.random.default_rng(372);voice=np.zeros(N,np.float32)
for i,g in enumerate(info['groups'],1):
 a=np.load(P/f'work/audio-{i:02}.npy');s=round(g['start']*sr);e=min(N,s+len(a));voice[s:e]+=a[:e-s]
layer=info['layers'];lt=np.arange(len(layer))/10;levels=lambda k:np.interp(t,lt,[x[k] for x in layer]).astype(np.float32);saw=lambda f:signal.sawtooth(2*np.pi*f*t).astype(np.float32);low=lambda x,f:signal.sosfilt(signal.butter(3,f,fs=sr,output='sos'),x).astype(np.float32)
drone=low(.4*saw(49)+.4*saw(49.6)+.25*np.sin(2*np.pi*98.3*t),170);music=low(sum(.12*saw(f) for f in (110,116.54,164.81,233.08)),520)*(.7+.3*np.sin(2*np.pi*4.2*t));score=.075*levels('drone')*drone+.1*levels('music')*music;fx=np.zeros(N,np.float32)
def add(at,a):
 s=max(0,round(at*sr));e=min(N,s+len(a));
 if e>s:fx[s:e]+=a[:e-s]
def tone(at,f0,f1,dur,gain,kind='sine'):
 n=int(sr*dur);u=np.arange(n)/sr;phase=2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*u/dur)-1) if f0!=f1 else 2*np.pi*f0*u;w=np.sin(phase) if kind=='sine' else signal.square(phase) if kind=='square' else signal.sawtooth(phase,.5);add(at,w*np.minimum(1,u/.008)*np.exp(-6*u/dur)*gain)
def burst(at,dur,freq,kind,gain):
 n=int(dur*sr);u=np.arange(n)/sr;x=rng.standard_normal(n);freqs=[freq*.7,min(freq*1.3,sr*.45)] if kind=='bandpass' else freq;sos=signal.butter(2,freqs,fs=sr,btype=kind,output='sos');add(at,signal.sosfilt(sos,x)*np.exp(-6*u/dur)*gain)
for ev in info['sfx']:
 at=ev['t'];k=ev['type']
 if k=='thud':tone(at,95,28,.55,.17);burst(at,.35,500,'lowpass',.10)
 elif k=='heart':tone(at,62,38,.14,.09);tone(at+.19,56,34,.16,.07)
 elif k=='drop':tone(at,240,26,1.6,.16);burst(at,1.2,700,'bandpass',.08)
 elif k=='doorUnlock':burst(at,.7,1200,'bandpass',.10);tone(at+.4,110,32,.55,.16);burst(at+.4,.4,400,'lowpass',.14)
 elif k=='sealLock':burst(at,1.0,600,'lowpass',.18);tone(at,85,23,.8,.22)
 elif k=='drumDrop':tone(at,125,24,1,.3);burst(at,.7,600,'lowpass',.21)
 elif k=='slide':burst(at,.65,1200,'bandpass',.07);tone(at,330,660,.5,.025)
 elif k=='clap':burst(at,.17,2200,'bandpass',.18);tone(at,550,280,.09,.05)
 elif k=='laugh':
  for i in range(4):tone(at+i*.2,210-i*8,120,.17,.05);tone(at+i*.2,440,290,.14,.018)
 elif k=='glitch':
  for i in range(9):tone(at+i*.05,float(rng.uniform(200,3000)),float(rng.uniform(100,2100)),.045,.025,'square');burst(at+i*.05+.02,.04,3500,'highpass',.025)
 elif k=='whisper':
  a=np.load(P/'work/audio-08.npy');add(at,a*.48)
 elif k=='flat':tone(at,1000,1000,1.5,.045)
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(voice));duck=1-.38*np.clip(activity/.055,0,1);mix=np.clip(voice+score*duck+fx*np.where(activity>.025,.72,1),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'deadly-puzzle-grand-finale-1080x1920.mp4')],check=True)
