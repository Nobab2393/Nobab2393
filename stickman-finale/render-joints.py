#!/usr/bin/env python3
"""Limited procedural stick-figure finale. Output and caveats documented in README."""
import math, subprocess, sys, wave
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
import imageio_ffmpeg
P=Path(__file__).resolve().parent;(P/'work').mkdir(exist_ok=True)
sys.path.insert(0,str(P.parent/'cel-style-sample'))
from render import bn
ff=imageio_ffmpeg.get_ffmpeg_exe(); W,H,FPS=540,960,24
texts=[
'অচেনা নাম্বারটায় কল দিতেই… ফোনটা বাজলো—',
'হাসপাতালে জ্ঞান ফেরার পর নিলয় প্রথম যে কথাটা বলে— ভাইয়া… ওই রাতে বাসায়… রাফি ভাই ছিল!',
'ফারহান কিছুই জানে না—এমন ভান করে। সে তানিয়া আর রাফিকে ডেকে বলে— পুলিশ দারোয়ান আলমগীরকে ধরেছে… আজ রাতেই সব সত্যি বের হবে। বাকিটা ঘটে চোখের সামনে—',
'আলমগীর স্বীকার করে—তানিয়া তাকে ছয়বার ৫০ হাজার টাকা দিয়েছে চুপ করার জন্য। কারণ দারোয়ান জানতো—স্বামী অফিসে থাকলে এই ফ্ল্যাটে কে আসতো!',
'ফারহান সেই অচেনা নাম্বারে কল দেয়—আর রিং বাজে রাফির পকেটে! ছবিটা পাঠানো হয়েছিল রাফিরই দ্বিতীয় সিম থেকে। বন্ধুর উপকারের হাসির আড়ালে—সবচেয়ে নোংরা খেলা!',
'ওই রাতে নিলয় ফিরে রাফিকে দেখে ফেলেছিল—তাই রাফি ওকে মেরে বেঁধেছিল! চেইনটা লাগিয়েছিল তানিয়া নিজেই—অজ্ঞানের সবটাই ভান! ছবি তুলেছিল আলমগীর, রাফির নির্দেশে—যাতে বিয়েটা ভেঙে যায়!',
'আর এখন তানিয়া চিৎকার করছে—সব প্ল্যান ওর! দুজনেই দুজনের মুখোশ ছিঁড়ে ফেলছে!',
'দারোয়ান ছবি পাঠানোর পর পালিয়েছিল; ফারহান তাকে ফাঁদে ধরে। ছবির হাতটা রাফিরই—ঘড়িটাই ছিল সূত্র।',
'পুলিশ দুজনকেই নিয়ে যায়। কিন্তু তুমি বলো—আসল শয়তান কে? এক। বিশ্বাসঘাতক বউ? নাকি দুই। ভাইয়ের মতো বন্ধু? কমেন্টে লিখো… কারণ ঠিক রাত নয়টায় ফারহান সেই—']
bgs={k:Image.open(P/'backgrounds'/f'{k}.png').convert('RGB').resize((W,H),Image.Resampling.LANCZOS) for k in ['apartment','hospital','flashback','finale']}
# Decode the clips to exact PCM lengths, then arrange with short natural gaps.
sr=24000; chunks=[]; starts=[]; lengths=[];cursor=0
clip_order=[1,2,3,4,5,6,7,9,8]
for index,n in enumerate(clip_order):
    pcm=subprocess.run([ff,'-v','error','-i',str(P/f'audio/{n:02}.mp3'),'-ar',str(sr),'-ac','1','-f','s16le','-'],capture_output=True,check=True).stdout
    a=np.frombuffer(pcm,dtype='<i2').astype(np.float32)/32768
    starts.append(cursor/sr);lengths.append(len(a)/sr);chunks.append(a);cursor+=len(a)
    if index<len(clip_order)-1: gap=np.zeros(int(sr*.28),dtype=np.float32);chunks.append(gap);cursor+=len(gap)
voice=np.concatenate(chunks); frames=math.ceil(len(voice)/sr*FPS);duration=frames/FPS
voice=np.pad(voice,(0,max(0,round(duration*sr)-len(voice))))
t=np.arange(len(voice))/sr
amb=(0.014*np.sin(2*np.pi*54*t)+0.009*np.sin(2*np.pi*81*t))*(.65+.35*np.sin(2*np.pi*.08*t)); amb*=np.minimum(1,t/.5)*np.minimum(1,(duration-t)/.8)
for event in [starts[0]+1.8, starts[4]+2.4]:
    dt=t-event;amb+=.026*np.sin(2*np.pi*95*t)*(dt>0)*(dt<1.4)*(.5+.5*np.sin(2*np.pi*12*t))
