from pathlib import Path
import wave, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
import imageio_ffmpeg

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent.parent
OUT=ROOT/'deadly-puzzle'/'rig-ready'/'psychopaths-room-part-1-9x16-24fps.mp4'
WAV=HERE/'psychopath-room-score.wav'
SR=24000; DUR=45; N=SR*DUR
rng=np.random.default_rng(20261222)
t=np.arange(N,dtype=np.float32)/SR
# Low suspense drone with shifting harmony through the four beats.
score=.010*np.sin(2*np.pi*42*t)+.006*np.sin(2*np.pi*(57+1.2*np.sin(t*.18))*t)
for start,end,freqs,amp in [(0,6.5,[55,82.4,110],.012),(6.5,20.5,[49,73.4,98],.009),(20.5,33.5,[65.4,98,130.8],.013),(33.5,45,[43.7,65.4,87.3],.019)]:
 a=int(start*SR);b=int(end*SR);tt=np.arange(b-a,dtype=np.float32)/SR
 fade=np.minimum(1,np.arange(len(tt))/(SR*.5))*np.minimum(1,(len(tt)-np.arange(len(tt)))/(SR*.6))
 score[a:b]+=sum(np.sin(2*np.pi*f*tt) for f in freqs)/len(freqs)*fade*amp

def add(at,dur,signal,amp):
 a=max(0,int(at*SR));n=min(int(dur*SR),len(signal),N-a)
 if n<=0:return
 env=np.minimum(1,np.arange(n)/(SR*.008))*np.exp(-np.arange(n)/(SR*dur*.38))
 score[a:a+n]+=amp*np.asarray(signal[:n],dtype=np.float32)*env

def tone(freq,dur,fall=1):
 tt=np.arange(int(SR*dur),dtype=np.float32)/SR
 return np.sin(2*np.pi*(freq+(1-fall)*freq*tt/dur)*tt)
# Door slam and warning pulses
noise=rng.normal(size=int(.5*SR)).astype(np.float32);add(.2,.5,noise,.28)
for at in [.9,3.4]: add(at,.35,tone(760,.35,.72),.16)
# Acid bubbles and measured ticks
for at,f in [(7.2,180),(7.55,230),(7.88,145)]: add(at,.24,tone(f,.24,.28),.12)
for at in [9,13.5,17.5]: add(at,.055,tone(1800,.055,1),.1)
# Button, grinding gears, and a low synthetic mechanical warning
add(29,.2,tone(1100,.2,.65),.18)
sos=butter(3,[90,900],btype='bandpass',fs=SR,output='sos')
gear=sosfilt(sos,rng.normal(size=int(1.4*SR)).astype(np.float32));add(30.1,1.4,gear,.24)
for at,f in [(30.8,95),(31.25,72),(31.7,95)]: add(at,.22,tone(f,.22,.7),.13)
# Floor crack, heartbeat, and violin-like rising tension
crack=sosfilt(butter(3,[55,500],btype='bandpass',fs=SR,output='sos'),rng.normal(size=int(.8*SR)).astype(np.float32));add(33.7,.8,crack,.32)
for at in np.arange(36.4,45,.72):
 add(float(at),.24,tone(62,.24,.58),.24)
 add(float(at+.22),.24,tone(54,.24,.58),.20)
for at,f in [(40.5,600),(41.3,760)]: add(at,.75,tone(f,.75,1.8),.08)
score=np.tanh(score*1.35)*.65
stereo=np.stack((score,score),axis=1)
with wave.open(str(WAV),'wb') as f:
 f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((stereo*32767).astype('<i2').tobytes())
ff=imageio_ffmpeg.get_ffmpeg_exe()
tmp=OUT.with_name(OUT.stem+'-audio.mp4')
subprocess.run([ff,'-y','-loglevel','error','-i',str(OUT),'-i',str(WAV),'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','160k','-ar','48000','-t',str(DUR),'-movflags','+faststart',str(tmp)],check=True)
tmp.replace(OUT)
subprocess.run([ff,'-v','error','-i',str(OUT),'-f','null','-'],check=True)
WAV.unlink(missing_ok=True)
print(f'Added score/SFX and full-decoded {OUT} ({OUT.stat().st_size/1e6:.1f} MB, {DUR}s)')
