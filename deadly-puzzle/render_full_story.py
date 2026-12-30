from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
import math,subprocess, wave,struct
import imageio_ffmpeg
import numpy as np
from jointed_puppet import ArifRig
D=Path('deadly-puzzle'); W,H,FPS=1080,1920,24
FONT='deadly-puzzle/font/HindSiliguri-Regular.ttf'
GAP=0.45
VOICE_FILES=[D/'build'/f'remake-vo-0{i}-{name}.wav' for i,name in enumerate(['hook','setup','puzzle','twist','cta'],1)]
def wav_duration(path):
 with wave.open(str(path),'rb') as wf:return wf.getnframes()/wf.getframerate()
VOICE_DURS=[wav_duration(p) for p in VOICE_FILES]
BOUNDS=[0.0]
for duration in VOICE_DURS:BOUNDS.append(BOUNDS[-1]+duration+GAP)
DUR=BOUNDS[-1]-GAP
# Correct, single-source Bangla caption file, plus diegetic title/puzzle/clue/CTA text.
def stamp(sec):
 cs=int(round(sec*100));h=cs//360000;cs%=360000;m=cs//6000;cs%=6000;ss=cs//100;cc=cs%100
 return f'{h}:{m:02d}:{ss:02d}.{cc:02d}'
ass='''[Script Info]
Title: The Deadly Puzzle Part 1 — Bangla captions
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Sub,Hind Siliguri,47,&H00FFFFFF,&H0000FFFF,&H00071018,&H00000000,-1,0,0,0,100,100,0,0,1,4,1,2,65,65,112,1
Style: Head,Hind Siliguri,51,&H00F9FCFF,&H0000FFFF,&H00071018,&H00000000,-1,0,0,0,100,100,0,0,1,3,0,8,50,50,0,1
Style: Card,Hind Siliguri,45,&H00F9FCFF,&H0000FFFF,&H00071018,&H00000000,-1,0,0,0,100,100,0,0,1,3,0,5,55,55,0,1
Style: Button,Hind Siliguri,31,&H00FFFFFF,&H0000FFFF,&H00071018,&H00000000,-1,0,0,0,100,100,0,0,1,2,0,5,15,15,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
'''
events=[]
def ev(a,b,style,text,layer=2):events.append(f'Dialogue: {layer},{stamp(a)},{stamp(b)},{style},,0,0,0,,{{\\pos(540,0)}}{text}')
events.append(f'Dialogue: 2,{stamp(0)},{stamp(BOUNDS[1])},Head,,0,0,0,,{{\\pos(540,72)}}দ্য ডেডলি পাজল · পার্ট ১')
events.append(f'Dialogue: 2,{stamp(BOUNDS[1])},{stamp(BOUNDS[2])},Head,,0,0,0,,{{\\pos(540,92)}}ভুল বোতাম, নাকি মুক্তির দরজা?')
for x,txt in zip([265,540,815],['লাল · আগুন','নীল · পানি','কালো · ভাঙা আয়না']):events.append(f'Dialogue: 2,{stamp(BOUNDS[1])},{stamp(BOUNDS[2])},Button,,0,0,0,,{{\\pos({x},1370)}}{txt}')
events.append(f'Dialogue: 2,{stamp(BOUNDS[2])},{stamp(BOUNDS[3])},Head,,0,0,0,,{{\\pos(540,92)}}ধাঁধা')
events.append(f'Dialogue: 2,{stamp(BOUNDS[2]+1)},{stamp(BOUNDS[3])},Card,,0,0,0,,{{\\pos(540,375)}}“যার কোনো মুখ নেই কিন্তু সে সত্য বলে,\\Nযাকে ভাঙলে সে দ্বিগুণ হয়— সে কে?”')
events.append(f'Dialogue: 2,{stamp(BOUNDS[3])},{stamp(BOUNDS[4])},Head,,0,0,0,,{{\\pos(540,92)}}মেঝেতে কী লেখা?')
events.append(f'Dialogue: 2,{stamp(BOUNDS[3]+VOICE_DURS[3]*.55)},{stamp(BOUNDS[4])},Card,,0,0,0,,{{\\pos(540,360)}}ধাঁধার উত্তরটা একটা মিথ্যা!')
events.append(f'Dialogue: 2,{stamp(BOUNDS[4]+1)},{stamp(DUR)},Head,,0,0,0,,{{\\pos(540,270)}}আরিফ কোন বোতাম চাপবে?')
events.append(f'Dialogue: 2,{stamp(BOUNDS[4]+1)},{stamp(DUR)},Card,,0,0,0,,{{\\pos(540,430)}}Next Part Coming in 2 Hours!\\NComment your Guess!')
subtitles=[
'এই বন্ধ ঘরে ঢোকার পর গত একশো বছরে\\\\Nএকজন মানুষও জীবিত বের হতে পারেনি!\\\\Nআরিফের হাতে সময় মাত্র ষাট সেকেন্ড!',
'সামনে রাখা একটা চিরকুট, যাতে লেখা—\\\\Nএকটি ভুল বোতাম তোমাকে সঙ্গে সঙ্গে ছাই করে দেবে,\\\\Nআর সঠিক বোতামটি খুলবে মুক্তির দরজা!',
'ঘরটিতে ধীরে ধীরে বিষাক্ত গ্যাস ছড়াতে শুরু করেছে।\\\\Nলাল বোতামে আঁকা আগুন, নীলে পানি,\\\\Nআর কালোতে আঁকা একটি ভাঙা আয়না!',
'আরিফ নীল বোতাম চাপতে যাবে, ঠিক তখনই\\\\Nসে মেঝের রক্তের দাগে দেখতে পেল এক সাংঘাতিক সত্য—\\\\Nধাঁধার উত্তরটা একটা মিথ্যা!',
'আরিফ কি বোতামটি চাপতে পারল? নাকি সে-ও মারা গেল?\\\\Nউত্তর জানতে এখনই পার্ট টু লিখে কমেন্ট করুন\\\\Nএবং চ্যানেলটি সাবস্ক্রাইব করুন!'
]
for i,text in enumerate(subtitles):events.append(f'Dialogue: 2,{stamp(BOUNDS[i])},{stamp(BOUNDS[i+1]-0.05)},Sub,,0,0,0,,{{\\\\pos(540,1640)}}{text}')
ass+='\n'.join(events)+'\n'
(D/'deadly-puzzle-bangla.ass').write_text(ass,encoding='utf-8')
# transparent background, flood only edge-connected light backdrop
from collections import deque
def remove_bg(path):
 im=Image.open(path).convert('RGBA'); p=im.load(); w,h=im.size; seen=bytearray(w*h);q=deque()
 def bg(x,y):
  r,g,b,a=p[x,y];return r>218 and g>215 and b>205 and max(r,g,b)-min(r,g,b)<28
 for x in range(w):
  for y in (0,h-1):
   if bg(x,y):q.append((x,y));seen[y*w+x]=1
 for y in range(h):
  for x in (0,w-1):
   if bg(x,y) and not seen[y*w+x]:q.append((x,y));seen[y*w+x]=1
 while q:
  x,y=q.popleft();r,g,b,a=p[x,y];p[x,y]=(r,g,b,0)
  for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
   if 0<=nx<w and 0<=ny<h and not seen[ny*w+nx] and bg(nx,ny):seen[ny*w+nx]=1;q.append((nx,ny))
 return im
