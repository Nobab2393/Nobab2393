from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000
items=[('g01',0.25,6.85),('g02',7.2,18.8),('g03',19.2,30.8),('g04',31.2,42.8),('g05',43.2,54.8),('g06',55.2,65.8),('g07',66.2,74.7)];out=[]
for name,a,b in items:
 f=P/'audio'/f'{name}.mp3';x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');rate=max(1.25,len(x)/sr/(b-a-.18));r=rate;filters=[]
 while r>2:filters.append('atempo=2');r/=2
 filters.append(f'atempo={r:.9f}');y=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-af',','.join(filters),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}.npy',y);out.append(dict(id=name,start=a,end=b,rate=rate,duration=len(y)/sr));print(name,'rate',round(rate,2),'duration',round(len(y)/sr,2),'window',round(b-a,2));assert len(y)/sr <= b-a+.02
(P/'work/voices.json').write_text(json.dumps(out,indent=2))
