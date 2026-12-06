from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import walk
P=Path(__file__).resolve().parent
im=Image.new('RGBA',(1500,1480),'#f7f5ec');d=ImageDraw.Draw(im)
f='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
d.text((65,48),'CEL BOY — WALK RIG & KEY POSES',font=ImageFont.truetype(b,45),fill=walk.rig.INK)
d.text((67,120),'Same yellow hoodie / red beanie rig, with a side-facing head for the walk',font=ImageFont.truetype(f,27),fill='#58565c')
for i,(label,t) in enumerate([('CONTACT',3.2),('DOWN',3.44),('PASSING',3.68),('UP',3.84),('CONTACT',4.0)]):
 x=walk.bodyx(t);tmp=Image.new('RGBA',(walk.W,walk.H));walk.draw_character(tmp,t)
 tile=tmp.crop((int(x-190),650,int(x+190),1540)).resize((248,581),Image.Resampling.LANCZOS)
 im.alpha_composite(tile,(30+i*290,200));d=ImageDraw.Draw(im);d.text((65+i*290,805),label,font=ImageFont.truetype(b,23),fill=walk.rig.INK)
d.line((65,865,1435,865),fill='#d0ccc3',width=3)
side=walk.profile().resize((245,254),Image.Resampling.LANCZOS);front=walk.rig.head().resize((245,254),Image.Resampling.LANCZOS)
im.alpha_composite(side,(95,936));im.alpha_composite(front,(390,936));d=ImageDraw.Draw(im)
d.text((125,1200),'Walking profile',font=ImageFont.truetype(f,23),fill=walk.rig.INK);d.text((438,1200),'Front face',font=ImageFont.truetype(f,23),fill=walk.rig.INK)
# Heel roll sequence drawn with the same actual heel/toe foot geometry.
for i,(q,label) in enumerate([(0,'HEEL'),(.25,'FLAT'),(.58,'TOE')]):
 x=790+i*190;h,y,a=walk.stance(x,q);walk.foot_draw(im,(h,1080+y-walk.FLOOR,a,'stance',q));d=ImageDraw.Draw(im);d.line((x-20,1080,x+105,1080),fill='#9b8a7a',width=3);d.text((x+4,1135),label,font=ImageFont.truetype(b,22),fill=walk.rig.INK)
d.text((760,1199),'Support pivots: heel → flat → toe',font=ImageFont.truetype(f,23),fill=walk.rig.INK)
d.text((65,1360),'Separate torso, upper/lower limbs, hands, shoes, head, three eye and mouth states.',font=ImageFont.truetype(f,24),fill='#58565c')
im.convert('RGB').save(P/'walk-rig-sheet.png')
