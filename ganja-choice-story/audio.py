"""Trim quiet edges of native narration and synthesize an original sparse suspense mix."""
from pathlib import Path
import wave
import numpy as np
P=Path(__file__).resolve().parent;ROOT=P.parent;SR=48000
# User chose a shortened script and the first accusation before 22 seconds.
SPECS=[
('hook',.08,[1.35,2.95,4.64],['একটা টান।','এক বন্ধু জেলে।','আরেকজন আদালতে—','বন্ধুকে বাঁচাবে, নাকি নিজেকে?']),
('setup',7.20,[4.08,6.10],['রাজশাহীর ছাত্র রাফি ঢাকায় কোচিং করতে আসে।','ছাদে বন্ধু সিয়াম বলে,','“একবার খেলে কিছু হয় না।”']),
('health',15.20,[1.85,4.22],['ওটাই প্রথম মিথ্যা।','গাঁজা হৃদস্পন্দন বাড়াতে পারে।','স্মৃতি, বিচারশক্তি আর প্রতিক্রিয়াও ব্যাহত হতে পারে।']),
('decline',23.20,[4.08,6.34],['তিন মাস নিয়মিত ব্যবহারের পর রাফির পড়া মনে থাকে না।','রাত দুটায় বুক ধড়ফড় করে।','মনে হয়, সবাই ওকে দেখছে।']),
('craving',33.50,[3.02,4.90,6.88],['উদ্বেগ, সন্দেহ আর টান বাড়ে।','না খেলে অস্থির লাগে,','খেলে স্বস্তি সাময়িক।','তারপর আবার একই চক্র।']),
('package',43.10,[2.50,5.42,7.44],['টাকা ফুরোলে সিয়াম বলল,','“একটা প্যাকেট পৌঁছে দে, হাজার টাকা পাবি।”','রাফি ভাবল শুধু গাঁজা।','ভেতরে কী ছিল, সে জানত না।']),
('road',53.20,[3.25,4.76,7.96],['কুয়াশায় বাইকে প্যাকেট নিয়ে যাচ্ছিল রাফি।','মাথা ঝাপসা।','রিকশাচালক রাস্তা পার হতেই ব্রেক করল—','এক সেকেন্ড দেরিতে।']),
('consequence',64.00,[1.58,4.28],['লোকটা বেঁচে যায়।','প্যাকেট থেকে পুলিশ সিয়ামের নাম পায়।','আদালতে সাক্ষী রাফি।']),
('dilemma',73.00,[2.85,5.83],['সত্য বললে বন্ধু জেলে যেতে পারে।','চুপ থাকলে দায় পড়তে পারে রাফির ওপর।','দুই দিকেই ক্ষতি।']),
('ending',84.40,[2.05],['তুমি রাফি হলে কী করতে?','কমেন্টে শুধু A বা B লিখো।'])]

def native(path):
    with wave.open(str(path),'rb') as w:
        sr=w.getframerate();ch=w.getnchannels();assert w.getsampwidth()==2
        a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32)/32768
    if ch>1:a=a.reshape(-1,ch).mean(axis=1)
    active=np.flatnonzero(abs(a)>.009);assert len(active)
    lo=max(0,int(active[0]-.11*sr));hi=min(len(a),int(active[-1]+.11*sr));begin=lo/sr;a=a[lo:hi]
    # Resampling only, no time compression.
    x=np.interp(np.arange(round(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a).astype(np.float32)
    return x,begin

def load():
    sounds=[];cues=[]
    for name,start,bounds,lines in SPECS:
        a,begin=native(P/('voice-'+name+'.wav'));dur=len(a)/SR
        points=[0]+[max(0,min(dur,x-begin)) for x in bounds]+[dur]
        assert len(points)==len(lines)+1 and all(x<=y for x,y in zip(points,points[1:])),name
        for l,r,s in zip(points,points[1:],lines):cues.append((start+l,90 if name=='ending' and s.startswith('কমেন্টে') else start+r,s))
        sounds.append((name,start,a,begin));print(f'{name}: {start:.2f}–{start+dur:.2f}, native rate',flush=True)
    for p,q in zip(sounds,sounds[1:]):assert p[1]+len(p[2])/SR<=q[1]+.01,(p[0],p[1]+len(p[2])/SR,q[0],q[1])
    return sounds,cues

def mix(sounds):
    n=90*SR;t=np.arange(n,dtype=np.float32)/SR;rng=np.random.default_rng(8257)
    noise=rng.normal(size=n).astype(np.float32);air=np.convolve(noise,np.ones(12,dtype=np.float32)/12,'same')*.014
    out=air+.013*np.sin(2*np.pi*46*t)+.006*np.sin(2*np.pi*69*t)
    # Anxious heartbeat supports hook, health/decline, and unresolved ending.
    for start,end in ((.2,4.9),(23,43),(84,90)):
        for b in np.arange(start,end,1.22):
            for off,weight in ((0,1),(.18,.48)):
                i=int((b+off)*SR);z=np.arange(int(.15*SR),dtype=np.float32)/SR;L=min(len(z),n-i);z=z[:L]
                if L>0:out[i:i+L]+=.06*weight*np.sin(2*np.pi*49*z)*np.exp(-z*23)
    # Short, restrained gavel taps at hook and court; synthesized, not sampled.
    for b in (.7,71.3):
        i=int(b*SR);z=np.arange(int(.27*SR),dtype=np.float32)/SR
        out[i:i+len(z)]+=.05*(np.sin(2*np.pi*210*z)+.35*np.sin(2*np.pi*530*z))*np.exp(-z*18)
    # Engine hum, distant CNG horn and a two-tone rickshaw bell.
    mask=(t>=54)&(t<62.4);z=t[mask]-54;out[mask]+=.017*np.sin(2*np.pi*(52*z+2*np.sin(2*np.pi*1.6*z)))
    for b,f in ((55.8,880),(55.93,1175),(58.2,385)):
        i=int(b*SR);z=np.arange(int(.22*SR),dtype=np.float32)/SR;out[i:i+len(z)]+=.018*np.sin(2*np.pi*f*z)*np.exp(-z*12)
    # Brakes, then explicitly half a second of digital silence.
    i=int(62.55*SR);z=np.arange(int(.45*SR),dtype=np.float32)/SR
    out[i:i+len(z)]+=.035*rng.normal(size=len(z)).astype(np.float32)*np.sin(np.pi*z/.45)
    for name,start,a,begin in sounds:
        i=round(start*SR);out[i:i+len(a)]+=.82*a
    out[int(63*SR):int(63.5*SR)]=0
    peak=float(np.max(np.abs(out)));print('PCM peak:',peak,flush=True);assert peak<.98
    with wave.open(str(P/'mix.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes())
    return out

def srt(cues):
    def fmt(v):
        ms=round(v*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02},{ms:03}'
    with (ROOT/'ek-tanei-sob-shesh-bangla.srt').open('w',encoding='utf8') as f:
        for i,(a,b,s) in enumerate(cues,1):f.write(f'{i}\n{fmt(a)} --> {fmt(b)}\n{s}\n\n')
