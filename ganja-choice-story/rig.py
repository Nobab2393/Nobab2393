"""Thin-limbed, clothed stick figures with separately articulated joints."""
import math
from PIL import Image,ImageDraw,ImageFont
INK=(5,8,10,255); RIM=(75,101,98,255); EYE=(8,12,14,255)
# Bodies and clothes remain black; small trim differences identify the dressed cast.
STYLES={
    'Rafi':((10,14,16,255),(8,11,13,255),'hoodie'),
    'Siam':((10,14,16,255),(8,11,13,255),'hoodie'),
    'Puller':((10,14,16,255),(8,11,13,255),'kurta'),
    'Judge':((10,14,16,255),(8,11,13,255),'coat'),
    'Mother':((10,14,16,255),(8,11,13,255),'sari'),
    'Father':((10,14,16,255),(8,11,13,255),'kurta'),
    'Shadow':((10,14,16,255),(8,11,13,255),'coat')}

def walk_foot(t,side,speed=31,period=1.18):
    """Stance foot is fixed in world coordinates if the body travels at speed.
    Returns horizontal offset and swing lift in local units; each half-cycle alternates.
    """
    phase=((t/period)+(0 if side==-1 else .5))%1
    length=speed*period*.6/2
    if phase<.6:return (length-2*length*phase/.6,0)
    u=(phase-.6)/.4;e=u*u*(3-2*u)
    return (-length+2*length*e,15*math.sin(math.pi*u))

