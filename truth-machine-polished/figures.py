from PIL import Image
from hires import Draw,new,Sprite
import math
def limb(d,points,color,w=17):
 d.line(points,fill=(12,17,25),width=w+6,joint='curve');d.line(points,fill=color,width=w,joint='curve')
 for x,y in points[1:-1]:d.ellipse((x-w/2,y-w/2,x+w/2,y+w/2),fill=color)
def figure(mode='stand',phase=0,grey=False,gender='male',col=None,mouth=0,emotion='neutral',blink=False,gesture=0):
 """Articulated clothed figure, actual joint positions vary with each pose."""
 im=new('RGBA',(300,460));d=Draw(im);red=(191,42,55) if not grey else (128,132,139);shirt=col or red;pants=(38,39,48);skin=(231,181,156);x=150
 bob=4*math.sin(phase*2*math.pi);head=(150,80+bob);shoulder=125+bob;hip=244+bob
 if mode=='fall':
  arms=[[(120,137+bob),(75,105+bob),(55,63+bob)],[(180,137+bob),(225,106+bob),(250,63+bob)]];legs=[[(132,hip),(95,296+bob),(66,351+bob)],[(168,hip),(205,296+bob),(237,353+bob)]]
 elif mode=='run':
  swing=math.sin(phase*2*math.pi);arms=[[(120,137+bob),(99+20*swing,177+bob),(74+40*swing,205+bob)],[(180,137+bob),(201-20*swing,177+bob),(226-40*swing,205+bob)]]
  legs=[[(132,hip),(113+32*swing,302+bob),(84+60*swing,354+bob-20*max(0,swing))],[(168,hip),(187-32*swing,302+bob),(216-60*swing,354+bob-20*max(0,-swing))]]
 elif mode=='grip':
  arms=[[(120,137+bob),(66,114+bob),(15,82+bob)],[(180,137+bob),(234,114+bob),(285,82+bob)]];legs=[[(132,hip),(108,303+bob),(83,350+bob)],[(168,hip),(198,299+bob),(222,348+bob)]]
 elif mode=='pray':
  arms=[[(120,137+bob),(108,181+bob),(149,180+bob)],[(180,137+bob),(192,181+bob),(151,180+bob)]];legs=[[(132,hip),(128,305+bob),(127,365+bob)],[(168,hip),(172,305+bob),(174,365+bob)]]
 elif mode=='drink':
  arms=[[(120,137+bob),(100,181+bob),(83,219+bob)],[(180,137+bob),(205,155+bob),(168,82+bob)]];legs=[[(132,hip),(128,305+bob),(127,365+bob)],[(168,hip),(172,305+bob),(174,365+bob)]]
 else:
  arms=[[(120,137+bob),(96,181+bob),(91,225+bob)],[(180,137+bob),(204,181+bob),(209,225+bob)]];legs=[[(132,hip),(128,305+bob),(127,365+bob)],[(168,hip),(172,305+bob),(174,365+bob)]]
 # Joint-based arm gesture, interpolated so it eases with speech amplitude.
 if gesture and mode=='stand':
  g=max(0.,min(1.,gesture));start,elbow,hand=arms[1]
  arms[1]=[start,(elbow[0]*(1-g)+219*g,elbow[1]*(1-g)+(166+bob)*g),(hand[0]*(1-g)+244*g,hand[1]*(1-g)+(146+bob)*g)]
 for leg in legs:
  limb(d,leg,pants,20);a=leg[-1];limb(d,[a,(a[0]+18,a[1]+2)],(83,68,63),13)
 for arm in arms:
  limb(d,arm,shirt,17);a=arm[-1];d.ellipse((a[0]-9,a[1]-9,a[0]+9,a[1]+9),fill=skin,outline=(12,17,25),width=2)
 d.rounded_rectangle((116,126+bob,184,hip+17),9,fill=shirt,outline=(12,17,25),width=5)
 d.line((135,135+bob,135,hip+6),fill=(234,128,125) if not grey else (188,190,191),width=3)
 d.line((150,127+bob,150,110+bob),fill=skin,width=11)
 d.ellipse((head[0]-46,head[1]-46,head[0]+46,head[1]+46),fill=skin,outline=(12,17,25),width=5)
 d.pieslice((103,31+bob,197,128+bob),180,355,fill=(49,29,34))
 if gender=='feminine':d.ellipse((184,49+bob,199,117+bob),fill=(49,29,34))
 for ex in (134,166):
  if blink:d.line((ex-5,79+bob,ex+5,79+bob),fill=(12,17,25),width=3)
  else:d.ellipse((ex-3,75+bob,ex+3,82+bob),fill=(12,17,25))
  if emotion in ('sad','worried'):d.line((ex-7,67+bob+(2 if ex<150 else 0),ex+6,67+bob+(0 if ex<150 else 2)),fill=(12,17,25),width=2)
  elif emotion=='stern':d.line((ex-7,65+bob,ex+6,69+bob),fill=(12,17,25),width=2)
 if mouth or mode in ('fall','grip','run'):
  mh=9 if mouth<2 else 16;d.ellipse((144,94+bob,156,94+bob+mh),fill=(18,21,28))
 elif grey or emotion in ('sad','worried','stern'):d.arc((140,99+bob,160,112+bob),180,360,fill=(19,21,27),width=3)
 else:d.arc((139,90+bob,161,108+bob),0,180,fill=(19,21,27),width=3)
 if mode=='drink':
  d.rounded_rectangle((163,40+bob,177,76+bob),4,fill=(101,223,146),outline=(12,20,25),width=3);d.rectangle((167,33+bob,173,41+bob),fill=(207,220,194))
 return im

def actor(im,x,y,sc=1,mode='stand',phase=0,grey=False,col=None,rot=0,mouth=0,emotion='neutral',blink=False,gesture=0,gender='male'):
 fig=figure(mode,phase,grey=grey,col=col,mouth=mouth,emotion=emotion,blink=blink,gesture=gesture,gender=gender).image
 fig=fig.resize((round(fig.width*sc),round(fig.height*sc)),Image.Resampling.LANCZOS)
 if rot:fig=fig.rotate(rot,Image.Resampling.BICUBIC,expand=True)
 im.alpha_composite(Sprite(fig),(x,y))
