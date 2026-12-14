"""Bangla dialogue, original dark-heroic score, trailer SFX and exact SRT."""
from pathlib import Path
import json, math, wave
import numpy as np

P=Path(__file__).resolve().parent
ROOT=P.parent
SR=48000
D=49.0
N=round(D*SR)
CLIPS=[
    ('hook',0.30,'যদি মহাবিশ্বের শেষ যুদ্ধটা নিউ ইয়র্কে নয়... শুরু হয় এই ঢাকার মাটিতে?'),
    ('incursion-a',8.45,'ভেঙে পড়েছে মহাকালের দেয়াল! ঢাকার রাজপথে একের পর এক আছড়ে পড়ছে ডুম-বটসের সৈন্যবাহিনী।'),
    ('incursion-b',16.65,'রক্তাক্ত নতুন অ্যাভেঞ্জার্সরা দিশেহারা... কারণ এবারের শত্রু কোনো সাধারণ এলিয়েন নয়!'),
    ('climax-a',23.80,'কুয়াশা চ irre নেমে এলো সে। যাকে তারা বন্ধু ভাবত...'),
    ('climax-b',28.95,'আজ সে-ই মহাকালের জল্লাদ! রক্তে ভেজা মুখে সে বলল—'),
    ('doom',35.84,'আই অ্যাম ডক্টর ডুম!'),
    ('outro-a',39.35,'বাঁচানোর কেউ নেই... আজ শুধু ধ্বংসের পালা!'),
    ('outro-title',44.20,'অ্যাভেঞ্জার্স: ডুমসডে!'),
]
# Correct the source spelling without making captions depend on audio-analysis guesses.
CLIPS[3]=('climax-a',23.80,'কুয়াশা চিরে নেমে এলো সে। যাকে তারা বন্ধু ভাবত...')
CUES=[
    (0.55,3.88,'যদি মহাবিশ্বের শেষ যুদ্ধটা নিউ ইয়র্কে নয়...'),
    (3.88,6.55,'শুরু হয় এই ঢাকার মাটিতে?'),
    (8.62,11.20,'ভেঙে পড়েছে মহাকালের দেয়াল!'),
    (11.20,16.52,'ঢাকার রাজপথে একের পর এক আছড়ে পড়ছে ডুম-বটসের সৈন্যবাহিনী।'),
    (16.86,19.82,'রক্তাক্ত নতুন অ্যাভেঞ্জার্সরা দিশেহারা...'),
    (19.82,23.20,'কারণ এবারের শত্রু কোনো সাধারণ এলিয়েন নয়!'),
    (24.00,26.52,'কুয়াশা চিরে নেমে এলো সে।'),
    (26.52,28.62,'যাকে তারা বন্ধু ভাবত...'),
    (29.15,32.12,'আজ সে-ই মহাকালের জল্লাদ!'),
    (32.12,34.72,'রক্তে ভেজা মুখে সে বলল—'),
    (36.02,38.82,'আই অ্যাম ডক্টর ডুম!'),
    (39.48,41.20,'বাঁচানোর কেউ নেই...'),
    (41.20,43.82,'আজ শুধু ধ্বংসের পালা!'),
    (44.40,46.65,'অ্যাভেঞ্জার্স: ডুমসডে!'),
]
SILENCE=(34.79,35.84)
IMPACT=31.375
SLOWMO=(31.375,31.875)

def read_voice(name):
    with wave.open(str(P/'voice'/f'{name}.wav'),'rb') as w:
        sr=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32)/32768
    # Linear resampling preserves the generated performance without changing tempo.
    out=np.interp(np.arange(round(len(a)*SR/sr)),np.arange(len(a))*SR/sr,a).astype(np.float32)
    out*=.82/max(.82,float(np.max(np.abs(out))))
    return out

def add(dst,at,v,amp=1.0):
    j=round(at*SR)
    if j>=len(dst): return
    if j<0: v=v[-j:];j=0
    v=v[:len(dst)-j]
    dst[j:j+len(v)]+=v*amp

