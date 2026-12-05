from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import rig
P=Path(__file__).resolve().parent;im=Image.new('RGBA',(1800,2300),(10,20,29,255));d=ImageDraw.Draw(im);f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';font=lambda n:ImageFont.truetype(f,n);bold=lambda n:ImageFont.truetype(b,n)
d.text((70,42),'3:03  |  PART 3  —  FINAL',font=bold(46),fill='white');d.text((70,110),'Cinematic stickman character sheet • linked, articulated joints',font=font(27),fill='#b1c7cb')
roles=[('TAMIM','blue scarf','Tamim'),('LANDLORD','brown scarf','Landlord'),('MOTHER','cream scarf','Mother'),('OTHER MOTHER','same cream scarf','Mother'),('RABBI','grey scarf / teenager','Rabbi'),('NEW TENANT','purple scarf','Tenant')]
for i,(name,desc,role) in enumerate(roles):
 x=300+(i%3)*600;y=510+(i//3)*775;rig.draw(im,(x,y),[(x-65,y+270),(x+65,y+270)],[((x-75,y-65),(x-100,y+22)),((x+75,y-65),(x+100,y+22))],role);d=ImageDraw.Draw(im);d.text((x-180,y+310),name,font=bold(29),fill=rig.COLOURS[role]);d.text((x-180,y+354),desc,font=font(24),fill='#c8d5d7')
d.line((60,1710,1740,1710),fill='#43555c',width=2);d.text((70,1750),'FACE STATES',font=bold(32),fill='white')
labels=[('OPEN',0,0,'neutral'),('HALF',1,0,'neutral'),('BLINK',2,0,'neutral'),('SMALL',0,1,'neutral'),('WIDE',0,2,'neutral'),('FEAR',0,0,'fear'),('FROWN',0,0,'sad'),('SMILE',0,0,'smile')]
for i,(label,e,m,emotion) in enumerate(labels):
 tmp=Image.new('RGBA',(350,800));rig.draw(tmp,(175,460),[(130,730),(220,730)],[((100,400),(90,470)),((250,400),(260,470))],eyes=e,mouth=m,emotion=emotion);pic=tmp.crop((95,105,255,263)).resize((160,160));x=75+i*205;im.alpha_composite(pic,(x,1810));d=ImageDraw.Draw(im);d.text((x+10,1980),label,font=font(20),fill='white')
d.text((70,2115),'Mother and her look-alike share the same model and identifier.',font=font(26),fill='#b1c7cb');d.text((70,2160),'Rabbi uses the established grey portrait identifier.',font=font(26),fill='#b1c7cb');im.convert('RGB').save(P/'character-sheet.png')
