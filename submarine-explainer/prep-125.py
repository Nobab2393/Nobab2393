from pathlib import Path
import numpy as np,subprocess,json,imageio_ffmpeg,math
P=Path(__file__).resolve().parent;ff=imageio_ffmpeg.get_ffmpeg_exe();sr=24000
ranges=[(0,7,.25),(7,19,7.2),(19,31,19.2),(31,43,31.2),(43,55,43.2),(55,66,55.2),(66,75,66.2)];new=0;segments=[];out=[]
for i,(a,b,vstart) in enumerate(ranges,1):
 name=f'g{i:02}';f=P/'audio'/f'{name}.mp3';y=np.frombuffer(subprocess.run([ff,'-v','error','-i',str(f),'-af','atempo=1.25','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4');np.save(P/'work'/f'{name}-125.npy',y);dur=math.ceil(max(b-a,(vstart-a)+len(y)/sr+.2)*60)/60;segments.append(dict(oldStart=a,oldEnd=b,newStart=new,newEnd=new+dur));out.append(dict(id=name+'-125',start=new+(vstart-a),duration=len(y)/sr,rate=1.25));new+=dur
(P/'work/segments-125.json').write_text(json.dumps(segments,indent=2));(P/'work/voices-125.json').write_text(json.dumps(out,indent=2));print('duration',new,'scenes',segments)