def tone(freq,dur,amp=.1,decay=0,phase=0):
    n=round(dur*SR);t=np.arange(n)/SR
    env=np.minimum(1,t/.015)*np.minimum(1,(dur-t)/.04)
    if decay: env*=np.exp(-decay*t)
    return (amp*env*np.sin(2*np.pi*freq*t+phase)).astype(np.float32)

def noise(dur,amp=.1,decay=0,seed=1):
    n=round(dur*SR);rng=np.random.default_rng(seed);t=np.arange(n)/SR
    env=np.minimum(1,t/.008)*np.minimum(1,(dur-t)/.03)
    if decay: env*=np.exp(-decay*t)
    return (amp*env*rng.standard_normal(n)).astype(np.float32)

def lowpass(x,k=9):
    if k<=1:return x
    ker=np.ones(k,dtype=np.float32)/k
    return np.convolve(x,ker,mode='same').astype(np.float32)

def kick(amp=.4):
    n=round(.5*SR);t=np.arange(n)/SR
    f=48+75*np.exp(-t*15)
    phase=2*np.pi*np.cumsum(f)/SR
    return (amp*np.exp(-t*7)*np.sin(phase)).astype(np.float32)

def snare(amp=.18,seed=2):
    n=round(.28*SR);t=np.arange(n)/SR
    z=noise(.28,amp,9,seed)+tone(178,.28,amp*.45,10)
    return (z*np.minimum(1,t/.003)).astype(np.float32)

def metallic_step(seed=3):
    a=lowpass(noise(.42,.35,8,seed),5)
    for f in (92,167,311,587):a+=tone(f,.42,.08,9)
    return a

def braam(amp=.35):
    dur=2.3;n=round(dur*SR);t=np.arange(n)/SR
    env=np.minimum(1,t/.12)*np.minimum(1,(dur-t)/.7)
    x=np.zeros(n,dtype=np.float32)
    for f,a in ((43,.9),(64.5,.48),(86,.22),(128.7,.12)):
        x+=a*np.sin(2*np.pi*f*t+0.2*np.sin(2*np.pi*.7*t))
    return (amp*env*x).astype(np.float32)

def explosion(amp=.8,seed=8):
    dur=3.0;n=round(dur*SR);t=np.arange(n)/SR
    x=lowpass(noise(dur,1.0,2.1,seed),19)
    x+=tone(38,dur,.9,2.4)+tone(61,dur,.45,3.0)
    crack=noise(.35,.7,11,seed+1)
    x[:len(crack)]+=crack
    return (amp*x*np.minimum(1,t/.004)).astype(np.float32)

