"""HQ finale: 1080x1920 compositing, hand-drawn rigs and shaped Bengali type."""
from pathlib import Path
import importlib.util,math,subprocess,wave
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageFilter
from functools import lru_cache
import freetype,uharfbuzz as hb
from hires import Surface,Sprite,Draw,new,SCALE
import imageio_ffmpeg,rig
P=Path(__file__).resolve().parent;ROOT=P.parent;SR=24000;FPS=24;W,H=540,960;FF=imageio_ffmpeg.get_ffmpeg_exe();TEMPO=1.16
# Reuse the approved test's stage and platter illustration, and Part 2 flashbacks.
def module(name,path):
 spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
test=module('finale_approval_test',ROOT/'bal-somaj-part3-test'/'render.py');base=test.base
part2=module('previous_episode',ROOT/'bal-somaj-part2-production'/'render.py')
# The archived flashback renderer expects its own low-resolution legacy rig.
part2.rig=module('previous_episode_rig',ROOT/'bal-somaj-part2-production'/'rig.py')
# The 768x1376 background is enlarged from its original source once, not from a 540x960 render.
HALL=Surface(ImageOps.fit(Image.open(ROOT/'bal-somaj-part1-production'/'wedding-hall.png').convert('RGBA'),(W*SCALE,H*SCALE),Image.Resampling.LANCZOS))

def S(x):return round(x*SR)
def load(name,folder=ROOT/'bal-somaj-part3-production'):
 with wave.open(str(folder/(name+'.wav')),'rb') as w:
  assert (w.getnchannels(),w.getsampwidth(),w.getframerate())==(1,2,SR)
  return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
raw={n:load(n) for n in ['jabbar-early','jabbar-late','sakib','riya','narrator','roni','auntie','masud','tanvir','nantu']}
raw['truffle']=load('sakib-truffle',ROOT/'bal-somaj-part3-test')
def slice_(name,a,b):return raw[name][S(a):S(b)].copy()
def tempo(v,rate=TEMPO):
 if not len(v):return v
 p=subprocess.run([FF,'-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','pipe:0','-af',f'atempo={rate}','-f','f32le','pipe:1'],input=v.astype('<f4').tobytes(),stdout=subprocess.PIPE,check=True)
 return np.frombuffer(p.stdout,dtype='<f4').copy()
def piece(name,a,b,rate=TEMPO):return tempo(slice_(name,a,b),rate)
def paused(name,a,cut,b,rate=TEMPO):
 before=piece(name,a,cut,rate);after=piece(name,cut,b,rate);return np.concatenate((before,np.zeros(S(.5),dtype='float32'),after)),(len(before)/SR,len(before)/SR+.5)

V={
 'j_hook':piece('jabbar-early',0,4.50), 'j_gentle':piece('jabbar-early',4.50,9.52),
 'j_dance':piece('jabbar-early',9.52,13.80),'j_letter':piece('jabbar-early',13.80,18.70),
 'j_group':piece('jabbar-early',18.70,24.44),'j_question':piece('jabbar-late',0,2.75,1.04),
 'j_comfort':piece('jabbar-late',2.75,10.85,1.04),'j_fee':piece('jabbar-late',10.85,16.56,1.04),
 'j_fund':piece('jabbar-late',16.56,19.25,1.04),'j_cane':piece('jabbar-late',19.50,24.35,1.04),
 'j_sting':piece('jabbar-late',24.35,28.20),
 's_truffle':tempo(raw['truffle']), 's_question':piece('sakib',0,2.32),'s_sad':piece('sakib',2.32,6.70,1.04),
 's_school':piece('sakib',6.70,9.72,1.04),'s_thanks':piece('sakib',9.72,16.68,1.04),
 'riya_first':piece('riya',0,4.95),'riya_second':piece('riya',4.95,15.12),
 'n_context':piece('narrator',0,6.85),'n_ending':piece('narrator',6.85,19.92,1.04),
 'a_debt':piece('auntie',0,4.75),'a_change':piece('auntie',4.75,7.12), 'nantu':tempo(raw['nantu']),
}
V['r_hook'],rh=paused('roni',0,1.85,4.0)
V['r_dance'],rd=paused('roni',4.0,5.76,7.52)
V['masud'],ms=paused('masud',0,1.10,2.52)
V['tanvir'],ts=paused('tanvir',0,1.08,2.40)
REST_REL={'r_hook':rh,'r_dance':rd,'masud':ms,'tanvir':ts}

