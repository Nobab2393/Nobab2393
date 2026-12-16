"""Bangla dialogue edit, original horror score, SFX, lip-sync data and SRT."""
from pathlib import Path
import json,math,subprocess,wave
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;SR=48000;D=50.0;N=SR*50;FF=imageio_ffmpeg.get_ffmpeg_exe()
STARTS={'message':0.0,'setup':3.05,'clues':9.65,'call':17.55,'ring':21.92,'reveal':25.35,'father':33.45,'meem':35.35,'choice':37.15,'loop':46.10}
TEXT={
'message':'কাল কবুল বলার পরও... আগের মতোই দেখা হবে তো?',
'setup':'রাত ২টা। মিরপুরে লোডশেডিং। ঘুমন্ত স্বামীর ফোনে মেসেজটা দেখে তানিয়া জমে গেল।',
'clues':'নাম সেভ করা—‘অফিস’। সাথেই অচেনা একটা নম্বরে ৫০ হাজার টাকার বিকাশ—আর রিপ্লাই, “টাকা লাগবে না।”',
'call':'মেয়েটা কে? তানিয়া নিজের ফোন থেকে ওই নম্বরে কল দিল।',
'ring':'আর তখনি... পাশের ঘর থেকে ফোনটা বেজে উঠল!',
'reveal':'দরজা খুলতেই ওর নিশ্বাস থেমে গেল। মেহেদি-রাঙা হাতে কাঁপছে—ওর নিজের ছোট বোন মীম! কালই যার বিয়ে।',
'father':'অন্য ঘরেই হার্টের রোগী বাবা।',
'meem':'আপা, বাবা মরে যাবে!',
'choice':'তুমি হলে কী করতে? A—সব ফাঁস করো; তাতে বাবা হয়তো বাঁচবেন না। নাকি B—চুপ থাকো; নিরপরাধ ছেলেটার জীবন নষ্ট করো?',
'loop':'কমেন্টে লেখো! কারণ অন্ধকারে এখনো জ্বলজ্বল করছে—'}
CUES=[
(0.0,3.048,TEXT['message']),
(3.05,5.30,'রাত ২টা। মিরপুরে লোডশেডিং।'),
(5.30,9.552,'ঘুমন্ত স্বামীর ফোনে মেসেজটা দেখে তানিয়া জমে গেল।'),
(9.65,11.60,'নাম সেভ করা—‘অফিস’।'),
(11.60,17.45,'সাথেই অচেনা একটা নম্বরে ৫০ হাজার টাকার বিকাশ—আর রিপ্লাই, “টাকা লাগবে না।”'),
(17.55,19.20,'মেয়েটা কে?'),
(19.20,21.183,'তানিয়া নিজের ফোন থেকে ওই নম্বরে কল দিল।'),
(21.92,25.302,TEXT['ring']),
(25.35,28.0,'দরজা খুলতেই ওর নিশ্বাস থেমে গেল।'),
(28.0,31.0,'মেহেদি-রাঙা হাতে কাঁপছে—ওর নিজের ছোট বোন মীম!'),
(31.0,33.34,'কালই যার বিয়ে।'),
(33.45,35.257,TEXT['father']),
(35.35,37.022,TEXT['meem']),
(37.15,38.70,'তুমি হলে কী করতে?'),
(38.70,42.0,'A—সব ফাঁস করো; তাতে বাবা হয়তো বাঁচবেন না।'),
(42.0,45.961,'নাকি B—চুপ থাকো; নিরপরাধ ছেলেটার জীবন নষ্ট করো?'),
(46.10,47.80,'কমেন্টে লেখো!'),
(47.80,49.929,'কারণ অন্ধকারে এখনো জ্বলজ্বল করছে—')]

def timed_voice(name):
    src=P/'voice'/f'{name}.wav'
    with wave.open(str(src),'rb') as w:
        sr=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2')
    ids=np.where(np.abs(a)>300)[0]
    pad=round(.03*sr);lo=max(0,ids[0]-pad);hi=min(len(a),ids[-1]+pad)
    trimmed=a[lo:hi]
    tmp=P/'.trim.wav'
    with wave.open(str(tmp),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(trimmed.tobytes())
    raw=subprocess.check_output([FF,'-v','error','-i',str(tmp),'-af','atempo=1.1','-ar',str(SR),'-ac','1','-f','f32le','-'])
    tmp.unlink()
    v=np.frombuffer(raw,dtype='<f4').copy();v*=.82/max(.82,float(np.max(np.abs(v))))
    return v

def add(dst,at,v,amp=1):
    j=round(at*SR)
    if j<0:v=v[-j:];j=0
    v=v[:len(dst)-j];dst[j:j+len(v)]+=v*amp

def tone(f,d,a=.1,decay=0,phase=0):
    n=round(d*SR);t=np.arange(n)/SR;env=np.minimum(1,t/.01)*np.minimum(1,(d-t)/.03)
    if decay:env*=np.exp(-decay*t)
    return (a*env*np.sin(2*np.pi*f*t+phase)).astype('float32')
def noise(d,a=.1,decay=0,seed=1):
    n=round(d*SR);t=np.arange(n)/SR;env=np.minimum(1,t/.005)*np.minimum(1,(d-t)/.03)
    if decay:env*=np.exp(-decay*t)
    return (a*env*np.random.default_rng(seed).standard_normal(n)).astype('float32')
def low(x,k=11):return np.convolve(x,np.ones(k,dtype='float32')/k,mode='same')
def kick(a=.25):
    n=round(.38*SR);t=np.arange(n)/SR;f=49+64*np.exp(-t*16);ph=2*np.pi*np.cumsum(f)/SR
    return (a*np.exp(-t*8)*np.sin(ph)).astype('float32')
def piano(f,d=1.6,a=.05):
    n=round(d*SR);t=np.arange(n)/SR
    return (a*(np.sin(2*np.pi*f*t)+.35*np.sin(2*np.pi*2*f*t)+.12*np.sin(2*np.pi*3*f*t))*np.exp(-t*2.5)*np.minimum(1,t/.008)).astype('float32')
def creak(seed=4):
    n=round(1.1*SR);t=np.arange(n)/SR;f=175+75*np.sin(t*4.5)
    return (low(noise(1.1,.18,1.2,seed),9)+.03*np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t)).astype('float32')
