"""Small high-resolution drawing adapter. Layout coordinates stay at 540x960."""
from PIL import Image, ImageDraw, ImageFont
SCALE=2

def coords(v):
 if isinstance(v,(int,float)):return round(v*SCALE)
 if hasattr(v,'__iter__'):return [coords(x) for x in v]
 return round(float(v)*SCALE)

class Draw:
 def __init__(self,im,mode=None):
  if isinstance(im,Surface): im=im.image
  self.d=ImageDraw.Draw(im,mode)
 def ellipse(self,xy,**k):return self.d.ellipse(coords(xy),**width(k))
 def rectangle(self,xy,**k):return self.d.rectangle(coords(xy),**width(k))
 def polygon(self,xy,**k):return self.d.polygon(coords(xy),**width(k))
 def line(self,xy,**k):return self.d.line(coords(xy),**width(k))
 def point(self,xy,**k):return self.d.point(coords(xy),**k)
 def arc(self,xy,start,end,**k):return self.d.arc(coords(xy),start,end,**width(k))
 def pieslice(self,xy,start,end,**k):return self.d.pieslice(coords(xy),start,end,**width(k))
 def rounded_rectangle(self,xy,radius=0,**k):return self.d.rounded_rectangle(coords(xy),radius=round(radius*SCALE),**width(k))
 def text(self,xy,text,**k):
  font=k.get('font')
  if font is not None and getattr(font,'size',None):k['font']=font.font_variant(size=round(font.size*SCALE))
  elif font is None:k['font']=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
  if 'stroke_width' in k:k['stroke_width']=round(k['stroke_width']*SCALE)
  return self.d.text(coords(xy),text,**k)
def width(k):
 k=k.copy()
 if 'width' in k:k['width']=max(1,round(k['width']*SCALE))
 return k
class Sprite:
 def __init__(self,image):self.image=image
 @property
 def width(self):return self.image.width/SCALE
 @property
 def height(self):return self.image.height/SCALE
class Surface:
 def __init__(self,image):self.image=image
 @property
 def size(self):return (self.image.width//SCALE,self.image.height//SCALE)
 def copy(self):return Surface(self.image.copy())
 def crop(self,box):return Surface(self.image.crop(tuple(coords(box))))
 def resize(self,size,resample):return Surface(self.image.resize(tuple(coords(size)),resample))
 def convert(self,mode):return self.image.convert(mode)
 def alpha_composite(self,src,dest=(0,0)):
  if isinstance(src,Surface):src=src.image
  elif isinstance(src,Sprite):src=src.image
  else:src=src.resize((src.width*SCALE,src.height*SCALE),Image.Resampling.LANCZOS)
  self.image.alpha_composite(src,tuple(coords(dest)))
def new(mode,size,color=0):return Surface(Image.new(mode,tuple(coords(size)),color))
