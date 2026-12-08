"""What If You Could Respawn? Procedural animated Bengali shorts story."""
from pathlib import Path
import math,sys,subprocess,wave
import numpy as np
from PIL import Image,ImageOps,ImageDraw,ImageFilter
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'))
from hires import Surface,Sprite,Draw,new,SCALE
from typography import text,caption
W,H=540,960;FPS=24;SR=24000;FF=imageio_ffmpeg.get_ffmpeg_exe()
def S(t):return round(t*SR)
def Q(t):return round(t*FPS)/FPS
def ease(x):x=max(0.,min(1.,x));return x*x*(3-2*x)
def load(n):
 with wave.open(str(P/(n+'.wav')),'rb') as f:
  assert (f.getnchannels(),f.getsampwidth(),f.getframerate())==(1,2,SR)
  return np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
V={n:load(n) for n in ['hook','gift','cost','break','twist','end']}
START={'hook':Q(.08),'gift':Q(5.75),'cost':Q(19.0),'break':Q(30.0),'twist':Q(37.5),'end':Q(47.0)}
END={n:START[n]+len(v)/SR for n,v in V.items()};D=Q(55.0)
assert all(END[a]<START[b] for a,b in zip(list(START),list(START)[1:])) and END['end']<D

def plate(n):return Surface(ImageOps.fit(Image.open(P/(n+'.png')).convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))
CITY=plate('city');ROOM=plate('room');VOID=plate('void');LAB=plate('lab')
def over(im,s,x,y,size=29,color=(255,248,235,255),maxwidth=450,center=False):
 a=text(s,size,color,maxwidth);im.alpha_composite(a,((x-a.width/2) if center else x,y));return a
def english(im,s,x,y,size=34,fill=(242,244,239,255),center=False,stroke=2):
 from PIL import ImageFont
 f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',round(size*SCALE));d=ImageDraw.Draw(im.image);bbox=d.textbbox((0,0),s,font=f,stroke_width=stroke*SCALE);px=int((x-(bbox[2]-bbox[0])/SCALE/2 if center else x)*SCALE);d.text((px,y*SCALE),s,font=f,fill=fill,stroke_width=stroke*SCALE,stroke_fill=(7,10,15,255))
def chip(im,s,x,y,w=160):
 d=Draw(im);d.rounded_rectangle((x,y,x+w,y+52),7,fill=(6,12,21,225),outline=(130,222,217),width=2);english(im,s,x+w/2,y+7,25,center=True)
def limb(d,points,color,w=17):
 d.line(points,fill=(12,17,25),width=w+6,joint='curve');d.line(points,fill=color,width=w,joint='curve')
 for x,y in points[1:-1]:d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=color)
