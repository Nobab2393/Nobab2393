"""বন্ধ দরজা: dressed 2D stickman suspense, staged in first-person POV."""
from pathlib import Path
import math,sys,subprocess,wave,importlib.util
import numpy as np
from PIL import Image,ImageDraw,ImageOps,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;SOURCE=ROOT/'bondho-dorja-production'
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
import hires
from hires import Surface,Sprite,Draw,new,SCALE
from typography import text,caption,label
spec=importlib.util.spec_from_file_location("bondho_rig",P/"rig.py");rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
W,H=540,960;FPS=24;SR=24000;FF=imageio_ffmpeg.get_ffmpeg_exe()
def q(t):return round(t*FPS)/FPS
def S(t):return round(t*SR)
def load(n):
 with wave.open(str(SOURCE/(n+'.wav')),'rb') as f:
  assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,SR)
  return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
V={n:load(n) for n in ['hook','setup','choices','prefix','closing','wife','lawyer','whisper','laugh']}
# Replace the natural inter-sentence gap with the specifically requested 1.5s silence
# immediately before the wife's second question, without dropping either sentence.
_v=V['wife'];V['wife']=np.concatenate((_v[:S(2.50)],np.zeros(S(1.50),dtype='float32'),_v[S(3.00):]))
START={'hook':q(.20),'whisper':q(8.80),'setup':q(13.20),'choices':q(27.0),'wife':q(38.75),'lawyer':q(45.5),'prefix':q(56.75),'closing':q(61.5)}
COUNT=q(34.25);FREEZE=q(36.25);OPEN=q(37.25);WIFE=q(38.75);WIFE_GAP_START=WIFE+2.5;WIFE_GAP_END=WIFE_GAP_START+1.5;CERT=q(44.25);CERT_END=q(45.25);PREFIX_END=START['prefix']+len(V['prefix'])/SR
START['closing']=PREFIX_END+2.0;CLOSE=START['closing'];CARD=q(68.5);LOOP=q(75.0);D=q(76.0)
assert abs((CLOSE-PREFIX_END)-2.0)<1e-6

