"""৩টা ৩ মিনিট — 120s cinematic stickman episode, 24fps articulated 2D.
Character acting and feet are procedural; background plates are illustrated 2D layers.
"""
from pathlib import Path
import math,subprocess,wave
import numpy as np
from PIL import Image,ImageDraw,ImageOps,ImageEnhance,ImageFilter
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent;ROOT=P.parent
W,H,FPS,D,SR=720,1280,24,120,24000
FF=imageio_ffmpeg.get_ffmpeg_exe();OUT=ROOT/'303-cinematic-stickman-part1-1080x1920.mp4'
FONT=P/'HindSiliguri-Regular.ttf';HBF=hb.Face(FONT.read_bytes())
START=[0,12,20,36,44,48,65,75,95]
SEGS=[[(.3,6.63,'প্রতি রাতে ঠিক ৩টা ৩ মিনিটে আমার দরজায় তিনবার টোকা পড়ে।'),(7.64,11.05,'আজ বুঝলাম… টোকাটা বাইরে থেকে আসে না।')],[(.3,3.3,'রাত তিনটায় কেউ টোকা দিলে দরজা খুলবেন না।'),(3.68,7.1,'আর যদি নিজের নাম ধরে ডাকে… তাহলে তো একদমই না।')],[(.43,2.2,'আমি হেসে উড়িয়ে দিয়েছিলাম।'),(2.93,6.6,'শহরে একা থাকা মানুষের ভয় পাওয়ার সময় কোথায়?'),(7.88,9.31,'প্রথম রাতটা কেটে গেল।'),(10.3,13.7,'দ্বিতীয় রাতে… ঘুম ভাঙল একটা শব্দে।')],[(.29,1.62,'পিপহোলে চোখ রাখলাম।'),(2.2,3.24,'করিডরে কেউ নেই।'),(4.01,7.09,'ঠিক তখনই, দরজার ওপার থেকে একটা কণ্ঠ…')],[(.25,3.34,'তামিম… দরজা খোল বাবা। আমি।')],[(.29,1.63,'ওটা আমার মায়ের গলা।'),(2.36,3.72,'কিন্তু মা তো গ্রামে।'),(4.24,5.55,'চারশো কিলোমিটার দূরে।')],[(.28,2.8,'আগের ছেলেটাও প্রথমে মায়ের গলা শুনেছিল।'),(3.29,6.4,'তারপর একদিন সকালে দেখি দরজা হাট করে খোলা…'),(6.85,7.85,'ভেতরে কেউ নেই।')],[(.29,3.10,'সেদিন রাতে আমি ঠিক করলাম, আর ভয় নয়।'),(3.55,4.25,'প্রমাণ চাই।'),(4.56,7.43,'খাটের পাশে ফোনের ক্যামেরা অন করে রেখে শুলাম।'),(7.79,9.21,'ফ্রেমে আমার দরজা।')],[(.28,3.27,'আমি নিজেই দরজা খুলতে যাচ্ছিলাম… ঘুমের ভেতর।'),(3.59,6.2,'কিন্তু আসল ভয়টা তখনও বাকি ছিল।')]]
CUES=[(START[i]+a,START[i]+b,s) for i,g in enumerate(SEGS) for a,b,s in g]
CUES += [(103.45,105.4,'দরজার সামনে দাঁড়িয়ে আছি আমি।'),(105.8,107.75,'আর খাটে বসে আছি…'),(109.87,110.43,'আমি।'),(110.84,113.18,'তাহলে এই ফ্ল্যাটে আসল তামিম কোনজন?')]

def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def mix(a,b,k):return a+(b-a)*k
def vblend(a,b,k):return (mix(a[0],b[0],k),mix(a[1],b[1],k))
def win(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))

