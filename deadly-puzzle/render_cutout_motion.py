"""Best-effort 2D cutout acting pass for Arif; isolated arm layers rotate at shoulders/elbows."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, math, subprocess
from pathlib import Path
import imageio_ffmpeg
D=Path('deadly-puzzle'); W,H,FPS,DUR=540,960,24,45
# Keyed cutouts produced by create_cutout_rig.py. Crop to one shared character-space box.
raw=Image.open(D/'arif-character-reference.png').convert('RGBA')
# Build transparent alpha from flood-filled backdrop by rerunning its deterministic creator if needed.
if not (D/'cutout-body-base.png').exists():
 subprocess.run(['.venv-rig/bin/python',str(D/'create_cutout_rig.py')],check=True)
base0=Image.open(D/'cutout-body-base.png').convert('RGBA')
keys=['armL_upper','armL_fore','armL_hand','armR_upper','armR_fore','armR_hand']
parts0={k:Image.open(D/f'cutout-{k}.png').convert('RGBA') for k in keys}
# Shared crop includes the full silhouette and all joint layers.
union=base0.getchannel('A')
for p in parts0.values(): union=Image.fromarray(np.maximum(np.asarray(union),np.asarray(p.getchannel('A'))).astype('uint8'))
bbox=union.getbbox(); left,top,right,bottom=bbox
scale=510/(bottom-top)
CW,CH=round((right-left)*scale),round((bottom-top)*scale)
def prep(im):return im.crop(bbox).resize((CW,CH),Image.Resampling.LANCZOS)
base=prep(base0)
parts={k:prep(v) for k,v in parts0.items()}
def point(x,y):return ((x-left)*scale,(y-top)*scale)
pivots={'Lshoulder':point(400,300),'Lelbow':point(340,490),'Lwrist':point(304,760),'Rshoulder':point(615,285),'Relbow':point(700,465),'Rwrist':point(678,750)}
# Move a source cutout from srcPivot to destPivot and rotate clockwise by `deg`.
def transform(layer, srcPivot, destPivot, deg):
 rad=math.radians(deg); co,si=math.cos(rad),math.sin(rad)
 pw,ph=layer.size; px,py=srcPivot; dx,dy=destPivot
 corners=[(co*(x-px)-si*(y-py)+dx,si*(x-px)+co*(y-py)+dy) for x,y in [(0,0),(pw,0),(0,ph),(pw,ph)]]
 minx=math.floor(min(x for x,y in corners)); maxx=math.ceil(max(x for x,y in corners)); miny=math.floor(min(y for x,y in corners)); maxy=math.ceil(max(y for x,y in corners))
 # inverse map output pixel -> input pixel, with output origin at minx,miny
 c=px-co*dx-si*dy+co*minx+si*miny
 f=py+si*dx-co*dy-si*minx+co*miny
 return layer.transform((maxx-minx,maxy-miny),Image.Transform.AFFINE,(co,si,c,-si,co,f),resample=Image.Resampling.BICUBIC), (minx,miny)
def rotate_point(p,pivot,deg):
 x,y=p;cx,cy=pivot;r=math.radians(deg);c,s=math.cos(r),math.sin(r)
 return (cx+c*(x-cx)-s*(y-cy),cy+s*(x-cx)+c*(y-cy))
def paste_part(dst,key,angle,src_pivot,dest_pivot):
 layer,pos=transform(parts[key],src_pivot,dest_pivot,angle)
 dst.alpha_composite(layer,(round(pos[0]),round(pos[1])))

def character(t):
 out=base.copy()
 # Calm breathing sway through whole cutout, plus independently articulated shoulder/elbow beats.
 breath=2.0*math.sin(2*math.pi*t/3.8)
 # Image-left arm rests, then lifts slightly in the clue/thinking beats.
 Lshoulder=pivots['Lshoulder']; Lelbow=pivots['Lelbow']; Lwrist=pivots['Lwrist']
 la=2+3*math.sin(t*1.6)
 if 17<t<29:la=-9
 elif 29<=t<36:la=-3
 L_elbow= -4+5*math.sin(t*1.3)
 Le=rotate_point(Lelbow,Lshoulder,la)
 Lw=rotate_point(Lwrist,Lshoulder,la)
 paste_part(out,'armL_upper',la,Lshoulder,Lshoulder)
 paste_part(out,'armL_fore',la+L_elbow,Lelbow,Le)
 paste_part(out,'armL_hand',la+L_elbow,Lwrist,Lw)
 # Image-right arm: tentative lift, think, then reach toward the console and settle.
 Rshoulder=pivots['Rshoulder']; Relbow=pivots['Relbow']; Rwrist=pivots['Rwrist']
 if 8<t<15:
  u=(t-8)/7; ra=16*math.sin(u*math.pi/2); re=-14*u
 elif 15<=t<24:
  ra=10+3*math.sin(t*1.2); re=-12
 elif 24<=t<29:
  u=(t-24)/5; ra=10+7*u; re=-12-2*u
 elif 29<=t<37:
  ra=17+1.4*math.sin(t*2.2); re=-14+1.2*math.sin(t*1.6)
 elif 37<=t<41:
  u=(t-37)/4; ra=17*(1-u); re=-14*(1-u)
 else:
  ra=2*math.sin(t*1.4); re=-3
 Re=rotate_point(Relbow,Rshoulder,ra); Rw=rotate_point(Rwrist,Rshoulder,ra)
 Rw2=rotate_point(Rw,Re,re)
 paste_part(out,'armR_upper',ra,Rshoulder,Rshoulder)
 paste_part(out,'armR_fore',ra+re,Relbow,Re)
 paste_part(out,'armR_hand',ra+re,Rwrist,Rw2)
 # gentle breathing offset (tiny, not intended as a walk cycle)
 return out

room=Image.open(D/'new-puzzle-room.png').convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
font=ImageFont.truetype('deadly-puzzle/font/HindSiliguri-Regular.ttf',24)
small=ImageFont.truetype('deadly-puzzle/font/HindSiliguri-Regular.ttf',17)
subs=[(0,3.2,'মৃত্যুর ধাঁধা','THE DEADLY PUZZLE'),(3.2,8.2,'অরিফ কাচের বাক্সটার সামনে দাঁড়িয়ে ছিল।',''),(8.2,13.1,'তিনটি বোতাম—আগুন, পানি, আর অন্ধকার।',''),(13.1,18.5,'ভুলটি চাপলেই দরজা চিরতরে বন্ধ হয়ে যাবে।',''),(18.5,23.5,'দেয়ালে লেখা ছিল, মুক্তির পথ লুকিয়ে আছে প্রশ্নের মধ্যেই।',''),(23.5,27.8,'অরিফ গভীর শ্বাস নিল।',''),(27.8,31.2,'কিন্তু ঘড়িতে তখন মাত্র চল্লিশ সেকেন্ড।','৪০ সেকেন্ড'),(31.2,35.6,'কাচে প্রতিফলিত চিহ্নগুলোর ছায়া উল্টো!',''),(35.6,39.2,'কালো চিহ্নটাই ছিল আসল সংকেত।',''),(39.2,42.4,'অরিফ সেটি চাপল। ঘরের আলো নিভে গেল।',''),(42.4,45,'বাক্স খুলল—দরজার ওপাশে কি মুক্তি?','চলবে…')]

def draw_center(d,y,text,f,fill=(255,248,228,255),stroke=2):
 b=d.textbbox((0,0),text,font=f,stroke_width=stroke); d.text(((W-(b[2]-b[0]))//2,y),text,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0,255))
def render(t):
 # micro push-in gives depth while preserving the background plate.
 z=1.0+.025*t/DUR; bw,bh=round(W*z),round(H*z); bg=room.resize((bw,bh),Image.Resampling.BICUBIC); ox=(bw-W)//2;oy=(bh-H)//2
 frame=bg.crop((ox,oy,ox+W,oy+H)).convert('RGBA')
 # Light pulse on the chosen button.
 centers=[(128,812),(270,812),(414,812)]; active=2 if t>35.5 else (1 if 28<t<31 else -1)
 glow=Image.new('RGBA',(W,H),(0,0,0,0));gd=ImageDraw.Draw(glow)
 if active>=0:
  x,y=centers[active];a=int(60+30*(.5+.5*math.sin(t*6)));gd.ellipse((x-42,y-42,x+42,y+42),fill=[(255,34,38,a),(30,110,255,a),(225,245,255,a)][active])
 frame=Image.alpha_composite(frame,glow.filter(ImageFilter.GaussianBlur(16)))
 rig=character(t)
 # Scale the assembled puppet and place it at the left of the chamber.
 char=rig.resize((CW,CH),Image.Resampling.LANCZOS)
 x=13+int(4*math.sin(t*.6)); y=H-CH-126+int(2*math.sin(t*2.0))
 frame.alpha_composite(char,(x,y))
 d=ImageDraw.Draw(frame,'RGBA')
 if t<3.2:
  d.rounded_rectangle((55,98,485,210),radius=16,fill=(1,12,24,210),outline=(75,220,240,235),width=2);draw_center(d,112,'মৃত্যুর ধাঁধা',ImageFont.truetype('deadly-puzzle/font/HindSiliguri-Regular.ttf',40));draw_center(d,165,'THE DEADLY PUZZLE',small,(98,230,244,255),1)
 else:
  d.rounded_rectangle((20,30,520,76),radius=10,fill=(1,12,24,175),outline=(75,220,240,190),width=1);d.text((34,37),'অধ্যায় ১  •  তিনটি বোতাম',font=small,fill=(235,249,250,255),stroke_width=1,stroke_fill=(0,0,0,255))
 caption,extra=next(((s,e) for a,b,s,e in subs if a<=t<b),('', ''))
 if caption:
  words=caption.split();lines=[];cur=''
  for word in words:
   cand=(cur+' '+word).strip()
   if d.textbbox((0,0),cand,font=font)[2]>W-50 and cur:lines.append(cur);cur=word
   else:cur=cand
  if cur:lines.append(cur)
  lines=lines[:2];bh=39*len(lines)+18
  d.rounded_rectangle((18,H-bh-18,W-18,H-18),radius=11,fill=(0,0,0,205),outline=(65,210,232,225),width=1)
  for j,line in enumerate(lines):draw_center(d,H-bh-10+j*39,line,font)
  if extra:draw_center(d,83,extra,small,(255,224,112,255),1)
 return frame.convert('RGB')

ff=imageio_ffmpeg.get_ffmpeg_exe(); silent=D/'cutout-motion-silent.mp4'; out=D/'the-deadly-puzzle-cutout-motion.mp4'
cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','19',str(silent)]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*DUR):p.stdin.write(render(i/FPS).tobytes())
p.stdin.close();rc=p.wait()
if rc:raise SystemExit(f'video render error: {rc}')
# Preserve the selected Bangla narration/mix from the approved 45-second remake.
source=D/'the-deadly-puzzle-remake.mp4'; audio=D/'cutout-motion-audio.m4a'
subprocess.run([ff,'-y','-loglevel','error','-i',str(source),'-vn','-c:a','aac','-b:a','160k',str(audio)],check=True)
subprocess.run([ff,'-y','-loglevel','error','-i',str(silent),'-i',str(audio),'-map','0:v:0','-map','1:a:0','-t','45','-c:v','copy','-c:a','copy','-movflags','+faststart',str(out)],check=True)
subprocess.run([ff,'-v','error','-i',str(out),'-f','null','-'],check=True)
for sec in [9,18,28,33,40]:subprocess.run([ff,'-y','-loglevel','error','-ss',str(sec),'-i',str(out),'-frames:v','1','-update','1',str(D/f'cutout-review-{sec}.png')],check=True)
print(f'Wrote and decoded {out}')
