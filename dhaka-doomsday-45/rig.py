"""Dressed cinematic stick figures for Avengers: Doomsday — Dhaka.
All characters are drawn as jointed 2D shapes; no raster character art is used.
"""
import math
from PIL import Image, ImageDraw

INK=(5,10,16,255)
COLOURS={
    'Sam':(40,157,255,255),
    'Doom':(60,224,124,255),
    'Doombot':(255,142,42,255),
    'AllyWhite':(244,248,255,255),
    'AllyPink':(255,112,181,255),
}

def clamp(x): return max(0.0,min(1.0,x))
def smooth(x):
    x=clamp(x); return x*x*(3-2*x)
def mix(a,b,t): return a+(b-a)*t
def pt(a,b,t): return (mix(a[0],b[0],t),mix(a[1],b[1],t))
def blink(t,phase=0):
    q=(t+phase)%3.4
    return 2 if q<.09 else (1 if q<.18 else 0)

def line(d,a,b,w,c,rim=(190,225,230,255)):
    d.line((a,b),fill=INK,width=round(w+12),joint='curve')
    d.line((a,b),fill=rim,width=round(w+5),joint='curve')
    d.line((a,b),fill=c,width=round(w),joint='curve')

def joint(d,p,r,c):
    d.ellipse((p[0]-r-4,p[1]-r-4,p[0]+r+4,p[1]+r+4),fill=INK)
    d.ellipse((p[0]-r,p[1]-r,p[0]+r,p[1]+r),fill=c)

def ik(a,b,l1,l2,bend=1):
    dx=b[0]-a[0];dy=b[1]-a[1];dist=max(1,min(math.hypot(dx,dy),l1+l2-1))
    ux,uy=dx/math.hypot(dx,dy),dy/math.hypot(dx,dy)
    v=(l1*l1-l2*l2+dist*dist)/(2*dist);h=math.sqrt(max(0,l1*l1-v*v))
    return (a[0]+ux*v-bend*uy*h,a[1]+uy*v+bend*ux*h)

def _head(d,c,h,r,identity,look,eyes,mouth,emotion,t,face_reveal=False,speaking=False):
    x,y=h
    if identity=='Doombot':
        d.rounded_rectangle((x-r-5,y-r*.8-5,x+r+5,y+r*.8+5),radius=r*.18,fill=INK)
        d.rounded_rectangle((x-r,y-r*.8,x+r,y+r*.8),radius=r*.15,fill=(41,43,43,255),outline=c,width=max(3,round(r*.09)))
        for ex in (x-r*.37+look,x+r*.37+look):
            if eyes==2: d.line((ex-8,y,ex+8,y),fill=c,width=5)
            else: d.rectangle((ex-9,y-5,ex+9,y+5),fill=(255,66,45,255))
        d.line((x-r*.3,y+r*.38,x+r*.3,y+r*.38),fill=c,width=4)
        return
    hood=identity=='Doom'
    if hood:
        d.ellipse((x-r*1.25,y-r*1.27,x+r*1.25,y+r*1.15),fill=INK)
        d.ellipse((x-r*1.15,y-r*1.17,x+r*1.15,y+r*1.07),fill=(23,101,63,255),outline=c,width=max(3,round(r*.08)))
    d.ellipse((x-r-4,y-r-4,x+r+4,y+r+4),fill=INK)
    face=(218,190,159,255) if (identity=='Doom' and face_reveal) else ((235,244,242,255) if identity!='Doom' else (15,49,35,255))
    d.ellipse((x-r,y-r,x+r,y+r),fill=face)
    if identity=='Doom' and face_reveal:
        # Tony's familiar, stone-cold gaze — deliberately simple, never photorealistic.
        for ex in (x-r*.35+look,x+r*.35+look):
            d.line((ex-12,y-10,ex+10,y-12),fill=(74,52,40,255),width=5)
            d.ellipse((ex-6,y-4,ex+6,y+7),fill=(114,218,233,255))
            d.ellipse((ex-2,y-1,ex+2,y+4),fill=INK)
        d.line((x-14,y+r*.42,x+14,y+r*.42),fill=(72,43,35,255),width=5)
        d.arc((x-r*.75,y-r*.7,x+r*.7,y+r*.55),200,340,fill=(99,72,53,255),width=4)
        return
    eye_col=INK if identity!='Doom' else (118,255,171,255)
    for ex in (x-r*.34+look,x+r*.34+look):
        if emotion=='fear': d.line((ex-11,y-15,ex+9,y-20),fill=eye_col,width=5)
        elif emotion=='sad': d.line((ex-11,y-20,ex+11,y-14),fill=eye_col,width=5)
        else: d.arc((ex-12,y-23,ex+12,y-9),180,350,fill=eye_col,width=4)
        if eyes==0: d.ellipse((ex-6,y-10,ex+6,y+3),fill=eye_col)
        elif eyes==1: d.line((ex-8,y-2,ex+8,y-2),fill=eye_col,width=4)
        else: d.arc((ex-9,y-8,ex+9,y+1),0,180,fill=eye_col,width=4)
    my=y+r*.43
    if speaking: mouth=2 if int(t*7)%3==0 else 1
    if emotion=='fear' and mouth==0: d.ellipse((x-9,my-9,x+9,my+10),outline=eye_col,width=4)
    elif mouth==0: d.line((x-15,my,x+15,my),fill=eye_col,width=4)
    elif mouth==1: d.ellipse((x-9,my-6,x+9,my+7),fill=eye_col)
    else: d.ellipse((x-15,my-12,x+15,my+12),fill=eye_col)