def bn(s,size=37,color=(255,255,255,255)):
 face=freetype.Face(str(FONT));face.set_pixel_sizes(0,size);font=hb.Font(HBF);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font);buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf)
 im=Image.new('RGBA',(1700,180));x=20*64;y=100*64
 for inf,pos in zip(buf.glyph_infos,buf.glyph_positions):
  face.load_glyph(inf.codepoint,freetype.FT_LOAD_RENDER|freetype.FT_LOAD_TARGET_NORMAL);slot=face.glyph;b=slot.bitmap
  if b.width and b.rows:
   mask=Image.fromarray(np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width],'L');piece=Image.new('RGBA',mask.size,color);piece.putalpha(mask);im.alpha_composite(piece,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 bb=im.getbbox();return im.crop(bb) if bb else Image.new('RGBA',(1,1))
def linepic(s,size=36,highlight=True):
 words=[]
 for word in s.split():words.append(bn(word,size,(125,197,255,255) if highlight and any(k in word for k in ('তামিম','৩টা','টোকা','আমি')) else (255,255,255,255)))
 rows=[[]];widths=[0]
 for im in words:
  gap=10 if rows[-1] else 0
  if widths[-1]+gap+im.width>625 and rows[-1]:rows.append([]);widths.append(0);gap=0
  rows[-1].append(im);widths[-1]+=gap+im.width
 hs=[max(i.height for i in row) for row in rows];Hh=sum(hs)+12*(len(rows)-1)+30
 out=Image.new('RGBA',(W,Hh));d=ImageDraw.Draw(out);d.rounded_rectangle((20,0,W-20,Hh),10,fill=(1,5,10,232),outline=(67,85,95,255),width=2)
 y=15
 for row,w,h in zip(rows,widths,hs):
  x=(W-w)//2
  for i in row:out.alpha_composite(i,(x,y+h-i.height));x+=i.width+10
  y+=h+12
 return out
SUB={s:linepic(s) for _,_,s in CUES};TITLE=linepic('৩টা ৩ মিনিট | পার্ট ১',35,False);SILENT=linepic('ভিডিওটা বন্ধ কর।',39,False);END=linepic('পার্ট ২: দরজার ওপারে কে?',37,False);FOLLOW=linepic('ফলো করুন, পরের পার্ট মিস করবেন না!',29,False);SETUP=linepic('চারতলা • কম ভাড়ার ফ্ল্যাট',30,False)

def img(name):return ImageOps.fit(Image.open(P/(name+'.png')).convert('RGB'),(W,H),Image.Resampling.LANCZOS)
def cold(im,keep_warm=False):
 a=np.asarray(im).astype('float32');gray=a[:,:,0]*.25+a[:,:,1]*.45+a[:,:,2]*.30
 dest=np.stack([gray*.52,gray*.78,gray*.90],2)*.60+a*.40
 if keep_warm:
  r,g,b=a[:,:,0],a[:,:,1],a[:,:,2];mask=(r>g*.9)&(r<g*1.42)&(g>b*1.4)&(g>75)
  dest[mask]=a[mask]*.80+dest[mask]*.20
 return Image.fromarray(np.clip(dest,0,255).astype('uint8')).convert('RGBA')
B={'door':cold(img('door'),True),'room':cold(img('bedroom'),True),'corridor':cold(img('corridor'),True),'landing':cold(img('landing-clear'),True)}
# Night footage is a separate green-grey treatment; blue ID and red eyes remain visible.
B['night']=ImageOps.colorize(ImageOps.grayscale(B['room'].convert('RGB')),black='#07120d',white='#91ae98').convert('RGBA')
B['black']=Image.new('RGBA',(W,H),(0,2,5,255))

# Slow, separated atmospheric elements; no person is baked into the plates.
fog=Image.new('RGBA',(500,150));fd=ImageDraw.Draw(fog)
for i in range(5):fd.ellipse((i*60,25+i%2*20,i*60+210,110+i%2*20),fill=(145,183,188,12))
fog=fog.filter(ImageFilter.GaussianBlur(24));rng=np.random.default_rng(303)
DUST=[(float(rng.uniform(35,680)),float(rng.uniform(120,1150)),float(rng.uniform(.6,1.5)),float(rng.uniform(0,6.2))) for _ in range(45)]
# Dark edges / blurred foreground architecture, on their own compositing layer.
y,x=np.ogrid[:H,:W];rad=np.sqrt(((x-W/2)/(W/2))**2+((y-H/2)/(H/2))**2);v=np.clip((rad-.48)*100,0,155).astype('uint8');vig=np.zeros((H,W,4),dtype='uint8');vig[:,:,3]=v;VIG=Image.fromarray(vig,'RGBA')
fg=Image.new('RGBA',(W,H));f=ImageDraw.Draw(fg);f.polygon([(0,0),(48,0),(30,H),(0,H)],fill=(0,4,8,135));f.polygon([(W-21,0),(W,0),(W,H),(W-45,H)],fill=(0,4,8,100));FG=fg.filter(ImageFilter.GaussianBlur(12))
NOISE=[];NVNOISE=[]
for k in range(12):
 z=rng.integers(0,256,size=(320,180),dtype=np.uint8);arr=np.empty((320,180,4),dtype=np.uint8);arr[:,:,:3]=z[:,:,None];arr[:,:,3]=8;NOISE.append(Image.fromarray(arr,'RGBA').resize((W,H),Image.Resampling.NEAREST));arr[:,:,3]=16;NVNOISE.append(Image.fromarray(arr,'RGBA').resize((W,H),Image.Resampling.NEAREST))

VOICES=[]
for i in range(1,10):
 with wave.open(str(P/f'voice{i:02}.wav'),'rb') as w:
  assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2);VOICES.append(np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768)
