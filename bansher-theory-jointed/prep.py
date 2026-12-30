from pathlib import Path
import subprocess,imageio_ffmpeg
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe()
for i in range(1,9):
 with (P/f'work/audio-{i:02}.f32').open('wb') as out:
  subprocess.run([ff,'-v','error','-i',str(P/f'audio/{i:02}.mp3'),'-af','atempo=1.25','-ac','1','-ar','24000','-f','f32le','-'],check=True,stdout=out)