EVENTS=[];t=.80
# The scene marker supplies the visual staging for every audible line.
def event(key,scene,actor,caption,gap=.10):
 global t
 e={'key':key,'start':t,'end':t+len(V[key])/SR,'scene':scene,'actor':actor,'caption':caption};EVENTS.append(e);t=e['end']+gap;return e

def silent(scene,duration):
 global t
 e={'key':scene,'start':t,'end':t+duration,'scene':scene,'actor':None,'caption':None};EVENTS.append(e);t=e['end'];return e

# Hook, truffle, and the jointly planned reveal.
event('j_hook','platter','Jabbar','গরুর গোবর খাবি বলেছিলি না, সাকিব? নে, খা।')
event('r_hook','platter','Roni','মাদারচোদ, স্যার সত্যিই খাওয়াবে!')
BITE=silent('bite',1.2)
event('s_truffle','platter','Sakib','এটা তো চকলেট ট্রাফল!')
event('j_gentle','platter','Jabbar','সবসময় ভয় পাস কেন? বেত ছেড়েছি পনেরো বছর আগে।')
event('riya_first','riya','Riya','সুতো আমি বদলেছিলাম। নান্টুর কাছে বুড়ো লোক বাবা পাঠিয়েছিল।')
event('s_question','riya','Sakib','তুমি... তুমি জানতে?')
event('riya_second','riya','Riya',None)
event('n_context','riya',None,None)
# Three punishments, keeping the original punchlines.
event('j_dance','dance','Jabbar','শাহরুখ হতে চেয়েছিলি না? স্টেজে ওঠ।')
DANCE=silent('dance_break',3.0)
event('r_dance','dance','Roni','খানকির পোলা, সবকিছুই আজ আমার!')
event('j_letter','auntie','Jabbar',None)
event('a_debt','auntie','Auntie','পনেরো বছরের বাকি! একশো আশি টাকা, সুদসহ!')
PAY=silent('pay',.75)
event('a_change','auntie','Auntie','খুচরা নাই। বাকি রাখো।')
event('masud','auntie','Masud','গান্ডু, আবার বাকি!')
event('j_group','group','Jabbar','নাম বদলা। আমার সামনে। ওই নাম আমার মেয়ে পড়েছে।')
TYPE=silent('type',1.4)
event('tanvir','group','Tanvir','বাল, আমার গ্রুপও গেল!')
# Emotional reversal, then one full second of silence immediately after the fund.
CLIMAX=silent('climax',.35)
event('j_question','emotional','Jabbar','এই ছেলেটা কেন কাঁদছিল, সাকিব?')
event('s_sad','emotional','Sakib','আব্বু হাসপাতালে ছিল, স্যার। ওই সপ্তাহেই...')
event('j_comfort','emotional','Jabbar',None)
event('j_fee','emotional','Jabbar','তোর বাবার মৃত্যুর পর এইচএসসি পর্যন্ত তোর ফি কে দিয়েছিল, ভেবেছিস?')
event('s_school','emotional','Sakib','আমি তো ভেবেছিলাম স্কুলের স্কলারশিপ।')
FUND=event('j_fund','emotional','Jabbar','স্কলারশিপের নাম ছিল ঘুঘু ফান্ড।',gap=0)
FUND_PAUSE=silent('fund_pause',1.0)
event('j_cane','ending','Jabbar','এটা যৌতুক। আমার মেয়েকে কষ্ট দিলে এটা তোর পিঠে ভাঙবে।')
event('s_thanks','ending','Sakib','স্যার... না, আব্বু... আপনি আমার সব শোধ করে দিয়েছেন।')
event('n_ending','hug',None,None)
# Bonus sting: no identity is assigned to the shadow.
event('j_sting','sting','Jabbar','আর রনি, তোর বাথরুমের ভিডিওটা আমি বানাইনি।')
event('nantu','sting','Nantu','আমিও না, ভাই।')
SHADOW=silent('shadow',2.6)
END=silent('end',4.0)
D=math.ceil(t*FPS)/FPS
BYKEY={e['key']:e for e in EVENTS}

