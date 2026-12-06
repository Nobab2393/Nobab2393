"""Censored Facebook/YouTube edit of the polished episode.

Profanity is replaced in the audio mix, not covered by a second track: no raw
speech is left underneath the beeps. Masked captions are rendered afresh.
"""
from pathlib import Path
import subprocess,sys,wave
import numpy as np
import imageio_ffmpeg

P=Path(__file__).resolve().parent; ROOT=P.parent
sys.path.insert(0,str(ROOT/'bal-somaj-part1-polished'))
import render as r
SR=r.SR; FF=imageio_ffmpeg.get_ffmpeg_exe()
def sample(t):return round(t*SR)
def read_clip(name):
 with wave.open(str(P/name),'rb') as w:
  assert w.getframerate()==SR and w.getnchannels()==1 and w.getsampwidth()==2
  return np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
def trimmed(name,start,end,tempo=1):
 # Small amounts of leading/trailing low-level audio are retained.
 cmd=[FF,'-v','error','-ss',str(start),'-t',str(end-start),'-i',str(P/name),'-af',f'atempo={tempo}', '-ar',str(SR),'-ac','1','-f','s16le','pipe:1']
 data=subprocess.run(cmd,stdout=subprocess.PIPE,check=True).stdout
 return np.frombuffer(data,dtype='<i2').astype('float32')/32768
def put(track,time,clip,origin=0):
 at=sample(time-origin);assert at>=0 and at+len(clip)<=len(track);track[at:at+len(clip)]=clip

# Rebuild the short group-name phrase so that its potentially profane first
# word is never present in this version, even beneath the tone.
intro=r.VO['intro'].copy();origin=r.START['intro']
intro[sample(20.10-origin):sample(23.20-origin)]=0
prefix=trimmed('clean-group-prefix.wav',.23,1.68,1.3)
suffix=trimmed('clean-group-suffix.wav',.27,2.24,1.3)
prefix_start=20.15;prefix_end=prefix_start+len(prefix)/SR
name_beep_start=prefix_end+.04;name_beep_end=name_beep_start+.30
suffix_start=name_beep_end+.03
assert suffix_start+len(suffix)/SR<23.20,(prefix_end,suffix_start,len(suffix)/SR)
put(intro,prefix_start,prefix,origin);put(intro,suffix_start,suffix,origin)
r.VO['intro']=intro

# Retain the same voice but replace the entire Roni insult line with a clean
# performance and a separate tone in its final slot.
roni=np.zeros_like(r.VO['roni2']);clip=read_clip('clean-roni.wav');roni[:len(clip)]=clip;r.VO['roni2']=roni
# Replace the complete school-video "বাল গেছে" phrase with a tone plus a
# separately synthesized clean "গেছে"; this avoids guessing an internal cut.
sakib=r.VO['sakib'].copy();origin=r.START['sakib']
sakib[sample(97.68-origin):sample(98.763-origin)]=0
put(sakib,98.04,trimmed('clean-sakib.wav',.26,.83),origin);r.VO['sakib']=sakib

# Burn in masked captions, including the title used as the group name.
replacements={
 'মাদারচোদ...':'বিপ...',
 'ফেসবুক গ্রুপের নাম বাল সমাজ ২০০৯।':'ফেসবুক গ্রুপের নাম বিপ সমাজ ২০০৯।',
 'গান্ডু, লাল সুতা তো আমি ওটাতে বেঁধেছিলাম যেটাতে রোস্ট!':'বিপ, লাল সুতা তো আমি ওটাতে বেঁধেছিলাম যেটাতে রোস্ট!',
 'নান্টু? ওই চুতিয়া।':'নান্টু? ওই বিপ।',
 'স্যার তো দেখি সব মনে রেখেছেন, শালা!':'স্যার তো দেখি সব মনে রেখেছেন, বিপ!',
 'বাল গেছে!':'বিপ গেছে!',
}
r.SUB=[(a,b,replacements.get(s,s),c) for a,b,s,c in r.SUB]
BLEEPS=[(.26,1.57), (name_beep_start,name_beep_end), (38.32,39.11), (53.24,53.75), (72.10,72.47), (97.68,97.96)]

def create_mix():
 r.sound()
 with wave.open(str(r.P/'mix.wav'),'rb') as w:
  assert w.getnchannels()==1 and w.getframerate()==SR and w.getsampwidth()==2
  audio=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype('float32')/32768
 for start,end in BLEEPS:
  lo=sample(start);hi=sample(end);n=hi-lo;t=np.arange(n)/SR
  env=np.minimum(1.,np.minimum(t/.008,(n/SR-t)/.008));tone=.16*env*np.sin(2*np.pi*1000*t)
  # Hard replace the whole mixture, never overlay on the original dialogue.
  audio[lo:hi]=tone
 out=P/'mix-beep.wav'
 with wave.open(str(out),'wb') as w:
  w.setparams((1,2,SR,len(audio),'NONE','not compressed'))
  w.writeframes((np.clip(audio,-1,1)*32767).astype('<i2').tobytes())
 return out

def main():
 mix=create_mix();out=ROOT/'bal-somaj-2009-part1-beep-1080x1920.mp4'
 cmd=[FF,'-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{r.W}x{r.H}','-r',str(r.FPS),'-i','-','-i',str(mix),'-vf','scale=1080:1920:flags=lanczos','-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-movflags','+faststart','-t',str(r.D),str(out)]
 p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
 for i in range(r.D*r.FPS):
  p.stdin.write(r.frame(i/r.FPS).tobytes())
  if i%240==0:print('Rendered',i/r.FPS,flush=True)
 p.stdin.close();assert p.wait()==0;print('Finished',out,flush=True)
 print('Beep windows:',BLEEPS,flush=True)
if __name__=='__main__':main()
