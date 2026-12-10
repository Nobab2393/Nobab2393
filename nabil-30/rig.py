"""Polished clothed white-face/black-body cinematic stick figures.
Design coordinates are 540x960 and render at 2x. Movement uses planted feet,
anticipation, recoil, follow-through, head tilts, gaze, blinks and hand acting.
"""
from PIL import Image, ImageDraw, ImageFilter
import math
S=2
INK=(5,10,15,255);PALE=(225,235,232,255);WHITE=(239,244,239,255)
NABIL_SHIRT=(19,67,89,255);NABIL_PANTS=(12,20,29,255);CYAN=(62,184,207,255)
AMBER=(190,126,56,255)

def p(x,y):return (round(x*S),round(y*S))
def box(b):return tuple(round(v*S) for v in b)
def clamp(x):return max(0,min(1,x))
def smooth(x):
    x=clamp(x);return x*x*(3-2*x)
def pulse(t,c,w):
    x=clamp(1-abs(t-c)/w);return x*x*(3-2*x)
def line(im,pts,color=PALE,width=5,outline=INK,joint='curve'):
    d=ImageDraw.Draw(im,'RGBA');q=[p(x,y) for x,y in pts]
    if outline:
        d.line(q,fill=outline,width=round((width+3)*S),joint=joint)
        for x,y in q:d.ellipse((x-round((width+3)*S/2),y-round((width+3)*S/2),x+round((width+3)*S/2),y+round((width+3)*S/2)),fill=outline)
    d.line(q,fill=color,width=round(width*S),joint=joint)
    for x,y in q:d.ellipse((x-round(width*S/2),y-round(width*S/2),x+round(width*S/2),y+round(width*S/2)),fill=color)
def poly(im,pts,fill,outline=INK,width=3):
    d=ImageDraw.Draw(im,'RGBA');d.polygon([p(x,y) for x,y in pts],fill=fill)
    if outline:d.line([p(x,y) for x,y in pts]+[p(*pts[0])],fill=outline,width=round(width*S),joint='curve')
def ell(im,b,fill,outline=None,width=2):ImageDraw.Draw(im,'RGBA').ellipse(box(b),fill=fill,outline=outline,width=round(width*S))
def rr(im,b,r,fill,outline=None,width=2):ImageDraw.Draw(im,'RGBA').rounded_rectangle(box(b),radius=round(r*S),fill=fill,outline=outline,width=round(width*S))
def glow(im,cx,cy,r,color=(110,210,235),alpha=80):
    pad=18;size=round((2*r+pad*2)*S);layer=Image.new('RGBA',(size,size),(0,0,0,0));d=ImageDraw.Draw(layer);cc=size/2
    for i in range(10,0,-1):
        a=round(alpha*i/10);r0=r*S*i/10;d.ellipse((cc-r0,cc-r0,cc+r0,cc+r0),fill=(*color,a))
    layer=layer.filter(ImageFilter.GaussianBlur(14));im.alpha_composite(layer,(round(cx*S-cc),round(cy*S-cc)))
def knee(a,b,l1,l2,bend=1):
    dx=b[0]-a[0];dy=b[1]-a[1];dist=max(.001,min(math.hypot(dx,dy),l1+l2-.01));ux=dx/max(.001,math.hypot(dx,dy));uy=dy/max(.001,math.hypot(dx,dy));along=(l1*l1-l2*l2+dist*dist)/(2*dist);h=math.sqrt(max(0,l1*l1-along*along));return (a[0]+ux*along-bend*uy*h,a[1]+uy*along+bend*ux*h)

