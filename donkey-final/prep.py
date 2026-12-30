from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000;show=json.loads((P/'show.json').read_text());lines=show['lines'];groups=[(0,1),(2,3),(4,5),(6,8),(9,11),(12,15),(16,18)];out=[]
for i,(first,last) in enumerate(groups,1):
 name=f'g{i:02}';a=lines[first]['t0'];b=lines[last]['t0']+lines[last]['dur'];f=P/'audio'/f'{name}.mp3';x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');rate=max(1.25,len(x)/sr/(b-a-.12));r=rate;filters=[]
 while r>2:filters.append('atempo=2');r/=2
 filters.append(f'atempo={r:.8f}');x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-af',','.join(filters),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}.npy',x);out.append({'id':name,'start':a,'end':b,'rate':rate,'duration':len(x)/sr});print(name,round(rate,2),round(len(x)/sr,2),'window',round(b-a,2))
(P/'work/voices.json').write_text(json.dumps(out,indent=2))