def current(t):
 for e in EVENTS:
  if e['start']<=t<e['end']:return e
 # Small inter-line gap: hold the immediately preceding scene, with no speech.
 prev=None
 for e in EVENTS:
  if e['end']<=t:prev=e
 return prev

def energy(e,t):
 if not e or e['key'] not in V:return 0.
 k=S(t-e['start']);v=V[e['key']]
 if k<0 or k>=len(v):return 0.
 q=v[max(0,k-480):min(len(v),k+480)];return float(np.sqrt(np.mean(q*q))) if len(q) else 0.

def cap_for(e,t):
 if not e or e['key'] not in V or not e['start']<=t<e['end']:return None
 k=e['key'];u=t-e['start']
 if k=='riya_second':
  if u<(7.45-4.95)/TEMPO:return 'ক্লাস সিক্সে ভিডিও দেখেছিলাম।'
  if u<(11.0-4.95)/TEMPO:return 'তিন বছর আগে বুঝি সেই ছেলেটা তুমি।'
  return 'তখনই ঠিক করি তোমাকে বিয়ে করব আর শোধ নেব।'
 if k=='n_context':return 'আমরা ভেবেছিলাম ফাঁদে পড়েছি।' if u<2.5/TEMPO else 'আসলে আমরা ছিলাম পনেরো বছরের পুরনো একটা পরিবারের প্রজেক্ট।'
 if k=='j_letter':return 'আন্টি, আজ বাকিতে বারোটা সিঙ্গারা দিন।' if u<(16.4-13.8)/TEMPO else 'কাল আর আসেনি, মাসুদ।'
 if k=='j_comfort':return 'তোর বন্ধুরা আমার ছবিতে মালা দিয়ে নেচেছিল শুধু তোকে হাসানোর জন্য।' if u<(7.95-2.75)/1.04 else 'আমি বুঝেছিলাম। তাই হেসেছিলাম।'
 if k=='n_ending':
  if u<(9.8-6.85)/1.04:return 'আমরা ভেবেছিলাম প্রতিশোধ নেওয়া হচ্ছে।'
  if u<(16.3-6.85)/1.04:return 'আসলে একজন পুরনো মাস্টার তাঁর হারিয়ে যাওয়া চার ছাত্রকে একসাথে ফিরিয়ে আনছিলেন।'
  if u<(18.0-6.85)/1.04:return 'বন্ধু হারায় না।'
  return 'শুধু ঠিকানা বদলায়।'
 return e['caption']

def smooth(x):
 x=max(0.,min(1.,x));return x*x*(3-2*x)
def pulse(u,start,hold,end):
 return smooth((u-start)/.32)*(1-smooth((u-hold)/max(.1,end-hold)))

# Purposeful poses with anticipation and recoveries, rather than a looping wave.
# Each pair is a hand shape and a blending weight for the articulated rig.
POSES={
 'j_hook':('point','present'), 'r_hook':('head','open'),
 's_truffle':('present','chest'), 'j_gentle':('open','chest'),
 'riya_first':('present','point'), 's_question':('chest','open'),
 'riya_second':('chest','present'), 'j_dance':('point','present'),
 'r_dance':('head','open'), 'j_letter':('present','point'),
 'a_debt':('point','present'), 'a_change':('open','present'),
 'masud':('head','open'), 'j_group':('point','present'),
 'tanvir':('head','open'), 'j_question':('present','chest'),
 's_sad':('chest','head'), 'j_comfort':('chest','open'),
 'j_fee':('present','chest'), 's_school':('chest','open'),
 'j_fund':('chest','present'), 'j_cane':('present','point'),
 's_thanks':('chest','embrace'), 'j_sting':('present','open'),
 'nantu':('open','chest')}
