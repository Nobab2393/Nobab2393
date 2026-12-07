"""Create or verify the 1920x1080 uncropped landscape version."""
from pathlib import Path
import hashlib,re,subprocess,sys
import imageio_ffmpeg
ROOT=Path(__file__).resolve().parent.parent
ff=imageio_ffmpeg.get_ffmpeg_exe()
source=ROOT/'panchash-lakh-er-fad-2160x3840.mp4'
out=ROOT/'panchash-lakh-er-fad-1920x1080.mp4'
filters='[0:v]split=2[bg][fg];[bg]scale=480:270:force_original_aspect_ratio=increase,crop=480:270,boxblur=20:3,scale=1920:1080,eq=brightness=-0.14:saturation=0.7[back];[fg]scale=608:1080[front];[back][front]overlay=(W-w)/2:0:shortest=1,format=yuv420p[out]'
if '--verify' not in sys.argv:
 subprocess.run([ff,'-y','-hide_banner','-loglevel','warning','-i',str(source),'-filter_complex',filters,'-map','[out]','-map','0:a:0','-c:v','libx264','-preset','medium','-crf','17','-threads','4','-c:a','copy','-movflags','+faststart',str(out)],check=True)
else:
 def digest(path):
  data=subprocess.run([ff,'-v','error','-i',str(path),'-vn','-ac','1','-ar','24000','-f','s16le','pipe:1'],stdout=subprocess.PIPE,check=True).stdout
  return hashlib.sha256(data).hexdigest()
 assert digest(source)==digest(out)
 print('Audio decoded identically to vertical source',flush=True)
 p=subprocess.run([ff,'-hide_banner','-i',str(out),'-map','0:v:0','-f','null','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,check=True)
 assert re.search(r'1920x1080.*24 fps',p.stderr)
 count=int(re.findall(r'frame=\s*(\d+)',p.stderr)[-1]);assert count==1536
 print('Full decode: 1,536 frames, 1920x1080, 24 fps, 64 seconds',flush=True)
