"""2D cel-shaded Tania/Meem choice film, acting test, thumbnail and alternate end card."""
from pathlib import Path
import json,math,subprocess,sys,wave
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont,ImageOps
import imageio_ffmpeg,freetype,uharfbuzz as hb
import art_rig
P=Path(__file__).resolve().parent;ROOT=P.parent;W,H,FPS,D=1080,1920,24,50.0
FF=imageio_ffmpeg.get_ffmpeg_exe();T=json.loads((P/'timing.json').read_text())
FONT=ROOT/'303-cinematic-part1/HindSiliguri-Regular.ttf';BOLD='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BG={p.stem:ImageOps.fit(Image.open(p).convert('RGBA'),(W,H),Image.Resampling.LANCZOS) for p in (P/'backgrounds').glob('*.png')}
V={}
for p in (P/'timed').glob('*.wav'):
    with wave.open(str(p),'rb') as w:V[p.stem]=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768

def clamp(x):return max(0.,min(1.,x))
def smooth(x):
    x=clamp(x);return x*x*(3-2*x)
def shade(im,a):im.alpha_composite(Image.new('RGBA',(W,H),(5,13,24,a)))
def eyes(t,phase=0):return art_rig.blink(t,phase)
def viseme(name,t):
    if name not in V:return 0
    v=V[name];c=round(t*48000);n=round(.045*48000);q=v[max(0,c-n//2):min(len(v),c+n//2)]
    if len(q)<100:return 0
    rms=float(np.sqrt(np.mean(q*q)));
    if rms<.018:return 0
    z=float(np.mean(np.abs(np.diff(np.sign(q)))))/2
    if z>.24:return 4
    if rms>.13:return 2
    if z<.11:return 3
    return 1

def bg(name,zoom=1.0):
    src=BG[name]
    if zoom==1:return src.copy()
    cw=round(W/zoom);ch=round(H/zoom);x=(W-cw)//2;y=(H-ch)//2
    return src.crop((x,y,x+cw,y+ch)).resize((W,H),Image.Resampling.BILINEAR)

# Bangla glyph shaping; no dependency on unavailable system RAQM.
HBF=hb.Face(FONT.read_bytes())
def bn(s,size=48,color=(255,255,255,255)):
    face=freetype.Face(str(FONT));face.set_pixel_sizes(0,size);font=hb.Font(HBF);font.scale=(size*64,size*64);hb.ot_font_set_funcs(font)
    buf=hb.Buffer();buf.add_str(s);buf.guess_segment_properties();hb.shape(font,buf)
    im=Image.new('RGBA',(2600,200));x=20*64;y=125*64
    for inf,pos in zip(buf.glyph_infos,buf.glyph_positions):
        face.load_glyph(inf.codepoint,freetype.FT_LOAD_RENDER|freetype.FT_LOAD_TARGET_NORMAL);sl=face.glyph;b=sl.bitmap
        if b.width and b.rows:
            mask=Image.fromarray(np.array(b.buffer,dtype=np.uint8).reshape(b.rows,abs(b.pitch))[:,:b.width],'L')
            p=Image.new('RGBA',mask.size,color);p.putalpha(mask)
            im.alpha_composite(p,(int((x+pos.x_offset)/64)+sl.bitmap_left,int((y-pos.y_offset)/64)-sl.bitmap_top))
        x+=pos.x_advance;y-=pos.y_advance
    box=im.getbbox();return im.crop(box) if box else im.crop((0,0,1,1))
def text(im,s,x,y,size=46,color=(255,255,255,255),center=False,outline=0):
    p=bn(s,size,color)
    if center:x=round(x-p.width/2)
    if outline:
        a=p.getchannel('A').filter(ImageFilter.MaxFilter(outline*2+1));b=Image.new('RGBA',p.size,(0,0,0,255));b.putalpha(a);im.alpha_composite(b,(round(x),round(y)))
    im.alpha_composite(p,(round(x),round(y)));return p

def caption(c):
    words=c['text'].split();key=('কবুল','দেখা','অফিস','৫০','টাকা','বিকাশ','মীম','বিয়ে','বাবা','A—সব','B—চুপ','কমেন্টে')
    rows=[[]];width=[0]
    for w in words:
        col=(255,222,72,255) if any(k in w for k in key) else (255,255,255,255)
        p=bn(w,49,col);gap=13 if rows[-1] else 0
        if rows[-1] and width[-1]+gap+p.width>950:rows.append([]);width.append(0);gap=0
        rows[-1].append((p,col));width[-1]+=gap+p.width
    hs=[max(p.height for p,_ in row) for row in rows];out=Image.new('RGBA',(W,sum(hs)+18*(len(rows)-1)+30));y=15
    for row,h in zip(rows,hs):
        w=sum(p.width for p,_ in row)+13*(len(row)-1);x=(W-w)//2
        for p,col in row:
            a=p.getchannel('A').filter(ImageFilter.MaxFilter(3));o=a.filter(ImageFilter.MaxFilter(11));b=Image.new('RGBA',p.size,(0,0,0,255));b.putalpha(o)
            ink=Image.new('RGBA',p.size,col);ink.putalpha(a);out.alpha_composite(b,(x,y));out.alpha_composite(ink,(x,y));x+=p.width+13
        y+=h+18
    return out
CAP={c['text']:caption(c) for c in T['cues']}

def subtitles(im,t):
    for c in T['cues']:
        if c['start']<=t<c['end']:
            p=CAP[c['text']];im.alpha_composite(p,(0,H-120-p.height));break

def phone_card(im,mode='message',x=390,y=300,w=610,h=920):
    d=ImageDraw.Draw(im);d.rounded_rectangle((x-13,y-13,x+w+13,y+h+13),36,fill=(10,15,23,255));d.rounded_rectangle((x,y,x+w,y+h),24,fill=(226,228,216,255))
    d.rounded_rectangle((x,y,x+w,y+94),22,fill=(24,111,84,255));text(im,'অফিস',x+32,y+19,40,(255,255,255,255))
    if mode=='message':
        d.rounded_rectangle((x+28,y+140,x+w-40,y+330),24,fill=(248,248,236,255));text(im,'কাল কবুল বলার পরও...',x+50,y+166,37,(30,42,44,255));text(im,'আগের মতোই দেখা হবে তো?',x+50,y+229,37,(30,42,44,255))
    elif mode=='clues':
        d.rounded_rectangle((x+28,y+132,x+w-28,y+300),20,fill=(236,114,153,255));text(im,'bKash: 50,000 Tk sent',x+48,y+154,34,(255,255,255,255));text(im,'to 017XX-XXXXXX',x+48,y+209,34,(255,255,255,255))
        d.rounded_rectangle((x+28,y+334,x+w-70,y+470),22,fill=(248,248,236,255));text(im,'টাকা লাগবে না।',x+52,y+367,39,(30,42,44,255))
        text(im,'নাম সেভ: অফিস',x+38,y+520,35,(27,63,55,255))
    elif mode=='dial':
        text(im,'017XX-XXXXXX',x+66,y+172,48,(28,45,51,255));d.ellipse((x+w/2-58,y+330,x+w/2+58,y+446),fill=(48,154,89,255));d.polygon([(x+w/2-20,y+352),(x+w/2+30,y+388),(x+w/2-20,y+424)],fill=(250,250,240,255))
        text(im,'কল দেওয়া হচ্ছে...',x+90,y+500,34,(45,55,58,255))

def scene_for_t(t):
    if t<21.115:return 'bedroom'
    if t<25.35:return 'corridor'
    if t<33.45:return 'meem-room'
    if t<35.35:return 'father-room'
    if t<37.15:return 'meem-room'
    if t<46.10:return 'choice-room'
    return 'bedroom'
def tania(im,t,x=400,g=1810,s=1.35,expr='normal',gesture='rest',look=0,prop=None,tilt=0):
    if gesture in ('phone','dial'):pose=gesture
    elif gesture=='hand_mouth' or gesture=='gasp':pose='gasp'
    elif expr=='shocked':pose='shocked'
    elif expr=='sad':pose='sad'
    elif expr=='thinking':pose='thinking'
    else:pose='base'
    art_rig.draw(im,'tania',pose,x,g,900*s,t,expression=expr,eyes=eyes(t,.6),viseme=0,gesture=gesture,head_tilt=tilt,scene=scene_for_t(t),timeline=True,look=look)
def meem(im,t,x=820,g=1810,s=1.35,expr='normal',gesture='rest',look=-1,speaking=False):
    v=viseme('meem',t-35.35) if speaking else 0
    art_rig.draw(im,'meem','base',x,g,900*s,t,expression=expr,eyes=eyes(t,1.2),viseme=v,gesture=gesture,head_tilt=-2,scene=scene_for_t(t),talking=speaking,timeline=True,look=look)

def scene_message(t):
    im=bg('bedroom');shade(im,42);art_rig.sleeping(im,'husband-sleep',805,1190,500,t,'bedroom')
    phone_card(im,'message',492,330,520,730)
    tania(im,t,320,1975,1.58,'shocked','freeze',1,None,3)
    light=Image.new('RGBA',(W,H),(0,0,0,0));ld=ImageDraw.Draw(light);ld.polygon([(440,0),(1080,0),(1080,1250),(570,980)],fill=(91,160,147,30));im.alpha_composite(light)
    phone_card(im,'message',492,330,520,730)
    d=ImageDraw.Draw(im);d.rounded_rectangle((48,70,805,160),18,fill=(8,16,28,230));text(im,'রাত ২টা | স্বামীর ফোন',510,90,47,(255,238,196,255),True)
    text(im,'কাল কবুল বলার পরও',520,1120,52,(255,222,72,255),True,3)
    text(im,'আগের মতোই দেখা হবে তো?',520,1190,44,(255,255,255,255),True,3)
    return im

def scene_bedroom(t):
    im=bg('bedroom');art_rig.sleeping(im,'husband-sleep',795,1190,530,t,'bedroom');tania(im,t,385,1650,1.38,'sad' if t>5.3 else 'normal','rest',1,None,2)
    d=ImageDraw.Draw(im);d.rounded_rectangle((50,76,785,156),16,fill=(8,16,28,225));text(im,'রাত ২টা | মিরপুর | লোডশেডিং',417,92,43,(239,238,218,255),True)
    return im

def scene_clues(t):
    im=bg('bedroom');shade(im,78);phone_card(im,'clues',420,285,600,900);tania(im,t,215,1650,1.25,'shocked','freeze',1,None,2);phone_card(im,'clues',420,285,600,900)
    d=ImageDraw.Draw(im);d.rounded_rectangle((54,1320,680,1430),16,fill=(219,62,83,235));text(im,'৫০,০০০ টাকা বিকাশ',367,1341,45,(255,255,255,255),True)
    text(im,'“টাকা লাগবে না।”',390,1460,47,(255,232,117,255),True,2)
    return im

def scene_call(t):
    im=bg('bedroom');shade(im,55);phone_card(im,'dial',440,350,560,780);tania(im,t,220,1650,1.24,'thinking','dial',1,'phone',3);phone_card(im,'dial',440,350,560,780)
    return im

def scene_corridor(t):
    im=bg('corridor');open_k=smooth((t-24.25)/1.0)
    if open_k:
        d=ImageDraw.Draw(im);d.polygon([(758,360),(758+round(240*open_k),390),(758+round(240*open_k),1360),(758,1360)],fill=(4,10,16,255));d.line((758,360,758,1360),fill=(128,100,65,255),width=9)
    expr='shocked' if t>21.92 else 'thinking';gesture='freeze' if t<23.0 else 'hand_mouth'
    tania(im,t,370,1650,1.38,expr,gesture,1,None,2)
    if 21.12<=t<25.3:
        d=ImageDraw.Draw(im)
        for i in range(3):d.arc((690-i*28,620-i*28,830+i*28,760+i*28),285,340,fill=(183,224,198,170),width=5)
        d.rounded_rectangle((465,1420,1010,1525),16,fill=(8,16,28,220));text(im,'পাশের ঘর থেকে...!',737,1440,46,(255,231,164,255),True)
    return im

def scene_reveal(t):
    im=bg('meem-room')
    tania(im,t,255,1640,1.32,'shocked','hand_mouth' if t<28.0 else 'drop',1,None,3)
    meem(im,t,840,1640,1.38,'shocked' if t<31 else 'sad','freeze' if t<28.5 else 'drop',-1)
    if 28.0<=t<33.34:
        d=ImageDraw.Draw(im);d.rounded_rectangle((45,90,1035,205),18,fill=(105,26,43,230));text(im,'নিজের ছোট বোন মীম! কালই ওর বিয়ে!',540,116,48,(255,244,212,255),True)
    return im

def scene_father(t):
    im=bg('father-room');art_rig.sleeping(im,'father-sleep',810,1180,550,t,'father-room');tania(im,t,370,1650,1.34,'sad','heart',1,None,4)
    return im

def scene_meem(t):
    # The single slow push-in moves character and set together, so there is no cutout sliding.
    k=smooth((t-35.35)/1.67);im=bg('meem-room')
    meem(im,t,650,1930,1.58,'sad','plead',0,True)
    if k:
        z=1.0+0.035*k;cw=round(W/z);ch=round(H/z);x=(W-cw)//2;y=(H-ch)//2
        im=im.crop((x,y,x+cw,y+ch)).resize((W,H),Image.Resampling.BILINEAR)
    d=ImageDraw.Draw(im);d.rounded_rectangle((85,110,995,230),18,fill=(105,26,43,230));text(im,'আপা, বাবা মরে যাবে!',540,140,57,(255,244,212,255),True)
    return im

def choice_cards(im,t,end=False):
    d=ImageDraw.Draw(im)
    ak=1 if 38.70<=t<42.0 else .72;bk=1 if 42.0<=t<45.96 else .72
    for box,col,k in (((55,300,500,750),(193,49,62),ak),((580,300,1025,750),(42,91,164),bk)):
        fill=tuple(round(c*k) for c in col)+(235,);d.rounded_rectangle(box,28,fill=fill,outline=(245,241,222,255),width=5)
    text(im,'A',277,335,108,(255,255,255,255),True)
    text(im,'সব ফাঁস করো',277,485,45,(255,255,255,255),True)
    text(im,'বাবার ঝুঁকি',277,565,35,(255,227,170,255),True)
    text(im,'B',802,335,108,(255,255,255,255),True)
    text(im,'চুপ থাকো',802,485,45,(255,255,255,255),True)
    text(im,'ছেলেটার জীবন নষ্ট',802,565,33,(210,230,255,255),True)
    d.rounded_rectangle((115,140,965,240),18,fill=(15,25,38,235));text(im,'তুমি হলে কী করতে?',540,160,58,(255,238,170,255),True)

def scene_choice(t):
    im=bg('choice-room');tania(im,t,540,1910,1.12,'sad','drop',0,None,0);choice_cards(im,t)
    return im

def scene_loop(t):
    # Replay the opening setup, then hard-cut on the final frame to frame one.
    # The cut happens after the loop narration ends, with no frozen hold.
    if t>=47.8:
        local=t-47.8
        return scene_message(local)
    im=scene_message(t)
    d=ImageDraw.Draw(im);d.rounded_rectangle((65,1510,1015,1630),18,fill=(18,28,43,235));text(im,'কমেন্টে লেখো: A না B?',540,1540,54,(255,236,132,255),True)
    return im

def end_card(im,t):
    d=ImageDraw.Draw(im);d.rectangle((0,0,W,H),fill=(15,25,38,255));d.rounded_rectangle((70,180,1010,1640),36,fill=(28,43,59,255),outline=(225,211,161,255),width=5)
    text(im,'তুমি হলে কী করতে?',540,270,64,(255,236,145,255),True)
    text(im,'বাবার জীবন, নাকি নিরপরাধ ছেলের জীবন?',540,385,39,(238,238,221,255),True)
    text(im,'A — সব ফাঁস করো',540,610,54,(239,107,116,255),True)
    text(im,'B — চুপ থাকো',540,760,54,(126,178,240,255),True)
    text(im,'কমেন্টে A বা B লেখো',540,1030,52,(255,255,255,255),True)
    text(im,'তোমার C কী?',540,1160,43,(255,223,112,255),True)
    return im

def frame(t,alternate=False):
    # Exact frame-one return: picture and subtitles, with no added black/gap frame.
    if t >= 49.94 and not alternate:
        t = 0.0
    if t<3.0:im=scene_message(t)
    elif t<9.65:im=scene_bedroom(t)
    elif t<17.55:im=scene_clues(t)
    elif t<21.115:im=scene_call(t)
    elif t<25.35:im=scene_corridor(t)
    elif t<33.45:im=scene_reveal(t)
    elif t<35.35:im=scene_father(t)
    elif t<37.15:im=scene_meem(t)
    elif t<46.10:im=scene_choice(t)
    else:im=scene_loop(t)
    if alternate and t>=48.0:im=end_card(im,t)
    subtitles(im,t)
    return im.convert('RGB')

def render_file(seconds,name,test=False,alternate=False,audio_path=None,start=0.0):
    out=ROOT/name;cmd=[FF,'-y','-v','warning','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-']
    if audio_path:cmd+=['-i',str(audio_path)]
    cmd+=['-t',str(seconds),'-c:v','libx264','-preset','medium','-crf','22','-g','48','-keyint_min','48','-sc_threshold','0','-pix_fmt','yuv420p']
    if audio_path:cmd+=['-c:a','aac','-b:a','192k','-ar','48000']
    cmd+=['-movflags','+faststart',str(out)]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(round(seconds*FPS)):
        t=start+i/FPS
        im=frame(t,alternate) if not test else test_frame(t)
        proc.stdin.write(im.tobytes())
        if i%(FPS*2)==0:print(name,'rendered',i/FPS,'/',seconds,flush=True)
    proc.stdin.close();code=proc.wait()
    if code:raise RuntimeError(code)
    print('Finished',out,flush=True)

def test_frame(t):
    im=bg('meem-room');expr='normal' if t<2 else ('shocked' if t<4 else 'sad');gesture='rest' if t<3 else ('freeze' if t<4 else 'plead');speaking=4.8<=t<6.5
    v=viseme('meem',t-4.8) if speaking else 0
    art_rig.draw(im,'meem','base',620,1930,1395,t,expression=expr,eyes=eyes(t,1.2),viseme=v,gesture=gesture,head_tilt=-2,scene='meem-room',talking=speaking,test=True)
    if speaking:
        c={'start':0,'end':0,'text':'আপা, বাবা মরে যাবে!'};p=CAP[c['text']];im.alpha_composite(p,(0,H-120-p.height))
    return im.convert('RGB')

def make_test_audio():
    n=8*48000;a=np.zeros(n,dtype='float32');src=V['meem'];j=round(4.8*48000);a[j:j+len(src)]+=src*.9
    with wave.open(str(P/'test.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(48000);w.writeframes((a*32767).astype('<i2').tobytes())

def make_thumbnail():
    frame(0).save(P/'thumbnail.png')
    im=Image.new('RGBA',(W,H),(15,25,38,255));end_card(im,49);subtitles(im,48);im.convert('RGB').save(P/'end-card.png')

if __name__=='__main__':
    if len(sys.argv)>1 and sys.argv[1]=='test':
        make_test_audio();render_file(8,'tania-2am-choice-acting-test.mp4',test=True,audio_path=P/'test.wav')
    elif len(sys.argv)>1 and sys.argv[1]=='assets':make_thumbnail()
    else:render_file(D,'tania-2am-choice-1080x1920.mp4',audio_path=P/'mix.wav')
