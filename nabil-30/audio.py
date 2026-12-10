"""Native Bangla speech edit, sparse horror ambience, captions and SRT.
All timing is designed for exactly 30 seconds at 48 kHz stereo.
"""
from pathlib import Path
import wave,json,math,subprocess
import numpy as np
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;SR=48000;D=30.0;N=round(SR*D)
FF=imageio_ffmpeg.get_ffmpeg_exe()

def read_wav(path):
    with wave.open(str(path),'rb') as w:
        assert w.getnchannels()==1 and w.getsampwidth()==2
        return w.getframerate(),np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float64)/32768

def save_wav(path,a,sr=SR):
    a=np.clip(a,-1,1);data=(a*32767).astype('<i2')
    with wave.open(str(path),'wb') as w:w.setnchannels(1 if a.ndim==1 else a.shape[1]);w.setsampwidth(2);w.setframerate(sr);w.writeframes(data.tobytes())

def speech_part(file,ss,to,speed,through_door=False):
    """Trim and pitch-preserving tempo change; never alter the approved wording."""
    tmp=P/('.clip-'+Path(file).stem+'.wav')
    filters=f'atempo={speed},aresample={SR}'
    if through_door:filters+=',highpass=f=150,lowpass=f=2600,aecho=0.75:0.82:32:0.10'
    subprocess.run([FF,'-v','error','-y','-ss',str(ss),'-to',str(to),'-i',str(P/file),'-af',filters,'-ac','1','-c:a','pcm_s16le',str(tmp)],check=True)
    sr,a=read_wav(tmp);tmp.unlink();assert sr==SR
    # Remove edit-edge clicks without clipping the first or last phoneme.
    k=min(round(.005*SR),len(a)//2)
    if k:a[:k]*=np.linspace(0,1,k);a[-k:]*=np.linspace(1,0,k)
    return a

def srt_time(t):
    ms=round(t*1000);h=ms//3600000;ms%=3600000;m=ms//60000;ms%=60000;s=ms//1000;ms%=1000
    return f'{h:02}:{m:02}:{s:02},{ms:03}'

def env_burst(dst,start,dur,fn):
    i=round(start*SR);n=round(dur*SR);i=max(0,i);j=min(N,i+n)
    if j>i:dst[i:j]+=fn(np.arange(j-i)/SR,j-i)

def build():
    mix=np.zeros(N,dtype=np.float64);voice_side=np.zeros(N);cues=[];clips=[]
    def add_clip(name,file,ss,to,speed,start,parts,gain=.82):
        a=speech_part(file,ss,to,speed,through_door=(name=='mother'))
        peak=max(1e-6,float(np.max(np.abs(a))));a*=min(3.5,gain/peak)
        i=round(start*SR);j=min(N,i+len(a));mix[i:j]+=a[:j-i]
        if name=='mother':voice_side[i:j]+=a[:j-i]*.10
        dur=len(a)/SR;weights=np.array([max(1,w) for _,w in parts],float);bounds=np.r_[0,np.cumsum(weights)/weights.sum()*dur]
        for k,(text,w) in enumerate(parts):
            cues.append({'start':round(start+bounds[k],3),'end':round(start+bounds[k+1],3),'text':text,'clip':name})
        clips.append({'name':name,'start':start,'end':round(start+dur,3)})
    # Approved trimmed script. Visual twist precedes the phone-identification line at 14.4s.
    add_clip('hook','voice-hook.wav',.20,6.30,1.40,.15,[('মৃত ভাইয়ের মেসেজ…',2),('মায়ের ফোন থেকে?',3),('রিপ্লাই দিলে মা মরবে।',4)])
    # Align hook captions to the narrator's actual sentence pauses.
    cues[0]['end']=cues[1]['start']=1.50
    cues[1]['end']=cues[2]['start']=2.78
    add_clip('setup-a','voice-setup-a.wav',.20,3.05,1.25,4.55,[('তানভীর ঈদে বুড়িগঙ্গায় ডুবে মারা যায়।',6)])
    add_clip('setup-b','voice-setup-b.wav',.25,3.15,1.25,6.95,[('তিন মাস পর, রাত ৩:১৩।',5)])
    add_clip('setup-c','voice-setup-c.wav',.20,3.40,1.25,9.40,[('মেসেজ: নাবিল, ঘাটে আয়। একা।',5)])
    add_clip('twist-a','voice-twist.wav',.25,2.10,1.20,12.25,[('মা পাশের ঘরে ঘুমাচ্ছে।',4)])
    add_clip('twist-b','voice-twist.wav',2.55,4.25,1.15,14.40,[('মায়ের ফোন নাবিলের হাতে।',4)])
    add_clip('twist-c','voice-twist.wav',4.85,6.60,1.15,16.15,[('তবু মেসেজ টাইপ হচ্ছে।',4)])
    add_clip('betrayal-a','voice-betrayal.wav',.20,3.00,1.15,17.85,[('আম্মু ধাক্কা দিয়েছিল। নদী না।',5)])
    add_clip('betrayal-b','voice-betrayal.wav',3.55,5.00,1.15,20.35,[('খাট কড়কড় করে উঠল।',4)])
    add_clip('betrayal-c','voice-betrayal.wav',5.65,7.70,1.25,21.62,[('পায়ের শব্দ থামল দরজার বাইরে।',5)])
    add_clip('mother','voice-mother.wav',.28,2.45,1.10,23.85,[('নাবিল… ফোনটা দে, বাবা।',4)],gain=.52)
    add_clip('ending','voice-ending.wav',.25,3.10,1.15,27.10,[('তুমি কী করতে?',2),('কমেন্টে A বা B।',4)])
    # Keep the final caption and composition fully stable for the last two seconds.
    cues[-1]['end']=30.0
    # Ambience: fan, distant traffic, low drone, sparse heartbeat. Deterministic noise.
    rng=np.random.default_rng(313);t=np.arange(N)/SR
    amb=np.zeros(N);side=voice_side
    fan=.5+.5*np.sin(2*np.pi*.13*t)
    amb+=.014*np.sin(2*np.pi*52*t+.4*np.sin(2*np.pi*.13*t))+.007*np.sin(2*np.pi*104*t)*fan
    for rate,amp in [(170,.010),(730,.0035)]:
        base=rng.normal(0,1,round(D*rate)+2);base/=max(1e-6,np.std(base));amb+=amp*np.interp(t,np.arange(len(base))/rate,base)
    amb+=.010*np.sin(2*np.pi*55*t)+.006*np.sin(2*np.pi*82.5*t+.4)
    # heartbeat, deliberately felt more than heard
    for st in np.arange(.8,30,1.42):
        env_burst(amb,st,.22,lambda q,n:(np.sin(2*np.pi*48*q)*np.exp(-q*20)+.45*np.sin(2*np.pi*43*np.maximum(0,q-.13))*np.exp(-np.maximum(0,q-.13)*22))*.025)
    # One hook vibration and slow typing-dot ticks.
    env_burst(amb,.12,.34,lambda q,n:(np.sin(2*np.pi*93*q)+.35*np.sin(2*np.pi*171*q))*(.5+.5*np.sin(2*np.pi*28*q))**2*.11)
    for st in [.88,1.19,12.62,13.18,14.56,15.14,16.02,16.48]:
        env_burst(amb,st,.035,lambda q,n:np.sin(2*np.pi*1350*q)*np.exp(-q*100)*.05)
    # River water and two very distant dog barks.
    for st in [4.8,5.55,6.2]:env_burst(amb,st,.7,lambda q,n:rng.normal(0,1,n)*np.sin(np.pi*q/.7)**2*.012)
    for st in [8.35,8.72]:
        env_burst(amb,st,.15,lambda q,n:np.sin(2*np.pi*(430*q-520*q*q))*.014*np.exp(-q*8))
    # Bed creak, four bare footsteps, hand pressing wood.
    env_burst(amb,20.32,.95,lambda q,n:(np.sin(2*np.pi*(175*q-48*q*q))*.035+rng.normal(0,1,n)*.012)*np.sin(np.pi*np.minimum(1,q/.95))**2)
    def step_sound(q,n):return np.sin(2*np.pi*72*q)*np.exp(-q*24)*.09+rng.normal(0,1,n)*np.exp(-q*35)*.025
    for st in [21.72,22.12,22.52,22.92]:
        env_burst(amb,st,.18,step_sound);env_burst(side,st,.18,lambda q,n:step_sound(q,n)*.55)
    env_burst(amb,23.96,.42,lambda q,n:(np.sin(2*np.pi*118*q)*np.exp(-q*10)*.06+rng.normal(0,1,n)*np.exp(-q*16)*.018))
    env_burst(side,23.96,.42,lambda q,n:np.sin(2*np.pi*118*q)*np.exp(-q*10)*.012)
    # Duck ambience under speech with a smoothed envelope; preserve the silence beats.
    speech_env=np.zeros(N)
    for c in clips:speech_env[round(c['start']*SR):round(c['end']*SR)]=1
    k=480;cs=np.r_[0,np.cumsum(speech_env)];idx=np.arange(N);lo=np.clip(idx-k//2,0,N);hi=np.clip(idx+k//2,0,N);sm=(cs[hi]-cs[lo])/np.maximum(1,hi-lo)
    out=mix+amb*(1-.38*sm)
    silences=[(13.85,14.35),(23.30,23.80),(26.60,27.10)]
    for a,b in silences:out[round(a*SR):round(b*SR)]=0;side[round(a*SR):round(b*SR)]=0
    fade=np.ones(N);k=round(.35*SR);fade[-k:]=np.linspace(1,0,k);out*=fade;side*=fade
    stereo=np.column_stack([out-side*.4,out+side*.4]);save_wav(P/'mix.wav',stereo)
    timing={'duration':D,'sample_rate':SR,'clips':clips,'cues':cues,'silences':silences,'black_cut':[23.30,23.80],'freeze_start':28.0}
    (P/'timing.json').write_text(json.dumps(timing,ensure_ascii=False,indent=2))
    srt='\n\n'.join(f"{i}\n{srt_time(c['start'])} --> {srt_time(c['end'])}\n{c['text']}" for i,c in enumerate(cues,1))+'\n'
    (ROOT/'nabil-30-bangla.srt').write_text(srt)
    print('Narration clips:',clips)
    print('PCM peak:',float(np.max(np.abs(out))),'cues:',len(cues))
if __name__=='__main__':build()