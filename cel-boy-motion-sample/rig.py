"""Flat cel-shaded character rig: separately drawn/rotated limb segments and face states."""
from PIL import Image,ImageDraw,ImageFont
import aggdraw,math
INK='#302a31'; SKIN='#edb283'; SKIN_SH='#ca805e'; YELLOW='#ffd049'; YELLOW_SH='#db972c'; PANTS='#49586c'; PANTS_SH='#303d52'; RED='#d94b4d'; RED_SH='#a72c3e'; HAIR='#302d36'; HAIR_SH='#22212c'; WHITE='#fffdf5'

def path(im,coords,fill,stroke=INK,width=6):
 p=aggdraw.Path()
 for cmd,vals in coords:
  getattr(p,cmd)(*vals)
 a=aggdraw.Draw(im);a.path(p,aggdraw.Brush(fill) if fill else None,aggdraw.Pen(stroke,width) if stroke else None);a.flush()

def head(eyes=0,mouth=0,look=0,surprise=False,hat_sway=0):
 im=Image.new('RGBA',(400,415));d=ImageDraw.Draw(im)
 # Neck and ears are individual skin-coloured shapes.
 d.rounded_rectangle((164,302,236,395),20,fill=SKIN_SH,outline=INK,width=7)
 d.ellipse((43,187,104,266),fill=SKIN,outline=INK,width=8);d.ellipse((296,187,357,266),fill=SKIN,outline=INK,width=8)
 d.arc((55,206,90,248),200,330,fill=SKIN_SH,width=6);d.arc((310,206,345,248),200,330,fill=SKIN_SH,width=6)
 face=[('moveto',(74,149)),('curveto',(74,63,326,63,326,149)),('lineto',(326,224)),('curveto',(324,300,268,347,200,353)),('curveto',(132,347,76,300,74,224)),('close',())]
 path(im,face,SKIN,INK,8)
 # Single hard-edged shadow tone on the face, inside the contour.
 path(im,[('moveto',(287,146)),('lineto',(321,151)),('lineto',(321,225)),('curveto',(320,288,281,324,238,339)),('curveto',(279,298,288,230,287,146)),('close',())],SKIN_SH,None)
 # Hair is a separate graphic layer above face, with asymmetrical bangs.
 path(im,[('moveto',(76,166)),('curveto',(67,89,114,66,199,66)),('curveto',(284,66,337,104,325,169)),('lineto',(301,162)),('lineto',(285,136)),('lineto',(261,160)),('lineto',(238,142)),('lineto',(216,161)),('lineto',(190,143)),('lineto',(163,163)),('lineto',(138,147)),('lineto',(113,164)),('lineto',(92,153)),('lineto',(86,199)),('lineto',(76,192)),('close',())],HAIR,INK,7)
 path(im,[('moveto',(247,75)),('curveto',(300,86,329,119,324,162)),('lineto',(299,159)),('lineto',(284,136)),('lineto',(261,159)),('lineto',(240,141)),('curveto',(254,116,257,96,247,75)),('close',())],HAIR_SH,None)
 # Red beanie: its separate cap layer drifts/tilts with follow-through.
 h=Image.new('RGBA',(400,415))
 path(h,[('moveto',(70,135)),('curveto',(67,48,124,11,198,11)),('curveto',(276,11,334,54,331,137)),('lineto',(70,135)),('close',())],RED,INK,8)
 path(h,[('moveto',(225,16)),('curveto',(287,23,330,64,328,128)),('lineto',(275,128)),('curveto',(282,79,263,42,225,16)),('close',())],RED_SH,None)
 path(h,[('moveto',(75,124)),('curveto',(138,99,260,99,326,124)),('lineto',(329,164)),('curveto',(267,143,134,143,72,164)),('close',())],RED,INK,8)
 path(h,[('moveto',(258,108)),('curveto',(285,111,308,117,326,124)),('lineto',(329,164)),('curveto',(308,157,284,151,257,149)),('close',())],RED_SH,None)
 im.alpha_composite(h,(int(hat_sway),0));d=ImageDraw.Draw(im)
 # Eyes and brows. Lateral gaze conveys head tracking as well as the head's rotation.
 lx=max(-18,min(18,look));browy=181 if surprise else 190
 d.arc((111+lx,browy-8,165+lx,browy+11),190,345,fill=INK,width=7);d.arc((235+lx,browy-8,289+lx,browy+11),190,345,fill=INK,width=7)
 for ex in (138+lx,262+lx):
  if eyes==0:
   d.ellipse((ex-26,209,ex+26,260),fill=WHITE,outline=INK,width=5);d.ellipse((ex-13+lx*.25,216,ex+13+lx*.25,252),fill=INK);d.ellipse((ex-4+lx*.25,221,ex+3+lx*.25,228),fill=WHITE)
  elif eyes==1:
   d.arc((ex-23,219,ex+23,249),0,180,fill=INK,width=6);d.line((ex-20,229,ex+20,229),fill=INK,width=6)
  else:d.arc((ex-23,220,ex+23,244),0,180,fill=INK,width=6)
 d.ellipse((192+lx*.35,253,204+lx*.35,260),fill=SKIN_SH)
 mx=200+lx*.45
 if surprise:
  d.ellipse((mx-12,277,mx+12,307),fill=INK);d.ellipse((mx-6,294,mx+6,304),fill='#e87771')
 elif mouth==0:d.arc((mx-36,268,mx+36,307),5,175,fill=INK,width=6)
 elif mouth==1:d.ellipse((mx-17,278,mx+17,294),fill=INK);d.arc((mx-11,285,mx+11,297),180,355,fill='#e97876',width=4)
 else:d.ellipse((mx-24,273,mx+24,307),fill=INK);d.arc((mx-16,292,mx+16,307),180,355,fill='#e97876',width=6)
 d.ellipse((101,268,120,275),fill='#df9277');d.ellipse((280,268,299,275),fill='#df9277')
 return im