def figure(mode='stand',phase=0,grey=False,gender='male',col=None):
 """Articulated clothed figure, actual joint positions vary with each pose."""
 im=new('RGBA',(300,460));d=Draw(im);red=(191,42,55) if not grey else (128,132,139);shirt=col or red;pants=(38,39,48);skin=(231,181,156);x=150
 bob=4*math.sin(phase*2*math.pi);head=(150,80+bob);shoulder=125+bob;hip=244+bob
 if mode=='fall':
  arms=[[(120,137+bob),(75,105+bob),(55,63+bob)],[(180,137+bob),(225,106+bob),(250,63+bob)]];legs=[[(132,hip),(95,296+bob),(66,351+bob)],[(168,hip),(205,296+bob),(237,353+bob)]]
 elif mode=='run':
  swing=math.sin(phase*2*math.pi);arms=[[(120,137+bob),(99+20*swing,177+bob),(74+40*swing,205+bob)],[(180,137+bob),(201-20*swing,177+bob),(226-40*swing,205+bob)]]
  legs=[[(132,hip),(113+32*swing,302+bob),(84+60*swing,354+bob-20*max(0,swing))],[(168,hip),(187-32*swing,302+bob),(216-60*swing,354+bob-20*max(0,-swing))]]
 elif mode=='grip':
  arms=[[(120,137+bob),(66,114+bob),(15,82+bob)],[(180,137+bob),(234,114+bob),(285,82+bob)]];legs=[[(132,hip),(108,303+bob),(83,350+bob)],[(168,hip),(198,299+bob),(222,348+bob)]]
 elif mode=='pray':
  arms=[[(120,137+bob),(108,181+bob),(149,180+bob)],[(180,137+bob),(192,181+bob),(151,180+bob)]];legs=[[(132,hip),(128,305+bob),(127,365+bob)],[(168,hip),(172,305+bob),(174,365+bob)]]
 elif mode=='drink':
  arms=[[(120,137+bob),(100,181+bob),(83,219+bob)],[(180,137+bob),(205,155+bob),(168,82+bob)]];legs=[[(132,hip),(128,305+bob),(127,365+bob)],[(168,hip),(172,305+bob),(174,365+bob)]]
 else:
  arms=[[(120,137+bob),(96,181+bob),(91,225+bob)],[(180,137+bob),(204,181+bob),(209,225+bob)]];legs=[[(132,hip),(128,305+bob),(127,365+bob)],[(168,hip),(172,305+bob),(174,365+bob)]]
 for leg in legs:
  limb(d,leg,pants,20);a=leg[-1];limb(d,[a,(a[0]+18,a[1]+2)],(83,68,63),13)
 for arm in arms:
  limb(d,arm,shirt,17);a=arm[-1];d.ellipse((a[0]-9,a[1]-9,a[0]+9,a[1]+9),fill=skin,outline=(12,17,25),width=2)
 d.rounded_rectangle((116,126+bob,184,hip+17),9,fill=shirt,outline=(12,17,25),width=5)
 d.line((135,135+bob,135,hip+6),fill=(234,128,125) if not grey else (188,190,191),width=3)
 d.line((150,127+bob,150,110+bob),fill=skin,width=11)
 d.ellipse((head[0]-46,head[1]-46,head[0]+46,head[1]+46),fill=skin,outline=(12,17,25),width=5)
 d.pieslice((103,31+bob,197,128+bob),180,355,fill=(49,29,34))
 for ex in (134,166):d.ellipse((ex-3,75+bob,ex+3,82+bob),fill=(12,17,25))
 if mode in ('fall','grip','run'):
  d.ellipse((144,94+bob,156,108+bob),fill=(18,21,28))
 elif grey:d.arc((140,99+bob,160,112+bob),180,360,fill=(19,21,27),width=3)
 else:d.arc((139,90+bob,161,108+bob),0,180,fill=(19,21,27),width=3)
 if mode=='drink':
  d.rounded_rectangle((163,40+bob,177,76+bob),4,fill=(101,223,146),outline=(12,20,25),width=3);d.rectangle((167,33+bob,173,41+bob),fill=(207,220,194))
 return im

def actor(im,x,y,sc=1,mode='stand',phase=0,grey=False,col=None,rot=0):
 fig=figure(mode,phase,grey=grey,col=col).image
 fig=fig.resize((round(fig.width*sc),round(fig.height*sc)),Image.Resampling.LANCZOS)
 if rot:fig=fig.rotate(rot,Image.Resampling.BICUBIC,expand=True)
 im.alpha_composite(Sprite(fig),(x,y))
def money(im,x,y):
 d=Draw(im);d.rounded_rectangle((x,y,x+95,y+55),4,fill=(111,180,120),outline=(27,51,36),width=3);d.rectangle((x+39,y+2,x+55,y+53),fill=(231,222,169));d.ellipse((x+7,y+16,x+31,y+39),outline=(38,98,51),width=2)
def flash(im,amt=1):
 layer=new('RGBA',(W,H),(243,243,255,round(max(0,min(1,amt))*210)));im.alpha_composite(layer)
def health(im):
 d=Draw(im);d.rounded_rectangle((20,86,225,123),6,fill=(9,14,22,235),outline=(178,223,212),width=2);d.rounded_rectangle((26,92,211,117),4,fill=(41,212,137));english(im,'FULL HP',236,89,22,(127,255,186,255))
def bursts(im,t):
 d=Draw(im)
 for i in range(12):
  a=i*math.pi/6+t*2;r=120+18*math.sin(t*7+i);d.line((270+math.cos(a)*r,480+math.sin(a)*r,270+math.cos(a)*(r+80),480+math.sin(a)*(r+80)),fill=(231,106,99),width=3)

