"""Dressed, jointed wedding-comedy stick figures."""
import math
from PIL import Image, ImageDraw
from hires import Draw, SCALE
CAST={'Mita':('#80596d','#3b303f','sari'),'Daughter':('#3f9090','#2b4b50','kurta'),'Nabil':('#515b68','#2c333b','kurta'),'Sabbir':('#596e9e','#283141','kurta'),'Rima':('#557a9f','#26394c','sari'),'Arman':('#536f80','#303746','kurta'),'Ruby':('#32766d','#2b4140','sari'),'Wife':('#685169','#302738','sari'),'Lawyer':('#39465a','#242d3a','formal'),'Tanvir':('#2c9d97','#24364d','kurta'),'Masud':('#b66547','#493b40','vest'),'Roni':('#9c436e','#30273e','suit'),'Sakib':('#e0c698','#d1c2a6','sherwani'),'Nantu':('#785cb6','#302b40','dj'),'Jabbar':('#e8e7dc','#bfc3bd','panjabi'),'Riya':('#c73145','#9a2538','sari'),'Auntie':('#8a7a46','#514e42','sari'),'Waiter':('#f2e8da','#282c34','waiter'),'Shadow':('#343b49','#242935','shadow'),'Guest1':('#854d70','#302639','suit'),'Guest2':('#304f6c','#29283a','kurta'),'Guest3':('#8f6940','#382c35','suit')}
INK='#121827'; SKIN='#e5b592'
def line(d,pts,color,w):
 d.line(pts,fill=INK,width=w+7,joint='curve');d.line(pts,fill=color,width=w,joint='curve')
 for x,y in pts[1:-1]: d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=color)
