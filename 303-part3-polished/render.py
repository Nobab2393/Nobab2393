"""৩টা ৩ মিনিট, Part 3: jointed 2D cinematic-stickman finale."""
from pathlib import Path
import math,subprocess,wave,importlib.util
import numpy as np
from PIL import Image,ImageDraw,ImageOps,ImageFilter
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent;ROOT=P.parent;ASSETS=ROOT/'303-part3-cinematic-production';OLD=ROOT/'303-cinematic-part1';TEST=ROOT/'303-part2-cinematic-test';W,H,FPS,D,SR=1080,1920,24,136,24000;FF=imageio_ffmpeg.get_ffmpeg_exe();OUT=ROOT/'303-part3-cinematic-polished-1080x1920.mp4'
spec=importlib.util.spec_from_file_location('test_gait',TEST/'render.py');gait=importlib.util.module_from_spec(spec);spec.loader.exec_module(gait)
def load(name):
 src=ASSETS/('voice-'+name+'.wav');dst=P/('voice-'+name+'-24k.wav')
 if not dst.exists():subprocess.run([FF,'-y','-v','error','-i',str(src),'-ar',str(SR),'-ac','1','-c:a','pcm_s16le',str(dst)],check=True)
 with wave.open(str(dst),'rb') as w:
  assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2);return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
