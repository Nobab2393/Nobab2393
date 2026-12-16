from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import celrig
P=Path(__file__).resolve().parent
BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';REG='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
im=Image.new('RGBA',(1800,1500),(238,231,214,255));d=ImageDraw.Draw(im)
d.rectangle((0,0,1800,140),fill=(24,40,54,255));d.text((60,35),'TANIA — 2 AM CHOICE',font=ImageFont.truetype(BOLD,50),fill='white')
d.text((62,94),'2D cel-shaded • fixed faces, hair, outfits and colours • six acting states',font=ImageFont.truetype(REG,23),fill='#c8d8dd')
entries=[('Tania',230,'TANIA','Teal night kurta • hair bun'),('Meem',670,'MEEM','Yellow outfit • braid • mehendi'),('Husband',1110,'HUSBAND','Navy panjabi • sleeping'),('Father',1510,'FATHER','White panjabi • grey hair')]
for identity,x,name,desc in entries:
    celrig.draw(im,x,745,.68,identity,1.0,expression='normal',gesture='rest')
    d=ImageDraw.Draw(im);d.text((x-155,790),name,font=ImageFont.truetype(BOLD,28),fill=(28,45,57,255));d.text((x-175,830),desc,font=ImageFont.truetype(REG,20),fill=(65,75,79,255))
d.line((60,885,1740,885),fill=(115,125,125,255),width=3)
states=[('NORMAL','normal',0,0),('HAPPY','happy',1,0),('ANGRY','angry',0,0),('SAD','sad',1,0),('SHOCKED','shocked',0,2),('THINKING','thinking',1,0)]
for row,identity in enumerate(('Tania','Meem')):
    y=920+row*285
    d.text((65,y+35),identity.upper(),font=ImageFont.truetype(BOLD,28),fill=(28,45,57,255))
    for col,(label,expr,eyes,viseme) in enumerate(states):
        tmp=Image.new('RGBA',(500,880),(0,0,0,0));celrig.draw(tmp,250,880,1.0,identity,1.0,expression=expr,eyes=eyes,viseme=viseme)
        head=tmp.crop((85,45,415,390)).resize((205,205),Image.Resampling.LANCZOS)
        x=240+col*255
        im.alpha_composite(head,(x,y));d=ImageDraw.Draw(im);d.text((x+22,y+215),label,font=ImageFont.truetype(BOLD,19),fill=(46,56,61,255))
im.convert('RGB').save(P/'character-sheet.png')
