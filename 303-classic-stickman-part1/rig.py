"""Classic thin-line stickman rig; dimensions are in native output pixels."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import math
P=Path(__file__).resolve().parent
LINE=(226,234,235,255); OUT=(4,11,17,255); FACE=(22,32,42,255)
COLORS={'Tamim':(55,165,255,255),'Landlord':(174,117,82,255),'Neighbor':(157,64,91,255)}
def stroke(d,a,b,w=13,color=LINE):
 d.line((a,b),fill=OUT,width=w+5);d.line((a,b),fill=color,width=w)
 for x,y in (a,b):d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=color)

def knee(a,b,l1=152,l2=152,sgn=-1):
 dx=b[0]-a[0];dy=b[1]-a[1];dist=max(1,math.hypot(dx,dy));safe=min(dist,l1+l2-.1);proj=(l1*l1-l2*l2+safe*safe)/(2*safe);h=math.sqrt(max(0,l1*l1-proj*proj));return (a[0]+dx/dist*proj-sgn*dy/dist*h,a[1]+dy/dist*proj+sgn*dx/dist*h)

def character(im,hip,feet,arms,identity='Tamim',eyes=0,mouth=0,emotion='neutral',gaze=0,head_sway=0,scarf_sway=0,foot_geom=None,red_eyes=False,walking=False):
 d=ImageDraw.Draw(im);x,y=hip;shoulder=(x,y-190);neck=(x,y-223);head=(x+head_sway,y-299);r=70
 for i,((ax,ay),side) in enumerate(zip(feet,(-1,1))):
  h=(x+side*13,y);k=knee(h,(ax,ay),152,152,-1 if walking else (1 if i==0 else -1))
  stroke(d,h,k);stroke(d,k,(ax,ay));
  if foot_geom:stroke(d,*foot_geom[i],w=12)
  else:stroke(d,(ax,ay),(ax+side*30,ay),w=12)
 stroke(d,hip,shoulder,15);stroke(d,shoulder,neck,11)
 for i,(elbow,hand) in enumerate(arms):
  origin=(x+(-8 if i==0 else 8),shoulder[1]+8);stroke(d,origin,elbow,12);stroke(d,elbow,hand,11)
  d.ellipse((hand[0]-7,hand[1]-7,hand[0]+7,hand[1]+7),fill=LINE)
 c=COLORS[identity];d.line((x-36,y-231,x+36,y-231),fill=OUT,width=16);d.line((x-36,y-231,x+36,y-231),fill=c,width=10);d.line((x+22,y-228,x+35+scarf_sway,y-192),fill=c,width=9)
 hx,hy=head;d.ellipse((hx-r-3,hy-r-3,hx+r+3,hy+r+3),fill=OUT);d.ellipse((hx-r,hy-r,hx+r,hy+r),fill=FACE,outline=LINE,width=6)
 for ex in (hx-24+gaze,hx+24+gaze):
  if emotion=='fear':d.line((ex-10,hy-25,ex+10,hy-20),fill=LINE,width=4)
  else:d.line((ex-9,hy-22,ex+9,hy-22),fill=LINE,width=4)
  if eyes==0:d.ellipse((ex-5,hy-10,ex+5,hy+4),fill=(255,45,45,255) if red_eyes else LINE)
  elif eyes==1:d.line((ex-8,hy-3,ex+8,hy-3),fill=LINE,width=4)
  else:d.arc((ex-10,hy-9,ex+10,hy+2),0,180,fill=LINE,width=4)
 mx=hx+gaze*.3;my=hy+28
 if emotion=='fear' and mouth==0:d.ellipse((mx-8,my-10,mx+8,my+10),outline=LINE,width=4)
 elif mouth==1:d.ellipse((mx-9,my-6,mx+9,my+6),fill=LINE)
 elif mouth==2:d.ellipse((mx-14,my-12,mx+14,my+12),fill=LINE)
 elif red_eyes:d.arc((mx-20,my-13,mx+20,my+9),0,180,fill=LINE,width=4)
 elif emotion=='sad':d.arc((mx-18,my,mx+18,my+15),180,350,fill=LINE,width=4)
 else:d.line((mx-16,my,mx+16,my),fill=LINE,width=4)

def sheet():
 im=Image.new('RGBA',(1600,1480),(11,23,32,255));d=ImageDraw.Draw(im)
 font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';f=lambda n:ImageFont.truetype(font,n);b=lambda n:ImageFont.truetype(bold,n)
 d.text((65,42),'3:03  |  CLASSIC STICKMAN RIG SHEET',font=b(42),fill=LINE);d.text((65,110),'Simple jointed lines; mother is voice-only and is never shown.',font=f(27),fill='#aebec6')
 for i,(name,identity,red,extra) in enumerate([('Tamim','Tamim',False,'BLUE'),('Landlord','Landlord',False,'BROWN'),('Neighbor','Neighbor',False,'MAROON'),('Other Tamim','Tamim',True,'BLUE / RED EYES')]):
  x=200+i*400;character(im,(x,530),[(x-45,820),(x+45,820)],[((x-70,465),(x-95,550)),((x+70,465),(x+95,550))],identity,red_eyes=red)
  d=ImageDraw.Draw(im);d.text((x-92,860),name,font=b(27),fill=COLORS[identity]);d.text((x-90,902),extra,font=f(22),fill=LINE)
 d.line((60,965,1540,965),fill='#44545e',width=2);d.text((70,990),'FACE STATES',font=b(31),fill=LINE)
 for i,(label,eye,mouth,emotion,red) in enumerate([('OPEN',0,0,'neutral',False),('HALF',1,0,'neutral',False),('BLINK',2,0,'neutral',False),('SMALL',0,1,'neutral',False),('WIDE',0,2,'neutral',False),('FEAR',0,0,'fear',False),('SMILE / RED',0,0,'neutral',True),('FROWN',0,0,'sad',False)]):
  tmp=Image.new('RGBA',(350,900));character(tmp,(175,460),[(145,750),(205,750)],[((100,400),(90,470)),((250,400),(260,470))],eyes=eye,mouth=mouth,emotion=emotion,red_eyes=red)
  h=tmp.crop((96,80,254,250)).resize((135,146),Image.Resampling.LANCZOS);px=45+i*190;im.alpha_composite(h,(px,1050));d=ImageDraw.Draw(im);d.text((px+2,1232),label,font=f(21),fill=LINE)
 d.text((70,1350),'Jointed head, neck, torso, upper/lower arms and legs, hands and feet.',font=f(24),fill='#b1c2ca')
 im.convert('RGB').save(P/'character-sheet.png')
if __name__=='__main__':sheet()