posefiles={k:remove_bg(D/f'arif-{v}.png') for k,v in {'normal':'normal','happy':'happy','angry':'angry','sad':'sad','shocked':'shocked','thinking':'thinking','mouth-open':'mouth-open','mouth-round':'mouth-round','blink':'blink','reach':'reach'}.items()}
bgs=[Image.open(D/x).convert('RGB') for x in ['bg-steel-room.png','bg-puzzle-console.png','bg-puzzle-console.png','bg-floor-clue.png','bg-puzzle-console.png']]
def cover(im):
 r=max(W/im.width,H/im.height);nw=int(im.width*r);nh=int(im.height*r);im=im.resize((nw,nh),Image.Resampling.LANCZOS);x=(nw-W)//2;y=(nh-H)//2;return im.crop((x,y,x+W,y+H))
bgs=[cover(x) for x in bgs]
font=ImageFont.truetype(FONT,54);small=ImageFont.truetype(FONT,34)
ff=imageio_ffmpeg.get_ffmpeg_exe();silent=D/'full-story-silent.mp4';out=D/'the-deadly-puzzle-part-1.mp4'
cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p',str(silent)]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
def scale_sprite(key,w):
 im=posefiles[key];h=round(im.height*w/im.width);return im.resize((w,h),Image.Resampling.LANCZOS)
