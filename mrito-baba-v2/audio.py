"""Native selected Bengali voice clips, moderate pitch-preserving tempo and original score."""
from pathlib import Path
import subprocess,wave
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;SR=48000;FF=imageio_ffmpeg.get_ffmpeg_exe()
# Trim only quiet clip edges. Native-second internal cue boundaries preserve the full script.
SPECS=[
('hook',ROOT/'dead-father-story/hook.wav',.08,1.22,[3.75,6.10],['যদি মৃত বাবার ফোন আসে… তুমি কি ধরবে?','না ধরলে মা মরবে।','ধরলে বাবার খুনি জানতে হবে।'],None),
('memory',P/'voice-01-memory.wav',7.00,1.22,[3.65,6.05],['রাফির বাবা তিন বছর আগে নদীতে পড়ে মারা যায়।','সবাই বলেছিল, দুর্ঘটনা।','শুধু রাফির মা বলেছিল, “ওসব কথা ভুলে যা।”'],None),
('call',P/'voice-02-call.wav',14.70,1.22,[2.30,6.70,8.25],['সেদিন রাত ২টা ১৭।','বৃষ্টি, লোডশেডিং, আর রাফির ফোনে একটা কল।','স্ক্রিনে লেখা:','“আব্বু কলিং…”'],None),
('twist',P/'voice-03-twist.wav',22.42,1.22,[2.60,5.85,6.95],['রাফি ভেবেছিল কেউ প্র্যাঙ্ক করছে।','কিন্তু ফোন ধরতেই ওপাশ থেকে বাবার গলা—','“রাফি…','তোর মা মিথ্যা বলছে।”'],5.85),
('mother',P/'voice-04-mother.wav',29.75,1.16,[3.75,7.40],['ঠিক তখনই দরজার বাইরে মায়ের চিৎকার।','“রাফি! দরজা খোল! তোর আব্বু এসেছে!”','কিন্তু বাবা তো কবরের নিচে।'],None),
('warning',P/'voice-05-warning.wav',38.25,1.00,[1.70,3.45,5.25],['ফোনের গলা বলল,','“দরজা খুলবি না।','তোর মা একা না।','যে আমাকে নদীতে ফেলে দিয়েছিল, সে এখন ওর সাথে।”'],1.70),
('watch',P/'voice-06-watch.wav',48.00,1.16,[2.36,5.43,6.64,7.85],['রাফি দরজার নিচ দিয়ে তাকাল।','মায়ের পায়ের পাশে আরেকটা ছায়া।','লম্বা।','নড়ছে না।','কিন্তু তার হাতে বাবার পুরোনো ঘড়ি।'],None),
('plea',P/'voice-07-plea.wav',58.50,1.00,[2.50,3.45,4.97,6.40],['তারপর মা কাঁদতে কাঁদতে বলল,','“বাবা,','একবার দরজা খোল।','আমি সব বলব।','ও আমাকে মেরে ফেলবে।”'],None),
('dilemma',P/'voice-08-dilemma.wav',68.00,1.22,[2.87,6.04,7.78,9.30],['ফোনের ওপাশে বাবা ফিসফিস করল,','“দরজা খুললে তোর মা বাঁচতেও পারে…','কিন্তু তুই মরবি।','আর না খুললে…','সত্যটা চিরদিনের মতো মরে যাবে।”'],2.87),
('climax',P/'voice-09-climax.wav',78.00,1.00,[1.95,3.58,5.15],['রাফির হাতে ফোন।','সামনে দরজা।','পেছনে জানালা।','আর বাইরে মায়ের শেষ চিৎকার।'],None),
('cta',ROOT/'dead-father-story/voice-cta.wav',87.20,1.00,[],['কমেন্টে শুধু A বা B লিখো।'],None)]

def trimmed(path):
    with wave.open(str(path),'rb') as w:
        sr=w.getframerate();width=w.getsampwidth();ch=w.getnchannels();a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2')
    assert width==2 and ch==1
    a=a.astype(np.float32)/32768;active=np.flatnonzero(np.abs(a)>.009)
    assert len(active)
    begin=max(0,active[0]/sr-.13);end=min(len(a)/sr,active[-1]/sr+.13)
    # Retains a generous quiet margin around the first/last non-silent samples.
    return begin,end

def clip(path,begin,end,rate):
    cmd=[FF,'-v','error','-ss',str(begin),'-t',str(end-begin),'-i',str(path),'-af',f'atempo={rate}', '-ar',str(SR),'-ac','1','-f','f32le','-']
    return np.frombuffer(subprocess.check_output(cmd),dtype='<f4').copy()

