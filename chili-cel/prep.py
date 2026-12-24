from pathlib import Path
import subprocess,json,imageio_ffmpeg,numpy as np
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();result=[]
for i in range(1,11):
 a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(P/f'audio/{i:02}.mp3'),'-af','atempo=1.25','-ac','1','-ar','24000','-f','f32le','-'],check=True,capture_output=True).stdout,'<f4');np.save(P/f'work/audio-{i:02}.npy',a);result.append({'duration':len(a)/24000})
(P/'work/meta.json').write_text(json.dumps(result))
