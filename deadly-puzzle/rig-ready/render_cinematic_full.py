from PIL import Image, ImageDraw, ImageFont, ImageFilter
from pathlib import Path
import math, subprocess, wave
import numpy as np, imageio_ffmpeg

D=Path(__file__).resolve().parent; REPO=D.parents[1]
W,H,FPS=1080,1920,24; TARGET=45.0
FF=imageio_ffmpeg.get_ffmpeg_exe()
FONT=ImageFont.truetype(str(REPO/'deadly-puzzle/font/HindSiliguri-Regular.ttf'),46)
HEAD=ImageFont.truetype(str(REPO/'deadly-puzzle/font/HindSiliguri-Regular.ttf'),43)
EN=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',36)
BOLD=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',62)
OUT=D/'the-deadly-puzzle-cinematic-stickman-part1.mp4'
VIDEO=D/'cinematic-full-silent.mp4'
ASSETS=[D/'cinematic-puzzle-room.png',D/'cinematic-box-closeup.png',D/'cinematic-box-closeup.png',D/'cinematic-floor-clue.png',D/'cinematic-box-closeup.png']
VO=[D/f'vo-cinematic-0{i}-{n}.wav' for i,n in enumerate(['hook','setup','puzzle','twist','cta'],1)]
CAPTIONS=[
 ['এই বন্ধ ঘরে ঢোকার পর','গত একশ বছরে একজন মানুষও','জীবিত বের হতে পারেনি!','আরিফের হাতে সময় মাত্র','ষাট সেকেন্ড!'],
 ['সামনে রাখা একটা চিরকুট,','যাতে লেখা— একটি ভুল বোতাম','তোমাকে সঙ্গে সঙ্গে ছাই করবে,','আর সঠিক বোতামটি খুলবে','মুক্তির দরজা!'],
 ['ঘরটিতে ধীরে ধীরে','বিষাক্ত গ্যাস ছড়াতে শুরু করেছে।','লাল বোতামে আগুন, নীলে পানি,','কালোতে আঁকা একটি ভাঙা আয়না!'],
 ['আরিফ নীল বোতাম চাপতে যাবে,','ঠিক তখনই সে মেঝের রক্তে','দেখতে পেল সাংঘাতিক সত্য—','ধাঁধার উত্তরটা একটা মিথ্যা!'],
 ['আরিফ কি বোতামটি চাপতে পারল?','নাকি সে-ও মারা গেল?','উত্তর জানতে এখনই পার্ট টু','লিখে কমেন্ট করুন এবং','চ্যানেলটি সাবস্ক্রাইব করুন!']]
KEYS=['ষাট সেকেন্ড','ভুল বোতাম','বিষাক্ত গ্যাস','মিথ্যা','পার্ট টু']

# Compress the supplied narration slightly for urgent thriller delivery.
processed=[]; voice_durs=[]
for i,p in enumerate(VO):
 q=D/f'voice-fast-{i+1}.wav'
 subprocess.run([FF,'-y','-loglevel','error','-i',str(p),'-filter:a','atempo=1.15','-ac','1','-ar','24000',str(q)],check=True)
 with wave.open(str(q),'rb') as f: voice_durs.append(f.getnframes()/f.getframerate())
 processed.append(q)
GAP=.50
starts=[]; cursor=0.0
for dur in voice_durs:
 starts.append(cursor); cursor+=dur+GAP
# Keep the deliverable exactly vertical 45 seconds; allow a brief suspense tail if encoder rounding leaves a gap.
TOTAL=TARGET
bounds=[*starts,TOTAL]

# Build continuous narration + original subtle ticking/heartbeat/door/hiss/glitch SFX bed.
sr=24000; count=int(sr*TOTAL); mix=np.zeros(count,dtype=np.float32)
for path,start in zip(processed,starts):
 with wave.open(str(path),'rb') as f:
  raw=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype(np.float32)/32768
 i=int(start*sr); n=min(len(raw),count-i)
 if n>0: mix[i:i+n]+=raw[:n]*.88
