"""Part 2 HQ dressed-stickman remaster: 1080x1920 composition, 24 fps."""
from pathlib import Path
import sys,math,subprocess,wave,importlib.util
import numpy as np
from PIL import Image,ImageDraw,ImageOps,ImageEnhance,ImageFilter,ImageFont
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
from hires import Surface,Sprite,Draw,new,SCALE
from typography import text,caption,label
from acting import arms
# Import the tested Bengali shaping and approved scene assets from the prior episode.
import rig
spec=importlib.util.spec_from_file_location('episode1_render',ROOT/'bal-somaj-part1-polished'/'render.py')
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
base.text=text;base.caption=caption;base.label=label
SOURCE=ROOT/'bal-somaj-part2-production'; SHIFT=4.5
W,H,FPS,D,SR=540,960,24,116.5,24000;FF=imageio_ffmpeg.get_ffmpeg_exe();S=lambda x:round(x*SR)

def load(name,folder=ROOT/'bal-somaj-part2-polished'):
 path=folder/(name+'.wav')
 if not path.exists() and folder==ROOT/'bal-somaj-part2-polished':path=SOURCE/(name+'.wav')
 with wave.open(str(path),'rb') as w:
  assert (w.getnchannels(),w.getsampwidth(),w.getframerate())==(1,2,SR)
  return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
def segment(v,start,end):return v[S(start):S(end)].copy()
def insert(v,at,dur):return np.concatenate((v[:S(at)],np.zeros(S(dur),dtype='float32'),v[S(at):]))
raw={n:load(n) for n in ['jabbar-hook','jabbar-speech','roni-hook-switch','roni-ending','masud','tanvir-confront','tanvir-twist','nantu','sakib-video']}
# Utterances are separated only inside measured low-energy gaps.
V={}
V['hook']=raw['jabbar-hook'].copy();V['hook'][S(1.82):]=0
v=raw['roni-hook-switch'];V['roni-hook']=segment(v,0,4.37);V['roni-hook'][S(1.42):S(1.92)]=0;V['roni-switch']=segment(v,4.37,len(v)/SR)
v=raw['masud'];V['masud-ups']=insert(segment(v,0,3.72),1.1,.06);V['masud-pocket']=segment(v,3.72,len(v)/SR)
v=raw['tanvir-confront'];V['tanvir-accuse']=insert(segment(v,0,6.12),2.15,.40);V['tanvir-who']=segment(v,6.12,len(v)/SR)
V['tanvir-twist']=insert(raw['tanvir-twist'],3.19,.30)
V['roni-end']=insert(raw['roni-ending'],1.1,.20)
v=raw['sakib-video'];V['sakib-intro']=segment(v,0,8.04);V['sakib-curse']=segment(v,8.04,len(v)/SR)
v=raw['nantu'];V['nantu-first']=segment(v,0,8.30);V['nantu-second']=segment(v,8.30,len(v)/SR)
V['jabbar-final']=raw['jabbar-speech']
# Rebuild exact narration as separate same-voice phrases with a definite pause
# after the profanity; trim only at low-energy boundaries.
def cleanpart(name,a,b):return segment(load(name),a,b)
def gap(sec):return np.zeros(S(sec),dtype='float32')
V['narrator']=np.concatenate((cleanpart('narration-a',.24,4.70),gap(.20),cleanpart('narration-b',.26,3.46),gap(.20),cleanpart('narration-c',.24,1.55),gap(.50),cleanpart('narration-d',.32,1.53)))
V['tanvir-twist']=np.concatenate((cleanpart('twist-a',.22,3.06),gap(.18),cleanpart('twist-b',.24,1.00),gap(.50),cleanpart('twist-c',.28,2.73)))
START={'hook':0.0,'roni-hook':3.3,'sakib-intro':9.0,'narrator':18.3,'roni-switch':25.5,'masud-ups':32.0,'sakib-curse':36.1,'tanvir-accuse':38.2,'nantu-first':45.0,'tanvir-who':53.5,'nantu-second':55.0,'masud-pocket':64.1,'tanvir-twist':69.8,'jabbar-final':78.2,'roni-end':97.5}

