"""Mechanical verification only; it does not review audio performance or visual artistry."""
from pathlib import Path
import sys,importlib.util,subprocess,re
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;sys.path.insert(0,str(P))
spec=importlib.util.spec_from_file_location('story',P/'render.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
sounds,cues=m.load();assert m.FPS==24 and m.D==90
# Every user-authored spoken word appears in the caption stream, except the final
# question and A/B options which the user explicitly chose to display silently.
source=(P/'script-bn.txt').read_text(encoding='utf-8');body=source.split('1:28-1:30')[0];body=re.sub(r'\b\d+:\d+-\d+:\d+\b','',body);body+=' কমেন্টে শুধু A বা B লিখো।'
def norm(s):return ''.join(ch for ch in s if ch.isalnum())
assert norm(body)==norm(' '.join(v for _,_,v in cues)),(norm(body),norm(' '.join(v for _,_,v in cues)))
print('Full spoken script retained in caption sequence; end question and choices shown silently as requested')
active=0
for name,start,a,rate,begin,end in sounds:
    assert rate<=1.22
    for i in range(0,len(a),2000):
        q=a[i:i+2000];rms=float(np.sqrt(np.mean(q*q))) if len(q) else 0
        if rms>.008:
            t=start+i/48000
            assert any(x<=t<y for x,y,_ in cues),(name,t)
            active+=1
print('Speech-active intervals covered by captions:',active)
assert any('তোর মা মিথ্যা বলছে' in s and a<30 for a,b,s in cues)
assert m.frame(88,cues).tobytes()==m.frame(89.9,cues).tobytes()
print('Twist before 30 seconds; identical final 2 seconds at source')
m.srt(cues)
ff=imageio_ffmpeg.get_ffmpeg_exe();vid=ROOT/'mrito-baba-v2-1080x1920.mp4'
info=subprocess.run([ff,'-i',str(vid)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True).stderr
assert '1080x1920' in info and '24 fps' in info,info
raw=subprocess.check_output([ff,'-v','error','-i',str(vid),'-map','0:v:0','-vf','scale=16:16','-pix_fmt','gray','-f','rawvideo','-'])
assert len(raw)==2160*16*16,len(raw)
audio=subprocess.check_output([ff,'-v','error','-i',str(vid),'-map','0:a:0','-f','s16le','-acodec','pcm_s16le','-ac','1','-ar','48000','-']);a=np.frombuffer(audio,dtype='<i2');assert 4320000<=len(a)<4322048;peak=int(np.max(abs(a.astype('i4'))));assert peak<32767
print('Full decode: 2160 frames, 1080x1920 / 24fps, 90 seconds; audio peak',peak)
print('Not verified by listening: pronunciation, exact word timing, expressiveness or mix.')