def hook(t):
 im=CITY.copy();d=Draw(im);d.rectangle((0,790,W,H),fill=(15,21,32))
 fall=min(1,t/2.8);y=20+fall*500
 if t<3.4:actor(im,112,y,.68,'fall',min(t,2.8)*.8,rot=10*math.sin(min(t,2.8)*3))
 elif t<4.15:
  a=figure('fall').image.resize((450,100),Image.Resampling.LANCZOS);im.alpha_composite(Sprite(a),(160,734))
  if t<3.60:flash(im,1-(t-3.4)/.2)
 else:
  actor(im,120,500,.76*(.6+.4*ease((t-4.15)/.35)),'stand',t*.8);health(im)
 english(im,'WHAT IF...?',270,145,46,(255,84,99,255),True,stroke=3)
 if t<3.4:chip(im,'100 FLOORS',24,22,188)
 if t<3.4:
  for i in range(5):
   yy=(int(t*380)+i*140)%770;d.line((40+i*83,yy,22+i*83,yy+80),fill=(88,190,213),width=2)
  if t>=2.8:
   for y0 in (390,425,505):d.rectangle((0,y0+(int(t*24)%2)*3,540,y0+6+(int(t*24)%2)*3),fill=(255,45,80,180))
 return im

def gift(t):
 u=t-START['gift'];im=CITY.copy();chip(im,'DAY 1' if u<7.9 else 'DAY 10',24,22)
 if u<2.0:
  actor(im,120,500,.76,'stand',t*.3);health(im)
 elif u<5.4:
  # Train crosses a track in front of Red; his friends hold a winning wager.
  d=Draw(im);d.line((0,750,540,750),fill=(139,149,145),width=8);d.line((0,781,540,781),fill=(139,149,145),width=6)
  actor(im,72,520,.60,'run' if u<4.4 else 'stand',t*2);actor(im,300,545,.52,'stand',t,col=(57,142,166));actor(im,389,570,.45,'stand',t,col=(157,109,63));money(im,392,640)
  if u<4.4:
   trainx=650-((u-2)*360)%1100;d.rounded_rectangle((trainx,360,trainx+410,620),12,fill=(70,87,101),outline=(180,220,215),width=4)
   for x in range(4):d.rounded_rectangle((trainx+20+x*96,385,trainx+93+x*96,480),4,fill=(38,115,144),outline=(174,223,222),width=2)
  else:
   health(im)
   if u<4.6:flash(im,1-(u-4.4)/.2)
  english(im,'BET WON!',270,150,33,(255,222,107,255),True)
 elif u<8.2:
  actor(im,110,490,.78,'drink',t);health(im)
  english(im,'NO DAMAGE',270,160,30,(147,255,181,255),True)
 else:
  actor(im,125,510,.72,'run',t*1.5);d=Draw(im)
  for i in range(11):
   x=i*55;h=30+35*(.5+.5*math.sin(t*8+i));d.polygon([(x,780),(x+18,780-h),(x+30,774-h*.5),(x+43,780)],fill=(255,100+int(60*math.sin(i)**2),32))
  money(im,350,678);english(im,'RICH!',270,150,40,(255,228,128,255),True)
 return im

def cost(t):
 u=t-START['cost'];im=ROOM.copy() if u<6.8 else CITY.copy();chip(im,'DAY 30',24,22)
 if u<6.8:
  actor(im,126,465,.79,'stand',t*.2,grey=True);d=Draw(im)
  d.rounded_rectangle((156,164,384,220),6,fill=(10,14,22,230),outline=(235,81,92),width=2);english(im,'LIVES LEFT: 01',270,174,22,(255,102,111,255),True)
  if int(t*7)%5==0:d.rectangle((149,159,393,164),fill=(251,76,95))
  for i in range(5):d.rectangle((55+i*96,318+18*math.sin(t*4+i),89+i*96,322+18*math.sin(t*4+i)),fill=(160,195,200))
  if u>2.2:english(im,'MEMORY LOST',270,260,22,(240,125,133,255),True)
 else:
  actor(im,48,500,.67,'stand',t*.2,grey=True);actor(im,285,500,.67,'stand',t*.2,col=(108,94,158))
  over(im,'মা: কে তুমি?',375,256,32,(244,232,227,255),240,True)
 return im