def figure(canvas,x,y,scale,who='Rafi',phase=0,emotion='neutral',phone=False,ear=0,reach=0,raise_arm=0,kneel=0,walk_time=None,walk_speed=31,lean=0,horror=False,tears=False,watch=False,prop=None,silhouette=False,sit=0):
    """Head, torso, upper/lower limbs, feet and eyes are posed independently.
    x,y is near top of head in canvas pixels, and scale is pixels per rig unit.
    """
    d=ImageDraw.Draw(canvas,'RGBA');shirt,pants,kind=STYLES[who];s=scale
    def p(q):return (round(x+q[0]*s),round(y+q[1]*s))
    def line(pts,color,width=4):
        pts=[p(q) for q in pts]
        if width>=3:d.line(pts,fill=RIM,width=max(1,round((width+5)*s)),joint='curve')
        d.line(pts,fill=INK,width=max(1,round((width+3)*s)),joint='curve');d.line(pts,fill=color,width=max(1,round(width*s)),joint='curve')
        if len(pts)>2:
            for a,b in pts[1:-1]:d.ellipse((a-width*s*.25,b-width*s*.25,a+width*s*.25,b+width*s*.25),fill=color)
    def ellipse(box,fill,outline=None,w=1):
        a,b,c,e=box;d.ellipse((round(x+a*s),round(y+b*s),round(x+c*s),round(y+e*s)),fill=fill,outline=outline,width=max(1,round(w*s)))
    breath=math.sin(phase*.8);sway=1.2*breath;drop=35*kneel+12*sit
    hip=(sway,104+drop);shoulder=(sway+lean,44+breath+drop);head=(sway+lean*1.25,21+breath+drop)
    # Two independent legs: knee bends to meet each foot. Walk stance is planted.
    for side in (-1,1):
        off,lift=walk_foot(walk_time,side,walk_speed) if walk_time is not None else (side*12,0)
        ankle=(off+side*5,196-lift);kn=(side*10+(ankle[0]-side*8)*.37+sway,151-lift*.3)
        if kneel:
            target_k=(-18,192) if side==-1 else (29,163);target_a=(-42,196) if side==-1 else (30,196)
            kn=(kn[0]*(1-kneel)+target_k[0]*kneel,kn[1]*(1-kneel)+target_k[1]*kneel)
            ankle=(ankle[0]*(1-kneel)+target_a[0]*kneel,ankle[1]*(1-kneel)+target_a[1]*kneel)
        if sit:
            sk=(-10,139) if side==-1 else (25,136);sa=(4,161) if side==-1 else (29,161)
            kn=(kn[0]*(1-sit)+sk[0]*sit,kn[1]*(1-sit)+sk[1]*sit);ankle=(ankle[0]*(1-sit)+sa[0]*sit,ankle[1]*(1-sit)+sa[1]*sit)
        line([(hip[0]+side*5,hip[1]),kn,ankle],pants,4.3)
        line([ankle,(ankle[0]+side*11,ankle[1]+2)],(8,11,13,255),5)
    # Back arm first: two segments, emotional defensive hand motion.
    left_sh=(shoulder[0]-13,shoulder[1]+2)
    left_el=(shoulder[0]-23,72-3*breath+drop);left_hand=(shoulder[0]-30,99-2*breath+drop)
    if walk_time is not None:
        swing=7*math.sin(2*math.pi*walk_time/1.18);left_el=(left_el[0]-swing*.4,left_el[1]);left_hand=(left_hand[0]-swing,left_hand[1])
    line([left_sh,left_el,left_hand],shirt,3.7)
    # Clothing is a fitted torso, not a block: all characters remain dressed.
    coords=[(shoulder[0]-13,shoulder[1]),(shoulder[0]+13,shoulder[1]),(hip[0]+11,hip[1]+3),(hip[0]-11,hip[1]+3)]
    if kind=='sari':coords[-2]=(hip[0]+20,hip[1]+30);coords[-1]=(hip[0]-20,hip[1]+30)
    if kind in ('kurta','coat'):coords[-2]=(hip[0]+13,hip[1]+24);coords[-1]=(hip[0]-13,hip[1]+24)
    d.polygon([p(q) for q in coords],fill=shirt,outline=RIM,width=max(1,round(1.2*s)))
    if kind=='hoodie':
        line([(shoulder[0],51+drop),(hip[0],99+drop)],(85,133,132,255),1.3)
        line([(shoulder[0]-10,47+drop),(shoulder[0]-4,58+drop)],(85,133,132,255),1.2);line([(shoulder[0]+10,47+drop),(shoulder[0]+4,58+drop)],(85,133,132,255),1.2)
    elif kind=='sari':line([(shoulder[0]-10,49+drop),(hip[0]+12,120+drop)],(135,90,99,255),2)
    else:line([(shoulder[0],50+drop),(hip[0],120+drop)],(89,98,87,255),1)
    if who=='Siam':
        # Both requested identifiers, over a complete black outfit.
        d.polygon([p((shoulder[0]-13,45+drop)),p((shoulder[0]+13,45+drop)),p((shoulder[0]+12,53+drop)),p((shoulder[0]-12,53+drop))],fill=(167,36,47,255))
        d.polygon([p((shoulder[0]+2,51+drop)),p((shoulder[0]+10,51+drop)),p((hip[0]+10,86+drop)),p((hip[0]+2,86+drop))],fill=(141,27,40,255))
        d.ellipse((*p((shoulder[0]+9,54+drop)),*p((shoulder[0]+16,61+drop))),fill=(220,63,67,255))
    # Forearm interpolates toward phone-at-ear, a reaching gesture, or raised alarm.
    right_sh=(shoulder[0]+13,shoulder[1]+2);elbow=(shoulder[0]+24,72+drop);hand=(shoulder[0]+32,99+drop)
    if walk_time is not None:
        sw=7*math.sin(2*math.pi*walk_time/1.18);elbow=(elbow[0]+sw*.4,elbow[1]);hand=(hand[0]+sw,hand[1])
    def blend(a,b,q):return (a[0]*(1-q)+b[0]*q,a[1]*(1-q)+b[1]*q)
    elbow=blend(elbow,(shoulder[0]+24,60+drop),ear);hand=blend(hand,(head[0]+24,25+drop),ear)
    elbow=blend(elbow,(shoulder[0]+31,66+drop),reach);hand=blend(hand,(shoulder[0]+58,61+drop),reach)
    elbow=blend(elbow,(shoulder[0]+29,45+drop),raise_arm);hand=blend(hand,(shoulder[0]+37,15+drop),raise_arm)
    line([right_sh,elbow,hand],shirt,3.7)
    ellipse((hand[0]-2.5,hand[1]-2.5,hand[0]+2.5,hand[1]+2.5),INK,RIM,1)
    if phone:
        ph=left_hand if phone=='left' else hand
        a=p((ph[0]-5,ph[1]-13));b=p((ph[0]+6,ph[1]+5));d.rounded_rectangle((*a,*b),radius=max(1,round(2*s)),fill=(7,19,23,255),outline=(105,231,217,255),width=max(1,round(1.5*s)))
        d.rectangle((*p((ph[0]-2.5,ph[1]-10)),*p((ph[0]+3.5,ph[1]+1))),fill=(158,245,225,255))
    if watch:ellipse((hand[0]-4,hand[1]-4,hand[0]+4,hand[1]+4),(187,170,127,255),INK,1)
    if prop=='book':
        a=p((hand[0]-4,hand[1]-13));b=p((hand[0]+17,hand[1]+15));d.rounded_rectangle((*a,*b),radius=max(1,round(2*s)),fill=(214,196,155,255),outline=INK,width=max(1,round(2*s)));d.line([p((hand[0]+1,hand[1]-9)),p((hand[0]+1,hand[1]+11))],fill=(91,81,66,255),width=max(1,round(s)))
    if prop=='packet':
        a=p((hand[0]-3,hand[1]-9));b=p((hand[0]+12,hand[1]+9));d.rounded_rectangle((*a,*b),radius=max(1,round(2*s)),fill=(134,131,120,255),outline=INK,width=max(1,round(2*s)))
    line([(shoulder[0],shoulder[1]-1),(head[0],head[1]+17)],(23,35,37,255),2)
    if silhouette:
        ellipse((head[0]-21,head[1]-21,head[0]+21,head[1]+21),INK,RIM,1)
        return
    ellipse((head[0]-21,head[1]-21,head[0]+21,head[1]+21),(244,247,242,255),INK,2)
    # Ordinary eyes are black; only horror moments have white glowing pupils.
    eyes=(248,255,255,255) if horror else EYE
    for ex in (-8,8):
        if horror:
            ellipse((head[0]+ex-5,head[1]-4,head[0]+ex+5,head[1]+6),(20,31,33,255))
            ellipse((head[0]+ex-3,head[1]-2.8,head[0]+ex+3,head[1]+3.2),(84,193,187,255))
        ellipse((head[0]+ex-1.6,head[1]-1.8,head[0]+ex+1.6,head[1]+1.8),eyes)
    if emotion=='fear':
        d.line([p((head[0]-14,head[1]-7)),p((head[0]-4,head[1]-10))],fill=EYE,width=max(1,round(1.5*s)))
        d.line([p((head[0]+4,head[1]-10)),p((head[0]+14,head[1]-7))],fill=EYE,width=max(1,round(1.5*s)))
        ellipse((head[0]-2.7,head[1]+9,head[0]+2.7,head[1]+15),EYE)
    elif emotion=='sad':d.line([p((head[0]-5,head[1]+14)),p((head[0],head[1]+11)),p((head[0]+5,head[1]+14))],fill=EYE,width=max(1,round(1.4*s)))
    else:d.line([p((head[0]-5,head[1]+12)),p((head[0]+5,head[1]+12))],fill=EYE,width=max(1,round(1.4*s)))
    if tears:
        for ex in (-8,8):ellipse((head[0]+ex-1,head[1]+4,head[0]+ex+2,head[1]+9),(151,204,205,255),INK,.7)

