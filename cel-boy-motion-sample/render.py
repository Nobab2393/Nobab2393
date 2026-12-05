"""Procedurally animated cel-shaded puppet. Real 24 fps, vector-based 1080x1920 frames."""
from pathlib import Path
import math,subprocess,wave
import numpy as np
from PIL import Image,ImageDraw
import freetype,uharfbuzz as hb,imageio_ffmpeg
import rig
P=Path(__file__).resolve().parent;ROOT=P.parent;OUT=ROOT/'cel-boy-motion-sample-1080x1920.mp4'
W,H,FPS,D=1080,1920,24,10;SR=24000;SPEECH=3.17;ANKLE=1480;GROUND=1506
FF=imageio_ffmpeg.get_ffmpeg_exe()

def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def win(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
def mix(a,b,u):return a+(b-a)*u
def blend(a,b,u):return (mix(a[0],b[0],u),mix(a[1],b[1],u))

def background():
 im=Image.new('RGBA',(W,H),'#f3e7c9');d=ImageDraw.Draw(im)
 # A still room backdrop. All depth is hard-edged cel tones, no gradients.
 d.polygon([(0,0),(1080,0),(1080,1050),(0,1170)],fill='#f6e9cc')
 d.polygon([(0,1170),(1080,1050),(1080,1510),(0,1510)],fill='#e5d3b0')
 d.rectangle((0,1475,1080,1507),fill='#8b6654');d.rectangle((0,1507,1080,1920),fill='#c89e77')
 d.polygon([(0,1507),(1080,1507),(1080,1920),(0,1920)],fill='#c69770')
 d.polygon([(0,1507),(1080,1507),(1080,1572),(0,1634)],fill='#ae795b')
 d.line((0,1507,1080,1507),fill=rig.INK,width=8)
 # Left window and crisp shadow.
 d.polygon([(112,190),(391,190),(425,223),(425,542),(112,542)],fill='#c6af92',outline=rig.INK,width=8)
 d.rounded_rectangle((88,170,382,500),radius=8,fill='#72b4bd',outline=rig.INK,width=9)
 d.polygon([(95,177),(374,177),(374,327),(95,407)],fill='#9dd0ce')
 d.line((234,175,234,495),fill=rig.INK,width=10);d.line((92,335,378,335),fill=rig.INK,width=10)
 d.rectangle((65,496,403,523),fill='#795951',outline=rig.INK,width=7)
 # Small hanging picture.
 d.rectangle((762,260,962,480),fill='#815d53',outline=rig.INK,width=8);d.rectangle((781,279,943,461),fill='#e7d6ae',outline=rig.INK,width=6)
 d.ellipse((812,301,864,353),fill='#e8ad63');d.polygon([(792,429),(845,366),(883,406),(907,383),(933,429)],fill='#70a28d',outline=rig.INK,width=5)
 # Right side plant.
 d.rectangle((873,1320,1004,1480),fill='#ae6e53',outline=rig.INK,width=8);d.polygon([(890,1350),(998,1350),(985,1468),(912,1468)],fill='#ca8560')
 for line in [((940,1333),(939,1160)),((940,1305),(890,1201)),((940,1284),(990,1187))]:d.line(line,fill=rig.INK,width=9)
 for bbox in [(850,1153,934,1242),(937,1136,1024,1222),(891,1104,977,1198)]:
  d.ellipse(bbox,fill='#6b9c77',outline=rig.INK,width=7)
 return im
BG=background()
LANDS={'L':[(-.2,-220),(.42,-42),(1.03,162),(1.60,420),(2.14,500)],'R':[(-.2,-190),(.70,30),(1.31,300),(1.86,475),(2.30,580)]}
def bodyx(t):
 z=clamp(t/2.30);x=-155+695*(.5-.5*math.cos(math.pi*z))
 return x-55*ease((t-7.25)/.55)
def feet_at(t,which):
 arr=LANDS[which];x=arr[0][1]
 for end,target in arr[1:]:
  start=end-.33
  if t<start:break
  if t<end:
   u=(t-start)/(end-start);return (mix(x,target,ease(u)),ANKLE-64*math.sin(math.pi*u)**1.15)
  x=target
 # single startled step backwards, foot lifts then is planted again
 if which=='L' and t>=7.12:
  if t<7.54:
   u=(t-7.12)/.42;return mix(x,410,ease(u)),ANKLE-54*math.sin(math.pi*u)**1.2
  x=410
 return (x,ANKLE)

def blink(t):
 for b in (2.43,5.10,8.98):
  q=abs(t-b)
  if q<.065:return 2
  if q<.13:return 1
 return 0

def preprocess_audio():
 # Resample without changing the selected performance.
 subprocess.run([FF,'-y','-v','error','-i',str(P/'voice.wav'),'-ar',str(SR),'-ac','1',str(P/'voice-24k.wav')],check=True)
 with wave.open(str(P/'voice-24k.wav'),'rb') as w:return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32)/32768
