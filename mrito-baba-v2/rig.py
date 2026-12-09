"""Fresh dressed, black-ink procedural stickman rig for the Rafi story."""
from PIL import Image,ImageDraw,ImageFont
import math
INK=(5,10,13,255)
OUT=(74,101,101,255)
PALETTE={
 'Rafi':((35,68,75,255),(19,30,35,255)),
 'Mother':((76,48,59,255),(29,28,32,255)),
 'Father':((70,69,56,255),(28,32,30,255)),
 'Shadow':((24,35,39,255),(13,21,23,255))}

def actor(im,x,y,s,who='Rafi',phase=0,emotion='neutral',phone=False,ear=0,reach=0,walk=0,horror=False,tears=False,watch=False,kneel=0,raise_arm=0):
    """Position in pixels at top-center. Small articulated parts and breathing."""
    d=ImageDraw.Draw(im,'RGBA');jacket,trousers=PALETTE[who]
    def xy(pt):return (round(x+pt[0]*s),round(y+pt[1]*s))
    def ln(points,color,w):
        p=[xy(z) for z in points];d.line(p,fill=INK,width=max(1,round((w+4)*s)),joint='curve');d.line(p,fill=color,width=max(1,round(w*s)),joint='curve')
    def ell(box,fill,outline=None,w=1):
        a,b,c,e=box;d.ellipse((round(x+a*s),round(y+b*s),round(x+c*s),round(y+e*s)),fill=fill,outline=outline,width=max(1,round(w*s)))
    sway=2*math.sin(phase);bob=1.5*math.sin(phase*1.1)
    # Moving jointed legs and planted feet.
    for side in (-1,1):
        swing=walk*18*math.sin(phase+(0 if side<0 else math.pi));hip=(side*13+sway,132+bob);knee=(side*18+swing*.5+sway+side*20*kneel,165+bob+18*kneel);foot=(side*23+swing+sway+side*33*kneel,203+bob)
        ln([hip,knee,foot],trousers,7);ln([foot,(foot[0]+side*13,foot[1]+2)],(16,24,27,255),8)
    # Left sleeve and hand.
    ln([(-22+sway,77+bob),(-36+sway,105+bob),(-43+sway,130+bob)],jacket,7)
    # Right hand can raise a phone or reach without a floating limb.
    target=(43+sway+32*reach,130+bob-40*reach)
    if phone:target=((38+sway)*(1-ear)+(29+sway)*ear,(105+bob)*(1-ear)+(35+bob)*ear)
    elbow=(38+sway+12*reach,103+bob-20*ear-8*reach)
    if raise_arm:
        target=(target[0]*(1-raise_arm)+(58+sway)*raise_arm,target[1]*(1-raise_arm)+(25+bob)*raise_arm)
        elbow=(elbow[0]*(1-raise_arm)+(47+sway)*raise_arm,elbow[1]*(1-raise_arm)+(65+bob)*raise_arm)
    ln([(22+sway,77+bob),elbow,target],jacket,7)
    if who=='Mother':
        d.polygon([xy(z) for z in [(-22+sway,72+bob),(22+sway,72+bob),(32+sway,148+bob),(-31+sway,148+bob)]],fill=jacket,outline=INK,width=max(1,round(3*s)))
        ln([(-17+sway,75+bob),(21+sway,139+bob)],(135,92,99,255),3)
        ln([(-20+sway,77+bob),(-26+sway,96+bob)],(114,76,86,255),3)
    else:
        hem=148 if who=='Father' else 140 if who=='Shadow' else 130
        a=xy((-23+sway,72+bob));b=xy((23+sway,hem+bob));d.rounded_rectangle((*a,*b),radius=max(2,round(5*s)),fill=jacket,outline=INK,width=max(1,round(3*s)))
        if who=='Rafi':
            ln([(sway,78+bob),(sway,126+bob)],(73,113,119,255),2)
            ln([(-14+sway,76+bob),(-7+sway,89+bob)],(81,120,123,255),2);ln([(14+sway,76+bob),(7+sway,89+bob)],(81,120,123,255),2)
        else:ln([(sway,78+bob),(sway,hem-4+bob)],(79,89,83,255),2)
    ln([(sway,70+bob),(sway,56+bob)],(15,23,26,255),6)
    ell((-24+sway,6+bob,24+sway,54+bob),(12,19,22,255),OUT,1.8)
    eye=(240,255,254,255) if horror else (130,157,157,255)
    for dx in (-9,9):
        if horror:ell((dx-5+sway,24+bob,dx+5+sway,34+bob),(113,233,233,85))
        ell((dx-2+sway,27+bob,dx+2+sway,31+bob),eye)
    if emotion=='fear':
        ln([(-15+sway,21+bob),(-5+sway,24+bob)],(131,157,157,255),1);ln([(5+sway,24+bob),(15+sway,21+bob)],(131,157,157,255),1);ell((-3+sway,38+bob,3+sway,44+bob),(153,178,177,255))
    elif emotion=='sad':ln([(-7+sway,43+bob),(sway,40+bob),(7+sway,43+bob)],(143,168,167,255),1)
    else:ln([(-6+sway,41+bob),(6+sway,41+bob)],(143,168,167,255),1)
    if tears:
        for dx in (-9,9):ell((dx-1+sway,34+bob,dx+2+sway,39+bob),(229,249,248,255))
    if phone:
        a=xy((target[0]-5,target[1]-15));b=xy((target[0]+8,target[1]+7));d.rounded_rectangle((*a,*b),radius=max(2,round(3*s)),fill=(9,19,24,255),outline=(104,225,216,255),width=max(1,round(2*s)))
        d.rectangle((*xy((target[0]-2,target[1]-11)),*xy((target[0]+5,target[1]+2))),fill=(153,241,225,255))
    if watch:
        xx,yy=target;ell((xx-5,yy-5,xx+5,yy+5),(151,145,116,255),INK,1)

