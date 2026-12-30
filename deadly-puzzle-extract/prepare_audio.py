#!/usr/bin/env python3
"""Decode replacement narration groups and measure short-window audio envelopes."""
import subprocess,json,os
from pathlib import Path
import numpy as np,imageio_ffmpeg
P=Path(__file__).resolve().parent;(P/'work').mkdir(exist_ok=True);sr=24000;rate=50;ff=imageio_ffmpeg.get_ffmpeg_exe();meta=[]
for i in range(1,10):
    source=(P/f'arif-voice/{i:02}.mp3') if os.environ.get('ARIF_VOICE') and i in (3,4,7) else (P/f'audio/{i:02}.mp3')
    raw=subprocess.run([ff,'-v','error','-i',str(source),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout
    a=np.frombuffer(raw,dtype='<f4');np.save(P/f'work/audio-{i:02}.npy',a)
    n=len(a)//(sr//rate);env=np.sqrt((a[:n*(sr//rate)].reshape(n,-1)**2).mean(axis=1));meta.append({'duration':len(a)/sr,'env':env.tolist()})
(P/'work/audio-meta.json').write_text(json.dumps(meta))
