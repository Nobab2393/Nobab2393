#!/usr/bin/env python3
"""Articulated limited-animation opening revision, not full character animation."""
from pathlib import Path
import sys, math, wave, subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P.parents[1]/'cel-style-sample'))
from render import bn
(P/'work').mkdir(exist_ok=True)
W,H=720,1280; bg=Image.open(P/'background.png').convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
caption1=bn('অচেনা নাম্বারটায় কল দিতেই…',42,(255,255,255,255)); caption2=bn('ফোনটা বাজলো—',46,(255,255,255,255))
def caption(im,cap):
    x=(W-cap.width)//2; y=1122; a=cap.getchannel('A'); b=a.filter(ImageFilter.MaxFilter(9)); black=Image.new('RGBA',cap.size,(0,0,0,255));black.putalpha(b);im.paste(black,(x,y),black);im.paste(cap,(x,y),cap)
def draw(i):
    t=i/24; dmy=math.sin(t*2.5); im=bg.copy().convert('RGBA'); d=ImageDraw.Draw(im)
    # Subtle grounding shadows sit beneath the figures rather than outlines around every limb.
    shadow=Image.new('RGBA',(W,H)); sd=ImageDraw.Draw(shadow);sd.ellipse((71,1010,404,1068),fill=(0,0,0,180));sd.ellipse((379,1000,690,1056),fill=(0,0,0,150));im=Image.alpha_composite(im,shadow.filter(ImageFilter.GaussianBlur(18)));d=ImageDraw.Draw(im)
    ink=(3,9,13,255); edge=(64,115,126,255)
    def limb(points,width):
        # soft reflected edge, then black rounded silhouette
        d.line(points,fill=edge,width=width+4,joint='curve'); d.line(points,fill=ink,width=width,joint='curve')
        for x,y in (points[0],points[-1]):d.ellipse((x-width/2,y-width/2,x+width/2,y+width/2),fill=ink)
    # Farhan's supported legs and torso; controlled breath and hand movement.
    bob=math.sin(t*3)*2; trem=math.sin(t*19)*1.4
    limb([(196,778+bob),(173,886),(125,1022)],31);limb([(195,781+bob),(251,875),(302,1018)],31)
    limb([(191,612+bob),(183,784+bob)],37)
    limb([(183,637+bob),(143,714+bob),(161,774+bob)],23)
    # Phone in Farhan's hand, hovering thumb visibly dips once.
    px,py=337,742; pressing=max(0,1-abs(t-1.65)*3)
    limb([(201,638+bob),(260,702+bob),(px-15,py+30+trem+pressing*7)],24)
    # Rafi leans back, bends his knees, reacts to vibration.
    react=max(0,min(1,(t-2.5)*1.4)); rb=math.sin(t*2.8)*1.5-react*4
    limb([(525,770+rb),(573,849),(594,1015)],31);limb([(525,770+rb),(475,850),(442,1013)],31)
    limb([(518,609+rb),(525,775+rb)],37)
    limb([(525,643+rb),(567,712+rb),(555,774+rb)],24)
    limb([(508,641+rb),(473,710+rb),(473+react*12,760+rb)],24)
    # Heads, hair silhouettes, restrained single-sided edge light.
    def head(cx,cy,kind):
        d.ellipse((cx-63,cy-70,cx+63,cy+62),fill=ink,outline=edge,width=2)
        if kind=='F':
            d.polygon([(cx-60,cy-28),(cx-62,cy-60),(cx-51,cy-81),(cx-32,cy-91),(cx-8,cy-86),(cx+9,cy-94),(cx+34,cy-84),(cx+52,cy-68),(cx+61,cy-43),(cx+43,cy-50),(cx+27,cy-59),(cx+7,cy-58),(cx-9,cy-52),(cx-32,cy-57),(cx-50,cy-43)],fill=ink)
            d.arc((cx-59,cy-88,cx+57,cy+52),193,262,fill=(104,157,158),width=2)
        else:
            d.polygon([(cx-60,cy-28),(cx-60,cy-62),(cx-42,cy-83),(cx-9,cy-90),(cx+25,cy-83),(cx+52,cy-65),(cx+61,cy-37),(cx+41,cy-47),(cx+19,cy-61),(cx-3,cy-51),(cx-27,cy-46),(cx-48,cy-37)],fill=ink)
            d.arc((cx-60,cy-90,cx+60,cy+54),195,258,fill=(100,149,152),width=2)
        blink=(i%83<3 if kind=='F' else (i+36)%91<3); shift=5 if kind=='F' else -5
        for ex in (cx-25,cx+23):
            if blink:d.line((ex-15,cy-6,ex+14,cy-6),fill='#b4c6c3',width=3)
            else:
                d.ellipse((ex-16,cy-16,ex+16,cy+5),fill=(237,241,228));d.ellipse((ex+shift-4,cy-13,ex+shift+4,cy+2),fill=(8,18,22));d.ellipse((ex+shift,cy-12,ex+shift+2,cy-9),fill='white')
        d.line((cx-42,cy-28,cx-12,cy-33) if kind=='F' else (cx-42,cy-32,cx-12,cy-28),fill=(150,177,172),width=2)
        d.line((cx+10,cy-33,cx+40,cy-28),fill=(150,177,172),width=2)
        d.arc((cx-13,cy+18,cx+15,cy+34),190,345,fill=(161,180,174),width=2)
    head(185,548+bob,'F');head(518,546+rb,'R')
    # handset and dial button; no floating unrelated labels
    d.rounded_rectangle((px-27,py-58,px+28,py+43),radius=8,fill=(5,9,12),outline=(145,165,159),width=2)
    d.rounded_rectangle((px-22,py-51,px+23,py+36),radius=4,fill=(15,36,40));d.ellipse((px-10,py+6,px+11,py+27),fill=(44,196,105))
    d.ellipse((px-17,py+13+trem+pressing*7,px+2,py+32+trem+pressing*7),fill=ink,outline=edge,width=2)
    # pocket vibration shown in a restrained pulse
    if t>2.6:
        alpha=int(100+80*(.5+.5*math.sin(t*23)));d.arc((552,746,579,785),285,70,fill=(154,217,210,alpha),width=3);d.arc((554,740,589,791),285,70,fill=(154,217,210,alpha),width=2)
    # Continuous modest push-in, not presented as character animation.
    z=1+.025*t/5; nw,nh=int(W*z),int(H*z);im=im.resize((nw,nh),Image.Resampling.LANCZOS).crop(((nw-W)//2,(nh-H)//2,(nw+W)//2,(nh+H)//2))
    caption(im,caption1 if t<2.7 else caption2)
    return im.convert('RGB')
sr=44100; ts=np.arange(sr*5)/sr
pulse=sum(np.exp(-((ts-x)/.06)**2)*np.sin(2*np.pi*58*(ts-x)) for x in (.3,.57,1.35,1.62,2.35,2.62,3.4,3.67,4.4,4.67))
vib=(ts>2.65)*(ts<4.7)*np.sin(2*np.pi*89*ts)*(.5+.5*np.sin(2*np.pi*12*ts))
dial=(ts<1.55)*(np.sin(2*np.pi*350*ts)+np.sin(2*np.pi*440*ts))*.018
snd=np.clip((pulse*.10+vib*.028+dial)*32767,-32767,32767).astype('<i2')
with wave.open(str(P/'work/foley.wav'),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes(snd.tobytes())
ff=imageio_ffmpeg.get_ffmpeg_exe();out=P/'opening-revision-1080x1920.mp4'
args=[ff,'-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-i',str(P.parent/'narrator.mp3'),'-i',str(P/'work/foley.wav'),'-filter_complex','[1:a]volume=1[voice];[2:a]volume=0.65[fx];[voice][fx]amix=inputs=2:duration=longest,atrim=duration=5[a]','-map','0:v','-map','[a]','-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t','5','-movflags','+faststart',str(out)]
with open(P/'work/render.log','w') as log:
    proc=subprocess.Popen(args,stdin=subprocess.PIPE,stderr=log)
    for i in range(120):
        im=draw(i)
        if i==38: im.resize((1080,1920),Image.Resampling.LANCZOS).save(P/'preview.png')
        proc.stdin.write(im.tobytes())
    proc.stdin.close();assert proc.wait()==0