def draw(im,x,ground,scale=1.0,identity='Sam',t=0,walking=False,phase=0,
         mode='idle',emotion='neutral',look=0,speaking=False,face_reveal=False,
         opacity=1.0,flip=False,flight=0.0):
    """Draw one fully posed figure. x/ground are world coordinates."""
    layer=Image.new('RGBA',im.size,(0,0,0,0));d=ImageDraw.Draw(layer)
    c=COLOURS[identity];s=scale
    step=t*5.4+phase
    moving=1.0 if walking else 0.0
    bob=(abs(math.cos(step))*7 if walking else math.sin(t*1.8+phase)*3)*s
    hip=(x,ground-(160*s)+bob-flight*100*s)
    shoulder=(hip[0]+(8*s if walking else 0),hip[1]-125*s)
    neck=(shoulder[0],shoulder[1]-24*s)
    head=(neck[0]+look*5*s,neck[1]-55*s+bob*.2)
    stride=54*s
    feet=[];geoms=[]
    for i,off in enumerate((0,math.pi)):
        p=step+off
        fx=x+math.sin(p)*stride*(1 if moving else 0)
        lift=max(0,math.cos(p))*42*s*moving
        fy=ground-lift
        feet.append((fx,fy));geoms.append(((fx-20*s,fy),(fx+25*s,fy)))
    if mode=='sit':
        hip=(x,ground-90*s);shoulder=(x,hip[1]-115*s);neck=(x,shoulder[1]-22*s);head=(x,neck[1]-52*s)
        feet=[(x-72*s,ground),(x+72*s,ground)];geoms=[((x-95*s,ground),(x-48*s,ground)),((x+48*s,ground),(x+95*s,ground))]
    if mode=='fall':
        hip=(x,ground-220*s);shoulder=(x+55*s,hip[1]-90*s);neck=(x+82*s,shoulder[1]-10*s);head=(x+112*s,neck[1]-40*s)
        feet=[(x-100*s,ground-60*s),(x-30*s,ground+5*s)]
    # Legs, bent with IK and planted feet.
    for i,(foot,geom) in enumerate(zip(feet,geoms)):
        hj=(hip[0]+(-1 if i==0 else 1)*10*s,hip[1])
        knee=ik(hj,foot,91*s,91*s,1 if i==0 else -1)
        line(d,hj,knee,20*s,c);line(d,knee,foot,17*s,c);joint(d,knee,9*s,c)
        line(d,geom[0],geom[1],13*s,c)
    # Torso and clothing.
    line(d,hip,shoulder,29*s,c)
    if identity=='Doom':
        sway=math.sin(t*2.1)*9*s
        cloak=[(shoulder[0]-48*s,shoulder[1]-5*s),(shoulder[0]+48*s,shoulder[1]-5*s),
               (hip[0]+86*s+sway,ground-8*s),(hip[0]-88*s+sway,ground-8*s)]
        d.polygon(cloak,fill=(11,71,44,255),outline=INK)
        d.line(cloak+[cloak[0]],fill=c,width=round(6*s),joint='curve')
        d.line((hip[0],shoulder[1]+20*s,hip[0]+sway*.3,ground-25*s),fill=(73,238,143,180),width=round(4*s))
    else:
        # Visible jacket/suit, belt and trouser seams.
        d.line((hip[0]-20*s,hip[1]-4*s,hip[0]+20*s,hip[1]-4*s),fill=INK,width=round(11*s))
        d.line((hip[0]-18*s,hip[1]-4*s,hip[0]+18*s,hip[1]-4*s),fill=(229,239,237,255),width=round(5*s))
        d.line((shoulder[0],shoulder[1]+18*s,hip[0],hip[1]-14*s),fill=(239,248,250,180),width=round(3*s))
    line(d,shoulder,neck,16*s,c)
    # Arms: walking swings opposite same-side leg; gestures override one arm.
    swing=math.sin(step)*38*s*moving
    arms=[]
    for i,side in enumerate((-1,1)):
        sw=(-swing if i==0 else swing)
        elbow=(shoulder[0]+side*47*s+sw*.45,shoulder[1]+67*s)
        hand=(shoulder[0]+side*59*s+sw,shoulder[1]+139*s)
        if mode in ('talk','point','reach','fear') and i==1:
            k=1.0
            if mode=='talk': target=(shoulder[0]+100*s,shoulder[1]+20*s+math.sin(t*3)*12*s)
            elif mode=='point': target=(shoulder[0]+160*s,shoulder[1]-5*s)
            elif mode=='reach': target=(shoulder[0]+130*s,shoulder[1]-70*s)
            else: target=(shoulder[0]+80*s,shoulder[1]-35*s)
            elbow=pt(elbow,(shoulder[0]+70*s,shoulder[1]+45*s),k)
            hand=pt(hand,target,k)
        if mode in ('fear','cheer') and i==0:
            elbow=(shoulder[0]-70*s,shoulder[1]+35*s);hand=(shoulder[0]-100*s,shoulder[1]-25*s)
        if mode=='fly':
            elbow=(shoulder[0]+side*65*s,shoulder[1]-30*s);hand=(shoulder[0]+side*70*s,shoulder[1]-112*s)
        line(d,shoulder,elbow,18*s,c);line(d,elbow,hand,15*s,c);joint(d,hand,10*s,c)
        arms.append((elbow,hand))
    if identity=='Sam':
        # Small white star and goggles: stable Captain America identifiers.
        sx,sy=shoulder[0],shoulder[1]+46*s
        d.polygon([(sx,sy-12*s),(sx+4*s,sy-3*s),(sx+13*s,sy-3*s),(sx+6*s,sy+4*s),(sx+9*s,sy+13*s),(sx,sy+7*s),(sx-9*s,sy+13*s),(sx-6*s,sy+4*s),(sx-13*s,sy-3*s),(sx-4*s,sy-3*s)],fill=(240,248,255,255))
        d.arc((head[0]-43*s,head[1]-48*s,head[0]+43*s,head[1]+10*s),195,345,fill=(210,239,255,255),width=round(6*s))
    _head(d,c,head,49*s,identity,look,blink(t,phase),2 if speaking else 0,emotion,t,face_reveal,speaking)
    if opacity<1:
        a=layer.getchannel('A').point(lambda v:round(v*clamp(opacity)));layer.putalpha(a)
    im.alpha_composite(layer)
    return {'hip':hip,'shoulder':shoulder,'head':head,'feet':feet,'arms':arms}

def shadow(im,x,ground,scale=1,opacity=.35):
    d=ImageDraw.Draw(im);w=105*scale
    d.ellipse((x-w,ground-12*scale,x+w,ground+16*scale),fill=(0,0,0,round(255*opacity)))