V={s:load(s) for s in ('hook','truth','phone','confront','rabbi','sympathy','landlord','rule','mother','end')}
CLIPS=[('hook',0,7.4,0,'Narrator'),('truth',0,11.44,9,'Narrator'),('phone',0,4.84,21,'Tamim'),('confront',0,4.56,32,'Tamim'),('rabbi',0,4.7,38,'Rabbi'),('sympathy',0,8.72,43,'Narrator'),('landlord',0,8.5,57,'Landlord'),('rabbi',4.7,7.84,66,'Rabbi'),('rule',0,9.28,69.8,'Narrator'),('mother',0,3.51,97.5,'Mother'),('landlord',8.5,12.84,113.5,'LandlordOff'),('end',0,4.5,118.2,'Narrator'),('end',4.5,8.56,124.7,'Narrator')]
CUES=[(.2,4.05,'দুজন মা। একজন সত্যি, একজন ফাঁদ।','Narrator'),(4.08,7.35,'ঘড়িতে সময় আছে মাত্র একটা মিনিট।','Narrator'),(9.25,13.4,'ফোনের মায়ের পেছনে বাসের হর্ন বাজছে।','Narrator'),(13.7,15.35,'দরজার মায়ের পেছনে…','Narrator'),(15.5,16.8,'কিছুই নেই।','Narrator'),(17.05,18.8,'কোনো শব্দ নেই।','Narrator'),(18.85,20.4,'কোনো ছায়াও নেই।','Narrator'),(21.2,25.7,'মা, তুমি যেখানে আছ সেখানেই থাকো। এক পা-ও নড়বে না।','Tamim'),(32.3,33.65,'তুই আমার মা নস।','Tamim'),(33.8,35.1,'আমি, তামিমও না।','Tamim'),(35.45,36.45,'তুই রাব্বি।','Tamim'),(38.2,40.9,'আমি শুধু… বাবাকে ডাকছিলাম।','Rabbi'),(41.1,42.6,'কেউ শুনছিল না।','Rabbi'),(43.2,45.3,'ও কখনো আমাদের ক্ষতি করতে চায়নি।','Narrator'),(45.4,48.0,'ও শুধু একটা পরিচিত কণ্ঠ খুঁজছিল।','Narrator'),(48.05,51.55,'কারণ বাবার কণ্ঠটাই ও তিন বছর ধরে শোনেনি।','Narrator'),(57.3,60.05,'রাব্বি… বাবা, আমি এসেছি।','Landlord'),(60.0,65.45,'আমি ভুল করেছি। তোকে মুক্ত করতে অন্যের জীবন নিয়ে খেলেছি।','Landlord'),(66.5,69.05,'বাবা, ছিটকিনিটা খুলে দাও।','Rabbi'),(70.05,71.5,'নিয়ম একটাই ছিল।','Narrator'),(71.65,75.65,'ও ততক্ষণ ঢুকতে পারে না, যতক্ষণ কেউ ছিটকিনি না খোলে।','Narrator'),(75.8,77.2,'আজ প্রথমবার…','Narrator'),(77.2,78.98,'সে নিজে ইচ্ছে করে খুলল।','Narrator'),(97.5,100.9,'বাবা, এত রাতে দরজা খুলে দাঁড়িয়ে আছিস কেন?','Mother'),(113.85,117.7,'রাত তিনটায় কেউ টোকা দিলে দরজা খুলবেন না।','LandlordOff'),(118.4,119.6,'ও মুক্তি পেয়েছে।','Narrator'),(120.1,122.65,'কিন্তু এই ঘরটা কখনো খালি থাকে না।','Narrator'),(124.9,128.65,'কারণ এখানে কেউ না কেউ… সবসময় অপেক্ষায় থাকে।','Narrator')]
def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def mix(a,b,k):return a+(b-a)*k
def blend(a,b,k):return mix(a[0],b[0],k),mix(a[1],b[1],k)
def win(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
def voice_energy(t,role):
 # The voice arrays are the exact same resampled samples used in the mix.
 # A 40 ms window centered on the frame follows syllable-level dynamics.
 for name,a,b,st,r in CLIPS:
  u=t-st+a
  if r==role and a<=u<b:
   lo=max(int(a*SR),int((u-.020)*SR));hi=min(int(b*SR),int((u+.020)*SR),len(V[name]));v=V[name][lo:hi]
   return float(np.sqrt(np.mean(v*v))) if len(v) else 0.
 return 0.
def active(t,role):
 e=voice_energy(t,role)
 return 2 if e>=.095 else (1 if e>=.010 else 0)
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
 c={'Tamim':rig.COLOURS['Tamim'],'Other':rig.COLOURS['Tamim'],'Neighbor':rig.COLOURS['Neighbor'],'Landlord':rig.COLOURS['Landlord'],'MotherDoor':rig.COLOURS['Mother'],'MotherPhone':rig.COLOURS['Mother'],'Rabbi':rig.COLOURS['Rabbi'],'Tenant':rig.COLOURS['Tenant']}.get(role,rig.COLOURS['Tamim']);words=[]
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
B={'day':plate(TEST/'daylight-bedroom.png'),'office':plate(ROOT/'303-part2-cinematic-production'/'landlord-office.png'),'night':plate(OLD/'bedroom.png'),'corridor':plate(OLD/'corridor.png'),'stair':plate(ASSETS/'stairwell.png'),'open':plate(ASSETS/'open-door-light.png')};BLACK=Image.new('RGBA',(W,H),(2,6,10,255))
# After the light disappears the door remains visibly open, with the doorway dark.
B['post']=B['open'].copy();doorway=B['corridor'].crop((310,300,770,1400)).resize((296,790),Image.Resampling.LANCZOS);B['post'].alpha_composite(doorway,(698,490));shade=Image.new('RGBA',(W,H),(1,8,13,120));B['post'].alpha_composite(shade)
CEILING=B['office'].crop((240,0,810,220)).filter(ImageFilter.GaussianBlur(45));mask=Image.new('L',CEILING.size);ImageDraw.Draw(mask).rectangle((18,0,552,200),fill=255);CEILING.putalpha(mask.filter(ImageFilter.GaussianBlur(14)))
# Independent foreground haze/dust layer. The AI background plates are still images.
fog=Image.new('RGBA',(650,190));d=ImageDraw.Draw(fog)
for i in range(6):d.ellipse((i*70,30+i%2*20,i*70+240,150),fill=(145,178,179,12))
fog=fog.filter(ImageFilter.GaussianBlur(30));rng=np.random.default_rng(303);DUST=[(rng.uniform(120,970),rng.uniform(180,1510),rng.uniform(.7,2),rng.uniform(0,6.3)) for _ in range(48)]
def atmosphere(im,t):
 im.alpha_composite(fog,(round(-220+28*math.sin(t*.25)),1280));im.alpha_composite(fog,(round(650-30*math.sin(t*.2)),1400));d=ImageDraw.Draw(im)
 for x,y,r,p in DUST:
  x+=8*math.sin(t*.35+p);y+=9*math.sin(t*.3+p);d.ellipse((x-r,y-r,x+r,y+r),fill=(180,200,197,48))
def person(im,t,role='Tamim',x=540,ground=1460,scale=1,mode='idle',entry=None,sp=None,red=False,opacity=1,shadow=True,reverse=False):
 # Local parts are redrawn and reposed each frame. Feet remain in world contact through gait.
 layer=Image.new('RGBA',(600,800));d=ImageDraw.Draw(layer);moving=0;swing=0;bob=0
 if entry is not None:
  start,begin=entry;u=max(0,t-begin);elapsed=min(u,2.4);moving=1-ease((u-2.4)/.3);x=start+(gait.bodyx(u)-gait.START)*scale*(-1 if reverse else 1);swing=math.cos(2*math.pi*elapsed/1.2)*moving;bob=6*math.cos(4*math.pi*(elapsed/1.2-.15))*moving
  fs=[]
  for side in (1,0):
   an,ge=gait.geometry(gait.stopped_foot(u,side));cx=gait.bodyx(u);fs.append(((300+an[0]-cx,720+an[1]-gait.GROUND),tuple((300+p[0]-cx,720+p[1]-gait.GROUND) for p in ge)))
 else:fs=[((238,702),((228,720),(278,720))),((362,702),((352,720),(402,720)))]
 h=(300+2*math.sin(t*1.45),448+bob+2*math.sin(t*1.9))
 if mode in ('hug','hugleft'):
  lean=ease((t-101)/.8);h=(h[0]+(55 if mode=='hug' else -55)*lean,h[1])
 sh=(h[0],h[1]-185)
 e0=(h[0]-70+52*swing,sh[1]+85);h0=(h[0]-100+78*swing,sh[1]+170);e1=(h[0]+70-52*swing,sh[1]+85);h1=(h[0]+100-78*swing,sh[1]+170)
 energy=min(1.,voice_energy(t,sp or role)/.16);emphasis=ease(energy)
 if mode in ('talk','talkbag','warning','fear','phone','reach','sleepreach','slap','touch','hug'):
  k=1 if mode!='slap' else win(t,67.9,68.15,68.35,68.8);target=(h[0]+110+9*math.sin(t*2.8)+12*emphasis,sh[1]+48+8*math.sin(t*1.7)-14*emphasis)
  if mode=='phone':target=(h[0]+78,sh[1]-30)
  if mode in ('reach','sleepreach'):target=(h[0]+138,sh[1]+20+5*math.sin(t*2))
  if mode=='hug':target=(h[0]+140,sh[1]+48)
  if mode=='slap':target=(h[0]+15,sh[1]-65)
  e1=blend(e1,(h[0]+76,sh[1]+48),k);h1=blend(h1,target,k)
 if mode=='hugleft':
  e0=(h[0]-88,sh[1]+48);h0=(h[0]-140,sh[1]+48)
 if mode=='touch':
  u=ease((t-86.5)/1.5);e0=blend(e0,(h[0]-95,sh[1]-80),u);h0=blend(h0,(h[0]-146,99),u)
 if mode=='sit':
  h=(300+2*math.sin(t*1.5),488+2*math.sin(t*1.8));sh=(h[0],h[1]-185);fs=[((220,702),((210,720),(260,720))),((380,702),((370,720),(420,720)))];e0=(h[0]-80,sh[1]+100);h0=(h[0]-105,sh[1]+125);e1=(h[0]+80,sh[1]+75);h1=(h[0]+110+6*math.sin(t*2.6),sh[1]+50)
  if role=='Tamim' and 67.9<t<68.9:
   k=win(t,67.9,68.15,68.35,68.9);e1=blend(e1,(h[0]+60,sh[1]+25),k);h1=blend(h1,(h[0]+15,sh[1]-65),k)
 emo='fear' if mode=='fear' else ('sad' if role=='Landlord' else ('smile' if mode=='smile' else 'neutral'));mouth=active(t,sp or role);eyes=2 if mode=='sleepreach' or (role=='Tamim' and mode=='sit' and 66.9<t<68.15) else blink(t,.8 if role!='Tamim' else 0);look=12 if mode in ('fear','reach') else 4*math.sin(t*.8)
 knees=[(230,540),(370,540)] if mode=='sit' else None
 oldface=rig.FACE
 if role=='Mother':rig.FACE=(18,40,34,255)
 head_bob=-bob*.7+2*math.sin(t*1.6)+3.5*emphasis
 rig.draw(layer,h,[fs[0][0],fs[1][0]],[(e0,h0),(e1,h1)],role,eyes,mouth,'neutral' if mode=='smile' else emo,look,head_bob,4*math.sin(t*2.1),foot_geom=[fs[0][1],fs[1][1]],red_eyes=red,custom_knees=knees)
 if mode=='smile':
  amount=1 if t<36.8 else ease((t-112.8)/1.7);d=ImageDraw.Draw(layer);mx=h[0]+look*.3+look*.3;my=h[1]-280+head_bob+27;d.rectangle((mx-21,my-12,mx+21,my+12),fill=rig.FACE);d.line([(mx+j,my+8*amount*(1-(j/18)**2)) for j in range(-18,19)],fill=rig.BODY,width=4)
 rig.FACE=oldface
 if mode in ('phone','reach'):
  d=ImageDraw.Draw(layer);bx,by=h1;d.rounded_rectangle((bx-18,by-22,bx+18,by+34),5,fill=(6,14,17),outline=(175,191,189),width=3);d.rectangle((bx-12,by-14,bx+12,by+18),fill=(163,180,177));
  if role=='Neighbor':d.line((bx-12,by-12,bx+7,by+17),fill=(45,62,61),width=2)
 d=ImageDraw.Draw(im)
 if shadow and opacity>.99:d.ellipse((x-70*scale,ground+2,x+90*scale,ground+18*scale),fill=(0,3,6,115))
 if mode in ('bag','talkbag'):
  d=ImageDraw.Draw(layer);bx,by=h0;d.rectangle((bx-25,by+22,bx+25,by+90),fill=(68,65,55),outline=(10,13,13),width=4);d.arc((bx-15,by+5,bx+15,by+40),180,360,fill=(160,164,145),width=4)
 if mode=='carry':
  d=ImageDraw.Draw(layer);bx,by=h0;d.rectangle((bx-40,by+8,bx+40,by+74),fill=(108,88,70),outline=(8,13,16),width=5);d.line((bx,by+10,bx,by+72),fill=(45,37,35),width=4)
 if opacity<1:layer.putalpha(layer.getchannel('A').point(lambda a:round(a*max(0,opacity))))
 if reverse:layer=layer.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 layer=layer.resize((round(600*scale),round(800*scale)),Image.Resampling.LANCZOS);im.alpha_composite(layer,(round(x-300*scale),round(ground-720*scale)))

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
# Titles specific to the finale.
HEAD=sub('৩টা ৩ মিনিট | পার্ট ৩ (ফাইনাল)',size=48)
WEEK=sub('এক সপ্তাহ পরে',size=50)
ENDQUESTION=sub('কখনো কি আপনার দরজায় রাত তিনটায় টোকা পড়েছে?',size=48)
ENDCOMMENT=sub('কমেন্টে লিখুন: হ্যাঁ অথবা না',size=47)

def door_figure(t):
 im=B['corridor'].copy();z=win(t,36.8,38.5,200,201)
 if z<1:person(im,t,'Mother',x=540,ground=1120,scale=.75,mode='smile',sp='none',opacity=1-z,shadow=False)
 if z>0:person(im,t,'Rabbi',x=540,ground=1120,scale=.75,mode='idle',sp='Rabbi',opacity=z,shadow=False)
 d=ImageDraw.Draw(im);d.line((526,710,526,724),fill=(170,212,211),width=4)
 mask=Image.new('L',(W,H));ImageDraw.Draw(mask).ellipse((140,395,940,1195),fill=255);im=Image.composite(im,BLACK,mask);ImageDraw.Draw(im).ellipse((140,395,940,1195),outline=(130,148,146),width=14)
 return im

def stairs_man(im,t):
 # Diagonal ascent: each planted sole stays in world coordinates until the next step.
 u=max(0,t-52);period=1.2;stride=115;rise=70;velocity=stride/period;x=250+velocity*u;gy=1530-rise*u/period;hip=(x,gy-270+5*math.cos(4*math.pi*u/period));shoulder=(x,hip[1]-185);feet=[];geoms=[]
 for off in (.5,0):
  z=u/period+off;k=math.floor(z);q=z-k;hx=300+(k-off)*stride;hy=1530-(k-off)*rise
  if q>=.58:
   v=(q-.58)/.42;p=ease(v);hx+=stride*p;hy-=rise*p+40*math.sin(math.pi*v)
  feet.append((hx+12,hy-18));geoms.append(((hx,hy),(hx+50,hy)))
 swing=math.cos(2*math.pi*u/period);arms=[((x-70+30*swing,shoulder[1]+85),(x-100+55*swing,shoulder[1]+165)),((x+70-30*swing,shoulder[1]+85),(x+100-55*swing,shoulder[1]+165))]
 rig.draw(im,hip,feet,arms,'Landlord',blink(t),0,'fear',0,2*math.sin(t),3*math.sin(t),foot_geom=geoms,walking=False)
 d=ImageDraw.Draw(im);xx,yy=arms[0][1];d.rounded_rectangle((xx-25,yy+5,xx+25,yy+70),3,fill=(55,65,66),outline=(205,215,208),width=4);d.ellipse((xx-10,yy+16,xx+10,yy+36),outline=(200,210,200),width=2)

def latch_closeup(im,t):
 # Table-sized close-up of a hand advancing to an unmistakable slide-bolt.
 d=ImageDraw.Draw(im);d.rounded_rectangle((130,400,950,1390),28,fill=(22,38,43,245),outline=(105,127,129),width=8)
 for y in (530,700,870,1040,1210):d.line((155,y,925,y),fill=(42,61,63),width=3)
 d.rounded_rectangle((430,810,860,935),20,fill=(100,119,118),outline=(8,17,20),width=9);bolt=-75*ease((t-81.2)/.7);d.rectangle((495+bolt,850,845+bolt,895),fill=(184,195,187),outline=(30,39,37),width=5);d.rectangle((600+bolt,830,660+bolt,915),fill=(145,157,150),outline=(20,28,28),width=5)
 p=ease((t-79)/.8);x=mix(130,595,p)+bolt;d.line((130,1150,x-80,1015,x,880),fill=(7,14,18),width=56,joint='curve');d.line((130,1150,x-80,1015,x,880),fill=(122,144,147),width=34,joint='curve');d.ellipse((x-28,850,x+28,906),fill=(156,178,178),outline=(5,14,17),width=5)

def open_room(t):
 q=ease((t-82)/1.25);im=Image.blend(B['night'],B['open'],q);d=ImageDraw.Draw(im)
 if q<1:
  # A hinged 2D panel narrows as it swings aside over the open-door plate.
  x0=670;x1=x0+310*(1-q);d.polygon([(x0,450),(x1,460),(x1,1290),(x0,1300)],fill=(21,36,41),outline=(113,137,139),width=6)
  if x1-x0>55:d.rectangle((x0+25,510,x1-20,900),outline=(61,82,83),width=5)
 return im

def frame(t):
 if t<9:
  im=door_figure(t)
  if t>=2.7:
   left=B['night'].copy();person(left,t,'Tamim',x=500,ground=1480,scale=.93,mode='phone',sp='Narrator');phone_screen(left,650,310);right=door_figure(t);im=Image.new('RGBA',(W,H));im.alpha_composite(left.crop((380,0,920,H)),(0,0));im.alpha_composite(right.crop((270,0,810,H)),(540,0));ImageDraw.Draw(im).line((540,0,540,H),fill=(155,175,173),width=5)
  d=ImageDraw.Draw(im)
  if t<2.7:
   # Extreme close-up of Tamim's trembling eye beside the peephole.
   d.ellipse((-130,1000,535,1640),fill=(11,22,30),outline=rig.RIM,width=15);d.ellipse((95,1165,380,1365),fill=(198,217,216),outline=(5,15,20),width=12);cx=235+8*math.sin(t*12);d.ellipse((cx-40,1210,cx+40,1290),fill=(20,34,42));d.ellipse((cx+8,1220,cx+23,1235),fill=(255,255,255));d.line((10,1580,430,1580),fill=rig.COLOURS['Tamim'],width=18);d.rounded_rectangle((780,1220,980,1580),20,fill=(6,17,20),outline=(160,178,177),width=5);d.rounded_rectangle((795,1235,965,1565),12,fill=(200,213,206));im.alpha_composite(MOTHER_LABEL,(842,1305))
  atmosphere(im,t)
  if t>=4.2:im.alpha_composite(HEAD,(0,65))
 elif t<21:
  # Contrasting phone environment and motionless door; no projected shadow from the figure.
  left=B['night'].copy();person(left,t,'Tamim',x=500,ground=1480,scale=.84,mode='phone',sp='Narrator');phone_screen(left,650,310)
  right=door_figure(t);im=Image.new('RGBA',(W,H));im.alpha_composite(left.crop((380,0,920,H)),(0,0));im.alpha_composite(right.crop((270,0,810,H)),(540,0));ImageDraw.Draw(im).line((540,0,540,H),fill=(155,175,173),width=5);atmosphere(im,t)
 elif t<26:
  im=B['night'].copy();person(im,t,'Tamim',x=480,ground=1480,scale=.94,mode='phone',sp='Tamim');atmosphere(im,t)
 elif t<32:
  im=B['night'].copy();clock(im,t,260,300,'৩:০২');person(im,t,'Tamim',entry=(150,26),ground=1480,scale=.83,mode='fear',sp='none');atmosphere(im,t)
 elif t<37:
  im=B['night'].copy();clock(im,t,260,300,'৩:০২');person(im,t,'Tamim',x=620,ground=1480,scale=.92,mode='talk',sp='Tamim');atmosphere(im,t)
 elif t<43:
  im=door_figure(t);im=im.crop((220,360,860,1498)).resize((W,H),Image.Resampling.LANCZOS);atmosphere(im,t)
 elif t<52:
  # Narrator is Tamim: show his synchronized quiet speaking while Rabbi listens.
  left=B['night'].copy();person(left,t,'Tamim',x=500,ground=1480,scale=.95,mode='talk',sp='Narrator')
  right=door_figure(t);im=Image.new('RGBA',(W,H));im.alpha_composite(left.crop((300,0,840,H)),(0,0));im.alpha_composite(right.crop((270,0,810,H)),(540,0));ImageDraw.Draw(im).line((540,0,540,H),fill=(155,175,173),width=5);atmosphere(im,t)
 elif t<56.5:
  im=B['stair'].copy();stairs_man(im,t);atmosphere(im,t)
 elif t<69.8:
  im=B['night'].copy();clock(im,t,260,300,'৩:০৩');person(im,t,'Tamim',x=250,ground=1480,scale=.84,mode='fear',sp='none');person(im,t,'Landlord',entry=(400,56.5),ground=1480,scale=.70,mode='talk',sp='Landlord');atmosphere(im,t)
  if 66<=t<69.8:
   # Rabbi speaks from behind the door, without implying it has opened.
   d=ImageDraw.Draw(im);d.arc((850,700,910,800),270,90,fill=(205,218,213),width=3);d.arc((865,680,935,820),270,90,fill=(175,192,191),width=3)
 elif t<82:
  im=B['night'].copy();latch_closeup(im,t);atmosphere(im,t)
  if t<79.1:
   inset=Image.new('RGBA',(W,H),(7,17,22,255));person(inset,t,'Tamim',x=540,ground=1450,scale=1.1,mode='talk',sp='Narrator');inset=inset.crop((300,700,780,1350)).resize((330,447),Image.Resampling.LANCZOS);d=ImageDraw.Draw(im);d.rounded_rectangle((45,45,405,522),18,fill=(3,10,14),outline=(89,157,189),width=5);im.alpha_composite(inset,(60,60))
 elif t<92.5:
  im=open_room(t);person(im,t,'Landlord',x=470,ground=1470,scale=.82,mode='fear',sp='none',opacity=1-ease((t-90.3)/1.9));person(im,t,'Tamim',x=210,ground=1470,scale=.78,mode='fear',sp='none')
  # Rabbi makes a short grounded step out of the light, reaches his father's forehead and dissolves.
  opacity=ease((t-82.4)/.7)*(1-ease((t-88.8)/1.8))
  if t<86.5:person(im,t,'Rabbi',entry=(1020,83.4),ground=1470,scale=.82,mode='idle',sp='none',opacity=opacity,shadow=False,reverse=True)
  else:person(im,t,'Rabbi',x=590,ground=1470,scale=.82,mode='touch',sp='none',opacity=opacity,shadow=False)
  atmosphere(im,t)
  if t>90.5:
   a=ease((t-90.5)/2)*.76;overlay=Image.new('RGBA',(W,H),(0,0,0,round(a*255)));im.alpha_composite(overlay)
 elif t<97.5:
  im=B['post'].copy();person(im,t,'Tamim',x=400,ground=1470,scale=.84,mode='fear',sp='none')
  if t>=93:person(im,t,'Mother',entry=(1000,93),ground=1470,scale=.80,mode='bag',sp='none',reverse=True)
  d=ImageDraw.Draw(im);d.rounded_rectangle((300,1440,355,1510),4,fill=(67,62,55),outline=(180,190,180),width=4);d.ellipse((319,1451,337,1469),outline=(192,202,191),width=2);d.line((328,1469,328,1494),fill=(192,202,191),width=3);d.line((316,1480,340,1480),fill=(192,202,191),width=3);atmosphere(im,t)
  darkness=.88*(1-ease((t-92.5)/1.3));im.alpha_composite(Image.new('RGBA',(W,H),(0,0,0,round(darkness*255))))
 elif t<104.5:
  im=B['post'].copy();person(im,t,'Tamim',x=400,ground=1470,scale=.84,mode='hug' if t>=101 else 'fear',sp='none');person(im,t,'Mother',x=580,ground=1470,scale=.80,mode='hugleft' if t>=101 else 'talkbag',sp='Mother');clock(im,min(t,101),260,300,'৩:০৩');atmosphere(im,t)
 elif t<108.5:
  im=B['day'].copy();person(im,t,'Tenant',entry=(60,104.5),ground=1460,scale=.85,mode='carry',sp='none');atmosphere(im,t);im.alpha_composite(WEEK,(0,75))
 elif t<112:
  im=B['office'].copy();atmosphere(im,t);im.alpha_composite(WEEK,(0,75));d=ImageDraw.Draw(im);d.polygon([(415,1070),(575,1060),(580,1130),(418,1140)],fill=(207,207,180),outline=(65,70,67),width=4);d.line((442,1083,549,1080),fill=(125,135,125),width=3);d.ellipse((620,1058,646,1084),outline=(200,196,164),width=6);d.line((646,1071,685,1071,685,1082),fill=(200,196,164),width=6)
 elif t<118.2:
  im=B['corridor'].copy();person(im,t,'Tenant',entry=(40,112),ground=1450,scale=.72,mode='fear',sp='none');clock(im,t,865,300,'৩:০৩');atmosphere(im,t)
 elif t<124.7:
  im=B['corridor'].copy();person(im,t,'Tenant',x=418,ground=1450,scale=.72,mode='fear',sp='none');clock(im,t,865,300,'৩:০৩');atmosphere(im,t)
 elif t<130:
  im=B['corridor'].copy();clock(im,t,865,300,'৩:০৩');atmosphere(im,t)
  # Closed door and empty corridor remain in view as the landlord's voice returns.
 else:
  im=BLACK.copy();a=ease((t-130.15)/.7);ImageDraw.Draw(im).ellipse((522,712,558,748),fill=(round(215*a),round(39*a),round(45*a),255))
  for panel,y,start in ((ENDQUESTION,770,130.15),(ENDCOMMENT,965,130.75)):
   f=ease((t-start)/.7)*(.96+.04*math.sin(t*1.8));p=panel.copy();p.putalpha(p.getchannel('A').point(lambda a:round(a*f)));im.alpha_composite(p,(0,y))
 if 21<=t<26:
  im=im.crop((155,420,925,1789)).resize((W,H),Image.Resampling.LANCZOS);phone_screen(im,750,100)
 elif 32<=t<37:im=im.crop((220,440,920,1685)).resize((W,H),Image.Resampling.LANCZOS)
 elif 56.5<=t<69.8:im=im.crop((160,450,940,1837)).resize((W,H),Image.Resampling.LANCZOS)
 elif 86.5<=t<90.3:im=im.crop((170,430,900,1728)).resize((W,H),Image.Resampling.LANCZOS)
 elif 101<=t<104.5:im=im.crop((120,400,850,1698)).resize((W,H),Image.Resampling.LANCZOS)
 for a,b,s,r in CUES:
  if a<=t<b:
   p=SUB[(s,r)];im.alpha_composite(p,(0,H-100-p.height));break
 return im.convert('RGB')

def audio():
 n=D*SR;a=np.zeros(n,dtype='float32')
 def add(at,v,amp=1):
  j=round(at*SR);v=v[:n-j];a[j:j+len(v)]+=v*amp
 for name,start,end,st,role in CLIPS:
  v=V[name][int(start*SR):int(end*SR)].copy()
  if role=='Rabbi':
   delay=int(.16*SR);v[delay:]+=.18*v[:-delay].copy()
  add(st,v,.88)
 # Faint tension music stops before Rabbi speaks and never returns.
 tt=np.arange(int(36.8*SR))/SR;env=np.minimum(1,tt/1.2)*np.minimum(1,(36.8-tt)/1.3);a[:len(tt)]+=((np.sin(2*np.pi*55*tt)+.28*np.sin(2*np.pi*65.406*tt))*.0025*env).astype('float32')
 # Synthetic distant bus/crowd ambience is heard with the real phone connection.
 rng=np.random.default_rng(33);q=np.arange(int(18*SR))/SR;crowd=rng.normal(0,1,len(q))*.0012*(.6+.4*np.sin(q*1.3));add(1,crowd)
 for at in (1.8,10.0,14.5,18.4):
  q=np.arange(int(.65*SR))/SR;env=np.minimum(1,q/.12)*np.minimum(1,(.65-q)/.16);horn=(np.sin(2*np.pi*238*q)+.6*np.sin(2*np.pi*313*q))*.014*env;add(at,horn)
 # Heartbeat in the initial close-up.
 for at in np.arange(.3,8,.95):
  for delta,amp in ((0,.08),(.20,.045)):
   q=np.arange(int(.12*SR))/SR;add(at+delta,amp*np.exp(-q*24)*np.sin(2*np.pi*58*q))
 # Flicker buzz, footfalls on stairs, clock, and opening breath effect.
 q=np.arange(int(5.8*SR))/SR;add(26,.002*np.sin(2*np.pi*110*q)*np.maximum(0,np.sin(2*np.pi*.5*q))**9)
 for at in np.arange(52.3,56.3,.6):
  q=np.arange(int(.1*SR))/SR;add(at,.045*np.exp(-q*36)*np.sin(2*np.pi*125*q))
 for at in (57.1,58.0,58.9,59.8,60.7,61.6,62.5,63.4,64.3,65.2,66.1,67.0,67.9,68.8,69.7,70.6,71.5,72.4,73.3,74.2,75.1,76,76.9,77.8,78.7):
  q=np.arange(int(.04*SR))/SR;add(at,.025*np.exp(-q*65)*np.sin(2*np.pi*1000*q))
 q=np.arange(int(.75*SR))/SR;add(82.1,.009*np.sin(2*np.pi*(150*q+45*q*q))*np.sin(np.pi*q/.75)**2)
 q=np.arange(int(2.5*SR))/SR;breath=rng.normal(0,1,len(q))*.012*np.sin(np.pi*q/2.5)**2;add(89,breath)
 for at in (94.6,95.2,95.8,105.1,105.7,106.3,112.25,112.85):
  q=np.arange(int(.1*SR))/SR;add(at,.028*np.exp(-q*36)*np.sin(2*np.pi*135*q))
 # Silence before the opening, and the user's two-second pause before the last sentence.
 a[int(79.95*SR):int(82.05*SR)]=0;a[int(122.7*SR):int(124.7*SR)]=0
 peak=np.max(np.abs(a));
 if peak>.96:a*=.96/peak
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
 print('peak',peak,flush=True)

def main():
 audio();cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(OUT)];proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(D*FPS):
  proc.stdin.write(frame(n/FPS).tobytes())
  if n%(15*FPS)==0:print('rendered',n/FPS,flush=True)
 proc.stdin.close();rc=proc.wait()
 if rc:raise RuntimeError('encoder failed')
 print('finished',OUT,flush=True)
if __name__=='__main__':main()
