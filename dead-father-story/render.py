"""Render the approved dressed-stickman horror choice story (90s / vertical)."""
from pathlib import Path
from functools import lru_cache
import sys, math, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
from hires import Surface,Sprite
from typography import text,caption
from characters import figure

FPS=24;D=90;SR=48000
# Native generated speech; exact placement leaves the first twist before 30 s.
CLIPS=[('hook',.08),('voice-setup',8.90),('voice-twist-intro',20.80),('voice-ghost',26.12),('voice-mother',30.25),('voice-warning',38.90),('voice-feet',48.80),('voice-fear',58.15),('voice-dilemma',68.70),('voice-climax',78.00),('voice-cta',86.75)]
CUES=[
(.08,3.80,'যদি মৃত বাবার ফোন আসে, তুমি কি ধরবে?'),(3.80,6.38,'না ধরলে মা মরবে।'),(6.38,8.85,'ধরলে বাবার খুনি জানতে হবে।'),
(8.90,13.45,'তিন বছর আগে রাফির বাবা নদীতে মারা যান।'),(13.45,15.20,'সবাই বলেছিল দুর্ঘটনা।'),(15.20,18.60,'সেই রাতে বিদ্যুৎ নেই। দুইটা সতেরোয় ফোন বেজে উঠল।'),(18.60,20.70,'আব্বু কলিং।'),
(20.80,23.10,'রাফি ফোন ধরল।'),(23.10,26.00,'ওপাশে বাবার কণ্ঠ ফিসফিস করে উঠল।'),(26.12,28.16,'তোর মা মিথ্যা বলছে।'),
(30.25,33.10,'দরজার ওপাশে মা কাঁদছেন।'),(33.10,35.25,'বাবা এসেছে! দরজা খোল!'),
(38.90,42.05,'ফোনে বাবার সতর্কবাণী, দরজা খুলিস না।'),(42.05,45.60,'মায়ের পেছনে লম্বা একটা ছায়া।'),(45.60,48.65,'তার হাতে পুরোনো ঘড়ি।'),
(48.80,51.25,'রাফি দরজার নিচে তাকাল।'),(51.25,55.40,'মায়ের পায়ের পাশে আরেক জোড়া পা।'),(55.40,57.56,'ভেজা ঘড়িটা বাবার।'),
(58.15,61.60,'মা দরজায় লুটিয়ে পড়লেন।'),(61.60,64.70,'ছায়াটা ধীরে হাত তুলল।'),(64.70,67.35,'ভয়ে রাফির চোখ বেয়ে জল নামল।'),
(68.70,72.30,'বাবার কণ্ঠ বলল, দরজা খুললে মাকে বাঁচাতে পারিস।'),(72.30,77.54,'না খুললে জানালা দিয়ে পালিয়ে সত্যটা খুঁজে বের কর।'),
(78.00,81.65,'বাইরে শেষবারের মতো মায়ের আর্তনাদ।'),(81.65,85.96,'ফোন, দরজা আর অন্ধকার জানালার মাঝখানে রাফি।'),
(86.75,90.00,'কমেন্টে শুধু এ বা বি লিখো।')]
BG={}
for name in ('room','river','door','door-floor','window','corridor'):
    BG[name]=Image.open(P/(name+'.png')).convert('RGB').resize((570,1014),Image.Resampling.LANCZOS)
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
# Small cached grain patterns, composited into the high-resolution output.
rng=np.random.default_rng(809)
GRAIN=[]
for i in range(8):
    a=rng.integers(0,540*960,2300); im=Image.new('RGBA',(540,960)); dr=ImageDraw.Draw(im)
    for q in a:dr.point((int(q%540),int(q//540)),fill=(201,220,218,18))
    GRAIN.append(im)

def plate(name,t,shake=0):
    # Distinct tight crops every 2–3 seconds and subtle moving push-ins.
    step=int(t//2.5); dx=int(7+3*math.sin(t*.23)+4*(step%3-1)+shake);dy=int(13+5*math.sin(t*.15)+3*(step%2))
    dx=max(0,min(30,dx));dy=max(0,min(54,dy))
    return BG[name].crop((dx,dy,dx+540,dy+960)).convert('RGBA')

def bengali(im,s,x,y,size=27,maxw=480,col=(237,251,248,255),center=False):
    a=text(s,size,col,maxw).image; a=a.resize((max(1,a.width//2),max(1,a.height//2)),Image.Resampling.LANCZOS)
    im.alpha_composite(a,(round(x-a.width/2 if center else x),round(y)))

def label(im,s,x,y,w=210):
    d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((x,y,x+w,y+46),radius=7,fill=(5,18,22,236),outline=(98,176,174,255),width=2)
    bengali(im,s,x+w/2,y+10,23,w-20,center=True)

def call_card(im,x,y,w=196,h=113):
    d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((x,y,x+w,y+h),radius=13,fill=(7,13,18,252),outline=(93,198,196,255),width=3)
    d.rounded_rectangle((x+7,y+12,x+w-7,y+h-12),radius=8,fill=(17,47,53,255),outline=(71,145,145,255),width=1)
    bengali(im,'আব্বু কলিং…',x+w/2,y+32,22,w-20,(201,255,249,255),True)
    d.ellipse((x+w/2-7,y+h-18,x+w/2+7,y+h-10),fill=(120,216,203,255))

def shadowgap(im,t):
    d=ImageDraw.Draw(im,'RGBA');q=2*math.sin(t*2)
    d.polygon([(421,765),(536,765),(529,812),(356,812)],fill=(37,61,61,255));d.line((421,765,538,765),fill=(100,144,140,255),width=2)
    d.polygon([(441,765),(454,765),(427+q,804),(400+q,811)],fill=(3,6,8,255));d.polygon([(485,765),(499,765),(498-q,810),(468-q,809)],fill=(3,6,8,255))

def storm(im,t,indoor=False):
    d=ImageDraw.Draw(im,'RGBA')
    if not indoor:
        for j in range(50):
            x=(j*79+int(t*95))%550;y=(j*137+int(t*275))%970
            d.line((x,y,x-4,y+14),fill=(119,159,160,90),width=1)
    if any(abs(t-x)<.065 for x in (1.8,5.5,14.3,31.4,45.5,60.1,80.1)):
        flash=Image.new('RGBA',im.size,(180,220,222,30));im.alpha_composite(flash)

def person(im,x,y,s,who,t,**k):
    k.setdefault('phase',t*2);k.setdefault('blink',t%3.8<.10)
    figure(im,(x,y+2*math.sin(t*1.4)),s,who,**k)

def watch(im,x,y,s=1,t=0):
    d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((x-6*s,y-40*s,x+6*s,y+40*s),radius=int(3*s),fill=(62,51,42,255),outline=(12,18,20,255),width=max(1,int(2*s)))
    d.ellipse((x-17*s,y-17*s,x+17*s,y+17*s),fill=(40,50,48,255),outline=(188,175,141,255),width=max(1,int(3*s)))
    d.line((x,y,x+8*s,y-5*s),fill=(208,217,197,255),width=max(1,int(2*s)));d.line((x,y,x-3*s,y-10*s),fill=(208,217,197,255),width=max(1,int(2*s)))
    yy=y+47*s+int((t*16)%20);d.ellipse((x-2*s,yy,x+2*s,yy+5*s),fill=(161,225,229,220))

def ghost_wave(im,t,x=140,y=360):
    d=ImageDraw.Draw(im,'RGBA')
    for j in range(60):
        q=3+18*(.5+.5*math.sin(j*.67+t*7)); xx=x+j*4
        d.line((xx,y-q,xx,y+q),fill=(121,217,211,155),width=2)

def cards(im,t):
    d=ImageDraw.Draw(im,'RGBA')
    for y in (92,420):d.rounded_rectangle((26,y,514,y+280),radius=18,fill=(5,19,24,242),outline=(105,183,177,255),width=2)
    # A: a door beginning to open, mother reaching, tall figure behind.
    d.polygon([(331,171),(423,151),(423,329),(331,329)],fill=(39,55,57,255),outline=(136,166,156,255),width=3)
    d.polygon([(342,177),(409,162),(409,318),(342,318)],fill=(1,5,8,255))
    person(im,383,202,.62,'Shadow',t,emotion='fear',horror=True);person(im,303,233,.52,'Mother',t,emotion='sad',reach=.8)
    # B: running/escaping toward the dark window, phone retained; mother fades.
    d.rectangle((337,488,461,623),fill=(3,10,13,255),outline=(117,151,148,255),width=3)
    d.polygon([(341,490),(392,504),(392,626),(341,621)],outline=(100,140,138,255),fill=(20,37,41,255))
    # The boy is half way through the window, still clutching the lit phone.
    person(im,389+4*math.sin(t*2),505,.60,'Rafi',t,emotion='fear',phone=True,reach=.5,kneel=.5)
    person(im,285,535,.40,'Mother',t,emotion='sad')
    d.line((295,655,435,655),fill=(111,205,195,255),width=3);d.polygon([(435,655),(421,648),(421,662)],fill=(111,205,195,255))
    f=ImageFont.truetype(FONT,29)
    d.text((45,105),'A:',font=f,fill=(243,250,238,255));bengali(im,'মাকে বাঁচাও',92,110,31,380,(243,250,238,255))
    d.text((45,433),'B:',font=f,fill=(243,250,238,255));bengali(im,'সত্য খুঁজো',92,438,31,380,(243,250,238,255))

def frame(t):
    if t>=88:t=88 # explicit 2-second visual freeze
    if t<3.8:
        im=plate('room',t);shadowgap(im,t);person(im,160,420,1.33,'Rafi',t,phone=True,emotion='fear');call_card(im,304,143,198,102)
        d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((22,36,518,112),radius=10,fill=(5,15,19,239),outline=(94,189,184,255),width=2);bengali(im,'মৃত বাবা ফোন করলে?',270,55,37,470,center=True)
        storm(im,t,True)
    elif t<10.8:
        im=plate('river',t);d=ImageDraw.Draw(im,'RGBA');label(im,'৩ বছর আগে',25,38,158)
        for j in range(4):
            x=60+j*34;d.ellipse((x-6,530,x+6,542),fill=(5,12,14,245));d.line((x,543,x,591),fill=(5,12,14,245),width=7)
        v=t-3.8;father=Image.new('RGBA',(350,350));figure(father,(175,65),.8,'Father','sad',phase=v*4)
        father=father.rotate(-min(80,v*25),resample=Image.Resampling.BICUBIC,expand=False);im.alpha_composite(father,(108+int(v*5),int(310+v*22)))
        if t>7:
            d=ImageDraw.Draw(im,'RGBA');d.line((36,619,260,575),fill=(175,153,87,180),width=7)
        storm(im,t)
    elif t<20.8:
        im=plate('room',t);shadowgap(im,t);shot=int((t-10.8)//2.5)
        person(im,170 if shot%2==0 else 205,400,1.50 if shot%2==0 else 1.8,'Rafi',t,phone=True,emotion='fear',ear=.1)
        d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((24,37,176,87),radius=7,fill=(4,14,18,238),outline=(101,171,169,255),width=2)
        d.text((44,47),'2:17 AM',font=ImageFont.truetype(FONT,23),fill=(218,242,238,255))
        call_card(im,297,140,205,112);storm(im,t,True)
    elif t<29.9:
        im=plate('room',t);shot=int((t-20.8)//2.5)
        person(im,228 if shot%2==0 else 210,289 if shot%2==0 else 245,2.05 if shot%2==0 else 2.48,'Rafi',t,phone=True,emotion='fear',ear=1,horror=t>=26.12)
        d=ImageDraw.Draw(im,'RGBA')
        for i in range(5):
            x=240+i*12+3*math.sin(t*3+i);y=420-i*5;d.ellipse((x,y,x+18,y+7),outline=(155,205,203,115),width=1)
        ghost_wave(im,t,136,640)
        if t>=26.12:label(im,'তোর মা মিথ্যা বলছে…',58,175,425)
    elif t<38.9:
        im=plate('corridor' if t<33.3 or t>36 else 'door',t,shake=3*math.sin(t*25));
        if t<33.3 or t>36:
            person(im,265,375,1.40,'Mother',t,emotion='sad',reach=.45,tears=True)
        else:
            person(im,300,460,.9,'Mother',t,emotion='sad',reach=.6,tears=True)
        label(im,'বাবা এসেছে!',50,130,225);storm(im,t)
    elif t<48.8:
        left=plate('room',t).crop((0,0,265,960));right=plate('corridor',t).crop((275,0,540,960));im=Image.new('RGBA',(540,960),(3,10,13,255));im.alpha_composite(left,(0,0));im.alpha_composite(right,(275,0));d=ImageDraw.Draw(im,'RGBA');d.rectangle((265,0,275,960),fill=(85,135,134,255))
        shot=int((t-38.9)//2.5)
        person(im,142,383 if shot%2==0 else 333,1.12 if shot%2==0 else 1.34,'Rafi',t,phone=True,emotion='fear',ear=1)
        person(im,418,352 if shot%2==0 else 313,1.65 if shot%2==0 else 1.80,'Shadow',t,emotion='sad',horror=True)
        person(im,364,461 if shot%2==0 else 432,1.0 if shot%2==0 else 1.14,'Mother',t,emotion='sad',tears=True)
        if t>=43:watch(im,484,482,.7,t)
        ghost_wave(im,t,20,720)
    elif t<58.15:
        if t<54.8:
            im=plate('door-floor',t);d=ImageDraw.Draw(im,'RGBA')
            # Two pairs of still feet just beyond the narrow slit.
            for x in (205,229,317,344):d.rounded_rectangle((x,515,x+27,532),radius=5,fill=(2,5,7,255),outline=(50,77,77,255),width=1)
            person(im,105,590,1.0,'Rafi',t,emotion='fear',phone=True,kneel=1)
        else:
            im=plate('corridor',t);d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((115,157,430,720),radius=15,fill=(6,15,18,240),outline=(74,120,117,255),width=2)
            watch(im,270,430,4.0,t);label(im,'বাবার ঘড়ি',150,160,240)
    elif t<68.7:
        if t<64.3:
            im=plate('corridor',t);person(im,318,351,1.65,'Shadow',t,emotion='sad',horror=True,reach=min(1,(t-58.15)/5))
            person(im,220,608,.90,'Mother',t,emotion='sad',kneel=1,tears=True)
        else:
            im=plate('room',t);person(im,260,280,2.10,'Rafi',t,emotion='fear',phone=True,ear=1,tears=True)
    elif t<78:
        im=plate('room',t);cards(im,t)
    elif t<88:
        im=plate('room',t);shadowgap(im,t);person(im,270,411,1.43,'Rafi',t,phone=True,emotion='fear',ear=.4,tears=True,reach=.25)
        if t<81.65: label(im,'মা!',48,148,110)
        else:call_card(im,32,83,170,90)
        storm(im,t,True)
        # A restrained 2D roll and push approximate a turning camera, not a 3D orbit.
        angle=.65*math.sin((t-78)*.42)
        im=im.resize((550,978),Image.Resampling.BILINEAR).rotate(angle,resample=Image.Resampling.BILINEAR).crop((5,9,545,969))
    else:
        im=plate('room',88);shadowgap(im,88);person(im,270,419,1.43,'Rafi',88,phone=False,emotion='fear',reach=1,tears=True)
        d=ImageDraw.Draw(im,'RGBA')
        # Left hand still grips the phone; right fingertips stop short of the handle.
        d.rounded_rectangle((198,598,212,621),radius=2,fill=(6,20,24,255),outline=(94,216,209,255),width=2);d.rectangle((202,602,208,615),fill=(132,235,223,255))
        d.line((395,572,415,553,431,539),fill=(12,18,22,255),width=8);d.ellipse((427,535,434,542),fill=(31,50,54,255))
        d.rounded_rectangle((438,518,455,553),radius=4,fill=(35,43,42,255),outline=(151,150,125,255),width=2)
        d.ellipse((442,530,450,538),fill=(213,199,155,255))
        d.rounded_rectangle((20,36,520,177),radius=12,fill=(4,12,17,242),outline=(135,206,201,255),width=2)
        bengali(im,'তুমি হলে কী করতে?',270,56,38,470,center=True)
        latin=ImageFont.truetype(FONT,31);d.text((211,107),'A',font=latin,fill=(237,251,248,255));bengali(im,'না',249,115,32,80);d.text((292,107),'B?',font=latin,fill=(237,251,248,255))
    if t<88: im.alpha_composite(GRAIN[int(t*7)%len(GRAIN)])
    im=im.convert('RGB').resize((1080,1920),Image.Resampling.BILINEAR).convert('RGBA')
    for start,end,s in CUES:
        if start<=t<end:
            caption(Surface(im),s,y=842,color=(113,210,203,255),size=30);break
    return im.convert('RGB')

def readwav(path):
    with wave.open(str(path),'rb') as w:
        sr=w.getframerate();channels=w.getnchannels();a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32)/32768
    if channels>1:a=a.reshape(-1,channels).mean(axis=1)
    return np.interp(np.arange(round(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a).astype(np.float32)

def mix():
    n=D*SR;rng=np.random.default_rng(842);t=np.arange(n,dtype=np.float32)/SR
    noise=rng.normal(0,1,n).astype(np.float32);rain=np.convolve(noise,np.ones(8,dtype=np.float32)/8,'same')*.035
    # A soft, original low minor drone, rhythm from a heartbeat, and noise rain.
    bed=rain+(.019*np.sin(2*np.pi*48*t)+.009*np.sin(2*np.pi*72*t)+.005*np.sin(2*np.pi*95*t))
    for b in np.arange(.4,87.5,1.25):
        for off,amp in [(0,1),(.19,.52)]:
            i=int((b+off)*SR);z=np.arange(int(.16*SR),dtype=np.float32)/SR
            bed[i:i+len(z)]+=.055*amp*np.sin(2*np.pi*(51*z-35*z*z))*np.exp(-z*23)
    # Distant restrained thunder rumbles and phone vibration.
    for b in (1.8,5.5,14.3,31.4,45.5,60.1,80.1):
        i=int((b+.20)*SR);z=np.arange(int(1.3*SR),dtype=np.float32)/SR
        bed[i:i+len(z)]+=.045*np.sin(2*np.pi*(37*z-5*z*z))*np.exp(-z*3.2)
    for b in (.3,1.0,1.7,17.4,18.3,19.2):
        i=int(b*SR);z=np.arange(int(.25*SR),dtype=np.float32)/SR;bed[i:i+len(z)]+=.025*np.sin(2*np.pi*92*z)*np.sin(np.pi*z/.25)
    # A distant stylized wordless cry, intentionally quiet under the narration.
    i=int(78.25*SR);z=np.arange(int(1.15*SR),dtype=np.float32)/SR;env=np.sin(np.pi*z/1.15)**1.6
    ph=2*np.pi*(360*z+50*z*z+3*np.sin(2*np.pi*5*z));cry=(np.sin(ph)+.28*np.sin(2*ph)+.12*np.sin(3*ph))*env
    bed[i:i+len(z)]+=.018*cry
    # Slow falling away into the final freeze keeps the end from becoming a jump scare.
    bed[int(87*SR):]*=np.linspace(1,.55,n-int(87*SR),dtype=np.float32)
    for name,start in CLIPS:
        a=readwav(P/(name+'.wav'))
        if name=='voice-ghost':
            delay=int(.09*SR);echo=np.zeros_like(a);echo[delay:]=a[:-delay]*.14;a=a*.87+echo
        pos=int(start*SR);end=min(n,pos+len(a));bed[pos:end]+=a[:end-pos]*.82
    peak=float(np.max(np.abs(bed)));print('Mix peak before limiting',peak,flush=True)
    bed=np.clip(bed,-.96,.96)
    with wave.open(str(P/'mix.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((bed*32767).astype('<i2').tobytes())

def srt():
    def fmt(v):
        ms=round(v*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02},{ms:03}'
    with (ROOT/'mrito-baba-bangla.srt').open('w',encoding='utf8') as f:
        for i,(a,b,s) in enumerate(CUES,1):f.write(f'{i}\n{fmt(a)} --> {fmt(b)}\n{s}\n\n')

def main():
    mix();srt();ff=imageio_ffmpeg.get_ffmpeg_exe();out=ROOT/'mrito-baba-1080x1920.mp4'
    cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t','90','-movflags','+faststart',str(out)]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(D*FPS):
        p.stdin.write(frame(i/FPS).tobytes())
        if i%240==0:print('Rendered',i/FPS,'/ 90',flush=True)
    p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
