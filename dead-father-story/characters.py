"""Minimal, clothed stick figures for the rural-night story and preview."""
from PIL import Image, ImageDraw, ImageFont
import math

INK=(8,13,17,255)
PALE=(137,157,159,255)
STYLES={
 'Rafi':((43,65,72,255),(20,29,34,255),'shirt'),
 'Mother':((73,56,66,255),(23,27,32,255),'sari'),
 'Father':((59,69,65,255),(24,30,31,255),'shirt'),
 'Shadow':((29,34,39,255),(12,18,22,255),'coat')}

def figure(canvas, pos, scale=1, who='Rafi', emotion='fear', phase=0, horror=False, phone=False, reach=0, ear=0, kneel=0, tears=False, blink=False):
    """Articulated head, torso and jointed limbs; pos is the top-center."""
    x,y=pos; s=scale; shirt,pants,kind=STYLES[who]; d=ImageDraw.Draw(canvas,'RGBA')
    def p(a): return (int(x+a[0]*s),int(y+a[1]*s))
    def line(points,fill,width):
        pts=[p(q) for q in points];d.line(pts,fill=INK,width=max(1,int((width+5)*s)),joint='curve');d.line(pts,fill=fill,width=max(1,int(width*s)),joint='curve')
    def ell(box,fill,outline=None,w=1):
        a,b,c,e=box;d.ellipse((int(x+a*s),int(y+b*s),int(x+c*s),int(y+e*s)),fill=fill,outline=outline,width=max(1,int(w*s)))
    sway=2*math.sin(phase); tilt=2*math.sin(phase*.8)
    line([(-14+sway,131),(-22+sway-10*kneel,165+24*kneel),(-26+sway-30*kneel,202)],pants,8)
    line([(14+sway,131),(23+sway+24*kneel,164+20*kneel),(26+sway+45*kneel,202)],pants,8)
    line([(-26+sway-30*kneel,202),(-39+sway-30*kneel,204)],(14,20,23,255),9)
    line([(26+sway+45*kneel,202),(39+sway+45*kneel,204)],(14,20,23,255),9)
    # Sleeved arms, with distinct bent joints rather than floating props.
    line([(-23+sway,76),(-39+sway,105),(-45+sway,132)],shirt,8)
    end=(38+sway+20*reach,104-18*reach) if phone else (46+sway+42*reach,132-24*reach)
    if phone: end=(end[0]*(1-ear)+(28+sway)*ear,end[1]*(1-ear)+38*ear)
    line([(23+sway,76),(40+sway+17*reach,99-8*reach-28*ear),end],shirt,8)
    if kind=='sari':
        d.polygon([p(q) for q in [(-24+sway,72),(23+sway,72),(32+sway,145),(-29+sway,145)]],fill=shirt,outline=INK,width=max(1,int(4*s)))
        line([(-17+sway,76),(17+sway,126)],(112,83,92,255),3)
    else:
        a=p((-25+sway,70));b=p((25+sway,136));d.rounded_rectangle((*a,*b),radius=int(7*s),fill=shirt,outline=INK,width=max(1,int(4*s)))
        if kind=='coat': line([(sway,74),(sway,132)],(52,59,64,255),2)
    line([(sway,69),(sway+tilt,58)],(20,26,29,255),6)
    ell((-25+tilt,7,25+tilt,57),(16,22,25,255),(82,101,104,255),2)
    # Quiet eyes remain muted; white is reserved for supernatural beats.
    eye=(239,255,255,255) if horror else PALE
    for e in (-9,9):
        if horror: ell((e-5+tilt,25,e+5+tilt,35),(163,242,244,45))
        if blink: line([(e-3+tilt,30),(e+3+tilt,30)],eye,1)
        else: ell((e-2+tilt,28,e+2+tilt,32),eye)
    if tears:
        for dx in (-9,9): ell((dx-1+tilt,35,dx+2+tilt,40),(225,245,247,255))
    if emotion=='fear':
        line([(-14+tilt,22),(-5+tilt,24)],PALE,1);line([(5+tilt,24),(14+tilt,22)],PALE,1)
        ell((-3+tilt,40,3+tilt,45),PALE)
    elif emotion=='sad': line([(-6+tilt,44),(tilt,41),(6+tilt,44)],PALE,1)
    else: line([(-6+tilt,42),(6+tilt,42)],PALE,1)
    if phone:
        px,py=end; a=p((px-6,py-16));b=p((px+8,py+8));d.rounded_rectangle((*a,*b),radius=max(2,int(3*s)),fill=(20,30,37,255),outline=(92,212,216,255),width=max(1,int(2*s)))
        a=p((px-3,py-12));b=p((px+5,py+3));d.rectangle((*a,*b),fill=(133,226,223,255))

def sheet(path):
    im=Image.new('RGB',(1600,1050),(9,18,24));d=ImageDraw.Draw(im)
    title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',44)
    med=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',28)
    small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
    d.text((55,30),'DEAD FATHER CALLING  /  CHARACTER SHEET',font=title,fill=(217,239,237))
    d.text((57,88),'Clothed, minimalist stick figures  •  blue-green rural night  •  no gore',font=small,fill=(145,174,174))
    for j,(name,sub) in enumerate([('Rafi','Teenage boy · charcoal teal shirt'),('Mother','Muted plum sari · frightened'),('Father','River memory · dark kurta'),('Shadow','Unknown · long dark coat')]):
        x=45+j*390
        d.rounded_rectangle((x,140,x+365,680),radius=12,fill=(18,31,38),outline=(51,82,84),width=2)
        d.text((x+20,160),name,font=med,fill=(220,236,232));d.text((x+20,201),sub,font=small,fill=(148,174,175))
        figure(im,(x+183,270),1.72,name,'fear' if name in ('Rafi','Mother') else 'sad',phone=name=='Rafi')
    d.text((55,727),'RAFI: FACE STATES',font=med,fill=(215,233,231))
    for i,(label,emotion,horror) in enumerate([('Listening','neutral',False),('Fear','fear',False),('Tears / sorrow','sad',False),('Horror moment','fear',True)]):
        x=80+i*370
        d.rounded_rectangle((x,785,x+330,1007),radius=10,fill=(18,31,38),outline=(51,82,84),width=2)
        figure(im,(x+163,805),.7,'Rafi',emotion,horror=horror)
        d.text((x+18,974),label,font=small,fill=(188,215,212))
    im.save(path)
if __name__=='__main__':sheet('dead-father-story/character-sheet.png')
