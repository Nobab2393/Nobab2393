"""Nine-and-a-half-second look test for the fresh character designs, not the full film."""
from pathlib import Path
import sys,math,wave,subprocess
import numpy as np
from PIL import Image,ImageDraw
import imageio_ffmpeg
P=Path(__file__).resolve().parent;ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-hq-common'));sys.path.insert(0,str(P))
from hires import Surface
from typography import text,caption
from rig import actor
FPS=24;D=9.5;SR=48000
BG={n:Image.open(P/(n+'.png')).convert('RGB').resize((566,1006),Image.Resampling.LANCZOS) for n in ('room','river')}

def bengali(im,s,cx,y,size=30,maxw=460,color=(237,250,247,255)):
    spr=text(s,size,color,maxw);a=spr.image.resize((max(1,spr.image.width//2),max(1,spr.image.height//2)),Image.Resampling.LANCZOS)
    im.alpha_composite(a,(int(cx-a.width/2),int(y)))

def render(t):
    b=BG['room' if t<3.5 else 'river'];dx=round(8+3*math.sin(t*.4));dy=round(17+4*math.sin(t*.25));im=b.crop((dx,dy,dx+540,dy+960)).convert('RGBA');d=ImageDraw.Draw(im,'RGBA')
    if t<3.5:
        # Large, readable phone-screen inset; the actual phone is in Rafi's hand.
        d.rounded_rectangle((25,35,515,110),radius=11,fill=(5,15,19,239),outline=(114,204,195,255),width=2)
        bengali(im,'মৃত বাবা ফোন করলে?',270,53,38)
        d.rounded_rectangle((300,157,496,306),radius=17,fill=(5,12,16,255),outline=(95,171,167,255),width=4)
        d.rounded_rectangle((312,178,484,276),radius=8,fill=(19,52,57,255),outline=(89,177,171,255),width=1)
        bengali(im,'আব্বু কলিং…',398,210,21,165,(194,254,241,255))
        d.ellipse((391,286,405,300),fill=(76,160,150,255))
        # From a frightened thumbnail into a tremble and raised-phone action.
        ear=max(0,min(1,(t-.8)/1.8));shake=(0 if t==0 else 2*math.sin(t*24));actor(im,150+shake,370,1.58,'Rafi',phase=t*2,emotion='fear',phone=True,ear=ear)
        if 1.78<t<1.88:
            im.alpha_composite(Image.new('RGBA',im.size,(189,229,229,34)))
    else:
        v=t-3.5
        # Water/river flashback with articulated father progressively falling.
        father=Image.new('RGBA',(350,350));actor(father,175,57,.92,'Father',phase=v*3,emotion='sad')
        father=father.rotate(-min(82,v*24),resample=Image.Resampling.BICUBIC)
        im.alpha_composite(father,(105+round(v*8),round(285+v*25)))
        d=ImageDraw.Draw(im,'RGBA');d.rounded_rectangle((20,38,183,83),radius=7,fill=(3,12,17,235),outline=(112,175,167,255),width=2);bengali(im,'৩ বছর আগে',101,48,22,150)
        for j in range(4):
            x=55+j*33;d.ellipse((x-6,528,x+6,540),fill=(4,9,12,245));d.line((x,539,x,584),fill=(4,9,12,245),width=7)
        if v>2.3:d.line((25,615,205,577),fill=(157,137,82,210),width=6)
        for j in range(55):
            x=(j*77+int(t*120))%545;y=(j*131+int(t*295))%960;d.line((x,y,x-5,y+15),fill=(135,178,177,100),width=1)
    full=im.convert('RGB').resize((1080,1920),Image.Resampling.BILINEAR).convert('RGBA')
    s='যদি মৃত বাবার ফোন আসে, তুমি কি ধরবে?' if t<3.8 else ('না ধরলে মা মরবে।' if t<6.38 else 'ধরলে বাবার খুনি জানতে হবে।')
    caption(Surface(full),s,y=842,color=(113,210,203,255),size=30)
    return full.convert('RGB')

def mix():
    n=int(SR*D);rng=np.random.default_rng(802);tt=np.arange(n,dtype=np.float32)/SR
    noise=rng.normal(size=n).astype(np.float32);out=np.convolve(noise,np.ones(7,dtype=np.float32)/7,'same')*.035
    out+=.022*np.sin(2*np.pi*48*tt)+.009*np.sin(2*np.pi*72*tt)
    for b in np.arange(.3,D,1.2):
        for off,gain in ((0,1),(.19,.5)):
            i=int((b+off)*SR);z=np.arange(int(.14*SR),dtype=np.float32)/SR;end=min(n,i+len(z));z=z[:end-i];out[i:end]+=.055*gain*np.sin(2*np.pi*49*z)*np.exp(-z*22)
    for b in (.2,.9,1.6):
        i=int(b*SR);z=np.arange(int(.24*SR),dtype=np.float32)/SR;out[i:i+len(z)]+=.025*np.sin(2*np.pi*93*z)*np.sin(np.pi*z/.24)
    # The exact selected recording from the previous film, unaccelerated in this preview.
    with wave.open(str(ROOT/'dead-father-story/hook.wav'),'rb') as w:
        sr=w.getframerate();a=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float32)/32768
    a=np.interp(np.arange(round(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a).astype(np.float32);i=int(.12*SR);out[i:i+len(a)]+=.82*a
    with wave.open(str(P/'preview-mix.wav'),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.clip(out,-.95,.95)*32767).astype('<i2').tobytes())

def main():
    mix();ff=imageio_ffmpeg.get_ffmpeg_exe();out=ROOT/'mrito-baba-v2-motion-test-1080x1920.mp4'
    cmd=[ff,'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r',str(FPS),'-i','-','-i',str(P/'preview-mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',str(D),'-movflags','+faststart',str(out)]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for i in range(round(D*FPS)):
        p.stdin.write(render(i/FPS).tobytes())
        if i%48==0:print('Preview',i/FPS,flush=True)
    p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
if __name__=='__main__':main()
