"""Mechanical QC for the regenerated Dhaka Doomsday deliverables."""
from pathlib import Path
import json,wave,subprocess,sys
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;FF=imageio_ffmpeg.get_ffmpeg_exe();SR=48000
T=json.loads((P/'timing.json').read_text())
assert T['duration']==49.0 and T['silence']==[34.79,35.84] and T['impact']==31.375
assert T['voices']=={'narrator':'voice-62','doom':'voice-63'}
assert len(T['cues'])==14 and T['cues'][-1]['text']=='অ্যাভেঞ্জার্স: ডুমসডে!'
with wave.open(str(P/'mix.wav'),'rb') as w:
    assert (w.getframerate(),w.getnchannels(),w.getnframes())==(SR,2,SR*49)
    a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').reshape(-1,2).astype(np.float32)/32768
assert np.max(np.abs(a[round(34.79*SR):round(35.84*SR)]))==0
sys.path.insert(0,str(P))
from audio import read_voice
active=[]
for c in T['clips']:
    v=read_voice(c['name'])
    for i in range(0,len(v),SR//20):
        q=v[i:i+SR//20];t=c['start']+(i+len(q)/2)/SR
        if len(q) and np.sqrt(np.mean(q*q))>.008:
            active.append(t)
            assert any(x['start']<=t<x['end'] for x in T['cues']),('uncaptioned speech',t)
srt=(ROOT/'dhaka-doomsday-bangla.srt').read_text()
assert srt.count(' --> ')==14 and 'আই অ্যাম ডক্টর ডুম!' in srt and 'কুয়াশা চিরে নেমে এলো সে।' in srt
print('Source: 49s,',len(T['cues']),'exact-dialogue cues,',len(active),'speech-active windows captioned; digital silence verified')

def check(name,duration,frames):
    info=subprocess.run([FF,'-hide_banner','-i',str(ROOT/name)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True).stderr
    assert '1080x1920' in info and '24 fps' in info and f'Duration: 00:00:{duration:05.2f}' in info,info
    raw=subprocess.check_output([FF,'-v','error','-i',str(ROOT/name),'-map','0:v:0','-vf','scale=16:16','-pix_fmt','gray','-f','rawvideo','-'])
    assert len(raw)==frames*256,(name,len(raw),frames*256)
    ar=np.frombuffer(raw,dtype=np.uint8).reshape(-1,16,16).astype(np.float32)
    diffs=np.mean(np.abs(np.diff(ar,axis=0)),axis=(1,2))
    moving=float(np.mean(diffs>.08))
    assert moving>.80,(name,'too many near-frozen frame transitions',moving)
    print(name,':',frames,'frames decoded; moving-frame ratio',round(moving,3))

check('dhaka-doomsday-5s-test.mp4',5,120)
check('dhaka-doomsday-1080x1920.mp4',49,1176)
audio=subprocess.check_output([FF,'-v','error','-i',str(ROOT/'dhaka-doomsday-1080x1920.mp4'),'-map','0:a:0','-f','s16le','-acodec','pcm_s16le','-ac','1','-ar','48000','-'])
aa=np.frombuffer(audio,dtype='<i2');assert 2352000<=len(aa)<2354048,len(aa)
peak=int(np.max(np.abs(aa.astype('i4'))));assert peak<32767
rms=float(np.sqrt(np.mean((aa[round(34.79*SR):round(35.84*SR)].astype(np.float32)/32768)**2)))
assert rms<.001,rms
print('Encoded audio peak',peak,'pin-drop RMS',round(rms,7))
print('Not reviewed by listening: Bangla pronunciation, acting and mix balance.')
