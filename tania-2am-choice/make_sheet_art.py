from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import art_rig
P=Path(__file__).resolve().parent
BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';REG='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
im=Image.new('RGBA',(1800,1450),(237,232,218,255));d=ImageDraw.Draw(im)
d.rectangle((0,0,1800,135),fill=(23,39,53,255));d.text((60,30),'TANIA — 2 AM CHOICE',font=ImageFont.truetype(BOLD,50),fill='white')
d.text((62,91),'Polished 2D cel-shaded models • registered bodies, acting poses, expressions and visemes',font=ImageFont.truetype(REG,23),fill='#cad8dd')
entries=[
    ('tania','base',180,'TANIA','Teal kurta • low bun'),
    ('tania','shocked',530,'TANIA — SHOCK','Same model • reaction pose'),
    ('meem','base',880,'MEEM','Yellow outfit • braid • mehendi'),
    ('meem','plead',1230,'MEEM — PLEA','Same model • folded-hand plea'),
]
for name,pose,x,label,desc in entries:
    if name=='meem' and pose=='plead':
        art=art_rig.assemble(name,pose,'sad',0,0,'plead',0,t=5,test=True)
    else:
        art=art_rig.assemble(name,pose,'normal',0,0,'rest',0)
    art=art_rig.premul_resize(art,(round(art.width*580/art.height),580))
    im.alpha_composite(art,(round(x-art.width/2),155))
    d=ImageDraw.Draw(im);d.text((x-155,790),label,font=ImageFont.truetype(BOLD,23),fill=(27,43,54,255));d.text((x-165,830),desc,font=ImageFont.truetype(REG,18),fill=(65,74,78,255))
art_rig.sleeping(im,'husband-sleep',1585,350,310,1.0,'sheet');art_rig.sleeping(im,'father-sleep',1585,585,310,1.0,'sheet')
d=ImageDraw.Draw(im);d.text((1430,790),'HUSBAND / FATHER',font=ImageFont.truetype(BOLD,23),fill=(27,43,54,255));d.text((1425,830),'Navy panjabi / white panjabi',font=ImageFont.truetype(REG,18),fill=(65,74,78,255))
d.line((60,885,1740,885),fill=(119,126,124,255),width=3)
states=[('NORMAL','normal',0,0),('HAPPY','happy',0,0),('ANGRY','angry',0,0),('SAD','sad',0,0),('SHOCKED','shocked',0,0),('THINKING','thinking',0,1)]
for row,name in enumerate(('tania','meem')):
    y=920+row*260;d.text((55,y+35),name.upper(),font=ImageFont.truetype(BOLD,26),fill=(27,43,54,255))
    for col,(label,expr,eyes,viseme) in enumerate(states):
        art=art_rig.assemble(name,'base',expr,eyes,viseme,'rest',0)
        cx=art.width//2
        head=art.crop((cx-155,0,cx+155,345)).resize((200,200),Image.Resampling.LANCZOS)
        x=225+col*255;im.alpha_composite(head,(x,y));d=ImageDraw.Draw(im);d.text((x+20,y+207),label,font=ImageFont.truetype(BOLD,18),fill=(45,55,60,255))
im.convert('RGB').save(P/'character-sheet.png')