def torso(sway=0):
 im=Image.new('RGBA',(320,315))
 path(im,[('moveto',(95,19)),('curveto',(108,6,130,4,160,11)),('curveto',(190,4,212,6,225,19)),('lineto',(267,42)),('lineto',(255,238)),('curveto',(251,258,233,270,214,273)),('lineto',(106,273)),('curveto',(87,270,69,258,65,238)),('lineto',(53,42)),('close',())],YELLOW,INK,8)
 path(im,[('moveto',(223,23)),('lineto',(267,42)),('lineto',(255,239)),('curveto',(251,256,239,267,216,271)),('lineto',(204,271)),('curveto',(227,223,230,103,223,23)),('close',())],YELLOW_SH,None)
 # Hood collar and kangaroo pocket, flat color shadow.
 path(im,[('moveto',(100,20)),('curveto',(118,38,134,46,160,49)),('curveto',(188,46,205,38,220,20)),('lineto',(201,4)),('curveto',(177,23,144,24,119,4)),('close',())],YELLOW_SH,INK,6)
 d=ImageDraw.Draw(im);d.rounded_rectangle((75,240,245,277),12,fill=YELLOW_SH,outline=INK,width=6)
 path(im,[('moveto',(108,161)),('lineto',(212,161)),('lineto',(228,215)),('curveto',(205,226,115,226,92,215)),('close',())],YELLOW_SH,INK,5)
 d.line((139,52,140+sway,104,143+sway,116),fill=INK,width=5);d.line((181,52,180+sway,104,177+sway,116),fill=INK,width=5)
 return im

def limb(im,a,b,width,base,shade):
 # Individual upper/lower segment, rounded ends, dark outline, one hard shadow.
 d=ImageDraw.Draw(im);dx=b[0]-a[0];dy=b[1]-a[1];L=max(1,math.hypot(dx,dy));nx=-dy/L;ny=dx/L
 def p(x,y):return (int(x),int(y))
 def poly(w,offset=0):return [p(a[0]+nx*w+nx*offset,a[1]+ny*w+ny*offset),p(b[0]+nx*w+nx*offset,b[1]+ny*w+ny*offset),p(b[0]-nx*w+nx*offset,b[1]-ny*w+ny*offset),p(a[0]-nx*w+nx*offset,a[1]-ny*w+ny*offset)]
 r=width/2;d.polygon(poly(r),fill=INK)
 for x,y in (a,b):d.ellipse((x-r,y-r,x+r,y+r),fill=INK)
 r-=5;d.polygon(poly(r),fill=base)
 for x,y in (a,b):d.ellipse((x-r,y-r,x+r,y+r),fill=base)
 # hard shadow running along one side of the fabric
 w=r*.28;d.polygon(poly(w,-r*.66),fill=shade)