def make_audio():
    voice=np.zeros(N,dtype=np.float32)
    clip_times={}
    for name,start,_ in CLIPS:
        v=read_voice(name);add(voice,start,v,.92);clip_times[name]=[start,round(start+len(v)/SR,3)]
    music=np.zeros(N,dtype=np.float32);sfx=np.zeros(N,dtype=np.float32)
    # Dark-heroic original score: D-minor drone, bass pulse, then heavy drums.
    t=np.arange(N,dtype=np.float32)/SR
    notes=np.array([36.71,36.71,43.65,32.70]) # D1 D1 F1 C1
    idx=np.minimum(3,(t/8).astype(int));f=notes[idx]
    drone=(np.sin(2*np.pi*f*t)+.34*np.sin(2*np.pi*f*1.5*t)+.13*np.sin(2*np.pi*f*2*t)).astype(np.float32)
    env=np.minimum(1,t/1.5)*np.minimum(1,(D-t)/1.2)
    music+=drone*.055*env
    beat=.75
    for k,at in enumerate(np.arange(0,D,beat)):
        section='low'
        if 8.45<=at<22.85:section='build'
        elif 22.85<=at<35.84:section='silent'
        elif at>=35.84:section='heavy'
        if section!='silent':
            amp={'low':.19,'build':.35,'heavy':.5}[section]
            add(music,float(at),kick(amp))
            if k%2==1 and section!='low':add(music,float(at),snare(.12 if section=='build' else .20,k))
            if section in ('build','heavy'):
                add(music,float(at),tone(55 if k%4<2 else 65.4,.55,.08,2.5))
        if at<22.85 or at>=35.84:
            hat=lowpass(noise(.06,.025,25,k+30),3);add(music,float(at+.375),hat)
    add(sfx,1.25,braam(.48));add(sfx,5.45,braam(.35))
    # Sky laser, Sam's fall and Doombot landings.
    n=round(1.1*SR);tt=np.arange(n)/SR
    laser=(.32*np.sin(2*np.pi*(980-620*tt/1.1)*tt)*np.exp(-tt*1.4)).astype(np.float32)
    add(sfx,12.60,laser);add(sfx,14.35,explosion(.40,12));add(sfx,17.05,explosion(.26,13))
    for i,at in enumerate((9.4,11.1,17.4,19.2,21.0)):add(sfx,at,metallic_step(20+i))
    # Reveal: music stops; only heavy metallic steps and the narrator remain.
    for i,at in enumerate((23.08,24.25,25.55,26.95,28.45,30.05,32.30,33.70)):
        add(sfx,at,metallic_step(40+i))
    add(sfx,IMPACT,tone(46,1.2,.42,2.2));add(sfx,IMPACT,noise(.55,.20,8,44))
    add(sfx,35.00,explosion(.95,45))
    add(sfx,44.20,tone(42,1.8,.44,2.0));add(sfx,44.20,braam(.28))
    # Digital-black silence before "I am Doctor Doom".
    a=round(SILENCE[0]*SR);b=round(SILENCE[1]*SR)
    voice[a:b]=0;music[a:b]=0;sfx[a:b]=0
    # Dialogue-first mix, with a gentle sidechain envelope.
    sm=np.zeros(N,dtype=np.float32)
    for _,st,_ in CLIPS:
        j=round(st*SR);sm[j:min(N,j+round(8.5*SR))]=1
    sm=np.convolve(sm,np.ones(2401,dtype=np.float32)/2401,mode='same')
    mix=voice+(music+sfx)*(1-.40*sm)
    # A short fade at the very end; no fade into the pin-drop silence.
    k=round(.45*SR);mix[-k:]*=np.linspace(1,0,k)
    peak=float(np.max(np.abs(mix)));mix*=.88/max(.88,peak)
    stereo=np.column_stack([mix,mix])
    with wave.open(str(P/'mix.wav'),'wb') as w:
        w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((stereo*32767).astype('<i2').tobytes())
    # SRT uses the same exact caption strings and timings as the burned-in subtitles.
    def stamp(x):
        ms=round(x*1000);h=ms//3600000;ms%=3600000;m=ms//60000;ms%=60000;s=ms//1000;ms%=1000
        return f'{h:02}:{m:02}:{s:02},{ms:03}'
    srt='\n\n'.join(f'{i}\n{stamp(a)} --> {stamp(b)}\n{text}' for i,(a,b,text) in enumerate(CUES,1))+'\n'
    (ROOT/'dhaka-doomsday-bangla.srt').write_text(srt,encoding='utf-8')
    timing={'duration':D,'sample_rate':SR,'clips':[{'name':n,'start':s,'end':clip_times[n][1]} for n,s,_ in CLIPS],
            'cues':[{'start':a,'end':b,'text':s} for a,b,s in CUES],
            'silence':list(SILENCE),'impact':IMPACT,'slowmo':list(SLOWMO),'title_start':43.40,
            'voices':{'narrator':'voice-62','doom':'voice-63'}}
    (P/'timing.json').write_text(json.dumps(timing,ensure_ascii=False,indent=2),encoding='utf-8')
    print('clips',timing['clips']);print('peak',float(np.max(np.abs(mix))),'cues',len(CUES),'duration',D)

if __name__=='__main__':make_audio()
