"""Bengali text raster helper. Uses the repository's Hind Siliguri font via Pillow."""
from pathlib import Path
from PIL import ImageFont, ImageDraw
FONT=Path(__file__).parent/'font'/'HindSiliguri-Regular.ttf'
_CACHE={}
def _font(size,weight=800):
 key=(int(size),int(weight))
 if key not in _CACHE:_CACHE[key]=ImageFont.truetype(str(FONT),int(size))
 return _CACHE[key]
def width(text,size,weight=800):
 return _font(size,weight).getlength(text)
def draw(canvas,xy,text,size,color=(255,255,255),weight=800,anchor='la'):
 x,y=xy;f=_font(size,weight);d=ImageDraw.Draw(canvas)
 # Pillow's native Bengali glyph placement is the reliable fallback for this bundled Hind Siliguri face.
 d.text((int(round(x)),int(round(y))),text,font=f,fill=tuple(color)+(255,),anchor=anchor,stroke_width=0)
 return d.textbbox((x,y),text,font=f,anchor=anchor)
