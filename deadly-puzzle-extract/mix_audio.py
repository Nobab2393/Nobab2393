#!/usr/bin/env python3
"""Place generated narration on the exported source timeline."""
import json,subprocess,os
from pathlib import Path
import numpy as np,imageio_ffmpeg
P=Path(__file__).resolve().parent; info=json.loads((P/'work/timeline.json').read_text());sr=24000; n=int((info['duration']+.2)*sr);out=np.zeros(n,dtype=np.float32)
for i,g in enumerate(info['groups'],1):
 a=np.load(P/f'work/audio-{i:02}.npy');start=round(g['start']*sr);end=min(n,start+len(a));out[start:end]+=a[:end-start]
out=np.clip(out,-1,1);(P/'work/narration.f32').write_bytes(out.astype('<f4').tobytes());ff=imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ff,'-y','-loglevel','error','-i',str(P/'work/video-silent.mp4'),'-f','f32le','-ar',str(sr),'-ac','1','-i',str(P/'work/narration.f32'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',str(P/os.environ.get('OUTPUT_VIDEO','deadly-puzzle-part1-1080x1920.mp4'))],check=True)
