from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import rig
P=Path(__file__).resolve().parent
im=Image.new('RGBA',(1500,1600),'#f7f5ec');d=ImageDraw.Draw(im)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f=lambda n:ImageFont.truetype(font,n);b=lambda n:ImageFont.truetype(bold,n)
d.text((70,45),'CEL-SHADED BOY — PUPPET RIG',font=b(48),fill=rig.INK);d.text((72,112),'Separate articulated pieces, eye and mouth switches',font=f(30),fill='#58565c')
rig.draw_boy(im,(300,690),[(250,930),(350,930)],[((157,585),(136,685)),((443,585),(465,685))])
d.text((170,1010),'Assembled neutral',font=b(27),fill=rig.INK)
# Actual independent component graphics, isolated as used by the renderer.
head=rig.head().resize((240,249));im.alpha_composite(head,(625,200));body=rig.torso().resize((200,197));im.alpha_composite(body,(1060,220))
d.text((642,470),'Head / face / cap',font=f(23),fill=rig.INK);d.text((1095,470),'Torso + hood',font=f(23),fill=rig.INK)
for idx,(label,base,shade,width) in enumerate([('Upper arm',rig.YELLOW,rig.YELLOW_SH,65),('Forearm',rig.YELLOW,rig.YELLOW_SH,54),('Upper leg',rig.PANTS,rig.PANTS_SH,68),('Lower leg',rig.PANTS,rig.PANTS_SH,61)]):
 x=640+idx*190;rig.limb(im,(x,590),(x+45,710),width,base,shade);d=ImageDraw.Draw(im);d.text((x-38,755),label,font=f(22),fill=rig.INK)
rig.hand(im,645,856,27);rig.hand(im,715,856,27,opened=True);rig.shoe(im,(900,860),1);rig.shoe(im,(1035,860),-1);d=ImageDraw.Draw(im);d.text((606,919),'Hands: fist / wave',font=f(23),fill=rig.INK);d.text((890,919),'Feet ×2',font=f(23),fill=rig.INK)
d.line((65,1070,1435,1070),fill='#d0ccc3',width=3);d.text((70,1102),'FACE STATES',font=b(32),fill=rig.INK)
for i,(label,eye,mouth,surprise) in enumerate([('OPEN',0,0,False),('HALF',1,0,False),('CLOSED',2,0,False),('SMALL OPEN',0,1,False),('WIDE OPEN',0,2,False),('SURPRISED',0,0,True)]):
 x=60+i*235;part=rig.head(eye,mouth,0,surprise).resize((200,208),Image.Resampling.LANCZOS);im.alpha_composite(part,(x,1180));d=ImageDraw.Draw(im);d.text((x+24,1415),label,font=f(22),fill=rig.INK)
d.text((72,1500),'Blueprints: limbs bend at shoulder, elbow, hip, knee and ankle; face and cap animate separately.',font=f(23),fill='#58565c')
im.convert('RGB').save(P/'cel-boy-rig-sheet.png')
