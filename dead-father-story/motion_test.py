"""9.5 second preview, procedural 2D; deliberately not the finished 90s film."""
from pathlib import Path
import sys, math, wave, subprocess, random
import numpy as np
from PIL import Image,ImageDraw,ImageEnhance
import imageio_ffmpeg
P=Path(__file__).resolve().parent; ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
from hires import Surface,Draw,Sprite
from typography import text,caption
from characters import figure

FPS=24; D=9.5; N=round(FPS*D); SR=48000
room=Image.open(P/'room.png').convert('RGB').resize((1100,1970),Image.Resampling.LANCZOS)
river=Image.open(P/'river.png').convert('RGB').resize((1100,1970),Image.Resampling.LANCZOS)

def put(im,s,y,size=40,col=(240,253,248,255),maxw=490):
    a=text(s,size,col,maxw);im.alpha_composite(a,((540-a.width)/2,y))

def frame(t):
    base=room if t<3.9 else river
    # Slow restrained camera drift, with an edit at the flashback.
    u=t if t<3.9 else t-3.9; shift=min(16,int(u*2)); im=base.crop((10+shift//2,20+shift,1090+shift//2,1940+shift)).convert('RGBA'); sf=Surface(im); d=Draw(sf)
    if t<3.9:
        # Two distinct shadows intruding from beneath the shut door.
        w=2*math.sin(t*3)
        d.polygon([(421,765),(536,765),(529,812),(356,812)],fill=(37,61,61,255))
        d.line((421,765,538,765),fill=(91,130,127,255),width=2)
        d.polygon([(441,765),(454,765),(427+w,804),(400+w,811)],fill=(2,5,8,235))
        d.polygon([(485,765),(499,765),(498-w,810),(468-w,809)],fill=(2,5,8,235))
        # Telephone glow and the trembling body react to the incoming call.
        glow=Image.new('RGBA',im.size); gd=ImageDraw.Draw(glow,'RGBA'); gx=360; gy=1110
        for r in range(210,20,-25):gd.ellipse((gx-r,gy-r,gx+r,gy+r),fill=(49,213,211,max(1,int(5*(1-r/250)))))
        im.alpha_composite(glow)
        tremble=2.2*math.sin(t*24); figure(im,(320+tremble,840+2*math.sin(t*2)),2.65,'Rafi','fear',phase=t*2,phone=True,horror=False)
        d=Draw(sf);d.rounded_rectangle((28,53,512,120),12,fill=(4,12,16,223),outline=(119,216,214,255),width=2)
        put(sf,'মৃত বাবা ফোন করলে?',67,38)
        d.rounded_rectangle((155,164,385,241),10,fill=(3,14,19,225),outline=(91,208,206,255),width=2)
        put(sf,'আব্বু কলিং…',183,26,(176,255,246,255),210)
        if 1.85<t<1.95 or 3.1<t<3.17: d.rectangle((0,0,540,960),fill=(198,239,244,60))
    else:
        # Falling memory silhouette, kept away from graphic imagery.
        v=t-3.9
        father=Image.new('RGBA',(700,700));figure(father,(350,185),1.6,'Father','sad',phase=v*4)
        angle= -min(80, v*33); father=father.rotate(angle,resample=Image.Resampling.BICUBIC,expand=False)
        im.alpha_composite(father,(235+int(v*16),max(375,int(475+v*65))))
        d=Draw(sf);d.rounded_rectangle((20,37,178,82),7,fill=(3,12,15,220),outline=(123,172,170,255),width=1)
        a=text('৩ বছর আগে',23,(230,246,241,255),145);sf.alpha_composite(a,(31,48))
        for j in range(4):
            x=55+j*38;d.ellipse((x-7,530,x+7,544),fill=(3,10,13,235));d.line((x,543,x,589),fill=(3,10,13,235),width=8)
        # Rain is animated, not burned into a single plate.
        for j in range(65):
            x=(j*79+int(v*140))%550;y=(j*137+int(v*340))%960
            d.line((x,y,x-5,y+17),fill=(160,204,205,45),width=1)
    if t<3.8: s='যদি মৃত বাবার ফোন আসে, তুমি কি ধরবে?'
    elif t<6.35: s='না ধরলে মা মরবে।'
    else: s='ধরলে বাবার খুনি জানতে হবে।'
    caption(sf,s,y=838,color=(105,205,199,255),size=30)
    return im.convert('RGB')

def mix():
    n=int(D*SR);rng=np.random.default_rng(881); t=np.arange(n)/SR
    # Soft continuous rainfall with restrained tonal drone and heartbeat.
    white=rng.normal(0,1,n).astype(np.float32);rain=np.convolve(white,np.ones(8)/8,'same')*.038
    drone=(np.sin(2*np.pi*48*t)+.45*np.sin(2*np.pi*72*t))*.025
    pulse=np.zeros(n)
    for beat in np.arange(.25,D,1.1):
        for off,amp in [(0,1),(.19,.55)]:
            start=int((beat+off)*SR); length=min(int(.14*SR),n-start)
            if length>0:
                z=np.arange(length)/SR;pulse[start:start+length]+=amp*.075*np.sin(2*np.pi*(48*z-30*z*z))*np.exp(-z*22)
    # Muted phone buzz; no hard jump scare.
    buzz=np.zeros(n)
    for b in (.2,.9,1.6):
        z=(t-b);mask=(z>=0)&(z<.27);buzz[mask]=.025*np.sin(2*np.pi*96*z[mask])*np.sin(np.pi*z[mask]/.27)
    with wave.open(str(P/'hook.wav'),'rb') as w:
        sr=w.getframerate(); c=w.getnchannels(); arr=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32)/32768
    if c>1:arr=arr.reshape(-1,c).mean(axis=1)
    out=np.zeros(n,dtype=np.float32);speech=np.interp(np.arange(round(len(arr)*SR/sr))*sr/SR,np.arange(len(arr)),arr)
    start=int(.12*SR);out[start:start+len(speech)]=speech*.86
    out+=rain+drone+pulse+buzz
    out=np.clip(out,-.95,.95);pcm=(out*32767).astype('<i2')
    with wave.open(str(P/'preview-mix.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes(pcm.tobytes())

def main():
    mix(); ff=imageio_ffmpeg.get_ffmpeg_exe(); out=ROOT/'dead-father-motion-test-1080x1920.mp4'
    cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-vcodec','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r',str(FPS),'-i','-','-i',str(P/'preview-mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',str(D),'-movflags','+faststart',str(out)]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(N):
        p.stdin.write(frame(i/FPS).tobytes())
        if i%48==0:print('preview',i/FPS,flush=True)
    p.stdin.close();assert p.wait()==0
    print('Done',out,flush=True)
if __name__=='__main__':main()
