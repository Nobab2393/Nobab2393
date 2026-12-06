"""Heel-to-toe cel-shaded walk: constant-speed locomotion, world-locked foot contacts."""
from pathlib import Path
import sys, math, subprocess, wave
import numpy as np
from PIL import Image,ImageDraw
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'cel-boy-motion-sample'))
import rig
import render as previous
W,H,FPS,D=1080,1920,24,10; FLOOR=1506; SPEED=124; PERIOD=1.6; STRIDE=SPEED*PERIOD; X0=-65; STOP=6.4; SR=24000
FF=imageio_ffmpeg.get_ffmpeg_exe();OUT=ROOT/'cel-boy-accurate-walk-sample-1080x1920.mp4'
BG=previous.background();VOICE=previous.VOICE;SPEECH=2.65

def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def mix(a,b,k):return a+(b-a)*k
def blend(a,b,k):return (mix(a[0],b[0],k),mix(a[1],b[1],k))
def win(t,a,b,c,d):return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))

def profile(eyes=0,mouth=0,hat_sway=0):
 im=Image.new('RGBA',(400,415));d=ImageDraw.Draw(im)
 d.rounded_rectangle((160,305,225,390),15,fill=rig.SKIN_SH,outline=rig.INK,width=7)
 face=[('moveto',(85,151)),('curveto',(86,74,270,68,302,139)),('curveto',(312,158,309,186,310,204)),('curveto',(312,211,332,215,333,225)),('curveto',(334,233,322,237,309,238)),('curveto',(307,307,270,348,196,354)),('curveto',(127,352,86,306,85,232)),('close',())]
 rig.path(im,face,rig.SKIN,rig.INK,8)
 rig.path(im,[('moveto',(90,149)),('lineto',(132,126)),('curveto',(128,224,140,306,196,346)),('curveto',(124,340,90,301,90,228)),('close',())],rig.SKIN_SH,None)
 rig.path(im,[('moveto',(86,195)),('curveto',(73,110,109,65,194,65)),('curveto',(252,65,298,91,304,158)),('lineto',(286,171)),('lineto',(260,146)),('lineto',(241,164)),('lineto',(218,145)),('lineto',(192,165)),('lineto',(166,147)),('lineto',(136,169)),('lineto',(126,218)),('close',())],rig.HAIR,rig.INK,7)
 d=ImageDraw.Draw(im);d.ellipse((83,197,140,268),fill=rig.SKIN,outline=rig.INK,width=8);d.arc((96,214,125,251),210,325,fill=rig.SKIN_SH,width=6)
 cap=Image.new('RGBA',(400,415))
 rig.path(cap,[('moveto',(78,135)),('curveto',(76,47,123,11,197,11)),('curveto',(269,11,318,52,319,135)),('close',())],rig.RED,rig.INK,8)
 rig.path(cap,[('moveto',(225,18)),('curveto',(281,31,317,70,316,126)),('lineto',(270,126)),('curveto',(276,80,257,42,225,18)),('close',())],rig.RED_SH,None)
 rig.path(cap,[('moveto',(80,124)),('curveto',(143,101,257,102,317,124)),('lineto',(320,163)),('curveto',(251,143,146,144,77,163)),('close',())],rig.RED,rig.INK,8)
 im.alpha_composite(cap,(int(hat_sway),0));d=ImageDraw.Draw(im)
 d.arc((250,183,296,202),190,345,fill=rig.INK,width=6)
 if eyes==0:
  d.ellipse((256,205,303,256),fill=rig.WHITE,outline=rig.INK,width=5);d.ellipse((277,213,295,250),fill=rig.INK);d.ellipse((281,219,287,226),fill=rig.WHITE)
 elif eyes==1:d.line((258,229,302,229),fill=rig.INK,width=6);d.arc((258,218,302,246),0,180,fill=rig.INK,width=5)
 else:d.arc((258,221,302,244),0,180,fill=rig.INK,width=5)
 if mouth==0:d.arc((252,268,302,302),0,140,fill=rig.INK,width=6)
 elif mouth==1:d.ellipse((274,279,297,295),fill=rig.INK)
 else:d.ellipse((268,272,302,308),fill=rig.INK);d.arc((275,291,296,307),180,350,fill='#e97876',width=5)
 d.ellipse((231,265,249,272),fill='#df9277')
 return im

