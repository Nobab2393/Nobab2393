"""HarfBuzz Bengali typography rendered at output resolution."""
from pathlib import Path
from functools import lru_cache
import numpy as np
import freetype,uharfbuzz as hb
from PIL import Image,ImageFilter
from hires import Draw,Sprite,SCALE
ROOT=Path(__file__).resolve().parent.parent
FONT=ROOT/'bal-somaj-part1-production'/'HindSiliguri-Regular.ttf';FACE=hb.Face(FONT.read_bytes());W=540
@lru_cache(maxsize=1024)
def text(s,size=30,color=(255,255,255,255),maxwidth=480):
 size=round(size*SCALE);ft=freetype.Face(str(FONT));ft.set_pixel_sizes(0,size);font=hb.Font(FACE);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font)
 buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf)
 im=Image.new('RGBA',(3200,220));x=16*64;y=150*64
 for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
  ft.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER);slot=ft.glyph;b=slot.bitmap
  if b.width and b.rows:
   arr=np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width];mask=Image.fromarray(arr,'L');ink=Image.new('RGBA',mask.size,color);ink.putalpha(mask)
   im.alpha_composite(ink,(int((x+pos.x_offset)/64)+slot.bitmap_left,int((y-pos.y_offset)/64)-slot.bitmap_top))
  x+=pos.x_advance;y-=pos.y_advance
 if not im.getbbox():return Sprite(im.crop((0,0,2,2)))
 im=im.crop(im.getbbox());maxw=round(maxwidth*SCALE)
 if im.width>maxw:im=im.resize((maxw,max(1,round(im.height*maxw/im.width))),Image.Resampling.LANCZOS)
 return Sprite(im)
def caption(im,s,y=837,color=None,size=33):
 size=max(size,33) if y==837 else size
 words=s.split();lines=[];cur=''
 for word in words:
  trial=(cur+' '+word).strip()
  if cur and text(trial,size,maxwidth=1600).width>457:lines.append(cur);cur=word
  else:cur=trial
 if cur:lines.append(cur)
 parts=[text(line,size,maxwidth=457) for line in lines];top=y-22 if len(parts)>1 else y
 height=sum(a.height for a in parts)+8*max(0,len(parts)-1)
 d=Draw(im);d.rounded_rectangle((18,top-13,522,top+height+14),12,fill=(10,9,17,232),outline=(208,168,111,255),width=1.5)
 d.rounded_rectangle((25,top-7,29,top+height+8),2,fill=color or (230,201,143,255))
 for part in parts:
  a=part.image;thick=a.getchannel('A').filter(ImageFilter.MaxFilter(3));outline=thick.filter(ImageFilter.MaxFilter(7))
  black=Image.new('RGBA',a.size,(0,0,0,255));black.putalpha(outline);white=Image.new('RGBA',a.size,(255,255,255,255));white.putalpha(thick)
  x=(W-part.width)/2;im.alpha_composite(Sprite(black),(x,top));im.alpha_composite(Sprite(white),(x,top));top+=part.height+8
def label(im,s,x,y,color=(255,231,170,255),size=24):
 a=text(s,size,color,230);d=Draw(im);d.rounded_rectangle((x-6,y-8,x+a.width+8,y+a.height+7),8,fill=(20,18,27,225),outline=color,width=2);im.alpha_composite(a,(x,y))
