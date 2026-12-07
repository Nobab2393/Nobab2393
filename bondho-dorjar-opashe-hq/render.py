"""বন্ধ দরজার ওপাশে — dressed-stickman suspense choice story."""
from pathlib import Path
import sys,math,subprocess,wave,importlib.util
import numpy as np
from PIL import Image,ImageDraw,ImageOps,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent;SOURCE=ROOT/'bondho-dorjar-opashe-production'
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
from hires import Surface,Sprite,Draw,new,SCALE
from typography import text,caption
spec=importlib.util.spec_from_file_location('opashe_rig',SOURCE/'rig.py');rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
W,H=540,960;FPS=24;SR=24000;FF=imageio_ffmpeg.get_ffmpeg_exe()
def S(t):return round(t*SR)
def Q(t):return round(t*FPS)/FPS
def ease(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
def load(n):
 with wave.open(str(SOURCE/(n+'.wav')),'rb') as f:
  assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,SR)
  return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
V={n:load(n) for n in ['hook','wife-whisper','lawyer-whisper','setup','wife','reveal','vote']}
START={'hook':Q(.2),'wife-whisper':Q(6.9),'lawyer-whisper':Q(9.2),'setup':Q(11.5),'wife':Q(23.25),'reveal':Q(28.1),'vote':Q(38.)}
COUNT=Q(50.0);FREEZE=Q(53.0);CARD=Q(54.0);D=Q(58.0)
assert all(START[n]+len(V[n])/SR <= START[nextn] for n,nextn in zip(['hook','wife-whisper','lawyer-whisper','setup','wife','reveal'],['wife-whisper','lawyer-whisper','setup','wife','reveal','vote']))

