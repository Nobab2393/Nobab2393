"""30-second 1080x1920/24fps cinematic Bangla horror-choice short.
Procedural jointed motion, hard cuts, phone-lit acting, dynamic atmosphere.
"""
from pathlib import Path
import sys,json,math,wave,subprocess,io
from functools import lru_cache
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'));sys.path.insert(0,str(P))
import rig
from rig import line,poly,ell,rr,glow,nabil,tanvir,bare_foot,hand_press,pulse
import typography
W,H=1080,1920;FPS=24;D=30;FF=imageio_ffmpeg.get_ffmpeg_exe()
BG={n:Image.open(P/(n+'.png')).convert('RGBA') for n in ['room','mother_room','river','door']}
TIMING=json.loads((P/'timing.json').read_text()) if (P/'timing.json').exists() else {'cues':[]}
WHITE=(242,244,239,255);RED=(255,87,79,255);AMBER=(232,164,83,255);CYAN=(125,220,235,255)

def smooth(x):
    x=max(0,min(1,x));return x*x*(3-2*x)
def bg(name,zoom=1.0,px=0,py=0):
    src=BG[name];w,h=src.size;cw=w/zoom;ch=h/zoom
    cx=w/2+px*w;cy=h/2+py*h;cx=max(cw/2,min(w-cw/2,cx));cy=max(ch/2,min(h-ch/2,cy))
    return src.crop((round(cx-cw/2),round(cy-ch/2),round(cx+cw/2),round(cy+ch/2))).resize((W,H),Image.Resampling.LANCZOS)
@lru_cache(maxsize=32)
def shade_layer(top,bottom,color):
    a=np.linspace(top,bottom,H,dtype=np.uint8).reshape(H,1);layer=Image.new('RGBA',(W,H),color+(0,));alpha=Image.fromarray(np.broadcast_to(a,(H,W)).copy(),'L');layer.putalpha(alpha);return layer
def shade(im,top=100,bottom=180,color=(4,10,18)):im.alpha_composite(shade_layer(top,bottom,color))
@lru_cache(maxsize=32)
def tint_layer(color,alpha):return Image.new('RGBA',(W,H),(*color,alpha))
def tint(im,color,alpha):im.alpha_composite(tint_layer(color,alpha))
@lru_cache(maxsize=4)
def vignette_layer(strength):
    y,x=np.mgrid[0:H,0:W];q=((x-W/2)/(W*.62))**2+((y-H/2)/(H*.58))**2;a=np.clip((q-.35)*strength,0,strength).astype('uint8')
    layer=Image.new('RGBA',(W,H),(1,5,10,0));layer.putalpha(Image.fromarray(a));return layer
def vignette(im,strength=120):im.alpha_composite(vignette_layer(strength))
def make_grain():
    rng=np.random.default_rng(13);out=[]
    for i in range(8):
        a=rng.integers(90,166,(480,270),dtype=np.uint8);g=Image.fromarray(a,'L').resize((W,H),Image.Resampling.BILINEAR).convert('RGB');out.append(g)
    return out
GRAIN=make_grain()
def finish(im,t,grain=True):
    vignette(im)
    if grain:
        k=7 if t>=28 else int(t*11)%8
        im.paste(Image.blend(im.convert('RGB'),GRAIN[k],.045).convert('RGBA'))
    return im
def blit(im,s,x,y,size=30,color=WHITE,maxwidth=460,center=False,shadow=True):
    sp=typography.text(s,size,color,maxwidth);xx=(540-sp.width)/2 if center else x;px=round(xx*2);py=round(y*2)
    if shadow:
        a=sp.image.getchannel('A');black=Image.new('RGBA',sp.image.size,(0,0,0,255));black.putalpha(a.filter(ImageFilter.MaxFilter(5)))
        im.alpha_composite(black,(px+3,py+4))
    im.alpha_composite(sp.image,(px,py));return sp.height