def pop():
    return (tone(740,.13,.10,14)+tone(1080,.13,.06,12)).astype('float32')

def make_audio():
    timed=P/'timed';timed.mkdir(exist_ok=True)
    V={};clips=[]
    for name,start in STARTS.items():
        v=timed_voice(name);V[name]=v
        with wave.open(str(timed/f'{name}.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((v*32767).astype('<i2').tobytes())
        clips.append({'name':name,'start':start,'end':round(start+len(v)/SR,3),'text':TEXT[name]})
    voice=np.zeros(N,dtype='float32')
    for name,start in STARTS.items():add(voice,start,V[name],.96)
    music=np.zeros(N,dtype='float32');sfx=np.zeros(N,dtype='float32');t=np.arange(N,dtype='float32')/SR
    # Original low dark-horror drone, deliberately quiet and mostly absent after the reveal.
    drone=(np.sin(2*np.pi*43.65*t)+.35*np.sin(2*np.pi*65.41*t)+.14*np.sin(2*np.pi*87.31*t)).astype('float32')
    env=np.minimum(1,t/.4)*np.minimum(1,(D-t)/.4)
    music+=drone*.018*env
    for at in np.arange(3.05,21.12,.75):add(music,float(at),tone(55,.20,.018,7))
    # Sparse piano after the reveal and under the moral choice.
    for at,f in ((25.6,146.83),(28.5,130.81),(31.3,110.0),(33.55,146.83),(35.45,123.47),(37.2,110.0),(40.0,98.0),(43.0,82.41)):
        add(music,at,piano(f,2.0,.065))
    # Crickets, clock, message pop, heartbeat and distant ringtone.
    rng=np.random.default_rng(27)
    for at in np.arange(.4,50,1.7):
        add(sfx,float(at),tone(3900+rng.uniform(-250,250),.055,.005,12),1)
    for at in np.arange(9.65,21.12,.5):add(sfx,float(at),tone(1550,.035,.014,18))
    add(sfx,0,pop());add(sfx,.08,kick(.28));add(sfx,49.75,pop())
    for at in np.arange(25.35,37.0,.72):
        add(sfx,float(at),kick(.075));add(sfx,float(at+.18),kick(.052))
    ring=tone(860,.16,.035,8)+tone(1180,.16,.018,8)
    for at in np.arange(21.92,25.30,.22):add(sfx,float(at),ring)
    add(sfx,24.25,creak());add(sfx,28.48,kick(.36));add(sfx,28.50,noise(.45,.12,7,8))
    add(sfx,35.35,kick(.18));add(sfx,37.15,kick(.22))
    # Dialogue-first mix, then the scripted 0.8 seconds of true dead silence.
    sm=np.zeros(N,dtype='float32')
    for c in clips:
        j=round(c['start']*SR);k=min(N,round(c['end']*SR)+SR//4);sm[j:k]=1
    sm=np.convolve(sm,np.ones(2401,dtype='float32')/2401,mode='same')
    mix=voice+(music+sfx)*(1-.42*sm)
    mix*=.88/max(.10,float(np.max(np.abs(mix))))
    j0,j1=round(21.115*SR),round(21.92*SR);fade=round(.02*SR)
    mix[j0-fade:j0]*=np.linspace(1,0,fade,dtype='float32')
    mix[j1:j1+fade]*=np.linspace(0,1,fade,dtype='float32')
    mix[j0:j1]=0
    stereo=np.column_stack([mix,mix])
    with wave.open(str(P/'mix.wav'),'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((stereo*32767).astype('<i2').tobytes())
    def stamp(x):
        ms=round(x*1000);h=ms//3600000;ms%=3600000;m=ms//60000;ms%=60000;s=ms//1000;ms%=1000
        return f'{h:02}:{m:02}:{s:02},{ms:03}'
    srt='\n\n'.join(f'{i}\n{stamp(a)} --> {stamp(b)}\n{s}' for i,(a,b,s) in enumerate(CUES,1))+'\n'
    (ROOT/'tania-2am-choice-bangla.srt').write_text(srt,encoding='utf-8')
    timing={'duration':D,'fps':24,'sample_rate':SR,'clips':clips,'cues':[{'start':a,'end':b,'text':s} for a,b,s in CUES],
            'music_silence':[21.115,21.92],'meem_line':[35.35,36.97],'twist':28.5,'voices':{'narrator':'voice-64','meem':'voice-65'},'tempo':1.1}
    (P/'timing.json').write_text(json.dumps(timing,ensure_ascii=False,indent=2),encoding='utf-8')
    print('clips',clips);print('duration',D,'cues',len(CUES),'peak',float(np.max(np.abs(mix))))
if __name__=='__main__':make_audio()
