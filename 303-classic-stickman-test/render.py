"""Classic stickman approval test: procedural joint motion, planted feet, native 1080x1920."""
from pathlib import Path
import math,subprocess,wave
import numpy as np
from PIL import Image,ImageDraw
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent;ROOT=P.parent;W,H,FPS,SR=1080,1920,24,24000;D=9.5;GROUND=1480
FF=imageio_ffmpeg.get_ffmpeg_exe();OUT=ROOT/'303-classic-stickman-motion-test-1080x1920.mp4';VOICE_START=2.82
with wave.open(str(P/'voice.wav'),'rb') as w:
 assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2);VOICE=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
FONT=P/'HindSiliguri-Regular.ttf';HBF=hb.Face(FONT.read_bytes())
def text(s,size=55,color=(255,255,255,255)):
 face=freetype.Face(str(FONT));face.set_pixel_sizes(0,size);font=hb.Font(HBF);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font);buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf);im=Image.new('RGBA',(1500,160));x=20*64;y=98*64
 for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  face.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER|freetype.FT_LOAD_TARGET_NORMAL);slot=face.glyph;b=slot.bitmap
  if b.width and b.rows:
   mask=Image.fromarray(np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width],'L');p=Image.new('RGBA',mask.size,color);p.putalpha(mask);im.alpha_composite(p,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 box=im.getbbox();return im.crop(box) if box else im
CAP1=text('শহরে একা থাকা মানুষের');CAP2=[text('ভয়',color=rig.COLORS['Tamim']),text('পাওয়ার সময় কোথায়?')]

def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def mix(a,b,k):return a+(b-a)*k
def blend(a,b,k):return (mix(a[0],b[0],k),mix(a[1],b[1],k))
def win(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))

def background():
 im=Image.new('RGBA',(W,H),(23,39,51,255));d=ImageDraw.Draw(im)
 # Flat, uncluttered room with exactly the story props needed.
 d.rectangle((0,0,W,GROUND),(24,41,51));d.rectangle((0,GROUND,W,H),fill=(15,27,35))
 d.line((0,GROUND,W,GROUND),fill=(58,78,87),width=8)
 # Open door at left; corridor light is the only warm feature.
 d.rectangle((0,535,239,GROUND),fill=(131,104,53),outline=(7,15,21),width=12)
 d.rectangle((82,570,227,GROUND-10),fill=(180,140,70))
 d.polygon([(0,520),(73,545),(73,GROUND),(0,GROUND)],fill=(14,28,36),outline=(5,12,18),width=10)
 d.ellipse((50,1030,62,1042),fill=(155,172,178))
 # Single closed flat door at right.
 d.rectangle((809,530,1042,GROUND),fill=(9,20,29),outline=(92,112,119),width=9)
 d.rectangle((834,556,1017,GROUND-22),fill=(27,45,56),outline=(5,13,19),width=7)
 d.rectangle((857,590,995,950),outline=(54,76,84),width=6);d.rectangle((857,1004,995,1405),outline=(54,76,84),width=6)
 d.ellipse((857,1000,875,1018),fill=(167,180,180));d.line((834,GROUND-4,1017,GROUND-4),fill=(190,151,74),width=7)
 return im
BG=background()

def body_x(t):
 if t<2.4:return -90+240*t
 u=clamp((t-2.4)/.30);return -90+240*2.4+240*.30*(u-u*u+u*u*u/3)
def stance(anchor,p):
 L=50
 if p<.15:return anchor,GROUND,math.radians(-16*(1-ease(p/.15)))
 if p<.48:return anchor,GROUND,0.
 a=math.radians(18*ease((p-.48)/.12));return anchor+L-L*math.cos(a),GROUND-L*math.sin(a),a
def walkfoot(t,side):
 u=min(t,2.4);off=.5 if side else 0;z=u/1.2+off;k=math.floor(z+1e-8);ph=z-k;anchor=-90+(k-off)*288+64
 if ph<.6:hx,hy,a=stance(anchor,ph)
 else:
  v=(ph-.6)/.4;sx,sy,sa=stance(anchor,.6);hx=mix(sx,anchor+288,ease(v));hy=mix(sy,GROUND,ease(v))-62*math.sin(math.pi*v)**1.2;a=mix(sa,math.radians(-16),ease(v))
 if t>=2.4:
  q=ease((t-2.4)/.22)
  if side==0:hy=GROUND;a=mix(a,0,q)
  else:toe=hx+50*math.cos(a);a=mix(a,0,q);hx=toe-50*math.cos(a);hy=GROUND-50*math.sin(a)
 c=math.cos(a);s=math.sin(a);heel=(hx,hy);toe=(hx+50*c,hy+50*s);ankle=(hx+10*c+18*s,hy+10*s-18*c)
 return ankle,(heel,toe)

