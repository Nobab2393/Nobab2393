"""Bangla cautionary choice short: 90 seconds, 1080x1920 at 24fps."""
from pathlib import Path
import sys,math,subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFont
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'));sys.path.insert(0,str(P))
from hires import Surface
from typography import text,caption
from rig import figure
from audio import load,mix,srt
FPS=24;D=90;FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BG={n:Image.open(P/(n+'.png')).convert('RGB').resize((574,1021),Image.Resampling.LANCZOS) for n in ('rooftop','classroom','hostel','alley','road','court')}
rng=np.random.default_rng(511);GRAIN=[]
for j in range(6):
    im=Image.new('RGBA',(540,960));d=ImageDraw.Draw(im)
    for v in rng.integers(0,540*960,1500):d.point((int(v%540),int(v//540)),fill=(204,211,208,14))
    GRAIN.append(im)

def smooth(v):v=max(0,min(1,v));return v*v*(3-2*v)
def plate(name,t,offset=0):
    x=max(0,min(34,int(17+4*math.sin(t*.21)+offset)));y=max(0,min(61,int(28+5*math.sin(t*.13)+4*(int(t//2.5)%2))))
    return BG[name].crop((x,y,x+540,y+960)).convert('RGBA')

def bn(im,s,x,y,size=28,maxw=480,color=(243,250,247,255),center=False):
    a=text(s,size,color,maxw).image;a=a.resize((max(1,a.width//2),max(1,a.height//2)),Image.Resampling.LANCZOS)
    im.alpha_composite(a,(round(x-a.width/2 if center else x),round(y)))

def label(im,s,x,y,w=220,color=(125,197,188,255),size=24):
    d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((x,y,x+w,y+46),radius=7,fill=(5,14,18,245),outline=color,width=2);bn(im,s,x+w/2,y+10,size,w-16,center=True)

def person(im,x,y,s,who,t,**kwargs):
    kwargs.setdefault('phase',t*2.5);kwargs.setdefault('lean',1.4*math.sin(t*1.8));figure(im,x,y,s,who,**kwargs)

def bars(im,x,y,w,h):
    d=ImageDraw.Draw(im,'RGBA');d.rectangle((x,y,x+w,y+h),outline=(144,164,162,255),width=2)
    for i in range(1,6):
        xx=x+w*i/6;d.line((xx,y,xx,y+h),fill=(87,107,109,255),width=4)
    d.line((x,y+h*.67,x+w,y+h*.67),fill=(87,107,109,255),width=4)

def smoke(im,t,x,y):
    # Symbolic danger, not an inhale or detailed drug preparation.
    layer=Image.new('RGBA',im.size);d=ImageDraw.Draw(layer,'RGBA')
    for j in range(4):
        xx=x+8*math.sin(t*2+j);yy=y-j*18-(int(t*8)%15);r=14+j*3;d.ellipse((xx-r,yy-r,xx+r,yy+r),outline=(235,53,60,75-j*12),width=3)
    im.alpha_composite(layer)

def hook(t):
    left=plate('classroom',t).crop((0,0,270,960));right=plate('court',t).crop((270,0,540,960));im=Image.new('RGBA',(540,960));im.alpha_composite(left,(0,0));im.alpha_composite(right,(270,0));d=ImageDraw.Draw(im,'RGBA')
    d.rectangle((267,0,273,960),fill=(142,65,63,255));person(im,128,330,1.42,'Rafi',t,emotion='neutral',prop='book',lean=1)
    person(im,403,365,1.35,'Rafi',t,emotion='sad',lean=-9);bars(im,334,311,151,347)
    smoke(im,t,270,470);d.ellipse((257,471,271,481),outline=(242,171,111,255),width=3);d.ellipse((273,471,287,481),outline=(242,171,111,255),width=3);d.line((269,469,275,483),fill=(231,74,74,255),width=2)
    # Single abstract ember line, shown as a warning icon, never an act of inhalation.
    d.line((244,535,287,535),fill=(173,170,151,255),width=4);d.ellipse((284,531,293,540),fill=(236,68,54,255))
    d.rounded_rectangle((16,28,524,170),radius=10,fill=(6,15,20,245),outline=(183,203,192,255),width=2)
    bn(im,'এক টানেই সব শেষ?',270,42,38,475,center=True);bn(im,'বন্ধুকে বাঁচাবে, নাকি নিজেকে?',270,108,23,470,center=True)
    return im

def icon_health(im,t):
    d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((26,145,514,628),radius=15,fill=(6,18,22,244),outline=(143,177,166,255),width=2)
    bn(im,'প্রথম মিথ্যা',270,171,31,420,center=True)
    pulse=2*math.sin(t*6);x=130;y=325
    d.polygon([(x-34,y-12),(x-22,y-32),(x-3,y-30),(x,y-21),(x+4,y-30),(x+24,y-32),(x+34,y-12),(x,y+29+pulse)],fill=(164,43,49,255),outline=(236,105,101,255),width=2)
    if t>=17.1:
        d.ellipse((238,285,302,351),outline=(158,191,184,255),width=3);d.arc((247,293,293,342),30,300,fill=(154,187,180,255),width=3)
    if t>=19.2:
        d.ellipse((378,287,446,355),outline=(158,191,184,255),width=3);d.line((412,320,412,300),fill=(214,225,216,255),width=3);d.line((412,320,431,330),fill=(214,225,216,255),width=3)
    if t>=16.4:bn(im,'হৃদস্পন্দন বাড়তে পারে',270,399,25,440,center=True)
    if t>=18.2:bn(im,'স্মৃতি ও বিচারশক্তি বাধাগ্রস্ত হতে পারে',270,452,23,440,center=True)
    if t>=20.2:bn(im,'প্রতিক্রিয়া ধীর হতে পারে',270,506,24,440,center=True)

def small_bike(im,x,y,s,t):
    d=ImageDraw.Draw(im,'RGBA');ink=(13,20,22,255);rim=(139,165,160,255)
    for dx in (-52,52):
        cx=x+dx*s;cy=y;r=26*s;d.ellipse((cx-r,cy-r,cx+r,cy+r),outline=(8,12,14,255),width=max(3,round(6*s)));d.ellipse((cx-r*.75,cy-r*.75,cx+r*.75,cy+r*.75),outline=rim,width=max(1,round(2*s)))
        for a in (0,math.pi/2):
            a+=t*7;d.line((cx-math.cos(a)*r*.7,cy-math.sin(a)*r*.7,cx+math.cos(a)*r*.7,cy+math.sin(a)*r*.7),fill=rim,width=max(1,round(s)))
    d.line((x-52*s,y,x-14*s,y-24*s,x+23*s,y-24*s,x+52*s,y),fill=ink,width=max(3,round(6*s)))
    d.rounded_rectangle((x-18*s,y-27*s,x+22*s,y+6*s),radius=max(2,round(5*s)),fill=(35,43,43,255),outline=rim,width=max(1,round(2*s)))
    d.polygon([(x+2*s,y-52*s),(x+29*s,y-49*s),(x+30*s,y-34*s),(x-1*s,y-34*s)],fill=(46,58,57,255),outline=rim,width=max(1,round(2*s)))
    d.line((x-14*s,y-24*s,x-5*s,y-49*s,x+18*s,y-49*s),fill=rim,width=max(2,round(4*s)));d.line((x+52*s,y,x+41*s,y-46*s,x+28*s,y-53*s),fill=rim,width=max(2,round(3*s)))
    d.ellipse((x+42*s,y-49*s,x+54*s,y-37*s),fill=(212,218,183,255),outline=ink,width=max(1,round(2*s)))
    d.rounded_rectangle((x-49*s,y-47*s,x-29*s,y-29*s),radius=max(2,round(2*s)),fill=(112,112,101,255),outline=ink,width=max(1,round(2*s)))
    person(im,x-7*s,y-158*s,.93*s,'Rafi',t,emotion='fear',sit=1,reach=.65,lean=7)

def choices(im,t,final=False):
    tint=Image.new('RGBA',im.size);td=ImageDraw.Draw(tint);td.rectangle((0,0,270,960),fill=(19,47,68,125));td.rectangle((270,0,540,960),fill=(43,46,51,140));im.alpha_composite(tint)
    d=ImageDraw.Draw(im,'RGBA')
    # These are conditional illustrations, not a revealed outcome.
    person(im,126,410,1.15,'Siam',t,emotion='sad');bars(im,63,377,128,265)
    person(im,400,410,1.15,'Rafi',t,emotion='sad');bars(im,337,377,128,265)
    person(im,270,485,1.10,'Rafi',t,emotion='fear',lean=2*math.sin(t*2))
    d.rounded_rectangle((16,35,524,227),radius=12,fill=(5,16,21,246),outline=(160,193,185,255),width=2)
    bn(im,'তুমি রাফি হলে কী করতে?',270,52,32,475,center=True)
    f=ImageFont.truetype(FONT,25);d.text((42,109),'A:',font=f,fill=(120,205,241,255));bn(im,'সত্য বলবে',83,114,25,380)
    d.text((42,153),'B:',font=f,fill=(197,201,201,255));bn(im,'চুপ থাকবে',83,158,25,380)
    bn(im,'কমেন্টে শুধু A বা B',270,195,20,420,center=True)

def frame(t,cues):
    if t>=88:t=88
    if t<2.2:
        im=hook(t)
    elif t<4.0:
        im=plate('court',t);person(im,142,375,1.25,'Siam',t,emotion='sad');bars(im,74,342,136,290)
        person(im,354+1.3*math.sin(t*17),382,1.28,'Rafi',t,emotion='fear',lean=-4);label(im,'তুমি কী করবে?',150,100,240)
    elif t<7.5:
        im=plate('classroom',t);u=max(0,t-4.2);person(im,130+u*12*1.2,360,1.2,'Rafi',t,emotion='neutral',prop='book',walk_time=u,walk_speed=12)
    elif t<13.2:
        im=plate('rooftop',t);person(im,140,410,1.30,'Rafi',t,emotion='neutral',prop='book',lean=1.5*math.sin(t*2))
        person(im,370,400,1.38,'Siam',t,emotion='neutral',reach=.25+.4*smooth((t-8)/2),lean=-2)
        smoke(im,t,310,565);label(im,'একবার খেলেই কিছু হয়?',101,115,338)
    elif t<23.2:
        im=plate('rooftop',t);icon_health(im,t)
    elif t<33.5:
        if t<27.8:
            im=plate('classroom',t);person(im,220,392,1.48,'Rafi',t,emotion='fear',prop='book',lean=-6+2*math.sin(t*2))
            label(im,'৩ মাস পর',25,45,166);label(im,'পড়া মনে থাকে না',145,152,255)
        else:
            im=plate('hostel',t);person(im,240,395,1.55,'Rafi',t,emotion='fear',lean=-8+2*math.sin(t*3))
            label(im,'রাত ২টা — বুক ধড়ফড়',80,85,375)
            d=ImageDraw.Draw(im,'RGBA');r=12+3*math.sin(t*8);d.ellipse((238-r,480-r,238+r,480+r),outline=(228,69,72,255),width=3)
            if t>29.5:
                person(im,72,430,.8,'Shadow',t,silhouette=True);person(im,468,400,.9,'Shadow',t,silhouette=True)
    elif t<43.1:
        im=plate('hostel',t);shot=int((t-33.5)//2.5);scale=1.55 if shot%2==0 else 1.80
        person(im,265,365 if shot%2==0 else 328,scale,'Rafi',t,emotion='fear',lean=-8+2*math.sin(t*1.8),kneel=.18)
        smoke(im,t,270,420);label(im,'উদ্বেগ ও অস্থিরতা' if t<38.5 else 'আবার একই চক্র',103,88,335,color=(225,102,100,255))
        d=ImageDraw.Draw(im,'RGBA');d.arc((145,320,395,570),40,315,fill=(160,70,68,255),width=3)
    elif t<53.2:
        im=plate('alley',t);reach=smooth((t-45)/2);shot=int((t-43.1)//2.5)
        person(im,147 if shot%2==0 else 158,410 if shot%2==0 else 370,1.34 if shot%2==0 else 1.56,'Rafi',t,emotion='fear',lean=-4,reach=.35*reach,prop='packet' if t>=48 else None)
        person(im,375 if shot%2==0 else 371,395 if shot%2==0 else 355,1.40 if shot%2==0 else 1.60,'Siam',t,emotion='neutral',reach=.25+.65*reach,lean=-3,prop='packet' if t<48 else None)
        label(im,'হাজার টাকা',40,90,180,color=(219,186,101,255));
        if t>=49:label(im,'ভেতরে কী ছিল?',292,150,215,color=(213,100,96,255))
    elif t<63:
        im=plate('road',t);v=t-53.2
        small_bike(im,125+v*23,706,1.0,t)
        if t>57.4:
            u=t-57.4;person(im,475-u*18,490,.88,'Puller',t,emotion='fear',walk_time=u,walk_speed=-18,lean=-2)
            d=ImageDraw.Draw(im,'RGBA');d.line((445-u*18,679,485-u*18,679),fill=(155,169,164,255),width=3)
        label(im,'প্রতিক্রিয়া ধীর',38,80,225,color=(217,101,98,255))
        if t>60.5:label(im,'১ সেকেন্ড দেরি',280,150,220,color=(219,105,100,255))
        if t>=62.75:im=Image.blend(im,Image.new('RGBA',im.size,(0,0,0,255)),min(1,(t-62.75)/.25))
    elif t<63.5:
        im=Image.new('RGBA',(540,960),(0,0,0,255))
    elif t<70.8:
        im=plate('road',t);person(im,155,545,1.04,'Puller',t,emotion='sad',kneel=1,lean=5)
        person(im,366,410,1.2,'Rafi',t,emotion='fear',lean=-6)
        d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((288,648,319,681),radius=3,fill=(118,119,114,255),outline=(210,218,208,255),width=2)
        c=(207,56,68,70) if int(t*3)%2 else (57,130,207,70);flash=Image.new('RGBA',im.size,c);im.alpha_composite(flash)
        label(im,'লোকটা বেঁচে যায়',100,90,273)
    elif t<75.5:
        im=plate('court',t);person(im,270,335,1.2,'Judge',t,silhouette=True);person(im,155,455,1.0,'Siam',t,emotion='fear');person(im,383,450,1.0,'Rafi',t,emotion='fear',reach=.18+.15*math.sin(t*2))
        label(im,'এখন রাফির সাক্ষ্য',120,90,300)
    else:
        im=plate('court',t);choices(im,t,t>=84.4)
    if t<88 and not (63<=t<63.5):im.alpha_composite(GRAIN[int(t*7)%len(GRAIN)])
    im=im.convert('RGB').resize((1080,1920),Image.Resampling.BILINEAR).convert('RGBA')
    for a,b,s in cues:
        if a<=t<b:caption(Surface(im),s,y=842,color=(213,167,114,255),size=30);break
    return im.convert('RGB')

def main():
    sounds,cues=load();mix(sounds);srt(cues);ff=imageio_ffmpeg.get_ffmpeg_exe();out=ROOT/'ek-tanei-sob-shesh-1080x1920.mp4'
    cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t','90','-movflags','+faststart',str(out)]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(D*FPS):
        p.stdin.write(frame(i/FPS,cues).tobytes())
        if i%240==0:print('Rendered',i/FPS,'/ 90',flush=True)
    p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