def plate(p):return Surface(ImageOps.fit(Image.open(p).convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
HALL=plate(ROOT/'bondho-dorja-production'/'hallway.png');ROOM=plate(ROOT/'bondho-dorja-production'/'bedroom.png');HOTEL=plate(SOURCE/'hotel-room.png')
def over(im,s,x,y,size=27,color=(242,234,220,255),maxwidth=450,center=False):
 a=text(s,size,color,maxwidth);im.alpha_composite(a,((x-a.width/2) if center else x,y));return a
def stamp(im,s,x,y,color=(236,219,187,255),size=23):
 a=text(s,size,color,250);d=Draw(im);d.rounded_rectangle((x-9,y-7,x+a.width+9,y+a.height+7),6,fill=(11,16,22,228),outline=color,width=1);im.alpha_composite(a,(x,y))
def back(im,z=1):
 if z<=1:return im
 hw=W/(z*2);hh=H/(z*2);return im.crop((W/2-hw,H/2-hh,W/2+hw,H/2+hh)).resize((W,H),Image.Resampling.LANCZOS)
def energy(n,t):
 if n not in START:return 0.
 k=S(t-START[n]);v=V[n]
 if k<0 or k>=len(v):return 0.
 a=v[max(0,k-480):min(len(v),k+480)];return float(np.sqrt(np.mean(a*a))) if len(a) else 0.

def actor(im,name,x,y,sc,t,speech=None,walk=False,phase=0,emotion='neutral',prop=None,pose=None):
 v=energy(speech,t) if speech else 0;mouth=0 if v<.008 else (2 if v>.05 else 1)
 if not walk:phase=t/3
 bob=1.1*math.sin(t*1.6+len(name))+(2.5*math.sin(phase*4*math.pi) if walk else 0)
 right=pose if pose else (('present',.22+.20*min(1,v*12)) if speech else None)
 a=rig.draw(name,phase=phase,walking=walk,mouth=mouth,blink=(t+len(name)*.31)%4<.1,bob=bob,emotion=emotion,head_lean=2.0*math.sin(t*1.4+len(name)),prop=prop,arm_right=right)
 a=a.resize((round(a.width*sc),round(a.height*sc)),Image.Resampling.LANCZOS);im.alpha_composite(Sprite(a),(x,y))

def seated_wife(im,t):
 # Draw at higher resolution, then reposition and scale the seated pose to the sofa.
 layer=new('RGBA',(W,H));_seated_wife(layer,t)
 image=layer.image
 crop=image.crop((250*SCALE,350*SCALE,425*SCALE,605*SCALE))
 crop=crop.resize((round(crop.width*.78),round(crop.height*.78)),Image.Resampling.LANCZOS)
 im.alpha_composite(Sprite(crop),(270,389))

def _seated_wife(im,t):
 # Fully clothed, jointed seated figure facing the viewer; mouth follows voice energy.
 v=energy('wife',t);bob=1.3*math.sin(t*1.6);g=min(1,v*13);d=Draw(im)
 # A visible chair, bent thighs, and hanging shins make the seated pose explicit.
 d.rounded_rectangle((305,475,374,535),5,fill=(73,58,51),outline=(21,23,27),width=3);d.line((301,529,379,529),fill=(120,92,69),width=8)
 d.line((329,522,292,540,292,590),fill=(14,18,27),width=16,joint='curve');d.line((329,522,292,540,292,590),fill=(48,39,54),width=11,joint='curve')
 d.line((348,522,385,540,385,590),fill=(14,18,27),width=16,joint='curve');d.line((348,522,385,540,385,590),fill=(48,39,54),width=11,joint='curve')
 d.line((283,591,299,591),fill=(32,29,35),width=8);d.line((378,591,394,591),fill=(32,29,35),width=8)
 d.polygon([(319,437+bob),(358,437+bob),(355,521),(365,532),(312,532),(316,521)],fill=(104,81,105),outline=(15,18,27),width=4);d.line((325,444+bob,355,532),fill=(212,170,92),width=4)
 for side in (-1,1):
  a=(339+side*20,445+bob);b=(339+side*33,483+bob);c=(339+side*(38+5*g),514-9*g+bob)
  d.line((a,b,c),fill=(15,18,27),width=12,joint='curve');d.line((a,b,c),fill=(104,81,105),width=8,joint='curve');d.ellipse((c[0]-5,c[1]-5,c[0]+5,c[1]+5),fill=(187,145,125),outline=(15,18,27),width=1)
 d.line((339,437+bob,339,416+bob),fill=(190,149,128),width=7);d.ellipse((313,367+bob,365,419+bob),fill=(191,149,128),outline=(14,18,27),width=3)
 d.pieslice((311,365+bob,367,416+bob),180,345,fill=(72,45,44));d.ellipse((356,378+bob,365,405+bob),fill=(72,45,44))
 for x in (329,349):
  if (t+.7)%4.1<.10:d.line((x-3,394+bob,x+3,394+bob),fill=(20,22,29),width=2)
  else:d.ellipse((x-2,392+bob,x+2,396+bob),fill=(20,22,29))
 if v>.045:d.ellipse((335,402+bob,343,410+bob),fill=(22,22,28))
 elif v>.008:d.ellipse((336,403+bob,342,408+bob),fill=(22,22,28))
 else:d.line((334,406+bob,344,406+bob),fill=(22,22,28),width=2)

def hallway(t):
 im=back(HALL.copy(),1+.035*ease(t/22));d=Draw(im)
 d.rounded_rectangle((404,54,510,104),6,fill=(9,15,22,230),outline=(127,143,151),width=1);over(im,'১:০০',457,66,28,(223,231,228,255),90,True)
 # Stance movement is calibrated approximately to the character's rightward travel.
 travel=min(max(t,0),1.8)*87;walking=t<1.8;x=-55+travel
 d.ellipse((x+65,699,x+155,711),fill=(8,13,18,175))
 actor(im,'Arman',x,420,.58,t,walk=walking,phase=t/1.2,emotion='concern',prop='phone' if t>=17.4 else None,pose=('present',.68) if t>=17.4 else None)
 # Separate soft moving shadows give the closed door a sense of activity inside.
 if 6.5<t<15:
  shadow=new('RGBA',(W,H));sd=Draw(shadow)
  for k in range(2):
   sx=234+k*65+12*math.sin(t*.9+k*2);sd.polygon([(sx,716),(sx+11,716),(sx+29,738),(sx-12,738)],fill=(4,7,10,155))
  im.alpha_composite(Surface(shadow.image.filter(ImageFilter.GaussianBlur(3*SCALE))))
 if 17.4<=t<22.0:stamp(im,'REC',155,365,(239,116,108,255),21)
 return im

def room(t):
 im=ROOM.copy();d=Draw(im);d.ellipse((156,670,235,681),fill=(24,25,26,255));d.ellipse((420,740,520,752),fill=(24,25,26,255))
 actor(im,'Lawyer',105,405,.56,t,emotion='stern',prop='briefcase');seated_wife(im,t)
 actor(im,'Arman',345,415,.68,t,emotion='concern',prop='phone',pose=('chest',.32+.08*math.sin(t)))
 # Receipt, message and photo remain visible on the table in the wide shot.
 d=Draw(im);d.polygon([(320,602),(397,595),(415,615),(335,623)],fill=(224,218,203),outline=(105,98,90),width=1)
 d.polygon([(365,625),(445,620),(455,641),(374,646)],fill=(209,205,192),outline=(105,98,90),width=1)
 # A small photograph lies beside the two pages on the table.
 d.polygon([(408,596),(452,594),(460,613),(416,615)],fill=(236,230,214),outline=(84,79,70),width=1)
 d.polygon([(414,598),(449,597),(454,610),(419,612)],fill=(76,96,101))
 d.ellipse((422,600,428,606),fill=(212,176,151));d.line((425,606,425,611),fill=(81,112,123),width=4)
 d.ellipse((439,599,445,605),fill=(212,176,151));d.line((442,605,442,610),fill=(50,119,107),width=4)
 return im

def photo():
 im=HOTEL.copy()
 # This is a still photo of two separate, fully clothed people; no intimate activity.
 actor(im,'Arman',32,390,.72,0,emotion='neutral');actor(im,'Ruby',260,390,.72,0,emotion='neutral')
 return im.image.crop((0,260*SCALE,540*SCALE,800*SCALE)).resize((395*SCALE,395*SCALE),Image.Resampling.LANCZOS)
PHOTO=photo()
def photo_insert(t):
 im=new('RGBA',(W,H),(12,19,26,255));d=Draw(im);d.rounded_rectangle((46,175,494,770),8,fill=(232,226,212),outline=(177,167,145),width=3)
 im.alpha_composite(Sprite(PHOTO),(72,207));over(im,'হোটেলের ছবি',270,637,29,(34,40,41,255),380,True)
 over(im,'আরমান  •  অন্য নারী',270,689,24,(70,76,76,255),380,True)
 # A moving light glides across the paper while the evidence is held.
 d=Draw(im);glint=90+280*ease((t-29)/3.2);d.line((glint,742,glint+42,742),fill=(204,185,153),width=2)
 return im

def documents(t):
 im=new('RGBA',(W,H),(12,19,26,255));d=Draw(im);d.rounded_rectangle((39,185,501,730),8,fill=(232,226,208),outline=(170,153,122),width=3)
 for s,y,size in [('হোটেলের রসিদ',240,33),('রেকর্ড: আরমান',308,27),('বার্তা ও নথি',390,33),('অন্য নারীর সঙ্গে যোগাযোগ',457,25),('ছবি  •  রসিদ  •  মেসেজ',575,24)]:over(im,s,270,y,size,(37,43,43,255),410,True)
 for y in (350,428,531):d.line((94,y,446,y),fill=(166,158,139),width=1)
 glint=95+280*ease((t-32.2)/4.4);d.line((glint,652,glint+28,652),fill=(170,146,114),width=2)
 return im

def choice(t):
 v=FREEZE if FREEZE<=t<CARD else t
 im=room(v);d=Draw(im)
 # Separate high-contrast option cards, with the exact script wording.
 for y,letter,label in [(105,'A','সব স্বীকার করে সই করবে'),(195,'B','অস্বীকার করে লড়বে')]:
  d.rounded_rectangle((28,y,512,y+72),11,fill=(10,16,23,238),outline=(201,159,129),width=2)
  d.ellipse((42,y+12,88,y+58),fill=(151,71,69),outline=(234,197,168),width=1)
  over(im,letter,65,y+18,30,(255,242,224,255),38,True)
  over(im,label,105,y+22,29,(244,226,194,255),385)
 # The pen travels and comes to rest before voting finishes.
 p=ease((v-37.0)/1.5);px=431-115*p;py=641-8*p
 d.line((px,py,px+44,py-9),fill=(15,18,23),width=8);d.line((px,py,px+44,py-9),fill=(60,83,97),width=4);d.line((px+44,py-9,px+51,py-11),fill=(227,195,127),width=3)
 if t>=COUNT:
  no='৩' if t<COUNT+1 else ('২' if t<COUNT+2 else '১')
  d.ellipse((228,300,312,384),fill=(13,18,25,235),outline=(221,109,103),width=3);over(im,str(no),270,312,44,(245,232,213,255),70,True)
 return im

# Exact spoken lines, organized as readable on-screen Bengali phrases.
CUES={
 'hook':[(0,1.5,'রাত একটা।'),(1.5,4.2,'আরমান শুনল, তার স্ত্রী বলছে—'),(4.2,None,'“ও যেন কিছু না জানে!”')],
 'wife-whisper':[(0,None,'ও যেন কিছু না জানে।')],
 'lawyer-whisper':[(0,None,'সব প্রমাণ এনেছি।')],
 'setup':[(0,2.1,'সাত বছরের সংসার।'),(2.1,4.65,'আরমানের মাথায় একটাই সন্দেহ—'),(4.65,7.55,'স্ত্রী কি অন্য কাউকে লুকিয়ে রেখেছে?'),(7.55,None,'ফোনে রেকর্ড চালু করে সে দরজা খুলল।')],
 'wife':[(0,2.4,'তুমি আমাকে ধরতে এসেছ?'),(2.4,None,'ছবির লোকটা তুমি।')],
 'reveal':[(0,4.8,'আরমান যাকে প্রেমিক ভেবেছিল, সে ছিল স্ত্রীর আইনজীবী।'),(4.8,None,'প্রমাণগুলো ছিল আরমানেরই গোপন সম্পর্কের।')],
 'vote':[(0,2.7,'এখন আরমানের সামনে দুটো পথ।'),(2.7,5.1,'A: সব স্বীকার করে সই করবে।'),(5.1,7.6,'B: অস্বীকার করে লড়বে।'),(7.6,8.8,'তুমি হলে কী করতে?'),(8.8,None,'কমেন্টে শুধু A বা B লেখো।')],
}
def cues():
 for name,segments in CUES.items():
  for begin,end,s in segments:
   yield START[name]+begin,START[name]+(len(V[name])/SR if end is None else end),s

def cap(t):
 for start,end,s in cues():
  if start<=t<end:return s
 return None

def write_subtitles():
 def ts(seconds):
  ms=round(seconds*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);sec,ms=divmod(ms,1000)
  return f'{h:02}:{m:02}:{sec:02},{ms:03}'
 with (ROOT/'bondho-dorjar-opashe-hq-bangla.srt').open('w',encoding='utf-8') as f:
  for i,(a,b,s) in enumerate(cues(),1):f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')

def frame(t):
 if t>=CARD:
  im=new('RGBA',(W,H),(8,12,18,255));d=Draw(im);d.line((60,330,480,330),fill=(184,92,85),width=2);d.line((60,595,480,595),fill=(184,92,85),width=2)
  over(im,'তুমি হলে কী করতে?',270,420,42,(245,121,108,255),430,True);over(im,'কমেন্টে শুধু A বা B লেখো।',270,520,28,(244,229,209,255),440,True)
 elif t>=37.0:im=choice(t)
 elif 32.2<=t<34.2:im=back(documents(t),1+.025*ease((t-32.2)/2))
 elif 29.0<=t<31.0:im=back(photo_insert(t),1+.025*ease((t-29.0)/2))
 elif t>=22.1:
  im=room(t)
  focus=ease((t-23.05)/1.2)*(1-ease((t-27.2)/1.1))
  zoom=1+.40*focus+.025*ease((t-23.1)/13)
  cx=270+42*focus;cy=480+2*focus
  hw=W/(2*zoom);hh=H/(2*zoom)
  im=im.crop((cx-hw,cy-hh,cx+hw,cy+hh)).resize((W,H),Image.Resampling.LANCZOS)
  if t<23.1:
   # Door opens in a brief transition, after the narration says it opens.
   edge=W*(1-ease((t-22.1)/1.0));d=Draw(im);d.rectangle((0,0,edge,H),fill=(15,23,29));d.line((edge,0,edge,H),fill=(71,77,73),width=3)
 else:im=hallway(t)
 s=cap(t)
 if s:caption(im,s)
 return im.convert('RGB')

def lowpass(v):
 p=subprocess.run([FF,'-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-af','lowpass=f=1350,highpass=f=160','-f','f32le','pipe:1'],input=v.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
 return np.frombuffer(p.stdout,dtype='<f4').copy()

def audio():
 n=S(D);a=np.zeros(n,dtype='float32');tt=np.arange(n)/SR;rng=np.random.default_rng(102)
 def add(at,v,g=1):
  k=S(at);end=min(n,k+len(v));a[k:end]+=v[:end-k]*g
 for name,start in START.items():add(start,lowpass(V[name]) if 'whisper' in name else V[name],.52 if 'whisper' in name else .83)
 # Original low suspense score, gently fading before the final black screen.
 gate=np.clip(tt/.6,0,1)*np.clip((CARD-tt)/.6,0,1);a+=(gate*(.0035*np.sin(2*np.pi*55*tt)+.0017*np.sin(2*np.pi*82.41*tt))).astype('float32')
 # Footsteps accompany the opening approach, and a low door movement marks the reveal.
 for at in (.26,.86,1.46):
  z=np.arange(S(.16))/SR
  add(at,.026*np.sin(2*np.pi*92*z)*np.exp(-z*22)+.006*rng.normal(size=len(z))*np.exp(-z*30))
 z=np.arange(S(.7))/SR
 add(22.1,.011*np.sin(2*np.pi*(135*z+55*z*z))*np.sin(np.pi*z/.7)**2)
 # Paper rustle, a subtle pen roll and three countdown beeps.
 for at in (9.35,29.1,32.6):
  z=np.arange(S(.34))/SR;add(at,.014*rng.normal(size=len(z))*np.exp(-z*9))
 z=np.arange(S(.55))/SR;add(37.0,.014*rng.normal(size=len(z))*np.exp(-z*5)*np.sin(2*np.pi*530*z))
 for at in (COUNT,COUNT+1,COUNT+2):
  z=np.arange(S(.12))/SR;add(at,.045*np.sin(2*np.pi*930*z)*np.sin(np.pi*z/.12)**2)
 peak=float(np.max(np.abs(a)));print('PCM peak before encode',peak,flush=True)
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-.98,.98)*32767).astype('<i2').tobytes())

def main():
 audio();write_subtitles();out=ROOT/'bondho-dorjar-opashe-choice-story-hq-1080x1920.mp4'
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','slow','-crf','14','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t',str(D),str(out)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%240==0:print('Rendered',i/FPS,'/',D,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
