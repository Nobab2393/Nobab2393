from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000;sc=json.loads((P/'work/scenario.json').read_text());out=[]
for i,l in enumerate(sc['lines']):
 name=f'e{i:02}';f=P/'audio'/f'{name}.mp3';x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');slot=l['s1']-l['s0'];rate=max(1.25,len(x)/sr/(slot-.1));r=rate;filters=[]
 while r>2:filters.append('atempo=2');r/=2
 filters.append(f'atempo={r:.9f}');y=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-af',','.join(filters),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}.npy',y);out.append(dict(id=name,start=l['s0'],end=l['s1'],rate=rate,duration=len(y)/sr));print(name,round(rate,2),round(len(y)/sr,2),'/',round(slot,2));assert len(y)/sr<=slot+.02
(P/'work/voices.json').write_text(json.dumps(out,indent=2))
