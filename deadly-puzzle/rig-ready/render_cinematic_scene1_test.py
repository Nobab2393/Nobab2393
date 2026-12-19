from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, math, os, subprocess, wave
import imageio_ffmpeg

HERE=os.path.dirname(os.path.abspath(__file__)); W,H,FPS=1080,1920,24; DUR=5.5; N=round(FPS*DUR)
ff=imageio_ffmpeg.get_ffmpeg_exe()
bg=Image.open(os.path.join(HERE,'cinematic-puzzle-room.png')).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
fontpath=os.path.join(HERE,'../../303-cinematic-part1-test/HindSiliguri-Regular.ttf')
font=ImageFont.truetype(fontpath,46)
font2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',54)
video=os.path.join(HERE,'scene1-hoodie-video-only.mp4'); out=os.path.join(HERE,'scene1-hoodie-test.mp4')
proc=subprocess.Popen([ff,'-y','-f','rawvideo','-vcodec','rawvideo','-s',f'{W}x{H}','-pix_fmt','rgb24','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','ultrafast','-crf','19','-pix_fmt','yuv420p',video],stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
BLUE=(22,139,255,255); BLUEHI=(130,218,255,255); INK=(5,12,24,255); SKIN=(178,112,77,255)

def stroke(d, pts, color, width):
    d.line(pts,fill=color,width=width,joint='curve')
    r=width//2
    for x,y in [pts[0],pts[-1]]: d.ellipse((x-r,y-r,x+r,y+r),fill=color)

def draw_frame(i):
    t=i/FPS
    # Slow film push-in (background only), consistent room artwork; restrained moving haze and dust.
    scale=1.0+0.012*t/DUR
    bw,bh=int(W*scale),int(H*scale)
    plate=bg.resize((bw,bh),Image.Resampling.LANCZOS).crop(((bw-W)//2,(bh-H)//2,(bw+W)//2,(bh+H)//2)).convert('RGBA')
    shade=Image.new('RGBA',(W,H),(2,9,20,42)); plate=Image.alpha_composite(plate,shade)
    d=ImageDraw.Draw(plate,'RGBA')
    # Digital timer from 00:60, scene test clock accelerates to cover hook beat.
    remain=max(0,60-int(t*6))
    d.rounded_rectangle((66,78,1014,226),radius=35,fill=(3,7,17,230),outline=(35,201,244,230),width=5)
    d.text((540,103),f'00:{remain:02d}',font=font2,fill=(255,35,83,255),anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
    # Background already carries atmospheric haze; add only restrained, dark dust flecks.
    for k in range(22):
        x=(k*173+int(t*19))%W; y=(k*271+int(13*math.sin(t*1.7+k)))%H
        d.ellipse((x,y,x+2,y+2),fill=(95,123,139,255))
    # Cinematic stickman, recognizable tousled hair, brown face and fixed electric-blue jacket.
    breath=4*math.sin(t*2.3); recoil=max(0,min(1,(t-1.12)/.55)); recoil=math.sin(recoil*math.pi/2)
    cx=540; hy=590+breath+recoil*16
    # Dark trousers with articulated hip, knee and ankle pivots; planted white shoes.
    for s in (-1,1):
        hip=(cx+s*48,1110+breath); knee=(cx+s*(54+3*math.sin(t*2)),1350); ankle=(cx+s*55,1565)
        stroke(d,[hip,knee,ankle],INK,52); stroke(d,[hip,knee,ankle],(39,47,61,255),32)
        for x,y in (hip,knee,ankle): d.ellipse((x-12,y-12,x+12,y+12),fill=BLUEHI,outline=INK,width=4)
        d.polygon([(ankle[0]-48,1555),(ankle[0]+32,1555),(ankle[0]+54,1593),(ankle[0]-60,1593)],fill=(245,244,238,255),outline=INK)
        d.line((ankle[0]-42,1585,ankle[0]+46,1585),fill=(142,149,157,255),width=5)
    # Fixed electric-blue hoodie with hood, hard-shadow planes, drawstrings and kangaroo pocket.
    d.ellipse((cx-69,669+breath,cx+69,790+breath),fill=(8,36,80,255),outline=INK,width=5)
    d.polygon([(cx-66,700+breath),(cx+66,700+breath),(cx+94,1120+breath),(cx-92,1120+breath)],fill=(8,19,37,255),outline=BLUEHI)
    d.polygon([(cx-58,710+breath),(cx-3,726+breath),(cx-15,1110+breath),(cx-89,1110+breath)],fill=BLUE)
    d.polygon([(cx+7,726+breath),(cx+60,710+breath),(cx+88,1110+breath),(cx+15,1110+breath)],fill=(12,77,160,255))
    stroke(d,[(cx,728+breath),(cx,1100+breath)],(6,25,50,255),6)
    d.line((cx-18,730+breath,cx-10,835+breath),fill=(182,220,255,255),width=4)
    d.line((cx+18,730+breath,cx+10,835+breath),fill=(182,220,255,255),width=4)
    d.rounded_rectangle((cx-42,930+breath,cx+42,1015+breath),radius=18,fill=(10,57,122,255),outline=(5,22,48,255),width=4)
    # Waist pivot line and central waist joint; paired hip joints are shown above.
    d.line((cx-75,1110+breath,cx+75,1110+breath),fill=INK,width=8)
    d.ellipse((cx-10,1100+breath,cx+10,1120+breath),fill=BLUEHI,outline=INK,width=4)
    # Arms with explicit shoulder / elbow / wrist pivots; neutral then protective recoil.
    for s in (-1,1):
        sh=(cx+s*63,740+breath)
        if recoil<.08:
            el=(cx+s*124,900+breath); wr=(cx+s*143,1055+breath)
        else:
            el=(cx+s*(155-20*recoil),880-22*recoil); wr=(cx+s*(120-13*recoil),750-40*recoil)
        stroke(d,[sh,el],INK,38); stroke(d,[sh,el],BLUE,24)
        stroke(d,[el,wr],INK,32); stroke(d,[el,wr],BLUE,20)
        for x,y in (sh,el,wr): d.ellipse((x-11,y-11,x+11,y+11),fill=BLUEHI,outline=INK,width=4)
        d.ellipse((wr[0]-19,wr[1]-17,wr[0]+20,wr[1]+20),fill=SKIN,outline=INK,width=3)
    # Neck and round head; fear response pulls the head back, hair silhouette remains fixed.
    d.rectangle((cx-23,660+breath,cx+23,726+breath),fill=SKIN)
    d.ellipse((cx-12,711+breath,cx+12,735+breath),fill=BLUEHI,outline=INK,width=4)
    d.ellipse((cx-77,hy-100,cx+77,hy+91),fill=SKIN,outline=INK,width=7)
    # ears
    d.ellipse((cx-91,hy-15,cx-65,hy+29),fill=SKIN,outline=INK,width=4); d.ellipse((cx+65,hy-15,cx+91,hy+29),fill=SKIN,outline=INK,width=4)
    # swept dark hair and sharp fringe, same shape throughout.
    d.pieslice((cx-87,hy-128,cx+89,hy+9),178,360,fill=(8,11,18,255),outline=INK,width=4)
    d.polygon([(cx-83,hy-58),(cx-77,hy-111),(cx-42,hy-136),(cx-12,hy-119),(cx+11,hy-147),(cx+40,hy-119),(cx+72,hy-127),(cx+86,hy-73),(cx+58,hy-89),(cx+34,hy-67),(cx+9,hy-95),(cx-16,hy-69),(cx-43,hy-92),(cx-63,hy-57)],fill=(8,11,18,255))
    # widening eyes and eyebrows; natural blink frames roughly every 2.5s.
    blink=(t%2.65)<0.10
    for ex in (cx-31,cx+31):
        ey=hy-13
        if blink: d.line((ex-14,ey,ex+14,ey),fill=INK,width=6)
        else:
            d.ellipse((ex-15,ey-12,ex+15,ey+13),fill=(255,245,230,255),outline=INK,width=3)
            d.ellipse((ex-4,ey-8,ex+5,ey+9),fill=(12,13,18,255))
        d.line((ex-16,ey-27,ex+13,ey-31),fill=INK,width=6)
    d.ellipse((cx-3,hy+13,cx+3,hy+19),fill=(85,48,39,255))
    # speech mouth shapes during VO; open fear mouth during shock.
    if t<1.12: d.line((cx-13,hy+47,cx+13,hy+47),fill=(73,31,28,255),width=4)
    elif t<1.75: d.ellipse((cx-12,hy+35,cx+12,hy+70),fill=(50,18,20,255))
    else:
        phase=int(t*8)%4
        if phase==0: d.line((cx-13,hy+48,cx+13,hy+48),fill=(58,24,24,255),width=5)
        elif phase==1: d.ellipse((cx-13,hy+40,cx+13,hy+62),fill=(54,19,20,255))
        elif phase==2: d.ellipse((cx-17,hy+39,cx+17,hy+66),fill=(54,19,20,255))
        else: d.ellipse((cx-10,hy+43,cx+10,hy+63),fill=(54,19,20,255))
    # synced Bangla subtitle, one line at a time.
    d.rounded_rectangle((55,1674,1025,1848),radius=26,fill=(1,5,15,224),outline=(27,177,218,200),width=4)
    caption='এই ঘরে কেউ ফেরেনি!' if t<2.45 else 'আরিফের হাতে মাত্র ষাট সেকেন্ড!'
    d.text((540,1721),caption,font=font,fill=(255,255,255,255),anchor='ma',stroke_width=3,stroke_fill=(0,0,0,255))
    # vignette
    arr=np.asarray(plate.convert('RGB')).astype(np.float32)
    yy,xx=np.ogrid[:H,:W]; rad=np.sqrt(((xx-W/2)/(W*.71))**2+((yy-H/2)/(H*.72))**2)
    arr*=np.clip(1-.36*np.maximum(0,rad-.43),.62,1)[:,:,None]
    return np.clip(arr,0,255).astype(np.uint8)

for i in range(N): proc.stdin.write(draw_frame(i).tobytes())
proc.stdin.close(); proc.wait()
# Subtle synthesized ticking + low bass pulse; narration remains dominant.
sr=24000; n=int(sr*DUR); tt=np.arange(n)/sr; sfx=np.zeros(n,dtype=np.float32)
sfx += .035*np.sin(2*np.pi*54*tt)*(0.5+0.5*np.sin(2*np.pi*.78*tt))
for sec in np.arange(.2,DUR,.5):
    j=int(sec*sr); ln=min(int(.075*sr),n-j)
    if ln>0:
        x=np.arange(ln)/sr; sfx[j:j+ln]+=.13*np.sin(2*np.pi*1100*x)*np.exp(-x*65)
# heartbeat thumps at 1.0s intervals beginning at 0.5s
for sec in np.arange(.45,DUR,1.0):
    j=int(sec*sr); ln=min(int(.22*sr),n-j)
    if ln>0:
        x=np.arange(ln)/sr; th=np.sin(2*np.pi*(48-20*x/.22)*x)*np.exp(-x*18)
        sfx[j:j+ln]+=.18*th
sfx=np.clip(sfx,-.5,.5)
with wave.open(os.path.join(HERE,'scene1-test-sfx.wav'),'wb') as wf:
    wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(sr); wf.writeframes((sfx*32767).astype('<i2').tobytes())
subprocess.run([ff,'-y','-i',video,'-i',os.path.join(HERE,'scene1-hoodie-vo.wav'),'-i',os.path.join(HERE,'scene1-test-sfx.wav'),'-t',str(DUR),'-filter_complex','[1:a]volume=1.0[v];[2:a]volume=0.55[s];[v][s]amix=inputs=2:duration=first:weights=1 0.45[a]','-map','0:v:0','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
os.remove(video)
print(out)