def breakscene(t):
 u=t-START['break']
 if u<4.7:
  im=VOID.copy();d=Draw(im)
  # Screen border is grasped by Red's hands; limbs animate against the pull.
  d.rectangle((9,100,531,836),outline=(205,218,234),width=8)
  actor(im,127,287,.95,'grip',t*.7,grey=True)
  # Outstretched forearms visibly bridge the hands to the screen border.
  limb(d,[(142,366),(88,359),(24,370)],(128,132,139),15);limb(d,[(398,366),(454,359),(516,370)],(128,132,139),15)
  d.ellipse((14,357,38,383),fill=(231,181,156),outline=(12,17,25),width=3);d.ellipse((502,357,526,383),fill=(231,181,156),outline=(12,17,25),width=3)
  if u>2:
   for i in range(6):
    a=i*math.pi/3;d.line((270,480,270+230*math.cos(a),480+250*math.sin(a)),fill=(211,233,243),width=2)
  return im
 im=CITY.copy()
 if u<5.3:actor(im,75,490,.72,'run',t*2,grey=True)
 else:actor(im,75-100*ease((u-5.3)/1.4),490-180*math.sin(min(1,(u-5.3)/1.4)*math.pi),.72,'fall',t*2,grey=True,rot=(u-5.3)*200)
 d=Draw(im)
 truckx=570-(u-4.7)*600;d.rounded_rectangle((truckx,440,truckx+350,720),12,fill=(63,77,91),outline=(199,214,208),width=4);d.rectangle((truckx+220,486,truckx+330,564),fill=(101,158,176));
 for x in (truckx+70,truckx+270):d.ellipse((x,675,x+60,735),fill=(14,20,27),outline=(173,183,175),width=3)
 if 5.2<u<5.4:flash(im,.8)
 return im

def labscene(t):
 u=t-START['twist'];im=LAB.copy()
 # Small Red within cage, giant dressed animator at console, remote in hand.
 actor(im,160,535,.54,'stand',t*.3,grey=True);actor(im,170,82,.8,'stand',t*.2,col=(81,103,126))
 d=Draw(im);d.rounded_rectangle((333,310,400,375),8,fill=(22,27,36),outline=(175,196,197),width=2);d.ellipse((352,325,381,354),fill=(199,43,58),outline=(253,171,161),width=2)
 english(im,'DELETE',365,380,18,(255,112,113,255),True)
 d.line((200,491,200,797),fill=(143,199,203),width=3);d.line((338,491,338,797),fill=(143,199,203),width=3)
 if u>5.4:
  limb(d,[(337,260),(355,298),(368,339)],(81,103,126),12);d.ellipse((359,330,377,348),fill=(224,176,151),outline=(12,17,25),width=2)
  for i in range(6):
   y=495+i*42;d.line((175,y,365,y),fill=(243,86,108),width=3)
 return im

def endcard(t):
 im=new('RGBA',(W,H),(9,14,24,255));d=Draw(im)
 for y,no,lines in [(100,'১',['১০০ কোটি টাকা + ১টি জীবন']),(235,'২',['আনলিমিটেড জীবন +','কোনো স্মৃতি নেই']),(405,'৩',['আমি যেমন আছি তেমনই ঠিক আছি'])]:
  d.rounded_rectangle((22,y,518,y+(118 if len(lines)>1 else 100)),10,fill=(20,31,42),outline=(113,214,205),width=2);d.ellipse((37,y+24,86,y+73),fill=(178,50,63),outline=(244,166,161),width=2);over(im,no,61,y+33,31,(255,246,228,255),45,True)
  for j,s in enumerate(lines):over(im,s,105,y+24+j*40,27,(244,242,230,255),385)
 actor(im,170,527,.66,'pray',t*.25,grey=True)
 return im

CUES={
 'hook':[(0,1.2,'কী হতো...'),(1.2,None,'যদি মৃত্যুর পরেও তোমার গেম “Restart” করার পাওয়ার থাকত?')],
 'gift':[(0,2.16,'মিট স্টিকম্যান রেড।'),(2.16,4.3,'সে আবিষ্কার করল সে অমর!'),(4.3,8.5,'যতবারই মরে, ততবারই ফুল হেলথ নিয়ে রেসপন হয়।'),(8.5,None,'ডে-টেন-এর মধ্যে সে দুনিয়ার সবচেয়ে ধনী ডেয়ারডেভিল!')],
 'cost':[(0,2.4,'কিন্তু ফ্রিতে কিছুই মেলে না!'),(2.4,7.7,'প্রতিবার রেসপন হতে তার শরীরের রঙ আর স্মৃতি মুছে যাচ্ছিল।'),(7.7,None,'এমনকি তার নিজের মা-ও তাকে চিনতে পারল না!')],
 'break':[(0,1.65,'সে আর মরতে চায় না!'),(1.65,3.4,'সে সাধারণ হতে চায়।'),(3.4,None,'কিন্তু একটা ট্রাক এসে তাকে আবার উড়িয়ে দিল...')],
 'twist':[(0,2.32,'রেড কখনো অমর ছিলই না...'),(2.32,4.45,'প্রথম দিনেই সে মারা গিয়েছিল।'),(4.45,None,'এতক্ষণ সে ছিল অন্যের বানানো একটা ভিডিও গেমের টেস্ট সাবজেক্ট!')],
 'end':[(0,2.7,'তুমি রেডের জায়গায় থাকলে কোনটা বেছে নিতে?'),(2.7,None,'কমেন্টে ১, ২ নাকি ৩ লিখে জানাও!')],
}
def cues():
 for name,parts in CUES.items():
  for a,b,s in parts:yield START[name]+a,START[name]+(len(V[name])/SR if b is None else b),s
