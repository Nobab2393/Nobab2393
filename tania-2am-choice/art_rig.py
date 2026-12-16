"""Polished raster cel-art puppet rig: fixed character art, cutout gestures, blinks and visemes."""
from pathlib import Path
import math,cv2
import numpy as np
from PIL import Image,ImageDraw
P=Path(__file__).resolve().parent/'art'

def key(path):
    a=np.array(Image.open(path).convert('RGB')).astype(np.int16);r,g,b=a[:,:,0],a[:,:,1],a[:,:,2]
    green=(g>r*1.22)&(g>b*1.16)&(g>65)
    alpha=(~green).astype(np.uint8)*255
    # Remove isolated keying specks while retaining the clean ink outline.
    alpha=cv2.medianBlur(alpha,3)
    rgba=np.dstack([a.astype(np.uint8),alpha])
    return Image.fromarray(rgba,'RGBA')

def canon(im,name):
    # Shared source framing keeps every edited pose registered to the base design.
    if name.startswith('tania'):box=(490,25,925,765)
    elif name.startswith('meem'):box=(470,35,950,765)
    else:box=(0,0,im.width,im.height)
    im=im.crop(box)
    h=1000;w=round(im.width*h/im.height)
    return im.resize((w,h),Image.Resampling.LANCZOS)

CACHE={}

def blink(t,phase=0):
    q=(t+phase)%3.35
    return 2 if q<.085 else (1 if q<.15 else 0)

def sprite(name):
    if name not in CACHE:CACHE[name]=canon(key(P/f'{name}.png'),name)
    return CACHE[name].copy()

# Meem's open-hand base is separated into torso and two arm layers for real gesture acting.
def meem_layers():
    if 'meem-torso' in CACHE:return CACHE['meem-torso'],CACHE['meem-arm-l'],CACHE['meem-arm-r']
    base=sprite('meem-base');w,h=base.size;a=np.array(base);rgb=a[:,:,:3].copy();alpha=a[:,:,3]
    masks=[]
    for side in ('l','r'):
        mask=np.zeros((h,w),np.uint8)
        if side=='l':pts=np.array([[70,290],[200,290],[220,385],[158,665],[30,680],[0,560],[35,370]],np.int32)
        else:pts=np.array([[w-70,290],[w-200,290],[w-220,385],[w-158,665],[w-30,680],[w,560],[w-35,370]],np.int32)
        cv2.fillPoly(mask,[pts],255);masks.append(mask)
    torso=base.copy();ta=np.array(torso)
    combined=np.maximum(masks[0],masks[1]);ta[combined>0,3]=0;torso=Image.fromarray(ta,'RGBA')
    arms=[]
    for mask in masks:
        aa=np.array(base);aa[:,:,3]=np.where(mask>0,aa[:,:,3],0);arms.append(Image.fromarray(aa,'RGBA'))
    CACHE['meem-torso']=torso;CACHE['meem-arm-l']=arms[0];CACHE['meem-arm-r']=arms[1]
    return torso,arms[0],arms[1]

def rotate_layer(im,angle,center):
    # Rotate only the occupied pixels; full-canvas bicubic transforms are needlessly slow.
    bbox=im.getbbox()
    if not bbox:return im
    crop=im.crop(bbox);out=crop.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
    canvas=Image.new('RGBA',im.size,(0,0,0,0))
    x=round(bbox[0]+(bbox[2]-bbox[0]-out.width)/2);y=round(bbox[1]+(bbox[3]-bbox[1]-out.height)/2)
    canvas.alpha_composite(out,(x,y));return canvas