def head_sprite(r,look=1,gaze=0,blink=False,emotion='fear',tilt=0,mouth=0):
    """Tilted head as a real sprite so the face and hair rotate together."""
    size=round((2*r+22)*S);im=Image.new('RGBA',(size,size),(0,0,0,0));d=ImageDraw.Draw(im,'RGBA');c=size/2;rr0=r*S
    d.ellipse((c-rr0-4,c-rr0-4,c+rr0+4,c+rr0+4),fill=INK)
    d.ellipse((c-rr0,c-rr0,c+rr0,c+rr0),fill=WHITE,outline=PALE,width=round(2*S))
    d.arc((c-rr0,c-rr0-2,c+rr0,c+rr0),180,350,fill=INK,width=round(8*S))
    ex=11*S;ey=3*S;gx=gaze*S
    for side in (-1,1):
        x=c+side*ex
        brow_inner=-2 if emotion in ('fear','terror') else 0
        d.line((x-7*S,c-13*S+side*brow_inner,x+6*S,c-10*S-side*brow_inner),fill=INK,width=round(2*S))
        if blink:
            d.line((x-6*S,c-3*S,x+6*S,c-3*S),fill=INK,width=round(2*S))
        else:
            eye_h=4*S if emotion!='terror' else 6*S
            d.ellipse((x-3*S+gx,c-eye_h+ey,x+3*S+gx,c+eye_h+ey),fill=INK)
            d.ellipse((x+gx,c-eye_h+ey,x+2*S+gx,c-eye_h+2*S+ey),fill=PALE)
    my=c+17*S
    if emotion in ('fear','terror'):
        h=(7+3*mouth)*S;d.ellipse((c-6*S+gx,my-h/2,c+6*S+gx,my+h/2),fill=INK)
        if emotion=='terror':d.line((c-3*S+gx,my+h/2-2*S,c+3*S+gx,my+h/2-2*S),fill=PALE,width=max(1,round(S)))
    else:d.line((c-8*S+gx,my,c+8*S+gx,my),fill=INK,width=round(2*S))
    if tilt:im=im.rotate(tilt,resample=Image.Resampling.BICUBIC,expand=False)
    return im

def finger_hand(im,x,y,s=1,openness=0,thumb=0,alpha=255):
    """Small articulated hand; open palm for hesitation, curled fingers for grip."""
    ell(im,(x-6*s,y-6*s,x+6*s,y+7*s),(10,16,21,alpha),PALE,1)
    spread=4+5*openness
    for i in range(4):
        fx=x+(-6+i*4)*s;fy=y-4*s;length=(10+openness*5+(i%2)*2)*s
        line(im,[(fx,fy),(fx+(i-1.5)*openness*2*s,fy-length)],(10,16,21,alpha),2.4,PALE)
    line(im,[(x-4*s,y),(x+(-11-thumb*4)*s,y-(5+thumb*3)*s)],(10,16,21,alpha),3,PALE)

def story_acting(t,pose,look):
    """Global-story acting beats; no foot translation during idle weight shifts."""
    jolt=pulse(t,.78,.32)+pulse(t,2.24,.28)+pulse(t,11.05,.40)+pulse(t,16.43,.38)
    jolt=min(1.5,jolt)
    read=smooth((t-9.35)/.55)*(1-smooth((t-11.65)/.45))
    whisper=min(1.5,pulse(t,23.90,.65)+pulse(t,24.95,.50))
    lean=5*read-6*jolt+2*math.sin(t*1.3)
    shoulder=-4*jolt-2*read+1.2*math.sin(t*2.1)
    head_tilt=look*(4+3*read)+math.sin(t*.9)*1.5-3*jolt
    gaze=look*(2.5+read)+2*read+2*jolt
    tremor=1+2*jolt+whisper
    return {'jolt':jolt,'read':read,'whisper':whisper,'lean':lean,'shoulder':shoulder,'tilt':head_tilt,'gaze':gaze,'tremor':tremor}
