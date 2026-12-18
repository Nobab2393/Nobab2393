from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
P=Path(__file__).resolve().parent
im=Image.new('RGB',(1800,1320),'#f5f4ef');d=ImageDraw.Draw(im)
font='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F=lambda n:ImageFont.truetype(font,n); B=lambda n:ImageFont.truetype(bold,n)
d.text((50,30),'PART 3  /  CEL-SHADED CHARACTER SHEET',font=B(34),fill='#182d36')
d.text((50,84),'Proposed redesigns  •  Reference art, not animation rigs',font=F(22),fill='#495e64')
cast=[('FARHAN','farhan-clean.png','Teal shirt'),('RAFI','rafi.png','Blue-dial watch'),('TANIA','tania.png','Maroon + cream'),('NILOY','niloy-clean.png','Yellow + bandage'),('ALAMGIR','alamgir.png','Green shirt')]
for i,(name,file,desc) in enumerate(cast):
    x=45+i*345;d.rounded_rectangle((x,130,x+320,713),radius=13,fill='white',outline='#d8dfdc',width=2)
    pic=Image.open(P/'characters'/file).convert('RGB');w,h=pic.size;pic=pic.crop((int(w*.32),0,int(w*.68),h));pic=ImageOps.contain(pic,(300,490),Image.Resampling.LANCZOS);im.paste(pic,(x+(320-pic.width)//2,140))
    d.text((x+14,632),name,font=B(22),fill='#20353b');d.text((x+14,665),desc,font=F(17),fill='#637478')
d.text((50,748),'FARHAN  /  EXPRESSION STUDIES',font=B(26),fill='#182d36')
d.text((50,785),'Normal, happy and angry are illustrated; remaining states are pending.',font=F(20),fill='#637478')
for i,name in enumerate(['normal','happy','angry','sad','shocked','thinking']):
    x=45+i*288;d.rounded_rectangle((x,835,x+267,1228),radius=12,fill='white',outline='#d8dfdc',width=2)
    path=P/'expressions'/f'{name}.png'
    if path.exists():
        pic=Image.open(path).convert('RGB');w,h=pic.size;pic=pic.crop((int(w*.27),0,int(w*.73),int(h*.83)));pic=ImageOps.fit(pic,(245,314),method=Image.Resampling.LANCZOS);im.paste(pic,(x+11,847))
    else:
        d.rounded_rectangle((x+12,850,x+255,1160),radius=8,fill='#e9edeb');d.text((x+37,985),'NOT YET DRAWN',font=B(15),fill='#798884')
    d.text((x+14,1180),name.upper(),font=B(19),fill='#20353b')
d.text((50,1270),'Expression portraits are independently generated studies; exact model consistency is not yet verified.',font=F(18),fill='#5a6a6b')
im.save(P/'character-sheet-incomplete.png')
