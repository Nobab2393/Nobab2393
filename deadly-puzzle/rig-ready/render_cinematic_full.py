from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import math, subprocess, wave
import numpy as np, imageio_ffmpeg

D=Path(__file__).resolve().parent; REPO=D.parents[1]
W,H,FPS=1080,1920,24; TOTAL=45.0; GAP=.20
FF=imageio_ffmpeg.get_ffmpeg_exe()
FONT=ImageFont.truetype(str(REPO/'deadly-puzzle/font/HindSiliguri-Regular.ttf'),44)
HEAD=ImageFont.truetype(str(REPO/'deadly-puzzle/font/HindSiliguri-Regular.ttf'),42)
TITLE=ImageFont.truetype(str(REPO/'deadly-puzzle/font/HindSiliguri-Regular.ttf'),39)
WARN=ImageFont.truetype(str(REPO/'deadly-puzzle/font/HindSiliguri-Regular.ttf'),32)
EN=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',34)
BOLD=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',62)
OUT=D/'the-deadly-puzzle-cinematic-stickman-part1.mp4'
SILENT=D/'dhaka-full-silent.mp4'; AUDIO=D/'dhaka-full-mix.wav'
BG_PATH=D/'dhaka-puzzle-room-bg.png'
VO=[D/f'vo-final-0{i}-{n}.wav' for i,n in enumerate(['hook','setup','puzzle','twist','cta'],1)]
SUBS=[
 ['এই বন্ধ ঘরে ঢোকার পর,','গত একশ বছরে কেউই','জীবিত ফিরে আসেনি!','আরিফের হাতে সময় মাত্র','ষাট সেকেন্ড!'],
 ['সামনে রাখা একটি চিরকুটে লেখা—','“একটি ভুল বোতাম তোমাকে','মুহূর্তেই ছাই করে দেবে;','আর সঠিক বোতামটি খুলে দেবে','মুক্তির দরজা!”'],
 ['ঘরটিতে ধীরে ধীরে','বিষাক্ত গ্যাস ছড়িয়ে পড়ছে।','লাল বোতামে আগুন, নীল বোতামে পানি,','আর কালো বোতামে ভাঙা আয়নার চিহ্ন!'],
 ['আরিফ নীল বোতামটি চাপতে যাচ্ছিল।','ঠিক তখনই মেঝের রক্তের দাগে','সে দেখতে পেল এক ভয়ংকর সত্য—','“ধাঁধাটির উত্তরটাই মিথ্যা!”'],
 ['আরিফ কি বোতামটি চাপতে পেরেছিল?','নাকি সেও মারা গেছে?','জানতে ‘পার্ট ২’ লিখে মন্তব্য করুন,','আর চ্যানেলটি সাবস্ক্রাইব করুন!']]
HIGHLIGHT=['ষাট সেকেন্ড','ভুল বোতাম','বিষাক্ত গ্যাস','মিথ্যা','পার্ট ২']

# Narration is kept verbatim from the supplied Bangla VO; modest tempo lift supports urgent thriller delivery.
processed=[]; voice_durs=[]
for i,p in enumerate(VO):
 q=D/f'final-fast-{i+1}.wav'
 subprocess.run([FF,'-y','-loglevel','error','-i',str(p),'-filter:a','atempo=1.15','-ac','1','-ar','24000',str(q)],check=True)
 with wave.open(str(q),'rb') as f:voice_durs.append(f.getnframes()/f.getframerate())
 processed.append(q)
starts=[];cursor=0.0
for dur in voice_durs: starts.append(cursor);cursor+=dur+GAP
scene_durations=[min(voice_durs[i]+GAP,TOTAL-starts[i]) for i in range(4)]+[TOTAL-starts[4]]

# Compose timed dialogue plus tension score and action cues.
sr=24000;count=int(sr*TOTAL);mix=np.zeros(count,dtype=np.float32)
for path,start in zip(processed,starts):
 with wave.open(str(path),'rb') as f: raw=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(np.float32)/32768
 i=int(start*sr);n=min(len(raw),count-i)
 if n>0:mix[i:i+n]+=raw[:n]*.92
