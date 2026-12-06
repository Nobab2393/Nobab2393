"""Approval test only, not the full episode. Articulated figures; synthetic score/effects."""
from pathlib import Path
import math, subprocess, wave
import numpy as np
from PIL import Image,ImageDraw,ImageOps,ImageFilter
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent;ROOT=P.parent;OUT=ROOT/'303-part2-cinematic-motion-test-1080x1920.mp4'
W,H,FPS,D,SR=1080,1920,24,9.5,24000
GROUND=1408;START=-80;SPEED=210;PERIOD=1.2;STRIDE=SPEED*PERIOD;STOP=2.4;SPEECH=2.65
FF=imageio_ffmpeg.get_ffmpeg_exe();BG=ImageOps.fit(Image.open(P/'daylight-bedroom.png').convert('RGBA'),(W,H),Image.Resampling.LANCZOS)
with wave.open(str(P/'tamim-part2-line.wav'),'rb') as w:
 assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2)
 VOICE=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32)/32768

def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def mix(a,b,k):return a+(b-a)*k
def blend(a,b,k):return (mix(a[0],b[0],k),mix(a[1],b[1],k))
def win(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
def bodyx(t):
 if t<=STOP:return START+SPEED*t
 u=clamp((t-STOP)/.30)
 return START+SPEED*STOP+SPEED*.30*(u-u*u+u*u*u/3)

def stance(anchor,q):
 if q<.15:return anchor,GROUND,math.radians(-16*(1-ease(q/.15)))
 if q<.48:return anchor,GROUND,0.
 a=math.radians(19*ease((q-.48)/.12));return anchor+62-62*math.cos(a),GROUND-62*math.sin(a),a

def foot(t,side):
 off=0 if side==0 else .5;z=t/PERIOD+off;k=math.floor(z+1e-9);ph=z-k;anchor=START+(k-off)*STRIDE+50
 if ph<.60:return (*stance(anchor,ph),'stance')
 u=(ph-.60)/.40;hx,hy,a=stance(anchor,.60)
 return mix(hx,anchor+STRIDE,ease(u)),mix(hy,GROUND,ease(u))-50*math.sin(math.pi*u)**1.1,mix(a,math.radians(-16),ease(u)),'swing'
def stopped_foot(t,side):
 if t<STOP:return foot(t,side)
 hx,hy,a,_=foot(STOP,side);p=ease((t-STOP)/.24);angle=mix(a,0,p)
 if side==0:return hx,GROUND,angle,'stance'
 toe=hx+62*math.cos(a);return toe-62*math.cos(angle),GROUND-62*math.sin(angle),angle,'stance'
def geometry(p):
 hx,hy,a,_=p;c=math.cos(a);s=math.sin(a)
 heel=(hx,hy);toe=(hx+62*c,hy+62*s);ankle=(hx+12*c+18*s,hy+12*s-18*c)
 return ankle,(heel,toe)

def blink(t):
 for center in (2.57,5.3,8.28):
  a=abs(t-center)
  if a<.065:return 2
  if a<.13:return 1
 return 0
def mouth(t):
 u=t-SPEECH
 if not 0<=u<len(VOICE)/SR:return 0
 k=int(u/.1);q=VOICE[int(k*.1*SR):int((k+1)*.1*SR)];rms=float(np.sqrt(np.mean(q*q))) if len(q) else 0
 return 0 if rms<.009 else (2 if k%2==0 else 1)

# Bengali text is shaped with HarfBuzz rather than naïve glyph placement.
FONT=P/'HindSiliguri-Regular.ttf';HBF=hb.Face(FONT.read_bytes())
def text(s,color=(255,255,255,255),size=54):
 face=freetype.Face(str(FONT));face.set_pixel_sizes(0,size);font=hb.Font(HBF);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font);buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf)
 im=Image.new('RGBA',(1400,160));x=20*64;y=100*64
 for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  face.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER|freetype.FT_LOAD_TARGET_NORMAL);slot=face.glyph;b=slot.bitmap
  if b.width and b.rows:
   mask=Image.fromarray(np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width],'L');p=Image.new('RGBA',mask.size,color);p.putalpha(mask);im.alpha_composite(p,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 bb=im.getbbox();return im.crop(bb) if bb else im
CAP1=text('আজ প্রথমবার… দিনের আলোয়');CAP2=[text('দরজায়',rig.COLOURS['Tamim']),text('টোকা পড়ল।')];CLOCK=text('বিকেল ৩:০৩',size=32)

def subtitle(im):
 d=ImageDraw.Draw(im);d.rounded_rectangle((96,1668,984,1825),18,fill=(2,6,11,225),outline=(65,104,118,255),width=3)
 im.alpha_composite(CAP1,((W-CAP1.width)//2,1685));total=CAP2[0].width+16+CAP2[1].width;x=(W-total)//2
 im.alpha_composite(CAP2[0],(x,1750));im.alpha_composite(CAP2[1],(x+CAP2[0].width+16,1750))

# Small moving fog elements and dust add atmosphere over the still plate.
fog=Image.new('RGBA',(660,250));fd=ImageDraw.Draw(fog)
for i in range(7):fd.ellipse((i*75,80+(i%3)*22,i*75+240,190+(i%3)*12),fill=(133,177,174,11))
fog=fog.filter(ImageFilter.GaussianBlur(32))
rng=np.random.default_rng(303);DUST=[(float(rng.uniform(250,790)),float(rng.uniform(280,1290)),float(rng.uniform(.5,2.0)),float(rng.uniform(0,6.2))) for _ in range(52)]

def frame(t):
 im=BG.copy();im.alpha_composite(fog,(int(-240+30*t),1215));im.alpha_composite(fog,(int(570-20*t),1370));d=ImageDraw.Draw(im,'RGBA')
 # Dust parallax beneath the window light: independent of character motion.
 for x,y,r,p in DUST:
  dx=7*math.sin(t*.35+p);dy=(y+10*math.sin(t*.5+p));d.ellipse((x+dx-r,dy-r,x+dx+r,dy+r),fill=(205,222,201,55))
 x=bodyx(t);moving=1-ease((t-STOP)/.32);phase=(t/PERIOD)%1
 bob=6*math.cos(4*math.pi*(phase-.15))*moving;breath=2.5*math.sin(2*math.pi*t/2.5)
 surprise=ease((t-7.20)/.14)*(1-.35*ease((t-8.65)/.65));recoil=-17*surprise
 hip=(x+recoil,GROUND-272+bob+breath*.2);shoulder=(hip[0],hip[1]-185)
 p0=stopped_foot(t,0);p1=stopped_foot(t,1);f0,g0=geometry(p0);f1,g1=geometry(p1)
 # Arms swing opposite the same-side leg, then shift to a cautious speaking pose.
 swing=math.cos(2*math.pi*t/PERIOD)*moving
 e0=(hip[0]-70+52*swing,shoulder[1]+85);h0=(hip[0]-100+78*swing,shoulder[1]+170)
 e1=(hip[0]+70-52*swing,shoulder[1]+85);h1=(hip[0]+100-78*swing,shoulder[1]+170)
 talk=win(t,3.05,3.4,6.2,6.5);e1=blend(e1,(hip[0]+95,shoulder[1]+63),talk);h1=blend(h1,(hip[0]+145,shoulder[1]+110+8*math.sin(t*3)),talk)
 # Audible knocks cause an eased flinch and an apprehensive glance toward the door.
 e0=blend(e0,(hip[0]-95,shoulder[1]+45),surprise);h0=blend(h0,(hip[0]-125,shoulder[1]-25),surprise)
 e1=blend(e1,(hip[0]+95,shoulder[1]+45),surprise);h1=blend(h1,(hip[0]+125,shoulder[1]-25),surprise)
 look=14*surprise;head_bob=-bob*.7+2*math.sin(t*2.1);scarf=8*math.sin(t*2*math.pi/PERIOD-math.pi/2)*moving+2*math.sin(t*1.7)
 # Cast shadow belongs to the character and moves with him.
 d.ellipse((hip[0]-73,GROUND+5,hip[0]+96,GROUND+30),fill=(0,0,0,105))
 actor=Image.new('RGBA',(W,H));rig.draw(actor,hip,[f1,f0],[(e0,h0),(e1,h1)],'Tamim',blink(t),mouth(t),'fear' if surprise>.3 else 'neutral',look,head_bob,scarf,foot_geom=[g1,g0],walking=False)
 # Tamim holds the paused phone; the prop follows the moving hand.
 ad=ImageDraw.Draw(actor);bx,by=h0;ad.rounded_rectangle((bx-19,by-4,bx+19,by+56),6,fill=(7,16,20),outline=(170,188,189),width=3);ad.rectangle((bx-13,by+3,bx+13,by+41),fill=(126,147,147))
 # Door frame masks the character until he has physically entered the room.
 mask=Image.new('L',(W,H),0);ImageDraw.Draw(mask).rectangle((54,0,W,H),fill=255);actor.putalpha(Image.composite(actor.getchannel('A'),Image.new('L',(W,H)),mask));im.alpha_composite(actor)
 # Clock is a separate prop over the daylight plate, showing 3:03 PM.
 d=ImageDraw.Draw(im);cx,cy,r=270,360,64;d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(19,29,35),outline=(177,192,192),width=5)
 for i in range(12):
  a=2*math.pi*i/12;d.line((cx+48*math.sin(a),cy-48*math.cos(a),cx+56*math.sin(a),cy-56*math.cos(a)),fill=(210,220,217),width=3)
 d.line((cx,cy,cx+43*math.sin(math.pi/10),cy-43*math.cos(math.pi/10)),fill=(235,235,225),width=4);d.line((cx,cy,cx+30,cy+1),fill=(235,235,225),width=4);a=2*math.pi*t/60;d.line((cx,cy,cx+43*math.sin(a),cy-43*math.cos(a)),fill=(200,210,205),width=2);im.alpha_composite(CLOCK,(cx-CLOCK.width//2,cy+75))
 # Separate shots with fixed framing; no moving camera substitutes for animation.
 if 2.7<=t<7.2:im=im.crop((55,100,1025,1824)).resize((W,H),Image.Resampling.LANCZOS)
 elif t>=7.2:im=im.crop((95,165,985,1747)).resize((W,H),Image.Resampling.LANCZOS)
 if SPEECH+.15<=t<SPEECH+4.44:subtitle(im)
 return im.convert('RGB')

def audio():
 n=int(D*SR);a=np.zeros(n,dtype=np.float32);j=int(SPEECH*SR);a[j:j+len(VOICE)]+=VOICE*.86
 # Very low minor-key tension score, ducked below speech; no recorded music.
 t=np.arange(n)/SR;env=np.minimum(1,t/1.2)*np.minimum(1,(D-t)/.7)
 score=(np.sin(2*math.pi*55*t)+.32*np.sin(2*math.pi*65.406*t+.4)+.22*np.sin(2*math.pi*82.407*t+1.3))*(.0035+.0012*np.sin(2*math.pi*.13*t))*env;a+=score.astype(np.float32)
 def add(at,v):
  j=round(at*SR);a[j:j+len(v)]+=v.astype(np.float32)
 # Regular heel impacts while walking.
 for at in (.6,1.2,1.8,2.4):
  tt=np.arange(int(.09*SR))/SR;add(at,.045*np.exp(-tt*45)*np.sin(2*np.pi*135*tt))
 # Identical knock envelope and 0.65-second spacing, reused at every knock.
 tt=np.arange(int(.16*SR))/SR;k=.14*np.exp(-tt*28)*(.8*np.sin(2*np.pi*108*tt)+.14*np.sin(2*np.pi*390*tt))
 for at in (7.20,7.85,8.50):add(at,k)
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())

def main():
 audio();cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(OUT)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(round(D*FPS)):
  p.stdin.write(frame(n/FPS).tobytes())
  if n%48==0:print('rendered',n/FPS,flush=True)
 p.stdin.close();rc=p.wait()
 if rc:raise RuntimeError('encoder failure')
 print('finished',OUT,flush=True)
if __name__=='__main__':main()