def wrapped(im,s,y,size=30,color=WHITE,maxwidth=440):
    words=s.split();lines=[];cur=''
    for word in words:
        trial=(cur+' '+word).strip()
        if cur and typography.text(trial,size,color,maxwidth).width>maxwidth:lines.append(cur);cur=word
        else:cur=trial
    if cur:lines.append(cur)
    top=y
    for q in lines:top+=blit(im,q,0,top,size,color,maxwidth,True)+4
def caption(im,s,y=810):
    danger=('মরবে' in s or 'ধাক্কা' in s);color=RED if danger else WHITE
    words=s.split();lines=[];cur=''
    for word in words:
        trial=(cur+' '+word).strip()
        if cur and typography.text(trial,30,color,440).width>440:lines.append(cur);cur=word
        else:cur=trial
    if cur:lines.append(cur)
    heights=[typography.text(q,30,color,440).height for q in lines];h=sum(heights)+6*(len(lines)-1)
    rr(im,(42,y-12,502,y+h+12),10,(4,9,15,175),(70,83,91,130),1)
    yy=y
    for q,hh in zip(lines,heights):blit(im,q,0,yy,30,color,440,True);yy+=hh+6
def story(im,s,y=675,color=WHITE,size=35):wrapped(im,s,y,size,color,455)
def captions(im,t,y=810):
    for c in TIMING['cues']:
        if c['start']<=t<c['end']:
            caption(im,c['text'],y);break

def fan(im,t,cx=410,cy=118):
    layer=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(layer);a=t*8.5
    for k in range(3):
        q=a+k*math.tau/3;pts=[(cx,cy),(cx+math.cos(q)*85,cy+math.sin(q)*24),(cx+math.cos(q+.25)*92,cy+math.sin(q+.25)*28)]
        d.polygon([rig.p(x,y) for x,y in pts],fill=(4,10,16,105))
    ell(layer,(cx-9,cy-9,cx+9,cy+9),(7,13,18,180));im.alpha_composite(layer)