def sheet(path):
    im=Image.new('RGBA',(1600,1080),(8,17,22,255));d=ImageDraw.Draw(im)
    bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';reg='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
    title=ImageFont.truetype(bold,42);label=ImageFont.truetype(bold,27);small=ImageFont.truetype(reg,20)
    d.text((55,29),'MRITO BABA  /  FRESH CHARACTER DESIGNS',font=title,fill=(224,242,238,255))
    d.text((58,87),'Black-ink figures • dressed silhouettes • glowing white eyes only in horror beats',font=small,fill=(152,182,179,255))
    for i,(name,desc) in enumerate([('Rafi','Teen • muted teal hooded jacket'),('Mother','Sari • muted dark maroon'),('Father','River memory • worn kurta'),('Shadow','Unknown • long dark coat')]):
        x=45+i*390;d.rounded_rectangle((x,137,x+365,688),radius=12,fill=(16,30,36,255),outline=(57,91,91,255),width=2)
        d.text((x+20,159),name,font=label,fill=(223,238,232,255));d.text((x+20,201),desc,font=small,fill=(155,180,177,255))
        actor(im,x+183,270,1.75,name,emotion='fear' if name in ('Rafi','Mother') else 'sad',phone=name=='Rafi',watch=name=='Shadow')
    d.text((55,730),'RAFI / EXPRESSION & ACTION',font=label,fill=(220,239,235,255))
    for i,(lab,emo,hor,tears,ear) in enumerate([('Listening','neutral',False,False,1),('Afraid','fear',False,False,0),('Crying','sad',False,True,1),('Horror beat','fear',True,False,1)]):
        x=56+i*390;d.rounded_rectangle((x,779,x+365,1030),radius=10,fill=(16,30,36,255),outline=(57,91,91,255),width=2)
        actor(im,x+182,795,.85,'Rafi',emotion=emo,phone=True,ear=ear,horror=hor,tears=tears)
        d.text((x+16,993),lab,font=small,fill=(189,216,211,255))
    im.convert('RGB').save(path)
if __name__=='__main__':sheet('mrito-baba-v2/character-sheet.png')
