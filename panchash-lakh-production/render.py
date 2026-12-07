"""৫০ লাখের ফাঁদ — Bengali dressed-stickman crime suspense."""
from pathlib import Path
import importlib.util,math,subprocess,sys,wave
import numpy as np
from PIL import Image,ImageOps
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
import hires
hires.SCALE=4
import typography
typography.SCALE=4
from hires import Surface,Sprite,Draw,new,SCALE
from typography import text,caption
spec=importlib.util.spec_from_file_location('trap_rig',P/'rig.py');rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
W,H=540,960;FPS=24;SR=24000;FF=imageio_ffmpeg.get_ffmpeg_exe()
def Q(t):return round(t*FPS)/FPS
def S(t):return round(t*SR)
def ease(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
def load(n):
 with wave.open(str(P/(n+'.wav')),'rb') as f:
  assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,SR)
  return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
V={n:load(n) for n in ('hook','setup','twist','choice')}
START={'hook':Q(.2),'setup':Q(14.75),'twist':Q(26.25),'choice':Q(40.75)}
END={n:START[n]+len(v)/SR for n,v in V.items()}
VOTE=Q(57.0);FREEZE=VOTE+4;BLACK=VOTE+5;D=BLACK+2
assert END['hook']<START['setup'] and END['setup']<START['twist'] and END['twist']<START['choice'] and END['choice']<VOTE

