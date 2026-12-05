"""৩টা ৩ মিনিট — classic articulated stickman remake, Part 1."""
from pathlib import Path
import math,subprocess,wave,sys,importlib.util
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent;ROOT=P.parent;OLD=ROOT/'303-cinematic-part1';TEST=ROOT/'303-classic-stickman-test'
spec=importlib.util.spec_from_file_location('test_gait',TEST/'render.py');gait=importlib.util.module_from_spec(spec);spec.loader.exec_module(gait)
W,H,FPS,D,SR=1080,1920,24,120,24000
FF=imageio_ffmpeg.get_ffmpeg_exe();OUT=ROOT/'303-classic-stickman-part1-1080x1920.mp4'
FONT=P/'HindSiliguri-Regular.ttf';HBF=hb.Face(FONT.read_bytes())
START=[0,12,20,36,44,48,65,75,95]
SEGS=[[(.3,6.63,'প্রতি রাতে ঠিক ৩টা ৩ মিনিটে আমার দরজায় তিনবার টোকা পড়ে।'),(7.64,11.05,'আজ বুঝলাম… টোকাটা বাইরে থেকে আসে না।')],[(.3,3.3,'রাত তিনটায় কেউ টোকা দিলে দরজা খুলবেন না।'),(3.68,7.1,'আর যদি নিজের নাম ধরে ডাকে… তাহলে তো একদমই না।')],[(.43,2.2,'আমি হেসে উড়িয়ে দিয়েছিলাম।'),(2.93,6.6,'শহরে একা থাকা মানুষের ভয় পাওয়ার সময় কোথায়?'),(7.88,9.31,'প্রথম রাতটা কেটে গেল।'),(10.3,13.7,'দ্বিতীয় রাতে… ঘুম ভাঙল একটা শব্দে।')],[(.29,1.62,'পিপহোলে চোখ রাখলাম।'),(2.2,3.24,'করিডরে কেউ নেই।'),(4.01,7.09,'ঠিক তখনই, দরজার ওপার থেকে একটা কণ্ঠ…')],[(.25,3.34,'তামিম… দরজা খোল বাবা। আমি।')],[(.29,1.63,'ওটা আমার মায়ের গলা।'),(2.36,3.72,'কিন্তু মা তো গ্রামে।'),(4.24,5.55,'চারশো কিলোমিটার দূরে।')],[(.28,2.8,'আগের ছেলেটাও প্রথমে মায়ের গলা শুনেছিল।'),(3.29,6.4,'তারপর একদিন সকালে দেখি দরজা হাট করে খোলা…'),(6.85,7.85,'ভেতরে কেউ নেই।')],[(.29,3.10,'সেদিন রাতে আমি ঠিক করলাম, আর ভয় নয়।'),(3.55,4.25,'প্রমাণ চাই।'),(4.56,7.43,'খাটের পাশে ফোনের ক্যামেরা অন করে রেখে শুলাম।'),(7.79,9.21,'ফ্রেমে আমার দরজা।')],[(.28,3.27,'আমি নিজেই দরজা খুলতে যাচ্ছিলাম… ঘুমের ভেতর।'),(3.59,6.2,'কিন্তু আসল ভয়টা তখনও বাকি ছিল।')]]
CUES=[(START[i]+a,START[i]+b,s,i) for i,g in enumerate(SEGS) for a,b,s in g]+[(103.45,105.4,'দরজার সামনে দাঁড়িয়ে আছি আমি।',0),(105.8,107.75,'আর খাটে বসে আছি…',0),(109.87,110.43,'আমি।',0),(110.84,113.18,'তাহলে এই ফ্ল্যাটে আসল তামিম কোনজন?',0)]
def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def mix(a,b,k):return a+(b-a)*k
def blend(a,b,k):return mix(a[0],b[0],k),mix(a[1],b[1],k)
def win(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
def load(name):
 with wave.open(str(OLD/(name+'.wav')),'rb') as w:
  assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2);return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
VOICE=[load('voice%02d'%i) for i in range(1,10)];BEFORE=load('cliff-before')[int(.25*SR):int(4.62*SR)];AFTER=load('cliff-after')[int(.27*SR):int(3.60*SR)];BEFORE_START=103.4;SILENCE_START=BEFORE_START+len(BEFORE)/SR;AFTER_START=SILENCE_START+2.1

