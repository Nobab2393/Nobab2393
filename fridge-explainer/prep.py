from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000
ranges=[(1.5,10),(10.5,29.6),(30.6,49),(50,68.6),(69.2,82.4),(82.8,89.4),(90,106),(107,117),(117.8,127.2)];out=[]
for i,(a,b) in enumerate(ranges,1):
 name=f'g{i:02}';f=P/'audio'/f'{name}.mp3';x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');rate=max(1.25,len(x)/sr/(b-a-.16));r=rate;filters=[]
 while r>2:filters.append('atempo=2');r/=2
 filters.append(f'atempo={r:.9f}');y=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-af',','.join(filters),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}.npy',y);out.append(dict(id=name,start=a,end=b,rate=rate,duration=len(y)/sr));print(name,'rate',round(rate,2),'duration',round(len(y)/sr,2),'window',b-a)
(P/'work/voices.json').write_text(json.dumps(out,indent=2))
