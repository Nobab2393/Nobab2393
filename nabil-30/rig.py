"""Clothed white-face/black-body cinematic stick figures for Nabil's story.
Coordinates are 540x960 design units, rendered at 1080x1920 (2x).
"""
from PIL import Image, ImageDraw, ImageFilter
import math
S=2
INK=(5,10,15,255); PALE=(225,235,232,255); WHITE=(239,244,239,255)
NABIL_SHIRT=(19,67,89,255); NABIL_PANTS=(12,20,29,255); CYAN=(62,184,207,255)
TANVIR=(55,112,103,255); AMBER=(190,126,56,255)

def p(x,y): return (round(x*S),round(y*S))
def box(b): return tuple(round(v*S) for v in b)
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
def ell(im,b,fill,outline=None,width=2):
    ImageDraw.Draw(im,'RGBA').ellipse(box(b),fill=fill,outline=outline,width=round(width*S))
def rr(im,b,r,fill,outline=None,width=2):
    ImageDraw.Draw(im,'RGBA').rounded_rectangle(box(b),radius=round(r*S),fill=fill,outline=outline,width=round(width*S))
def glow(im,cx,cy,r,color=(110,210,235),alpha=80):
    # Local light sprite, much cheaper than blurring a full 1080x1920 layer.
    pad=18;size=round((2*r+pad*2)*S);layer=Image.new('RGBA',(size,size),(0,0,0,0));d=ImageDraw.Draw(layer);cc=size/2
    for i in range(10,0,-1):
        a=round(alpha*i/10);rr=r*S*i/10;d.ellipse((cc-rr,cc-rr,cc+rr,cc+rr),fill=(*color,a))
    layer=layer.filter(ImageFilter.GaussianBlur(14));im.alpha_composite(layer,(round(cx*S-cc),round(cy*S-cc)))

def phone(im,cx,cy,w=34,h=54,t=0,case=True,alpha=255):
    """Handset with mother's cracked case and flower sticker."""
    layer=Image.new('RGBA',im.size,(0,0,0,0));x=cx-w/2;y=cy-h/2
    rr(layer,(x-3,y-3,x+w+3,y+h+3),7,(15,23,29,alpha),(173,203,204,alpha),2)
    rr(layer,(x,y,x+w,y+h),5,(5,11,17,alpha))
    rr(layer,(x+4,y+7,x+w-4,y+h-9),3,(104,184,204,alpha))
    # crack and flower identify the mother's phone even in wide shots
    line(layer,[(x+w-7,y+5),(x+w-11,y+13),(x+w-6,y+19)],(211,229,226,alpha),1,None)
    fx=x+7;fy=y+h-7
    for a in range(5):
        q=a*math.tau/5;ell(layer,(fx+math.cos(q)*3-2,fy+math.sin(q)*3-2,fx+math.cos(q)*3+2,fy+math.sin(q)*3+2),(224,169,86,alpha))
    ell(layer,(fx-2,fy-2,fx+2,fy+2),(75,58,37,alpha))
    if alpha<255:im.alpha_composite(layer)
    else:im.alpha_composite(layer)

