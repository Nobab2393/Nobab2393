"""10-second articulated vector stickman motion test. 24 fps, 1080x1920.
Each limb is drawn as separate connected upper/lower segments from animated joint pivots.
The grounded walk feet are held at fixed world coordinates between airborne steps.
"""
from pathlib import Path
import math, wave, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg
P=Path(__file__).resolve().parent; ROOT=P.parent
W,H,FPS=1080,1920,24; D=10; FLOOR=1480; SR=24000; SPEECH=3.12
OUT=ROOT/'stickman-motion-sample-1080x1920.mp4'
INK=(21,24,28);BG=(249,249,246)
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
SUBFONT=ImageFont.truetype(FONT,48)

def clamp(x):return max(0.,min(1.,x))
def ease(x):x=clamp(x);return x*x*(3-2*x)
def window(t,a,b,c,d): return ease((t-a)/(b-a))*(1-ease((t-c)/(d-c)))
def mix(a,b,k):return a+(b-a)*k
def vblend(a,b,k):return tuple(mix(x,y,k) for x,y in zip(a,b))
def bodyx(t):
 # Smooth acceleration and deceleration; nearly steady in the middle.
 t=clamp(t/2.3)
 return -115+655*(0.5-0.5*math.cos(math.pi*t))

# Feet are on the floor and absolutely stationary through stance. During swing,
# smooth arcs carry them between fixed landing points; they never translate on the floor.
LANDS={
 'L':[(-.2,-190),(.39,-30),(.99,180),(1.56,420),(2.12,500)],
 'R':[(-.2,-170),(.69,55),(1.27,300),(1.85,510),(2.30,580)]}
def foot(which,t):
 ls=LANDS[which];x=ls[0][1]
 for end,target in ls[1:]:
  start=end-.31
  if t<start: break
  if t<end:
   u=(t-start)/(end-start);return mix(x,target,ease(u)),FLOOR-80*math.sin(math.pi*u)**1.2
  x=target
 return x,FLOOR

def knee(a,b,L1=172,L2=175,sign=1):
 # Circle intersection for the two articulated leg segments. If fully extended,
 # clamp the effective separation to avoid an impossible joint.
 x,y=a;dx=b[0]-x;dy=b[1]-y;dist=max(1,math.hypot(dx,dy));d=min(dist,L1+L2-0.05)
 along=(L1*L1-L2*L2+d*d)/(2*d);h=math.sqrt(max(0,L1*L1-along*along))
 return (x+dx/dist*along+sign*(-dy/dist)*h, y+dy/dist*along+sign*(dx/dist)*h)

def line(d,pts,width=19,fill=INK):
 d.line(pts,fill=fill,width=width,joint='curve')
 for x,y in pts:d.ellipse((x-width/2,y-width/2,x+width/2,y+width/2),fill=fill)
def blink(t):
 # Open -> half -> closed -> half -> open, with three regularly spaced blinks.
 for b in (2.45,5.30,8.92):
  dt=abs(t-b)
  if dt<.065:return 2
  if dt<.13:return 1
 return 0

def read_audio():
 with wave.open(str(P/'voice.wav'),'rb') as w:
  assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2)
  return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32)/32768
VOICE=read_audio()
def mouth(t):
 # RMS over 100 ms segments; below the silence threshold the mouth closes.
 # With sustained voicing, alternate the two open shapes within each 150 ms.
 u=t-SPEECH
 if u<0 or u>=len(VOICE)/SR:return 0
 k=int(u/.10);v=VOICE[int(k*.1*SR):int((k+1)*.1*SR)]
 rms=float(np.sqrt(np.mean(v*v))) if len(v) else 0
 if rms<.009:return 0
 return 2 if k%2==0 else 1

