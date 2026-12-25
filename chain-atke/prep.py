from pathlib import Path
import numpy as np, subprocess, json, imageio_ffmpeg
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000
spans={'rafi01':(.9,8.1),'rafi02':(8.4,14.4),'rafi03':(15.1,20.2),'knocker':(22.5,23.9),'rafi04':(24.4,27.4),'rafi05':(29.8,34.1),'interviewer':(41,42.8),'rafi06':(44.4,48)}; data=[]
for name,(a,b) in spans.items():
 x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(P/'audio'/f'{name}.mp3'),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');rate=max(1,len(x)/sr/(b-a-.08)); x=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(P/'audio'/f'{name}.mp3'),'-af',f'atempo={rate:.6f}','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}.npy',x);data.append({'name':name,'start':a,'rate':rate,'duration':len(x)/sr});print(name,round(rate,2),round(len(x)/sr,2))
(P/'work/voices.json').write_text(json.dumps(data,indent=2))
