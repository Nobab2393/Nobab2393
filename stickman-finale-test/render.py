#!/usr/bin/env python3
"""Five-second procedural opening test. See README for limitations."""
import sys, math, wave, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import imageio_ffmpeg
P=Path(__file__).resolve().parent
sys.path.insert(0,str(P.parent/'cel-style-sample'))
from render import bn
W,H=540,960
BG=Image.open(P/'background.png').convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
cap1=bn('অচেনা নাম্বারটায় কল দিতেই…',31,(255,255,255,255))
cap2=bn('ফোনটা বাজলো—',36,(255,255,255,255))
title=bn('ফোনটা বাজলো… ওরই পকেটে!',27,(255,118,112,255))
tiny=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',16)
def outlined(im,cap,y):
    # Caption glyph alpha expands into a heavy black outline.
    x=(W-cap.width)//2; mask=cap.getchannel('A'); out=mask.filter(ImageFilter.MaxFilter(7))
    black=Image.new('RGBA',cap.size,(0,0,0,255)); black.putalpha(out)
    im.paste(black,(x,y),black); im.paste(cap,(x,y),cap)
def drawframe(i):
    t=i/24
    im=BG.copy().convert('RGBA'); d=ImageDraw.Draw(im)
    # subtle foreground light; figures occupy the room in the same fixed plate
    ink='#05090c'; rim='#568397'; trem=math.sin(i*2.2)*1.3
    # farhan left, slight breathing, reach/press gesture
    b=math.sin(t*3)*2
    def limb(points,width=15):
        d.line(points, fill=rim,width=width+4,joint='curve');d.line(points,fill=ink,width=width,joint='curve')
    limb([(145,548+b),(140,663),(110,729)],17);limb([(140,663),(186,726)],17)
    limb([(145,553+b),(111,588),(140+trem,618)],14)
    handx=240+min(t,1.8)*4; handy=603+math.sin(i*1.8)*1.2
    limb([(147,552+b),(191,576),(handx,handy)],14)
    # head with rim and hair spikes
    d.ellipse((95,427+b,195,527+b),fill=ink,outline=rim,width=3)
    d.polygon([(101,450+b),(96,421+b),(112,430+b),(119,410+b),(133,427+b),(149,410+b),(164,428+b),(181,421+b),(191,451+b)],fill=ink,outline=rim,width=2)
    blink=(i%79<3)
    for x in (121,165):
        if blink:d.line((x-9,477+b,x+9,477+b),fill='white',width=3)
        else:
            d.ellipse((x-11,467+b,x+11,486+b),fill='#f2f7f4');d.ellipse((x+3,472+b,x+8,481+b),fill='#09121a')
    d.arc((131,485+b,157,508+b),200,335,fill='#d1e5e4',width=2)
    # Rafi seated, longer side-swept hair, uneasy head and hands
    r=math.sin(t*4)*2
    limb([(363,548+r),(363,645),(414,653)],17);limb([(414,653),(424,735)],17)
    limb([(363,645),(328,704),(319,740)],17)
    limb([(362,554+r),(327,594),(313,617)],14)
    limb([(368,554+r),(400,598),(406,634)],14)
    d.ellipse((311,425+r,411,525+r),fill=ink,outline=rim,width=3)
    d.polygon([(312,454+r),(315,426+r),(332,412+r),(369,408+r),(400,420+r),(411,445+r),(395,441+r),(379,433+r),(359,437+r),(335,447+r)],fill=ink,outline=rim,width=2)
    for x in (337,382):
        if i%87<3:d.line((x-10,475+r,x+10,475+r),fill='white',width=3)
        else:
            d.ellipse((x-12,463+r,x+12,487+r),fill='#f3f8f6');d.ellipse((x-4,471+r,x+2,480+r),fill='#111a20')
    d.line((347,497+r,375,499+r),fill='#d1e5e4',width=2)
    d.ellipse((403,459+r,408,469+r),fill='#96d9df')
    # phone and green dial button, vibration near Rafi's pocket after call
    d.rounded_rectangle((240,584,294,667),8,fill='#080d10',outline='#a3b8b7',width=2)
    d.rounded_rectangle((245,590,289,660),3,fill='#182c32'); d.ellipse((258,634,279,655),fill='#4dc47b')
    d.line((handx,handy,259,640),fill=ink,width=9)
    if t>2.6:
        x=408+int(2*math.sin(i*3));d.line((x,635,x+15,641,x,647),fill='#d2edf0',width=2);d.line((x+7,629,x+23,640,x+7,653),fill='#83c4d1',width=2)
    if t<1.8:
        d.rounded_rectangle((22,50,518,158),10,fill=(4,11,16,210)); d.text((38,60),'PART 3 / FINALE',font=tiny,fill='#f47a70');outlined(im,title,81)
    outlined(im,cap1 if t<2.75 else cap2,817)
    return im.convert('RGB')
# Deterministic synthetic pulse and vibration; leave space for narration.
sr=44100; t=np.arange(sr*5)/sr
pulse=sum(np.exp(-((t-x)/.065)**2)*np.sin(2*np.pi*62*(t-x)) for x in (.35,.62,1.4,1.67,2.45,2.72,3.5,3.77,4.4,4.67))
vib=(t>2.65)*.3*np.sin(2*np.pi*90*t)*(0.5+0.5*np.sin(2*np.pi*13*t))
a=np.clip((pulse*.12+vib*.08)*32767,-32767,32767).astype('<i2')
with wave.open(str(P/'foley.wav'),'wb') as w:w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes(a.tobytes())
ff=imageio_ffmpeg.get_ffmpeg_exe(); out=P/'opening-test-1080x1920.mp4'
args=[ff,'-y','-f','rawvideo','-pix_fmt','rgb24','-s','540x960','-r','24','-i','-','-i',str(P/'narrator.mp3'),'-i',str(P/'foley.wav'),'-filter_complex','[1:a]volume=1[voice];[2:a]volume=0.65[fx];[voice][fx]amix=inputs=2:duration=longest,atrim=duration=5[a]','-map','0:v','-map','[a]','-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t','5','-movflags','+faststart',str(out)]
with open(P/'render.log','w') as log:
    proc=subprocess.Popen(args,stdin=subprocess.PIPE,stderr=log)
    for i in range(120):
        frame=drawframe(i)
        if i==12:frame.resize((1080,1920),Image.Resampling.LANCZOS).save(P/'preview.png')
        proc.stdin.write(frame.tobytes())
    proc.stdin.close(); assert proc.wait()==0
