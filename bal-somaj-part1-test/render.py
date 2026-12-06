"""8 second approval test: dressed articulated figures, first hook, speech-driven mouth."""
from pathlib import Path
import math,subprocess,wave
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent; W,H=540,960;FPS=24;D=8;SR=24000;FF=imageio_ffmpeg.get_ffmpeg_exe()
with wave.open(str(P/'tanvir-hook.wav'),'rb') as f:
 assert f.getframerate()==SR and f.getnchannels()==1 and f.getsampwidth()==2
 V=np.frombuffer(f.readframes(f.getnframes()),dtype='<i2').astype('float32')/32768
face=hb.Face((P/'HindSiliguri-Regular.ttf').read_bytes())
def shaped(s,size=32,color=(255,255,255,255)):
 ft=freetype.Face(str(P/'HindSiliguri-Regular.ttf'));ft.set_pixel_sizes(0,size);font=hb.Font(face);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font);buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf)
 im=Image.new('RGBA',(1000,100));x=5*64;y=66*64
 for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  ft.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER);slot=ft.glyph;b=slot.bitmap
  if b.width and b.rows:
   a=np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width];mask=Image.fromarray(a,'L');ink=Image.new('RGBA',mask.size,color);ink.putalpha(mask);im.alpha_composite(ink,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 return im.crop(im.getbbox())
cap1=shaped('মাদারচোদ...',40,(126,238,219,255));cap2=shaped('তুই ভুল পেনড্রাইভটা দিয়েছিস?',32)
# Painted 540x960 set; final output is upscaled to 1080x1920.
bg=Image.new('RGB',(W,H));pix=bg.load()
for y in range(H):
 for x in range(W):
  glow=max(0,1-math.hypot(x-270,(y-210)*.8)/650);pix[x,y]=(int(26+55*glow),int(20+31*glow),int(37+24*glow))
d=ImageDraw.Draw(bg);d.rectangle((0,655,540,960),fill=(54,36,42));d.polygon([(0,710),(540,710),(540,960),(0,960)],fill=(61,42,42))
# Gold vanity mirror and decorative bulbs.
d.rounded_rectangle((210,135,496,575),radius=28,fill=(45,39,49),outline=(185,139,73),width=9);d.rounded_rectangle((226,153,480,552),radius=18,fill=(96,77,76),outline=(220,169,93),width=3)
d.polygon([(230,535),(230,173),(340,157)],fill=(115,92,87))
for y in range(167,557,55):
 for x in (214,492):d.ellipse((x-7,y-7,x+7,y+7),fill=(255,218,139))
for x in range(245,480,52):d.ellipse((x-7,140,x+7,154),fill=(255,218,139))
d.rectangle((145,602,540,635),fill=(91,52,44),outline=(218,160,94),width=4);d.rectangle((165,635,185,710),fill=(60,37,39));d.rectangle((510,635,530,710),fill=(60,37,39))
for x in range(0,550,45):d.arc((x-35,20,x+35,115),0,170,fill=(209,146,62),width=5);d.ellipse((x-6,61,x+6,73),fill=(245,183,79))
# Laptop is independent from the actors and remains readable at close view.
d.rounded_rectangle((294,498,419,584),radius=5,fill=(22,28,37),outline=(180,161,142),width=3);d.rounded_rectangle((304,508,409,573),radius=3,fill=(54,78,90));d.rectangle((341,519,374,549),fill=(232,203,126));d.rectangle((337,515,378,525),fill=(232,203,126));d.text((307,553),'FINAL_ROAST_2009',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',8),fill='white');d.polygon([(294,584),(419,584),(438,598),(279,598)],fill=(153,145,144))

def energy(t):
 k=int(t*SR);a=V[max(0,k-480):min(len(V),k+480)];return float(np.sqrt(np.mean(a*a))) if len(a) else 0

def actor(im,name,x,y,scale,phase=0,walking=0,mouth=0,blink=False,gesture=0,bob=0):
 c=rig.draw(name,phase,walking,mouth,blink,gesture,bob);c=c.resize((round(c.width*scale),round(c.height*scale)),Image.Resampling.LANCZOS);im.alpha_composite(c,(round(x),round(y)))
def frame(t):
 im=bg.convert('RGBA');d=ImageDraw.Draw(im,'RGBA')
 # Continuous small idle movement in the listening groom and two friends.
 actor(im,'Sakib',292,275,.72,bob=1.7*math.sin(t*2),blink=abs((t%3)-1.4)<.08,gesture=t>5.2)
 actor(im,'Masud',206,364,.59,bob=1.5*math.sin(t*1.8+.8),blink=abs((t%4)-2.4)<.08)
 actor(im,'Roni',347,380,.58,bob=1.5*math.sin(t*2.1+1.5),blink=abs((t%4)-3.1)<.08)
 # His body travels at the stance-speed of each planted shoe in the walking rig.
 stop=1.45;x=-85+97.5*min(t,stop);walk=1 if t<stop else 0;phase=t/1.2;voice=energy(t);mouth=0 if voice<.011 else (2 if voice>.055 else 1)
 d.ellipse((x+75,726,x+163,737),fill=(8,7,12,95))
 actor(im,'Tanvir',x,413,.65,phase=phase,walking=walk,mouth=mouth,blink=abs((t%3.1)-2.5)<.07,gesture=2.1<t<4.2 or 5.6<t<6.7,bob=2*math.sin(2*math.pi*t/.6)*walk+1.4*math.sin(t*2)*(1-walk))
 # A short hard punch-in on the opening expletive, then the wider ensemble.
 if .30<=t<1.0:im=im.crop((0,115,432,883)).resize((W,H),Image.Resampling.LANCZOS)
 if .25<t<4.25:
  d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((20,804,520,910),radius=14,fill=(10,10,18,225),outline=(193,155,95,255),width=2)
  a=cap1 if t<2.1 else cap2
  # Dark outline around shaped Bangla subtitles.
  mask=a.getchannel('A');outline=mask.filter(ImageFilter.MaxFilter(5));black=Image.new('RGBA',a.size,(0,0,0,255));black.putalpha(outline);xx=(W-a.width)//2;yy=835;im.alpha_composite(black,(xx,yy));im.alpha_composite(a,(xx,yy))
 return im.convert('RGB')
def main():
 n=D*SR;a=np.zeros(n,dtype='float32');a[:len(V)]=V*.9
 # A short scratch lands after the whispered question; the score is absent throughout the hook.
 rng=np.random.default_rng(2009);t=np.arange(int(.22*SR))/SR;scratch=rng.normal(0,1,len(t))*np.exp(-t*22)*.12*np.sin(2*np.pi*(650*t-1700*t*t));j=int(4.35*SR);a[j:j+len(t)]+=scratch
 with wave.open(str(P/'mix.wav'),'wb') as f:f.setparams((1,2,SR,n,'NONE','not compressed'));f.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
 out=P.parent/'bal-somaj-part1-motion-test-1080x1920.mp4';cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(out)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(D*FPS):
  p.stdin.write(frame(n/FPS).tobytes())
  if n%48==0:print('Rendered',n/FPS,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
