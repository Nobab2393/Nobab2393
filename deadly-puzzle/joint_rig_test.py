"""Short proof of shoulder, elbow and wrist articulation using overlapping cutout layers."""
from pathlib import Path
import math, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

D=Path(__file__).resolve().parent
W,H,FPS,DUR=1080,1920,24,7.0
base0=Image.open(D/'cutout-body-base.png').convert('RGBA')
keys=['armL_upper','armL_fore','armL_hand','armR_upper','armR_fore','armR_hand']
parts0={k:Image.open(D/f'cutout-{k}.png').convert('RGBA') for k in keys}
union=base0.getchannel('A')
for part in parts0.values():
    union=Image.fromarray(np.maximum(np.asarray(union),np.asarray(part.getchannel('A'))).astype('uint8'))
bbox=union.getbbox(); left,top,right,bottom=bbox
scale=920/(bottom-top)
CW,CH=round((right-left)*scale),round((bottom-top)*scale)
def prep(im): return im.crop(bbox).resize((CW,CH),Image.Resampling.LANCZOS)
base=prep(base0); parts={k:prep(v) for k,v in parts0.items()}
def pt(x,y): return ((x-left)*scale,(y-top)*scale)
piv={k:pt(*v) for k,v in {'Ls':(400,300),'Le':(340,490),'Lw':(304,760),'Rs':(615,285),'Re':(700,465),'Rw':(678,750)}.items()}
def rotate(p,c,a):
    x,y=p;cx,cy=c;r=math.radians(a);co,si=math.cos(r),math.sin(r)
    return cx+co*(x-cx)-si*(y-cy),cy+si*(x-cx)+co*(y-cy)
def transformed(layer,src,dst,deg):
    r=math.radians(deg);co,si=math.cos(r),math.sin(r);pw,ph=layer.size;px,py=src;dx,dy=dst
    corners=[(co*(x-px)-si*(y-py)+dx,si*(x-px)+co*(y-py)+dy) for x,y in [(0,0),(pw,0),(0,ph),(pw,ph)]]
    minx=math.floor(min(x for x,y in corners));maxx=math.ceil(max(x for x,y in corners));miny=math.floor(min(y for x,y in corners));maxy=math.ceil(max(y for x,y in corners))
    c=px-co*dx-si*dy+co*minx+si*miny;f=py+si*dx-co*dy-si*minx+co*miny
    im=layer.transform((maxx-minx,maxy-miny),Image.Transform.AFFINE,(co,si,c,-si,co,f),resample=Image.Resampling.BICUBIC)
    return im,(minx,miny)
def paste(dst,key,angle,src,dest):
    im,xy=transformed(parts[key],src,dest,angle);dst.alpha_composite(im,(round(xy[0]),round(xy[1])))
def puppet(t):
    out=base.copy()
    # Left arm counterbalances subtly; right arm bends at the shoulder, elbow and wrist.
    l=-2+1.5*math.sin(t*1.4); le=2*math.sin(t*1.1)
    lep=rotate(piv['Le'],piv['Ls'],l); lwp=rotate(piv['Lw'],piv['Ls'],l)
    paste(out,'armL_upper',l,piv['Ls'],piv['Ls'])
    paste(out,'armL_fore',l+le,piv['Le'],lep)
    paste(out,'armL_hand',l+le,piv['Lw'],rotate(lwp,lep,le))
    if t<1.4: ra,re,rw=-2,0,0
    elif t<2.8:
        u=(t-1.4)/1.4;ra=-2-24*(u*u*(3-2*u));re=22*u;rw=-9*u
    elif t<4.1: ra=-26+1.5*math.sin((t-2.8)*3);re=22+4*math.sin((t-2.8)*2);rw=-9+1.2*math.sin((t-2.8)*2)
    elif t<5.5:
        u=(t-4.1)/1.4;ra=-26*(1-u);re=22*(1-u);rw=-9*(1-u)
    else: ra=-1.5*math.sin((t-5.5)*2);re=0;rw=0
    rep=rotate(piv['Re'],piv['Rs'],ra);rwp=rotate(piv['Rw'],piv['Rs'],ra)
    rw2=rotate(rwp,rep,re)
    paste(out,'armR_upper',ra,piv['Rs'],piv['Rs'])
    paste(out,'armR_fore',ra+re,piv['Re'],rep)
    paste(out,'armR_hand',ra+re+rw,piv['Rw'],rw2)
    return out

def cover(im):
    s=max(W/im.width,H/im.height);nw,nh=round(im.width*s),round(im.height*s)
    im=im.resize((nw,nh),Image.Resampling.LANCZOS);x=(nw-W)//2;y=(nh-H)//2
    return im.crop((x,y,x+W,y+H)).convert('RGB')
room=cover(Image.open(D/'bg-steel-room.png'))
font=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),38)
small=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),29)
ff=imageio_ffmpeg.get_ffmpeg_exe();out=D/'build'/'arif-proper-joints-test.mp4';silent=D/'build'/'arif-proper-joints-test-silent.mp4'
out.parent.mkdir(parents=True,exist_ok=True)
cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',str(silent)]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(round(FPS*DUR)):
    t=i/FPS;frame=room.copy();char=puppet(t)
    x=(W-CW)//2;y=H-CH-115
    frame.paste(char,(x,y),char)
    d=ImageDraw.Draw(frame,'RGBA')
    d.rounded_rectangle((45,70,1035,204),radius=26,fill=(0,8,18,210),outline=(64,205,230,255),width=3)
    d.text((540,91),'আরিফ — কাঁধ, কনুই ও কবজির জয়েন্ট টেস্ট',font=font,anchor='mt',fill=(255,247,220,255),stroke_width=2,stroke_fill=(0,0,0,255))
    label=('নিরপেক্ষ অবস্থান' if t<1.4 else 'কাঁধ থেকে হাত ওঠে' if t<2.8 else 'কনুই ভাঁজ — হাত লক্ষ্যবস্তুর দিকে' if t<4.1 else 'নিয়ন্ত্রিতভাবে হাত নামিয়ে বিশ্রাম')
    d.rounded_rectangle((65,1660,1015,1795),radius=22,fill=(0,8,18,205),outline=(64,205,230,210),width=2)
    d.text((540,1690),label,font=small,anchor='mt',fill=(255,247,220,255),stroke_width=2,stroke_fill=(0,0,0,255))
    p.stdin.write(frame.convert('RGB').tobytes())
p.stdin.close();rc=p.wait()
if rc: raise SystemExit(rc)
subprocess.run([ff,'-y','-loglevel','error','-i',str(silent),'-an','-c:v','copy','-movflags','+faststart',str(out)],check=True)
subprocess.run([ff,'-v','error','-i',str(out),'-f','null','-'],check=True)
for sec in [0.5,3.4,6.1]:subprocess.run([ff,'-y','-loglevel','error','-ss',str(sec),'-i',str(out),'-frames:v','1','-update','1',str(D/f'build/joint-review-{sec}.png')],check=True)
print(out)
