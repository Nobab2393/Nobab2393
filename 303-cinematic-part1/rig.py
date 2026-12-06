"""Jointed cinematic stick character and character sheet primitives."""
import math
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
P=Path(__file__).resolve().parent
INK=(7,12,19,255);BODY=(99,118,130,255);FACE=(12,20,28,255);RIM=(178,209,216,255)
COLOURS={'Tamim':(35,157,255,255),'Landlord':(160,112,77,255),'Neighbor':(118,52,78,255)}
def segment(d,a,b,w=22,skin=BODY):
 d.line((a,b),fill=INK,width=w+16);d.line((a,b),fill=RIM,width=w+9);d.line((a,b),fill=skin,width=w)
 for x,y in (a,b):d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=skin)

def angle_line(a,b,d):
 L=max(1,math.hypot(b[0]-a[0],b[1]-a[1]));return ((b[0]-a[0])*d/L,(b[1]-a[1])*d/L)
def ik(a,b,l1=140,l2=140,sign=-1):
 dx=b[0]-a[0];dy=b[1]-a[1];dd=max(1,math.hypot(dx,dy));l=min(dd,l1+l2-.01);v=(l1*l1-l2*l2+l*l)/(2*l);h=math.sqrt(max(0,l1*l1-v*v));return (a[0]+dx/dd*v-sign*dy/dd*h,a[1]+dy/dd*v+sign*dx/dd*h)

def draw(im,hip,feet,arms,identity='Tamim',eyes=0,mouth=0,emotion='neutral',look=0,head_bob=0,scarf_sway=0,foot_geom=None,walking=False,red_eyes=False,custom_knees=None):
 d=ImageDraw.Draw(im);x,y=hip;shoulder=(x,y-185);neck=(x,y-212);hc=(x+look*.3,y-280+head_bob)
 # Each leg is calculated from the hip and ankle, with an articulated knee.
 for i,(foot,side) in enumerate(zip(feet,(-1,1))):
  hipjoint=(x+side*12,y);ankle=foot;k=custom_knees[i] if custom_knees else ik(hipjoint,ankle,140,140,-1 if walking or i==0 else 1)
  segment(d,hipjoint,k,23);segment(d,k,ankle,20)
  if foot_geom:segment(d,foot_geom[i][0],foot_geom[i][1],16)
  else:segment(d,ankle,(ankle[0]+side*32,ankle[1]+4),16)
 segment(d,hip,shoulder,27);segment(d,shoulder,neck,17)
 for i,(elbow,hand) in enumerate(arms):
  origin=(x+(-8 if i==0 else 8),shoulder[1]+12)
  segment(d,origin,elbow,19);segment(d,elbow,hand,17)
  d.ellipse((hand[0]-11,hand[1]-11,hand[0]+11,hand[1]+11),fill=BODY,outline=INK,width=4)
 # Scarf is the stable high-contrast identity cue; the loose tail follows body motion.
 c=COLOURS[identity];d.rounded_rectangle((x-37,y-221,x+37,y-203),7,fill=c,outline=INK,width=4)
 d.polygon([(x+20,y-210),(x+35,y-207),(x+51+scarf_sway,y-174),(x+35+scarf_sway,y-175)],fill=c,outline=INK,width=4)
 # Separate round head, directional gaze, eye and mouth switch shapes.
 hx,hy=hc;r=68;d.ellipse((hx-r-3,hy-r-3,hx+r+3,hy+r+3),fill=INK);d.ellipse((hx-r,hy-r,hx+r,hy+r),fill=RIM);d.ellipse((hx-r+5,hy-r+5,hx+r-4,hy+r-4),fill=FACE)
 for ex in (hx-24+look,hx+24+look):
  if emotion=='fear':d.line((ex-13,hy-20,ex+10,hy-25),fill=BODY,width=5)
  elif emotion=='sad':d.line((ex-12,hy-26,ex+11,hy-20),fill=BODY,width=5)
  else:d.arc((ex-11,hy-26,ex+11,hy-17),180,350,fill=BODY,width=4)
  if eyes==0:d.ellipse((ex-6,hy-11,ex+6,hy+5),fill=(255,40,46,255) if red_eyes else (242,249,240,255))
  elif eyes==1:d.line((ex-9,hy-2,ex+9,hy-2),fill=BODY,width=4);d.ellipse((ex-3,hy-2,ex+3,hy+3),fill=BODY)
  else:d.arc((ex-9,hy-6,ex+9,hy+4),0,180,fill=BODY,width=4)
 mx=hx+look*.3;my=hy+27
 if emotion=='fear' and mouth==0:d.ellipse((mx-8,my-9,mx+8,my+10),outline=BODY,width=4)
 elif emotion=='blank' and mouth==0:d.line((mx-16,my,mx+16,my),fill=BODY,width=4)
 elif emotion=='sad':d.arc((mx-17,my,mx+17,my+16),180,355,fill=BODY,width=4)
 elif mouth==0:
  if red_eyes:d.arc((mx-18,my-10,mx+18,my+10),0,180,fill=BODY,width=4)
  else:d.line((mx-15,my,mx+15,my),fill=BODY,width=4)
 elif mouth==1:d.ellipse((mx-9,my-6,mx+9,my+6),fill=BODY)
 else:d.ellipse((mx-15,my-13,mx+15,my+13),fill=BODY)

