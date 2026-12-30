from pathlib import Path
import subprocess,wave
import numpy as np
from scipy.signal import butter,sosfilt
import imageio_ffmpeg

D=Path(__file__).resolve().parent
ROOT=D.parent
RIG=ROOT/'deadly-puzzle'/'rig-ready'
FF=imageio_ffmpeg.get_ffmpeg_exe()
SR=24000;TOTAL=90;N=SR*TOTAL
rng=np.random.default_rng(88)

def add(buf,at,duration,signal,amp):
    start=max(0,int(at*SR));n=min(int(duration*SR),len(signal),N-start)
    if n<=0:return
    sig=np.asarray(signal[:n],dtype=np.float32)
    env=np.minimum(1,np.arange(n)/(SR*.012))*np.exp(-np.arange(n)/(SR*duration*.31))
    buf[start:start+n]+=amp*sig*env[:n]

# Restrained custom score so dialogue stays clear: a low pulse, slow harmony changes, sparse ticks, and story impacts.
t=np.arange(N,dtype=np.float32)/SR
score=.012*np.sin(2*np.pi*43*t)+.006*np.sin(2*np.pi*(57+1.6*np.sin(t*.18))*t)
# Changing soft tonal beds at the existing chapter boundaries.
for start,end,freqs in [(0,26,[110,164.8,220]),(31,59,[82.4,123.5,164.8]),(59,65,[55,82.4,110]),(65,76,[73.4,110,146.8]),(76,90,[49,73.4,98])]:
    ix0=int(start*SR);ix1=int(end*SR);tt=np.arange(ix1-ix0,dtype=np.float32)/SR
    fade=np.minimum(1,np.arange(len(tt))/(SR*.8))*np.minimum(1,(len(tt)-np.arange(len(tt)))/(SR*.8))
    bed=sum(np.sin(2*np.pi*f*tt) for f in freqs)/len(freqs)
    score[ix0:ix1]+=bed*fade*.008
# filtered noise swells for door, reveal, impact, transitions
sos=butter(3,[90,1300],btype='bandpass',fs=SR,output='sos')
for at,amp,dur in [(0.2,.30,.7),(6.0,.14,.45),(27.9,.18,.5),(31.5,.11,.5),(58.8,.22,.65),(65.0,.20,.6),(76.0,.13,.55),(88.2,.11,.45)]:
    size=int(dur*SR);noise=sosfilt(sos,rng.normal(0,1,size).astype(np.float32));add(score,at,dur,noise,amp)
# quiet clock tick from the opening, stronger in countdown segment
for sec in np.arange(.5,90,1.0):
    tick=np.concatenate([np.ones(int(SR*.008),dtype=np.float32),np.zeros(1,dtype=np.float32)])
    add(score,float(sec),.045,tick,.08 if sec>=65 else .025)
# heartbeat pulse after the choice starts
for sec in np.arange(65.2,90,.95):
    tt=np.arange(int(.26*SR),dtype=np.float32)/SR
    beat=np.sin(2*np.pi*(55-22*tt/.26)*tt)
    add(score,float(sec),.26,beat,.18)
score=np.tanh(score*1.2)*.55
st=np.stack((score,score),axis=1)
score_path=D/'film-score.wav'
with wave.open(str(score_path),'wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((st*32767).astype('<i2').tobytes())

video=RIG/'code-film-frames.mp4'
output=RIG/'mukhosher-pechoner-shashok-90s-1080x1920.mp4'
voices=[D/'voice-segment-01.wav',D/'voice-segment-02a.wav',D/'voice-segment-02b.wav',D/'voice-segment-03.wav',D/'voice-segment-04.wav',D/'voice-segment-05.wav']
starts=[300,31600,42200,59200,65200,83950]
speeds=[1.33,1.93,.99,None,1.17,1.76]
# Vanta's quote: a lowered pitch followed by tempo-up preserves dark timbre while meeting its scene duration.
filters=[]
for i,(delay,speed) in enumerate(zip(starts,speeds),1):
    if i==4: chain='asetrate=19680,aresample=24000,atempo=2.0,atempo=1.1'
    else: chain=f'atempo={speed}' if speed and speed!=1 else 'anull'
    filters.append(f'[{i}:a]{chain},adelay={delay}|{delay},volume=1.0[v{i}]')
filters.append('[7:a]volume=.72[bed]')
filters.append('[v1][v2][v3][v4][v5][v6][bed]amix=inputs=7:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.94,aresample=48000[aout]')
cmd=[FF,'-y','-loglevel','error','-i',str(video)]
for p in voices:cmd+=['-i',str(p)]
cmd+=['-i',str(score_path),'-filter_complex',';'.join(filters),'-map','0:v:0','-map','[aout]','-t',str(TOTAL),'-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',str(output)]
subprocess.run(cmd,check=True)
subprocess.run([FF,'-v','error','-i',str(output),'-f','null','-'],check=True)
print(f'Wrote and full-decoded {output} ({output.stat().st_size/1e6:.1f} MB, 90 s)')
