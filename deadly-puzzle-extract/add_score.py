#!/usr/bin/env python3
"""Create source-inspired procedural suspense layers/effects and mix under narration."""
from pathlib import Path
import json, subprocess, os
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent
info=json.loads((P/'work/timeline.json').read_text()); sr=24000; N=round(info['duration']*sr); t=np.arange(N)/sr
rng=np.random.default_rng(2393)
# The source describes detuned low drones, trembling dissonant tones and rising gas hiss.
def saw(freq): return signal.sawtooth(2*np.pi*freq*t).astype(np.float32)
def low(x,f): return signal.sosfilt(signal.butter(3,f,fs=sr,output='sos'),x).astype(np.float32)
layer=info['layers']; lt=np.arange(len(layer))/10
levels=lambda key: np.interp(t,lt,[v[key] for v in layer]).astype(np.float32)
drone=low(.4*saw(49)+.4*saw(49.6)+.25*np.sin(2*np.pi*98.3*t),170)
music=low(sum(.12*saw(f) for f in (110,116.54,164.81,233.08)),520)*(.7+.3*np.sin(2*np.pi*4.2*t))
noise=rng.standard_normal(N).astype(np.float32)
hiss=signal.sosfilt(signal.butter(2,3200,fs=sr,btype='highpass',output='sos'),noise).astype(np.float32)
bed=.075*levels('drone')*drone + .10*levels('music')*music + .015*levels('hiss')*hiss
fx=np.zeros(N,dtype=np.float32)
def tone(at,typ,f0,f1,dur,gain):
 n=int(sr*dur); u=np.arange(n)/sr; phase=2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*u/dur)-1) if f0!=f1 else 2*np.pi*f0*u
 wave={'sine':lambda:np.sin(phase),'square':lambda:signal.square(phase),'triangle':lambda:signal.sawtooth(phase,.5)}[typ]()
 env=np.minimum(1,u/.008)*np.exp(-6*u/dur); add(at,wave*env*gain)
def add(at,a):
 start=max(0,round(at*sr)); end=min(N,start+len(a));
 if end>start: fx[start:end]+=a[:end-start]
def burst(at,dur,freq,kind,gain):
 n=int(dur*sr);u=np.arange(n)/sr;x=rng.standard_normal(n);sos=signal.butter(2,[freq*.7,min(freq*1.3,sr*.45)] if kind=='bandpass' else freq,fs=sr,btype=kind,output='sos');add(at,signal.sosfilt(sos,x)*np.exp(-6*u/dur)*gain)
for e in info['sfx']:
 a=e['t'];k=e['type']
 if k=='thud': tone(a,'sine',95,28,.55,.22);burst(a,.35,500,'lowpass',.12)
 elif k=='heart': tone(a,'sine',62,38,.14,.10);tone(a+.19,'sine',56,34,.16,.075)
 elif k in ('tick','tock'): tone(a,'square',2300 if k=='tick' else 1500,1900 if k=='tick' else 1200,.025,.018)
 elif k=='alarm': tone(a,'sine',1900,1900,.08,.018)
 elif k=='drop': tone(a,'sine',240,26,1.6,.16);tone(a,'triangle',700,300,1.4,.025);burst(a,1.2,700,'bandpass',.09)
 elif k=='slide': burst(a,.6,1200,'bandpass',.06);tone(a,'sine',330,660,.5,.026)
 elif k=='glitch':
  for i in range(9): tone(a+i*.05,'square',float(rng.uniform(200,3000)),float(rng.uniform(100,2100)),.045,.025);burst(a+i*.05+.02,.04,3500,'highpass',.025)
 elif k=='flat': tone(a,'sine',1000,1000,1.5,.06)
# Keep speech forward with gently smoothed speech-dependent ducking.
voice=np.fromfile(P/'work/narration.f32',dtype='<f4')[:N];voice=np.pad(voice,(0,max(0,N-len(voice))))
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(voice));duck=1-.38*np.clip(activity/.055,0,1)
mix=voice+bed*duck+fx*np.where(activity>.025,.72,1); mix=np.clip(mix,-.98,.98).astype('<f4');(P/'work/scored-audio.f32').write_bytes(mix.tobytes())
ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/os.environ.get('INPUT_VIDEO','deadly-puzzle-part1-1080x1920.mp4')),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/scored-audio.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/os.environ.get('OUTPUT_VIDEO','deadly-puzzle-part1-with-score-1080x1920.mp4'))],check=True)