def cap(t):
 for a,b,s in cues():
  if a<=t<b:return s
 return None

def frame(t):
 if t<START['gift']:im=hook(t)
 elif t<START['cost']:im=gift(t)
 elif t<START['break']:im=cost(t)
 elif t<START['twist']:im=breakscene(t)
 elif t<START['end']:im=labscene(t)
 else:im=endcard(t)
 s=cap(t)
 if s:caption(im,s,y=872 if t>=START['end'] else 837,size=31 if t>=START['end'] else 33)
 return im.convert('RGB')

def audio():
 n=S(D);a=np.zeros(n,dtype='float32');tt=np.arange(n)/SR;rng=np.random.default_rng(751)
 def add(at,v,g=1):
  k=S(at);end=min(n,k+len(v));a[k:end]+=v[:end-k]*g
 for name,start in START.items():add(start,V[name],.80)
 # Original dark synthwave track: composed bass, arpeggios and drums, not a sampled song.
 beat=60/148;gate=np.clip(tt/.35,0,1)*np.clip((D-tt)/.8,0,1)
 notes=[55,65.406,73.416,82.407];steps=(tt/(beat*4)).astype(int)%4;freq=np.array(notes)[steps]
 phase=np.cumsum(2*np.pi*freq/SR);env=np.exp(-((tt%beat)/beat)*3)
 a+=(gate*(.0045*np.sin(phase)*env+.0015*np.sin(phase*2)*env)).astype('float32')
 for j in range(int(D/beat)+1):
  t=j*beat;z=np.arange(S(.18))/SR
  if j%2==0:add(t,.013*np.sin(2*np.pi*(90*z-180*z*z))*np.exp(-z*20))
  else:add(t,.006*rng.normal(size=len(z))*np.exp(-z*34))
  h=np.arange(S(.035))/SR;add(t+beat*.5,.004*rng.normal(size=len(h))*np.exp(-h*100))
 # Original whooshes, cartoon pops, impacts and glass.
 for t in (0.2,3.0,3.4,5.8,7.75,11.1,14.0,19,25.8,30,34.8,37.5,43,47):
  z=np.arange(S(.24))/SR;add(t,.012*rng.normal(size=len(z))*np.sin(np.pi*z/.24)**2)
 for t in (3.4,4.2,10.15,12.8,16,35.2):
  z=np.arange(S(.2))/SR;add(t,.022*np.sin(2*np.pi*(95*z-190*z*z))*np.exp(-z*20)+.01*rng.normal(size=len(z))*np.exp(-z*23))
 for t in (20.2,21.3,22.4,23.5):
  z=np.arange(S(.16))/SR;add(t,.015*np.sin(2*np.pi*54*z)*np.exp(-z*20))
 z=np.arange(S(.6))/SR;add(32.2,.015*rng.normal(size=len(z))*np.exp(-z*7)*np.sin(2*np.pi*2600*z))
 print('PCM peak',float(np.max(np.abs(a))),flush=True)
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-.98,.98)*32767).astype('<i2').tobytes())
def subtitles():
 def ts(sec):
  ms=round(sec*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000);return f'{h:02}:{m:02}:{s:02},{ms:03}'
 with (ROOT/'what-if-respawn-bangla.srt').open('w',encoding='utf8') as f:
  for i,(a,b,s) in enumerate(cues(),1):f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')
def main():
 print('Timing',[(n,round(START[n],2),round(END[n],2)) for n in START],flush=True);audio();subtitles();out=ROOT/'what-if-respawn-1080x1920.mp4'
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-threads','4','-preset','medium','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','-t',str(D),str(out)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%120==0:print('Rendered',i/FPS,'/',D,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
