from PIL import Image,ImageDraw,ImageFont
import math,subprocess,imageio_ffmpeg
W,H=540,960; fps=24; d=8
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
ff=imageio_ffmpeg.get_ffmpeg_exe();out='animation-sample/walk-and-wave-1080x1920.mp4'
p=subprocess.Popen([ff,'-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE,stderr=subprocess.DEVNULL)
def line(draw,pts,fill,width):
 draw.line(pts,fill=fill,width=width,joint='curve')
 for x,y in pts:draw.ellipse((x-width/2,y-width/2,x+width/2,y+width/2),fill=fill)
for frame in range(d*fps):
 t=frame/fps;im=Image.new('RGB',(W,H),(17,29,47));q=ImageDraw.Draw(im)
 q.ellipse((335,75,455,195),fill=(232,183,118));q.rectangle((0,590,540,960),fill=(32,49,61))
 for x,h in [(0,310),(85,395),(150,280),(236,420),(330,325),(420,375)]:
  q.rectangle((x,590-h,x+85,590),fill=(27,42,59));
  for yy in range(590-h+30,570,65):
   for xx in range(x+16,x+80,30):q.rectangle((xx,yy,xx+8,yy+16),fill=(117,103,83))
 q.rectangle((0,720,540,960),fill=(48,61,66));q.line((0,720,540,720),fill=(113,132,126),width=3)
 for x in range(-100,700,110):q.line((x,830,x+60,830),fill=(93,105,101),width=4)
 x=110+min(t/3.6,1)*180;walk=t<3.6;phase=t*8;bounce=abs(math.sin(phase))*5 if walk else 0;y=590-bounce
 q.ellipse((x-55,710,x+65,725),fill=(28,37,38))
 swing=math.sin(phase)*28 if walk else 0
 # articulated hips, knees, feet
 for sign,col in [(-1,(27,40,58)),(1,(35,53,76))]:
  hip=(x+sign*12,y+35);knee=(x+sign*14+sign*swing*.7,y+90);foot=(x+sign*17+sign*swing,y+143-max(0,sign*math.sin(phase))*12 if walk else y+143)
  line(q,[hip,knee,foot],col,19);q.rounded_rectangle((foot[0]-11,foot[1]-5,foot[0]+22,foot[1]+9),7,fill=(16,22,31))
 # rear arm, torso
 line(q,[(x-25,y-60),(x-35-swing*.35,y-20),(x-38-swing*.4,y+5)],(168,107,76),14)
 q.polygon([(x-27,y-70),(x+24,y-70),(x+34,y+40),(x-31,y+40)],fill=(62,120,137));q.line([(x,y-67),(x,y+35)],fill=(40,87,107),width=3)
 # front arm waves after stopping, with elbow/wrist articulated
 shoulder=(x+24,y-55)
 if t<3.6: elbow=(x+38+swing*.4,y-15);wrist=(x+40+swing*.7,y+8)
 else:
  k=math.sin((t-3.6)*5);elbow=(x+46,y-92);wrist=(x+54+k*15,y-135)
 line(q,[shoulder,elbow,wrist],(181,119,83),14);q.ellipse((wrist[0]-9,wrist[1]-9,wrist[0]+9,wrist[1]+9),fill=(207,148,105))
 # neck, face, hair, blink
 q.rounded_rectangle((x-9,y-85,x+10,y-60),6,fill=(181,119,83));q.ellipse((x-29,y-138,x+30,y-76),fill=(207,148,105));q.pieslice((x-31,y-146,x+31,y-89),180,350,fill=(25,29,34))
 blink=(t%3.5)<.12
 for ex in [x-11,x+12]:
  if blink:q.line((ex-4,y-107,ex+4,y-107),fill=(31,30,30),width=2)
  else:q.ellipse((ex-2,y-110,ex+2,y-104),fill=(31,30,30))
 q.arc((x-8,y-101,x+10,y-90),10,150,fill=(90,52,45),width=2)
 q.text((32,40),'2D PUPPET ANIMATION',font=font,fill=(244,236,220));q.text((32,78),'WALK  /  WAVE',font=font,fill=(125,202,209))
 p.stdin.write(im.tobytes())
p.stdin.close();assert p.wait()==0