def fit(name):return Surface(ImageOps.fit(Image.open(SOURCE/(name+'.png')).convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
HALL=fit('hallway');ROOM=fit('bedroom')
def ease(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
def pulse(a,b,t):return ease((t-a)/.4)*(1-ease((t-b+.4)/.4))
def energy(n,t):
 if n not in START:return 0.
 k=S(t-START[n]);v=V[n]
 if k<0 or k>=len(v):return 0.
 a=v[max(0,k-480):min(len(v),k+480)]
 return float(np.sqrt(np.mean(a*a))) if len(a) else 0.

def over(im,s,x,y,size=27,color=(245,237,225,255),maxwidth=450,center=False):
 a=text(s,size,color,maxwidth);im.alpha_composite(a,((x-a.width/2) if center else x,y));return a

def back(im,zoom=1,dx=0,dy=0):
 if zoom<=1:return im
 hw=W/(zoom*2);hh=H/(zoom*2);return im.crop((W/2-hw+dx,H/2-hh+dy,W/2+hw+dx,H/2+hh+dy)).resize((W,H),Image.Resampling.LANCZOS)

def hall(t,loop=False):
 im=HALL.copy();d=Draw(im)
 # The wheel track ends at the stranger's polished shoes; it is a rewatch clue.
 d.line((370,744,390,723,407,709,419,693),fill=(81,94,98,125),width=2)
 d.line((376,748,396,727,413,713,425,697),fill=(81,94,98,115),width=2)
 for x,y in ((349,739),(391,750)):
  # Recognizable polished men's shoes with laces, toe cap and sole, not empty outlines.
  d.ellipse((x-23,y+12,x+30,y+24),fill=(4,7,11,155))
  d.polygon([(x-20,y+10),(x-14,y-2),(x-3,y-4),(x+4,y+3),(x+17,y+3),(x+27,y+10),(x+25,y+18),(x-18,y+19),(x-22,y+16)],fill=(40,43,46),outline=(147,151,148),width=2)
  d.line((x-18,y+17,x+24,y+17),fill=(107,110,109),width=2)
  d.line((x+13,y+5,x+13,y+14),fill=(93,95,96),width=1)
  for z in (-7,-2,3):d.line((x+z-2,y+4,x+z+2,y+8),fill=(152,155,151),width=1)
 # Two separate soft shadows pass over the narrow amber gap.
 if 2.0<t<25.0:
  # Soft, independently moving shadows across the yellow slit and floor.
  shadow=new('RGBA',(W,H));sd=Draw(shadow)
  x=204+15*math.sin(t*.92);x2=284+17*math.sin(t*.78+2)
  sd.polygon([(x,711),(x+12,711),(x+31,735),(x-13,735)],fill=(4,7,10,175))
  sd.polygon([(x2,711),(x2+11,711),(x2+26,735),(x2-11,735)],fill=(4,7,10,170))
  im.alpha_composite(Surface(shadow.image.filter(ImageFilter.GaussianBlur(3*SCALE))));d=Draw(im)
 d.rounded_rectangle((414,64,504,108),6,fill=(8,13,20,210),outline=(115,139,150),width=1)
 over(im,'১০:১০',459,74,28,(220,230,229,255),center=True)
 # Open the apartment entrance silently into this same hallway.
 if not loop and t<.8:
  edge=90*(1-ease(t/.8));d.polygon([(0,0),(edge,0),(edge*.8,960),(0,960)],fill=(13,17,24,255))
 return im

def arm(im,side,progress=1,t=0):
 d=Draw(im);p=ease(progress);bob=math.sin(t*3.1)*2.3
 if side=='knob':
  shoulder=(530,1040);elbow=(440,750);hand=(350+25*(1-p),475+80*(1-p)+bob)
 elif side=='listen':
  shoulder=(570,1000);elbow=(445,790);hand=(390,680+bob)
 else:
  shoulder=(235,1030);elbow=(170,780);hand=(150,605+bob)
 d.line((shoulder,elbow,hand),fill=(9,14,22),width=58,joint='curve');d.line((shoulder,elbow,hand),fill=(53,72,88),width=45,joint='curve')
 d.ellipse((hand[0]-21,hand[1]-17,hand[0]+21,hand[1]+17),fill=(187,145,125),outline=(12,16,22),width=3)

def phone(im,mode,x=112,y=355,scale=1):
 d=Draw(im);w=270*scale;h=350*scale
 d.rounded_rectangle((x,y,x+w,y+h),15*scale,fill=(13,18,27),outline=(155,165,165),width=3)
 d.rounded_rectangle((x+12*scale,y+18*scale,x+w-12*scale,y+h-18*scale),9*scale,fill=(224,230,224))
 if mode=='message':
  over(im,'অচেনা নম্বর',x+25*scale,y+45*scale,27*scale,(34,44,48,255),220*scale)
  d.rounded_rectangle((x+20*scale,y+112*scale,x+w-20*scale,y+182*scale),8*scale,fill=(187,203,198))
  over(im,'ভেতরে ঢুকো না।',x+w/2,y+131*scale,27*scale,(18,28,31,255),220*scale,True)
 elif mode=='record':
  d.rectangle((x+20*scale,y+38*scale,x+w-20*scale,y+260*scale),fill=(26,38,45))
  # Actual door appears in the recording preview, instead of an empty screen.
  preview=HALL.image.crop((180*SCALE,215*SCALE,360*SCALE,660*SCALE)).resize((round((w-40*scale)*SCALE),round(222*scale*SCALE)),Image.Resampling.LANCZOS)
  im.alpha_composite(Sprite(preview),(x+20*scale,y+38*scale));d=Draw(im)
  d.ellipse((x+28*scale,y+48*scale,x+43*scale,y+63*scale),fill=(222,59,61));over(im,'REC',x+50*scale,y+47*scale,20*scale,(255,239,232,255),130*scale)
  d.ellipse((x+w/2-21*scale,y+284*scale,x+w/2+21*scale,y+326*scale),fill=(208,45,47),outline=(255,255,255),width=2)
 else:
  over(im,'অচেনা নম্বর',x+24*scale,y+48*scale,25*scale,(34,44,48,255),220*scale)
  for s,dy in [('আমি আজ থেকে',120),('আর তোমার স্ত্রী নই।',162)]:over(im,s,x+w/2,y+dy*scale,26*scale,(21,31,34,255),230*scale,True)
  d.line((x+20*scale,y+218*scale,x+w-20*scale,y+218*scale),fill=(112,132,129),width=1)
  over(im,'ভেতরে ঢুকো না।',x+w/2,y+242*scale,24*scale,(65,85,82,255),220*scale,True)

def actor(im,name,x,y,scale,t,speech=None,hidden=False,sit=0,prop=None,case_open=0):
 vol=energy(speech,t) if speech else 0;mouth=0 if vol<.008 else (2 if vol>.05 else 1)
 if hidden:mouth=0
 gesture=.15+.1*math.sin(t*1.7)+.25*min(1,vol*12)
 bob=1.4*math.sin(t*1.4+len(name));lean=2.2*math.sin(t*1.2+len(name))
 # For the large last close-up, draw the rig at triple its usual internal
 # resolution; restore global scale immediately for the rest of the composition.
 factor=3 if name=='Wife' and scale>2 else 1
 oldscale=hires.SCALE;oldrig=rig.SCALE
 try:
  hires.SCALE=SCALE*factor;rig.SCALE=SCALE*factor
  a=rig.draw(name,phase=t/3,mouth=mouth,blink=(t+len(name)*.23)%4<.11,gesture=gesture,bob=bob,sit=sit,emotion='stern',head_lean=lean,prop=prop,case_open=case_open)
 finally:
  hires.SCALE=oldscale;rig.SCALE=oldrig
 if hidden:
  # Wife's face remains a back-of-head silhouette until the final close-up.
  d=ImageDraw.Draw(a);cx=(170+lean)*2;cy=(131+bob+50*sit)*2
  d.ellipse((cx-91,cy-91,cx+91,cy+91),fill=(34,32,44),outline=(12,18,28),width=10)
  d.pieslice((cx-97,cy-96,cx+97,cy+67),180,360,fill=(39,31,38))
 a=a.resize((round(a.width*scale/factor),round(a.height*scale/factor)),Image.Resampling.LANCZOS)
 im.alpha_composite(Sprite(a),(x,y))

def papers(im):
 d=Draw(im);d.polygon([(328,602),(426,593),(444,616),(344,627)],fill=(216,210,193),outline=(87,83,78),width=1)
 d.polygon([(358,626),(462,617),(468,642),(365,651)],fill=(206,200,183),outline=(87,83,78),width=1)
 d.rounded_rectangle((347,578,385,594),3,fill=(27,34,37),outline=(116,130,128),width=1)
 over(im,'▶',354,579,13,(151,190,171,255),22)

def seated_wife(im,t):
 d=Draw(im);v=energy('wife',t);bob=1.5*math.sin(t*1.5);g=min(1,v*13)
 # Bent upper/lower legs, long sari and sleeved arms make the seated pose explicit.
 d.line((329,522,312,553,312,599),fill=(14,18,27),width=16,joint='curve');d.line((329,522,312,553,312,599),fill=(48,39,54),width=11,joint='curve')
 d.line((348,522,367,552,367,601),fill=(14,18,27),width=16,joint='curve');d.line((348,522,367,552,367,601),fill=(48,39,54),width=11,joint='curve')
 d.line((305,600,322,600),fill=(32,29,35),width=8);d.line((360,602,377,602),fill=(32,29,35),width=8)
 d.polygon([(319,437+bob),(358,437+bob),(355,521),(373,550),(307,550),(316,521)],fill=(104,81,105),outline=(15,18,27),width=4)
 d.line((325,444+bob,355,532),fill=(212,170,92),width=4)
 for side in (-1,1):
  start=(339+side*20,445+bob);elbow=(339+side*33,483+bob);hand=(339+side*(38+3*g),514-8*g+bob)
  d.line((start,elbow,hand),fill=(15,18,27),width=12,joint='curve');d.line((start,elbow,hand),fill=(104,81,105),width=8,joint='curve');d.ellipse((hand[0]-5,hand[1]-5,hand[0]+5,hand[1]+5),fill=(187,145,125),outline=(15,18,27),width=1)
 d.line((339,437+bob,339,416+bob),fill=(190,149,128),width=7)
 # Visible in a wide seated shot; the first face close-up is reserved for the end.
 d.ellipse((313,367+bob,365,419+bob),fill=(191,149,128),outline=(14,18,27),width=3)
 d.pieslice((311,365+bob,367,416+bob),180,345,fill=(72,45,44));d.ellipse((356,378+bob,365,405+bob),fill=(72,45,44))
 blink=(t+.7)%4.1<.11
 for ex in (329,349):
  d.line((ex-4,387+bob,ex+4,386+bob),fill=(25,23,29),width=1.5)
  if blink:d.line((ex-3,394+bob,ex+3,394+bob),fill=(20,22,29),width=2)
  else:d.ellipse((ex-2,392+bob,ex+2,396+bob),fill=(20,22,29))
 if v>.045:d.ellipse((335,402+bob,343,410+bob),fill=(22,22,28))
 elif v>.008:d.ellipse((336,403+bob,342,408+bob),fill=(22,22,28))
 else:d.line((334,406+bob,344,406+bob),fill=(22,22,28),width=2)

def room(t):
 im=ROOM.copy()
 # Subtle contact shadow anchors the standing lawyer to the floor.
 d=Draw(im);d.ellipse((88,738,170,751),fill=(24,25,26,255))
 # Lawyer is planted on the floor; wife's knees bend over the sofa edge.
 opening=ease((t-START['lawyer']-.35)/.9) if t>=START['lawyer'] else 0
 actor(im,'Lawyer',10,435,.63,t,'lawyer' if START['lawyer']<=t<START['lawyer']+len(V['lawyer'])/SR else None,prop='briefcase',case_open=opening)
 seated_wife(im,t);papers(im);return im

def certificate():
 im=new('RGBA',(W,H),(13,20,28,255));d=Draw(im)
 # Paper shadow, inset rules, seal and signature details; no invented names.
 d.rounded_rectangle((50,205,506,757),5,fill=(4,8,13,170))
 d.rounded_rectangle((42,195,498,747),5,fill=(232,225,204),outline=(161,145,107),width=3)
 d.rectangle((55,208,485,734),outline=(163,150,120),width=2)
 d.rectangle((62,215,478,727),outline=(196,182,147),width=1)
 for x in range(81,467,13):d.line((x,226,x+5,226),fill=(195,180,146),width=1)
 d.ellipse((247,236,293,282),outline=(158,140,102),width=2)
 d.line((258,259,282,259),fill=(158,140,102),width=2)
 over(im,'বিবাহ সনদ',270,305,37,(30,35,36,255),400,True)
 d.line((112,354,428,354),fill=(170,155,125),width=1)
 for s,y,size in [('বর: তুমি',392,34),('কনে: অন্য এক নারী',459,32),('তারিখ: ৩ বছর আগে',526,29)]:over(im,s,270,y,size,(30,35,36,255),400,True)
 d.line((104,629,266,629),fill=(142,131,111),width=1);over(im,'স্বাক্ষর',185,638,18,(101,96,85,255),120,True)
 d.ellipse((357,612,433,688),outline=(152,75,67),width=3);d.ellipse((364,619,426,681),outline=(152,75,67),width=1);over(im,'সনদ',395,635,21,(141,64,58,255),62,True)
 return im

CERT_IMAGE=certificate()

def choice(t):
 # Two first-person views side by side; both actions converge on the same reveal.
 visual=FREEZE if FREEZE<=t<OPEN else t
 bg=HALL.image;mid=Surface(bg.crop((135*SCALE,0,405*SCALE,H*SCALE)))
 im=new('RGBA',(W,H),(8,13,20,255));im.alpha_composite(mid,(0,0));im.alpha_composite(mid,(270,0));d=Draw(im);d.line((270,0,270,960),fill=(182,73,75),width=3)
 # Sleeved POV arm A reaches for the door; B holds a recording phone.
 tremor=2*math.sin(visual*2.6)
 d.line((0,780,70,670,190,535+tremor),fill=(11,17,23),width=40,joint='curve');d.line((0,780,70,670,190,535+tremor),fill=(53,72,88),width=31,joint='curve')
 d.ellipse((178,524+tremor,207,548+tremor),fill=(190,149,127),outline=(10,15,21),width=2)
 wobble=1.5*math.sin(visual*2);phone(im,'record',x=327,y=450+wobble,scale=.57)
 d.line((540,835,488,775,457,670),fill=(11,17,23),width=35,joint='curve');d.line((540,835,488,775,457,670),fill=(53,72,88),width=26,joint='curve')
 d.ellipse((446,653,470,676),fill=(190,149,127),outline=(10,15,21),width=2)
 for s,x in [('A: ঢুকব',135),('B: রেকর্ড করব',405)]:
  a=text(s,28,(255,109,100,255),235);d.rounded_rectangle((x-a.width/2-12,205,x+a.width/2+12,252),8,fill=(12,16,23,230),outline=(214,95,91),width=2);im.alpha_composite(a,(x-a.width/2,217))
 if t>=COUNT:
  number=3 if t<COUNT+1 else (2 if t<COUNT+2 else 1)
  d.ellipse((224,98,316,190),fill=(8,13,20,235),outline=(227,91,88),width=3);over(im,str(number),270,111,48,(245,235,219,255),70,True)
 return im

def wife_close(t):
 im=back(ROOM.copy(),1.045);actor(im,'Wife',-274,10,3.2,t,hidden=False);return im

def cap(t):
 for n in ['hook','whisper','setup','choices','wife','lawyer','prefix','closing']:
  u=t-START[n]
  if 0<=u<len(V[n])/SR:
   if n=='hook':return 'অফিস থেকে একদিন আগে ফিরলে।' if u<2.25 else ('বেডরুমের দরজা ভেতর থেকে বন্ধ…' if u<4.8 else 'আর ভেতরে স্ত্রীর হাসির সঙ্গে একজন পুরুষের কণ্ঠ।')
   if n=='whisper':return 'আজই শেষ করতে হবে… ও কিছু টের পাওয়ার আগে।'
   if n=='setup':return 'সাত বছরের বিয়ে।' if u<2.25 else ('ও কখনো তোমার কাছে কিছু লুকায়নি, অন্তত তুমি তাই ভাবতে।' if u<8.85 else 'আজ প্রথমবার, দরজাটা বন্ধ।')
   if n=='choices':return 'A: এখনই দরজা ভেঙে ঢুকবে।' if u<2.2 else ('B: চুপ করে রেকর্ড করবে।' if u<4.4 else 'কমেন্টে লেখো… কোনটা?')
   if n=='wife':
    if 2.5<=u<4.0:return None
    return 'তুমি তো আগামীকাল ফেরার কথা ছিল।' if u<2.5 else 'আজ কেন এলে?'
   if n=='lawyer':return 'ডিভোর্সের নোটিশে আপনার সই লাগবে, স্যার।' if u<2.9 else 'আর দ্বিতীয় সংসারের ছেলেটার কাস্টডির কাগজেও।'
   if n=='prefix':return 'A বেছেছ বা B…'
   if n=='closing':return 'দরজার এপারে দাঁড়িয়ে তুমি ভেবেছিলে তুমি বিচারক।' if u<4.1 else 'ওপারে আসামি ছিলে তুমিই।'
 return None

def frame(t):
 if t>=LOOP:im=hall(0)
 elif t>=CARD:
  im=new('RGBA',(W,H),(8,10,15,255));d=Draw(im);d.line((55,315,485,315),fill=(171,47,51),width=2);d.line((55,680,485,680),fill=(171,47,51),width=2)
  for s,y in [('তুমি A বেছেছ? নাকি B?',375),('কমেন্টে লেখো।',438),('আর বলো, স্ত্রীর এই ফাঁদ',510),('কি ঠিক ছিল?',560)]:over(im,s,270,y,31,(239,89,85,255),455,True)
 elif t>=START['closing']+4.1:im=wife_close(t)
 elif CERT<=t<CERT_END:im=CERT_IMAGE.copy()
 elif t>=OPEN:
  im=room(t)
  if WIFE<=t<52.25:im=back(im,1+.018*ease((t-WIFE)/13.5))
  # Door opens as a POV wipe; the room is otherwise silent before the wife's line.
  if t<WIFE:
   d=Draw(im);edge=W*(1-ease((t-OPEN)/1.20));d.rectangle((0,0,edge,H),fill=(15,23,29));d.line((edge,0,edge,H),fill=(57,64,63),width=3)
  if 52.25<=t<START['closing']:
   # Follow the sleeved arm from her shoulder as the phone is raised into POV.
   p=ease((t-52.25)/1.25);px=335-215*p;py=455-110*p;ps=.23+.82*p
   shoulder=(358,448);elbow=(390+20*p,490+100*p);hand=(px+248*ps,py+328*ps)
   d=Draw(im);d.line((shoulder,elbow,hand),fill=(15,20,27),width=20+22*p,joint='curve');d.line((shoulder,elbow,hand),fill=(104,81,105),width=13+18*p,joint='curve')
   d.ellipse((hand[0]-7-5*p,hand[1]-7-5*p,hand[0]+7+5*p,hand[1]+7+5*p),fill=(188,146,126),outline=(12,17,24),width=2)
   phone(im,'reveal',px,py,ps)
   # Thumb remains visible over the bezel so the hand reads as holding it.
   d=Draw(im);tx=px+270*ps-7*ps;ty=py+295*ps;d.ellipse((tx-8*ps,ty-12*ps,tx+10*ps,ty+15*ps),fill=(188,146,126),outline=(12,17,24),width=2)
 elif t>=START['choices']-.2:im=choice(t)
 else:
  im=back(hall(t),1+0.055*ease(t/25)+.0025*math.sin(t*.65)*ease(t/.8))
  if 7.2<t<24.4:arm(im,'knob',ease((t-7.2)/17.2),t)
  if 24.4<=t<START['choices']-.2:arm(im,'listen',t=t);phone(im,'message',135,375,.9)
  if .2<=t<4.0:over(im,'তুমি হলে কী করতে?',270,150,32,(239,90,85,255),430,True)
 s=cap(t)
 if s and not (CERT<=t<CERT_END):caption(im,s)
 return im.convert('RGB')

def filtered(v,lowpass=1250):
 p=subprocess.run([FF,'-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-af',f'lowpass=f={lowpass},highpass=f=160','-f','f32le','pipe:1'],input=v.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
 return np.frombuffer(p.stdout,dtype='<f4').copy()

def audio():
 n=S(D);a=np.zeros(n,dtype='float32');tt=np.arange(n)/SR
 def add(at,v,gain=1):
  k=S(at);end=min(n,k+len(v));a[k:end]+=v[:end-k]*gain
 for name,start in START.items():
  v=filtered(V[name]) if name=='whisper' else V[name];add(start,v,.44 if name=='whisper' else .82)
 # Same short recorded laugh, twice; filtered to sound as if through the door.
 laugh=filtered(V['laugh'][S(.30):S(1.25)],1350)
 for at in (2.55,5.45):add(at,laugh,.20)
 # Original understated suspense bed, heartbeat and ticking, ends on opening.
 gate=(tt<OPEN).astype('float32');drone=.004*np.sin(2*np.pi*55*tt)+.002*np.sin(2*np.pi*82.4*tt);a+=(gate*drone).astype('float32')
 for at in np.arange(.3,OPEN,.95):
  z=np.arange(S(.16))/SR;beat=.03*np.exp(-z*22)*np.sin(2*np.pi*68*z);add(at,beat);add(at+.20,beat*.63)
 for at in np.arange(1,OPEN,1):
  z=np.arange(S(.025))/SR;add(at,.012*np.exp(-z*80)*np.sin(2*np.pi*1600*z))
 for at in (COUNT,COUNT+1,COUNT+2):
  z=np.arange(S(.12))/SR;add(at,.045*np.sin(2*np.pi*920*z)*np.sin(np.pi*z/.12)**2)
 # Enforce the requested silences on the entire final mix.
 for lo,hi in [(OPEN,WIFE),(WIFE_GAP_START,WIFE_GAP_END),(PREFIX_END,CLOSE)]:a[S(lo):S(hi)]=0
 peak=float(np.max(np.abs(a)));print('PCM peak before encode',peak,flush=True)
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-.98,.98)*32767).astype('<i2').tobytes())

def main():
 audio();out=ROOT/'bondho-dorja-choice-story-hq-1080x1920.mp4';cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t',str(D),str(out)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%240==0:print('Rendered',i/FPS,'/',D,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
