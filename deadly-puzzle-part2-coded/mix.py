#!/usr/bin/env python3
"""Render score and timed cues against the supplied Part 2 story timeline."""
from pathlib import Path
import json,subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;info=json.loads((P/'work/timeline.json').read_text());sr=24000;N=int(np.ceil(info['duration']*sr));t=np.arange(N)/sr;rng=np.random.default_rng(827);voice=np.zeros(N,np.float32)
for i,g in enumerate(info['groups'],1):
 a=np.load(P/f'work/audio-{i:02}.npy');s=round(g['start']*sr);e=min(N,s+len(a));voice[s:e]+=a[:e-s]
layer=info['layers'];lt=np.arange(len(layer))/10
levels=lambda k:np.interp(t,lt,[x[k] for x in layer]).astype(np.float32)
saw=lambda f:signal.sawtooth(2*np.pi*f*t).astype(np.float32)
low=lambda x,f:signal.sosfilt(signal.butter(3,f,fs=sr,output='sos'),x).astype(np.float32)
drone=low(.4*saw(49)+.4*saw(49.6)+.25*np.sin(2*np.pi*98.3*t),170);music=low(sum(.12*saw(f) for f in (110,116.54,164.81,233.08)),520)*(.7+.3*np.sin(2*np.pi*4.2*t));noise=rng.standard_normal(N).astype(np.float32);hiss=signal.sosfilt(signal.butter(2,3200,fs=sr,btype='highpass',output='sos'),noise).astype(np.float32)
tm=info['times'];laser=(np.sin(2*np.pi*(570*t+20*np.sin(t*.5)))+.4*np.sin(2*np.pi*1150*t))*.009*(t>=tm['cut2'])*(t<tm['black']);score=.075*levels('drone')*drone+.10*levels('music')*music+.015*levels('hiss')*hiss+laser;fx=np.zeros(N,np.float32)
def add(at,a):
 s=max(0,round(at*sr));e=min(N,s+len(a));
 if e>s:fx[s:e]+=a[:e-s]
def tone(at,f0,f1,dur,gain,kind='sine'):
 n=int(sr*dur);u=np.arange(n)/sr;phase=2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*u/dur)-1) if f0!=f1 else 2*np.pi*f0*u;w=np.sin(phase) if kind=='sine' else signal.square(phase) if kind=='square' else signal.sawtooth(phase,.5);add(at,w*np.minimum(1,u/.008)*np.exp(-6*u/dur)*gain)
def burst(at,dur,freq,kind,gain):
 n=int(dur*sr);u=np.arange(n)/sr;x=rng.standard_normal(n);freqs=[freq*.7,min(freq*1.3,sr*.45)] if kind=='bandpass' else freq;sos=signal.butter(2,freqs,fs=sr,btype=kind,output='sos');add(at,signal.sosfilt(sos,x)*np.exp(-6*u/dur)*gain)
for ev in info['sfx']:
 at=ev['t'];k=ev['type']
 if k in ('thud','crash'):
  tone(at,95,28,.55,.22 if k=='thud' else .27);burst(at,.35 if k=='thud' else 1.1,500,'lowpass',.13 if k=='thud' else .2)
 elif k=='heart':tone(at,62,38,.14,.09);tone(at+.19,56,34,.16,.07)
 elif k in ('tick','tock'):tone(at,2300 if k=='tick' else 1500,1900 if k=='tick' else 1200,.025,.018,'square')
 elif k=='alarm':tone(at,1900,1900,.08,.017)
 elif k=='siren':tone(at,900,1450,.23,.032)
 elif k=='laser':tone(at,1700,600,1,.032)
 elif k=='buzz':tone(at,380,120,.16,.028,'square')
 elif k=='drop':tone(at,240,26,1.6,.16);burst(at,1.2,700,'bandpass',.08)
 elif k=='slide':burst(at,.8,800,'bandpass',.1);tone(at,100,45,.8,.08)
 elif k=='laugh':
  for i in range(4):tone(at+i*.2,210-i*8,120,.17,.05);tone(at+i*.2,440,290,.14,.018)
 elif k=='glitch':
  for i in range(9):tone(at+i*.05,float(rng.uniform(200,3000)),float(rng.uniform(100,2100)),.045,.025,'square');burst(at+i*.05+.02,.04,3500,'highpass',.025)
 elif k=='flat':tone(at,1000,1000,1.5,.06)
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(voice));duck=1-.38*np.clip(activity/.055,0,1);mix=np.clip(voice+score*duck+fx*np.where(activity>.025,.72,1),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'deadly-puzzle-part2-code-version-1080x1920.mp4')],check=True)