def sheet(path):
    im=Image.new('RGBA',(1600,1090),(8,18,23,255));d=ImageDraw.Draw(im)
    b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';r='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';title=ImageFont.truetype(b,40);heading=ImageFont.truetype(b,26);small=ImageFont.truetype(r,19)
    d.text((55,28),'RAFI STORY  /  CLASSIC THIN STICK FIGURES',font=title,fill=(227,242,237,255))
    d.text((58,85),'White faces • black bodies • clothed articulated stick figures',font=small,fill=(158,189,182,255))
    for i,(name,desc) in enumerate([('Rafi','Teen • black hoodie'),('Mother','Black sari • expressive posture'),('Father','River memory • black kurta'),('Shadow','Black coat • old watch')]):
        x=42+i*390;d.rounded_rectangle((x,135,x+365,676),radius=12,fill=(17,31,35,255),outline=(57,95,91,255),width=2)
        d.text((x+20,154),name,font=heading,fill=(220,239,234,255));d.text((x+20,197),desc,font=small,fill=(158,185,180,255))
        figure(im,x+180,270,1.8,name,emotion='fear' if name in ('Rafi','Mother') else 'sad',phone=name=='Rafi',watch=name=='Shadow')
    d.text((55,716),'RAFI  /  POSES AND EXPRESSION',font=heading,fill=(224,239,234,255))
    for i,(lab,kw) in enumerate([('Listening',dict(phone=True,ear=1)),('Reaching',dict(reach=.9,emotion='fear')),('Kneeling',dict(kneel=1,phone=True,emotion='sad',tears=True)),('Horror moment',dict(phone=True,ear=1,horror=True,emotion='fear'))]):
        x=44+i*390;d.rounded_rectangle((x,765,x+365,1045),radius=12,fill=(17,31,35,255),outline=(57,95,91,255),width=2)
        figure(im,x+178,780,.92,'Rafi',**kw);d.text((x+15,1008),lab,font=small,fill=(194,216,211,255))
    im.convert('RGB').save(path)
if __name__=='__main__':sheet('mrito-baba-classic/character-sheet.png')
