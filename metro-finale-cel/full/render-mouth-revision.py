#!/usr/bin/env python3
"""Full Part 3 limited cutout edit; see README for animation limitations."""
from pathlib import Path
import sys,math,subprocess,wave
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageOps
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parents[1];(P/'work').mkdir(exist_ok=True)
sys.path.insert(0,str(ROOT/'cel-style-sample'))
from render import bn
W,H,FPS=540,960,24;ff=imageio_ffmpeg.get_ffmpeg_exe(); sr=24000
bgs={k:ImageOps.fit(Image.open(P/f'backgrounds/{k}.png').convert('RGB'),(W,H),method=Image.Resampling.LANCZOS) for k in ['apartment','hospital','doorway','finale','phone','watch']}
cast={'farhan':('farhan-clean.png',[(684,110),(722,110)]),'rafi':('rafi.png',[(665,98),(700,98)]),'tania':('tania.png',[(711,104),(739,104)]),'niloy':('niloy-clean.png',[(689,107),(724,107)]),'alamgir':('alamgir.png',[(700,92),(729,92)])}
def make_character(file,eyes):
    image=Image.open(ROOT/'metro-finale-cel'/'characters'/file).convert('RGBA');rgb=np.asarray(image.convert('RGB')).astype(np.int16)
    candidate=(rgb.min(axis=2)>215)&((rgb.max(axis=2)-rgb.min(axis=2))<32)
    m=Image.fromarray(np.where(candidate,255,0).astype('uint8'),'L').copy();ImageDraw.floodfill(m,(0,0),127,thresh=0)
    a=np.where(np.asarray(m)==127,0,255).astype('uint8')
    # Erase pale disconnected backdrop trapped between the trouser legs and the painted ground shadow.
    yy,xx=np.indices(a.shape);pale=(rgb.min(axis=2)>215)&((rgb.max(axis=2)-rgb.min(axis=2))<35)
    a[pale & (((yy>545)&(yy<730)&(xx>660)&(xx<750)) | (yy>=730))]=0
    image.putalpha(Image.fromarray(a,'L'))
    # Remove detached floor shadow and crop around the actual body.
    image=image.crop((530,20,880,755)); closed=image.copy();d=ImageDraw.Draw(closed)
    # Procedural lids, not eye rigs: small skin-colored overlays at the approximate eye positions.
    for xx,yy in eyes:
        xx-=530;yy-=20
        d.ellipse((xx-9,yy-5,xx+9,yy+5),fill=(174,112,75,255));d.arc((xx-8,yy-3,xx+8,yy+5),0,180,fill=(43,29,24,255),width=2)
    return image,closed
chars={name:make_character(*v) for name,v in cast.items()}
# Exact clip lengths establish the same narration pacing used in the existing finale.
parts=[];starts=[];lengths=[];cursor=0
for idx,n in enumerate([1,2,3,4,5,6,7,9,8]):
    raw=subprocess.run([ff,'-v','error','-i',str(ROOT/f'stickman-finale/audio/{n:02}.mp3'),'-ar',str(sr),'-ac','1','-f','s16le','-'],capture_output=True,check=True).stdout
    a=np.frombuffer(raw,dtype='<i2').astype(np.float32)/32768;starts.append(cursor/sr);lengths.append(len(a)/sr);parts.append(a);cursor+=len(a)
    if idx<8:g=np.zeros(int(sr*.28),dtype=np.float32);parts.append(g);cursor+=len(g)
voice=np.concatenate(parts);N=math.ceil(len(voice)/sr*FPS);duration=N/FPS;voice=np.pad(voice,(0,max(0,round(duration*sr)-len(voice))))
t=np.arange(len(voice))/sr;amb=(.012*np.sin(2*np.pi*54*t)+.008*np.sin(2*np.pi*81*t))*(.7+.3*np.sin(2*np.pi*.08*t));amb*=np.minimum(1,t/.5)*np.minimum(1,(duration-t)/.8)
for at in [starts[0]+1.8,starts[4]+2.4]:
    dt=t-at;amb+=.025*np.sin(2*np.pi*95*t)*(dt>0)*(dt<1.4)*(.5+.5*np.sin(2*np.pi*12*t))
