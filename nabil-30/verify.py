"""Mechanical QC for Nabil's 30-second short. Listening review is still required."""
from pathlib import Path
import sys,json,wave,subprocess,importlib.util
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;FF=imageio_ffmpeg.get_ffmpeg_exe();SR=48000
T=json.loads((P/'timing.json').read_text());cues=T['cues'];assert T['duration']==30 and len(cues)==15
assert T['black_cut']==[23.30,23.80] and T['freeze_start']==28.0
with wave.open(str(P/'mix.wav'),'rb') as w:
    assert w.getframerate()==SR and w.getnchannels()==2 and w.getnframes()==SR*30
    a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').reshape(-1,2).astype(float)/32768
for x,y in T['silences']:
    assert np.max(np.abs(a[round(x*SR):round(y*SR)]))==0,(x,y)
# Every clearly speech-active 50 ms window must be covered by a caption.
active=0
for i in range(0,len(a),SR//20):
    q=a[i:i+SR//20];t=(i+.5*(len(q)))/SR
    if len(q) and np.sqrt(np.mean(q*q))>.008 and any(c['start']<=t<c['end'] for c in T['clips']):
        active+=1;assert any(c['start']<=t<c['end'] for c in cues),('uncaptioned speech',t)
assert any(c['text']=='মায়ের ফোন নাবিলের হাতে।' and c['start']<15 for c in cues)
assert cues[-1]['end']==30.0
srt=(ROOT/'nabil-30-bangla.srt').read_text();assert srt.count(' --> ')==len(cues) and 'কমেন্টে A বা B।' in srt
spec=importlib.util.spec_from_file_location('story',P/'render.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
assert m.frame(23.5).getpixel((540,960))==(0,0,0)
assert m.frame(28).tobytes()==m.frame(29.9).tobytes(),'final source frame is not stable'
print('Source checks: 15 caption cues;',active,'speech-active windows covered; exact silence; black cut; stable 28–30s frame')
vid=ROOT/'nabil-30-1080x1920.mp4';info=subprocess.run([FF,'-i',str(vid)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True).stderr
assert '1080x1920' in info and '24 fps' in info and 'Duration: 00:00:30.00' in info,info
raw=subprocess.check_output([FF,'-v','error','-i',str(vid),'-map','0:v:0','-vf','scale=16:16','-pix_fmt','gray','-f','rawvideo','-']);assert len(raw)==720*16*16,len(raw)
audio=subprocess.check_output([FF,'-v','error','-i',str(vid),'-map','0:a:0','-f','s16le','-acodec','pcm_s16le','-ac','1','-ar','48000','-']);aa=np.frombuffer(audio,dtype='<i2')
assert 1440000<=len(aa)<1442048,len(aa)
peak=int(np.max(np.abs(aa.astype('i4'))));assert peak<32767
for x,y in T['silences']:
    rms=np.sqrt(np.mean((aa[round(x*SR):round(y*SR)].astype(float)/32768)**2));assert rms<.001,(x,y,rms)
# Inspect encoded final-frame stability and black cut at a lightweight resolution.
def grab(t):
    z=subprocess.check_output([FF,'-v','error','-ss',str(t),'-i',str(vid),'-frames:v','1','-vf','scale=135:240','-pix_fmt','rgb24','-f','rawvideo','-']);return np.frombuffer(z,dtype=np.uint8).astype(float)
b=grab(23.5);assert b.mean()<1,b.mean()
diff=np.abs(grab(28.2)-grab(29.8)).mean();assert diff<1.0,diff
print('Encoded checks: full 720-frame decode; 1080x1920, 24fps, 30s; audio peak',peak,'; black and final-hold verified; encoded hold MAE',round(float(diff),4))
print('Not reviewed by listening: Bangla pronunciation, prosody, phrase alignment, whisper effect and mix balance.')
