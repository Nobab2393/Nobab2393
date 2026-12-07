"""একই মুখ — 45-second Bengali suspense choice, vertical 1080x1920."""
from pathlib import Path
import importlib.util,math,subprocess,sys,wave
import numpy as np
from PIL import Image,ImageOps,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
from hires import Surface,Sprite,Draw,new,SCALE
from typography import text,caption
spec=importlib.util.spec_from_file_location('ekoi_rig',P/'rig.py');rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
W,H=540,960;FPS=24;SR=48000;D=45.;FF=imageio_ffmpeg.get_ffmpeg_exe()
def Q(t):return round(t*FPS)/FPS
def S(t):return round(t*SR)
def ease(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
def load(name):
 # Preserve the chosen narration pace and resample disparate source rates to a common mix rate.
 cmd=[FF,'-v','error','-i',str(P/(name+'.wav')),'-ar',str(SR),'-ac','1','-f','f32le','pipe:1']
 return np.frombuffer(subprocess.run(cmd,stdout=subprocess.PIPE,check=True).stdout,dtype='<f4').copy()
V={n:load(n) for n in ('inside-stop','hook','guard','key','recorded','inside-who','reveal','choice')}
START={'inside-stop':Q(0),'hook':Q(2.0),'guard':Q(7.1),'key':Q(11.8),'recorded':Q(17.25),'inside-who':Q(23.0),'reveal':Q(24.6),'choice':Q(30.0)}
END={n:START[n]+len(v)/SR for n,v in V.items()}
FREEZE=Q(41.5);BLACK=Q(42.5)
names=list(START)
assert all(END[a]<=START[b] for a,b in zip(names,names[1:])) and END['choice']<FREEZE and BLACK-FREEZE==1

def plate(p):return Surface(ImageOps.fit(Image.open(p).convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
HALL=plate(P/'corridor.png');CCTV=plate(P/'cctv.png')
def over(im,s,x,y,size=27,color=(240,239,231,255),maxwidth=450,center=False):
 a=text(s,size,color,maxwidth);im.alpha_composite(a,((x-a.width/2) if center else x,y));return a
def tag(im,s,x,y,w=185):
 d=Draw(im);d.rounded_rectangle((x,y,x+w,y+38),5,fill=(6,13,18,225),outline=(103,139,139),width=1);over(im,s,x+w/2,y+9,19,(217,236,229,255),w-12,True)
def shadow(im,x,y,rx=42):
 d=Draw(im);d.ellipse((x-rx,y-5,x+rx,y+6),fill=(7,14,19,180))
def energy(name,t):
 k=S(t-START[name]);a=V[name]
 if k<0 or k>=len(a):return 0.
 x=a[max(0,k-800):min(len(a),k+800)];return float(np.sqrt(np.mean(x*x))) if len(x) else 0.
def actor(im,x,y,sc,t,prop=None,pose=None,walk=False,phase=0,speech=None,look=False,flip=False):
 vol=energy(speech,t) if speech else 0;mouth=0 if vol<.008 else (2 if vol>.05 else 1)
 bob=1.2*math.sin(t*1.6)+(2*math.sin(phase*4*math.pi) if walk else 0)
 a=rig.draw('Sabbir',phase=phase if walk else t/3,walking=walk,mouth=mouth,blink=(t+.6)%4.2<.11,bob=bob,emotion='concern',head_lean=(5 if look else 2)*math.sin(t*1.2),arm_right=pose,prop=prop)
 a=a.resize((round(a.width*sc),round(a.height*sc)),Image.Resampling.LANCZOS)
 if flip:a=ImageOps.mirror(a)
 im.alpha_composite(Sprite(a),(x,y))
def hallway(t,prop='key',pose=('present',.65),crack=0,look=False):
 im=HALL.copy();d=Draw(im)
 if crack>0:
  # The narrow black sliver is the doorway opening only a little.
  d.polygon([(349,280),(349+8*crack,276),(349+8*crack,696),(349,693)],fill=(3,7,12))
  # Rotating lock spindle makes the otherwise invisible action readable.
  angle=ease(min(crack*2,1))*math.pi/2;cx,cy=368,466
  d.ellipse((cx-13,cy-13,cx+13,cy+13),fill=(139,113,73),outline=(27,29,26),width=2)
  d.line((cx-7*math.cos(angle),cy-7*math.sin(angle),cx+7*math.cos(angle),cy+7*math.sin(angle)),fill=(32,31,28),width=4)
 shadow(im,268,688,45);actor(im,139,323,.75,t,prop=prop,pose=pose,look=look)
 if crack>0 and t<23:
  # An inset makes the self-turning lock clear even at phone-screen size.
  d=Draw(im);d.rounded_rectangle((26,128,200,297),8,fill=(9,16,20,232),outline=(125,149,145),width=2)
  d.ellipse((64,150,162,248),fill=(120,94,61),outline=(214,185,122),width=3)
  cx,cy=113,199;angle=crack*math.pi/2
  d.line((cx-25*math.cos(angle),cy-25*math.sin(angle),cx+25*math.cos(angle),cy+25*math.sin(angle)),fill=(32,27,24),width=7)
  over(im,'লক',113,262,19,(220,223,209,255),130,True)
 return im

def guard_call(t):
 im=hallway(t,prop='phone-key',pose=('chest',.7),look=True)
 d=Draw(im);d.rounded_rectangle((28,130,250,290),10,fill=(8,17,22,229),outline=(126,159,157),width=2)
 over(im,'নিরাপত্তারক্ষী',139,151,24,(222,238,227,255),200,True)
 over(im,'ফোন কল',139,203,23,(190,217,206,255),185,True)
 return im

def recorded_scene(t):
 im=hallway(t,prop='phone-key',pose=('chest',.7));d=Draw(im)
 d.rounded_rectangle((246,105,519,645),17,fill=(5,11,16),outline=(154,173,171),width=3)
 d.rounded_rectangle((258,120,507,630),10,fill=(24,35,39))
 # Security camera image, drawn inside the phone; same rig/outfit as the viewer.
 c=CCTV.copy();u=t-14.8;travel=min(max(u,0),2.3)*42
 # Recorded Sabbir approaches, faces the camera to warn, then crosses the threshold.
 opening=ease((u-2.0)/.8);enter=ease((u-6.1)/.8);d=Draw(c)
 if opening:d.polygon([(331,257),(331+17*opening,254),(331+17*opening,676),(331,674)],fill=(4,9,14))
 figure=new('RGBA',(W,H));shadow(figure,212+travel+72*enter,706,30);actor(figure,117+travel+72*enter,408,.57,t,prop='key',pose=('present',.55) if u>4 else None,walk=u<2.3 or enter>0,phase=u/1.3,speech='recorded')
 if enter:
  figure.image.putalpha(figure.image.getchannel('A').point(lambda x:round(x*(1-enter))))
 c.alpha_composite(figure)
 crop=c.image.crop((50*SCALE,125*SCALE,490*SCALE,830*SCALE)).resize((226*SCALE,388*SCALE),Image.Resampling.LANCZOS)
 im.alpha_composite(Sprite(crop),(269,188));tag(im,'রেকর্ড • ৫ মিনিট আগে',268,137,228)
 d=Draw(im);d.line((279,596,487,596),fill=(124,145,144),width=2);p=ease((t-14.8)/6.3);d.ellipse((279+198*p,590,291+198*p,602),fill=(225,95,90))
 return im

def decision(t):
 v=FREEZE if FREEZE<=t<BLACK else t
 im=new('RGBA',(W,H),(8,15,20,255));left=new('RGBA',(270,720),(15,26,31,255));right=new('RGBA',(270,720),(15,26,31,255))
 # In each panel the correct portion of the hallway remains visible, no blurred fill.
 l=HALL.image.crop((0,180*SCALE,270*SCALE,900*SCALE)).resize((270*SCALE,720*SCALE),Image.Resampling.LANCZOS)
 r=HALL.image.crop((270*SCALE,180*SCALE,540*SCALE,900*SCALE)).resize((270*SCALE,720*SCALE),Image.Resampling.LANCZOS)
 left.alpha_composite(Sprite(l),(0,0));right.alpha_composite(Sprite(r),(0,0))
 # A takes the stair route; B reaches for the closed door.
 u=max(0,v-30);phase=u/1.3;x=35-min(u,.9)*72
 shadow(left,x+75,640,32);actor(left,x-13,340,.52,v,prop='key',walk=u<.9,phase=phase,flip=True)
 shadow(right,105,640,32);actor(right,14,340,.55,v,prop='key',pose=('present',.85))
 im.alpha_composite(left,(0,150));im.alpha_composite(right,(270,150));d=Draw(im);d.line((270,145,270,870),fill=(154,179,174),width=2)
 for x,letter,s in [(7,'A','পালাব'),(277,'B','দরজা খুলব')]:
  d.rounded_rectangle((x,77,x+256,143),8,fill=(9,17,23,232),outline=(127,162,154),width=1);d.ellipse((x+10,88,x+52,130),fill=(122,64,68));over(im,letter,x+31,94,26,(255,240,228,255),35,True);over(im,s,x+65,97,25,(241,239,224,255),185)
 return im

CUES={
'inside-stop':[(0,None,'দরজা খুলিস না!')],
'hook':[(0,1.86,'রাত দুটোয় সাব্বির শুনল—'),(1.86,None,'তার নিজের গলাই তাকে থামাচ্ছে।')],
'guard':[(0,1.0,'স্যার,'),(1.0,None,'CCTV-তে তো আপনি পাঁচ মিনিট আগে ফ্ল্যাটে ঢুকেছেন!')],
'key':[(0,None,'কিন্তু সাব্বিরের হাতে তখনও ছিল তার ফ্ল্যাটের চাবি।')],
'recorded':[(0,2.1,'বাইরে যে দাঁড়িয়ে আছে…'),(2.1,None,'তাকে ঢুকতে দিও না।')],
'inside-who':[(0,None,'বাইরে কে?')],
'reveal':[(0,1.6,'এবার সাব্বির বুঝল—'),(1.6,None,'ভেতরের লোকটাও নিজেকে আসল ভাবছে।')],
'choice':[(0,2.45,'এখন তার সামনে দুটো পথ—'),(2.45,3.65,'A: পালিয়ে যাবে।'),(3.65,6.8,'B: দরজা খুলে নিজেরই মুখোমুখি হবে।'),(6.8,None,'সাব্বিরের জায়গায় তুমি হলে—A, নাকি B?')],
}
def cues():
 for name,parts in CUES.items():
  for lo,hi,s in parts:yield START[name]+lo,START[name]+(len(V[name])/SR if hi is None else hi),s
def cap(t):
 for a,b,s in cues():
  if a<=t<b:return s
 return None

def frame(t):
 if t>=BLACK:im=new('RGBA',(W,H),(0,0,0,255))
 elif t>=START['choice']:im=decision(t)
 elif t>=21.75:im=hallway(t,crack=ease((t-21.75)/1.0),pose=('chest',.4))
 elif t>=14.8:im=recorded_scene(t)
 elif t>=7.0 and t<11.7:im=guard_call(t)
 elif 6.1<=t<7.0:im=hallway(t,look=True,pose=('head',.3))
 else:im=hallway(t)
 if 11.8<=t<14.8:
  d=Draw(im);d.rounded_rectangle((25,122,214,313),9,fill=(7,14,19,230),outline=(117,152,150),width=2)
  d.ellipse((65,172,111,218),outline=(227,194,118),width=7);d.line((103,207,157,260),fill=(227,194,118),width=8)
  d.line((137,240,147,229),fill=(227,194,118),width=6);d.line((148,252,158,241),fill=(227,194,118),width=6)
  over(im,'ফ্ল্যাটের চাবি',119,274,21,(226,229,207,255),170,True)
 if t<6.2:tag(im,'রাত ২:০০',24,64,142)
 s=cap(t)
 if s:caption(im,s)
 return im.convert('RGB')

def filter_voice(v,lo,hi):
 p=subprocess.run([FF,'-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-af',f'highpass=f={lo},lowpass=f={hi}','-f','f32le','pipe:1'],input=v.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
 return np.frombuffer(p.stdout,dtype='<f4').copy()
def audio():
 n=S(D);a=np.zeros(n,dtype='float32');tt=np.arange(n)/SR;rng=np.random.default_rng(2202)
 def add(at,v,g=1):
  k=S(at);end=min(n,k+len(v));a[k:end]+=v[:end-k]*g
 for name,start in START.items():
  if name.startswith('inside-'):add(start,filter_voice(V[name],150,1450),.62)
  elif name=='guard':add(start,filter_voice(V[name],200,2200),.75)
  elif name=='recorded':add(start,filter_voice(V[name],100,4200),.63)
  else:add(start,V[name],.8)
 gate=np.clip(tt/.5,0,1)*np.clip((BLACK-tt)/.55,0,1)
 a+=(gate*(.0036*np.sin(2*np.pi*49*tt)+.0019*np.sin(2*np.pi*73.4*tt))).astype('float32')
 # Footsteps, telephone chirps and the lock rotating/opening.
 for at in (6.18,6.53):
  z=np.arange(S(.13))/SR;add(at,(.022*np.sin(2*np.pi*92*z)+.006*rng.normal(size=len(z)))*np.exp(-z*23))
 for at in (6.48,6.72):
  z=np.arange(S(.10))/SR;add(at,.012*np.sin(2*np.pi*720*z)*np.sin(np.pi*z/.1)**2)
 z=np.arange(S(.75))/SR;add(21.82,.015*np.sin(2*np.pi*(510*z-160*z*z))*np.sin(np.pi*z/.75)**2+.008*rng.normal(size=len(z))*np.exp(-z*7))
 print('PCM peak',float(np.max(np.abs(a))),flush=True)
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-.98,.98)*32767).astype('<i2').tobytes())
def subtitles():
 def ts(sec):
  ms=round(sec*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02},{ms:03}'
 with (ROOT/'ekoi-mukh-bangla.srt').open('w',encoding='utf8') as f:
  for i,(a,b,s) in enumerate(cues(),1):f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')
def main():
 print('Clip timing',[(n,round(START[n],2),round(END[n],2)) for n in START],flush=True)
 audio();subtitles();out=ROOT/'ekoi-mukh-1080x1920.mp4'
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-threads','4','-preset','medium','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t',str(D),str(out)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%120==0:print('Rendered',i/FPS,'/',D,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
