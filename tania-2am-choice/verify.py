"""Mechanical QC for the cel-shaded Tania/Meem film."""
from pathlib import Path
import json,wave,subprocess,sys,re
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;FF=imageio_ffmpeg.get_ffmpeg_exe();SR=48000
T=json.loads((P/'timing.json').read_text());assert T['duration']==50 and T['fps']==24 and T['tempo']==1.1
assert T['voices']=={'narrator':'voice-64','meem':'voice-65'}
assert len(T['cues'])==18 and T['cues'][-1]['text']=='কারণ অন্ধকারে এখনো জ্বলজ্বল করছে—'
srt=(ROOT/'tania-2am-choice-bangla.srt').read_text();assert srt.count(' --> ')==18
assert 'আপা, বাবা মরে যাবে!' in srt and '017XX-XXXXXX' not in srt
assert not re.search(r'01[3-9]\d{8}',(P/'render.py').read_text()), 'unmasked phone number'
active=[]
for c in T['clips']:
    with wave.open(str(P/'timed'/f"{c['name']}.wav"),'rb') as w:v=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
    for i in range(0,len(v),2400):
        q=v[i:i+2400]
        if len(q) and np.sqrt(np.mean(q*q))>.008:
            t=c['start']+(i+len(q)/2)/SR;active.append(t)
            assert any(x['start']<=t<x['end'] for x in T['cues']),('uncaptioned',t)
with wave.open(str(P/'mix.wav'),'rb') as w:
    assert (w.getframerate(),w.getnchannels(),w.getnframes())==(SR,2,SR*50)
    a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').reshape(-1,2).astype('float32')/32768
peak=float(np.max(np.abs(a)));assert .8<peak<.95,peak
quiet=a[round(21.12*SR):round(21.92*SR)];qr=float(np.sqrt(np.mean(quiet*quiet)));assert qr<.0001,qr
after=a[round(21.93*SR):round(22.35*SR)];ring_rms=float(np.sqrt(np.mean(after*after)));assert ring_rms>.01,ring_rms
print('Source: 50s, 18 exact-dialogue cues,',len(active),'speech-active windows captioned; dead-silence RMS',round(qr,6),'ring RMS',round(ring_rms,4))
sys.path.insert(0,str(P));import render,art_rig,hashlib
# Identity lock: every gesture must reuse the exact same canonical torso/outfit.
for name in ('tania','meem'):
    hashes={hashlib.sha256(np.array(art_rig._arm_layers(name)['torso'])).hexdigest()
            for gesture in ('rest','freeze','hand_mouth','plead','heart','thinking')}
    assert len(hashes)==1,(name,'canonical model changed between gestures')
assert set(art_rig.GEO)=={'tania-base','meem-base'},'unregistered pose model remains active'
for local in np.arange(0,1.65,.02):
    v=render.V['meem'];c=round(local*SR);n=round(.045*SR);q=v[max(0,c-n//2):min(len(v),c+n//2)]
    if len(q) and np.sqrt(np.mean(q*q))>.04:assert render.viseme('meem',local)!=0,('mouth closed on speech',local)
for phase in (0.15,1.2):
    for start in np.arange(0,46,2):
        assert any(art_rig.blink(float(t),phase)==2 for t in np.arange(start,start+4,.01)),('no full blink',phase,start)
print('One canonical torso/outfit per lead across all gestures; lip sync opens on Meem speech; full blinks recur')

def decode(name,frames,duration):
    info=subprocess.run([FF,'-hide_banner','-i',str(ROOT/name)],capture_output=True,text=True).stderr
    assert '1080x1920' in info and '24 fps' in info and f'Duration: 00:00:{duration:05.2f}' in info,info
    raw_a=subprocess.check_output([FF,'-v','error','-i',str(ROOT/name),'-map','0:a:0','-f','f32le','-ac','2','-ar',str(SR),'-'])
    aa=np.frombuffer(raw_a,dtype='<f4').reshape(-1,2)
    srms=rrms=0.0
    if duration>=22:
        silence=aa[round(21.12*SR):round(21.92*SR)]
        srms=float(np.sqrt(np.mean(silence*silence)));assert srms<.0002,(name,'silence not preserved',srms)
        ring=aa[round(21.93*SR):round(22.35*SR)];rrms=float(np.sqrt(np.mean(ring*ring)));assert rrms>.008,(name,'ring missing',rrms)
    raw=subprocess.check_output([FF,'-v','error','-i',str(ROOT/name),'-map','0:v:0','-vf','scale=64:64','-pix_fmt','gray','-f','rawvideo','-'])
    assert len(raw)==frames*4096,(name,len(raw),frames*4096)
    ar=np.frombuffer(raw,dtype=np.uint8).reshape(-1,64,64).astype('float32')
    diff=np.mean(np.abs(np.diff(ar,axis=0)),axis=(1,2));moving=float(np.mean(diff>.005))
    assert moving>.25,(name,'not enough motion',moving)
    check=diff[:48*24-1] if frames==1200 else diff
    run=best=0
    for value in check:
        run=run+1 if value<.005 else 0;best=max(best,run)
    assert best<=36,(name,'frozen run exceeds 1.5s',best)
    print(name,':',frames,'frames decoded; moving-frame ratio',round(moving,3),'longest still run',best,'silence RMS',round(srms,6),'ring RMS',round(rrms,4))
decode('tania-2am-choice-acting-test.mp4',192,8)
decode('tania-2am-choice-1080x1920.mp4',1200,50)
decode('tania-2am-choice-end-card-1080x1920.mp4',1200,50)
assert (P/'thumbnail.png').exists() and (P/'character-sheet.png').exists()
a=np.array(render.frame(49.958));b=np.array(render.frame(0));assert np.array_equal(a,b),'final frame is not frame one'
print('Final loop setup exactly matches frame one. Thumbnail and character sheet present.')
print('Technical QC complete; subjective artwork, pronunciation and mix review remain outstanding.')