mix=np.clip(voice*.86+amb,-.98,.98);pcm=(mix*32767).astype('<i2')
with wave.open(str(P/'work/mix.wav'),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes(pcm.tobytes())
# Captions break at word boundaries; timing estimated by character proportion.
def split_lines(text):
    pieces=[]; line=''
    for word in text.split():
        trial=(line+' '+word).strip()
        if line and bn(trial,28,(255,255,255,255)).width>480:pieces.append(line);line=word
        else:line=trial
    if line:pieces.append(line)
    return pieces
cues=[]
for n,text in enumerate(texts):
    parts=split_lines(text);weights=[len(p.replace(' ','')) for p in parts];total=sum(weights);elapsed=0
    for part,weight in zip(parts,weights):
        start=starts[n]+lengths[n]*elapsed/total;elapsed+=weight;end=starts[n]+lengths[n]*elapsed/total
        cues.append((start,end,part,bn(part,28,(255,255,255,255))))
def stamp(s):
    ms=round(s*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);sec,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{sec:02},{ms:03}'
with open(P/'finale-bangla.srt','w') as f:
    for j,(a,b,txt,_) in enumerate(cues,1):f.write(f'{j}\n{stamp(a)} --> {stamp(b)}\n{txt}\n\n')
def caption(im,cap):
    x=(W-cap.width)//2;y=837; mask=cap.getchannel('A');outline=mask.filter(ImageFilter.MaxFilter(7));black=Image.new('RGBA',cap.size,(0,0,0,255));black.putalpha(outline);im.paste(black,(x,y),black);im.paste(cap,(x,y),cap)
def fig(d,x,y,s,who,tm,gesture=0):
    # Two-segment limb rig. Hip, shoulders, elbows, wrists, knees and ankles
    # are evaluated each frame; feet stay planted. It is not mocap or IK acting.
    ink=(3,8,11,255); edge=(74,128,133,255)
    n=scene_index; phase=scene_ratio
    mood='worried'
    if who=='rafi' and n in (0,4): mood='shocked' if (n==4 and phase>.22) else 'uneasy'
    elif who=='niloy': mood='scared'
    elif who=='tania' and n==6: mood='angry'
    elif who=='rafi' and n==6: mood='angry'
    elif who=='alamgir': mood='sad'
    elif who=='farhan' and n in (2,4,7): mood='focused'
    elif who=='farhan' and n==8: mood='sad'
    breath=math.sin(tm*2.3+len(who))*.9
    sway=math.sin(tm*1.6+len(who))*.8
    if mood in ('scared','shocked','uneasy'):sway+=math.sin(tm*12+len(who))*.34
    hip=(sway,-106+breath); shoulder=(sway*.8,-168+breath); head=(sway*.8,-202+breath)
    def pt(p):return (x+p[0]*s,y+p[1]*s)
    def bone(a,b,w):
        a,b=pt(a),pt(b);w=max(2,int(w*s))
        d.line((a,b),fill=edge,width=w+3);d.line((a,b),fill=ink,width=w)
        for xx,yy in (a,b):d.ellipse((xx-w/2,yy-w/2,xx+w/2,yy+w/2),fill=ink)
    def joint(p,r=6):
        a,b=pt(p);rr=r*s
        d.ellipse((a-rr,b-rr,a+rr,b+rr),fill=ink)
        d.arc((a-rr,b-rr,a+rr,b+rr),190,255,fill=edge,width=max(1,int(s)))
    def elbow(start,angle,length):
        return (start[0]+math.cos(angle)*length,start[1]+math.sin(angle)*length)
    # Knee positions solve from two fixed-length segments with fixed ankle targets.
    def kneepoint(a,b,L1,L2,side):
        dx=b[0]-a[0];dy=b[1]-a[1];dist=max(.001,min(math.hypot(dx,dy),L1+L2-.001))
        ux,uy=dx/dist,dy/dist;along=(L1*L1-L2*L2+dist*dist)/(2*dist)
        rise=math.sqrt(max(0,L1*L1-along*along))
        return (a[0]+ux*along-side*uy*rise,a[1]+uy*along+side*ux*rise)
    leftfoot=(-26,0);rightfoot=(29,0)
    for target,side in ((leftfoot,1),(rightfoot,-1)):
        k=kneepoint(hip,target,56,56,side);bone(hip,k,13);bone(k,target,12);joint(k,6)
        bone(target,(target[0]+(7 if side==1 else 8),target[1]),7)
    bone(hip,shoulder,17)
    # Angles change independently at shoulders and elbows; gesture affects reach.
    # A slow lift, hold and return follows each shot's local progress.
    envelope=math.sin(math.pi*max(0,min(1,phase)))
    lift=gesture*(.28+.72*envelope)
    left_sh=(shoulder[0]-5,shoulder[1]+5);right_sh=(shoulder[0]+5,shoulder[1]+5)
    a1=2.02+.12*math.sin(tm*1.7); e1=elbow(left_sh,a1,31)
    h1=elbow(e1,1.12+.18*math.sin(tm*1.9+1),29)
    a2=1.05-lift*.72+.09*math.sin(tm*1.8+1)
    e2=elbow(right_sh,a2,31)
    h2=elbow(e2,1.30-lift*.90+.13*math.sin(tm*2.2),29)
    for a,b,c in ((left_sh,e1,h1),(right_sh,e2,h2)):
        bone(a,b,10);bone(b,c,9);joint(a,5);joint(b,5);joint(c,4)
    bone(shoulder,(head[0],head[1]+21),10)
    cx,cy=pt(head);r=30*s
    d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=ink,outline=edge,width=max(1,int(s)))
    if who=='farhan':hair=[(-29,-10),(-30,-29),(-20,-38),(-7,-35),(2,-40),(19,-34),(29,-18),(15,-22),(2,-26),(-13,-23)]
    elif who=='rafi':hair=[(-30,-10),(-29,-27),(-17,-37),(4,-39),(21,-30),(30,-12),(14,-22),(-1,-27),(-17,-20)]
    elif who=='tania':hair=[(-31,9),(-36,-20),(-25,-38),(0,-42),(23,-34),(32,-16),(32,18),(26,27),(21,-23),(0,-31),(-19,-21),(-23,28),(-32,28)]
    elif who=='niloy':hair=[(-30,-9),(-28,-28),(-20,-34),(-9,-32),(0,-37),(12,-32),(25,-27),(30,-10),(10,-22),(-10,-22)]
    else:hair=[(-30,-12),(-29,-25),(-20,-32),(0,-35),(22,-28),(30,-12),(10,-22),(-8,-22)]
    d.polygon([(cx+a*s,cy+b*s) for a,b in hair],fill=ink)
    if who=='niloy':d.polygon([(cx-27*s,cy-14*s),(cx+26*s,cy-22*s),(cx+26*s,cy-12*s),(cx-27*s,cy-4*s)],fill='#d4dbd5')
    blink=(int(tm*24)+len(who)*7)%83<3
    eyesize=7 if mood in ('scared','shocked') else 4 if mood=='angry' else 5
    glance=math.sin(tm*.7+len(who))*2
    for ex in (-13,12):
        if blink:d.line((cx+(ex-7)*s,cy,cx+(ex+7)*s,cy),fill='#d7e3db',width=max(1,int(1.5*s)))
        else:
            d.ellipse((cx+(ex-8)*s,cy-eyesize*s,cx+(ex+8)*s,cy+eyesize*s),fill='#eef2e9')
            d.ellipse((cx+(ex+glance-2)*s,cy-3*s,cx+(ex+glance+2)*s,cy+4*s),fill=ink)
    brow='#b7cfca';bw=max(1,int(1.5*s))
    if mood=='angry':
        d.line((cx-22*s,cy-13*s,cx-6*s,cy-9*s),fill=brow,width=bw);d.line((cx+5*s,cy-9*s,cx+21*s,cy-13*s),fill=brow,width=bw)
    elif mood in ('worried','sad','scared','shocked','uneasy'):
        d.line((cx-22*s,cy-12*s,cx-6*s,cy-16*s),fill=brow,width=bw);d.line((cx+5*s,cy-16*s,cx+21*s,cy-12*s),fill=brow,width=bw)
    else:
        d.line((cx-22*s,cy-13*s,cx-6*s,cy-12*s),fill=brow,width=bw);d.line((cx+5*s,cy-12*s,cx+21*s,cy-13*s),fill=brow,width=bw)
    if mood in ('scared','shocked'):
        d.ellipse((cx-4*s,cy+10*s,cx+4*s,cy+19*s),outline='#d4dfd9',width=max(1,int(s)))
    elif mood=='angry':
        d.line((cx-8*s,cy+16*s,cx+8*s,cy+14*s),fill='#d4dfd9',width=bw)
    else:d.arc((cx-7*s,cy+10*s,cx+7*s,cy+19*s),185,345,fill='#bdcbc6',width=max(1,int(s)))
    return pt(h2)