audio=np.clip(voice*.87+amb,-.98,.98)
with wave.open(str(P/'work/mix.wav'),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes((audio*32767).astype('<i2').tobytes())
# Cues use existing proportional narration alignment, not phoneme or word timing.
srt=(ROOT/'stickman-finale/finale-bangla.srt').read_text();(P/'finale-bangla.srt').write_text(srt)
def st(s):
    h,m,tail=s.split(':');sec,ms=tail.split(',');return int(h)*3600+int(m)*60+int(sec)+int(ms)/1000
cues=[]
for block in srt.strip().split('\n\n'):
    rows=block.splitlines();a,b=rows[1].split(' --> ');text=' '.join(rows[2:]);cues.append((st(a),st(b),bn(text,28,(255,255,255,255))))
intro=bn('পার্ট ৩ (শেষ)',26,(255,119,111,255));headline=bn('ফোনটা বাজলো… ওরই পকেটে!',26,(255,119,111,255));choice=bn('১ = তানিয়া  |  ২ = রাফি',26,(255,255,255,255))
def label(im,cap,y):
    x=(W-cap.width)//2;a=cap.getchannel('A');o=a.filter(ImageFilter.MaxFilter(7));black=Image.new('RGBA',cap.size,(0,0,0,255));black.putalpha(o);im.paste(black,(x,y),black);im.paste(cap,(x,y),cap)
def person(im,name,xc,bottom,height,time,phase,talking=False):
    blink=((int(time*FPS)+phase)%83)<3;src=chars[name][1 if blink else 0]
    if talking:
        # Coarse quoted-dialogue window with an energy gate, not phoneme alignment.
        k=max(0,int(time*sr));chunk=voice[k:min(k+int(.04*sr),len(voice))]
        energy=float(np.sqrt(np.mean(chunk*chunk))) if len(chunk) else 0
        if energy>.035:
            src=src.copy();d=ImageDraw.Draw(src)
            px,py={'farhan':(700,145),'niloy':(705,140),'tania':(724,134)}[name]
            px-=530;py-=20
            h=3 if int(time*FPS)%5 in (0,1) else 5
            d.ellipse((px-6,py-h,px+6,py+h),fill=(55,25,21,255),outline=(35,20,17,255),width=1)
    w=round(src.width*height/src.height)
    # Slight cutout bob and sway; this is not a skeletal body rig.
    sway=math.sin(time*1.7+phase)*1.15;breath=math.sin(time*2.3+phase)*1.2
    tile=src.resize((w,round(height+breath)),Image.Resampling.LANCZOS);im.alpha_composite(tile,(round(xc-w/2+sway),round(bottom-tile.height)))
def frame(i):
    t=i/FPS;n=max(j for j in range(9) if starts[j]<=t);local=t-starts[n];r=min(1,local/lengths[n]);
    castlist=[]
    if n==0:
        key='phone' if r>.5 else 'apartment';castlist=[] if r>.5 else [('farhan',155,730,430,2),('rafi',377,730,430,27)]
    elif n==1:key='hospital';castlist=[('farhan',160,735,430,2),('niloy',380,735,430,31)]
    elif n==2:key='apartment';castlist=[('farhan',92,735,340,2),('tania',210,735,340,13),('rafi',328,735,340,27),('alamgir',446,735,340,51)]
    elif n==3:
        key='apartment' if r<.38 else 'doorway';castlist=[('alamgir',270,735,455,51)] if r<.38 else [('tania',175,735,370,13),('rafi',357,735,370,27)]
    elif n==4:
        key='phone' if .12<r<.65 else 'apartment';castlist=[] if key=='phone' else [('farhan',155,735,415,2),('rafi',385,735,415,27)]
    elif n==5:
        key='doorway';castlist=([('rafi',162,735,420,27),('niloy',380,735,420,31)] if r<.35 else [('tania',270,735,440,13)] if r<.67 else [('alamgir',175,735,400,51),('rafi',375,735,400,27)])
    elif n==6:key='apartment';castlist=[('tania',165,735,440,13),('rafi',380,735,440,27)]
    elif n==7:
        key='apartment' if r<.55 else 'watch';castlist=[('farhan',165,735,420,2),('alamgir',380,735,420,51)] if r<.55 else []
    else:
        key='finale' if r<.96 else 'phone';castlist=[('farhan',270,735,450,2)] if r<.96 else []
    # Quoted-dialogue windows estimated from the existing approximate SRT.
    talking_name=None
    if 10.7 <= t < 15.4: talking_name='niloy';castlist=[('niloy',270,770,620,31)]
    elif 21.8 <= t < 26.9: talking_name='farhan';castlist=[('farhan',270,770,620,2)]
    elif 74.7 <= t < 76.3: talking_name='tania';castlist=[('tania',270,770,620,13)]
    im=bgs[key].copy().convert('RGBA')
    for name,x,b,h,p in castlist:person(im,name,x,b,h,t,p,name==talking_name)
    if key=='phone' and n in (0,4) and math.sin(t*16)>0:
        pulse=ImageDraw.Draw(im);pulse.arc((325,625,405,748),260,315,fill=(248,226,147,255),width=3);pulse.arc((315,615,415,757),260,315,fill=(248,226,147,255),width=2)
    if n==0 and local<2.8:label(im,intro,25);label(im,headline,58)
    if n==8 and .2<r<.8:label(im,choice,35)
    for a,b,c in cues:
        if a<=t<b:label(im,c,835);break
    return im.convert('RGB')
args=[ff,'-y','-f','rawvideo','-pix_fmt','rgb24','-s','540x960','-r','24','-i','-','-i',str(P/'work/mix.wav'),'-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',str(duration),'-movflags','+faststart',str(P/'part3-cel-mouth-revision-1080x1920.mp4')]
with open(P/'work/render.log','w') as log:
    proc=subprocess.Popen(args,stdin=subprocess.PIPE,stderr=log)
    for i in range(N):
        im=frame(i)
        if i==12:im.resize((1080,1920),Image.Resampling.LANCZOS).save(P/'work/mouth-revision-thumbnail.png')
        if i==300:im.resize((1080,1920),Image.Resampling.LANCZOS).save(P/'work/check.png')
        proc.stdin.write(im.tobytes())
    proc.stdin.close();assert proc.wait()==0
print(N,duration)
