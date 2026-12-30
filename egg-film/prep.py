from pathlib import Path
import json, subprocess, numpy as np, imageio_ffmpeg
P=Path(__file__).resolve().parent; ff=imageio_ffmpeg.get_ffmpeg_exe(); sr=24000
ranges=[(.2,3.9),(4.95,9.4),(9.55,12.4),(12.65,14.65),(16.,16.6),(18.95,24.7),(25.5,30.6),(30.85,34.65)]
segments=[]; delta=0
for i,(a,b) in enumerate(ranges,1):
 name=f'g{i:02}'; f=P/'audio'/f'{name}.mp3'
 raw=subprocess.run([ff,'-v','error','-i',str(f),'-af','atempo=1.25','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout
 x=np.frombuffer(raw,'<f4'); np.save(P/'work'/f'{name}.npy',x)
 span=max(b-a,len(x)/sr+.12); start=a+delta; end=start+span
 segments.append(dict(id=name,a=a,b=b,start=start,end=end,duration=len(x)/sr));delta+=span-(b-a)
 print(name,round(len(x)/sr,2),round(start,2),round(end,2))
(P/'work/timing.json').write_text(json.dumps({'segments':segments,'duration':36.2+delta},indent=2))