def performance(name,t,e,active,dance):
 if dance:
  q=2*math.pi*(t-DANCE['start'])/.75
  return ('raised',.58+.38*math.sin(q)),('raised',.58-.38*math.sin(q))
 if active and e['key'] in POSES:
  u=t-e['start'];dur=e['end']-e['start'];a,b=POSES[e['key']]
  # Whole-line anticipation / release plus two distinct changes of intent.
  envelope=smooth(u/.30)*smooth((dur-u)/.35)
  split=.5-.5*math.cos(2*math.pi*max(0,u-.15)/2.6)
  if name=='Riya': # her right hand holds the pendrive; left hand explains
   return ('present',.48*envelope),(a,(.35+.50*split)*envelope)
  return (a,(.32+.58*split)*envelope),(b,(.12+.48*(1-split))*envelope)
 if e and e['scene']=='hug' and name in ('Sakib','Jabbar'):
  return (('embrace',.8),None) if name=='Sakib' else (None,('embrace',.8))
 if e and e['start']<=t<e['end']:
  u=t-e['start']
  if name=='Sakib' and e['key'] in ('j_comfort','j_fee','j_fund'):
   return ('chest',.38*smooth(u/.8)),None
  if name=='Jabbar' and e['key']=='s_thanks':
   return None,('embrace',.42*smooth((u-1)/.8))
  if name=='Masud' and e['key']=='a_change':
   return ('open',.50*smooth(u/.5)),None
 return None,None

def actor(im,name,x,y,scale,t,e=None,emotion='neutral',gesture=False,walk=False,phase=0,bite=0,prop=None,dance=False,facing_left=False,kneel=0,reach=0):
 active=e and e['actor']==name and e['start']<=t<e['end'];vol=energy(e,t) if active else 0
 mouth=0 if vol<.008 else (2 if vol>.05 else 1)
 if dance:phase=(t-DANCE['start'])/.75;walk=True
 elif not walk:phase=t/2.8
 bob=1.4*math.sin(t*2+len(name))+( (6 if dance else 2.5)*math.sin(phase*math.pi*4) if walk else 0)
 blink=(t+len(name)*.29)%3.8<.10
 right,left=performance(name,t,e,active,dance)
 if kneel>.1:right=None  # retain the reach towards Jabbar's feet
 # A small dialogue head nod complements mouth movement without implying phonemes.
 nod=(2.5*min(1,vol*12)*math.sin(t*5) if active else 0)
 lean=2*math.sin(t*1.7+len(name))+nod+(5*math.sin(phase*2*math.pi) if dance else 0)
 fig=rig.draw(name,phase=phase,walking=walk,mouth=mouth,blink=blink,gesture=0,bob=bob,emotion=emotion,head_lean=lean,bite=bite,prop=prop,kneel=kneel,reach=reach,arm_right=right,arm_left=left,dancing=dance)
 if facing_left:fig=ImageOps.mirror(fig)
 fig=fig.resize((round(fig.width*scale),round(fig.height*scale)),Image.Resampling.LANCZOS)
 shadow=new('RGBA',im.size);d=Draw(shadow);fy=y+485*scale;d.ellipse((x+110*scale,fy-2,x+245*scale,fy+9),fill=(5,8,18,70));im.alpha_composite(shadow);im.alpha_composite(Sprite(fig),(round(x),round(y)))

def usb(im,x,y,color=(82,165,255,255)):
 d=Draw(im);d.rounded_rectangle((x,y,x+40,y+16),4,fill=(228,221,207),outline=(21,22,29),width=3);d.rectangle((x+32,y+4,x+47,y+12),fill=(174,179,186));d.line((x+4,y+8,x-10,y+20,x-20,y+16),fill=color,width=4)
