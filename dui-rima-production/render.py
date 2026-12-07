"""দুই রিমা — Bengali 45-second choice story, 2160x3840 output."""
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
spec=importlib.util.spec_from_file_location('rima_rig',P/'rig.py');rig=importlib.util.module_from_spec(spec);spec.loader.exec_module(rig)
W,H=540,960;FPS=24;SR=24000;D=45.;FF=imageio_ffmpeg.get_ffmpeg_exe()
def Q(t):return round(t*FPS)/FPS
def S(t):return round(t*SR)
def ease(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
# Trim only dead air at clip boundaries, then speed speech evenly without changing pitch.
RATE=1.16
TRIM={'hook':(.25,6.95),'mystery':(.18,12.0),'tension':(.17,13.52),'twist':(.18,7.38),'choice':(.17,6.43)}
def accelerated(name):
 a,b=TRIM[name];cmd=[FF,'-v','error','-i',str(P/(name+'.wav')),'-af',f'atrim=start={a}:end={b},asetpts=PTS-STARTPTS,atempo={RATE}','-ar',str(SR),'-ac','1','-f','f32le','pipe:1']
 return np.frombuffer(subprocess.run(cmd,stdout=subprocess.PIPE,check=True).stdout,dtype='<f4').copy()
V={n:accelerated(n) for n in TRIM}
START={'hook':Q(.16),'mystery':Q(6.1),'tension':Q(16.5),'twist':Q(29.25),'choice':Q(35.65)}
ENDS={n:START[n]+len(v)/SR for n,v in V.items()}
SILENCE_START=Q(28.4);SILENCE_END=START['twist'];FREEZE=43.;BLACK=44.
assert ENDS['hook']<=START['mystery'] and ENDS['mystery']<=START['tension']
assert ENDS['tension']<=SILENCE_START and ENDS['twist']<=START['choice'] and ENDS['choice']<FREEZE

def plate(p):return Surface(ImageOps.fit(Image.open(p).convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
APT=plate(P/'apartment.png');HALL=plate(P/'cctv-hallway.png')
def over(im,s,x,y,size=27,color=(240,239,231,255),maxwidth=450,center=False):
 a=text(s,size,color,maxwidth);im.alpha_composite(a,((x-a.width/2) if center else x,y));return a
def shadow(im,x,y,rx=35):
 d=Draw(im);d.ellipse((x-rx,y-4,x+rx,y+5),fill=(5,10,18,180))
def actor(im,x,y,sc,t,pose=None,phone=False,walk=False,phase=0,emotion='concern',turn=0):
 bob=1.4*math.sin(t*1.7)+(2.2*math.sin(phase*4*math.pi) if walk else 0)
 a=rig.draw('Rima',phase=phase if walk else t/3,walking=walk,mouth=0,blink=(t+.3)%4.1<.1,bob=bob,head_lean=2*math.sin(t*.8),emotion=emotion,arm_right=pose,prop='phone' if phone else None)
 if turn>0:
  # Repaint the same head with the gaze and features shifting toward the bedroom.
  d=Draw(a);cx=170+2*math.sin(t*.8);cy=131+bob
  d.ellipse((cx-44,cy-44,cx+44,cy+44),fill='#e5b592',outline='#121827',width=6)
  d.pieslice((cx-48,cy-47,cx+48,cy+20),180,345,fill='#492824');d.ellipse((cx+30,cy-25,cx+47,cy+18),fill='#492824')
  for dx in (-16,16):
   ex=cx+dx-12*turn;d.ellipse((ex-3,cy-5,ex+3,cy+4),fill='#121827')
   d.line((ex-7,cy-17,ex+7,cy-19),fill='#121827',width=3)
  d.arc((cx-10-8*turn,cy+18,cx+10-8*turn,cy+29),180,360,fill='#121827',width=3)
 a=a.resize((round(a.width*sc),round(a.height*sc)),Image.Resampling.LANCZOS);im.alpha_composite(Sprite(a),(x,y))
def door(im,opening=0):
 # Make the apartment entrance unmistakably closed and bolted.
 d=Draw(im);d.rectangle((311,348,443,630),fill=(24,25,30),outline=(84,77,68),width=4)
 d.rectangle((320,356,435,621),fill=(50,45,44),outline=(111,97,81),width=2)
 for l,r in ((327,373),(382,428)):
  for top,bottom in ((367,471),(487,608)):
   d.rectangle((l,top,r,bottom),fill=(43,41,42),outline=(84,74,65),width=2)
 d.rectangle((323,512,373,519),fill=(184,153,105),outline=(25,24,24),width=2)
 d.rounded_rectangle((328,504,340,527),3,fill=(195,171,121),outline=(22,23,24),width=2)
 # Bedroom door is the separate left door. Its dark aperture widens as it opens.
 if opening>0:
  d.rectangle((85,376,174,593),fill=(4,9,16),outline=(48,51,51),width=3)
  w=87*(1-.82*opening)
  d.polygon([(87,378),(87+w,380+12*opening),(87+w,591-6*opening),(87,592)],fill=(27,29,31),outline=(91,83,74),width=3)
  if w>18:d.ellipse((87+w-11,489,87+w-6,494),fill=(177,145,94))
def room(t,bed_open=0):
 im=APT.copy();door(im,bed_open);return im

def clock(im,label,x,y,w=150):
 d=Draw(im);d.rounded_rectangle((x,y,x+w,y+37),5,fill=(9,15,19,220),outline=(117,149,153),width=1)
 over(im,label,x+w/2,y+8,20,(221,238,233,255),w-14,True)
def camera_overlay(im,kind='outside'):
 d=Draw(im);d.rounded_rectangle((14,38,526,90),5,fill=(9,18,23,220),outline=(83,132,135),width=1)
 d.ellipse((27,55,37,65),fill=(221,90,88));over(im,'CCTV • ২:১৯',52,52,24,(206,235,229,255),250)
 over(im,'বাইরে' if kind=='outside' else 'ভেতরে',477,53,22,(211,235,229,255),80,True)
 # A few restrained scan lines are an overlay, not false camera detail.
 for y in (165,285,405,525,645,765):d.line((18,y,522,y),fill=(110,150,153,35),width=1)
def outside(t,mode='shush',ui=True):
 im=HALL.copy();shadow(im,270,684,37)
 pose=('shush',1) if mode=='shush' else (('point',1) if mode=='point' else None)
 actor(im,150,340,.69,t,pose=pose,emotion='stern')
 if ui:camera_overlay(im)
 return im

def phone_comparison(im,t):
 # Both explicit clocks appear together: current phone time and future CCTV.
 d=Draw(im);d.rounded_rectangle((121,123,419,718),25,fill=(7,11,17),outline=(151,163,164),width=4)
 d.rounded_rectangle((133,139,407,700),14,fill=(24,32,38));clock(im,'ফোন • ২:১৩',153,158,234)
 img=outside(t,'point',False).image.crop((85*SCALE,220*SCALE,455*SCALE,780*SCALE)).resize((250*SCALE,378*SCALE),Image.Resampling.LANCZOS)
 im.alpha_composite(Sprite(img),(145,220));clock(im,'CCTV • ২:১৯',153,617,234)

def dual_feeds(t):
 im=room(t);d=Draw(im)
 # The viewer is a third visible figure, separate from both camera feeds.
 shadow(im,260,850,55);actor(im,121,465,.79,t,pose=('chest',.75),phone=True)
 d=Draw(im);d.rounded_rectangle((10,115,530,490),10,fill=(7,12,17,240),outline=(116,142,143),width=2)
 left=outside(t,'still',False).image.crop((30*SCALE,200*SCALE,510*SCALE,830*SCALE)).resize((240*SCALE,320*SCALE),Image.Resampling.LANCZOS)
 im.alpha_composite(Sprite(left),(20,157))
 inside=room(t);progress=ease((t-29.6)/4.6);x=72+progress*95
 shadow(inside,x+99,718,28);actor(inside,x,435,.58,t,pose=('point',max(0,(progress-.65)/.35)),walk=progress<.96,phase=(t-29.6)/1.2)
 right=inside.image.crop((48*SCALE,240*SCALE,492*SCALE,830*SCALE)).resize((240*SCALE,320*SCALE),Image.Resampling.LANCZOS)
 im.alpha_composite(Sprite(right),(280,157));clock(im,'বাইরে • ২:১৯',25,119,230);clock(im,'ভেতরে • ২:১৯',285,119,230)
 return im

def decision(t):
 v=FREEZE if FREEZE<=t<BLACK else t
 im=room(v);shadow(im,250,800,45);actor(im,135,395,.79,v,pose=('chest',.78),phone=True)
 d=Draw(im)
 for y,letter,s in [(105,'A','দরজা খুলব'),(192,'B','CCTV বন্ধ করব')]:
  d.rounded_rectangle((30,y,510,y+70),10,fill=(8,15,20,235),outline=(145,187,184),width=2)
  d.ellipse((44,y+13,88,y+57),fill=(116,70,73),outline=(210,200,184),width=1)
  over(im,letter,66,y+19,27,(255,244,231,255),35,True);over(im,s,111,y+23,29,(235,243,237,255),350)
 return im

# Original timing anchors map to accelerated clips. Captions use exact source wording.
RAW_CUES={
'hook':[(.25,3.04,'দরজা খুলবে, নাকি পালাবে?'),(3.04,6.95,'বাইরে দাঁড়িয়ে আছে রিমারই আরেকটা মুখ।')],
'mystery':[(.18,3.62,'বাইরের রিমা ক্যামেরার দিকে তাকিয়ে ঠোঁটে আঙুল রাখল—'),(3.62,4.68,'“খুলো না।”'),(4.68,8.62,'ঠিক তখনই দরজার ওপাশ থেকে তার নিজের গলা এল—'),(8.62,12.,'“রিমা, দরজা খোলো। আমি বাইরে।”')],
 'tension':[(.17,2.56,'ছয় মিনিট ভবিষ্যতের ফুটেজ।'),(2.56,6.65,'ক্যামেরার রিমা এবার ভেতরের ঘরের দিকে আঙুল তুলল।'),(6.65,8.25,'রিমা ঘুরে তাকাল—'),(8.25,9.52,'ঘর ফাঁকা।'),(9.52,13.52,'তারপর শোবার ঘরের দরজাটা নিজে থেকেই খুলে গেল।')],
 'twist':[(.18,1.97,'ক্যামেরায় দুজনই রিমা।'),(1.97,4.72,'কিন্তু ছিটকিনির দিকে এগোচ্ছে…'),(4.72,7.38,'যে রিমা ফোনটা দেখছে, সে নয়।')],
 'choice':[(.17,1.4,'A: দরজা খুলবে।'),(1.4,3.6,'B: CCTV বন্ধ করবে।'),(3.6,6.43,'রিমার জায়গায় তুমি হলে—A না B?')],
}
def cues():
 for name,parts in RAW_CUES.items():
  a=TRIM[name][0]
  for lo,hi,s in parts:
   # The actual atempo result can differ by a few milliseconds: clip last endpoint.
   yield START[name]+(lo-a)/RATE,min(ENDS[name],START[name]+(hi-a)/RATE),s
def cap(t):
 for a,b,s in cues():
  if a<=t<b:return s
 return None

def frame(t):
 if t>=BLACK:im=new('RGBA',(W,H),(0,0,0,255))
 elif t>=35.65:im=decision(t)
 elif t>=START['twist']:im=dual_feeds(t)
 elif t>=22.1:
  opening=ease((t-25.5)/2.5);im=room(t,opening)
  shadow(im,245,711,37);turn=ease((t-22.1)/.65)*(1-ease((t-24.2)/.7));actor(im,139,400,.64,t,pose=('chest',.55),phone=True,turn=turn)
 elif t>=16.5:
  im=room(t);shadow(im,248,710,37);actor(im,139,400,.64,t,pose=('chest',.55),phone=True);phone_comparison(im,t)
 elif t>=6.1:
  im=outside(t,'shush' if t<10.4 else 'still')
 else:
  im=room(t);shadow(im,257,693,40);actor(im,150,383,.63,t,pose=('present',.93))
  # First hook includes the CCTV portrait and the hand on the door latch.
  d=Draw(im);d.rounded_rectangle((20,78,220,325),8,fill=(8,14,20,235),outline=(126,155,155),width=2)
  feed=outside(t,'still',False).image.crop((95*SCALE,240*SCALE,445*SCALE,760*SCALE)).resize((184*SCALE,216*SCALE),Image.Resampling.LANCZOS)
  im.alpha_composite(Sprite(feed),(28,101));clock(im,'CCTV • ২:১৯',27,80,186)
 s=cap(t)
 if s:caption(im,s)
 return im.convert('RGB')

def audio():
 n=S(D);a=np.zeros(n,dtype='float32');tt=np.arange(n)/SR;rng=np.random.default_rng(512)
 def add(at,v,g=1):
  k=S(at);end=min(n,k+len(v));a[k:end]+=v[:end-k]*g
 for name,start in START.items():add(start,V[name],.70 if name=='twist' else .82)
 # Quiet original drone; absolute silence after the creak and before the twist.
 gate=np.clip(tt/.7,0,1)*np.clip((SILENCE_START-tt)/.5,0,1)
 gate+=np.clip((tt-SILENCE_END)/.4,0,1)*np.clip((BLACK-tt)/.5,0,1)
 a+=(gate*(.004*np.sin(2*np.pi*48*tt)+.002*np.sin(2*np.pi*72.2*tt)+.0009*np.sin(2*np.pi*(95*tt+.17*np.sin(tt*.4))))).astype('float32')
 for t in (6.30,6.80,7.30):
  z=np.arange(S(.17))/SR;add(t,(.045*np.sin(2*np.pi*115*z)+.014*rng.normal(size=len(z)))*np.exp(-z*22))
 z=np.arange(S(1.0))/SR;add(26.65,.018*np.sin(2*np.pi*(125*z+42*z*z))*np.sin(np.pi*z)**2+.003*rng.normal(size=len(z))*np.sin(np.pi*z)**2)
 assert np.max(np.abs(a[S(SILENCE_START):S(SILENCE_END)]))==0
 print('PCM peak:',float(np.max(np.abs(a))),flush=True)
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-.98,.98)*32767).astype('<i2').tobytes())

def write_subtitles():
 def ts(seconds):
  ms=round(seconds*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);sec,ms=divmod(ms,1000)
  return f'{h:02}:{m:02}:{sec:02},{ms:03}'
 with (ROOT/'dui-rima-bangla.srt').open('w',encoding='utf8') as f:
  for i,(a,b,s) in enumerate(cues(),1):f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')
def main():
 print('clip starts/ends:',[(n,round(START[n],2),round(ENDS[n],2)) for n in START],flush=True)
 audio();write_subtitles();out=ROOT/'dui-rima-2160x3840.mp4'
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-threads','4','-preset','fast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t',str(D),str(out)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%120==0:print('Rendered',i/FPS,'/',D,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