cache={}
def sprite(k,w):
 if (k,w) not in cache:cache[k,w]=scale_sprite(k,w)
 return cache[k,w]
rigcache={}
for f in range(int(DUR*FPS)): 
 t=f/FPS; scene=next((i for i in range(4,-1,-1) if t>=BOUNDS[i]),0); local=t-BOUNDS[scene]
 frame=bgs[scene].copy()
 # Alive environment: slow specular sweep on the glass box and pulsing button LEDs.
 if scene in (1,2,4):
  overlay=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(overlay)
  pulse=.5+.5*math.sin(local*3.0)
  centers=[(360,1265),(540,1265),(720,1265)]
  for (bx,by),col in zip(centers,[(255,42,52),(45,175,255),(212,231,255)]):
   a=int((18 if scene==4 else 24)+20*pulse)
   od.ellipse((bx-66,by-66,bx+66,by+66),fill=(*col,a))
  sweep=(local%6.0)/6.0
  sx=235+int(sweep*610)
  od.polygon([(sx,690),(sx+35,690),(sx-95,1070),(sx-130,1070)],fill=(175,238,255,24))
  frame=Image.alpha_composite(frame.convert('RGBA'),overlay.filter(ImageFilter.GaussianBlur(24))).convert('RGB')
 elif scene==3:
  overlay=Image.new('RGBA',(W,H),(0,0,0,0));od=ImageDraw.Draw(overlay)
  a=int(18+20*(.5+.5*math.sin(local*3.7)))
  od.ellipse((300,860,780,1100),fill=(255,28,42,a))
  frame=Image.alpha_composite(frame.convert('RGBA'),overlay.filter(ImageFilter.GaussianBlur(36))).convert('RGB')
 d=ImageDraw.Draw(frame,'RGBA')
 # moving environmental cues: pulsing alert and rising gas, fixed composition.
 if scene==0:
  pulse=int(120+100*(.5+.5*math.sin(t*5)));d.rounded_rectangle((370,110,710,230),radius=22,fill=(80,0,22,155),outline=(255,45,85,255),width=5)
  num=max(3,60-int(t));text=f'00:{num:02d}';d.text((425,132),text,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',66),fill=(255,50,86,pulse))
 # Character acting: breathing and tiny sway. Expression/gesture changes motivated by line.
 if scene==0:
  k='normal' if t<2.3 else ('shocked' if t<3.2 else ('blink' if t<3.34 else ('shocked' if t<5.0 else 'thinking')));w=520;cx=240;top=990
 elif scene==1:
  k='normal' if local<2.4 else ('blink' if 3.2<=local<3.34 else ('thinking' if local<9.0 else 'reach'));w=500 if k!='reach' else 530;cx=250 if k!='reach' else 300;top=1050 if k!='reach' else 900
 elif scene==2:
  k='thinking' if local<4.5 else ('blink' if local<4.62 else 'shocked');w=510;cx=245;top=1050
 elif scene==3:
  k='shocked' if local<2 else 'thinking';w=485;cx=800;top=640
 else:
  k='reach' if local<VOICE_DURS[4]*0.68 else 'shocked';w=560;cx=545;top=825
 # A two-frame blink about every 3.2 seconds, using the supplied closed-eye drawing.
 if (t % 3.2) < (2/FPS):k='blink'
 if w not in rigcache:rigcache[w]=ArifRig(w)
 face_state=k if k in ('thinking','shocked') else 'normal'
 im=rigcache[w].frame(t,scene,local,BOUNDS[scene+1]-BOUNDS[scene],face_state)
 breath=round(3*math.sin(2*math.pi*t/3.4));sway=round(2*math.sin(2*math.pi*t/4.1));top+=breath
 # one intentional emotional recoil at the clue; no random shaking.
 if scene==3 and 1.0<local<1.35: top-=5
 frame.paste(im,(int(cx-im.width/2+sway),top),im)
 # gas layers lift gradually during puzzle scene.
 if scene==2:
  for j in range(4):
   yy=1350-int((local*33+j*260)%900);xx=130+j*240+int(18*math.sin(local*1.4+j))
   d.ellipse((xx,yy,xx+110,yy+30),fill=(84,218,190,22))
 # Timer in final beat; then cut to black as requested.
 if scene==4:
  remain=3;d.rounded_rectangle((380,115,700,225),radius=20,fill=(56,0,18,230),outline=(255,47,78,255),width=4)
  d.text((432,132),f'00:0{remain}',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',62),fill=(255,48,80,255))
  if t>=DUR-0.35:frame=Image.new('RGB',(W,H),(0,0,0))
 proc.stdin.write(frame.convert('RGB').tobytes())
proc.stdin.close();rc=proc.wait()
if rc:raise SystemExit(rc)
# Natural-paced narration: each supplied Bangla line plays at original speed with a short breath between beats.
ins=[str(x) for x in VOICE_FILES]
sr=44100;n=int(sr*DUR);tt=np.arange(n)/sr
snd=0.030*np.sin(2*np.pi*48*tt)+0.018*np.sin(2*np.pi*61*tt+0.3)+0.006*np.sin(2*np.pi*(92+2*np.sin(tt*.25))*tt)
for sec in np.arange(.5,DUR,1.0):
 i=int(sec*sr);dur=int(.07*sr);idx=np.arange(dur);snd[i:i+dur]+=0.12*np.exp(-idx/(sr*.018))*np.sin(2*np.pi*165*idx/sr)
for sec in [0.25,1.2,2.2,BOUNDS[4]+1.0,BOUNDS[4]+1.8,BOUNDS[4]+2.6]:
 i=int(sec*sr);dur=int(.23*sr);idx=np.arange(dur);env=np.exp(-idx/(sr*.08));snd[i:i+dur]+=0.11*env*(np.sin(2*np.pi*65*idx/sr)+.5*np.sin(2*np.pi*92*idx/sr))
i=int((DUR-.7)*sr);dur=int(.22*sr);idx=np.arange(dur);snd[i:i+dur]+=0.13*np.sin(2*np.pi*880*idx/sr)*np.exp(-idx/(sr*.06))
snd=np.clip(snd,-.75,.75);st=np.stack([snd,snd],axis=1);wav=D/'suspense-sound.wav'
with wave.open(str(wav),'wb') as wf:wf.setnchannels(2);wf.setsampwidth(2);wf.setframerate(sr);wf.writeframes((st*32767).astype('<i2').tobytes())
fc=''
for i,start_sec in enumerate(BOUNDS[:-1]):
 delay=int(round(start_sec*1000));fc+=f'[{i+2}:a]aresample=44100,adelay={delay}:all=1[v{i}];'
fc+=''.join(f'[v{i}]' for i in range(5))+'amix=inputs=5:duration=longest:normalize=0[vo];[1:a]volume=0.22[fx];[vo][fx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]'
inputs=[ff,'-y','-loglevel','warning','-i',str(silent),'-i',str(wav)]
for p in ins:inputs+=['-i',p]
subfilter=f"subtitles={D/'deadly-puzzle-bangla.ass'}:fontsdir=deadly-puzzle/font"
inputs+=['-vf',subfilter,'-filter_complex',fc,'-map','0:v:0','-map','[aout]','-t',f'{DUR:.3f}','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(out)]
r=subprocess.run(inputs,capture_output=True,text=True)
print('render',r.returncode,r.stderr[-2500:])
if r.returncode:raise SystemExit(r.returncode)
# full decode, output probe and review stills
subprocess.run([ff,'-v','error','-i',str(out),'-f','null','-'],check=True)
for j,sec in enumerate([1,BOUNDS[1]+1,BOUNDS[2]+2,BOUNDS[3]+2,BOUNDS[4]+2,DUR-2]):subprocess.run([ff,'-y','-loglevel','error','-ss',str(sec),'-i',str(out),'-frames:v','1','-update','1',str(D/f'review-{sec}.png')],check=True)
print('QC decode passed; frames sampled.')
