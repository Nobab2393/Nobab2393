"""Mechanical checks: not a replacement for human visual/listening review."""
from pathlib import Path
import importlib.util,subprocess,sys
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(P));spec=importlib.util.spec_from_file_location('story',P/'render.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

assert m.D==90 and m.FPS==24
active=0
for ix,(name,start) in enumerate(m.CLIPS):
    a=m.readwav(P/(name+'.wav'));end=start+len(a)/m.SR
    assert end<=90+1e-5,(name,end)
    if ix+1<len(m.CLIPS):assert end<=m.CLIPS[ix+1][1]+1e-5,(name,end,m.CLIPS[ix+1])
    for i in range(0,len(a),m.SR//m.FPS):
        seg=a[i:i+m.SR//m.FPS];rms=float(np.sqrt(np.mean(seg*seg))) if len(seg) else 0
        t=start+i/m.SR
        if rms>.008:
            assert any(u<=t<v for u,v,_ in m.CUES),(name,t,rms)
            active+=1
print('Speech-active intervals covered by displayed captions:',active)
assert any('মিথ্যা' in s and a<30 for a,b,s in m.CUES)
assert m.frame(88).tobytes()==m.frame(89.9).tobytes()
print('First twist caption starts before 30s; last 2s source frames identical')
m.srt()
ff=imageio_ffmpeg.get_ffmpeg_exe();video=ROOT/'mrito-baba-1080x1920.mp4'
info=subprocess.run([ff,'-i',str(video)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True).stderr
assert '1080x1920' in info and '24 fps' in info,info
raw=subprocess.check_output([ff,'-v','error','-i',str(video),'-map','0:v:0','-vf','scale=16:16','-pix_fmt','gray','-f','rawvideo','-'])
assert len(raw)==2160*16*16,len(raw)
audio=subprocess.check_output([ff,'-v','error','-i',str(video),'-map','0:a:0','-f','s16le','-acodec','pcm_s16le','-ac','1','-ar',str(m.SR),'-'])
a=np.frombuffer(audio,dtype='<i2');assert 90*m.SR<=len(a)<90*m.SR+2048;peak=int(np.max(np.abs(a.astype('i4'))));assert peak<32767
print('Full decode: 2160 frames, 1080x1920 at 24 fps; audio peak:',peak,'samples:',len(a))
print('Not checked by listening: Bengali pronunciation, prosody, timing, intelligibility, effects or mix.')
