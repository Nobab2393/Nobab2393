"""Full DEO-style Deadly Puzzle renderer following the approved Arif acting test.
Run: .venv-deo/bin/python deadly-puzzle/story_rebuild.py
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, math, re, subprocess, sys
from pathlib import Path
import imageio_ffmpeg
sys.path.insert(0,str(Path(__file__).parent))
import film_template as ft
D=Path(__file__).parent; B=D/'build'; B.mkdir(exist_ok=True)
W,H,FPS,DUR=1080,1920,24,45.0; FF=imageio_ffmpeg.get_ffmpeg_exe()

# Scene plates match the story's five narration beats; transitions are clean cuts.
plate_names=['bg-steel-room.png','bg-puzzle-console.png','bg-puzzle-console.png','bg-floor-clue.png','new-puzzle-room.png']
plates=[Image.open(D/n).convert('RGBA').resize((W,H),Image.Resampling.LANCZOS) for n in plate_names]

# Flood-remove only connected near-white backdrop pixels so eyes/teeth remain opaque.
def extract(name, crop=None):
    im=Image.open(D/name).convert('RGBA')
    if crop: im=im.crop(crop)
    px=im.load();w,h=im.size
    from collections import deque
    seen=bytearray(w*h);q=deque()
    def is_bg(x,y):
        r,g,b,a=px[x,y]
        return r>185 and g>180 and b>170 and max(r,g,b)-min(r,g,b)<42
    for x in range(w):
        for y in (0,h-1):
            if is_bg(x,y):q.append((x,y));seen[y*w+x]=1
    for y in range(h):
        for x in (0,w-1):
            if is_bg(x,y) and not seen[y*w+x]:q.append((x,y));seen[y*w+x]=1
    while q:
        x,y=q.popleft();r,g,b,a=px[x,y];px[x,y]=(r,g,b,0)
        for nx,ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
            if 0<=nx<w and 0<=ny<h and not seen[ny*w+nx] and is_bg(nx,ny):seen[ny*w+nx]=1;q.append((nx,ny))
    box=im.getchannel('A').getbbox(); im=im.crop(box)
    # The source portraits are waist-cropped; shape their lower alpha edge into a cel-cutout silhouette instead of a hard rectangular crop.
    w,h=im.size; mask=Image.new('L',(w,h),0);md=ImageDraw.Draw(mask)
    pts=[]
    for x in range(w+1):
        q=abs((x-w/2)/(w/2)); y=int(h-36*q*q)
        pts.append((x,y))
    md.polygon([(0,0),(w,0)]+list(reversed(pts)),fill=255)
    im.putalpha(Image.fromarray(np.minimum(np.asarray(im.getchannel('A')),np.asarray(mask)).astype('uint8')))
    return im

pose_files={'normal':'arif-normal.png','blink':'arif-blink.png','shocked':'arif-shocked.png','thinking':'arif-thinking.png','reach':'arif-reach.png','open':'arif-mouth-open.png','round':'arif-mouth-round.png','happy':'arif-happy.png','sad':'arif-sad.png'}
poses={k:extract(v,(0,0,843,1040) if k=='reach' else None) for k,v in pose_files.items()}
# Mouth-open/round source art includes angry brows; transplant only the viseme onto neutral Arif so speech does not falsely look angry.
def viseme_pose(source_name,ellipse):
    base=Image.open(D/'arif-normal.png').convert('RGBA');src=Image.open(D/source_name).convert('RGBA')
    x0,y0,x1,y1=ellipse;patch=src.crop((x0,y0,x1,y1));mask=Image.new('L',patch.size,0);md=ImageDraw.Draw(mask)
    md.ellipse((1,1,patch.width-2,patch.height-2),fill=255)
    base.paste(patch,(x0,y0),mask)
    temp=B/f'_viseme-{source_name}';base.save(temp)
    result=extract(temp);temp.unlink(missing_ok=True);return result
poses['open']=viseme_pose('arif-mouth-open.png',(360,535,470,615))
poses['round']=viseme_pose('arif-mouth-round.png',(360,535,470,615))
CHAR_H=980
poses={k:im.resize((round(im.width*CHAR_H/im.height),CHAR_H),Image.Resampling.LANCZOS) for k,im in poses.items()}

# Read narration text, group it into caption phrase beats, and map each spoken word to a broad mouth pose.
phrases=[
 ['এই বন্ধ ঘরে ঢোকার পর গত একশো বছরে','একজনও জীবিত বেরোয়নি!','সময় মাত্র ষাট সেকেন্ড!'],
 ['চারদিকে ইস্পাতের দেয়াল।','মাঝখানে কাঁচের বাক্স।','ভুল বোতাম চাপলেই ছাই—','ঠিকটি খুলবে মুক্তির দরজা!'],
 ['মুখ নেই, তবু সত্য বলে;','ভাঙলে দ্বিগুণ হয়—সে কে?','ঘরে ছড়াচ্ছে বিষাক্ত গ্যাস!','লাল আগুন, নীল পানি—','কালোয় ভাঙা আয়না।'],
 ['আরিফ নীল বোতামে হাত বাড়াতেই','মেঝেতে চোখ পড়ল—','ধাঁধার উত্তরটাই মিথ্যা!'],
 ['উত্তর জানতে কমেন্টে লিখুন—পার্ট টু!','আপনার ধারণা কী—লাল, নীল, নাকি কালো?','পরের পর্ব শিগগিরই আসছে—','চ্যানেলটি সাবস্ক্রাইব করুন!']]
# Words proportional to syllabic/letter count; broad open/rounded/closed source drawings are the available visemes.
def words_for_scene(i):
    out=[]
    for ph in phrases[i]:
        for w in ph.split():
            clean=re.sub(r'[—–,;.!?ঃ]', '', w)
            if clean:out.append((w, max(1,len(clean))))
    return out
word_map=[words_for_scene(i) for i in range(5)]

def word_pose(t,scene):
    a,b=ft.SCENES[scene];local=max(0,t-a);duration=b-a
    words=word_map[scene];total=sum(w for _,w in words);cur=0
    for word,weight in words:
        start=duration*cur/total;end=duration*(cur+weight)/total;cur+=weight
        if start<=local<end:
            # Interior vowels suggest broad round/open shapes. Closing consonants/punctuation rest shut.
            if any(v in word for v in 'উঊঋওঔূৃৌ'):return 'round'
            if any(v in word for v in 'আঅািীএৈ'):return 'open'
            return 'normal'
    return 'normal'

def expression(t,scene):
    a,b=ft.SCENES[scene];u=t-a
    if scene==0:
        if u<1.7:return 'shocked'
        return 'normal' if u<3.2 else 'thinking'
    if scene==1:
        if u<2.5:return 'thinking'
        if u<7.6:return 'reach'
        return 'normal'
    if scene==2:
        if u<3.0:return 'thinking'
        if u>8.2:return 'shocked'
        return 'normal'
    if scene==4:
        if u<2.0:return 'thinking'
        return 'happy'
    return 'normal'

def character(im,t,scene):
    if scene==3:return im
    a,b=ft.SCENES[scene];u=t-a
    # Gesture pose has priority on its matching beat; otherwise the mouth/face follows narration.
    gest=(scene==1 and 2.5<=u<7.6)
    pose='reach' if gest else expression(t,scene)
    # Mouth cue only while VO is active, retaining emotional reaction poses at reveal points.
    if not gest and not (scene==0 and u<1.7) and not (scene==2 and u>8.2):
        # silence/rest moments close the mouth; cadence is anchored to supplied clip time.
        seg=ft.VO_SEGMENTS[scene][1]
        j=int(u*ft.SR)
        if 0<=j<len(seg):
            win=seg[max(0,j-int(.025*ft.SR)):min(len(seg),j+int(.025*ft.SR))]
            rms=float(np.sqrt(np.mean(win*win)+1e-9)) if len(win) else 0
            if rms<.012: pose='normal'
            else: pose=word_pose(t,scene)
    # Natural eyelid closures at 2.4–3.5s intervals, with beat blinks on reveal.
    phase=(t+0.4)%3.05
    if phase<.12 and pose not in ('shocked','reach'):pose='blink'
    if scene==2 and 8.05<u<8.18:pose='blink'
    sprite=poses[pose]
    # Tiny breathing under the still art, no camera travel; poses themselves supply gesture/expression changes.
    breath=math.sin(2*math.pi*t/3.4)
    scale=1.0+0.002*breath
    if abs(scale-1)>0.0001:sprite=sprite.resize((int(sprite.width*scale),int(sprite.height*scale)),Image.Resampling.LANCZOS)
    x=74+(W-sprite.width)//2-115
    y=470+int(2*breath)
    # On the floor clue scene we use the authored floor-level hand/marking image instead of an ill-fitting standing sprite.
    im.alpha_composite(sprite,(x,y))
    return im

# Burned-in Bangla captions with word highlights, weighted by utterance text across each matching VO beat.
ASS=D/'master-remake.ass'
def ts(sec):
    cs=int((sec-int(sec))*100);s=int(sec);return f'0:{s//60:02d}:{s%60:02d}.{cs:02d}'
def make_ass():
    gold='&H005CCBFF&';white='&H00FFFFFF&';events=[]
    for i,(a,b) in enumerate(ft.SCENES):
        ps=phrases[i];weights=[sum(len(re.sub(r'\s','',x)) for x in ph) for ph in ps];tot=sum(weights);at=a+.08
        for j,(ph,w) in enumerate(zip(ps,weights)):
            end=a+(b-a)*sum(weights[:j+1])/tot-.04
            text=ph
            highlight=ft.STORY['captions'][i][1]
            if highlight and highlight in text:text=text.replace(highlight,'{\\c'+gold+'}'+highlight+'{\\c'+white+'}',1)
            # Keep each subtitle to two well-centered lines; wrap at word boundaries.
            ws=text.split()
            plain=re.sub(r'\{.*?\}','',text)
            if len(ws)>1 and len(plain)>25:
                # Balanced two-line subtitles avoid dangling one-word second lines; short clauses stay on one line.
                splits=[]
                for k in range(1,len(ws)):
                    left=' '.join(ws[:k]);right=' '.join(ws[k:])
                    splits.append((max(len(left),len(right)),abs(len(left)-len(right)),left,right))
                _,_,left,right=min(splits)
                lines=[left,right]
            else:lines=[text]
            body=r'\N'.join(lines)
            events.append(f'Dialogue: 2,{ts(at)},{ts(end)},Sub,,0,0,0,,{{\\pos(540,1770)\\fad(90,110)}}{body}')
            at=end+.04
    head=['[Script Info]','Title: Deadly Puzzle - Bengali Master Remake','ScriptType: v4.00+','PlayResX: 1080','PlayResY: 1920','WrapStyle: 2','[V4+ Styles]','Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding','Style: Sub,Hind Siliguri,50,&H00FFFFFF,&H0000FFFF,&H00040A10,&H00000000,-1,0,0,0,100,100,0,0,1,5,2,2,60,60,100,1','[Events]','Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
    ASS.write_text('\n'.join(head+events)+'\n',encoding='utf-8')
make_ass()

def draw_hud(im,t,scene):
    d=ImageDraw.Draw(im,'RGBA');small=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),30);mono=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',48)
    # English technical HUD remains legible and distinct from Bangla dialogue.
    d.rounded_rectangle((62,148,262,212),radius=15,fill=(190,35,48,240),outline=(8,12,18,255),width=4)
    d.text((88,160),'PART 1',font=small,fill=(255,250,245,255),stroke_width=1,stroke_fill=(0,0,0,255))
    remain=max(0,60-int(t*60/43))
    d.rounded_rectangle((760,145,1030,278),radius=18,fill=(4,11,18,235),outline=(124,230,255,255),width=5)
    d.text((786,159),'TIME LEFT',font=small,fill=(190,224,232,255))
    d.text((786,198),f'00:{remain:02d}',font=mono,fill=(255,205,91,255) if remain>8 else (255,78,84,255),stroke_width=1,stroke_fill=(0,0,0,255))
    return im

def raw_frame(t):
    scene=next((i for i,(a,b) in enumerate(ft.SCENES) if a<=t<b),4)
    im=plates[scene].copy();a,b=ft.SCENES[scene];u=t-a
    # Distinct in-world effects, tied to voiced beats, not decorative noise.
    if scene==0:
        glow=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(glow)
        pulse=int(18+16*(.5+.5*math.sin(t*5)));d.rectangle((0,0,W,70),fill=(218,27,42,pulse));im=Image.alpha_composite(im,glow)
    elif scene==1:
        g=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(g);pulse=int(26+16*(.5+.5*math.sin(u*4)))
        d.ellipse((255,1260,395,1400),fill=(30,133,255,pulse));im=Image.alpha_composite(im,g.filter(ImageFilter.GaussianBlur(34)))
    elif scene==2:
        # rising poison haze during the riddle countdown
        haze=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(haze)
        for j in range(8):
            x=(j*173+int(u*19))%(W+120)-60;y=1460-int((u*37+j*139)%650);r=28+(j%3)*10
            d.ellipse((x-r,y-r*.28,x+r,y+r*.28),fill=(80,220,177,19))
        im=Image.alpha_composite(im,haze.filter(ImageFilter.GaussianBlur(21)))
    elif scene==3:
        pulse=int(12+14*(.5+.5*math.sin(u*2.6)));light=Image.new('RGBA',(W,H),(0,0,0,0));ImageDraw.Draw(light).ellipse((120,880,910,1680),fill=(252,181,93,pulse));im=Image.alpha_composite(im,light.filter(ImageFilter.GaussianBlur(75)))
    elif scene==4:
        g=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(g)
        for x,col in ((275,(255,70,56)),(540,(80,166,255)),(810,(220,230,238))):
            a2=int(24+18*(.5+.5*math.sin(u*3+x)));d.ellipse((x-62,1330,x+62,1450),fill=col+(a2,))
        im=Image.alpha_composite(im,g.filter(ImageFilter.GaussianBlur(28)))
    if scene!=3:im=character(im,t,scene)
    # Restore the foreground floor/console over the waist-cropped source portrait so no rectangular crop edge is exposed.
    cutline={0:1410,1:1280,2:1280,4:1400}.get(scene)
    if cutline:
        foreground=plates[scene].crop((0,cutline,W,H));im.alpha_composite(foreground,(0,cutline))
    im=draw_hud(im,t,scene)
    if t<1.6 or 42.8<t<45:
        d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((280,112,755,210),radius=18,fill=(2,10,18,230),outline=(255,205,108,240),width=3)
        d.text((517,161),'দ্য ডেডলি পাজল · পার্ট ১',font=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),42),fill=(255,245,218,255),anchor='mm',stroke_width=2,stroke_fill=(0,0,0,255))
    return im.convert('RGB')

# Load the supplied narration/mix timeline. It also creates the loop music and SFX bed.
def run_render():
    ft.qa()
    audio,_=ft.build_audio()
    silent=B/'_master-remake-silent.mp4';out=B/'puzzle-story-deo.mp4'
    p=subprocess.Popen([FF,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',str(silent)],stdin=subprocess.PIPE)
    for i in range(round(DUR*FPS)):
        t=i/FPS
        # Final 2.1 sec return to the opening shot for the requested seamless loop.
        f=raw_frame(t)
        if t>42.9:
            q=min(1,(t-42.9)/(DUR-42.9));f=Image.blend(f,raw_frame(0),q)
        if t>=DUR-1/FPS-1e-7:f=raw_frame(0)
        p.stdin.write(f.tobytes())
        if i%120==0:print(f'frames {i}/1080',flush=True)
    p.stdin.close();rc=p.wait()
    if rc:raise RuntimeError(f'video encode failed {rc}')
    subprocess.run([FF,'-y','-loglevel','error','-i',str(silent),'-i',str(audio),'-vf',f'subtitles={ASS}:fontsdir={D/"font"}','-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar',str(ft.SR),'-ac','1','-t','45','-movflags','+faststart',str(out)],check=True)
    subprocess.run([FF,'-v','error','-i',str(out),'-f','null','-'],check=True)
    print('Render + full decode passed:',out)
    # Updated story-specific thumbnail with approved character source.
    thumb=plates[1].copy();thumb=character(thumb,20,2);d=ImageDraw.Draw(thumb,'RGBA');d.rectangle((0,1400,W,H),fill=(2,5,10,220));f=ImageFont.truetype(str(D/'font'/'HindSiliguri-Regular.ttf'),74)
    d.text((540,1515),'তিনটি বোতাম—',font=f,fill=(255,255,255,255),anchor='mm',stroke_width=5,stroke_fill=(0,0,0,255));d.text((540,1625),'একটি ভুল!',font=f,fill=(255,205,93,255),anchor='mm',stroke_width=5,stroke_fill=(0,0,0,255));thumb.convert('RGB').save(D/'deadly-puzzle-thumb.png')
if __name__=='__main__':run_render()
