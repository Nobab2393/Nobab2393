"""Nine-and-a-half-second finale approval test, not the full story."""
from pathlib import Path
import math,subprocess,wave,importlib.util
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import imageio_ffmpeg,rig
P=Path(__file__).resolve().parent;ROOT=P.parent;W,H,FPS,D,SR=540,960,24,9.5,24000;FF=imageio_ffmpeg.get_ffmpeg_exe()
spec=importlib.util.spec_from_file_location('episode1_render',ROOT/'bal-somaj-part1-polished'/'render.py');base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
with wave.open(str(P/'sakib-truffle.wav'),'rb') as w:
 assert (w.getnchannels(),w.getsampwidth(),w.getframerate())==(1,2,SR);VOICE=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
SPEECH=4.65

def ease(x):x=max(0,min(1,x));return x*x*(3-2*x)
def energy(t):
 k=round((t-SPEECH)*SR)
 if k<0 or k>=len(VOICE):return 0
 v=VOICE[max(0,k-480):min(len(VOICE),k+480)];return float(np.sqrt(np.mean(v*v))) if len(v) else 0

def character(im,name,x,y,scale,t,speech=False,walk=0,bite=0,prop=None,emotion='neutral',gesture=0):
 phase=t/1.2 if walk else t/2.8;e=energy(t) if speech else 0;mouth=0 if e<.008 else (2 if e>.052 else 1)
 blink=(t+len(name)*.29)%3.7<.11;bob=1.3*math.sin(t*2+len(name))+(2*math.sin(phase*4*math.pi) if walk else 0)
 a=rig.draw(name,phase=phase,walking=walk,mouth=mouth,blink=blink,gesture=gesture,bob=bob,emotion=emotion,head_lean=2*math.sin(t*1.7+len(name)),bite=bite,prop=prop)
 a=a.resize((round(a.width*scale),round(a.height*scale)),Image.Resampling.LANCZOS)
 shadow=Image.new('RGBA',im.size);d=ImageDraw.Draw(shadow);foot=y+485*scale;d.ellipse((x+110*scale,foot-2,x+240*scale,foot+9),fill=(5,8,18,75));im.alpha_composite(shadow);im.alpha_composite(a,(round(x),round(y)))

def platter(im,lift=1):
 d=ImageDraw.Draw(im,'RGBA');d.ellipse((93,568,447,701),fill=(89,67,57),outline=(238,197,133),width=6);d.ellipse((111,582,429,684),fill=(226,204,167),outline=(255,231,186),width=4)
 for x,y in ((180,627),(250,616),(321,631),(217,654),(289,657),(363,650)):
  d.ellipse((x-22,y-20,x+22,y+20),fill=(101,55,33),outline=(47,30,25),width=4);d.ellipse((x-11,y-12,x-4,y-6),fill=(182,126,88))
 # An opaque dome fully hides the chocolates until it moves upward.
 yy=-round(185*lift);points=[(270+175*math.cos(a),678-115*math.sin(a)+yy) for a in np.linspace(math.pi,0,50)]
 d.polygon(points,fill=(181,177,165),outline=(244,220,180),width=5);d.line((95,678+yy,445,678+yy),fill=(245,223,183),width=6);d.ellipse((246,550+yy,294,575+yy),fill=(239,220,183),outline=(59,55,55),width=3)
 # Jabbar's sleeved arm and hand stay attached to the moving handle.
 hand=(282,560+yy);elbow=(410,hand[1]-64);outer=(545,hand[1]-100);d.line((outer,elbow,hand),fill=(18,24,39),width=24,joint='curve');d.line((outer,elbow,hand),fill=(232,231,219),width=17,joint='curve');d.ellipse((hand[0]-12,hand[1]-10,hand[0]+12,hand[1]+10),fill=(229,181,146),outline=(18,24,39),width=3)
 a=base.text('গোবর স্পেশাল',33,(255,246,218,255));d.rounded_rectangle((150,716,390,770),8,fill=(33,25,27),outline=(219,175,109),width=2);im.alpha_composite(a,((W-a.width)//2,726))

def frame(t):
 # Exactly twelve identical frames immediately after the bite.
 v=3.958333333 if 4.0<=t<4.5 else t
 im=base.HALL.copy()
 if 2.2<=t<3.2:
  shade=Image.new('RGBA',(W,H),(10,7,16,105));im.alpha_composite(shade);platter(im,ease((t-2.3)/.65))
 else:
  travel=min(v,1.65)*117;walking=v<1.65
  bite=ease((v-3.25)/.55) if v<4.5 else 0
  character(im,'Jabbar',245,300,.78,v,emotion='smile',gesture=.20+.12*math.sin(v*2))
  character(im,'Waiter',342,405,.58,v,emotion='neutral')
  character(im,'Sakib',-160+travel,305,.78,v,speech=t>=SPEECH,walk=walking,bite=bite,prop='truffle' if 3.30<=v<4.5 else None,emotion='panic' if v<4.5 else 'smile')
  # The tray is at the waiter's hand height, rather than on the floor.
  d=ImageDraw.Draw(im,'RGBA');d.ellipse((254,575,413,613),fill=(185,161,130),outline=(245,216,166),width=3)
  if v<2.2:
   dome=[(333+75*math.cos(a),593-49*math.sin(a)) for a in np.linspace(math.pi,0,40)];d.polygon(dome,fill=(182,177,166),outline=(242,217,174),width=3);d.line((258,593,408,593),fill=(241,218,181),width=4);d.ellipse((325,535,341,546),fill=(239,220,183),outline=(59,55,55),width=2)
  else:
   for x in (280,310,340,370):d.ellipse((x-9,584,x+9,601),fill=(100,52,32),outline=(45,29,25),width=2)
 if 4.77<=t<7.35:base.caption(im,'এটা তো চকলেট ট্রাফল!')
 return im.convert('RGB')

def audio():
 n=round(D*SR);a=np.zeros(n,dtype='float32');j=round(SPEECH*SR);a[j:j+len(VOICE)]+=VOICE*.9
 def add(at,v):k=round(at*SR);a[k:k+len(v)]+=v.astype('float32')
 # A few soft heel contacts; the lid shot and half-second bite hold stay quiet.
 for at in (.30,.90,1.50):
  t=np.arange(round(.075*SR))/SR;add(at,.045*np.exp(-t*42)*np.sin(2*np.pi*150*t))
 t=np.arange(round(.10*SR))/SR;add(3.83,.035*np.exp(-t*30)*np.sin(2*np.pi*400*t))
 # Light, original instrumental after the speech starts, kept low and faded out.
 t=np.arange(n)/SR;mask=np.clip((t-7.3)/.4,0,1)*np.clip((D-t)/.5,0,1);a+=(.003*np.sin(2*np.pi*196*t)*mask).astype('float32')
 a[round(2.2*SR):round(3.2*SR)]=0;a[round(4.0*SR):round(4.5*SR)]=0
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())

def main():
 audio();out=ROOT/'bal-somaj-2009-part3-motion-test-1080x1920.mp4';cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(out)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%48==0:print('Rendered',i/FPS,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