def nabil(im,x,y,s=1.0,t=0,pose='sit',phone_on=True,look=1,emotion='fear',alpha=255):
    """Nabil with jointed limbs, planted feet, breathing and story-specific acting."""
    layer=Image.new('RGBA',im.size,(0,0,0,0))
    if pose=='stand' and t>=27.1:look=-1 if t<27.50 else (1 if t<27.85 else 0)
    a=story_acting(t,pose,look)
    if emotion=='neutral':a['jolt']=a['read']=a['whisper']=0
    breath=math.sin(t*2.1)*1.2;lean=a['lean']*s;shoulder_y=a['shoulder']*s
    hip=(x,y)
    if pose=='stand':
        sh=(x-2*look+lean*.25,y-102*s+breath+shoulder_y);head=(x+5*look+lean*.45,y-158*s+breath+shoulder_y)
    elif pose=='clutch':
        sh=(x-2*look+lean*.25,y-92*s+breath+shoulder_y);head=(x+8*look+lean*.4,y-146*s+breath+shoulder_y)
    else:
        sh=(x-2*look+lean*.25,y-91*s+breath+shoulder_y);head=(x+5*look+lean*.45,y-145*s+breath+shoulder_y)
    # Feet stay planted. Hips/knees create weight shift; no idle foot skating.
    if pose=='sit' or pose=='brace':
        lift=4*a['whisper']*s
        ankles=[(x-52*s,y+59*s-lift),(x+55*s,y+57*s-lift)]
        hips=[(x-12*s,y),(x+12*s,y)]
        knees=[(x-49*s,y+1*s-lift*.4),(x+51*s,y-4*s-lift*.4)]
    else:
        weight=math.sin(t*1.25)*2.0 if t<27.1 else 0
        hip=(x+weight,y);sh=(sh[0]+weight*.45,sh[1]);head=(head[0]+weight*.6,head[1])
        ankles=[(x-29*s,y+110*s),(x+31*s,y+109*s)];hips=[(x-11*s+weight,y),(x+11*s+weight,y)]
        knees=[knee(hips[0],ankles[0],58*s,59*s,-1),knee(hips[1],ankles[1],58*s,59*s,1)]
    for i in range(2):
        line(layer,[hips[i],knees[i],ankles[i]],NABIL_PANTS,11,PALE)
        ax,ay=ankles[i];toe=(34 if i else -34)*s
        line(layer,[(ax,ay),(ax+toe,ay+2*s)],NABIL_PANTS,8,PALE)
    # Shirt torso, asymmetric shoulders and delayed loose-hem follow-through.
    hem=lean*.55+math.sin(t*1.7-.7)*2
    poly(layer,[(sh[0]-24*s,sh[1]),(sh[0]+24*s,sh[1]+a['shoulder']*.15*s),(x+18*s+hem,y),(x-18*s+hem,y)],NABIL_SHIRT,PALE,2)
    line(layer,[(x-15*s+hem,y-9*s),(x+15*s+hem,y-9*s)],CYAN,3,None)
    line(layer,[(x-12*s+hem,y-2*s),(x-15*s+hem+2*math.sin(t*2.4),y+5*s)],CYAN,1.5,None)
    line(layer,[(x+12*s+hem,y-2*s),(x+15*s+hem+2*math.sin(t*2.4+.8),y+5*s)],CYAN,1.5,None)
    # Arms: anticipation, grip, open-palm hesitation, and small follow-through.
    tremor=math.sin(t*37)*a['tremor']
    reach=0;open_hand=0
    if pose=='clutch':
        pc=(x+4*s+lean*.2,y-83*s+tremor*.3)
        elbows=[(x-43*s,y-59*s+shoulder_y),(x+43*s,y-60*s+shoulder_y)]
        hands=[(pc[0]-13*s,pc[1]+2*s),(pc[0]+13*s,pc[1]+2*s)]
    elif pose=='stand':
        if 27.1<=t<28:
            reach=smooth((t-27.12)/.28)*(1-smooth((t-27.60)/.25))*.85
            open_hand=reach
        pc=(x+35*s,y-80*s+tremor*.4)
        elbows=[(x-35*s-reach*17*s,y-61*s+shoulder_y),(x+35*s,y-62*s+shoulder_y)]
        hands=[(x-39*s-reach*33*s,y-22*s-reach*46*s),(pc[0],pc[1])]
    elif pose=='brace':
        pc=(x+33*s,y-73*s+tremor*.3);elbows=[(x-40*s,y-40*s),(x+44*s,y-42*s)];hands=[(x-47*s,y-5*s),(pc[0],pc[1])]
    else:
        pc=(x+3*s+lean*.35,y-78*s-5*a['read']*s+tremor*.35)
        elbows=[(x-42*s+lean*.2,y-54*s+shoulder_y),(x+43*s+lean*.2,y-52*s+shoulder_y)]
        hands=[(pc[0]-12*s,pc[1]+3*s),(pc[0]+13*s,pc[1]+3*s)]
    for i in range(2):
        origin=(sh[0]+(-19 if i==0 else 19)*s,sh[1]+8*s)
        line(layer,[origin,elbows[i]],NABIL_SHIRT,12,PALE);line(layer,[elbows[i],hands[i]],(8,13,18,255),7,PALE)
        if i==0 and open_hand>.1:finger_hand(layer,hands[i][0],hands[i][1],s,open_hand,0)
        else:finger_hand(layer,hands[i][0],hands[i][1],s,0,(t*2)%1 if phone_on and i==1 else 0)
    # Neck and genuinely tilted head/face.
    line(layer,[(sh[0],sh[1]+3*s),(head[0],head[1]+29*s)],(7,12,17,255),8,PALE)
    blink=((t+.3)%3.7<.12) or pulse(t,16.43,.16)>.5 or pulse(t,23.9,.18)>.5
    hs=head_sprite(32*s,look,a['gaze'],blink,emotion,a['tilt'],(math.sin(t*13)+1)/2*a['jolt'])
    im.alpha_composite(hs,(round((head[0]-32*s-11*s)*S),round((head[1]-32*s-11*s)*S)))
    if phone_on:
        glow(layer,pc[0],pc[1],65*s,(86,190,222),55)
        phone(layer,pc[0],pc[1],31*s,49*s,t)
    if alpha<255:
        al=layer.getchannel('A').point(lambda v:round(v*alpha/255));layer.putalpha(al)
    im.alpha_composite(layer);return pc

