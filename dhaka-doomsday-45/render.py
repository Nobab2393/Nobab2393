"""Render the 1080x1920/24 fps Dhaka Doomsday cinematic stickman trailer."""
from pathlib import Path
import json,math,subprocess,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
import imageio_ffmpeg,freetype,uharfbuzz as hb
import rig

P=Path(__file__).resolve().parent;ROOT=P.parent
W,H,FPS,D=1080,1920,24,49.0
FF=imageio_ffmpeg.get_ffmpeg_exe();IMPACT=31.375
T=json.loads((P/'timing.json').read_text())
FONT=ROOT/'303-cinematic-part1/HindSiliguri-Regular.ttf'
BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
rng=np.random.default_rng(2393)
DUST=[(float(rng.uniform(30,1050)),float(rng.uniform(100,1650)),float(rng.uniform(.8,3.0)),float(rng.uniform(0,6.28))) for _ in range(65)]
EMBERS=[(float(rng.uniform(0,1080)),float(rng.uniform(250,1750)),float(rng.uniform(1,4)),float(rng.uniform(0,6.28))) for _ in range(50)]

def clamp(x):return max(0.,min(1.,x))
def smooth(x):
    x=clamp(x);return x*x*(3-2*x)
def mix(a,b,t):return a+(b-a)*t

def load_bg(name):
    im=Image.open(P/'backgrounds'/f'{name}.png').convert('RGBA').resize((1260,2240),Image.Resampling.LANCZOS)
    # Backgrounds stay darker and softer than the bright figures.
    im=Image.blend(im,Image.new('RGBA',im.size,(3,11,17,255)),.22)
    return im.filter(ImageFilter.GaussianBlur(.45))
BG={n:load_bg(n) for n in ('dhaka-street','hatirjheel-rift','doombot-invasion','doom-reveal','dhaka-explosion')}

def bg(name,zoom=1.0,px=0,py=0,shake=0,t=0):
    src=BG[name];cw=round(W/zoom);ch=round(H/zoom)
    cx=(src.width-cw)//2+round(px);cy=(src.height-ch)//2+round(py)
    if shake:
        cx+=round(math.sin(t*91)*shake);cy+=round(math.cos(t*77)*shake*.6)
    cx=max(0,min(src.width-cw,cx));cy=max(0,min(src.height-ch,cy))
    return src.crop((cx,cy,cx+cw,cy+ch)).resize((W,H),Image.Resampling.BILINEAR)

def shade(im,color,alpha):
    im.alpha_composite(Image.new('RGBA',(W,H),(*color,alpha)))

def fog(im,t,color=(71,180,114),alpha=42):
    # Low-resolution moving fog keeps the source background unchanged.
    small=Image.new('RGBA',(270,480),(0,0,0,0));d=ImageDraw.Draw(small)
    for i in range(10):
        x=(i*89+t*(7+i%3)*2)%760-100;y=470+i*40+math.sin(t*.7+i)*24
        a=round(alpha*(.65+.35*math.sin(i+t*.4)))
        d.ellipse((round((x-150)/4),round((y-48)/4),round((x+150)/4),round((y+48)/4)),fill=(*color,a))
    layer=small.filter(ImageFilter.GaussianBlur(9)).resize((W,H),Image.Resampling.BILINEAR)
    im.alpha_composite(layer)

def dust(im,t,color=(224,196,166),count=45,speed=1.0):
    d=ImageDraw.Draw(im)
    for x,y,r,p in DUST[:count]:
        xx=(x+12*math.sin(t*.4+p)+t*4*speed)%W;yy=(y-16*t*speed+20*math.sin(t*.5+p))%H
        a=round(55+35*math.sin(t+p));d.ellipse((xx-r,yy-r,xx+r,yy+r),fill=(*color,a))

def embers(im,t):
    d=ImageDraw.Draw(im)
    for x,y,r,p in EMBERS:
        xx=(x+35*math.sin(t*.8+p)+t*9)%W;yy=(y-75*t*(.5+r/5))%H
        d.ellipse((xx-r,yy-r,xx+r,yy+r),fill=(255,100+round(r*25),30,170))