def nabil(im,x,y,s=1.0,t=0,pose='sit',phone_on=True,look=1,emotion='fear',alpha=255):
    """Nabil: slim teen, cyan shirt, charcoal trousers, white expressive face."""
    layer=Image.new('RGBA',im.size,(0,0,0,0));breath=math.sin(t*2.1)*1.2
    hip=(x,y);sh=(x-2*look,y-91*s+breath);head=(x+5*look,y-145*s+breath)
    if pose=='stand':hip=(x,y);sh=(x-2*look,y-102*s+breath);head=(x+5*look,y-158*s+breath)
    if pose=='clutch':head=(x+7*look,y-146*s+breath);sh=(x,y-92*s+breath)
    # legs with bent knees and planted bare feet
    if pose=='sit':
        legs=[((x-12*s,y),(x-49*s,y+2*s),(x-47*s,y+59*s),(x-63*s,y+61*s)),
              ((x+12*s,y),(x+51*s,y-3*s),(x+49*s,y+57*s),(x+66*s,y+59*s))]
    else:
        step=math.sin(t*1.4)*1.5 if pose=='stand' else 0
        legs=[((x-11*s,y),(x-16*s,y+55*s),(x-18*s+step,y+110*s),(x-34*s+step,y+112*s)),
              ((x+11*s,y),(x+17*s,y+54*s),(x+19*s-step,y+109*s),(x+35*s-step,y+111*s))]
    for pts in legs:
        line(layer,pts[:3],NABIL_PANTS,11,PALE);line(layer,pts[2:],NABIL_PANTS,9,PALE)
    # torso: recognizable shirt, not a naked stick
    sway=math.sin(t*1.7)*.8
    poly(layer,[(sh[0]-24*s+sway,sh[1]),(sh[0]+24*s+sway,sh[1]),(x+18*s,y),(x-18*s,y)],NABIL_SHIRT,PALE,2)
    line(layer,[(x-15*s,y-9*s),(x+15*s,y-9*s)],CYAN,3,None)
    # arms and hands; phone hand has high-frequency tremor
    tremor=math.sin(t*37)*1.3 if emotion=='fear' else 0
    if pose=='clutch':
        elbows=[(x-42*s,y-62*s),(x+42*s,y-62*s)];hands=[(x-10*s,y-83*s),(x+10*s,y-83*s)];pc=(x,y-82*s)
    elif pose=='stand':
        elbows=[(x-35*s,y-61*s),(x+35*s,y-62*s)];hands=[(x-39*s,y-22*s),(x+35*s,y-74*s+tremor)];pc=(x+35*s,y-80*s+tremor)
    else:
        elbows=[(x-42*s,y-54*s),(x+43*s,y-52*s)];hands=[(x-8*s,y-76*s+tremor),(x+13*s,y-72*s+tremor)];pc=(x+3*s,y-78*s+tremor)
    for i in range(2):
        origin=(sh[0]+(-19 if i==0 else 19)*s,sh[1]+8*s)
        line(layer,[origin,elbows[i]],NABIL_SHIRT,12,PALE);line(layer,[elbows[i],hands[i]],(8,13,18,255),7,PALE)
        ell(layer,(hands[i][0]-5*s,hands[i][1]-5*s,hands[i][0]+5*s,hands[i][1]+5*s),PALE,INK,1)
    # neck and white face
    line(layer,[(sh[0],sh[1]+3*s),(head[0],head[1]+29*s)],(7,12,17,255),8,PALE)
    hx,hy=head;r=32*s
    ell(layer,(hx-r-2,hy-r-2,hx+r+2,hy+r+2),INK)
    ell(layer,(hx-r,hy-r,hx+r,hy+r),WHITE,PALE,2)
    # simple hair cap
    d=ImageDraw.Draw(layer,'RGBA');d.arc(box((hx-r,hy-r-2,hx+r,hy+r)),180,350,fill=INK,width=round(8*S))
    blink=(t+0.3)%3.7<.12
    gaze=look*3
    for ex in (hx-11*s,hx+11*s):
        if blink:line(layer,[(ex-5*s,hy-3*s),(ex+5*s,hy-3*s)],INK,2,None)
        else:
            ell(layer,(ex-3*s+gaze,hy-6*s,ex+3*s+gaze,hy+1*s),INK)
            line(layer,[(ex-7*s,hy-13*s),(ex+5*s,hy-10*s)],INK,2,None)
    if emotion=='fear':
        ell(layer,(hx-5*s+gaze,hy+13*s,hx+5*s+gaze,hy+22*s),INK)
    else:line(layer,[(hx-7*s,hy+16*s),(hx+7*s,hy+16*s)],INK,2,None)
    if phone_on:
        glow(layer,pc[0],pc[1],65*s,(86,190,222),55)
        phone(layer,pc[0],pc[1],31*s,49*s,t)
    if alpha<255:
        a=layer.getchannel('A').point(lambda v:round(v*alpha/255));layer.putalpha(a)
    im.alpha_composite(layer)
    return pc

