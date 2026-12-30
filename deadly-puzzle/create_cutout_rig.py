"""Make reusable arm cutouts and a removable-arm base from Arif's character art.
All coordinates are on the 1024x1536 reference. Joint overlaps are intentional.
"""
from PIL import Image,ImageDraw,ImageFilter
from collections import deque
from pathlib import Path
import numpy as np
D=Path('deadly-puzzle')
source=Image.open(D/'arif-character-reference.png').convert('RGBA')
w,h=source.size
# Flood-fill only light pixels connected to the canvas edge; keeps eye whites and highlights.
p=source.load(); seen=bytearray(w*h); q=deque()
def paper(x,y):
 r,g,b,a=p[x,y]
 return r>190 and g>185 and b>175 and max(r,g,b)-min(r,g,b)<38
for x in range(w):
 for y in (0,h-1):
  if paper(x,y): q.append((x,y));seen[y*w+x]=1
for y in range(h):
 for x in (0,w-1):
  if paper(x,y) and not seen[y*w+x]:q.append((x,y));seen[y*w+x]=1
while q:
 x,y=q.popleft(); r,g,b,a=p[x,y];p[x,y]=(r,g,b,0)
 for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
  if 0<=nx<w and 0<=ny<h and not seen[ny*w+nx] and paper(nx,ny):
   seen[ny*w+nx]=1;q.append((nx,ny))
# The source has enclosed paper-colored slivers between the arms and torso;
# remove those neutral pixels in the garment/limb zone, preserving face and shoes.
rgba=np.asarray(source).copy(); rgb=rgba[:,:,:3].astype('int16')
neutral=(rgb.min(axis=2)>145)&((rgb.max(axis=2)-rgb.min(axis=2))<58)
yy,xx=np.mgrid[0:h,0:w]
inside=(xx>260)&(xx<780)&(yy>250)&(yy<920)
rgba[neutral&inside,3]=0;source=Image.fromarray(rgba,'RGBA');p=source.load()
# Each sub-part polygon follows the visible silhouette, with a short overlap at elbow/shoulder.
parts={
 'armL_upper':[(402,281),(380,295),(356,316),(338,348),(326,397),(322,449),(329,485),(349,507),(375,496),(394,461),(410,410),(426,352)],
 'armL_fore':[(350,477),(328,493),(314,535),(303,589),(292,648),(291,712),(296,758),(307,781),(327,789),(344,766),(352,722),(364,668),(379,615),(393,556),(390,514)],
 'armL_hand':[(297,744),(313,750),(337,758),(350,777),(355,808),(355,842),(344,879),(328,897),(309,892),(296,874),(289,839),(288,795)],
 'armR_upper':[(598,258),(627,263),(660,279),(691,304),(716,340),(752,382),(760,421),(753,453),(730,480),(699,478),(673,443),(657,408),(641,365),(621,324)],
 'armR_fore':[(696,446),(718,453),(748,474),(756,509),(750,551),(742,593),(735,640),(730,691),(720,735),(700,768),(672,775),(646,758),(640,724),(647,683),(653,637),(657,590),(653,548),(639,509),(657,477)],
 'armR_hand':[(658,739),(679,743),(703,753),(711,777),(708,811),(700,842),(686,877),(670,895),(651,891),(640,871),(637,836),(642,798),(647,766)]
}
# Render each mask at 2x then downsample for anti-aliased cut edges.
def poly_mask(points):
 m=Image.new('L',(w*2,h*2),0);d=ImageDraw.Draw(m);d.polygon([(int(x*2),int(y*2)) for x,y in points],fill=255)
 return m.resize((w,h),Image.Resampling.LANCZOS)
union=Image.new('L',(w,h),0); layers={}
for name,pts in parts.items():
 m=poly_mask(pts); layer=source.copy(); layer.putalpha(Image.fromarray(np.minimum(np.asarray(source.getchannel('A')),np.asarray(m)).astype('uint8')))
 # Polygon cuts can enclose small islands of the pale source backdrop. Remove
 # neutral light pixels inside limb crops too (eye whites are outside these masks).
 rgba=np.asarray(layer).copy(); rgb=rgba[:,:,:3].astype('int16')
 near_paper=(rgb[:,:,0]>155)&(rgb[:,:,1]>155)&(rgb[:,:,2]>145)&((rgb.max(axis=2)-rgb.min(axis=2))<48)
 rgba[near_paper,3]=0;layer=Image.fromarray(rgba,'RGBA')
 layers[name]=layer; union=Image.fromarray(np.maximum(np.asarray(union),np.asarray(m)).astype('uint8'))
 layer.save(D/f'cutout-{name}.png')
# Keep the erased alpha identical to the antialiased segment masks. Expanding it
# creates transparent wedges around the outlines in the neutral reassembled pose.
# Neutral base has arm zones erased so pieces can move independently.
base=source.copy(); ba=np.asarray(source.getchannel('A')).astype('float32'); um=np.asarray(union).astype('float32')/255
base.putalpha(Image.fromarray((ba*(1-um)).clip(0,255).astype('uint8')))
base.save(D/'cutout-body-base.png')
# Neutral composite proof, to evaluate cuts before animating.
proof=base.copy()
for name in parts: proof.alpha_composite(layers[name])
proof.save(D/'cutout-neutral-proof.png')
# Metadata for pivot-based rotation script.
(D/'cutout-rig-pivots.txt').write_text('Canvas 1024x1536. Pivot points: left shoulder 400,300; left elbow 340,490; right shoulder 615,285; right elbow 700,465.\nParts: armL_upper/armL_fore/armL_hand and armR_upper/armR_fore/armR_hand.\nArmL means image-left arm; armR means image-right arm. Hand segments overlap forearms deliberately.\n',encoding='utf-8')
print('cutouts written',source.size)
