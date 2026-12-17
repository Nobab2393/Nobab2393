from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
import math,subprocess, wave,struct
import imageio_ffmpeg
import numpy as np
D=Path('deadly-puzzle'); W,H,FPS,DUR=1080,1920,24,45.0
FONT='303-cinematic-part1-test/HindSiliguri-Regular.ttf'
# Scene boundaries result from the approved 5 voice clips accelerated to a brisk thriller cadence.
BOUNDS=[0,7.01,18.25,30.33,38.53,45.0]
# Correct, single-source Bangla caption file, plus diegetic title/puzzle/clue/CTA text.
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
Dialogue: 2,0:00:00.00,0:00:07.01,Head,,0,0,0,,{\\pos(540,72)}দ্য ডেডলি পাজল · পার্ট ১
Dialogue: 2,0:00:07.01,0:00:18.25,Head,,0,0,0,,{\\pos(540,92)}ভুল বোতাম, নাকি মুক্তির দরজা?
Dialogue: 2,0:00:07.01,0:00:18.25,Button,,0,0,0,,{\\pos(265,1565)}লাল · আগুন
Dialogue: 2,0:00:07.01,0:00:18.25,Button,,0,0,0,,{\\pos(540,1565)}নীল · পানি
Dialogue: 2,0:00:07.01,0:00:18.25,Button,,0,0,0,,{\\pos(815,1565)}কালো · ভাঙা আয়না
Dialogue: 2,0:00:18.25,0:00:30.33,Head,,0,0,0,,{\\pos(540,92)}ধাঁধা
Dialogue: 2,0:00:18.25,0:00:30.33,Card,,0,0,0,,{\\pos(540,375)}“মুখ নেই, তবু সত্য বলে;\\Nভাঙলে দ্বিগুণ হয়—সে কে?”
Dialogue: 2,0:00:30.33,0:00:38.53,Head,,0,0,0,,{\\pos(540,92)}মেঝেতে কী লেখা?
Dialogue: 2,0:00:35.30,0:00:38.53,Card,,0,0,0,,{\\pos(540,360)}ধাঁধার উত্তরটাই মিথ্যা!
Dialogue: 2,0:00:41.80,0:00:45.00,Head,,0,0,0,,{\\pos(540,270)}আরিফ কোন বোতাম চাপবে?
Dialogue: 2,0:00:00.00,0:00:04.00,Sub,,0,0,0,,এই বন্ধ ঘরে ঢোকার পর গত একশো বছরে
Dialogue: 2,0:00:04.00,0:00:07.01,Sub,,0,0,0,,একজনও জীবিত বেরোয়নি! সময় মাত্র ষাট সেকেন্ড!
Dialogue: 2,0:00:07.01,0:00:12.00,Sub,,0,0,0,,চারদিকে ইস্পাতের দেয়াল। মাঝখানে কাঁচের বাক্স।
Dialogue: 2,0:00:12.00,0:00:18.25,Sub,,0,0,0,,ভুল বোতাম চাপলেই ছাই—ঠিকটি খুলবে মুক্তির দরজা!
Dialogue: 2,0:00:18.25,0:00:24.00,Sub,,0,0,0,,মুখ নেই, তবু সত্য বলে; ভাঙলে দ্বিগুণ হয়—সে কে?
Dialogue: 2,0:00:24.00,0:00:30.33,Sub,,0,0,0,,ঘরে ছড়াচ্ছে বিষাক্ত গ্যাস! লাল আগুন, নীল পানি—কালোয় ভাঙা আয়না।
Dialogue: 2,0:00:30.33,0:00:35.30,Sub,,0,0,0,,আরিফ নীল বোতামে হাত বাড়াতেই মেঝেতে চোখ পড়ল—
Dialogue: 2,0:00:35.30,0:00:38.53,Sub,,0,0,0,,{\\c&H0062DAFF&}ধাঁধার উত্তরটাই মিথ্যা!{\\c&H00FFFFFF&}
Dialogue: 2,0:00:38.53,0:00:40.45,Sub,,0,0,0,,উত্তর জানতে কমেন্টে লিখুন—পার্ট টু!
Dialogue: 2,0:00:40.45,0:00:42.55,Sub,,0,0,0,,আপনার ধারণা কী—লাল, নীল, নাকি কালো?
Dialogue: 2,0:00:42.55,0:00:45.00,Sub,,0,0,0,,পরের পর্ব শিগগিরই আসছে—চ্যানেলটি সাবস্ক্রাইব করুন!
'''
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
for f in range(int(DUR*FPS)):
 t=f/FPS; scene=next((i for i in range(4,-1,-1) if t>=BOUNDS[i]),0); local=t-BOUNDS[scene]
 frame=bgs[scene].copy(); d=ImageDraw.Draw(frame,'RGBA')
 # moving environmental cues: pulsing alert and rising gas, fixed composition.
 if scene==0:
  pulse=int(120+100*(.5+.5*math.sin(t*5)));d.rounded_rectangle((370,110,710,230),radius=22,fill=(80,0,22,155),outline=(255,45,85,255),width=5)
  num=max(0,60-int(t*8));text=f'00:{num:02d}';d.text((425,132),text,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',66),fill=(255,50,86,pulse))
 # Character acting: breathing and tiny sway. Expression/gesture changes motivated by line.
 if scene==0:
  k='normal' if t<2.3 else ('shocked' if t<3.2 else ('blink' if t<3.34 else ('shocked' if t<5.0 else 'thinking')));w=390;cx=205;top=1010
 elif scene==1:
  k='normal' if local<2.4 else ('blink' if 3.2<=local<3.34 else ('thinking' if local<9.0 else 'reach'));w=350 if k!='reach' else 420;cx=180 if k!='reach' else 240;top=1070 if k!='reach' else 900
 elif scene==2:
  k='thinking' if local<4.5 else ('blink' if local<4.62 else 'shocked');w=360;cx=185;top=1090
 elif scene==3:
  k='shocked' if local<2 else 'thinking';w=340;cx=825;top=670
 else:
  k='reach' if t<44.25 else 'shocked';w=445;cx=535;top=870
 im=sprite(k,w)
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
  if t>=44.6:frame=Image.new('RGB',(W,H),(0,0,0))
 proc.stdin.write(frame.convert('RGB').tobytes())
proc.stdin.close();rc=proc.wait()
if rc:raise SystemExit(rc)
# audio atempo 1.42 makes the approved narration fit 45 sec as a brisk thriller read
ins=[str(D/f'vo-0{i}-{name}.wav') for i,name in enumerate(['hook','setup','puzzle','twist','cta'],1)]
# Generate subtle low drone, ticking clock, restrained heartbeat accents, and final beep as one WAV.
sr=44100;n=int(sr*DUR);tt=np.arange(n)/sr
snd=0.030*np.sin(2*np.pi*48*tt)+0.018*np.sin(2*np.pi*61*tt+0.3)+0.006*np.sin(2*np.pi*(92+2*np.sin(tt*.25))*tt)
for sec in np.arange(.5,DUR,1.0):
 i=int(sec*sr);dur=int(.07*sr);idx=np.arange(dur);snd[i:i+dur]+=0.12*np.exp(-idx/(sr*.018))*np.sin(2*np.pi*165*idx/sr)
for sec in [1.2,2.2,39.5,40.2,41.0,42.0,43.0]:
 i=int(sec*sr);dur=int(.23*sr);idx=np.arange(dur);env=np.exp(-idx/(sr*.08));snd[i:i+dur]+=0.11*env*(np.sin(2*np.pi*65*idx/sr)+.5*np.sin(2*np.pi*92*idx/sr))
i=int(44.3*sr);dur=int(.22*sr);idx=np.arange(dur);snd[i:i+dur]+=0.13*np.sin(2*np.pi*880*idx/sr)*np.exp(-idx/(sr*.06))
snd=np.clip(snd,-.75,.75);st=np.stack([snd,snd],axis=1);wav=D/'suspense-sound.wav'
with wave.open(str(wav),'wb') as wf:wf.setnchannels(2);wf.setsampwidth(2);wf.setframerate(sr);wf.writeframes((st*32767).astype('<i2').tobytes())
# construct atempo-filtered voice segments then concatenate, mix ambient fx quietly underneath
fc=''.join(f'[{i}:a]atempo={1.65 if i==6 else 1.42},aresample=44100,asetpts=PTS-STARTPTS[v{i}];' for i in range(2,7))
fc+=''.join(f'[v{i}]' for i in range(2,7))+'concat=n=5:v=0:a=1[vo];[1:a]volume=0.22[fx];[vo]volume=1.0[vox];[vox][fx]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[aout]'
inputs=[ff,'-y','-loglevel','warning','-i',str(silent),'-i',str(wav)]
for p in ins:inputs+=['-i',p]
subfilter=f"subtitles={D/'deadly-puzzle-bangla.ass'}:fontsdir=deadly-puzzle/font"
inputs+=['-vf',subfilter,'-filter_complex',fc,'-map','0:v:0','-map','[aout]','-t','45','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(out)]
r=subprocess.run(inputs,capture_output=True,text=True)
print('render',r.returncode,r.stderr[-2500:])
if r.returncode:raise SystemExit(r.returncode)
# full decode, output probe and review stills
subprocess.run([ff,'-v','error','-i',str(out),'-f','null','-'],check=True)
for j,sec in enumerate([1,5,9,15,21,27,33,36,40,44]):subprocess.run([ff,'-y','-loglevel','error','-ss',str(sec),'-i',str(out),'-frames:v','1','-update','1',str(D/f'review-{sec}.png')],check=True)
print('QC decode passed; frames sampled.')
