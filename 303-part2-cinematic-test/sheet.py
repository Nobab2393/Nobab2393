"""Character/face sheet for the Part 2 cinematic-stickman approval test."""
from PIL import Image,ImageDraw,ImageFont
import rig
from pathlib import Path
P=Path(__file__).resolve().parent;im=Image.new('RGBA',(2000,2390),(10,20,29,255));d=ImageDraw.Draw(im)
fn='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';f=lambda n:ImageFont.truetype(fn,n);b=lambda n:ImageFont.truetype(bold,n)
d.text((70,40),'3:03  |  PART 2 CINEMATIC STICKMAN',font=b(48),fill=(236,242,242));d.text((73,112),'Jointed figures • fixed identifiers • the two mothers are visually identical',font=f(27),fill=(165,185,191))
roles=[('TAMIM','blue scarf','Tamim',False),('OTHER TAMIM','blue / red eyes','Tamim',True),('LANDLORD','brown scarf','Landlord',False),('NEIGHBOR','maroon scarf','Neighbor',False),('FAISAL','green scarf','Faisal',False),('OTHER FAISAL','same green scarf','Faisal',False),('MOTHER','cream scarf','Mother',False),('OTHER MOTHER','same cream scarf','Mother',False)]
for i,(name,note,id,red) in enumerate(roles):
 row=i//4;col=i%4;x=250+col*500;hipy=505+row*775
 rig.draw(im,(x,hipy),[(x-65,hipy+270),(x+65,hipy+270)],[((x-75,hipy-65),(x-100,hipy+22)),((x+75,hipy-65),(x+100,hipy+22))],id,red_eyes=red)
 d=ImageDraw.Draw(im);d.text((x-155,hipy+312),name,font=b(25),fill=rig.COLOURS[id]);d.text((x-155,hipy+354),note,font=f(22),fill=(198,211,213))
# Rabbi is seen only in a framed portrait.
d.line((60,1710,1940,1710),fill=(61,83,91),width=3);d.text((75,1738),'FACE STATES',font=b(34),fill='white')
labels=[('OPEN',0,0,'neutral'),('HALF',1,0,'neutral'),('BLINK',2,0,'neutral'),('SMALL',0,1,'neutral'),('WIDE',0,2,'neutral'),('FEAR',0,0,'fear'),('FROWN',0,0,'sad'),('SMILE',0,0,'smile')]
for i,(label,e,m,emo) in enumerate(labels):
 tmp=Image.new('RGBA',(350,800));rig.draw(tmp,(175,460),[(130,730),(220,730)],[((100,400),(90,470)),((250,400),(260,470))],eyes=e,mouth=m,emotion=emo);pic=tmp.crop((95,105,255,263)).resize((165,165),Image.Resampling.LANCZOS);x=75+i*185;im.alpha_composite(pic,(x,1800));d=ImageDraw.Draw(im);d.text((x+12,1980),label,font=f(22),fill=(221,233,232))
d.rounded_rectangle((1665,1800,1925,2090),radius=9,fill=(28,38,43),outline=(162,177,181),width=6);d.ellipse((1745,1840,1835,1930),fill=(34,44,50),outline=(189,204,207),width=5);d.line((1790,1930,1790,2010),fill=(189,204,207),width=7);d.line((1750,1965,1830,1965),fill=(189,204,207),width=6);d.text((1702,2040),'RABBI',font=b(23),fill=rig.COLOURS['Rabbi']);d.text((70,2175),'Separate head, neck, torso, upper/lower arms and legs, hands and feet.',font=f(28),fill=(170,189,193));d.text((70,2230),'Mother look-alikes share the same design; only the eventual smile gives a clue.',font=f(26),fill=(170,189,193))
im.convert('RGB').save(P/'character-sheet.png')