t=np.arange(count,dtype=np.float32)/sr;rng=np.random.default_rng(33)
# restrained low drone
mix+=.022*np.sin(2*np.pi*46*t)+.012*np.sin(2*np.pi*(58+2*np.sin(t*.18))*t)
def hit(at,dur,freq,amp,shape='sine'):
 i=max(0,int(at*sr));n=min(int(dur*sr),count-i)
 if n<=0:return
 x=np.arange(n,dtype=np.float32)/sr
 if shape=='noise': z=rng.normal(0,1,n).astype(np.float32)
 else:z=np.sin(2*np.pi*freq*x)
 mix[i:i+n]+=amp*z*np.exp(-x/max(.001,dur*.33))
# ticking, heartbeat, heavy door slam
for sec in np.arange(.25,TOTAL,.62):hit(float(sec),.055,1300,.045)
for sec in np.arange(.3,6.0,.78):hit(float(sec),.25,48,.22)
hit(5.42,.65,44,.52);hit(5.43,.55,88,.25)
# alarm during setup
for sec in np.arange(starts[1]+.25,starts[2],.85):hit(float(sec),.09,1700,.045)
# gas hiss and gentle button LED chirps during puzzle
for sec in np.arange(starts[2]+.35,starts[3],1.0):hit(float(sec),.08,1450,.035)
si=int((starts[2]+.5)*sr);ei=int(starts[3]*sr)
if ei>si:
 hiss=np.concatenate([[0],np.diff(rng.normal(0,1,ei-si).astype(np.float32))]);mix[si:ei]+=hiss*np.linspace(.012,.045,ei-si,dtype=np.float32)
# music-drop impact, glitch crackle and final beep
hit(starts[3]+voice_durs[3]*.67,.6,72,.32)
for sec in (TOTAL-.66,TOTAL-.54,TOTAL-.42):hit(sec,.07,0,.12,'noise')
hit(TOTAL-.7,.28,880,.2)
mix=np.tanh(mix*1.15)*.84
st=np.stack([mix,mix],axis=1)
with wave.open(str(AUDIO),'wb') as f:
 f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((st*32767).astype('<i2').tobytes())

# One hand-painted Dhaka puzzle-room plate; all visible room functions are animated below.
BG=Image.open(BG_PATH).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
BLUE=(23,112,255,255); BLUE_D=(8,47,113,255); BLUE_H=(126,205,255,255)
INK=(5,10,17,255); SKIN=(177,111,77,255); PANTS=(39,46,58,255)
def centered(d,text,y,font=FONT,fill='white',maxw=970):
 f=font
 while d.textlength(text,font=f)>maxw and f.size>27:f=ImageFont.truetype(f.path,f.size-2)
 d.text((W/2,y),text,font=f,fill=fill,anchor='mm',stroke_width=3,stroke_fill=(0,0,0,240))
def draw_sub(d,scene,local,duration):
 lines=SUBS[scene]; weights=[max(1,len(s.replace(' ',''))) for s in lines];total=sum(weights);edge=0;line=lines[-1]
 for s,w in zip(lines,weights):
  edge+=duration*w/total
  if local<=edge:line=s;break
 d.rounded_rectangle((48,1670,1032,1847),radius=25,fill=(0,4,13,226),outline=(65,175,211,190),width=3)
 key=HIGHLIGHT[scene]
 if key in line:
  a,b=line.split(key,1);wa=d.textlength(a,font=FONT);wk=d.textlength(key,font=FONT);wb=d.textlength(b,font=FONT);x=(W-wa-wk-wb)/2;y=1757
  d.text((x,y),a,font=FONT,fill='white',anchor='lm',stroke_width=3,stroke_fill=(0,0,0,255));x+=wa
  d.text((x,y),key,font=FONT,fill=(255,210,58,255),anchor='lm',stroke_width=3,stroke_fill=(0,0,0,255));x+=wk
  d.text((x,y),b,font=FONT,fill='white',anchor='lm',stroke_width=3,stroke_fill=(0,0,0,255))
 else:centered(d,line,1757,FONT)