def getwav(name):
 with wave.open(str(P/(name+'.wav')),'rb') as w:return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
BEFORE=getwav('cliff-before')[int(.25*SR):int(4.62*SR)];AFTER=getwav('cliff-after')[int(.27*SR):int(3.60*SR)]
BEFORE_START=103.4;SILENCE_START=BEFORE_START+len(BEFORE)/SR;AFTER_START=SILENCE_START+2.1
assert abs(SILENCE_START-107.77)<.001

def active(t,role):
 if role=='Landlord':clips=[1]
 elif role=='Neighbor':clips=[6]
 else:clips=[0,2,3,5,7,8]
 for i in clips:
  u=t-START[i]
  if 0<=u<len(VOICES[i])/SR:
   k=int(u/.1);v=VOICES[i][int(k*.1*SR):int((k+1)*.1*SR)];rms=float(np.sqrt(np.mean(v*v))) if len(v) else 0
   return 0 if rms<.009 else 1+(k%2)
 return 0

def blink(t,phase=0):
 for center in np.arange(1.0+phase,125,3.1):
  q=abs(t-center)
  if q<.065:return 2
  if q<.13:return 1
 return 0

def stance(anchor,q,ground,step):
 L=34 if step>=0 else -34
 if q<.15:return anchor,ground,math.radians(-15*(1-ease(q/.15)))*(1 if step>=0 else -1)
 if q<.48:return anchor,ground,0.
 a=math.radians(17*ease((q-.48)/.12))*(1 if step>=0 else -1)
 return anchor+L-L*math.cos(a),ground-L*math.sin(a),a

def walk(t,begin,end,start,speed,ground=965,period=1.2):
 # `end-begin` is an integer number of periods so the last step plants cleanly.
 elapsed=clamp((t-begin)/(end-begin))*(end-begin);u=max(0,t-end);stopu=clamp(u/.28);x=start+speed*elapsed+speed*.28*(stopu-stopu*stopu+stopu**3/3)
 def phasefoot(s,offset):
  z=s/period+offset;k=math.floor(z+1e-8);ph=z-k;anchor=start+(k-offset)*speed*period+math.copysign(35,speed)
  if ph<.6:return (*stance(anchor,ph,ground,speed),ph)
  p=(ph-.6)/.4;hx,hy,a=stance(anchor,.6,ground,speed);target=anchor+speed*period
  return (mix(hx,target,ease(p)),mix(hy,ground,ease(p))-36*math.sin(math.pi*p)**1.2,mix(a,math.copysign(math.radians(-15),speed),ease(p)),ph)
 fs=[]
 for offset in (0,.5):
  hx,hy,a,ph=phasefoot(elapsed,offset)
  if t>=end:
   k=ease((t-end)/.22)
   if offset==0:hy=ground;a=mix(a,0,k)
   else:
    L=math.copysign(34,speed);toe=hx+L*math.cos(a);a=mix(a,0,k);hx=toe-L*math.cos(a);hy=ground-L*math.sin(a)
  L=math.copysign(34,speed);c=math.cos(a);s=math.sin(a)
  heel=(hx,hy);toe=(hx+L*c,hy+L*s);ankle=(hx+L*.2*c+15*s,hy+L*.2*s-15*c);fs.append((ankle,(heel,toe)))
 return x,fs,elapsed