def phone(im,cx,cy,w=34,h=54,t=0,case=True,alpha=255):
    layer=Image.new('RGBA',im.size,(0,0,0,0));x=cx-w/2;y=cy-h/2
    rr(layer,(x-3,y-3,x+w+3,y+h+3),7,(15,23,29,alpha),(173,203,204,alpha),2);rr(layer,(x,y,x+w,y+h),5,(5,11,17,alpha));rr(layer,(x+4,y+7,x+w-4,y+h-9),3,(104,184,204,alpha))
    line(layer,[(x+w-7,y+5),(x+w-11,y+13),(x+w-6,y+19)],(211,229,226,alpha),1,None)
    fx=x+7;fy=y+h-7
    for a in range(5):
        q=a*math.tau/5;ell(layer,(fx+math.cos(q)*3-2,fy+math.sin(q)*3-2,fx+math.cos(q)*3+2,fy+math.sin(q)*3+2),(224,169,86,alpha))
    ell(layer,(fx-2,fy-2,fx+2,fy+2),(75,58,37,alpha));im.alpha_composite(layer)

def tanvir(im,x,y,s=1.0,t=0,alpha=110,reflection=False,sink=0):
    """Faint water-dripping silhouette with slow submerged sway, never a corpse."""
    layer=Image.new('RGBA',im.size,(0,0,0,0));a=round(alpha*(1-.45*sink));sway=math.sin(t*1.4)*3*s
    ell(layer,(x-26*s+sway,y-139*s,x+26*s+sway,y-87*s),(7,18,20,a),(145,201,186,a),2)
    poly(layer,[(x-22*s+sway,y-84*s),(x+22*s+sway,y-84*s),(x+18*s-sway*.3,y-25*s),(x-18*s-sway*.3,y-25*s)],(22,57,55,a),(123,176,164,a),2)
    line(layer,[(x-15*s,y-28*s),(x-18*s-sway,y+34*s)],(18,43,44,a),10);line(layer,[(x+15*s,y-28*s),(x+18*s+sway,y+34*s)],(18,43,44,a),10)
    line(layer,[(x-20*s,y-77*s),(x-35*s-sway,y-35*s+sink*18*s)],(18,47,46,a),8);line(layer,[(x+20*s,y-77*s),(x+36*s+sway,y-42*s+sink*18*s)],(18,47,46,a),8)
    if not reflection:
        for i in range(8):
            xx=x+math.sin(i*12.3+t*2)*35*s;yy=y+35*s+(i*17+t*38)%65
            line(layer,[(xx,yy),(xx-2,yy+9+i%3*3)],(136,194,183,round(a*.65)),2,None)
    im.alpha_composite(layer)