@lru_cache(maxsize=512)
def hi_text(s,size=30,color=(255,255,255,255),maxwidth=480):
 size=round(size*SCALE);ft=freetype.Face(str(base.FONT));ft.set_pixel_sizes(0,size)
 font=hb.Font(base.FACE);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font)
 buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf)
 a=Image.new('RGBA',(3200,220));x=16*64;y=150*64
 for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  ft.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER);slot=ft.glyph;b=slot.bitmap
  if b.width and b.rows:
   data=np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width]
   mask=Image.fromarray(data,'L');ink=Image.new('RGBA',mask.size,color);ink.putalpha(mask)
   a.alpha_composite(ink,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 if not a.getbbox():return Sprite(a.crop((0,0,2,2)))
 a=a.crop(a.getbbox());maxw=round(maxwidth*SCALE)
 if a.width>maxw:a=a.resize((maxw,max(1,round(a.height*maxw/a.width))),Image.Resampling.LANCZOS)
 return Sprite(a)

def captions(im,s,e=None):
 if not s:return
 size=33;words=s.split();lines=[];cur=''
 for word in words:
  trial=(cur+' '+word).strip()
  if cur and hi_text(trial,size,maxwidth=1600).width>457:lines.append(cur);cur=word
  else:cur=trial
 if cur:lines.append(cur)
 parts=[hi_text(line,size,maxwidth=457) for line in lines]
 top=815 if len(parts)>1 else 837;height=sum(a.height for a in parts)+8*max(0,len(parts)-1)
 d=Draw(im);d.rounded_rectangle((18,top-13,522,top+height+14),12,fill=(10,9,17,232),outline=(208,168,111,255),width=1.5)
 accent={'Sakib':'#d8be81','Jabbar':'#deded1','Riya':'#ed6774','Roni':'#d278a5','Masud':'#d99479','Tanvir':'#5ec8c0','Auntie':'#d9c683','Nantu':'#aa96e6'}.get(e.get('actor') if e else None,'#e6c98f')
 d.rounded_rectangle((25,top-7,29,top+height+8),2,fill=accent)
 for part in parts:
  a=part.image; thick=a.getchannel('A').filter(ImageFilter.MaxFilter(3));outline=thick.filter(ImageFilter.MaxFilter(7))
  black=Image.new('RGBA',a.size,(0,0,0,255));black.putalpha(outline)
  white=Image.new('RGBA',a.size,(255,255,255,255));white.putalpha(thick)
  x=(W-part.width)/2;im.alpha_composite(Sprite(black),(x,top));im.alpha_composite(Sprite(white),(x,top));top+=part.height+8

def sticker(im,s,x=65,y=168,color=(255,220,165,255),size=27):
 a=hi_text(s,size,color,230);d=Draw(im);d.rounded_rectangle((x-6,y-8,x+a.width+8,y+a.height+7),8,fill=(20,18,27,225),outline=color,width=2);im.alpha_composite(a,(x,y))

def platter_open(im,lift):
 d=Draw(im);d.ellipse((93,568,447,701),fill=(89,67,57),outline=(238,197,133),width=6);d.ellipse((111,582,429,684),fill=(226,204,167),outline=(255,231,186),width=4)
 for x,y in ((180,627),(250,616),(321,631),(217,654),(289,657),(363,650)):
  d.ellipse((x-22,y-20,x+22,y+20),fill=(101,55,33),outline=(47,30,25),width=4);d.ellipse((x-11,y-12,x-4,y-6),fill=(182,126,88))
 yy=-round(185*lift);points=[(270+175*math.cos(a),678-115*math.sin(a)+yy) for a in np.linspace(math.pi,0,50)]
 d.polygon(points,fill=(181,177,165),outline=(244,220,180),width=5);d.line((95,678+yy,445,678+yy),fill=(245,223,183),width=6);d.ellipse((246,550+yy,294,575+yy),fill=(239,220,183),outline=(59,55,55),width=3)
 hand=(282,560+yy);elbow=(410,hand[1]-64);outer=(545,hand[1]-100);d.line((outer,elbow,hand),fill=(18,24,39),width=24,joint='curve');d.line((outer,elbow,hand),fill=(232,231,219),width=17,joint='curve');d.ellipse((hand[0]-12,hand[1]-10,hand[0]+12,hand[1]+10),fill=(229,181,146),outline=(18,24,39),width=3)
 a=hi_text('গোবর স্পেশাল',33,(255,246,218,255));d.rounded_rectangle((150,716,390,770),8,fill=(33,25,27),outline=(219,175,109),width=2);im.alpha_composite(a,((W-a.width)/2,726))

def draw_platter(im,closed=False,dx=0):
 d=Draw(im);d.ellipse((255+dx,575,414+dx,613),fill=(185,161,130),outline=(245,216,166),width=3)
 if closed:
  dome=[(334+dx+75*math.cos(a),593-49*math.sin(a)) for a in np.linspace(math.pi,0,40)];d.polygon(dome,fill=(182,177,166),outline=(242,217,174),width=3);d.line((259+dx,593,409+dx,593),fill=(241,218,181),width=4);d.ellipse((326+dx,535,342+dx,546),fill=(239,220,183))
 else:
  for x in (280,310,340,370):d.ellipse((x+dx-9,584,x+dx+9,601),fill=(100,52,32),outline=(45,29,25),width=2)

def projected(im,t,mode='cry'):
 pic=part2.school_video(t,mode).crop((25,232,515,600)).resize((210,152),Image.Resampling.LANCZOS);im.alpha_composite(pic,(178,219))

def frame(t):
 if t<.8:
  im=HALL.copy();im.alpha_composite(new('RGBA',(W,H),(10,7,16,105)));platter_open(im,test.ease(t/.7));return im.convert('RGB')
 e=current(t);sc=e['scene'] if e else 'platter';u=(t-e['start']) if e else 0
 if sc=='end':
  im=new('RGBA',(W,H),(20,14,25,255));d=Draw(im);d.line((55,310,485,310),fill=(191,138,68),width=3);d.line((55,615,485,615),fill=(191,138,68),width=3)
  for words,y,c in [('সিজন ২ — শীঘ্রই',390,(255,105,95,255)),('বন্ধু হারায় না।',490,(250,227,191,255)),('কমেন্টে বলুন!',680,(255,255,255,255))]:
   a=hi_text(words,39,c);im.alpha_composite(a,((W-a.width)//2,y))
  return im.convert('RGB')
 if sc=='shadow':
  im=new('RGBA',(W,H),(10,13,20,255));d=Draw(im);d.rectangle((150,120,390,750),fill=(28,33,44),outline=(174,150,111),width=6);d.rectangle((170,140,370,730),fill=(14,18,27))
  actor(im,'Shadow',170,340,.62,t,emotion='neutral');d=Draw(im);p=test.ease((u-.8)/.9);px=323-15*p;py=530+26*p;d.line((313,538,px+9,py+10),fill=(54,61,74),width=8);d.rounded_rectangle((px,py,px+19,py+37),4,fill=(104,143,159),outline=(209,213,197),width=2)
  sticker(im,'কে ছিল ছায়ায়?',133,185,(255,220,165,255),29);return im.convert('RGB')
 im=HALL.copy()
 if sc in ('platter','bite'):
  visual=t
  # Keep the exact half-second freeze after the bite, before the next spoken line.
  if sc=='bite' and t>=BITE['end']-.5:visual=BITE['end']-.5
  bite=test.ease((visual-BITE['start'])/.55) if sc=='bite' else 0
  actor(im,'Jabbar',240,300,.78,visual,e,emotion='smile',gesture=True)
  arriving=e and e['key']=='j_hook' and u<1.59
  waiter_x=480-min(max(0,u),1.59)*87 if e and e['key']=='j_hook' else 342
  actor(im,'Waiter',waiter_x,405,.58,visual,e,walk=arriving,phase=max(0,u)/1.2,facing_left=arriving)
  actor(im,'Sakib',30,305,.78,visual,e,emotion='panic' if sc=='bite' else ('smile' if e and e['key']=='s_truffle' else 'neutral'),bite=bite,prop='truffle' if bite>.05 else None)
  if e and e['actor']=='Roni':actor(im,'Roni',370,485,.44,t,e,emotion='panic',gesture=True)
  draw_platter(im,dx=round(waiter_x-342))
 elif sc=='riya':
  if not e or e['actor']!='Sakib':actor(im,'Riya',55,300,.84,t,e,emotion='smile',gesture=True,prop='usb')
  if not e or e['actor']!='Riya':actor(im,'Sakib',245,305,.84,t,e,emotion='panic')
  if not e or e['actor']!='Sakib':sticker(im,'নীল সুতা',55,185,(152,202,255,255),27)
 elif sc in ('dance','dance_break'):
  projected(im,t,'dance');actor(im,'Jabbar',350,380,.60,t,e,emotion='smile',gesture=True,prop='mic')
  dancing=(sc=='dance_break' or (e and e['key']=='r_dance'))
  actor(im,'Roni',75,305,.84,t,e,emotion='panic' if e and e['key']=='r_dance' else 'smile',gesture=True,dance=dancing)
  if dancing:
   d=Draw(im);d.text((70,180),'♪   ♫',font=ImageFont.truetype(base.DEJ,38),fill=(252,216,148))
   if t>=DANCE['start']+1.75:d.line((234,570,242,578,235,587,244,594),fill=(242,213,179),width=4)
 elif sc in ('auntie','pay'):
  auntie_close=e and (e['key'] in ('a_debt','a_change') or (e['key']=='masud' and u<.55))
  masud_close=e and e['key']=='masud' and u>=.55
  if not auntie_close:actor(im,'Masud',25,305,.80,t,e,emotion='panic',gesture=True,prop='note' if sc=='pay' else None,reach=.32 if sc=='pay' else 0)
  if not masud_close:actor(im,'Auntie',270,305,.80,t,e,emotion='smile',gesture=True)
  if e and e['key']=='j_letter':sticker(im,'১২টা সিঙ্গারা — বাকি',65,185,(255,227,177,255),26)
  if e and e['key']=='a_change':sticker(im,'খুচরা নাই!',175,190,(255,228,179,255),29)
 elif sc in ('group','type'):
  actor(im,'Tanvir',5,325,.74,t,e,emotion='panic',gesture=True);actor(im,'Jabbar',270,315,.76,t,e,emotion='stern',gesture=True)
  d=Draw(im);d.rounded_rectangle((173,195,369,492),15,fill=(25,29,39),outline=(217,194,156),width=4);d.rectangle((185,222,357,470),fill=(220,226,224))
  for words,y in [('ফেসবুক গ্রুপ',245),('স্যার সমাজ ২০০৯' if t>=TYPE['start']+.6 else 'বাল সমাজ ২০০৯',295),('অ্যাডমিন: জব্বার স্যার' if t>=TYPE['end'] else 'গ্রুপের নাম বদলাও',365)]:
   a=hi_text(words,23,(24,31,40,255),160);im.alpha_composite(a,(271-a.width//2,y))
 elif sc in ('climax','emotional','fund_pause'):
  projected(im,0.0,'cry')
  close_s=e and e['key']=='s_sad';close_j=e and (e['key'] in ('j_comfort','j_fee','j_fund') or sc=='fund_pause')
  if not close_s:actor(im,'Jabbar',260,300,.85,t,e,emotion='concern',gesture=True,prop='mic')
  if not close_j:actor(im,'Sakib',35,320,.77,t,e,emotion='concern')
  if e and e['key'] in ('s_sad','s_school'):
   d=Draw(im);d.ellipse((191,390,198,405),fill=(124,210,255))
 elif sc in ('ending','hug'):
  if sc=='hug':projected(im,t,'roast')
  actor(im,'Jabbar',245,315,.78,t,e,emotion='smile',gesture=True,prop='cane' if sc=='ending' and e and e['key']=='j_cane' else None)
  k=test.ease((u-.5)/.8) if e and e['key']=='s_thanks' else (1-test.ease(u/.8) if sc=='hug' else 0)
  actor(im,'Sakib',110+40*k+(55*smooth(u/.9) if sc=='hug' else 0),315,.78,t,e,emotion='smile',gesture=True,kneel=k,reach=k)
  if sc=='ending':
   d=Draw(im);d.ellipse((389,412,395,423),fill=(123,204,251));d.ellipse((254+40*k,412+55*k,260+40*k,423+55*k),fill=(123,204,251))
  if sc=='hug':
   actor(im,'Tanvir',20,425,.53,t,e,emotion='smile',gesture=True);actor(im,'Masud',308,425,.53,t,e,emotion='smile',gesture=True);actor(im,'Roni',395,445,.48,t,e,emotion='smile',gesture=True)
 elif sc=='sting':
  actor(im,'Jabbar',55,330,.68,t,e,emotion='smile',gesture=True);actor(im,'Nantu',260,330,.68,t,e,emotion='panic',gesture=True)
  actor(im,'Tanvir',125,485,.42,t,e,emotion='concern');actor(im,'Roni',330,485,.42,t,e,emotion='panic')
  d=Draw(im);d.line((25,160,70,160,70,165),fill=(244,230,203),width=3);d.line((470,160,515,160,515,205),fill=(244,230,203),width=3)
 # Alternating reaction and dialogue shots; character motion continues inside the cuts.
 if e:
  key=e['key'];box=None
  if key in ('riya_first','riya_second'):box=(0,100,390,794)
  elif key=='s_question':box=(150,100,540,794)
  elif key in ('a_debt','a_change') or (key=='masud' and u<.55):box=(150,100,540,794)
  elif key=='masud':box=(0,100,390,794)
  elif key=='s_sad':box=(0,100,390,794)
  elif key in ('j_comfort','j_fee','j_fund') or sc=='fund_pause':box=(150,100,540,794)
  if box:
   # A restrained, eased push-in on longer dialogue shots; subtitles remain screen-locked.
   progress=smooth((t-e['start'])/max(.8,e['end']-e['start']))
   left,top,right,bottom=box;cx=(left+right)/2;cy=(top+bottom)/2
   zoom=1+.025*progress;hw=(right-left)/(2*zoom);hh=(bottom-top)/(2*zoom)
   im=im.crop((cx-hw,cy-hh,cx+hw,cy+hh)).resize((W,H),Image.Resampling.LANCZOS)
 captions(im,cap_for(e,t),e)
 return im.convert('RGB')

def audio():
 n=S(D);a=np.zeros(n,dtype='float32')
 for e in EVENTS:
  if e['key'] in V:
   j=S(e['start']);v=V[e['key']];a[j:j+len(v)]+=v*.86
 tt=np.arange(n)/SR;rng=np.random.default_rng(2009)
 # Quiet original suspense theme; entirely absent during the emotional reveal.
 gate=((tt>=.8)&(tt<CLIMAX['start'])).astype('float32');env=np.minimum(1,tt/.5)*np.minimum(1,np.maximum(0,(CLIMAX['start']-tt)/.5))
 a+=(.003*gate*env*np.sin(2*np.pi*146.83*tt)).astype('float32')
 def add(at,v):
  j=S(at);end=min(n,j+len(v));a[j:end]+=np.asarray(v[:end-j],dtype='float32')
 # Original, non-derivative dance rhythm. Tear/rip lands between beats.
 beat=.5
 for k in range(6):
  at=DANCE['start']+k*beat;z=np.arange(S(.11))/SR;add(at,.08*np.exp(-z*32)*np.sin(2*np.pi*(95*z-25*z*z)))
  z=np.arange(S(.08))/SR;add(at+beat/2,.018*rng.normal(size=len(z))*np.exp(-z*50))
 z=np.arange(S(.24))/SR;add(DANCE['start']+1.75,.07*rng.normal(size=len(z))*np.exp(-z*15)*np.sin(2*np.pi*930*z))
 for at in np.arange(DANCE['start']+.15,DANCE['end'],.21):
  z=np.arange(S(.05))/SR;add(at,.014*rng.normal(size=len(z))*np.exp(-z*48))
 # After the exact fund pause, a soft laugh-like breath precedes the gentle theme.
 z=np.arange(S(.75))/SR;env=np.maximum(0,np.sin(2*np.pi*4*z))**3*np.exp(-z*2);laugh=(np.sin(2*np.pi*165*z)+.3*np.sin(2*np.pi*330*z))*.009*env;add(FUND_PAUSE['end']+.05,laugh)
 z=np.arange(S(.32))/SR;whimper=.010*np.sin(2*np.pi*(510*z+55*z*z))*np.sin(np.pi*z/.32)**2;add(BITE['start']+.05,whimper)
 gent=(tt>=FUND_PAUSE['end']+.05)&(tt<SHADOW['start']);a+=(.003*gent*np.sin(2*np.pi*196*tt)).astype('float32')
 # Unscored lid lift and bite hold; all profanity rests are explicit zeros.
 rests=[(0,.8),(BITE['end']-.5,BITE['end']),(FUND_PAUSE['start'],FUND_PAUSE['end'])]
 for key,(lo,hi) in REST_REL.items():
  start=BYKEY[key]['start'];rests.append((start+lo,start+hi))
 for lo,hi in rests:a[S(lo):S(hi)]=0
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
 return rests

def main():
 rests=audio();out=ROOT/'bal-somaj-2009-part3-finale-hq-raw-1080x1920.mp4';cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*SCALE}x{H*SCALE}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-af','volume=1dB','-movflags','+faststart','-t',str(D),str(out)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(round(D*FPS)):
  p.stdin.write(frame(i/FPS).tobytes())
  if i%240==0:print('Rendered',i/FPS,'/',round(D,2),flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,'duration',D,'rests',rests,flush=True)
if __name__=='__main__':main()
