"""Mechanical checks only; not a substitute for listening or artistic review."""
from pathlib import Path
import sys,subprocess,importlib.util,wave
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;sys.path.insert(0,str(P))
spec=importlib.util.spec_from_file_location('story',P/'render.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
sounds,cues=m.load();assert m.FPS==24 and m.D==90
count=0
for name,start,a,begin in sounds:
    for i in range(0,len(a),2000):
        q=a[i:i+2000];rms=float(np.sqrt(np.mean(q*q))) if len(q) else 0
        if rms>.008:
            t=start+i/48000;assert any(x<=t<y for x,y,_ in cues),(name,t);count+=1
assert any('প্রথম মিথ্যা' in s and a<22 for a,b,s in cues)
assert m.frame(88,cues).tobytes()==m.frame(89.9,cues).tobytes()
black=np.asarray(m.frame(63.2,cues));assert int(black.max())==0
with wave.open(str(P/'mix.wav'),'rb') as w:
    a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2');assert np.max(np.abs(a[63*48000:round(63.5*48000)]))==0
print('Speech-active intervals captioned:',count,'; warning at 15.2 sec, black/silence at 63–63.5 sec, final freeze 88–90 sec')
ff=imageio_ffmpeg.get_ffmpeg_exe();vid=ROOT/'ek-tanei-sob-shesh-1080x1920.mp4'
info=subprocess.run([ff,'-i',str(vid)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True).stderr;assert '1080x1920' in info and '24 fps' in info
raw=subprocess.check_output([ff,'-v','error','-i',str(vid),'-map','0:v:0','-vf','scale=16:16','-pix_fmt','gray','-f','rawvideo','-']);assert len(raw)==2160*16*16,len(raw)
audio=subprocess.check_output([ff,'-v','error','-i',str(vid),'-map','0:a:0','-f','s16le','-acodec','pcm_s16le','-ac','1','-ar','48000','-']);a=np.frombuffer(audio,dtype='<i2');assert 4320000<=len(a)<4322048
peak=int(np.max(abs(a.astype('i4'))));assert peak<32767
silence=np.sqrt(np.mean((a[round(63.1*48000):round(63.4*48000)].astype(float)/32768)**2));assert silence<.001,silence
print('Full decode: 2160 frames, 1080×1920, 24fps, 90s; decoded audio peak',peak,'silence RMS',round(silence,7))
print('Not reviewed by listening: pronunciation, exact phrase alignment, performance and subjective audio balance.')