def frame(t):
 im=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(im)
 # Very light ground, no camera movement.
 d.line((0,FLOOR+20,W,FLOOR+20),fill=(221,224,221),width=3)
 walk=1-ease((t-2.03)/.30);x=bodyx(t)
 feet=[foot('L',t),foot('R',t)]
 # Smooth anticipation, flight, landing compression and springy recovery.
 crouch=38*window(t,7.57,7.87,7.94,8.03)
 if 7.94<=t<8.72:
  u=(t-7.94)/.78;jump=160*math.sin(math.pi*u)**1.2
 else:jump=0
 land=24*window(t,8.70,8.76,8.79,8.94)
 if jump:
  feet=[(mix(feet[0][0],x-56,.6),FLOOR-jump+14*math.sin(math.pi*(t-7.94)/.78)),(mix(feet[1][0],x+56,.6),FLOOR-jump+14*math.sin(math.pi*(t-7.94)/.78))]
 bounce=7*math.sin(math.pi*clamp(t/2.3)*6)**2*walk
 breathe=3.2*math.sin(2*math.pi*t/2.4)
 hip=(x,1140+bounce+crouch+land-jump+breathe*.3)
 shoulder=(x+3*math.sin(t*2),904+bounce+crouch+land-jump-breathe)
 # shadow softens and shrinks as the character rises
 shadowx=x;sw=125-35*clamp(jump/160)
 d.ellipse((shadowx-sw,FLOOR+8,shadowx+sw,FLOOR+30),fill=(224,226,222))
 # Hip/legs: separate upper leg, lower leg and feet with IK knees.
 for i,f in enumerate(feet):
  h=(hip[0]+(-16 if i==0 else 16),hip[1]);k=knee(h,f,175,178,1 if i==0 else -1)
  line(d,[h,k],19);line(d,[k,f],18)
  line(d,[f,(f[0]+(25 if i else -25),f[1])],16)
 # torso incl. gentle breath
 line(d,[hip,shoulder],22)
 # Walk arm swing counterbalances the same-side leg. Gestures are independent rig parts.
 leg_l=(feet[0][0]-hip[0]);leg_r=(feet[1][0]-hip[0]);swing=clamp((leg_l-leg_r)/180)*2-1 if False else max(-1,min(1,(leg_l-leg_r)/180))
 le=(shoulder[0]-85+50*swing*walk,shoulder[1]+100)
 lh=(shoulder[0]-110+95*swing*walk,shoulder[1]+205)
 re=(shoulder[0]+85-50*swing*walk,shoulder[1]+100)
 rh=(shoulder[0]+110-95*swing*walk,shoulder[1]+205)
 # Speaking gesture (left hand); smoothly timed weight shifts.
 talk=window(t,3.25,3.6,7.14,7.5)
 g=.5+.5*math.sin((t-3.4)*3.1)
 le=vblend(le,(shoulder[0]-112,shoulder[1]+85),talk)
 lh=vblend(lh,(shoulder[0]-175,shoulder[1]+mix(80,130,g)),talk)
 # Wave: raised forearm oscillates, easing in and out.
 wave_amt=window(t,2.18,2.48,3.15,3.46)
 re=vblend(re,(shoulder[0]+110,shoulder[1]+22),wave_amt)
 rh=vblend(rh,(shoulder[0]+155+35*math.sin((t-2.48)*11),shoulder[1]-130),wave_amt)
 # Anticipation winds arms down; jump reaches overhead and follows through after landing.
 reach=window(t,7.81,8.04,8.72,9.05)
 le=vblend(le,(shoulder[0]-105,shoulder[1]-65),reach)
 lh=vblend(lh,(shoulder[0]-140,shoulder[1]-220),reach)
 re=vblend(re,(shoulder[0]+105,shoulder[1]-65),reach)
 rh=vblend(rh,(shoulder[0]+140,shoulder[1]-220),reach)
 for elbow,hand in ((le,lh),(re,rh)):
  line(d,[shoulder,elbow],17);line(d,[elbow,hand],16);d.ellipse((hand[0]-10,hand[1]-10,hand[0]+10,hand[1]+10),fill=INK)
 # Head follows body with delayed sway; face turns from direction of travel to camera.
 hx=shoulder[0]+7*math.sin(t*1.8+.4);hy=shoulder[1]-101+2*math.sin(t*2.2)
 r=83;d.ellipse((hx-r,hy-r,hx+r,hy+r),fill=BG,outline=INK,width=14)
 look=18*(1-ease((t-2.1)/.45))
 eye_y=hy-12;state=blink(t)
 for ex in (hx-30+look,hx+30+look):
  if state==0:d.ellipse((ex-7,eye_y-12,ex+7,eye_y+11),fill=INK)
  elif state==1:d.line((ex-9,eye_y,ex+9,eye_y),fill=INK,width=6);d.ellipse((ex-4,eye_y,ex+4,eye_y+5),fill=INK)
  else:d.arc((ex-11,eye_y-8,ex+11,eye_y+6),0,180,fill=INK,width=5)
 m=mouth(t);mx=hx+look*.4;my=hy+33
 if m==0:d.arc((mx-24,my-13,mx+24,my+12),0,180,fill=INK,width=5)
 elif m==1:d.ellipse((mx-10,my-9,mx+10,my+11),fill=INK)
 else:d.ellipse((mx-19,my-19,mx+19,my+20),fill=INK)
 if SPEECH<=t<SPEECH+len(VOICE)/SR:
  lines=['Hello! I am not a slideshow —','I can really move!']
  # High contrast, readable two-line subtitle well below the character.
  d.rounded_rectangle((62,1655,1018,1810),radius=20,fill=(24,27,32))
  for i,s in enumerate(lines):
   box=d.textbbox((0,0),s,font=SUBFONT);d.text(((W-(box[2]-box[0]))/2,1674+i*62),s,font=SUBFONT,fill='white')
 return im

def main():
 # Preserve the unmodified voice, beginning at exactly SPEECH; all other time is silent.
 audio=np.zeros(D*SR,dtype=np.float32);start=int(SPEECH*SR);audio[start:start+len(VOICE)]=VOICE
 with wave.open(str(P/'audio-mix.wav'),'wb') as w:w.setparams((1,2,SR,len(audio),'NONE','not compressed'));w.writeframes((audio*32767).astype('<i2').tobytes())
 ff=imageio_ffmpeg.get_ffmpeg_exe();cmd=[ff,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',str(P/'audio-mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t','10',str(OUT)]
 pr=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for n in range(D*FPS):
  pr.stdin.write(frame(n/FPS).tobytes())
  if n%48==0:print('rendered',n/FPS,flush=True)
 pr.stdin.close();rc=pr.wait()
 if rc:raise SystemExit(rc)
 print('finished',OUT,flush=True)
if __name__=='__main__':main()