rng=np.random.default_rng(73); noise=rng.normal(0,1,count).astype(np.float32)
t=np.arange(count,dtype=np.float32)/sr
# low cinematic drone under VO
mix += .018*np.sin(2*np.pi*48*t)+.010*np.sin(2*np.pi*(56+1.5*np.sin(t*.19))*t)
def pulse(at, dur, wavefn, amp):
 i=int(at*sr); n=min(int(dur*sr),count-i)
 if i>=0 and n>0:
  x=np.arange(n,dtype=np.float32)/sr
  mix[i:i+n]+=amp*wavefn(x)*np.exp(-x/max(.001,dur*.28))
# clock ticks and heartbeat in hook
for sec in np.arange(.25,TOTAL,.62):
 pulse(float(sec),.065,lambda x:np.sin(2*np.pi*1200*x),.055)
for sec in np.arange(.4,6,.82):
 pulse(float(sec),.25,lambda x:np.sin(2*np.pi*(52-25*x)*x),.21)
# heavy door impact around the hook's end
pulse(5.55,.65,lambda x:np.sin(2*np.pi*43*x)+.28*np.sin(2*np.pi*89*x),.46)
# alarm chirps and gas hiss during puzzle segment
s2=starts[2]; s3=starts[3]
for sec in np.arange(s2+.4,s3,.72): pulse(float(sec),.11,lambda x:np.sin(2*np.pi*1850*x),.055)
si=int((s2+.9)*sr); ei=int(s3*sr)
if ei>si:
 hiss=noise[:ei-si]
 # very restrained high-passed hiss from difference noise
 hiss=np.concatenate([[0],np.diff(hiss)])
 env=np.linspace(.015,.065,ei-si,dtype=np.float32)
 mix[si:ei]+=hiss*env
# ominous drop at twist reveal; glitch and final-second beep
pulse(s3+voice_durs[3]*.70,.7,lambda x:np.sin(2*np.pi*(90-65*x)*x),.34)
pulse(TOTAL-.72,.34,lambda x:np.sin(2*np.pi*880*x),.18)
# limit and write stereo master bed
mix=np.tanh(mix*1.25)*.82
stereo=np.stack((mix,mix),axis=1)
AUDIO=D/'cinematic-full-mix.wav'
with wave.open(str(AUDIO),'wb') as f:
 f.setnchannels(2);f.setsampwidth(2);f.setframerate(sr);f.writeframes((stereo*32767).astype('<i2').tobytes())

# Cinematic painterly plates in one locked teal/black palette.
bgs=[Image.open(p).convert('RGB').resize((W,H),Image.Resampling.LANCZOS) for p in ASSETS]
BLUE=(20,111,255,255); BLUE_D=(8,48,117,255); BLUE_H=(132,209,255,255); INK=(5,11,19,255); SKIN=(178,112,77,255)