def actor(im,t,identity='Tamim',x=360,ground=965,mode='idle',entrance=None,speak=True,red=False,night=False):
 moving=0;stride=0
 if entrance:
  begin,end,start,speed=entrance;x,fg,elapsed=walk(t,begin,end,start,speed,ground);moving=1-ease((t-end)/.28);stride=math.cos(2*math.pi*elapsed/1.2)*moving
 else:
  fg=[((x-40,ground-15),((x-48,ground),(x-15,ground))),((x+40,ground-15),((x+31,ground),(x+64,ground)))]
 # Grounded hips, counter-rotating limbs, small low-frequency breathing and head sway.
 bob=5*math.cos(4*math.pi*((t-(entrance[0] if entrance else 0))/1.2-.15))*moving
 trem=3*math.sin(t*17)*(.65 if mode in ('fear','door','latch') else .08)
 hip=(x+trem,ground-271+bob+2*math.sin(t*1.8));sh=(hip[0],hip[1]-185)
 e0=(hip[0]-74-45*stride,sh[1]+85);h0=(hip[0]-96-70*stride,sh[1]+170)
 e1=(hip[0]+74+45*stride,sh[1]+85);h1=(hip[0]+96+70*stride,sh[1]+170)
 if mode=='warning':e1=(hip[0]+90,sh[1]+40);h1=(hip[0]+125+8*math.sin(t*3),sh[1]-35)
 if mode=='door':e1=(hip[0]+35,sh[1]+75);h1=(hip[0]+30+2*math.sin(t*12),sh[1]+120)
 if mode=='latch':
  reach=ease((t-100.2)/.8);e1=vblend(e1,(hip[0]+62,sh[1]-35),reach);h1=vblend(h1,(hip[0]+80,sh[1]-120),reach)
 if mode=='fear':
  v=.5+.5*math.sin(t*9);e1=(hip[0]+78,sh[1]+65);h1=(hip[0]+100+3*v,sh[1]+12);e0=(hip[0]-70,sh[1]+92);h0=(hip[0]-78,sh[1]+140)
 if mode=='phone':e1=(hip[0]+70,sh[1]+45);h1=(hip[0]+90+2*math.sin(t*9),sh[1]-40)
 if mode=='gesture':e1=(hip[0]+80,sh[1]+60);h1=(hip[0]+120,sh[1]+105+7*math.sin(t*2.7))
 old=(rig.BODY,rig.RIM,rig.FACE)
 if night:rig.BODY=(86,113,96,255);rig.RIM=(170,203,178,255);rig.FACE=(17,30,23,255)
 eye=0 if mode=='sleepwalk' else blink(t,0 if identity=='Tamim' else .8);m=active(t,identity) if speak and mode!='sleepwalk' else 0
 ImageDraw.Draw(im).ellipse((x-(42 if night else 73),ground-3,x+(53 if night else 91),ground+17),fill=(3,8,11,135))
 dest=Image.new('RGBA',(W,H)) if night else im
 rig.draw(dest,hip,[fg[0][0],fg[1][0]],[(e0,h0),(e1,h1)],identity,eye,m,'fear' if mode in ('fear','door','latch','phone') else ('blank' if mode=='sleepwalk' else 'neutral'),14 if mode in ('fear','door','latch') else 2*math.sin(t*1.3),-bob*.55+2*math.sin(t*1.5),4*math.sin(t*2.2-.8),foot_geom=[fg[0][1],fg[1][1]],walking=True,red_eyes=red)
 rig.BODY,rig.RIM,rig.FACE=old
 if night:
  scale=.58;dest=dest.resize((round(W*scale),round(H*scale)),Image.Resampling.LANCZOS);im.alpha_composite(dest,(round(x*(1-scale)),round(ground*(1-scale))))
 d=ImageDraw.Draw(im)
 if mode=='box':
  bx,by=h0;d.rectangle((bx-34,by+7,bx+34,by+58),fill=(74,78,80,255),outline=(8,10,12,255),width=4);d.line((bx,by+8,bx,by+58),fill=(33,35,38),width=3)
 if mode=='phone':
  bx,by=h1;d.rounded_rectangle((bx-12,by-25,bx+15,by+22),4,fill=(220,228,229),outline=(4,7,10),width=4)
 return h0,h1

