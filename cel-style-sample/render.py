#!/usr/bin/env python3
"""Deterministic limited-animation mystery sample. Requires Pillow, numpy, freetype-py, uharfbuzz, imageio-ffmpeg."""
import math, os, subprocess
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import freetype, uharfbuzz as hb, imageio_ffmpeg
P=Path(__file__).resolve().parent
W,H=540,960; FPS=24; N=1080
fontfile=str(P/'fonts/NotoSansBengali.ttf')
face=freetype.Face(fontfile); fontbytes=open(fontfile,'rb').read(); hbface=hb.Face(fontbytes)
def bn(text,size,color):
    face.set_pixel_sizes(0,size); font=hb.Font(hbface); font.scale=(size*64,size*64)
    buf=hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(font,buf)
    glyphs=[]; x=0
    for info,pos in zip(buf.glyph_infos,buf.glyph_positions):
        face.load_glyph(info.codepoint,freetype.FT_LOAD_RENDER)
        b=face.glyph.bitmap
        if b.width and b.rows:
            a=Image.frombytes('L',(b.width,b.rows),bytes(b.buffer)); glyphs.append((a,int(x/64+face.glyph.bitmap_left+pos.x_offset/64),int(-face.glyph.bitmap_top-pos.y_offset/64)))
        x+=pos.x_advance
    out=Image.new('RGBA',(int(x/64)+20,size*2),(0,0,0,0))
    for a,xx,yy in glyphs:
        layer=Image.new('RGBA',a.size,color); layer.putalpha(a); out.alpha_composite(layer,(xx+5,yy+int(size*1.25)))
    return out
