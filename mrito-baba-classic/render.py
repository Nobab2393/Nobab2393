"""White-face classic-stickman revision; preserves the original expanded edit and audio."""
from pathlib import Path
import sys,math,subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'));sys.path.insert(0,str(ROOT/'mrito-baba-v2'));sys.path.insert(0,str(P))
from hires import Surface
from typography import text,caption
from rig import figure
from audio import load
FPS=24;D=90
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BG={n:Image.open(ROOT/'mrito-baba-v2'/(n+'.png')).convert('RGB').resize((574,1021),Image.Resampling.LANCZOS) for n in ('room','river','door','door-gap','corridor','window')}
rng=np.random.default_rng(709);GRAIN=[]
for i in range(7):
    a=rng.integers(0,540*960,1600);g=Image.new('RGBA',(540,960));d=ImageDraw.Draw(g)
    for v in a:d.point((int(v%540),int(v//540)),fill=(205,220,210,14))
    GRAIN.append(g)

def plate(name,t,shake=0,offset=0):
    x=max(0,min(34,int(17+4*math.sin(t*.22)+offset+shake)));y=max(0,min(61,int(28+4*math.sin(t*.14)+4*(int(t//2.5)%2))))
    return BG[name].crop((x,y,x+540,y+960)).convert('RGBA')

def bn(im,s,x,y,size=27,maxw=480,color=(238,251,247,255),center=False):
    a=text(s,size,color,maxw).image;a=a.resize((max(1,a.width//2),max(1,a.height//2)),Image.Resampling.LANCZOS)
    im.alpha_composite(a,(round(x-a.width/2 if center else x),round(y)))

def label(im,s,x,y,w=210):
    d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((x,y,x+w,y+46),radius=8,fill=(4,15,19,245),outline=(108,183,177,255),width=2)
    bn(im,s,x+w/2,y+10,23,w-18,center=True)

def phone_ui(im,x,y,w=195,h=148):
    d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((x,y,x+w,y+h),radius=17,fill=(5,12,16,255),outline=(102,188,180,255),width=3)
    d.rounded_rectangle((x+11,y+19,x+w-11,y+h-29),radius=8,fill=(20,56,59,255),outline=(88,177,168,255),width=1)
    bn(im,'আব্বু কলিং…',x+w/2,y+52,21,w-30,(198,255,242,255),True);d.ellipse((x+w/2-7,y+h-20,x+w/2+7,y+h-7),fill=(86,175,158,255))

def smooth(v):
    v=max(0,min(1,v));return v*v*(3-2*v)

def person(im,x,y,s,who,t,**kwargs):
    kwargs.setdefault('phase',t*2.4);kwargs.setdefault('lean',1.2*math.sin(t*1.7));figure(im,x,y,s,who,**kwargs)

def rain(im,t,intensity=1,window_only=False):
    g=Image.new('RGBA',im.size);d=ImageDraw.Draw(g)
    for j in range(round(65*intensity)):
        if window_only:x=40+(j*41+int(t*82))%110;y=286+(j*59+int(t*260))%210
        else:x=(j*79+int(t*102))%555;y=(j*137+int(t*285))%970
        d.line((x,y,x-4,y+14),fill=(165,206,204,76),width=1)
    im.alpha_composite(g)

def flash(im,t):
    if any(abs(t-x)<.065 for x in (1.8,5.4,14.4,31.3,45.5,60.1,80.1)):
        im.alpha_composite(Image.new('RGBA',im.size,(175,221,224,36)))

def wave(im,t,x=125,y=700,w=280):
    d=ImageDraw.Draw(im,'RGBA');points=[]
    for j in range(75):
        amplitude=8+8*math.sin(j*.34+t*4);points.append((x+j*w/75,y+math.sin(j*.90+t*8)*amplitude))
    d.line(points,fill=(135,220,208,245),width=2)

def watch(im,x,y,scale,t):
    d=ImageDraw.Draw(im,'RGBA');s=scale
    d.rounded_rectangle((x-7*s,y-42*s,x+7*s,y+42*s),radius=max(2,int(3*s)),fill=(57,49,43,255),outline=(12,20,23,255),width=max(1,int(2*s)))
    d.ellipse((x-18*s,y-18*s,x+18*s,y+18*s),fill=(37,49,49,255),outline=(202,183,142,255),width=max(1,int(3*s)))
    d.line((x,y,x+8*s,y-6*s),fill=(212,220,206,255),width=max(1,int(2*s)));d.line((x,y,x-4*s,y-11*s),fill=(212,220,206,255),width=max(1,int(2*s)))
    yy=y+46*s+int(t*19)%20;d.ellipse((x-2*s,yy,x+2*s,yy+6*s),fill=(171,235,226,255))

def card_scene(im,t):
    d=ImageDraw.Draw(im,'RGBA');font=ImageFont.truetype(FONT,30)
    for y in (85,411):d.rounded_rectangle((24,y,516,y+282),radius=14,fill=(6,18,23,247),outline=(106,187,179,255),width=2)
    d.text((42,102),'A:',font=font,fill=(243,250,241,255));bn(im,'মাকে বাঁচাও',90,108,31,385)
    d.text((42,429),'B:',font=font,fill=(243,250,241,255));bn(im,'সত্য খুঁজো',90,436,31,385)
    # A: a doorway opening, mother reaching inside, a tall figure behind.
    d.polygon([(331,166),(433,150),(433,332),(331,332)],fill=(41,64,62,255),outline=(135,177,166,255),width=3)
    d.polygon([(345,171),(420,160),(420,324),(345,324)],fill=(3,9,12,255))
    person(im,387,195,.64,'Shadow',t,emotion='sad',horror=True,raise_arm=.22+.15*math.sin(t*1.7));person(im,302,227,.52,'Mother',t,emotion='sad',reach=.6+.3*(.5+.5*math.sin(t*2)),tears=True,lean=4*math.sin(t*1.5))
    # B: Rafi and glowing phone escaping through the window; mother behind.
    d.rectangle((339,488,462,619),fill=(2,9,12,255),outline=(111,162,155,255),width=3)
    d.polygon([(342,490),(389,504),(389,618),(342,618)],fill=(25,43,44,255),outline=(89,143,135,255))
    person(im,390+3*math.sin(t*2),502-2*math.sin(t*2),.60,'Rafi',t,emotion='fear',phone='left',kneel=.45,reach=.65,lean=7);person(im,279,530,.39,'Mother',t,emotion='sad',reach=.3)
    d.line((298,652,438,652),fill=(112,202,192,255),width=3);d.polygon([(438,652),(425,645),(425,659)],fill=(112,202,192,255))

def frame(t,cues):
    if t>=88:t=88
    if t<3.5:
        im=plate('room',t);d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((22,35,518,111),radius=10,fill=(4,15,19,241),outline=(109,206,196,255),width=2);bn(im,'মৃত বাবা ফোন করলে?',270,53,38,470,center=True)
        phone_ui(im,301,155)
        u=max(0,t-.48);speed=18;scale=1.58;ear=smooth((t-.75)/1.5)
        # The thumbnail starts still; feet are planted during each walking stance.
        person(im,130+u*speed*scale,365,scale,'Rafi',t,emotion='fear',phone=True,ear=ear,walk_time=u if t>=.48 else None,walk_speed=speed,lean=-2*math.sin(t*3)+3*ear);flash(im,t)
    elif t<10.8:
        im=plate('river',t);v=t-3.5;label(im,'৩ বছর আগে',20,38,162)
        father=Image.new('RGBA',(350,350));figure(father,175,57,.92,'Father',phase=v*5,emotion='fear',raise_arm=.25+.5*math.sin(v*3)**2,walk_time=v,walk_speed=6,lean=6*math.sin(v*3));father=father.rotate(-min(82,v*24),resample=Image.Resampling.BICUBIC)
        im.alpha_composite(father,(105+round(v*8),round(285+v*25)));d=ImageDraw.Draw(im,'RGBA')
        for j in range(4):
            x=55+j*33;d.ellipse((x-6,528,x+6,540),fill=(4,9,12,255));d.line((x,539,x,584),fill=(4,9,12,255),width=7)
        if v>2.3:d.line((25,615,205,577),fill=(153,128,76,255),width=6)
        rain(im,t);flash(im,t)
    elif t<20.8:
        im=plate('room',t);shot=int((t-10.8)//2.5)
        # A nervous weight shift and a visibly trembling phone hand, not a static pose.
        person(im,(160 if shot%2==0 else 184)+1.2*math.sin(t*18),375 if shot%2==0 else 340,1.60 if shot%2==0 else 1.85,'Rafi',t,emotion='fear',phone=True,ear=.06+.08*(.5+.5*math.sin(t*5)),lean=2.2*math.sin(t*2.1))
        d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((21,35,172,87),radius=7,fill=(3,14,18,245),outline=(100,168,161,255),width=2);d.text((38,47),'2:17 AM',font=ImageFont.truetype(FONT,23),fill=(222,245,239,255))
        phone_ui(im,310,145,184,140);rain(im,t,.7,True);flash(im,t)
    elif t<29.75:
        im=plate('room',t);shot=int((t-20.8)//2.5)
        # He listens, recoils as the voice turns, then holds the glowing phone tight.
        recoil=4*smooth((t-27.5)/.6);person(im,(220 if shot%2==0 else 210)+.8*math.sin(t*18),272 if shot%2==0 else 236,2.10 if shot%2==0 else 2.40,'Rafi',t,emotion='fear',phone=True,ear=1,horror=t>=27.97,lean=2*math.sin(t*2)-recoil)
        d=ImageDraw.Draw(im,'RGBA');
        for i in range(5):
            x=238+i*12+3*math.sin(t*3+i);y=415-i*4;d.ellipse((x,y,x+17,y+7),outline=(126,180,178,255),width=1)
        wave(im,t)
        if t>=27.97:label(im,'তোর মা মিথ্যা বলছে…',58,154,425)
    elif t<38.25:
        reach=.30+.55*(.5+.5*math.sin((t-29.75)*2.4));lean=4*math.sin((t-29.75)*2)
        if t<32.5 or t>=35.25:
            im=plate('corridor',t,shake=3*math.sin(t*25));person(im,270,400,1.42,'Mother',t,emotion='sad',reach=reach,tears=True,lean=lean);rain(im,t,.75)
        else:
            im=plate('door',t,shake=3*math.sin(t*25));person(im,300,460,.95,'Mother',t,emotion='sad',reach=reach,tears=True,lean=lean)
        label(im,'দরজা খোল!',40,130,188);flash(im,t)
    elif t<48.0:
        left=plate('room',t).crop((0,0,265,960));right=plate('corridor',t).crop((275,0,540,960));im=Image.new('RGBA',(540,960),(5,11,14,255));im.alpha_composite(left,(0,0));im.alpha_composite(right,(275,0));d=ImageDraw.Draw(im);d.rectangle((265,0,275,960),fill=(69,123,119,255))
        shot=int((t-38.25)//2.5);person(im,130,400 if shot%2==0 else 367,1.20 if shot%2==0 else 1.38,'Rafi',t,emotion='fear',phone=True,ear=1,lean=2*math.sin(t*2))
        if t>40.2:person(im,420,340 if shot%2==0 else 310,1.65 if shot%2==0 else 1.82,'Shadow',t,emotion='sad',horror=True,watch=True,raise_arm=.12*smooth((t-43.5)/2),lean=2*math.sin(t))
        person(im,365,453 if shot%2==0 else 423,1.0 if shot%2==0 else 1.15,'Mother',t,emotion='sad',tears=True,reach=.2+.25*(.5+.5*math.sin(t*2.5)),lean=2*math.sin(t*1.9))
        if t>43.5:watch(im,493,490,.7,t)
        wave(im,t,15,720,235);flash(im,t)
    elif t<58.5:
        if t<54:
            im=plate('door-gap',t);d=ImageDraw.Draw(im,'RGBA')
            # Still, visibly distinct pairs at the door gap; Rafi kneels in the foreground.
            for x in (190,216,314,341):d.rounded_rectangle((x,620,x+24,636),radius=4,fill=(2,7,9,255),outline=(74,105,101,255),width=1)
            k=smooth((t-48)/1.1);person(im,110,585,1.08,'Rafi',t,emotion='fear',phone='left',kneel=k,lean=9*k)
        else:
            im=plate('corridor',t);d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((105,140,435,730),radius=15,fill=(5,15,19,245),outline=(74,129,123,255),width=2)
            watch(im,270,430,4,t);label(im,'বাবার ঘড়ি',150,151,240)
    elif t<68:
        if t<64.3:
            im=plate('corridor',t);person(im,325,329,1.72,'Shadow',t,emotion='sad',horror=True,raise_arm=smooth((t-58.5)/5),lean=3*math.sin(t*.8))
            # Collapse unfolds into an asymmetrical kneel, then she reaches while crying.
            collapse=smooth((t-58.5)/2.1);person(im,207,590,.95,'Mother',t,emotion='sad',kneel=collapse,tears=True,reach=.25+.4*(.5+.5*math.sin(t*2)),lean=7*collapse)
        else:
            im=plate('room',t);person(im,250+.8*math.sin(t*18),260,2.18,'Rafi',t,emotion='fear',phone=True,ear=1,tears=True,lean=2*math.sin(t*2))
        flash(im,t)
    elif t<78:
        im=plate('room',t);card_scene(im,t)
    elif t<88:
        im=plate('room',t);u=min(2.4,max(0,t-78));scale=1.52;speed=18
        reach=smooth((t-83.5)/4.5);person(im,270+u*speed*scale,390,scale,'Rafi',t,emotion='fear',phone='left',tears=True,reach=reach,walk_time=u if t<80.4 else None,walk_speed=speed,lean=5*reach)
        rain(im,t,1,True)
        if 82.3<t<85.2:label(im,'মা!',35,139,112)
        else:phone_ui(im,25,94,152,112)
        flash(im,t);angle=.65*math.sin((t-78)*.42)
        im=im.resize((550,978),Image.Resampling.BILINEAR).rotate(angle,resample=Image.Resampling.BILINEAR).crop((5,9,545,969))
    else:
        im=plate('room',88);person(im,335,390,1.52,'Rafi',88,emotion='fear',phone='left',reach=1,tears=True,lean=5)
        d=ImageDraw.Draw(im,'RGBA')
        # His free hand stops just short of the handle; the other holds his phone.
        d.rounded_rectangle((438,474,454,511),radius=4,fill=(36,46,43,255),outline=(153,155,128,255),width=2);d.ellipse((442,487,450,495),fill=(219,205,159,255))
        d.rounded_rectangle((15,30,525,230),radius=12,fill=(4,14,17,246),outline=(126,206,198,255),width=2)
        bn(im,'তুমি হলে কী করতে?',270,48,36,470,center=True)
        f=ImageFont.truetype(FONT,23);d.text((44,111),'A:',font=f,fill=(238,250,245,255));bn(im,'দরজা খুলে মাকে বাঁচাবে',84,115,23,400)
        d.text((44,153),'B:',font=f,fill=(238,250,245,255));bn(im,'দরজা বন্ধ রেখে সত্যটা খুঁজবে',84,157,22,412)
        f2=ImageFont.truetype(FONT,24);d.text((210,194),'A',font=f2,fill=(238,250,245,255));bn(im,'না',244,198,25,60);d.text((281,194),'B?',font=f2,fill=(238,250,245,255))
    if t<88:im.alpha_composite(GRAIN[int(t*7)%len(GRAIN)])
    im=im.convert('RGB').resize((1080,1920),Image.Resampling.BILINEAR).convert('RGBA')
    for a,b,s in cues:
        if a<=t<b:caption(Surface(im),s,y=842,color=(117,207,196,255),size=30);break
    return im.convert('RGB')

def main():
    _,cues=load()
    ff=imageio_ffmpeg.get_ffmpeg_exe();out=ROOT/'mrito-baba-classic-1080x1920.mp4'
    cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r',str(FPS),'-i','-','-i',str(ROOT/'mrito-baba-v2-1080x1920.mp4'),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','copy','-t','90','-movflags','+faststart',str(out)]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(D*FPS):
        p.stdin.write(frame(i/FPS,cues).tobytes())
        if i%240==0:print('Rendered',i/FPS,'/ 90',flush=True)
    p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
