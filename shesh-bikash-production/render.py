"""শেষ বিকাশ — 45-second Bengali suspense choice, looped first and last frame."""
from pathlib import Path
import importlib.util,math,subprocess,sys,wave
import numpy as np
from PIL import Image,ImageOps,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
from hires import Surface,Sprite,Draw,new,SCALE
from typography import text,caption
spec=importlib.util.spec_from_file_location('shesh_rig',P/'rig.py');rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
W,H=540,960;FPS=24;SR=24000;D=45.;FF=imageio_ffmpeg.get_ffmpeg_exe();RATE=1.32
def Q(t):return round(t*FPS)/FPS
def S(t):return round(t*SR)
def ease(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
TRIM={'hook':(.20,7.52),'setup':(.20,8.02),'nabil-call':(.20,2.40),'reveal':(.20,8.72),'nabil-threat':(.20,3.22),'daughter':(.20,3.25),'choice-intro':(.28,2.60),'choice-a':(.20,8.66),'choice-b':(.20,6.82),'question':(.20,2.96)}
def load(name):
 a,b=TRIM[name];cmd=[FF,'-v','error','-i',str(P/(name+'.wav')),'-af',f'atrim=start={a}:end={b},asetpts=PTS-STARTPTS,atempo={RATE}','-f','f32le','-ar',str(SR),'-ac','1','pipe:1']
 return np.frombuffer(subprocess.run(cmd,stdout=subprocess.PIPE,check=True).stdout,dtype='<f4').copy()
V={n:load(n) for n in TRIM}
START={'hook':Q(.20),'setup':Q(6.0),'nabil-call':Q(12.0),'reveal':Q(13.85),'nabil-threat':Q(20.48),'daughter':Q(22.95),'choice-intro':Q(25.45),'choice-a':Q(27.33),'choice-b':Q(33.84),'question':Q(38.96)}
END={n:START[n]+len(v)/SR for n,v in V.items()};FREEZE=Q(42.0);LOOP=Q(43.0)
names=list(START);assert all(END[a]<=START[b] for a,b in zip(names,names[1:])),[(a,END[a],b,START[b]) for a,b in zip(names,names[1:]) if END[a]>START[b]]
assert END['question']<FREEZE and LOOP-FREEZE==1

def plate(p):return Surface(ImageOps.fit(Image.open(p).convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
FLAT=plate(P/'flat.png');HALL=plate(P/'hallway.png')
def over(im,s,x,y,size=27,color=(242,239,228,255),maxwidth=450,center=False):
 a=text(s,size,color,maxwidth);im.alpha_composite(a,((x-a.width/2) if center else x,y));return a
def tag(im,s,x,y,w=185):
 d=Draw(im);d.rounded_rectangle((x,y,x+w,y+39),5,fill=(8,14,19,230),outline=(106,145,141),width=1);over(im,s,x+w/2,y+10,19,(220,233,221,255),w-12,True)
def energy(name,t):
 k=S(t-START[name]);a=V[name]
 if k<0 or k>=len(a):return 0.
 x=a[max(0,k-400):min(len(a),k+400)];return float(np.sqrt(np.mean(x*x))) if len(x) else 0.
def shadow(im,x,y,rx=40):
 d=Draw(im);d.ellipse((x-rx,y-5,x+rx,y+6),fill=(5,11,17,170))
def actor(im,name,x,y,sc,t,pose=None,left=None,prop=None,speech=None,wet=False,walk=False,phase=0):
 v=energy(speech,t) if speech else 0;mouth=0 if v<.008 else (2 if v>.05 else 1)
 bob=1.2*math.sin(t*1.5+len(name))+(2*math.sin(phase*4*math.pi) if walk else 0);a=rig.draw(name,phase=phase if walk else t/3,walking=walk,mouth=mouth,blink=(t+len(name)*.31)%4.2<.1,bob=bob,head_lean=2*math.sin(t),emotion='concern' if name!='Nabil' else 'stern',arm_right=pose,arm_left=left,prop=prop)
 if wet:
  d=Draw(a)
  for dx,dy in [(145,117),(176,110),(190,133),(156,154)]:d.line((dx,dy,dx-3,dy+10),fill=(109,166,179,225),width=2)
 a=a.resize((round(a.width*sc),round(a.height*sc)),Image.Resampling.LANCZOS);im.alpha_composite(Sprite(a),(x,y))
def camera(t,silhouette=False):
 im=HALL.copy();shadow(im,270,707,37)
 if silhouette:
  # Same recognizable jacket/head silhouette, while the wet face remains concealed.
  fig=new('RGBA',(W,H));actor(fig,'Nabil',150,350,.70,0)
  a=fig.image;alpha=a.getchannel('A');rim=Image.new('RGBA',a.size,(104,151,160,255));rim.putalpha(alpha.filter(ImageFilter.MaxFilter(9)).point(lambda x:round(x*.72)));im.alpha_composite(Sprite(rim))
  solid=Image.new('RGBA',a.size,(27,39,46,255));solid.putalpha(alpha);im.alpha_composite(Sprite(solid))
 else:
  spoken='nabil-call' if START['nabil-call']<=t<END['nabil-call'] else ('nabil-threat' if START['nabil-threat']<=t<END['nabil-threat'] else None)
  actor(im,'Nabil',150,350,.70,t,wet=True,speech=spoken)
 return im

def phone(im,x,y,w=250,h=510,amount=True):
 d=Draw(im);d.rounded_rectangle((x,y,x+w,y+h),17,fill=(8,13,19),outline=(149,167,168),width=3)
 d.rounded_rectangle((x+12,y+17,x+w-12,y+h-17),11,fill=(239,232,229))
 d.rounded_rectangle((x+12,y+17,x+w-12,y+77),10,fill=(179,36,104))
 over(im,'বিকাশ',x+w/2,y+33,28,(255,248,245,255),w-35,True)
 over(im,'নাবিল',x+w/2,y+105,24,(55,48,51,255),w-35,True)
 if amount:
  over(im,'৳১',x+w/2,y+155,38,(37,41,40,255),w-35,True)
  d.line((x+26,y+215,x+w-26,y+215),fill=(193,183,178),width=1)
  over(im,'“দরজা খোলো”',x+w/2,y+251,27,(67,47,49,255),w-35,True)
 else:
  over(im,'রেফারেন্স মেসেজ',x+w/2,y+148,25,(55,48,51,255),w-35,True)
  for s,dy in [('বীমার টাকা পেয়েছ?',207),('অর্ধেক দাও।',253),('আমি মরিনি।',299)]:over(im,s,x+w/2,y+dy,28,(81,39,44,255),w-35,True)

def opening():
 im=FLAT.copy();phone(im,24,160,260,505)
 d=Draw(im);d.rounded_rectangle((295,253,522,663),9,fill=(8,15,20),outline=(134,157,156),width=2)
 c=camera(0,True).image.crop((65*SCALE,165*SCALE,475*SCALE,830*SCALE)).resize((207*SCALE,335*SCALE),Image.Resampling.LANCZOS)
 im.alpha_composite(Sprite(c),(305,306));tag(im,'CCTV',308,260,201)
 return im
FIRST=opening()
def mother_child(t,holding=False,phoneprop=False):
 im=FLAT.copy();shadow(im,285,669,42);actor(im,'Mita',175,350,.65,t,prop='phone' if phoneprop else None,pose=('chest',.35) if phoneprop else None)
 # Daughter moves slightly toward the door during the setup, then stays beside Mita.
 step=max(0.,min(.30,t-6.2));dx=130+69*step
 shadow(im,dx+78,658,29);actor(im,'Daughter',dx,430,.46,t,speech='daughter',walk=6.2<=t<6.5,phase=step/1.2)
 if holding:
  d=Draw(im);d.line((257,576,246,557),fill=(229,181,146),width=6);d.ellipse((248,563,256,572),fill=(229,181,146),outline=(18,24,39),width=1)
 return im

def monitor(t):
 im=mother_child(t)
 d=Draw(im);d.rounded_rectangle((24,115,235,398),9,fill=(8,15,20,230),outline=(131,156,154),width=2)
 c=camera(t).image.crop((75*SCALE,200*SCALE,465*SCALE,800*SCALE)).resize((191*SCALE,227*SCALE),Image.Resampling.LANCZOS)
 im.alpha_composite(Sprite(c),(34,161));tag(im,'CCTV',34,121,191)
 return im

def close_message(t):
 im=FLAT.copy();phone(im,77,121,386,625,amount=False)
 # A moving status light keeps this a live phone insert rather than a static title card.
 d=Draw(im);x=130+180*(.5+.5*math.sin(t*.9));d.line((x,690,x+35,690),fill=(110,152,142),width=2)
 return im

def choice(t):
 v=FREEZE if FREEZE<=t<LOOP else t
 im=FLAT.copy();shadow(im,328,662,40)
 # The right hand reaches for the latch; the other holds the emergency phone.
 actor(im,'Mita',218,340,.66,v,pose=('present',.95),prop='emergency')
 shadow(im,194,660,27);actor(im,'Daughter',116,430,.46,v)
 d=Draw(im)
 for y,letter,s in [(82,'A','999-এ ফোন'),(166,'B','দরজা খুলব')]:
  d.rounded_rectangle((25,y,515,y+68),9,fill=(7,15,20,235),outline=(132,171,160),width=2);d.ellipse((40,y+12,84,y+56),fill=(142,60,68));over(im,letter,62,y+17,26,(255,241,229,255),34,True);over(im,s,104,y+20,29,(237,241,226,255),370)
 tag(im,'999',25,718,117)
 return im

RAW_CUES={
'hook':[(.20,2.72,'মৃত স্বামীর বিকাশে মেসেজ—'),(2.72,4.2,'“দরজা খোলো।”'),(4.2,7.52,'আর দরজার বাইরে… তারই ছায়া!')],
'setup':[(.20,4.15,'ছয় মাস আগে বুড়িগঙ্গায় নিখোঁজ হয়েছিল নাবিল।'),(4.15,8.02,'এখন তার কণ্ঠ দরজার ওপার থেকে ডাকছে—')],
'nabil-call':[(.20,2.40,'মিতা, মেয়েকে নিয়ে বেরোও।')],
'reveal':[(.20,1.4,'মিতা বুঝল—'),(1.4,6.9,'নাবিল নিজের নিখোঁজ হওয়ার নাটক সাজিয়ে তার নামে বীমার টাকা তুলিয়েছে।'),(6.9,8.72,'এবার সে ভাগ চাইছে।')],
'nabil-threat':[(.20,3.22,'পুলিশ ডাকলে বলব, তুমিও সব জানতে!')],
'daughter':[(.20,3.25,'মা… আব্বুকে ঢুকতে দাও।')],
'choice-intro':[(.28,2.60,'মিতার সামনে দুই পথ।')],
'choice-a':[(.20,2.0,'A: 999-এ ফোন—'),(2.0,3.55,'সত্য প্রকাশ পাবে,'),(3.55,6.65,'কিন্তু মেয়ের সামনে বাবাকে ধরিয়ে দিতে হবে;'),(6.65,8.66,'মিতাও তদন্তে জড়াতে পারে।')],
'choice-b':[(.20,1.48,'B: দরজা খোলা—'),(1.48,3.50,'মেয়ে বাবাকে ফিরে পাবে,'),(3.50,6.82,'কিন্তু নাবিলের অপরাধে মিতাকেও জড়াতে হবে।')],
'question':[(.20,2.96,'তুমি হলে—A, নাকি B?')],
}
def cues():
 for name,parts in RAW_CUES.items():
  a=TRIM[name][0]
  for lo,hi,s in parts:yield START[name]+(lo-a)/RATE,min(END[name],START[name]+(hi-a)/RATE),s
def cap(t):
 for a,b,s in cues():
  if a<=t<b:return s
 return None

def frame(t):
 if t>=LOOP or t<1:im=FIRST.copy()
 elif 9.5<=t<13.85:
  # A tighter CCTV shot makes the wet face and the speaking character legible.
  im=camera(t).crop((125,245,415,760)).resize((W,H),Image.Resampling.LANCZOS);tag(im,'CCTV • দরজার বাইরে',26,70,265)
 elif t<13.85:im=monitor(t)
 elif t<17.3:im=close_message(t)
 elif t<22.95:im=monitor(t)
 elif t<25.45:im=mother_child(t,holding=True)
 else:im=choice(t)
 s=cap(t)
 if s:caption(im,s)
 return im.convert('RGB')

def filtered(v):
 p=subprocess.run([FF,'-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-af','highpass=f=140,lowpass=f=1650','-f','f32le','pipe:1'],input=v.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
 return np.frombuffer(p.stdout,dtype='<f4').copy()
def audio():
 n=S(D);a=np.zeros(n,dtype='float32');tt=np.arange(n)/SR;rng=np.random.default_rng(1601)
 def add(at,v,g=1):
  k=S(at);end=min(n,k+len(v));a[k:end]+=v[:end-k]*g
 for name,start in START.items():add(start,filtered(V[name]) if name.startswith('nabil-') else V[name],.68 if name.startswith('nabil-') else .82)
 # No score during the blackout's silence; bring back only a low suspense bed afterward.
 gate=np.clip(tt/.6,0,1)*np.clip((LOOP-tt)/.5,0,1)
 gap=1-np.clip((tt-5.55)/.25,0,1)+np.clip((tt-8.20)/.35,0,1);gate*=np.clip(gap,0,1)
 a+=(gate*(.0035*np.sin(2*np.pi*48*tt)+.0018*np.sin(2*np.pi*72*tt))).astype('float32')
 # Exactly the same notification tone at the opening and loop image.
 z=np.arange(S(.29))/SR;tone=.032*(np.sin(2*np.pi*880*z)+.5*np.sin(2*np.pi*1320*z))*np.sin(np.pi*z/.29)**2
 add(0,tone);add(LOOP,tone)
 for at in (5.82,6.31,6.80):
  z=np.arange(S(.16))/SR;add(at,(.035*np.sin(2*np.pi*110*z)+.01*rng.normal(size=len(z)))*np.exp(-z*23))
 print('PCM peak',float(np.max(np.abs(a))),flush=True)
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-.98,.98)*32767).astype('<i2').tobytes())
def subtitles():
 def ts(sec):
  ms=round(sec*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02},{ms:03}'
 with (ROOT/'shesh-bikash-bangla.srt').open('w',encoding='utf8') as f:
  for i,(a,b,s) in enumerate(cues(),1):f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')
def main():
 print('Clip timing',[(n,round(START[n],2),round(END[n],2)) for n in START],flush=True)
 audio();subtitles();out=ROOT/'shesh-bikash-1080x1920.mp4'
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-threads','4','-preset','medium','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t',str(D),str(out)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%120==0:print('Rendered',i/FPS,'/',D,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
