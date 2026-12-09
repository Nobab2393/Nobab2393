"""Technical verification, not a human visual or audio review."""
from pathlib import Path
import sys,subprocess,hashlib,importlib.util
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;sys.path.insert(0,str(P))
spec=importlib.util.spec_from_file_location('story',P/'render.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
from rig import walk_foot
sounds,cues=m.load()
assert m.FPS==24 and m.D==90
assert (ROOT/'mrito-baba-classic-bangla.srt').read_bytes()==(ROOT/'mrito-baba-v2-bangla.srt').read_bytes()
assert any('তোর মা মিথ্যা বলছে' in s and a<30 for a,b,s in cues)
assert m.frame(88,cues).tobytes()==m.frame(89.9,cues).tobytes()
for side,ts in [(-1,np.linspace(.1,.65,20)),(1,np.linspace(.65,1.15,20))]:
    x=[18*t+walk_foot(t,side,18)[0] for t in ts]
    assert np.ptp(x)<1e-7
print('SRT unchanged; first twist before 30 sec; source ending frozen; stance foot stable')
ff=imageio_ffmpeg.get_ffmpeg_exe();vid=ROOT/'mrito-baba-classic-1080x1920.mp4';old=ROOT/'mrito-baba-v2-1080x1920.mp4'
info=subprocess.run([ff,'-i',str(vid)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True).stderr
assert '1080x1920' in info and '24 fps' in info
raw=subprocess.check_output([ff,'-v','error','-i',str(vid),'-map','0:v:0','-vf','scale=16:16','-pix_fmt','gray','-f','rawvideo','-']);assert len(raw)==2160*16*16,len(raw)
def audio(path):return subprocess.check_output([ff,'-v','error','-i',str(path),'-map','0:a:0','-f','s16le','-acodec','pcm_s16le','-ac','1','-ar','48000','-'])
a=audio(vid);b=audio(old);assert len(a)==len(b)==4320000*2,(len(a),len(b));assert a==b,(hashlib.sha256(a).hexdigest(),hashlib.sha256(b).hexdigest())
peak=int(np.max(np.abs(np.frombuffer(a,dtype='<i2').astype('i4'))));assert peak<32767
print('Full decode: 2160 frames, 1080x1920/24fps/90 seconds, decoded audio bit-identical to previous edit; peak',peak)
print('Not evaluated by listening: pronunciation, delivery or subjective audio balance; movement is procedural 2D.')
