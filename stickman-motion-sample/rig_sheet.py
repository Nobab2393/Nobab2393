from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
p=Path(__file__).resolve().parent
im=Image.new('RGB',(1200,1600),'#fafaf7');d=ImageDraw.Draw(im)
f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';fb='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font=lambda s:ImageFont.truetype(f,s)
title=ImageFont.truetype(fb,50);small=font(25);med=font(31)
d.text((60,48),'STICKMAN — PUPPET RIG',font=title,fill='#151515');d.text((62,122),'Articulated parts, face states, and joint pivots',font=med,fill='#505050')
# neutral assembled rig
ink='#111111';blue='#216ac3';w=14
P={'head':(315,330),'neck':(315,402),'shoulder':(315,428),'hip':(315,660),'le':(223,525),'lh':(153,616),'re':(407,525),'rh':(477,616),'lk':(261,805),'lf':(217,951),'rk':(369,805),'rf':(413,951)}
d.ellipse((245,258,385,398),outline=ink,width=w);d.line([P['shoulder'],P['hip']],fill=ink,width=w)
for pts in [('shoulder','le','lh'),('shoulder','re','rh'),('hip','lk','lf'),('hip','rk','rf')]:d.line([P[v] for v in pts],fill=ink,width=w,joint='curve')
for x,y in [P[k] for k in ('shoulder','hip','le','lh','re','rh','lk','lf','rk','rf')]:d.ellipse((x-9,y-9,x+9,y+9),fill=blue)
d.ellipse((284,305,295,320),fill=ink);d.ellipse((335,305,346,320),fill=ink);d.arc((290,320,340,352),0,180,fill=ink,width=4)
d.text((100,1005),'Assembled puppet',font=med,fill=ink);d.text((100,1050),'Blue dots = articulated joints',font=small,fill=blue)
# separated body parts
x=660;d.text((x,225),'Separate rig parts',font=med,fill=ink)
labels=['Head / face','Torso','Upper arms × 2','Forearms × 2','Hands × 2','Upper legs × 2','Lower legs × 2','Feet × 2']
for i,s in enumerate(labels):
 y=286+i*72;d.text((x+95,y),s,font=small,fill=ink)
 if i==0:d.ellipse((x,y-3,x+47,y+44),outline=ink,width=5)
 elif i in (4,7):d.ellipse((x+7,y+3,x+31,y+27),fill=ink)
 else:d.line((x+6,y+9,x+52,y+34),fill=ink,width=8)
d.line((60,1120,1140,1120),fill='#d6d6d2',width=2);d.text((60,1150),'FACE SWITCHES',font=ImageFont.truetype(fb,33),fill=ink)
for col,(label,mode) in enumerate([('OPEN','open'),('HALF','half'),('CLOSED','closed')]):
 x=170+col*185;y=1290;d.ellipse((x-70,y-70,x+70,y+70),outline=ink,width=8)
 for ex in (x-25,x+25):
  if mode=='open':d.ellipse((ex-6,y-17,ex+6,y+1),fill=ink)
  elif mode=='half':d.line((ex-9,y-7,ex+9,y-7),fill=ink,width=6);d.ellipse((ex-4,y-7,ex+4,y),fill=ink)
  else:d.arc((ex-10,y-17,ex+10,y),0,180,fill=ink,width=4)
 d.arc((x-22,y+5,x+22,y+31),0,180,fill=ink,width=4);d.text((x-42,y+85),label,font=small,fill=ink)
for col,(label,mode) in enumerate([('CLOSED',0),('SMALL',1),('WIDE',2)]):
 x=720+col*150;y=1290
 if mode==0:d.arc((x-25,y-14,x+25,y+20),0,180,fill=ink,width=5)
 if mode==1:d.ellipse((x-12,y-15,x+12,y+15),outline=ink,width=5)
 if mode==2:d.ellipse((x-23,y-28,x+23,y+28),fill=ink)
 d.text((x-48,y+85),label,font=small,fill=ink)
d.text((100,1470),'Eyes: 3 states',font=med,fill=ink);d.text((702,1470),'Mouth: 3 states',font=med,fill=ink)
im.save(p/'stickman-rig-sheet.png')