def sleeper(im,t,awaken=False,night=False):
 tmp=Image.new('RGBA',(720,950));hip=(360,510+2*math.sin(t*2));feet=[(320,780),(400,780)];arms=[((292,455),(280,525)),((430,455),(440,525))]
 old=(rig.BODY,rig.RIM,rig.FACE)
 if night:rig.BODY=(86,113,96,255);rig.RIM=(170,203,178,255);rig.FACE=(17,30,23,255)
 rig.draw(tmp,hip,feet,arms,'Tamim',0 if awaken else 2,0,'fear' if awaken else 'neutral',0,2*math.sin(t*1.8),2*math.sin(t))
 rig.BODY,rig.RIM,rig.FACE=old
 # Entire articulated rig turns to a horizontal, recumbent pose over the mattress.
 bb=tmp.getbbox();tmp=tmp.crop(bb).rotate(-90,Image.Resampling.BICUBIC,expand=True);tmp.thumbnail((330,110),Image.Resampling.LANCZOS);im.alpha_composite(tmp,(26,704+round(2*math.sin(t*1.8))))

def rising(im,t):
 # Continuous joint-by-joint rise: torso comes up, legs swing over the bed,
 # then both feet land and stay planted while the hips lift.
 u=clamp((t-96.3)/1.7);sit=ease(u/.55);stand=ease((u-.55)/.45)
 def interp(a,b,c):return vblend(vblend(a,b,sit),c,stand)
 head=interp((320,750),(226,664),(185,645));sh=interp((270,750),(225,703),(185,700));hip=interp((200,750),(215,756),(185,808))
 elbows=[interp((245,734),(180,747),(150,756)),interp((245,766),(264,747),(220,756))]
 hands=[interp((216,728),(158,760),(135,805)),interp((216,772),(281,760),(235,805))]
 knees=[interp((128,741),(163,823),(150,887)),interp((128,760),(207,823),(220,887))]
 feet=[vblend((57,742),(163,951),sit),vblend((57,761),(207,951),sit)]
 d=ImageDraw.Draw(im);old=rig.BODY;rig.BODY=(86,113,96,255)
 for knee,foot in zip(knees,feet):rig.segment(d,hip,knee,14);rig.segment(d,knee,foot,12);rig.segment(d,foot,(foot[0]+22,foot[1]),10)
 rig.segment(d,hip,sh,17)
 for elbow,hand in zip(elbows,hands):rig.segment(d,sh,elbow,12);rig.segment(d,elbow,hand,10)
 hx,hy=head;r=39;d.ellipse((hx-r,hy-r,hx+r,hy+r),fill=(17,30,23,255),outline=(170,203,178,255),width=5)
 for ex in (hx-14,hx+14):
  if u<.15:d.line((ex-4,hy-2,ex+4,hy-2),fill=(170,203,178,255),width=3)
  else:d.ellipse((ex-3,hy-5,ex+3,hy+4),fill=(225,235,225,255))
 d.line((hx-9,hy+15,hx+9,hy+15),fill=(170,203,178,255),width=3)
 d.line((sh[0]-19,sh[1]-8,sh[0]+19,sh[1]-8),fill=rig.COLOURS['Tamim'],width=7)
 rig.BODY=old


