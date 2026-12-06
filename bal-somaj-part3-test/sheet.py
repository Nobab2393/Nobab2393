from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import rig
P=Path(__file__).resolve().parent;im=Image.new('RGB',(1800,2280),'#151826');d=ImageDraw.Draw(im)
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s);b=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
d.text((65,35),'BAL SOMAJ 2009  /  FINALE',font=b(51),fill='#f8e9d0');d.text((65,105),'DRESSED STICKMAN CAST  •  PART 3 APPROVAL SHEET',font=f(25),fill='#d9b878')
roles=[('Tanvir','Glasses / teal kurta'),('Masud','Rust waistcoat'),('Roni','Magenta suit'),('Sakib','Groom / cream sherwani'),('Nantu','DJ / violet jacket'),('Jabbar','Teacher / white panjabi'),('Riya','Bride / red sari'),('Auntie','Canteen / olive sari'),('Waiter','White shirt / dark vest'),('Shadow','Unidentified / dark coat')]
for i,(name,caption) in enumerate(roles):
 row,col=divmod(i,4);x=40+col*440;y=165+row*610;d.rounded_rectangle((x,y,x+405,y+570),radius=22,fill='#242435',outline='#55434b',width=3);actor=rig.draw(name,emotion='smile' if name in ('Riya','Jabbar') else 'neutral');actor.thumbnail((305,460));im.paste(actor,(x+51,y+10),actor);d=ImageDraw.Draw(im);d.text((x+25,y+465),name.upper(),font=b(27),fill=('#adbacd' if name=='Shadow' else rig.CAST[name][0]));d.text((x+25,y+510),caption,font=f(19),fill='#e4d5ca')
for col,title,lines in [(2,'CONTINUITY',['Same cast, colours','and wedding outfits.','The auntie is now older.']),(3,'MYSTERY',['Shadow stays unidentified.','All flashback figures','remain fully clothed.'])]:
 x=40+col*440;y=1385;d.rounded_rectangle((x,y,x+405,y+570),radius=22,fill='#242435',outline='#55434b',width=3);d.text((x+25,y+35),title,font=b(25),fill='#e9c780')
 for i,line in enumerate(lines):d.text((x+25,y+100+i*40),line,font=f(20),fill='#e4d5ca')
d.text((65,2090),'Outfits and new supporting characters shown before animation.',font=f(25),fill='#ccbfb7');im.save(P/'character-sheet.png')
