"""Consistent 2D cel-shaded character rig with blink, visemes and story gestures."""
import math
from PIL import Image,ImageDraw

OUT=(24,27,35,255)
SKIN={'Tania':(188,126,88,255),'Meem':(205,145,103,255),'Husband':(177,119,84,255),'Father':(190,139,103,255)}
HAIR={'Tania':(33,28,34,255),'Meem':(38,27,31,255),'Husband':(29,28,31,255),'Father':(178,177,169,255)}
CLOTH={'Tania':(25,126,132,255),'Meem':(224,177,48,255),'Husband':(39,66,105,255),'Father':(224,222,207,255)}
SHADOW={'Tania':(18,87,98,255),'Meem':(174,119,31,255),'Husband':(27,44,76,255),'Father':(169,169,159,255)}

def clamp(x):return max(0.,min(1.,x))
def smooth(x):
    x=clamp(x);return x*x*(3-2*x)
def blink(t,phase=0):
    q=(t+phase)%3.35
    return 2 if q<.085 else (1 if q<.15 else 0)

def line(d,pts,w,c,outline=OUT):
    d.line(pts,fill=outline,width=w+8,joint='curve')
    d.line(pts,fill=c,width=w,joint='curve')

def ellipse(d,box,fill,outline=OUT,w=5):
    d.ellipse(box,fill=fill,outline=outline,width=w)

def rr(d,box,r,fill,outline=OUT,w=5):
    d.rounded_rectangle(box,radius=r,fill=fill,outline=outline,width=w)

def _head(identity,size,expression,eyes,viseme,look,brow,t):
    S=size/500;im=Image.new('RGBA',(round(310*S),round(330*S)),(0,0,0,0));d=ImageDraw.Draw(im)
    skin=SKIN[identity];hair=HAIR[identity]
    # Hair mass sits behind the face; silhouette remains fixed by identity.
    if identity=='Meem':
        d.ellipse((42*S,18*S,268*S,276*S),fill=OUT)
        d.ellipse((50*S,14*S,260*S,266*S),fill=hair)
    elif identity=='Tania':
        d.ellipse((42*S,22*S,268*S,270*S),fill=OUT)
        d.ellipse((50*S,16*S,260*S,262*S),fill=hair)
        ellipse(d,(217*S,0,294*S,77*S),hair,OUT,round(6*S))
    else:
        d.ellipse((50*S,26*S,260*S,256*S),fill=OUT)
        d.pieslice((48*S,8*S,262*S,190*S),180,355,fill=hair)
    # Ears and face.
    ellipse(d,(34*S,128*S,76*S,195*S),skin,OUT,round(5*S));ellipse(d,(235*S,128*S,277*S,195*S),skin,OUT,round(5*S))
    d.ellipse((57*S,45*S,253*S,278*S),fill=OUT)
    d.ellipse((63*S,39*S,247*S,272*S),fill=skin)
    # One hard-edged cheek/jaw shadow, never a soft gradient.
    d.polygon([(193*S,48*S),(237*S,69*S),(244*S,212*S),(215*S,259*S),(182*S,238*S),(207*S,149*S)],fill=(165,102,76,255) if identity!='Father' else (169,119,91,255))
    d.ellipse((63*S,39*S,247*S,272*S),outline=OUT,width=round(5*S))
    # Fixed hairline.
    if identity in ('Tania','Meem'):
        d.pieslice((60*S,35*S,250*S,164*S),180,355,fill=hair)
        d.polygon([(70*S,107*S),(93*S,65*S),(145*S,47*S),(121*S,100*S),(181*S,62*S),(172*S,111*S),(231*S,76*S),(237*S,131*S),(202*S,93*S),(150*S,116*S),(103*S,105*S)],fill=hair)
    # Brows and eyelids carry the acting.
    ex=(215+look*7)*S;fx=(278+look*7)*S;ey=157*S
    angry=expression=='angry';sad=expression=='sad';shock=expression=='shocked';think=expression=='thinking'
    for cx,side in ((ex,-1),(fx,1)):
        by=ey-29*S+((-7 if side<0 else 4)*S if think else 0)
        if angry:d.line(((cx-16*S,by-5*S),(cx+16*S,by+8*S)),fill=hair,width=round(8*S))
        elif sad:d.line(((cx-16*S,by+7*S),(cx+16*S,by-5*S)),fill=hair,width=round(7*S))
        else:d.arc((cx-18*S,by-10*S,cx+18*S,by+12*S),190 if side<0 else 200,340 if side<0 else 350,fill=hair,width=round(7*S))
        if eyes==2:
            d.arc((cx-18*S,ey-12*S,cx+18*S,ey+16*S),0,180,fill=OUT,width=round(6*S))
        else:
            h=17 if eyes==0 else 8
            if shock:h=23
            d.ellipse((cx-19*S,ey-h*S,cx+19*S,ey+h*S),fill=(250,247,236,255),outline=OUT,width=round(4*S))
            px=cx+look*4*S
            d.ellipse((px-7*S,ey-8*S,px+7*S,ey+9*S),fill=(36,31,31,255))
            d.ellipse((px-2*S,ey-5*S,px+2*S,ey-1*S),fill=(255,255,255,255))
            if expression=='happy':d.arc((cx-18*S,ey-5*S,cx+18*S,ey+18*S),195,345,fill=hair,width=round(5*S))
    # Small fixed nose and one hard shadow beside it.
    d.line(((160*S,164*S),(151*S,207*S),(166*S,214*S)),fill=(128,74,59,255),width=round(5*S))
    my=232*S;mx=164*S
    if viseme==0:
        if expression=='happy':d.arc((132*S,204*S,202*S,250*S),10,170,fill=OUT,width=round(6*S))
        elif sad:d.arc((136*S,222*S,198*S,266*S),195,345,fill=OUT,width=round(6*S))
        else:d.line((137*S,my,194*S,my),fill=(112,49,53,255),width=round(6*S))
    else:
        if viseme==4:box=(127*S,220*S,205*S,247*S);rad=8
        elif viseme==3:box=(141*S,213*S,190*S,260*S);rad=20
        elif viseme==2:box=(133*S,211*S,201*S,267*S);rad=18
        else:box=(141*S,220*S,192*S,251*S);rad=11
        rr(d,box,round(rad*S),(91,37,45,255),OUT,round(4*S))
        if viseme in (2,4):d.rectangle((box[0]+7*S,box[1]+4*S,box[2]-7*S,box[1]+14*S),fill=(250,246,232,255))
        if viseme==2:d.ellipse((150*S,248*S,184*S,263*S),fill=(192,87,91,255))
    if identity=='Tania' and expression in ('sad','shocked'):
        d.line((112*S,184*S,104*S,205*S),fill=(150,85,69,255),width=round(3*S))
    return im