def seated_duplicate(im,t):
 tmp=Image.new('RGBA',(720,850));hip=(360,510+2*math.sin(t*1.9));feet=[(245,740),(475,740)];arms=[((300,465),(280,510)),((420,465),(440,510))]
 old=(rig.BODY,rig.RIM,rig.FACE);rig.BODY=(86,113,96,255);rig.RIM=(170,203,178,255);rig.FACE=(17,30,23,255)
 m=(1+int(t*5)%2) if 103.1<=t<105.8 else 0
 # Glow is separate from the head; the simple head/eyes remain visibly animated.
 glow=Image.new('RGBA',tmp.size);gd=ImageDraw.Draw(glow)
 for xx in (336,384):gd.ellipse((xx-18,hip[1]-305,xx+18,hip[1]-275),fill=(255,22,26,190))
 glow=glow.filter(ImageFilter.GaussianBlur(16));tmp.alpha_composite(glow)
 rig.draw(tmp,hip,feet,arms,'Tamim',0,m,'neutral',0,2*math.sin(t*1.3),2*math.sin(t*2),red_eyes=True,custom_knees=[(245,550),(475,550)])
 rig.BODY,rig.RIM,rig.FACE=old
 tmp=tmp.resize((418,493),Image.Resampling.LANCZOS);im.alpha_composite(tmp,(-54,439))

