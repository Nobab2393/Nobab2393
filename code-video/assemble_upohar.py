from pathlib import Path
import subprocess, wave
import numpy as np
from scipy.signal import butter, sosfilt
import imageio_ffmpeg

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
RIG=ROOT/'deadly-puzzle'/'rig-ready'
FF=imageio_ffmpeg.get_ffmpeg_exe()
SR=24000; DURATION=90; N=SR*DURATION
rng=np.random.default_rng(20261212)

def add(buf, at, duration, signal, amp):
    start=max(0,int(at*SR)); count=min(int(duration*SR),len(signal),N-start)
    if count<=0:return
    sig=np.asarray(signal[:count],dtype=np.float32)
    env=np.minimum(1,np.arange(count)/(SR*.012))*np.exp(-np.arange(count)/(SR*duration*.34))
    buf[start:start+count]+=amp*sig*env

# A restrained low-register suspense score; it stays behind the dialogue.
t=np.arange(N,dtype=np.float32)/SR
score=.014*np.sin(2*np.pi*42*t)+.007*np.sin(2*np.pi*(56+1.4*np.sin(t*.13))*t)
for start,end,freqs,level in [(0,21,[55,82.4,110],.014),(21,29,[49,73.4,98],.008),(29,52,[65.4,98,130.8],.012),(52,72,[43.7,65.4,87.3],.018),(72,83,[58.3,87.3,116.5],.014),(83,90,[49,73.4,98],.018)]:
    a=int(start*SR);b=int(end*SR);tt=np.arange(b-a,dtype=np.float32)/SR
    fade=np.minimum(1,np.arange(len(tt))/(SR*.8))*np.minimum(1,(len(tt)-np.arange(len(tt)))/(SR*.8))
    bed=sum(np.sin(2*np.pi*f*tt) for f in freqs)/len(freqs)
    score[a:b]+=bed*fade*level
# Metallic whooshes and distant impacts on the story beats.
sos=butter(3,[100,1600],btype='bandpass',fs=SR,output='sos')
for at,amp,dur in [(.15,.25,.5),(.7,.3,.6),(4.9,.16,.55),(7.4,.18,.5),(10,.24,.6),(15.2,.3,.7),(20.4,.18,.5),(26.1,.10,.3),(29,.18,.5),(33,.16,.55),(42.8,.26,.7),(46.8,.3,.65),(52,.22,.6),(59.8,.2,.45),(71.8,.2,.5),(82.8,.2,.5),(87,.28,.7)]:
    size=int(dur*SR);noise=sosfilt(sos,rng.normal(0,1,size).astype(np.float32));add(score,at,dur,noise,amp)
# Sparse clock and heartbeat become prominent after the incursion begins.
for sec in np.arange(52.2,90,1.0):
    add(score,float(sec),.055,np.ones(int(.055*SR),dtype=np.float32),.08)
for sec in np.arange(26.4,29,.72):
    tt=np.arange(int(.28*SR),dtype=np.float32)/SR;beat=np.sin(2*np.pi*(52-14*tt/.28)*tt)
    add(score,float(sec),.28,beat,.16)
for sec in np.arange(86.4,90,.78):
    tt=np.arange(int(.3*SR),dtype=np.float32)/SR;beat=np.sin(2*np.pi*(54-16*tt/.3)*tt)
    add(score,float(sec),.3,beat,.19)
score=np.tanh(score*1.15)*.58
stereo=np.stack((score,score),axis=1)
bed_path=HERE/'upohar-score.wav'
with wave.open(str(bed_path),'wb') as f:
    f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((stereo*32767).astype('<i2').tobytes())

video=RIG/'babar-er-shesh-upohar-frames.mp4'
output=RIG/'doomsday-babar-er-shesh-upohar-90s-1080x1920.mp4'
tracks=[
 ('upohar-voice-narrator-01.wav',.3,1.12),
 ('upohar-voice-peter-01.wav',21.4,.90),
 ('upohar-voice-narrator-02.wav',27.6,1.35),
 ('upohar-voice-narrator-03.wav',33.1,1.20),
 ('upohar-voice-tony-01.wav',47.2,1.56),
 ('upohar-voice-narrator-04.wav',52.3,.98),
 ('upohar-voice-doom-01.wav',60.1,1.30),
 ('upohar-voice-strange-01.wav',62.7,.82),
 ('upohar-voice-narrator-05.wav',72.3,1.30),
 ('upohar-voice-narrator-06.wav',83.3,1.50),
]
cmd=[FF,'-y','-loglevel','error','-i',str(video)]
for name,_,_ in tracks:cmd += ['-i',str(HERE/name)]
cmd += ['-i',str(bed_path)]
filters=[]
for i,(_,start,speed) in enumerate(tracks,1):
    filters.append(f'[{i}:a]atempo={speed},adelay={round(start*1000)}|{round(start*1000)},volume=1.06[v{i}]')
filters.append('[11:a]volume=.82[bed]')
labels=''.join(f'[v{i}]' for i in range(1,11))
filters.append(f'{labels}[bed]amix=inputs=11:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.94,aresample=48000[aout]')
cmd += ['-filter_complex',';'.join(filters),'-map','0:v:0','-map','[aout]','-t',str(DURATION),'-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',str(output)]
subprocess.run(cmd,check=True)
subprocess.run([FF,'-v','error','-i',str(output),'-f','null','-'],check=True)
print(f'Wrote and full-decoded {output} ({output.stat().st_size/1e6:.1f} MB, 90 seconds)')
