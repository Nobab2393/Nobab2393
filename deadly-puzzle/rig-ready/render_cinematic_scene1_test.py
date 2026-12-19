from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, math, os, subprocess, wave
import imageio_ffmpeg

HERE=os.path.dirname(os.path.abspath(__file__)); W,H,FPS=1080,1920,24; DUR=5.5; N=round(FPS*DUR)
ff=imageio_ffmpeg.get_ffmpeg_exe()
bg=Image.open(os.path.join(HERE,'dhaka-puzzle-room-bg.png')).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
fontpath=os.path.join(HERE,'../../303-cinematic-part1-test/HindSiliguri-Regular.ttf')
font=ImageFont.truetype(fontpath,46)
font2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',54)
video=os.path.join(HERE,'scene1-dhaka-video-only.mp4'); out=os.path.join(HERE,'scene1-dhaka-hoodie-test.mp4')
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
    # Animated room layer: rotating fan, monsoon window, clock, flickering phone/lamp,
    # TV static, a moving door gap, curtain sway, drip/ripple and moving actor shadow.
    env=Image.new('RGBA',(W,H),(0,0,0,0)); e=ImageDraw.Draw(env,'RGBA')
    # Fan rotor (centered over the painted fan; blades rotate at thriller pace).
    fx,fy=526,206; ang=t*5.2
    for k in range(3):
        a=ang+k*2*math.pi/3; ux,uy=math.cos(a),math.sin(a); px,py=-uy,ux
        points=[(fx+ux*22+px*11,fy+uy*22+py*11),(fx+ux*82+px*27,fy+uy*82+py*27),(fx+ux*164+px*18,fy+uy*164+py*18),(fx+ux*164-px*18,fy+uy*164-py*18),(fx+ux*82-px*27,fy+uy*82-py*27),(fx+ux*22-px*11,fy+uy*22-py*11)]
        e.polygon(points,fill=(46,43,39,190),outline=(136,142,144,175))
    e.ellipse((fx-25,fy-25,fx+25,fy+25),fill=(42,39,35,230),outline=(170,180,187,170),width=3)
    # Monsoon rain moving down the window pane; curtain fabric lines sway subtly.
    for k in range(40):
        x=24+(k*83+int(t*105))%386; y=382+(k*131+int(t*250))%520
        e.line((x,y,x-3,y+25+(k%3)*5),fill=(156,217,242,125),width=2)
    for k in range(7):
        x=36+k*16+int(5*math.sin(t*2.2+k*.4)); e.line((x,398,x+2*math.sin(t*2.2),900),fill=(145,163,173,80),width=3)
    # Moonlight shifts gently across the wet pane; wall switch pulses with the load-shed flicker.
    e.ellipse((167,551,229,613),fill=(2,12,23,220))
    mx=198+8*math.sin(t*.42); my=582+4*math.sin(t*.31)
    e.ellipse((mx-24,my-24,mx+24,my+24),fill=(107,190,231,38))
    e.ellipse((mx-15,my-15,mx+15,my+15),fill=(220,239,244,205))
    e.rounded_rectangle((1014,610,1052,680),radius=7,fill=(20,24,29,225),outline=(116,130,139,180),width=2)
    switch=int(60+175*(.5+.5*math.sin(t*12)))
    e.ellipse((1024,626,1042,644),fill=(255,182,66,switch))
    # Animated clock hands, warm lamp flicker, phone screen pulse.
    cx,cy=986,425
    e.line((cx,cy,cx+30*math.cos(t*.08),cy+30*math.sin(t*.08)),fill=(226,218,188,230),width=5)
    a=t*.012; e.line((cx,cy,cx+42*math.cos(a),cy+42*math.sin(a)),fill=(212,201,169,220),width=3)
    flicker=.45+.55*(.5+.5*math.sin(t*17)+.18*math.sin(t*31))
    e.ellipse((13,998,186,1210),fill=(255,177,70,int(18+26*flicker)))
    phone_a=int(145+70*(.5+.5*math.sin(t*8)))
    e.rounded_rectangle((174,985,226,1068),radius=8,fill=(2,8,16,240),outline=(90,142,170,220),width=3)
    e.rectangle((181,994,219,1054),fill=(25,163,221,phone_a))
    # TV static flickers inside the old screen.
    e.rectangle((4,1144,120,1265),fill=(5,8,12,225))
    for k in range(85):
        x=7+(k*29+int(t*93))%108; y=1147+(k*47+int(t*137))%114
        shade=100+(k*19+int(t*57))%145; e.point((x,y),fill=(shade,shade,shade,210))
    # Door opens a crack, then eases shut; moving gap shadow stays at the right edge.
    gap=int(3+23*(.5+.5*math.sin(t*1.3)))
    e.polygon([(958,514),(958+gap,530),(958+gap,1008),(958,1020)],fill=(1,3,7,170))
    e.ellipse((1002,740,1013,751),fill=(193,153,91,220))
    # One water drip falls and makes a small floor ripple.
    drip_y=1050+int((t*210)%500)
    e.ellipse((854,drip_y,861,drip_y+17),fill=(122,205,224,200))
    ripple=4+int((t*12)%34); e.ellipse((824-ripple,1583-ripple//3,824+ripple,1583+ripple//3),outline=(110,193,215,130),width=2)
    # Soft moving shadow anchors the character to the floor.
    shadow=Image.new('RGBA',(W,H),(0,0,0,0)); sd=ImageDraw.Draw(shadow)
    sway_shadow=int(4*math.sin(t*2.3)); sd.ellipse((420+sway_shadow,1578,660+sway_shadow,1622),fill=(0,0,0,115))
    shadow=shadow.filter(ImageFilter.GaussianBlur(15))
    plate=Image.alpha_composite(plate,shadow); plate=Image.alpha_composite(plate,env); d=ImageDraw.Draw(plate,'RGBA')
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