def bodyx(t):
 if t<=STOP:return X0+SPEED*t
 # Decelerate only after the last contact; velocity and acceleration ease to rest.
 u=clamp((t-STOP)/.32)
 return X0+SPEED*STOP+SPEED*.32*(u-u*u+u*u*u/3)

def stance(landing,q):
 """Return heel position and shoe angle. Heel then flat then toe pivots are planted."""
 length=64
 if q<.15: angle=math.radians(-18*(1-ease(q/.15)));return landing,FLOOR,angle
 if q<.48:return landing,FLOOR,0.
 angle=math.radians(20*ease((q-.48)/.12))
 # Toe remains fixed while the heel rises.
 return landing+length-length*math.cos(angle),FLOOR-length*math.sin(angle),angle

def foot_pose(t,side):
 offset=0 if side=='L' else .5;z=t/PERIOD+offset;k=math.floor(z+1e-9);phase=z-k;anchor=X0+(k-offset)*STRIDE+53
 if phase<.60:return (*stance(anchor,phase),'stance',phase)
 u=(phase-.60)/.40
 # Toe-off → passing → heel strike: an airborne eased swing.
 sx,sy,sa=stance(anchor,.60);end=anchor+STRIDE
 return (mix(sx,end,ease(u)),mix(sy,FLOOR,ease(u))-50*math.sin(math.pi*u)**1.15,mix(sa,math.radians(-18),ease(u)),'swing',phase)

def foot_stop(t,side):
 if t<STOP:return foot_pose(t,side)
 # Final heels and toes stay locked where they met the floor at stop.
 x,y,a,_,ph=foot_pose(STOP,side);k=ease((t-STOP)/.24)
 if side=='L':return x,FLOOR,mix(a,0,k),'stance',ph
 # Rear shoe has its toe anchored as it settles flat.
 toe_x=x+64*math.cos(a);newa=mix(a,0,k)
 return toe_x-64*math.cos(newa),FLOOR-64*math.sin(newa),newa,'stance',ph

def foot_draw(im,pose):
 hx,hy,angle,_,_=pose;c=math.cos(angle);s=math.sin(angle)
 def point(u,v):return (round(hx+u*c-v*s),round(hy+u*s+v*c))
 pts=[point(u,v) for u,v in [(0,-4),(3,-18),(13,-31),(35,-31),(45,-21),(61,-15),(64,-7),(64,0),(0,0)]]
 d=ImageDraw.Draw(im);d.polygon(pts,fill='#425977',outline=rig.INK,width=6)
 d.polygon([point(u,v) for u,v in [(5,-17),(13,-29),(37,-29),(45,-20),(19,-20)]],fill='#31435a')
 d.line([point(0,-3),point(64,-3)],fill='#fff5dc',width=5)
 # Ankle at the shoe's rear; it follows the shoe rotation without floating.
 return point(14,-27)

def blink(t):
 for b in (2.2,4.8,7.4,9.35):
  d=abs(t-b)
  if d<.065:return 2
  if d<.13:return 1
 return 0

def mouth(t):
 u=t-SPEECH
 if not 0<=u<len(VOICE)/SR:return 0
 k=int(u/.1);v=VOICE[int(k*.1*SR):int((k+1)*.1*SR)]
 rms=float(np.sqrt(np.mean(v*v))) if len(v) else 0
 return (2 if k%2==0 else 1) if rms>=.009 else 0

