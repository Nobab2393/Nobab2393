import subprocess,json
from pathlib import Path
import numpy as np,imageio_ffmpeg
p=Path(__file__).resolve().parent; ff=imageio_ffmpeg.get_ffmpeg_exe();result=[];sr=24000
for i in range(1,9):
 a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(p/f'audio/{i:02}.mp3'),'-ar',str(sr),'-ac','1','-f','f32le','-'],check=True,capture_output=True).stdout,'<f4');np.save(p/f'work/audio-{i:02}.npy',a);n=len(a)//480;env=np.sqrt((a[:n*480].reshape(n,480)**2).mean(axis=1));result.append({'duration':len(a)/sr,'env':env.tolist()})
(p/'work/meta.json').write_text(json.dumps(result))
