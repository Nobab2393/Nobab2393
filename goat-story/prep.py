from pathlib import Path
import numpy as np, subprocess, json, imageio_ffmpeg
P=Path(__file__).resolve().parent; ff=imageio_ffmpeg.get_ffmpeg_exe();dur={}
for f in sorted((P/'audio').glob('*.mp3')):
 a=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-af','atempo=1.25','-ac','1','-ar','24000','-f','f32le','-'],check=True,capture_output=True).stdout,'<f4');np.save(P/'work'/f'{f.stem}.npy',a);dur[f.stem]=len(a)/24000
(P/'work/durations.json').write_text(json.dumps(dur,indent=2));print(dur)