def plate(p):return Surface(ImageOps.fit(Image.open(p).convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
ATM=plate(P/'atm.png');ROOM=plate(P/'room.png');HALL=plate(P/'hallway.png')
def over(im,s,x,y,size=27,color=(244,239,227,255),maxwidth=450,center=False):
 a=text(s,size,color,maxwidth);im.alpha_composite(a,((x-a.width/2) if center else x,y));return a
def shadow(im,x,y,rx=42):
 d=Draw(im);d.ellipse((x-rx,y-5,x+rx,y+6),fill=(5,10,16,170))
def actor(im,name,x,y,sc,t,pose=None,prop=None,walk=False,phase=0,tremble=False,emotion='concern',lean=0):
 bob=1.5*math.sin(t*1.4)+(2.5*math.sin(phase*4*math.pi) if walk else 0)+(1.4*math.sin(t*12) if tremble else 0)
 a=rig.draw(name,phase=phase if walk else t/3,walking=walk,mouth=0,blink=(t+len(name)*.31)%4.3<.1,bob=bob,head_lean=2.2*math.sin(t*1.2),emotion=emotion,arm_right=pose,prop=prop)
 a=a.resize((round(a.width*sc),round(a.height*sc)),Image.Resampling.LANCZOS)
 if lean:
  oldw,oldh=a.size;a=a.rotate(lean,resample=Image.Resampling.BICUBIC,expand=True);x-=(a.width-oldw)/(2*SCALE);y-=(a.height-oldh)/SCALE
 im.alpha_composite(Sprite(a),(x,y))
def bag(im,x,y,scale=1,opened=0,note=False):
 d=Draw(im);p=scale
 # Rounded black duffel with seams, zipper and handle, plus a visible open mouth.
 d.rounded_rectangle((x,y+25*p,x+170*p,y+103*p),16*p,fill=(19,25,30),outline=(8,10,14),width=4*p)
 d.arc((x+48*p,y-4*p,x+122*p,y+51*p),180,360,fill=(102,115,120),width=6*p)
 d.line((x+10*p,y+49*p,x+160*p,y+49*p),fill=(120,134,134),width=2*p)
 if opened:
  d.polygon([(x+18*p,y+48*p),(x+151*p,y+48*p),(x+133*p,y+(48-25*opened)*p),(x+38*p,y+(48-25*opened)*p)],fill=(5,8,12),outline=(120,128,126),width=2*p)
  for i in range(3):d.polygon([(x+(35+i*32)*p,y+45*p),(x+(61+i*32)*p,y+45*p),(x+(59+i*32)*p,y+(45-15*opened)*p),(x+(33+i*32)*p,y+(45-15*opened)*p)],fill=(140,163,145),outline=(205,211,188),width=1*p)
 if note:
  d.polygon([(x+36*p,y+3*p),(x+156*p,y+7*p),(x+148*p,y+51*p),(x+30*p,y+47*p)],fill=(231,223,200),outline=(115,99,88),width=1*p)
def note_insert(t):
 im=ATM.copy();d=Draw(im);d.rounded_rectangle((26,170,514,729),12,fill=(9,15,22,232),outline=(122,147,153),width=2)
 bag(im,120,485,1.75,opened=0,note=False)
 d.rounded_rectangle((65,220,475,430),5,fill=(237,227,206),outline=(157,139,117),width=2)
 over(im,'নিয়ে গেলে লাশ,',270,263,35,(171,37,37,255),365,True)
 over(im,'রেখে গেলে আফসোস!',270,330,35,(171,37,37,255),365,True)
 over(im,'৫০ লাখ টাকা',270,696,30,(226,221,197,255),400,True)
 # A light sweeps over the bag and note; it remains a physical evidence close-up.
 glint=152+125*(.5+.5*math.sin(t*1.1));d.line((glint,586,glint+31,586),fill=(91,105,111),width=2)
 return im

def hook(t):
 if t<2.7 or (7.7<=t<10.8) or t>=12.0:
  im=note_insert(t)
 elif 10.8<=t<12.0:
  im=ATM.copy();shadow(im,196,745,39);actor(im,'Tanvir',95,430,.65,t,pose=('head',.45),tremble=True);bag(im,295,680,.72,note=True)
 else:
  im=ATM.copy();phase=(t-2.7)/1.35;moving=t<5.3;x=-85+min(max(t-2.7,0),2.6)*70
  shadow(im,x+100,748,37);actor(im,'Tanvir',x,430,.65,t,walk=moving,phase=phase,tremble=True);bag(im,295,680,.72,note=True)
 if t<4.0:over(im,'তুমি হলে কী করতে?',270,113,36,(243,90,86,255),440,True)
 return im

def prescription(im):
 d=Draw(im);d.rounded_rectangle((23,120,517,303),8,fill=(230,228,215,243),outline=(183,166,142),width=2)
 over(im,'মায়ের হার্ট অপারেশন',270,148,33,(33,44,47,255),450,True)
 over(im,'আগামীকাল • খরচ ৫ লাখ টাকা',270,222,27,(71,59,54,255),450,True)
def room_scene(t):
 im=ROOM.copy();u=t-START['setup'];x=-55+min(max(u,0),2.1)*70
 if u<2.1:
  shadow(im,x+105,747,38);actor(im,'Tanvir',x,430,.65,t,walk=True,phase=u/1.35,prop='bag',tremble=True)
 else:
  # After the knocking, Tanvir approaches the entrance to look through the peephole.
  approach=ease((u-10.2)/1.05);hx=80+145*approach
  shadow(im,hx+101,748,38);actor(im,'Tanvir',hx,430,.65,t,pose=('head',approach) if u>10.2 else (('present',.35) if u>6 else None),walk=10.2<u<11.25,phase=(u-10.2)/1.35,tremble=True)
  bag(im,285,675,.85,opened=ease((u-6.2)/1.5))
 if u<4.9:prescription(im)
 return im

def police(t):
 im=HALL.copy();d=Draw(im)
 # Three officers remain inside the circular peephole, brother centered and identified.
 for x,y,sc,name in [(44,305,.53,'Officer'),(177,282,.60,'Brother'),(300,305,.53,'Officer')]:
  shadow(im,x+sc*170,y+sc*490,25);actor(im,name,x,y,sc,t,emotion='stern')
 d.rounded_rectangle((120,702,420,756),6,fill=(7,12,19,225),outline=(144,166,160),width=1)
 over(im,'তানভীরের ভাই • ডিবি',270,716,25,(237,234,215,255),275,True)
 return im

def phone_call(t):
 im=ROOM.copy();shadow(im,155,749,35);actor(im,'Tanvir',48,432,.65,t,pose=('chest',.85),prop='phone',tremble=True)
 d=Draw(im);d.rounded_rectangle((265,170,494,585),18,fill=(8,14,20),outline=(154,167,169),width=3)
 d.rounded_rectangle((278,189,481,565),10,fill=(29,43,50))
 over(im,'ইনকামিং কল',379,224,23,(202,226,218,255),185,True)
 over(im,'ভাই • ডিবি',379,293,29,(248,241,222,255),190,True)
 d.ellipse((337,377,421,461),fill=(45,87,88),outline=(174,200,190),width=2)
 # Vector handset icon avoids unsupported symbol glyphs in the Bengali font.
 d.arc((352,388,405,445),20,160,fill=(237,248,239),width=7)
 d.line((355,409,360,419),fill=(237,248,239),width=7);d.line((398,419,403,409),fill=(237,248,239),width=7)
 d.ellipse((303,505,344,546),fill=(171,60,62));d.ellipse((415,505,456,546),fill=(60,139,109))
 return im

def split_scene(t):
 v=FREEZE if FREEZE<=t<BLACK else t
 # Both sides are live alternatives, not separate outcomes.
 im=new('RGBA',(W,H),(7,12,18,255));left=new('RGBA',(270,720),(19,27,34,255));right=new('RGBA',(270,720),(15,24,32,255))
 # The door and its latch on A; hand approaches it without opening it.
 d=Draw(left);d.rectangle((138,95,263,617),fill=(45,40,40),outline=(116,102,88),width=3)
 for y in (115,365):d.rectangle((153,y,249,y+210),outline=(96,81,72),width=2)
 d.rectangle((151,451,206,459),fill=(191,161,104),outline=(24,22,22),width=2)
 shadow(left,95,620,35);actor(left,'Tanvir',-8,308,.63,v,pose=('present',.95),tremble=True)
 # Back window is open on B; money bag is held by the same character.
 d=Draw(right);d.rectangle((31,98,240,476),fill=(5,12,21),outline=(117,131,134),width=4)
 d.line((136,98,136,476),fill=(92,111,119),width=4);d.line((31,280,240,280),fill=(92,111,119),width=3)
 d.polygon([(31,98),(82,120),(82,452),(31,476)],fill=(39,51,58),outline=(118,135,135),width=2)
 shadow(right,151,600,36);actor(right,'Tanvir',45,308,.63,v,pose=('present',.45),prop='bag',tremble=True,lean=6+1.5*math.sin(v*1.5))
 im.alpha_composite(left,(0,152));im.alpha_composite(right,(270,152));d=Draw(im);d.line((270,145,270,875),fill=(208,193,165),width=3)
 for x,letter,s in [(7,'A','সত্যি বলব'),(277,'B','পালাব')]:
  d.rounded_rectangle((x,77,x+256,143),8,fill=(10,16,22,236),outline=(178,178,166),width=1)
  d.ellipse((x+10,88,x+52,130),fill=(126,57,61));over(im,letter,x+31,94,25,(255,240,228,255),35,True);over(im,s,x+65,97,25,(246,234,214,255),182)
 if t>=VOTE:
  no=max(1,5-int(t-VOTE));d.ellipse((226,175,314,263),fill=(12,16,22,240),outline=(239,123,94),width=3);over(im,'৫৪৩২১'[5-no],270,189,36,(255,239,219,255),70,True)
 return im

CUES={
 'hook':[(0,3.7,'মাঝরাতে এটিএম বুথে ঢুকে তানভীর দেখল—'),(3.7,7.4,'মেঝেতে পড়ে আছে ৫০ লাখ টাকার ব্যাগ!'),(7.4,9.15,'আর ওপরে চিরকুট:'),(9.15,11.2,'“নিয়ে গেলে লাশ,'),(11.2,None,'রেখে গেলে আফসোস!”')],
 'setup':[(0,3.2,'তানভীরের মায়ের কাল সকালেই হার্ট অপারেশন।'),(3.2,6.3,'মায়ের জীবন বাঁচাতে সে ব্যাগটা ঘরে নিয়ে আসে।'),(6.3,None,'কিন্তু চেইন খুলতেই—বাইরে পুলিশের সাইরেন!')],
 'twist':[(0,4.45,'দরজার ওপাশে আর কেউ না, তানভীরের নিজের পুলিশ ভাই!'),(4.45,5.96,'ফোনে ভাই বলছে—'),(5.96,6.85,'“দরজা খোল!'),(6.85,9.72,'খুনিরা ডাকাতির টাকা তোর ঘরেই পাঠিয়েছে!”'),(9.72,None,'অর্থাৎ পুরো ফাঁদটাই ছিল তানভীরের জন্য!')],
 'choice':[(0,3.2,'এখন সময় মাত্র ৫ সেকেন্ড।'),(3.2,7.3,'A: ভাইকে দরজা খুলে সত্যি বলবে—যেখানে প্রমাণ নেই?'),(7.3,11.38,'B: জানালা দিয়ে টাকা নিয়ে পালাবে—মায়ের চিকিৎসার জন্য?'),(11.38,14.3,'তানভীরের জায়গায় তুমি হলে কী করতে?'),(14.3,None,'A না B?')],
}
def cues():
 for name,parts in CUES.items():
  for lo,hi,s in parts:yield START[name]+lo,START[name]+(len(V[name])/SR if hi is None else hi),s
def cap(t):
 for a,b,s in cues():
  if a<=t<b:return s
 return None

def frame(t):
 if t>=BLACK:
  im=new('RGBA',(W,H),(0,0,0,255));over(im,'A: সত্যি বলব',270,392,38,(247,233,215,255),430,True);over(im,'B: পালাব',270,480,38,(247,233,215,255),430,True)
 elif t>=START['choice']:im=split_scene(t)
 elif t>=START['twist']:
  u=t-START['twist'];im=police(t) if u<4.6 or u>=10.7 else phone_call(t)
 elif t>=START['setup']:im=room_scene(t)
 else:im=hook(t)
 s=cap(t)
 if s:caption(im,s)
 return im.convert('RGB')

def audio():
 n=S(D);a=np.zeros(n,dtype='float32');tt=np.arange(n)/SR;rng=np.random.default_rng(5050)
 def add(at,v,g=1):
  k=S(at);end=min(n,k+len(v));a[k:end]+=v[:end-k]*g
 for name,start in START.items():add(start,V[name],.83)
 gate=np.clip(tt/.4,0,1)*np.clip((BLACK-tt)/.4,0,1)
 a+=(gate*(.0034*np.sin(2*np.pi*52*tt)+.0016*np.sin(2*np.pi*78.1*tt))).astype('float32')
 # Opening heartbeat and sharp impact.
 for t in (.28,.55,1.20,1.47,2.12,2.39):
  z=np.arange(S(.18))/SR;add(t,.026*np.sin(2*np.pi*(54*z-18*z*z))*np.exp(-z*20))
 z=np.arange(S(.25))/SR;add(.36,.020*rng.normal(size=len(z))*np.exp(-z*22))
 # Tick-tock, breath and the police siren under the room sequence.
 for t in np.arange(START['setup']+1,START['twist']-1,.55):
  z=np.arange(S(.035))/SR;add(t,.010*rng.normal(size=len(z))*np.exp(-z*100))
 for t in (16,18.5,21):
  z=np.arange(S(.55))/SR;add(t,.0045*rng.normal(size=len(z))*np.sin(np.pi*z/.55)**2)
 z=np.arange(S(2.5))/SR;add(START['setup']+8.8,.013*np.sin(2*np.pi*(560*z-100*np.cos(2*np.pi*.6*z)))*np.sin(np.pi*z/2.5)**2)
 # Heavy boots/knocks, radio crackle, phone ringtone.
 for t in (25.55,25.88,26.21):
  z=np.arange(S(.18))/SR;add(t,(.04*np.sin(2*np.pi*90*z)+.016*rng.normal(size=len(z)))*np.exp(-z*22))
 for t in (26.9,28.0):
  z=np.arange(S(.20))/SR;add(t,.013*rng.normal(size=len(z))*np.sin(np.pi*z/.2)**2)
 for t in (30.5,31.0,31.5):
  z=np.arange(S(.22))/SR;add(t,.019*(np.sin(2*np.pi*660*z)+np.sin(2*np.pi*880*z))*np.sin(np.pi*z/.22)**2)
 # 5-second decision clock: beeps on 3, 2, 1; freeze on final second.
 for t in (VOTE+2,VOTE+3,VOTE+4):
  z=np.arange(S(.12))/SR;add(t,.05*np.sin(2*np.pi*960*z)*np.sin(np.pi*z/.12)**2)
 print('PCM peak',float(np.max(np.abs(a))),flush=True)
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-.98,.98)*32767).astype('<i2').tobytes())
def subtitles():
 def ts(sec):
  ms=round(sec*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02},{ms:03}'
 with (ROOT/'panchash-lakh-bangla.srt').open('w',encoding='utf8') as f:
  for i,(a,b,s) in enumerate(cues(),1):f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')
def main():
 print('clip starts/ends',[(n,round(START[n],2),round(END[n],2)) for n in START], 'total',D,flush=True)
 audio();subtitles();out=ROOT/'panchash-lakh-er-fad-2160x3840.mp4'
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-threads','4','-preset','fast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t',str(D),str(out)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%120==0:print('Rendered',i/FPS,'/',D,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