def centered_text(d,text,y,font,fill=(255,255,255,255),maxw=970):
 f=font
 while d.textlength(text,font=f)>maxw and f.size>28:f=ImageFont.truetype(f.path,f.size-2)
 d.text((W//2,y),text,font=f,fill=fill,anchor='mm',stroke_width=3,stroke_fill=(0,0,0,240))

def subtitle(d,scene,local,duration):
 lines=CAPTIONS[scene]; weights=[max(1,len(s.replace(' ',''))) for s in lines]; total=sum(weights)
 edge=0; chosen=lines[-1]
 for line,weight in zip(lines,weights):
  edge+=weight/total*duration
  if local<=edge:chosen=line;break
 d.rounded_rectangle((52,1668,1028,1848),radius=28,fill=(0,4,13,224),outline=(72,180,214,180),width=3)
 key=KEYS[scene]
 if key in chosen:
  before,after=chosen.split(key,1)
  w1=d.textlength(before,font=FONT);wk=d.textlength(key,font=FONT);w2=d.textlength(after,font=FONT)
  x=(W-w1-wk-w2)/2; y=1712
  d.text((x,y),before,font=FONT,fill='white',stroke_width=3,stroke_fill=(0,0,0,255))
  x+=w1;d.text((x,y),key,font=FONT,fill=(255,212,67,255),stroke_width=3,stroke_fill=(0,0,0,255))
  x+=wk;d.text((x,y),after,font=FONT,fill='white',stroke_width=3,stroke_fill=(0,0,0,255))
 else: centered_text(d,chosen,1757,FONT)

def draw_actor(scene,local,progress,global_t):
 # Paint a separate articulated stick-figure layer. Limbs rotate around visible pivots.
 layer=Image.new('RGBA',(700,1320),(0,0,0,0));d=ImageDraw.Draw(layer,'RGBA')
 breath=3*math.sin(global_t*2.1); shiver=1.6*math.sin(global_t*29) if scene in (0,2,3,4) else 0
 sway=2*math.sin(global_t*1.5)
 if scene==0: cx=540; top=470; scale=.86; pose='fear'; look='front'
 elif scene==1: cx=300; top=520; scale=.82; pose='point'; look='right'
 elif scene==2:
  step=26*min(1,progress*1.9); cx=245+step; top=520; scale=.82; pose='reach'; look='right'
 elif scene==3: cx=790; top=620; scale=.57; pose='floor'; look='down'
 else: cx=540; top=430; scale=.93; pose='cliff'; look='right'
 # Actor-local coordinates. Head at (270,190), torso from 320 to 700, legs to 1190.
 bx=350+sway; dy=breath
 # grounded legs; one short planted step toward the box during puzzle beat.
 stride=0
 if scene==2 and progress<.28:
  stride=math.sin(progress*math.pi*3)*22
 for s in (-1,1):
  hip=(bx+s*46,700+dy); knee=(bx+s*(51+(stride if s==1 else -stride)*.35),910+(stride if s==-1 else -stride)*.18)
  foot=(bx+s*57+(stride if s==1 else -stride),1157)
  d.line((hip,knee,foot),fill=INK,width=45,joint='curve');d.line((hip,knee,foot),fill=BLUE_D,width=30,joint='curve')
  for x,y in (knee,foot):d.ellipse((x-13,y-13,x+13,y+13),fill=BLUE_H,outline=INK,width=4)
  d.polygon([(foot[0]-39,foot[1]-5),(foot[0]+30,foot[1]-5),(foot[0]+50,foot[1]+19),(foot[0]-49,foot[1]+19)],fill=(6,12,23,255),outline=BLUE_H)
 # torso/jacket with blue coat and hard shadow planes
 d.polygon([(bx-64,320+dy),(bx+64,320+dy),(bx+91,716+dy),(bx-91,716+dy)],fill=INK,outline=BLUE_H)
 d.polygon([(bx-57,328+dy),(bx-4,339+dy),(bx-15,706+dy),(bx-84,706+dy)],fill=BLUE)
 d.polygon([(bx+4,339+dy),(bx+56,328+dy),(bx+83,706+dy),(bx+14,706+dy)],fill=BLUE_D)
 d.line((bx,342+dy,bx,700+dy),fill=(7,19,34,255),width=6)
 d.line((bx-50,365+dy,bx-26,520+dy),fill=BLUE_H,width=4)
 # arms with explicit shoulder/elbow/wrist hinges and story-driven poses
 for s in (-1,1):
  sh=(bx+s*59,350+dy)
  if pose=='fear':
   u=max(0,min(1,(local-1.2)/.65));u=u*u*(3-2*u)
   elbow=(bx+s*(133-13*u),475-26*u+shiver)
   wrist=(bx+s*(157-57*u),610-133*u+shiver)
  elif pose=='point':
   if s==1:
    elbow=(bx+125,470); wrist=(bx+195,510+8*math.sin(local*2))
   else: elbow=(bx-100,515);wrist=(bx-120,645)
  elif pose=='reach':
   u=max(0,min(1,(progress-.2)/.65));u=u*u*(3-2*u)
   if s==1:
    elbow=(bx+126+20*u,470+120*u);wrist=(bx+161+88*u,596+420*u+shiver)
   else: elbow=(bx-101,490);wrist=(bx-116,620)
  elif pose=='floor':
   if s==1:elbow=(bx+130,480);wrist=(bx+142,780+100*min(1,progress*2))
   else:elbow=(bx-118,495);wrist=(bx-148,730)
  else: # cliff reach toward the black mirror button, then freeze before pressing
   u=max(0,min(1,(progress-.22)/.58));u=u*u*(3-2*u)
   if s==1:elbow=(bx+145+45*u,460+165*u);wrist=(bx+190+180*u,600+500*u+shiver)
   else:elbow=(bx-105,500);wrist=(bx-120,650)
  d.line((sh,elbow),fill=INK,width=39);d.line((sh,elbow),fill=BLUE_D,width=27)
  d.line((elbow,wrist),fill=INK,width=32);d.line((elbow,wrist),fill=BLUE,width=21)
  for x,y in (sh,elbow,wrist):d.ellipse((x-12,y-12,x+12,y+12),fill=BLUE_H,outline=INK,width=4)
  # hand and fingers; reach pose opens fingers; fear pose shields the chest
  d.ellipse((wrist[0]-19,wrist[1]-17,wrist[0]+20,wrist[1]+18),fill=SKIN,outline=INK,width=3)
  if pose in ('reach','cliff','point') and s==1:
   d.line((wrist[0]+10,wrist[1]-5,wrist[0]+32,wrist[1]-10),fill=SKIN,width=7)
 # neck/head
 head_y=190+dy-(15 if pose=='floor' else 0)
 d.rectangle((bx-24,275+dy,bx+24,339+dy),fill=SKIN)
 d.ellipse((bx-83,head_y-100,bx+83,head_y+105),fill=SKIN,outline=INK,width=7)
 d.ellipse((bx-94,head_y-15,bx-72,head_y+25),fill=SKIN,outline=INK,width=4);d.ellipse((bx+72,head_y-15,bx+94,head_y+25),fill=SKIN,outline=INK,width=4)
 # familiar tousled black hairstyle
 d.pieslice((bx-93,head_y-136,bx+93,head_y+15),178,360,fill=(7,9,15,255),outline=INK,width=4)
 d.polygon([(bx-89,head_y-57),(bx-80,head_y-120),(bx-50,head_y-145),(bx-19,head_y-122),(bx+4,head_y-151),(bx+34,head_y-121),(bx+68,head_y-132),(bx+88,head_y-68),(bx+57,head_y-91),(bx+34,head_y-67),(bx+8,head_y-98),(bx-16,head_y-72),(bx-42,head_y-96),(bx-66,head_y-53)],fill=(7,9,15,255))
 # glance follows the puzzle, clue, or button
 blink=(global_t%3.0)<(2/FPS) or (scene==3 and .35<progress<.39)
 eye_offset=12 if look=='right' else (0 if look=='front' else -10)
 eye_y=head_y-14
 for ex in (bx-31,bx+31):
  if blink:d.line((ex-14,eye_y,ex+14,eye_y),fill=INK,width=6)
  else:
   eye_w=18 if scene in (0,2,4) else 15; eye_h=15 if scene in (0,2,4) else 13
   d.ellipse((ex-eye_w,eye_y-eye_h,ex+eye_w,eye_y+eye_h),fill=(255,245,230,255),outline=INK,width=3)
   d.ellipse((ex-4+eye_offset,eye_y-8,ex+5+eye_offset,eye_y+9),fill=(12,13,18,255))
  d.line((ex-17,eye_y-27,ex+13,eye_y-31),fill=INK,width=6)
 # fear / thought brows, speaking mouth cycles are approximate visual mouth poses
 if scene in (0,2,4):
  d.line((bx-48,eye_y-33,bx-20,eye_y-39),fill=INK,width=5);d.line((bx+20,eye_y-39,bx+48,eye_y-33),fill=INK,width=5)
 if scene==0 and 1.0<global_t<7.0:
  d.ellipse((bx-12,head_y+41,bx+12,head_y+73),fill=(50,18,20,255))
 elif global_t%1.85<.12 and scene in (0,1,2,3,4):
  d.ellipse((bx-9,head_y+46,bx+9,head_y+68),fill=(50,18,20,255))
 elif scene==3 and look=='down':d.line((bx-12,head_y+55,bx+8,head_y+51),fill=(66,30,27,255),width=4)
 elif int(global_t*7)%3==0:d.ellipse((bx-12,head_y+47,bx+12,head_y+64),fill=(55,20,22,255))
 else:d.line((bx-14,head_y+58,bx+14,head_y+58),fill=(68,30,28,255),width=4)
 # layer in world coordinates; keep actor design consistent across every scene
 actor=layer.resize((int(layer.width*scale),int(layer.height*scale)),Image.Resampling.LANCZOS)
 return actor,(int(cx-actor.width/2),int(top))

def bg_for_scene(scene,progress):
 im=bgs[scene]
 # restrained 3% slow push-in on the emotional moments, with a fixed set per scene.
 zoom=(.035*progress if scene in (0,3,4) else .018*progress)
 if zoom>0:
  nw=int(W*(1+zoom));nh=int(H*(1+zoom));im=im.resize((nw,nh),Image.Resampling.BICUBIC)
  im=im.crop(((nw-W)//2,(nh-H)//2,(nw+W)//2,(nh+H)//2))
 return im.convert('RGBA')

# scene timing derives from the voice clips, staying close to the requested 45-second runtime.
scene_durations=[min(d+GAP,TOTAL-s) for d,s in zip(voice_durs,starts)]
# Correct final end exactly to 45 seconds.
scene_durations[-1]=TOTAL-starts[-1]
print('voice durations:',[round(x,2) for x in voice_durs],'scene starts:',[round(x,2) for x in starts])
cmd=[FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p',str(VIDEO)]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
framecount=round(TOTAL*FPS)
for fi in range(framecount):
 t=fi/FPS;scene=max(i for i,s in enumerate(starts) if t>=s);local=t-starts[scene];dur=scene_durations[scene];prog=max(0,min(1,local/max(.01,dur)))
 frame=bg_for_scene(scene,prog)
 # Subtle room pulse and gas behavior as motivated by alarm and puzzle beat.
 overlay=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(overlay,'RGBA')
 if scene in (0,1,2,4):
  intensity=int(14+17*(.5+.5*math.sin(t*3.2)))
  for (x,y),col in zip(((164,1490),(540,1490),(916,1490)),((255,46,49),(50,157,255),(177,202,226))):
   od.ellipse((x-75,y-75,x+75,y+75),fill=(*col,intensity))
  if scene==2:
   # gas tendrils rise lazily, not flicker or jitter
   for j in range(5):
    x=100+j*205+int(18*math.sin(local*.7+j));y=1450-int((local*30+j*210)%700)
    od.ellipse((x,y,x+135,y+36),fill=(86,175,170,15))
 if scene==3:
  pulse=int(22+34*(.5+.5*math.sin(local*4)))
  od.ellipse((248,1030,855,1455),fill=(183,9,30,pulse))
 # exact reveal gets one brief cyan-white impact accent and 0.5 sec slowed pose
 impact=scene==3 and abs(local-voice_durs[3]*.70)<.055
 if scene==3 and voice_durs[3]*.70<local<voice_durs[3]*.70+.5:
  od.rectangle((0,0,W,H),fill=(55,0,5,20))
 if scene==2:
  # display puzzle on the glass box screen in crisp post text
  od.rounded_rectangle((174,270,906,535),radius=25,fill=(1,12,27,232),outline=(85,207,235,220),width=5)
  od.text((540,300),'ধাঁধা',font=HEAD,fill=(137,226,245,255),anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
  od.text((540,365),'যার কোনো মুখ নেই কিন্তু সে সত্য বলে,',font=HEAD,fill='white',anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
  od.text((540,430),'যাকে ভাঙলে সে দ্বিগুণ হয়— সে কে?',font=HEAD,fill='white',anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
 if scene==1:
  od.rounded_rectangle((130,340,950,585),radius=22,fill=(2,7,17,210),outline=(91,182,211,185),width=4)
  od.text((540,390),'সতর্কবার্তা',font=HEAD,fill=(255,211,84,255),anchor='ma')
  od.text((540,462),'একটি ভুল বোতাম— মৃত্যু।',font=HEAD,fill='white',anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
  od.text((540,520),'সঠিক বোতাম— মুক্তির দরজা।',font=HEAD,fill='white',anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
 if scene==3:
  od.rounded_rectangle((96,1135,984,1335),radius=18,fill=(4,3,8,182),outline=(152,20,37,210),width=3)
  od.text((540,1180),'ধাঁধার উত্তরটা একটা মিথ্যা!',font=HEAD,fill=(255,238,230,255),anchor='ma',stroke_width=3,stroke_fill=(35,0,0,255))
 frame=Image.alpha_composite(frame,overlay)
 # Arif remains planted in scene; on screen 3 he bends down and on 4 freezes before the choice.
 actor,xy=draw_actor(scene,local,prog,t)
 frame.alpha_composite(actor,xy)
 d=ImageDraw.Draw(frame,'RGBA')
 # countdown begins at 00:60; ends at 00:03 without showing which choice wins
 remain=max(3,60-int(min(t,40.5)*57/40.5))
 d.rounded_rectangle((348,70,732,205),radius=26,fill=(1,5,14,225),outline=(41,190,220,225),width=4)
 d.text((540,89),f'00:{remain:02d}',font=BOLD,fill=(255,37,84,255),anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
 if scene==0:d.text((540,267),'দ্য ডেডলি পাজল · পার্ট ১',font=HEAD,fill=(227,245,255,235),anchor='ma',stroke_width=2,stroke_fill=(0,0,0,255))
 if scene==4:
  d.text((540,1450),'Next Part Coming in 2 Hours!',font=EN,fill='white',anchor='mm',stroke_width=3,stroke_fill=(0,0,0,255))
  d.text((540,1510),'Comment your Guess!',font=EN,fill=(255,213,70,255),anchor='mm',stroke_width=3,stroke_fill=(0,0,0,255))
 subtitle(d,scene,local,dur)
 if impact:
  d.rectangle((0,0,W,H),fill=(255,226,210,34))
 # dramatic last-second glitch and full blackout
 if scene==4 and local>dur-.62:
  if local<dur-.48:
   d.rectangle((0,0,W,H),fill=(210,240,255,78))
  else:frame=Image.new('RGBA',(W,H),(0,0,0,255))
 # very short hand-held jolt only at revelation/impact
 if scene==3 and voice_durs[3]*.70<local<voice_durs[3]*.70+.26:
  dx=int(6*math.sin(local*125)); dy=int(4*math.cos(local*113)); shifted=Image.new('RGBA',(W,H),(0,0,0,255));shifted.alpha_composite(frame,(dx,dy));frame=shifted
 p.stdin.write(frame.convert('RGB').tobytes())
p.stdin.close();ret=p.wait()
if ret:raise SystemExit(f'video encoder failed {ret}')
subprocess.run([FF,'-y','-loglevel','error','-i',str(VIDEO),'-i',str(AUDIO),'-map','0:v:0','-map','1:a:0','-t',str(TOTAL),'-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',str(OUT)],check=True)
# Full decode check; sample clean stills for inspection.
subprocess.run([FF,'-v','error','-i',str(OUT),'-f','null','-'],check=True)
for n,sec in enumerate([2,11,22,34,42,44.8]):
 subprocess.run([FF,'-y','-loglevel','error','-ss',str(sec),'-i',str(OUT),'-frames:v','1','-update','1',str(D/f'full-review-{n+1}.png')],check=True)
print(f'Created and decoded {OUT} ({TOTAL:.1f}s; 1080x1920; 24fps)')
