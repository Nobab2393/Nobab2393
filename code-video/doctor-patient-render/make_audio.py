import json, math, random, struct, wave
from array import array
from pathlib import Path
P=Path(__file__).parent; data=json.loads((P/'audio-data.json').read_text()); sr=24000; dur=data['duration']; n=round(sr*dur); buf=array('f',[0])*n; random.seed(481)
# Formant-voice fallback matching the source project's export-only synth voice: mouth-viseme-driven, intentionally synthetic.
for line in data['lines']:
    keys=line.get('keys',[])
    if not keys: continue
    start=max(0,round(line['t0']*sr)); end=min(n,round(line['t1']*sr)); who=line['who']; f0={'doctor':108,'patient':152}.get(who,128)*(1+(line.get('energy',1)-1)*.12)
    if end<=start: continue
    ki=0; phase=0.; length=end-start; en=math.sqrt(max(.1,line.get('energy',1)))
    for j in range(start,end):
        t=j/sr; u=(t-line['t0'])/max(.1,line['t1']-line['t0'])
        while ki<len(keys)-2 and keys[ki+1]['t']<t: ki+=1
        if not keys: break
        a=keys[ki]; b=keys[min(ki+1,len(keys)-1)]; span=max(1e-6,b['t']-a['t']); q=max(0,min(1,(t-a['t'])/span)); v=a['v']; wv=b['v']
        op=v.get('o',0)*(1-q)+wv.get('o',0)*q; wide=v.get('w',.95)*(1-q)+wv.get('w',.95)*q
        # slight intonation movement, keeping source role pitches distinct
        freq=f0*(1+(-.1*u if not line['text'].strip().endswith('?') else .16*u)+.018*math.sin(t*13+line['id']))
        phase+=2*math.pi*freq/sr
        f1=300+600*op; f2=max(700,900+1300*((wide-.5)/.9)); val=0.
        # Harmonic sum through two resonant band-pass responses.
        for h in range(1,29):
            fh=freq*h
            r1=(fh/f1); r2=(fh/f2)
            q1=7.;q2=9.
            m1=(r1/q1)/math.sqrt((1-r1*r1)**2+(r1/q1)**2)
            m2=(r2/q2)/math.sqrt((1-r2*r2)**2+(r2/q2)**2)
            val+=(m1*.5+m2*.55)*math.sin(phase*h)/h
        env=min(1,(j-start)/max(1,.02*sr))*min(1,(end-j)/max(1,.09*sr))
        buf[j]+=val*op*.10*en*env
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
