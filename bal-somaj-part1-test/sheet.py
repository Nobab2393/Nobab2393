from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import rig
P=Path(__file__).resolve().parent;im=Image.new('RGB',(1800,1680),'#151826');d=ImageDraw.Draw(im)
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s);b=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
d.text((65,40),'BAL SOMAJ 2009  /  PART 1',font=b(51),fill='#f8e9d0');d.text((65,115),'DRESSED STICKMAN CAST  •  WEDDING COMEDY',font=f(25),fill='#d9b878')
roles=[('Tanvir','Glasses / teal kurta'),('Masud','Rust waistcoat'),('Roni','Magenta suit'),('Sakib','Groom / cream sherwani'),('Nantu','DJ / violet jacket'),('Jabbar','Teacher / white panjabi'),('Riya','Bride / red sari')]
for i,(name,caption) in enumerate(roles):
 row,col=divmod(i,4);x=40+col*440;y=180+row*610;d.rounded_rectangle((x,y,x+405,y+570),radius=22,fill='#242435',outline='#55434b',width=3);actor=rig.draw(name);actor.thumbnail((305,460));im.paste(actor,(x+51,y+10),actor);d=ImageDraw.Draw(im);d.text((x+25,y+465),name.upper(),font=b(27),fill=rig.CAST[name][0]);d.text((x+25,y+510),caption,font=f(19),fill='#e4d5ca')
x=1360;y=790;d.rounded_rectangle((x,y,x+405,y+570),radius=22,fill='#242435',outline='#55434b',width=3);d.text((x+25,y+35),'FLASHBACK',font=b(25),fill='#e9c780');d.text((x+25,y+85),'Same four characters',font=f(20),fill='#e4d5ca');d.text((x+25,y+120),'in school uniforms.',font=f(20),fill='#e4d5ca');d.text((x+25,y+190),'Expressions & movement:',font=f(19),fill='#e4d5ca');d.text((x+25,y+225),'blink • speak • react',font=f(19),fill='#e4d5ca');d.text((x+25,y+260),'articulated limbs',font=f(19),fill='#e4d5ca');d.text((65,1480),'Articulated limbs and visible outfits; designs shown before the motion test.',font=f(25),fill='#ccbfb7');im.save(P/'character-sheet.png')
