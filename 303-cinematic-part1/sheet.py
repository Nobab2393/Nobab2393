from PIL import Image,ImageDraw,ImageFont
import rig
from pathlib import Path
P=Path(__file__).resolve().parent
im=Image.new('RGBA',(1600,1500),(6,13,21,255));d=ImageDraw.Draw(im)
f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';font=lambda s:ImageFont.truetype(f,s)
d.text((70,48),'3:03  |  CINEMATIC STICKMAN CHARACTER RIGS',font=ImageFont.truetype(b,39),fill='white');d.text((72,110),'Final project colours — mother is a voice only and is never shown',font=font(26),fill='#b7cbd2')
for i,(name,identity,red,label) in enumerate([('Tamim','Tamim',False,'BLUE'),('Landlord','Landlord',False,'BROWN'),('Neighbor','Neighbor',False,'MAROON'),('Other Tamim','Tamim',True,'BLUE + RED EYES')]):
 x=200+i*400;rig.draw(im,(x,520),[(x-45,795),(x+45,795)],[((x-78,460),(x-104,554)),((x+78,460),(x+104,554))],identity,red_eyes=red)
 d=ImageDraw.Draw(im);d.text((x-95,850),name,font=ImageFont.truetype(b,29),fill=rig.COLOURS[identity]);d.text((x-90,897),label,font=font(22),fill='#b7cbd2')
d.line((60,945,1540,945),fill='#425762',width=2);d.text((70,975),'EYES & MOUTH STATES',font=ImageFont.truetype(b,31),fill='white')
for i,(label,e,m,emo,red) in enumerate([('OPEN',0,0,'neutral',False),('HALF',1,0,'neutral',False),('BLINK',2,0,'neutral',False),('SMALL',0,1,'neutral',False),('WIDE',0,2,'neutral',False),('FEAR',0,0,'fear',False),('RED EYES',0,0,'neutral',True)]):
 tmp=Image.new('RGBA',(350,700));rig.draw(tmp,(175,460),[(145,730),(205,730)],[((100,400),(90,470)),((250,400),(260,470))],eyes=e,mouth=m,emotion=emo,red_eyes=red)
 head=tmp.crop((96,100,254,260)).resize((145,147),Image.Resampling.LANCZOS);px=70+i*215;im.alpha_composite(head,(px,1050));d=ImageDraw.Draw(im);d.text((px+8,1220),label,font=font(21),fill='white')
d.text((70,1350),'Jointed head / neck / torso / upper & lower arms / hands / upper & lower legs / feet.',font=font(22),fill='#b7cbd2')
im.convert('RGB').save(P/'character-sheet.png')