def face(im,name,expression,eyes,viseme,head_tilt):
    w,h=im.size;cx=w//2
    if name.startswith('tania'):eye_y=166;mouth_y=252;dx=47;skin=(183,121,87,255)
    else:eye_y=178;mouth_y=260;dx=48;skin=(201,142,101,255)
    d=ImageDraw.Draw(im)
    # Extra expression shapes are small and sit on the same approved face.
    if expression=='happy':
        for ex in (cx-dx,cx+dx):
            d.arc((ex-24,eye_y-13,ex+24,eye_y+19),195,345,fill=(48,33,33,255),width=6)
        d.arc((cx-40,mouth_y-24,cx+40,mouth_y+30),10,170,fill=(100,42,46,255),width=7)
    elif expression=='angry':
        for ex,sgn in ((cx-dx,-1),(cx+dx,1)):
            d.line((ex-24,eye_y-28+sgn*3,ex+22,eye_y-19-sgn*3),fill=(44,30,30,255),width=8)
        d.line((cx-32,mouth_y+8,cx+32,mouth_y+8),fill=(100,42,46,255),width=7)
    elif expression=='shocked':
        for ex in (cx-dx,cx+dx):
            d.ellipse((ex-23,eye_y-15,ex+23,eye_y+18),fill=(250,247,236,255),outline=(32,29,31,255),width=4)
            d.ellipse((ex-7,eye_y-6,ex+7,eye_y+9),fill=(35,30,30,255))
            d.line((ex-24,eye_y-27,ex+22,eye_y-31),fill=(44,31,31,255),width=6)
    elif expression=='sad':
        for ex in (cx-dx,cx+dx):
            d.polygon([(ex-25,eye_y-16),(ex+25,eye_y-16),(ex+25,eye_y-2),(ex-25,eye_y+3)],fill=skin)
            d.line((ex-23,eye_y-25,ex+20,eye_y-17),fill=(48,33,33,255),width=6)
    if eyes==2:
        for ex in (cx-dx,cx+dx):
            d.ellipse((ex-27,eye_y-18,ex+27,eye_y+20),fill=skin)
            d.arc((ex-24,eye_y-12,ex+24,eye_y+15),0,180,fill=(51,35,34,255),width=5)
    elif eyes==1:
        for ex in (cx-dx,cx+dx):
            d.polygon([(ex-26,eye_y-18),(ex+26,eye_y-18),(ex+26,eye_y-1),(ex-26,eye_y+3)],fill=skin)
            d.line((ex-23,eye_y,ex+23,eye_y),fill=(51,35,34,255),width=4)
    # Mouth shapes are composited only while the matching voice is active.
    if viseme:
        if viseme==4:box=(cx-38,mouth_y-12,cx+38,mouth_y+14)
        elif viseme==3:box=(cx-23,mouth_y-25,cx+23,mouth_y+28)
        elif viseme==2:box=(cx-33,mouth_y-23,cx+33,mouth_y+32)
        else:box=(cx-28,mouth_y-13,cx+28,mouth_y+17)
        d.ellipse(box,fill=(91,35,43,255),outline=(104,48,49,255),width=4)
        if viseme in (2,4):d.rectangle((box[0]+7,box[1]+4,box[2]-7,box[1]+13),fill=(250,244,228,255))
        if viseme==2:d.ellipse((cx-15,mouth_y+14,cx+15,mouth_y+27),fill=(192,84,89,255))
    return im

def assemble(name,pose,expression,eyes,viseme,gesture,head_tilt):
    if name=='tania':
        im=sprite('tania-'+pose)
    else:
        torso,al,ar=meem_layers();im=torso.copy();w,h=im.size
        la=ra=0
        if gesture=='plead':la,ra=-45,45
        elif gesture=='freeze':la,ra=-12,12
        elif gesture=='shock':la,ra=-18,18
        if la:al=rotate_layer(al,la,(130,340))
        if ra:ar=rotate_layer(ar,ra,(w-130,340))
        im.alpha_composite(al);im.alpha_composite(ar)
    im=face(im,name,expression,eyes,viseme,head_tilt)
    if head_tilt:
        w,h=im.size;cx=w//2;neck=290
        body=im.copy();body.paste((0,0,0,0),(0,0,w,neck))
        head=im.crop((0,0,w,neck+25));canvas=Image.new('RGBA',im.size,(0,0,0,0));canvas.alpha_composite(head)
        canvas=rotate_layer(canvas,head_tilt,(cx,neck));body.alpha_composite(canvas);im=body
    return im

def draw(im,name,pose,x,ground,height,t,expression='normal',eyes=0,viseme=0,gesture='rest',head_tilt=0):
    bob=math.sin(t*1.65)*3;sway=math.sin(t*.9)*3
    art=assemble(name,pose,expression,eyes,viseme,gesture,head_tilt)
    w=round(art.width*height/art.height);h=round(height)
    art=art.resize((w,h),Image.Resampling.LANCZOS)
    im.alpha_composite(art,(round(x-w/2+sway),round(ground-h+bob)))
    return (x-w/2,ground-h,w,h)

def sleeping(im,name,x,y,width,t):
    art=sprite(name);w=round(width);h=round(art.height*w/art.width*(1+.004*math.sin(t*1.35)))
    art=art.resize((w,h),Image.Resampling.LANCZOS);im.alpha_composite(art,(round(x-w/2),round(y-h/2)))