VOICE=preprocess_audio()
def mouth(t):
 u=t-SPEECH
 if not 0<=u<len(VOICE)/SR:return 0
 k=int(u/.10);chunk=VOICE[int(k*.1*SR):int((k+1)*.1*SR)];rms=float(np.sqrt(np.mean(chunk*chunk))) if len(chunk) else 0
 if rms<.009:return 0
 return 2 if k%2==0 else 1

def bntext(s,size=52):
 font=P/'HindSiliguri-Regular.ttf';face=freetype.Face(str(font));face.set_pixel_sizes(0,size);hbface=hb.Face(font.read_bytes());hbf=hb.Font(hbface);hbf.scale=(size*64,size*64);hb.ot_font_set_funcs(hbf);buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(hbf,buf)
 im=Image.new('RGBA',(1200,160));x=20*64;y=95*64
 for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  face.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER|freetype.FT_LOAD_TARGET_NORMAL);slot=face.glyph;b=slot.bitmap
  if b.width and b.rows:
   mask=Image.fromarray(np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width],'L');piece=Image.new('RGBA',mask.size,'white');piece.putalpha(mask);im.alpha_composite(piece,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 box=im.getbbox();return im.crop(box) if box else im
CAP=[bntext('এবার শুধু ছবি না —'),bntext('আমি সত্যিই নড়তে পারি!')]

def ballpos(t):
 if not 6.50<=t<8.90:return None
 u=t-6.50;x=1150-515*u
 # Repeating gravity-style parabolic bounces, with diminishing height.
 idx=int(u/.48);f=(u/.48)-idx;peak=(185,145,112,82,55)[min(idx,4)];y=GROUND-45-peak*4*f*(1-f)
 return x,y

def draw_ball(im,t):
 xy=ballpos(t)
 if not xy:return
 x,y=xy;r=45;d=ImageDraw.Draw(im)
 d.ellipse((x-45,GROUND-5,x+45,GROUND+8),fill='#a87d60')
 d.ellipse((x-r,y-r,x+r,y+r),fill='#e96756',outline=rig.INK,width=7)
 d.pieslice((x-r+2,y-r+2,x+r-2,y+r-2),10,85,fill='#bc4548')
 # The curved bands rotate along with the rolling ball.
 angle=(t-6.50)*210
 d.arc((x-r+11,y-r+11,x+r-11,y+r-11),angle,angle+135,fill='#ffe49d',width=8)

def frame(t):
 im=BG.copy();d=ImageDraw.Draw(im);x=bodyx(t);feet=[feet_at(t,'L'),feet_at(t,'R')]
 walking=1-ease((t-2.0)/.30);bounce=7*math.sin(math.pi*clamp(t/2.30)*6)**2*walking
 breath=2.7*math.sin(2*math.pi*t/2.2);surpr=win(t,6.90,7.12,8.25,8.72);recoil=10*win(t,7.05,7.23,7.62,7.95)
 hip=(x,1253+bounce+recoil-breath*.3);shoulder=(x,hip[1]-205-breath)
 d.ellipse((x-120,GROUND-4,x+120,GROUND+14),fill='#ae8062')
 swing=max(-1,min(1,(feet[0][0]-feet[1][0])/150))
 le=(x-140-65*swing*walking,shoulder[1]+107);lh=(x-153-100*swing*walking,shoulder[1]+205)
 re=(x+140+65*swing*walking,shoulder[1]+107);rh=(x+153+100*swing*walking,shoulder[1]+205)
 # wave, with changing wrist angle and eased entrance / exit
 w=win(t,2.10,2.45,3.23,3.58)
 re=blend(re,(x+170,shoulder[1]+15),w);rh=blend(rh,(x+205+30*math.sin((t-2.45)*11),shoulder[1]-105),w)
 talk=win(t,3.30,3.65,6.12,6.50);g=.5+.5*math.sin((t-3.4)*3.4)
 le=blend(le,(x-165,shoulder[1]+75),talk);lh=blend(lh,(x-215,shoulder[1]+mix(95,140,g)),talk)
 # Recoil: lift both hands while the head tracks the approaching object.
 le=blend(le,(x-157,shoulder[1]+42),surpr);lh=blend(lh,(x-198,shoulder[1]-31),surpr)
 re=blend(re,(x+157,shoulder[1]+42),surpr);rh=blend(rh,(x+198,shoulder[1]-31),surpr)
 track=win(t,6.48,6.86,8.50,8.96)
 # Follow the ball from screen right through to screen left, then look at camera.
 direction=mix(1,-1,ease((t-7.17)/1.25));look=18*direction*track
 headangle=3*math.sin(t*1.8+.2)+9*direction*track
 if talk:headangle+=2*math.sin(t*5)*talk
 hs=int(4*math.sin(t*3.1-.55)*(.35+.65*walking));drawsway=int(5*math.sin(t*3-1.0)*(.3+.7*walking))
 rig.draw_boy(im,hip,feet,[(le,lh),(re,rh)],head_angle=headangle,look=look,eyes=blink(t),mouth=mouth(t),surprise=surpr>.35,hat_sway=hs,breathe=breath,draw_sway=drawsway,wave_hand=w>.45)
 draw_ball(im,t)
 # A locked closer shot cuts in on the wave and out when the ball arrives.
 if 2.85<=t<6.50:
  im=im.crop((100,220,980,1785)).resize((W,H),Image.Resampling.LANCZOS)
 else:
  im=im.crop((70,150,1010,1821)).resize((W,H),Image.Resampling.LANCZOS)
 if SPEECH<=t<SPEECH+len(VOICE)/SR:
  d=ImageDraw.Draw(im);d.rounded_rectangle((90,1673,990,1827),18,fill='#2a2630',outline='#f6d891',width=4)
  for i,line in enumerate(CAP):im.alpha_composite(line,((W-line.width)//2,1693+i*64))
 return im.convert('RGB')

def main():
 audio=np.zeros(SR*D,dtype=np.float32);i=int(SPEECH*SR);audio[i:i+len(VOICE)]=VOICE*.92
 # Little soft impacts on ball's floor contacts, no music.
 for t in (6.98,7.46,7.94,8.42):
  n=np.arange(int(.1*SR))/SR;hit=.08*np.exp(-28*n)*np.sin(2*np.pi*(180+30*(t-6.98))*n);j=int(t*SR);audio[j:j+len(hit)]+=hit
 with wave.open(str(P/'audio-mix.wav'),'wb') as w:w.setparams((1,2,SR,len(audio),'NONE','not compressed'));w.writeframes((np.clip(audio,-1,1)*32767).astype('<i2').tobytes())
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'audio-mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t','10',str(OUT)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(D*FPS):
  p.stdin.write(frame(n/FPS).tobytes())
  if n%48==0:print('rendered',n/FPS,flush=True)
 p.stdin.close();r=p.wait()
 if r:raise RuntimeError('encoder failed '+str(r))
 print('finished',OUT,flush=True)
if __name__=='__main__':main()