def draw(name,phase=0,walking=0,mouth=0,blink=False,gesture=0,bob=0,school=False,emotion="neutral",sweat=False,sit=0,prop=None,head_lean=0,running=False,no_headphones=False,bite=0,kneel=0,reach=0,arm_right=None,arm_left=None,dancing=False,case_open=0):
 c,p,kind=CAST[name];
 if school:c,p,kind='#e8e8e1','#344868','school'
 im=Image.new('RGBA',(340*SCALE,620*SCALE));d=Draw(im);x=170;base=333+bob;h=base+50*sit+70*kneel;shoulder=h-128;right_hand=None;left_hand=None
 for side in (-1,1):
  ph=(phase+(0 if side<0 else .5))%1
  if walking:
   if ph<.6:fx=54-180*ph;lift=0
   else:u=(ph-.6)/.4;fx=-54+108*(u*u*(3-2*u));lift=(50 if running else 34)*math.sin(math.pi*u)
  else:fx=side*25;lift=0
  hip=(x+side*18,h);ankle=(x+fx+32*sit,485-lift);standing=((hip[0]+ankle[0])/2+side*10,h+78-lift*.35);seated=(x+side*12+56,h+32);knee=(standing[0]*(1-sit)+seated[0]*sit,standing[1]*(1-sit)+seated[1]*sit)
  if kneel:
   target_k=(x+(-25 if side<0 else 55),475 if side<0 else 452);target_a=(x+(-65 if side<0 else 80),485);knee=(knee[0]*(1-kneel)+target_k[0]*kneel,knee[1]*(1-kneel)+target_k[1]*kneel);ankle=(ankle[0]*(1-kneel)+target_a[0]*kneel,ankle[1]*(1-kneel)+target_a[1]*kneel)
  line(d,[hip,knee,ankle],p,17)
  # Foot rolls from heel to toe within the stance, and lifts during passing.
  roll=(3*math.sin(2*math.pi*ph) if walking else 0)
  line(d,[ankle,(ankle[0]+27,ankle[1]+2+roll)],'#564036',13)
 arms=Image.new('RGBA',im.size);ad=Draw(arms)
 for side in (-1,1):
  swing=math.cos(phase*2*math.pi)*side*(40 if running else 30)*walking+3*math.sin(phase*2*math.pi+side);start=(x+side*27,shoulder+9);elbow=(x+side*51+swing,shoulder+65);hand=(x+side*61+swing*1.5,shoulder+114)
  if side==1 and gesture:
   g=min(1,max(0,float(gesture)));elbow=(elbow[0]*(1-g)+(x+58)*g,elbow[1]*(1-g)+(shoulder+48)*g);hand=(hand[0]*(1-g)+(x+72)*g,hand[1]*(1-g)+(shoulder-7)*g)
  if side==1 and reach:
   g=min(1,max(0,float(reach)));elbow=(elbow[0]*(1-g)+(x+70)*g,elbow[1]*(1-g)+(shoulder+80)*g);hand=(hand[0]*(1-g)+(x+110)*g,hand[1]*(1-g)+(shoulder+190)*g)
  if side==1 and bite:
   g=min(1,max(0,float(bite)));elbow=(elbow[0]*(1-g)+(x+49)*g,elbow[1]*(1-g)+(shoulder+27)*g);hand=(hand[0]*(1-g)+(x+16)*g,hand[1]*(1-g)+(shoulder-52)*g)
  pose=arm_right if side==1 else arm_left
  if pose:
   label,g=pose;g=min(1,max(0,float(g)))
   # Coordinates are local to the shoulder; the mirrored left arm stays jointed.
   targets={'shush':((55,20),(5,-39)), 'present':((55,40),(100,29)), 'point':((66,40),(124,17)),
    'chest':((54,65),(-7,66)), 'open':((67,55),(116,84)),
    'head':((62,30),(42,-54)), 'raised':((57,12),(45,-56)),
    'embrace':((57,65),(88,88)), 'down':((42,73),(59,120))}
   if label in targets:
    (ex,ey),(hx,hy)=targets[label]
    elbow=(elbow[0]*(1-g)+(x+side*ex)*g,elbow[1]*(1-g)+(shoulder+ey)*g)
    hand=(hand[0]*(1-g)+(x+side*hx)*g,hand[1]*(1-g)+(shoulder+hy)*g)
  if side==1:right_hand=hand
  else:left_hand=hand
  line(ad,[start,elbow,hand],c,14);ad.ellipse((hand[0]-9,hand[1]-9,hand[0]+9,hand[1]+9),fill=SKIN,outline=INK,width=3)
 w=43 if kind=='vest' else 33
 if kind=='sari':
  d.polygon([(x-32,shoulder),(x+32,shoulder),(x+45,h+115),(x-45,h+115)],fill=c,outline=INK,width=5);d.line((x-22,shoulder+8,x+28,h+70),fill='#edbd62',width=8)
 else:
  hem=h+44 if kind in ('kurta','sherwani','panjabi') else h+6;d.rounded_rectangle((x-w,shoulder-4,x+w,hem),radius=12,fill=c,outline=INK,width=5)
  if kind=='formal':
   d.polygon([(x-26,shoulder+2),(x,shoulder+49),(x+26,shoulder+2)],fill='#dfded5',outline=INK,width=3);d.polygon([(x,shoulder+12),(x-5,shoulder+34),(x,shoulder+42),(x+5,shoulder+34)],fill='#86545a')
  if kind=='waiter':
   d.polygon([(x-30,shoulder+2),(x-9,shoulder+2),(x,shoulder+48),(x+9,shoulder+2),(x+30,shoulder+2),(x+30,hem),(x-30,hem)],fill='#353b45',outline=INK,width=3);d.polygon([(x-9,shoulder+4),(x,shoulder+15),(x+9,shoulder+4),(x+6,shoulder+20),(x,shoulder+16),(x-6,shoulder+20)],fill='#c2474c')
  if kind=='vest':
   d.ellipse((x-42,shoulder+55,x+42,h+16),fill=c,outline=INK,width=5)
   d.polygon([(x-20,shoulder+3),(x,shoulder+45),(x+20,shoulder+3)],fill='#ead0ac')
  if kind=='suit':d.line((x,shoulder+9,x,hem-4),fill='#e8c1c9',width=3)
  if kind=='sherwani':
   d.line((x,shoulder+5,x,hem-5),fill='#a67b37',width=3)
   for y in range(int(shoulder+15),int(hem),22):d.ellipse((x-3,y-3,x+3,y+3),fill='#f7d983')
  if kind in ('kurta','panjabi'):d.line((x,shoulder,x,shoulder+39),fill='#d6b388',width=3)
 im.alpha_composite(arms);d=Draw(im)
 line(d,[(x,shoulder-8),(x+head_lean,shoulder-32)],SKIN,13);x=x+head_lean;hy=shoulder-74;d.ellipse((x-44,hy-44,x+44,hy+44),fill=('#303744' if name=='Shadow' else SKIN),outline=INK,width=6)
 if name=='Shadow':
  d.rectangle((x-50,hy-43,x+50,hy-18),fill='#29303d');return im
 for ex in (x-16,x+16):
  if emotion in ('panic','concern'):
   d.line((ex-9,hy-19+(3 if ex<x else -2),ex+8,hy-19+(-2 if ex<x else 3)),fill=INK,width=3)
  elif emotion=='stern':d.line((ex-9,hy-19,ex+8,hy-14),fill=INK,width=3)
  if blink:d.line((ex-6,hy,ex+6,hy),fill=INK,width=3)
  else:d.ellipse((ex-3,hy-5,ex+3,hy+4),fill=INK)
 if name=='Tanvir':
  for ex in (x-16,x+16):d.ellipse((ex-11,hy-10,ex+11,hy+9),outline=INK,width=3)
  d.line((x-5,hy-1,x+5,hy-1),fill=INK,width=3)
 if kind=='dj':
  d.rounded_rectangle((x-30,hy-8,x+30,hy+5),radius=3,fill=INK)
  if not no_headphones:
   d.arc((x-48,hy-47,x+48,hy+40),180,360,fill='#d6a650',width=7)
   for dx in (-49,43):d.rounded_rectangle((x+dx,hy-3,x+dx+8,hy+18),radius=3,fill='#d6a650')
 if mouth==0 and emotion=='smile':d.arc((x-12,hy+12,x+12,hy+26),0,180,fill=INK,width=3)
 elif mouth==0 and emotion=='panic':d.ellipse((x-5,hy+14,x+5,hy+26),outline=INK,width=3)
 elif mouth==0 and emotion=='concern':d.arc((x-10,hy+18,x+10,hy+29),180,360,fill=INK,width=3)
 elif mouth==0:d.line((x-9,hy+20,x+9,hy+20),fill=INK,width=3)
 elif mouth==1:d.ellipse((x-5,hy+15,x+5,hy+23),fill=INK)
 else:d.ellipse((x-8,hy+12,x+8,hy+27),fill=INK)
 if school:
  d.polygon([(x-42,hy-31),(x+42,hy-31),(x+42,hy-22),(x-42,hy-22)],fill='#eecb9d',outline=INK,width=2);d.polygon([(x+38,hy-30),(x+53,hy-38),(x+49,hy-22)],fill='#eecb9d',outline=INK)
 if sweat:
  d.polygon([(x+34,hy-2),(x+29,hy+11),(x+34,hy+15),(x+39,hy+11)],fill='#9ce4ee')
 if name=='Lawyer':
  d.pieslice((x-47,hy-48,x+47,hy+20),180,345,fill='#413331');d.ellipse((x+31,hy-23,x+45,hy+17),fill='#413331')
 if name in ('Arman','Sabbir','Nabil','Daughter'):
  d.pieslice((x-45,hy-46,x+45,hy-4),180,360,fill='#30292b')
 if arm_right and arm_right[0]=='shush' and right_hand:
  mx,my=right_hand
  d.line((mx,my,mx,my-18),fill=INK,width=10);d.line((mx,my,mx,my-18),fill=SKIN,width=6)
 if prop=='emergency' and left_hand:
  mx,my=left_hand;d.rounded_rectangle((mx-17,my-24,mx+10,my+19),4,fill='#19252d',outline=INK,width=3);d.rectangle((mx-13,my-19,mx+6,my+11),fill='#b9d0cc')
  for dx in (-9,-4,1):d.ellipse((mx+dx,my-5,mx+dx+2,my-3),fill='#af3e44')
 if prop in ('key','phone-key') and left_hand:
  mx,my=left_hand
  d.ellipse((mx-8,my-1,mx+2,my+9),outline='#d9b967',width=3)
  d.line((mx-3,my+9,mx-3,my+29),fill='#d9b967',width=4)
  d.line((mx-3,my+23,mx+5,my+23),fill='#d9b967',width=3)
 if prop in ('phone','phone-key') and right_hand:
  mx,my=right_hand;d.rounded_rectangle((mx-8,my-20,mx+18,my+22),4,fill='#1c2931',outline=INK,width=3);d.rectangle((mx-4,my-15,mx+14,my+14),fill='#8aa5a6');d.ellipse((mx-1,my-11,mx+3,my-7),fill='#d94b4b')
 if prop=='briefcase' and right_hand:
  mx,my=right_hand;d.rounded_rectangle((mx-12,my+12,mx+48,my+56),5,fill='#332f30',outline=INK,width=4)
  if case_open>0:
   z=min(1,max(0,case_open));d.polygon([(mx-12,my+13),(mx+48,my+13),(mx+48+5*z,my+13-38*z),(mx-12+5*z,my+13-38*z)],fill='#544a42',outline=INK,width=4)
   d.line((mx-4,my+7,mx+32,my+7),fill='#c9bda5',width=3)
  d.arc((mx+4,my-1,mx+27,my+26),180,360,fill='#b49c79',width=4);d.rectangle((mx+12,my+27,mx+22,my+32),fill='#bdac89')
 if prop=='cane' and right_hand:
  mx,my=right_hand;d.line((mx,my,mx+35,my+105),fill=INK,width=10);d.line((mx,my,mx+35,my+105),fill='#bd905b',width=6);d.arc((mx-17,my-16,mx+5,my+14),170,330,fill='#bd905b',width=6)
 if prop=='note' and right_hand:
  mx,my=right_hand;d.rounded_rectangle((mx-2,my-11,mx+40,my+10),2,fill='#78b299',outline=INK,width=2);d.text((mx+4,my-10),'500',fill=INK)
 if prop=='usb' and right_hand:
  mx,my=right_hand;d.rounded_rectangle((mx-3,my-6,mx+36,my+10),4,fill='#e2dbcf',outline=INK,width=3);d.rectangle((mx+29,my-3,mx+43,my+6),fill='#b0b4b7');d.line((mx+1,my+2,mx-10,my+17,mx-23,my+14),fill='#59a8ff',width=4)
 if prop=='truffle' and right_hand:
  mx,my=right_hand;d.ellipse((mx-10,my-11,mx+10,my+9),fill='#744026',outline=INK,width=3);d.ellipse((mx-6,my-8,mx-2,my-4),fill='#c6936d')
 if prop=='mic' and right_hand:
  mx,my=right_hand;d.line((mx,my,mx+12,my-35),fill=INK,width=9);d.ellipse((mx+4,my-49,mx+22,my-31),fill='#646a70',outline=INK,width=3)
 if kind=='sari':
  hair='#a5a8a6' if name=='Auntie' else '#492824';d.pieslice((x-48,hy-47,x+48,hy+20),180,345,fill=hair);d.ellipse((x+30,hy-25,x+47,hy+18),fill=hair)
  if name=='Auntie':
   d.ellipse((x-27,hy-10,x-5,hy+9),outline=INK,width=2);d.ellipse((x+5,hy-10,x+27,hy+9),outline=INK,width=2);d.line((x-5,hy,x+5,hy),fill=INK,width=2)
 return im
