"""Classic dressed-stickman movement test; source audio remains the earlier approved edit."""
from pathlib import Path
import sys,math,subprocess
from PIL import Image,ImageDraw
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'));sys.path.insert(0,str(ROOT/'mrito-baba-v2'));sys.path.insert(0,str(P))
from hires import Surface,Draw
from typography import text,caption
from rig import figure
from audio import load
FPS=24;D=9.5
BG={n:Image.open(ROOT/'mrito-baba-v2'/(n+'.png')).convert('RGB').resize((1148,2042),Image.Resampling.LANCZOS) for n in ('room','river')}

def put(sf,s,cx,y,size=30,maxw=460,col=(237,250,247,255)):
    a=text(s,size,col,maxw);sf.alpha_composite(a,(cx-a.width/2,y))

def ease(v):
    v=max(0,min(1,v));return v*v*(3-2*v)

def frame(t,cues):
    name='room' if t<6.5 else 'river';base=BG[name];x=int(34+5*math.sin(t*.4));y=int(52+7*math.sin(t*.2));im=base.crop((x,y,x+1080,y+1920)).convert('RGBA');sf=Surface(im);d=Draw(sf)
    if t<3.5:
        d.rounded_rectangle((22,35,518,111),radius=10,fill=(4,15,19,241),outline=(109,206,196,255),width=2);put(sf,'মৃত বাবা ফোন করলে?',270,53,38)
        d.rounded_rectangle((301,155,496,303),radius=17,fill=(5,12,16,255),outline=(102,188,180,255),width=3);d.rounded_rectangle((312,174,485,274),radius=8,fill=(20,56,59,255),outline=(88,177,168,255),width=1);put(sf,'আব্বু কলিং…',398,207,21,165,(198,255,242,255))
        d.ellipse((391,284,405,297),fill=(86,175,158,255))
        # The title frame is still; then he cautiously walks, flinches and lifts the phone.
        u=max(0,t-.48);s=1.60;speed=18;xx=130+u*speed*s;ear=ease((t-.75)/1.5);lean=-2*math.sin(t*3)+3*ear
        figure(im,xx*2,365*2,s*2,'Rafi',phase=t*3,emotion='fear',phone=True,ear=ear,walk_time=u if t>=.48 else None,walk_speed=speed,lean=lean)
        if 1.8<t<1.90:im.alpha_composite(Image.new('RGBA',im.size,(190,232,229,35)))
    elif t<6.5:
        # Change angle: a free hand extends toward the latch, hesitates, then recoils.
        rise=ease((t-3.8)/.8);recoil=ease((t-5.35)/.70);reach=rise*(1-recoil);lean=6*reach-4*recoil
        figure(im,340*2,350*2,1.75*2,'Rafi',phase=t*3,emotion='fear',phone='left',reach=reach,lean=lean,tears=t>5.7)
        # Visible ambient darkness: no overlay after this, to keep the gesture readable.
    else:
        v=t-6.5;d.rounded_rectangle((20,38,183,83),radius=7,fill=(3,12,17,235),outline=(112,175,167,255),width=2);put(sf,'৩ বছর আগে',101,48,22,150)
        father=Image.new('RGBA',(700,700));figure(father,350,110,1.9,'Father',phase=v*6,emotion='fear',raise_arm=.35+.5*math.sin(v*3)**2,lean=6*math.sin(v*3))
        father=father.rotate(-min(85,v*36),resample=Image.Resampling.BICUBIC);im.alpha_composite(father,(210+round(v*12),round(570+v*45)))
        rain=Image.new('RGBA',im.size);rd=Draw(Surface(rain))
        for j in range(60):
            xx=(j*77+int(t*110))%550;yy=(j*133+int(t*260))%970;rd.line((xx,yy,xx-5,yy+15),fill=(145,185,180,85),width=1)
        im.alpha_composite(rain)
    for start,end,s in cues:
        if start<=t<end:caption(Surface(im),s,y=842,color=(117,207,196,255),size=30);break
    return im.convert('RGB')

def main():
    _,cues=load();ff=imageio_ffmpeg.get_ffmpeg_exe();out=ROOT/'mrito-baba-classic-motion-test-1080x1920.mp4';audio=ROOT/'mrito-baba-v2-1080x1920.mp4'
    cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r',str(FPS),'-i','-','-i',str(audio),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',str(D),'-movflags','+faststart',str(out)]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(round(D*FPS)):
        p.stdin.write(frame(i/FPS,cues).tobytes())
        if i%48==0:print('Preview',i/FPS,flush=True)
    p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
