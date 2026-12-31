import json, math, random, struct, wave
from array import array
from pathlib import Path
P=Path(__file__).parent; data=json.loads((P/'audio-data.json').read_text()); vo_timing=json.loads((P/'vo-timing.json').read_text()); sr=24000; dur=data['duration']; n=round(sr*dur); buf=array('f',[0])*n; random.seed(481)
# Mix the separately generated, user-selected natural Bengali performances. Each clip is time-fit to its authored dialogue window.
for line in data['lines']:
    src=P/'vo'/f"line-{line['id']:02d}.wav"
    if not src.exists(): raise FileNotFoundError(f'Missing VO: {src}')
    with wave.open(str(src),'rb') as w:
        ch=w.getnchannels(); in_sr=w.getframerate(); raw=struct.unpack('<%dh'%(w.getnframes()*ch),w.readframes(w.getnframes()))
    mono=array('f',(sum(raw[i:i+ch])/ch/32768 for i in range(0,len(raw),ch)))
    timing=vo_timing[str(line['id'])]
    if in_sr!=sr:
        tmp=src.with_name(src.stem+'-24k.wav')
        subprocess.run([str(P.parents[1]/'ComfyUI/.venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-linux-x86_64-v9.0.2'),'-y','-loglevel','error','-i',str(src),'-ar',str(sr),'-ac','1','-c:a','pcm_s16le',str(tmp)],check=True)
        with wave.open(str(tmp),'rb') as w: mono=array('f',(x/32768 for x in struct.unpack('<%dh'%w.getnframes(),w.readframes(w.getnframes()))))
        tmp.unlink()
    mono=mono[int(timing['source_start']*sr/in_sr):int(timing['source_end']*sr/in_sr)]
    start=max(0,round(line['t0']*sr)); end=min(n,round(line['t1']*sr)); room=max(1,end-start)
    ratio=1.35  # fixed requested playback rate for every dialogue line
    out_len=min(room,max(1,int(len(mono)/ratio)))
    peak=max((abs(x) for x in mono),default=1) or 1
    for i in range(out_len):
        p=i*ratio; ix=int(p); frac=p-ix; nxt=min(ix+1,len(mono)-1)
        sample=(mono[ix]*(1-frac)+mono[nxt]*frac)/peak
        fade=min(1,i/max(1,int(.015*sr)),(out_len-i)/max(1,int(.04*sr)))
        buf[start+i]+=sample*.55*fade
# Quiet office fan / room tone.
for j in range(n):
    t=j/sr; buf[j]+=(random.random()*2-1)*.006 + .009*math.sin(2*math.pi*58*t)*(0.8+.2*math.sin(2*math.pi*2.6*t))
# Playful G3 music bed; use a soft, sparse arpeggio under speech.
bpm=108; eighth=60/bpm/2; scale=[0,2,4,7,9,12,14,16]; root=196; pat=[0,-1,2,-1,4,3,-1,2,1,-1,3,-1,5,4,2,-1]
def tone(t0,f0,f1,ds,amp,tri=False):
    a=max(0,round(t0*sr)); b=min(n,round((t0+ds)*sr)); size=max(1,b-a)
    for j in range(a,b):
        u=(j-a)/size; f=f0*(f1/f0)**u if f0>0 and f1>0 else f0; ph=2*math.pi*(f0*u*ds+(f1-f0)*u*u*ds/2)
        env=min(1,(j-a)/max(1,.012*sr))*min(1,(b-j)/max(1,.08*sr)); z=math.sin(ph)
        if tri: z=(2/math.pi)*math.asin(z)
        buf[j]+=amp*env*z
steps=round(dur/eighth)
for i in range(steps):
    t=i*eighth; st=i%16; bar=(i//16)%4
    if st%8==0: tone(t,root*.5,root*.49,.45,.075,True);tone(t,150,70,.12,.05)
    if st%8==4: tone(t,root*.75,root*.74,.3,.05,True)
    idx=pat[(st+bar*3)%16]
    if idx>=0 and random.random()>.18: tone(t,root*2**(scale[idx%len(scale)]/12),root*2**(scale[idx%len(scale)]/12)*.995,.22,.045,True)
# Mild SFX accents on the authored cue timings: low thumps and soft bells.
for s in data['sfx']:
    name=s['name'];t=s['t'];v=s.get('v',1)
    if name in ('thud','slam','doorslam'):
        tone(t,100,38,.22,.16*v)
    elif name in ('ding','bell'):
        tone(t,1320,1300,.5,.045);tone(t,1980,1960,.35,.025)
# Soft limiter and stereo 24 kHz WAV.
peak=max(abs(x) for x in buf) or 1; gain=min(1,.88/peak); out=P/'soundtrack.wav'
raw=bytearray(n*4)
for i,x in enumerate(buf):
    z=max(-.95,min(.95,x*gain)); q=int(z*32767);struct.pack_into('<hh',raw,i*4,q,q)
with wave.open(str(out),'wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes(raw)
print('Wrote',out,'seconds',dur,'peak',peak,'gain',gain)