def rift(im,t,openness):
    if openness<=0:return
    layer=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(layer)
    q=[]
    for i in range(15):
        x=540+math.sin(i*2.17+t*.35)*95*openness+(i-7)*17
        y=50+i*43*openness
        q.append((x,y))
    d.line(q,fill=(255,70,86,round(180*openness)),width=round(22*openness),joint='curve')
    d.line(q,fill=(255,225,197,round(235*openness)),width=round(5*openness),joint='curve')
    for i in range(5):
        yy=180+i*105;xx=540+math.sin(i*2.1+t*.35)*95
        d.line((xx,yy,xx+(-1)**i*190*openness,yy+80),fill=(255,93,114,round(100*openness)),width=5)
    im.alpha_composite(layer)

def laser(im,t):
    if not 12.58<=t<13.25:return
    k=1-smooth((t-12.58)/.67);layer=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(layer)
    d.line((900,180,735,790),fill=(255,42,94,round(200*k)),width=26)
    d.line((900,180,735,790),fill=(255,239,208,round(245*k)),width=6)
    im.alpha_composite(layer)

def shockwave(im,age,center=(540,850),color=(255,141,72)):
    if age<0 or age>1.6:return
    r=80+age*700;a=round(220*(1-age/1.6));d=ImageDraw.Draw(im)
    d.ellipse((center[0]-r,center[1]-r,center[0]+r,center[1]+r),outline=(*color,a),width=max(2,round(18*(1-age/1.6))))

def rickshaw(im,x,y,s=1.0,stopped=True):
    d=ImageDraw.Draw(im);ink=(7,12,17,255)
    d.ellipse((x-80*s,y-70*s,x+80*s,y+20*s),fill=(14,91,85,255),outline=ink,width=round(7*s))
    d.polygon([(x-75*s,y-60*s),(x-45*s,y-125*s),(x+52*s,y-125*s),(x+78*s,y-60*s)],fill=(196,53,48,255),outline=ink)
    d.rectangle((x-50*s,y-105*s,x+50*s,y-55*s),fill=(14,39,44,255))
    for dx in (-55,55):
        d.ellipse((x+dx*s-27*s,y-28*s,x+dx*s+27*s,y+26*s),outline=ink,width=round(8*s))
        d.ellipse((x+dx*s-19*s,y-20*s,x+dx*s+19*s,y+18*s),outline=(143,159,151,255),width=round(3*s))
    d.line((x+80*s,y-70*s,x+110*s,y-130*s),fill=ink,width=round(7*s))

def ally_positions(im,t,panic=0):
    rig.shadow(im,260,1540,.82,.30);rig.draw(im,260,1540,.82,'AllyWhite',t,walking=True,phase=.2,mode='fear' if panic else 'idle',emotion='fear' if panic else 'neutral')
    rig.shadow(im,830,1565,.88,.30);rig.draw(im,830,1565,.88,'AllyPink',t,walking=panic>0,phase=2.3,mode='fear' if panic else 'idle',emotion='fear' if panic else 'sad',look=-1)

def scene_hook(t):
    im=bg('dhaka-street',1.04+.055*smooth(t/8),px=-45+90*smooth(t/8),shake=5*smooth((t-5.4)/.1)*(1-smooth((t-5.9)/.5)),t=t)
    shade(im,(84,17,24),30);dust(im,t,(229,167,135),40,.25)
    rickshaw(im,160,1470,.72);rickshaw(im,900,1510,.80)
    ally_positions(im,t,0)
    if t<2.5:
        # Opening close-up: frightened eye, then pull back to the street.
        pass
    return im

def scene_incursion(t):
    if t<16.55:
        im=bg('hatirjheel-rift',1.07+.035*smooth((t-8)/8),px=35*math.sin(t*.08),shake=7*(1-smooth((t-12.6)/.7))*smooth((t-12.55)/.06),t=t)
        shade(im,(15,22,48),28);rift(im,t,smooth((t-8.3)/1.8));embers(im,t)
        laser(im,t)
        if t<13.20:
            u=smooth((t-8.35)/4.85);x=mix(-100,745,u);flight=1.65+.15*math.sin(t*2)
            rig.draw(im,x,1430,1.02,'Sam',t,mode='fly',emotion='neutral',look=1,flight=flight)
        else:
            u=smooth((t-13.2)/3.3);x=mix(745,855,u);ground=mix(1430,1580,u)
            rig.draw(im,x,ground,1.02,'Sam',t,mode='fall',emotion='fear',look=-1,flight=mix(1.65,0,u))
        dust(im,t,(238,147,112),45,.7)
        if 14.25<t<15.7:shockwave(im,t-14.25,(830,1390),(255,102,65))
    else:
        im=bg('doombot-invasion',1.06,px=-30+60*smooth((t-16.55)/6.5),shake=5*(1-smooth((t-17.0)/.8))*smooth((t-16.95)/.08),t=t)
        shade(im,(51,20,15),30);embers(im,t);dust(im,t,(232,156,108),35,1.0)
        for i,x in enumerate((790,945,1080)):
            xx=x-120*smooth((t-16.55-i*.25)/2.5)
            rig.shadow(im,xx,1510,.88,.4);rig.draw(im,xx,1510,.88,'Doombot',t,walking=True,phase=i*1.7,mode='point',emotion='neutral',look=-1)
        rig.shadow(im,260,1550,.85,.3);rig.draw(im,260,1550,.85,'AllyWhite',t,walking=True,phase=1.2,mode='fear',emotion='fear',look=1)
        rig.draw(im,440,1580,.76,'AllyPink',t,walking=True,phase=3.4,mode='fear',emotion='fear',look=1)
    return im

