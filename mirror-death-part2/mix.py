#!/usr/bin/env python3
"""Mix generated speech and source-inspired horror cues, with an exact background mute window."""
from pathlib import Path
import json,subprocess
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent;info=json.loads((P/'work/timeline.json').read_text());sr=24000;N=round(np.ceil(info['duration']*24)/24*sr);t=np.arange(N)/sr;rng=np.random.default_rng(781);voice=np.zeros(N,np.float32)
for i,g in enumerate(info['groups'],1):
 a=np.load(P/f'work/audio-{i:02}.npy');s=round(g['start']*sr);e=min(N,s+len(a));voice[s:e]+=a[:e-s]
whisper=np.load(P/'work/audio-07.npy');s=round(info['times']['word']*sr);e=min(N,s+len(whisper));voice[s:e]+=whisper[:e-s]*.55
layer=info['layers'];lt=np.arange(len(layer))/10;levels=lambda k:np.interp(t,lt,[x[k] for x in layer]).astype(np.float32);saw=lambda f:signal.sawtooth(2*np.pi*f*t).astype(np.float32);low=lambda x,f:signal.sosfilt(signal.butter(3,f,fs=sr,output='sos'),x).astype(np.float32)
drone=low(.4*saw(49)+.4*saw(49.6)+.25*np.sin(2*np.pi*98.3*t),170);music=low(sum(.12*saw(f) for f in (110,116.54,164.81,233.08)),520)*(.7+.3*np.sin(2*np.pi*4.2*t));bed=.075*levels('drone')*drone+.1*levels('music')*music;fx=np.zeros(N,np.float32)
def add(at,a):
 s=max(0,round(at*sr));e=min(N,s+len(a));
 if e>s:fx[s:e]+=a[:e-s]
def tone(at,f0,f1,dur,gain,kind='sine'):
 n=int(sr*dur);u=np.arange(n)/sr;phase=2*np.pi*f0*dur/np.log(f1/f0)*(np.exp(np.log(f1/f0)*u/dur)-1) if f0!=f1 else 2*np.pi*f0*u;w=np.sin(phase) if kind=='sine' else signal.square(phase) if kind=='square' else signal.sawtooth(phase,.5) if kind=='triangle' else signal.sawtooth(phase);add(at,w*np.minimum(1,u/.008)*np.exp(-6*u/dur)*gain)
def burst(at,dur,freq,kind,gain):
 n=int(dur*sr);u=np.arange(n)/sr;x=rng.standard_normal(n);f=[freq*.7,min(freq*1.3,sr*.45)] if kind=='bandpass' else min(freq,sr*.45);sos=signal.butter(2,f,fs=sr,btype=kind,output='sos');add(at,signal.sosfilt(sos,x)*np.exp(-6*u/dur)*gain)
for e in info['sfx']:
 a=e['t'];k=e['type']
 if k=='choke':burst(a,.7,700,'bandpass',.14);tone(a,180,70,.65,.07,'saw')
 elif k=='subDrop':tone(a,120,24,1.1,.25);burst(a,.5,240,'lowpass',.13)
 elif k=='iceCrack':
  for i in range(7):burst(a+i*.13,.08,3200+i*420,'highpass',.05)
  tone(a,1900,2600,.5,.025,'triangle')
 elif k=='bladeSlash':burst(a,.22,5200,'highpass',.09);tone(a,2600,900,.2,.04,'triangle')
 elif k=='fleshCut':burst(a,.3,900,'lowpass',.14);tone(a,320,60,.35,.07,'saw')
 elif k in ('heart','heartThump'):tone(a,58,32,.22,.13 if k=='heartThump' else .08);tone(a+.28,50,28,.26,.1 if k=='heartThump' else .06)
 elif k=='mantraWhisper':
  for i in range(5):burst(a+i*.3,.34,1500+i%3*500,'bandpass',.04)
  tone(a,220,174,1.6,.02)
 elif k=='violinScreech':tone(a,1568,2349,.55,.055,'saw');tone(a+.08,2093,3136,.5,.045,'saw');tone(a,80,30,.7,.15)
 elif k=='drop':tone(a,240,26,1.6,.13);burst(a,1.2,700,'bandpass',.06)
 elif k=='thud':tone(a,95,28,.55,.17);burst(a,.35,500,'lowpass',.1)
 elif k=='devilWhisper':burst(a,.9,2100,'bandpass',.05);tone(a,98,49,1,.05)
 elif k=='flat':tone(a,1000,1000,1.5,.04)
 elif k=='tick':tone(a,1700,1500,.025,.017,'square')
# Honor the chosen one-second background-only silence, including all tails.
s=round(info['times']['silence']*sr);e=round(info['times']['reveal']*sr);bed[s:e]=0;fx[s:e]=0
# Fade the sound bed out before the all-black loop; preserve spoken dialogue.
fade=np.clip((info['times']['loop']-t)/.5,0,1);bed*=fade;fx*=fade
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(voice));duck=1-.35*np.clip(activity/.055,0,1);mix=np.clip(voice+bed*duck+fx*np.where(activity>.025,.72,1),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe();subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(P/'mirror-of-death-part2-1080x1920.mp4')],check=True)
