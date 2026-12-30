"""8-second Arif acting approval test. Run from repo root via .venv-deo/bin/python deadly-puzzle/acting_test.py"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import subprocess, math
import imageio_ffmpeg
D=Path(__file__).parent; OUT=D/'build'; OUT.mkdir(exist_ok=True)
W,H,FPS=1080,1920,24; DUR=8.0; FF=imageio_ffmpeg.get_ffmpeg_exe()

def keyout(path):
    im=Image.open(D/path).convert('RGBA')
    if path=='arif-reach.png': im=im.crop((0,0,843,1040))  # match the test's chest-up framing while preserving the reaching hand
    px=im.load(); w,h=im.size
    # remove connected near-white backdrop only, preserving white eyes/teeth.
    from collections import deque
    seen=bytearray(w*h); q=deque()
    def white(x,y):
        r,g,b,a=px[x,y]; return r>185 and g>180 and b>170 and max(r,g,b)-min(r,g,b)<42
    for x in range(w):
        for y in (0,h-1):
            if white(x,y): q.append((x,y)); seen[y*w+x]=1
    for y in range(h):
        for x in (0,w-1):
            if white(x,y) and not seen[y*w+x]: q.append((x,y));seen[y*w+x]=1
    while q:
        x,y=q.popleft();r,g,b,a=px[x,y];px[x,y]=(r,g,b,0)
        for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0<=nx<w and 0<=ny<h and not seen[ny*w+nx] and white(nx,ny): seen[ny*w+nx]=1;q.append((nx,ny))
    box=im.getchannel('A').getbbox(); return im.crop(box)

poses={n:keyout(f'arif-{n}.png') for n in ('normal','blink','shocked','reach','mouth-open','mouth-round')}
# Source art maintains Arif's approved design. Scale all states to one consistent actor size.
actor_h=1120
poses={k:v.resize((round(v.width*actor_h/v.height),actor_h),Image.Resampling.LANCZOS) for k,v in poses.items()}
bg=Image.open(D/'bg-puzzle-console.png').convert('RGB').resize((W,H),Image.Resampling.LANCZOS).convert('RGBA')
font=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),48)
# A frame-specific cue: hold, shocked reaction, then focused delivery. Mouth poses change on manually timed Bangla word/syllable beats.
def render(t):
    # Still camera, only gentle hand-drawn-style breathing and a small head/body settle.
    frame=bg.copy(); wash=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(wash)
    if 1.0<t<2.25:
        a=int(20+12*math.sin((t-1)*math.pi*2)); d.rectangle((0,0,W,H),fill=(45,119,167,a))
    frame=Image.alpha_composite(frame,wash)
    speaking=t>=0.60
    if t<0.60:
        pose='blink' if 0.32<=t<0.42 else 'normal'
    elif t>=6.35:
        pose='shocked'  # expression lands on the final reveal word
    elif 1.55<=t<2.25:
        pose='reach'  # hand reaches on “নীল বোতামে হাত বাড়াতেই”
    else:
        # Hand-timed broad Bengali viseme beats against the actual supplied VO.
        # Available source art has open/round/closed mouth drawings, not a phoneme rig.
        rel=t-0.60
        spans=[(.00,.22,'mouth-open'),(.22,.36,'normal'),(.36,.58,'mouth-round'),(.58,.78,'normal'),(.78,1.02,'mouth-open'),(1.02,1.22,'normal'),(1.22,1.50,'mouth-open'),(1.50,1.76,'mouth-round'),(1.76,2.00,'normal'),(2.00,2.30,'mouth-open'),(2.30,2.55,'normal'),(2.55,2.82,'mouth-round'),(2.82,3.02,'normal'),(3.02,3.30,'mouth-open'),(3.30,3.55,'normal'),(3.55,3.86,'mouth-open'),(3.86,4.08,'normal'),(4.08,4.38,'mouth-round'),(4.38,4.60,'normal'),(4.60,4.94,'mouth-open'),(4.94,5.20,'normal'),(5.20,5.48,'mouth-open')]
        pose=next((k for a,b,k in spans if a<=rel<b),'normal')
    im=poses[pose]
    # centered actor, slight shoulder/breath movement; motion is deliberately subtle.
    x=(W-im.width)//2+int(2*math.sin(t*1.4)); y=280+int(3*math.sin(t*2.0))
    frame.alpha_composite(im,(x,y))
    d=ImageDraw.Draw(frame,'RGBA')
    if t<0.60:
        d.rounded_rectangle((150,130,930,280),radius=28,fill=(3,12,20,225),outline=(112,226,245,255),width=5)
        d.text((540,203),'শ্বাস… চোখের পলক',font=font,fill=(245,250,252,255),anchor='mm',stroke_width=2,stroke_fill=(0,0,0,255))
    elif t>=6.35:
        d.rounded_rectangle((150,130,930,280),radius=28,fill=(3,12,20,225),outline=(255,193,92,255),width=5)
        d.text((540,203),'ধাঁধার উত্তরটাই মিথ্যা!',font=font,fill=(255,223,148,255),anchor='mm',stroke_width=2,stroke_fill=(0,0,0,255))
    # Captions begin with the supplied narration; final reveal word is highlighted.
    if t>=0.60:
        d.rounded_rectangle((45,1620,1035,1860),radius=20,fill=(0,0,0,205),outline=(92,218,237,235),width=3)
        lines=('আরিফ নীল বোতামে হাত বাড়াতেই মেঝেতে','চোখ পড়ল—ধাঁধার উত্তরটাই')
        for j,line in enumerate(lines):
            d.text((540,1680+j*68),line,font=font,fill=(255,255,255,255),anchor='mm',stroke_width=4,stroke_fill=(7,10,16,255))
        d.text((540,1816),'মিথ্যা!',font=font,fill=(255,207,92,255),anchor='mm',stroke_width=4,stroke_fill=(7,10,16,255))
    return frame.convert('RGB')

silent=OUT/'arif-acting-test-silent.mp4'; out=OUT/'arif-acting-test.mp4'
p=subprocess.Popen([FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',str(silent)],stdin=subprocess.PIPE)
for i in range(round(DUR*FPS)):
    p.stdin.write(render(i/FPS).tobytes())
p.stdin.close();
if p.wait(): raise SystemExit('video encode failed')
# Use the actual twist narration, lightly accelerated to fit the test segment.
voice=D/'vo-04-twist.wav'
subprocess.run([FF,'-y','-loglevel','error','-i',str(silent),'-i',str(voice),'-filter_complex','[1:a]atempo=1.65,atrim=0:7.35,adelay=600|600,apad=whole_dur=8[a]','-map','0:v:0','-map','[a]','-t','8','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',str(out)],check=True)
subprocess.run([FF,'-v','error','-i',str(out),'-f','null','-'],check=True)
print(out)