def energy(name,t):
 if not name:return 0.
 k=S(t-START[name]);v=V[name]
 if k<0 or k>=len(v):return 0.
 z=v[max(0,k-480):min(len(v),k+480)];return float(np.sqrt(np.mean(z*z))) if len(z) else 0.
# Caption timing follows observed utterance boundaries, not phonemes.
SUB=[
 (.25,1.12,'চলুক।',None),(1.15,1.82,'থামাবি না।',None),
 (3.55,5.25,'মাদারচোদ...',None),(5.25,7.8,'আজ আমাদের জানাজা হবে, ধুমধাম করে।',None),
 (9.15,13.05,'ঘুঘুর মেয়েকে বিয়ে করার চেয়ে আমি গরুর গোবর খাব, বুঝলি!',None),(13.05,17.05,'বাপ যেমন ঘুঘু, মেয়েও হবে ঘুঘুর বাচ্চা!',None),
 (25.5,28.7,'লাইন কাট! ভিডিও নিভলেই সব শেষ!',None),
 (32.15,33.55,'গান্ডু...',None),(33.55,35.8,'প্রজেক্টরে ইউপিএস দিয়েছে কোন হারামজাদা?',None),
 (36.1,37.8,'ঘুঘু হারামি!',None),
 (38.35,42.05,'নান্টু, শালা চুতিয়া!',None),(42.05,44.7,'ক্লাস নাইনের ধোলাইয়ের শোধ এভাবে নিচ্ছিস?',None),
 (45.15,48.0,'আমার রাগ কবেই ধুয়ে গেছে, দোস্ত।',None),(48.0,50.3,'পেনড্রাইভ একজনের হাত থেকে পেয়েছি।',None),(50.3,53.35,'পাঁচ হাজার টাকা অগ্রিম, বাকি টাকা শো শেষে।',None),
 (53.5,54.75,'কে সে?',None),
 (55.05,57.85,'এক বুড়ো লোক। হাতে একটা বেত।',None),(57.85,60.15,'বলল, সাড়ে সাতটায় বাজাবি।',None),(60.15,63.75,'আর কেউ থামাতে এলে বলবি, আমি স্যারের লোক।',None),
 (64.1,69.4,'দোস্ত, নীল সুতার স্লাইডশো তো আমার পকেটেই আছে। আমি লালটাই দিয়েছিলাম!',None),
 (69.8,72.80,'তার মানে আমরা ভুল পেনড্রাইভ দিইনি।',None),(72.80,74.08,'শালা...',None),(74.08,76.65,'কেউ আমাদের ভুল পেনড্রাইভ দিতে দিয়েছে।',None),
 (78.35,81.6,'পনেরো বছর আগে এই ভিডিও প্রথম দেখি।',None),(81.6,84.0,'আমার ড্রয়ারে কেউ রেখে গিয়েছিল।',None),
 (84.0,86.05,'সেদিন রাগ করিনি।',None),(86.05,87.2,'হেসেছিলাম।',None),(87.2,90.0,'শুধু চারজনের নাম মনে রেখেছিলাম।',None),(90.0,94.2,'আর ঠিক করেছিলাম, একদিন ওদের একটা ভিডিও আমিও বানাব।',None),
 (97.65,99.0,'বাল...',None),(99.0,102.9,'এটা তো আমার বাথরুমের ভিডিও। এটা স্যার পেল কোথায়?',None),
]
HALL=Surface(ImageOps.fit(Image.open(ROOT/'bal-somaj-part1-production'/'wedding-hall.png').convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS)); SWITCH=Surface(ImageOps.fit(Image.open(SOURCE/'switch-room.png').convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS));DJ=Surface(ImageOps.fit(Image.open(SOURCE/'dj-booth.png').convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
DARK=Surface(ImageEnhance.Brightness(HALL.image.convert('RGB')).enhance(.16).convert('RGBA'))

def actor(im,name,x,y,sc,t,speech=None,emotion='neutral',gesture=False,walk=False,phase=0,school=False,sweat=False,prop=None,lit=False,headphones=True):
 level=energy(speech,t);mouth=0 if level<.008 else (2 if level>.052 else 1)
 if not walk:phase=t/2.8
 bob=1.4*math.sin(t*2+len(name))+(2*math.sin(4*math.pi*phase) if walk else 0)
 blink=(t+len(name)*.29)%3.8<.11;g=.47+.32*math.sin(t*2.7)+.2*min(1,level*15) if gesture else 0
 start=START.get(speech,0);duration=len(V[speech])/SR if speech in V else 0
 right,left=arms(name,t,speech,start,duration,gesture,walk)
 nod=2.5*min(1,level*12)*math.sin(t*5) if speech else 0
 a=rig.draw(name,phase=phase,walking=walk,mouth=mouth,blink=blink,gesture=0,bob=bob,school=school,emotion=emotion,sweat=sweat,prop=prop,head_lean=2*math.sin(t*1.7+len(name))+nod,running=walk,no_headphones=not headphones,arm_right=right,arm_left=left)
 if lit:
  color=Image.new('RGBA',a.size,(88,164,255,0));color.putalpha(a.getchannel('A'));a=Image.blend(a,color,.26)
 a=a.resize((round(a.width*sc),round(a.height*sc)),Image.Resampling.LANCZOS)
 sh=new('RGBA',im.size);d=Draw(sh);fy=y+485*sc;d.ellipse((x+110*sc,fy-3,x+245*sc,fy+9),fill=(5,8,18,70));im.alpha_composite(sh);im.alpha_composite(Sprite(a),(round(x),round(y)))

def school_video(t,mode='roast'):
 im=new('RGBA',(W,H),(9,11,19,255));d=Draw(im);d.rectangle((15,222,525,610),fill=(77,66,59),outline=(214,205,180),width=5);d.rectangle((25,232,515,600),fill=(116,98,81))
 if mode=='roast':
  d.rectangle((355,250,451,370),fill=(31,30,29),outline=(189,155,83),width=5);d.ellipse((383,267,423,307),fill=(210,183,150));d.arc((367,269,439,349),0,165,fill=(245,189,85),width=8)
  for i,n in enumerate(['Tanvir','Masud','Roni','Sakib']):actor(im,n,-30+i*116,350+4*math.sin(t*3+i),.48,t,'sakib-intro' if n=='Sakib' and t<20 else ('sakib-curse' if n=='Sakib' and 36<t<38 else None),school=True,gesture=True)
 elif mode=='cry':
  d.rectangle((28,450,512,600),fill=(102,84,72));actor(im,'Sakib',170,288,.62,t,school=True,emotion='concern')
  d=Draw(im);d.rectangle((268,452,314,510),fill=(88,97,119),outline=(232,226,195),width=3);d.ellipse((290,381,297,394),fill=(116,205,248))
 elif mode=='letter':
  d.rectangle((25,455,515,600),fill=(110,81,66));actor(im,'Masud',60,315,.56,t,school=True,gesture=True);actor(im,'Auntie',270,315,.56,t,emotion='neutral',gesture=True)
  d=Draw(im);d.rectangle((260,476,300,500),fill=(242,225,181),outline=(30,23,25),width=2)
 elif mode=='dance':
  d.rounded_rectangle((165,250,390,535),20,fill=(104,142,151),outline=(220,210,184),width=6);actor(im,'Roni',140,313,.60,t,school=True,gesture=True)
 d=Draw(im);d.text((37,244),'REC',font=ImageFont.truetype(base.DEJ,19),fill=(245,96,75));d.ellipse((19,247,29,257),fill=(240,45,45))
 grain=new('RGBA',im.size);g=Draw(grain)
 for y in range(235,600,5):g.line((26,y,514,y),fill=(0,0,0,24))
 for i in range(45):g.point(((i*117+int(t*57))%480+30,235+(i*73+int(t*19))%355),fill=(245,235,185,65))
 im.alpha_composite(grain);base.label(im,'পুরোনো ক্যামকর্ডার',130,635,(248,222,166,255),25)
 return im

def projected(im,t):
 pic=school_video(t).crop((25,232,515,600)).resize((210,152),Image.Resampling.LANCZOS);im.alpha_composite(pic,(178,219))

NARR_SUB=[(18.3,22.76,'আমাদের বর তখন ষোলো বছরের গরুর গোবরের ফ্যান।'),(22.76,26.36,'আর আজ সেই ঘুঘুর মেয়েকেই বিয়ে করতে বসেছে।'),(26.36,28.17,'জীবন শালা...'),(28.17,29.48,'কমেডি লেখে ভালো।')]
def narration_caption(im,actual):
 for lo,hi,words in NARR_SUB:
  if lo<=actual<hi:base.caption(im,words);break

def scene(t):
 actual=t
 # Hold the same reaction setup for the restored full narration, with continued idle movement.
 if 25.3<=actual<25.3+SHIFT:
  im=HALL.copy();actor(im,'Riya',55,290,.90,actual,emotion='concern');actor(im,'Sakib',260,290,.90,actual,emotion='panic',sweat=True,gesture=True)
  if actual>=26.36:base.label(im,'জীবন কমেডি লেখে ভালো',95,185,(255,227,167,255),27)
  narration_caption(im,actual);return im.convert('RGB')
 if actual>=25.3+SHIFT:t=actual-SHIFT
 if 9<=t<17.2:im=school_video(t)
 elif 25.3<=t<31.0:im=SWITCH.copy()
 elif 31.0<=t<38.0:
  im=DARK.copy();light=new('RGBA',im.size);d=Draw(light);d.polygon([(178,220),(389,220),(535,760),(20,760)],fill=(76,125,204,46));im.alpha_composite(light);projected(im,t)
 elif 38.0<=t<63.65:im=DJ.copy()
 elif 95.5<=t<97.0:
  modes=['cry','letter','dance'];idx=min(2,max(0,int((t-95.5)*2+1e-5)));im=school_video(t,modes[idx])
 else:im=HALL.copy()
 if 9<=t<17.2 or 95.5<=t<97.0:pass
 elif t<3.3:
  projected(im,t);actor(im,'Jabbar',75,300,.78,t,'hook',emotion='stern',gesture=True,prop='mic');actor(im,'Riya',260,325,.70,t,emotion='concern')
  for i,n in enumerate(['Tanvir','Masud','Roni','Sakib']):actor(im,n,10+i*115,620,.34,t,emotion='panic')
 elif t<9:
  projected(im,t);actor(im,'Roni',30,310,.83,t,'roni-hook',emotion='panic',gesture=True);actor(im,'Masud',210,360,.66,t,emotion='panic');actor(im,'Tanvir',330,370,.60,t,emotion='concern')
 elif t<25.3:
  if 18.3<=t<22.76:projected(im,t)
  actor(im,'Riya',55,290,.90,t,emotion='concern');actor(im,'Sakib',260,290,.90,t,emotion='panic',sweat=True,gesture=True)
  # Narration subtitles are added on the real episode timeline below.
 elif t<31:
  run=t<28.2;travel=min(max(0,t-25.3),2.9)*120
  actor(im,'Roni',-200+travel,340,.50,t,'roni-switch',gesture=True,walk=run,phase=(t-25.3)/.75,emotion='panic')
  actor(im,'Masud',-110+travel,348,.50,t,walk=run,phase=(t-25.3)/.75,emotion='panic')
  # A foreground lever changes position at the precisely timed power cut.
  d=Draw(im);d.rounded_rectangle((340,435,405,550),8,fill=(50,47,45),outline=(222,191,140),width=3);d.line((373,476,373,526 if t>=29.65 else 450),fill=(221,201,159),width=8);d.ellipse((364,515 if t>=29.65 else 440,382,533 if t>=29.65 else 458),fill=(222,192,132))
  if t>=29.65:im=Surface(Image.blend(im.image,Image.new('RGBA',im.image.size,(4,8,18,255)),.65))
 elif t<38:
  actor(im,'Masud',205,330,.78,t,'masud-ups' if t<35.9 else None,emotion='panic',gesture=True,lit=True);actor(im,'Roni',15,355,.69,t,emotion='panic',lit=True)
  base.label(im,'আঁধারে ফাঁস আরও পরিষ্কার',66,185,(171,218,255,255),26)
 elif t<63.65:
  # Tanvir confronts Nantu; the headphones are removed at the start.
  actor(im,'Tanvir',5,300,.78,t,'tanvir-accuse' if t<45 else ('tanvir-who' if 53.5<=t<54.75 else None),emotion='concern',gesture=t<45)
  actor(im,'Nantu',240,300,.82,t,'nantu-first' if 45<=t<53.4 else ('nantu-second' if 55<=t<63.65 else None),gesture=True,headphones=False)
  if t<39.4:
   d=Draw(im);d.arc((205,370,265,438),180,360,fill=(221,179,105),width=7);d.rectangle((201,403,210,423),fill=(221,179,105));d.rectangle((260,403,269,423),fill=(221,179,105))
  if 55<=t<58.5:
   d=Draw(im);d.line((430,370,440,575),fill=(193,155,106),width=9);d.arc((413,342,450,390),180,320,fill=(193,155,106),width=9)
  if 61.9<=t<63.65:im=im.crop((170,115,510,720)).resize((W,H),Image.Resampling.LANCZOS)
 elif t<64.1:
  actor(im,'Jabbar',115,225,1.10,t,emotion='stern')
 elif t<76.7:
  actor(im,'Masud',215,330,.77,t,'masud-pocket' if t<69.6 else None,emotion='panic',sweat=True,gesture=True);actor(im,'Tanvir',10,330,.75,t,'tanvir-twist' if t>=69.8 else None,emotion='concern',gesture=t>=69.8)
  d=Draw(im);d.rounded_rectangle((349,570,393,591),4,fill=(219,217,203),outline=(25,24,29),width=3);d.line((352,580,335,593,323,591),fill=(62,157,244),width=5)
  if t>=73.0:base.label(im,'ভুল নয়। ফাঁদ।',118,200,(255,130,115,255),29)
 elif t<78.2:
  # Ending of the roast: the projection finally goes black.
  d=Draw(im);d.rectangle((179,220,389,370),fill=(7,9,16))
  actor(im,'Jabbar',140,315,.74,t,emotion='stern',gesture=True,prop='mic')
 elif t<94.6:
  actor(im,'Jabbar',125,232,1.10,t,'jabbar-final',emotion='stern',gesture=True,prop='mic')
  if 85.8<=t<87.2:base.label(im,'হেসেছিলাম।',130,200,(255,218,146,255),31)
 elif t<95.5:
  d=Draw(im);d.rectangle((0,0,W,H),fill=(5,8,13));z=base.text('ঘুঘুর জবাব – ২০০৯',38,(240,225,195,255));im.alpha_composite(z,((W-z.width)//2,420))
 elif t<97.0:pass
 elif t<103:
  actor(im,'Roni',25,290,.84,t,'roni-end',emotion='panic',gesture=True);actor(im,'Masud',240,330,.70,t,emotion='panic');actor(im,'Tanvir',340,350,.65,t,emotion='concern')
 elif t<104.8:
  # The final second is a deliberate freeze: exactly the same pose and blink.
  fixed=103.8 if t>=103.8 else t
  actor(im,'Riya',40,280,.92,fixed,emotion='smile');actor(im,'Jabbar',240,280,.92,fixed,emotion='smile')
 else:
  im=new('RGBA',(W,H),(20,14,25,255));d=Draw(im);d.line((55,250,485,250),fill=(191,138,68),width=3);d.line((55,650,485,650),fill=(191,138,68),width=3)
  for s,y,c in [('ঘুঘু কি শুধু রোস্ট হজম করেছিল?',325,(255,224,184,255)),('নাকি সব জমিয়ে রেখেছিল?',410,(255,108,102,255)),('পর্ব ৩ — শেষ পর্ব আসছে শীঘ্রই',540,(248,210,127,255)),('কমেন্টে বলুন!',700,(255,255,255,255))]:
   a=base.text(s,35,c);im.alpha_composite(a,((W-a.width)//2,y))
 if 78.2<=t<94.6:
  q=(t-78.2)/16.4;q=q*q*(3-2*q);margin=6*q;im=im.crop((margin,margin*16/9,W-margin,H-margin*16/9)).resize((W,H),Image.Resampling.LANCZOS)
 for start,end,s,col in SUB:
  if start<=t<end:base.caption(im,s);break
 if 18.3<=actual<25.3:narration_caption(im,actual)
 return im.convert('RGB')

def make_audio():
 n=S(D);a=np.zeros(n,dtype='float32')
 for name,v in V.items():
  j=S(START[name]+(SHIFT if START[name]>=25.3 else 0));a[j:j+len(v)]+=v*.86
 tt=np.arange(n)/SR
 # Original synthesized cassette-player instrumental (not an existing song).
 def triangle(x):return 2/np.pi*np.arcsin(np.sin(x))
 beat=np.floor((tt-2.85)*3).astype(int);notes=np.choose(np.mod(beat,8),[196,246.94,293.66,246.94,220,261.63,329.63,261.63]);phase=2*np.pi*np.cumsum(notes)/SR
 music=(triangle(phase)*.010+np.sin(2*phase)*.004)*(0.55+0.45*np.sin(np.pi*np.mod((tt-2.85)*3,1))**2)
 gate=((tt>=2.85)&(tt<77.0+SHIFT)).astype(float);gate*=np.where((tt>=3.3)&(tt<17.1),.45,.7)
 # Duck music during the measured post-swear rests; exact word boundaries are estimates.
 for l,r in [(4.72,5.22),(27.67,28.17),(32.92+SHIFT,33.42+SHIFT),(35.61+SHIFT,36.11+SHIFT),(37.44+SHIFT,37.94+SHIFT),(40.29+SHIFT,40.79+SHIFT),(41.49+SHIFT,41.99+SHIFT),(73.58+SHIFT,74.08+SHIFT),(98.48+SHIFT,98.98+SHIFT)]:gate[(tt>=l)&(tt<r)]=0
 a+=(music*gate).astype('float32')
 rng=np.random.default_rng(2009)
 def add(at,v):j=S(at);a[j:j+len(v)]+=np.asarray(v,dtype='float32')
 # Pin-drop silence after the hook, before the cassette starts.
 a[S(1.82):S(2.82)]=0
 # A mechanical switch; relay buzz then UPS keeps projector audio running.
 x=np.arange(S(.09))/SR;add(29.65+SHIFT,.11*np.exp(-x*45)*np.sin(2*np.pi*240*x))
 x=np.arange(S(.22))/SR;add(94.9+SHIFT,.09*np.exp(-x*18)*np.sin(2*np.pi*600*x))
 # Cough is a brief noise/sine effect, not speech.
 x=np.arange(S(.25))/SR;add(17.4,.035*rng.normal(size=len(x))*np.exp(-x*15)*np.sin(2*np.pi*320*x))
 # Enforce the measured rests on the final mix, not just the underscore.
 for lo,hi in [(1.82,2.82),(4.72,5.22),(27.67,28.17),(32.92+SHIFT,33.42+SHIFT),(35.61+SHIFT,36.11+SHIFT),(37.44+SHIFT,37.94+SHIFT),(40.29+SHIFT,40.79+SHIFT),(41.49+SHIFT,41.99+SHIFT),(73.58+SHIFT,74.08+SHIFT),(98.48+SHIFT,98.98+SHIFT)]:a[S(lo):S(hi)]=0
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())

def main():
 make_audio();out=ROOT/'bal-somaj-2009-part2-hq-raw-1080x1920.mp4';cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=1dB','-movflags','+faststart','-t',str(D),str(out)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(scene(i/FPS).tobytes())
  if i%240==0:print('Rendered',i/FPS,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