ARIF_ART=Image.open(D/'arif-fullbody-cutout.png').convert('RGBA')

def draw_actor(scene,local,progress,gt):
 # Use the consistent illustrated Arif character sheet as the hero asset rather than
 # the rejected geometric stick-puppet. Gentle bob and turns keep the still artwork alive.
 centers=[540,330,390,790,430]
 cx=centers[scene]
 bob=3*math.sin(gt*2.1)
 target_h=900 if scene==3 else (980 if scene==4 else 1080)
 art=ARIF_ART.resize((round(ARIF_ART.width*target_h/ARIF_ART.height),target_h),Image.Resampling.LANCZOS)
 if scene in (1,2,4): art=art.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
 if scene==3:
  target_x,top=825,655
 elif scene==2:
  target_x,top=cx,500+bob
 else:
  target_x,top=cx,430+bob
 return art,(int(target_x-art.width/2),int(top)),target_x
 layer=Image.new('RGBA',(700,1320),(0,0,0,0));d=ImageDraw.Draw(layer,'RGBA')
 breath=3.2*math.sin(gt*2.0);shiver=2.1*math.sin(gt*27) if scene in (0,2,3,4) else 0; sway=2*math.sin(gt*1.2)
 if scene==0:cx=540;top=420;scale=.82;pose='fear';look='front'
 elif scene==1:cx=330;top=500;scale=.78;pose='point';look='right'
 elif scene==2:cx=255+34*min(1,progress*1.8);top=470;scale=.78;pose='reach';look='right'
 elif scene==3:cx=800;top=640;scale=.56;pose='floor';look='down'
 else:cx=430;top=430;scale=.80;pose='cliff';look='right'
 bx=350+sway;dy=breath
 walk=math.sin(local*7)*18 if scene==2 and progress<.28 else 0
 # trouser legs swing from hips; the brief two-step approach plants the feet.
 for s in (-1,1):
  stride=walk if s==1 else -walk;hip=(bx+s*48,708+dy);knee=(bx+s*(52+stride*.32),920+stride*.2);foot=(bx+s*58+stride,1164)
  d.line((hip,knee,foot),fill=INK,width=47,joint='curve');d.line((hip,knee,foot),fill=PANTS,width=31,joint='curve')
  for x,y in (hip,knee,foot):d.ellipse((x-13,y-13,x+13,y+13),fill=BLUE_H,outline=INK,width=4)
  d.polygon([(foot[0]-42,foot[1]-4),(foot[0]+29,foot[1]-4),(foot[0]+50,foot[1]+19),(foot[0]-51,foot[1]+19)],fill=(247,247,242,255),outline=INK)
  d.line((foot[0]-42,foot[1]+12,foot[0]+44,foot[1]+12),fill=(141,148,154,255),width=4)
 # blue hoodie torso, hood shape, drawstrings and front pocket
 d.ellipse((bx-71,287+dy,bx+71,421+dy),fill=(7,37,80,255),outline=INK,width=5)
 d.polygon([(bx-67,326+dy),(bx+67,326+dy),(bx+94,720+dy),(bx-94,720+dy)],fill=INK,outline=BLUE_H)
 d.polygon([(bx-59,334+dy),(bx-3,348+dy),(bx-17,709+dy),(bx-86,709+dy)],fill=BLUE)
 d.polygon([(bx+4,348+dy),(bx+58,334+dy),(bx+86,709+dy),(bx+16,709+dy)],fill=BLUE_D)
 d.line((bx,346+dy,bx,704+dy),fill=(4,21,43,255),width=7)
 d.line((bx-19,355+dy,bx-13,429+dy),fill=(188,220,255,255),width=4);d.line((bx+19,355+dy,bx+13,429+dy),fill=(188,220,255,255),width=4)
 d.rounded_rectangle((bx-42,555+dy,bx+42,645+dy),radius=18,fill=(9,54,118,255),outline=(5,21,45,255),width=4)
 # explicit waist pivot / belt line
 d.line((bx-83,709+dy,bx+83,709+dy),fill=INK,width=8);d.ellipse((bx-11,698+dy,bx+11,720+dy),fill=BLUE_H,outline=INK,width=4)
 # arms rotate at shoulders, elbows and wrists; actions follow the story beats
 for s in (-1,1):
  sh=(bx+s*62,355+dy)
  if pose=='fear':
   u=max(0,min(1,(local-1.05)/.65));u=u*u*(3-2*u)
   el=(bx+s*(135-15*u),486-35*u+shiver);wr=(bx+s*(158-60*u),620-138*u+shiver)
  elif pose=='point':
   el=(bx+132,485);wr=(bx+206,520+8*math.sin(local*1.4)) if s==1 else (bx-132,660)
  elif pose=='reach':
   u=max(0,min(1,(progress-.30)/.60));u=u*u*(3-2*u)
   el=(bx+132+18*u,480+120*u) if s==1 else (bx-110,500)
   wr=(bx+165+90*u,600+410*u+shiver) if s==1 else (bx-125,640)
  elif pose=='floor':
   el=(bx+135,500);wr=(bx+143,780+95*progress) if s==1 else (bx-145,730)
  else:
   u=max(0,min(1,(progress-.18)/.60));u=u*u*(3-2*u)
   el=(bx+148+35*u,475+155*u) if s==1 else (bx-115,505)
   wr=(bx+190+165*u,610+480*u+shiver) if s==1 else (bx-130,660)
  d.line((sh,el),fill=INK,width=39);d.line((sh,el),fill=BLUE_D,width=27)
  d.line((el,wr),fill=INK,width=33);d.line((el,wr),fill=BLUE,width=21)
  for x,y in (sh,el,wr):d.ellipse((x-12,y-12,x+12,y+12),fill=BLUE_H,outline=INK,width=4)
  d.ellipse((wr[0]-18,wr[1]-17,wr[0]+20,wr[1]+19),fill=SKIN,outline=INK,width=3)
  if pose in ('point','reach','cliff') and s==1:d.line((wr[0]+8,wr[1]-5,wr[0]+31,wr[1]-11),fill=SKIN,width=7)
 # neck and visible neck pivot
 heady=190+dy-(12 if pose=='floor' else 0);d.rectangle((bx-23,278+dy,bx+23,348+dy),fill=SKIN)
 d.ellipse((bx-12,333+dy,bx+12,357+dy),fill=BLUE_H,outline=INK,width=4)
 d.ellipse((bx-82,heady-100,bx+82,heady+104),fill=SKIN,outline=INK,width=7)
 d.ellipse((bx-94,heady-13,bx-71,heady+27),fill=SKIN,outline=INK,width=4);d.ellipse((bx+71,heady-13,bx+94,heady+27),fill=SKIN,outline=INK,width=4)
 # hair remains the same silhouette in every scene
 d.pieslice((bx-92,heady-137,bx+92,heady+12),178,360,fill=(7,9,15,255),outline=INK,width=4)
 d.polygon([(bx-88,heady-58),(bx-79,heady-119),(bx-48,heady-146),(bx-18,heady-123),(bx+5,heady-151),(bx+34,heady-120),(bx+69,heady-132),(bx+88,heady-67),(bx+57,heady-89),(bx+32,heady-66),(bx+8,heady-98),(bx-16,heady-71),(bx-42,heady-96),(bx-66,heady-54)],fill=(7,9,15,255))
 blink=(gt%3.15)<(2/FPS) or (scene==3 and .33<progress<.37); off=10 if look=='right' else (-8 if look=='down' else 0)
 for ex in (bx-31,bx+31):
  ey=heady-14
  if blink:d.line((ex-15,ey,ex+15,ey),fill=INK,width=6)
  else:
   ew=18 if pose in ('fear','reach','cliff') else 15
   d.ellipse((ex-ew,ey-15,ex+ew,ey+15),fill=(255,246,230,255),outline=INK,width=3)
   d.ellipse((ex-4+off,ey-8,ex+5+off,ey+9),fill=(12,13,18,255))
  d.line((ex-17,ey-27,ex+13,ey-32),fill=INK,width=6)
 # nose dot and emotion/mouth animation; mouth poses are approximate to the narration cadence
 d.ellipse((bx-3,heady+13,bx+3,heady+19),fill=(92,52,41,255))
 speaking=(local<voice_durs[scene] and int(local*7)%3!=0)
 if pose=='fear' and local>1.0:d.ellipse((bx-12,heady+47,bx+12,heady+80),fill=(51,17,20,255))
 elif pose=='floor':d.line((bx-12,heady+58,bx+10,heady+55),fill=(68,30,28,255),width=4)
 elif speaking:
  shape=int(local*8)%4
  if shape==0:d.ellipse((bx-10,heady+48,bx+10,heady+66),fill=(52,17,20,255))
  elif shape==1:d.ellipse((bx-15,heady+45,bx+15,heady+72),fill=(52,17,20,255))
  elif shape==2:d.ellipse((bx-19,heady+45,bx+19,heady+75),fill=(52,17,20,255))
  else:d.line((bx-14,heady+59,bx+14,heady+59),fill=(64,27,25,255),width=5)
 else:d.line((bx-14,heady+59,bx+14,heady+59),fill=(64,27,25,255),width=4)
 actor=layer.resize((int(layer.width*scale),int(layer.height*scale)),Image.Resampling.LANCZOS)
 return actor,(int(cx-actor.width/2),int(top)),cx