caps=[bn(x,32,(255,220,120,255)) for x in ['দরজা বন্ধ। সময় ফুরাচ্ছে।','চাবি, চোখ, তালা—কেন?','কেউ কি দেখছে?','ক্যামেরাটা ঢাকবে?','নাকি তাকিয়ে থাকবে?']]
bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',18)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',13)
big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',48)
def render(i):
    # Identical raw end frame; all animated elements return to start at the boundary.
    if i==N-1: i=0
    t=i/FPS; p=t/45; shift=math.sin(p*math.tau)*5
    im=Image.new('RGB',(W,H),'#101b29'); d=ImageDraw.Draw(im)
    d.rectangle((0,0,W,640),fill='#162838'); d.polygon([(0,110),(540,50),(540,665),(0,710)],fill='#1e3343')
    for x in range(-120,700,115): d.line((x+shift,120,x-90+shift,680), fill='#294353',width=3)
    d.polygon([(0,710),(540,665),(540,960),(0,960)],fill='#0b1420')
    d.polygon([(0,714),(540,668),(540,688),(0,738)],fill='#36505b')
    # Door and camera with chunky ink outlines
    d.rounded_rectangle((320,130,500,650),8,fill='#080e17',outline='#070b11',width=8)
    d.rectangle((333,145,487,630),fill='#30434a',outline='#607276',width=3)
    d.polygon([(333,145),(487,145),(487,210),(333,320)],fill='#40555b')
    d.ellipse((445,386,467,408),fill='#e4c276',outline='#080e14',width=5)
    d.line((342,185,478,185),fill='#14212a',width=4)
    d.rounded_rectangle((388,80,484,122),8,fill='#647782',outline='#080d13',width=7)
    d.ellipse((408,84,439,116),fill='#152531',outline='#080d13',width=5)
    d.ellipse((418,94,430,106),fill='#f25153'); d.line((474,85,505,71),fill='#080d13',width=7)
    # single articulated figure with blinking, breathing and a pointing arm
    breath=math.sin(t*2)*3; bob=math.sin(t*1.3)*4; arm=math.sin(t*1.5)*15
    ink='#080d16'; skin='#dca282'; shadow='#a86659'
    d.polygon([(115,445+bob),(205,445+bob),(247,620+bob),(222,764),(82,764),(65,620+bob)],fill='#355b72',outline=ink,width=8)
    d.polygon([(160,459+bob),(205,445+bob),(247,620+bob),(210,716),(157,704)],fill='#263d50')
    d.line([(89,497+bob),(51,579+bob),(88,645+bob)],fill=ink,width=30); d.line([(89,497+bob),(51,579+bob),(88,645+bob)],fill='#355b72',width=21)
    d.line([(207,495+bob),(252,550+bob),(302,510+arm)],fill=ink,width=30); d.line([(207,495+bob),(252,550+bob),(302,510+arm)],fill='#426b80',width=21)
    d.ellipse((292,498+arm,318,523+arm),fill=skin,outline=ink,width=5)
    d.rounded_rectangle((130,399+bob,178,468+bob),8,fill=shadow,outline=ink,width=6)
    d.ellipse((80,257+bob,224,430+bob),fill=skin,outline=ink,width=8)
    d.polygon([(159,267+bob),(220,300+bob),(215,384+bob),(173,419+bob),(160,398+bob)],fill=shadow)
    d.polygon([(80,335+bob),(84,294+bob),(104,267+bob),(141,250+bob),(194,258+bob),(222,290+bob),(216,318+bob),(186,300+bob),(157,316+bob),(124,301+bob)],fill='#101c28',outline=ink,width=7)
    blink=(i%91)<4
    for x in [116,175]:
        if blink: d.line((x-10,345+bob,x+10,345+bob),fill=ink,width=5)
        else:
            d.ellipse((x-12,337+bob,x+12,353+bob),fill='#f1e8d8',outline=ink,width=3); d.ellipse((x+1,339+bob,x+8,351+bob),fill=ink)
    d.line((112,328+bob,130,324+bob),fill=ink,width=5);d.line((166,324+bob,186,329+bob),fill=ink,width=5)
    d.line((142,375+bob,163,377+bob),fill=ink,width=4)
    # HUD
    d.rounded_rectangle((23,29,246,78),8,fill='#08121a',outline='#6bc7c9',width=2)
    d.text((37,42),'LOCKDOWN / 01',font=bold,fill='#a5eddf')
    d.text((28,106),'SIGNAL   REC',font=small,fill='#9ce4de');d.ellipse((141,109,150,118),fill='#f56158')
    secs=max(0,45-int(t));d.text((365,575),f'00:{secs:02}',font=big,fill='#eec873',stroke_width=2,stroke_fill='#1d2022')
    d.text((31,790),'KEY   /   EYE   /   LOCK',font=small,fill='#85bcb9')
    d.rounded_rectangle((18,818,522,916),12,fill='#080e18',outline='#47626a',width=3)
    cap=caps[min(int(t//9),4)]; im.paste(cap,((W-cap.width)//2,830),cap)
    return im
if __name__=='__main__':
    (P/'work').mkdir(exist_ok=True)
    ff=imageio_ffmpeg.get_ffmpeg_exe(); out=P/'sample-1080x1920.mp4'
    args=[ff,'-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-']
    for n in range(1,6): args+=['-i',str(P/f'audio/q{n}.mp3')]
    args+=['-f','lavfi','-i','sine=frequency=57:sample_rate=44100:duration=45']
    filters=';'.join(f'[{n}:a]adelay={delay}|{delay},volume=1[a{n}]' for n,delay in enumerate([1000,9500,18000,26500,35000],1))+';[6:a]volume=0.055,afade=t=in:st=0:d=1,afade=t=out:st=43:d=2[amb];'+''.join(f'[a{n}]' for n in range(1,6))+'[amb]amix=inputs=6:duration=longest,atrim=duration=45[a]'
    args+=['-filter_complex',filters,'-map','0:v','-map','[a]','-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t','45','-movflags','+faststart',str(out)]
    proc=subprocess.Popen(args,stdin=subprocess.PIPE,stderr=open(P/'work/render.log','w'))
    for i in range(N):
        im=render(i)
        if i==0: im.resize((1080,1920),Image.Resampling.LANCZOS).save(P/'thumbnail.png')
        proc.stdin.write(im.tobytes())
    proc.stdin.close(); rc=proc.wait(); assert rc==0,rc
    assert np.array_equal(np.asarray(render(0)),np.asarray(render(N-1)))