def draw_character(im,t):
 x=bodyx(t);move=1-ease((t-STOP)/.35);turn=ease((t-6.69)/.52)
 # 2 rises and 2 falls per full cycle; lowest DOWN 0.15 and UP 0.4.
 ph=(t/PERIOD)%1;bob=7*math.cos(4*math.pi*(ph-.15))*move
 breath=2.1*math.sin(2*math.pi*t/2.4)
 hip=(x,1238+bob+breath*.25);shoulder=(x,hip[1]-205-breath)
 lp,rp=foot_stop(t,'L'),foot_stop(t,'R')
 walkrotation=math.cos(2*math.pi*t/PERIOD)*move
 # Alternating opposite hip/shoulder pivot shift; rotations are represented in 2D.
 hipL=(hip[0]+mix(10,42,turn)+7*walkrotation,hip[1]-8);hipR=(hip[0]-mix(10,42,turn)-7*walkrotation,hip[1]-8)
 shL=(shoulder[0]+mix(12,93,turn)-7*walkrotation,shoulder[1]+16);shR=(shoulder[0]-mix(12,93,turn)+7*walkrotation,shoulder[1]+16)
 # Foot geometry is computed before compositing the legs, and world contact is locked.
 def ankle(p):
  hx,hy,a,_,_=p;return (hx+14*math.cos(a)+27*math.sin(a),hy+14*math.sin(a)-27*math.cos(a))
 LA,RA=ankle(lp),ankle(rp)
 # Far arm behind the torso, swinging from the shoulder against the same-side leg.
 def arm(sh,side):
  dx=(-84 if side=='L' else 84)*walkrotation
  el=(sh[0]+dx*.60+(-6 if side=='L' else 6),sh[1]+105)
  hand=(sh[0]+dx+(-10 if side=='L' else 10),sh[1]+195)
  restel=(sh[0]+(35 if side=='L' else -35),sh[1]+105)
  resthand=(sh[0]+(50 if side=='L' else -50),sh[1]+195)
  return blend(el,restel,turn),blend(hand,resthand,turn)
 le,lh=arm(shL,'L');re,rh=arm(shR,'R')
 wave=win(t,8.35,8.68,9.4,9.78)
 le=blend(le,(shL[0]+70,shL[1]+15),wave);lh=blend(lh,(shL[0]+94+20*math.sin((t-8.68)*10),shL[1]-100),wave)
 rig.limb(im,shR,re,65,rig.YELLOW,rig.YELLOW_SH);rig.limb(im,re,rh,54,rig.YELLOW,rig.YELLOW_SH);rig.hand(im,*rh)
 # Legs each have a real knee joint; both knees face forward in profile, not across each other.
 for h,a,sign in ((hipR,RA,1 if turn>.5 else -1),(hipL,LA,-1)):
  knee=rig.ik(h,a,125,125,sign)
  rig.limb(im,h,knee,68,rig.PANTS,rig.PANTS_SH);rig.limb(im,knee,a,61,rig.PANTS,rig.PANTS_SH)
 foot_draw(im,rp);foot_draw(im,lp)
 torso=rig.torso(int(5*math.sin(2*math.pi*t/PERIOD-1)*move)).resize((round(mix(205,265,turn)),261),Image.Resampling.LANCZOS)
 rig.composite_center(im,torso,x,hip[1]-112-breath*.5)
 rig.limb(im,shL,le,65,rig.YELLOW,rig.YELLOW_SH);rig.limb(im,le,lh,54,rig.YELLOW,rig.YELLOW_SH);rig.hand(im,*lh,opened=wave>.45)
 # The head cancels most of the body bob. Cap sway trails the gait by one beat.
 hat_sway=round(4*math.sin(2*math.pi*t/PERIOD-math.pi/2)*move)
 face1=profile(blink(t),mouth(t),hat_sway);face2=rig.head(blink(t),mouth(t),0,False,hat_sway)
 face=Image.blend(face1,face2,turn).resize((320,332),Image.Resampling.LANCZOS)
 head_y=shoulder[1]-119-bob*.7
 rig.composite_center(im,face,x,head_y,1.2*math.sin(t*2.4))

def frame(t):
 im=BG.copy();x=bodyx(t);d=ImageDraw.Draw(im);d.ellipse((x-90,FLOOR-1,x+90,FLOOR+11),fill='#ae8062')
 draw_character(im,t)
 if SPEECH<=t<SPEECH+len(VOICE)/SR:
  d=ImageDraw.Draw(im);d.rounded_rectangle((90,1680,990,1832),18,fill='#2a2630',outline='#f6d891',width=4)
  for i,line in enumerate(previous.CAP):im.alpha_composite(line,((W-line.width)//2,1697+i*64))
 return im.convert('RGB')

def main():
 audio=np.zeros(SR*D,dtype=np.float32);i=int(SPEECH*SR);audio[i:i+len(VOICE)]=VOICE*.92
 with wave.open(str(P/'mix.wav'),'wb') as w:w.setparams((1,2,SR,len(audio),'NONE','not compressed'));w.writeframes((np.clip(audio,-1,1)*32767).astype('<i2').tobytes())
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t','10',str(OUT)]
 proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(D*FPS):
  proc.stdin.write(frame(n/FPS).tobytes())
  if n%48==0:print('rendered',n/FPS,flush=True)
 proc.stdin.close();rc=proc.wait()
 if rc:raise RuntimeError('Encoder failed')
 print('Finished',OUT,flush=True)
if __name__=='__main__':main()
