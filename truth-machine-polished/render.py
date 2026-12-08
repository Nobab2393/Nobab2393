"""Polished, natural-pace revision of the fictional truth-machine story."""
from pathlib import Path
import math,sys,subprocess,wave
import numpy as np
from PIL import Image,ImageOps,ImageDraw,ImageFont
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;SOURCE=ROOT/'truth-machine-production'
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'));sys.path.insert(0,str(P))
from hires import Surface,Sprite,Draw,new,SCALE
from typography import text,caption
from figures import actor,limb
W,H=540,960;FPS=24;SR=24000;FF=imageio_ffmpeg.get_ffmpeg_exe();RATE=1.0
BLUE=(48,122,202);WIFE=(156,77,115);DOCTOR=(211,219,214);BLACK=(51,60,70);RED=(185,54,66)
def S(t):return round(t*SR)
def Q(t):return round(t*FPS)/FPS
def ease(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
# Only low-level leading/trailing material is trimmed. Speech pitch is preserved by atempo.
NAMES=['hook','gift','doctor','wife','bank-war','collapse','break','confession','alien','end']
TRIM={}
for name in NAMES:
 with wave.open(str(SOURCE/(name+'.wav')),'rb') as f:
  assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,SR)
  d=f.getnframes()/f.getframerate()
 TRIM[name]=(0. if name=='collapse' else .18,d-.18)
def load(name):
 # Exact native-rate samples; no tempo or pitch processing.
 a,b=TRIM[name]
 with wave.open(str(SOURCE/(name+'.wav')),'rb') as f:
  raw=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
 return raw[S(a):S(b)].copy()

V={n:load(n) for n in NAMES}
# Original generated voices at native rate; brief breaks separate scenes.
START={};END={};cursor=Q(.16)
for n in NAMES:
 START[n]=cursor;END[n]=START[n]+len(V[n])/SR
 gap=3.25 if n=='alien' else (.32 if n in ('hook','gift','doctor','wife','bank-war','collapse','break','confession') else .18)
 cursor=Q(END[n]+gap+1/FPS)
D=Q(END['end']+.5+1/FPS)
assert all(END[a]<=START[b] for a,b in zip(NAMES,NAMES[1:])) and END['end']<=D

# Retiming of an event from the first edit to the new natural-pace timeline.
OLD={'hook':.08,'gift':5.,'doctor':20.25,'wife':24.5,'bank-war':39.2,'collapse':45.55,'break':54.3,'confession':62.4,'alien':67.4,'end':83.9}
def moved(t):
 name=next((n for n in reversed(NAMES) if OLD[n]<=t),'hook')
 if name=='alien' and t>=78:return min(START['end']-.12,END['alien']+.25)
 return START[name]+(t-OLD[name])*1.48

