#!/usr/bin/env python3
"""A limited 9.5-second cutout acting test, NOT verified phoneme lip-sync."""
from pathlib import Path
import sys, math, wave, subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent;(P/'work').mkdir(exist_ok=True)
sys.path.insert(0,str(P.parents[1]/'cel-style-sample'))
from render import bn
ff=imageio_ffmpeg.get_ffmpeg_exe();fps=24;sec=9.5;N=int(fps*sec);sr=24000
base=Image.open(P/'scene-base.png').convert('RGBA');original=Image.open(P/'scene.png').convert('RGBA')
# Isolated hand + arm, composited over the separately restored shirt; this is
# one rigid image cutout, not a proper elbow/hand skeletal rig.
mask=Image.new('L',base.size);d=ImageDraw.Draw(mask)
d.polygon([(145,535),(110,551),(86,585),(72,626),(60,700),(53,778),(54,850),(60,884),(77,909),(101,925),(128,932),(160,930),(184,920),(211,899),(337,815),(362,798),(398,783),(430,772),(455,754),(462,744),(459,733),(448,736),(466,724),(470,713),(466,702),(454,706),(472,689),(474,677),(466,671),(453,674),(466,663),(473,649),(466,638),(452,635),(435,640),(447,628),(447,617),(437,610),(416,615),(392,623),(331,650),(339,629),(338,615),(329,608),(317,612),(299,637),(286,668),(272,706),(149,783),(140,720),(152,650),(170,600)],fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(1.0))
arm=Image.new('RGBA',base.size);arm.paste(original,(0,0),mask)
def decode(path):
    a=subprocess.run([ff,'-v','error','-i',str(path),'-ar',str(sr),'-ac','1','-f','s16le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(a,dtype='<i2').astype(np.float32)/32768
hears=decode(P/'hears.mp3');talk=decode(P/'responds.mp3');out=np.zeros(int(sr*sec),dtype=np.float32)
for audio,offset in [(hears,.45),(talk,6.0)]:
    pos=round(offset*sr);out[pos:min(len(out),pos+len(audio))]+=audio[:max(0,len(out)-pos)]*.85
with wave.open(str(P/'work/mix.wav'),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes())
# Three short captions are summaries of the exact words heard in this test.
caps=[bn(s,31,(255,255,255,255)) for s in ['ভাইয়া… ওই রাতে বাসায়…','রাফি ভাই ছিল!','আজ রাতেই সব সত্যি বের হবে।']]
def frame(i):
    t=i/fps;im=base.copy()
    # Hand reacts once to the revelation then settles. The elbow is not rigged.
    progress=max(0,min(1,(t-2.8)/.65));settle=max(0,min(1,(t-4.6)/1.2));angle=-2.5*progress+1.5*settle
    rotated=arm.rotate(angle,center=(145,550),resample=Image.Resampling.BICUBIC);im=Image.alpha_composite(im,rotated);d=ImageDraw.Draw(im)
    # Blink: skin-colored eyelids and lashes, overlaid on a static illustrated face.
    if any(abs(t-q)<.075 for q in (1.25,4.5,7.55)):
        for x1,x2 in ((307,377),(401,463)):
            d.ellipse((x1,281,x2,322),fill=(184,119,82));d.arc((x1+2,291,x2-2,315),0,180,fill=(48,29,20),width=4)
    # Coarse energy-gated mouth movement while Farhan's quoted line is voiced.
    # Mouth shape selection is not phoneme aligned; closed/rest during silence.
    at=int((t-6)*sr);span=int(.05*sr)
    energy=float(np.sqrt(np.mean(talk[max(0,at):min(len(talk),at+span)]**2))) if 0<=at<len(talk)-span else 0
    if energy>.027:
        d.ellipse((370,389,414,410),fill=(183,119,83))
        if i%7 in (0,1,2):d.ellipse((380,389,403,410),fill=(48,22,18),outline=(45,25,20),width=2)
        elif i%7 in (3,4):d.ellipse((374,392,411,406),fill=(47,22,18),outline=(45,25,20),width=2)
        else:d.line((375,399,408,400),fill=(48,24,19),width=3)
    im=im.resize((1080,1920),Image.Resampling.LANCZOS)
    if .45<=t<6:cap=caps[0] if t<3.2 else caps[1]
    elif 6<=t<9.3:cap=caps[2]
    else:cap=None
    if cap is not None:
        # bn outputs at 540 coordinate scale, double for 1080 output
        cap=cap.resize((cap.width*2,cap.height*2),Image.Resampling.LANCZOS);a=cap.getchannel('A');border=a.filter(ImageFilter.MaxFilter(9));b=Image.new('RGBA',cap.size,(0,0,0,255));b.putalpha(border);x=(1080-cap.width)//2;y=1640;im.paste(b,(x,y),b);im.paste(cap,(x,y),cap)
    return im.convert('RGB')
args=[ff,'-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','24','-i','-','-i',str(P/'work/mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',str(sec),'-movflags','+faststart',str(P/'acting-test.mp4')]
with open(P/'work/render.log','w') as log:
    proc=subprocess.Popen(args,stdin=subprocess.PIPE,stderr=log)
    for i in range(N):
        image=frame(i)
        if i in (70,160):image.save(P/f'work/frame-{i}.png')
        proc.stdin.write(image.tobytes())
    proc.stdin.close();assert proc.wait()==0
