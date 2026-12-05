"""3:03 Part 2; articulated 2D stick figures on layered illustrated plates."""
from pathlib import Path
import math,subprocess,wave,importlib.util
import numpy as np
from PIL import Image,ImageDraw,ImageOps,ImageFilter
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent;ROOT=P.parent;OLD=ROOT/'303-cinematic-part1';TEST=ROOT/'303-part2-cinematic-test';W,H,FPS,D,SR=1080,1920,24,120,24000;FF=imageio_ffmpeg.get_ffmpeg_exe();OUT=ROOT/'303-part2-cinematic-stickman-1080x1920.mp4'
spec=importlib.util.spec_from_file_location('test_gait',TEST/'render.py');gait=importlib.util.module_from_spec(spec);spec.loader.exec_module(gait)
def load(name):
 src=P/('voice-'+name+'.wav');dst=P/('voice-'+name+'-24k.wav')
 if not dst.exists():subprocess.run([FF,'-y','-v','error','-i',str(src),'-ar',str(SR),'-ac','1','-c:a','pcm_s16le',str(dst)],check=True)
 with wave.open(str(dst),'rb') as w:
  assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2);return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
V={s:load(s) for s in ('hook','neighbor','narrator-middle','angry','landlord','rules','whisper','mother-phone','mother-door-hello','ending')}
# (source, source start, source end, timeline start, speaking identity)
CLIPS=[('hook',0,7.76,0,'Tamim'),('neighbor',0,11.12,8.1,'Neighbor'),('narrator-middle',0,4.75,19.3,'Tamim'),('angry',0,3.04,24.15,'Tamim'),('landlord',0,20.16,27.25,'Landlord'),('narrator-middle',5,10.3,47.5,'Tamim'),('rules',0,10.44,52.9,'Landlord'),('narrator-middle',10.4,20.8,63.4,'Tamim'),('whisper',0,8.2,76.85,'Other'),('mother-phone',0,9.27,85.65,'MotherPhone'),('mother-door-hello',0,2.57,96.55,'MotherDoor'),('ending',0,8.8,99.2,'Tamim'),('ending',8.8,10.76,110,'Tamim'),('mother-door-hello',2.57,5.11,112.15,'MotherPhone')]
# Subtitle intervals are aligned to generated phrase boundaries; subtitles also cover the final phone question.
CUES=[(.25,2.9,'এতদিন ভাবতাম, ও শুধু রাতে আসে।','Tamim'),(3.3,7.4,'আজ প্রথমবার… দিনের আলোয় দরজায় টোকা পড়ল।','Tamim'),(8.35,13.35,'আগের ছেলেটা, ফয়সাল, যাওয়ার আগে এটা আমার কাছে রেখে গিয়েছিল।','Neighbor'),(13.65,19.05,'বলেছিল, খালা, যদি আমি না ফিরি, এটা কাউকে দেখাবেন।','Neighbor'),(19.58,24.0,'একই ঘর। একই সময়। শুধু মুখটা আলাদা।','Tamim'),(24.4,27.0,'আপনি জানতেন! কেন বলেননি?','Tamim'),(27.5,30.5,'ওটা আমার ছেলের ঘর ছিল, রাব্বির।','Landlord'),(30.6,35.0,'একদিন রাত তিনটায় ও মায়ের গলা শুনে দরজা খুলেছিল।','Landlord'),(35.5,38.5,'তারপর থেকে ও-ই ওই ঘরে… আটকে।','Landlord'),(39.0,43.0,'প্রতি ভাড়াটের সঙ্গে ওর কণ্ঠ একটু একটু ফিরে আসে।','Landlord'),(43.5,47.2,'আমি ভেবেছিলাম, আর একজন… শুধু আর একজন।','Landlord'),(47.7,52.65,'একজন বাবা ছেলের জন্য আরেকজনের জীবনকে টোপ বানিয়েছিল।','Tamim'),(53.1,59.1,'একটা নিয়ম আছে। ও ততক্ষণ ঢুকতে পারে না, যতক্ষণ না তুমি নিজে ছিটকিনি খোলো।','Landlord'),(59.55,61.4,'জেগে থাকলে তুমি নিরাপদ।','Landlord'),(61.8,63.2,'ঘুমিয়ে পড়লেই…','Landlord'),(63.85,65.1,'২:৫৯।','Tamim'),(65.75,69.1,'আমি জানি, আজ ঘুমালে আর জাগব না।','Tamim'),(69.7,73.7,'৩:০০। ৩:০১। ৩:০২।','Tamim'),(77.1,80.2,'ভয় পাস না। আমি তো তুই।','Other'),(80.5,84.9,'খুলে দে। আমরা দুজন মিলে একটাই হয়ে যাব।','Other'),(85.75,88.25,'বাবা, আমি বাস স্ট্যান্ডে নেমেছি।','MotherPhone'),(88.35,92.1,'তোর জন্য মনটা এত কাঁদছিল, রাত থাকতে চলে এসেছি।','MotherPhone'),(92.2,94.8,'আসছি রে, দরজা খুলে রাখিস।','MotherPhone'),(96.6,99.05,'তামিম… খোল বাবা। আমি।','MotherDoor'),(99.45,102.45,'ফোনে মা বলছেন, উনি এখনও বাস স্ট্যান্ডে।','Tamim'),(103.0,105.2,'দরজার ওপারে মা দাঁড়িয়ে আছেন।','Tamim'),(106.05,107.9,'দুজনের একজন…','Tamim'),(110.2,111.9,'আমার মা নন।','Tamim'),(112.3,114.65,'হ্যালো? বাবা, শুনতে পাচ্ছিস?','MotherPhone')]
def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def mix(a,b,k):return a+(b-a)*k
def blend(a,b,k):return mix(a[0],b[0],k),mix(a[1],b[1],k)
def win(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
def active(t,role):
 for name,a,b,st,r in CLIPS:
  u=t-st+a
  if r==role and a<=u<b:
   k=int(u/.09);v=V[name][int(k*.09*SR):int((k+1)*.09*SR)];return 0 if len(v)==0 or np.sqrt(np.mean(v*v))<.009 else 1+(k%2)
 return 0
def blink(t,phase=0):
 q=abs((t-phase+1.55)%3.1-1.55);return 2 if q<.065 else (1 if q<.13 else 0)
FONT=P/'HindSiliguri-Regular.ttf';HBF=hb.Face(FONT.read_bytes())
def bn(s,size=52,color=(255,255,255,255)):
 face=freetype.Face(str(FONT));face.set_pixel_sizes(0,size);font=hb.Font(HBF);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font);buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf);im=Image.new('RGBA',(2400,180));x=20*64;y=105*64
 for inf,pos in zip(buf.glyph_infos,buf.glyph_positions):
  face.load_glyph(inf.codepoint,freetype.FT_LOAD_RENDER|freetype.FT_LOAD_TARGET_NORMAL);sl=face.glyph;b=sl.bitmap
  if b.width and b.rows:
   mask=Image.fromarray(np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width],'L');p=Image.new('RGBA',mask.size,color);p.putalpha(mask);im.alpha_composite(p,(int((x+pos.x_offset)/64)+sl.bitmap_left,int((y-pos.y_offset)/64)-sl.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 box=im.getbbox();return im.crop(box) if box else im.crop((0,0,1,1))
def sub(s,role='Tamim',size=53):
 c={'Tamim':rig.COLOURS['Tamim'],'Other':rig.COLOURS['Tamim'],'Neighbor':rig.COLOURS['Neighbor'],'Landlord':rig.COLOURS['Landlord'],'MotherDoor':rig.COLOURS['Mother'],'MotherPhone':rig.COLOURS['Mother']}.get(role,rig.COLOURS['Tamim']);words=[]
 for word in s.split():
  highlight=any(w in word for w in ('মা','তামিম','দরজা','ঘুম','ফয়সাল','রাব্বি','৩:','জীবন','কণ্ঠ','তোকে'))
  color=c if highlight else (255,255,255,255);p=bn(word,size,color);words.append((p,color))
 rows=[[]];widths=[0]
 for p,c in words:
  gap=12 if rows[-1] else 0
  if widths[-1]+gap+p.width>955 and rows[-1]:rows.append([]);widths.append(0);gap=0
  rows[-1].append((p,c));widths[-1]+=gap+p.width
 hs=[max(p.height for p,c in row) for row in rows];height=sum(hs)+18*(len(rows)-1)+50;out=Image.new('RGBA',(W,height));d=ImageDraw.Draw(out);d.rounded_rectangle((30,0,W-30,height-1),18,fill=(3,7,12,235),outline=(89,110,116),width=3);y=25
 for row,w,h in zip(rows,widths,hs):
  x=(W-w)//2
  for p,c in row:
   a=p.getchannel('A').filter(ImageFilter.MaxFilter(3));outline=a.filter(ImageFilter.MaxFilter(9));blk=Image.new('RGBA',p.size,(0,0,0,255));blk.putalpha(outline);out.alpha_composite(blk,(x,y+h-p.height));ink=Image.new('RGBA',p.size,c);ink.putalpha(a);out.alpha_composite(ink,(x,y+h-p.height));x+=p.width+12
  y+=h+18
 return out
SUB={(s,r):sub(s,r) for _,_,s,r in CUES};TITLE=sub('৩টা ৩ মিনিট | পার্ট ২',size=51);END=sub('পার্ট ৩: কোন মা আসল?',size=55);FOLLOW=sub('ফলো করুন, চূড়ান্ত পার্ট মিস করবেন না!',size=40);MOTHER_LABEL=bn('মা',48,(22,30,30,255));PM=bn('বিকেল ৩:০৩',34);CLOCKLABEL={s:bn(s,37) for s in ('২:৫৮','২:৫৯','৩:০০','৩:০১','৩:০২','৩:০৩')}
def plate(p):return ImageOps.fit(Image.open(p).convert('RGBA'),(W,H),Image.Resampling.LANCZOS)
B={'day':plate(TEST/'daylight-bedroom.png'),'neighbor':plate(P/'neighbor-room.png'),'office':plate(P/'landlord-office.png'),'night':plate(OLD/'bedroom.png'),'corridor':plate(OLD/'corridor.png')};BLACK=Image.new('RGBA',(W,H),(2,6,10,255))
CEILING=B['office'].crop((240,0,810,220)).filter(ImageFilter.GaussianBlur(45));mask=Image.new('L',CEILING.size);ImageDraw.Draw(mask).rectangle((18,0,552,200),fill=255);CEILING.putalpha(mask.filter(ImageFilter.GaussianBlur(14)))
# Independent foreground haze/dust layer. The AI background plates are still images.
fog=Image.new('RGBA',(650,190));d=ImageDraw.Draw(fog)
for i in range(6):d.ellipse((i*70,30+i%2*20,i*70+240,150),fill=(145,178,179,12))
fog=fog.filter(ImageFilter.GaussianBlur(30));rng=np.random.default_rng(303);DUST=[(rng.uniform(120,970),rng.uniform(180,1510),rng.uniform(.7,2),rng.uniform(0,6.3)) for _ in range(48)]
def atmosphere(im,t):
 im.alpha_composite(fog,(round(-220+28*math.sin(t*.25)),1280));im.alpha_composite(fog,(round(650-30*math.sin(t*.2)),1400));d=ImageDraw.Draw(im)
 for x,y,r,p in DUST:
  x+=8*math.sin(t*.35+p);y+=9*math.sin(t*.3+p);d.ellipse((x-r,y-r,x+r,y+r),fill=(180,200,197,48))
def person(im,t,role='Tamim',x=540,ground=1460,scale=1,mode='idle',entry=None,sp=None,red=False):
 # Local parts are redrawn and reposed each frame. Feet remain in world contact through gait.
 layer=Image.new('RGBA',(600,800));d=ImageDraw.Draw(layer);moving=0;swing=0;bob=0
 if entry is not None:
  start,begin=entry;u=max(0,t-begin);elapsed=min(u,2.4);moving=1-ease((u-2.4)/.3);x=start+(gait.bodyx(u)-gait.START)*scale;swing=math.cos(2*math.pi*elapsed/1.2)*moving;bob=6*math.cos(4*math.pi*(elapsed/1.2-.15))*moving
  fs=[]
  for side in (1,0):
   an,ge=gait.geometry(gait.stopped_foot(u,side));cx=gait.bodyx(u);fs.append(((300+an[0]-cx,720+an[1]-gait.GROUND),tuple((300+p[0]-cx,720+p[1]-gait.GROUND) for p in ge)))
 else:fs=[((238,702),((228,720),(278,720))),((362,702),((352,720),(402,720)))]
 h=(300+2*math.sin(t*1.45),448+bob+2*math.sin(t*1.9));sh=(h[0],h[1]-185)
 e0=(h[0]-70+52*swing,sh[1]+85);h0=(h[0]-100+78*swing,sh[1]+170);e1=(h[0]+70-52*swing,sh[1]+85);h1=(h[0]+100-78*swing,sh[1]+170)
 if mode in ('talk','warning','fear','phone','reach','sleepreach','slap'):
  k=1 if mode!='slap' else win(t,67.9,68.15,68.35,68.8);target=(h[0]+118+5*math.sin(t*2.8),sh[1]+45+8*math.sin(t*1.7))
  if mode=='phone':target=(h[0]+78,sh[1]-30)
  if mode in ('reach','sleepreach'):target=(h[0]+138,sh[1]+20+5*math.sin(t*2))
  if mode=='slap':target=(h[0]+15,sh[1]-65)
  e1=blend(e1,(h[0]+76,sh[1]+48),k);h1=blend(h1,target,k)
 if mode=='sit':
  h=(300+2*math.sin(t*1.5),488+2*math.sin(t*1.8));sh=(h[0],h[1]-185);fs=[((220,702),((210,720),(260,720))),((380,702),((370,720),(420,720)))];e0=(h[0]-80,sh[1]+100);h0=(h[0]-105,sh[1]+125);e1=(h[0]+80,sh[1]+75);h1=(h[0]+110+6*math.sin(t*2.6),sh[1]+50)
  if role=='Tamim' and 67.9<t<68.9:
   k=win(t,67.9,68.15,68.35,68.9);e1=blend(e1,(h[0]+60,sh[1]+25),k);h1=blend(h1,(h[0]+15,sh[1]-65),k)
 emo='fear' if mode=='fear' else ('sad' if role=='Landlord' else ('smile' if mode=='smile' else 'neutral'));mouth=active(t,sp or role);eyes=2 if mode=='sleepreach' or (role=='Tamim' and mode=='sit' and 66.9<t<68.15) else blink(t,.8 if role!='Tamim' else 0);look=12 if mode in ('fear','reach') else 4*math.sin(t*.8)
 knees=[(230,540),(370,540)] if mode=='sit' else None
 oldface=rig.FACE
 if role=='Mother':rig.FACE=(18,40,34,255)
 head_bob=-bob*.7+2*math.sin(t*1.6)
 rig.draw(layer,h,[fs[0][0],fs[1][0]],[(e0,h0),(e1,h1)],role,eyes,mouth,'neutral' if mode=='smile' else emo,look,head_bob,4*math.sin(t*2.1),foot_geom=[fs[0][1],fs[1][1]],red_eyes=red,custom_knees=knees)
 if mode=='smile':
  amount=ease((t-112.8)/1.7);d=ImageDraw.Draw(layer);mx=h[0]+look*.3+look*.3;my=h[1]-280+head_bob+27;d.rectangle((mx-21,my-12,mx+21,my+12),fill=rig.FACE);d.line([(mx+j,my+8*amount*(1-(j/18)**2)) for j in range(-18,19)],fill=rig.BODY,width=4)
 rig.FACE=oldface
 if mode in ('phone','reach'):
  d=ImageDraw.Draw(layer);bx,by=h1;d.rounded_rectangle((bx-18,by-22,bx+18,by+34),5,fill=(6,14,17),outline=(175,191,189),width=3);d.rectangle((bx-12,by-14,bx+12,by+18),fill=(163,180,177));
  if role=='Neighbor':d.line((bx-12,by-12,bx+7,by+17),fill=(45,62,61),width=2)
 d=ImageDraw.Draw(im);d.ellipse((x-70*scale,ground+2,x+90*scale,ground+18*scale),fill=(0,3,6,115));layer=layer.resize((round(600*scale),round(800*scale)),Image.Resampling.LANCZOS);im.alpha_composite(layer,(round(x-300*scale),round(ground-720*scale)))

def clock(im,t,x=260,y=325,minute='৩:০৩',label_pm=False,r=75):
 d=ImageDraw.Draw(im);d.ellipse((x-r-3,y-r-3,x+r+3,y+r+3),fill=(4,12,17),outline=(172,189,190),width=5)
 for i in range(12):
  a=math.pi*i/6;d.line((x+(r-17)*math.sin(a),y-(r-17)*math.cos(a),x+(r-8)*math.sin(a),y-(r-8)*math.cos(a)),fill=(200,211,208),width=3)
 m={'২:৫৮':58,'২:৫৯':59,'৩:০০':0,'৩:০১':1,'৩:০২':2,'৩:০৩':3}[minute];a=math.pi*m/30;d.line((x,y,x+(r-26)*math.sin(a),y-(r-26)*math.cos(a)),fill=(230,235,225),width=4);a=math.pi*((2 if m>=58 else 3)+m/60)/6;d.line((x,y,x+34*math.sin(a),y-34*math.cos(a)),fill=(230,235,225),width=5);a=math.pi*(t%60)/30;d.line((x,y,x+48*math.sin(a),y-48*math.cos(a)),fill=(165,180,181),width=2);p=PM if label_pm else CLOCKLABEL[minute];im.alpha_composite(p,(x-p.width//2,y+r+15))

def wallprops(im,t):
 d=ImageDraw.Draw(im)
 # Animated fan covers the static fan painted in the source plate.
 im.alpha_composite(CEILING,(240,0));d=ImageDraw.Draw(im);cx,cy=525,100;d.line((cx,0,cx,cy),fill=(120,142,143),width=7)
 for i in range(3):
  a=t*4.2+i*2*math.pi/3;dx,dy=math.cos(a),math.sin(a)*.32;d.polygon([(cx,cy),(cx+140*dx-12*dy,cy+140*dy+12*dx),(cx+160*dx+12*dy,cy+160*dy-12*dx)],fill=(95,114,116),outline=(8,16,20))
 d.ellipse((cx-13,cy-10,cx+13,cy+10),fill=(180,190,185))
 # A garlanded portrait occupies the original empty frame.
 d.ellipse((485,540,555,610),outline=(190,199,193),width=5);d.line((520,610,520,660),fill=(190,199,193),width=6);d.line((495,635,545,635),fill=(190,199,193),width=5);d.arc((457,470,582,690),0,180,fill=(190,181,125),width=9)

def phone_screen(im,x=760,y=250):
 d=ImageDraw.Draw(im);d.rounded_rectangle((x,y,x+250,y+385),27,fill=(5,13,17),outline=(166,187,187),width=6);d.rounded_rectangle((x+15,y+18,x+235,y+365),14,fill=(211,221,211));im.alpha_composite(MOTHER_LABEL,(x+83,y+70));d.polygon([(x+160,y+115),(x+143,y+100),(x+142,y+90),(x+150,y+85),(x+160,y+93),(x+170,y+85),(x+178,y+90),(x+177,y+100)],fill=(190,59,65));d.ellipse((x+85,y+260,x+165,y+340),fill=(71,137,98));d.line((x+103,y+283,x+146,y+317),fill=(235,242,230),width=6)
def mom(im,t,smile=False):
 person(im,t,'Mother',x=540,ground=1120,scale=.75,mode='smile' if smile else 'idle',sp='MotherDoor');d=ImageDraw.Draw(im);d.line((525,710,525,723),fill=(159,212,212),width=4);d.line((614,900,639,1032),fill=(141,148,133),width=4);d.rectangle((610,1040,665,1115),fill=(69,65,55),outline=(8,12,13),width=5);d.arc((620,1020,655,1059),180,360,fill=(152,154,138),width=5)
def peephole(t,smile=False):
 im=B['corridor'].copy();mom(im,t,smile);mask=Image.new('L',(W,H));ImageDraw.Draw(mask).ellipse((140,395,940,1195),fill=255);im=Image.composite(im,BLACK,mask);d=ImageDraw.Draw(im);d.ellipse((140,395,940,1195),outline=(114,131,128),width=14);return im

def phoneframe(im,t):
 d=ImageDraw.Draw(im);d.rounded_rectangle((80,115,1000,1600),30,outline=(205,215,207),width=9);d.rounded_rectangle((100,135,330,200),5,fill=(3,15,10,225));d.text((120,151),'REC  03:03',fill=(218,229,219));scan=240+int(t*22)%1250;d.line((110,scan,970,scan),fill=(80,115,94,100),width=2)

def frame(t):
 if t<8.1:
  im=B['day'].copy();clock(im,t,255,300,'৩:০৩',True)
  if t>=2.2:person(im,t,entry=(-65,2.2),scale=.95,mode='phone',sp='Tamim')
  atmosphere(im,t)
  if t<2.2:im=im.crop((70,100,550,953)).resize((W,H),Image.Resampling.LANCZOS)
  if t>=4.5:im.alpha_composite(TITLE,(0,65))
 elif t<9.4:
  im=B['corridor'].copy();person(im,t,'Tamim',ground=1450,scale=.8,entry=(-50,8.1),mode='fear',sp='none');atmosphere(im,t)
 elif t<19.3:
  im=B['neighbor'].copy();person(im,t,'Tamim',x=325,ground=1480,scale=.76,entry=(-110,9.4),sp='none');person(im,t,'Neighbor',x=730,ground=1480,scale=.78,mode='reach',sp='Neighbor');atmosphere(im,t)
 elif t<24.15:
  im=B['night'].copy();person(im,t,'Faisal',x=270,ground=1210,scale=.70,mode='sit',sp='none');person(im,t,'Faisal',entry=(395,19.3),ground=1450,scale=.68,sp='none');phoneframe(im,t);atmosphere(im,t)
 elif t<62.2:
  im=B['office'].copy();wallprops(im,t);person(im,t,'Landlord',x=555,ground=1280,scale=.78,mode='sit',sp='Landlord');im.alpha_composite(B['office'].crop((290,1015,790,1330)),(290,1015));person(im,t,'Tamim',entry=(-100,24.15),ground=1530,scale=.82,mode='talk' if t<27.3 else 'fear',sp='Tamim');atmosphere(im,t)
  # The tossed phone arcs from Tamim toward the tabletop, then settles.
  d=ImageDraw.Draw(im);u=ease((t-25.4)/.6);px=mix(330,635,u);py=mix(1280,1005,u)-95*math.sin(math.pi*u);d.rounded_rectangle((px-16,py-23,px+16,py+23),4,fill=(5,13,16),outline=(175,193,190),width=3)
 elif t<63.4:
  im=B['night'].copy();person(im,t,'Tamim',x=735,ground=1460,scale=.9,mode='sleepreach',sp='none');phoneframe(im,t);atmosphere(im,t)
 elif t<85.65:
  im=B['night'].copy();d=ImageDraw.Draw(im);d.rectangle((320,1230,460,1410),outline=(110,124,124),width=14);d.line((325,1410,315,1490),fill=(100,112,110),width=9);d.line((455,1410,465,1490),fill=(100,112,110),width=9)
  person(im,t,'Tamim',x=390,ground=1500,scale=.9,mode='sit',sp='Tamim' if t<73.8 else 'none')
  d=ImageDraw.Draw(im)
  for x in (470,525,580):d.rounded_rectangle((x,980,x+38,1020),6,fill=(190,192,175),outline=(35,40,37),width=4);d.arc((x+29,985,x+50,1009),270,90,fill=(170,175,163),width=4)
  minute='২:৫৮' if t<63.85 else ('২:৫৯' if t<69.85 else ('৩:০০' if t<71.1 else ('৩:০১' if t<72.7 else ('৩:০২' if t<76.85 else '৩:০৩'))));clock(im,t,260,305,minute);atmosphere(im,t)
 elif t<96.55:
  im=B['night'].copy();person(im,t,x=490,ground=1490,scale=.93,mode='phone',sp='none');phone_screen(im);atmosphere(im,t)
 elif t<99.2:
  im=peephole(t);atmosphere(im,t)
 elif t<115:
  # Split-screen: phone on left and identical door-mother through peephole at right.
  left=B['night'].copy();person(left,t,x=500,ground=1480,scale=.84,mode='phone',sp='none');phone_screen(left,650,310)
  right=peephole(t,t>=112.8);left=left.crop((380,0,920,H));right=right.crop((270,0,810,H));im=Image.new('RGBA',(W,H));im.alpha_composite(left,(0,0));im.alpha_composite(right,(540,0));ImageDraw.Draw(im).line((540,0,540,H),fill=(166,183,177),width=5);atmosphere(im,t)
 else:
  im=BLACK.copy()
  for panel,y,start in ((END,790,115.2),(FOLLOW,950,115.7)):
   f=ease((t-start)/.8)*(.96+.04*math.sin(t*2));p=panel.copy();p.putalpha(p.getchannel('A').point(lambda a:round(a*f)));im.alpha_composite(p,(0,y))
 for a,b,s,r in CUES:
  if a<=t<b:
   p=SUB[(s,r)];im.alpha_composite(p,(0,H-100-p.height));break
 return im.convert('RGB')

def audio():
 n=D*SR;a=np.zeros(n,dtype='float32')
 def add(at,v,amp=1):
  j=round(at*SR);v=v[:n-j];a[j:j+len(v)]+=v*amp
 for name,start,end,st,role in CLIPS:
  v=V[name][int(start*SR):int(end*SR)]
  if role=='Other':
   v=v.copy();delay=int(.18*SR);v[delay:]+=.24*v[:-delay].copy()
  add(st,v,.86)
 # Score is absent throughout office and final phone sequence.
 tt=np.arange(n)/SR;env=(np.minimum(1,tt/1.3)*np.minimum(1,(24.1-tt)/1.5))*(tt<24.1)+(np.minimum(1,np.maximum(0,(tt-63.4)/1.5))*np.minimum(1,np.maximum(0,(85.05-tt)/1.2)))*((tt>=63.4)&(tt<85.05));score=(np.sin(2*np.pi*55*tt)+.3*np.sin(2*np.pi*65.406*tt))*.0028*env;a+=score.astype('float32')
 # Office: quiet fan/creak, no music.
 ti=np.arange(int((63.4-24.1)*SR))/SR;fan=.0025*np.sin(2*np.pi*47*ti)+.002*np.sin(2*np.pi*630*ti)*np.maximum(0,np.sin(2*np.pi*.64*ti))**20;breath=np.random.default_rng(13).normal(0,1,len(ti))*.0013*np.maximum(0,np.sin(2*np.pi*.28*ti))**4;add(24.1,fan+breath)
 q=np.arange(int(.16*SR))/SR;k=.14*np.exp(-q*28)*(.8*np.sin(2*np.pi*108*q)+.14*np.sin(2*np.pi*390*q))
 for at in (.7,8.15,95.0):
  for dt in (0,.65,1.3):add(at+dt,k)
 for at in (2.8,3.4,4.0,8.7,9.3,9.9):
  q=np.arange(int(.1*SR))/SR;add(at,.025*np.exp(-q*35)*np.sin(2*np.pi*135*q))
 # Cabinet creak and dust, a small slap, and quiet phone-scene breathing.
 q=np.arange(int(.55*SR))/SR;add(8.9,.012*np.sin(2*np.pi*(220*q+30*q*q))*np.sin(np.pi*q/.55)**2)
 q=np.arange(int(.09*SR))/SR;add(68.2,.035*np.exp(-q*35)*np.sin(2*np.pi*230*q))
 q=np.arange(int(11*SR))/SR;breath=np.random.default_rng(4).normal(0,1,len(q))*.0015*np.maximum(0,np.sin(2*np.pi*.3*q))**4;add(85.5,breath)
 for at in np.arange(63.5,73.6,.8):
  q=np.arange(int(.045*SR))/SR;add(at,.04*np.exp(-q*65)*np.sin(2*np.pi*1000*q))
 for at in (85.05,85.35):
  q=np.arange(int(.18*SR))/SR;add(at,.035*np.sin(2*np.pi*440*q)*np.sin(2*np.pi*480*q)*np.minimum(1,q/.02)*np.minimum(1,(.18-q)/.02))
 # Guaranteed absolute silence, both before 3:03 and before the final "আমার মা নন".
 a[int(73.75*SR):int(76.85*SR)]=0;a[int(108*SR):int(110*SR)]=0
 peak=np.max(np.abs(a));
 if peak>.96:a*=.96/peak
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
 print('peak',peak,flush=True)
def main():
 audio();cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(OUT)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(D*FPS):
  p.stdin.write(frame(n/FPS).tobytes())
  if n%(15*FPS)==0:print('rendered',n/FPS,flush=True)
 p.stdin.close();rc=p.wait()
 if rc:raise RuntimeError('encoder failed')
 print('finished',OUT,flush=True)
if __name__=='__main__':main()