def scene_background(t,scene,progress):
 # Background camera/parallax drift is subtle; each object layer then moves at its own rate.
 zoom=1+.008*scene+.018*progress
 nw=int(W*zoom);nh=int(H*zoom);px=int((nw-W)/2 + 5*math.sin(t*.17));py=int((nh-H)/2 + 4*math.sin(t*.13))
 # Build moving practicals and room props on the painted plate BEFORE the camera crop so they stay registered.
 plate=BG.convert('RGBA')
 base=Image.new('RGBA',(W,H),(2,8,18,44));plate=Image.alpha_composite(plate,base)
 env=Image.new('RGBA',(W,H),(0,0,0,0));e=ImageDraw.Draw(env,'RGBA')
 # rotating ceiling fan at the painted hub
 fx,fy=526,206;ang=t*6.1
 for k in range(3):
  a=ang+k*2*math.pi/3;ux,uy=math.cos(a),math.sin(a);vx,vy=-uy,ux
  e.polygon([(fx+ux*20+vx*10,fy+uy*20+vy*10),(fx+ux*86+vx*25,fy+uy*86+vy*25),(fx+ux*164+vx*15,fy+uy*164+vy*15),(fx+ux*164-vx*15,fy+uy*164-vy*15),(fx+ux*86-vx*25,fy+uy*86-vy*25),(fx+ux*20-vx*10,fy+uy*20-vy*10)],fill=(42,40,38,155),outline=(144,151,158,150))
 e.ellipse((fx-23,fy-23,fx+23,fy+23),fill=(34,32,30,230),outline=(170,174,174,180),width=3)
 # rain on the window, drifting moon glow, and curtain sway
 for k in range(55):
  x=20+(k*79+int(t*125))%390;y=356+(k*113+int(t*280))%520
  e.line((x,y,x-3,y+27+(k%4)*3),fill=(162,215,241,120),width=2)
 for k in range(10):
  x=28+k*15+int(7*math.sin(t*2.1+k*.35));e.line((x,400,x+2*math.sin(t*2.1+k),905),fill=(130,149,161,72),width=3)
 # obscure the painted moon then redraw a slightly drifting moon disk and halo
 e.ellipse((167,551,229,613),fill=(3,12,23,230));mx=198+8*math.sin(t*.42);my=582+4*math.sin(t*.31)
 e.ellipse((mx-26,my-26,mx+26,my+26),fill=(91,177,220,45));e.ellipse((mx-15,my-15,mx+15,my+15),fill=(224,241,245,210))
 # rotating clock hands
 cx,cy=986,425;e.line((cx,cy,cx+30*math.cos(t*.08),cy+30*math.sin(t*.08)),fill=(228,216,186,235),width=5)
 e.line((cx,cy,cx+42*math.cos(t*.012),cy+42*math.sin(t*.012)),fill=(212,199,169,225),width=3)
 # load-shedding warm lamp flicker, small switch indicator and glowing phone
 flick=.45+.55*(.5+.5*math.sin(t*17)+.15*math.sin(t*31));e.ellipse((12,990,188,1210),fill=(255,169,62,int(20+35*flick)))
 e.rounded_rectangle((174,985,226,1068),radius=8,fill=(2,8,16,238),outline=(90,142,170,220),width=3)
 e.rectangle((181,994,219,1054),fill=(25,163,221,int(150+80*(.5+.5*math.sin(t*9)))))
 e.rounded_rectangle((1014,610,1052,680),radius=7,fill=(20,24,29,235),outline=(116,130,139,180),width=2)
 e.ellipse((1024,626,1042,644),fill=(255,182,66,int(55+200*(.5+.5*math.sin(t*12)))))
 # television static/noise and door opening gap
 e.rectangle((4,1144,120,1265),fill=(4,7,11,225))
 for k in range(105):
  x=7+(k*29+int(t*97))%108;y=1147+(k*47+int(t*143))%114;v=95+(k*17+int(t*79))%155
  e.point((x,y),fill=(v,v,v,218))
 gap=int(2+22*(.5+.5*math.sin(t*1.25)));e.polygon([(958,514),(958+gap,530),(958+gap,1008),(958,1020)],fill=(1,3,7,175))
 # gas wisps and water drip/ripple
 if scene==2:
  for k in range(6):
   x=300+k*102+int(15*math.sin(t*.9+k));y=1090-int((t*34+k*181)%560)
   e.ellipse((x,y,x+108,y+29),fill=(95,202,181,24))
 drip_y=1120+int((t*215)%480);e.ellipse((850,drip_y,857,drip_y+17),fill=(116,206,228,195))
 r=5+int((t*13)%31);e.ellipse((819-r,1578-r//3,819+r,1578+r//3),outline=(108,186,211,130),width=2)
 plate=Image.alpha_composite(plate,env)
 if zoom!=1:
  plate=plate.resize((nw,nh),Image.Resampling.BICUBIC).crop((px,py,px+W,py+H))
 # Foreground rain beads move at a different parallax speed than the window plane.
 rain=Image.new('RGBA',(W,H),(0,0,0,0));rd=ImageDraw.Draw(rain,'RGBA')
 for k in range(13):
  x=(24+k*91+int(t*43))%W;y=(390+k*173+int(t*105))%1000
  rd.line((x,y,x-2,y+18),fill=(183,224,240,70),width=1)
 return Image.alpha_composite(plate,rain)

# Encode sequential character + environment frames.
cmd=[FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p',str(SILENT)]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
N=round(TOTAL*FPS)
for fi in range(N):
 t=fi/FPS;scene=max(i for i,s in enumerate(starts) if t>=s);local=t-starts[scene];dur=scene_durations[scene];prog=max(0,min(1,local/max(.01,dur)))
 frame=scene_background(t,scene,prog)
 actor,xy,actor_x=draw_actor(scene,local,prog,t)
 # floor shadow follows Arif's small movement and breath
 sh=Image.new('RGBA',(W,H),(0,0,0,0));sd=ImageDraw.Draw(sh);shadow_x=int(actor_x+4*math.sin(t*2))
 sd.ellipse((shadow_x-104,1572,shadow_x+104,1612),fill=(0,0,0,112));sh=sh.filter(ImageFilter.GaussianBlur(17));frame=Image.alpha_composite(frame,sh)
 frame.alpha_composite(actor,xy)
 d=ImageDraw.Draw(frame,'RGBA')
 # diegetic warning card, riddle screen and floor clue all match exact Bengali copy.
 if scene==1:
  d.rounded_rectangle((635,595,1040,1000),radius=18,fill=(3,8,18,218),outline=(208,187,138,220),width=4)
  for y,line in zip((640,710,780,850,920),('“একটি ভুল বোতাম','তোমাকে মুহূর্তেই','ছাই করে দেবে;','সঠিক বোতামটি খুলে','দেবে মুক্তির দরজা!”')):
   d.text((837,y),line,font=WARN,fill=(255,237,196,255),anchor='mm',stroke_width=2,stroke_fill=(0,0,0,255))
 if scene==2:
  d.rounded_rectangle((238,250,842,500),radius=23,fill=(1,12,27,236),outline=(82,205,235,235),width=5)
  centered(d,'ধাঁধা',284,HEAD,(136,225,246,255),550)
  centered(d,'“যার কোনো মুখ নেই, তবু সত্য বলে;',355,HEAD,'white',570)
  centered(d,'যাকে ভাঙলে তা দ্বিগুণ হয়—সেটি কী?”',425,HEAD,'white',570)
 if scene==3:
  d.rounded_rectangle((35,1180,610,1400),radius=18,fill=(7,2,6,218),outline=(164,21,39,222),width=3)
  d.text((322,1290),'“ধাঁধাটির উত্তরটাই',font=HEAD,fill=(255,236,227,255),anchor='mm',stroke_width=2,stroke_fill=(0,0,0,255))
  d.text((322,1345),'মিথ্যা!”',font=HEAD,fill=(255,236,227,255),anchor='mm',stroke_width=2,stroke_fill=(0,0,0,255))
 # timer: initial 00:60, final shot holds at 00:03
 remaining=max(3,60-int(min(t,40.5)*57/40.5))
 d.rounded_rectangle((350,64,730,202),radius=26,fill=(1,4,13,232),outline=(46,192,224,238),width=4)
 d.text((540,82),f'00:{remaining:02d}',font=BOLD,fill=(255,35,82,255),anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
 if scene==0:centered(d,'মৃত্যুর ধাঁধা: পর্ব ১',265,TITLE,(244,248,253,255),950)
 if scene==4:
  centered(d,'পরের পর্ব আসছে ২ ঘণ্টা পরে!',1450,TITLE,'white',990)
  centered(d,'তোমার উত্তর মন্তব্যে জানাও!',1510,TITLE,(255,211,62,255),990)
 draw_sub(d,scene,local,dur)
 # 0.25s camera jolt only at the clue reveal; 0.5s slowed hand reveal follows.
 impact=scene==3 and abs(local-voice_durs[3]*.67)<.045
 if impact:d.rectangle((0,0,W,H),fill=(255,220,209,36))
 if scene==3 and voice_durs[3]*.67<local<voice_durs[3]*.67+.25:
  dx=int(5*math.sin(local*120));dy=int(4*math.cos(local*111));shift=Image.new('RGBA',(W,H),(0,0,0,255));shift.alpha_composite(frame,(dx,dy));frame=shift
 # CTA hold, glitch flash, then cliffhanger blackout; do not reveal the choice result.
 if scene==4 and local>dur-.56:
  if local<dur-.42:d.rectangle((0,0,W,H),fill=(180,232,255,78))
  else:frame=Image.new('RGBA',(W,H),(0,0,0,255))
 p.stdin.write(frame.convert('RGB').tobytes())
p.stdin.close();ret=p.wait()
if ret:raise SystemExit(f'video encode failed: {ret}')
subprocess.run([FF,'-y','-loglevel','error','-i',str(SILENT),'-i',str(AUDIO),'-map','0:v:0','-map','1:a:0','-t',str(TOTAL),'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',str(OUT)],check=True)
# Full decode verification and stills at each story beat.
subprocess.run([FF,'-v','error','-i',str(OUT),'-f','null','-'],check=True)
for i,sec in enumerate((2,11,23,35,42,44.8),1):
 subprocess.run([FF,'-y','-loglevel','error','-ss',str(sec),'-i',str(OUT),'-frames:v','1','-update','1',str(D/f'final-review-{i}.png')],check=True)
print(f'Created, muxed, and decoded {OUT}: 45s, 1080x1920, 24fps; narration durations={voice_durs}')
