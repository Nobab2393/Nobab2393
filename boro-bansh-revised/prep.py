from pathlib import Path
import json,subprocess
import numpy as np,imageio_ffmpeg
P=Path(__file__).resolve().parent;sr=24000;ff=imageio_ffmpeg.get_ffmpeg_exe();result=[]
for i in range(1,10):
 cmd=[ff,'-v','error','-i',str(P/f'audio/{i:02}.mp3')]
 cmd+=['-af','atempo=1.25','-ac','1','-ar',str(sr),'-f','f32le','-'];a=np.frombuffer(subprocess.run(cmd,check=True,capture_output=True).stdout,'<f4');np.save(P/f'work/audio-{i:02}.npy',a);n=len(a)//480;env=np.sqrt((a[:n*480].reshape(n,480)**2).mean(axis=1));result.append({'duration':len(a)/sr,'env':env.tolist()})
(P/'work/meta.json').write_text(json.dumps(result))