def doom_figure(im,t,x=540,ground=1640,scale=1.35,flight=0,face=False,mode='idle'):
    rig.shadow(im,x,ground,scale,.48)
    return rig.draw(im,x,ground,scale,'Doom',t,mode=mode,emotion='neutral',look=0,face_reveal=face,speaking=35.84<=t<39.0,flight=flight)

def scene_reveal(t):
    rt=t if t<IMPACT else IMPACT+(t-IMPACT)*(.35 if t<IMPACT+.5 else 1)
    im=bg('doom-reveal',1.05+.10*smooth((t-23)/12),py=-20+45*smooth((t-23)/12))
    shade(im,(3,35,23),48);fog(im,rt,(65,193,117),62)
    descending=1-smooth((t-23.1)/5.1)
    if t<30.15:
        doom_figure(im,rt,540,1615,1.26,flight=2.3*descending,face=False,mode='idle')
    else:
        # Emotional close-up and the Tony Stark face reveal.
        doom_figure(im,rt,540,1885,1.68,flight=0,face=t>=IMPACT,mode='talk' if t>35.84 else 'idle')
    dust(im,rt,(114,227,159),30,.3)
    if 23.0<t<23.5:shockwave(im,t-23.0,(540,1500),(90,233,145))
    if IMPACT<=t<IMPACT+1/FPS:
        im.alpha_composite(Image.new('RGBA',(W,H),(213,255,231,225)))
    return im

def title_card(im,t):
    if t<43.4:return
    k=smooth((t-43.4)/.8);layer=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(layer)
    d.rectangle((0,630,W,1220),fill=(0,0,0,round(130*k)))
    f=ImageFont.truetype(BOLD,83);small=ImageFont.truetype(BOLD,34);bnfont=ImageFont.truetype(str(FONT),54)
    title='AVENGERS:'
    sub='DOOMSDAY'
    for txt,y,size,col in ((title,730,83,(240,244,239,255)),(sub,845,105,(225,44,51,255))):
        ff=ImageFont.truetype(BOLD,size)
        box=d.textbbox((0,0),txt,font=ff);x=(W-(box[2]-box[0]))//2
        d.text((x+5,y+7),txt,font=ff,fill=(0,0,0,round(240*k)))
        d.text((x,y),txt,font=ff,fill=(*col[:3],round(255*k)))
    bang='অ্যাভেঞ্জার্স: ডুমসডে'
    p=bn(bang,54,(67,225,133,255));p.putalpha(p.getchannel('A').point(lambda a:round(a*k)))
    layer.alpha_composite(p,((W-p.width)//2,1025))
    d.line((230,1135,850,1135),fill=(218,44,51,round(230*k)),width=4)
    im.alpha_composite(layer)

def scene_outro(t):
    flash=1-smooth((t-35)/.7)
    im=bg('dhaka-explosion',1.07+.04*math.sin(t*.4),shake=14*(1-smooth((t-35)/1.2)),t=t)
    shade(im,(93,17,19),round(35+45*flash));embers(im,t);dust(im,t,(248,154,103),55,1.5)
    shockwave(im,t-35.0,(540,740),(255,111,56));shockwave(im,t-35.15,(540,740),(255,211,144))
    # Doom remains a fixed green silhouette as the city reacts.
    doom_figure(im,t,540,1635,1.26,face=True,mode='idle')
    rig.draw(im,190,1605,.75,'AllyWhite',t,mode='fear',emotion='fear',look=1)
    rig.draw(im,895,1605,.75,'AllyPink',t,mode='fear',emotion='fear',look=-1)
    if flash>0:shade(im,(255,181,113),round(140*flash))
    title_card(im,t)
    return im

# Bangla shaping and bold white/black-outline caption rendering.
HBF=hb.Face(FONT.read_bytes())
def bn(s,size=50,color=(255,255,255,255)):
    face=freetype.Face(str(FONT));face.set_pixel_sizes(0,size);font=hb.Font(HBF);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font)
    buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf)
    im=Image.new('RGBA',(2200,180));x=20*64;y=112*64
    for inf,pos in zip(buf.glyph_infos,buf.glyph_positions):
        face.load_glyph(inf.codepoint,freetype.FT_LOAD_RENDER|freetype.FT_LOAD_TARGET_NORMAL);sl=face.glyph;b=sl.bitmap
        if b.width and b.rows:
            mask=Image.fromarray(np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width],'L')
            p=Image.new('RGBA',mask.size,color);p.putalpha(mask)
            im.alpha_composite(p,(int((x+pos.x_offset)/64)+sl.bitmap_left,int((y-pos.y_offset)/64)-sl.bitmap_top))
        x+=pos.x_advance;y-=pos.y_advance
    box=im.getbbox();return im.crop(box) if box else im.crop((0,0,1,1))