def bare_foot(im,x,y,s=1,flip=1,warm=0,alpha=255,flex=0):
    c=(42+warm,28+warm//2,19,alpha);lift=flex*4*s
    poly(im,[(x-10*s,y-23*s),(x+8*s,y-23*s),(x+14*s,y+4*s),(x+20*s*flip,y+9*s-lift),(x+14*s*flip,y+15*s-lift),(x-13*s,y+10*s)],c,(153+warm//2,128+warm//2,91,alpha),2)
    for i in range(3):
        xa=x+(10+i*4)*s*flip-2;xb=x+(14+i*4)*s*flip+2
        ell(im,(min(xa,xb),y+(7+i%2*2)*s-lift,max(xa,xb),y+(11+i%2*2)*s-lift),(80+warm,57+warm//2,34,alpha))

def hand_press(im,x,y,s=1,t=0):
    """Ammu's pressing hand: wrist, palm, four jointed fingers and opposing thumb."""
    press=smooth((t-23.75)/.35);xx=x+18*(1-press);settle=math.sin(max(0,t-24.1)*5)*math.exp(-max(0,t-24.1)*3)*2
    glow(im,xx,y,65*s,(218,139,59),45)
    poly(im,[(xx,y-45*s),(xx+20*s,y-39*s),(xx+25*s,y+4*s),(xx+14*s,y+46*s),(xx-12*s,y+43*s),(xx-17*s,y+4*s)],(30,24,21,255),(211,142,66,255),3)
    for i in range(4):
        fx=xx+(7+i*5)*s;base=y-30*s;length=(23+(i%2)*7-press*4)*s
        line(im,[(fx,base),(fx+(i-1.5)*1.5*s,base-length*.58),(fx+(i-1.5)*2*s,base-length+settle)],(30,24,21,255),5.5,(207,137,61,255))
    line(im,[(xx-8*s,y-8*s),(xx-22*s,y-3*s),(xx-28*s,y+12*s+settle)],(30,24,21,255),8,(207,137,61,255))

def sheet(path):
    im=Image.new('RGBA',(1600,1200),(10,20,29,255));d=ImageDraw.Draw(im)
    d.text((55,32),'NABIL — 3:13  /  ACTING & CHARACTER SHEET',fill=PALE);d.text((55,75),'Planted feet · tilted faces · articulated hands · clothed cast',fill=(151,177,184,255))
    for x,name,sub in [(90,'NABIL','cyan shirt / charcoal trousers'),(570,'TANVIR','faint teal water silhouette'),(1050,'AMMU','amber · hand / feet / shadow only')]:
        d.rounded_rectangle((x,140,x+400,760),radius=15,fill=(16,30,40,255),outline=(65,93,103,255),width=2);d.text((x+22,160),name,fill=PALE);d.text((x+22,195),sub,fill=(145,171,179,255))
    nabil(im,290,610,1.35,1.0,'sit',True)
    tanvir(im,770,590,1.4,1,alpha=145)
    d.ellipse((1145,280,1350,540),fill=(18,20,23,255),outline=(184,124,59,255),width=4);hand_press(im,1250,430,1.25,24.2);bare_foot(im,1190,620,1.2,-1,40);bare_foot(im,1290,620,1.2,1,40)
    d.text((70,810),'NABIL — EXPRESSION / GESTURE STATES',fill=PALE)
    for i,(label,emo,t) in enumerate([('LISTENING','neutral',1),('RECOIL / FEAR','fear',11.05),('READING / DREAD','fear',10.2)]):
        x=90+i*500;d.rounded_rectangle((x,860,x+440,1135),radius=12,fill=(16,30,40,255),outline=(56,82,92,255),width=2);nabil(im,x+220,1045,.72,t,'sit',False,emotion=emo);d.text((x+20,1100),label,fill=(172,194,199,255))
    im.convert('RGB').save(path)
if __name__=='__main__':sheet('nabil-30/character-sheet.png')