def plate(n):return Surface(ImageOps.fit(Image.open(SOURCE/(n+'.png')).convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
BG={n:plate(n) for n in ['stage','lab','court','hospital','home','bank','world','city','peace-city']}
def over(im,s,x,y,size=29,color=(250,244,229,255),maxwidth=450,center=False):
 a=text(s,size,color,maxwidth);im.alpha_composite(a,((x-a.width/2) if center else x,y));return a
def english(im,s,x,y,size=30,fill=(245,245,235,255),center=False,stroke=2):
 f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',round(size*SCALE));d=ImageDraw.Draw(im.image);bb=d.textbbox((0,0),s,font=f,stroke_width=stroke*SCALE);px=int((x-(bb[2]-bb[0])/SCALE/2 if center else x)*SCALE);d.text((px,y*SCALE),s,font=f,fill=fill,stroke_width=stroke*SCALE,stroke_fill=(8,11,18,255))
def badge(im,s,x=18,y=25,w=165):
 d=Draw(im);d.rounded_rectangle((x,y,x+w,y+47),6,fill=(6,14,22,235),outline=(88,214,224),width=2);english(im,s,x+w/2,y+7,24,center=True)
def flash(im,amount):im.alpha_composite(new('RGBA',(W,H),(255,235,227,round(max(0,min(amount,1))*210))))
def vol(name,t):
 k=S(t-START[name]);a=V[name]
 if k<0 or k>=len(a):return 0.
 v=a[max(0,k-400):min(len(a),k+400)];return float(np.sqrt(np.mean(v*v))) if len(v) else 0
def talk(name,t):
 v=vol(name,t);return 0 if v<.012 else (2 if v>.06 else 1)
def rawtime(name,t):return TRIM[name][0]+(t-START[name])*RATE
def character(im,x,y,sc,t,col=BLUE,mode='stand',say=None,phase=None,emotion='neutral',gender=None):
 # Subtle blink, breath and audio-driven gestures; not phoneme-aligned lip sync.
 v=vol(say,t) if say else 0;mouth=talk(say,t) if say else 0
 gesture=min(.65,v*5) if say and mode=='stand' else 0
 actor(im,x,y,sc,mode,t*.36 if phase is None else phase,col=col,mouth=mouth,emotion=emotion,blink=(t+len(str(col))*.19)%4.2<.12,gesture=gesture,gender=gender or ('feminine' if col==WIFE else 'male'))

def bubble(im,s,x,y,width=400):
 a=text(s,25,(26,30,34,255),width-20);d=Draw(im);d.rounded_rectangle((x,y,x+width,y+a.height+22),8,fill=(239,238,224,245),outline=(165,179,173),width=2);im.alpha_composite(a,(x+(width-a.width)/2,y+11))
def background(n,t,amount=.02):
 # Subtle moving camera perspective, while figures are independently animated.
 z=1+amount*(.5+.5*math.sin(t*.65));hw=W/(2*z);hh=H/(2*z)
 return BG[n].crop((W/2-hw,H/2-hh,W/2+hw,H/2+hh)).resize((W,H),Image.Resampling.LANCZOS)

def hook(t):
 im=background('stage',t);character(im,130,345,.82,t,col=BLACK,say='hook');d=Draw(im)
 # Live desk, independently shaking microphones and violent non-gory face glitch.
 d.rounded_rectangle((68,625,472,790),7,fill=(22,29,37),outline=(180,151,112),width=3)
 for i in range(4):
  x=125+i*95+3*math.sin(t*22+i);d.line((x,627,x+9,573),fill=(132,148,151),width=4);d.ellipse((x,561,x+19,579),fill=(39,44,53),outline=(167,183,180),width=2)
 if t>.7:
  xx=253+3*math.sin(t*35);d.line((xx,390,xx+6,442,xx-4,473),fill=(255,34,49),width=5)
  for i in range(5):
   y=370+i*29;d.rectangle((188+(int(t*20)+i)%3*7,y,351,y+4),fill=(255,57,69,175))
 english(im,'WHAT IF...?',270,135,46,(255,99,73,255),True,3);badge(im,'LIVE',22,24,106)
 return im

def gift(t):
 u=rawtime('gift',t)
 if u<5.5:
  im=background('lab',t);character(im,95,410,.70,t);d=Draw(im)
  d.rounded_rectangle((331,466,505,605),9,fill=(14,30,38),outline=(99,217,221),width=3);d.ellipse((390,505,446,561),fill=(239,57,76),outline=(251,185,149),width=2)
  if u>1.8:d.line((318,548,416,532),fill=(222,179,148),width=7)
  english(im,'TRUTH SIGNAL',270,125,28,(101,235,242,255),True)
 elif u<11:
  im=background('stage',t);character(im,150,396,.76,t,col=BLACK);english(im,'CORRUPTION: 0',270,160,30,(122,250,208,255),True);over(im,'কালো টাকার হিসাব স্বীকার',270,231,24,(242,230,196,255),440,True)
 elif u<15:
  im=background('peace-city',t);character(im,120,445,.72,t);english(im,'TRUTH ONLINE',270,160,29,(117,246,222,255),True)
 elif u<18.1:
  im=background('court',t);character(im,138,418,.75,t,col=RED,say='gift',emotion='stern');bubble(im,'হ্যাঁ, আমিই ওকে মেরেছি!',50,171,440)
 else:
  im=background('peace-city',t);character(im,24,455,.66,t);character(im,280,455,.66,t,col=(128,101,141),say='gift',emotion='stern');bubble(im,'লিও, আমি তোর সাফল্য সহ্য করতে পারি না।',35,150,470)
  if u>20:badge(im,'BLOCKED',170,325,195)
 badge(im,'DAY 1')
 return im

def doctor(t):
 im=background('hospital',t);badge(im,'DAY 3');character(im,60,375,.70,t,col=DOCTOR,say='doctor',emotion='worried');character(im,270,500,.43,t,col=(91,165,163),mode='fall',phase=t*.4,emotion='worried')
 if rawtime('doctor',t)>1.6:bubble(im,'তোমার কোনো চান্স নেই!',35,160,470)
 return im

def wife(t):
 im=background('home',t);u=rawtime('wife',t)
 if 12.4<=u<15.0:
  # An animated reaction insert holds the emotional break without hiding the full figure.
  character(im,113,270,1.03,t,col=WIFE,emotion='sad')
  d=Draw(im);shake=3*math.sin(t*13);d.line((270+shake,130,243+shake,185,278+shake,225,250+shake,268),fill=(255,118,133),width=4)
  d.polygon([(196,205),(270,275),(344,205),(329,166),(299,162),(270,186),(241,162),(211,166)],outline=(250,100,113),fill=(93,35,49),width=3)
  for k in range(5):
   x=110+k*85+(t*14)%30;y=140+k*28+(t*35)%100;d.line((x,y,x+9,y+18),fill=(198,222,233),width=2)
  return im
 character(im,30,430,.73,t,say='wife' if 5.62<u<11.65 else None,emotion='sad' if u>11.65 else 'worried')
 retreat=25*ease((u-11.65)/1.5);moving=11.65<u<13.15
 character(im,285+retreat,430,.73,t,col=WIFE,mode='run' if moving else 'stand',phase=(u-11.65)*.65,emotion='sad' if u>5.62 else 'worried')
 d=Draw(im)
 # Restricting chain around his throat breaks as he blurts out the truth.
 if 2.8<u<11.4:
  for i in range(5):d.ellipse((163+i*8,493,176+i*8,505),outline=(245,206,113),width=3)
 if u>5.8 and u<12:bubble(im,'আমি তোমাকে কোনোদিনই ভালোবাসিনি!',29,140,480)
 if u>11.5:
  x=270;d.line((x,155,x-25,190,x+12,220,x-17,256),fill=(255,110,119),width=4)
  d.polygon([(210,215),(270,270),(330,215),(315,187),(290,184),(270,205),(250,184),(225,187)],outline=(247,99,112),fill=(88,34,47),width=3)
 return im

def bankwar(t):
 u=rawtime('bank-war',t)
 if u<5.15:
  im=background('bank',t);badge(im,'DAY 5');character(im,125,422,.75,t,col=BLACK,say='bank-war',emotion='worried');bubble(im,'আমাদের ভল্টে কোনো টাকা নেই!',32,175,475)
 else:
  im=background('city',t);badge(im,'DAY 7');character(im,25,438,.66,t,col=RED,say='bank-war',emotion='stern');character(im,285,438,.66,t,col=(82,107,165));bubble(im,'আমরা তোমাদের ঘৃণা করি এবং ধ্বংস করব!',22,163,495)
 return im

def collapse(t):
 im=background('city',t);badge(im,'DAY 7');d=Draw(im)
 for i in range(4):
  motion=(t-START['collapse'])*(28+i*5);x=(20+i*128+motion)%660-65
  character(im,x-15,470+.6*(i%2)*35,.45,t,col=RED if i%2==0 else (75,97,159),mode='run',phase=t*(1.4+i*.1),emotion='stern')
  if (int(t*4)+i)%3==0:d.line((x+50,535,x+90,490),fill=(255,133,73),width=4)
 # Faint flashing alarm light reinforces the nuclear siren cue.
 if int(t*3)%2==0:d.ellipse((433,94,475,136),outline=(238,78,75),width=3)
 for i in range(8):
  x=i*68;h=25+50*(.5+.5*math.sin(t*8+i));d.polygon([(x,800),(x+20,800-h),(x+38,800)],fill=(250,80+int(i*9),37))
 english(im,'WORLD ALERT',270,142,32,(255,100,100,255),True)
 return im

def lever(im,t):
 d=Draw(im);d.rounded_rectangle((20,160,520,385),12,fill=(8,16,23,245),outline=(227,88,92),width=3);english(im,'SYSTEM LOCKED',270,182,36,(255,95,98,255),True)
 over(im,'সত্য না বললে বন্ধ হবে না',270,270,28,(241,226,208,255),450,True)

def breakscene(t):
 u=rawtime('break',t)
 if u<3.3:
  im=background('city',t);character(im,125,430,.78,t,mode='run',phase=t*2.5)
 elif u<6.8:
  im=background('lab',t);character(im,75,450,.73,t);lever(im,t)
 else:
  im=background('world',t);d=Draw(im);d.rectangle((10,100,530,835),outline=(216,232,225),width=7)
  character(im,125,305,.95,t,mode='grip',phase=t*.8)
  # Draw connecting sleeves and hands to the screen border.
  limb(d,[(139,383),(75,380),(23,365)],BLUE,15);limb(d,[(396,383),(463,380),(517,365)],BLUE,15)
  for x in (23,517):d.ellipse((x-11,354,x+11,376),fill=(231,181,156),outline=(14,19,25),width=2)
  english(im,'LET ME LIE!',270,165,38,(255,218,112,255),True,3)
 return im

def confession(t):
 im=background('lab',t);character(im,116,405,.84,t,say='confession',emotion='sad');lever(im,t)
 # Emotional droplets and mouth changes; actor remains in a full-body composition.
 d=Draw(im)
 for x in (229,256):
  yy=475+(t*20)%20;d.ellipse((x,yy,x+4,yy+8),fill=(107,202,246))
 return im

def alien(t):
 im=background('lab',t);character(im,105,440,.74,t,emotion='worried');d=Draw(im)
 # Fictional alien/AI smile appears on the monitor, animated pulse and scan lines.
 pulse=.5+.5*math.sin(t*6);d.rounded_rectangle((253,109,514,378),14,fill=(8,20,29,245),outline=(76,221,210),width=3)
 d.ellipse((287,141,480,334),fill=(23,74+int(25*pulse),88),outline=(115,246,221),width=3)
 for x in (340,420):d.ellipse((x-12,205,x+12,225),fill=(131,251,224))
 d.arc((325,213,443,290),10,170,fill=(132,251,224),width=5)
 for i in range(4):d.line((270,155+i*47+(t*25)%20,495,155+i*47+(t*25)%20),fill=(107,213,204),width=1)
 return im

def destruction(t):
 im=background('city',t);d=Draw(im);u=(t-END['alien'])/(START['end']-END['alien']);r=45+320*ease(min(1,u*2))
 d.ellipse((270-r,500-r,270+r,500+r),fill=(245,139+int(15*math.sin(t*9)),63),outline=(255,217,124),width=7)
 # Animated expanding rings, sparks and drifting ash continue through the blast.
 for i in range(3):
  rr=55+((t*210+i*125)%380);d.ellipse((270-rr,500-rr,270+rr,500+rr),outline=(255,190+10*i,88+16*i),width=3)
 for i in range(20):
  x=(i*79+int(t*52)*(1+i%3))%540;y=(i*113+int(t*97)*(1+i%2))%920
  d.line((x,y,x+6,y-13),fill=(255,223,143),width=2)
 if u>.35:
  # A stylized skeleton outline, not photographic gore.
  d.ellipse((238,581,302,645),outline=(215,220,206),width=6);d.line((270,645,270,731),fill=(215,220,206),width=6)
  for y in (662,678,694):d.line((246,y,294,y),fill=(215,220,206),width=4)
  d.line((270,724,237,778),fill=(215,220,206),width=5);d.line((270,724,303,778),fill=(215,220,206),width=5)
 return im

def endcard(t):
 im=new('RGBA',(W,H),(8,13,23,255));d=Draw(im)
 for y,no,lines in [(77,'১',['১০০% সত্যি','সম্পর্ক ভাঙুক, সমাজ ধ্বংস হোক']),(215,'২',['সুন্দর মিথ্যা','শান্তির জীবন, কিন্তু ভণ্ডামি']),(353,'৩',['বর্তমান পৃথিবী','সত্য-মিথ্যার ব্যালেন্স'])]:
  pulse=1. if int(t*3)%2 else .8;edge=(round(100*pulse),round(230*pulse),round(223*pulse))
  d.rounded_rectangle((20,y,520,y+115),10,fill=(19,30,39),outline=edge,width=3);d.ellipse((34,y+32,83,y+81),fill=(168,48,62),outline=(247,177,166),width=2);over(im,no,58,y+39,29,(255,246,232,255),45,True)
  for i,s in enumerate(lines):over(im,s,103,y+20+i*42,27,(242,243,229,255),388)
 character(im,164,505,.70,t,mode='pray')
 # Half smile, half tear on the end-card face.
 d=Draw(im);d.arc((255,568,277,583),0,90,fill=(14,19,25),width=2);d.ellipse((278,562,283,572),fill=(106,207,248))
 return im

# Anchors refer to source clip seconds, then map through the exact atempo rate.
CUES={
'hook':[(.18,1.25,'কী হতো...'),(1.25,7.30,'যদি দুনিয়ার সব মানুষ হঠাৎ মিথ্যা বলার ক্ষমতা চিরতরে হারিয়ে ফেলত?!')],
'gift':[(.18,1.6,'ডে-ওয়ান!'),(1.6,5.2,'লিও মানবজাতিকে দিল পরম সত্যের উপহার!'),(5.2,7.4,'কোনো ভণ্ডামি নেই,'),(7.4,10.9,'অপরাধীরা নিজ মুখে ধরা পড়ছে, অসৎ রাজনীতি শেষ!'),(10.9,14.6,'দুনিয়া এক রাতেই যেন স্বর্গে পরিণত হলো!'),(14.6,18.0,'খুনি: “হ্যাঁ, আমিই ওকে মেরেছি!”'),(18.0,22.58,'বন্ধু: “লিও, আমি তোর সাফল্য সহ্য করতে পারি না।”')],
'doctor':[(.18,1.5,'ডে-থ্রি।'),(1.5,6.22,'ডাক্তার: “তোমার কোনো চান্স নেই, তুমি কাল সকালেই মারা যাচ্ছ!”')],
'wife':[(.18,3.55,'লিও বলতে চাইল, “সব ঠিক হয়ে যাবে।”'),(3.55,5.62,'কিন্তু তার মুখ দিয়ে বের হলো—'),(5.62,8.7,'“আমি তোমাকে কোনোদিনই ভালোবাসিনি,'),(8.7,11.65,'শুধু একাকীত্ব কাটাতে বিয়ে করেছিলাম!”'),(11.65,15.55,'টুইস্ট! লিও বুঝতে পারল না...'),(15.55,21.78,'মানুষ সত্য দিয়ে নয়, ছোট ছোট মিথ্যা আর সান্ত্বনা দিয়ে সম্পর্ক টিকিয়ে রাখে!')],
'bank-war':[(.18,1.35,'ডে-ফাইভ।'),(1.35,5.1,'ব্যাংক ম্যানেজার: “আমাদের ভল্টে কোনো টাকা নেই!”'),(5.1,6.4,'ডে-সেভেন।'),(6.4,9.42,'“আমরা তোমাদের ঘৃণা করি এবং ধ্বংস করব!”')],
'collapse':[(0,1.5,'ডে-সেভেন!'),(1.5,4.4,'সমাজ পুরোপুরি চূর্ণবিচূর্ণ!'),(4.4,8.25,'কূটনীতি শেষ, রাস্তায় রক্তগঙ্গা...'),(8.25,12.78,'এক টুকরো মিথ্যার অভাবে পুরো পৃথিবী এখন ছাই হওয়ার মুখে!')],
'break':[(.18,1.75,'লিও আর পারছে না!'),(1.75,3.85,'সে মিথ্যা ফিরিয়ে আনতে চায়!'),(3.85,5.65,'কিন্তু সার্ভার বলল—'),(5.65,8.25,'সিস্টেম অফ করতে হলে লিওকে'),(8.25,12.02,'তার জীবনের সবচেয়ে নোংরা সত্যটা সবার সামনে বলতে হবে!')],
'confession':[(.18,3.5,'“আমি পৃথিবী বাঁচানোর জন্য এই সত্যের মেশিন বানাইনি...'),(3.5,7.38,'আমি শুধু জানতে চেয়েছিলাম আমার ক্রাশ আমাকে ভালোবাসে কি না!”')],
'alien':[(.18,1.3,'চূড়ান্ত সত্য!'),(1.3,4.25,'এই টেকনোলজি কোনো আবিষ্কার ছিল না...'),(4.25,6.75,'এটা ছিল এক ভিনগ্রহের ফাঁদ!'),(6.75,10.6,'কোনো সভ্যতাকে ধ্বংস করতে কোনো যুদ্ধের প্রয়োজন হয় না—'),(10.6,12.25,'শুধু তাদের মুখ থেকে মিথ্যা কেড়ে নিলেই'),(12.25,15.46,'তারা নিজেরাই নিজেদের ধ্বংস করে দেয়!')],
'end':[(.18,4.45,'সত্যিই যদি দুনিয়া এমন হয়ে যায়, তুমি কোন পৃথিবীতে বাঁচতে চাইতে?'),(4.45,9.02,'কমেন্টে ১, ২ নাকি ৩ লিখে ডিবেট শুরু করো এখনই!')],
}
def cues():
 for n,parts in CUES.items():
  for a,b,s in parts:yield START[n]+(a-TRIM[n][0])/RATE,min(END[n],START[n]+(b-TRIM[n][0])/RATE),s
def cap(t):
 for a,b,s in cues():
  if a<=t<b:return s
 return None

def frame(t):
 if t<START['gift']:im=hook(t)
 elif t<START['doctor']:im=gift(t)
 elif t<START['wife']:im=doctor(t)
 elif t<START['bank-war']:im=wife(t)
 elif t<START['collapse']:im=bankwar(t)
 elif t<START['break']:im=collapse(t)
 elif t<START['confession']:im=breakscene(t)
 elif t<START['alien']:im=confession(t)
 elif t<END['alien']:im=alien(t)
 elif t<START['end']:im=destruction(t)
 else:im=endcard(t)
 s=cap(t)
 if s:caption(im,s,y=871 if t>=START['end'] else 837,size=30 if t>=START['end'] else 33)
 return im.convert('RGB')

def audio():
 n=S(D);a=np.zeros(n,dtype='float32');tt=np.arange(n)/SR;rng=np.random.default_rng(90009)
 def add(at,v,g=1):
  k=S(at);end=min(n,k+len(v));a[k:end]+=v[:end-k]*g
 for name in NAMES:add(START[name],V[name],.81)
 # Original 152 BPM synthesized cyber/phonk pattern, no sampled recordings.
 beat=60/152;gate=np.clip(tt/.18,0,1)*np.clip((D-tt)/.5,0,1);notes=[55,61.735,73.416,65.406];freq=np.array(notes)[(tt/(beat*4)).astype(int)%4]
 phase=np.cumsum(2*np.pi*freq/SR);env=np.exp(-((tt%beat)/beat)*3);a+=(gate*(.004*np.sin(phase)*env+.0015*np.sin(phase*2)*env)).astype('float32')
 for j in range(int(D/beat)+1):
  t=j*beat;z=np.arange(S(.17))/SR
  if j%2==0:add(t,.012*np.sin(2*np.pi*(90*z-180*z*z))*np.exp(-z*20))
  else:add(t,.005*rng.normal(size=len(z))*np.exp(-z*34))
  h=np.arange(S(.025))/SR;add(t+beat*.5,.003*rng.normal(size=len(h))*np.exp(-h*130))
 # Ticking, glitches, impacts, shatter, warning alarm, explosion.
 z=np.arange(S(3.0))/SR;siren=.010*np.sin(2*np.pi*(570*z+25*np.sin(2*np.pi*.45*z)))*np.sin(np.pi*z/3)**2
 add(START['collapse']+2.0,siren)
 for j in range(math.ceil(D/.5)):
  z=np.arange(S(.025))/SR;add(j*.5,.0045*rng.normal(size=len(z))*np.exp(-z*100))
 for t in (.45,1.3,5,15.0,18.1,20.25,24.5,28.2,39.2,42.6,45.55,54.3,57,62.4,67.4,78,83.9):
  z=np.arange(S(.23))/SR;add(moved(t),.010*rng.normal(size=len(z))*np.sin(np.pi*z/.23)**2)
 for t in (1.2,28.5,45.7,57.5,78.2):
  z=np.arange(S(.52))/SR;add(moved(t),.017*rng.normal(size=len(z))*np.exp(-z*8)*np.sin(2*np.pi*2400*z))
 for t in (54.7,55.4,56.1):
  z=np.arange(S(.20))/SR;add(moved(t),.012*np.sin(2*np.pi*720*z)*np.sin(np.pi*z/.2)**2)
 print('PCM peak',float(np.max(np.abs(a))),flush=True)
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-.98,.98)*32767).astype('<i2').tobytes())
def subtitles():
 def ts(sec):
  ms=round(sec*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02},{ms:03}'
 with (ROOT/'truth-machine-polished-bangla.srt').open('w',encoding='utf8') as f:
  for i,(a,b,s) in enumerate(cues(),1):f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')
def main():
 print('Clip timing',[(n,round(START[n],2),round(END[n],2)) for n in NAMES],flush=True);audio();subtitles();out=ROOT/'truth-machine-polished-1080x1920.mp4'
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-threads','4','-preset','slow','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t',str(D),str(out)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%240==0:print('Rendered',i/FPS,'/',D,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