title1=bn('পার্ট ৩ (শেষ)',25,(255,125,118,255));title2=bn('ফোনটা বাজলো… ওরই পকেটে!',25,(255,125,118,255))
choice=bn('১ = তানিয়া  |  ২ = রাফি',25,(255,255,255,255))
def banner(im,cap,y):
    x=(W-cap.width)//2; mask=cap.getchannel('A');outline=mask.filter(ImageFilter.MaxFilter(7));black=Image.new('RGBA',cap.size,(0,0,0,255));black.putalpha(outline);im.paste(black,(x,y),black);im.paste(cap,(x,y),cap)
def frame(i):
    global scene_index,scene_ratio
    tt=i/FPS;n=max(j for j in range(9) if starts[j]<=tt);local=tt-starts[n];ratio=min(1,local/lengths[n]);scene_index=n;scene_ratio=ratio
    if n==1:key='hospital'
    elif n==3:key='flashback'
    elif n==5:key='flashback'
    elif n==8:key='finale'
    else:key='apartment'
    # Last fraction revisits the opening call composition, not an exact encoded loop.
    opening=(n==0 or (n==8 and ratio>.97))
    if opening:key='apartment'
    im=bgs[key].copy().convert('RGBA');d=ImageDraw.Draw(im)
    shade=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(shade);sd.ellipse((75,709,220,730),fill=(0,0,0,115));sd.ellipse((320,709,465,730),fill=(0,0,0,115));im=Image.alpha_composite(im,shade.filter(ImageFilter.GaussianBlur(9)));d=ImageDraw.Draw(im)
    if opening or n==4:
        hand=fig(d,155,716,1.5,'farhan',tt,1);fig(d,387,716,1.5,'rafi',tt,0)
        hx,hy=hand;d.rounded_rectangle((hx-15,hy-25,hx+17,hy+30),radius=5,fill='#04090c',outline='#9bbfbd',width=2);d.rectangle((hx-11,hy-19,hx+13,hy+23),fill='#20393c');d.ellipse((hx-5,hy+8,hx+5,hy+18),fill='#45ca7d')
        if local>1.7:
            d.arc((421,532,439,565),270,90,fill='#a8d9d1',width=2);d.arc((427,526,448,570),270,90,fill='#a8d9d1',width=2)
    elif n==1:
        fig(d,145,730,1.5,'farhan',tt,.2);fig(d,393,730,1.5,'niloy',tt,1)
    elif n==2:
        fig(d,88,725,1.2,'farhan',tt,.6);fig(d,210,725,1.2,'tania',tt,0);fig(d,335,725,1.2,'rafi',tt,.2);fig(d,454,725,1.2,'alamgir',tt,0)
    elif n==3:
        if ratio<.5:fig(d,180,730,1.45,'tania',tt,.9);fig(d,391,730,1.45,'alamgir',tt,.1)
        else:fig(d,145,730,1.35,'tania',tt,.7);fig(d,285,730,1.35,'rafi',tt,.4);fig(d,430,730,1.1,'alamgir',tt,0)
    elif n==5:
        if ratio<.35:fig(d,163,730,1.5,'rafi',tt,1);fig(d,377,730,1.5,'niloy',tt,0)
        elif ratio<.68:fig(d,270,730,1.6,'tania',tt,1)
        else:fig(d,195,730,1.45,'alamgir',tt,1);fig(d,377,730,1.45,'rafi',tt,.4)
    elif n==7:fig(d,180,730,1.45,'farhan',tt,.5);fig(d,370,730,1.45,'alamgir',tt,.1)
    elif n==6:fig(d,165,730,1.5,'tania',tt,1);fig(d,388,730,1.5,'rafi',tt,.3)
    else:fig(d,265,730,1.7,'farhan',tt,0)
    # Subtle camera push-in; discrete scene cuts reset the crop.
    z=1+.018*ratio;nw=int(W*z);nh=int(H*z);im=im.resize((nw,nh),Image.Resampling.LANCZOS).crop(((nw-W)//2,(nh-H)//2,(nw+W)//2,(nh+H)//2))
    if n==0 and local<2.6: banner(im,title1,38);banner(im,title2,75)
    if n==8 and .23<ratio<.82: banner(im,choice,45)
    for a,b,_,cap in cues:
        if a<=tt<b:caption(im,cap);break
    return im.convert('RGB')
out=P/'finale-joints-expressions-1080x1920.mp4';args=[ff,'-y','-f','rawvideo','-pix_fmt','rgb24','-s','540x960','-r','24','-i','-','-i',str(P/'work/mix.wav'),'-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',str(duration),'-movflags','+faststart',str(out)]
with open(P/'work/render.log','w') as log:
    proc=subprocess.Popen(args,stdin=subprocess.PIPE,stderr=log)
    for i in range(frames):
        im=frame(i)
        if i==12:im.resize((1080,1920),Image.Resampling.LANCZOS).save(P/'thumbnail-joints.png')
        proc.stdin.write(im.tobytes())
    proc.stdin.close();assert proc.wait()==0
print(f'{frames} frames {duration:.3f} seconds')