def caption(text):
    words=[bn(w,50) for w in text.split()];rows=[[]];widths=[0]
    for p in words:
        gap=13 if rows[-1] else 0
        if rows[-1] and widths[-1]+gap+p.width>950:
            rows.append([]);widths.append(0);gap=0
        rows[-1].append(p);widths[-1]+=gap+p.width
    heights=[max(p.height for p in row) for row in rows];out=Image.new('RGBA',(W,sum(heights)+18*(len(rows)-1)+30))
    y=15
    for row,w,h in zip(rows,widths,heights):
        x=(W-w)//2
        for p in row:
            alpha=p.getchannel('A').filter(ImageFilter.MaxFilter(3))
            outline=alpha.filter(ImageFilter.MaxFilter(11))
            black=Image.new('RGBA',p.size,(0,0,0,255));black.putalpha(outline)
            ink=Image.new('RGBA',p.size,(255,255,255,255));ink.putalpha(alpha)
            out.alpha_composite(black,(x,y+h-p.height));out.alpha_composite(ink,(x,y+h-p.height));x+=p.width+13
        y+=h+18
    return out
CAP={c['text']:caption(c['text']) for c in T['cues']}
VIG=Image.new('RGBA',(W,H),(0,0,0,0));vd=ImageDraw.Draw(VIG)
for i in range(36):
    a=round(4+i*3.0);pad=i*14
    vd.rounded_rectangle((pad,pad,W-pad,H-pad),radius=90,outline=(0,0,0,a),width=20)
VIG=VIG.filter(ImageFilter.GaussianBlur(25))
GRAINS=[]
for k in range(6):
    a=rng.integers(0,255,(270,480),dtype=np.uint8)
    g=Image.fromarray(a,'L').resize((W,H),Image.Resampling.BILINEAR).convert('RGBA');g.putalpha(12);GRAINS.append(g)

def frame(t):
    if t<8.0:im=scene_hook(t)
    elif t<23.0:im=scene_incursion(t)
    elif t<35.0:im=scene_reveal(t)
    else:im=scene_outro(t)
    im.alpha_composite(VIG);im.alpha_composite(GRAINS[int(t*FPS)%len(GRAINS)])
    for c in T['cues']:
        a,b,text=c['start'],c['end'],c['text']
        if a<=t<b:
            p=CAP[text];im.alpha_composite(p,(0,H-130-p.height));break
    if t>48.55:shade(im,(0,0,0),round(255*smooth((t-48.55)/.45)))
    return im.convert('RGB')

def render(seconds=D,name=None):
    out=ROOT/(name or 'dhaka-doomsday-1080x1920.mp4')
    cmd=[FF,'-y','-v','warning','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-',
         '-i',str(P/'mix.wav'),'-t',str(seconds),'-c:v','libx264','-preset','medium','-crf','23','-pix_fmt','yuv420p',
         '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',str(out)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(round(seconds*FPS)):
        proc.stdin.write(frame(i/FPS).tobytes())
        if i%(FPS*2)==0:print(out.name,'rendered',i/FPS,'/',seconds,flush=True)
    proc.stdin.close();code=proc.wait()
    if code:raise RuntimeError(code)
    print('Finished',out,flush=True)
if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='test':render(5,'dhaka-doomsday-5s-test.mp4')
    else:render()