def clock(im,time03=False):
 d=ImageDraw.Draw(im);cx,cy=587,228;r=52;d.ellipse((cx-r-4,cy-r-4,cx+r+4,cy+r+4),fill=(4,8,14),outline=(130,152,159),width=4);d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(23,32,39),outline=(77,96,103),width=3)
 for k in range(12):
  a=2*math.pi*k/12;d.line((cx+39*math.sin(a),cy-39*math.cos(a),cx+46*math.sin(a),cy-46*math.cos(a)),fill=(171,184,187),width=2)
 minute=3 if time03 else 2;a=2*math.pi*minute/60;d.line((cx,cy,cx+35*math.sin(a),cy-35*math.cos(a)),fill=(218,226,225),width=3);a=2*math.pi*(3+minute/60)/12;d.line((cx,cy,cx+24*math.sin(a),cy-24*math.cos(a)),fill=(218,226,225),width=4)
 label=bn('৩:০৩' if time03 else '৩:০২',21);im.alpha_composite(label,(cx-label.width//2,cy+55))

def phone_overlay(im):
 # White screen is the sole bright object in this close-up.
 d=ImageDraw.Draw(im);d.rounded_rectangle((447,240,660,470),22,fill=(5,10,15),outline=(125,145,151),width=4);d.rounded_rectangle((459,256,648,454),12,fill=(218,225,225))
 for idx,s in enumerate(('মা','শেষ কল:','গতকাল ৯:১৫')):
  p=bn(s,25,(15,25,29,255));im.alpha_composite(p,(553-p.width//2,290+idx*45))

def camera(im,scale=1,shake=(0,0)):
 if abs(scale-1)<.0001 and shake==(0,0):return im
 cw=int(W/scale);ch=int(H/scale);x=(W-cw)//2+shake[0];y=(H-ch)//2+shake[1];x=max(0,min(W-cw,x));y=max(0,min(H-ch,y));return im.crop((x,y,x+cw,y+ch)).resize((W,H),Image.Resampling.BILINEAR)

def atmos(im,t,night=False):
 im.alpha_composite(fog,(round(-180+30*math.sin(t*.2)),900));im.alpha_composite(fog,(round(440-20*math.sin(t*.25)),1020))
 d=ImageDraw.Draw(im)
 for x,y,r,p in DUST:
  px=x+6*math.sin(t*.4+p);py=y+5*math.sin(t*.3+p);d.ellipse((px-r,py-r,px+r,py+r),fill=(150,174,172,45))
 im.alpha_composite(FG,(round(3*math.sin(t*.5)),0));im.alpha_composite(VIG);im.alpha_composite((NVNOISE if night else NOISE)[int(t*FPS)%12])

redglow=Image.new('RGBA',(W,H));rd=ImageDraw.Draw(redglow)
for xx in (141,169):rd.ellipse((xx-11,558,xx+11,581),fill=(255,25,32,150))
REDGLOW=redglow.filter(ImageFilter.GaussianBlur(7))


def make_frame(t):
 night=95<=t<114
 if t<11.8 or 33.8<=t<36 or t>=114 and t<117:
  im=B['door'].copy();clock(im,t>=8);atmos(im,t);im=camera(im,1+(.075*min(t,11.8)/11.8 if t<11.8 else .025), (round(2*math.sin(t*6)),0) if t>=114 else (0,0))
  if 6.8<=t<11.7:im.alpha_composite(TITLE,(0,62))
 elif 11.8<=t<20:
  im=B['landing'].copy();landhand,_=actor(im,t,'Landlord',510,965,'warning' if t>=13.4 else 'idle',speak=True);_,tamhand=actor(im,t,'Tamim',mode='box',entrance=(11.8,14.2,70,92),speak=False)
  if 14.3<=t<16.0:
   d=ImageDraw.Draw(im);u=ease((t-14.3)/1.2);kx,ky=vblend(landhand,tamhand,u);d.ellipse((kx-9,ky-9,kx+9,ky+9),outline=(196,207,210),width=4);d.line((kx+8,ky,kx+26,ky),fill=(196,207,210),width=4);d.line((kx+22,ky,kx+22,ky+7),fill=(196,207,210),width=3)
  atmos(im,t)
  if t<15.4:im.alpha_composite(SETUP,(0,50))
 elif 20<=t<27.8:
  im=B['room'].copy();actor(im,t,'Tamim',mode='gesture',entrance=(20,22.4,70,82));atmos(im,t)
 elif 27.8<=t<33.8:
  im=B['room'].copy();sleeper(im,t,awaken=t>=31);atmos(im,t);clock(im,t>=31)
 elif 36<=t<41.4:
  # Camera peers through a circular peephole at the empty, flickering corridor.
  im=B['corridor'].copy();im=ImageEnhance.Brightness(im).enhance(.82+.12*math.sin(t*9)**2);atmos(im,t);mask=Image.new('L',(W,H));ImageDraw.Draw(mask).ellipse((75,300,645,870),fill=255);black=Image.new('RGBA',(W,H),(0,0,0,255));im=Image.composite(im,black,mask)
 elif 41.4<=t<48:
  im=B['room'].copy();actor(im,t,'Tamim',x=455,mode='door' if t<44 else 'fear',speak=t<44);atmos(im,t)
 elif 48<=t<54:
  im=B['room'].copy();actor(im,t,'Tamim',x=260,mode='phone');atmos(im,t);phone_overlay(im)
 elif 54<=t<73.3:
  im=B['landing'].copy();actor(im,t,'Tamim',mode='fear',entrance=(54,56.4,25,83),speak=False)
  if t>=61.6:actor(im,t,'Neighbor',mode='warning',entrance=(61.6,64,700,-75),speak=t>=65)
  atmos(im,t)
 elif 73.3<=t<86.5:
  im=B['room'].copy();actor(im,t,'Tamim',mode='phone' if t>=78 else 'gesture',entrance=(73.3,75.7,45,95));atmos(im,t)
  if t>=81:
   d=ImageDraw.Draw(im);d.rounded_rectangle((305,690,342,748),6,fill=(8,12,15),outline=(151,172,177),width=3);d.rectangle((310,699,337,735),fill=(213,226,225))
 elif 86.5<=t<95:
  im=B['room'].copy();sleeper(im,t);atmos(im,t)
 elif 95<=t<96.3:
  im=B['night'].copy();sleeper(im,t,night=True);atmos(im,t,True)
 elif 96.3<=t<98:
  im=B['night'].copy();rising(im,t);atmos(im,t,True)
 elif 98<=t<103.1:
  im=B['night'].copy();actor(im,t,'Tamim',mode='sleepwalk' if t<100.2 else 'latch',entrance=(98,100.4,185,100),speak=False,night=True);atmos(im,t,True)
 elif 103.1<=t<114:
  im=B['night'].copy();actor(im,t,'Tamim',x=435,mode='latch',speak=False,night=True);seated_duplicate(im,t);atmos(im,t,True);im.alpha_composite(REDGLOW)
  if t<105.8:im.alpha_composite(SILENT,(0,110))
 else:
  im=B['black'].copy()
  for panel,y0,start in ((END,480,117.15),(FOLLOW,590,117.70)):
   fade=ease((t-start)/.7);glow=.96+.04*math.sin(t*2.1);layer=panel.copy();layer.putalpha(layer.getchannel('A').point(lambda a:round(a*fade*glow)));im.alpha_composite(layer,(0,y0))
 if any(a<=t<b for a,b in ((15.6,20),(23.6,27.8),(59.0,63.0),(67.0,71.0),(78.5,82.4),(91.0,95.0),(107.0,110.4))):im=camera(im,1.07)
 if night:
  # digital phone HUD, with subtle handheld movement without losing 2D acting
  im=camera(im,1.025,(round(3*math.sin(t*8)),round(3*math.sin(t*6.7))));d=ImageDraw.Draw(im);d.rounded_rectangle((20,24,215,70),6,fill=(1,10,6,210));d.text((32,37),'REC  03:03:00',fill=(215,229,213));d.ellipse((192,40,201,49),fill=(220,230,220))
 for a,b,s in CUES:
  if a<=t<b:
   p=SUB[s];im.alpha_composite(p,(0,H-105-p.height));break
 return im.convert('RGB')

def audio():
 n=D*SR;a=np.zeros(n,dtype=np.float32)
 def add(at,v,amp=1):
  j=round(at*SR);v=v[:n-j];a[j:j+len(v)]+=v*amp
 for st,v in zip(START,VOICES):add(st,v,.9)
 add(BEFORE_START,BEFORE,.9);add(AFTER_START,AFTER,.9)
 rng=np.random.default_rng(303);tt=np.arange(95*SR)/SR;env=np.minimum(1,tt/1.5)*np.minimum(1,(95-tt)/2)
 # Hushed, non-cheerful low score plus room tone. Entirely off by final footage.
 score=(np.sin(2*np.pi*55*tt)+.3*np.sin(2*np.pi*65.406*tt)+.18*np.sin(2*np.pi*82.407*tt+.7))*(.0028+.0006*np.sin(2*np.pi*.08*tt))*env
 a[:95*SR]+=score.astype('float32');a[:95*SR]+=rng.normal(0,.00055,95*SR).astype('float32')
 # Footage noise, except for the explicitly enforced silence.
 a[95*SR:114*SR]+=rng.normal(0,.002,19*SR).astype('float32')
 def hit(at):
  q=np.arange(int(.16*SR))/SR;return .14*np.exp(-q*28)*(.8*np.sin(2*np.pi*108*q)+.14*np.sin(2*np.pi*390*q))
 # One and the same three-knock sample and spacing for every occurrence.
 k=hit(0)
 for at in (34.2,60.8,101.5,114.0):
  for dt in (0,.65,1.3):add(at+dt,k)
 for at in np.arange(.3,10,.9):
  q=np.arange(int(.045*SR))/SR;add(at,.033*np.exp(-q*65)*np.sin(2*np.pi*1000*q))
 for at in (12.7,13.3,13.9,54.6,55.2,55.8,74,74.6,75.2):
  q=np.arange(int(.10*SR))/SR;add(at,.028*np.exp(-q*35)*np.sin(2*np.pi*135*q))
 for at in (14.3,14.47,14.61):
  q=np.arange(int(.12*SR))/SR;add(at,.027*np.exp(-q*32)*np.sin(2*np.pi*1800*q))
 a[int(SILENCE_START*SR):int(AFTER_START*SR)]=0
 peak=np.max(np.abs(a));
 if peak>.96:a*=.96/peak
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
 print('audio peak',float(peak),'silence',SILENCE_START,AFTER_START,flush=True)

def main():
 audio();cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-vf','hqdn3d=1.0:1.0:3.0:3.0,scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','27','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(OUT)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(D*FPS):
  p.stdin.write(make_frame(n/FPS).tobytes())
  if n%(15*FPS)==0:print('rendered',n/FPS,flush=True)
 p.stdin.close();rc=p.wait()
 if rc:raise RuntimeError('Encoder error')
 print('finished',OUT,flush=True)
if __name__=='__main__':main()
