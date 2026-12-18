from PIL import Image, ImageOps, ImageDraw, ImageFont, ImageFilter
import math, subprocess, wave, array, imageio_ffmpeg
W,H=810,1440; fps=30; duration=10; ff=imageio_ffmpeg.get_ffmpeg_exe(); base='animation-sample/'
bg=ImageOps.fit(Image.open(base+'city-background.png').convert('RGB'),(W,H)); bg=Image.blend(bg,Image.new('RGB',(W,H),(23,37,52)),.13)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',27);small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19)
def smooth(v):
 v=max(0,min(1,v));return v*v*(3-2*v)
def stroke(d,pts,col,width,outline=(31,35,44)):
 pts=[tuple(map(int,p)) for p in pts]
 for c,w in [(outline,width+6),(col,width)]:
  d.line(pts,fill=c,width=w,joint='curve')
  for x,y in pts:d.ellipse((x-w//2,y-w//2,x+w//2,y+w//2),fill=c)
def ellipse(d,box,fill,outline=(31,35,44),width=4):d.ellipse(tuple(map(int,box)),fill=fill,outline=outline,width=width)
def character(t):
 # Transparent full-size layer makes the shadow and body compositing independent.
 im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im)
 # Ease in and out at beginning/end of the crossing; no sliding after stop.
 # Acceleration and braking determine body position and movement intensity.
 def body_x(v):
  return 165+335*smooth(v/4.2)
 move=smooth(min(t/4.2,1)); x=body_x(t); period=.96; phase=2*math.pi*t/period
 fade=smooth(t/.35)*(1-smooth((t-3.6)/.6)); s=math.sin(phase)*fade
 ground=1138; bob=(1-math.cos(phase*2))*3*fade; y=ground-bob
 shadow=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(shadow);sd.ellipse((x-83,ground-26,x+96,ground+1),fill=(6,14,20,105));shadow=shadow.filter(ImageFilter.GaussianBlur(10));im.alpha_composite(shadow)
 d=ImageDraw.Draw(im)
 # Back leg and front leg, each with separately moving knee and ankle.
 for side,c in [(-1,(42,65,88)),(1,(54,78,102))]:
  hip=(x+side*20,y-171)
  # A stance foot moves backward relative to the translating body, while
  # the opposite foot lifts and advances. Solve each knee with two-bone IK.
  # World-space locked stance; swing interpolates from the last planted
  # location to the next. A short settle at the end returns to neutral.
  offset=0 if side==1 else .5
  z=t/period+offset; cycle=math.floor(z); cycle_pos=z-cycle; stance=.62
  def plant(k):
   landing=(k-offset)*period
   midpoint=landing+period*stance*.5
   return body_x(midpoint)+side*20
  if cycle_pos<stance:
   foot_x=plant(cycle); lift=0
  else:
   u=(cycle_pos-stance)/(1-stance); foot_x=plant(cycle)+(plant(cycle+1)-plant(cycle))*smooth(u); lift=22*math.sin(math.pi*u)
  settle=smooth((t-3.6)/.6); start=smooth(t/.3)
  foot_x=(x+side*20)*(1-start)+foot_x*start
  foot_x=foot_x*(1-settle)+(x+side*20)*settle
  lift*=start*(1-settle)
  ankle=(foot_x,ground-30-lift)
  dx=ankle[0]-hip[0];dy=ankle[1]-hip[1];dist=max(1,math.hypot(dx,dy))
  # Knee follows a stable two-link geometry; cap unreachable poses.
  effective=min(dist,148); bend=math.sqrt(max(0,75**2-(effective/2)**2))*.45
  knee=((hip[0]+ankle[0])/2+dy/dist*bend*side,(hip[1]+ankle[1])/2-dx/dist*bend*side)
  stroke(d,[hip,knee,ankle],c,27); ax,ay=ankle
  d.rounded_rectangle((ax-20,ay-13,ax+38,ay+14),radius=12,fill=(37,39,48),outline=(23,28,36),width=4)
  d.line((ax-12,ay+8,ax+34,ay+8),fill=(195,191,173),width=4)
 # Rear arm
 shoulder=(x-46,y-310);elbow=(x-62-20*s,y-256);hand=(x-55-28*s,y-213)
 stroke(d,[shoulder,elbow,hand],(57,107,127),26);ellipse(d,(hand[0]-12,hand[1]-12,hand[0]+12,hand[1]+12),(204,148,113),width=3)
 # torso, tailored jacket, scarf
 d.polygon([(x-45,y-325),(x-25,y-333),(x+25,y-333),(x+45,y-325),(x+47,y-287),(x+40,y-230),(x+37,y-170),(x-37,y-170),(x-40,y-230),(x-47,y-287)],fill=(60,117,137),outline=(29,42,50),width=5)
 d.polygon([(x-42,y-317),(x-15,y-326),(x,y-280),(x-23,y-246)],fill=(77,146,161));d.polygon([(x+35,y-317),(x+13,y-326),(x,y-280),(x+19,y-246)],fill=(49,99,116))
 d.line((x,y-278,x,y-175),fill=(33,73,88),width=4)
 for dy in [230,205,182]:ellipse(d,(x-2,y-dy-2,x+2,y-dy+2),(223,197,143),width=1)
 d.rounded_rectangle((x-42,y-219,x-15,y-198),5,outline=(34,75,90),width=3)
 # Neck and head
 head=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(head)
 d.rounded_rectangle((x-15,y-351,x+15,y-313),8,fill=(195,137,101),outline=(42,35,36),width=4)
 ellipse(d,(x-52,y-436,x+52,y-334),(213,158,121),width=5)
 ellipse(d,(x-57,y-389,x-41,y-368),(201,140,103),width=3);ellipse(d,(x+41,y-389,x+57,y-368),(201,140,103),width=3)
 d.pieslice((x-53,y-450,x+54,y-365),185,350,fill=(37,37,43))
 d.polygon([(x-50,y-407),(x-45,y-431),(x-15,y-445),(x+23,y-440),(x+47,y-420),(x+49,y-397),(x+30,y-410),(x+14,y-424),(x-1,y-410),(x-25,y-417)],fill=(37,37,43))
 d.line((x-38,y-424,x-10,y-435,x+11,y-430),fill=(70,67,70),width=4)
 # eyes and blinks
 blink=(t%3.2<.10 or 6.2<t<6.3)
 for ex in [x-20,x+20]:
  d.line((ex-9,y-401,ex+7,y-402),fill=(69,46,43),width=4)
  if blink:d.arc((ex-8,y-389,ex+8,y-380),5,170,fill=(43,36,36),width=3)
  else:
   ellipse(d,(ex-8,y-392,ex+8,y-379),(246,234,219),width=2);ellipse(d,(ex-3,y-391,ex+3,y-381),(48,43,42),width=1)
 d.arc((x-10,y-370,x+13,y-353),5,160,fill=(112,64,57),width=3)
 # Scale the oversized original head and anchor it to the neck.
 crop=head.crop((int(x-70),int(y-460),int(x+70),int(y-320)))
 crop=crop.resize((112,112),Image.Resampling.LANCZOS)
 im.alpha_composite(crop,(int(x-56),int(y-438)))
 d=ImageDraw.Draw(im)
 # Front arm moves from walking swing into an articulated wave.
 up=smooth((t-4.25)/.65);wave=math.sin((t-4.9)*5.2)*15*smooth((t-4.85)/.3)
 shoulder=(x+44,y-310); elbow=(x+52+16*s+(12)*up,y-258-72*up); wrist=(x+48+25*s+34*up+wave*up,y-210-161*up)
 stroke(d,[shoulder,elbow],(75,136,150),29);stroke(d,[elbow,wrist],(204,148,113),19)
 hx,hy=wrist;ellipse(d,(hx-13,hy-15,hx+13,hy+14),(218,165,125),width=3)
 if up>.8:
  for shift in [-9,-3,3,9]:d.line((hx+shift,hy-9,hx+shift+2,hy-23),fill=(218,165,125),width=5)
 return im
# Soft original ambient notes under the short sample.
sr=24000; samples=array.array('h')
for i in range(duration*sr):
 t=i/sr; fade=min(1,t/.8,(duration-t)/1.0); notes=[220,277.18,329.63,440];v=sum(math.sin(2*math.pi*n*t)*(.12 if j<3 else .025) for j,n in enumerate(notes));v*=.05*fade*(.85+.15*math.sin(2*math.pi*.18*t));samples.append(int(32767*v))
with wave.open(base+'ambient.wav','wb') as a:a.setnchannels(1);a.setsampwidth(2);a.setframerate(sr);a.writeframes(samples.tobytes())
cmd=[ff,'-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-i',base+'ambient.wav','-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',base+'natural-walk-and-wave-1080x1920.mp4']
p=subprocess.Popen(cmd,stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
for frame in range(fps*duration):
 t=frame/fps;scene=bg.convert('RGBA');scene.alpha_composite(character(t));d=ImageDraw.Draw(scene)
 d.rounded_rectangle((32,34,372,108),radius=14,fill=(12,24,35,190));d.text((49,44),'WALK & WAVE',font=f,fill=(250,240,216));d.text((50,78),'Improved walking movement',font=small,fill=(181,220,218));p.stdin.write(scene.convert('RGB').tobytes())
p.stdin.close();assert p.wait()==0