def bn(s,size=50,color=(255,255,255,255)):
 face=freetype.Face(str(FONT));face.set_pixel_sizes(0,size);font=hb.Font(HBF);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font);buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf);im=Image.new('RGBA',(2200,180));x=30*64;y=110*64
 for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  face.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER|freetype.FT_LOAD_TARGET_NORMAL);slot=face.glyph;b=slot.bitmap
  if b.width and b.rows:
   mask=Image.fromarray(np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width],'L');p=Image.new('RGBA',mask.size,color);p.putalpha(mask);im.alpha_composite(p,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 box=im.getbbox();return im.crop(box) if box else im.crop((0,0,1,1))
def subtitle(s,speaker=0,size=51):
 color={1:rig.COLORS['Landlord'],6:rig.COLORS['Neighbor'],4:(255,255,255,255)}.get(speaker,rig.COLORS['Tamim']);words=[]
 for word in s.split():
  key=any(k in word for k in ('তামিম','৩টা','টোকা','আমি','মায়ের','দরজা','ছেলেটাও'))
  words.append(bn(word,size,color if key else (255,255,255,255)))
 rows=[[]];widths=[0]
 for p in words:
  gap=13 if rows[-1] else 0
  if widths[-1]+gap+p.width>960 and rows[-1]:rows.append([]);widths.append(0);gap=0
  rows[-1].append(p);widths[-1]+=gap+p.width
 hs=[max(p.height for p in row) for row in rows];height=sum(hs)+20*(len(rows)-1)+52;im=Image.new('RGBA',(W,height));d=ImageDraw.Draw(im);d.rounded_rectangle((32,0,W-32,height-1),18,fill=(3,9,14,232),outline=(72,94,102,255),width=3);y=26
 for row,w,h in zip(rows,widths,hs):
  x=(W-w)//2
  for pic in row:
   # Bold the text and add a thick black outline without breaking Bengali shaping.
   a=pic.getchannel('A');bold=a.filter(ImageFilter.MaxFilter(3));outline=bold.filter(ImageFilter.MaxFilter(9));black=Image.new('RGBA',outline.size,(0,0,0,255));black.putalpha(outline);im.alpha_composite(black,(x,y+h-pic.height));color=pic.getpixel((pic.width//2,pic.height//2))[:3]
   # preserve RGB even if the sampled pixel is transparent
   color=next((p[:3] for p in pic.getdata() if p[3]>0),(255,255,255));ink=Image.new('RGBA',pic.size,(*color,255));ink.putalpha(bold);im.alpha_composite(ink,(x,y+h-pic.height));x+=pic.width+13
  y+=h+20
 return im
SUB={(s,i):subtitle(s,i) for _,_,s,i in CUES};SILENT=subtitle('ভিডিওটা বন্ধ কর।',0,52);END=subtitle('পার্ট ২: দরজার ওপারে কে?',0,54);FOLLOW=subtitle('ফলো করুন, পরের পার্ট মিস করবেন না!',0,42);TITLE=subtitle('৩টা ৩ মিনিট | পার্ট ১',0,48)

def door(d,x,y,w,h,opened=False):
 d.rectangle((x,y,x+w,y+h),fill=(8,19,26),outline=(91,112,117),width=8)
 d.rectangle((x+17,y+18,x+w-17,y+h-15),fill=(27,46,54),outline=(4,12,17),width=7)
 if opened:d.rectangle((x+27,y+24,x+w-27,y+h-18),fill=(160,124,62));d.polygon([(x,y),(x+65,y+25),(x+65,y+h),(x,y+h)],fill=(16,30,37),outline=(4,12,17),width=8)
 else:
  d.rectangle((x+46,y+52,x+w-46,y+int(h*.43)),outline=(55,77,82),width=5);d.rectangle((x+46,y+int(h*.52),x+w-46,y+h-60),outline=(55,77,82),width=5);d.ellipse((x+38,y+int(h*.52),x+55,y+int(h*.52)+17),fill=(170,185,184));d.ellipse((x+w//2-5,y+int(h*.29)-5,x+w//2+5,y+int(h*.29)+5),fill=(173,183,170))
def bg(kind='room'):
 im=Image.new('RGBA',(W,H),(24,41,51,255));d=ImageDraw.Draw(im);d.rectangle((0,1480,W,H),fill=(15,27,35));d.line((0,1480,W,1480),fill=(64,84,91),width=7)
 if kind in ('room','night'):
  door(d,805,530,238,950)
  d.rectangle((15,1260,440,1435),fill=(57,73,78),outline=(6,14,19),width=9);d.rectangle((15,1195,440,1280),fill=(99,114,113),outline=(8,18,23),width=8);d.rectangle((30,1205,120,1247),fill=(171,179,170));d.rectangle((20,1435,45,1480),fill=(6,14,19));d.rectangle((405,1435,430,1480),fill=(6,14,19))
 elif kind=='landing':
  door(d,20,535,230,945,True);door(d,835,535,215,945);d.line((265,610,792,610),fill=(65,84,88),width=5)
 elif kind=='door':door(d,275,400,530,1080)
 elif kind=='corridor':
  d.polygon([(0,330),(420,680),(420,1380),(0,1480)],fill=(30,50,59));d.polygon([(1080,330),(660,680),(660,1380),(1080,1480)],fill=(19,34,42));d.rectangle((420,680,660,1380),fill=(10,23,30));d.rectangle((472,760,608,1380),fill=(34,50,55),outline=(82,97,99),width=5);d.line((0,1480,420,1380,660,1380,1080,1480),fill=(80,93,96),width=5)
 if kind=='night':
  # muted flat green palette rather than painted or cinematic plates
  im=Image.blend(im,Image.new('RGBA',(W,H),(12,35,25,255)),.38)
 return im
B={k:bg(k) for k in ('room','landing','door','corridor','night')};BLACK=Image.new('RGBA',(W,H),(4,10,15,255))

def blink(t,shift=0):
 q=abs((t-shift+1.55)%3.1-1.55)
 return 2 if q<.065 else (1 if q<.13 else 0)
def mouth(t,role):
 ids={'Tamim':[0,2,3,5,7,8],'Landlord':[1],'Neighbor':[6]}[role]
 for i in ids:
  u=t-START[i]
  if 0<=u<len(VOICE[i])/SR:
   k=int(u/.1);v=VOICE[i][int(k*.1*SR):int((k+1)*.1*SR)];rms=float(np.sqrt(np.mean(v*v))) if len(v) else 0
   return 0 if rms<.009 else 1+k%2
 if role=='Tamim':
  for st,v in ((BEFORE_START,BEFORE),(AFTER_START,AFTER)):
   u=t-st
   if 0<=u<len(v)/SR:
    k=int(u/.1);z=v[int(k*.1*SR):int((k+1)*.1*SR)];return 0 if not len(z) or np.sqrt(np.mean(z*z))<.009 else 1+k%2
 return 0

def person(im,t,x=540,ground=1480,role='Tamim',mode='idle',entry=None,speaking=True,red=False,scale=1):
 moving=0;swing=0
 if entry:
  a,b,start,speed=entry;assert speed==240;elapsed=max(0,min(t-a,b-a));u=clamp((t-b)/.3);x=start+speed*elapsed+speed*.3*(u-u*u+u**3/3);moving=1-ease((t-b)/.3);swing=math.cos(2*math.pi*elapsed/1.2)*moving
  # Test gait is in ground=1480 coordinates; shift world anchors to this entry.
  fs=[]
  for side in (1,0):
   ank,geom=gait.walkfoot(max(0,t-a),side)
   # Entries below use test speed; the fixed offset makes contact genuinely stationary.
   ank=(ank[0]+start+90,ank[1]+ground-1480);geom=tuple((p[0]+start+90,p[1]+ground-1480) for p in geom);fs.append((ank,geom))
 else:fs=[((x-62,ground-18),((x-72,ground),(x-22,ground))),((x+62,ground-18),((x+52,ground),(x+102,ground)))]
 bob=7*math.cos(4*math.pi*(elapsed/1.2-.15))*moving if entry else 0;hip=(x+2*math.sin(t*1.5),ground-299+bob+2*math.sin(t*2));sh=(hip[0],hip[1]-190)
 e0=(hip[0]-80+58*swing,sh[1]+95);h0=(hip[0]-110+88*swing,sh[1]+185);e1=(hip[0]+80-58*swing,sh[1]+95);h1=(hip[0]+110-88*swing,sh[1]+185)
 if mode in ('warning','gesture'):
  z=.6+.4*math.sin(t*2.6);e1=(hip[0]+85,sh[1]+50);h1=(hip[0]+126+6*z,sh[1]-20+12*z)
 elif mode in ('fear','door','phone','latch'):
  e1=(hip[0]+80,sh[1]+48);h1=(hip[0]+110+3*math.sin(t*8),sh[1]-10);e0=(hip[0]-70,sh[1]+85);h0=(hip[0]-90,sh[1]+145)
 gaze=14 if mode in ('door','latch','fear') else 4*math.sin(t*.9);emotion='fear' if mode in ('fear','door','phone') else 'neutral';m=mouth(t,role) if speaking else 0
 layer=Image.new('RGBA',(W,H));d=ImageDraw.Draw(layer);d.ellipse((x-110,ground+4,x+110,ground+19),fill=(4,13,19,180))
 rig.character(layer,hip,[fs[0][0],fs[1][0]],[(e0,h0),(e1,h1)],role,blink(t,.3 if role!='Tamim' else 0),m,emotion,gaze,2*math.sin(t*1.6)-bob*.5,4*math.sin(t*2.5),[fs[0][1],fs[1][1]],red_eyes=red,walking=False)
 d=ImageDraw.Draw(layer)
 if mode=='box':
  bx,by=h0;d.rectangle((bx-35,by+7,bx+35,by+60),fill=(80,89,89),outline=(5,14,18),width=6)
 if mode=='phone':
  bx,by=h1;d.rounded_rectangle((bx-13,by-26,bx+15,by+22),5,fill=(218,228,228),outline=(5,14,18),width=4)
 if scale!=1:
  # Scale the full articulated pose about its grounded x-position, not a static sprite.
  layer=layer.resize((round(W*scale),round(H*scale)),Image.Resampling.LANCZOS);im.alpha_composite(layer,(round(x*(1-scale)),round(ground*(1-scale))))
 else:im.alpha_composite(layer)
 return h0,h1

def recumbent(im,t,awake=False):
 # The same jointed figure laid along the mattress; subtle breathing and blinks continue.
 tmp=Image.new('RGBA',(1080,1600));hip=(540,1050+2*math.sin(t*2));feet=[(490,1330),(590,1330)];arms=[((465,970),(455,1050)),((615,970),(625,1050))]
 rig.character(tmp,hip,feet,arms,'Tamim',blink(t) if awake else 2,0,'fear' if awake else 'neutral',head_sway=2*math.sin(t*1.5));bb=tmp.getbbox();tmp=tmp.crop(bb).rotate(-90,Image.Resampling.BICUBIC,expand=True);tmp.thumbnail((380,98));im.alpha_composite(tmp,(28,1164+round(2*math.sin(t*1.8))))
def rise(im,t):
 # bent limbs and head transition from horizontal rest to planted standing.
 u=clamp((t-96.3)/1.7);sit=ease(u/.55);stand=ease((u-.55)/.45)
 def p(a,b,c):return blend(blend(a,b,sit),c,stand)
 hip=p((205,1215),(240,1205),(270,1181));sh=p((285,1215),(245,1030),(270,991));head=p((350,1215),(245,930),(270,880));arms=[(p((285,1195),(190,1110),(190,1080)),p((250,1200),(170,1190),(165,1170))),(p((285,1235),(300,1100),(350,1080)),p((250,1230),(320,1190),(380,1170)))];knees=[p((135,1205),(180,1320),(200,1320)),p((135,1225),(295,1320),(340,1320))];feet=[blend((65,1208),(210,1462),sit),blend((65,1223),(330,1462),sit)];d=ImageDraw.Draw(im)
 for knee,foot in zip(knees,feet):rig.stroke(d,hip,knee);rig.stroke(d,knee,foot);rig.stroke(d,foot,(foot[0]+38,foot[1]+18),w=12)
 rig.stroke(d,hip,sh,15)
 for elbow,hand in arms:rig.stroke(d,sh,elbow,12);rig.stroke(d,elbow,hand,11)
 hx,hy=head;d.ellipse((hx-70,hy-70,hx+70,hy+70),fill=rig.FACE,outline=rig.LINE,width=6)
 for xx in (hx-24,hx+24):d.ellipse((xx-5,hy-10,xx+5,hy+4),fill=rig.LINE)
 d.line((hx-16,hy+28,hx+16,hy+28),fill=rig.LINE,width=4);d.line((sh[0]-30,sh[1]-20,sh[0]+30,sh[1]-20),fill=rig.COLORS['Tamim'],width=10)
def duplicate(im,t):
 hip=(250,1190+2*math.sin(t*1.7));feet=[(158,1405),(342,1405)];arms=[((175,1120),(160,1210)),((325,1120),(340,1210))]
 rig.character(im,hip,feet,arms,'Tamim',blink(t,1.2),1+int(t*5)%2 if 103.1<=t<105.8 else 0,'neutral',5,2*math.sin(t*1.5),3*math.sin(t),red_eyes=True)

def clock(im,t):
 d=ImageDraw.Draw(im);cx,cy,r=920,260,78;d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(11,23,30),outline=(143,161,160),width=6)
 for k in range(12):
  a=2*math.pi*k/12;d.line((cx+60*math.sin(a),cy-60*math.cos(a),cx+68*math.sin(a),cy-68*math.cos(a)),fill=(188,197,194),width=3)
 minute=2 if t<8 else 3;a=minute*math.pi/30;d.line((cx,cy,cx+52*math.sin(a),cy-52*math.cos(a)),fill=(220,229,225),width=4);d.line((cx,cy,cx+37,cy+2),fill=(220,229,225),width=5);a=2*math.pi*(t%60)/60;d.line((cx,cy,cx+53*math.sin(a),cy-53*math.cos(a)),fill=(168,180,180),width=2)
 label=bn('৩:০২' if t<8 else '৩:০৩',36);im.alpha_composite(label,(cx-label.width//2,cy+93))
def phone_overlay(im):
 d=ImageDraw.Draw(im);d.rounded_rectangle((700,250,1005,590),25,fill=(4,12,17),outline=(137,156,155),width=6);d.rounded_rectangle((720,270,985,570),12,fill=(218,226,220))
 for i,s in enumerate(('মা','শেষ কল:','গতকাল ৯:১৫')):
  p=bn(s,39,(12,25,28,255));im.alpha_composite(p,(852-p.width//2,325+i*65))
def shot(t):
 night=95<=t<114
 if t<11.8 or 33.8<=t<36 or 114<=t<117:
  im=B['door'].copy();clock(im,t);d=ImageDraw.Draw(im)
  # The crack of light flickers and reacts to knocks.
  if t>=33.8:d.line((296,1470,783,1470),fill=(184+int(15*math.sin(t*12)),146,76),width=6)
  if 6.8<=t<11.7:im.alpha_composite(TITLE,(0,70))
 elif t<20:
  im=B['landing'].copy();person(im,t,role='Landlord',x=815,mode='warning');person(im,t,role='Tamim',mode='box',entry=(11.8,14.2,-90,240),speaking=False)
 elif t<27.8:
  im=B['room'].copy();person(im,t,x=580,mode='gesture')
 elif t<33.8:
  im=B['room'].copy();recumbent(im,t,t>=31);clock(im,t)
 elif t<41.4:
  im=B['corridor'].copy();mask=Image.new('L',(W,H));ImageDraw.Draw(mask).ellipse((150,350,930,1130),fill=255);im=Image.composite(im,BLACK,mask);d=ImageDraw.Draw(im);f=int(5+5*math.sin(t*4)**2);d.ellipse((265,410,815,960),outline=(f+40,f+50,f+54),width=3)
 elif t<48:
  im=B['room'].copy();person(im,t,x=610,mode='door' if t<44 else 'fear',speaking=t<44)
 elif t<54:
  im=B['room'].copy();person(im,t,x=420,mode='phone');phone_overlay(im)
 elif t<73.3:
  im=B['landing'].copy();person(im,t,x=480,mode='fear',speaking=False)
  if t>=61.6:person(im,t,role='Neighbor',mode='warning',entry=(61.6,64,-310,240),speaking=t>=65,scale=.8)
 elif t<86.5:
  im=B['room'].copy();person(im,t,x=570,mode='phone' if t>=78 else 'gesture')
  if t>=81:
   d=ImageDraw.Draw(im);d.rounded_rectangle((445,1345,485,1405),7,fill=(5,13,17),outline=(160,177,175),width=4);d.rectangle((452,1354,478,1385),fill=(215,224,218))
 elif t<96.3:
  im=B['night' if t>=95 else 'room'].copy();recumbent(im,t)
 elif t<98:
  im=B['night'].copy();rise(im,t)
 elif t<103.1:
  im=B['night'].copy();person(im,t,mode='latch' if t>=100.2 else 'idle',entry=(98,100.4,270,240),speaking=False)
 elif t<114:
  im=B['night'].copy();person(im,t,x=850,mode='latch',speaking=False);duplicate(im,t)
  if t<105.8:im.alpha_composite(SILENT,(0,185))
 else:
  im=BLACK.copy()
  for panel,y,start in ((END,800,117.15),(FOLLOW,950,117.7)):
   f=ease((t-start)/.7)*(.96+.04*math.sin(t*2));p=panel.copy();p.putalpha(p.getchannel('A').point(lambda a:round(a*f)));im.alpha_composite(p,(0,y))
 if night:
  d=ImageDraw.Draw(im);d.rounded_rectangle((35,35,300,100),8,fill=(3,15,10,230));d.text((53,53),'REC  03:03:00',fill=(218,233,216),stroke_width=1);d.ellipse((270,57,282,69),fill=(218,233,216));d.line((0,110+(int(t*18)%1700),W,110+(int(t*18)%1700)),fill=(45,70,52,80),width=2)
 for a,b,s,i in CUES:
  if a<=t<b:
   p=SUB[(s,i)];im.alpha_composite(p,(0,H-105-p.height));break
 return im.convert('RGB')

def audio():
 n=D*SR;a=np.zeros(n,dtype=np.float32)
 def add(at,v,amp=1):
  j=round(at*SR);v=v[:n-j];a[j:j+len(v)]+=v*amp
 for st,v in zip(START,VOICE):add(st,v,.9)
 add(BEFORE_START,BEFORE,.9);add(AFTER_START,AFTER,.9);rng=np.random.default_rng(303);tt=np.arange(95*SR)/SR;env=np.minimum(1,tt/1.5)*np.minimum(1,(95-tt)/2);score=(np.sin(2*np.pi*55*tt)+.3*np.sin(2*np.pi*65.406*tt)+.18*np.sin(2*np.pi*82.407*tt+.7))*(.0028+.0006*np.sin(2*np.pi*.08*tt))*env;a[:95*SR]+=score.astype('float32');a[:95*SR]+=rng.normal(0,.00055,95*SR).astype('float32');a[95*SR:114*SR]+=rng.normal(0,.002,19*SR).astype('float32')
 q=np.arange(int(.16*SR))/SR;k=.14*np.exp(-q*28)*(.8*np.sin(2*np.pi*108*q)+.14*np.sin(2*np.pi*390*q))
 for at in (34.2,60.8,101.5,114.0):
  for dt in (0,.65,1.3):add(at+dt,k)
 for at in np.arange(.3,10,.9):
  q=np.arange(int(.045*SR))/SR;add(at,.033*np.exp(-q*65)*np.sin(2*np.pi*1000*q))
 for at in (12.4,13,13.6,14.2,62.2,62.8,63.4,64,98.6,99.2,99.8,100.4):
  q=np.arange(int(.1*SR))/SR;add(at,.028*np.exp(-q*35)*np.sin(2*np.pi*135*q))
 a[int(SILENCE_START*SR):int(AFTER_START*SR)]=0;peak=np.max(np.abs(a))
 if peak>.96:a*=.96/peak
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
 print('audio peak',peak,'silence',SILENCE_START,AFTER_START,flush=True)
def main():
 audio();cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(OUT)];proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(D*FPS):
  proc.stdin.write(shot(n/FPS).tobytes())
  if n%(15*FPS)==0:print('rendered',n/FPS,flush=True)
 proc.stdin.close();rc=proc.wait()
 if rc:raise RuntimeError('encoder failed')
 print('finished',OUT,flush=True)
if __name__=='__main__':main()
