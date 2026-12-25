from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000
spans={'hook':(.45,4.95),'pain':(5.2,10.85),'plan':(11.1,18.9),'board':(19.1,23.9),'cta':(24.1,29.9)};data=[]
for name,(a,b) in spans.items():
 f=P/'audio'/f'{name}.mp3';x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');rate=max(1.25,len(x)/sr/(b-a-.15));r=rate;filters=[]
 while r>2:filters.append('atempo=2');r/=2
 filters.append(f'atempo={r:.8f}');x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-af',','.join(filters),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}.npy',x);data.append({'id':name,'start':a,'end':b,'rate':rate,'duration':len(x)/sr});print(name,round(rate,2),round(len(x)/sr,2))
(P/'work/voices.json').write_text(json.dumps(data,indent=2))