def load():
    sounds=[];cues=[]
    for name,path,start,rate,bounds,lines,ghost in SPECS:
        begin,end=trimmed(path);a=clip(path,begin,end,rate)
        if ghost is not None:
            # Effect only on father's quoted lines: subtle echo, not a second voice.
            i=max(0,round((ghost-begin)/rate*SR));delay=round(.09*SR);b=a.copy()
            if i+delay<len(a):a[i+delay:]+=b[i:-delay]*.12
        duration=len(a)/SR
        points=[0]+[max(0,min(duration,(v-begin)/rate)) for v in bounds]+[duration]
        assert len(points)==len(lines)+1 and all(x<=y for x,y in zip(points,points[1:])),name
        for l,r,s in zip(points,points[1:],lines):
            cues.append((start+l,90.0 if name=='cta' else start+r,s))
        sounds.append((name,start,a,rate,begin,end));print(f'{name}: {start:.2f}–{start+duration:.2f}, rate {rate:.2f}',flush=True)
    for p,q in zip(sounds,sounds[1:]):assert p[1]+len(p[2])/SR<=q[1]+.02,(p[0],q[0],p[1]+len(p[2])/SR,q[1])
    assert sounds[-1][1]+len(sounds[-1][2])/SR<=90
    return sounds,cues

def mix(sounds):
    n=90*SR;rng=np.random.default_rng(846);t=np.arange(n,dtype=np.float32)/SR
    rain=np.convolve(rng.normal(size=n).astype(np.float32),np.ones(8,dtype=np.float32)/8,'same')*.032
    # Suspense bed is original synthesized tones, rain and heartbeat.
    out=rain+.019*np.sin(2*np.pi*48*t)+.008*np.sin(2*np.pi*72*t)+.004*np.sin(2*np.pi*95*t)
    for b in np.arange(.3,87,1.25):
        for off,weight in ((0,1),(.19,.55)):
            i=round((b+off)*SR);z=np.arange(round(.15*SR),dtype=np.float32)/SR;out[i:i+len(z)]+=.05*weight*np.sin(2*np.pi*(50*z-30*z*z))*np.exp(-z*22)
    for b in (1.8,5.4,14.4,31.3,45.5,60.1,80.1):
        i=round((b+.20)*SR);z=np.arange(round(1.3*SR),dtype=np.float32)/SR;out[i:i+len(z)]+=.04*np.sin(2*np.pi*(38*z-5*z*z))*np.exp(-z*3)
    for b in (.3,1,1.7,17.4,18.3,19.2):
        i=round(b*SR);z=np.arange(round(.25*SR),dtype=np.float32)/SR;out[i:i+len(z)]+=.024*np.sin(2*np.pi*92*z)*np.sin(np.pi*z/.25)
    # Rustling door, subdued under the voice.
    for b in (30.6,33.4,60.1):
        i=round(b*SR);z=np.arange(round(.65*SR),dtype=np.float32)/SR;sh=rng.normal(size=len(z)).astype(np.float32)
        out[i:i+len(z)]+=.018*sh*np.exp(-z*8)*(.5+.5*np.cos(2*np.pi*12*z))
    # A wordless stylized distant cry, not a sampled human performance.
    i=round(82.9*SR);z=np.arange(round(1.15*SR),dtype=np.float32)/SR;env=np.sin(np.pi*z/1.15)**1.6;phase=2*np.pi*(360*z+50*z*z+3*np.sin(2*np.pi*5*z))
    out[i:i+len(z)]+=.018*(np.sin(phase)+.28*np.sin(phase*2)+.12*np.sin(phase*3))*env
    out[87*SR:]*=np.linspace(1,.55,3*SR,dtype=np.float32)
    for name,start,a,rate,b,e in sounds:
        p=round(start*SR);out[p:p+len(a)]+=.82*a
    peak=float(np.max(np.abs(out)));print('PCM peak',peak,flush=True);assert peak<.98
    with wave.open(str(P/'mix.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype('<i2').tobytes())

def srt(cues):
    def fmt(v):
        ms=round(v*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02},{ms:03}'
    with (ROOT/'mrito-baba-v2-bangla.srt').open('w',encoding='utf8') as f:
        for i,(a,b,s) in enumerate(cues,1):f.write(f'{i}\n{fmt(a)} --> {fmt(b)}\n{s}\n\n')