def mouth(t):
 u=t-VOICE_START
 if not 0<=u<len(VOICE)/SR:return 0
 k=int(u/.1);a=VOICE[int(k*.1*SR):int((k+1)*.1*SR)];rms=float(np.sqrt(np.mean(a*a))) if len(a) else 0
 return (1+k%2) if rms>=.009 else 0
def blink(t):
 for b in (2.65,5.35,8.35):
  a=abs(t-b)
  if a<.065:return 2
  if a<.13:return 1
 return 0

def frame(t):
 im=BG.copy();d=ImageDraw.Draw(im);x=body_x(t);moving=1-ease((t-2.4)/.3);phase=(min(t,2.4)/1.2)%1
 bob=7*math.cos(4*math.pi*(phase-.15))*moving;breath=2.3*math.sin(t*2.2);fear=ease((t-7.2)/.16);recoil=16*fear
 hip=(x-recoil,GROUND-299+bob+breath*.4);sh=(hip[0],hip[1]-190);swing=math.cos(2*math.pi*min(t,2.4)/1.2)*moving
 e0=(hip[0]-80+58*swing,sh[1]+95);h0=(hip[0]-110+88*swing,sh[1]+185)
 e1=(hip[0]+80-58*swing,sh[1]+95);h1=(hip[0]+110-88*swing,sh[1]+185)
 talk=win(t,3.1,3.45,6.25,6.60);e1=blend(e1,(hip[0]+93,sh[1]+65),talk);h1=blend(h1,(hip[0]+140,sh[1]+100+8*math.sin(t*3)),talk)
 e1=blend(e1,(hip[0]+90,sh[1]+45),fear);h1=blend(h1,(hip[0]+115+2*math.sin(t*18),sh[1]-10),fear)
 e0=blend(e0,(hip[0]-72,sh[1]+70),fear);h0=blend(h0,(hip[0]-90+2*math.sin(t*15),sh[1]+35),fear)
 f0,g0=walkfoot(t,0);f1,g1=walkfoot(t,1)
 # One shadow for grounded feet. Body motion and anchored soles are independent.
 d.ellipse((x-110,GROUND+4,x+110,GROUND+20),fill=(5,14,20))
 gaze=mix(13,0,ease((t-2.2)/.4));gaze=mix(gaze,14,fear)
 rig.character(im,hip,[f1,f0],[(e0,h0),(e1,h1)],'Tamim',blink(t),mouth(t),'fear' if fear>.3 else 'neutral',gaze,2*math.sin(t*1.8)-bob*.7,4*math.sin(t*3-1),[g1,g0],walking=False)
 # A small moving-in box, held throughout, with no extra character identifier.
 d=ImageDraw.Draw(im);bx,by=h0;d.rectangle((bx-36,by+7,bx+36,by+60),fill=(76,86,88),outline=(5,14,18),width=6);d.line((bx,by+8,bx,by+60),fill=(36,46,49),width=4)
 if VOICE_START+.15<=t<VOICE_START+4.2:
  d.rounded_rectangle((75,1667,1005,1830),18,fill=(3,9,14,245),outline=(101,124,132),width=3)
  im.alpha_composite(CAP1,((W-CAP1.width)//2,1686));w=CAP2[0].width+16+CAP2[1].width;xx=(W-w)//2;im.alpha_composite(CAP2[0],(xx,1755));im.alpha_composite(CAP2[1],(xx+CAP2[0].width+16,1755))
 return im.convert('RGB')

def audio():
 n=int(D*SR);a=np.zeros(n,dtype='float32');j=round(VOICE_START*SR);a[j:j+len(VOICE)]+=VOICE*.9
 t=np.arange(n)/SR;env=np.minimum(1,t/1.3)*np.minimum(1,(D-t)/.8)
 a+=((np.sin(2*math.pi*55*t)+.25*np.sin(2*math.pi*65.406*t))*.003*env).astype('float32')
 def add(at,v):
  i=round(at*SR);a[i:i+len(v)]+=v.astype('float32')
 q=np.arange(int(.16*SR))/SR;knock=.14*np.exp(-q*28)*(.8*np.sin(2*math.pi*108*q)+.14*np.sin(2*math.pi*390*q))
 for at in (7.2,7.85,8.5):add(at,knock)
 q=np.arange(int(.09*SR))/SR;step=.035*np.exp(-q*40)*np.sin(2*math.pi*135*q)
 for at in (.6,1.2,1.8,2.4):add(at,step)
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,n,'NONE','not compressed'));w.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
def main():
 audio();cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(D),str(OUT)];p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(round(D*FPS)):
  p.stdin.write(frame(n/FPS).tobytes())
  if n%48==0:print('rendered',n/FPS,flush=True)
 p.stdin.close();rc=p.wait()
 if rc:raise RuntimeError('encoder failed')
 print('finished',OUT,flush=True)
if __name__=='__main__':main()