def draw(im,x,ground,scale=1.0,identity='Tania',t=0,expression='normal',eyes=None,viseme=0,
         gesture='rest',look=0,head_tilt=0,opacity=1.0,prop=None,speaking=False):
    """Draw a consistent flat-colour character with slight idle acting."""
    LW,LH=500,880;S=1
    layer=Image.new('RGBA',(LW*S,LH*S),(0,0,0,0));d=ImageDraw.Draw(layer)
    breath=math.sin(t*1.65)*4;sway=math.sin(t*.9)*4
    hip=(250+sway,545+breath*.25);shoulder=(250+sway*.5,325+breath)
    weight=math.sin(t*.72)*5
    feet=[(192+weight,815),(310+weight,815)]
    if gesture=='step_back':feet=[(174,815),(300,815)]
    # Legs: simple planted steps only; no travelling walk cycle.
    for i,(fx,fy) in enumerate(feet):
        hx=211 if i==0 else 289
        line(d,[(hx,535),(fx,fy)],48,CLOTH[identity]);d.line([(hx,535),(fx,fy)],fill=SHADOW[identity],width=14)
        rr(d,(fx-43,fy-24,fx+43,fy+21),16,(38,39,47,255),OUT,6)
    # Torso / outfit with a hard-edged fold shadow.
    if identity in ('Tania','Meem'):
        d.polygon([(175,307),(325,307),(356,556),(306,590),(186,590),(143,556)],fill=OUT)
        d.polygon([(181,314),(319,314),(347,550),(302,578),(193,578),(153,550)],fill=CLOTH[identity])
        d.polygon([(279,316),(319,314),(347,550),(302,578),(273,569)],fill=SHADOW[identity])
        d.line((189,531,311,531),fill=OUT,width=7)
        if identity=='Meem':
            d.polygon([(168,318),(199,562),(142,550)],fill=(238,207,78,255))
            d.line((176,337,160,531),fill=(155,94,30,255),width=6)
        else:
            d.line((250,327,250,554),fill=(100,186,183,255),width=6)
            for yy in range(360,511,36):d.ellipse((244,yy,256,yy+12),fill=(211,224,209,255),outline=OUT,width=2)
    else:
        rr(d,(164,308,338,570),28,CLOTH[identity],OUT,7)
        d.polygon([(281,315),(330,315),(330,560),(277,560)],fill=SHADOW[identity])
        d.line((250,330,250,551),fill=(198,205,202,255),width=5)
        for yy in (370,420,470):d.ellipse((245,yy,255,yy+10),fill=(191,199,198,255))
    # Neck and collar.
    rr(d,(224,273,278,334),12,SKIN[identity],OUT,6)
    d.polygon([(217,309),(250,340),(284,309),(271,349),(229,349)],fill=SHADOW[identity])
    # Arms with restrained, clearly timed gestures.
    ls=(177,344);rs=(323,344)
    le,lh=(139,457),(161,565);re,rh=(361,457),(339,565)
    if gesture=='phone':re,rh=(370,420),(351,273)
    elif gesture=='dial':re,rh=(365,446),(366,492)
    elif gesture=='freeze':le,lh=(128,364),(112,314);re,rh=(372,366),(389,314)
    elif gesture=='hand_mouth':re,rh=(364,408),(314,256)
    elif gesture=='plead':le,lh=(194,445),(245,405);re,rh=(306,445),(263,418)
    elif gesture=='heart':re,rh=(353,434),(282,407)
    elif gesture=='point':re,rh=(375,430),(417,430)
    elif gesture=='drop':le,lh=(145,473),(143,596);re,rh=(355,473),(357,596)
    elif gesture=='step_back':le,lh=(139,457),(145,568);re,rh=(361,457),(355,568)
    for a,b,c,sh in ((ls,le,CLOTH[identity],SHADOW[identity]),(rs,re,CLOTH[identity],SHADOW[identity])):
        line(d,[a,b],60,c);d.line([a,b],fill=sh,width=17)
    for a,b in ((le,lh),(re,rh)):
        line(d,[a,b],42,SKIN[identity]);d.line([a,b],fill=(153,94,70,255),width=10)
        ellipse(d,(b[0]-25,b[1]-25,b[0]+25,b[1]+25),SKIN[identity],OUT,5)
        if identity=='Meem':
            for j in range(3):d.ellipse((b[0]-12+j*11,b[1]-8+(j%2)*11,b[0]-7+j*11,b[1]-3+(j%2)*11),fill=(92,107,52,255))
            d.arc((b[0]-17,b[1]-16,b[0]+17,b[1]+16),0,180,fill=(92,107,52,255),width=4)
    # Head turn and tilt are deliberately small and smooth.
    head=_head(identity,500,expression,blink(t) if eyes is None else eyes,viseme,look,0,t)
    if head_tilt:head=head.rotate(head_tilt,resample=Image.Resampling.BICUBIC,expand=False)
    hx=round((250+sway*.5-155)*S);hy=round((75+breath*.35)*S)
    layer.alpha_composite(head,(hx,hy))
    # Phone stays in the hand and follows the slight body motion.
    if prop:
        px,py=(365,462) if gesture=='dial' else ((351,273) if gesture=='phone' else (365,493))
        rr(d,(px-36,py-65,px+36,py+65),10,(24,30,39,255),(8,11,17,255),6)
        d.rectangle((px-29,py-52,px+29,py+48),fill=(126,198,189,255))
        d.line((px-18,py-35,px+18,py-35),fill=(225,248,237,255),width=4)
        d.line((px-18,py-20,px+10,py-20),fill=(225,248,237,255),width=4)
    out=layer.resize((LW,LH),Image.Resampling.LANCZOS)
    w=round(LW*scale);h=round(LH*scale);out=out.resize((w,h),Image.Resampling.LANCZOS)
    if opacity<1:out.putalpha(out.getchannel('A').point(lambda a:round(a*clamp(opacity))))
    im.alpha_composite(out,(round(x-w/2),round(ground-h)))
    return {'x':x,'ground':ground,'scale':scale}

def sleeping(im,x,y,scale=1.0,identity='Husband',t=0,bed='right'):
    """Cel-shaded sleeping figure under a blanket; breathing stays subtle."""
    w=round(410*scale);h=round(180*scale);layer=Image.new('RGBA',(430,200),(0,0,0,0));d=ImageDraw.Draw(layer)
    breath=math.sin(t*1.35)*3
    d.ellipse((20,60,400,195),fill=OUT);d.rounded_rectangle((25,83-breath,372,185),28,fill=(85,111,129,255),outline=OUT,width=7)
    d.polygon([(180,88-breath),(365,98),(365,179),(185,179)],fill=(62,82,106,255))
    d.ellipse((284,26,407,151),fill=OUT);d.ellipse((291,32,400,145),fill=SKIN[identity])
    d.pieslice((289,22,405,126),180,355,fill=HAIR[identity])
    d.arc((327,77,352,95),0,180,fill=OUT,width=5);d.arc((363,75,388,93),0,180,fill=OUT,width=5)
    d.line((347,118,374,118),fill=(112,62,57,255),width=5)
    layer=layer.resize((w,h),Image.Resampling.LANCZOS);im.alpha_composite(layer,(round(x-w/2),round(y-h/2)))
