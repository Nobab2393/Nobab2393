#!/usr/bin/env python3
"""Mix the full Bengali script with a procedural suspense score at exactly 45 seconds."""
from pathlib import Path
import subprocess,json
import numpy as np
from scipy import signal
import imageio_ffmpeg
P=Path(__file__).resolve().parent; ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000;N=45*sr;t=np.arange(N)/sr;rng=np.random.default_rng(2042)
slots=[(.15,6.5),(6.65,18.55),(18.7,31.65),(31.8,39.45),(39.55,44.9)];voice=np.zeros(N,dtype=np.float32);rates=[]
for i,(start,end) in enumerate(slots,1):
 p=P/f'audio/{i:02}.mp3'; base=subprocess.run([ff,'-v','error','-i',str(p),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout; dur=len(base)/4/sr; rate=max(1.,dur/(end-start-.08));rates.append(round(rate,3));raw=subprocess.run([ff,'-v','error','-i',str(p),'-af',f'atempo={rate:.6f}','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout;a=np.frombuffer(raw,'<f4');starti=round(start*sr);a=a[:max(0,min(len(a),round((end-start)*sr)))];voice[starti:starti+len(a)]+=a
print('Narration tempo multipliers:',rates)
# Low pulses and tremolo tones; laser hum grows louder as it approaches.
filt=lambda x,f:signal.sosfilt(signal.butter(3,f,fs=sr,output='sos'),x).astype(np.float32)
saw=lambda f:signal.sawtooth(2*np.pi*f*t).astype(np.float32)
drone=filt(.4*saw(49)+.4*saw(49.6)+.2*np.sin(2*np.pi*98*t),180)
chord=filt(sum(.10*saw(f) for f in (110,116.54,164.81,233.08)),500)*(.72+.28*np.sin(2*np.pi*4.2*t))
laser=(np.sin(2*np.pi*(570*t+22*np.sin(t*.5)))+.45*np.sin(2*np.pi*1150*t))*.009*np.clip((t-6.5)/7,0,1)*(t<43.1)
score=.045*drone+.07*chord+laser;fx=np.zeros(N,np.float32)
def add(at,x):
 st=max(0,int(at*sr)); en=min(N,st+len(x));
 if en>st:fx[st:en]+=x[:en-st]
def tone(at,f0,f1,dur,gain,kind='sine'):
 n=int(dur*sr);u=np.arange(n)/sr;phase=2*np.pi*(f0*u+(f1-f0)*u*u/(2*dur));wave=np.sin(phase) if kind=='sine' else signal.square(phase);env=np.minimum(1,u/.008)*np.exp(-5*u/dur);add(at,gain*wave*env)
def noise(at,dur,gain,freq):
 n=int(dur*sr);u=np.arange(n)/sr;x=rng.standard_normal(n);x=signal.sosfilt(signal.butter(2,freq,fs=sr,output='sos'),x);add(at,x*gain*np.exp(-4*u/dur))
# A red-button impact, floor mechanism, fall, and landing.
tone(1.3,110,30,.65,.25);noise(1.3,.6,.22,1200);noise(2.7,1.3,.19,600);tone(3.6,180,35,.8,.20);noise(5.6,.6,.18,350)
for at in np.arange(7,43,.72):tone(at,62,38,.14,.065);tone(at+.18,56,34,.14,.047)
# Clock and rising alert remain underneath speech.
for at in np.arange(20,42,1):tone(at,1900,1600,.03,.018,'square')
for at in np.arange(33,43,.48):tone(at,920,1200,.14,.027)
noise(41.9,1.0,.16,400);tone(42.0,85,45,.8,.12)
# Stylized, synthetic ominous chuckle: not a recorded human laugh.
for i in range(4):
 at=42.25+i*.21;tone(at,210-i*8,120,.17,.055);tone(at,440,290,.14,.018)
activity=signal.sosfilt(signal.butter(2,4,fs=sr,output='sos'),np.abs(voice));duck=1-.42*np.clip(activity/.05,0,1);mix=np.clip(voice+score*duck+fx*np.where(activity>.03,.72,1),-.98,.98).astype('<f4');(P/'work/mix.f32').write_bytes(mix.tobytes());(P/'work/audio-timing.json').write_text(json.dumps({'slots':slots,'tempo_multipliers':rates},indent=2))
subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/mix.f32'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','160k','-t','45','-movflags','+faststart',str(P/'deadly-puzzle-part2-1080x1920.mp4')],check=True)