def tanvir(im,x,y,s=1.0,t=0,alpha=110,reflection=False):
    """Only a faint water-dripping silhouette, never a detailed ghost face."""
    layer=Image.new('RGBA',im.size,(0,0,0,0));a=alpha
    ell(layer,(x-26*s,y-139*s,x+26*s,y-87*s),(7,18,20,a),(145,201,186,a),2)
    poly(layer,[(x-22*s,y-84*s),(x+22*s,y-84*s),(x+18*s,y-25*s),(x-18*s,y-25*s)],(22,57,55,a),(123,176,164,a),2)
    line(layer,[(x-15*s,y-28*s),(x-18*s,y+34*s)],(18,43,44,a),10);line(layer,[(x+15*s,y-28*s),(x+18*s,y+34*s)],(18,43,44,a),10)
    line(layer,[(x-20*s,y-77*s),(x-35*s,y-35*s)],(18,47,46,a),8);line(layer,[(x+20*s,y-77*s),(x+36*s,y-42*s)],(18,47,46,a),8)
    if not reflection:
        for i in range(7):
            xx=x+math.sin(i*12.3+t*2)*35*s;yy=y+35*s+(i*17+t*38)%65
            line(layer,[(xx,yy),(xx-2,yy+9+i%3*3)],(136,194,183,round(a*.65)),2,None)
    im.alpha_composite(layer)

def bare_foot(im,x,y,s=1,flip=1,warm=0,alpha=255):
    c=(42+warm,28+warm//2,19,alpha)
    poly(im,[(x-10*s,y-23*s),(x+8*s,y-23*s),(x+14*s,y+4*s),(x+20*s*flip,y+9*s),(x+14*s*flip,y+15*s),(x-13*s,y+10*s)],c,(153+warm//2,128+warm//2,91,alpha),2)
    for i in range(3):
        xa=x+(10+i*4)*s*flip-2;xb=x+(14+i*4)*s*flip+2
        ell(im,(min(xa,xb),y+(7+i%2*2)*s,max(xa,xb),y+(11+i%2*2)*s),(80+warm,57+warm//2,34,alpha))

def hand_press(im,x,y,s=1,t=0):
    """Ammu's hand only; warm rim makes her the wrong bright thing."""
    press=min(1,max(0,(t-23.75)/.35));xx=x+18*(1-press)
    glow(im,xx,y,65*s,(218,139,59),45)
    poly(im,[(xx,y-45*s),(xx+20*s,y-39*s),(xx+25*s,y+4*s),(xx+14*s,y+46*s),(xx-12*s,y+43*s),(xx-17*s,y+4*s)],(30,24,21,255),(211,142,66,255),3)
    for i in range(4):
        line(im,[(xx+(8+i*5)*s,y-30*s),(xx+(8+i*5)*s,y-53*s-(i%2)*7*s)],(30,24,21,255),6,(207,137,61,255))
    line(im,[(xx-8*s,y-8*s),(xx-25*s,y+9*s)],(30,24,21,255),9,(207,137,61,255))

def sheet(path):
    im=Image.new('RGBA',(1600,1200),(10,20,29,255));d=ImageDraw.Draw(im)
    d.text((55,32),'NABIL — 3:13  /  CHARACTER & FACE SHEET',fill=PALE)
    d.text((55,75),'White faces · black bodies · thin off-white outlines · dressed cast',fill=(151,177,184,255))
    for x,name,sub in [(90,'NABIL','cyan shirt / charcoal trousers'),(570,'TANVIR','faint teal water silhouette'),(1050,'AMMU','amber sari · shadow / hand / feet only')]:
        d.rounded_rectangle((x,140,x+400,760),radius=15,fill=(16,30,40,255),outline=(65,93,103,255),width=2)
        d.text((x+22,160),name,fill=PALE);d.text((x+22,195),sub,fill=(145,171,179,255))
    nabil(im,290,610,1.35,1.0,'sit',True);nabil(im,290,610,1.35,1.0,'sit',True,emotion='fear')
    tanvir(im,770,590,1.4,1,alpha=145)
    # Ammu is never drawn as a full figure.
    d.ellipse((1145,280,1350,540),fill=(18,20,23,255),outline=(184,124,59,255),width=4)
    hand_press(im,1250,430,1.25,24.2);bare_foot(im,1190,620,1.2,-1,40);bare_foot(im,1290,620,1.2,1,40)
    d.text((70,810),'NABIL — EXPRESSION STATES',fill=PALE)
    for i,(label,emo) in enumerate([('LISTENING','neutral'),('FEAR / FROZEN','fear'),('TERROR / BLINK','fear')]):
        x=90+i*500;d.rounded_rectangle((x,860,x+440,1135),radius=12,fill=(16,30,40,255),outline=(56,82,92,255),width=2)
        nabil(im,x+220,1045,.72,i*1.3,'sit',False,emotion=emo);d.text((x+20,1100),label,fill=(172,194,199,255))
    im.convert('RGB').save(path)
if __name__=='__main__':sheet('nabil-30/character-sheet.png')