def net(im,t,alpha=45):
    layer=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(layer)
    for i in range(10):
        x=35+i*21+math.sin(t*.7+i)*2;d.line([rig.p(x,200),rig.p(x-32,650)],fill=(177,205,205,alpha),width=1)
    for j in range(12):d.line([rig.p(20,220+j*35),rig.p(230,205+j*35)],fill=(177,205,205,alpha//2),width=1)
    im.alpha_composite(layer)
def bed(im,y=650):
    rr(im,(80,y-20,457,y+91),12,(39,31,27,255),(106,87,65,255),3)
    line(im,[(103,y+60),(103,y+112)],(44,35,29,255),12);line(im,[(430,y+60),(430,y+112)],(44,35,29,255),12)
def nabil_room(t,zoom=1.0,clutch=False,frozen=False):
    im=bg('room',zoom+(.02*math.sin(t*.3)),0,0);shade(im,45,170);fan(im,t);net(im,t)
    pose='clutch' if clutch else ('brace' if 26.1<=t<27.1 else 'sit')
    bed(im);pc=nabil(im,280,650,1.12,28 if frozen else t,pose,True,1,'fear')
    rr(im,(77,642,200,702),15,(32,48,55,255),(88,115,119,255),2)
    line(im,[(90,665),(186,649)],(66,87,91,255),2,None)
    # Door gap and two bare feet behind him for the opening thumbnail.
    if t<4.3 or clutch:
        bare_foot(im,416,704,.43,-1,0,190);bare_foot(im,443,704,.43,1,0,190)
    tint(im,(8,22,33),25);return im

def thumbnail(t):
    im=bg('room',1.04,0,0);shade(im,55,165);fan(im,t);net(im,t);bed(im,665)
    nabil(im,245,665,1.15,t,'sit',False,1,'fear')
    bare_foot(im,432,706,.68,-1,0,235);bare_foot(im,470,706,.68,1,0,235)
    glow(im,335,493,155,(88,190,224),80)
    rr(im,(270,390,398,612),20,(12,21,28,255),(176,204,207,255),3)
    rr(im,(280,414,388,575),11,(18,52,67,255),(79,123,135,255),2)
    blit(im,'আম্মু:',280,426,20,WHITE,108)
    blit(im,'ঘাটে আয়।',286,462,23,WHITE,108);blit(im,'একা।',286,500,23,WHITE,108)
    line(im,[(382,400),(374,416),(382,429)],(207,224,222,255),2,None)
    for k in range(5):
        a=k*math.tau/5;ell(im,(293+math.cos(a)*7-3,590+math.sin(a)*7-3,293+math.cos(a)*7+3,590+math.sin(a)*7+3),(225,174,86,255))
    ell(im,(290,587,296,593),(87,61,34,255));tint(im,(7,20,32),20)
    return im

def river(t,close=False):
    im=bg('river',1.10 if close else 1.03+float(t)*.002,0,0);shade(im,35,100,(9,26,24));tint(im,(26,58,46),35)
    x=275
    if close:
        # The drowning is now implied only by water and expanding ripples.
        y=700;sink=1
    else:
        sink=smooth((t-4.55)/.9);y=625+35*sink
        tanvir(im,x,y,1.15,t,110*(1-sink),False,sink)
    for i in range(6):
        q=(t*.45+i/6)%1;rx=(35+175*q);yy=(660 if close else 650)+i*9
        ell(im,(x-rx,yy-12*q,x+rx,yy+12*q),None,(121,157,132,round(120*(1-q))),2)
    glow(im,432,233,65,(169,184,120),30 if int(t*7)%5 else 8)
    return im

def mother_room(t):
    im=bg('mother_room',1.04+.02*math.sin(t*.25),0,0);shade(im,45,150,(4,10,20));net(im,t,60)
    # The sleeper remains only a vague silhouette under the net.
    creak=pulse(t,20.65,.55)
    dy=math.sin(t*1.2)+creak*math.sin(t*43)*1.5
    ell(im,(168,552+dy,372,613+dy),(5,12,18,70))
    tint(im,(8,19,31),25);return im

def phone_close(t,mode='message',typed=1.0):
    im=bg('room',1.45,-.05,-.02);shade(im,110,220);glow(im,270,445,235,(85,185,220),50+round(8*math.sin(t*3.1)))
    # Macro handset: cracked case and flower sticker make ownership unambiguous.
    rr(im,(145,188,395,710),31,(12,20,27,255),(170,197,201,255),4)
    rr(im,(158,222,382,641),18,(7,16,24,255),(63,93,105,255),2)
    rr(im,(166,253,374,616),10,(18,50,65,255))
    blit(im,'আম্মু',0,262,27,WHITE,300,True)
    line(im,[(358,213),(349,234),(357,248),(347,266)],(195,214,214,255),2,None)
    line(im,[(349,234),(336,242)],(195,214,214,255),2,None)
    # Flower sticker on the case, below the screen.
    fx,fy=181,674
    for k in range(6):
        a=k*math.tau/6;ell(im,(fx+math.cos(a)*10-5,fy+math.sin(a)*10-5,fx+math.cos(a)*10+5,fy+math.sin(a)*10+5),(226,174,86,255))
    ell(im,(fx-5,fy-5,fx+5,fy+5),(95,67,35,255))
    # Message typing, preserving Bangla shaping by revealing whole words.
    words=['নাবিল।','ঘাটে','আয়।','একা।'];n=4 if typed>=1 else max(1,round(typed*4))
    rr(im,(184,323,352,450),15,(34,75,88,255),(85,137,148,255),1)
    if n>=1:blit(im,'নাবিল।',0,337,28,WHITE,155,True)
    if n>=2:blit(im,'ঘাটে' if n==2 else 'ঘাটে আয়।',0,378,28,WHITE,155,True)
    if n>=4:blit(im,'একা।',0,417,28,WHITE,155,True)
    # Slow, independent typing-dot pulse.
    for i in range(3):
        pulse=(math.sin(t*3.1-i*.75)+1)/2;yy=486-pulse*5
        ell(im,(244+i*20,yy,251+i*20,yy+7),(181,220,224,255))
    if mode=='betrayal':
        rr(im,(181,513,357,603),13,(65,40,42,255),(159,81,76,255),1)
        txt='আম্মু ধাক্কা দিয়েছিল।' if typed<.65 else 'আম্মু ধাক্কা দিয়েছিল।\nনদী না।'
        yy=528
        for q in txt.split('\n'):blit(im,q,0,yy,24,(255,207,196,255),170,True);yy+=35
    if mode=='ghost':tanvir(im,310,525,.58,t,55,True)
    tint(im,(5,14,24),20);return im

def clock_close(t):
    im=bg('room',1.5,.08,-.08);shade(im,100,220);glow(im,270,445,220,(90,190,220),45+round(8*math.sin(t*4)))
    rr(im,(142,256,398,652),30,(11,20,27,255),(159,190,196,255),4);rr(im,(158,282,382,618),17,(16,49,64,255))
    blit(im,'রাত',0,319,28,(190,222,228,255),300,True);blit(im,'৩:১৩',0,381,68,WHITE,320,True)
    line(im,[(193,528),(347,528)],(106,164,178,255),2,None);blit(im,'তিন মাস পর',0,551,24,(177,210,214,255),300,True)
    return im

def door_close(t,feet=False,whisper=False):
    im=bg('door',1.025+.012*math.sin(t*.55),0,0);shade(im,55,145)
    if whisper:
        glow(im,270,790,250,(223,132,47),95);rr(im,(0,784,540,792),0,(237,159,72,220))
        hand_press(im,335,425,1.18,t)
        for i in range(6):
            xx=70+i*80;line(im,[(xx,788),(xx+25,788)],(255,195,102,150),2,None)
    else:
        # No warm invitation before the whisper: suppress the generated under-door glow.
        tint(im,(4,10,18),95);rr(im,(0,779,540,811),0,(4,8,13,150))
    if feet:
        if 21.5<t<23.35:
            u1=smooth((t-21.62)/.25);u2=smooth((t-22.02)/.25);flex=pulse(t,22.63,.35)
            bare_foot(im,190+32*u1,812-8*(1-u1),.78,-1,0,round(255*u1),flex)
            bare_foot(im,350-34*u2,812-8*(1-u2),.78,1,0,round(255*u2),flex)
        else:
            flex=.12+.12*math.sin(t*2.2)
            bare_foot(im,222,812,.78,-1,0,255,flex);bare_foot(im,316,812,.78,1,0,255,flex)
        ell(im,(175,826,365,851),(2,5,9,180))
    tint(im,(8,12,20),25);return im

@lru_cache(maxsize=1)
def choice_grade():
    xx=np.arange(W);left=Image.new('RGBA',(W,H),(77,43,20,0));la=Image.fromarray(np.broadcast_to(np.round(110*(1-xx/W)).astype('uint8').reshape(1,W),(H,W)).copy(),'L');left.putalpha(la)
    right=Image.new('RGBA',(W,H),(12,61,55,0));ra=Image.fromarray(np.broadcast_to(np.round(95*xx/W).astype('uint8').reshape(1,W),(H,W)).copy(),'L');right.putalpha(ra)
    out=Image.new('RGBA',(W,H),(0,0,0,0));out.alpha_composite(left);out.alpha_composite(right);return out
def choice(t):
    # Freeze every animated element at 28s, including grain and character pose.
    tt=min(t,28.0);im=bg('room',1.06,0,0);shade(im,65,175);im.alpha_composite(choice_grade())
    rr(im,(35,267,173,692),8,(40,30,23,220),(215,139,65,255),3);hand_press(im,112,423,.72,24.2)
    rr(im,(391,265,506,466),6,(10,31,35,230),(94,159,145,255),3);glow(im,449,355,100,(87,169,137),45)
    nabil(im,270,744,1.06,tt,'stand',True,0,'fear')
    u=smooth((t-27.1)/.7)
    if t<28:
        # text and cards settle before the final two-second freeze
        wrapped(im,'তুমি কী করতে?',85+20*(1-u),43,WHITE,470)
    else:wrapped(im,'তুমি কী করতে?',85,43,WHITE,470)
    ax=42-round((1-u)*180);bx=294+round((1-u)*180)
    rr(im,(ax,390,ax+204,546),16,(10,22,32,220),(221,145,68,255),3)
    blit(im,'A',ax+18,407,44,AMBER,160);blit(im,'দরজা খোলো',ax+16,475,25,WHITE,180)
    rr(im,(bx,390,bx+204,546),16,(10,22,32,220),(108,187,164,255),3)
    blit(im,'B',bx+18,407,44,(131,219,190,255),160);blit(im,'ঘাটে ছোটো',bx+16,475,25,WHITE,180)
    rr(im,(74,704,466,761),13,(4,10,16,180),(107,126,132,120),1)
    wrapped(im,'কমেন্টে শুধু A বা B',716,30,WHITE,460)
    return im

def frame(t):
    if 23.30<=t<23.80:return Image.new('RGB',(W,H),(0,0,0))
    if t<.65:im=thumbnail(t)
    elif t<1.45:im=phone_close(t,'ghost',1)
    elif t<2.20:im=door_close(t,feet=True)
    elif t<3.25:im=nabil_room(t,1.10)
    elif t<4.30:im=nabil_room(t,1.02)
    elif t<5.65:im=river(t)
    elif t<6.80:im=river(t,True)
    elif t<7.75:im=clock_close(t)
    elif t<9.20:im=nabil_room(t,1.13)
    elif t<10.80:im=phone_close(t,'message',smooth((t-9.25)/1.0))
    elif t<12.10:im=nabil_room(t,1.06+ .06*smooth((t-10.8)/1.3))
    elif t<13.85:im=mother_room(t)
    elif t<16.00:im=phone_close(t,'message',1)
    elif t<17.70:
        im=phone_close(t,'ghost',1) if 16.375<=t<16.417 else nabil_room(t,1.14)
    elif t<20.30:im=phone_close(t,'betrayal',smooth((t-17.75)/1.8))
    elif t<21.60:im=mother_room(t)
    elif t<23.30:im=door_close(t,feet=True)
    elif t<24.90:im=door_close(t,whisper=True)
    elif t<26.10:im=nabil_room(t,1.13,clutch=True)
    elif t<27.10:im=nabil_room(t,1.08+.07*smooth((t-26.1)/1.0))
    else:im=choice(t)
    im=finish(im,t)
    # Story-specific large overlays, separate from full narration captions.
    if t<.65:
        shade(im,190,0)
        wrapped(im,'মৃত ভাই',75,58,RED,470);wrapped(im,'মেসেজ দিল',145,52,WHITE,470);wrapped(im,'মায়ের ফোন থেকে',215,27,WHITE,450)
    elif t<1.45:story(im,'রিপ্লাই = মা মরবে',682,RED,37)
    elif t<3.25:story(im,'না দিলে = ভাই শান্তি পাবে না',675,WHITE,34)
    elif 4.30<=t<6.80:story(im,'গত ঈদ — বুড়িগঙ্গা',676,WHITE,35)
    elif 13.85<=t<16.00:story(im,'মায়ের ফোন। নাবিলের হাতে।',674,WHITE,35)
    elif 17.70<=t<20.30:story(im,'আম্মু ধাক্কা দিয়েছিল।',674,RED,38)
    elif 23.85<=t<26.10:story(im,'ফোনটা দে, বাবা',674,AMBER,39)
    if t>=27.10:captions(im,min(t,29.999),842)
    else:captions(im,t,810)
    return im.convert('RGB')

def render():
    out=ROOT/'nabil-30-1080x1920.mp4'
    cmd=[FF,'-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-ar','48000','-t',str(D),'-movflags','+faststart',str(out)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(FPS*D):
        im=frame(i/FPS)
        if im.size!=(W,H):raise RuntimeError(im.size)
        proc.stdin.write(im.tobytes())
        if i%120==0:print('Rendered',round(i/FPS,1),'/',D,flush=True)
    proc.stdin.close();code=proc.wait()
    if code:raise RuntimeError(code)
    print('Finished',out)
if __name__=='__main__':
    if not (P/'timing.json').exists():
        import audio;audio.build()
    rig.sheet(str(P/'character-sheet.png'))
    render()