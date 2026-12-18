"""Reusable shoulder/elbow/wrist cutout puppet for Arif's flat character art."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw

D=Path(__file__).resolve().parent
CROP=(170,0,870,1536) # leave room for out-of-rest arm reach on both sides
PART_NAMES=('armL_upper','armL_fore','armL_hand','armR_upper','armR_fore','armR_hand')
RAW_PIVOTS={'Ls':(400,300),'Le':(340,490),'Lw':(304,760),'Rs':(615,285),'Re':(700,465),'Rw':(678,750)}

def _rot(point,center,degrees):
    x,y=point;cx,cy=center;r=math.radians(degrees);c,s=math.cos(r),math.sin(r)
    return cx+c*(x-cx)-s*(y-cy),cy+s*(x-cx)+c*(y-cy)

def _face_crop(path,scale):
    im=Image.open(D/path).convert('RGBA')
    pix=im.load();w,h=im.size;seen=bytearray(w*h);stack=[]
    def paper(x,y):
        r,g,b,a=pix[x,y];return r>205 and g>200 and b>190 and max(r,g,b)-min(r,g,b)<36
    for x in range(w):
        for y in (0,h-1):
            if paper(x,y):seen[y*w+x]=1;stack.append((x,y))
    for y in range(h):
        for x in (0,w-1):
            if paper(x,y) and not seen[y*w+x]:seen[y*w+x]=1;stack.append((x,y))
    while stack:
        x,y=stack.pop();pix[x,y]=(pix[x,y][0],pix[x,y][1],pix[x,y][2],0)
        for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0<=nx<w and 0<=ny<h and not seen[ny*w+nx] and paper(nx,ny):seen[ny*w+nx]=1;stack.append((nx,ny))
    return im.crop((330,0,620,285)).resize((round(290*scale),round(285*scale)),Image.Resampling.LANCZOS)

def _transform(layer,source_pivot,dest_pivot,degrees):
    r=math.radians(degrees);c,s=math.cos(r),math.sin(r);pw,ph=layer.size
    px,py=source_pivot;dx,dy=dest_pivot
    corners=[(c*(x-px)-s*(y-py)+dx,s*(x-px)+c*(y-py)+dy) for x,y in ((0,0),(pw,0),(0,ph),(pw,ph))]
    x0=math.floor(min(x for x,y in corners));x1=math.ceil(max(x for x,y in corners))
    y0=math.floor(min(y for x,y in corners));y1=math.ceil(max(y for x,y in corners))
    a=px-c*dx-s*dy+c*x0+s*y0;b=py+s*dx-c*dy-s*x0+c*y0
    im=layer.transform((x1-x0,y1-y0),Image.Transform.AFFINE,(c,s,a,-s,c,b),resample=Image.Resampling.BICUBIC)
    return im,(x0,y0)

class ArifRig:
    def __init__(self,width):
        self.width=width;self.scale=width/1024
        cw=round((CROP[2]-CROP[0])*self.scale);ch=round((CROP[3]-CROP[1])*self.scale)
        self.size=(cw,ch)
        def load(path):return Image.open(D/path).convert('RGBA').crop(CROP).resize(self.size,Image.Resampling.LANCZOS)
        self.base=load(Path('cutout-body-base.png'))
        self.parts={k:load(Path(f'cutout-{k}.png')) for k in PART_NAMES}
        self.piv={k:((v[0]-CROP[0])*self.scale,(v[1]-CROP[1])*self.scale) for k,v in RAW_PIVOTS.items()}


    def _paste(self,out,key,degrees,src,dst):
        part,xy=_transform(self.parts[key],src,dst,degrees)
        out.alpha_composite(part,(round(xy[0]),round(xy[1])))

    @staticmethod
    def _smooth(u):
        u=max(0.0,min(1.0,u));return u*u*(3-2*u)

    def _right_pose(self,scene,local,duration):
        # Restrained reaches timed to the warning, clue, and cliffhanger.
        if scene==0:
            u=self._smooth((local-2.1)/1.1);return -10*u,8*u,-2*u
        if scene==1:
            u=self._smooth((local-(duration-4.0))/3.5);return -17*u,13*u,-4*u
        if scene==2:
            return -14+1.3*math.sin(local*1.2),10+1.2*math.sin(local*1.6),-3
        if scene==3:
            if local<duration*.52:
                u=self._smooth(local/(duration*.52));return -22*u,18*u,-8*u
            u=self._smooth((local-duration*.52)/(duration*.22));return -22*(1-u),18*(1-u),-8*(1-u)
        if local<duration*.64:
            u=self._smooth(local/(duration*.64));return -25*u,19*u,-10*u
        u=self._smooth((local-duration*.64)/(duration*.20));return -25*(1-u),19*(1-u),-10*(1-u)

    def frame(self,t,scene,local,duration,face='normal'):
        out=self.base.copy();p=self.piv
        # Tiny idle angles only; right-arm gesture provides the intentional story action.
        la=1.4*math.sin(t*1.3);le=1.2*math.sin(t*1.0)
        lepos=_rot(p['Le'],p['Ls'],la);lwpos=_rot(p['Lw'],p['Ls'],la)
        self._paste(out,'armL_upper',la,p['Ls'],p['Ls'])
        self._paste(out,'armL_fore',la+le,p['Le'],lepos)
        self._paste(out,'armL_hand',la+le,p['Lw'],_rot(lwpos,lepos,le))
        ra,re,rw=self._right_pose(scene,local,duration)
        repos=_rot(p['Re'],p['Rs'],ra);rwpos=_rot(p['Rw'],p['Rs'],ra)
        rwpos2=_rot(rwpos,repos,re)
        self._paste(out,'armR_upper',ra,p['Rs'],p['Rs'])
        self._paste(out,'armR_fore',ra+re,p['Re'],repos)
        self._paste(out,'armR_hand',ra+re+rw,p['Rw'],rwpos2)
        # Blink on the body-matched original face (expression sheets are close-up crops
        # and cannot be composited onto this full-body registration reliably).
        if (t%3.1)<(2/24):
            d=ImageDraw.Draw(out)
            skin=(177,119,70,255);ink=(32,25,23,255)
            for ex in (455,520):
                x=round((ex-CROP[0])*self.scale);y=round(161*self.scale)
                d.rounded_rectangle((x-round(12*self.scale),y-round(4*self.scale),x+round(12*self.scale),y+round(4*self.scale)),radius=max(1,round(3*self.scale)),fill=skin)
                d.line((x-round(9*self.scale),y,x+round(9*self.scale),y),fill=ink,width=max(1,round(2*self.scale)))
        return out