def sheet():
 im=Image.new('RGBA',(1600,1500),(9,19,31,255));d=ImageDraw.Draw(im)
 f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';font=lambda s:ImageFont.truetype(f,s)
 d.text((70,48),'৩টা ৩ মিনিট | CINEMATIC STICKMAN RIGS' if False else '3:03  |  CINEMATIC STICKMAN RIGS',font=ImageFont.truetype(b,40),fill='white')
 d.text((72,110),'Same articulated design, with a fixed identifying colour for each role.',font=font(26),fill='#b7cbd2')
 for i,name in enumerate(COLOURS):
  x=200+i*400;draw(im,(x,520),[(x-45,795),(x+45,795)],[((x-78,460),(x-104,554)),((x+78,460),(x+104,554))],name)
  d=ImageDraw.Draw(im);d.text((x-75,850),name,font=ImageFont.truetype(b,30),fill=COLOURS[name]);d.text((x-140,900),'head • torso • jointed limbs',font=font(19),fill='#a7b8bf')
 d.line((60,955,1540,955),fill='#425762',width=2);d.text((70,985),'FACE STATES',font=ImageFont.truetype(b,31),fill='white')
 labels=[('OPEN',0,0,'neutral'),('HALF',1,0,'neutral'),('BLINK',2,0,'neutral'),('SMALL',0,1,'neutral'),('WIDE',0,2,'neutral'),('FEAR',0,0,'fear'),('SAD',0,0,'sad')]
 for i,(label,e,m,emo) in enumerate(labels):
  tmp=Image.new('RGBA',(350,500));draw(tmp,(175,300),[(145,560),(205,560)],[((100,240),(90,310)),((250,240),(260,310))],eyes=e,mouth=m,emotion=emo)
  head=tmp.crop((100,-60,250,100)) if False else tmp.crop((95,-65+0,255,105))
  # head center is y=20 in this cropped pose; obtain it safely through a shifted pose instead.
  tmp=Image.new('RGBA',(350,700));draw(tmp,(175,460),[(145,730),(205,730)],[((100,400),(90,470)),((250,400),(260,470))],eyes=e,mouth=m,emotion=emo)
  head=tmp.crop((96,100,254,260)).resize((145,147),Image.Resampling.LANCZOS);px=70+i*215;im.alpha_composite(head,(px,1060));d=ImageDraw.Draw(im);d.text((px+20,1235),label,font=font(22),fill='white')
 d.text((70,1370),'Jointed parts: head, neck, torso, upper/lower arms, hands, upper/lower legs and feet.',font=font(22),fill='#b7cbd2')
 im.convert('RGB').save(P/'character-sheet.png')
if __name__=='__main__':sheet()