def hand(im,x,y,r=22,opened=False):
 d=ImageDraw.Draw(im)
 if opened:
  # Separate palm and extended fingers make the greeting a readable open-hand wave.
  for dx,top in [(-15,-34),(-5,-43),(5,-45),(15,-36)]:
   d.rounded_rectangle((x+dx-5,y+top,x+dx+5,y+4),5,fill=SKIN,outline=INK,width=3)
  d.ellipse((x-r,y-r*.65,x+r,y+r),fill=SKIN,outline=INK,width=5)
  d.ellipse((x-r*.63,y+r*.35,x+r*.65,y+r*.78),fill=SKIN_SH)
  d.line((x-r*.8,y-1,x-r*1.35,y-15),fill=INK,width=10);d.line((x-r*.8,y-1,x-r*1.35,y-15),fill=SKIN,width=5)
 else:
  d.ellipse((x-r,y-r,x+r,y+r),fill=SKIN,outline=INK,width=5);d.ellipse((x-r*.63,y+r*.25,x+r*.65,y+r*.75),fill=SKIN_SH)

def shoe(im,ankle,side=1):
 x,y=ankle;d=ImageDraw.Draw(im)
 pts=[(x-22,y-11),(x+19,y-11),(x+29*side,y+1),(x+40*side,y+15),(x+39*side,y+25),(x-22,y+25)] if side==1 else [(x+22,y-11),(x-19,y-11),(x-29,y+1),(x-40,y+15),(x-39,y+25),(x+22,y+25)]
 d.polygon(pts,fill='#425977',outline=INK,width=6);d.line((x-27,y+20,x+28,y+20),fill='#f8f3dd',width=5)

def ik(a,b,L1=120,L2=125,sign=1):
 dx=b[0]-a[0];dy=b[1]-a[1];dist=max(1,math.hypot(dx,dy));dd=min(dist,L1+L2-.1);along=(L1*L1-L2*L2+dd*dd)/(2*dd);h=math.sqrt(max(0,L1*L1-along*along))
 return (a[0]+dx/dist*along+sign*(-dy/dist)*h,a[1]+dy/dist*along+sign*(dx/dist)*h)

def composite_center(im,part,x,y,angle=0):
 if abs(angle)>.02:part=part.rotate(angle,Image.Resampling.BICUBIC,expand=True)
 im.alpha_composite(part,(round(x-part.width/2),round(y-part.height/2)))

def draw_boy(im,hip,feet,arms,head_angle=0,look=0,eyes=0,mouth=0,surprise=False,hat_sway=0,breathe=0,draw_sway=0,wave_hand=False):
 hx,hy=hip;shoulder=(hx,hy-205-breathe)
 # each upper leg, lower leg and foot is an independently defined rig part
 for i,f in enumerate(feet):
  h=(hx+(-42 if i==0 else 42),hy-9);k=ik(h,f,120,125,1 if i==0 else -1)
  limb(im,h,k,68,PANTS,PANTS_SH);limb(im,k,f,61,PANTS,PANTS_SH);shoe(im,f,-1 if i==0 else 1)
 # The torso is its own layer; arms are two independently driven segments each.
 body=torso(draw_sway).resize((265,261),Image.Resampling.LANCZOS);composite_center(im,body,hx,hy-112-breathe*.5)
 for i,(e,h) in enumerate(arms):
  origin=(shoulder[0]+(-93 if i==0 else 93),shoulder[1]+15)
  limb(im,origin,e,65,YELLOW,YELLOW_SH);limb(im,e,h,54,YELLOW,YELLOW_SH);hand(im,h[0],h[1],opened=(wave_hand and i==1))
 # Three-quarter turning cue: head narrows and shifts on the neck as its gaze moves.
 turn=abs(look)/18
 hd=head(eyes,mouth,look,surprise,hat_sway).resize((round(320-35*turn),332),Image.Resampling.LANCZOS)
 composite_center(im,hd,shoulder[0]+look*.6,shoulder[1]-119,head_angle)
