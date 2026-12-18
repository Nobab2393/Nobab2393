"""DEO-style cel-shaded Bengali short renderer — adapted for The Deadly Puzzle, Part 1.
Usage: python film_template.py qa | render | thumb
Deterministic Pillow/NumPy/FFmpeg, 1080x1920, 24 fps, 45 seconds.
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, math, os, sys, wave, subprocess
from pathlib import Path
import imageio_ffmpeg
from bntext import draw as draw_bn, width as bn_width
import re

D=Path(__file__).parent; BUILD=D/'build'; BUILD.mkdir(exist_ok=True)
W,H,FPS,SR,DUR=1080,1920,24,48000,45.0
NFR=int(DUR*FPS); INK=(12,12,18); CYAN=(124,230,255); GOLD=(255,200,100); RED=(200,40,52)
BG=(35,43,51); METAL=(50,60,70); FONT=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),48)
SMALL=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),30)
TITLE=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),60)

STORY=dict(slug='deadly-puzzle-deo',title='দ্য ডেডলি পাজল · পার্ট ১',hud=('TIME LEFT',60,0),
 vo_files=[D/'vo-01-hook.wav',D/'vo-02-setup.wav',D/'vo-03-puzzle.wav',D/'vo-04-twist.wav',D/'vo-05-cta.wav'],
 captions=[
  ('এই বন্ধ ঘরে ঢোকার পর গত একশো বছরে একজনও জীবিত বেরোয়নি! সময় মাত্র ষাট সেকেন্ড!','ষাট'),
  ('চারদিকে ইস্পাতের দেয়াল। মাঝখানে কাঁচের বাক্স। ভুল বোতাম চাপলেই ছাই—ঠিকটি খুলবে মুক্তির দরজা!','মুক্তির'),
  ('মুখ নেই, তবু সত্য বলে; ভাঙলে দ্বিগুণ হয়—সে কে? ঘরে ছড়াচ্ছে বিষাক্ত গ্যাস! লাল আগুন, নীল পানি—কালোয় ভাঙা আয়না।','সত্য'),
  ('আরিফ নীল বোতামে হাত বাড়াতেই মেঝেতে চোখ পড়ল—ধাঁধার উত্তরটাই মিথ্যা!','মিথ্যা'),
  ('উত্তর জানতে কমেন্টে লিখুন—পার্ট টু! আপনার ধারণা কী—লাল, নীল, নাকি কালো? পরের পর্ব শিগগিরই আসছে—চ্যানেলটি সাবস্ক্রাইব করুন!','কালো')])

# ---------- deterministic audio timeline from supplied five narration clips ----------
FF=imageio_ffmpeg.get_ffmpeg_exe(); TEMPO=1.55; GAP=.18

def voice_timeline():
 segs=[]; at=0.0
 for i,p in enumerate(STORY['vo_files']):
  tmp=BUILD/f'_vo{i}.wav'
  subprocess.run([FF,'-y','-loglevel','error','-i',str(p),'-filter:a',f'atempo={TEMPO},aresample={SR}','-ac','1','-ar',str(SR),'-c:a','pcm_s16le',str(tmp)],check=True)
  with wave.open(str(tmp),'rb') as r:
   a=np.frombuffer(r.readframes(r.getnframes()),dtype='<i2').astype(np.float32)/32768.0
  segs.append((at,a));at+=len(a)/SR+GAP
 return segs,at-GAP
VO_SEGMENTS,VO_END=voice_timeline()
SCENES=[]
for i,(st,a) in enumerate(VO_SEGMENTS): SCENES.append((st,st+len(a)/SR))

# ---------- vector cel rig: rounded joint capsules, hard shadow, face controls ----------
def clamp(x,a=0.,b=1.):return min(b,max(a,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def capsule(draw,p0,p1,width,fill,outline=INK,ow=8,shadow=True):
 x0,y0=p0;x1,y1=p1;dx=x1-x0;dy=y1-y0;L=math.hypot(dx,dy) or 1
 nx,ny=-dy/L,dx/L;r=width/2
 poly=[(x0+nx*r,y0+ny*r),(x1+nx*r,y1+ny*r),(x1-nx*r,y1-ny*r),(x0-nx*r,y0-ny*r)]
 if shadow:
  sp=[(int(x+7),int(y+9)) for x,y in poly];draw.polygon(sp,fill=(11,13,18),outline=INK,width=ow)
  draw.ellipse((int(x0-r+7),int(y0-r+9),int(x0+r+7),int(y0+r+9)),fill=(11,13,18))
  draw.ellipse((int(x1-r+7),int(y1-r+9),int(x1+r+7),int(y1+r+9)),fill=(11,13,18))
 draw.polygon([(int(x),int(y)) for x,y in poly],fill=fill,outline=outline,width=ow)
 draw.ellipse((int(x0-r),int(y0-r),int(x0+r),int(y0+r)),fill=fill,outline=outline,width=ow)
 draw.ellipse((int(x1-r),int(y1-r),int(x1+r),int(y1+r)),fill=fill,outline=outline,width=ow)
def bone(p,l,deg,sgn=1):
 # angle from down axis, + is outward for the screen-right side
 a=math.radians(deg);return (p[0]+sgn*math.sin(a)*l,p[1]+math.cos(a)*l)
def blink(t):
 phase=t%3.2
 for b in (0.3,1.9):
  q=abs(phase-b)
  if q<.075:return .12
  if q<.12:return .12+(q-.075)/.045*.88
 return 1.0

def mouth_energy(t):
 # voiced envelope sampled from the actual placed VO tracks; useful for syllabic mouth timing, not phoneme alignment.
 ix=int(t*SR);win=int(.055*SR);vals=[]
 for st,a in VO_SEGMENTS:
  j=ix-int(st*SR)
  if 0<=j<len(a):vals.append(a[max(0,j-win//2):min(len(a),j+win//2)])
 if not vals:return 0.
 q=np.concatenate(vals) if len(vals)>1 else vals[0]
 return float(np.sqrt(np.mean(q*q)+1e-9)) if len(q) else 0.

def actor(im,t,scene):
 # Original Arif palette: black jacket, deep teal shirt, warm skin, black hair.
 scale=1.0;x=260;ground=1515; head_r=100*scale; neck=28*scale; torso_h=245*scale; hip_w=92*scale
 sh_y=ground-2*118*scale-torso_h-neck-2*head_r
 breath=2.0*math.sin(t*2.1);sh_y-=breath;hip_y=sh_y+torso_h
 d=ImageDraw.Draw(im)
 # scene-specific joint poses
 if scene==0: armL=(15,8);armR=(-12,6);turn=-.12;brow=-.65
 elif scene==1: armL=(10,8);armR=(18,-8);turn=.05;brow=-.35
 elif scene==2: armL=(-12,15);armR=(5,18);turn=.20;brow=-.55
 elif scene==3: armL=(8,8);armR=(35,-10);turn=.28;brow=-.85
 else: armL=(25,-18);armR=(-24,-14);turn=-.18;brow=-.9
 # animated reach on twist (q4): ease arm into blue button, briefly hold, retreat.
 if scene==3:
  u=ease((t-SCENES[3][0]-.35)/1.05)*(1-ease((t-SCENES[3][0]-4.8)/.75))
  armR=(armR[0]+22*u,armR[1]-8*u)
 # idle arcs
 armL=(armL[0]+3*math.sin(t*1.55),armL[1]+2*math.sin(t*1.9))
 armR=(armR[0]+2*math.sin(t*1.35),armR[1]+2*math.sin(t*1.75))
 # legs with alternating knee swing
 hxL=x-hip_w*.32;hxR=x+hip_w*.32
 step=math.sin(t*2.4)*3.0
 for side,hx,ang in [(-1,hxL,step),(1,hxR,-step)]:
  hip=(hx,hip_y);knee=(hx+side*math.sin(math.radians(ang))*150*scale,hip_y+150*scale)
  ankle=(knee[0]+side*math.sin(math.radians(-ang*.55))*142*scale,ground-42*scale)
  capsule(d,hip,knee,54*scale,(36,40,48),ow=8,shadow=True);capsule(d,knee,ankle,46*scale,(31,35,43),ow=7)
  # sneaker
  fx=ankle[0]+22*scale;fy=ground-20*scale
  shoe=[(int(ankle[0]-24*scale),int(fy-24*scale)),(int(fx+26*scale),int(fy-18*scale)),(int(fx+58*scale),int(fy+7*scale)),(int(fx+51*scale),int(fy+21*scale)),(int(ankle[0]-38*scale),int(fy+18*scale))]
  d.polygon([(a+5,b+7) for a,b in shoe],fill=(10,12,17),outline=INK,width=7);d.polygon(shoe,fill=(25,28,36),outline=INK,width=7)
  d.line((shoe[0],shoe[-1]),fill=(180,177,170),width=5)
 # arms back layer
 shoulders={-1:(x-hip_w*.77,sh_y+38*scale),1:(x+hip_w*.77,sh_y+38*scale)}
 for side,angles in [(-1,armL),(1,armR)]:
  a0,a1=angles;S=shoulders[side];E=bone(S,105*scale,a0,side);W=bone(E,86*scale,a0+a1,side)
  capsule(d,S,E,41*scale,(38,43,50),ow=7);capsule(d,E,W,34*scale,(38,43,50),ow=7,shadow=False)
  # hands, palm + fingers, hand follows forearm angle
  d.ellipse((int(W[0]-17*scale),int(W[1]-22*scale),int(W[0]+17*scale),int(W[1]+22*scale)),fill=(220,164,126),outline=INK,width=5)
  palm_angle=math.atan2(W[1]-E[1],W[0]-E[0])
  for fi in (-1,0,1):
   aa=palm_angle+math.pi/2+fi*.34;tip=(W[0]+math.cos(aa)*27*scale,W[1]+math.sin(aa)*27*scale)
   capsule(d,W,tip,7*scale,(220,164,126),ow=3,shadow=False)
 # torso jacket over shoulder seams
 body=[(x-hip_w*.78,sh_y),(x-hip_w*.54,sh_y-14*scale),(x+hip_w*.54,sh_y-14*scale),(x+hip_w*.78,sh_y),(x+hip_w*.60,hip_y),(x-hip_w*.60,hip_y)]
 d.polygon([(int(a+7),int(b+9)) for a,b in body],fill=(12,14,18),outline=INK,width=9)
 d.polygon([(int(a),int(b)) for a,b in body],fill=(38,42,49),outline=INK,width=9)
 # teal shirt insert, cel-shadow plane
 shirt=[(x-28*scale,sh_y+18*scale),(x+28*scale,sh_y+18*scale),(x+47*scale,hip_y-10*scale),(x-45*scale,hip_y-10*scale)]
 d.polygon([(int(a+5),int(b+7)) for a,b in shirt],fill=(12,31,35));d.polygon([(int(a),int(b)) for a,b in shirt],fill=(21,70,79),outline=INK,width=4)
 d.polygon([(int(x-5*scale),int(sh_y+24*scale)),(int(x+12*scale),int(sh_y+24*scale)),(int(x+26*scale),int(hip_y-20*scale)),(int(x-17*scale),int(hip_y-30*scale))],fill=(16,52,61))
 # jacket lapels and seam
 d.line([(x-hip_w*.56,sh_y+14*scale),(x-16*scale,sh_y+74*scale),(x-38*scale,hip_y-12*scale)],fill=(11,14,19),width=9)
 d.line([(x+hip_w*.56,sh_y+14*scale),(x+16*scale,sh_y+74*scale),(x+38*scale,hip_y-12*scale)],fill=(15,17,22),width=9)
 d.line([(x+42*scale,sh_y+80*scale),(x+42*scale,hip_y-30*scale)],fill=(79,83,90),width=4)
 # neck
 d.polygon([(x-27*scale,sh_y-15*scale),(x+27*scale,sh_y-15*scale),(x+20*scale,sh_y+43*scale),(x,sh_y+57*scale),(x-20*scale,sh_y+43*scale)],fill=(190,132,98),outline=INK,width=6)
 # head and face on own layer for tiny tilt/turn
 hy=sh_y-neck-head_r+12*scale; hx=x+turn*18*scale
 face=Image.new('RGBA',(int(2.7*head_r),int(3.0*head_r)),(0,0,0,0));fd=ImageDraw.Draw(face);cx=face.width//2;cy=int(head_r*1.28)
 # ears, face silhouette, hard shadow
 fd.ellipse((cx-head_r*.94,cy-head_r*.92,cx+head_r*.94,cy+head_r*.98),fill=(182,119,82),outline=INK,width=8)
 fd.ellipse((cx-head_r*.78,cy-head_r*.83,cx+head_r*.78,cy+head_r*.88),fill=(225,171,130),outline=INK,width=7)
 fd.polygon([(cx-head_r*.68,cy+head_r*.34),(cx,cy+head_r*.89),(cx+head_r*.68,cy+head_r*.34),(cx+head_r*.47,cy+head_r*.70),(cx-head_r*.42,cy+head_r*.70)],fill=(187,127,93))
 eye_y=cy-head_r*.14;open_k=blink(t)
 for sgn in (-1,1):
  ex=cx+sgn*head_r*.35
  ew=29*scale;eh=max(4,22*scale*open_k)
  fd.ellipse((int(ex-ew),int(eye_y-eh),int(ex+ew),int(eye_y+eh)),fill=(250,248,242),outline=INK,width=5)
  if open_k>.25:fd.ellipse((int(ex-8*scale),int(eye_y-10*scale),int(ex+8*scale),int(eye_y+10*scale)),fill=(35,29,24))
  by=eye_y-31*scale+brow*6*scale
  fd.line((int(ex-30*scale),int(by+sgn*5*scale),int(ex+30*scale),int(by-sgn*5*scale)),fill=(18,18,20),width=9)
 fd.line((cx,cy+head_r*.02,cx-5*scale,cy+head_r*.30,cx+7*scale,cy+head_r*.34),fill=(134,86,64),width=4)
 energy=mouth_energy(t); mouth_open=clamp((energy-.012)*30)
 if mouth_open>.12:
  shp='AA' if int(t*8)%3!=1 else 'OO';mw=(18 if shp=='OO' else 27)*scale;mh=(10+22*mouth_open)*scale
  fd.ellipse((int(cx-mw),int(cy+head_r*.54-mh*.35),int(cx+mw),int(cy+head_r*.54+mh)),fill=(54,24,30),outline=INK,width=5)
  if mouth_open>.5:fd.ellipse((int(cx-mw*.5),int(cy+head_r*.54+mh*.36),int(cx+mw*.5),int(cy+head_r*.54+mh*.85)),fill=(197,89,98))
 else:fd.line((cx-23*scale,cy+head_r*.56,cx+23*scale,cy+head_r*.56),fill=(72,37,35),width=5)
 # black hair cap with spikes
 hair=[(cx-head_r*.92,cy-head_r*.20),(cx-head_r*1.05,cy-head_r*.70),(cx-head_r*.78,cy-head_r*1.05),(cx-head_r*.50,cy-head_r*1.30),(cx-head_r*.36,cy-head_r*1.17),(cx-head_r*.04,cy-head_r*1.37),(cx+head_r*.14,cy-head_r*1.18),(cx+head_r*.50,cy-head_r*1.30),(cx+head_r*.61,cy-head_r*1.06),(cx+head_r*.98,cy-head_r*.86),(cx+head_r*.92,cy-head_r*.22),(cx+head_r*.62,cy-head_r*.42),(cx+head_r*.25,cy-head_r*.57),(cx-head_r*.22,cy-head_r*.48)]
 fd.polygon([(int(a+5),int(b+7)) for a,b in hair],fill=(8,9,13));fd.polygon([(int(a),int(b)) for a,b in hair],fill=(20,20,24),outline=INK,width=7)
 fd.line((cx-head_r*.52,cy-head_r*.94,cx+head_r*.30,cy-head_r*1.12),fill=(47,47,52),width=5)
 # sway/tilt only head layer, preserving body rig
 rot=1.8*math.sin(t*1.3)+(-3 if scene==3 else 0)
 face=face.rotate(rot,resample=Image.Resampling.BICUBIC,expand=True)
 im.alpha_composite(face,(int(hx-face.width/2),int(hy-face.height/2)))
 return im

# ---------- background set, props, camera, HUD ----------
def background(t):
 im=Image.new('RGB',(W,H),(19,27,35));d=ImageDraw.Draw(im)
 # steel panels / depth layers
 for y in range(0,1320,220):
  col=(30+int(2*math.sin(t*.7+y)),39,48);d.rectangle((0,y,W,y+216),fill=col,outline=(10,17,24),width=10)
  for x in range(40,W,250):
   d.line((x,y+8,x,y+208),fill=(16,24,31),width=6);d.ellipse((x+12,y+22,x+27,y+37),fill=(82,104,114),outline=INK,width=3)
 d.polygon([(0,0),(1080,0),(920,170),(160,170)],fill=(10,19,27),outline=INK);d.ellipse((380,45,700,165),fill=(56,205,230),outline=INK,width=10)
 # side window slots, cyan rim
 for x in (56,900):
  d.polygon([(x,220),(x+90,220),(x+90,1150),(x,1080)],fill=(8,17,25),outline=INK)
  d.polygon([(x+18,260),(x+70,260),(x+70,1050),(x+18,990)],fill=(24,126,157),outline=(25,66,81),width=6)
 # transparent box and rear plinth
 d.rounded_rectangle((318,535,762,1126),radius=18,fill=(17,60,74),outline=(6,12,18),width=18)
 d.rectangle((346,566,734,1087),fill=(18,63,76),outline=(111,222,235),width=10)
 d.line((373,592,373,1060),fill=(188,248,255),width=5);d.line((708,592,708,1060),fill=(100,222,244),width=5)
 d.polygon([(356,1087),(724,1087),(778,1160),(300,1160)],fill=(35,55,67),outline=INK);d.line((364,1102,717,1102),fill=(72,222,242),width=7)
 # console foreground
 d.polygon([(60,1250),(1020,1250),(950,1668),(130,1668)],fill=(37,48,57),outline=INK);d.line((80,1270,1000,1270),fill=(104,222,238),width=8)
 for i,(cx,label,col) in enumerate(((270,'FIRE',(200,40,52)),(540,'WATER',(32,116,220)),(810,'MIRROR',(14,16,23)))):
  pulse=.6+.4*(.5+.5*math.sin(t*3+i))
  if (i==0 and t<7) or (i==1 and 28<t<34) or (i==2 and t>35):
   glow=Image.new('RGBA',(W,H),(0,0,0,0));ImageDraw.Draw(glow).ellipse((cx-100,1325,cx+100,1525),fill=col+(int(70*pulse),));im=Image.alpha_composite(im.convert('RGBA'),glow.filter(ImageFilter.GaussianBlur(36))).convert('RGB');d=ImageDraw.Draw(im)
  d.ellipse((cx-84,1345,cx+84,1515),fill=(12,15,21),outline=(118,141,153),width=9)
  d.ellipse((cx-64,1365,cx+64,1495),fill=col,outline=INK,width=7)
  d.ellipse((cx-48,1379,cx+48,1487),fill=tuple(int(v*.78) for v in col))
  if i==0:
   d.polygon([(cx,1390),(cx-20,1430),(cx-8,1428),(cx-33,1471),(cx+4,1450),(cx+23,1474),(cx+18,1436),(cx+37,1442)],fill=(255,181,70),outline=INK)
  elif i==1:
   d.polygon([(cx,1390),(cx-27,1430),(cx-23,1457),(cx,1478),(cx+23,1457),(cx+27,1430)],fill=(139,229,255),outline=INK)
  else:
   for a in range(0,360,60):
    r=52;ex=cx+int(math.cos(math.radians(a))*r);ey=1432+int(math.sin(math.radians(a))*r);d.line((cx,1432,ex,ey),fill=(165,210,220),width=3)
  d.text((cx,1532),label,font=SMALL,fill=(232,242,244),anchor='mt',stroke_width=2,stroke_fill=INK)
 # floor tiles
 d.polygon([(0,1668),(1080,1668),(1080,1920),(0,1920)],fill=(24,32,39),outline=INK)
 for y in (1730,1810,1890):d.line((0,y,1080,y),fill=(9,17,23),width=5)
 for x in (100,330,540,750,980):d.line((540,1668,x,1920),fill=(9,17,23),width=5)
 return im.convert('RGBA')

def draw_hud(im,t):
 d=ImageDraw.Draw(im,'RGBA'); timer=max(0,60-int(t*60/43.0))
 d.rounded_rectangle((754,185,1032,315),radius=18,fill=(4,11,18,230),outline=CYAN+(230,),width=5)
 d.text((780,202),'TIME LEFT',font=SMALL,fill=(177,212,223),stroke_width=1,stroke_fill=INK)
 d.text((782,239),f'00:{timer:02d}',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',50),fill=RED if timer<10 else (255,209,98),stroke_width=2,stroke_fill=INK)
 d.rounded_rectangle((64,176,270,240),radius=16,fill=RED,outline=INK,width=4);d.text((88,187),'PART 1',font=SMALL,fill=(255,248,240),stroke_width=1,stroke_fill=INK)
 return im

def add_caption(im,t):
 return im

def vignette(im,k=.42):
 m=Image.new('L',(W,H),0);ImageDraw.Draw(m).ellipse((-210,-150,W+210,H+150),fill=255);m=m.filter(ImageFilter.GaussianBlur(180));m=m.point(lambda v:int((255-v)*k))
 black=Image.new('RGB',(W,H),(4,5,8));return Image.composite(black,im.convert('RGB'),m).convert('RGBA')

def ass_time(seconds):
    cs=int(round((seconds-int(seconds))*100));sec=int(seconds);return f'{sec//3600}:{(sec%3600)//60:02d}:{sec%60:02d}.{cs:02d}'

def wrap_ass(text,max_chars=26):
    words=text.split();lines=[];cur=''
    for word in words:
        candidate=(cur+' '+word).strip()
        if len(candidate)>max_chars and cur:lines.append(cur);cur=word
        else:cur=candidate
    if cur:lines.append(cur)
    return r'\N'.join(lines[:6])

def write_ass(path=None):
    path=Path(path or D/'film-template.ass')
    gold='&H0064C8FF&';white='&H00FFFFFF&';cyan='&H00FFE67C&'
    lines=['[Script Info]','Title: DEO Style Kit — Deadly Puzzle Part 1','ScriptType: v4.00+','PlayResX: 1080','PlayResY: 1920','WrapStyle: 2','[V4+ Styles]','Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',f'Style: Sub,Hind Siliguri,48,{white},&H0000FFFF,&H00040A10,&H00000000,-1,0,0,0,100,100,0,0,1,4,1,2,64,64,110,1',f'Style: Head,Hind Siliguri,60,{gold},&H0000FFFF,&H00040A10,&H00000000,-1,0,0,0,100,100,0,0,1,5,2,8,60,60,55,1',f'Style: Card,Hind Siliguri,46,{white},&H0000FFFF,&H00040A10,&H00000000,-1,0,0,0,100,100,0,0,1,4,1,5,60,60,0,1',f'Style: UI,Hind Siliguri,30,{cyan},&H0000FFFF,&H00040A10,&H00000000,-1,0,0,0,100,100,0,0,1,3,1,8,40,40,150,1','[Events]','Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
    def event(a,b,style,text,layer=2):
        lines.append(f'Dialogue: {layer},{ass_time(a)},{ass_time(b)},{style},,0,0,0,,{text}')
    event(0,1.3,'Head',r'{\pos(540,300)}'+STORY['title'])
    event(42.9,45,'Head',r'{\pos(540,300)\fad(1700,0)}'+STORY['title'])
    for i,(a,b) in enumerate(SCENES):
        cap,highlight=STORY['captions'][i]
        start=max(a+.62 if i==0 else a+.10,0);end=min(b-.12,42.82)
        if end<=start:continue
        escaped=wrap_ass(cap)
        if highlight and highlight in escaped:
            escaped=escaped.replace(highlight,'{\c'+gold+'}'+highlight+'{\c'+white+'}',1)
        event(start,end,'Sub',r'{\pos(540,1860)\fad(100,120)}'+escaped)
    a,b=SCENES[2];event(a+.7,b-.3,'UI',r'{\pos(540,390)}PUZZLE 01 / 03')
    event(a+.75,b-.3,'Card',r'{\pos(540,455)}মুখ নেই, তবু সত্য বলে; ভাঙলে দ্বিগুণ হয়—সে কে?')
    a,b=SCENES[3];event(a+.5,min(b,36.8),'UI',r'{\pos(540,390)}CLUE FOUND')
    event(a+.55,min(b,36.8),'Card',r'{\pos(540,455)}ধাঁধার উত্তরটাই মিথ্যা!')
    a,b=SCENES[4];event(a+5.0,42.82,'Card',r'{\pos(540,430)}আপনি কোন বোতাম বেছে নেবেন?')
    path.write_text('\n'.join(lines)+'\n',encoding='utf-8');return path

ASS=write_ass()

def raw_frame(t):
    scene=next((i for i,(a,b) in enumerate(SCENES) if a<=t<b),4)
    im=background(t)
    d=ImageDraw.Draw(im,'RGBA')
    # Empty vector panels are reserved for libass-shaped Bangla/English text overlays.
    if scene==2:d.rounded_rectangle((190,390,890,555),radius=20,fill=(3,12,18,225),outline=CYAN+(240,),width=5)
    if scene==3:d.rounded_rectangle((190,390,890,540),radius=20,fill=(3,12,18,225),outline=GOLD+(240,),width=5)
    if scene==4 and t>SCENES[4][0]+6.0:d.rounded_rectangle((190,410,890,540),radius=20,fill=(3,12,18,230),outline=RED+(240,),width=5)
    if t<1.3:d.rounded_rectangle((330,375,750,475),radius=20,fill=(3,10,18,225),outline=GOLD+(230,),width=4)
    actor(im,t,scene)
    im=draw_hud(im,t)
    z=1.02+.08*clamp(t/DUR);cw=int(W/z);ch=int(H/z);cx=W//2+int(7*math.sin(t*.37));cy=H//2+int(5*math.sin(t*.51));x0=max(0,min(W-cw,cx-cw//2));y0=max(0,min(H-ch,cy-ch//2))
    im=im.crop((x0,y0,x0+cw,y0+ch)).resize((W,H),Image.Resampling.LANCZOS)
    if 28<t<36:
        wash=Image.new('RGBA',(W,H),(200,25,28,int(18+12*math.sin(t*5))));im=Image.alpha_composite(im.convert('RGBA'),wash)
    return vignette(im,.42).convert('RGB')

_FIRST=None
def frame(t):
 global _FIRST
 if _FIRST is None:_FIRST=raw_frame(0.0)
 if t>=DUR-1/FPS-1e-7:return _FIRST.copy()
 if t<42.9:return raw_frame(t)
 # Return to the exact hook composition during the final seconds for a seamless loop.
 q=clamp((t-42.9)/(DUR-42.9));end=raw_frame(t);return Image.blend(end,_FIRST,q)

def make_thumb():
    im=raw_frame(9.0).convert('RGBA');d=ImageDraw.Draw(im,'RGBA')
    d.rectangle((0,1420,W,H),fill=(3,5,9,235))
    d.rounded_rectangle((814,80,1025,158),radius=18,fill=RED,outline=INK,width=5)
    d.text((840,96),'PART 1',font=SMALL,fill=(255,247,241),stroke_width=2,stroke_fill=INK)
    base=BUILD/'_thumb-base.png';im.convert('RGB').save(base)
    ass=D/'thumbnail.ass';gold='&H0064C8FF&';white='&H00FFFFFF&'
    txt=['[Script Info]','Title: DEO Deadly Puzzle Thumbnail','ScriptType: v4.00+','PlayResX: 1080','PlayResY: 1920','WrapStyle: 2','[V4+ Styles]','Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',f'Style: Thumb,Hind Siliguri,70,{white},&H0000FFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,4,2,5,50,50,0,1','[Events]','Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
    for i,line in enumerate(('তিনটি বোতাম,','একটি ভুল,','মুক্তির শেষ সুযোগ!')):
        col=gold if i==1 else white;txt.append(f'Dialogue: 2,0:00:00.00,0:00:02.00,Thumb,,0,0,0,,{{\pos(540,{1500+i*102})}}'+'{\c'+col+'}'+line)
    ass.write_text('\n'.join(txt)+'\n',encoding='utf-8')
    out=D/'deadly-puzzle-thumb.png';vf=f'subtitles={ass}:fontsdir={D/"font"}'
    subprocess.run([FF,'-y','-loglevel','error','-loop','1','-framerate','24','-i',str(base),'-vf',vf,'-frames:v','1','-update','1',str(out)],check=True)
    return out

def qa():
 times=[.1,2.4,6.8,9.2,13.6,17.4,20.5,24.2,27.8,30.1,31.8,34.4,36.4,39.0,41.5,43.2,44.2,44.9]
 thumbs=[]
 for i,t in enumerate(times):
  fr=frame(t);fr.save(BUILD/f'qa-{i:02d}.png');thumbs.append(fr.resize((180,320),Image.Resampling.LANCZOS))
 sheet=Image.new('RGB',(4*180,5*320),(12,14,18))
 for i,im in enumerate(thumbs):sheet.paste(im,((i%4)*180,(i//4)*320))
 sheet.save(BUILD/'film-qa-sheet.png')
 # exact last/first verification
 a=np.asarray(frame(0));b=np.asarray(frame(DUR-1/FPS));diff=np.abs(a.astype(np.int16)-b.astype(np.int16))
 print('QA sheet:',BUILD/'film-qa-sheet.png','loop pixel-identical:',not diff.any(),'vo_end',round(VO_END,2))

def build_audio():
 n=int(DUR*SR);voice=np.zeros(n,np.float32)
 for start,a in VO_SEGMENTS:
  j=int(start*SR);m=min(len(a),n-j);voice[j:j+m]+=a[:m]
 # 48/72-Hz drone, filtered-noise bed, clock beats, accelerating heart pulse and loop riser.
 t=np.arange(n,dtype=np.float32)/SR;rng=np.random.default_rng(49)
 coarse=rng.normal(0,1,8000).astype(np.float32);noise=np.interp(np.linspace(0,len(coarse)-1,n),np.arange(len(coarse)),coarse).astype(np.float32)*.035
 mix=.06*np.sin(2*np.pi*48*t)+.04*np.sin(2*np.pi*72*t)+noise
 # beat accents aligned to scene starts
 for start,_ in SCENES:
  j=int(start*SR);ln=int(.24*SR);q=np.arange(ln)/SR;mix[j:j+ln]+=(.24*np.sin(2*np.pi*62*q)*np.exp(-q*16)).astype(np.float32)
 bt=.6
 while bt<42.8:
  rate=max(.36,.72-(bt/43)*.36)
  for off,g in ((0,.18),(.17,.10)):
   j=int((bt+off)*SR);ln=int(.15*SR);q=np.arange(ln)/SR;mix[j:j+ln]+=(g*np.sin(2*np.pi*54*q)*np.exp(-q*22)).astype(np.float32)
  bt+=rate
 # rising final tone, rendered below VO
 j=int(42.7*SR);ln=n-j;q=np.arange(ln)/SR;freq=110*(1700/110)**(q/max(.01,q[-1]));mix[j:]+=(.06*np.sin(2*np.pi*np.cumsum(freq)/SR)*(q/max(.01,q[-1]))**2).astype(np.float32)
 # voice ducking based on moving block peak, then light slapback/reverb.
 win=int(.02*SR);block=np.array([np.max(np.abs(voice[i:min(n,i+win)])) for i in range(0,n,win)],np.float32)
 env=np.repeat(block,win)[:n];duck=np.clip(1-.55*np.clip(env*5,0,1),.42,1);mix*=duck
 wet=np.zeros(n,np.float32)
 for delay,gain in ((int(.045*SR),.08),(int(.095*SR),.04),(int(.15*SR),.02)):wet[delay:]+=voice[:-delay]*gain
 mix=voice*1.75+wet+mix
 mix=np.tanh(mix*1.08);mix[:int(.25*SR)]*=np.linspace(0,1,int(.25*SR));mix[-int(.28*SR):]*=np.linspace(1,0,int(.28*SR))
 peak=float(np.max(np.abs(mix)));mix*=.88/max(peak,1e-6)
 out=BUILD/'deo-mix.wav'
 with wave.open(str(out),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes())
 return out,peak

def render():
 # Loop and typography QA before expensive full render.
 qa();thumb=make_thumb();audio,peak=build_audio();silent=BUILD/'_deo-silent.mp4';out=BUILD/'puzzle-story-deo.mp4'
 cmd=[FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-fps_mode','passthrough',str(silent)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(NFR):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%120==0:print(f'render {i}/{NFR}',flush=True)
 p.stdin.close();rc=p.wait()
 if rc:raise RuntimeError(f'ffmpeg video stage exit {rc}')
 subprocess.run([FF,'-y','-loglevel','error','-i',str(silent),'-i',str(audio),'-vf',f'subtitles={ASS}:fontsdir={D/"font"}','-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar',str(SR),'-ac','1','-t','45','-movflags','+faststart',str(out)],check=True)
 subprocess.run([FF,'-v','error','-i',str(out),'-f','null','-'],check=True)
 print('rendered',out,'size_mb',round(out.stat().st_size/1e6,2),'audio_peak',round(peak,3),'thumbnail',thumb)
if __name__=='__main__':
 cmd=sys.argv[1] if len(sys.argv)>1 else 'render'
 if cmd=='qa':qa()
 elif cmd=='thumb':print(make_thumb())
 else:render()
