"""Bal Somaj 2009 Part 1: 24-fps dressed stickman comedy.
Original rendering canvas 540x960; output encoded at 1080x1920.
"""
from pathlib import Path
from functools import lru_cache
import math,subprocess,wave
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageFilter
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent;ROOT=P.parent;ASSETS=ROOT/'bal-somaj-part1-production';W,H,FPS,D,SR=540,960,24,120,24000
FF=imageio_ffmpeg.get_ffmpeg_exe(); FONT=ASSETS/'HindSiliguri-Regular.ttf'; FACE=hb.Face(FONT.read_bytes()); DEJ='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def loadwav(name):
 path=P/(name+'.wav')
 if not path.exists():path=ASSETS/(name+'.wav')
 with wave.open(str(path),'rb') as f:
  assert f.getnchannels()==1 and f.getsampwidth()==2 and f.getframerate()==SR
  return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
NAMES=['tanvir-hook','intro','masud1','tanvir','masud2','roni1','jabbar1','roni2','timeline','sakib','jabbar2']
VO={name:loadwav(name) for name in NAMES}
# Reassemble selected clips from same-voice performances with measured, genuine gaps.
def sec(t):return round(t*SR)
VO['tanvir-hook'][sec(1.60):sec(2.13)]=0
VO['roni2'][sec(4.40):]=0
VO['tanvir']=np.concatenate((VO['tanvir'][:sec(1.15)],np.zeros(sec(.15),dtype='float32'),VO['tanvir'][sec(1.15):]))
VO['tanvir'][sec(1.02):sec(1.54)]=0
pre=loadwav('roni-prefix');rest=loadwav('roni-rest')
VO['roni1']=np.concatenate((pre[:sec(2.423)],np.zeros(sec(.55),dtype='float32'),rest[sec(.303):]))
a=loadwav('sakib-first');b=loadwav('sakib-middle');c=loadwav('sakib-last')
VO['sakib']=np.concatenate((a[:sec(1.947)],np.zeros(sec(.25),dtype='float32'),b[sec(.269):sec(1.335)],np.zeros(sec(.55),dtype='float32'),c[sec(.235):]))
START={'tanvir-hook':0,'intro':5.3,'masud1':31.0,'tanvir':38.1,'masud2':46.1,'roni1':51.3,'jabbar1':62.5,'roni2':69.2,'timeline':74.8,'sakib':95.5,'jabbar2':106.6}
# Timings follow utterance-level cue boundaries, not phonemes.
SUB=[
 (0.25,2.0,'মাদারচোদ...', 'Tanvir'),(2.1,4.2,'তুই ভুল পেনড্রাইভটা দিয়েছিস?',None),
 (5.5,8.9,'বিয়ের আগে বরের সবচেয়ে বড় ভয় থাকে বউকে নিয়ে।',None),(9.0,11.4,'আমাদের বরের ভয় ছিল শ্বশুরকে নিয়ে।',None),
 (11.5,13.65,'আমি তানভীর, ওরফে চশমা।','Tanvir'),(13.65,17.45,'ভুঁড়ি মাসুদ, শাহরুখ রনি, আর বর সাকিব।',None),
 (17.45,20.10,'ক্লাস টেন থেকে আমরা চারজন একসাথে।',None),(20.10,23.20,'ফেসবুক গ্রুপের নাম বাল সমাজ ২০০৯।',None),
 (23.20,27.4,'ওই ভিডিওতে আমরা হেড স্যার জব্বার, মানে ঘুঘুকে রোস্ট করেছিলাম।',None),(27.4,30.3,'আর আজ সেই স্যারই সাকিবের শ্বশুর।',None),
 (31.1,34.6,'দোস্ত, আমি তো লাল সুতা বাঁধা পেনড্রাইভটা দিয়েছি।',None),(34.6,37.6,'ওটাতে সাকিব আর রিয়ার প্রি ওয়েডিং স্লাইডশো।',None),
 (38.3,42.8,'গান্ডু, লাল সুতা তো আমি ওটাতে বেঁধেছিলাম যেটাতে রোস্ট!',None),(43.0,45.5,'স্লাইডশোটার সুতা নীল!',None),
 (46.3,50.0,'তাহলে আমি যেটা ডিজেকে দিয়েছি, সেটা লাল?',None),
 (51.5,54.27,'নান্টু? ওই চুতিয়া।',None),(54.27,57.4,'ক্লাস নাইনে আমাদের হাতে ধোলাই খেয়েছিল।',None),(57.4,59.6,'সে কি আজও রাগ পুষে রেখেছে?',None),
 (62.6,64.9,'তোমরা সেই চারজন না?',None),(64.9,68.5,'যারা ক্লাস টেনে আমার বেতটা মিছিল করে জ্বালিয়েছিলে?',None),
 (69.4,73.8,'স্যার তো দেখি সব মনে রেখেছেন, শালা!',None),
 (75.0,77.9,'আমাদের হাতে সময় ছিল ঠিক বিশ মিনিট।',None),(78.0,80.3,'ভিডিও সাড়ে সাতটায় চালানোর কথা।',None),(80.4,83.2,'কিন্তু বর কনের এন্ট্রি পনেরো মিনিট দেরি হলো।',None),(83.2,85.5,'এখন সাতটা পঁয়তাল্লিশ।',None),
 (95.7,97.5,'জব্বার ঘুঘু মরেছে!',None),(97.65,99.3,'বাল গেছে!',None),(99.3,101.1,'আমরা বেঁচেছি!',None),
 (106.8,108.4,'ভিডিওটা থামাস না।',None),(108.5,110.5,'বাকিটা আমি নিজে দেখতে চাই।',None),
]
@lru_cache(None)
def text(s,size=30,color=(255,255,255,255),maxwidth=480):
 ft=freetype.Face(str(FONT));ft.set_pixel_sizes(0,size);font=hb.Font(FACE);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font);buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf)
 im=Image.new('RGBA',(1600,110));x=8*64;y=75*64
 for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  ft.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER);slot=ft.glyph;b=slot.bitmap
  if b.width and b.rows:
   arr=np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width];mask=Image.fromarray(arr,'L');ink=Image.new('RGBA',mask.size,color);ink.putalpha(mask);im.alpha_composite(ink,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 if not im.getbbox():return im.crop((0,0,1,1))
 im=im.crop(im.getbbox())
 if im.width>maxwidth: im=im.resize((maxwidth,max(1,round(im.height*maxwidth/im.width))),Image.Resampling.LANCZOS)
 return im

def caption(im,s,y=837,color=None,size=32):
 color=color or (255,255,255,255)
 words=s.split();lines=[];cur=''
 for word in words:
  trial=(cur+' '+word).strip()
  if cur and text(trial,size,color,1600).width>460:
   lines.append(cur);cur=word
  else:cur=trial
 if cur:lines.append(cur)
 parts=[text(line,size,color,460) for line in lines]
 top=y-22 if len(parts)>1 else y
 height=sum(a.height for a in parts)+8*max(0,len(parts)-1)
 d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((18,top-12,522,top+height+14),12,fill=(10,9,17,228),outline=(208,168,111,255),width=2)
 for a in parts:
  mask=a.getchannel('A').filter(ImageFilter.MaxFilter(5));black=Image.new('RGBA',a.size,(0,0,0,255));black.putalpha(mask);x=(W-a.width)//2;im.alpha_composite(black,(x,top));im.alpha_composite(a,(x,top));top+=a.height+8

def label(im,s,x,y,color=(255,231,170,255),size=24):
 a=text(s,size,color,230);d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((x-6,y-8,x+a.width+8,y+a.height+7),8,fill=(20,18,27,205),outline=color,width=2);im.alpha_composite(a,(x,y))
def energ(name,t):
 u=t-START[name];k=int(u*SR)
 if k<0 or k>=len(VO[name]):return 0
 a=VO[name][max(0,k-480):min(len(VO[name]),k+480)];return float(np.sqrt(np.mean(a*a))) if len(a) else 0

def actor(im,name,x,y,scale,t,speech=None,gesture=False,walk=0,phase=0,school=False,emotion=None,sweat=False,sit=0,prop=None,running=False):
 energy=energ(speech,t) if speech else 0;mouth=0 if energy<.007 else (2 if energy>.055 else 1)
 blink=(t+(sum(ord(c) for c in name)%10)/4)%3.7<.12;bob=1.4*math.sin(t*2+len(name))+(2*math.sin(phase*4*math.pi) if walk else 0)
 if not walk:phase=t/2.8
 emotion=emotion or ('stern' if name=='Jabbar' else 'neutral')
 img=rig.draw(name,phase=phase,walking=walk,mouth=mouth,blink=blink,gesture=((.48+.32*math.sin(t*2.7)+.2*min(1,energy*15)) if gesture else 0),bob=bob,school=school,emotion=emotion,sweat=sweat,sit=sit,prop=prop,head_lean=2.2*math.sin(t*1.7+len(name)),running=running)
 img=img.resize((round(img.width*scale),round(img.height*scale)),Image.Resampling.LANCZOS)
 shadow=Image.new('RGBA',im.size);d=ImageDraw.Draw(shadow);foot=y+485*scale;d.ellipse((x+105*scale,foot-2,x+245*scale,foot+11),fill=(8,6,13,75));im.alpha_composite(shadow);im.alpha_composite(img,(round(x),round(y)))

ROOM=ImageOps.fit(Image.open(ASSETS/'dressing-room.png').convert('RGB'),(W,H),Image.Resampling.LANCZOS).convert('RGBA')
HALL=ImageOps.fit(Image.open(ASSETS/'wedding-hall.png').convert('RGB'),(W,H),Image.Resampling.LANCZOS).convert('RGBA')
# Projected 4:3 camcorder scene; the younger characters use distinct school uniforms.
def flash(t):
 im=Image.new('RGBA',(W,H),(10,12,19,255));d=ImageDraw.Draw(im,'RGBA');d.rectangle((15,222,525,610),fill=(70,64,62),outline=(216,209,184),width=5)
 d.rectangle((26,232,514,600),fill=(119,103,88));d.rectangle((355,250,451,370),fill=(31,31,30),outline=(189,155,83),width=5)
 d.ellipse((382,267,424,309),fill=(210,183,150),outline=(20,20,20),width=3);d.line((382,312,424,312),fill=(230,190,90),width=4);d.arc((365,262,443,350),10,170,fill=(246,186,76),width=9)
 # Independently animated dance arms and bouncing, while preserving the uniform.
 for i,n in enumerate(['Tanvir','Masud','Roni','Sakib']):
  actor(im,n,-30+i*116,350+6*math.sin(t*4+i),.48,t,speech='sakib' if n=='Sakib' and t>=95 else None,gesture=math.sin(t*4+i)>.1,school=True)
 d=ImageDraw.Draw(im,'RGBA');d.text((35,242),'REC',font=ImageFont.truetype(DEJ,20),fill=(248,96,77));d.ellipse((18,246,29,257),fill=(250,50,52))
 grain=Image.new('RGBA',im.size);g=ImageDraw.Draw(grain)
 for y in range(235,600,5):g.line((26,y,514,y),fill=(0,0,0,25),width=1)
 for i in range(55):
  x=(i*117+int(t*57))%480+30;y=235+(i*73+int(t*19))%355;g.point((x,y),fill=(245,235,185,60))
 im.alpha_composite(grain)
 label(im,'ক্লাস টেন • পুরোনো ভিডিও',95,635,(248,222,166,255),25)
 return im

def laptop(im,t):
 d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((294,601,477,718),9,fill=(24,26,34,255),outline=(213,189,157,255),width=4);d.rounded_rectangle((305,611,466,705),4,fill=(59,80,91,255))
 d.rounded_rectangle((362,620,400,662),4,fill=(241,213,139,255));d.rectangle((369,614,393,625),fill=(241,213,139,255));d.text((321,677),'FINAL_ROAST_2009',font=ImageFont.truetype(DEJ,11),fill='white');d.polygon([(294,718),(477,718),(491,734),(282,734)],fill=(180,169,157,255))
def usb(im,x,y,c):
 d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((x,y,x+38,y+16),5,fill=(217,215,202,255),outline=(20,20,25,255),width=3);d.rectangle((x+30,y+4,x+45,y+12),fill=(181,178,166,255));d.line((x+4,y+8,x-9,y+20,x-19,y+17),fill=c,width=4)

def djphone(im,t):
 d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((95,164,445,720),35,fill=(17,18,29,248),outline=(208,170,109,255),width=5)
 # Exaggerated sunglasses with phone reflection in the right lens.
 d.ellipse((142,195,398,450),fill=(224,174,144),outline=(19,18,26),width=7);d.rounded_rectangle((156,284,262,333),12,fill=(17,22,32),outline=(235,204,144),width=3);d.rounded_rectangle((280,284,387,333),12,fill=(17,22,32),outline=(235,204,144),width=3);d.line((261,303,281,303),fill=(20,20,25),width=6)
 d.rounded_rectangle((316,292,349,325),4,fill=(91,151,161),outline=(232,237,222),width=2);d.arc((238,341,315,390),0,160,fill=(28,20,25),width=5)
 d.arc((128,184,412,469),180,360,fill=(235,191,108),width=12);d.rectangle((180,492,355,675),fill=(86,61,142),outline=(13,13,23),width=6)
 # Phone and thumb are physically attached to Nantu's arm. After the call, the
 # lit switch and plane icon visibly change to airplane mode.
 d.line((350,520,383,500),fill=(89,69,143),width=20);d.ellipse((367,485,391,510),fill=(224,174,144),outline=(18,18,26),width=3)
 d.rounded_rectangle((375,454,426,556),7,fill=(22,25,34),outline=(226,205,167),width=3);d.rectangle((381,465,420,537),fill=(83,136,140) if t<60.5 else (42,64,82))
 d.line((384,495,418,495),fill=(255,255,255),width=2)
 if t>=60.5:
  d.polygon([(400,479),(403,495),(414,502),(414,506),(401,503),(399,518),(395,518),(395,503),(383,507),(383,503),(395,496),(396,479)],fill=(235,239,229))
  d.ellipse((385,498,397,510),fill=(224,174,144),outline=(22,20,26),width=2)
 # The delivered roast drive is identifiable by its red thread.
 d.line((205,574,244,633),fill=(89,69,143),width=19);d.ellipse((234,621,256,643),fill=(224,174,144),outline=(18,18,26),width=3);usb(im,248,632,(238,65,66,255))
 label(im,'চশমা কলিং' if t<60.5 else 'ফ্লাইট মোড',285,565,(255,226,174,255),25)
 if t>=60.5:caption(im,'প্রতিশোধ ঠান্ডা খাবার। বিয়ের খাবারও।',760,size=27)

def frame(t):
 if 22.7<=t<30.4 or 95.8<=t<101.1:im=flash(t)
 elif t<51.1:im=ROOM.copy()
 else:im=HALL.copy()
 d=ImageDraw.Draw(im,'RGBA')
 if 22.7<=t<30.4 or 95.8<=t<101.1:
  pass
 elif t<22.7:
  # Foreground grouping and talking hook.
  for name,x,y,sc in [('Sakib',310,300,.62),('Masud',220,360,.55),('Roni',365,370,.55)]:actor(im,name,x,y,sc,t,emotion='panic',sweat=name=='Sakib')
  if t<4.6:
   x=-85+97.5*min(t,1.45);actor(im,'Tanvir',x,411,.65,t,'tanvir-hook',gesture=2<t<4.2,walk=1 if t<1.45 else 0,phase=t/1.2)
  else:actor(im,'Tanvir',25,388,.62,t,gesture=(int(t*1.2)%5==0))
  laptop(im,t)
  if .3<=t<1.0:im=im.crop((0,105,432,873)).resize((W,H),Image.Resampling.LANCZOS)
  if 11.5<=t<17.45:
   labels=[('তানভীর / চশমা',15,350),('মাসুদ / ভুঁড়ি',160,330),('রনি / শাহরুখ',330,350),('সাকিব / বর',300,258)]
   k=0 if t<13.65 else (1 if t<15 else (2 if t<16 else 3));n,lx,ly=labels[k];label(im,n,lx,ly,(255,218,135,255),23)
 elif 30.4<=t<51.1:
  actor(im,'Tanvir',20,318,.72,t,'tanvir' if 38.1<=t<45.6 else None,gesture=38.1<t<45.6,emotion='concern')
  actor(im,'Masud',260,310,.78,t,'masud1' if 31<=t<37.6 else ('masud2' if 46.1<=t<50.1 else None),gesture=t>45,emotion='panic',sweat=True)
  if 31<=t<50.5:
   usb(im,370,568,(238,65,66,255));usb(im,406,604,(72,168,253,255))
  if 41.0<=t<46:label(im,'লাল = রোস্ট • নীল = ভদ্রতা',88,690,(255,230,155,255),25)
 elif 51.1<=t<62.3:
  if t<59.6:
   actor(im,'Roni',20,310,.77,t,'roni1',gesture=52<t<59.6);actor(im,'Tanvir',240,312,.76,t,gesture=True)
   label(im,'নান্টুকে ফোন',70,175,(255,226,170,255),27)
  else:djphone(im,t)
 elif 62.3<=t<74.8:
  if 68.5<=t<69.2:
   for i,n in enumerate(['Tanvir','Masud','Roni','Sakib']):actor(im,n,-35+i*125,330,.62,t,emotion='panic',sweat=True)
   label(im,'সব মনে আছে!',145,190,(255,222,158,255),30)
  else:
   actor(im,'Jabbar',300,260,.90,t,'jabbar1' if t<68.6 else None,gesture=64<t<68)
   actor(im,'Roni',34,365,.67,t,'roni2' if 69.2<=t<74 else None,gesture=69.2<t<74,emotion='panic')
   actor(im,'Tanvir',125,403,.52,t,emotion='concern');actor(im,'Masud',225,410,.50,t,emotion='panic')
 elif 74.8<=t<86.2:
  actor(im,'Tanvir',38,350,.66,t,gesture=True);actor(im,'Sakib',273,341,.68,t);actor(im,'Riya',165,346,.69,t)
  if t<80.3:label(im,'পরিকল্পনা: ৭:৩০',45,165,(255,226,163,255),27)
  else:label(im,'১৫ মিনিট দেরি → ৭:৪৫',30,165,(255,226,163,255),27)
 elif 86.2<=t<95.1:
  entrance=min(2.8,max(0,t-86.2));travel=(entrance-2.8)*108
  actor(im,'Sakib',225+travel,310,.72,t,walk=1 if t<89 else 0,phase=(t-86.2)/1.2)
  actor(im,'Riya',105+travel,310,.72,t,walk=1 if t<89 else 0,phase=(t-86.2)/1.2)
  if t>=89:
   x=-190+min((t-89)*144,288);actor(im,'Tanvir',x,490,.52,t,walk=1 if t<91 else 0,phase=(t-89)/.65,gesture=t>91,emotion='panic',running=t<91)
   for i,n in enumerate(['Masud','Roni']):actor(im,n,260+i*95,445,.52,t,emotion='panic')
   # Wedding guests form a foreground barrier; Tanvir stops behind them.
   for i,n in enumerate(['Guest1','Guest2','Guest3']):actor(im,n,8+i*150,510,.50,t,gesture=(i==1))
  label(im,'৭:৪৫ PM',45,155,(255,222,160,255),29)
 elif 95.1<=t<95.8:
  # Insert the 4:3 recording into the hall projector before the close-up.
  projection=flash(t).crop((26,232,514,600)).resize((211,152),Image.Resampling.LANCZOS);im.alpha_composite(projection,(178,219))
  actor(im,'Sakib',275,435,.46,t,emotion='panic',sweat=True);actor(im,'Riya',160,438,.46,t,emotion='concern')
 elif 101.1<=t<106.6:
  if t<102.7:
   actor(im,'Sakib',230,300,.85,t,emotion='panic',sweat=True);actor(im,'Riya',85,305,.85,t,emotion='concern');label(im,'নিস্তব্ধ…',170,160,(255,228,180,255),30)
  else:
   x=-235+min((t-102.7)*142.5,384.75);actor(im,'Jabbar',x,240,.95,t,walk=1 if t<105.4 else 0,phase=(t-102.7)/1.2)
 elif 106.6<=t<111.2:
  actor(im,'Jabbar',115,210,1.18,t,'jabbar2',gesture=True,emotion='stern',prop='mic')
 elif 111.2<=t<115:
  actor(im,'Riya',50,270,1,t,emotion='concern')
  sit=max(0,min(1,(t-111.7)/.7));sit=sit*sit*(3-2*sit)
  d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((362,582,437,686),8,fill=(108,64,45,255),outline=(225,178,102,255),width=4);d.rectangle((367,684,377,740),fill=(86,52,40,255));d.rectangle((422,684,432,740),fill=(86,52,40,255))
  actor(im,'Sakib',250,320,.85,t,gesture=True,emotion='panic',sweat=True,sit=sit)
 else:
  im=Image.new('RGBA',(W,H),(20,14,25,255));d=ImageDraw.Draw(im,'RGBA');d.line((55,275,485,275),fill=(191,138,68),width=3);d.line((55,635,485,635),fill=(191,138,68),width=3)
  for s,y,c in [('স্যার কি মেয়েকে বিদায় দেবেন?',335,(255,224,184,255)),('নাকি জামাইকে?',410,(255,108,102,255)),('পর্ব ২ — আসছে শীঘ্রই',545,(248,210,127,255)),('কমেন্টে বলুন!',700,(255,255,255,255))]:
   a=text(s,36,c);im.alpha_composite(a,((W-a.width)//2,y))
 for a,b,s,c in SUB:
  if a<=t<b:caption(im,s,color=tuple(int(rig.CAST[c][0][i:i+2],16) for i in (1,3,5))+(255,) if c else None);break
 return im.convert('RGB')

def sound():
 n=D*SR;a=np.zeros(n,dtype='float32')
 for name,start in START.items():
  j=round(start*SR);v=VO[name];a[j:j+len(v)]+=v*.85
 # A low, simple synthesized wedding-comedy pulse, stopped before the projection.
 tt=np.arange(n)/SR; env=np.minimum(1,tt/.6)*np.minimum(1,np.maximum(0,(94.9-tt)/.6));env[(tt>=4.35)&(tt<5.4)]=0
 # Intentionally remove score underneath measured profanity pauses.
 for l,r in [(1.56,2.19),(39.09,39.64),(53.723,54.273),(98.763,99.313),(73.55,74.15)]:env[(tt>=l)&(tt<r)]=0
 freq=np.choose((tt/1.5).astype(int)%4,[130.81,164.81,196.,174.61]);pulse=(.5+.5*np.sin(2*np.pi*1.6*tt))*.004
 a+=(np.sin(2*np.pi*freq*tt)*pulse*env).astype('float32')
 def fx(at,v):
  j=int(at*SR);a[j:j+len(v)]+=v.astype('float32')
 rng=np.random.default_rng(2009)
 t=np.arange(int(.3*SR))/SR;fx(4.42,rng.normal(0,1,len(t))*.12*np.exp(-t*16)*np.sin(2*np.pi*(900*t-1900*t*t)))
 for at in [52.1,55.0,56.4,59.75]:
  t=np.arange(int(.36*SR))/SR;fx(at,.032*np.sin(2*np.pi*440*t)*np.sin(2*np.pi*480*t)*np.sin(np.pi*t/.36)**2)
 for at in [94.9]:
  t=np.arange(int(.08*SR))/SR;fx(at,.12*np.exp(-t*60)*np.sin(2*np.pi*530*t))
 # Isolated glass break after the shout, then near-silence under the teacher.
 t=np.arange(int(.58*SR))/SR;fx(101.25,.11*rng.normal(0,1,len(t))*np.exp(-t*8)*(np.sin(2*np.pi*2400*t)+np.sin(2*np.pi*3300*t))*.5)
 # Enforce five measured half-second comic rests at the final-mix level.
 for left,right in [(1.60,2.10),(39.12,39.62),(53.73,54.23),(73.60,74.10),(98.77,99.27)]:a[round(left*SR):round(right*SR)]=0
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())

def main():
 sound();out=ROOT/'bal-somaj-2009-part1-polished-1080x1920.mp4';cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(out)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(D*FPS):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%240==0:print('Rendered',i/FPS,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
