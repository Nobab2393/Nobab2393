"""Character colour/outfit sheet and production list."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import rig
P=Path(__file__).resolve().parent
im=Image.new('RGBA',(1800,1200),(8,17,25,255));d=ImageDraw.Draw(im)
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';reg='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
d.text((60,45),'AVENGERS: DOOMSDAY — DHAKA',font=ImageFont.truetype(bold,52),fill='white')
d.text((60,115),'Fixed character colours • dressed jointed 2D stick figures • Bangla cinematic trailer',font=ImageFont.truetype(reg,26),fill='#b6cbd0')
entries=[('Sam',200,'SAM WILSON','Blue suit • white star • goggles'),('Doom',550,'DOCTOR DOOM','Green cloak • hood • Tony face reveal'),('Doombot',900,'DOOMBOTS','Orange armour • red eyes'),('AllyWhite',1250,'ALLY — WHITE','White jacket • dark boots'),('AllyPink',1600,'ALLY — PINK','Pink jacket • dark boots')]
for identity,x,name,desc in entries:
    rig.shadow(im,x,930,.95,.35);rig.draw(im,x,930,.95,identity,1.2,walking=identity=='Doombot',mode='talk' if identity=='Doom' else 'idle',emotion='neutral',face_reveal=identity=='Doom')
    d=ImageDraw.Draw(im);c=rig.COLOURS[identity]
    d.text((x-145,1000),name,font=ImageFont.truetype(bold,26),fill=c)
    d.text((x-145,1045),desc,font=ImageFont.truetype(reg,20),fill='#d5dfe2')
    d.text((x-145,1080),'RGBA '+str(c),font=ImageFont.truetype(reg,17),fill='#829aa3')
d.line((60,1130,1740,1130),fill='#40545d',width=2)
d.text((60,1150),'No colour changes. No realistic humans. No extra named characters. No text/logos in backgrounds.',font=ImageFont.truetype(reg,21),fill='#b6cbd0')
im.convert('RGB').save(P/'character-sheet.png')
